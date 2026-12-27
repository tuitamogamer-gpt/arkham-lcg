import assert from "node:assert/strict";
import test from "node:test";
import { reduceGame as step } from "./helpers";
import {
  ready,
  begin,
  play,
  reveal,
  finish,
  inPlay,
  equip,
  enemy,
  give,
  resolve,
  choose,
  settle,
} from "./upgradeFixtures";
import { card, code as C } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  availableConnections,
  canAct,
  canCommit,
  canPlay,
  enemyFight,
  fastOptions,
  parleyAction,
  party,
  printedInvestigator,
  reduceGame as raw,
  skillBoost,
  stats,
  testValue,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { validSave, decodeSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import type { GameState, Skill } from "../src/game/types";

const SKIDS = "01003",
  AGNES = "01004",
  LAM = "01010",
  DEBTS = "01011",
  HEIRLOOM = "01012",
  MEMORY = "01013",
  BLADE = "01044",
  BURGLARY = "01045",
  POCKETS = "01046",
  DERRINGER = "01047",
  LEO = "01048",
  KNOCKS = "01049",
  ELUSIVE = "01050",
  BACKSTAB = "01051",
  SNEAK = "01052",
  OPPORTUNIST = "01053",
  LEO1 = "01054",
  CAT = "01055",
  GAMBLE = "01056",
  STREAK = "01057",
  KNOWLEDGE = "01058",
  ROSARY = "01059",
  SHRIVELLING = "01060",
  SCRYING = "01061",
  STUDIES = "01062",
  INITIATE = "01063",
  FLAME = "01064",
  WARD = "01065",
  LIGHT = "01066",
  FEARLESS = "01067",
  WIPE = "01068",
  LIGHT2 = "01069",
  SHADOWS = "01070",
  STATUE = "01071";
const ROOM = C(113),
  DORMS = C(117),
  HALL = C(118),
  LIBRARY = C(120),
  ELITE = C(114),
  HOUND = C(122),
  CANTOR = C(121);
const rogue = (token = "0") => ready([SKIDS], [token]);
const mystic = (token = "0") => ready([AGNES], [token]);
const activate = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const drawn = (s: GameState, code: string) => {
  s.player.deck.unshift({ code, id: `top-${s.nextId++}` });
  return resolve(s, { kind: "draw" });
};
const testSkill = (s: GameState, skill: Skill, difficulty = 2) =>
  resolve(s, { kind: "test", skill, difficulty, title: "Test" });
const done = (s: GameState) => step(s, { type: "resolve" });
const commit = (s: GameState, id: string) => step(s, { type: "commit", id });
const end = (s: GameState) => step(s, { type: "endTurn" });
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const result = decodeSave(json);
  assert.ok(result);
  return result;
}
function expose(s: GameState) {
  for (const l of s.locations) {
    l.active = true;
    l.revealed = true;
  }
}
function discardHas(s: GameState, code: string) {
  return s.player.discard.some((c) => c.code === code);
}
function fastWindow(s: GameState, kind: string) {
  s = raw(s, { type: "reveal" });
  const act = fastOptions(s).find(
    (o) => o.action.type === "act" && o.action.kind === kind,
  );
  assert.ok(act, `Missing Fast option ${kind}`);
  return step(s, { type: "fast", id: act.id });
}

