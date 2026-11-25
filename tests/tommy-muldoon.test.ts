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
  successChance,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { isWeapon, printedUses } from "../src/game/cards";
import { decodeSave, validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Tommy Muldoon's investigator deck, card by card. Printed text is quoted in
// each test; the fixtures hold a single chaos token so that every result is
// decided by the numbers on the cards.
const TOMMY = "60151";
const BECKY = "60152",
  LOOSE_CANNON = "60153",
  OVERCONFIDENT = "60154",
  M1911 = "60155",
  POLICE_DOG = "60156",
  ROOKIE_COP = "60157",
  REVOLVER = "60158",
  VEST = "60159",
  SING = "60160",
  BOUNTY = "60161",
  GRIP = "60162",
  SIGHTS = "60163",
  FITNESS = "60164",
  RESTRAINED = "60165",
  STAKEOUT = "60166",
  ADAPT = "60167",
  ARMED = "60168",
  VICIOUS = "60169";
const CANTOR = C(121), // Humanoid, fight 2, health 2, 1 damage, Retaliate
  HELLHOUND = C(122), // Creature, fight 2, health 3, 1 damage and 1 horror
  SERVANT = C(114); // Elite, fight 4

function ready(codes = [TOMMY], bag = ["0"]) {
  let s = createGame("easy", 60151, codes);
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
/** Resolve scripted effects exactly as a chosen option would. */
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
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const attackedBy = (s: GameState, e: Enemy) =>
  resolve(s, { kind: "attack", id: e.id, source: "enemy" });
/** The raw reducer, keeping Fast windows open but acknowledging events. */
function rawStep(s: GameState, action: Parameters<typeof raw>[1]) {
  s = raw(s, action);
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  return s;
}
/** Play on from the upkeep's ready step into the next round, with no encounters. */
function nextRound(s: GameState) {
  s.encounterDeck = [];
  s.encounterDiscard = [];
  const round = s.round;
  s = resolve(s, { kind: "readyCards", actor: "scenario" });
  assert.equal(s.round, round + 1);
  assert.equal(s.decision, null);
  assert.equal(s.test, null);
  return s;
}

test("Tommy Muldoon is a Guardian with 9 health, 6 sanity and his released 33-card deck", () => {
  const tommy = card(TOMMY);
  assert.deepEqual(
    [
      tommy.skill_willpower,
      tommy.skill_intellect,
      tommy.skill_combat,
      tommy.skill_agility,
    ],
    [3, 3, 4, 2],
  );
  const s = ready();
  assert.equal(health(s), 9);
  assert.equal(sanity(s), 6);
  const deck = STARTER_DECKS[TOMMY];
  assert.equal(deck.length, 33);
  // Becky and Loose Cannon are his signatures; Overconfident is the basic
  // weakness supplied in the pack. The other fifteen cards come in pairs.
  for (const one of [BECKY, LOOSE_CANNON, OVERCONFIDENT])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60155; n <= 60169; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  const fresh = createGame("standard", 7, [TOMMY]);
  assert.equal(fresh.player.hand.length, 5);
  assert.ok(fresh.player.hand.every((c) => !card(c.code).subtype_code));
  assert.equal(fresh.player.deck.length, 28);
});

test("Tommy's action plays a Firearm from hand with 2 additional ammo, for 1 resource and its cost", () => {
  // "Spend 1 resource, or discard a Firearm asset you control from play: Play
  // a Firearm asset from your hand, paying its cost. It enters play with 2
  // additional ammo on it."
  let s = ready();
  const [m1911, vest] = give(s, M1911, VEST);
  assert.match(
    canAct(s, "tommy", vest.id, "resource")!,
    /Firearm asset in your hand/,
  );
  s.player.resources = 3;
  assert.equal(
    canAct(s, "tommy", m1911.id, "resource"),
    "Not enough resources.",
  );
  s.player.resources = 10;
  s = step(s, {
    type: "act",
    kind: "tommy",
    target: m1911.id,
    source: "resource",
  });
  assert.equal(s.error, null);
  assert.equal(s.player.resources, 6, "1 for the ability, 3 for the M1911");
  assert.equal(s.player.actions, 2);
  assert.equal(inPlay(s, M1911)!.uses, 6, "4 printed ammo and 2 additional");
  assert.equal(s.player.hand.length, 1);
  // Only Tommy has the ability.
  const d = ready([C(1)]);
  const [other] = give(d, C(19));
  assert.match(canAct(d, "tommy", other.id, "resource")!, /Only Tommy Muldoon/);
});

test("Tommy's action asks which Firearm and which cost, and spends nothing until then", () => {
  let s = ready();
  assert.equal(canAct(s, "tommy"), "No Firearm asset in your hand.");
  const [m1911, becky] = give(s, M1911, BECKY, M1911);
  const spent = equip(s, REVOLVER, { uses: 0 });
  s.player.resources = 1;
  assert.equal(
    canAct(s, "tommy"),
    "Not enough resources for a Firearm in your hand.",
  );
  s.player.resources = 10;
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "tommy" });
  assert.equal(s.decision?.title, "Tommy Muldoon");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.label),
    [
      "M1911 · spend 1 resource",
      "M1911 · discard Service Revolver",
      "Becky · spend 1 resource",
      "Becky · discard Service Revolver",
      "Cancel",
    ],
    "the second M1911 in hand is the same choice",
  );
  assert.deepEqual([s.player.actions, s.player.resources], [3, 10]);
  const cancelled = choose(s, "cancel");
  assert.equal(cancelled.decision, null);
  assert.equal(cancelled.error, null);
  assert.deepEqual(
    [cancelled.player.actions, cancelled.player.resources],
    [3, 10],
  );
  assert.equal(
    cancelled.player.damage,
    0,
    "no action, no attack of opportunity",
  );

  s = choose(s, `${becky.id}:${spent.id}`);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.damage, 1, "the attack of opportunity resolves");
  assert.equal(inPlay(s, BECKY)!.uses, 4);
  assert.equal(inPlay(s, REVOLVER), undefined);
  assert.ok(s.player.hand.some((c) => c.id === m1911.id));
  assert.equal(foe(s, cantor)!.engagedWith, TOMMY);
});

