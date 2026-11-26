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
  stats,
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

// Miguel de la Cruz's investigator deck, card by card, against small chaos
// bags.
const MIGUEL = "60551";
const KNAPSACK = "60552",
  FELINE = "60553",
  DRINKER = "60554",
  DANIEL = "60555",
  DOG = "60556",
  LONER = "60557",
  COMPASS = "60558",
  KNIFE = "60559",
  RABBIT = "60560",
  SAME = "60561",
  DECOY = "60562",
  GLASSING = "60563",
  GUERRILLA = "60564",
  SHELTER = "60565",
  WAIT = "60566",
  STALK = "60567",
  DO_OR_DIE = "60568",
  BRINK = "60569";
const CANTOR = C(121), // fight 2, health 2, evade 2
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  DORMS = C(117);

function ready(codes = [MIGUEL], bag = ["0"]) {
  let s = createGame("easy", 60551, codes);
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
/** Accept every pending reaction and take the first option of each choice. */
const settle = (s: GameState) => {
  for (let n = 0; s.decision && n < 20; n++)
    s = choose(s, s.decision.choices[0].id);
  return s;
};
const finishTest = (s: GameState, ...commits: string[]) => {
  for (const c of commits) s = step(s, { type: "commit", id: c });
  s = step(s, { type: "reveal" });
  return step(s, { type: "resolve" });
};
const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};
const hurt = (s: GameState, damage: number) =>
  resolve(s, { kind: "damage", damage } as Effect);

const QUAD = C(116);
const enter = (s: GameState, e: Enemy, target: string) =>
  resolve(s, {
    kind: "enemyMove",
    id: e.id,
    target,
    actor: "scenario",
  } as Effect);
const loose = { engaged: false, engagedWith: undefined };

test("Miguel de la Cruz is a Survivor with 8 health, 8 sanity and his released 33-card deck", () => {
  const miguel = card(MIGUEL);
  assert.deepEqual(
    [
      miguel.skill_willpower,
      miguel.skill_intellect,
      miguel.skill_combat,
      miguel.skill_agility,
    ],
    [3, 2, 3, 4],
  );
  const s = ready();
  assert.equal(health(s), 8);
  assert.equal(sanity(s), 8);
  const deck = STARTER_DECKS[MIGUEL];
  assert.equal(deck.length, 33);
  for (const one of [KNAPSACK, FELINE, DRINKER])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60555; n <= 60569; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  const fresh = createGame("standard", 3, [MIGUEL]);
  assert.equal(fresh.player.deck.length, 28);
});

test("Miguel's additional action may only be used to play an event", () => {
  // "You may take an additional action during your turn, which may only be
  // used to play an event."
  let s = ready();
  s.player.actions = 0;
  const [shelter, stalk] = give(s, SHELTER, STALK);
  assert.match(canAct(s, "resource") || "", /action/);
  assert.equal(canPlay(s, shelter.id), null);
  s = step(s, { type: "play", id: shelter.id });
  assert.equal(s.player.flags.extraEvent, true);
  assert.match(canPlay(s, stalk.id) || "", /No actions/);
  assert.ok(validSave(structuredClone(s)));
});

test("Miguel's elder sign is +1 and may return a Trick or Trap card from his discard pile", () => {
  let s = ready([MIGUEL], ["elder_sign"]);
  s.player.discard = [
    { id: "trap", code: DECOY },
    { id: "plain", code: C(89) },
  ];
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 1);
  s = step(s, { type: "resolve" });
  while (s.decision && s.decision.title !== "Miguel’s elder sign")
    s = choose(s, s.decision.choices[0].id);
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["trap", "skip"],
  );
  s = choose(s, "trap");
  assert.ok(s.player.hand.some((c) => c.id === "trap"));
});

