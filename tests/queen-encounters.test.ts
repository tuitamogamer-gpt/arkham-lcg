import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  give,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import { code as C, card } from "../src/game/data";
import {
  canAct,
  canCommit,
  canPlay,
  engaged,
  engagedWith,
  enemyHealth,
  fastOptions,
  party,
  protectedByFire,
  reduceGame as raw,
  totalDoom,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import type { GameState, Enemy } from "../src/game/types";

const JOE = C(4),
  TRISH = C(7),
  DEXTER = C(10),
  ISABELLE = C(13);
const KNIGHT = C(177),
  HERALD = C(178),
  FAINT = C(179),
  MOTHER = C(179) + "b",
  SERVANT = C(180);
const ASH = C(176),
  ZEALOT = C(188),
  MAGICIAN = C(189),
  INVOCATION = C(190),
  DECAY = C(191),
  VAPORS = C(192),
  LANGUOR = C(193),
  DISSONANCE = C(194),
  TORMENT = C(195);
const CANTOR = C(121),
  HOUND = C(122),
  TRUTH = C(125);
const ROOM = C(113),
  DORMS = C(117),
  QUAD = C(116);
const unengaged = { engaged: false, engagedWith: undefined };
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const find = (s: GameState, id: string) =>
  s.enemies.find((en) => en.id === id)!;
const spawn = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const finish = (s: GameState) => step(reveal(s), { type: "resolve" });
const damage = (s: GameState, en: Enemy, amount = 1) =>
  resolve(s, { kind: "enemyDamage", id: en.id, amount });
const endRound = (s: GameState) => {
  s.encounterDeck = [...party(s).map(() => TRUTH), HOUND];
  return resolve(s, { kind: "roundEnd", actor: "scenario" });
};
function reload(s: GameState) {
  const v = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(v));
  const decoded = decodeSave(v);
  assert.ok(decoded);
  assert.deepEqual(JSON.parse(JSON.stringify(decoded)), v);
  return decoded;
}
function queen(codes = [JOE], token = "0") {
  let s = createGame("easy", 2712, codes, {}, { scenarioId: C(168) });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.discard = [];
    p.resources = 10;
  }
  s.bag = [token];
  return s;
}
function open(s: GameState, ...locations: string[]) {
  for (const code of locations)
    s.locations.find((l) => l.code === code)!.active = true;
}
function failed(s: GameState, code: string) {
  s.bag = ["auto_fail"];
  s = spawn(s, code);
  assert.equal(s.test?.source, code);
  return finish(s);
}

for (const [code, skill, difficulty] of [
  [ASH, "willpower", 4],
  [INVOCATION, "willpower", 3],
  [DECAY, "willpower", 4],
  [VAPORS, "agility", 3],
  [DISSONANCE, "willpower", 3],
  [TORMENT, "willpower", 3],
] as const)
  test(
    card(code).name + " tests the printed skill and has no effect on success",
    () => {
      let s = ready([skill === "agility" ? TRISH : DEXTER]);
      const held = give(s, C(89));
      const a = equip(s, C(88));
      s = spawn(s, code);
      assert.equal(s.test?.skill, skill);
      assert.equal(s.test?.difficulty, difficulty);
      assert.equal(s.encounterDiscard.includes(code), false);
      s = finish(s);
      assert.equal(s.decision, null);
      assert.deepEqual(s.player.hand, [held]);
      assert.deepEqual(s.player.assets, [a]);
      assert.equal(s.player.actions, 3);
      assert.equal(s.player.damage + s.player.horror + totalDoom(s), 0);
      assert.equal(s.encounterDiscard.at(-1), code);
      assert.equal(s.peril, undefined);
    },
  );

