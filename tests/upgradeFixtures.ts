import assert from "node:assert/strict";
import { createGame, reduceGame } from "./helpers";
import { party } from "../src/game/engine";
import { printedUses } from "../src/game/cards";
import { code as C } from "../src/game/data";
import type { Asset, Effect, Enemy, GameState } from "../src/game/types";

// Use real turns with a deterministic draw pile, explicit counter values and
// a small token bag. No mutation of the shared card registry or starter lists.
export function ready(codes: string[], bag = ["0"]) {
  let s = createGame("easy", 2712, codes);
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.discard = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 8 }, (_, i) => ({
      id: `draw-${p.code}-${i}`,
      code: C(89),
    }));
  }
  s.locations.find((l) => l.code === s.player.location)!.clues = 6;
  s.bag = bag;
  return s;
}
const id = (s: GameState) => `fixture-${s.nextId++}`;
export function give(s: GameState, code: string, p = s.player) {
  const c = { id: id(s), code };
  p.hand.push(c);
  return c;
}
export function equip(
  s: GameState,
  code: string,
  extra: Partial<Asset> = {},
  p = s.player,
) {
  const a: Asset = {
    id: id(s),
    code,
    exhausted: false,
    uses: printedUses(code),
    damage: 0,
    horror: 0,
    ...extra,
  };
  p.assets.push(a);
  return a;
}
export function enemy(s: GameState, code = C(122), extra: Partial<Enemy> = {}) {
  const e: Enemy = {
    id: id(s),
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
export function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Rules fixture",
    description: "",
    choices: [{ id: "go", label: "Go", effects }],
  };
  return choose(s, "go");
}
export function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((x) => x.id === id),
    `Missing ${id} in ${JSON.stringify(s.decision)}`,
  );
  return reduceGame(s, { type: "choose", id });
}
export function settle(s: GameState) {
  for (let n = 0; n < 35 && s.decision; n++)
    s = choose(s, s.decision.choices[0].id);
  assert.ok(!s.decision, "decision loop");
  return s;
}
export const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
export const begin = (
  s: GameState,
  kind: string,
  source?: string,
  target?: string,
) => reduceGame(s, { type: "act", kind, source, target });
export const play = (s: GameState, code: string) =>
  reduceGame(s, { type: "play", id: give(s, code).id });
export const reveal = (s: GameState) => reduceGame(s, { type: "reveal" });
export const finish = (s: GameState) =>
  settle(reduceGame(s, { type: "resolve" }));