test("Tommy may discard a Firearm he controls instead, and its attachments go with it", () => {
  let s = ready();
  const spent = equip(s, REVOLVER, { uses: 0 });
  const sights = equip(s, SIGHTS, { attachedTo: spent.id });
  const [becky] = give(s, BECKY);
  const dog = equip(s, POLICE_DOG);
  assert.match(
    canAct(s, "tommy", becky.id, dog.id)!,
    /discard a Firearm asset you control/,
  );
  s = step(s, {
    type: "act",
    kind: "tommy",
    target: becky.id,
    source: spent.id,
  });
  assert.equal(s.error, null);
  assert.equal(s.player.resources, 8, "only Becky's cost of 2");
  assert.equal(inPlay(s, BECKY)!.uses, 4, "2 printed ammo and 2 additional");
  assert.equal(inPlay(s, REVOLVER), undefined);
  assert.equal(inPlay(s, SIGHTS), undefined);
  assert.deepEqual(
    s.player.discard.map((c) => c.id).sort(),
    [sights.id, spent.id].sort(),
  );
});

test("Tommy's action provokes an attack of opportunity after its cost is paid", () => {
  let s = ready();
  const [m1911] = give(s, M1911);
  enemy(s, CANTOR);
  s = step(s, {
    type: "act",
    kind: "tommy",
    target: m1911.id,
    source: "resource",
  });
  assert.equal(s.player.damage, 1, "Cantor of Flame attacks for 1 damage");
  assert.equal(inPlay(s, M1911)!.uses, 6);
  assert.ok(
    s.log.some((l) => /attacks Tommy Muldoon/.test(l.text)),
    "the activate action is not a fight, evade, parley or resign",
  );
});

test("Becky keeps her 2 additional ammo while Tommy makes room in his hands", () => {
  let s = ready();
  const old = equip(s, M1911);
  const [becky] = give(s, BECKY);
  s = step(s, {
    type: "act",
    kind: "tommy",
    target: becky.id,
    source: "resource",
  });
  assert.equal(s.decision?.title, "Make room for Becky");
  s = choose(s, old.id);
  assert.equal(inPlay(s, M1911), undefined);
  assert.equal(inPlay(s, BECKY)!.uses, 4);
  assert.equal(s.player.resources, 7);
});

test("Tommy's elder sign is +1 and places 1 ammo on an asset with ammo", () => {
  // "[elder_sign] effect: +1. Place 1 ammo on an asset you control with uses
  // (ammo)."
  let s = ready([TOMMY], ["elder_sign"]);
  const gun = equip(s, M1911, { uses: 0 });
  equip(s, VEST);
  // Intellect 3 + 1 against the room's shroud: the elder sign alone decides.
  const shroud = card(s.player.location).shroud!;
  assert.equal(successChance(s, shroud - 1, shroud), 1);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.modifier, 1);
  assert.equal(inPlay(s, M1911)!.uses, 1, "the only asset with ammo is loaded");
  s = step(s, { type: "resolve" });
  // With two such assets Tommy chooses.
  let t = ready([TOMMY], ["elder_sign"]);
  const first = equip(t, M1911, { uses: 2 });
  const second = equip(t, REVOLVER, { uses: 0 });
  t = step(t, { type: "act", kind: "investigate" });
  t = step(t, { type: "reveal" });
  assert.equal(t.decision?.title, "Tommy’s elder sign");
  t = choose(t, second.id);
  assert.equal(t.player.assets.find((a) => a.id === second.id)!.uses, 1);
  assert.equal(t.player.assets.find((a) => a.id === first.id)!.uses, 2);
  assert.equal(t.test?.stage, "revealed");
  assert.equal(gun.uses, 0);
});

test("Becky spends 1 ammo for +2 combat and +1 damage and takes both hands", () => {
  // "Uses (2 ammo). [action] Spend 1 ammo: Fight. You get +2 combat and deal
  // +1 damage for this attack."
  let s = ready();
  const becky = equip(s, BECKY);
  const hound = enemy(s, HELLHOUND);
  assert.equal(card(BECKY).slot, "Hand x2");
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: becky.id,
  });
  assert.equal(s.decision, null, "Hellhound has no retaliate: nothing to ask");
  assert.equal(s.test!.bonus, 2);
  assert.equal(inPlay(s, BECKY)!.uses, 1);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
  // A second weapon cannot share her hands.
  const [m1911] = give(s, M1911);
  s = step(s, { type: "play", id: m1911.id });
  assert.equal(s.decision?.title, "Make room for M1911");
});

test("exhausting Becky makes her attack ignore retaliate", () => {
  // "[reaction] When you trigger the above ability, exhaust Becky: This attack
  // ignores the aloof and retaliate keywords."
  const fire = (answer: string) => {
    let s = ready([TOMMY], ["auto_fail"]);
    const becky = equip(s, BECKY);
    const cantor = enemy(s, CANTOR);
    s = step(s, {
      type: "act",
      kind: "fight",
      target: cantor.id,
      source: becky.id,
    });
    assert.equal(s.decision?.title, "Becky");
    assert.equal(
      inPlay(s, BECKY)!.uses,
      1,
      "the ammo is spent before she asks",
    );
    s = choose(s, answer);
    assert.equal(inPlay(s, BECKY)!.uses, 1, "and is not spent twice");
    return finishTest(s);
  };
  const ignored = fire("exhaust");
  assert.equal(inPlay(ignored, BECKY)!.exhausted, true);
  assert.equal(ignored.player.damage, 0, "the failed attack is not punished");
  const punished = fire("keep");
  assert.equal(inPlay(punished, BECKY)!.exhausted, false);
  assert.equal(punished.player.damage, 1, "Cantor of Flame retaliates");
});

