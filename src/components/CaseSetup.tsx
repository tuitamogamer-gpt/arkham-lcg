import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  CheckCircle,
  Cards,
  CaretDown,
  SlidersHorizontal,
  DiceFive,
  Eye,
  GraduationCap,
  X,
} from "@phosphor-icons/react";
import {
  card,
  CARD_ART,
  CORE_INVESTIGATORS,
  ORIGINAL_INVESTIGATORS,
  DUNWICH_INVESTIGATORS,
  PLAYABLE_INVESTIGATORS,
  STARTER_DECKS,
} from "../game/data";
import { exportSave, readRecord } from "../game/storage";
import {
  COLLECTOR,
  collectorDecks,
  collectorUnlocked,
  type CollectorPicks,
} from "../game/collector";
import { CARCOSA_INVESTIGATORS } from "../game/carcosaDecks";
import { DeckSwaps } from "./DeckSwaps";
import { CollectorSetup } from "./CollectorSetup";
import { randomWeaknessDecks } from "../game/progression";
import { scenarioFor, chapterNumeral } from "../game/scenario";
import type { Difficulty, GameState } from "../game/types";
import type { Tempo } from "../game/presentation";
import { Button, Modal, SkillStats } from "./Common";
import { ClassTeamPicker } from "./ClassTeamPicker";
import { ChaosBagPreview } from "./ChaosBagPreview";
import { InvestigatorLibrary } from "./InvestigatorLibrary";

function PartyDecks({
  investigators,
  picks,
  custom,
}: {
  investigators: string[];
  picks: CollectorPicks;
  custom: Record<string, string[]>;
}) {
  const sources = investigators.map((code) =>
    card(code).pack_code === "core_2026"
      ? "Included in the 2026 core set"
      : card(code).pack_code === "ptc"
        ? "Carcosa · browser starter list"
        : card(code).pack_code === "dwl"
          ? "Dunwich · browser starter list"
          : card(code).pack_code === "core"
            ? "Original Core · browser starter list"
            : "Investigator deck · sold separately",
  );
  const sharedSource = sources.every((source) => source === sources[0]);
  return (
    <details className="party-decks library-product-copy">
      <summary>
        <Cards size={18} />
        <span>
          {investigators.length === 1
            ? "Starter deck"
            : "Compare starter decks"}
          {sharedSource && <small>{sources[0]}</small>}
        </span>
        <CaretDown size={14} />
      </summary>
      {investigators.map((code, index) => {
        const investigator = card(code);
        const extra = picks[code] ? [...picks[code], COLLECTOR] : [];
        const deck = [...(custom[code] || STARTER_DECKS[code]), ...extra].map(
          card,
        );
        const count = (type: string) =>
          deck.filter((c) =>
            c.subtype_code ? type === "weakness" : c.type_code === type,
          ).length;
        return (
          <div key={code}>
            <strong>{investigator.name}</strong>
            <span>
              {deck.length} cards{extra.length ? " · Collector" : ""}
            </span>
            <p>
              {count("asset")} assets · {count("event")} events ·{" "}
              {count("skill")} skills · {count("weakness")} weaknesses
            </p>
            {!sharedSource && <small>{sources[index]}</small>}
          </div>
        );
      })}
    </details>
  );
}

