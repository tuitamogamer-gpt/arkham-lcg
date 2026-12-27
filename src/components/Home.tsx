import {
  ArrowUpRight,
  BookOpenText,
  Books,
  LockKey,
  StarFour,
  FloppyDisk,
} from "@phosphor-icons/react";
import type { GameState } from "../game/types";
import { card, CARD_ART, thumbArt } from "../game/data";
import { party } from "../game/engine";
import { scenarioFor } from "../game/scenario";
import { outcomeLabel } from "../game/story";
import { readRecord } from "../game/storage";
import { Button } from "./Common";
import { CampaignCover, InvestigatorRail } from "./CampaignCover";
import "../home-refinements.css";

const phaseLabels: Record<GameState["phase"], string> = {
  investigation: "Investigation phase",
  enemy: "Enemy phase",
  upkeep: "Upkeep phase",
  mythos: "Mythos phase",
  roundEnd: "End of round",
};

function resumeContext(game: GameState): string {
  if (game.status === "resolution")
    return "Review the outcome, campaign notes, and experience your party earned.";
  if (game.introduction && game.introduction !== "complete")
    return "Continue the introduction, then prepare your investigators.";
  if (game.status === "mulligan")
    return "Choose your opening hands before the investigation begins.";
  if (game.event) return "A table event is waiting for you to continue.";
  if (game.decision) return "A decision is waiting for your party.";
  if (game.test)
    return game.test.stage === "revealed"
      ? "The chaos token has been drawn. Your skill test is ready to resolve."
      : "A skill test is in progress. Commit your cards and draw a chaos token.";
  if (game.window)
    return "A player window is open. Play an ability or continue.";
  const current = party(game).find(
    (member) => member.code === game.turnInvestigator,
  );
  if (game.phase === "investigation" && current?.status === "active")
    return `Return to ${card(current.code).name}’s turn.`;
  return `${phaseLabels[game.phase]}. Return to the table to continue.`;
}

