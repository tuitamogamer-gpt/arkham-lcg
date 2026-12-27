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
import {
  canAct,
  canCommit,
  canPlay,
  canUncommit,
  party,
  skillBoost,
  stats,
  testValue,
  totalDoom,
} from "../src/game/engine";
import { validSave, decodeSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import { DRM as M } from "../src/game/dunwichRogueMystic";
import type { GameState } from "../src/game/types";
const AGNES = "01004",
  SKIDS = "01003",
  JIM = "02004",
  MINION = "01160",
  PRIEST = "01116";
const solo = (bag = ["0"]) => ready([AGNES], bag);
const duo = (bag = ["0"]) => ready([AGNES, SKIDS], bag);
const check = (s: GameState) => finish(reveal(s));
const commit = (s: GameState, id: string) => step(s, { type: "commit", id });
const ability = (s: GameState, kind: string, target: string) =>
  begin(s, kind, undefined, target);
const boost = (s: GameState, id: string) => step(s, { type: "boost", id });
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const result = decodeSave(json);
  assert.ok(result);
  return result;
}
function attack(s: GameState, code: string, target = PRIEST) {
  const a = equip(s, code),
    en = enemy(s, target);
  return begin(s, "fight", a.id, en.id);
}
test("Bind Monster requires an engaged enemy and tests willpower without provoking an attack", () => {
  let s = solo();
  assert.match(canPlay(s, give(s, M.bind).id) || "", /enemy/);
  s = solo();
  const en = enemy(s, MINION);
  s = play(s, M.bind);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.player.damage, 0);
  assert.equal(s.test?.target, en.id);
  assert.equal(s.player.resources, 7);
  s = reload(check(s));
  assert.equal(inPlay(s, M.bind)?.attachedTo, en.id);
  assert.ok(s.enemies[0].exhausted);
  assert.equal(s.player.discard.length, 0);
});
test("Bind Monster can evade an Elite but cannot remain attached", () => {
  let s = solo();
  enemy(s, PRIEST);
  s = check(play(s, M.bind));
  assert.ok(s.enemies[0].exhausted);
  assert.equal(inPlay(s, M.bind), undefined);
  assert.equal(s.player.discard[0].code, M.bind);
});
test("Failed evasion does not attach Bind Monster or exhaust the enemy", () => {
  let s = solo(["auto_fail"]);
  enemy(s, MINION);
  s = check(play(s, M.bind));
  assert.equal(s.enemies[0].exhausted, false);
  assert.equal(s.player.discard[0].code, M.bind);
});
function bound() {
  let s = solo();
  const en = enemy(s, MINION);
  s = check(play(s, M.bind));
  return resolve(s, { kind: "readySuspect", target: en.id });
}
test("Bind Monster can be declined without discarding it", () => {
  let s = bound();
  assert.equal(s.decision?.title, "Bind Monster");
  s = choose(s, "skip");
  assert.ok(!s.enemies[0].exhausted);
  assert.ok(inPlay(s, M.bind));
});
for (const failure of [false, true])
  test(
    "Bind Monster " +
      (failure
        ? "fails, discards and allows the ready"
        : "passes and prevents a ready"),
    () => {
      let s = choose(reload(bound()), "test");
      assert.equal(s.test?.difficulty, 3);
      assert.equal(s.test?.skill, "willpower");
      if (failure) s.bag = ["auto_fail"];
      s = check(s);
      assert.equal(s.enemies[0].exhausted, !failure);
      assert.equal(!!inPlay(s, M.bind), !failure);
      assert.equal(s.player.discard.length, Number(failure));
    },
  );