test("Miguel's Knapsack draws a card or plays a Trap at a connecting location", () => {
  let s = ready();
  open(s, DORMS);
  const knapsack = equip(s, KNAPSACK);
  const [wait] = give(s, WAIT);
  s = step(s, { type: "play", id: wait.id });
  assert.equal(s.decision?.title, "Miguel’s Knapsack");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    [DORMS, "draw", "skip"],
  );
  s = choose(s, DORMS);
  const dorms = s.locations.find((l) => l.code === DORMS)!;
  assert.deepEqual(
    dorms.attached?.map((a) => a.code),
    [WAIT],
  );
  assert.equal(inPlay(s, KNAPSACK)!.exhausted, true);
  assert.equal(inPlay(s, KNAPSACK)!.id, knapsack.id);
  assert.ok(validSave(structuredClone(s)));
  // Other events: draw 1 card.
  let t = ready();
  equip(t, KNAPSACK);
  const [stalk] = give(t, STALK);
  t.encounterDeck = [C(128), C(128)];
  t = step(t, { type: "play", id: stalk.id });
  assert.deepEqual(
    t.decision!.choices.map((c) => c.id),
    ["draw", "skip"],
  );
  t = choose(t, "draw");
  t = settle(t);
  assert.equal(t.player.hand.length, 2, "Knapsack's card and Stalk Prey's");
});

test("Feline Hybrid engages only Miguel when it is drawn", () => {
  // "Elusive. Hunter. Prey (Miguel de la Cruz only)."
  let s = ready([C(4), MIGUEL]);
  const miguel = party(s).find((p) => p.code === MIGUEL)!;
  miguel.location = s.player.location;
  miguel.hand.push({ id: "cat", code: FELINE });
  s = resolve(s, {
    kind: "drawnCard",
    actor: MIGUEL,
    id: "cat",
    code: FELINE,
  } as Effect);
  s = settle(s);
  const cat = s.enemies.find((e) => e.code === FELINE)!;
  assert.ok(cat, "the weakness enemy spawns");
  assert.equal(cat.engagedWith, MIGUEL, "Prey (Miguel de la Cruz only)");
  assert.equal(cat.owner, MIGUEL);
  // Joe alone with it: it does not engage him.
  let t = ready([C(4), MIGUEL]);
  party(t).find((p) => p.code === MIGUEL)!.location = DORMS;
  open(t, DORMS);
  enemy(t, FELINE, loose);
  t = resolve(t, { kind: "engagement", actor: "scenario" } as Effect);
  assert.equal(t.enemies[0].engaged, false);
});

test("an elusive Feline Hybrid slips to an empty connecting location after it is attacked", () => {
  let s = ready([MIGUEL], ["-8"]);
  open(s, DORMS);
  const cat = enemy(s, FELINE);
  const [life] = give(s, "60462");
  assert.match(canPlay(s, life.id) || "", /No enemy/, "immune to an event");
  s = step(s, { type: "act", kind: "fight", target: cat.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, cat)!.location, DORMS);
  assert.equal(foe(s, cat)!.exhausted, true);
  assert.equal(foe(s, cat)!.engaged, false);
});

test("Blood Drinker heals 1 damage after it attacks", () => {
  let s = ready();
  const drinker = enemy(s, DRINKER, { damage: 2 });
  s = resolve(s, { kind: "attack", id: drinker.id, source: "enemy" } as Effect);
  s = settle(s);
  assert.equal(foe(s, drinker)!.damage, 1);
  assert.equal(s.player.damage, 1);
});

test("Daniel Jameson gives +1 agility and retries a failed attack with +1", () => {
  let s = ready([MIGUEL], ["-8"]);
  assert.equal(stats(s, "agility"), 4);
  const daniel = equip(s, DANIEL);
  assert.equal(stats(s, "agility"), 5);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  s = finishTest(s);
  assert.equal(s.decision?.title, "Daniel Jameson");
  s.bag = ["0"];
  s = choose(s, "again");
  s = settle(s);
  assert.equal(s.test?.kind, "evade");
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.engaged, false, "5 + 1 against 4");
  assert.equal(inPlay(s, DANIEL)!.exhausted, true);
  assert.equal(inPlay(s, DANIEL)!.id, daniel.id);
});

