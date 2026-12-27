import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { tableProblems } from "./invariants";
import {
  canAct,
  canCommit,
  canPlay,
  commitValue,
  fastOptions,
  location,
  party,
  reduceGame,
  skillBoost,
  stats,
  successChance,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import {
  ready as fixture,
  give as giveCard,
  settle,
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
import { validSave } from "../src/game/storage";
import type { Asset, Enemy, GameState, Instance } from "../src/game/types";

const CHO = "60101",
  MALLOY = "60103",
  SELF = "60104",
  WARD = "60106",
  DODGE = "60113",
  BLOW = "60119",
  EVIDENCE = "60120",
  GALVANIZE = "60121",
  COUNTER = "60122",
  OVER = "60123",
  LESSON = "60124",
  MANO = "60125",
  POWER = "60126",
  GLOVES = "60127",
  GRETE = "60128",
  BLAST = "60129",
  TAUNT = "60130",
  TRAINING = "60131",
  PUNCH = "60132";
const CANTOR = C(121),
  HOUND = C(122),
  SERVANT = C(114),
  DORMS = C(117),
  QUAD = C(116),
  LIBRARY = C(120);
const loose = { engaged: false, engagedWith: undefined };

const ready = (codes = [CHO], bag = ["0"]) => fixture(codes, bag);
const give = (s: GameState, ...codes: string[]) =>
  codes.map((c) => giveCard(s, c));
function play(s: GameState, c: Instance) {
  assert.equal(canPlay(s, c.id), null);
  return step(s, { type: "play", id: c.id });
}
function finish(s: GameState) {
  assert.equal(s.test?.stage, "commit");
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.stage, "revealed");
  return step(s, { type: "resolve" });
}
const fight = (s: GameState, en: Enemy) =>
  step(s, { type: "act", kind: "fight", target: en.id });
const inPlay = (s: GameState, a: Asset) =>
  s.player.assets.find((x) => x.id === a.id);
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};
const attack = (s: GameState, en: Enemy, actor = CHO) =>
  trigger(s, { kind: "attack", id: en.id, source: "enemy", actor });

test("Cho's thirteen upgrades cost their level and can enter a saved campaign deck", () => {
  const starter = STARTER_DECKS[CHO];
  const choices = upgradeChoices(CHO, starter, 5);
  assert.deepEqual(
    choices.map((c) => c.code),
    Array.from({ length: 13 }, (_, n) => String(60120 + n)),
  );
  for (const option of choices) {
    assert.equal(option.cost, card(option.code).xp);
    const entry = buy(
      { deck: starter, xp: option.cost },
      CHO,
      option.code,
      "60111",
    );
    assert.equal(entry.xp, 0);
    assert.equal(entry.deck.length, 33);
    assert.ok(entry.deck.includes(option.code));
    assert.ok(validCampaignDeck(CHO, entry.deck));
    const s = createGame("easy", 2, [CHO], { [CHO]: entry.deck });
    assert.ok(validSave(structuredClone(s)));
    assert.deepEqual(tableProblems(s), []);
  }
});

test("Evidence! (1) counts printed health, not damage dealt, only this turn", () => {
  let s = ready([CHO, C(4)]);
  const [c] = give(s, EVIDENCE, EVIDENCE);
  assert.match(canPlay(s, c.id)!, /reaction/);
  for (let i = 1; i <= 2; i++) {
    const en = enemy(s, CANTOR, { damage: 1 });
    s = finish(fight(s, en));
    assert.equal(s.decision?.title, "Evidence! (1)");
    s = choose(s, "play");
    if (i === 1) {
      assert.equal(s.player.clues, 1);
      s = choose(s, "skip");
    }
  }
  assert.equal(s.player.clues, 3);
  assert.equal(s.player.resources, 8);
  s = step(s, { type: "endTurn" });
  assert.equal(
    party(s).find((p) => p.code === CHO)!.flags.evidenceHealth,
    undefined,
  );
});

