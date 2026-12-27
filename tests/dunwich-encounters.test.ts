import assert from "node:assert/strict";
import test from "node:test";
import { reduceGame as step } from "./helpers";
import {
  ready,
  begin,
  play,
  reveal,
  finish,
  equip,
  enemy,
  give,
  resolve,
  choose,
  settle,
} from "./upgradeFixtures";
import { card, code as C } from "../src/game/data";
import {
  canAct,
  canPlay,
  discardTop,
  fastOptions,
  gainResources,
  party,
  reduceGame as raw,
  stats,
  testValue,
} from "../src/game/engine";
import { DE } from "../src/game/dunwichEncounters";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
const SKIDS = "01003",
  AGNES = "01004",
  DANI = C(1),
  ROOM = C(113),
  DORMS = C(117),
  HALL = C(118);
const setup = (codes = [SKIDS], token = "0") => {
  const s = ready(codes, [token]);
  s.encounterDeck = ["01160", "01160", "01160", "01160", "01160"];
  return s;
};
const confront = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const done = (s: GameState) => step(s, { type: "resolve" });
const end = (s: GameState) => step(s, { type: "endTurn" });
function reload(s: GameState) {
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(copy));
  const restored = decodeSave(copy);
  assert.ok(restored);
  return restored;
}
function map(s: GameState) {
  for (const l of s.locations)
    if ([DORMS, HALL].includes(l.code)) {
      l.active = true;
      l.revealed = true;
    }
}
test("Visions of Futures Past discards one card per point failed with no replacement draw", () => {
  let s = setup();
  const ids = s.player.deck.slice(0, 3).map((c) => c.id);
  s = confront(s, DE.visions);
  assert.equal(s.test?.difficulty, 5);
  s = finish(reveal(s));
  assert.deepEqual(
    s.player.discard.map((c) => c.id),
    ids,
  );
  assert.equal(s.player.deck.length, 5);
  s = setup([AGNES]);
  s = finish(reveal(confront(s, DE.visions)));
  assert.equal(s.player.deck.length, 8);
  s.player.deck.length = 1;
  assert.equal(discardTop(s, s.player, 5).length, 1);
  assert.equal(s.player.horror, 0);
});
test("Beyond the Veil surges even on a duplicate and keeps one copy per investigator", () => {
  let s = confront(setup(), DE.veil);
  assert.deepEqual(s.player.threats, [DE.veil]);
  assert.equal(s.enemies.length, 1);
  s = confront(s, DE.veil);
  assert.equal(s.enemies.length, 2);
  assert.deepEqual(s.player.threats, [DE.veil]);
  assert.deepEqual(s.encounterDiscard, [DE.veil]);
});
test("Beyond the Veil still surges if Ward cancels its revelation", () => {
  let s = setup([AGNES]);
  give(s, "01065");
  s = choose(confront(s, DE.veil), "ward");
  assert.deepEqual(s.player.threats, []);
  assert.equal(s.enemies.length, 1);
  assert.deepEqual(s.encounterDiscard, [DE.veil]);
});
for (const kind of ["draw", "discard", "between draws", "empty at revelation"])
  test(`Beyond the Veil deals 10 damage exactly when the last card leaves · ${kind}`, () => {
    let s = setup();
    s.player.deck.length = kind === "empty at revelation" ? 0 : 1;
    if (kind === "empty at revelation") s = confront(s, DE.veil);
    else {
      s.player.threats = [DE.veil];
      if (kind === "discard") s = finish(reveal(confront(s, DE.visions)));
      else {
        if (kind === "between draws")
          s.player.discard.push({ id: "refill", code: "01088" });
        s = resolve(s, { kind: "draw", amount: kind === "draw" ? 1 : 2 });
      }
    }
    assert.equal(s.player.damage, 10);
    assert.ok(!s.player.threats.includes(DE.veil));
    assert.equal(s.encounterDiscard.filter((c) => c === DE.veil).length, 1);
  });