test("Bind Monster checks before a ready enemy engages during upkeep and falls off if the host leaves play", () => {
  let s = choose(bound(), "skip");
  s.enemies[0].exhausted = true;
  s.phase = "upkeep";
  s = resolve(s, { kind: "readyCards" });
  assert.equal(s.decision?.title, "Bind Monster");
  assert.equal(s.player.hand.length, 0);
  s = choose(s, "test");
  s.queue = s.queue.filter((e) => e.kind !== "roundEnd");
  s = check(s);
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(s.player.hand.length, 1);
  s = resolve(s, { kind: "enemyDamage", id: s.enemies[0].id, amount: 2 });
  assert.equal(s.enemies.length, 0);
  assert.ok(s.player.discard.some((c) => c.code === M.bind));
});
test("Contraband doubles the chosen teammate's remaining ammo, without a printed maximum", () => {
  let s = duo();
  const gun = equip(s, "01016", { uses: 3 }, s.companions[0]);
  equip(s, "01087", { uses: 1 });
  equip(s, M.song, { uses: 2 });
  s = play(s, M.contraband);
  assert.equal(s.decision?.choices.length, 2);
  s = choose(s, gun.id);
  assert.equal(s.companions[0].assets[0].uses, 6);
  assert.equal(s.player.assets[0].uses, 1);
  assert.equal(s.player.resources, 6);
});
test("Contraband checks supplies as well as ammo and excludes charges, empty cards and distant allies", () => {
  let s = duo();
  s.companions[0].location = s.locations[1].code;
  equip(s, "01016", { uses: 4 }, s.companions[0]);
  equip(s, M.rite);
  equip(s, "01016", { uses: 0 });
  const c = give(s, M.contraband);
  assert.ok(canPlay(s, c.id));
  const supply = equip(s, "01087", { uses: 3 });
  assert.equal(canPlay(s, c.id), null);
  s = step(s, { type: "play", id: c.id });
  assert.equal(s.player.assets.find((a) => a.id === supply.id)?.uses, 6);
});
test("Delve Too Deep draws in player order before entering the victory display, including duplicate copies", () => {
  let s = duo();
  s.encounterDeck = [MINION, "01161", "01160", "01160"];
  s = play(s, M.delve);
  assert.deepEqual(
    s.enemies.map((en) => en.engagedWith),
    [AGNES, SKIDS],
  );
  assert.deepEqual(s.victory, [M.delve]);
  assert.ok(!s.player.discard.some((c) => c.code === M.delve));
  assert.equal(s.player.hand.length, 0);
  s.enemies = [];
  s = play(s, M.delve);
  assert.deepEqual(s.victory, [M.delve, M.delve]);
  reload(s);
});
test("Delve Too Deep remains in limbo while an encounter test is unresolved", () => {
  let s = solo();
  s.encounterDeck = ["01163", MINION];
  s = play(s, M.delve);
  assert.ok(s.test);
  assert.equal(s.victory.length, 0);
  assert.ok(s.limbo?.some((c) => c.code === M.delve));
  s = check(s);
  assert.deepEqual(s.victory, [M.delve]);
});
for (const skull of [false, true])
  test(
    "Song of the Dead deals " +
      (skull ? "three damage on a skull" : "one damage normally"),
    () => {
      let s = attack(solo([skull ? "skull" : "0"]), M.song);
      assert.equal(s.test?.skill, "willpower");
      assert.equal(testValue(s), 6);
      assert.equal(inPlay(s, M.song)?.uses, 4);
      s.test!.bonus += 10;
      s = check(s);
      assert.equal(s.enemies[0].damage, skull ? 3 : 1);
    },
  );