test("Skids buys one action per turn even when no normal actions remain", () => {
  let s = rogue();
  s.player.actions = 0;
  s = begin(s, "skids");
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.actionsTaken, 0);
  assert.ok(canAct(s, "skids"));
  s = end(s);
  assert.equal(s.round, 2);
  assert.equal(canAct(s, "skids"), null);
  s.player.resources = 1;
  assert.ok(canAct(s, "skids"));
  assert.ok(canAct(mystic(), "skids"));
});
test("Skids can spend in his test window but another player's test does not start his turn", () => {
  let s = begin(rogue(), "investigate");
  s = fastWindow(s, "skids");
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 8);
  assert.equal(s.test?.stage, "revealed");
  s = begin(ready([AGNES, SKIDS]), "investigate");
  s = raw(s, { type: "reveal" });
  assert.ok(
    !fastOptions(s).some(
      (o) => o.action.type === "act" && o.action.kind === "skids",
    ),
  );
});
test("Skids elder sign grants +2 and only rewards a successful test", () => {
  for (const difficulty of [4, 5]) {
    let s = reveal(testSkill(rogue("elder_sign"), "willpower", difficulty));
    assert.equal(s.test?.modifier, 2);
    s = finish(s);
    assert.equal(s.player.resources, difficulty === 4 ? 12 : 10);
  }
  const s = rogue();
  enemy(s, "01103", { owner: SKIDS });
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
  assert.ok(canAct(s, "skids"));
});
test("On the Lam is offered before paying for a first action and protects all round", () => {
  let s = rogue();
  const c = give(s, LAM);
  assert.match(canPlay(s, c.id)!, /reaction/i);
  const en = enemy(s);
  s = begin(s, "resource");
  assert.equal(s.decision?.title, card(LAM).name);
  assert.equal(s.player.resources, 10);
  s = choose(reload(s), "play");
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.actions, 3);
  assert.ok(discardHas(s, LAM));
  s = begin(s, "resource");
  for (const source of ["enemy", "retaliate", "opportunity", "effect"])
    s = resolve(s, { kind: "attack", id: en.id, source });
  assert.equal(s.player.damage + s.player.horror, 0);
  s = end(s);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.ok(!s.player.flags.onTheLam);
});
test("On the Lam never blocks Elite attacks and declining consumes its timing", () => {
  let s = rogue();
  give(s, LAM);
  s = choose(begin(s, "resource"), "play");
  const en = enemy(s, ELITE);
  s = resolve(s, { kind: "attack", id: en.id, source: "opportunity" });
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  s = rogue();
  give(s, LAM);
  s = begin(choose(begin(s, "resource"), "skip"), "resource");
  assert.equal(s.player.resources, 11);
  assert.ok(s.player.hand.some((c) => c.code === LAM));
});
test("Hospital Debts stays in the threat area and preserves payment progress across rounds", () => {
  let s = drawn(rogue(), DEBTS);
  assert.deepEqual(s.player.threats, [DEBTS]);
  assert.equal(s.player.hand.length, 0);
  s = activate(s, "debts", SKIDS);
  s = activate(s, "debts", SKIDS);
  assert.equal(s.player.flags.game_hospitalPaid, 2);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 3);
  assert.ok(canAct(s, "debts", SKIDS));
  s = end(reload(s));
  assert.equal(s.player.flags.game_hospitalPaid, 2);
  assert.equal(canAct(s, "debts", SKIDS), null);
});
test("A teammate can contribute to local Hospital Debts from a Fast window", () => {
  let s = ready([AGNES, SKIDS]);
  s.companions[0].threats.push(DEBTS);
  s = fastWindow(begin(s, "investigate"), "debts");
  assert.equal(s.player.code, AGNES);
  assert.equal(s.player.resources, 9);
  assert.equal(s.companions[0].resources, 10);
  assert.equal(s.companions[0].flags.game_hospitalPaid, 1);
  s = finish(s);
  s.companions[0].location = DORMS;
  assert.ok(canAct(s, "debts", SKIDS));
});
test("Hospital Debts reduces XP by 2 only if drawn and fewer than 6 resources remain on it", () => {
  const xp = (n?: number) => {
    let s = rogue();
    if (n !== undefined) {
      s = drawn(s, DEBTS);
      s.player.flags.game_hospitalPaid = n;
    }
    return resolve(s, { kind: "finish", source: "saved" }).player.xp;
  };
  assert.equal(xp() - xp(5), 2);
  assert.equal(xp(), xp(6));
});