export function CaseSetup({
  scenarioId,
  game,
  selectedInvestigators,
  setSelectedInvestigators,
  difficulty,
  setDifficulty,
  tempo,
  setTempo,
  saveFailed,
  inspect,
  start,
  onClose,
}: {
  scenarioId?: string;
  game: GameState | null;
  selectedInvestigators: string[];
  setSelectedInvestigators: Dispatch<SetStateAction<string[]>>;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  tempo: Tempo;
  setTempo: (t: Tempo) => void;
  saveFailed: boolean;
  inspect: (code: string) => void;
  start: (decks?: Record<string, string[]>) => void;
  onClose: () => void;
}) {
  const partyPanel = useRef<HTMLDivElement>(null);
  const optionsPanel = useRef<HTMLElement>(null);
  const jumpTo = (panel: HTMLElement | null) => {
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const [showBag, setShowBag] = useState(false);
  const [randomWeakness, setRandomWeakness] = useState(false);
  const [reward] = useState(() => collectorUnlocked(readRecord()));
  const [picks, setPicks] = useState<CollectorPicks>({});
  const [modified, setModified] = useState<Record<string, string[]>>({});
  const custom = Object.fromEntries(
    selectedInvestigators
      .filter((id) => modified[id] && !picks[id])
      .map((id) => [id, modified[id]]),
  );
  function setupDecks() {
    const base = randomWeakness
      ? randomWeaknessDecks(selectedInvestigators, Math.random, custom)
      : custom;
    return collectorDecks(selectedInvestigators, picks, base);
  }
  const beginner = () => {
    setRandomWeakness(false);
    setPicks({});
    setModified({});
    setSelectedInvestigators(["12004"]);
    setDifficulty("easy");
    setTempo("smart");
  };
  const randomParty = () => {
    const options = PLAYABLE_INVESTIGATORS.filter(
      (code) => !selectedInvestigators.includes(code),
    );
    setSelectedInvestigators(
      selectedInvestigators.map(
        () => options.splice(Math.floor(Math.random() * options.length), 1)[0],
      ),
    );
  };
  return (
    <Modal title="Begin your investigation" onClose={onClose} wide>
      <div className="setup-modal">
        <header className="briefing-header">
          <div className="case-caption">
            {scenarioFor({ scenarioId }).campaign} <i /> Chapter{" "}
            {chapterNumeral({ scenarioId })}
          </div>
          <h2>{scenarioFor({ scenarioId }).name}</h2>
        </header>
        <div className="briefing-body">
          <div className="setup-content" tabIndex={-1} ref={partyPanel}>
            <div className="party-setup-heading">
              <h3>Choose your investigators</h3>
              <span aria-live="polite">
                {selectedInvestigators.length} / 3 selected
              </span>
            </div>
            <p className="party-setup-help">
              {selectedInvestigators.length === 3
                ? "Party full. Remove a member to make room or choose Solo to start over."
                : "Choose Solo for one investigator, or select portraits to build a team."}
            </p>
            <ClassTeamPicker
              party={selectedInvestigators}
              onChoose={setSelectedInvestigators}
            />
            <InvestigatorLibrary
              compact
              selectedInvestigators={selectedInvestigators}
              maxSelected={3}
              inspect={inspect}
              onChooseSolo={(code) => setSelectedInvestigators([code])}
              onToggleInvestigator={(code) =>
                setSelectedInvestigators((current) =>
                  current.includes(code)
                    ? current.length > 1
                      ? current.filter((c) => c !== code)
                      : current
                    : current.length < 3
                      ? [...current, code]
                      : current,
                )
              }
            />
          </div>
          <aside className="case-options" ref={optionsPanel} tabIndex={-1}>
            <div className="case-picks">
              <button
                onClick={beginner}
                title="Joe Diamond · Easy · Smart tempo"
              >
                <GraduationCap size={18} />
                First game
              </button>
              <button
                onClick={randomParty}
                title="Draw a new party of the same size"
              >
                <DiceFive size={18} />
                Random party
              </button>
            </div>
            <div
              className="party-summary"
              aria-label="Selected party"
              aria-live="polite"
            >
              {selectedInvestigators.map((code, i) => {
                const c = card(code);
                return (
                  <div className="party-member" key={code}>
                    <button
                      className="member-identity"
                      onClick={() => inspect(code)}
                      aria-label={`Read ${c.name} investigator card`}
                    >
                      <span className="member-photo">
                        {CARD_ART[code] ? (
                          <img alt="" src={CARD_ART[code]} />
                        ) : (
                          <span
                            className="investigator-initials"
                            aria-hidden="true"
                          >
                            {c.name
                              .split(" ")
                              .map((x) => x[0])
                              .join("")}
                          </span>
                        )}
                      </span>
                      <span>
                        <small>
                          {i === 0 ? "Lead · " : ""}
                          {c.faction_code}
                        </small>
                        <strong>{c.name}</strong>
                      </span>
                    </button>
                    <SkillStats
                      values={[
                        c.skill_willpower!,
                        c.skill_intellect!,
                        c.skill_combat!,
                        c.skill_agility!,
                      ]}
                    />
                    {selectedInvestigators.length > 1 && (
                      <button
                        className="member-remove"
                        aria-label={`Remove ${c.name}`}
                        onClick={() =>
                          setSelectedInvestigators((list) =>
                            list.filter((id) => id !== code),
                          )
                        }
                      >
                        <X />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {selectedInvestigators.length > 1 && (
              <label className="lead-picker">
                Lead investigator{" "}
                <select
                  aria-label="Lead investigator"
                  value={selectedInvestigators[0]}
                  onChange={(e) =>
                    setSelectedInvestigators((list) => [
                      e.target.value,
                      ...list.filter((c) => c !== e.target.value),
                    ])
                  }
                >
                  {selectedInvestigators.map((c) => (
                    <option value={c} key={c}>
                      {card(c).name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <PartyDecks
              investigators={selectedInvestigators}
              picks={picks}
              custom={custom}
            />
            {selectedInvestigators.map((id) =>
              picks[id] ? (
                <p key={id}>
                  Collector uses {card(id).name}’s starting list. Turn it off to
                  edit the level 0 cards.
                </p>
              ) : (
                <DeckSwaps
                  key={id}
                  id={id}
                  inspect={inspect}
                  deck={custom[id] || STARTER_DECKS[id]}
                  onList={(next) => setModified((d) => ({ ...d, [id]: next }))}
                  onSwap={(_out, _add, next) =>
                    setModified((d) => ({ ...d, [id]: next }))
                  }
                />
              ),
            )}
            {reward && (
              <CollectorSetup
                investigators={selectedInvestigators}
                picks={picks}
                onChange={setPicks}
                inspect={inspect}
              />
            )}
            {selectedInvestigators.some(
              (code) =>
                CORE_INVESTIGATORS.includes(code) ||
                ORIGINAL_INVESTIGATORS.includes(code) ||
                DUNWICH_INVESTIGATORS.includes(code) ||
                CARCOSA_INVESTIGATORS.includes(code),
            ) && (
              <label className="core-weakness-option">
                <input
                  type="checkbox"
                  checked={randomWeakness}
                  onChange={(event) => setRandomWeakness(event.target.checked)}
                />
                Random basic weakness for each Core, Dunwich or Carcosa
                investigator
              </label>
            )}
            <div className="difficulty-label" id="difficulty-label">
              Difficulty
            </div>
            <div
              className="difficulty-options"
              role="group"
              aria-labelledby="difficulty-label"
            >
              {(["easy", "standard", "hard", "expert"] as Difficulty[]).map(
                (d) => (
                  <button
                    key={d}
                    className={d === difficulty ? "selected" : ""}
                    aria-pressed={d === difficulty}
                    onClick={() => setDifficulty(d)}
                  >
                    {d}
                  </button>
                ),
              )}
            </div>
            <p className="difficulty-description">
              {
                {
                  easy: "More forgiving tokens for a first game.",
                  standard: "The standard chaos bag and scenario rules.",
                  hard: "Tougher token effects and steeper penalties.",
                  expert: "The harshest bag. Plan for failed tests.",
                }[difficulty]
              }
            </p>
            <div className="difficulty-label" id="tempo-label">
              Game tempo
            </div>
            <div
              className="difficulty-options tempo-options"
              role="group"
              aria-labelledby="tempo-label"
            >
              {(["detailed", "smart", "fast"] as Tempo[]).map((t) => (
                <button
                  key={t}
                  className={t === tempo ? "selected" : ""}
                  aria-pressed={t === tempo}
                  onClick={() => setTempo(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="difficulty-description">
              {
                {
                  detailed:
                    "Pause on every event. Best while learning the rules.",
                  smart: "Pause for threats and major events. Log the rest.",
                  fast: "Pause for story, attacks, encounters and defeat.",
                }[tempo]
              }
            </p>

            <button className="peek-bag" onClick={() => setShowBag(true)}>
              <Eye size={18} />
              Preview the chaos bag
            </button>
            {game && (
              <p className="replace-note">
                {saveFailed
                  ? "Save your latest changes before starting another investigation. You can also export a backup."
                  : "Your current investigation stays in its own slot and can be reopened from Settings & saves."}{" "}
                <button onClick={() => exportSave(game)}>
                  Export current save
                </button>
              </p>
            )}
          </aside>
        </div>
        <footer className="setup-confirm">
          <div className="quick-setup-nav">
            <button onClick={() => jumpTo(partyPanel.current)}>
              Party · {selectedInvestigators.length} / 3
            </button>
            <button onClick={() => jumpTo(optionsPanel.current)}>
              <SlidersHorizontal size={16} /> {difficulty} · {tempo}
            </button>
          </div>
          <span>
            <CheckCircle size={18} /> {selectedInvestigators.length}{" "}
            investigator{selectedInvestigators.length === 1 ? "" : "s"} ·{" "}
            {difficulty} · {tempo} <span> · Local autosave</span>
          </span>
          <Button onClick={() => start(setupDecks())} arrow>
            {scenarioFor({ scenarioId }).code === "12105"
              ? "Enter Miskatonic University"
              : `Begin ${scenarioFor({ scenarioId }).name}`}
          </Button>
        </footer>
      </div>
      {showBag && (
        <Modal title="Chaos bag preview" wide onClose={() => setShowBag(false)}>
          <ChaosBagPreview
            scenarioId={scenarioId}
            difficulty={difficulty}
            investigators={selectedInvestigators}
          />
        </Modal>
      )}
    </Modal>
  );
}