test("Hunting Dog moves Miguel once toward an enemy that enters play", () => {
  // "When an enemy enters play, exhaust Hunting Dog: Move once toward that
  // enemy's location."
  let s = ready([MIGUEL, C(4)]);
  open(s, DORMS);
  open(s, QUAD);
  equip(s, DOG);
  party(s).find((p) => p.code === C(4))!.location = QUAD;
  s.encounterDeck.unshift(CANTOR);
  s = resolve(s, { kind: "encounter", actor: C(4) } as Effect);
  while (s.decision && s.decision.title !== "Hunting Dog")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Hunting Dog");
  s = choose(s, "move");
  assert.equal(party(s).find((p) => p.code === MIGUEL)!.location, DORMS);
});

test("Loner moves Miguel to an empty connecting location", () => {
  let s = ready();
  const loner = equip(s, LONER);
  assert.match(canAct(s, "loner", loner.id) || "", /empty connecting/);
  open(s, DORMS);
  s = step(s, { type: "act", kind: "loner", target: loner.id });
  s = settle(s);
  assert.equal(s.player.location, DORMS);
  assert.equal(inPlay(s, LONER)!.exhausted, true);
  assert.equal(s.player.actions, 3, "Fast");
  let t = ready();
  const l2 = equip(t, LONER);
  open(t, DORMS);
  enemy(t, CANTOR, { location: DORMS, ...loose });
  assert.match(canAct(t, "loner", l2.id) || "", /empty connecting/);
});

test("Old Compass lowers the shroud by 1 and may retry a failed investigation", () => {
  let s = ready([MIGUEL], ["-8"]);
  const compass = equip(s, COMPASS);
  s = step(s, { type: "act", kind: "investigate", source: compass.id });
  assert.equal(s.test!.difficulty, 1, "shroud 2 - 1");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Old Compass");
  s.bag = ["0"];
  s = choose(s, "again");
  s = settle(s);
  assert.equal(s.test!.difficulty, 1);
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.clues, 1);
});

test("Pocketknife fights with combat or agility at +1 and may gain 1 resource on a defeat", () => {
  let s = ready();
  const knife = equip(s, KNIFE);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: knife.id,
  });
  assert.equal(s.decision?.title, "Pocketknife");
  s = choose(s, "agility");
  assert.equal(s.test!.skill, "agility");
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Pocketknife")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(foe(s, cantor), undefined);
  s = choose(s, "gain");
  assert.equal(s.player.resources, 11);
});

test("Rabbit's Foot draws a card after a failed test", () => {
  let s = ready([MIGUEL], ["auto_fail"]);
  equip(s, RABBIT);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.decision?.title, "Rabbit’s Foot");
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 1);
});

test("Same Old Thing pays for events with its supplies and is discarded when empty", () => {
  let s = ready();
  s.player.resources = 0;
  equip(s, SAME, { uses: 1 });
  const [shelter, compass] = give(s, SHELTER, COMPASS);
  assert.equal(canPlay(s, shelter.id), null);
  assert.match(canPlay(s, compass.id) || "", /resources/, "events only");
  s = step(s, { type: "play", id: shelter.id });
  assert.equal(inPlay(s, SAME), undefined);
  assert.equal(s.player.resources, 0);
  assert.ok(s.locations.find((l) => l.code === s.player.location)!.attached);
});

test("Decoy Trap evades an enemy that enters its location and may move Miguel there", () => {
  let s = ready([MIGUEL], ["0"]);
  open(s, DORMS);
  const [decoy] = give(s, DECOY);
  s = step(s, { type: "act", kind: "move", target: DORMS });
  s = settle(s);
  s = step(s, { type: "play", id: decoy.id });
  s = step(s, { type: "act", kind: "move", target: s.locations[0].code });
  s = settle(s);
  assert.notEqual(s.player.location, DORMS);
  const cantor = enemy(s, CANTOR, { location: QUAD, ...loose });
  open(s, QUAD);
  s = enter(s, cantor, DORMS);
  assert.equal(s.decision?.title, "Decoy Trap");
  s = choose(s, "agility");
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  assert.equal(foe(s, cantor)!.exhausted, true);
  while (s.decision && s.decision.title !== "Decoy Trap")
    s = choose(s, s.decision.choices.at(-1)!.id);
  s = choose(s, "move");
  assert.equal(s.player.location, DORMS);
  assert.ok(s.player.discard.some((c) => c.id === decoy.id));
});