test("Ashen Rebirth selects the larger existing wound and bypasses all soak", () => {
  for (const type of ["damage", "horror"] as const) {
    let s = ready([JOE]);
    const a = equip(s, C(115));
    s.player[type] = 1;
    s = failed(s, ASH);
    assert.equal(s.player[type], 3);
    assert.equal(s.player.damage + s.player.horror, 3);
    assert.deepEqual(s.player.assets, [a]);
    assert.equal(s.decision, null);
  }
});
test("Ashen Rebirth leaves ties to the tested investigator", () => {
  let s = failed(ready([JOE]), ASH);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    ["damage", "horror"],
  );
  s = choose(reload(s), "horror");
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 2);
});
test("Zealot arrives Aloof with a doom token, survives round cleanup, and never advances an agenda on entry", () => {
  let s = ready([JOE]);
  s.doom = 2;
  s = spawn(s, ZEALOT);
  const en = s.enemies[0];
  assert.ok(en.aloof && !en.engaged);
  assert.equal(en.doom, 1);
  assert.equal(totalDoom(s), 3);
  assert.equal(s.agenda, 1);
  assert.match(canAct(s, "fight", en.id)!, /aloof/);
  assert.equal(canAct(s, "engage", en.id), null);
  s.doom = 0;
  s = endRound(reload(s));
  assert.equal(s.round, 2);
  assert.ok(find(s, en.id).aloof && !find(s, en.id).engaged);
  assert.equal(totalDoom(s), 2);
  s = begin(s, "engage", undefined, en.id);
  assert.ok(engaged(s).some((e) => e.id === en.id));
  s = settle(finish(begin(s, "fight", undefined, en.id)));
  assert.equal(s.enemies.length, 0);
  assert.equal(totalDoom(s), 1);
  assert.ok(s.encounterDiscard.includes(ZEALOT));
});
test("Dark Magician can place its doom on itself and triggers while exhausted", () => {
  let s = ready([JOE]);
  const mage = enemy(s, MAGICIAN, { ...unengaged, exhausted: true });
  s = endRound(s);
  assert.equal(find(s, mage.id).doom, 1);
  assert.equal(s.doom, 1);
  assert.equal(s.round, 2);
});
test("Dark Magician chooses the nearest doom-free enemy including non-Cultists, excluding more distant targets", () => {
  let s = ready([JOE]);
  open(s, DORMS, QUAD);
  enemy(s, MAGICIAN, { doom: 1 });
  const a = enemy(s, HOUND, { ...unengaged, location: DORMS });
  const b = enemy(s, CANTOR, { ...unengaged, location: DORMS });
  const far = enemy(s, CANTOR, { ...unengaged, location: QUAD });
  s = endRound(s);
  assert.equal(s.decision?.title, "Dark Magician");
  assert.deepEqual(
    s.decision.choices.map((x) => x.id),
    [a.id, b.id],
  );
  assert.equal(s.round, 1);
  // The next mythos doom will clear all tokens. Inspect the actual placement first.
  s = raw(reload(s), { type: "choose", id: a.id });
  assert.equal(find(s, a.id).doom, 1);
  assert.ok(!find(s, b.id).doom && !find(s, far.id).doom);
  assert.equal(s.round, 1);
});
test("Blasphemous Invocation places up to its failure margin, each on a different Cultist", () => {
  let s = ready([JOE], ["-1"]);
  const already = enemy(s, ZEALOT, { ...unengaged, aloof: true, doom: 1 });
  const first = enemy(s, CANTOR),
    second = enemy(s, MAGICIAN),
    last = enemy(s, KNIGHT);
  const other = enemy(s, HOUND);
  s = finish(spawn(s, INVOCATION));
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [first.id, second.id, last.id],
  );
  s = choose(reload(s), second.id);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [first.id, last.id],
  );
  s = choose(reload(s), last.id);
  assert.equal(totalDoom(s), 3);
  assert.equal(s.agenda, 1);
  for (const en of [already, second, last])
    assert.equal(find(s, en.id).doom, 1);
  for (const en of [first, other]) assert.ok(!find(s, en.id).doom);
  assert.equal(s.encounterDiscard.at(-1), INVOCATION);
});
test("Blasphemous Invocation does not search if one doom was placed even when several points remain", () => {
  let s = ready([JOE]);
  const cultist = enemy(s, CANTOR);
  s.encounterDiscard = [ZEALOT];
  s = failed(s, INVOCATION);
  assert.equal(find(s, cultist.id).doom, 1);
  assert.equal(s.decision, null);
  assert.deepEqual(s.encounterDiscard, [ZEALOT, INVOCATION]);
});
test("Drawing a Cultist from discard leaves the unseen encounter deck and seed untouched", () => {
  let s = ready([JOE]);
  s.encounterDeck = [MAGICIAN, HOUND, CANTOR];
  s.encounterDiscard = [ZEALOT, HOUND];
  s = failed(s, INVOCATION);
  assert.equal(s.decision?.title, "Blasphemous Invocation");
  assert.deepEqual(
    s.decision.choices.map((x) => x.id),
    ["discard:" + ZEALOT, "search"],
  );
  const seed = s.seed;
  s = choose(reload(s), "discard:" + ZEALOT);
  assert.equal(s.seed, seed);
  assert.deepEqual(s.encounterDeck, [MAGICIAN, HOUND, CANTOR]);
  assert.deepEqual(s.encounterDiscard, [HOUND, INVOCATION]);
  assert.equal(s.enemies[0].code, ZEALOT);
  assert.equal(totalDoom(s), 1);
});
test("Blasphemous Invocation deck search discloses only Cultists, shuffles, and draws a physical copy", () => {
  let s = ready([JOE]);
  s.encounterDeck = [CANTOR, HOUND, CANTOR, TRUTH];
  s.encounterDiscard = [MAGICIAN];
  const before = failed(s, INVOCATION);
  s = choose(before, "search");
  assert.ok(isUndoBarrier(before, s, { type: "choose", id: "search" }));
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    ["discard:" + MAGICIAN, "deck:" + CANTOR],
  );
  const seed = s.seed;
  s = choose(reload(s), "deck:" + CANTOR);
  assert.notEqual(s.seed, seed);
  assert.deepEqual(
    s.encounterDeck.slice().sort(),
    [CANTOR, HOUND, TRUTH].sort(),
  );
  assert.equal(s.enemies[0].code, CANTOR);
  assert.equal(s.enemies[0].engagedWith, JOE);
  assert.deepEqual(s.encounterDiscard, [MAGICIAN, INVOCATION]);
  assert.ok(
    s.eventHistory.some(
      (e) => e.encounter?.stage === "revealed" && e.card === CANTOR,
    ),
  );
});
test("Blasphemous Invocation with no valid enemy shuffles once and ends", () => {
  let s = ready([JOE]);
  s.encounterDeck = [HOUND, TRUTH];
  s = failed(s, INVOCATION);
  assert.equal(s.decision, null);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.encounterDiscard.at(-1), INVOCATION);
});
test("Brethren of Ash deals direct damage for each attempted placement, then Invocation searches if none landed", () => {
  let s = queen([JOE, TRISH]);
  s.agenda = 3;
  s.encounterDeck = [HOUND, ZEALOT];
  s.encounterDiscard = [];
  const mage = enemy(s, MAGICIAN);
  equip(s, C(115));
  s = failed(s, INVOCATION);
  assert.equal(find(s, mage.id).doom, undefined);
  assert.equal(totalDoom(s), 0);
  for (const p of party(s)) assert.equal(p.damage, 3);
  assert.equal(s.decision?.title, "Blasphemous Invocation");
  s = choose(s, "deck:" + ZEALOT);
  assert.equal(totalDoom(s), 0);
  for (const p of party(s)) assert.equal(p.damage, 4);
  assert.equal(s.enemies.find((e) => e.code === ZEALOT)!.doom, undefined);
});

