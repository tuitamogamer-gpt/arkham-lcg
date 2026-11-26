import { campaignDecks } from "./campaignDecks";
import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  reduceGame,
  fastOptions,
  canAct,
  canPlay,
  availableConnections,
} from "../src/game/engine";
import { validSave, decodeSave } from "../src/game/storage";
import type { Action, GameState } from "../src/game/types";
import { settled, tableProblems } from "./invariants";

// Random legal play across many seeds. This is not a rules oracle: it only
// asserts that the engine never throws, never produces an invalid save, and
// never repeats the same decision without progress.
function legalActions(s: GameState, rnd: () => number): Action[] {
  if (s.introduction && s.introduction !== "complete")
    return [{ type: "continueIntroduction", page: s.introduction }];
  if (s.event) return [{ type: "continue", eventId: s.event.id }];
  if (s.decision)
    return s.decision.choices.map((c) => ({ type: "choose", id: c.id }));
  if (s.window)
    return [
      { type: "passWindow" },
      ...fastOptions(s).map((o) => ({ type: "fast", id: o.id }) as Action),
    ];
  if (s.test)
    return s.test.stage === "commit"
      ? [
          { type: "reveal" },
          ...s.player.hand.map((c) => ({ type: "commit", id: c.id }) as Action),
        ]
      : [{ type: "resolve" }];
  if (s.status === "mulligan")
    return [
      {
        type: "mulligan",
        ids: s.player.hand.slice(0, Math.floor(rnd() * 3)).map((c) => c.id),
      },
    ];
  if (s.status !== "playing") return [];
  const acts: Action[] = [];
  for (const kind of [
    "resource",
    "draw",
    "investigate",
    "rest",
    "library",
    "extinguish",
    "resign",
    "jumpsuit",
  ])
    if (!canAct(s, kind)) acts.push({ type: "act", kind });
  for (const target of availableConnections(s))
    for (const kind of ["move", "olivier"])
      if (!canAct(s, kind, target)) acts.push({ type: "act", kind, target });
  for (const e of s.enemies) {
    for (const kind of [
      "fight",
      "evade",
      "engage",
      "parley",
      "clueDamage",
      "wrench",
    ])
      if (!canAct(s, kind, e.id))
        acts.push({ type: "act", kind, target: e.id });
    for (const a of s.player.assets)
      for (const kind of ["fight", "winchester"])
        if (!canAct(s, kind, e.id, a.id))
          acts.push({ type: "act", kind, target: e.id, source: a.id });
  }
  for (const a of s.player.assets)
    if (!canAct(s, "investigate", undefined, a.id))
      acts.push({ type: "act", kind: "investigate", source: a.id });
  for (const c of s.player.hand)
    if (!canPlay(s, c.id)) acts.push({ type: "play", id: c.id });
  // Tommy Muldoon's deck: Iron Sights, Custom Grip and his Firearm action.
  for (const a of s.player.assets)
    for (const kind of [
      "ironSights",
      "customGrip",
      "psychology",
      "scroll",
      "occultRecords",
      "bast",
      "magnify",
      "wellReady",
      "rations",
      "canteen",
      "longbow",
      "fame",
      "grandmere",
      "initiate",
      "bowl",
      "loner",
      "relentless",
      "encyclopedia",
      "feedMind",
      "forbiddenTome",
      "lonnie",
      "raven",
    ])
      if (!canAct(s, kind, a.id))
        acts.push({ type: "act", kind, target: a.id });
  if (!canAct(s, "tommy")) acts.push({ type: "act", kind: "tommy" });
  if (!canAct(s, "guinee")) acts.push({ type: "act", kind: "guinee" });
  for (const a of s.player.assets)
    for (const e of s.enemies)
      if (!canAct(s, "evade", e.id, a.id))
        acts.push({ type: "act", kind: "evade", target: e.id, source: a.id });
  for (const a of s.player.assets)
    for (const e of s.enemies)
      if (!canAct(s, "grapevine", a.id, e.id))
        acts.push({
          type: "act",
          kind: "grapevine",
          target: a.id,
          source: e.id,
        });
  for (const c of s.player.hand)
    for (const source of ["resource", ...s.player.assets.map((a) => a.id)])
      if (!canAct(s, "tommy", c.id, source))
        acts.push({ type: "act", kind: "tommy", target: c.id, source });
  for (const t of s.player.threats)
    if (!canAct(s, "removeThreat", t))
      acts.push({ type: "act", kind: "removeThreat", target: t });
  acts.push({ type: "endTurn" });
  return acts;
}
const parties = [
  ["12004"],
  ["12001"],
  ["12007"],
  ["12004", "12001"],
  ["12007", "12001"],
  ["12004", "12001", "12007"],
  ["12004", "12001", "12007"],
  ["12007", "12004", "12001"],
  ["12010"],
  ["12013"],
  ["12010", "12013"],
  ["12013", "12010", "12004"],
  ["60151"],
  ["60151", "12001"],
  ["12001", "60151", "12004"],
  ["12013", "60151", "12007"],
  ["60251"],
  ["12004", "60251", "12007"],
  ["60251", "60151"],
  ["60351"],
  ["12007", "60351", "12010"],
  ["60451"],
  ["12010", "60451", "12013"],
  ["60551"],
  ["12013", "60551", "12001"],
  ["60101"],
  ["12001", "60151", "60101"],
  ["60201"],
  ["12004", "60251", "60201"],
  ["60301"],
  ["12007", "60351", "60301"],
  ["60401"],
  ["12010", "60451", "60401"],
  ["60501"],
  ["12013", "60551", "60501"],
];
const difficulties = ["easy", "standard", "hard", "expert"] as const;