test("Galvanize readies a chosen Guardian asset and grants a fight-only action", () => {
  let s = ready();
  const gloves = equip(s, GLOVES, { exhausted: true });
  const grete = equip(s, GRETE, { exhausted: true });
  const neutral = equip(s, C(86), { exhausted: true });
  const [galvanize] = give(s, GALVANIZE);
  const foe = enemy(s, HOUND);
  s.player.actions = 0;
  s = play(s, galvanize);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [gloves.id, grete.id],
  );
  s = choose(s, grete.id);
  assert.equal(inPlay(s, grete)?.exhausted, false);
  assert.equal(inPlay(s, neutral)?.exhausted, true);
  assert.equal(s.player.actionsTaken, 0);
  assert.ok(canAct(s, "resource"));
  assert.equal(canAct(s, "fight", foe.id), null);
  s = finish(fight(s, foe));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 1);
  assert.ok(canAct(s, "fight", foe.id));
});

test("Galvanize stacks, funds Fight events first, and never pays for a Fast event", () => {
  let s = ready();
  const [first, second, clean, pull, mano] = give(
    s,
    GALVANIZE,
    GALVANIZE,
    "60111",
    OVER,
    MANO,
  );
  enemy(s, SERVANT);
  s = play(play(s, first), second);
  assert.equal(s.player.flags.galvanize, 2);
  s = finish(play(s, clean));
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.flags.galvanize, 1);
  assert.match(canPlay(s, mano.id)!, /first action/);
  const added = enemy(s, HOUND, loose);
  s = finish(play(s, pull));
  assert.equal(foe(s, added)?.engagedWith, CHO);
  assert.equal(s.player.flags.galvanize, 1);
  s = finish(fight(s, added));
  assert.equal(s.player.flags.galvanize, undefined);
  assert.equal(s.player.actions, 3);
});

test("Counterpunch (2) can defeat an attacker before damage or Dodge", () => {
  let s = ready();
  const [counter, dodge] = give(s, COUNTER, DODGE);
  const hound = enemy(s, HOUND);
  assert.match(canPlay(s, counter.id)!, /reaction/);
  s = attack(s, hound);
  assert.equal(s.decision?.title, "Counterpunch (2)");
  s = choose(s, "play");
  assert.equal(s.test?.bonus, 2);
  assert.equal(s.test?.extraDamage, 1);
  assert.equal(s.test?.target, hound.id);
  s = finish(s);
  assert.equal(foe(s, hound), undefined);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.player.hand[0].id, dodge.id);
  assert.equal(s.decision, null);
});

test("Counterpunch (2) still leaves an attack to dodge if the enemy survives", () => {
  let s = ready();
  const boss = enemy(s, SERVANT);
  give(s, COUNTER, DODGE);
  s = finish(choose(attack(s, boss), "play"));
  assert.equal(foe(s, boss)?.damage, 3);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, CHO);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(foe(s, boss)?.exhausted, true);
});

test("Counterpunch (2) interrupts Retaliate without nesting the failed fight test", () => {
  let s = ready([CHO], ["auto_fail"]);
  const cantor = enemy(s, CANTOR);
  give(s, COUNTER);
  s = finish(fight(s, cantor));
  assert.equal(s.decision?.title, "Counterpunch (2)");
  assert.equal(s.testInProgress, false);
  s.bag = ["0"];
  s = finish(choose(s, "play"));
  assert.equal(foe(s, cantor), undefined);
  assert.equal(s.player.damage, 0);
  assert.equal(s.queuedTests?.length || 0, 0);
});

test("An attack on another investigator cannot trigger Counterpunch (2)", () => {
  let s = ready([CHO, C(4)]);
  give(s, COUNTER);
  const cantor = enemy(s, CANTOR, { engagedWith: C(4) });
  s = attack(s, cantor, C(4));
  assert.ok(!s.decision);
  assert.equal(party(s).find((p) => p.code === C(4))!.damage, 1);
});