test("Agnes counts only horror placed on her for elder sign and damage", () => {
  let s = mystic();
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
  const en = enemy(s);
  const rosary = equip(s, ROSARY);
  s = choose(resolve(s, { kind: "damage", horror: 1 }), rosary.id);
  assert.ok(!s.decision);
  assert.equal(s.player.horror, 0);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
  s = resolve(s, { kind: "damage", direct: true, horror: 2 });
  assert.equal(s.decision?.title, card(AGNES).name);
  s = choose(reload(s), en.id);
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 2);
  s = resolve(s, { kind: "damage", direct: true, horror: 1 });
  assert.ok(!s.decision);
  s.phase = "enemy";
  s = resolve(s, { kind: "damage", direct: true, horror: 1 });
  s = choose(s, en.id);
  assert.equal(s.enemies[0].damage, 2);
});
test("Agnes may decline and choose a different horror trigger in this phase", () => {
  let s = mystic();
  const en = enemy(s);
  const immune = enemy(s, "60553");
  const away = enemy(s, HOUND, { location: DORMS });
  s = resolve(s, { kind: "damage", horror: 1 });
  assert.ok(
    !s.decision?.choices.some((c) => [away.id, immune.id].includes(c.id)),
  );
  s = choose(s, "skip");
  s = choose(resolve(s, { kind: "damage", horror: 1 }), en.id);
  assert.equal(s.enemies[0].damage, 1);
});
test("Heirloom draws optionally after spell assets, spell events and reaction spells", () => {
  let s = play(mystic(), HEIRLOOM);
  s = play(s, SHRIVELLING);
  assert.equal(s.decision?.title, card(HEIRLOOM).name);
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 1);
  s = choose(play(s, MEMORY), "skip");
  assert.equal(s.player.hand.length, 1);
  give(s, WARD);
  s = choose(resolve(s, { kind: "revelation", code: "01163" }), "ward");
  assert.equal(s.decision?.title, card(HEIRLOOM).name);
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.player.horror, 1);
  assert.ok(discardHas(s, WARD));
});
test("Heirloom ignores non-spells and committing spells", () => {
  let s = mystic();
  equip(s, HEIRLOOM);
  s = play(s, STUDIES);
  assert.ok(!s.decision);
  const c = give(s, WARD);
  s = done(reveal(commit(testSkill(s, "willpower"), c.id)));
  assert.ok(!s.decision);
  assert.equal(s.player.hand.length, 0);
});
test("Dark Memory stays in hand when drawn and inflicts 2 horror every turn held", () => {
  let s = drawn(mystic(), MEMORY);
  assert.ok(s.player.hand.some((c) => c.code === MEMORY));
  assert.equal(s.player.horror, 0);
  s = end(s);
  assert.equal(s.player.horror, 2);
  assert.ok(s.player.hand.some((c) => c.code === MEMORY));
  assert.equal(s.doom, 1);
});
test("Playing Dark Memory pays 2 resources and immediately checks agenda advancement", () => {
  let s = mystic();
  s.doom = 3;
  s = play(s, MEMORY);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
  assert.equal(s.test?.source, "agenda1");
  s = finish(reveal(s));
  assert.ok(discardHas(s, MEMORY));
  assert.equal(s.agenda, 2);
  assert.equal(s.doom, 0);
});

for (const code of [BLADE, DERRINGER]) {
  for (const margin of [1, 2])
    test(`${card(code).name} deals ${margin} damage on a margin of ${margin}`, () => {
      let s = rogue(String(margin - (code === BLADE ? 1 : 3)));
      s = play(s, code);
      assert.equal(s.player.actions, code === BLADE ? 3 : 2);
      const weapon = inPlay(s, code)!;
      const en = enemy(s);
      s = reveal(begin(s, "fight", weapon.id, en.id));
      assert.equal(s.test?.margin, margin);
      s = finish(s);
      assert.equal(s.enemies[0].damage, margin);
      if (code === DERRINGER) assert.equal(s.player.assets[0].uses, 2);
    });
}
test("The .41 Derringer spends ammunition even on a miss and cannot fire empty", () => {
  let s = rogue("auto_fail");
  const a = equip(s, DERRINGER, { uses: 1 });
  const en = enemy(s);
  s = finish(reveal(begin(s, "fight", a.id, en.id)));
  assert.equal(inPlay(s, DERRINGER)?.uses, 0);
  assert.ok(canAct(s, "fight", en.id, a.id));
  assert.equal(s.enemies[0].damage, 0);
});
for (const token of ["0", "auto_fail"])
  test(`Burglary exhausts and replaces discovery on ${token}`, () => {
    let s = play(rogue(token), BURGLARY);
    const a = inPlay(s, BURGLARY)!;
    s = finish(reveal(begin(s, "investigate", a.id)));
    assert.equal(s.player.resources, token === "0" ? 12 : 9);
    assert.equal(s.player.clues, 0);
    assert.equal(s.locations[0].clues, 6);
    assert.ok(inPlay(s, BURGLARY)?.exhausted);
    assert.ok(canAct(s, "investigate", undefined, a.id));
  });
