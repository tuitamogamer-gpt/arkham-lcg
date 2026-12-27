import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  give,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import { code as C, card } from "../src/game/data";
import {
  canAct,
  canPlay,
  canCommit,
  effectiveShroud,
  enemyEvade,
  enemyFight,
  location,
  party,
  reduceGame as raw,
  sanity,
  stats,
  successChance,
  testTokenModifier,
  totalDoom,
} from "../src/game/engine";
import { Z } from "../src/game/zealotEncounters";
import { recordDiscoveries } from "../src/game/knowledge";
import { decodeSave, validSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import type { GameState } from "../src/game/types";

const JOE = C(4),
  TRISH = C(7),
  DEXTER = C(10),
  WIN = "60301",
  DANI = C(1);
const STUDY = "01111",
  HALL = "01112",
  ATTIC = "01113",
  CELLAR = "01114",
  RIVER = "01125";
const none = { engaged: false, engagedWith: undefined };
function ready(codes = [JOE], token = "0", scenarioId = "01104") {
  let s = createGame("easy", 51, codes, {}, { scenarioId });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.discard = [];
    p.resources = 10;
    p.deck = Array.from({ length: 8 }, (_, i) => ({
      id: "draw-" + p.code + "-" + i,
      code: C(89),
    }));
  }
  s.bag = [token];
  return s;
}
function rooms(s: GameState) {
  s.act = 2;
  for (const l of s.locations) {
    l.active = l.revealed = [HALL, ATTIC, CELLAR].includes(l.code);
    l.clues = 0;
  }
  for (const p of party(s)) p.location = HALL;
  return s;
}
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const room = (s: GameState, code: string) =>
  s.locations.find((l) => l.code === code)!;
const en = (s: GameState, id: string) => s.enemies.find((e) => e.id === id)!;
const draw = (s: GameState, code: string) => {
  const i = s.encounterDeck.indexOf(code);
  if (i >= 0) s.encounterDeck.splice(i, 1);
  s.encounterDeck.unshift(code);
  return resolve(s, { kind: "encounter" });
};
const finish = (s: GameState) => step(reveal(s), { type: "resolve" });
const hit = (s: GameState, id: string, amount = 1) =>
  resolve(s, { kind: "enemyDamage", id, amount });
const round = (s: GameState) => {
  s.encounterDeck = [...party(s).map(() => Z.rats), Z.minion];
  return resolve(s, { kind: "roundEnd", actor: "scenario" });
};
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const loaded = decodeSave(json);
  assert.ok(loaded);
  assert.deepEqual(JSON.parse(JSON.stringify(loaded)), json);
  return loaded;
}
test("All 24 shared encounter cards are present and playable in the supplied browser data", () => {
  assert.equal(new Set(Object.values(Z)).size, 24);
  for (let code = 1159; code <= 1182; code++) {
    const id = "0" + code;
    assert.ok(Object.values(Z).includes(id));
    const c = card(id);
    assert.ok(["enemy", "treachery"].includes(c.type_code), id);
    const s = draw(ready(), id);
    assert.ok(
      s.eventHistory.some(
        (e) => e.card === id && e.encounter?.stage === "revealed",
      ),
      c.name,
    );
    assert.ok(validSave(s), c.name);
  }
});
test("Swarm of Rats hunts along a shortest route while Ghoul Minion remains in place", () => {
  let s = rooms(ready());
  const hunter = enemy(s, Z.rats, { ...none, location: ATTIC });
  const waiting = enemy(s, Z.minion, { ...none, location: CELLAR });
  s.phase = "enemy";
  s = resolve(s, { kind: "hunt", id: hunter.id });
  assert.equal(en(s, hunter.id).location, HALL);
  assert.equal(en(s, hunter.id).engagedWith, JOE);
  assert.equal(en(s, waiting.id).location, CELLAR);
  assert.ok(!card(waiting.code).text?.includes("Hunter"));
});
test("Ravenous Ghoul chooses the lowest remaining health, including a tied Prey decision", () => {
  let s = ready([JOE, TRISH]);
  member(s, TRISH).damage = 4;
  enemy(s, Z.ravenous, none);
  s = resolve(s, { kind: "engagement" });
  assert.equal(s.enemies[0].engagedWith, TRISH);
  s = ready([JOE, TRISH]);
  for (const p of party(s)) p.damage = card(p.code).health! - 3;
  enemy(s, Z.ravenous, none);
  s = resolve(s, { kind: "engagement" });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [JOE, TRISH],
  );
  recordDiscoveries(s);
  s = choose(reload(s), TRISH);
  assert.equal(s.enemies[0].engagedWith, TRISH);
});
for (const [code, skill, type] of [
  [Z.hands, "agility", "damage"],
  [Z.remains, "willpower", "horror"],
] as const)
  test(
    card(code).name + " applies only the failed margin and allows assignment",
    () => {
      let s = draw(ready([JOE], "-1"), code);
      assert.equal(s.test?.skill, skill);
      assert.equal(s.test.difficulty, 3);
      s = finish(reload(s));
      assert.equal(s.player[type], 2);
      assert.equal(s.encounterDiscard.at(-1), code);
      s = ready([JOE]);
      const ally = equip(s, C(72));
      s = finish(draw(s, code));
      assert.ok(s.decision?.choices.some((x) => x.id === ally.id));
      s = choose(s, ally.id);
      assert.equal(s.player[type], 0);
      assert.equal(s.player.assets[0][type], 1);
      s = finish(draw(ready([JOE], "+1"), code));
      assert.equal(s.player[type], 0);
    },
  );
