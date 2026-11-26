import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  health,
  party,
  sanity,
  stats,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { CLASS_TEAMS } from "../src/game/classTeam";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Nathaniel Cho's starter deck, card by card, against small chaos bags.
const NAT = "60101";
const RANDALL = "60102",
  MALLOY = "60103",
  SELF = "60104",
  GLOVES = "60105",
  WARD = "60106",
  GRETE = "60107",
  TRAINING = "60108",
  RELENTLESS = "60109",
  SAFEGUARD = "60110",
  CLEAN = "60111",
  COUNTER = "60112",
  DODGE = "60113",
  OVER = "60114",
  GLORY = "60115",
  SLAYER = "60116",
  ONE_TWO = "60117",
  STAND = "60118",
  BLOW = "60119";
const CANTOR = C(121), // fight 2, health 2, evade 2, damage 1, horror 1
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  DORMS = C(117);
const loose = { engaged: false, engagedWith: undefined };

function ready(codes = [NAT], bag = ["0"]) {
  let s = createGame("easy", 60101, codes);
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

test("Nathaniel Cho is a Guardian with 9 health, 6 sanity and his released 33-card deck", () => {
  const nat = card(NAT);
  assert.deepEqual(
    [
      nat.skill_willpower,
      nat.skill_intellect,
      nat.skill_combat,
      nat.skill_agility,
    ],
    [3, 2, 5, 2],
  );
  const s = ready();
  assert.equal(health(s), 9);
  assert.equal(sanity(s), 6);
  const deck = STARTER_DECKS[NAT];
  assert.equal(deck.length, 33);
  for (const one of [RANDALL, MALLOY, SELF])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60105; n <= 60119; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  assert.equal(createGame("standard", 3, [NAT]).player.deck.length, 28);
  // A party seats three: the Guardian team is now three Guardians.
  assert.deepEqual(
    CLASS_TEAMS.guardian.map((m) => m.code),
    ["12001", "60151", NAT],
  );
});

test("Nathaniel deals 1 additional damage with an event attack, once per phase", () => {
  let s = ready([NAT], ["0"]);
  const hound = enemy(s, HELLHOUND);
  const [slayer, slayer2] = give(s, SLAYER, SLAYER);
  s = step(s, { type: "play", id: slayer.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "1 + Monster Slayer 1 + Nathaniel 1");
  const second = enemy(s, HELLHOUND);
  s = step(s, { type: "play", id: slayer2.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, second)!.damage, 2, "no second bonus in the same phase");
  assert.ok(validSave(structuredClone(s)));
});

test("Nathaniel's elder sign returns an event from his discard pile after a successful attack", () => {
  let s = ready([NAT], ["elder_sign"]);
  s.player.discard = [{ id: "ev", code: CLEAN }];
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Nathaniel’s elder sign")
    s = choose(s, s.decision.choices[0].id);
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["ev"],
  );
  s = choose(s, "ev");
  assert.ok(s.player.hand.some((c) => c.id === "ev"));
});

test("Randall Cho heals 3 damage or plays a Weapon from the deck or discard pile", () => {
  let s = ready();
  s.player.damage = 4;
  s.player.discard = [{ id: "gloves", code: GLOVES }];
  const [randall] = give(s, RANDALL);
  s = step(s, { type: "play", id: randall.id });
  assert.equal(s.decision?.title, "Randall Cho");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["heal", "gloves", "skip"],
  );
  s = choose(s, "gloves");
  s = settle(s);
  assert.ok(inPlay(s, GLOVES));
  assert.equal(s.player.resources, 10 - 2 - 3);
  let t = ready();
  t.player.damage = 4;
  const [r2] = give(t, RANDALL);
  t = step(t, { type: "play", id: r2.id });
  t = choose(t, "heal");
  assert.equal(t.player.damage, 1);
});

test("Tommy Malloy hunts only Nathaniel and takes at most 1 damage at a time", () => {
  let s = ready([NAT], ["0"]);
  const malloy = enemy(s, MALLOY);
  const [slayer] = give(s, SLAYER);
  s = step(s, { type: "play", id: slayer.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, malloy)!.damage, 1);
  let t = ready([C(1), NAT]);
  party(t).find((p) => p.code === NAT)!.location = DORMS;
  open(t, DORMS);
  enemy(t, MALLOY, loose);
  t = resolve(t, { kind: "engagement", actor: "scenario" } as Effect);
  assert.equal(t.enemies[0].engaged, false, "Prey - Nathaniel Cho only");
});

test("Self-Destructive costs 1 damage when Nathaniel damages an enemy, and 2 actions discard it", () => {
  let s = ready([NAT], ["0"]);
  s.player.threats = [SELF];
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 1);
  assert.equal(s.player.damage, 1);
  assert.equal(canAct(s, "removeThreat", SELF), null);
});