test("Pickpocketing exhausts to draw after an evasion and can be declined", () => {
  let s = rogue();
  equip(s, POCKETS);
  for (const choice of ["skip", "use", null]) {
    const en = enemy(s);
    s = done(reveal(activate(s, "evade", en.id)));
    if (choice) s = choose(s, choice);
    else assert.ok(!s.decision);
  }
  assert.equal(s.player.hand.length, 1);
  assert.ok(inPlay(s, POCKETS)?.exhausted);
});
for (const code of [LEO, LEO1])
  test(`Leo De Luca (${card(code).xp}) grants one action as soon as he enters and on later turns`, () => {
    let s = play(rogue(), code);
    assert.equal(s.player.actions, 3);
    assert.equal(s.player.resources, code === LEO ? 4 : 5);
    s = begin(s, "resource");
    assert.equal(s.player.actions, 2);
    s = end(s);
    s = begin(s, "resource");
    assert.equal(s.player.actions, 3);
  });
for (const code of [KNOCKS, STUDIES])
  test(`${card(code).name} pays 1 for +1 only on the two printed skills`, () => {
    for (const skill of [
      "willpower",
      "intellect",
      "combat",
      "agility",
    ] as Skill[]) {
      let s = rogue();
      const a = equip(s, code);
      assert.equal(a.uses, 0);
      s = testSkill(s, skill);
      const allowed =
        code === KNOCKS ? ["combat", "agility"] : ["willpower", "intellect"];
      assert.equal(!!skillBoost(s, a), allowed.includes(skill));
      const initial = testValue(s);
      s = step(s, { type: "boost", id: a.id });
      const amount = Number(allowed.includes(skill));
      assert.equal(testValue(s), initial + amount);
      assert.equal(s.player.resources, 10 - amount);
    }
  });
test("Elusive moves across the map to a revealed empty location and disengages all enemies", () => {
  let s = rogue();
  expose(s);
  enemy(s);
  enemy(s, CANTOR);
  enemy(s, HOUND, { location: HALL, engaged: false, engagedWith: undefined });
  s.locations.find((l) => l.code === DORMS)!.revealed = false;
  assert.ok(!availableConnections(s).includes(LIBRARY));
  s = play(s, ELUSIVE);
  assert.ok(
    s.decision?.choices.every((c) => ![ROOM, DORMS, HALL].includes(c.id)),
  );
  s = choose(s, LIBRARY);
  assert.equal(s.player.location, LIBRARY);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.ok(s.enemies.every((en) => !en.engaged));
});
test("Elusive and Sneak Attack cannot be paid with no legal target", () => {
  const s = rogue();
  enemy(s);
  assert.ok(canPlay(s, give(s, ELUSIVE).id));
  assert.ok(canPlay(s, give(s, SNEAK).id));
});
test("Backstab fights with agility for 3 damage and never uses the XP return rule", () => {
  let s = rogue("+1");
  enemy(s);
  s = play(s, BACKSTAB);
  assert.equal(s.test?.skill, "agility");
  assert.equal(s.player.resources, 7);
  assert.equal(s.player.damage + s.player.horror, 0);
  s = finish(reveal(s));
  assert.equal(s.enemies.length, 0);
  assert.ok(discardHas(s, BACKSTAB));
  s = end(s);
  assert.ok(discardHas(s, BACKSTAB));
});
test("Sneak Attack deals 2 damage only to an exhausted enemy at your location", () => {
  let s = rogue();
  enemy(s, HOUND, { exhausted: true, engaged: false, engagedWith: undefined });
  enemy(s, HOUND, {
    exhausted: true,
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  s = play(s, SNEAK);
  assert.deepEqual(
    s.enemies.map((e) => e.damage),
    [2, 0],
  );
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
});
test("Opportunist is restricted to its owner and returns only for a margin of at least 3", () => {
  for (const n of [2, 3]) {
    let s = rogue(String(n - 2));
    const c = give(s, OPPORTUNIST);
    s = finish(reveal(commit(begin(s, "investigate"), c.id)));
    assert.equal(
      s.player.hand.some((x) => x.id === c.id),
      n === 3,
    );
  }
  let s = ready([AGNES, SKIDS]);
  const other = give(s, OPPORTUNIST, s.companions[0]);
  s = begin(s, "investigate");
  assert.equal(canCommit(s, other.id), false);
});
test("Cat Burglar adds agility and moves only to connecting locations without an opportunity attack", () => {
  let s = rogue();
  expose(s);
  const a = equip(s, CAT);
  assert.equal(stats(s, "agility"), 5);
  enemy(s);
  enemy(s, CANTOR);
  s = activate(s, "catBurglar", a.id);
  assert.equal(s.player.location, DORMS);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.ok(inPlay(s, CAT)?.exhausted);
  assert.ok(s.enemies.every((en) => !en.engaged && en.location === ROOM));
  assert.ok(canAct(s, "catBurglar", a.id));
});
test("Sure Gamble changes a negative modifier before success is calculated and survives a reload", () => {
  let s = rogue("-2");
  give(s, GAMBLE);
  s = reveal(begin(s, "investigate"));
  assert.equal(s.decision?.title, "Sure Gamble");
  s = choose(reload(s), "0");
  assert.equal(s.test?.modifier, 2);
  assert.equal(s.test?.margin, 3);
  assert.deepEqual(s.test?.tokens, ["-2"]);
  s = finish(s);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.clues, 1);
  assert.ok(discardHas(s, GAMBLE));
});
test("Sure Gamble may be declined and cannot trigger for zero, positive, auto-fail, or unaffordable tokens", () => {
  for (const token of ["-2", "0", "+1", "auto_fail", "-1"]) {
    let s = rogue(token);
    if (token === "-1") s.player.resources = 1;
    give(s, GAMBLE);
    s = reveal(begin(s, "investigate"));
    if (token === "-2") s = choose(s, "skip");
    assert.ok(!s.decision);
    assert.equal(s.test?.modifier, Number(token) || 0);
    assert.equal(s.player.hand[0].code, GAMBLE);
  }
});
test("Hot Streak costs 3 resources before gaining 10", () => {
  let s = rogue();
  s.player.resources = 2;
  const c = give(s, STREAK);
  assert.ok(canPlay(s, c.id));
  s.player.resources = 3;
  s = step(s, { type: "play", id: c.id });
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.actions, 2);
});