test("Frozen in Fear does not tax drawing or investigating, then taxes just the first fight, move or evade", () => {
  let s = rooms(draw(ready(), Z.frozen));
  assert.deepEqual(s.player.threats, [Z.frozen]);
  assert.ok(!s.encounterDiscard.includes(Z.frozen));
  s = begin(s, "draw");
  assert.equal(s.player.actions, 2);
  s = begin(s, "move", undefined, ATTIC);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.location, ATTIC);
  assert.ok(s.player.flags.frozenPaid);
  s.player.actions = 1;
  const ghoul = enemy(s, Z.minion);
  s = begin(s, "fight", undefined, ghoul.id);
  assert.equal(s.test?.kind, "fight");
  assert.equal(s.player.actions, 0);
});
test("Frozen in Fear rejects an unaffordable basic fight before ammunition or actions are consumed", () => {
  let s = draw(ready(), Z.frozen);
  const ghoul = enemy(s, Z.ravenous);
  const mauser = equip(s, "60321");
  s.player.actions = 1;
  const reason = canAct(s, "fight", ghoul.id, mauser.id);
  assert.match(reason!, /2 action/);
  s = begin(s, "fight", mauser.id, ghoul.id);
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.assets[0].uses, mauser.uses);
  assert.equal(s.player.flags.frozenPaid, undefined);
});
test("A first evasion uses Trish's restricted bonus action and one unrestricted action for Frozen in Fear", () => {
  let s = draw(ready([TRISH]), Z.frozen);
  const ghoul = enemy(s, Z.minion);
  s = begin(s, "evade", undefined, ghoul.id);
  assert.equal(s.test?.kind, "evade");
  assert.equal(s.player.actions, 2);
  assert.ok(s.player.flags.extraEvade && s.player.flags.frozenPaid);
});
test("Frozen in Fear applies to Fight events, except when made Fast by Chuck", () => {
  let s = draw(ready([WIN]), Z.frozen);
  enemy(s, Z.minion);
  const cheap = give(s, "60323");
  s.player.actions = 1;
  assert.match(canPlay(s, cheap.id)!, /Frozen in Fear/);
  const copies = structuredClone(s);
  equip(s, "60332");
  s = step(s, { type: "play", id: cheap.id });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["fastCost", "fastSkill", "cancel"],
  );
  s = choose(s, "fastCost");
  assert.equal(s.player.actions, 1);
  assert.ok(!s.player.flags.frozenPaid);
  copies.player.actions = 2;
  s = step(copies, { type: "play", id: cheap.id });
  assert.equal(s.player.actions, 0);
  assert.ok(s.player.flags.frozenPaid);
});
test("Frozen in Fear stacks per physical copy, and one successful end-turn test clears just one", () => {
  let s = draw(draw(ready([DEXTER, TRISH]), Z.frozen), Z.frozen);
  const ghoul = enemy(s, Z.rats);
  s = begin(s, "fight", undefined, ghoul.id);
  assert.equal(s.player.actions, 0);
  s = settle(finish(s));
  s = step(s, { type: "endTurn" });
  assert.equal(s.test?.source, Z.frozen);
  assert.equal(s.test.skill, "willpower");
  assert.equal(s.test.difficulty, 3);
  s = finish(reload(s));
  assert.equal(s.test?.source, Z.frozen);
  assert.equal(member(s, DEXTER).threats.length, 1);
  s.bag = ["auto_fail"];
  s = finish(s);
  assert.deepEqual(member(s, DEXTER).threats, [Z.frozen]);
  assert.equal(s.encounterDiscard.filter((c) => c === Z.frozen).length, 1);
  assert.equal(s.turnInvestigator, TRISH);
});
test("Dissonant Voices blocks asset and event play including Ward, allows commitments, then leaves at round end", () => {
  let s = draw(ready(), Z.voices);
  const asset = give(s, C(30)),
    event = give(s, C(5)),
    ward = give(s, C(65));
  assert.match(canPlay(s, asset.id)!, /Voices/);
  assert.match(canPlay(s, event.id)!, /Voices/);
  s = draw(s, Z.hands);
  assert.equal(s.decision, null);
  assert.ok(s.player.hand.some((c) => c.id === ward.id));
  s = finish(s);
  s = begin(s, "investigate");
  assert.equal(canCommit(s, event.id), true);
  assert.equal(canCommit(s, asset.id), true);
  s = finish(s);
  s = round(s);
  assert.ok(!s.player.threats.includes(Z.voices));
  assert.equal(s.encounterDiscard.filter((c) => c === Z.voices).length, 1);
  assert.equal(canPlay(s, asset.id), null);
});
test("Ancient Evils places one doom and immediately checks the current agenda threshold", () => {
  let s = ready();
  s = draw(s, Z.evils);
  assert.equal(s.doom, 1);
  s.doom = 2;
  s = draw(s, Z.evils);
  assert.equal(totalDoom(s), 0);
  assert.equal(s.agenda, 2);
});
test("Crypt Chill requires one asset discard and only assigns damage when no asset can leave", () => {
  let s = ready();
  const held = equip(s, C(88));
  equip(s, C(96));
  s = finish(draw(s, Z.chill));
  assert.equal(s.decision?.title, "Crypt Chill");
  assert.deepEqual(
    s.decision.choices.map((c) => c.id),
    [held.id],
  );
  s = choose(reload(s), held.id);
  assert.equal(s.player.discard.at(-1)?.id, held.id);
  assert.equal(s.player.damage, 0);
  s = finish(draw(s, Z.chill));
  assert.equal(s.player.damage, 2);
});
test("Obscuring Fog attaches once, persists on failure, and leaves after a successful investigation", () => {
  let s = ready([JOE], "-1");
  const shroud = effectiveShroud(location(s));
  s = draw(draw(s, Z.fog), Z.fog);
  assert.ok(location(s).fog);
  assert.equal(effectiveShroud(location(s)), shroud + 2);
  assert.equal(s.encounterDiscard.filter((c) => c === Z.fog).length, 1);
  s = begin(reload(s), "investigate");
  assert.equal(s.test?.difficulty, shroud + 2);
  s = finish(s);
  assert.ok(location(s).fog);
  s.bag = ["0"];
  s = finish(begin(s, "investigate"));
  assert.equal(effectiveShroud(location(s)), shroud);
  assert.equal(s.encounterDiscard.filter((c) => c === Z.fog).length, 2);
});
test("Canceling each persistent treachery sends only the canceled copy to the discard pile", () => {
  for (const code of [Z.fog, Z.frozen, Z.voices, Z.dreams, Z.door]) {
    let s = ready();
    give(s, C(65));
    s = choose(draw(s, code), "ward");
    assert.equal(s.encounterDiscard.filter((c) => c === code).length, 1);
    assert.ok(!s.player.threats.includes(code));
    assert.ok(!location(s).lockedDoor && !location(s).fog);
  }
});

