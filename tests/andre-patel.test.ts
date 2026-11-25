import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  fastOptions,
  health,
  party,
  reduceGame as raw,
  sanity,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// André Patel's investigator deck, card by card, against one-token chaos bags.
const ANDRE = "60351";
const EXIT = "60352",
  LINE = "60353",
  SCENE = "60354",
  WEIGHT = "60355",
  UNAWARE = "60356",
  STAGE = "60357",
  FAME = "60358",
  GRAPEVINE = "60359",
  RING = "60360",
  LOCKPICKS = "60361",
  MARCUS = "60362",
  CANE = "60363",
  SWEEP = "60364",
  DUES = "60365",
  QUICK = "60366",
  FALL = "60367",
  NOSES = "60368",
  STREET = "60369",
  DOOR = "60370",
  WATCH = "60371";
const CANTOR = C(121), // fight 2, health 2, evade 2, Retaliate
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  SERVANT = C(114), // Elite
  DORMS = C(117);

function ready(codes = [ANDRE], bag = ["0"]) {
  let s = createGame("easy", 60351, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 8 }, (_, i) => ({
      id: `draw-${p.code}-${i}`,
      code: C(89),
    }));
    p.discard = [];
  }
  s.locations.find((l) => l.code === s.player.location)!.clues = 6;
  s.bag = bag;
  return s;
}
let serial = 0;
const id = () => `fixture-${++serial}`;
function give(s: GameState, ...codes: string[]): Instance[] {
  const cards = codes.map((code) => ({ id: id(), code }));
  s.player.hand.push(...cards);
  return cards;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}): Asset {
  const a: Asset = {
    id: id(),
    code,
    exhausted: false,
    uses: printedUses(code),
    damage: 0,
    horror: 0,
    ...extra,
  };
  s.player.assets.push(a);
  return a;
}
function enemy(s: GameState, code: string, extra: Partial<Enemy> = {}): Enemy {
  const e: Enemy = {
    id: id(),
    code,
    location: s.player.location,
    damage: 0,
    exhausted: false,
    engaged: true,
    engagedWith: s.player.code,
    ...extra,
  };
  s.enemies.push(e);
  return e;
}
function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return step(s, { type: "choose", id: "go" });
}
const choose = (s: GameState, choice: string) =>
  step(s, { type: "choose", id: choice });
const finishTest = (s: GameState, ...commits: string[]) => {
  for (const c of commits) s = step(s, { type: "commit", id: c });
  s = step(s, { type: "reveal" });
  return step(s, { type: "resolve" });
};
const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};

test("André Patel is a Rogue with 7 health, 8 sanity and his released 35-card deck", () => {
  const andre = card(ANDRE);
  assert.deepEqual(
    [
      andre.skill_willpower,
      andre.skill_intellect,
      andre.skill_combat,
      andre.skill_agility,
    ],
    [2, 3, 2, 5],
  );
  const s = ready();
  assert.equal(health(s), 7);
  assert.equal(sanity(s), 8);
  const deck = STARTER_DECKS[ANDRE];
  assert.equal(deck.length, 35);
  for (const one of [EXIT, LINE, SCENE, WEIGHT, UNAWARE])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60357; n <= 60371; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  const fresh = createGame("standard", 3, [ANDRE]);
  assert.equal(fresh.player.deck.length, 30);
});

test("André may take an additional action after succeeding by 2 or more on his turn, once per round", () => {
  // "[reaction] After you succeed at a skill test by 2 or more during your
  // turn: You may take an additional action this turn. (Limit once per round.)"
  let s = ready([ANDRE], ["+1"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.test, null);
  assert.equal(s.decision?.title, "André Patel");
  s = choose(s, "action");
  assert.equal(s.player.actions, 3, "the spent action is given back");
  assert.ok(validSave(structuredClone(s)));
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.decision, null, "once per round");
  // By 1 only: nothing.
  let t = ready([ANDRE], ["0"]);
  t = step(t, { type: "act", kind: "investigate" });
  t = finishTest(t);
  assert.equal(t.player.clues, 1);
  assert.equal(t.decision, null);
});