test("Get over here! (2) can pull a non-Elite two links away in another player's Fast window", () => {
  let s = ready([CHO, C(4)]);
  open(s, DORMS);
  open(s, QUAD);
  open(s, LIBRARY);
  const [pull, galvanize] = give(s, OVER, GALVANIZE);
  enemy(s, SERVANT);
  enemy(s, HOUND, { ...loose, location: LIBRARY });
  assert.match(canPlay(s, pull.id)!, /non-Elite/);
  const hound = enemy(s, HOUND, { ...loose, location: QUAD });
  s = step(s, { type: "endTurn" });
  s = reduceGame(s, { type: "openWindow" }, { tempo: "fast" });
  const options = fastOptions(s);
  assert.ok(!options.some((o) => o.id === `${CHO}:${galvanize.id}`));
  assert.ok(options.some((o) => o.id === `${CHO}:${pull.id}`));
  s = step(s, { type: "fast", id: `${CHO}:${pull.id}` });
  assert.equal(s.test?.target, hound.id);
  assert.equal(foe(s, hound)?.location, s.player.location);
  assert.equal(foe(s, hound)?.engagedWith, CHO);
  s = finish(s);
  assert.equal(foe(s, hound)?.damage, 2);
  assert.equal(s.player.code, C(4));
  assert.equal(s.player.actions, 3);
});

test("Lesson Learned (2) takes two clues only after actual enemy attack damage", () => {
  let s = ready();
  const [lesson] = give(s, LESSON);
  assert.match(canPlay(s, lesson.id)!, /reaction/);
  const en = enemy(s, CANTOR);
  s = trigger(s, { kind: "damage", damage: 1, source: CANTOR });
  assert.ok(!s.decision);
  s = attack(s, en);
  assert.equal(s.decision?.title, "Lesson Learned (2)");
  s = choose(s, "play");
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.damage, 2);
});

test("Lesson Learned (2) ignores attack damage canceled or absorbed by an ally", () => {
  let s = ready();
  give(s, LESSON);
  const grete = equip(s, GRETE);
  equip(s, WARD);
  const a = enemy(s, CANTOR);
  const b = enemy(s, CANTOR);
  s = choose(attack(s, a), "damage");
  assert.ok(!s.decision);
  s = choose(attack(s, b), grete.id);
  assert.ok(!s.decision);
  assert.equal(inPlay(s, grete)?.damage, 1);
  assert.equal(s.player.hand[0].code, LESSON);
});

test("Mano a Mano (2) needs an engaged enemy and the first action, dealing event damage without an attack", () => {
  let s = ready([CHO], ["auto_fail"]);
  const [mano, later] = give(s, MANO, MANO);
  const away = enemy(s, CANTOR, loose);
  assert.ok(canPlay(s, mano.id));
  const hound = enemy(s, HOUND);
  const other = enemy(s, CANTOR);
  s = play(s, mano);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [hound.id, other.id],
  );
  s = choose(s, hound.id);
  assert.equal(
    foe(s, hound),
    undefined,
    "Cho adds one to the event's two damage",
  );
  assert.equal(foe(s, away)?.damage, 0);
  assert.equal(s.player.damage, 0, "no attack of opportunity");
  assert.equal(s.player.actions, 2);
  assert.ok(!s.test);
  assert.match(canPlay(s, later.id)!, /first action/);
});

test("Mano a Mano (2) respects Malloy's limit and preserves the once-per-phase bonus", () => {
  let s = ready();
  const en = enemy(s, MALLOY, { owner: CHO });
  const [mano] = give(s, MANO);
  s = play(s, mano);
  assert.equal(foe(s, en)?.damage, 1);
  assert.equal(s.player.flags.nathaniel_investigation, undefined);
});

test("Overpower (2) allows one copy, adds three combat and draws according to the success margin", () => {
  for (const [token, draw] of [
    ["auto_fail", 0],
    ["-5", 1],
    ["-4", 2],
  ] as const) {
    let s = ready([CHO], [token]);
    const [power, extra] = give(s, POWER, POWER);
    const hound = enemy(s, HOUND);
    s = fight(s, hound);
    assert.equal(commitValue(s, power.id), 3);
    s = step(s, { type: "commit", id: power.id });
    assert.equal(canCommit(s, extra.id), false);
    s = settle(finish(s));
    assert.equal(s.player.hand.length, 1 + draw, token);
  }
});

test("Overpower (2) rewards its owner when committed to a teammate's test", () => {
  let s = ready([CHO, C(4)]);
  const [power] = give(s, POWER);
  const hound = enemy(s, HOUND, { engagedWith: C(4) });
  s = step(s, { type: "endTurn" });
  s = fight(s, hound);
  s = step(s, { type: "commit", id: power.id });
  s = settle(finish(s));
  assert.equal(party(s).find((p) => p.code === CHO)?.hand.length, 2);
  assert.equal(party(s).find((p) => p.code === C(4))?.hand.length, 0);
});