test("Light of Aforgomon has Peril, one attachment per stack, and bypasses ally soak", () => {
  let s = setup();
  equip(s, "01048");
  s = confront(s, DE.light);
  assert.equal(s.peril, SKIDS);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["act", "agenda"],
  );
  s = choose(s, "act");
  assert.equal(s.peril, undefined);
  s = confront(s, DE.light);
  assert.deepEqual(s.lights, { act: 1, agenda: 1 });
  s = reload(s);
  s = resolve(s, { kind: "damage", damage: 1, horror: 1 });
  assert.ok(!s.decision);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.assets[0].damage, 0);
  s = resolve(s, { kind: "doom", amount: 4 });
  assert.equal(s.agenda, 2);
  assert.deepEqual(s.lights, { act: 1 });
  assert.ok(s.encounterDiscard.includes(DE.light));
});
test("Thrall spawns at a location with the most clues, allowing ties", () => {
  let s = setup();
  map(s);
  s.locations[1].clues = 7;
  s.locations.find((l) => l.code === HALL)!.clues = 7;
  s = confront(s, DE.thrall);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [DORMS, HALL],
  );
  s = choose(s, HALL);
  assert.equal(s.enemies[0].location, HALL);
  assert.ok(!s.enemies[0].engaged);
});
test("Wizard of Yog-Sothoth attacks once when the engaged investigator draws Hex or Pact", () => {
  for (const code of [DE.visions, DE.light, DE.eager]) {
    let s = confront(setup(), DE.wizard);
    s = confront(s, code);
    const hit = Number(code !== DE.eager);
    assert.equal(s.player.damage, hit);
    assert.equal(s.player.horror, 2 * hit);
    if (code === DE.visions) assert.equal(s.test?.source, code);
  }
});
test("Wizard’s Prey chooses least cards later, never when first drawn by an investigator", () => {
  let s = setup([SKIDS, AGNES]);
  give(s, "01057");
  s = confront(s, DE.wizard);
  assert.equal(s.enemies[0].engagedWith, SKIDS);
  s = resolve(s, { kind: "disengage" }, { kind: "engagement" });
  assert.equal(s.enemies[0].engagedWith, AGNES);
});
test("Unhallowed Country prohibits playing Allies, blanks bonuses and actions, retains printed soak", () => {
  let s = setup();
  const cat = equip(s, "01055");
  assert.equal(stats(s, "agility"), 5);
  s = confront(s, DE.country);
  assert.equal(stats(s, "agility"), 4);
  assert.match(canAct(s, "catBurglar", cat.id)!, /Unhallowed/);
  assert.match(canPlay(s, give(s, "01048").id)!, /Unhallowed/);
  assert.equal(canPlay(s, give(s, "01044").id), null);
  s = resolve(s, { kind: "damage", damage: 1 });
  assert.ok(s.decision?.choices.some((c) => c.id === cat.id));
  s = choose(s, cat.id);
  assert.equal(s.player.assets[0].damage, 1);
});
test("Unhallowed Country blanks Leo, Milan, and a Beat Cop without losing their slots", () => {
  let s = setup();
  equip(s, "01048");
  equip(s, "01033");
  equip(s, "01018");
  s = confront(s, DE.country);
  assert.equal(stats(s, "combat"), 3);
  assert.equal(stats(s, "intellect"), 3);
  s = begin(s, "investigate");
  assert.equal(s.player.actions, 2);
  s = done(reveal(s));
  assert.ok(!s.decision);
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.assets.length, 3);
});
for (const code of [SKIDS, AGNES])
  test(`Unhallowed Country tests willpower 3 at turn end · ${code}`, () => {
    let s = end(confront(setup([code]), DE.country));
    assert.equal(s.test?.difficulty, 3);
    assert.equal(s.test?.source, DE.country);
    s = finish(reveal(s));
    assert.equal(s.player.threats.includes(DE.country), code === SKIDS);
    assert.equal(s.encounterDiscard.includes(DE.country), code === AGNES);
  });
