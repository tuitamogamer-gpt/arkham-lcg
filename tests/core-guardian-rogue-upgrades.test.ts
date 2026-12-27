import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { tableProblems } from "./invariants";
import {
  canAct,
  canCommit,
  canPlay,
  commitValue,
  party,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import {
  ready as fixture,
  give,
  choose,
  resolve as trigger,
  enemy,
  equip,
} from "./upgradeFixtures";
import {
  buy,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { decodeSave, validSave } from "../src/game/storage";
import type { Asset, Enemy, GameState } from "../src/game/types";

const DANIELA = C(1),
  JOE = C(4),
  TRISH = C(7),
  DEXTER = C(10);
const COUNTER = C(26),
  BODYGUARD = C(27),
  HAMMER = C(28),
  WINCHESTER = C(29);
const STICKY = C(54),
  STRIKE = C(55),
  DOLLAR = C(56),
  SIGHT = C(57);
const CANTOR = C(121),
  HOUND = C(122),
  SERVANT = C(114);
const DORMS = C(117),
  QUAD = C(116),
  LIBRARY = C(120);

const ready = (codes = [DANIELA], token = "0") => fixture(codes, [token]);
function finish(s: GameState) {
  assert.equal(s.test?.stage, "commit");
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.stage, "revealed");
  return step(s, { type: "resolve" });
}
const damage = (s: GameState, en: Enemy) =>
  s.enemies.find((e) => e.id === en.id)?.damage;
const fight = (s: GameState, en: Enemy, weapon: Asset, heavy = false) =>
  step(s, {
    type: "act",
    kind: heavy ? "sledgehammer" : "fight",
    target: en.id,
    source: weapon.id,
  });
const actor = (s: GameState, who: string) =>
  party(s).find((p) => p.code === who)!;
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};

test("Core XP purchases respect primary and secondary classes, level limits and matching titles", () => {
  const choices = (investigator: string, faction: string) =>
    upgradeChoices(investigator, STARTER_DECKS[investigator], 5).filter(
      (x) => card(x.code).faction_code === faction,
    );
  assert.deepEqual(
    choices(DANIELA, "guardian").map((x) => x.code),
    [COUNTER, BODYGUARD, HAMMER, WINCHESTER],
  );
  assert.deepEqual(
    choices(JOE, "guardian").map((x) => x.code),
    [COUNTER, BODYGUARD],
  );
  assert.deepEqual(
    choices(TRISH, "rogue").map((x) => x.code),
    [STICKY, STRIKE, DOLLAR, SIGHT],
  );
  assert.deepEqual(
    choices(DEXTER, "rogue").map((x) => x.code),
    [STICKY, STRIKE],
  );
  assert.equal(
    choices(DANIELA, "guardian").find((x) => x.code === BODYGUARD)?.replaces,
    C(16),
  );
  assert.equal(
    choices(TRISH, "rogue").find((x) => x.code === STICKY)?.replaces,
    C(48),
  );
  assert.equal(
    choices(TRISH, "rogue").find((x) => x.code === SIGHT)?.replaces,
    C(53),
  );
});

test("Counterattack (1) cancels an attack on a teammate and deals one damage before attack reactions", () => {
  let s = ready([DANIELA, JOE]);
  const c = give(s, COUNTER);
  assert.match(canPlay(s, c.id)!, /reaction/);
  const en = enemy(s, HOUND, { engagedWith: JOE });
  s = trigger(s, { kind: "attack", id: en.id, source: "enemy", actor: JOE });
  assert.equal(s.decision?.title, "Counterattack");
  s = choose(s, `counter:${DANIELA}`);
  assert.equal(actor(s, JOE).damage + actor(s, JOE).horror, 0);
  assert.equal(damage(s, en), 1);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(actor(s, DANIELA).resources, 9);
  assert.equal(actor(s, DANIELA).flags.daniela, undefined);
  assert.ok(!s.decision);
  assert.ok(actor(s, DANIELA).discard.some((x) => x.id === c.id));
});

test("Counterattack (1) requires a resource and proximity", () => {
  for (const distant of [false, true]) {
    let s = ready([JOE, TRISH]);
    give(s, COUNTER);
    if (distant) s.player.location = open(s, DORMS).code;
    else s.player.resources = 0;
    const en = enemy(s, CANTOR, {
      location: s.companions[0].location,
      engagedWith: TRISH,
    });
    s = trigger(s, {
      kind: "attack",
      id: en.id,
      source: "enemy",
      actor: TRISH,
    });
    assert.ok(!s.decision);
    assert.equal(actor(s, TRISH).damage, 1);
    assert.equal(damage(s, en), 0);
  }
});