test("Loose Cannon makes Tommy discard every Firearm or lose 5 resources", () => {
  // "Revelation - You must either discard each Firearm asset you control or
  // lose 5 resources."
  const drawn = (resources: number, armed: boolean) => {
    let s = ready();
    s.player.resources = resources;
    if (armed) {
      const gun = equip(s, M1911);
      equip(s, GRIP, { attachedTo: gun.id });
      equip(s, REVOLVER);
      equip(s, VEST);
    }
    s.player.deck.unshift({ id: id(), code: LOOSE_CANNON });
    return step(s, { type: "act", kind: "draw" });
  };
  let s = drawn(7, true);
  assert.equal(s.decision?.title, "Loose Cannon");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["firearms", "resources"],
  );
  s = choose(s, "firearms");
  assert.deepEqual(
    s.player.assets.map((a) => a.code),
    [VEST],
    "both Firearms and the grip attached to one of them are gone",
  );
  assert.equal(s.player.resources, 7);
  assert.ok(s.player.discard.some((c) => c.code === LOOSE_CANNON));

  s = choose(drawn(7, true), "resources");
  assert.equal(s.player.resources, 2);
  assert.equal(s.player.assets.length, 4);

  // An option that would change nothing is not offered.
  s = drawn(3, false);
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["resources"],
  );
  s = choose(s, "resources");
  assert.equal(s.player.resources, 0);
  s = drawn(0, false);
  assert.equal(s.decision, null);
  assert.ok(s.player.discard.some((c) => c.code === LOOSE_CANNON));
});

test("Overconfident costs 1 damage after each failed test until two actions discard it", () => {
  // "Put Overconfident into play in your threat area. Forced - After you fail
  // a skill test: Take 1 damage. [action][action]: Discard Overconfident."
  let s = ready([TOMMY], ["auto_fail"]);
  s.player.deck.unshift({ id: id(), code: OVERCONFIDENT });
  s = step(s, { type: "act", kind: "draw" });
  assert.deepEqual(s.player.threats, [OVERCONFIDENT]);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.player.damage, 1);
  s.player.actions = 2;
  s = step(s, {
    type: "act",
    kind: "removeThreat",
    target: OVERCONFIDENT,
    source: TOMMY,
  });
  assert.deepEqual(s.player.threats, []);
  assert.equal(s.player.actions, 0);
  assert.ok(s.player.discard.some((c) => c.code === OVERCONFIDENT));
  // A successful test costs nothing.
  let t = ready();
  t.player.threats = [OVERCONFIDENT];
  t.player.resources = 0;
  t = step(t, { type: "act", kind: "investigate" });
  t = finishTest(t);
  assert.equal(t.player.damage, 0);
  assert.equal(t.player.clues, 1);
});

test("the reprinted M1911 and Vicious Blow behave like the core cards", () => {
  let s = ready();
  const gun = equip(s, M1911);
  const hound = enemy(s, HELLHOUND);
  const [blow] = give(s, VICIOUS);
  assert.equal(card(M1911).duplicate_of, C(19));
  assert.equal(card(VICIOUS).duplicate_of, C(25));
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 1);
  assert.equal(inPlay(s, M1911)!.uses, 3);
  s = finishTest(s, blow.id);
  assert.equal(foe(s, hound), undefined, "2 damage and 1 from Vicious Blow");
});

test("Police Dog adds 1 to an attack or investigation at Tommy's location", () => {
  // "[fast] During an attack or investigation at your location, exhaust Police
  // Dog: The performing investigator gets +1 skill value for this test."
  let s = ready([TOMMY, C(4)]);
  const dog = equip(s, POLICE_DOG);
  const hound = enemy(s, HELLHOUND);
  s = rawStep(s, { type: "act", kind: "fight", target: hound.id });
  assert.equal(s.window?.timing, "beforeCommit");
  const option = fastOptions(s).find((o) => o.id.endsWith(`dog:${dog.id}`));
  assert.ok(option, "offered during Tommy's attack");
  assert.equal(option!.actor, TOMMY);
  s = rawStep(s, { type: "fast", id: option!.id });
  // Nothing else is Fast here, so the window closes into the test.
  assert.equal(s.window, undefined);
  assert.equal(s.test!.bonus, 1);
  assert.equal(inPlay(s, POLICE_DOG)!.exhausted, true);
  s = rawStep(s, { type: "reveal" });
  assert.equal(
    fastOptions(s).some((o) => o.id.includes("dog:")),
    false,
    "an exhausted dog cannot help again",
  );

  // Joe Diamond investigates beside Tommy: the dog helps him too.
  let t = ready([C(4), TOMMY]);
  const tommy = party(t).find((p) => p.code === TOMMY)!;
  tommy.assets.push({
    id: id(),
    code: POLICE_DOG,
    exhausted: false,
    uses: 0,
    damage: 0,
    horror: 0,
  });
  t = rawStep(t, { type: "act", kind: "investigate" });
  const help = fastOptions(t).find((o) => o.id.includes("dog:"));
  assert.equal(help?.actor, TOMMY);
  assert.match(help!.label, /Joe Diamond/);
  t = rawStep(t, { type: "fast", id: help!.id });
  assert.equal((t.test || t.window!.test!).bonus, 1);
  assert.equal(t.player.code, C(4), "Joe is still the one investigating");

  // Not for an evasion, and not from another location.
  let u = ready([TOMMY]);
  equip(u, POLICE_DOG);
  const cantor = enemy(u, CANTOR);
  u = rawStep(u, { type: "act", kind: "evade", target: cantor.id });
  assert.equal(
    fastOptions(u).some((o) => o.id.includes("dog:")),
    false,
  );
  let v = ready([C(4), TOMMY]);
  const far = party(v).find((p) => p.code === TOMMY)!;
  far.assets.push({
    id: id(),
    code: POLICE_DOG,
    exhausted: false,
    uses: 0,
    damage: 0,
    horror: 0,
  });
  v.locations.find((l) => l.code === C(117))!.active = true;
  far.location = C(117);
  v = rawStep(v, { type: "act", kind: "investigate" });
  assert.equal(
    fastOptions(v).some((o) => o.id.includes("dog:")),
    false,
  );
});