test("Sordid and Silent affects everyone at the location, stacks, and discards on advancement", () => {
  let s = setup([SKIDS, AGNES, DANI]);
  map(s);
  party(s)[2].location = DORMS;
  s = confront(confront(s, DE.sordid), DE.sordid);
  assert.equal(s.locations[0].sordid, 2);
  s = settle(resolve(s, { kind: "roundEnd", actor: "scenario" }));
  assert.deepEqual(
    party(s).map((p) => p.horror),
    [2, 2, 0],
  );
  s = resolve(s, { kind: "doom", amount: 4 });
  assert.equal(s.locations[0].sordid, undefined);
  assert.equal(s.encounterDiscard.filter((c) => c === DE.sordid).length, 2);
});
test("Dunwich Whippoorwill is Aloof and applies to every investigator here, stacking with other copies", () => {
  let s = setup([SKIDS, AGNES]);
  s = confront(confront(s, DE.whip), DE.whip);
  assert.ok(s.enemies.every((e) => !e.engaged && e.aloof));
  assert.equal(stats(s, "agility"), 2);
  assert.equal(stats(s, "willpower", "", s.companions[0]), 3);
  s.companions[0].location = DORMS;
  assert.equal(stats(s, "willpower", "", s.companions[0]), 5);
});
test("Eager for Death increases difficulty by investigator damage, not ally damage", () => {
  let s = setup();
  s.player.damage = 2;
  equip(s, "01048", { damage: 1 });
  s = confront(s, DE.eager);
  assert.equal(s.test?.difficulty, 4);
  s = finish(reveal(s));
  assert.equal(s.player.horror, 2);
});
test("Cursed Luck penalizes the final skill value and persists on success by zero", () => {
  let s = confront(setup(), DE.luck);
  assert.equal(stats(s, "intellect"), 3);
  s = begin(s, "investigate");
  assert.equal(testValue(s), 2);
  s = finish(reveal(s));
  assert.deepEqual(s.player.threats, [DE.luck]);
  s.bag = ["+1"];
  s = finish(reveal(begin(s, "investigate")));
  assert.ok(!s.player.threats.length);
  assert.ok(s.encounterDiscard.includes(DE.luck));
});
for (const token of [
  "+1",
  "elder_sign",
  "0",
  "-2",
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "auto_fail",
])
  test(`Twist of Fate resolves the revealed token · ${token}`, () => {
    const s = confront(setup([SKIDS], token), DE.twist);
    assert.equal(s.player.damage, Number(["0", "-2"].includes(token)));
    assert.equal(
      s.player.horror,
      ["skull", "cultist", "tablet", "elder_thing", "auto_fail"].includes(token)
        ? 2
        : 0,
    );
  });
test("Twist of Fate accepts a Statue replacement draw before taking damage", () => {
  let s = setup();
  s.bag = ["0", "elder_sign"];
  const statue = equip(s, "01071");
  s = choose(confront(s, DE.twist), statue.id);
  s = choose(
    s,
    s.decision!.choices.find((c) => c.label.startsWith("Resolve 0"))!.id,
  );
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.assets[0].uses, 3);
});
for (const weapon of ["01044", "01047", "01060"])
  test(`Avian Thrall reduces fight only for the specified asset traits · ${weapon}`, () => {
    let s = setup();
    const a = equip(s, weapon);
    const en = enemy(s, DE.avian);
    s = begin(s, "fight", a.id, en.id);
    assert.equal(s.test?.difficulty, weapon === "01044" ? 5 : 2);
  });
test("Lupine Thrall spawns at the farthest accessible location", () => {
  let s = setup();
  s.locations[1].active = true;
  s = confront(s, DE.lupine);
  assert.equal(s.enemies[0].location, DORMS);
});
test("Altered Beast heals an Abomination, causes horror on entry, and leaves with its host", () => {
  let s = setup();
  map(s);
  const en = enemy(s, DE.avian, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
    damage: 2,
  });
  s = confront(s, DE.altered);
  assert.equal(s.enemies[0].damage, 0);
  assert.equal(s.enemies[0].alteredBeasts, 1);
  assert.equal(s.player.horror, 0);
  s = begin(s, "move", undefined, DORMS);
  assert.equal(s.player.horror, 1);
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 6 });
  assert.ok(s.encounterDiscard.includes(DE.altered));
});
test("An Altered Beast entering the party’s location hits all investigators", () => {
  let s = setup([SKIDS, AGNES]);
  map(s);
  const en = enemy(s, DE.thrall, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  s = confront(s, DE.altered);
  s = settle(resolve(s, { kind: "enemyMove", id: en.id, target: ROOM }));
  assert.deepEqual(
    party(s).map((p) => p.horror),
    [1, 1],
  );
});
test("O’Bannion’s Thug prevents gains, including events and upkeep, but permits losing resources", () => {
  let s = confront(setup(), DE.thug);
  assert.equal(gainResources(s, s.player, 1), false);
  assert.ok(canAct(s, "resource"));
  s = resolve(s, { kind: "gain", amount: 3 }, { kind: "gain", amount: -1 });
  assert.equal(s.player.resources, 9);
  s = play(s, C(89));
  assert.equal(s.player.resources, 9);
  s = resolve(s, { kind: "upkeep", actor: "scenario" });
  assert.equal(s.player.resources, 9);
});
test("Hunted Down moves an unengaged Mobster one step and immediately attacks, losing a resource", () => {
  let s = setup();
  map(s);
  enemy(s, DE.mobster, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  s = confront(s, DE.hunted);
  assert.equal(s.enemies[0].location, ROOM);
  assert.equal(s.enemies[0].engagedWith, SKIDS);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.resources, 9);
});
test("Hunted Down moves an exhausted Criminal without engaging or attacking", () => {
  let s = setup();
  map(s);
  enemy(s, DE.mobster, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
    exhausted: true,
  });
  s = confront(s, DE.hunted);
  assert.equal(s.enemies[0].location, ROOM);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.resources, 10);
});
for (const code of [DE.altered, DE.hunted])
  test(`${card(code).name} surges when no eligible enemies exist`, () => {
    const s = confront(setup(), code);
    assert.equal(s.enemies[0].code, "01160");
    assert.deepEqual(s.encounterDiscard, [code]);
  });