test("Forbidden Knowledge exhausts as a Fast ability, inflicting horror before the resource", () => {
  let s = play(mystic(), KNOWLEDGE);
  const a = inPlay(s, KNOWLEDGE)!;
  assert.equal(a.uses, 4);
  const en = enemy(s);
  s = activate(s, "forbiddenKnowledge", a.id);
  assert.equal(s.decision?.title, card(AGNES).name);
  assert.equal(s.player.resources, 10);
  s = choose(s, en.id);
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.horror, 1);
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.assets[0].uses, 3);
  assert.ok(canAct(s, "forbiddenKnowledge", a.id));
});
test("Forbidden Knowledge spends its final secret in a skill window and leaves play", () => {
  let s = mystic();
  equip(s, KNOWLEDGE, { uses: 1 });
  s = fastWindow(begin(s, "investigate"), "forbiddenKnowledge");
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.horror, 1);
  assert.equal(s.test?.stage, "revealed");
  assert.ok(!inPlay(s, KNOWLEDGE));
  assert.ok(discardHas(s, KNOWLEDGE));
});
test("Holy Rosary grants willpower and soaks two horror before defeat", () => {
  let s = play(mystic(), ROSARY);
  const id = inPlay(s, ROSARY)!.id;
  assert.equal(stats(s, "willpower"), 6);
  for (let i = 0; i < 2; i++)
    s = choose(resolve(s, { kind: "damage", horror: 1 }), id);
  assert.equal(s.player.horror, 0);
  assert.equal(stats(s, "willpower"), 5);
  assert.ok(discardHas(s, ROSARY));
});
for (const token of [
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "auto_fail",
  "elder_sign",
  "0",
])
  test(`Shrivelling uses willpower, spends a charge and resolves ${token} correctly`, () => {
    let s = mystic(token);
    const a = equip(s, SHRIVELLING, { uses: 1 });
    const en = enemy(s);
    s = reveal(begin(s, "fight", a.id, en.id));
    const horror = Number(!["0", "elder_sign"].includes(token));
    if (horror) s = choose(s, "skip");
    assert.equal(s.test?.skill, "willpower");
    assert.equal(s.test?.bonus, 0);
    assert.equal(s.player.horror, horror);
    const success = !!s.test?.success;
    s = finish(s);
    assert.equal(s.enemies[0].damage, success ? 2 : 0);
    assert.equal(inPlay(s, SHRIVELLING)?.uses, 0);
    assert.ok(canAct(s, "fight", en.id, a.id));
  });