test("I'm outta here requires a Resign ability in play and ignores the investigator’s location", () => {
  let s = solo();
  const c = give(s, M.exit);
  assert.match(canPlay(s, c.id) || "", /Resign/);
  s.act = 4;
  assert.equal(canPlay(s, c.id), null);
  enemy(s, MINION);
  s = step(s, { type: "play", id: c.id });
  assert.equal(s.status, "resolution");
  assert.equal(s.player.status, "resigned");
  assert.equal(s.player.damage, 0);
});
test("Switchblade (2) is Fast, boosts combat by two, and rewards a margin of at least two", () => {
  let s = play(ready([SKIDS]), M.blade);
  assert.equal(s.player.actions, 3);
  const en = enemy(s, "01161");
  s = begin(s, "fight", inPlay(s, M.blade)!.id, en.id);
  assert.equal(testValue(s), 5);
  s = check(s);
  assert.equal(s.enemies[0].damage, 2);
});
test("Switchblade (2) deals normal damage below its threshold", () => {
  let s = attack(ready([SKIDS]), M.blade);
  s = check(s);
  assert.equal(s.enemies[0].damage, 1);
});
for (const token of ["0", "skull", "auto_fail"])
  test(
    "Hypnotic Gaze protects an investigator at your location on " + token,
    () => {
      let s = duo([token]);
      const en = enemy(s, MINION);
      give(s, M.gaze, s.companions[0]);
      s = resolve(s, { kind: "attack", source: "enemy", id: en.id });
      const choice = s.decision?.choices.find((c) => c.id.startsWith("gaze:"));
      assert.ok(choice);
      s = choose(s, choice.id);
      assert.equal(s.player.damage, 0);
      assert.equal(s.player.horror, 0);
      assert.equal(s.enemies[0].damage, token === "0" ? 0 : 1);
      assert.equal(s.companions[0].resources, 7);
      assert.equal(s.companions[0].discard[0].code, M.gaze);
    },
  );