test("Pushed into the Beyond excludes story assets, shuffles a physical copy and checks the discarded cards", () => {
  let s = setup();
  const gun = equip(s, "01047");
  equip(s, "01117");
  s.player.deck.length = 1;
  s = settle(confront(s, DE.pushed));
  assert.equal(s.player.assets[0].code, "01117");
  assert.equal(s.player.assets.length, 1);
  assert.ok(s.player.discard.some((c) => c.id === gun.id));
  assert.equal(s.player.horror, 2);
});
test("Pushed still discards three cards without an asset to shuffle", () => {
  const s = confront(setup(), DE.pushed);
  assert.equal(s.player.deck.length, 5);
  assert.equal(s.player.horror, 0);
});
test("Terror from Beyond has Peril and discards one type for everyone, two on a second copy this phase", () => {
  let s = setup([SKIDS, AGNES]);
  for (const p of party(s))
    for (const c of ["01044", "01057", "01053"]) give(s, c, p);
  s = confront(s, DE.terror);
  assert.equal(s.peril, SKIDS);
  s = choose(s, "event");
  assert.equal(s.peril, undefined);
  assert.deepEqual(
    party(s).map((p) => p.discard[0].code),
    ["01057", "01057"],
  );
  s = choose(confront(s, DE.terror), "asset-skill");
  assert.ok(party(s).every((p) => !p.hand.length));
  s.phase = "enemy";
  s = confront(s, DE.terror);
  assert.ok(s.decision?.choices.some((c) => c.id === "asset"));
});
for (const choice of ["cancel", "discard"])
  test(`Arcane Barrier paid move fails its test · ${choice}`, () => {
    let s = setup();
    map(s);
    s = confront(s, DE.barrier);
    s = begin(s, "move", undefined, DORMS);
    assert.equal(s.test?.difficulty, 4);
    assert.equal(s.player.location, ROOM);
    s = choose(done(reveal(reload(s))), choice);
    assert.equal(s.player.location, choice === "cancel" ? ROOM : DORMS);
    assert.equal(s.player.deck.length, choice === "cancel" ? 8 : 3);
    assert.equal(s.player.actions, 2);
    assert.equal(s.locations[0].barriers, 1);
  });
test("Arcane Barrier tests at either end of a move, discards on success, and spends only one action", () => {
  let s = setup([AGNES]);
  map(s);
  s = confront(s, DE.barrier);
  s.player.location = DORMS;
  s = confront(s, DE.barrier);
  s = begin(s, "move", undefined, ROOM);
  s = choose(s, DORMS);
  s = finish(reveal(s));
  assert.equal(s.player.location, DORMS);
  assert.equal(s.test?.source, DE.barrier);
  s = finish(reveal(s));
  assert.equal(s.player.location, ROOM);
  assert.equal(s.player.actions, 2);
  assert.equal(s.encounterDiscard.filter((c) => c === DE.barrier).length, 2);
});
for (const token of ["0", "auto_fail"])
  test(`Conglomeration of Spheres discards the Melee weapon after any attack · ${token}`, () => {
    let s = setup([SKIDS], token);
    const blade = equip(s, "01044");
    const en = enemy(s, DE.spheres);
    s = finish(reveal(begin(s, "fight", blade.id, en.id)));
    assert.ok(s.player.discard.some((c) => c.id === blade.id));
    assert.equal(s.player.assets.length, 0);
  });
test("Servant of the Lurker discards the top two cards when attacking", () => {
  let s = setup();
  const en = enemy(s, DE.servant);
  s = resolve(s, { kind: "attack", id: en.id });
  assert.equal(s.player.deck.length, 6);
  assert.equal(s.player.discard.length, 2);
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
});
