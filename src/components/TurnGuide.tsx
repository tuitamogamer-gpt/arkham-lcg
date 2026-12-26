import { useId, useState } from "react";
import {
  BookOpen,
  CaretDown,
  Compass,
  Crosshair,
  StarFour,
  Warning,
} from "@phosphor-icons/react";
import { turnGuide } from "../game/turnGuide";
import type { GameState } from "../game/types";
import "./turn-guide.css";

function findControl(control: string) {
  const button = document.querySelector<HTMLElement>(
    `.game-page [data-guide-target="${CSS.escape(control)}"], .game-page .guide-${CSS.escape(control)}`,
  );
  if (!button || button.matches(":disabled")) return;
  button.dataset.guideLocated = "";
  button.addEventListener("blur", () => delete button.dataset.guideLocated, {
    once: true,
  });
  button.focus({ preventScroll: true });
  button.scrollIntoView({
    block: "center",
    inline: "nearest",
    behavior: "instant",
  });
}

export function TurnGuide({
  game,
  objective,
  target,
  source,
}: {
  game: GameState;
  objective: string;
  target: string;
  source: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const plan = turnGuide(game, target, source || undefined);
  return (
    <>
      <div className="objective-ribbon">
        <span className="objective-seal" aria-hidden="true">
          <BookOpen size={23} weight="thin" />
        </span>
        <span className="objective-copy">
          <small>
            Current objective <i>Act {game.act}</i>
          </small>
          <strong>{objective}</strong>
        </span>
        {plan ? (
          <button
            className="turn-guide-toggle"
            aria-expanded={open}
            aria-controls={id}
            title={
              plan.warnings.join(" ") || "Find useful actions on the table"
            }
            onClick={() => setOpen(!open)}
          >
            {plan.warnings.length ? (
              <Warning size={18} weight="fill" aria-label="Danger" />
            ) : (
              <Compass size={18} aria-hidden="true" />
            )}
            Turn guide
            <CaretDown size={13} aria-hidden="true" />
          </button>
        ) : (
          <StarFour
            className="objective-ornament"
            size={22}
            weight="thin"
            aria-hidden="true"
          />
        )}
      </div>
      {!!plan?.warnings.length && (
        <div className="table-warnings" role="status">
          {plan.warnings.map((warning) => (
            <p key={warning}>
              <Warning size={17} weight="fill" aria-hidden="true" />
              {warning}
            </p>
          ))}
        </div>
      )}
      {plan && (
        <section
          id={id}
          className="turn-guide"
          aria-label="Turn guide"
          hidden={!open}
        >
          <div className="turn-guide-heading">
            <strong>{plan.progress}</strong>
            <span>Choose a hint to highlight its control</span>
          </div>
          <div className="turn-guide-options">
            {plan.hints.map(({ control, title, reason }) => (
              <button key={control} onClick={() => findControl(control)}>
                <Crosshair size={18} aria-hidden="true" />
                <span>
                  <strong>{title}</strong>
                  {reason}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
