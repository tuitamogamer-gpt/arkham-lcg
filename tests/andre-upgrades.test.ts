import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  fastOptions,
  health,
  party,
  reduceGame as raw,
  sanity,
  stats,
} from "../src/game/engine";
import { code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { upgradeChoices, validCampaignDeck } from "../src/game/progression";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// André Patel's upgrade cards, card by card, against one-token chaos bags.
const ANDRE = "60351";
const MARCUS0 = "60362";
const LOCKPICKS1 = "60372",
  DOOR1 = "60373",
  VINE2 = "60374",
  MARCUS2 = "60375",
  SWEEP2 = "60376",
  QUICK2 = "60377",
  FALL2 = "60378",
  FAN = "60379",
  TONGUE = "60380",
  WELL = "60381",
  NOSES3 = "60382",
  CONTINGENCY = "60383",
  CLOCK = "60384";
const CANTOR = C(121), // fight 2, health 2, evade 2, Retaliate
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  DORMS = C(117);

function ready(codes = [ANDRE], bag = ["0"]) {
  let s = createGame("easy", 60351, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 5;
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

test("André's pack offers one copy of each Exceptional relic and two of the rest", () => {
  const starter = STARTER_DECKS[ANDRE];
  const choices = upgradeChoices(ANDRE, starter, 30).map((c) => c.code);
  for (const code of [FAN, CLOCK, MARCUS2, NOSES3])
    assert.ok(choices.includes(code));
  const deck = [...starter];
  deck.splice(deck.indexOf("60369"), 1, FAN);
  assert.ok(validCampaignDeck(ANDRE, deck));
  deck.splice(deck.indexOf("60369"), 1, FAN);
  assert.equal(validCampaignDeck(ANDRE, deck), false, "Exceptional: 1 copy");
});

test("Lockpicks (1) loses a supply instead of being discarded, and goes with its last supply", () => {
  // "Uses (3 supplies). If there are no supplies on Lockpicks, discard it.
  // ... If you do not succeed by at least 2, remove 1 supply from Lockpicks."
  let s = ready([ANDRE], ["auto_fail"]);
  const picks = equip(s, LOCKPICKS1, { uses: 2 });
  s = step(s, { type: "act", kind: "investigate", source: picks.id });
  assert.equal(s.test!.addedSkill, "agility");
  s = finishTest(s);
  assert.equal(inPlay(s, LOCKPICKS1)!.uses, 1);
  inPlay(s, LOCKPICKS1)!.exhausted = false;
  s = step(s, { type: "act", kind: "investigate", source: picks.id });
  s = finishTest(s);
  assert.ok(!inPlay(s, LOCKPICKS1));
  assert.ok(s.player.discard.some((c) => c.code === LOCKPICKS1));
});

test("Out the Door (1) gains 4 resources when committed and loses 4 if the test fails", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  const [door] = give(s, DOOR1);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: door.id });
  assert.equal(s.player.resources, 9);
  assert.equal(step(s, { type: "commit", id: door.id }), s, "locked");
  s = finishTest(s);
  assert.equal(s.player.resources, 5);
});

test("The Grapevine (2) reaches an enemy 3 connections away and draws 1 card", () => {
  // "Choose an enemy at a revealed location up to 3 connections away. Move
  // (one location at a time) along the shortest path to that enemy's
  // location and engage it. Draw 1 card."
  let s = ready();
  const start = s.player.location;
  const vine = equip(s, VINE2);
  open(s, DORMS);
  open(s, C(116));
  open(s, C(118));
  const far = start === C(113) ? C(118) : C(118);
  const hound = enemy(s, HELLHOUND, {
    location: far,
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
  while (s.decision)
    s = step(s, { type: "choose", id: s.decision.choices[0].id });
  assert.equal(s.player.location, far);
  assert.equal(foe(s, hound)!.engagedWith, ANDRE);
  assert.equal(s.player.hand.length, 1, "draws 1 card");
});

test("Marcus Sengstacke (2) takes horror after a failure and shares the unique title", () => {
  let s = ready([ANDRE], ["auto_fail"]);
  const [lower] = give(s, MARCUS2);
  equip(s, MARCUS0);
  assert.match(canPlay(s, lower.id)!, /unique/);
  s.player.assets = [];
  s = step(s, { type: "play", id: lower.id });
  const marcus = inPlay(s, MARCUS2)!;
  assert.equal(marcus.horror, 0);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(inPlay(s, MARCUS2)!.horror, 1);
});

test("Clean Sweep (2) adds intellect to agility and offers a move after the test, even a failed one", () => {
  // "Investigate ([agility]). Add your [intellect] to your [agility] for this
  // test. After this test resolves, you may move to a connecting location."
  let s = ready([ANDRE], ["auto_fail"]);
  const [sweep] = give(s, SWEEP2);
  open(s, DORMS);
  s = step(s, { type: "play", id: sweep.id });
  assert.equal(s.test!.skill, "agility");
  assert.equal(s.test!.addedSkill, "intellect");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Clean Sweep");
  s = step(s, { type: "choose", id: DORMS });
  assert.equal(s.player.location, DORMS);
});

test("Quick Exit (2) adds willpower and keeps a non-Elite enemy from readying after any success", () => {
  let s = ready();
  const [exit] = give(s, QUICK2);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "play", id: exit.id });
  assert.equal(s.player.damage, 0, "no attack of opportunity");
  assert.equal(s.test!.addedSkill, "willpower");
  assert.equal(s.test!.bonus, 0);
  s.bag = [String(4 - 7)]; // 5 agility + 2 willpower, margin 0
  s = finishTest(s);
  while (s.decision)
    s = step(s, { type: "choose", id: s.decision.choices.at(-1)!.id });
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(foe(s, hound)!.skipReady, true);
});