test("Lie in Wait attacks an entering enemy and may be discarded for +1 damage", () => {
  let s = ready([MIGUEL], ["0"]);
  const [wait, decoy] = give(s, WAIT, DECOY);
  s = step(s, { type: "play", id: wait.id });
  assert.match(canPlay(s, decoy.id) || "", /Limit 1 Trap/);
  open(s, DORMS);
  const hound = enemy(s, HELLHOUND, { location: DORMS, ...loose });
  s = enter(s, hound, s.player.location);
  assert.equal(s.decision?.title, "Lie in Wait");
  s = choose(s, "combat");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Lie in Wait");
  s = choose(s, "discard");
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Glassing investigates its location when an enemy enters and may find 1 more clue", () => {
  let s = ready([MIGUEL], ["0"]);
  const [glass] = give(s, GLASSING);
  s = step(s, { type: "play", id: glass.id });
  open(s, DORMS);
  const cantor = enemy(s, CANTOR, { location: DORMS, ...loose });
  s = enter(s, cantor, s.player.location);
  s = settle(s);
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Glassing")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "discard");
  s = settle(s);
  assert.equal(s.player.clues, 2);
});

test("Guerrilla Tactics attacks an enemy at a connecting location with +1", () => {
  let s = ready([MIGUEL], ["0"]);
  open(s, DORMS);
  const cantor = enemy(s, CANTOR, { location: DORMS, ...loose });
  const [tactics] = give(s, GUERRILLA);
  s = step(s, { type: "play", id: tactics.id });
  s = choose(s, `fight:${cantor.id}`);
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, cantor)!.damage, 1);
});

test("Hidden Shelter offers a choice at round end and leaves when an enemy enters", () => {
  let s = ready();
  s.player.damage = 1;
  const [shelter] = give(s, SHELTER);
  s = step(s, { type: "play", id: shelter.id });
  const round = s.round;
  s = resolve(s, { kind: "roundEnd", actor: "scenario" } as Effect);
  // The choice comes when this round ends, before the next round begins.
  assert.equal(s.decision?.title, "Hidden Shelter");
  assert.equal(s.round, round);
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["draw", "gain", "damage", "skip"],
  );
  let t = ready();
  const [sh2] = give(t, SHELTER);
  t = step(t, { type: "play", id: sh2.id });
  open(t, DORMS);
  const cantor = enemy(t, CANTOR, { location: DORMS, ...loose });
  t = enter(t, cantor, t.player.location);
  t = settle(t);
  assert.equal(
    t.locations.find((l) => l.code === t.player.location)!.attached,
    undefined,
  );
  assert.ok(t.player.discard.some((c) => c.id === sh2.id));
});

test("Stalk Prey draws an enemy from the top 9 encounter cards, then a card and a clue", () => {
  let s = ready();
  s.encounterDeck = [C(128), C(128), CANTOR, C(128)];
  const [stalk] = give(s, STALK);
  s = step(s, { type: "play", id: stalk.id });
  assert.equal(s.decision?.title, "Stalk Prey");
  s = choose(s, CANTOR);
  s = settle(s);
  assert.ok(s.enemies.some((e) => e.code === CANTOR));
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.hand.length, 1);
});

test("Do-or-Die returns a Survivor asset or event after a success", () => {
  let s = ready();
  s.player.discard = [{ id: "dog", code: DOG }];
  const [die] = give(s, DO_OR_DIE);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s, die.id);
  while (s.decision && s.decision.title !== "Do-or-Die")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "dog");
  assert.ok(s.player.hand.some((c) => c.id === "dog"));
});