test("Boxing Gloves give +1 combat while fighting and find a Spirit event after a defeat", () => {
  let s = ready([NAT], ["0"]);
  equip(s, GLOVES);
  assert.equal(stats(s, "combat", "fight"), 6);
  assert.equal(stats(s, "combat"), 5);
  s.player.deck = [{ id: "x", code: CLEAN }, ...s.player.deck];
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Boxing Gloves")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "search");
  s = choose(s, "x");
  assert.ok(s.player.hand.some((c) => c.id === "x"));
});

test("Flesh Ward cancels 1 damage or horror from an enemy attack", () => {
  let s = ready();
  equip(s, WARD);
  const cantor = enemy(s, CANTOR);
  s = resolve(s, { kind: "attack", id: cantor.id, source: "enemy" } as Effect);
  assert.equal(s.decision?.title, "Flesh Ward");
  s = choose(s, "horror");
  s = settle(s);
  assert.equal(s.player.horror + (inPlay(s, WARD)?.horror || 0), 0);
  assert.equal(inPlay(s, WARD)!.uses, 3);
});

test("Grete Wagner gives +1 combat and discovers a clue for 1 damage after a defeat", () => {
  let s = ready([NAT], ["0"]);
  equip(s, GRETE);
  assert.equal(stats(s, "combat"), 6);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Grete Wagner")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "clue");
  s = settle(s);
  assert.equal(s.player.clues, 1);
  assert.equal(inPlay(s, GRETE)!.damage, 1);
});

test("Physical Training adds 1 willpower or combat for 1 resource", () => {
  let s = ready([NAT], ["0"]);
  const training = equip(s, TRAINING);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = step(s, { type: "boost", id: training.id });
  assert.equal(s.test!.bonus, 1);
  assert.equal(s.player.resources, 9);
});

test("Relentless keeps excess damage and pays it out as resources", () => {
  let s = ready([NAT], ["0"]);
  equip(s, RELENTLESS);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  const [slayer] = give(s, SLAYER);
  s = step(s, { type: "play", id: slayer.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Relentless")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "keep");
  s = settle(s);
  assert.equal(foe(s, cantor), undefined);
  assert.equal(
    inPlay(s, RELENTLESS)!.damage,
    1,
    "2 damage against 1 remaining",
  );
  s = step(s, {
    type: "act",
    kind: "relentless",
    target: inPlay(s, RELENTLESS)!.id,
  });
  assert.equal(s.player.resources, 11);
  assert.equal(inPlay(s, RELENTLESS), undefined);
});

test("Safeguard follows another investigator who moves away", () => {
  let s = ready([C(1), NAT]);
  open(s, DORMS);
  const nat = party(s).find((p) => p.code === NAT)!;
  nat.location = s.player.location;
  nat.assets.push({
    id: "sg",
    code: SAFEGUARD,
    exhausted: false,
    uses: 0,
    damage: 0,
    horror: 0,
  });
  s = step(s, { type: "act", kind: "move", target: DORMS });
  assert.equal(s.decision?.title, "Safeguard");
  s = choose(s, "move");
  s = settle(s);
  assert.equal(party(s).find((p) => p.code === NAT)!.location, DORMS);
});

test("Clean Them Out gains 2 resources and attacks", () => {
  let s = ready();
  enemy(s, HELLHOUND);
  const [clean] = give(s, CLEAN);
  s = step(s, { type: "play", id: clean.id });
  assert.equal(s.player.resources, 12);
  assert.equal(s.test?.kind, "fight");
  assert.equal(s.player.damage, 0, "a Fight event provokes no attack");
});

test("Counterpunch attacks the enemy that just attacked", () => {
  let s = ready([NAT], ["0"]);
  const hound = enemy(s, HELLHOUND);
  give(s, COUNTER);
  s = resolve(s, { kind: "attack", id: hound.id, source: "enemy" } as Effect);
  while (s.decision && s.decision.title !== "Counterpunch")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "play");
  assert.equal(s.test?.target, hound.id);
  s = finishTest(s);
  s = settle(s);
  assert.ok(foe(s, hound)!.damage >= 1);
});

test("Dodge cancels an attack on an investigator at Nathaniel's location", () => {
  let s = ready([NAT, C(1)]);
  const dodge = give(s, DODGE)[0];
  const daniela = party(s).find((p) => p.code === C(1))!;
  daniela.location = s.player.location;
  const cantor = enemy(s, CANTOR, { engagedWith: C(1) });
  s = resolve(s, {
    kind: "attack",
    actor: C(1),
    id: cantor.id,
    source: "enemy",
  } as Effect);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, NAT);
  s = settle(s);
  const after = party(s).find((p) => p.code === C(1))!;
  assert.equal(after.damage + after.horror, 0);
  assert.equal(foe(s, cantor)!.exhausted, true);
  assert.ok(
    party(s)
      .find((p) => p.code === NAT)!
      .discard.some((c) => c.id === dodge.id),
  );
});

