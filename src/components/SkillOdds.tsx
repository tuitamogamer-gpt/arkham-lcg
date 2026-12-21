import { party, successChance, testValue } from "../game/engine";
import type { GameState } from "../game/types";
import "./skill-odds.css";

export function drawMode(s: GameState) {
  if (s.test?.early)
    return { label: "Use revealed token", note: "Token already revealed" };
  if (s.player.flags.willToSurvive)
    return { label: "Test without a draw", note: "No token draw" };
  if (
    s.test &&
    party(s).some((p) => p.assets.some((a) => a.code === "12064" && a.sealed))
  )
    return { label: "Use sealed token", note: "Premonition · sealed token" };
  return {
    label: "Draw from the chaos bag",
    note: "Before optional reactions",
  };
}

/** Compare fixed skill values without committing a card or spending resources.
 * A card with additional effects can change the odds again once committed. */
export function SkillOdds({ game, note }: { game: GameState; note: string }) {
  if (!game.test) return null;
  const { difficulty } = game.test;
  const value = testValue(game);
  const [now, one, two] = [0, 1, 2].map((bonus) =>
    Math.round(successChance(game, value + bonus, difficulty) * 100),
  );
  return (
    <div className="test-chance" aria-live="polite" aria-atomic="true">
      <span>
        Chance of success<small>{note}</small>
      </span>
      <strong>{now}%</strong>
      <span className="skill-comparison">
        <span>
          +1 skill <b>{one}%</b>
        </span>
        <span>
          +2 skill <b>{two}%</b>
        </span>
      </span>
      <span className="skill-meter" aria-hidden="true">
        <span style={{ width: `${now}%` }} />
      </span>
    </div>
  );
}