test("Bodyguard (2) soaks a teammate's damage but not horror, and its owner may strike for two", () => {
  let s = ready([JOE, TRISH]);
  const a = equip(s, BODYGUARD, { damage: 2 });
  const hound = enemy(s, HOUND);
  s = trigger(s, { kind: "damage", damage: 1, horror: 1, actor: TRISH });
  s = choose(s, a.id);
  assert.equal(s.decision?.title, "Bodyguard (2)");
  assert.equal(s.player.code, JOE);
  s = choose(s, hound.id);
  assert.equal(damage(s, hound), 2);
  assert.equal(actor(s, TRISH).damage, 0);
  assert.equal(actor(s, TRISH).horror, 1);
  assert.ok(actor(s, JOE).discard.some((c) => c.id === a.id));
});

test("Bodyguard (2) also triggers on defeat by horror, excluding enemies immune to player effects", () => {
  let s = ready();
  const a = equip(s, BODYGUARD, { horror: 1 });
  enemy(s, "60553");
  const cantor = enemy(s, CANTOR);
  s = trigger(s, { kind: "damage", horror: 1 });
  s = choose(s, a.id);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [cantor.id, "skip"],
  );
  s = choose(s, cantor.id);
  assert.equal(damage(s, cantor), undefined);
});

test("Sledgehammer (3) has a single-action attack for two damage and a distinct two-action attack", () => {
  let s = ready();
  const hammer = equip(s, HAMMER);
  const boss = enemy(s, SERVANT);
  s = fight(s, boss, hammer);
  assert.equal(s.test?.bonus, 0);
  s = finish(s);
  assert.equal(damage(s, boss), 2);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.assets[0].exhausted, false);
  s = fight(s, boss, hammer, true);
  assert.equal(s.test?.bonus, 3);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 2);
  assert.equal(s.player.flags.spent, 3);
  assert.equal(s.player.damage, 0, "neither swing provokes an attack");
  s = finish(s);
  assert.equal(s.decision?.title, "Sledgehammer");
  s = choose(s, "exhaust");
  assert.equal(s.player.assets[0].exhausted, true);
  assert.equal(damage(s, boss), undefined);
});

test("A heavy swing can keep Sledgehammer ready, dealing only one damage", () => {
  let s = ready();
  const hammer = equip(s, HAMMER);
  const hound = enemy(s, HOUND);
  s = choose(finish(fight(s, hound, hammer, true)), "keep");
  assert.equal(damage(s, hound), 1);
  assert.equal(s.player.assets[0].exhausted, false);
  assert.match(canAct(s, "sledgehammer", hound.id, hammer.id)!, /2 actions/);
  assert.equal(canAct(s, "fight", hound.id, hammer.id), null);
  assert.ok(canAct(s, "sledgehammer", hound.id, "missing"));
});

test("An exhausted Sledgehammer can attack but cannot pay its optional cost again", () => {
  let s = ready();
  const hammer = equip(s, HAMMER, { exhausted: true });
  const hound = enemy(s, HOUND);
  s = finish(fight(s, hound, hammer, true));
  assert.equal(damage(s, hound), 1);
  assert.ok(!s.decision);
});

test("Winchester Model 12 (5) spends ammo and deals one plus the success margin capped at five total", () => {
  for (const [token, expected] of [
    ["-4", 1],
    ["-2", 3],
    ["+1", 5],
  ] as const) {
    let s = ready([DANIELA], token);
    const gun = equip(s, WINCHESTER);
    const boss = enemy(s, SERVANT);
    s = fight(s, boss, gun);
    assert.equal(s.player.assets[0].uses, 2);
    assert.equal(s.test?.bonus, 3);
    s = finish(s);
    assert.equal(damage(s, boss) ?? 5, expected, token);
    s.player.assets[0].uses = 0;
    const hound = enemy(s, HOUND);
    assert.match(canAct(s, "fight", hound.id, gun.id)!, /ammunition/);
  }
});

test("Winchester Model 12 (5) replaces friendly-fire damage with the failure margin up to five", () => {
  for (const [difficulty, expected] of [
    [4, 2],
    [9, 5],
  ] as const) {
    let s = ready([DANIELA, JOE], "-6");
    const gun = equip(s, WINCHESTER);
    const en = enemy(s, HOUND, { engagedWith: JOE });
    s = fight(s, en, gun);
    s.test!.difficulty = difficulty;
    s = finish(s);
    assert.equal(actor(s, JOE).damage, expected);
    assert.equal(damage(s, en), 0);
  }
});

test("Daniela can use a loaded Winchester but not an empty one for her reaction", () => {
  let s = ready();
  const gun = equip(s, WINCHESTER, { uses: 1 });
  const empty = equip(s, WINCHESTER, { uses: 0 });
  const en = enemy(s, HOUND);
  s = trigger(s, { kind: "attack", id: en.id, source: "enemy" });
  assert.equal(s.decision?.title, "Daniela strikes back");
  assert.ok(!s.decision!.choices.some((x) => x.id === empty.id));
  s = choose(s, gun.id);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.assets[0].uses, 0);
  assert.equal(s.test?.bonus, 3);
});

