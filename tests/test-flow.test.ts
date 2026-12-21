import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canCommit,
  canUncommit,
  fastOptions,
  health,
  party,
  reduceGame as raw,
  skillBoost,
  successChance,
  testValue,
} from "../src/game/engine";
import { decodeSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import type { Asset, Effect, GameState } from "../src/game/types";

function ready(codes = ["12004"]) {
  let s = createGame("easy", 5482, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.flags.joe = true;
    p.flags.jacqueline = true;
  }
  return s;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}) {
  s.player.assets.push({
    id: `asset-${s.nextId++}`,
    code,
    exhausted: false,
    uses: 1,
    damage: 0,
    horror: 0,
    ...extra,
  });
}
function trigger(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return step(s, { type: "choose", id: "go" });
}
const investigate = (s: GameState) =>
  step(s, { type: "act", kind: "investigate" });
const odds = (s: GameState) =>
  successChance(s, testValue(s), s.test!.difficulty);

test("a lethal Called by the Mists cannot strand the next investigator's tests", () => {
  let s = ready(["60501", "12004"]);
  s.player.threats.push("60503");
  s.player.damage = health(s) - 1;
  s = trigger(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 4,
    title: "A dangerous test",
  });
  assert.equal(s.player.code, "12004");
  assert.equal(s.companions[0].status, "defeated");
  assert.equal(s.testInProgress, false);
  assert.equal(s.queuedTests?.length, 0);
  s = investigate(decodeSave(structuredClone(s))!);
  assert.equal(s.test?.stage, "commit");
  assert.equal(s.test?.kind, "investigate");
});

test("save migration clears only an idle orphaned test marker", () => {
  const s = ready();
  s.testInProgress = true;
  const restored = decodeSave(structuredClone(s))!;
  assert.equal(restored.testInProgress, false);
  const active = investigate(restored);
  assert.equal(decodeSave(structuredClone(active))!.testInProgress, true);
  s.decision = {
    title: "Pending test",
    description: "",
    choices: [{ id: "keep", label: "Keep", effects: [] }],
  };
  assert.equal(decodeSave(s)!.testInProgress, true);
});

test("Take Heart bypasses an icon requirement, never Peril or distance", () => {
  const s = investigate(ready(["12004", "60501"]));
  const assist = { id: "assist", code: "60519" };
  s.companions[0].hand.push(assist);
  const commit = { type: "commit", id: assist.id } as const;
  assert.equal(canCommit(s, assist.id), true);
  assert.deepEqual(step(s, commit).test?.committed, [assist.id]);
  s.peril = s.player.code;
  assert.equal(canCommit(s, assist.id), false);
  assert.deepEqual(step(s, commit).test?.committed, []);
  delete s.peril;
  s.companions[0].location = "12117";
  assert.deepEqual(step(s, commit).test?.committed, []);
});

test("commit options follow card ownership, withdrawn commitments and the single-assist limit", () => {
  let s = investigate(ready(["12004", "60501"]));
  s.companions[0].hand.push(
    { id: "one", code: "12093" },
    { id: "two", code: "60519" },
  );
  assert.equal(canCommit(s, "one"), true);
  s = step(s, { type: "commit", id: "one" });
  assert.equal(canUncommit(s, "one"), true);
  assert.equal(canCommit(s, "two"), false);
  s = step(s, { type: "commit", id: "one" });
  assert.equal(canCommit(s, "two"), true);
  s = step(s, { type: "commit", id: "two" });
  assert.deepEqual(s.test?.committed, ["two"]);
});

test("boost preview and payment agree on Streetwise's benefit and two-resource cost", () => {
  let s = ready(["60301"]);
  equip(s, "60311");
  s = investigate(s);
  const boost = s.player.assets[0];
  const before = testValue(s);
  s.player.resources = 1;
  assert.equal(skillBoost(s, boost), undefined);
  assert.equal(step(s, { type: "boost", id: boost.id }), s);
  s.player.resources = 2;
  assert.deepEqual(skillBoost(s, boost), { cost: 2, bonus: 2 });
  s = step(s, { type: "boost", id: boost.id });
  assert.equal(s.player.resources, 0);
  assert.equal(testValue(s), before + 2);
  assert.equal(skillBoost(s, boost), undefined);
});

test("Will to Survive makes the result deterministic and leaves the sealed token untouched", () => {
  let s = ready(["60501", "12010"]);
  s.player.flags.willToSurvive = true;
  equip(s, "12064", { sealed: "auto_fail" });
  s = investigate(s);
  assert.equal(odds(s), 1);
  assert.equal(successChance(s, 1, 2), 0);
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.success, true);
  assert.deepEqual(s.test?.tokens, []);
  assert.equal(s.player.assets[0].sealed, "auto_fail");
});

test("a teammate cannot use Scrying Mirror to defeat Will to Survive", () => {
  let s = ready(["60501", "60401"]);
  s.player.flags.willToSurvive = true;
  s.companions[0].assets.push({
    id: "mirror",
    code: "60406",
    uses: 2,
    damage: 0,
    horror: 0,
    exhausted: false,
  });
  s = mirrorWindow(s);
  assert.equal(
    fastOptions(s).some((o) => o.label.includes("Scrying Mirror")),
    false,
  );
});

test("Ritual Candles count once per test, including a chain of tablets", () => {
  let s = ready(["60401"]);
  equip(s, "60405");
  s = investigate(s);
  s.bag = ["tablet", "tablet", "0"];
  assert.equal(successChance(s, 2, 2), 2 / 3);
  s.bag = ["skull", "-1", "auto_fail"];
  assert.equal(successChance(s, 2, 2), 1 / 3);
  s.bag = ["tablet", "tablet"];
  assert.equal(odds(s), 1);
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.bonus, 1);
});