test("Unnatural Decay places doom on exactly one selected asset including one already bearing doom", () => {
  let s = ready([JOE]);
  const a = equip(s, C(88), { doom: 1 }),
    b = equip(s, C(88));
  equip(s, C(64));
  s = failed(s, DECAY);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [a.id, b.id, "damage"],
  );
  s = choose(reload(s), a.id);
  assert.equal(totalDoom(s), 2);
  assert.equal(s.player.assets[0].doom, 2);
  assert.equal(s.player.damage, 0);
});
test("Unnatural Decay damage is assignable and mandatory without assets", () => {
  let s = failed(ready([JOE]), DECAY);
  assert.equal(s.player.damage, 2);
  s = ready([JOE]);
  const a = equip(s, C(115));
  s = choose(failed(s, DECAY), "damage");
  assert.ok(s.decision?.choices.some((x) => x.id === a.id));
  s = choose(choose(s, a.id), a.id);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.assets[0].damage, 2);
});
test("Unnatural Decay respects Brethren of Ash, including damage to teammates", () => {
  let s = queen([JOE, TRISH]);
  s.agenda = 3;
  const a = equip(s, C(115));
  s = choose(failed(s, DECAY), a.id);
  assert.equal(totalDoom(s), 0);
  assert.deepEqual(s.player.assets, [a]);
  for (const p of party(s)) assert.equal(p.damage, 1);
});
test("Putrid Vapors inflicts horror, then discards only a non-story, non-Permanent asset", () => {
  let s = ready([JOE]);
  equip(s, C(115));
  equip(s, C(95));
  equip(s, C(64));
  const target = equip(s, C(88));
  s = failed(s, VAPORS);
  assert.ok(s.decision?.choices.some((x) => x.id === "self"));
  s = choose(s, "self");
  assert.equal(s.player.horror, 1);
  assert.equal(s.decision?.title, "Putrid Vapors");
  assert.deepEqual(
    s.decision.choices.map((x) => x.id),
    [target.id],
  );
  s = choose(reload(s), target.id);
  assert.equal(s.player.discard.at(-1)?.id, target.id);
  assert.deepEqual(
    s.player.assets.map((a) => a.code),
    [C(115), C(95), C(64)],
  );
});
test("Putrid Vapors resolves as far as possible if no asset can be discarded", () => {
  const s = failed(ready([JOE]), VAPORS);
  assert.equal(s.player.horror, 1);
  assert.equal(s.decision, null);
  assert.ok(s.encounterDiscard.includes(VAPORS));
});
test("Languor stays in the threat area once, a duplicate is discarded and its action costs two", () => {
  let s = ready([JOE, TRISH]);
  s = spawn(s, LANGUOR);
  assert.deepEqual(s.player.threats, [LANGUOR]);
  assert.deepEqual(s.encounterDiscard, []);
  s = spawn(s, LANGUOR);
  assert.deepEqual(s.player.threats, [LANGUOR]);
  assert.deepEqual(s.encounterDiscard, [LANGUOR]);
  const other = member(s, TRISH);
  other.threats = [LANGUOR];
  s.player.threats = [];
  s.player.actions = 1;
  assert.match(canAct(s, "removeThreat", LANGUOR, TRISH)!, /2 action/);
  s.player.actions = 2;
  s = begin(reload(s), "removeThreat", TRISH, LANGUOR);
  assert.equal(member(s, JOE).actions, 0);
  assert.equal(member(s, TRISH).threats.length, 0);
  assert.deepEqual(s.encounterDiscard, [LANGUOR, LANGUOR]);
});
test("Ward of Protection cancels Languor without losing or duplicating its physical card", () => {
  let s = ready([JOE]);
  give(s, C(65));
  s = choose(spawn(s, LANGUOR), "ward");
  assert.deepEqual(s.player.threats, []);
  assert.equal(s.player.horror, 1);
  assert.deepEqual(s.encounterDiscard, [LANGUOR]);
});
for (const [code, type] of [
  [C(30), "asset"],
  [C(5), "event"],
  [C(93), "skill"],
] as const)
  test(
    "Languor restricts " + type + " cards for the round even after removal",
    () => {
      let s = ready([JOE]);
      s = spawn(s, LANGUOR);
      const c = give(s, code),
        ok = give(s, type === "skill" ? C(30) : C(94));
      s.player.deck.unshift({ id: "languor-top", code });
      s = step(s, { type: "openWindow" });
      assert.equal(s.player.discard[0].id, "languor-top");
      assert.equal(s.player.flags["languor_" + type], true);
      assert.match(canPlay(s, c.id)!, /Languor/);
      s = begin(s, "removeThreat", JOE, LANGUOR);
      assert.ok(!s.player.threats.includes(LANGUOR));
      s = begin(reload(s), "investigate");
      assert.equal(canCommit(s, c.id), false);
      assert.equal(canCommit(s, ok.id), true);
      s = finish(s);
      s = endRound(s);
      assert.ok(!s.player.flags["languor_" + type]);
      s = begin(s, "investigate");
      assert.equal(canCommit(s, c.id), true);
    },
  );