test("Sticky Fingers (2) plays Fast and shares its title limit with the starter", () => {
  let s = ready([TRISH]);
  const upgraded = give(s, STICKY);
  const starter = give(s, C(48));
  const hound = enemy(s, HOUND);
  s = step(s, { type: "play", id: upgraded.id });
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.damage, 0);
  assert.match(canPlay(s, starter.id)!, /Limit 1/);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  s = finish(s);
  assert.equal(s.decision?.title, "Sticky Fingers (2)");
  s = choose(s, "use");
  assert.equal(s.player.assets[0].exhausted, true);
  assert.equal(s.player.resources, 10);
});

test("Decisive Strike (2) grants +2 combat, +1 damage and pays five only on a defeat", () => {
  for (const [code, reward] of [
    [CANTOR, 5],
    [HOUND, 0],
  ] as const) {
    let s = ready([TRISH]);
    const strike = give(s, STRIKE);
    assert.ok(canPlay(s, strike.id));
    const en = enemy(s, code);
    s = step(s, { type: "play", id: strike.id });
    assert.equal(s.test?.bonus, 2);
    assert.equal(s.player.damage, 0);
    s = finish(s);
    assert.equal(s.player.resources, 8 + reward);
    assert.equal(damage(s, en), reward ? undefined : 2);
  }
});

test("Another Day, Another Dollar (3) starts in play, stacking twice and surviving a mulligan and reload", () => {
  let entry = { deck: [...STARTER_DECKS[TRISH]], xp: 6 };
  entry = buy(entry, TRISH, DOLLAR);
  entry = buy(entry, TRISH, DOLLAR);
  assert.equal(entry.deck.length, 35);
  assert.ok(validCampaignDeck(TRISH, entry.deck));
  let s = createGame("easy", 12056, [TRISH, DEXTER], { [TRISH]: entry.deck });
  assert.equal(s.player.assets.filter((a) => a.code === DOLLAR).length, 2);
  assert.equal(s.player.resources, 9);
  assert.equal(s.companions[0].resources, 5);
  assert.ok(
    ![...s.player.deck, ...s.player.hand].some((c) => c.code === DOLLAR),
  );
  while (s.status === "mulligan")
    s = step(s, { type: "mulligan", ids: s.player.hand.map((c) => c.id) });
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(copy));
  s = decodeSave(copy)!;
  assert.equal(actor(s, TRISH).resources, 9);
  assert.deepEqual(tableProblems(s), []);
});

test("Dexter's elder sign cannot return another investigator's Permanent to hand", () => {
  let s = ready([TRISH, DEXTER]);
  const dollar = equip(s, DOLLAR);
  const sticky = equip(s, STICKY);
  s = trigger(s, { kind: "dexterSign", actor: DEXTER });
  assert.ok(s.decision?.choices.some((x) => x.id === sticky.id));
  assert.ok(!s.decision?.choices.some((x) => x.id === dollar.id));
});

test("Out of Sight (3) on a teammate's evade moves the performer up to two links after succeeding by one", () => {
  let s = ready([JOE, TRISH], "-2");
  const sight = give(s, SIGHT, s.companions[0]);
  open(s, DORMS);
  open(s, QUAD);
  open(s, LIBRARY);
  const cantor = enemy(s, CANTOR);
  const hound = enemy(s, HOUND);
  const start = s.player.location;
  s = step(s, { type: "act", kind: "evade", target: cantor.id });
  assert.equal(commitValue(s, sight.id), 3);
  s = step(s, { type: "commit", id: sight.id });
  s = finish(s);
  while (s.decision?.title.startsWith("Choose "))
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Out of Sight (3)");
  assert.ok(!s.decision!.choices.some((x) => x.id === LIBRARY));
  s = choose(s, QUAD);
  assert.equal(actor(s, JOE).location, QUAD);
  assert.equal(actor(s, TRISH).location, start);
  assert.equal(s.enemies.find((e) => e.id === hound.id)?.location, start);
  assert.ok(!s.enemies.some((en) => en.engagedWith === JOE));
});

test("Out of Sight (3) needs a positive margin and forbids another copy by title", () => {
  let s = ready([TRISH], "-3");
  const sight = give(s, SIGHT);
  const base = give(s, C(53));
  open(s, DORMS);
  const en = enemy(s, HOUND);
  s = step(s, { type: "act", kind: "evade", target: en.id });
  s = step(s, { type: "commit", id: sight.id });
  assert.equal(canCommit(s, base.id), false);
  s = finish(s);
  assert.equal(s.enemies[0].exhausted, true);
  assert.ok(!s.decision);
});