function CurrentInvestigation({
  game,
  onResume,
  onFiles,
  onGuide,
  onSaves,
  savedCount,
}: {
  game: GameState;
  onResume: () => void;
  onFiles: () => void;
  onGuide: () => void;
  onSaves?: () => void;
  savedCount: number;
}) {
  const closed = game.status === "resolution";
  const preparing = game.status === "mulligan";
  return (
    <section className="home-session" aria-labelledby="home-session-title">
      <div className="home-session-main">
        <div className="home-session-heading">
          <span className="eyebrow">
            {game.dailyDate
              ? `Daily case · ${game.dailyDate}`
              : closed
                ? "YOUR LATEST CASE"
                : "PICK UP THE THREAD"}
          </span>
          <span className={`home-session-status ${closed ? "closed" : ""}`}>
            <span aria-hidden="true" />
            {closed
              ? "Case closed"
              : preparing
                ? "Preparing your party"
                : "In progress"}
          </span>
        </div>
        <h2 id="home-session-title">{scenarioFor(game).name}</h2>
        <p className="home-session-context">{resumeContext(game)}</p>
        <dl className="home-session-progress">
          <div>
            <dt>Round</dt>
            <dd>{game.round}</dd>
          </div>
          <div>
            <dt>Difficulty</dt>
            <dd>{game.difficulty}</dd>
          </div>
          {closed ? (
            <div>
              <dt>Experience</dt>
              <dd>{game.campaign.xp} XP</dd>
            </div>
          ) : (
            <>
              <div>
                <dt>Act</dt>
                <dd>{game.act}</dd>
              </div>
              <div>
                <dt>Agenda</dt>
                <dd>{game.agenda}</dd>
              </div>
            </>
          )}
        </dl>
        <ul className="home-session-party" aria-label="Your investigator party">
          {party(game).map((member) => (
            <li key={member.code}>
              {CARD_ART[member.code] ? <img
                src={thumbArt(CARD_ART[member.code])}
                alt=""
                width={36}
                height={44}
                loading="lazy"
              /> : <span className="investigator-initials" aria-hidden="true">{card(member.code).name.split(" ").map(x=>x[0]).join("")}</span>}
              <span>
                <strong>{card(member.code).name}</strong>
                <small>
                  {member.status === "defeated"
                    ? "Defeated"
                    : member.status === "resigned"
                      ? "Resigned"
                      : closed
                        ? "Survived"
                        : member.code === game.leadInvestigator
                          ? "Lead investigator"
                          : "Investigator"}
                </small>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="home-session-actions">
        <Button onClick={onResume} arrow>
          {closed ? "Review the outcome" : "Return to the table"}
        </Button>
        <button className="night-text-link" onClick={onFiles}>
          Investigator dossiers <ArrowUpRight size={15} aria-hidden="true" />
        </button>
        <button className="night-text-link" onClick={onGuide}>
          Field guide <BookOpenText size={16} aria-hidden="true" />
        </button>
        {onSaves && savedCount > 0 && (
          <button className="night-text-link" onClick={onSaves}>
            Saved investigations ({savedCount}){" "}
            <FloppyDisk size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}

function Record() {
  const record = readRecord();
  if (!record.length) return null;
  const scenarios = new Set(record.map(r => scenarioFor(r).code));
  const campaigns = new Set(record.map(r => scenarioFor(r).campaign));
  const people = new Set(record.flatMap(r => r.party));
  const best = Math.max(...record.map((r) => r.xp));
  return (
    <section className="night-record" aria-label="Your record">
      <div className="night-section-title">
        <div>
          <span className="eyebrow">YOUR RECORD</span>
          <h2>Closed cases</h2>
        </div>
        <span>
          {record.length} CASE{record.length === 1 ? "" : "S"} CLOSED
        </span>
      </div>
      <div className="record-stats">
        <span>
          <b>{campaigns.size}</b> campaigns played
        </span>
        <span>
          <b>{scenarios.size}</b> different scenarios
        </span>
        <span>
          <b>{people.size}</b> investigators used
        </span>
        <span>
          <b>{best}</b> best experience
        </span>
      </div>
      <ul className="record-list">
        {[...record]
          .reverse()
          .slice(0, 5)
          .map((r) => (
            <li key={r.id}>
              <strong>{r.party.map((c) => card(c).name).join(" · ")}</strong>
              <span>
                {r.dailyDate && `Daily case ${r.dailyDate} · `}
                {scenarioFor(r).name} · {r.difficulty} · {r.rounds} rounds ·{" "}
                {r.result === "saved"
                  ? "Miskatonic saved"
                  : r.result === "pursuer"
                    ? "pursuer defeated"
                    : r.result === "overrun"
                      ? "campus overrun"
                      : outcomeLabel(r.result)}{" "}
                · {r.xp} XP · {new Date(r.finishedAt).toLocaleDateString()}
              </span>
            </li>
          ))}
      </ul>
    </section>
  );
}
export function Home({
  onDaily,
  game,
  onStart,
  onChooseInvestigator,
  onResume,
  onFiles,
  onGuide,
  onScenario,
  onExpanded,
  onSaves,
  savedCount = 0,
}: {
  onDaily: () => void;
  game: GameState | null;
  onStart: () => void;
  onChooseInvestigator: (code: string) => void;
  onResume: () => void;
  onFiles: () => void;
  onGuide: () => void;
  onScenario: (n: number) => void;
  onExpanded?: () => void;
  onSaves?: () => void;
  savedCount?: number;
}) {
  return (
    <div className="night-home">
      <CampaignCover
        {...{ game, onStart, onDaily, onResume }}
        context={game ? resumeContext(game) : undefined}
      />
      <section className="night-desk">
        <InvestigatorRail onChoose={onChooseInvestigator} onFiles={onFiles} />
        {game && (
          <CurrentInvestigation
            game={game}
            onResume={onResume}
            onFiles={onFiles}
            onGuide={onGuide}
            onSaves={onSaves}
            savedCount={savedCount}
          />
        )}
        {!game && onSaves && savedCount > 0 && (
          <section className="home-saves" aria-labelledby="home-saves-title">
            <FloppyDisk size={26} aria-hidden="true" />
            <div>
              <span className="eyebrow">YOUR CASE FILES</span>
              <h2 id="home-saves-title">Pick up a saved investigation.</h2>
              <p>Your previous cases are ready to open on this device.</p>
            </div>
            <Button secondary onClick={onSaves} arrow>
              Saved investigations ({savedCount})
            </Button>
          </section>
        )}
        <div className="night-section-title">
          <div>
            <span className="eyebrow">CAMPAIGN CHAPTERS</span>
            <h2>Brethren of Ash</h2>
          </div>
          <span>ALL THREE CHAPTERS</span>
        </div>
        <div className="night-chapters">
          {[
            {
              name: "Spreading Flames",
              place: "Miskatonic University",
              copy: "Search the dormitory for clues.",
              ready: true,
            },
            {
              name: "Smoke and Mirrors",
              place: "Arkham",
              copy: "Track down the suspects across nine districts.",
              ready: true,
            },
            {
              name: "Queen of Ash",
              place: "Arkham Sewers",
              copy: "Follow the tunnels and stop the ritual.",
              ready: true,
            },
          ].map((c, i) => (
            <button
              key={c.name}
              className={`night-chapter chapter-${i + 1} ${c.ready ? "ready" : "locked"}`}
              onClick={() => onScenario(i)}
            >
              <div className="night-chapter-art" />
              <span className="chapter-index">0{i + 1}</span>
              <div>
                <span>{c.place}</span>
                <h3>{c.name}</h3>
                <p>{c.copy}</p>
              </div>
              <span className="chapter-state">
                {c.ready ? (
                  <>
                    <span className="ember-dot" /> PLAYABLE{" "}
                    <ArrowUpRight size={17} />
                  </>
                ) : (
                  <>
                    <LockKey size={13} />
                    SEALED
                  </>
                )}
              </span>
            </button>
          ))}
        </div>
        {onExpanded && (
          <section
            className="home-expansions"
            aria-labelledby="home-expansions-title"
          >
            <Books size={28} aria-hidden="true" />
            <div>
              <span className="eyebrow">BEYOND THE CORE SET</span>
              <h2 id="home-expansions-title">Expansions &amp; campaigns</h2>
              <p>
                Start a campaign, try a single scenario or browse the imported cards.
              </p>
            </div>
            <Button secondary onClick={onExpanded} arrow>
              Explore expansions
            </Button>
          </section>
        )}
        <Record />
        {game && (
          <div className="night-saved">
            <FloppyDisk size={14} />
            Current{" "}
            {game.status === "resolution"
              ? "case record"
              : "investigation"} ·{" "}
            {party(game)
              .map((p) => card(p.code).name)
              .join(" / ")}{" "}
            · Round {game.round}
          </div>
        )}
        <footer className="night-footer">
          <span>ARKHAM CHRONICLE</span>
          <span>An independent fan-made experience · Core Set 2026</span>
          <StarFour size={16} />
        </footer>
      </section>
    </div>
  );
}