test("Languor draws a discarded weakness into normal revelation and never blocks that type", () => {
  let s = ready([JOE]);
  s = spawn(s, LANGUOR);
  const c = give(s, C(30));
  s.player.deck.unshift({ id: "languor-bug", code: C(98) });
  s = step(s, { type: "openWindow" });
  assert.ok(s.player.threats.includes(C(98)));
  assert.equal(s.player.flags.languor_asset, undefined);
  assert.equal(canPlay(s, c.id), null);
  assert.ok(!s.player.discard.some((c) => c.id === "languor-bug"));
});
test("Languor prevents a forbidden reaction event and a skill committed from discard", () => {
  let s = ready([ISABELLE]);
  s.player.flags.languor_event = true;
  const ward = give(s, C(65));
  s = spawn(s, TRUTH);
  assert.ok(s.player.threats.includes(TRUTH));
  assert.ok(s.player.hand.some((c) => c.id === ward.id));
  s.player.discard.push({ code: C(93), id: "discarded-skill" });
  s.player.flags.languor_skill = true;
  s = begin(s, "investigate");
  assert.equal(s.test?.stage, "commit");
  s.window = {
    timing: "beforeToken",
    actor: ISABELLE,
    title: "Test",
    test: s.test,
  };
  s.test = null;
  assert.ok(!fastOptions(s).some((x) => x.id.includes("isabelle:")));
});
test("Languor acting before the first play prevents payment, including when the first action was submitted directly", () => {
  let s = ready([JOE]);
  s = spawn(s, LANGUOR);
  const card = give(s, C(88));
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.player.discard.length, 1);
  assert.equal(s.player.flags.languor_event, true);
  assert.equal(s.player.actions, 3);
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.player.actions, 2);
  assert.ok(s.player.assets.some((a) => a.id === card.id));
  assert.equal(s.player.discard.length, 1);
});
test("Dissonance costs one action and discards all non-weakness cards of the chosen type", () => {
  let s = ready([JOE]);
  const a = give(s, C(89)),
    b = give(s, C(89)),
    weak = give(s, C(6)),
    held = give(s, C(88));
  s = failed(s, DISSONANCE);
  assert.equal(s.player.actions, 2);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    ["asset", "event", "skill"],
  );
  s = choose(reload(s), "event");
  assert.deepEqual(s.player.hand, [weak, held]);
  assert.deepEqual(s.player.discard, [a, b]);
  assert.equal(s.encounterDiscard.at(-1), DISSONANCE);
});
test("Dissonance cannot reduce actions below zero and allows a type absent from the hand", () => {
  let s = ready([JOE]);
  s.player.actions = 0;
  const c = give(s, C(89));
  s = choose(failed(s, DISSONANCE), "skill");
  assert.equal(s.player.actions, 0);
  assert.deepEqual(s.player.hand, [c]);
});
test("Torment enforces Peril and resolves one exact non-weakness discard per investigator anywhere on the map", () => {
  let s = ready([JOE, TRISH, DEXTER], ["auto_fail"]);
  const trish = member(s, TRISH);
  const assist = give(s, C(90), trish);
  const remote = member(s, DEXTER);
  open(s, DORMS);
  remote.location = DORMS;
  const a = give(s, C(89)),
    b = give(s, C(89)),
    weak = give(s, C(6));
  const elsewhere = give(s, C(89), remote);
  s = spawn(s, TORMENT);
  assert.equal(s.peril, JOE);
  assert.equal(canCommit(s, assist.id), false);
  s = choose(finish(s), "event");
  assert.equal(s.peril, JOE);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [a.id, b.id],
  );
  s = choose(reload(s), b.id);
  assert.equal(s.player.code, DEXTER);
  s = choose(s, elsewhere.id);
  assert.equal(s.peril, undefined);
  assert.deepEqual(member(s, JOE).hand, [a, weak]);
  assert.deepEqual(member(s, TRISH).hand, [assist]);
  assert.deepEqual(member(s, DEXTER).discard, [elsewhere]);
  assert.equal(s.encounterDiscard.at(-1), TORMENT);
});
test("Torment disallows a teammate's A Test of Will", () => {
  let s = ready([JOE, TRISH]);
  give(s, "60523", member(s, TRISH));
  s = spawn(s, TORMENT);
  assert.equal(s.test?.source, TORMENT);
  assert.equal(s.decision, null);
  assert.equal(s.peril, JOE);
});

