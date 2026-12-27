// Bot play under the table invariants. Not part of `npm test`: run it after a
// rules change, with as many games as patience allows.
//
//   npm run soak -- --games 600
//   npm run soak -- --games 400 --policy seek
//   npm run soak -- --games 400 --policy seek --act 4
//   npm run soak -- --game 56 --policy seek --trace     (replay one game)
//
// "random" picks any legal action. "seek" mostly works towards the current
// act, which reaches later acts, Dr. Armitage and the Servant of Flame. --act
// starts each game in Act 3 or 4 through the engine's own act transitions.
// Exits with status 1 when any game breaks an invariant, throws, stalls or
// reports an error after a legal action.
import { parseArgs } from "node:util";
import {
  availableConnections,
  canAct,
  canPlay,
  canSwitch,
  createGame,
  fastOptions,
  party,
  partySize,
  reduceGame,
} from "../src/game/engine";
import { card, code as C } from "../src/game/data";
import { decodeSave, validSave } from "../src/game/storage";
import type { Action, GameState } from "../src/game/types";
import { tableProblems } from "./invariants";
import { campaignDecks } from "./campaignDecks";

const { values } = parseArgs({
  options: {
    games: { type: "string", default: "200" },
    game: { type: "string" },
    policy: { type: "string", default: "random" },
    act: { type: "string", default: "1" },
    explore: { type: "string", default: "0.1" },
    trace: { type: "boolean", default: false },
  },
});
const policy = values.policy === "seek" ? "seek" : "random";
const startAct = Number(values.act);
const explore = Number(values.explore);
const first = values.game ? Number(values.game) : 0;
const count = values.game ? 1 : Number(values.games);

/** Small, well-behaved generator; the engine keeps its own seed. */
function generator(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
          { type: "reveal" },
          ...party(s).flatMap((p) =>
            p.hand.map((c) => ({ type: "commit", id: c.id }) as Action),
          ),
          ...s.player.assets.map(
            (a) => ({ type: "boost", id: a.id }) as Action,
          ),
        ]
      : [
          { type: "resolve" },
          { type: "resolve" },
          { type: "resolve" },
          // Timely Intervention may be committed after the token.
          ...s.player.hand
            .filter((c) => [C(81), "60582"].includes(c.code))
            .map((c) => ({ type: "commit", id: c.id }) as Action),
        ];
  if (s.status === "mulligan")
    return [
      {
        type: "mulligan",
        ids: s.player.hand.slice(0, Math.floor(rnd() * 4)).map((c) => c.id),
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
    "necronomicon",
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
      for (const kind of ["fight", "winchester", "sledgehammer"])
        if (!canAct(s, kind, e.id, a.id))
          acts.push({ type: "act", kind, target: e.id, source: a.id });
  }
  for (const a of s.player.assets) {
    if (!canAct(s, "investigate", undefined, a.id))
      acts.push({ type: "act", kind: "investigate", source: a.id });
    for (const target of availableConnections(s))
      if (!canAct(s, "investigate", target, a.id))
        acts.push({ type: "act", kind: "investigate", target, source: a.id });
  }
  for (const type of ["damage", "horror"])
    if (!canAct(s, "charm", type))
      acts.push({ type: "act", kind: "charm", target: type });
  // Tommy Muldoon's deck: Iron Sights, Custom Grip and his Firearm action,
  // paid with a resource or with a Firearm he controls.
  for (const a of s.player.assets)
    for (const kind of [
      "ironSights",
      "customGrip",
      "psychology",
      "scroll",
      "occultRecords",
      "bast",
      "magnify",
      "firstAid",
      "beatCop",
      "policeBadge",
      "bookOfLore",
      "medicalTexts",
      "originalEncyclopedia",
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
      "esotericAtlas",
      "grimoire",
      "darkKnowledge",
      "secretsRevealed",
      "farsight",
      "petrusDraw",
      "petrusClue",
      "petrusDamage",
      "lonnie",
      "courage",
      "raven",
    ])
      if (!canAct(s, kind, a.id))
        acts.push({ type: "act", kind, target: a.id });
  if (!canAct(s, "tommy")) acts.push({ type: "act", kind: "tommy" });
  if (!canAct(s, "readNecronomicon")) acts.push({ type:"act", kind:"readNecronomicon" });
  // Marie Lambeau's deck: Called to Guinée and Shadowmeld's evasion.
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
  for (const c of s.player.hand)
    if (!canPlay(s, c.id)) acts.push({ type: "play", id: c.id });
  for (const p of party(s))
    for (const t of p.threats)
      if (!canAct(s, "removeThreat", t, p.code))
        acts.push({
          type: "act",
          kind: "removeThreat",
          target: t,
          source: p.code,
        });
  if (!s.queue.length && s.player.status === "active" && !s.player.turnEnded)
    acts.push({ type: "openWindow" });
  for (const p of party(s))
    if (p.code !== s.player.code && canSwitch(s, p.code))
      acts.push({ type: "switchInvestigator", code: p.code });
  acts.push({ type: "endTurn" });
  return acts;
}

