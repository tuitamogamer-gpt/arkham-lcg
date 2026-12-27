import type { GameState } from "./types";

/** The agenda check, event history and tabletop use the same tokens. */
export const enemyDoom = (s: GameState) =>
  s.enemies.reduce((n, enemy) => n + (enemy.doom || 0), 0);
export const locationDoom = (s: GameState) =>
  s.locations.reduce((n, l) => n + ((l.active && l.doom) || 0), 0);

export const totalDoom = (s: GameState) =>
  s.doom +
  enemyDoom(s) +
  locationDoom(s) +
  [s.player, ...s.companions]
    .filter((p) => p.status === "active")
    .reduce(
      (n, p) =>
        n + (p.doom || 0) + p.assets.reduce((sum, a) => sum + (a.doom || 0), 0),
      0,
    );