test("A Knight hit deals exactly one additional damage to Elokoss, even on a lethal hit", () => {
  let s = queen();
  const knight = enemy(s, KNIGHT);
  const queenEn = enemy(s, FAINT, unengaged);
  s = damage(s, knight, 3);
  assert.equal(find(s, knight.id).damage, 3);
  assert.equal(find(s, queenEn.id).damage, 1);
  s = damage(s, knight, 4);
  assert.equal(find(s, queenEn.id).damage, 2);
  assert.equal(find(s, knight.id), undefined);
  assert.ok(s.victory.includes(KNIGHT));
});
test("Both earlier agendas protect all enemies at Fire! locations including the Knight ability", () => {
  for (const agenda of [1, 2]) {
    let s = queen();
    s.agenda = agenda;
    const at = s.locations.find((l) => l.code === s.player.location)!;
    at.fire = true;
    const queenEn = enemy(s, FAINT, unengaged);
    const knight = enemy(s, KNIGHT);
    assert.equal(protectedByFire(s, knight), true);
    s = damage(s, knight, 6);
    assert.equal(find(s, knight.id).damage, 0);
    assert.equal(find(s, queenEn.id).damage, 0);
    s = resolve(s, {
      kind: "fireLocation",
      actor: "scenario",
      target: at.code,
    });
    assert.equal(s.player.damage, 1);
    assert.equal(find(s, knight.id).damage, 0);
    find(s, knight.id).location = s.locations[1].code;
    find(s, knight.id).engaged = false;
    delete find(s, knight.id).engagedWith;
    s = damage(s, knight);
    assert.equal(find(s, knight.id).damage, 1);
    assert.equal(find(s, queenEn.id).damage, 0);
  }
});
test("Brethren of Ash lifts Fire! protection. Fire hits the Knight and its Forced ability damages Elokoss", () => {
  let s = queen();
  s.agenda = 3;
  const at = s.locations.find((l) => l.code === s.player.location)!;
  at.fire = true;
  const queenEn = enemy(s, MOTHER, unengaged),
    knight = enemy(s, KNIGHT);
  s = resolve(s, { kind: "fireLocation", actor: "scenario", target: at.code });
  assert.equal(s.player.damage, 1);
  assert.equal(find(s, knight.id).damage, 1);
  assert.equal(find(s, queenEn.id).damage, 1);
});
test("Makeshift Bomb hits a Knight and Elokoss simultaneously, with one additional point for the Knight", () => {
  let s = queen();
  const at = s.locations.find((l) => l.code === s.player.location)!;
  at.attached = [{ id: "bomb", code: "60581", owner: JOE, exhausted: false }];
  const queenEn = enemy(s, FAINT, unengaged);
  const knight = enemy(s, KNIGHT);
  s = resolve(s, { kind: "bombUse", id: "bomb" });
  assert.equal(find(s, knight.id).damage, 3);
  assert.equal(find(s, queenEn.id).damage, 4);
  assert.equal(s.player.damage, 3);
});
for (const source of ["enemy", "opportunity", "retaliate"])
  test(
    "Herald of Flame heals all wounded enemies here after a resolved " +
      source +
      " attack",
    () => {
      let s = ready([JOE]);
      open(s, DORMS);
      const herald = enemy(s, HERALD, { damage: 2 }),
        other = enemy(s, CANTOR, { damage: 1 });
      const unwounded = enemy(s, KNIGHT);
      const remote = enemy(s, HOUND, {
        ...unengaged,
        damage: 1,
        location: DORMS,
      });
      s = resolve(s, { kind: "attack", id: herald.id, source });
      assert.equal(s.player.horror, 2);
      assert.equal(find(s, herald.id).damage, 1);
      assert.equal(find(s, other.id).damage, 0);
      assert.equal(find(s, unwounded.id).damage, 0);
      assert.equal(find(s, remote.id).damage, 1);
      assert.equal(find(s, herald.id).exhausted, source === "enemy");
    },
  );