const MAP: Record<string, string[]> = {
  [C(113)]: [C(117)],
  [C(117)]: [C(113), C(116)],
  [C(116)]: [C(117), C(118), C(119), C(120)],
  [C(118)]: [C(116)],
  [C(119)]: [C(116)],
  [C(120)]: [C(116)],
};
/** First step of a shortest route across the locations in play. */
function towards(s: GameState, from: string, to: string) {
  if (from === to) return undefined;
  const open = new Set(s.locations.filter((l) => l.active).map((l) => l.code));
  const queue: [string, string | undefined][] = [[from, undefined]];
  const seen = new Set([from]);
  while (queue.length) {
    const [at, step] = queue.shift()!;
    for (const next of MAP[at] || []) {
      if (!open.has(next) || seen.has(next)) continue;
      if (next === to) return step || next;
      seen.add(next);
      queue.push([next, step || next]);
    }
  }
  return undefined;
}

function choose(s: GameState, acts: Action[], rnd: () => number): Action {
  const any = <T>(list: T[]) => list[Math.floor(rnd() * list.length)];
  if (policy === "random") {
    // Lean away from ending the turn so that turns contain actions.
    let a = any(acts);
    if (a.type === "openWindow" && rnd() < 0.8) a = any(acts);
    if (a.type === "endTurn" && rnd() < 0.5) a = any(acts);
    return a;
  }
  if (rnd() < explore) return any(acts);
  if (s.event || (s.introduction && s.introduction !== "complete"))
    return acts[0];
  if (s.decision)
    return (
      acts.find((a) => a.type === "choose" && a.id === "advance") || any(acts)
    );
  if (s.window) return rnd() < 0.8 ? { type: "passWindow" } : any(acts);
  if (s.test) {
    if (s.test.stage !== "commit") return { type: "resolve" };
    const commits = acts.filter(
      (a) => a.type === "commit" && !s.test!.committed.includes(a.id),
    );
    return commits.length && rnd() < 0.55 ? any(commits) : { type: "reveal" };
  }
  if (s.status !== "playing") return any(acts);
  const p = s.player;
  const kind = (k: string) => (a: Action) => a.type === "act" && a.kind === k;
  const move = (target?: string) =>
    target
      ? acts.find(
          (a) =>
            a.type === "act" &&
            (a.kind === "move" || a.kind === "olivier") &&
            a.target === target,
        )
      : undefined;
  const mine = s.enemies
    .filter((e) => e.engaged && e.engagedWith === p.code)
    .map((e) => e.id);
  const blaze = acts.filter(kind("clueDamage"));
  if (blaze.length && rnd() < 0.9) return any(blaze);
  const here = s.locations.find((l) => l.code === p.location)!;
  const held = party(s)
    .filter((q) => q.status === "active")
    .reduce((n, q) => n + q.clues, 0);
  const investigate = acts.filter(
    (a) => a.type === "act" && a.kind === "investigate" && !a.target,
  );
  if (s.act === 2) {
    const step = move(towards(s, p.location, C(116)));
    if (step && rnd() < 0.85) return step;
  }
  const fights = acts.filter(
    (a) => a.type === "act" && a.kind === "fight" && mine.includes(a.target!),
  );
  if (fights.length && rnd() < 0.8) return any(fights);
  const plays = acts.filter((a) => a.type === "play");
  if (plays.length && rnd() < 0.35) return any(plays);
  if (
    s.act === 1 &&
    held < 2 * partySize(s) &&
    here.clues &&
    investigate.length
  )
    return any(investigate);
  if (s.act === 3) {
    if (held >= 3 * partySize(s)) {
      const step = move(towards(s, p.location, C(120)));
      if (step) return step;
    } else if (here.clues && investigate.length) return any(investigate);
    else {
      const goal = s.locations.find(
        (l) => l.active && l.code !== p.location && (!l.revealed || l.clues),
      );
      const step = goal && move(towards(s, p.location, goal.code));
      if (step) return step;
    }
  }
  const boss = s.enemies.find((e) => e.code === C(114));
  if (s.act === 4 && boss) {
    const step = move(towards(s, p.location, boss.location));
    if (step) return step;
    if (here.clues && investigate.length && rnd() < 0.6)
      return any(investigate);
    const attack = acts.filter(
      (a) => a.type === "act" && a.kind === "fight" && a.target === boss.id,
    );
    if (attack.length) return any(attack);
  }
  const useful = acts.filter(
    (a) =>
      !["endTurn", "openWindow", "switchInvestigator"].includes(a.type) &&
      !(
        a.type === "act" &&
        ["resign", "move", "olivier", "engage"].includes(a.kind)
      ),
  );
  if (useful.length && p.actions > 0) return any(useful);
  return acts.find((a) => a.type === "endTurn") || any(acts);
}