test("Rookie Cop takes damage and horror dealt to another investigator at Tommy's location", () => {
  // "Rookie Cop may be assigned damage and/or horror dealt to other
  // investigators at your location."
  let s = ready([C(4), TOMMY]);
  const tommy = party(s).find((p) => p.code === TOMMY)!;
  const cop: Asset = {
    id: id(),
    code: ROOKIE_COP,
    exhausted: false,
    uses: 0,
    damage: 0,
    horror: 0,
  };
  tommy.assets.push(cop);
  s = resolve(s, { kind: "damage", damage: 1, horror: 1 });
  assert.match(s.decision!.title, /Assign 1 damage and 1 horror/);
  s = choose(s, cop.id);
  s = choose(s, cop.id);
  const after = party(s).find((p) => p.code === TOMMY)!.assets[0];
  assert.deepEqual([after.damage, after.horror], [1, 1]);
  assert.deepEqual([s.player.damage, s.player.horror], [0, 0]);

  // From another location he cannot help.
  let t = ready([C(4), TOMMY]);
  const away = party(t).find((p) => p.code === TOMMY)!;
  away.assets.push({ ...cop, id: id() });
  t.locations.find((l) => l.code === C(117))!.active = true;
  away.location = C(117);
  t = resolve(t, { kind: "damage", damage: 1 });
  assert.equal(t.decision, null);
  assert.equal(t.player.damage, 1);
});

test("a defeated Rookie Cop may discover 1 clue at Tommy's location", () => {
  // "[reaction] When Rookie Cop is defeated: Discover 1 clue at your location."
  let s = ready();
  const cop = equip(s, ROOKIE_COP, { damage: 1 });
  const clues = s.locations.find((l) => l.code === s.player.location)!.clues;
  s = resolve(s, { kind: "damage", damage: 1 });
  s = choose(s, cop.id);
  assert.equal(s.decision?.title, "Rookie Cop");
  s = choose(s, "discover");
  assert.equal(inPlay(s, ROOKIE_COP), undefined);
  assert.equal(s.player.clues, 1);
  assert.equal(
    s.locations.find((l) => l.code === s.player.location)!.clues,
    clues - 1,
  );
  // The reaction is optional, and silent where there is no clue.
  let t = ready();
  const second = equip(t, ROOKIE_COP, { horror: 1 });
  t.locations.find((l) => l.code === t.player.location)!.clues = 0;
  t = resolve(t, { kind: "damage", horror: 1 });
  t = choose(t, second.id);
  assert.equal(t.decision, null);
  assert.equal(inPlay(t, ROOKIE_COP), undefined);
});

test("Service Revolver has no Fight action: it returns fire after an enemy attacks Tommy", () => {
  // "Uses (3 ammo). [reaction] After an enemy attacks you, spend 1 ammo:
  // Fight. This attack targets that enemy. You get +1 combat and deal +1
  // damage for this attack."
  let s = ready();
  const revolver = equip(s, REVOLVER);
  const hound = enemy(s, HELLHOUND);
  assert.equal(isWeapon(REVOLVER), false);
  assert.match(
    canAct(s, "fight", hound.id, revolver.id)!,
    /only fires after an enemy attacks you/,
  );
  s = attackedBy(s, hound);
  assert.deepEqual([s.player.damage, s.player.horror], [1, 1]);
  assert.equal(s.decision?.title, "Service Revolver");
  s = choose(s, "fire");
  assert.equal(inPlay(s, REVOLVER)!.uses, 2);
  assert.equal(s.test!.kind, "fight");
  assert.equal(s.test!.bonus, 1);
  assert.equal(s.test!.target, hound.id);
  assert.equal(s.player.actions, 3, "a reaction costs no action");
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);

  // Declining keeps the ammo; an empty revolver is not offered.
  let t = ready();
  equip(t, REVOLVER);
  const cantor = enemy(t, CANTOR);
  t = attackedBy(t, cantor);
  t = choose(t, "skip");
  assert.equal(inPlay(t, REVOLVER)!.uses, 3);
  let u = ready();
  equip(u, REVOLVER, { uses: 0 });
  u = attackedBy(u, enemy(u, CANTOR));
  assert.equal(u.decision, null);
});