test("A canceled Herald attack never triggers healing", () => {
  let s = ready([JOE]);
  give(s, "60113");
  const herald = enemy(s, HERALD, { damage: 2 });
  s = resolve(s, { kind: "attack", id: herald.id, source: "enemy" });
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, s.decision.choices[0].id);
  assert.equal(s.player.horror, 0);
  assert.equal(find(s, herald.id).damage, 2);
});
test("The Servant of Flame scales, hunts, retaliates and earns its victory points", () => {
  let s = queen([JOE, TRISH], "auto_fail");
  const servant = enemy(s, SERVANT);
  assert.equal(enemyHealth(s, servant), 10);
  s = finish(begin(s, "fight", undefined, servant.id));
  assert.equal(member(s, JOE).damage, 2);
  assert.equal(member(s, JOE).horror, 2);
  s = damage(s, servant, 10);
  assert.ok(s.victory.includes(SERVANT));
  assert.ok(!s.enemies.length);
});
for (const face of [FAINT, MOTHER])
  test(
    card(face).subname +
      " scales by the starting party size and engages all investigators at her location",
    () => {
      let s = queen([JOE, TRISH, ISABELLE]);
      s = spawn(s, face);
      const boss = s.enemies[0];
      assert.equal(enemyHealth(s, boss), 20);
      assert.equal(s.decision, null);
      assert.equal(boss.engaged, false);
      assert.equal(boss.engagedWith, undefined);
      assert.equal(engaged(s)[0].id, boss.id);
      for (const p of party(s)) assert.equal(engagedWith(boss, p), true);
      member(s, TRISH).location = s.locations[1].code;
      assert.equal(engagedWith(boss, member(s, TRISH)), false);
      assert.equal(canAct(s, "fight", boss.id), null);
      assert.equal(canAct(s, "evade", boss.id), null);
      assert.match(canAct(s, "engage", boss.id)!, /Massive/);
      boss.exhausted = true;
      for (const p of party(s)) assert.equal(engagedWith(boss, p), false);
      assert.match(canAct(s, "evade", boss.id)!, /engaged/);
      assert.equal(canAct(s, "fight", boss.id), null);
    },
  );