test("random legal play never throws, never corrupts saves and never loops on a decision", () => {
  let finished = 0;
  for (let g = 0; g < 48; g++) {
    let seed = 1000 + g * 7919;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const party = parties[g % parties.length];
    let s = createGame(difficulties[g % 4], 5000 + g, party);
    let repeats = 0;
    let lastDecision = "";
    for (let n = 0; n < 1500; n++) {
      const acts = legalActions(s, rnd);
      if (!acts.length) break;
      const a = acts[Math.floor(rnd() * acts.length)];
      s = reduceGame(s, a);
      if (s.decision) {
        const key =
          s.decision.title + s.decision.choices.map((c) => c.id).join();
        repeats = key === lastDecision ? repeats + 1 : 0;
        lastDecision = key;
        assert.ok(
          repeats < 12,
          `game ${g} (${party.join("/")}) repeats "${s.decision.title}" in round ${s.round}, phase ${s.phase}`,
        );
      }
      assert.equal(
        s.error && /same decision returned/.test(s.error) ? s.error : null,
        null,
        `game ${g} hit the decision loop guard`,
      );
      if (n % 150 === 0) {
        const json = JSON.parse(JSON.stringify(s));
        assert.ok(
          validSave(json),
          `game ${g} produced an invalid save at step ${n}`,
        );
        assert.ok(
          decodeSave(json),
          `game ${g} produced an undecodable save at step ${n}`,
        );
      }
      if (s.status === "resolution") {
        finished++;
        break;
      }
    }
  }
  assert.ok(
    finished > 10,
    `most random games reach a resolution (${finished}/48)`,
  );
});

// The invariants in ./invariants.ts, on every step of random play. `npm run
// soak` runs the same checks over thousands of games with smarter bots.
test("random legal play conserves every card and never leaves an illegal table", () => {
  let checked = 0;
  for (let g = 0; g < 40; g++) {
    let seed = 31337 + g * 104729;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const party = parties[g % parties.length];
    let s = createGame(
      difficulties[g % 4],
      770000 + g * 31,
      party,
      campaignDecks(party, g),
    );
    for (let n = 0; n < 1500; n++) {
      const acts = legalActions(s, rnd);
      if (!acts.length) break;
      const a = acts[Math.floor(rnd() * acts.length)];
      s = reduceGame(s, a);
      const problems = tableProblems(s);
      assert.deepEqual(
        problems,
        [],
        `game ${g} (${party.join("/")}, ${difficulties[g % 4]}) after ${JSON.stringify(a)} in round ${s.round}, act ${s.act}`,
      );
      if (settled(s)) checked++;
      if (s.status === "resolution") break;
    }
  }
  assert.ok(checked > 1000, `settled tables were checked (${checked})`);
});