test("On the Brink returns the other committed cards to hand when the test fails", () => {
  let s = ready([MIGUEL], ["auto_fail"]);
  const [brink, die] = give(s, BRINK, DO_OR_DIE);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, brink.id), 1);
  s = finishTest(s, brink.id, die.id);
  s = settle(s);
  assert.ok(s.player.hand.some((c) => c.id === die.id));
  assert.ok(s.player.discard.some((c) => c.id === brink.id));
});

test("Loner is offered in a player window during Miguel's turn", () => {
  let s = ready();
  open(s, DORMS);
  equip(s, LONER);
  s = raw(s, { type: "openWindow" });
  assert.ok(fastOptions(s).some((o) => o.label.startsWith("Loner")));
});

test("Miguel's additional action still provokes attacks of opportunity", () => {
  let s = ready();
  enemy(s, CANTOR);
  const [stalk] = give(s, STALK);
  s.encounterDeck = [C(128)];
  s = step(s, { type: "play", id: stalk.id });
  s = settle(s);
  assert.equal(s.player.actions, 3, "the additional action paid for it");
  assert.equal(s.player.damage, 1, "the engaged Cantor attacks");
});

test("Daniel Jameson is not offered against an elusive enemy that slipped away", () => {
  let s = ready([MIGUEL], ["-8"]);
  open(s, DORMS);
  equip(s, DANIEL);
  const cat = enemy(s, FELINE);
  s = step(s, { type: "act", kind: "fight", target: cat.id });
  s = finishTest(s);
  for (let n = 0; s.decision && n < 10; n++) {
    assert.notEqual(s.decision.title, "Daniel Jameson");
    s = choose(s, s.decision.choices[0].id);
  }
  assert.equal(foe(s, cat)!.location, DORMS);
  assert.equal(s.test, null);
  assert.equal(inPlay(s, DANIEL)!.exhausted, false);
});

test("Glassing still investigates when an enemy immune to player card effects enters", () => {
  let s = ready([MIGUEL], ["0"]);
  const [glass] = give(s, GLASSING);
  s = step(s, { type: "play", id: glass.id });
  open(s, DORMS);
  const cat = enemy(s, FELINE, { location: DORMS, ...loose });
  s = enter(s, cat, s.player.location);
  assert.equal(s.decision?.title, "Glassing");
  // Lie in Wait would not: it affects the enemy.
  let t = ready([MIGUEL], ["0"]);
  const [wait] = give(t, WAIT);
  t = step(t, { type: "play", id: wait.id });
  open(t, DORMS);
  const cat2 = enemy(t, FELINE, { location: DORMS, ...loose });
  t = enter(t, cat2, t.player.location);
  assert.notEqual(t.decision?.title, "Lie in Wait");
});

test("a weapon's extra damage does not affect Feline Hybrid", () => {
  let s = ready([MIGUEL], ["0"]);
  const machete = equip(s, C(20));
  const cat = enemy(s, FELINE);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cat.id,
    source: machete.id,
  });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, cat)!.damage, 1);
});

test("Miguel's attached cards leave the game when he is eliminated", () => {
  let s = ready([MIGUEL, C(1)]);
  const [shelter] = give(s, SHELTER);
  s = step(s, { type: "play", id: shelter.id });
  s = resolve(s, { kind: "defeat", source: "physical" } as Effect);
  s = settle(s);
  assert.ok(s.locations.every((l) => !l.attached));
  assert.ok(validSave(structuredClone(s)));
});

test("with a Trap already here, Knapsack can still place another at a connecting location", () => {
  let s = ready();
  open(s, DORMS);
  equip(s, KNAPSACK);
  const [wait, decoy] = give(s, WAIT, DECOY);
  s.player.assets[0].exhausted = true;
  s = step(s, { type: "play", id: wait.id });
  s.player.assets[0].exhausted = false;
  assert.equal(canPlay(s, decoy.id), null);
  s = step(s, { type: "play", id: decoy.id });
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    [DORMS],
  );
  s = choose(s, DORMS);
  assert.deepEqual(
    s.locations.find((l) => l.code === DORMS)!.attached?.map((a) => a.code),
    [DECOY],
  );
});
