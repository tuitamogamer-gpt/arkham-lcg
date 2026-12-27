// node --import tsx scripts/chapter-soak.mjs --runs 6
// Play through normal reducer actions only. A resolution can include a defeat.
// JSON checkpoints replace the live state so a retry exercises deserialization.
import { parseArgs } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { PLAYABLE_INVESTIGATORS as investigators } from "../src/game/data.ts";
import {
  createGame,
  continueCampaign,
  reduceGame,
  availableConnections,
  canAct,
  canPlay,
  canCommit,
  canUncommit,
  commitmentBlock,
  party,
  testValue,
} from "../src/game/engine.ts";
import { CHAPTERS, nextScenario } from "../src/game/scenario.ts";
import { decodeSave, validSave } from "../src/game/storage.ts";
import {
  decksAfterGame,
  randomWeaknessDecks,
} from "../src/game/progression.ts";

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "2" },
    game: { type: "string" },
    trace: { type: "boolean" },
    every: { type: "string", default: "23" },
  },
});
const output = "output/chapter-soak";
mkdirSync(output, { recursive: true });
let transitions = 0,
  steps = 0,
  saves = 0,
  passed = 0;
const errors = [];
const results = {};
const first = Number(values.game || "0");
const last = values.game ? first + 1 : CHAPTERS.length * Number(values.runs);
const roster = new Set();
function play(s, rnd, visits) {
  const any = (a) => a[Math.floor(rnd() * a.length)];
  if (s.introduction && s.introduction !== "complete")
    return { type: "continueIntroduction", page: s.introduction };
  if (s.event) return { type: "continue", eventId: s.event.id };
  if (s.decision) {
    const choices = s.decision.choices;
    const preferred = [
      "advance",
      "done",
      "skip",
      "no",
      "finish",
      "pass",
      "self",
      "cancel",
    ];
    const choice = preferred
      .map((id) => choices.find((c) => c.id === id))
      .find(Boolean);
    return {
      type: "choose",
      id: (choice && rnd() < 0.84 ? choice : any(choices)).id,
    };
  }
  if (s.window) return { type: "passWindow" };
  if (s.status === "mulligan") return { type: "mulligan", ids: [] };
  const p = s.player;
  if (s.test) {
    if (s.test.stage === "revealed") return { type: "resolve" };
    if (commitmentBlock(s)) {
      const toggle = s.test.committed.find((id) => canUncommit(s, id));
      if (toggle) return { type: "commit", id: toggle };
    }
    if (
      !p.threats.includes("03011") &&
      testValue(s) < s.test.difficulty + 2 &&
      rnd() < 0.62
    ) {
      const choices = p.hand.filter(
        (c) => !s.test.committed.includes(c.id) && canCommit(s, c.id),
      );
      if (choices.length) return { type: "commit", id: any(choices).id };
    }
    return { type: "reveal" };
  }
  if (
    s.phase !== "investigation" ||
    p.actions <= 0 ||
    p.turnEnded ||
    s.round > 25
  )
    return { type: "endTurn" };
  const act = (kind, target, source) =>
    canAct(s, kind, target, source)
      ? undefined
      : { type: "act", kind, target, source };
  const here = s.locations.find((l) => l.code === p.location);
  const engaged = s.enemies.filter((e) => e.engagedWith === p.code);
  for (const enemy of engaged) {
    const fight = p.assets
      .map((a) => act("fight", enemy.id, a.id))
      .find(Boolean);
    if (fight) return fight;
    const evade = act("evade", enemy.id);
    if (evade && rnd() < 0.4) return evade;
    const punch = act("fight", enemy.id);
    if (punch) return punch;
  }
  const assets = p.hand.filter((c) => !canPlay(s, c.id));
  if (assets.length && rnd() < 0.28)
    return { type: "play", id: any(assets).id };
  const check = act("investigate");
  if (check && here?.clues && rnd() < 0.84) return check;
  const moves = availableConnections(s)
    .map((code) => act("move", code))
    .filter(Boolean);
  const fresh = moves.filter((a) => !visits.has(a.target));
  if (moves.length && rnd() < 0.75) {
    const dest = any(fresh.length ? fresh : moves);
    visits.add(dest.target);
    return dest;
  }
  const actions = [check, act("resource"), act("draw")].filter(Boolean);
  return actions.length ? any(actions) : { type: "endTurn" };
}

function checkpoint(s) {
  const raw = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(raw), "invalid save");
  const next = decodeSave(raw);
  assert.ok(next, "failed to reload");
  assert.equal(
    JSON.stringify(next) === JSON.stringify(raw),
    true,
    "save changes while reloading",
  );
  saves++;
  return next;
}
for (let g = first; g < last; g++) {
  const chapter = CHAPTERS[g % CHAPTERS.length];
  const round = Math.floor(g / CHAPTERS.length);
  const seed = 56501 + g * 177;
  let n = seed;
  const rnd = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ids = Array.from(
    { length: 1 + (round % 3) },
    (_, i) => investigators[(g + i * 11) % investigators.length],
  );
  ids.forEach((c) => roster.add(c));
  let s;
  const visits = new Set(),
    recent = [];
  const line = "game=" + g + " " + chapter.code + " " + ids.join(",");
  let step = 0;
  try {
    s = createGame(
      ["easy", "standard", "hard", "expert"][round % 4],
      seed,
      ids,
      round % 2 ? randomWeaknessDecks(ids, rnd) : {},
      { scenarioId: chapter.code },
    );
    s = checkpoint(s);
    for (; step < 3000 && s.status !== "resolution"; step++) {
      const action = play(s, rnd, visits);
      const msg = [
        step,
        s.round,
        s.player.code,
        s.player.location,
        s.decision?.title || s.test?.kind || s.phase,
        action.type,
        action.id || action.kind || "",
        action.target || "",
      ].join(" ");
      if (values.trace) console.log(msg);
      recent.push(msg);
      if (recent.length > 24) recent.shift();
      const next = reduceGame(s, action);
      assert.ok(next !== s, "no change after " + action.type);
      s = next;
      steps++;
      if (s.error) throw new Error(s.error);
      for (const p of party(s))
        assert.ok(
          [p.damage, p.horror, p.resources, p.clues, p.actions].every(
            (x) => x >= 0,
          ),
          "negative investigator counter",
        );
      assert.ok(
        s.locations.every((l) => l.clues >= 0),
        "negative location clues",
      );
      if (step % Number(values.every) === 0) s = checkpoint(s);
    }
    assert.equal(s.status, "resolution", "stalled after " + step + " actions");
    s = checkpoint(s);
    const key = s.campaign.result || "none";
    results[key] = (results[key] || 0) + 1;
    const next = nextScenario(s);
    if (next) {
      const decks = Object.fromEntries(
        Object.entries(decksAfterGame(s, {})).map(([id, d]) => [id, d.deck]),
      );
      const after = checkpoint(continueCampaign(s, decks, seed + 1));
      assert.equal(after.scenarioId, next.code);
      transitions++;
    }
    passed++;
    console.log("PASS", line, key, "round", s.round, step, "actions");
  } catch (error) {
    const message =
      "FAIL " + line + " step " + step + " " + String(error).slice(0, 200);
    console.log(message);
    errors.push(message);
    writeFileSync(
      output + "/game" + g + ".json",
      JSON.stringify({ recent, error: error.stack, s }, null, 2),
    );
  }
}
console.log(
  JSON.stringify({
    passed,
    errors: errors.length,
    transitions,
    steps,
    saves,
    investigators: roster.size,
    results,
  }),
);
if (errors.length) process.exitCode = 1;