test("Protective Vest searches the top 6 cards for a Firearm or Upgrade", () => {
  // "[reaction] After you play Protective Vest: Search the top 6 cards of
  // your deck for a Firearm or Upgrade card and add it to your hand. Shuffle
  // your deck."
  let s = ready();
  const [vest] = give(s, VEST);
  const grip = { id: id(), code: GRIP };
  s.player.deck.splice(3, 0, grip);
  // A Firearm below the sixth card is out of reach.
  s.player.deck.splice(7, 0, { id: id(), code: BECKY });
  s = step(s, { type: "play", id: vest.id });
  assert.equal(inPlay(s, VEST)!.damage, 0);
  assert.equal(card(VEST).health, 2);
  assert.equal(s.decision?.title, "Protective Vest");
  s = choose(s, "search");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.label),
    ["Custom Grip"],
  );
  s = choose(s, grip.id);
  assert.ok(s.player.hand.some((c) => c.id === grip.id));
  assert.equal(s.player.deck.length, 9);

  // Nothing eligible: the deck is still shuffled, and declining is allowed.
  let t = ready();
  const [second] = give(t, VEST);
  t = step(t, { type: "play", id: second.id });
  t = choose(t, "search");
  assert.equal(t.decision, null);
  assert.ok(t.log.some((l) => /No Firearm or Upgrade card/.test(l.text)));
  let u = ready();
  const [third] = give(u, VEST);
  u.player.deck.unshift({ id: id(), code: M1911 });
  u = step(u, { type: "play", id: third.id });
  u = choose(u, "skip");
  assert.equal(
    u.player.deck[0].code,
    M1911,
    "an unsearched deck keeps its order",
  );
});

test("“Make ’em sing” tests combat against remaining health to evade and find a clue", () => {
  // "Parley. Choose an enemy at your location and test combat (X), where X is
  // that enemy's remaining health. If you succeed, automatically evade that
  // enemy and discover 1 clue at your location."
  let s = ready();
  const [sing] = give(s, SING);
  assert.equal(canPlay(s, sing.id), "No enemy at your location.");
  const hound = enemy(s, HELLHOUND, { damage: 1 });
  s = step(s, { type: "play", id: sing.id });
  assert.equal(
    s.player.damage,
    0,
    "a Parley provokes no attack of opportunity",
  );
  assert.equal(s.player.resources, 8);
  assert.equal(s.test!.kind, "parley");
  assert.equal(s.test!.skill, "combat");
  assert.equal(s.test!.difficulty, 2, "3 health, 1 damage");
  s = finishTest(s);
  const evaded = foe(s, hound)!;
  assert.equal(evaded.exhausted, true);
  assert.equal(evaded.engaged, false);
  assert.equal(s.player.clues, 1);
  assert.ok(s.player.discard.some((c) => c.id === sing.id));

  // With two enemies Tommy chooses; a failure changes nothing.
  let t = ready([TOMMY], ["auto_fail"]);
  const [again] = give(t, SING);
  const cantor = enemy(t, CANTOR);
  enemy(t, HELLHOUND);
  t = step(t, { type: "play", id: again.id });
  assert.equal(t.decision?.title, "“Make ’em sing”");
  t = choose(t, cantor.id);
  assert.equal(t.test!.difficulty, 2);
  t = finishTest(t);
  assert.equal(foe(t, cantor)!.exhausted, false);
  assert.equal(t.player.clues, 0);
});

test("Bounty pays the defeated enemy's printed health, to a maximum of 6", () => {
  // "Fast. Play after an enemy at your location is defeated. Investigators at
  // your location gain a total of X resources, distributed as you wish. X is
  // that enemy's printed health (to a maximum of 6)."
  let s = ready();
  const [bounty] = give(s, BOUNTY);
  assert.match(canPlay(s, bounty.id)!, /reaction window/);
  const hound = enemy(s, HELLHOUND, { damage: 2 });
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  assert.equal(s.decision?.title, "Bounty");
  s = choose(s, "play");
  assert.equal(s.player.resources, 13, "Hellhound has 3 printed health");
  assert.ok(s.player.discard.some((c) => c.id === bounty.id));

  // The Servant of Flame's health is per investigator: 5 alone, capped at 6
  // for two investigators.
  let t = ready([TOMMY, C(4)]);
  const [share] = give(t, BOUNTY);
  const servant = enemy(t, SERVANT, { damage: 9 });
  t = resolve(t, { kind: "enemyDamage", id: servant.id, amount: 1 });
  assert.equal(t.decision?.title, "Bounty");
  assert.match(t.decision!.description, /gain 6 resources in total/);
  t = choose(t, "play");
  assert.match(t.decision!.description, /6 resources left/);
  t = choose(t, `one:${C(4)}`);
  t = choose(t, `one:${C(4)}`);
  t = choose(t, `all:${TOMMY}`);
  const joe = party(t).find((p) => p.code === C(4))!;
  const tommy = party(t).find((p) => p.code === TOMMY)!;
  assert.equal(joe.resources, 12);
  assert.equal(tommy.resources, 14);
  assert.ok(tommy.discard.some((c) => c.id === share.id));

  // Declined, or defeated somewhere else: nothing is paid.
  let u = ready();
  give(u, BOUNTY);
  u.locations.find((l) => l.code === C(117))!.active = true;
  const elsewhere = enemy(u, HELLHOUND, {
    damage: 2,
    location: C(117),
    engaged: false,
    engagedWith: undefined,
  });
  u = resolve(u, { kind: "enemyDamage", id: elsewhere.id, amount: 1 });
  assert.equal(u.decision, null);
  assert.equal(u.player.resources, 10);
});

