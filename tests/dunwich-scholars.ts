import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { canAct, party, reduceGame } from "../src/game/engine";
import { decodeSave } from "../src/game/storage";
import { printedUses } from "../src/game/cards";
import type {
  Action,
  Asset,
  Difficulty,
  Effect,
  Enemy,
  GameState,
  Investigator,
} from "../src/game/types";

export const DAISY = "01002",
  ROLAND = "01001",
  RATS = "01159";
let serial = 0;
export const copy = (code: string) => ({
  id: `dunwich-fixture-${++serial}`,
  code,
});
export const cards = (n: number, code = "01093") =>
  Array.from({ length: n }, () => copy(code));
export const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
export const site = (s: GameState, code: string) =>
  s.locations.find((l) => l.code === code)!;
export function ready(
  scenarioId: string,
  team = [DAISY],
  difficulty: Difficulty = "easy",
) {
  let s = createGame(difficulty, 1023, team, {}, { scenarioId });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.deck = cards(12);
    p.discard = [];
    p.assets = [];
    p.resources = 7;
  }
  s.bag = ["0"];
  return s;
}
export function equip(
  p: Investigator,
  code: string,
  overrides: Partial<Asset> = {},
) {
  const a: Asset = {
    ...copy(code),
    damage: 0,
    horror: 0,
    uses: printedUses(code),
    exhausted: false,
    ...overrides,
  };
  p.assets.push(a);
  return a;
}
export function foe(
  s: GameState,
  code: string,
  at = s.player.location,
  overrides: Partial<Enemy> = {},
) {
  const en: Enemy = {
    ...copy(code),
    location: at,
    damage: 0,
    exhausted: false,
    engaged: false,
    ...overrides,
  };
  s.enemies.push(en);
  return en;
}
export function save(s: GameState) {
  const saved = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(
    saved,
    `Save rejected at ${s.decision?.title || s.test?.title || s.status} (act ${s.act}, agenda ${s.agenda})`,
  );
  return saved;
}
export function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `Missing ${id} at ${s.decision?.title} · ${s.decision?.choices.map((c) => c.id)}`,
  );
  return step(save(s), { type: "choose", id });
}
export function effects(s: GameState, ...effects: Effect[]) {
  const t = structuredClone(s);
  t.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Go", effects }],
  };
  return step(t, { type: "choose", id: "go" });
}
export const doom = (s: GameState, amount: number) =>
  effects(s, { kind: "doom", amount });
export function act(
  s: GameState,
  kind: string,
  target?: string,
  source?: string,
) {
  assert.equal(
    canAct(s, kind, target, source),
    null,
    `Unavailable ${kind} · ${s.decision?.title || s.error || canAct(s, kind, target, source)}`,
  );
  return step(s, { type: "act", kind, target, source });
}
export function finish(s: GameState) {
  assert.equal(s.test?.stage, "commit", s.decision?.title || "Commit");
  s = step(save(s), { type: "reveal" });
  assert.equal(s.test?.stage, "revealed", s.decision?.title || "Revealed");
  return step(save(s), { type: "resolve" });
}
export function windowStep(s: GameState, a: Action) {
  s = reduceGame(s, a);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}
export function drain(s: GameState, limit = 20) {
  while (s.decision && --limit > 0) s = choose(s, s.decision.choices[0].id);
  assert.ok(limit > 0);
  return s;
}
export const reveal = (code: string, actor?: string): Effect => ({
  kind: "revelation",
  code,
  actor,
});