/** Acknowledge events, windows and the introduction without deciding anything. */
function settle(s: GameState) {
  for (let n = 0; n < 500; n++) {
    if (s.introduction && s.introduction !== "complete")
      s = reduceGame(s, { type: "continueIntroduction", page: s.introduction });
    else if (s.event)
      s = reduceGame(s, { type: "continue", eventId: s.event.id });
    else if (s.window) s = reduceGame(s, { type: "passWindow" });
    else break;
  }
  return s;
}
/** Advance the act as the end-of-round choice would, with random answers. */
function advance(s: GameState, rnd: () => number) {
  s = structuredClone(s);
  s.decision = {
    title: "Later start",
    description: "",
    choices: [
      {
        id: "go",
        label: "Advance",
        effects: [{ kind: "advanceAct", actor: s.player.code }],
      },
    ],
  };
  s = settle(reduceGame(s, { type: "choose", id: "go" }));
  for (let n = 0; s.decision && n < 20; n++) {
    const choices = s.decision.choices;
    s = settle(
      reduceGame(s, {
        type: "choose",
        id: choices[Math.floor(rnd() * choices.length)].id,
      }),
    );
  }
  return s;
}
function laterStart(s: GameState, rnd: () => number) {
  s = settle(s);
  while (s.status === "mulligan")
    s = settle(reduceGame(s, { type: "mulligan", ids: [] }));
  s = advance(s, rnd); // Act 2
  s = structuredClone(s);
  for (const p of party(s)) p.location = C(116);
  for (const e of s.enemies) {
    e.engaged = false;
    delete e.engagedWith;
  }
  s.locations.find((l) => l.code === C(116))!.revealed = true;
  s = advance(s, rnd); // Act 3
  if (startAct < 4) return s;
  s = structuredClone(s);
  for (const p of party(s)) p.location = C(120);
  const library = s.locations.find((l) => l.code === C(120))!;
  library.revealed = true;
  library.clues = (card(C(120)).clues || 0) * partySize(s);
  return advance(s, rnd); // Act 4
}