test("Defiance ends a tablet chain and cancels the ignored symbol's candle bonus", () => {
  let s = ready(["60401"]);
  equip(s, "60405");
  s.player.hand.push({ id: "defy", code: "60418" });
  s = investigate(s);
  s = step(s, { type: "commit", id: "defy" });
  s = step(s, { type: "choose", id: "tablet" });
  s.bag = ["tablet", "auto_fail"];
  assert.equal(successChance(s, 2, 2), 0.5);
  assert.equal(successChance(s, 1, 2), 0);
  s.bag = ["tablet"];
  assert.equal(odds(s), 1);
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.modifier, 0);
  assert.equal(s.test?.bonus, 0);
});

function mirrorWindow(s: GameState) {
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  return s;
}
test("Scrying Mirror uses Premonition once, then predicts the known result after reload and commitments", () => {
  let s = ready(["12010", "60401"]);
  equip(s, "12064", { sealed: "-2" });
  s.companions[0].assets.push({
    id: "mirror",
    code: "60406",
    uses: 2,
    damage: 0,
    horror: 0,
    exhausted: false,
  });
  s.player.hand.push({ id: "assist", code: "12093" });
  s.bag = ["+1", "auto_fail"];
  s = mirrorWindow(s);
  const option = fastOptions(s).find((o) =>
    o.label.startsWith("Scrying Mirror"),
  )!;
  const useMirror = { type: "fast", id: option.id } as const;
  const after = step(s, useMirror);
  assert.deepEqual(after.test?.tokens, ["-2"]);
  assert.deepEqual(after.bag, ["+1", "auto_fail", "-2"]);
  assert.ok(after.player.discard.some((c) => c.code === "12064"));
  s = decodeSave(structuredClone(after))!;
  assert.equal(odds(s), 0);
  s = step(s, { type: "commit", id: "assist" });
  assert.equal(odds(s), 1);
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.success, true);
  assert.deepEqual(s.test?.tokens, ["-2"]);
});

test("Scrying Mirror's random early reveal blocks undo and fixes the auto-fail odds", () => {
  let s = ready(["60401"]);
  equip(s, "60406");
  s.bag = ["auto_fail"];
  s = mirrorWindow(s);
  const useMirror = { type: "fast", id: fastOptions(s)[0].id } as const;
  const after = step(s, useMirror);
  assert.equal(isUndoBarrier(s, after, useMirror), true);
  after.bag.push("+1");
  assert.equal(successChance(after, 10, 0), 0);
});

test("Parallel Fates reorders exactly four cards, survives reload, and cannot undo the peek", () => {
  const before = ready(["60401", "12010"]);
  before.encounterDeck = ["12121", "12122", "12128", "12128", "12124"];
  before.bag = ["skull"];
  equip(before, "12064", { sealed: "0" });
  before.player.hand.push({ id: "fates", code: "60415" });
  const play = { type: "play", id: "fates" } as const;
  let s = step(before, play);
  assert.equal(s.decision?.title, "Parallel Fates");
  assert.equal(s.seed, before.seed, "the known token replaces the random draw");
  assert.deepEqual(s.bag, ["skull", "0"]);
  assert.equal(isUndoBarrier(before, s, play), true);
  for (const code of ["12128", "12128", "12122"]) {
    const pick = { type: "choose", id: `place-${code}` } as const;
    const next = step(s, pick);
    assert.equal(next.error, null);
    assert.equal(
      isUndoBarrier(s, next, pick),
      false,
      "public ordering can be corrected",
    );
    s = decodeSave(structuredClone(next))!;
  }
  assert.deepEqual(s.encounterDeck, [
    "12128",
    "12128",
    "12122",
    "12121",
    "12124",
  ]);
  assert.ok(s.player.discard.some((c) => c.id === "fates"));
});

test("Parallel Fates cannot reorder after a bad symbol", () => {
  let s = ready(["60401"]);
  s.bag = ["skull"];
  s.player.hand.push({ id: "fates", code: "60415" });
  const original = [...s.encounterDeck];
  s = step(s, { type: "play", id: "fates" });
  assert.equal(s.decision, null);
  assert.notDeepEqual(s.encounterDeck, original);
  assert.deepEqual([...s.encounterDeck].sort(), original.sort());
});

test("a player may move one encounter card to the top and keep the remaining order", () => {
  let s = ready(["60401"]);
  s.bag = ["0"];
  s.encounterDeck = ["12121", "12122", "12128", "12128", "12124"];
  s.player.hand.push({ id: "fates", code: "60415" });
  s = step(s, { type: "play", id: "fates" });
  assert.ok(s.decision?.choices.some((c) => c.label.includes("×2")));
  s = step(s, { type: "choose", id: "place-12128" });
  s = step(s, { type: "choose", id: "keep-order" });
  assert.equal(s.decision, null);
  assert.deepEqual(s.encounterDeck, [
    "12128",
    "12121",
    "12122",
    "12128",
    "12124",
  ]);
});

test("Words of Bast blocks undo even when the only cards seen are protected from discard", () => {
  const s = ready(["60251"]);
  s.encounterDeck = ["12124", "12124"];
  const next = trigger(s, { kind: "pharaohGo", title: "bast", amount: 1 });
  assert.equal(next.seed, s.seed);
  assert.ok(isUndoBarrier(s, next, { type: "choose", id: "go" }));
});