test("Custom Grip attaches to a Firearm and can return it to hand to be played again", () => {
  // "Fast. Play only during your turn. Attach to a Firearm asset you control.
  // [fast] During your turn, except during an action, discard Custom Grip:
  // Return attached asset to your hand. You may play a Firearm asset from your
  // hand (paying its cost)."
  let s = ready();
  const [grip] = give(s, GRIP);
  assert.equal(canPlay(s, grip.id), "Attach to a Firearm asset you control.");
  const gun = equip(s, M1911, { uses: 0 });
  s = step(s, { type: "play", id: grip.id });
  assert.equal(s.player.actions, 3, "Fast");
  assert.equal(s.player.resources, 9);
  const attached = inPlay(s, GRIP)!;
  assert.equal(attached.attachedTo, gun.id);
  assert.ok(validSave(structuredClone(s)));

  assert.equal(canAct(s, "customGrip", attached.id), null);
  s = step(s, { type: "act", kind: "customGrip", target: attached.id });
  assert.equal(s.player.actions, 3);
  assert.equal(inPlay(s, GRIP), undefined);
  assert.equal(inPlay(s, M1911), undefined);
  assert.ok(s.player.discard.some((c) => c.id === grip.id));
  assert.equal(s.decision?.title, "Custom Grip");
  s = choose(s, gun.id);
  assert.equal(
    inPlay(s, M1911)!.uses,
    4,
    "it enters play with its printed ammo",
  );
  assert.equal(s.player.resources, 6);

  // With two Firearms the player picks one; declining to replay is allowed.
  let t = ready();
  const [second] = give(t, GRIP);
  equip(t, M1911);
  const revolver = equip(t, REVOLVER);
  t = step(t, { type: "play", id: second.id });
  assert.equal(t.decision?.title, "Custom Grip");
  t = choose(t, revolver.id);
  assert.equal(inPlay(t, GRIP)!.attachedTo, revolver.id);
  t = step(t, { type: "act", kind: "customGrip", target: inPlay(t, GRIP)!.id });
  t = choose(t, "skip");
  assert.ok(t.player.hand.some((c) => c.id === revolver.id));
  assert.equal(t.player.resources, 9);
});

test("Custom Grip cannot be used during an action and leaves play with its Firearm", () => {
  let s = ready();
  const gun = equip(s, M1911);
  const grip = equip(s, GRIP, { attachedTo: gun.id });
  const hound = enemy(s, HELLHOUND);
  const dog = equip(s, POLICE_DOG);
  s = rawStep(s, { type: "openWindow" });
  assert.ok(
    fastOptions(s).some((o) => o.id.endsWith(`grip:${grip.id}`)),
    "between actions, during his turn",
  );
  s = rawStep(s, { type: "passWindow" });
  s = rawStep(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: gun.id,
  });
  // Police Dog keeps a Fast window open during the attack.
  assert.ok(s.window?.test, "a Fast window during the attack");
  assert.deepEqual(
    fastOptions(s).map((o) => o.id),
    [`${TOMMY}:dog:${dog.id}`],
  );
  // The attached Firearm is discarded: the grip goes to the discard pile.
  let t = ready();
  const other = equip(t, M1911);
  const held = equip(t, GRIP, { attachedTo: other.id });
  t = resolve(t, { kind: "discardAsset", id: other.id });
  assert.deepEqual(t.player.assets, []);
  assert.ok(t.player.discard.some((c) => c.id === held.id));
  assert.ok(t.log.some((l) => /Custom Grip is discarded/.test(l.text)));
});

test("Iron Sights gives +3 to the next attack with its Firearm this turn, without an attack of opportunity", () => {
  // "Attach to a Firearm asset you control. [action] Exhaust Iron Sights: You
  // get +3 skill value the next time you fight using attached asset this turn.
  // This action does not provoke attacks of opportunity."
  let s = ready();
  const gun = equip(s, M1911);
  const other = equip(s, REVOLVER);
  const [card] = give(s, SIGHTS);
  s = step(s, { type: "play", id: card.id });
  s = choose(s, gun.id);
  const sights = inPlay(s, SIGHTS)!;
  assert.equal(sights.attachedTo, gun.id);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "ironSights", target: sights.id });
  assert.equal(s.error, null);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage, 0, "no attack of opportunity");
  assert.equal(inPlay(s, SIGHTS)!.exhausted, true);
  assert.match(canAct(s, "ironSights", sights.id)!, /exhausted/);
  // Bare hands do not use the attached asset.
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  assert.equal(s.test!.bonus, 0);
  s = finishTest(s);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 4, "+1 from the M1911 and +3 from Iron Sights");
  s = finishTest(s);
  assert.equal(foe(s, hound), undefined);
  assert.equal(other.uses, 3);

  // Returned to hand by Custom Grip and played again, the Firearm is a new
  // card in play: the bonus promised to the attached asset is gone.
  let u = ready();
  const first = equip(u, M1911);
  const aimed = equip(u, SIGHTS, { attachedTo: first.id });
  const grip = equip(u, GRIP, { attachedTo: first.id });
  u = step(u, { type: "act", kind: "ironSights", target: aimed.id });
  u = step(u, { type: "act", kind: "customGrip", target: grip.id });
  u = choose(u, first.id);
  assert.equal(inPlay(u, SIGHTS), undefined, "discarded with its Firearm");
  assert.equal(u.player.flags[`sights_${first.id}`], undefined);
  const rat = enemy(u, HELLHOUND);
  u = step(u, { type: "act", kind: "fight", target: rat.id, source: first.id });
  assert.equal(u.test!.bonus, 1);

  // The bonus does not outlast the turn.
  let t = ready();
  const pistol = equip(t, M1911);
  const mounted = equip(t, SIGHTS, { attachedTo: pistol.id });
  t = step(t, { type: "act", kind: "ironSights", target: mounted.id });
  assert.equal(t.player.flags[`sights_${pistol.id}`], 3);
  t = step(t, { type: "endTurn" });
  const tommy = party(t).find((p) => p.code === TOMMY)!;
  assert.equal(tommy.flags[`sights_${pistol.id}`], undefined);
  assert.equal(
    tommy.assets.find((a) => a.code === SIGHTS)!.exhausted,
    false,
    "it readies during upkeep like any card in play",
  );
});