test("Scrying reorders another investigator’s cards by physical copy and keeps pending order on reload", () => {
  let s = ready([AGNES, SKIDS]);
  const deck = s.companions[0].deck.map((c) => c.id);
  const a = equip(s, SCRYING);
  const before = activate(s, "scrying", a.id);
  s = choose(before, SKIDS);
  assert.equal(isUndoBarrier(before, s, { type: "choose", id: SKIDS }), true);
  assert.equal(s.decision?.choices.length, 3);
  s = choose(reload(choose(s, "2")), "0");
  assert.deepEqual(
    s.companions[0].deck.map((c) => c.id),
    deck,
  );
  s = choose(s, "1");
  assert.deepEqual(
    s.companions[0].deck.map((c) => c.id),
    [deck[2], deck[0], deck[1], ...deck.slice(3)],
  );
  assert.equal(inPlay(s, SCRYING)?.uses, 2);
  assert.ok(canAct(s, "scrying", a.id));
});
test("Scrying may order fewer than three available encounter cards without reshuffling", () => {
  let s = mystic();
  s.encounterDeck = [CANTOR, HOUND];
  s.encounterDiscard = ["01160"];
  const a = equip(s, SCRYING, { uses: 1 });
  s = choose(activate(s, "scrying", a.id), "encounter");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.label),
    [card(CANTOR).name, card(HOUND).name],
  );
  s = choose(choose(s, "1"), "0");
  assert.deepEqual(s.encounterDeck, [HOUND, CANTOR]);
  assert.deepEqual(s.encounterDiscard, ["01160"]);
  assert.equal(inPlay(s, SCRYING)?.uses, 0);
  s.player.assets[0].exhausted = false;
  assert.ok(canAct(s, "scrying", a.id));
});
test("Arcane Initiate adds doom on entry and searches the top three for a Spell, drawing it", () => {
  let s = play(mystic(), INITIATE);
  assert.equal(totalDoom(s), 1);
  assert.equal(s.doom, 0);
  const a = inPlay(s, INITIATE)!;
  s.player.deck[2].code = SHRIVELLING;
  s.player.deck[3].code = FLAME;
  const id = s.player.deck[2].id;
  s = activate(s, "initiate", a.id);
  assert.equal(s.player.actions, 2);
  assert.equal(s.decision?.choices.length, 1);
  s = choose(s, id);
  assert.equal(s.player.hand[0].id, id);
  assert.ok(canAct(s, "initiate", a.id));
  assert.equal(s.player.deck.length, 7);
  s = resolve(s, { kind: "discardAsset", id: a.id });
  assert.equal(totalDoom(s), 0);
});
test("Drawn to the Flame discovers two clues only after resolving the encounter drawn", () => {
  let s = mystic();
  s.encounterDeck = ["01163", HOUND];
  s = play(s, FLAME);
  assert.equal(s.test?.source, "01163");
  assert.equal(s.player.clues, 0);
  s = finish(reveal(s));
  assert.equal(s.player.clues, 2);
  assert.equal(s.locations[0].clues, 4);
  assert.deepEqual(s.encounterDeck, [HOUND]);
  assert.ok(discardHas(s, FLAME));
});
for (const ward of [WARD, C(65)])
  test(`Ward of Protection ${ward} cancels only a non-weakness treachery`, () => {
    let s = mystic();
    const c = give(s, ward);
    assert.ok(canPlay(s, c.id));
    s = drawn(s, DEBTS);
    assert.ok(!s.decision);
    assert.ok(s.player.threats.includes(DEBTS));
    s = resolve(s, { kind: "revelation", code: "01164" });
    s = choose(s, "ward");
    assert.ok(!s.player.threats.includes("01164"));
    assert.ok(s.encounterDiscard.includes("01164"));
    assert.ok(discardHas(s, ward));
    assert.equal(s.player.horror, 1);
    assert.equal(s.player.resources, 9);
    assert.equal(s.player.actions, 3);
  });