test("Faint Embers cannot move or attack opportunistically, but she retaliates after a failed fight", () => {
  let s = queen([JOE], "auto_fail");
  const queenEn = enemy(s, FAINT, unengaged);
  const start = s.player.location;
  s = begin(s, "resource");
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.player.resources, 11);
  s = finish(begin(s, "fight", undefined, queenEn.id));
  assert.equal(s.player.damage, 3);
  assert.equal(s.player.horror, 3);
  s = resolve(s, {
    kind: "enemyMove",
    id: queenEn.id,
    target: s.locations[1].code,
  });
  assert.equal(find(s, queenEn.id).location, start);
  s = resolve(s, { kind: "move", target: C(184) });
  assert.equal(s.player.location, C(184));
  assert.equal(find(s, queenEn.id).location, start);
  assert.equal(engaged(s).length, 0);
});
test("Mother of Flame moves toward prey as a Hunter and makes attacks of opportunity", () => {
  let s = queen([JOE]);
  const boss = enemy(s, MOTHER, {
    ...unengaged,
    location: s.locations[1].code,
  });
  s = resolve(s, { kind: "hunt", id: boss.id });
  assert.equal(find(s, boss.id).location, s.player.location);
  assert.ok(engaged(s).some((e) => e.id === boss.id));
  s = begin(s, "resource");
  assert.equal(s.player.damage, 3);
  assert.equal(s.player.horror, 3);
  assert.equal(s.player.resources, 11);
});
test("A Massive enemy attacks each local investigator once before exhausting", () => {
  let s = queen([JOE, TRISH, ISABELLE]);
  const boss = enemy(s, FAINT, unengaged);
  member(s, ISABELLE).location = s.locations[1].code;
  s.phase = "enemy";
  s.decision = {
    title: "Enemy attacks",
    description: "",
    choices: [
      {
        id: "go",
        label: "Go",
        effects: [{ kind: "enemyAttacks", actor: "scenario" }],
      },
    ],
  };
  s = raw(s, { type: "choose", id: "go" });
  for (let n = 0; n < 50 && s.phase !== "upkeep"; n++) {
    assert.ok(s.event);
    s = raw(s, { type: "continue", eventId: s.event.id });
  }
  assert.equal(s.phase, "upkeep");
  for (const code of [JOE, TRISH]) {
    assert.equal(member(s, code).damage, 3);
    assert.equal(member(s, code).horror, 3);
  }
  assert.equal(member(s, ISABELLE).damage + member(s, ISABELLE).horror, 0);
  assert.equal(find(s, boss.id).exhausted, true);
});
test("Evading Mother of Flame readies her. All attack types are blocked only against the evader, only this round", () => {
  let s = queen([TRISH, JOE], "+1");
  const boss = enemy(s, MOTHER, unengaged);
  s = finish(begin(s, "evade", undefined, boss.id));
  assert.equal(find(s, boss.id).exhausted, false);
  assert.ok(member(s, TRISH).flags["elokossEvaded_" + boss.id]);
  assert.equal(engaged(s)[0].id, boss.id);
  for (const source of ["retaliate", "enemy", "opportunity", undefined]) {
    s = resolve(s, { kind: "attack", source, actor: TRISH, id: boss.id });
    assert.equal(member(s, TRISH).damage + member(s, TRISH).horror, 0);
  }
  s = resolve(s, {
    kind: "attack",
    source: "opportunity",
    actor: JOE,
    id: boss.id,
  });
  assert.equal(member(s, JOE).damage, 3);
  assert.equal(member(s, JOE).horror, 3);
  s = endRound(s);
  assert.ok(!member(s, TRISH).flags["elokossEvaded_" + boss.id]);
  s = resolve(s, {
    kind: "attack",
    source: "enemy",
    actor: TRISH,
    id: boss.id,
  });
  assert.equal(member(s, TRISH).damage, 3);
  assert.equal(member(s, TRISH).horror, 3);
});
test("Evading Faint Embers exhausts her and disengages everyone at this location", () => {
  let s = queen([TRISH, JOE], "+1");
  const queenEn = enemy(s, FAINT, unengaged);
  s = finish(begin(s, "evade", undefined, queenEn.id));
  assert.equal(find(s, queenEn.id).exhausted, true);
  for (const p of party(s))
    assert.equal(engagedWith(find(s, queenEn.id), p), false);
});
test("Faint Embers accepts only a local investigator's own clues, including in player windows", () => {
  let s = queen([JOE, TRISH]);
  const boss = enemy(s, FAINT, unengaged);
  const trish = member(s, TRISH);
  trish.clues = 4;
  s.player.clues = 1;
  assert.match(canAct(s, "elokossClue", boss.id)!, /own clues/);
  s = raw(s, { type: "openWindow" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const action = fastOptions(s).find((o) => o.id.includes("elokossClue"));
  assert.ok(action);
  assert.equal(action.actor, TRISH);
  s = step(s, { type: "fast", id: action.id });
  assert.equal(find(s, boss.id).clues, 1);
  assert.equal(member(s, TRISH).clues, 2);
  assert.equal(member(s, JOE).clues, 1);
  assert.equal(member(s, TRISH).actions, 3);
  find(s, boss.id).code = MOTHER;
  s.player.clues = 4;
  assert.ok(canAct(s, "elokossClue", boss.id));
  find(s, boss.id).code = FAINT;
  find(s, boss.id).location = s.locations[1].code;
  assert.match(canAct(s, "elokossClue", boss.id)!, /another location/);
});
test("Five Fast placements on Faint Embers immediately resolve R2 without spending actions", () => {
  let s = queen();
  const boss = enemy(s, FAINT, unengaged);
  s.player.clues = 5;
  s.player.actions = 0;
  for (let i = 1; i <= 5; i++) {
    assert.equal(canAct(s, "elokossClue", boss.id), null);
    s = begin(s, "elokossClue", undefined, boss.id);
    assert.equal(find(s, boss.id).clues, i);
    assert.equal(s.player.clues, 5 - i);
    assert.equal(s.player.actions, 0);
    if (i < 5) assert.equal(s.status, "playing");
  }
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "queenR2");
});
for (const face of [FAINT, MOTHER])
  test(
    card(face).subname + " defeat resolves R1 even via the Knight's ability",
    () => {
      let s = queen();
      if (face === MOTHER) s.agenda = 3;
      const boss = enemy(s, face, { ...unengaged, damage: 9 });
      const knight = enemy(s, KNIGHT);
      s = damage(s, knight);
      assert.equal(s.status, "resolution");
      assert.equal(s.campaign.result, "queenR1");
      assert.ok(s.victory.includes(boss.code));
    },
  );
test("Only Elokoss may hold clue tokens, from zero through five", () => {
  const s = spawn(ready([JOE]), FAINT);
  const boss = s.enemies[0];
  boss.clues = 4;
  assert.equal(find(reload(s), boss.id).clues, 4);
  boss.code = MOTHER;
  assert.ok(validSave(s));
  for (const clues of [1.5, -1, 6]) {
    boss.clues = clues;
    assert.equal(validSave(s), false);
  }
  boss.code = KNIGHT;
  boss.clues = 1;
  assert.equal(validSave(s), false);
});