test("A Sudden Fall (2) adds combat to agility and deals +2 damage to an exhausted enemy", () => {
  let s = ready();
  const [fall] = give(s, FALL2);
  const hound = enemy(s, HELLHOUND, { exhausted: true, engaged: true });
  s = step(s, { type: "play", id: fall.id });
  assert.equal(s.test!.skill, "agility");
  assert.equal(s.test!.addedSkill, "combat");
  s = finishTest(s);
  assert.ok(!foe(s, hound), "3 damage defeats the Hellhound");
});

test("The Black Fan: +1 health and sanity at 10, an additional action at 15, +1 skills at 20", () => {
  let s = ready();
  equip(s, FAN);
  assert.equal(health(s), 7);
  s.player.resources = 10;
  assert.equal(health(s), 8);
  assert.equal(sanity(s), 9);
  s.player.resources = 20;
  assert.equal(stats(s, "agility"), 6);
  // The additional action comes when the turn begins with 15 resources.
  s.player.resources = 15;
  s = step(s, { type: "act", kind: "draw" });
  assert.equal(s.player.actions, 3, "3 actions, 1 spent, 1 more from the Fan");
  // Falling under 10 resources lowers health again at once.
  let t = ready();
  equip(t, FAN);
  t.player.resources = 10;
  t.player.damage = 7;
  t = resolve(t, { kind: "gain", amount: -1 } as Effect);
  assert.notEqual(t.player.status, "active");
});

test("Silver Tongue adds +2 agility to an evasion for 1 resource", () => {
  let s = ready();
  const tongue = equip(s, TONGUE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  const bonus = s.test!.bonus;
  s = step(s, { type: "boost", id: tongue.id });
  assert.equal(s.test!.bonus, bonus + 2);
  assert.equal(s.player.resources, 4);
});

test("Well Connected adds 1 skill value for every 4 resources and can be readied for 2, once per round", () => {
  let s = ready();
  const well = equip(s, WELL);
  s.player.resources = 9;
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const offer = fastOptions(s).find((o) => o.id.includes("well:"));
  assert.ok(offer, "offered during the test");
  assert.match(offer!.label, /\+2/);
  const bonus = (s.test || s.window!.test!).bonus;
  s = raw(s, { type: "fast", id: offer!.id });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  assert.equal((s.test || s.window!.test!).bonus, bonus + 2);
  assert.equal(inPlay(s, WELL)!.exhausted, true);
  let t = ready();
  const other = equip(t, WELL, { exhausted: true });
  assert.equal(canAct(t, "wellReady", other.id), null);
  t = step(t, { type: "act", kind: "wellReady", target: other.id });
  assert.equal(inPlay(t, WELL)!.exhausted, false);
  assert.equal(t.player.resources, 3);
  inPlay(t, WELL)!.exhausted = true;
  assert.match(canAct(t, "wellReady", other.id)!, /once per round/);
  void well;
});

test("Right Under Their Noses (3) discovers a clue here and at a connecting location after a strong evasion", () => {
  let s = ready();
  give(s, NOSES3);
  const dorms = open(s, DORMS);
  dorms.clues = 2;
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "evade", target: cantor.id });
  s = finishTest(s);
  if (s.decision?.title === "Choose test reaction order")
    s = step(s, {
      type: "choose",
      id: s.decision.choices.find((c) => /Noses/.test(c.label))!.id,
    });
  assert.equal(s.decision?.title, "Right Under Their Noses");
  s = step(s, { type: "choose", id: `x-${DORMS}` });
  assert.equal(s.player.clues, 2);
  assert.equal(dorms.clues, 2, "the fixture object is unchanged");
  assert.equal(s.locations.find((l) => l.code === DORMS)!.clues, 1);
  assert.equal(s.player.resources, 3);
});