test("André's elder sign is +2 and gains 1 resource", () => {
  let s = ready([ANDRE], ["elder_sign"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 2);
  assert.equal(s.player.resources, 11);
});

test("Know the Exit, Know the Line and Know the Scene gain 2 wild icons on their own kind of test", () => {
  let s = ready();
  const [exit, line, scene] = give(s, EXIT, LINE, SCENE);
  s = step(s, { type: "act", kind: "investigate" });
  // An investigation tests against a location, a scenario card.
  assert.deepEqual(
    [exit, line, scene].map((c) => commitValue(s, c.id)),
    [1, 3, 3],
  );
  s = finishTest(s);
  if (s.decision) s = choose(s, "skip");
  enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: s.enemies[0].id });
  assert.deepEqual(
    [exit, line, scene].map((c) => commitValue(s, c.id)),
    [3, 3, 1],
    "an attack on an encounter enemy is a test on a scenario card",
  );
  // A treachery's test is on a scenario card; a player weakness is not.
  let t = ready();
  const [line2] = give(t, LINE);
  t = resolve(t, {
    kind: "test",
    skill: "willpower",
    difficulty: 3,
    title: "Wild Compulsion",
    source: C(128),
  });
  assert.equal(commitValue(t, line2.id), 3);
});

test("Weight of the World costs 1 horror after a failed test and goes back into the deck", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  s.player.threats = [WEIGHT];
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.player.horror, 1);
  assert.deepEqual(s.player.threats, []);
  assert.ok(s.player.deck.some((c) => c.code === WEIGHT));
});

test("Unaware draws an encounter card the first time André fails on his turn, and leaves when that card is an enemy", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  s.player.threats = [UNAWARE];
  s.encounterDeck.unshift(HELLHOUND);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.ok(s.enemies.some((e) => e.code === HELLHOUND));
  assert.deepEqual(s.player.threats, []);
  assert.ok(s.player.discard.some((c) => c.code === UNAWARE));
  // Not an enemy: Unaware stays, and only the first failure counts.
  let t = ready([ANDRE], ["auto_fail"]);
  t.player.threats = [UNAWARE];
  t.encounterDeck.unshift(C(128));
  t = step(t, { type: "act", kind: "investigate" });
  t = finishTest(t);
  if (t.test) t = finishTest(t);
  while (t.decision) t = choose(t, t.decision.choices[0].id);
  assert.deepEqual(t.player.threats, [UNAWARE]);
  const deck = t.encounterDeck.length;
  t = step(t, { type: "act", kind: "investigate" });
  t = finishTest(t);
  assert.equal(t.encounterDeck.length, deck, "only the first failure");
});

test("Center Stage adds 1 for each action André has spent this round", () => {
  let s = ready();
  const stage = equip(s, STAGE, { uses: 1 });
  s = step(s, { type: "act", kind: "resource" });
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const option = fastOptions(s).find((o) => o.id.includes("stage:"));
  assert.ok(option);
  assert.match(option!.label, /\+2/);
  s = raw(s, { type: "fast", id: option!.id });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  assert.equal((s.test || s.window!.test!).bonus, 2);
  assert.equal(inPlay(s, STAGE), undefined, "no renown left: discarded");
  assert.ok(s.player.discard.some((c) => c.id === stage.id));
});

test("Fame parleys an enemy at André's location for 2 resources", () => {
  let s = ready();
  const fame = equip(s, FAME, { uses: 1 });
  assert.match(canAct(s, "fame", fame.id)!, /enemy at your location/);
  enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "fame", target: fame.id });
  assert.equal(s.player.resources, 12);
  assert.equal(s.player.damage, 0, "a Parley provokes no attack");
  assert.equal(inPlay(s, FAME), undefined);
});