test("Physical Fitness is a move that heals 2 damage and provokes attacks of opportunity", () => {
  // "Move. After this move, heal 2 damage."
  let s = ready();
  const [fitness] = give(s, FITNESS);
  assert.equal(canPlay(s, fitness.id), "No connecting location to move to.");
  s.locations.find((l) => l.code === C(117))!.active = true;
  s.player.damage = 3;
  enemy(s, CANTOR);
  s = step(s, { type: "play", id: fitness.id });
  assert.equal(s.player.location, C(117));
  assert.equal(
    s.player.damage,
    2,
    "1 from the attack of opportunity, 2 healed",
  );
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
  assert.equal(s.enemies[0].location, C(117), "the engaged enemy follows");
});

test("Restrained evades a non-Elite attacker and keeps it from readying", () => {
  // "Fast. Play after a non-Elite enemy attacks you. Automatically evade that
  // enemy and attach Restrained to it. Attached enemy cannot ready. Forced -
  // When the round ends, if attached enemy is not a Humanoid: Discard
  // Restrained."
  let s = ready();
  const [restrained] = give(s, RESTRAINED);
  assert.match(canPlay(s, restrained.id)!, /reaction window/);
  const cantor = enemy(s, CANTOR);
  s = attackedBy(s, cantor);
  assert.equal(s.player.damage, 1, "the attack itself is not prevented");
  assert.equal(s.decision?.title, "Restrained");
  s = choose(s, "play");
  assert.equal(s.player.resources, 9);
  const held = foe(s, cantor)!;
  assert.equal(held.exhausted, true);
  assert.equal(held.engaged, false);
  assert.equal(inPlay(s, RESTRAINED)!.attachedTo, cantor.id);
  assert.ok(validSave(structuredClone(s)));
  assert.ok(decodeSave(JSON.parse(JSON.stringify(s))));

  // A Humanoid stays restrained round after round.
  s = nextRound(s);
  assert.equal(foe(s, cantor)!.exhausted, true);
  assert.equal(inPlay(s, RESTRAINED)!.attachedTo, cantor.id);
  s = nextRound(s);
  assert.equal(foe(s, cantor)!.exhausted, true);

  // Defeating the enemy discards the attachment.
  s = resolve(s, { kind: "enemyDamage", id: cantor.id, amount: 2 });
  assert.equal(foe(s, cantor), undefined);
  assert.equal(inPlay(s, RESTRAINED), undefined);
  assert.ok(s.player.discard.some((c) => c.id === restrained.id));
});

test("Restrained lets go of a non-Humanoid at the end of the round and never holds an Elite", () => {
  let s = ready();
  const [restrained] = give(s, RESTRAINED);
  const hound = enemy(s, HELLHOUND);
  s = attackedBy(s, hound);
  s = choose(s, "play");
  assert.equal(inPlay(s, RESTRAINED)!.attachedTo, hound.id);
  s = nextRound(s);
  assert.equal(
    foe(s, hound)!.exhausted,
    true,
    "it did not ready during this round's upkeep",
  );
  assert.equal(
    inPlay(s, RESTRAINED),
    undefined,
    "discarded when the round ended",
  );
  assert.ok(s.player.discard.some((c) => c.id === restrained.id));
  // Free again, it readies in the next upkeep and engages Tommy.
  s = nextRound(s);
  assert.equal(foe(s, hound)!.exhausted, false);
  assert.equal(foe(s, hound)!.engagedWith, TOMMY);

  let t = ready();
  give(t, RESTRAINED);
  const servant = enemy(t, SERVANT);
  t = attackedBy(t, servant);
  assert.equal(t.decision, null, "the Servant of Flame is Elite");
  assert.equal(t.player.hand.length, 1);
});

test("Stakeout investigates with +2 intellect and heals 1 horror on success", () => {
  // "Investigate. You get +2 intellect for this investigation. If you
  // succeed, heal 1 horror."
  let s = ready();
  const [stakeout] = give(s, STAKEOUT);
  s.player.horror = 2;
  s = step(s, { type: "play", id: stakeout.id });
  assert.equal(s.test!.kind, "investigate");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.resources, 8);
  let t = ready([TOMMY], ["auto_fail"]);
  const [failed] = give(t, STAKEOUT);
  t.player.horror = 2;
  t = step(t, { type: "play", id: failed.id });
  t = finishTest(t);
  assert.equal(t.player.horror, 2);
  assert.equal(t.player.clues, 0);
});

test("Adapt and Overcome commits only to attacks and evasions and ignores retaliate", () => {
  // "Commit only to a skill test during an attack or evasion. The performing
  // investigator ignores the alert and retaliate keywords during this test."
  let s = ready([TOMMY], ["auto_fail"]);
  const [adapt] = give(s, ADAPT);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, adapt.id), 0);
  s = finishTest(s);
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "evade", target: cantor.id });
  assert.equal(commitValue(s, adapt.id), 2, "agility and wild");
  s = finishTest(s);
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  assert.equal(commitValue(s, adapt.id), 2, "combat and wild");
  s = finishTest(s, adapt.id);
  assert.equal(s.player.damage, 0, "Cantor of Flame does not retaliate");
  assert.ok(s.log.some((l) => /does not retaliate/.test(l.text)));
});

test("Armed to the Teeth gains two wild icons on a test started by Tommy's own Item", () => {
  // "While it is committed to a skill test on an Item asset you control, Armed
  // to the Teeth gains [wild] [wild]."
  let s = ready();
  const [armed] = give(s, ARMED);
  const gun = equip(s, M1911);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  assert.equal(commitValue(s, armed.id), 1, "bare hands: its combat icon");
  s = finishTest(s);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(commitValue(s, armed.id), 3, "combat and two wild icons");
  s = finishTest(s, armed.id);
  // An investigation has no matching icon without an Item.
  let t = ready();
  const [second] = give(t, ARMED);
  t = step(t, { type: "act", kind: "investigate" });
  assert.equal(commitValue(t, second.id), 0);
});