test("“Get over here!” pulls a non-Elite enemy from a connecting location, engages it and attacks", () => {
  let s = ready([NAT], ["0"]);
  open(s, DORMS);
  const hound = enemy(s, HELLHOUND, { location: DORMS, ...loose });
  const [over] = give(s, OVER);
  s = step(s, { type: "play", id: over.id });
  s = settle(s);
  assert.equal(foe(s, hound)!.location, s.player.location);
  assert.equal(foe(s, hound)!.engagedWith, NAT);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2, "1 + Nathaniel's event damage");
});

test("Glory draws 2 cards after Nathaniel defeats an enemy", () => {
  let s = ready([NAT], ["0"]);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  give(s, GLORY);
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Glory")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "play");
  s = settle(s);
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.player.resources, 9);
});

test("One-Two Punch may attack again with +2 combat and +1 damage", () => {
  let s = ready([NAT], ["0"]);
  const hound = enemy(s, HELLHOUND, { damage: 0 });
  hound.code = C(114) === hound.code ? hound.code : hound.code;
  const [punch] = give(s, ONE_TWO);
  s = step(s, { type: "play", id: punch.id });
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  while (s.decision && s.decision.title !== "One-Two Punch")
    s = choose(s, s.decision.choices[0].id);
  if (foe(s, hound)) {
    s = choose(s, "again");
    assert.equal(s.test!.bonus, 2);
    assert.equal(s.test!.extraDamage, 1);
  }
});

test("Stand Together gives 2 resources to Nathaniel and another investigator here", () => {
  let s = ready([NAT, C(1)]);
  party(s).find((p) => p.code === C(1))!.location = s.player.location;
  const [stand] = give(s, STAND);
  s = step(s, { type: "play", id: stand.id });
  s = settle(s);
  assert.equal(s.player.resources, 12);
  assert.equal(party(s).find((p) => p.code === C(1))!.resources, 12);
});

test("Vicious Blow adds 1 damage to a successful attack", () => {
  let s = ready([NAT], ["0"]);
  const hound = enemy(s, HELLHOUND);
  const [blow] = give(s, BLOW);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  assert.equal(commitValue(s, blow.id), 1);
  s = finishTest(s, blow.id);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Counterpunch is still offered after Dodge cancels the attack", () => {
  let s = ready([NAT], ["0"]);
  const hound = enemy(s, HELLHOUND);
  give(s, DODGE, COUNTER);
  s = resolve(s, { kind: "attack", id: hound.id, source: "enemy" } as Effect);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, NAT);
  assert.equal(s.decision?.title, "Counterpunch");
  s = choose(s, "play");
  assert.equal(s.test?.target, hound.id);
  assert.equal(s.player.damage, 0);
});

test("two copies of Relentless cannot both keep the same excess damage", () => {
  let s = ready([NAT], ["0"]);
  equip(s, RELENTLESS);
  equip(s, RELENTLESS);
  enemy(s, CANTOR, { damage: 1 });
  const [slayer] = give(s, SLAYER);
  s = step(s, { type: "play", id: slayer.id });
  s = finishTest(s);
  s = settle(s);
  const held = s.player.assets
    .filter((a) => a.code === RELENTLESS)
    .reduce((n, a) => n + a.damage, 0);
  assert.equal(held, 1, "Monster Slayer's 2 damage against 1 remaining");
});

test("Nathaniel keeps his bonus when an event attack would defeat the enemy anyway", () => {
  let s = ready([NAT], ["0"]);
  enemy(s, CANTOR, { damage: 1 });
  const [clean, slayer] = give(s, CLEAN, SLAYER);
  s = step(s, { type: "play", id: clean.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.flags["nathaniel_investigation"], undefined);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "play", id: slayer.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "1 + 1 + Nathaniel's 1");
});

test("a second Glory may answer the same defeat", () => {
  let s = ready([NAT], ["0"]);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  give(s, GLORY, GLORY);
  s.player.deck = Array.from({ length: 8 }, (_, i) => ({
    id: `d${i}`,
    code: C(89),
  }));
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s);
  let glories = 0;
  for (let n = 0; s.decision && n < 10; n++) {
    if (s.decision.title === "Glory") glories++;
    s = choose(s, s.decision.choices[0].id);
  }
  assert.equal(glories, 2);
  assert.equal(s.player.hand.length, 4);
});