for (const code of [Z.acolyte, Z.wizard])
  test(
    card(code).name +
      " can spawn at an unrevealed empty location and discards when none exists",
    () => {
      let s = draw(ready(), code);
      assert.equal(s.enemies.length, 0);
      assert.equal(s.encounterDiscard.at(-1), code);
      s = rooms(ready());
      room(s, ATTIC).revealed = false;
      s = draw(s, code);
      assert.deepEqual(
        s.decision?.choices.map((c) => c.id),
        [ATTIC, CELLAR],
      );
      s = choose(reload(s), ATTIC);
      assert.equal(s.enemies[0].location, ATTIC);
      assert.ok(!s.enemies[0].engaged);
      assert.equal(totalDoom(s), code === Z.acolyte ? 1 : 0);
      assert.equal(room(s, ATTIC).revealed, false);
      s = draw(s, code);
      assert.equal(s.enemies[1].location, CELLAR);
      assert.equal(s.decision, null);
    },
  );
test("Acolyte and Wizard place doom without immediate advancement, including exhausted Wizards already bearing doom", () => {
  let s = rooms(ready());
  const wizard = enemy(s, Z.wizard, {
    ...none,
    exhausted: true,
    doom: 1,
    location: ATTIC,
  });
  s = draw(s, Z.acolyte);
  assert.equal(totalDoom(s), 2);
  s.phase = "mythos";
  s = resolve(s, { kind: "investigation", actor: "scenario" });
  assert.equal(s.phase, "investigation");
  assert.equal(totalDoom(s), 3);
  assert.equal(s.agenda, 1);
  assert.equal(en(s, wizard.id).doom, 2);
  s = resolve(s, { kind: "doom", actor: "scenario", amount: 1 });
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
});
test("Mysterious Chanting targets a nearest Cultist even if it already carries doom", () => {
  let s = rooms(ready());
  const a = enemy(s, Z.acolyte, { doom: 1 });
  const b = enemy(s, Z.wizard);
  const far = enemy(s, Z.acolyte, { ...none, location: ATTIC });
  enemy(s, Z.rats);
  s = draw(s, Z.chanting);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [a.id, b.id],
  );
  s = choose(reload(s), a.id);
  assert.equal(en(s, a.id).doom, 3);
  assert.ok(!en(s, b.id).doom && !en(s, far.id).doom);
  assert.equal(s.agenda, 1);
  assert.equal(s.encounterDiscard.at(-1), Z.chanting);
});
test("Mysterious Chanting searches both encounter piles, shuffles when drawing from discard and honors the chosen enemy's Spawn", () => {
  let s = rooms(ready());
  s.encounterDeck = [Z.wizard, Z.minion, Z.minion];
  s.encounterDiscard = [Z.acolyte];
  s = draw(s, Z.chanting);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["deck:" + Z.wizard, "discard:" + Z.acolyte],
  );
  const seed = s.seed;
  s = choose(reload(s), "discard:" + Z.acolyte);
  assert.notEqual(s.seed, seed);
  assert.ok(!s.encounterDiscard.length);
  s = choose(s, CELLAR);
  assert.equal(s.enemies[0].location, CELLAR);
  assert.equal(s.enemies[0].doom, 1);
  assert.deepEqual(s.encounterDiscard, [Z.chanting]);
});
test("A fruitless Mysterious Chanting search ends without spawning a substitute", () => {
  let s = ready();
  s.encounterDeck = [Z.minion, Z.rats];
  s = draw(s, Z.chanting);
  assert.deepEqual(s.enemies, []);
  assert.equal(s.decision, null);
  assert.deepEqual(s.encounterDiscard, [Z.chanting]);
});
test("Hunting Nightgaunt doubles each negative token on evasion, never on attacks, and public odds agree", () => {
  let s = ready([TRISH], "-2");
  const target = enemy(s, Z.nightgaunt);
  const attack = begin(s, "fight", undefined, target.id);
  assert.equal(reveal(attack).test?.modifier, -2);
  s = begin(s, "evade", undefined, target.id);
  assert.equal(s.test?.difficulty, 1);
  assert.equal(testTokenModifier(s, "-2", s.player), -4);
  assert.equal(testTokenModifier(s, "+1", s.player), 1);
  assert.equal(testTokenModifier(s, "0", s.player), 0);
  assert.equal(successChance(s, 4, 1), 0);
  s.bag = ["-2", "-1", "+1", "auto_fail"];
  assert.equal(successChance(s, 4, 1), 0.5);
  s.bag = ["-2"];
  s = reveal(s);
  assert.equal(s.test?.modifier, -4);
  assert.equal(s.test?.success, false);
});
test("Hunting Nightgaunt doubles each negative component of an extended chaos draw independently", () => {
  let s = ready([TRISH]);
  s.difficulty = "hard";
  const target = enemy(s, Z.nightgaunt);
  s = begin(s, "evade", undefined, target.id);
  s.bag = ["cultist", "+1"];
  const expected = testTokenModifier(s, "cultist", s.player) + 1;
  equip(s, C(64), { sealed: "cultist" });
  s.bag = ["+1"];
  assert.equal(successChance(s, 4, 1), Number(4 + expected >= 1));
  s = reveal(s);
  assert.deepEqual(s.test?.tokens, ["cultist", "+1"]);
  assert.equal(s.test?.modifier, expected);
});
test("On Wings of Darkness disengages only non-Nightgaunts before moving to a Central location", () => {
  let s = rooms(ready([JOE, TRISH]));
  s.locations.push({ ...location(s), code: RIVER });
  member(s, TRISH).location = ATTIC;
  const ghoul = enemy(s, Z.minion),
    nightgaunt = enemy(s, Z.nightgaunt);
  const other = enemy(s, Z.rats, { location: ATTIC, engagedWith: TRISH });
  s = finish(draw(s, Z.wings));
  assert.equal(s.player.location, RIVER);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(en(s, ghoul.id).location, HALL);
  assert.equal(en(s, ghoul.id).engaged, false);
  assert.equal(en(s, nightgaunt.id).location, RIVER);
  assert.equal(en(s, nightgaunt.id).engagedWith, JOE);
  assert.equal(en(s, other.id).engagedWith, TRISH);
});
test("Locked Door picks a maximum among eligible locations, bypassing existing doors, and prevents ordinary and event investigations", () => {
  let s = rooms(ready());
  room(s, HALL).clues = 2;
  room(s, ATTIC).clues = 2;
  room(s, CELLAR).clues = 1;
  s = draw(s, Z.door);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [HALL, ATTIC],
  );
  s = choose(reload(s), HALL);
  assert.ok(location(s).lockedDoor);
  assert.match(canAct(s, "investigate")!, /Locked Door/);
  const event = give(s, "60328");
  assert.match(canPlay(s, event.id)!, /Locked Door/);
  s = draw(s, Z.door);
  assert.ok(room(s, ATTIC).lockedDoor);
  assert.equal(s.encounterDiscard.length, 0);
  const lens = equip(s, C(88));
  assert.match(canAct(s, "investigate", HALL, lens.id)!, /Locked Door/);
  s = finish(begin(s, "unlock", undefined, "agility"));
  assert.ok(location(s).lockedDoor);
  s = finish(begin(s, "unlock", undefined, "combat"));
  assert.ok(!location(s).lockedDoor);
  assert.ok(room(s, ATTIC).lockedDoor);
  assert.deepEqual(s.encounterDiscard, [Z.door]);
  assert.equal(canAct(s, "investigate"), null);
  assert.equal(canPlay(s, event.id), null);
});
test("A remote investigation uses the target's Locked Door and Fog", () => {
  let s = rooms(ready());
  const map = equip(s, C(33));
  room(s, ATTIC).lockedDoor = true;
  location(s).fog = true;
  assert.match(canAct(s, "investigate", ATTIC, map.id)!, /Locked Door/);
  delete room(s, ATTIC).lockedDoor;
  room(s, ATTIC).fog = true;
  room(s, ATTIC).clues = 1;
  assert.equal(canAct(s, "investigate", ATTIC, map.id), null);
  s.bag = ["+1"];
  s = finish(begin(s, "investigate", map.id, ATTIC));
  assert.ok(!room(s, ATTIC).fog);
  assert.ok(location(s).fog);
});
test("Screeching Byakhee chooses the lowest remaining sanity and adjusts both values for its engaged investigator only", () => {
  let s = ready([JOE, DEXTER]);
  const dexter = member(s, DEXTER);
  dexter.horror = sanity(s, dexter) - 4;
  enemy(s, Z.byakhee, none);
  s = resolve(s, { kind: "engagement" });
  const target = s.enemies[0];
  assert.equal(target.engagedWith, DEXTER);
  assert.equal(enemyFight(s, target), 4);
  assert.equal(enemyEvade(s, target), 4);
  const test = begin(s, "fight", undefined, target.id);
  assert.equal(test.test?.difficulty, 4);
  member(s, DEXTER).horror--;
  assert.equal(enemyFight(s, target), 3);
  assert.equal(enemyEvade(s, target), 3);
  member(s, DEXTER).horror++;
  target.engaged = false;
  assert.equal(enemyFight(s, target), 3);
});
test("The Yellow Sign takes two horror and searches the deck only for a Madness weakness, then draws the chosen copy", () => {
  let s = ready();
  const event = give(s, C(89));
  s.player.deck.unshift(
    { code: C(97), id: "amnesia" },
    { code: C(101), id: "paranoia" },
    { code: C(98), id: "bug" },
  );
  const before = reveal(draw(s, Z.sign));
  s = step(before, { type: "resolve" });
  assert.equal(s.player.horror, 2);
  assert.ok(isUndoBarrier(before, s, { type: "resolve" }));
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["amnesia", "paranoia"],
  );
  const seed = s.seed;
  s = choose(reload(s), "amnesia");
  assert.notEqual(s.seed, seed);
  assert.deepEqual(s.player.hand, [event]);
  assert.ok(s.player.discard.some((c) => c.id === "amnesia"));
  assert.ok(s.player.deck.some((c) => c.id === "paranoia"));
  assert.ok(s.player.deck.some((c) => c.id === "bug"));
});
test("The Yellow Sign shuffles even when no Madness weakness is found", () => {
  let s = ready();
  const before = [...s.player.deck];
  s = finish(draw(s, Z.sign));
  assert.equal(s.player.horror, 2);
  assert.notDeepEqual(s.player.deck, before);
  assert.equal(s.player.deck.length, before.length);
  assert.equal(s.decision, null);
});