for (const [code, bonus, damage, horror] of [
  [M.shrivel3, 2, 2, 1],
  [M.shrivel5, 3, 3, 2],
] as const) {
  for (const token of ["0", "skull"])
    test(`${code} spends a charge, attacks at +${bonus} and resolves ${token}`, () => {
      let s = attack(ready([JIM], [token]), code);
      assert.equal(s.test?.skill, "willpower");
      assert.equal(testValue(s), 4 + bonus);
      assert.equal(inPlay(s, code)?.uses, 3);
      s = check(s);
      assert.equal(s.enemies[0].damage, damage);
      assert.equal(s.player.horror, token === "0" ? 0 : horror);
    });
}
test("Lone Wolf offers a resource before the first action and is limited to one copy", () => {
  let s = solo();
  equip(s, M.wolf);
  assert.match(canPlay(s, give(s, M.wolf).id) || "", /Limit/);
  s = begin(s, "resource");
  assert.equal(s.decision?.title, "Lone Wolf");
  s = choose(s, "gain");
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 11);
  s = begin(s, "resource");
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 12);
});
test("Lone Wolf does not trigger with a companion at this location", () => {
  let s = duo();
  equip(s, M.wolf);
  s = begin(s, "resource");
  assert.equal(s.decision, null);
  assert.equal(s.player.actions, 2);
});
test("Streetwise (3) spends two resources per +3 intellect or agility", () => {
  for (const kind of ["investigate", "evade"]) {
    let s = solo();
    const a = equip(s, M.street);
    const e = kind === "evade" ? enemy(s, MINION) : null;
    s = begin(s, kind, undefined, e?.id);
    const before = testValue(s);
    assert.deepEqual(skillBoost(s, s.player.assets[0]), { cost: 2, bonus: 3 });
    s = boost(s, a.id);
    s = boost(s, a.id);
    assert.equal(testValue(s), before + 6);
    assert.equal(s.player.resources, 6);
    s.player.resources = 1;
    assert.equal(skillBoost(s, s.player.assets[0]), undefined);
  }
});
test("Defiance picks a symbol once and prevents the scenario modifier and additional reveal", () => {
  let s = solo(["tablet"]);
  const c = give(s, M.defiance);
  s = begin(s, "investigate");
  s = commit(s, c.id);
  assert.equal(s.decision?.title, "Defiance");
  s = choose(s, "tablet");
  assert.equal(canUncommit(s, c.id), false);
  assert.equal(s.test?.defiance, "tablet");
  s = reveal(s);
  assert.equal(s.test?.modifier, 0);
  assert.deepEqual(s.test?.tokens, ["tablet"]);
});
test("Blood Pact adds doom once per skill test, even with an empty resource pool", () => {
  let s = solo();
  s.player.resources = 0;
  const pact = equip(s, M.pact);
  const en = enemy(s, PRIEST);
  s = begin(s, "fight", undefined, en.id);
  const before = testValue(s);
  assert.deepEqual(skillBoost(s, s.player.assets[0]), { cost: 0, bonus: 3 });
  s = boost(s, pact.id);
  assert.equal(testValue(s), before + 3);
  assert.equal(totalDoom(s), 1);
  assert.equal(skillBoost(s, s.player.assets[0]), undefined);
  s = boost(s, pact.id);
  assert.equal(totalDoom(s), 1);
  s = check(s);
  s = begin(s, "fight", undefined, en.id);
  s = boost(s, pact.id);
  assert.equal(totalDoom(s), 2);
});
test("Moonlight Ritual can remove all doom from a permanent without touching other cards", () => {
  let s = solo();
  const a = equip(s, M.pact, { doom: 3 });
  equip(s, M.alyssa, { doom: 2 });
  s.doom = 1;
  s = choose(play(s, M.ritual), a.id);
  assert.equal(totalDoom(s), 3);
  assert.ok(inPlay(s, M.pact));
  assert.equal(inPlay(s, M.pact)?.doom, undefined);
});
test("Moonlight Ritual cannot clear a teammate's doom", () => {
  const s = duo();
  equip(s, M.alyssa, { doom: 1 }, s.companions[0]);
  assert.match(canPlay(s, give(s, M.ritual).id) || "", /doom/);
});
test("Opportunist (2) is self-only, can return at exactly two and stays in discard below that", () => {
  for (const n of [1, 2]) {
    let s = duo();
    const own = give(s, M.opportunist);
    const other = give(s, M.opportunist, s.companions[0]);
    s = begin(s, "investigate");
    assert.equal(canCommit(s, other.id), false);
    s = commit(s, own.id);
    s.test!.difficulty = testValue(s) - n;
    s = check(s);
    assert.equal(
      s.player.hand.some((c) => c.id === own.id),
      n === 2,
    );
    assert.equal(
      s.player.discard.some((c) => c.id === own.id),
      n === 1,
    );
  }
});
for (const n of [1, 2])
  test(
    "Fearless (2) heals the committing investigator for " + n + " horror",
    () => {
      let s = duo();
      s.companions[0].horror = 3;
      const c = give(s, M.fearless, s.companions[0]);
      s = resolve(s, {
        kind: "test",
        skill: "willpower",
        source: "01163",
        title: "Test",
        difficulty: 3,
      });
      s = commit(s, c.id);
      s.test!.difficulty = testValue(s) - n;
      s = check(s);
      assert.equal(party(s)[1].horror, 3 - n);
    },
  );