test("two Iron Sights on one Firearm each add their +3 to the next attack", () => {
  let s = ready();
  const gun = equip(s, M1911);
  const first = equip(s, SIGHTS, { attachedTo: gun.id });
  const second = equip(s, SIGHTS, { attachedTo: gun.id });
  const hound = enemy(s, HELLHOUND, { exhausted: true, engaged: false });
  s = step(s, { type: "act", kind: "ironSights", target: first.id });
  s = step(s, { type: "act", kind: "ironSights", target: second.id });
  assert.equal(s.player.actions, 1);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 7, "+1 from the M1911 and +3 from each copy");
  s = finishTest(s);
  s = step(s, { type: "endTurn" });
  assert.equal(
    party(s).find((p) => p.code === TOMMY)!.flags[`sights_${gun.id}`],
    undefined,
  );
});

test("each copy of a reaction event may answer the same trigger", () => {
  // Grimoire, "Triggering Condition": "If multiple instances of the same
  // ability are eligible to initiate, each instance may be used once."
  let s = ready();
  give(s, BOUNTY, BOUNTY);
  const hound = enemy(s, HELLHOUND, { damage: 2 });
  s = resolve(s, { kind: "enemyDamage", id: hound.id, amount: 1 });
  assert.equal(s.decision?.title, "Bounty");
  s = choose(s, "play");
  assert.equal(s.player.resources, 13);
  assert.equal(s.decision?.title, "Bounty", "the second copy is offered too");
  s = choose(s, "play");
  assert.equal(s.player.resources, 16);
  assert.equal(s.decision, null);
  assert.equal(s.player.discard.filter((c) => c.code === BOUNTY).length, 2);

  // Lesson Learned: "Play after an enemy attacks you. Discover 1 clue."
  let d = ready([C(1)]);
  give(d, C(22), C(22));
  d.player.flags.daniela = true;
  d = attackedBy(d, enemy(d, CANTOR));
  assert.equal(d.decision?.title, "Lesson Learned");
  d = choose(d, "play");
  assert.equal(d.decision?.title, "Lesson Learned");
  d = choose(d, "play");
  assert.equal(d.player.clues, 2);
  assert.equal(d.player.resources, 8);
  assert.equal(d.decision, null);

  // “Look what I found!”: "Play after you fail a skill test by 2 or less
  // while investigating. Discover 2 clues at your location."
  let l = ready([C(1)], ["-2"]);
  give(l, C(78), C(78));
  l.locations.find((x) => x.code === l.player.location)!.clues = 5;
  l = step(l, { type: "act", kind: "investigate" });
  l = finishTest(l);
  assert.equal(l.decision?.title, "Look what I found!");
  l = choose(l, "play");
  assert.equal(l.decision?.title, "Look what I found!");
  l = choose(l, "play");
  assert.equal(l.player.clues, 4);
  assert.equal(l.decision, null);

  // Gather Intel: "Play when an enemy enters your location. Draw 2 cards."
  let g = ready([C(4)]);
  give(g, C(36), C(36));
  g = resolve(g, { kind: "revelation", code: HELLHOUND });
  assert.equal(g.decision?.title, "Gather Intel");
  g = choose(g, "play");
  assert.equal(g.decision?.title, "Gather Intel");
  g = choose(g, "play");
  assert.equal(g.player.hand.length, 4, "two cards for each copy");
  assert.equal(g.player.resources, 8);
});

test("“Make ’em sing” finds its clue before the Black Chamber Operative reacts to the evasion", () => {
  // The Operative: "Forced - After you evade Black Chamber Operative: Place 1
  // of your clues on your location. If you cannot, this enemy readies, engages
  // you, and makes an immediate attack." The evasion and the clue are one
  // effect, so Tommy holds the clue when that ability resolves.
  let s = ready([TOMMY, C(7)]);
  const [sing] = give(s, SING);
  const operative = enemy(s, C(9), { owner: C(7), engagedWith: C(7) });
  const here = () => s.locations.find((l) => l.code === s.player.location)!;
  const clues = here().clues;
  assert.equal(s.player.clues, 0);
  s = step(s, { type: "play", id: sing.id });
  assert.equal(s.test!.difficulty, 2);
  s = finishTest(s);
  assert.equal(s.player.code, TOMMY);
  assert.deepEqual(
    [s.player.damage, s.player.horror],
    [0, 0],
    "the Operative does not attack",
  );
  assert.equal(s.player.clues, 0, "the clue he found is placed back");
  assert.equal(here().clues, clues);
  const evaded = foe(s, operative)!;
  assert.equal(evaded.exhausted, true);
  assert.equal(evaded.engaged, false);
});

test("Service Revolver follows the attacker to another location", () => {
  // Grimoire FAQ: the reaction targets the enemy that attacked, "allowing
  // them to attack even an enemy that is presently at a different location".
  let s = ready();
  equip(s, REVOLVER);
  s.locations.find((l) => l.code === C(117))!.active = true;
  const hound = enemy(s, HELLHOUND, {
    location: C(117),
    engaged: false,
    engagedWith: undefined,
  });
  s = resolve(s, { kind: "attack", id: hound.id });
  assert.equal(s.decision?.title, "Service Revolver");
  s = choose(s, "fire");
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
  assert.equal(foe(s, hound)!.location, C(117));
});

test("Becky does not ask about retaliate when the target is exhausted", () => {
  let s = ready();
  const becky = equip(s, BECKY);
  const cantor = enemy(s, CANTOR, { exhausted: true, engaged: false });
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: becky.id,
  });
  assert.equal(s.decision, null);
  assert.equal(s.test!.bonus, 2);
});