test("Yithian Observer prefers the fewest cards. It discards one at random and adds one damage and horror only to an empty hand", () => {
  let s = ready([JOE, TRISH]);
  const trish = member(s, TRISH);
  const only = give(s, C(89));
  give(s, C(89), trish);
  give(s, C(89), trish);
  const watcher = enemy(s, Z.observer, none);
  s = resolve(s, { kind: "engagement" });
  assert.equal(en(s, watcher.id).engagedWith, JOE);
  s = resolve(s, { kind: "attack", id: watcher.id, source: "opportunity" });
  assert.deepEqual(s.player.discard, [only]);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  s = resolve(s, { kind: "attack", id: watcher.id, source: "opportunity" });
  assert.equal(s.player.damage, 3);
  assert.equal(s.player.horror, 3);
});
test("Offer of Power enforces Peril and takes the selected horror", () => {
  let s = ready([JOE, TRISH]);
  const mike = member(s, TRISH);
  give(s, "60523", mike);
  s = draw(s, Z.offer);
  assert.equal(s.peril, JOE);
  assert.equal(s.decision?.title, "Offer of Power");
  s = choose(reload(s), "horror");
  assert.equal(s.player.horror, 2);
  assert.equal(s.peril, undefined);
  assert.equal(s.encounterDiscard.at(-1), Z.offer);
});
test("Offer of Power draws both cards before 2 agenda doom with immediate threshold checking", () => {
  let s = ready();
  s = choose(draw(s, Z.offer), "draw");
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.doom, 2);
  assert.equal(s.peril, undefined);
  s = ready();
  s.doom = 1;
  s = choose(draw(s, Z.offer), "draw");
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
});
test("Relentless Dark Young chooses lowest agility and heals up to two damage each round, even exhausted", () => {
  let s = ready([JOE, TRISH]);
  const young = enemy(s, Z.darkYoung, { ...none, damage: 3 });
  s = resolve(s, { kind: "engagement" });
  assert.equal(en(s, young.id).engagedWith, JOE);
  en(s, young.id).exhausted = true;
  s = round(s);
  assert.equal(en(s, young.id).damage, 1);
  s = round(settle(s));
  assert.equal(en(s, young.id).damage, 0);
});
test("Defeating Goat Spawn inflicts horror on each investigator there, and nobody elsewhere", () => {
  let s = rooms(ready([JOE, TRISH, DEXTER]));
  member(s, DEXTER).location = ATTIC;
  const goat = enemy(s, Z.goat);
  s = settle(hit(s, goat.id, 3));
  assert.equal(s.enemies.length, 0);
  assert.equal(member(s, JOE).horror, 1);
  assert.equal(member(s, TRISH).horror, 1);
  assert.equal(member(s, DEXTER).horror, 0);
});
test("Young Deep One prefers the lowest combat and inflicts horror on each new engagement, including manual re-engagement", () => {
  let s = ready([JOE, TRISH]);
  const deep = enemy(s, Z.deepOne, none);
  s = resolve(s, { kind: "engagement" });
  assert.equal(en(s, deep.id).engagedWith, TRISH);
  assert.equal(member(s, TRISH).horror, 1);
  s = resolve(s, { kind: "engagement" });
  assert.equal(member(s, TRISH).horror, 1);
  s = step(s, { type: "act", kind: "engage", target: deep.id });
  assert.equal(en(s, deep.id).engagedWith, JOE);
  assert.equal(member(s, JOE).horror, 1);
});
test("Dreams of R'lyeh reduces willpower and sanity during its own removal test", () => {
  let s = ready([JOE]);
  const initial = sanity(s);
  s = draw(s, Z.dreams);
  assert.equal(sanity(s), initial - 1);
  assert.equal(stats(s, "willpower"), 1);
  assert.equal(canAct(s, "removeThreat", Z.dreams, JOE), null);
  s = begin(s, "removeThreat", JOE, Z.dreams);
  assert.equal(s.test?.base, 1);
  assert.equal(s.test?.difficulty, 3);
  assert.equal(s.player.actions, 2);
  s = finish(s);
  assert.deepEqual(s.player.threats, [Z.dreams]);
  const guts = give(s, C(90));
  s = begin(s, "removeThreat", JOE, Z.dreams);
  s = step(s, { type: "commit", id: guts.id });
  s = settle(finish(s));
  assert.equal(s.player.actions, 1);
  assert.deepEqual(s.player.threats, []);
  assert.equal(sanity(s), initial);
  assert.equal(stats(s, "willpower"), 2);
  assert.equal(s.encounterDiscard.at(-1), Z.dreams);
});
test("Two Dreams of R'lyeh stack, and a teammate can clear one per successful action", () => {
  let s = ready([DEXTER, JOE]);
  const joe = member(s, JOE);
  joe.threats.push(Z.dreams, Z.dreams);
  assert.equal(stats(s, "willpower", "", joe), 0);
  s = finish(begin(s, "removeThreat", JOE, Z.dreams));
  assert.deepEqual(member(s, JOE).threats, [Z.dreams]);
  assert.equal(member(s, DEXTER).actions, 2);
  assert.deepEqual(s.encounterDiscard, [Z.dreams]);
});
test("Dreams of R'lyeh immediately defeats an investigator left with no remaining sanity", () => {
  let s = ready();
  s.player.horror = sanity(s) - 1;
  s = draw(s, Z.dreams);
  assert.equal(s.status, "resolution");
  assert.equal(s.player.status, "defeated");
});
test("Attachment validation rejects non-boolean Door and Fog fields", () => {
  const s = ready();
  for (const key of ["fog", "lockedDoor"]) {
    const copy = structuredClone(s);
    Object.assign(location(copy), { [key]: 1 });
    assert.equal(validSave(copy), false);
  }
});