test("Alyssa Graham boosts intellect, exhausts to inspect a deck, and may move an encounter to the bottom for doom", () => {
  let s = solo();
  const a = equip(s, M.alyssa);
  s.encounterDeck = [MINION, PRIEST];
  assert.equal(stats(s, "intellect"), 3);
  s = ability(s, "alyssa", a.id);
  const before = s;
  s = choose(s, "encounter");
  assert.ok(isUndoBarrier(before, s, { type: "choose", id: "encounter" }));
  assert.match(s.decision?.description || "", /Ghoul Minion/);
  s = choose(s, "bottom");
  assert.deepEqual(s.encounterDeck, [PRIEST, MINION]);
  assert.equal(totalDoom(s), 1);
  assert.ok(inPlay(s, M.alyssa)?.exhausted);
  assert.ok(canAct(s, "alyssa", a.id));
});
test("Alyssa can inspect another player's deck and leave it unchanged, including a weakness", () => {
  let s = duo();
  const a = equip(s, M.alyssa);
  s.companions[0].deck[0].code = "01011";
  s = choose(ability(s, "alyssa", a.id), SKIDS);
  assert.match(s.decision?.description || "", /Hospital Debts/);
  s = choose(s, "keep");
  assert.equal(totalDoom(s), 0);
  assert.equal(s.companions[0].deck[0].code, "01011");
});
test("Alyssa and Joey lose their activated abilities under Unhallowed Country", () => {
  const s = solo();
  const a = equip(s, M.alyssa),
    j = equip(s, M.joey);
  give(s, "01016");
  s.player.threats = ["02088"];
  assert.ok(canAct(s, "alyssa", a.id));
  assert.ok(canAct(s, "joey", j.id));
  assert.equal(stats(s, "intellect"), 2);
});
test("Rite of Seeking (4) spends a charge for +2 willpower and finds three clues", () => {
  let s = solo();
  const a = equip(s, M.rite);
  s = begin(s, "investigate", a.id);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(testValue(s), 7);
  assert.equal(inPlay(s, M.rite)?.uses, 2);
  s = check(s);
  assert.equal(s.player.clues, 3);
  assert.equal(s.player.actions, 2);
});
test("Rite of Seeking (4) ends the turn on a symbol, even when the test fails", () => {
  let s = duo(["auto_fail"]);
  const a = equip(s, M.rite);
  s = check(begin(s, "investigate", a.id));
  const p = party(s)[0];
  assert.equal(p.actions, 0);
  assert.equal(p.turnEnded, true);
  assert.equal(p.clues, 0);
});
test("Joey Vigil plays an Item without using actions or provoking, including item enter-play abilities", () => {
  let s = solo();
  const a = equip(s, M.joey);
  const item = give(s, "01016");
  give(s, M.wolf);
  enemy(s, MINION);
  s = ability(s, "joey", a.id);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [item.id, "skip"],
  );
  s = choose(s, item.id);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.resources, 5);
  assert.equal(inPlay(s, "01016")?.uses, 4);
  assert.ok(canAct(s, "joey", a.id));
});
test("Joey must be able to pay both costs and cannot ignore Dissonant Voices", () => {
  let s = solo();
  const a = equip(s, M.joey);
  give(s, "01016");
  s.player.resources = 4;
  assert.ok(canAct(s, "joey", a.id));
  s.player.resources = 5;
  assert.equal(canAct(s, "joey", a.id), null);
  s.player.threats = ["01165"];
  assert.ok(canAct(s, "joey", a.id));
});
test("Ace in the Hole is Fast, giving three actions even after spending all regular actions", () => {
  let s = solo();
  s.player.actions = 0;
  s = play(s, M.ace);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.actionsTaken, 0);
});
for (const mode of ["draw", "gain", "skip"])
  test(
    "Jewel of Aureolus offers its owner a reaction on a local investigator's symbol · " +
      mode,
    () => {
      let s = duo(["auto_fail"]);
      equip(s, M.jewel, {}, s.companions[0]);
      s = reveal(begin(s, "investigate"));
      assert.equal(s.decision?.title, "Jewel of Aureolus");
      s = choose(s, mode);
      s = finish(s);
      assert.equal(party(s)[1].assets[0].exhausted, mode !== "skip");
      assert.equal(party(s)[1].hand.length, Number(mode === "draw"));
      assert.equal(party(s)[1].resources, mode === "gain" ? 12 : 10);
    },
  );
