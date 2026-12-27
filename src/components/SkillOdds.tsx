import { CaretDown, Check, Drop, X } from "@phosphor-icons/react";
import { party, successChance, testValue, replacesDrawWithSign } from "../game/engine";
import type { GameState } from "../game/types";
import { SkillIcon, Token } from "./Common";
import "./skill-odds.css";

const tokenName = (token: string) => token.replaceAll("_", " ");

export function drawMode(s: GameState) {
  if (s.test?.autoSuccess)
    return {
      label: "Continue without a draw",
      note: "Automatic success · No token draw",
    };
  if (replacesDrawWithSign(s))
    return {
      label: "Resolve the Elder Sign",
      note: "Seal of the Elder Sign · No token draw",
    };
  if (s.test?.early)
    return {
      label: "Use revealed token",
      note: `Already revealed · ${s.test.tokens.map(tokenName).join(", ")}`,
    };
  if (s.player.flags.willToSurvive || s.player.flags.surviveTurn)
    return {
      label: "Test without a draw",
      note: "Will to Survive · No token draw",
    };
  for (const p of party(s)) {
    const token = p.assets.find((a) => a.code === "12064" && a.sealed)?.sealed;
    if (token)
      return {
        label: "Use sealed token",
        note: `Premonition · Sealed ${tokenName(token)}`,
      };
  }
  return { label: "Draw from the chaos bag" };
}

/** Show only the public multiset. There is no draw or seed lookup here.
 * A symbol can trigger a second draw or a reaction, so mark numbers only. */
function BagBreakdown({
  bag,
  value,
  difficulty,
}: {
  bag: string[];
  value: number;
  difficulty: number;
}) {
  const counts = new Map<string, number>();
  for (const token of bag) counts.set(token, (counts.get(token) ?? 0) + 1);
  return (
    <details className="test-bag">
      <summary>
        <span>View bag · {bag.length} tokens</span>
        <CaretDown size={15} aria-hidden="true" />
      </summary>
      <div>
        <ul aria-label="Tokens in the chaos bag">
          {Array.from(counts, ([token, count]) => {
            const outcome = Number.isFinite(Number(token))
              ? Math.max(0, value + Number(token)) >= difficulty
                ? "Pass"
                : "Fail"
              : undefined;
            return (
              <li
                key={token}
                data-outcome={outcome}
                aria-label={`${tokenName(token)} × ${count}${outcome ? `, ${outcome}` : ""}`}
              >
                <span aria-hidden="true">
                  <Token token={token} size={32} />
                </span>
                <span>×{count}</span>
                {outcome ? (
                  <span>
                    {outcome === "Pass" ? <Check size={13} /> : <X size={13} />}
                    {outcome}
                  </span>
                ) : (
                  <span>{tokenName(token)}</span>
                )}
              </li>
            );
          })}
        </ul>
        <p>
          A tie passes. Symbols have special effects. The auto-fail token always
          fails.
        </p>
      </div>
    </details>
  );
}

export function SkillOdds({ game }: { game: GameState }) {
  const test = game.test;
  if (!test) return null;
  const value = testValue(game);
  const committing = test.stage === "commit";
  const { note } = drawMode(game);
  const [now, one, two] = committing
    ? [0, 1, 2].map((bonus) =>
        Math.round(successChance(game, value + bonus, test.difficulty) * 100),
      )
    : [];

  return (
    <div className="skill-summary">
      <div className="test-values" data-motion-target="test-scene">
        <div>
          <SkillIcon skill={test.skill} size={23} />
          <strong>{value}</strong>
          <span>Your skill</span>
        </div>
        <span className="versus">vs.</span>
        <div>
          <Drop size={22} />
          <strong>{test.difficulty}</strong>
          <span>Difficulty</span>
        </div>
      </div>
      {committing && (
        <>
          <div className="test-chance" aria-live="polite" aria-atomic="true">
            <span className="skill-dial">
              <svg viewBox="0 0 72 72" aria-hidden="true">
                <circle cx="36" cy="36" r="32" />
                <circle
                  cx="36"
                  cy="36"
                  r="32"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 - now}
                />
              </svg>
              <strong>{now}%</strong>
            </span>
            <span>
              Chance of success<small>Before optional reactions</small>
            </span>
          </div>
          <div className="skill-comparison">
            <span>
              +1 skill <b>{one}%</b>
            </span>
            <span>
              +2 skill <b>{two}%</b>
            </span>
          </div>
          {note ? (
            <span className="skill-known">{note}</span>
          ) : (
            <BagBreakdown
              bag={game.bag}
              value={value}
              difficulty={test.difficulty}
            />
          )}
        </>
      )}
    </div>
  );
}