test("The Grapevine moves André to an enemy up to 2 connections away and engages it", () => {
  let s = ready();
  const vine = equip(s, GRAPEVINE);
  open(s, DORMS);
  const hound = enemy(s, HELLHOUND, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  assert.equal(canAct(s, "grapevine", vine.id, hound.id), null);
  s = step(s, {
    type: "act",
    kind: "grapevine",
    target: vine.id,
    source: hound.id,
  });
  assert.equal(s.player.location, DORMS);
  assert.equal(foe(s, hound)!.engagedWith, ANDRE);
  assert.equal(inPlay(s, GRAPEVINE)!.uses, 2);
  assert.equal(inPlay(s, GRAPEVINE)!.exhausted, true);
});

test("Extravagant Ring adds 2 when André would succeed, enough for his extra action", () => {
  let s = ready();
  equip(s, RING);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Extravagant Ring");
  s = choose(s, "boost");
  assert.equal(s.test!.margin, 3);
  s = step(s, { type: "resolve" });
  assert.equal(s.decision?.title, "André Patel");
  assert.equal(inPlay(s, RING)!.uses, 2);
});

test("Lockpicks add agility to intellect and are discarded unless André succeeds by 2", () => {
  let s = ready();
  const picks = equip(s, LOCKPICKS);
  s = step(s, { type: "act", kind: "investigate", source: picks.id });
  assert.equal(s.test!.addedSkill, "agility");
  s = finishTest(s);
  assert.ok(inPlay(s, LOCKPICKS), "3 + 5 against 2 succeeds by 6");
  let t = ready([ANDRE], ["-5"]);
  const close = equip(t, LOCKPICKS);
  t = step(t, { type: "act", kind: "investigate", source: close.id });
  t = finishTest(t);
  while (t.decision) t = choose(t, t.decision.choices[0].id);
  assert.equal(inPlay(t, LOCKPICKS), undefined, "8 - 5 succeeds by only 1");
});

test("Marcus Sengstacke gives 1 more resource in upkeep and takes 1 horror after André fails", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  equip(s, MARCUS);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(inPlay(s, MARCUS)!.horror, 1);
  s.encounterDeck = [];
  s = resolve(s, { kind: "readyCards", actor: "scenario" });
  assert.equal(s.player.resources, 12, "1 and 1 more");
});

test("Polished Cane adds agility to combat and may evade a non-Elite enemy after a strong hit", () => {
  let s = ready();
  const cane = equip(s, CANE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: cane.id,
  });
  assert.equal(s.test!.addedSkill, "agility");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Polished Cane");
  s = choose(s, "evade");
  assert.equal(foe(s, hound)!.damage, 1);
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(inPlay(s, CANE)!.exhausted, true);
});

test("Clean Sweep investigates with +2 and may move after the last clue", () => {
  let s = ready();
  const [sweep] = give(s, SWEEP);
  open(s, DORMS);
  here(s).clues = 1;
  s = step(s, { type: "play", id: sweep.id });
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  while (s.decision?.title === "André Patel") s = choose(s, "skip");
  assert.equal(s.decision?.title, "Clean Sweep");
  s = choose(s, DORMS);
  assert.equal(s.player.location, DORMS);
});

test("Pay Your Dues costs X, disengages the enemy and makes it aloof until the round ends", () => {
  let s = ready();
  const [dues] = give(s, DUES);
  enemy(s, SERVANT);
  assert.match(canPlay(s, dues.id)!, /non-Elite/);
  const hound = enemy(s, HELLHOUND, { damage: 1 });
  s = step(s, { type: "play", id: dues.id });
  assert.equal(s.player.resources, 8, "X is 2, its remaining health");
  assert.equal(s.player.clues, 1);
  const calm = foe(s, hound)!;
  assert.equal(calm.engaged, false);
  assert.equal(calm.aloof, true);
  assert.match(canAct(s, "fight", hound.id, undefined) || "", /aloof|another/i);
  s = resolve(s, { kind: "engagement" });
  assert.equal(foe(s, hound)!.engaged, false, "it does not engage");
  assert.ok(validSave(structuredClone(s)));
  // When the round ends it is no longer aloof and engages at once.
  s.encounterDeck = [];
  s = resolve(s, { kind: "newRound", actor: "scenario" });
  assert.equal(foe(s, hound)!.aloof, undefined);
  assert.equal(foe(s, hound)!.engagedWith, ANDRE);
});

test("Quick Exit evades with +2 and keeps a non-Elite enemy exhausted after a strong evasion", () => {
  let s = ready();
  const [quick] = give(s, QUICK);
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "play", id: quick.id });
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  while (s.decision) s = choose(s, "skip");
  assert.equal(foe(s, cantor)!.skipReady, true);
});