test("Jewel does not react to Elder Sign or a test at another location", () => {
  for (const token of ["elder_sign", "skull"]) {
    let s = duo([token]);
    equip(s, M.jewel, {}, s.companions[0]);
    if (token === "skull") s.companions[0].location = s.locations[1].code;
    s = reveal(begin(s, "investigate"));
    assert.equal(s.decision, null);
  }
});
for (const n of [0, 1, 2])
  test(
    "Chicago Typewriter spends " + n + " extra actions on one attack",
    () => {
      let s = attack(ready([SKIDS]), M.typewriter);
      assert.equal(s.decision?.choices.length, 3);
      s = choose(s, String(n));
      assert.equal(s.test?.skill, "combat");
      assert.equal(testValue(s), 5 + 2 * n);
      assert.equal(s.player.actions, 2 - n);
      assert.equal(inPlay(s, M.typewriter)?.uses, 3);
      s = check(s);
      assert.equal(s.enemies[0].damage, 3);
    },
  );
for (const code of [MINION, "02084", "12163"])
  test(
    "Ward (5) cancels all effects and discards " +
      code +
      ", including enemies and Surge",
    () => {
      let s = solo();
      give(s, M.ward);
      s.encounterDeck = [PRIEST, MINION];
      s = resolve(s, { kind: "revelation", code });
      assert.equal(s.decision?.title, "Ward of Protection (5)");
      s = settle(choose(s, "ward"));
      assert.equal(s.enemies.length, 0);
      assert.equal(s.player.threats.length, 0);
      assert.deepEqual(s.encounterDeck, [PRIEST, MINION]);
      assert.deepEqual(s.encounterDiscard, [code]);
      assert.equal(s.player.resources, 9);
      assert.equal(s.player.horror, 1);
    },
  );
