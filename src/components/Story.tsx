import { useEffect, useRef } from "react";
import { ArrowRight, Check, MapPin, Key } from "@phosphor-icons/react";
import {
  INTRODUCTION,
  PURSUER_RESOLUTION,
  scenarioResolution,
} from "../game/story";
import type { GameState } from "../game/types";
import { Button } from "./Common";
import { AmbientScene } from "./AmbientScene";

export function Introduction({
  page,
  onContinue,
  replay = false,
}: {
  page: "campaign" | "scenario";
  onContinue: () => void;
  replay?: boolean;
}) {
  const passage = INTRODUCTION[page === "campaign" ? 0 : 1];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = heading.current;
    node?.focus({ preventScroll: true });
    if (replay) node?.closest(".modal")?.scrollTo(0, 0);
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [page, replay]);
  return (
    <section
      className={`campaign-story intro-${page}`}
      aria-label="Campaign introduction"
    >
      <AmbientScene
        key={page}
        scene={page === "campaign" ? "flood" : "study"}
      />
      <article className="story-paper" key={page + "-text"}>
        <div className="case-caption">
          <span />
          {passage.chapter}
        </div>
        <h1 ref={heading} tabIndex={-1}>
          {passage.title}
        </h1>
        <div className="narrative-passage">
          <p>{passage.text}</p>
        </div>
        {page === "scenario" && (
          <p className="story-start-note">
            <Key size={21} aria-hidden="true" />
            <span>
              Prepare your opening hand, then search Your Friend’s Room for
              clues.
            </span>
          </p>
        )}
        <footer>
          <Button
            onClick={(event) => {
              if (event.detail < 2) onContinue();
            }}
            className="story-continue gold-action"
          >
            {page === "campaign"
              ? "Continue to scenario intro"
              : replay
                ? "Return to investigation"
                : "Prepare opening hands"}
            <ArrowRight size={17} />
          </Button>
        </footer>
      </article>
      <div className="story-folio">
        <MapPin size={17} aria-hidden="true" />
        <span>
          {page === "campaign" ? "Arkham, 1926" : "Miskatonic University"}
        </span>
        <i aria-hidden="true" />
        <span aria-label={page === "campaign" ? "Page 1 of 2" : "Page 2 of 2"}>
          {page === "campaign" ? "01" : "02"} / 02
        </span>
      </div>
    </section>
  );
}

export function PursuerStory() {
  return (
    <section className="resolution-passage" aria-label="Resolution 1">
      <div className="eyebrow">{PURSUER_RESOLUTION.chapter}</div>
      <h3>{PURSUER_RESOLUTION.title}</h3>
      <p>{PURSUER_RESOLUTION.text}</p>
    </section>
  );
}

export function ResolutionPassage({ game }: { game: GameState }) {
  const result = scenarioResolution(game);
  if (!result) return null;
  return (
    <section className="resolution-passage" aria-label={result.chapter}>
      <div className="eyebrow">
        {result.pursued ? `Resolution 1 → ${result.number}` : result.chapter}
      </div>
      <h1>{result.title}</h1>
      <p className="narrative-passage">{result.text}</p>
      <p className="resolution-reason">
        <Check size={17} />
        {result.reason}
      </p>
      <div className="resolution-consequences">
        <span>
          Victory experience + {result.bonusXp} bonus XP per investigator,
          before personal penalties.
        </span>
        <span>
          Each investigator suffers 1 {result.trauma} trauma from this outcome.
          Prior trauma is retained.
        </span>
      </div>
    </section>
  );
}