for (const light of [LIGHT, LIGHT2])
  for (const token of ["0", "skull", "auto_fail"])
    test(`Blinding Light (${card(light).xp}) evades with willpower, token ${token}`, () => {
      let s = mystic(token);
      enemy(s);
      s = play(s, light);
      assert.equal(s.test?.skill, "willpower");
      assert.equal(s.player.resources, light === LIGHT ? 8 : 9);
      assert.equal(s.player.damage, 0);
      s = reveal(s);
      if (light === LIGHT2 && token !== "0") s = choose(s, "skip");
      assert.equal(s.player.horror, Number(light === LIGHT2 && token !== "0"));
      assert.equal(s.player.actions, token === "0" ? 2 : 1);
      s = finish(s);
      assert.equal(
        s.enemies[0].damage,
        token === "auto_fail" ? 0 : light === LIGHT ? 1 : 2,
      );
      assert.equal(s.enemies[0].exhausted, token !== "auto_fail");
      assert.ok(discardHas(s, light));
    });
test("Original Fearless heals its owner for 1 even on a large success, unlike Fearless (2)", () => {
  for (const code of [FEARLESS, C(69)]) {
    let s = ready([AGNES, SKIDS]);
    s.player.horror = 2;
    s.companions[0].horror = 3;
    const c = give(s, code, s.companions[0]);
    s = finish(reveal(commit(testSkill(s, "willpower", 1), c.id)));
    assert.equal(s.player.horror, 2);
    assert.equal(s.companions[0].horror, code === FEARLESS ? 2 : 1);
  }
});
test("Fearless cannot heal on a failed test", () => {
  let s = mystic("auto_fail");
  s.player.horror = 3;
  const c = give(s, FEARLESS);
  s = finish(reveal(commit(testSkill(s, "willpower"), c.id)));
  assert.equal(s.player.horror, 3);
});

test("Mind Wipe keeps traits while blanking printed Aloof and the Whippoorwill penalty", () => {
  let s = mystic();
  give(s, WIPE);
  const en = enemy(s, C(166), {
    engaged: false,
    engagedWith: undefined,
    aloof: true,
  });
  assert.equal(stats(s, "willpower"), 4);
  s = choose(resolve(s, { kind: "investigation" }), en.id);
  assert.equal(stats(s, "willpower"), 5);
  assert.equal(s.enemies[0].engagedWith, AGNES);
  assert.ok(!s.enemies[0].aloof);
  assert.equal(s.player.resources, 9);
  assert.ok(discardHas(s, WIPE));
  s = reload(s);
  assert.ok(s.enemies[0].blanked);
  const broken = structuredClone(s);
  Object.assign(broken.enemies[0], { blanked: "yes" });
  assert.equal(validSave(broken), false);
  s = resolve(s, { kind: "investigation" });
  assert.ok(!s.enemies[0].blanked);
  assert.ok(s.enemies[0].aloof);
  assert.equal(stats(s, "willpower"), 4);
});
test("Mind Wipe cannot target Elite, immune or remote enemies", () => {
  const s = mystic();
  give(s, WIPE);
  enemy(s, ELITE);
  enemy(s, "60553");
  enemy(s, HOUND, { location: DORMS, engaged: false, engagedWith: undefined });
  assert.ok(!resolve(s, { kind: "investigation" }).decision);
});
test("Mind Wipe suppresses retaliate on failure and the Goat Spawn horror on defeat", () => {
  let s = mystic("auto_fail");
  give(s, WIPE);
  const en = enemy(s, "01180");
  s = choose(resolve(s, { kind: "investigation" }), en.id);
  s = finish(reveal(activate(s, "fight", en.id)));
  assert.equal(s.player.damage + s.player.horror, 0);
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 3 });
  assert.equal(s.player.horror, 0);
  assert.equal(s.enemies.length, 0);
});
test("Mind Wipe restores investigator text suppressed by Stubborn Detective", () => {
  let s = mystic();
  const en = enemy(s, "01103", { owner: AGNES });
  give(s, WIPE);
  assert.equal(printedInvestigator(s), "");
  s = choose(resolve(s, { kind: "investigation" }), en.id);
  assert.equal(printedInvestigator(s), AGNES);
  s = choose(resolve(s, { kind: "damage", horror: 1 }), en.id);
  assert.equal(s.enemies[0].damage, 1);
});
test("Mind Wipe on an enemy-phase Hellhound suppresses its asset discard but leaves its attack", () => {
  let s = rogue();
  const en = enemy(s);
  const a = equip(s, BLADE);
  give(s, WIPE);
  s = resolve(s, { kind: "enemyPhase", actor: "scenario" });
  assert.equal(s.phase, "enemy");
  s = choose(s, en.id);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, BLADE)?.id, a.id);
  assert.ok(!s.enemies[0].blanked);
});
test("Mind Wipe disables printed Parley and temporary enemy stat bonuses", () => {
  let s = mystic();
  const mob = enemy(s, "01101", { owner: AGNES });
  const byakhee = enemy(s, "01175");
  s.player.horror = 5;
  assert.ok(parleyAction(s, mob));
  assert.equal(enemyFight(s, byakhee), card(byakhee.code).enemy_fight! + 1);
  give(s, WIPE);
  give(s, WIPE);
  s = choose(choose(resolve(s, { kind: "investigation" }), mob.id), byakhee.id);
  assert.equal(parleyAction(s, s.enemies[0]), undefined);
  assert.equal(enemyFight(s, s.enemies[1]), card(byakhee.code).enemy_fight);
});
test("Mind Wipe disables the Nightgaunt double negative for the current phase", () => {
  let s = mystic("-2");
  const en = enemy(s, "01172");
  give(s, WIPE);
  s = choose(resolve(s, { kind: "investigation" }), en.id);
  s = reveal(activate(s, "evade", en.id));
  assert.equal(s.test?.modifier, -2);
});