test("Boxing Gloves (3) boosts only fights and searches the top nine for Spirit events", () => {
  let s = ready();
  const gloves = equip(s, GLOVES);
  assert.equal(stats(s, "combat", "fight"), 7);
  assert.equal(stats(s, "combat"), 5);
  s.player.deck[1].code = BLAST;
  s.player.deck.push({ id: "ninth", code: MANO }, { id: "tenth", code: PUNCH });
  const ninth = s.player.deck[8].id;
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = finish(fight(s, cantor));
  assert.equal(s.decision?.title, "Boxing Gloves (3)");
  s = choose(s, "search");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [ninth],
  );
  s = choose(s, ninth);
  assert.equal(inPlay(s, gloves)?.exhausted, true);
  assert.equal(s.player.hand[0].id, ninth);
  assert.equal(s.player.deck.length, 9);
});

test("Grete Wagner (3) boosts intellect and combat and can discover one connecting clue", () => {
  let s = ready();
  const grete = equip(s, GRETE, { damage: 3 });
  assert.equal(stats(s, "combat"), 6);
  assert.equal(stats(s, "intellect"), 3);
  location(s).clues = 0;
  open(s, DORMS).clues = 2;
  open(s, QUAD).clues = 5;
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = finish(fight(s, cantor));
  assert.equal(s.decision?.title, "Grete Wagner (3)");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [DORMS, "skip"],
  );
  s = choose(s, DORMS);
  assert.equal(inPlay(s, grete), undefined, "the cost may defeat Grete");
  assert.equal(s.player.clues, 1);
  assert.equal(s.locations.find((l) => l.code === DORMS)?.clues, 1);
});

test("Dynamite Blast (3) reaches a connecting location and deals all damage before Evidence!", () => {
  let s = ready([CHO, C(4)]);
  open(s, DORMS);
  open(s, QUAD);
  s.companions[0].location = DORMS;
  const here = enemy(s, HOUND);
  const there = enemy(s, HOUND, { location: DORMS, ...loose });
  const boss = enemy(s, SERVANT, { location: DORMS, ...loose });
  const immune = enemy(s, "60553", { location: DORMS, ...loose });
  const [blast] = give(s, BLAST, EVIDENCE);
  s = play(s, blast);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [s.player.location, DORMS],
  );
  s = choose(s, DORMS);
  assert.equal(s.decision?.title, "Evidence! (1)");
  assert.equal(party(s).find((p) => p.code === C(4))?.damage, 3);
  assert.equal(s.player.damage, 0);
  assert.equal(foe(s, here)?.damage, 0);
  assert.equal(foe(s, there), undefined);
  assert.equal(
    foe(s, boss)?.damage,
    4,
    "only the larger enemy can benefit from Cho's bonus",
  );
  assert.equal(foe(s, immune)?.damage, 0);
  s = choose(s, "play");
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.resources, 5);
  assert.equal(s.player.actions, 3);
});

test("Dynamite Blast (3) includes the caster, triggers Self-Destructive once per enemy, and caps Malloy", () => {
  let s = ready();
  s.player.threats.push(SELF);
  const malloy = enemy(s, MALLOY);
  enemy(s, CANTOR);
  const [blast] = give(s, BLAST);
  s = settle(choose(play(s, blast), s.player.location));
  assert.equal(s.player.damage, 5);
  assert.equal(foe(s, malloy)?.damage, 1);
  assert.equal(s.player.flags.nathaniel_investigation, undefined);
});

test("Taunt (3) engages any chosen subset here and draws once per new engagement", () => {
  let s = ready([CHO, C(4)]);
  const own = enemy(s, HOUND);
  const [taunt] = give(s, TAUNT);
  assert.ok(canPlay(s, taunt.id));
  const a = enemy(s, HOUND, { engagedWith: C(4) });
  const b = enemy(s, HOUND, loose);
  const c = enemy(s, CANTOR, loose);
  s = play(s, taunt);
  assert.deepEqual(
    s.decision?.choices.map((o) => o.id),
    [a.id, b.id, c.id],
  );
  s = choose(choose(choose(s, a.id), b.id), "done");
  assert.equal(s.decision?.title, "Nathaniel Cho");
  s = choose(s, b.id);
  assert.equal(foe(s, own)?.damage, 0);
  assert.equal(foe(s, a)?.damage, 1);
  assert.equal(foe(s, a)?.engagedWith, CHO);
  assert.equal(foe(s, b)?.damage, 2);
  assert.equal(foe(s, b)?.engagedWith, CHO);
  assert.equal(foe(s, c)?.engaged, false);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.hand.length, 2);
});