const parties = [
  ["12004"],
  ["12001"],
  ["12007"],
  ["12010"],
  ["12013"],
  ["12004", "12001"],
  ["12007", "12010"],
  ["12013", "12004"],
  ["12001", "12013"],
  ["12010", "12001"],
  ["12004", "12001", "12007"],
  ["12010", "12013", "12004"],
  ["12007", "12013", "12001"],
  ["12013", "12010", "12007"],
  // Tommy Muldoon alone, in pairs, and in the whole Guardian class team.
  ["60151"],
  ["60151", "12001"],
  ["12013", "60151"],
  ["12001", "60151", "12004"],
  ["12007", "60151", "12010"],
  // Carolyn Fern alone, in pairs, and in the whole Seeker class team.
  ["60251"],
  ["60251", "12001"],
  ["12004", "60251", "12007"],
  ["60251", "60151", "12013"],
  // André Patel alone, in pairs, and in the whole Rogue class team.
  ["60351"],
  ["60351", "12001"],
  ["12007", "60351", "12010"],
  ["60351", "60251", "60151"],
  // Marie Lambeau alone, in pairs, and in the whole Mystic class team.
  ["60451"],
  ["60451", "12001"],
  ["12010", "60451", "12013"],
  ["60451", "60351", "60251"],
  // Miguel de la Cruz alone, in pairs, and in the whole Survivor class team.
  ["60551"],
  ["60551", "12001"],
  ["12013", "60551", "12001"],
  ["60551", "60451", "60151"],
  // Nathaniel Cho alone, in pairs, and in the whole Guardian class team.
  ["60101"],
  ["60101", "12013"],
  ["12001", "60151", "60101"],
  ["60101", "60551", "60251"],
  // Harvey Walters alone, in pairs, and in the whole Seeker class team.
  ["60201"],
  ["60201", "12001"],
  ["12004", "60251", "60201"],
  ["60201", "60101", "60451"],
  // Winifred Habbamock alone, in pairs, and in the whole Rogue class team.
  ["60301"],
  ["60301", "12013"],
  ["12007", "60351", "60301"],
  ["60301", "60201", "60551"],
  // Jacqueline Fine alone, in pairs, and in the whole Mystic class team.
  ["60401"],
  ["60401", "12001"],
  ["12010", "60451", "60401"],
  ["60401", "60301", "60101"],
  // Stella Clark alone, in pairs, and in the whole Survivor class team.
  ["60501"],
  ["60501", "12004"],
  ["12013", "60551", "60501"],
  ["60501", "60401", "60201"],
];
const difficulties = ["easy", "standard", "hard", "expert"] as const;
const label = (a: Action) =>
  a.type +
  ("kind" in a ? `:${a.kind}` : "") +
  ("id" in a ? `:${a.id}` : "") +
  ("target" in a && a.target ? `>${a.target}` : "");

const findings = new Map<
  string,
  { count: number; game: number; step: number }
>();
const results: Record<string, number> = {};
const acts: Record<number, number> = {};
let steps = 0;
for (let g = first; g < first + count; g++) {
  const rnd = generator(0x9e3779b9 ^ (g * 2654435761));
  const members = parties[g % parties.length];
  let s = createGame(
    difficulties[g % 4],
    900000 + g * 31,
    members,
    campaignDecks(members, g),
  );
  if (startAct >= 3) s = laterStart(s, rnd);
  const history: Action[] = [];
  const report = (message: string) => {
    const key = message.replace(/\b(i|en)\d+\b/g, "$1#");
    const entry = findings.get(key) || {
      count: 0,
      game: g,
      step: history.length,
    };
    entry.count++;
    findings.set(key, entry);
    if (values.trace)
      console.log(
        `game ${g} step ${history.length}: ${message}\n  last: ${history.slice(-8).map(label).join(", ")}`,
      );
  };
  for (let n = 0; n < 4000; n++) {
    const legal = legalActions(s, rnd);
    if (!legal.length) {
      if (s.status !== "resolution")
        report(`no legal action while ${s.status}`);
      break;
    }
    const a = choose(s, legal, rnd);
    history.push(a);
    let next: GameState;
    try {
      next = reduceGame(s, a);
    } catch (error) {
      report(`threw: ${(error as Error).message}`);
      break;
    }
    steps++;
    // Committing, boosting and switching seats are offered without a
    // precondition here; their refusals are expected.
    if (
      next.error &&
      !["commit", "boost", "switchInvestigator"].includes(a.type)
    )
      report(`error after ${label(a).replace(/[:>].*/, "")}: ${next.error}`);
    s = next;
    for (const problem of tableProblems(s)) report(problem);
    if (n % 97 === 0) {
      const json = JSON.parse(JSON.stringify(s));
      if (!validSave(json)) report("invalid save");
      else if (JSON.stringify(decodeSave(json)) !== JSON.stringify(s))
        report("a save does not round-trip");
    }
    if (s.status === "resolution") {
      const result = s.campaign.result || "none";
      results[result] = (results[result] || 0) + 1;
      acts[s.act] = (acts[s.act] || 0) + 1;
      break;
    }
    if (n === 3999) report("game did not finish in 4000 steps");
  }
}
console.log(
  JSON.stringify(
    { policy, startAct, games: count, steps, results, endedInAct: acts },
    null,
    1,
  ),
);
for (const [message, f] of [...findings].sort(
  (a, b) => b[1].count - a[1].count,
))
  console.log(
    `${String(f.count).padStart(6)}  ${message}  (first: --game ${f.game}, step ${f.step})`,
  );
if (findings.size) process.exitCode = 1;