test("Ward (5) can decline and let the enemy spawn normally", () => {
  let s = solo();
  give(s, M.ward);
  s = choose(resolve(s, { kind: "revelation", code: MINION }), "resolve");
  assert.equal(s.enemies[0].code, MINION);
  assert.equal(s.player.hand.length, 1);
});
function dice(next: string, first = "-4", resources = 10) {
  const s = solo([next]);
  equip(s, M.dice);
  equip(s, "12064", { sealed: first });
  s.player.resources = resources;
  return reveal(begin(s, "investigate"));
}
test("Lucky Dice spends two and leaves the ignored token outside the draw until the test ends", () => {
  let s = dice("+1");
  assert.equal(s.decision?.title, "Lucky Dice");
  s = choose(reload(s), "dice");
  assert.deepEqual(s.test?.tokens, ["+1"]);
  assert.equal(s.test?.modifier, 1);
  assert.equal(s.player.resources, 8);
  assert.ok(inPlay(s, M.dice));
  assert.deepEqual(s.bag, ["+1", "-4"]);
});
test("Lucky Dice leaves the game on an automatic failure. It is neither discarded nor campaign-exiled", () => {
  let s = choose(dice("auto_fail"), "dice");
  assert.deepEqual(s.test?.tokens, ["auto_fail"]);
  assert.equal(s.test?.success, false);
  assert.equal(inPlay(s, M.dice), undefined);
  assert.ok(!s.player.discard.some((c) => c.code === M.dice));
  assert.ok(!s.player.exiled?.some((c) => c.code === M.dice));
});
test("Lucky Dice cannot reroll an initial automatic failure or spend resources the investigator lacks", () => {
  for (const [first, resources] of [
    ["auto_fail", 10],
    ["-3", 1],
  ] as const) {
    const s = dice("0", first, resources);
    assert.equal(s.decision, null);
    assert.deepEqual(s.test?.tokens, [first]);
    assert.ok(inPlay(s, M.dice));
  }
});
test("Lucky Dice can be used repeatedly, reducing the available token pool each time", () => {
  let s = solo(["-2", "-3"]);
  equip(s, M.dice);
  equip(s, "12064", { sealed: "-4" });
  s = reveal(begin(s, "investigate"));
  s = choose(s, "dice");
  s = choose(s, "dice");
  assert.equal(s.test?.tokens.length, 1);
  assert.notEqual(s.test?.tokens[0], "-4");
  assert.equal(s.player.resources, 6);
});
test("Keeping a Lucky Dice token costs nothing, even for an earlier reveal from Premonition", () => {
  const s = choose(dice("0"), "keep");
  assert.deepEqual(s.test?.tokens, ["-4"]);
  assert.equal(s.player.resources, 10);
});
test("Lucky Dice can reroll a token drawn for Hypnotic Gaze", () => {
  let s = solo(["skull"]);
  equip(s, M.dice);
  equip(s, "12064", { sealed: "0" });
  give(s, M.gaze);
  const en = enemy(s, MINION);
  s = resolve(s, { kind: "attack", source: "enemy", id: en.id });
  s = choose(s, s.decision!.choices.find((c) => c.id.startsWith("gaze:"))!.id);
  assert.equal(s.decision?.title, "Lucky Dice");
  s = choose(s, "dice");
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.player.resources, 5);
});
function quick(s = solo(), margin = 2, assist = false) {
  const c = give(s, M.quick, assist ? s.companions[0] : s.player);
  s = begin(s, "investigate");
  s = commit(s, c.id);
  s.test!.difficulty = testValue(s) - margin;
  return step(reveal(s), { type: "resolve" });
}
test("Quick Thinking offers an immediate action after success by two, then restores the remaining regular actions", () => {
  let s = quick();
  assert.equal(s.decision?.title, "Quick Thinking");
  assert.ok(s.player.discard.some((c) => c.code === M.quick));
  s = reload(choose(s, "take"));
  assert.equal(s.player.actions, 1);
  assert.equal(s.quick?.length, 1);
  s = begin(s, "resource");
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.actionsTaken, 1);
  assert.equal(s.quick, undefined);
});
test("Quick Thinking may be declined or passed without ending the normal turn", () => {
  let s = quick();
  s = choose(s, "skip");
  assert.equal(s.player.actions, 2);
  s = choose(quick(), "take");
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.turnEnded, false);
  assert.equal(s.player.actions, 2);
  s = quick(solo(), 1);
  assert.equal(s.decision, null);
  assert.equal(s.quick, undefined);
});
test("An assisting investigator can use Quick Thinking without starting their regular turn", () => {
  let s = choose(quick(duo(), 2, true), "take");
  assert.equal(s.player.code, SKIDS);
  s = begin(s, "investigate");
  assert.ok(s.test);
  assert.equal(s.quick?.length, 1);
  s = check(reload(s));
  assert.equal(s.player.code, AGNES);
  assert.equal(s.player.actions, 2);
  assert.equal(s.companions[0].actions, 3);
  assert.equal(s.companions[0].turnStarted, false);
});
test("Quick Thinking pauses a mythos encounter and resumes it on the original phase and investigator", () => {
  let s = solo();
  s.phase = "mythos";
  const c = give(s, M.quick);
  s = resolve(
    s,
    {
      kind: "test",
      skill: "willpower",
      difficulty: 2,
      title: "Mythos",
      source: "01163",
    },
    { kind: "gain", amount: 4 },
  );
  s = commit(s, c.id);
  s = step(reveal(s), { type: "resolve" });
  s = choose(s, "take");
  assert.equal(s.phase, "investigation");
  assert.equal(s.player.resources, 10);
  s = begin(s, "resource");
  assert.equal(s.phase, "mythos");
  assert.equal(s.player.resources, 15);
  assert.equal(s.player.turnStarted, false);
  assert.equal(s.player.actions, 3);
});
test("Gold Pocket Watch repeats investigation with new turns but keeps the same round and round limits", () => {
  let s = solo();
  const a = equip(s, M.watch);
  s.player.flags.find_02282 = true;
  s = step(s, { type: "endTurn" });
  assert.match(s.decision?.description || "", /repeat the investigation/);
  s = choose(reload(s), a.id);
  assert.equal(s.phase, "investigation");
  assert.equal(s.round, 1);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.turnEnded, false);
  assert.equal(s.player.turnStarted, false);
  assert.equal(s.player.flags.find_02282, true);
  assert.equal(inPlay(s, M.watch), undefined);
  assert.equal(s.player.discard.length, 0);
});
test("Gold Pocket Watch can decline the prior repeat and skip enemy phase, including attacks", () => {
  let s = solo();
  const a = equip(s, M.watch);
  enemy(s, MINION);
  s.encounterDeck = [MINION, MINION];
  s = step(s, { type: "endTurn" });
  s = choose(s, "skip");
  assert.match(s.decision?.description || "", /skip the enemy/);
  s = choose(s, a.id);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  assert.equal(s.player.resources, 11);
  assert.equal(s.round, 2);
  assert.equal(s.phase, "investigation");
});
test("Gold Pocket Watch skips upkeep, preventing ready, draw, resource gain and hand-size checks", () => {
  let s = solo();
  s.phase = "enemy";
  const a = equip(s, M.watch);
  const ally = equip(s, M.alyssa, { exhausted: true });
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "upkeep", actor: "scenario" });
  s = choose(s, "skip");
  assert.match(s.decision?.description || "", /skip the upkeep/);
  s = choose(s, a.id);
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.hand.length, 0);
  assert.ok(s.player.assets.find((x) => x.id === ally.id)?.exhausted);
  assert.equal(s.round, 2);
});
test("Gold Pocket Watch repeats upkeep before round-end effects", () => {
  let s = solo();
  s.phase = "upkeep";
  const a = equip(s, M.watch);
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "readyCards", actor: "scenario" });
  assert.match(s.decision?.description || "", /repeat the upkeep/);
  s = choose(s, a.id);
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.player.resources, 12);
  assert.equal(s.round, 2);
});
test("Gold Pocket Watch skips mythos while still resetting the round", () => {
  let s = solo();
  s.phase = "roundEnd";
  const a = equip(s, M.watch);
  s.player.actions = 0;
  s.player.turnEnded = true;
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "newRound", actor: "scenario" });
  assert.match(s.decision?.description || "", /skip the mythos/);
  s = choose(s, a.id);
  assert.equal(s.doom, 0);
  assert.equal(s.round, 2);
  assert.equal(s.player.actions, 3);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.phase, "investigation");
});
test("Gold Pocket Watch repeats mythos without advancing the round again", () => {
  let s = solo();
  s.phase = "mythos";
  const a = equip(s, M.watch);
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "investigation", actor: "scenario" });
  assert.match(s.decision?.description || "", /repeat the mythos/);
  s = choose(s, a.id);
  assert.equal(s.doom, 1);
  assert.equal(s.enemies.length, 1);
  assert.equal(s.round, 1);
  assert.equal(s.phase, "investigation");
});
test("Gold Pocket Watch skips the new investigation and proceeds to enemy attacks", () => {
  let s = solo();
  s.phase = "mythos";
  const a = equip(s, M.watch);
  enemy(s, MINION);
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "investigation", actor: "scenario" });
  s = choose(s, "skip");
  assert.match(s.decision?.description || "", /skip the investigation/);
  s = settle(choose(s, a.id));
  assert.equal(s.player.damage, 1);
  assert.equal(s.round, 2);
});
test("Gold Pocket Watch repeats enemy phase, with exhausted enemies staying exhausted", () => {
  let s = solo();
  s.phase = "enemy";
  const a = equip(s, M.watch);
  enemy(s, MINION, { exhausted: true });
  enemy(s, MINION);
  s.encounterDeck = [MINION, MINION];
  s = resolve(s, { kind: "upkeep", actor: "scenario" });
  assert.match(s.decision?.description || "", /repeat the enemy/);
  s = settle(choose(s, a.id));
  assert.equal(s.player.damage, 1);
  assert.equal(s.round, 2);
});