test("Book of Shadows supports a third arcane asset and losing the book requires making room", () => {
  let s = play(mystic(), SHADOWS);
  const book = inPlay(s, SHADOWS)!;
  equip(s, SCRYING);
  equip(s, SHRIVELLING);
  s = play(s, SCRYING);
  assert.ok(!s.decision);
  assert.equal(s.player.assets.length, 4);
  s = resolve(s, { kind: "discardAsset", id: book.id });
  assert.match(s.decision?.title || "", /Make room/);
  s = settle(s);
  assert.equal(s.player.assets.length, 2);
});
test("Book of Shadows adds a charge beyond the initial amount to a Spell you control only", () => {
  let s = ready([AGNES, SKIDS]);
  const book = equip(s, SHADOWS);
  equip(s, STATUE);
  equip(s, SHRIVELLING, {}, s.companions[0]);
  assert.ok(canAct(s, "bookShadows", book.id));
  const spell = equip(s, SHRIVELLING);
  s = activate(s, "bookShadows", book.id);
  assert.equal(inPlay(s, SHRIVELLING)?.uses, spell.uses + 1);
  assert.equal(inPlay(s, STATUE)?.uses, 4);
  assert.equal(s.companions[0].assets[0].uses, 4);
  assert.equal(s.player.actions, 2);
  assert.ok(canAct(s, "bookShadows", book.id));
});
test("Original Grotesque Statue begins with four charges, the later version with three", () => {
  assert.equal(printedUses(STATUE), 4);
  assert.equal(printedUses("60421"), 3);
  assert.equal(inPlay(play(mystic(), STATUE), STATUE)?.uses, 4);
});
test("Grotesque Statue chooses one of two tokens, ignores the other, then discards when empty", () => {
  let s = ready([AGNES], ["auto_fail", "skull"]);
  const a = equip(s, STATUE, { uses: 1 });
  s = choose(reveal(begin(s, "investigate")), a.id);
  assert.equal(s.decision?.choices.length, 2);
  const choice = s.decision!.choices.find((c) =>
    c.label.startsWith("Resolve skull"),
  )!;
  s = choose(reload(s), choice.id);
  assert.deepEqual(s.test?.tokens, ["skull"]);
  assert.equal(s.player.horror, 0);
  assert.ok(!inPlay(s, STATUE));
  assert.ok(discardHas(s, STATUE));
});