test("Physical Training (4) supports both pools and replenishes at round start", () => {
  let s = ready();
  const [training] = give(s, TRAINING);
  s = play(s, training);
  const a = s.player.assets.find((x) => x.id === training.id)!;
  assert.equal(a.uses, 2);
  const hound = enemy(s, HOUND);
  s = fight(s, hound);
  s = step(s, { type: "boost", id: a.id, fromAsset: true });
  assert.equal(s.player.resources, 8);
  assert.equal(inPlay(s, a)?.uses, 1);
  s = step(s, { type: "boost", id: a.id });
  assert.equal(s.player.resources, 7);
  assert.equal(s.test?.bonus, 2);
  s.player.resources = 0;
  assert.equal(skillBoost(s, a), undefined);
  s = step(s, { type: "boost", id: a.id, fromAsset: true });
  assert.equal(s.test?.bonus, 3);
  assert.equal(skillBoost(s, a, true), undefined);
  s = finish(s);
  s.encounterDeck = [C(121)];
  s = trigger(s, { kind: "newRound" });
  assert.equal(inPlay(s, a)?.uses, 2);
});

test("Physical Training (4) supports willpower but not intellect", () => {
  let s = ready();
  const a = equip(s, TRAINING);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(skillBoost(s, a, true), undefined);
  s.test!.skill = "willpower";
  assert.equal(skillBoost(s, a, true)?.bonus, 1);
});

test("One-Two Punch (5) auto-succeeds without drawing, then may attack a different target", () => {
  let s = ready([CHO], ["auto_fail"]);
  const [punch, blow] = give(s, PUNCH, BLOW);
  const hound = enemy(s, HOUND);
  const boss = enemy(s, SERVANT);
  s = choose(play(s, punch), hound.id);
  assert.equal(s.test?.difficulty, 0);
  assert.equal(s.test?.autoSuccess, true);
  assert.equal(successChance(s, 0, 0), 1);
  s = step(s, { type: "commit", id: blow.id });
  s = step(s, { type: "reveal" });
  assert.deepEqual(s.test?.tokens, []);
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.margin, 6);
  s = step(s, { type: "resolve" });
  assert.equal(foe(s, hound), undefined);
  assert.equal(s.decision?.title, "One-Two Punch (5)");
  s = choose(s, "again");
  assert.equal(s.test?.target, boss.id);
  assert.equal(s.test?.bonus, 3);
  assert.equal(s.test?.extraDamage, 2);
  assert.equal(s.test?.autoSuccess, undefined);
  assert.ok(s.limbo?.some((c) => c.id === punch.id));
  s.bag = ["0"];
  s = finish(s);
  assert.equal(foe(s, boss)?.damage, 4, "the first hit was already lethal");
  assert.equal(s.player.actions, 2);
  assert.ok(!s.limbo?.length);
  assert.ok(s.player.discard.some((c) => c.id === punch.id));
});

test("Automatic success does not spend a sealed token or allow Scrying Mirror to draw one", () => {
  let s = ready();
  const mirror = equip(s, "60406");
  const sealed = equip(s, C(64), { sealed: "auto_fail" });
  const [punch] = give(s, PUNCH);
  const boss = enemy(s, SERVANT);
  s = reduceGame(s, { type: "play", id: punch.id }, { tempo: "fast" });
  assert.equal(s.test?.autoSuccess, true);
  assert.ok(!s.window);
  s = finish(s);
  assert.equal(foe(s, boss)?.damage, 3);
  assert.equal(inPlay(s, mirror)?.exhausted, false);
  assert.equal(inPlay(s, sealed)?.sealed, "auto_fail");
  s = choose(s, "skip");
  assert.equal(s.player.actions, 2);
});