test("Contingency spends 3 resources to cancel a revealed token on a test against an enemy", () => {
  // "While Contingency is committed to a skill test targeting an enemy,
  // after revealing chaos tokens, you may spend 3 resources to cancel a
  // revealed token, return it to the chaos bag, and reveal a new one."
  let s = ready([ANDRE], ["auto_fail"]);
  s.player.resources = 7;
  const [skill] = give(s, CONTINGENCY);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = step(s, { type: "commit", id: skill.id });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Contingency");
  s.bag = ["0"];
  s = step(s, { type: "choose", id: "cancel" });
  assert.equal(s.player.resources, 4);
  assert.equal(s.decision?.title, "Contingency", "it may be used again");
  s = step(s, { type: "choose", id: "keep" });
  s = step(s, { type: "resolve" });
  while (s.decision)
    s = step(s, { type: "choose", id: s.decision.choices.at(-1)!.id });
  assert.equal(foe(s, hound)!.damage, 1, "the new token succeeds");
  // Not offered on a test that does not target an enemy.
  let t = ready([ANDRE], ["auto_fail"]);
  const [other] = give(t, CONTINGENCY);
  t = step(t, { type: "act", kind: "investigate" });
  t = step(t, { type: "commit", id: other.id });
  t = step(t, { type: "reveal" });
  assert.notEqual(t.decision?.title, "Contingency");
});

test("The Red Clock gains a charge when André's turn begins: +4 at 1 charge, 2 actions at 3", () => {
  // "Forced - After your turn begins: You may take all charges here, as
  // resources. Place 1 charge here. If it has exactly 1 charge, you get +4
  // skill value for your next skill test; 2 charges, you may move up to 3
  // times; 3 charges, you may take 2 additional actions this turn."
  let s = ready();
  s.player.turnStarted = false;
  equip(s, CLOCK, { uses: 0 });
  // The turn-start effect resolves first; André then chooses again.
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(inPlay(s, CLOCK)!.uses, 1);
  assert.equal(s.player.actions, 3);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(s.test!.bonus, 4);
  let t = ready();
  t.player.turnStarted = false;
  equip(t, CLOCK, { uses: 2 });
  t = step(t, { type: "act", kind: "resource" });
  assert.equal(t.decision?.title, "The Red Clock");
  t = step(t, { type: "choose", id: "keep" });
  assert.equal(inPlay(t, CLOCK)!.uses, 3);
  t = step(t, { type: "act", kind: "resource" });
  assert.equal(t.player.actions, 4, "3 + 2 additional - 1 spent");
  let u = ready();
  u.player.turnStarted = false;
  equip(u, CLOCK, { uses: 3 });
  u = step(u, { type: "act", kind: "resource" });
  u = step(u, { type: "choose", id: "take" });
  assert.equal(inPlay(u, CLOCK)!.uses, 1);
  assert.equal(u.player.resources, 8, "3 charges taken as resources");
});

test("review: the Black Fan's turn start never leaves a negative action count", () => {
  let s = ready();
  equip(s, FAN);
  s.player.resources = 10;
  s.player.damage = 7;
  s.player.turnStarted = false;
  const [fall] = give(s, FALL2);
  enemy(s, HELLHOUND, { exhausted: true });
  s = step(s, { type: "play", id: fall.id });
  assert.ok(s.player.actions >= 0);
  assert.notEqual(s.player.status, "active", "8 resources: 7 health, defeated");
});

test("review: The Red Clock resolves before André may end his turn", () => {
  let s = ready();
  s.player.turnStarted = false;
  equip(s, CLOCK, { uses: 2 });
  s = step(s, { type: "endTurn" });
  assert.equal(s.decision?.title, "The Red Clock");
  assert.equal(s.player.turnEnded, false);
  s = step(s, { type: "choose", id: "keep" });
  assert.equal(s.player.actions, 5, "the 2 additional actions are kept");
});

test("review: Contingency is still offered after Sacrificial Doll", () => {
  let s = ready(["60451", ANDRE], ["auto_fail"]);
  const [marie, andre] = party(s);
  andre.location = marie.location;
  andre.resources = 6;
  andre.hand.push({ id: "contingency", code: CONTINGENCY });
  marie.assets.push({
    id: "doll",
    code: "60458",
    exhausted: false,
    uses: 0,
    damage: 0,
    horror: 0,
  });
  const hound = enemy(s, HELLHOUND);
  s.bag = ["-1"];
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = step(s, { type: "commit", id: "contingency" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Sacrificial Doll");
  s = step(s, { type: "choose", id: "skip" });
  assert.equal(s.decision?.title, "Contingency");
});