test("A Sudden Fall fights with +2 and +1 damage against an exhausted enemy", () => {
  let s = ready();
  const [fall] = give(s, FALL);
  const hound = enemy(s, HELLHOUND, {
    exhausted: true,
    engaged: false,
    engagedWith: undefined,
  });
  s = step(s, { type: "play", id: fall.id });
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Right Under Their Noses discovers a clue after a successful evasion, nearby after a strong one", () => {
  let s = ready();
  give(s, NOSES);
  const dorms = open(s, DORMS);
  dorms.clues = 2;
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "evade", target: cantor.id });
  s = finishTest(s);
  // Both reactions answer the strong evasion; André resolves the event first.
  if (s.decision?.title === "Choose test reaction order")
    s = choose(s, s.decision.choices.find((c) => /Noses/.test(c.label))!.id);
  assert.equal(s.decision?.title, "Right Under Their Noses");
  assert.ok(s.decision!.choices.some((c) => c.id === DORMS));
  s = choose(s, DORMS);
  assert.equal(s.player.clues, 1);
  assert.equal(s.locations.find((l) => l.code === DORMS)!.clues, 1);
  assert.equal(s.player.resources, 8);
});

test("Easy Street gains a wild icon for every 3 resources, only on André's own test", () => {
  let s = ready([ANDRE, C(4)]);
  const [street] = give(s, STREET);
  s.player.resources = 7;
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, street.id), 3, "1 printed, 2 for 6 resources");
  let t = ready([C(4), ANDRE]);
  const andre = party(t).find((p) => p.code === ANDRE)!;
  andre.hand.push({ id: "street", code: STREET });
  t = step(t, { type: "act", kind: "investigate" });
  assert.equal(commitValue(t, "street"), 0);
});

test("Out the Door gains 2 when committed and loses 2 if the test fails", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  const [door] = give(s, DOOR);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: door.id });
  assert.equal(s.player.resources, 12);
  const kept = step(s, { type: "commit", id: door.id });
  assert.equal(kept, s, "a paid commitment cannot be taken back");
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  assert.equal(s.player.resources, 10);
});

test("“Watch this!” wagers up to 3 resources and doubles them after a success by 1 or more", () => {
  let s = ready();
  const [watch] = give(s, WATCH);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = step(s, { type: "commit", id: watch.id });
  assert.equal(s.decision?.title, "“Watch this!”");
  s = choose(s, "3");
  assert.equal(s.player.resources, 7);
  assert.equal(s.test!.wagers![watch.id], 3);
  assert.equal(
    step(s, { type: "commit", id: watch.id }),
    s,
    "a paid commitment cannot be taken back",
  );
  // Combat 2 + 1 against fight 2: success by 1.
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  while (s.decision) s = choose(s, s.decision.choices[0].id);
  assert.equal(s.player.resources, 13);
});

test("review: Out the Door never takes resources below 0", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  const [door] = give(s, DOOR);
  s.player.resources = 0;
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 3,
    title: "Wild Compulsion",
    source: C(128),
  });
  s = step(s, { type: "commit", id: door.id });
  assert.equal(s.player.resources, 2);
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  for (let n = 0; n < 10 && s.decision; n++)
    s = choose(s, s.decision.choices[0].id);
  assert.ok(s.player.resources >= 0);
  assert.ok(validSave(structuredClone(s)));
});

test("review: Becky may attack an aloof enemy by exhausting herself", () => {
  let s = ready(["60151", ANDRE]);
  const becky = equip(s, "60152");
  const cantor = enemy(s, CANTOR, {
    engaged: false,
    engagedWith: undefined,
    aloof: true,
  });
  assert.equal(
    canAct(s, "fight", cantor.id),
    "This enemy is aloof: it cannot be attacked unless it is engaged.",
  );
  assert.equal(canAct(s, "fight", cantor.id, becky.id), null);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: becky.id,
  });
  assert.equal(inPlay(s, "60152")!.exhausted, true);
  assert.equal(s.test!.ignoreRetaliate, true);
});
