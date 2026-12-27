import { useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Cards,
  Clock,
  Compass,
  FloppyDisk,
  Keyboard,
  MagnifyingGlass,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { GameSymbol } from "./Common";

const topics = [
  {
    title: "Your first turn",
    icon: Compass,
    entries: [
      [
        "Opening hand",
        "Select cards to replace once before play. Try to keep an affordable asset and a card that helps you investigate. Inspect a card by selecting its name.",
      ],
      [
        "Actions",
        "Each investigator normally gets three actions. Move, investigate, fight, evade, engage, play a card, draw a card or take a resource. You can end your turn early. Turn guide points to available moves without spending an action.",
        "action",
      ],
      [
        "Clues and shroud",
        "At a location with clues, investigate using intellect against the location’s shroud. A success usually finds one clue. Check the current act for how many clues you need, where to spend them and when you can advance.",
        "intellect",
      ],
    ],
  },
  {
    title: "Skill tests",
    icon: Cards,
    entries: [
      [
        "Commit cards",
        "Choose cards with matching skill icons. A wild icon matches any skill. Committing a card uses its icons without paying its play cost. You normally discard it after the test.",
        "wild",
      ],
      [
        "Chaos bag",
        "Compare your skill with the difficulty. If you have 4 intellect against shroud 3, a −1 still passes. Draw when you are ready. A tie succeeds unless a token or effect says otherwise.",
      ],
      [
        "Automatic failure",
        "This token fails the test regardless of your skill. The elder sign instead applies the effect printed on the investigator’s card. Check the bag for the other symbol effects.",
        "auto_fail",
      ],
      [
        "Willpower",
        "Often tested by treacheries. Look for the matching icon when deciding which cards to keep for the mythos phase.",
        "willpower",
      ],
    ],
  },
  {
    title: "Enemies and danger",
    icon: BookOpenText,
    entries: [
      [
        "Fight",
        "Test combat against the enemy’s fight value. A basic attack deals one damage on success. Weapons can raise your skill or damage. A miss against an enemy engaged with a teammate can hurt that teammate.",
        "combat",
      ],
      [
        "Evade",
        "Test agility against an engaged enemy’s evade value. A success exhausts it and breaks engagement, giving you a chance to move away.",
        "agility",
      ],
      [
        "Attacks of opportunity",
        "A ready enemy engaged with you usually attacks when you take an action other than fight, evade, parley or resign. Deal with the enemy before investigating or moving.",
      ],
      [
        "Damage and horror",
        "Damage counts against health. Horror counts against sanity. When assigning either, you may use eligible assets to absorb it. Reaching either limit defeats the investigator.",
      ],
    ],
  },
  {
    title: "Phases and timing",
    icon: Clock,
    entries: [
      [
        "Round order",
        "The first round skips mythos. Later rounds begin with doom and encounters. Investigators take their turns, hunters move and enemies attack. Upkeep readies cards, draws a card and gives each investigator a resource.",
      ],
      [
        "Act and agenda",
        "The act tracks your objective. The agenda tracks the threat. At the mythos doom check, compare total doom in play against the agenda threshold. Inspect the current cards to see what matters now.",
      ],
      [
        "Fast windows",
        "A free triggered ability costs no action. Pay its listed costs and observe its timing. Pass a Fast window to continue the interrupted step.",
        "free",
      ],
      [
        "Reactions",
        "When the stated trigger happens, choose whether to use the ability. A Forced effect must resolve.",
        "reaction",
      ],
    ],
  },
  {
    title: "Your party",
    icon: UsersThree,
    entries: [
      [
        "Choosing seats",
        "Control one to three investigators. You may switch to another ready investigator before taking your first action. Finish a turn before starting another. Each seat keeps its own hand, resources and injuries.",
      ],
      [
        "Helping a teammate",
        "At the same location, each teammate can normally commit one matching card to your test. Peril can prevent help.",
      ],
      [
        "Per investigator",
        "Multiply the printed number by the starting party size, even after an investigator leaves play.",
        "per_investigator",
      ],
    ],
  },
  {
    title: "Saving and replaying",
    icon: FloppyDisk,
    entries: [
      [
        "Autosave and undo",
        "Open Settings & saves to switch cases or export a backup. Undo can reverse a public action within your turn. Drawing a card, revealing a chaos token or learning new information clears earlier undo steps.",
      ],
      [
        "Daily case",
        "Everyone starts with the same solo investigator and shuffle on Standard. A new case arrives at midnight UTC. Resume or replay in a separate save.",
      ],
      [
        "Game tempo",
        "Detailed pauses on each event. Smart pauses for threats and major changes. Fast keeps the key decisions and story. Open Event history to review skipped steps. View table leaves an event waiting for you.",
      ],
      [
        "Campaigns and expansions",
        "Open Expansions & campaigns to start any scripted chapter. Finish a scenario to spend XP and carry your party forward. The manual table has its own save and lets you play the full collection with your campaign guide. You resolve its special rules yourself.",
      ],
    ],
  },
] as const;

const keys = [
  ["M", "Map"],
  ["A", "Actions"],
  ["H", "Hand"],
  ["T", "Nearby threats"],
  ["1–3", "Choose a seat"],
  ["1–7", "Mark opening cards, including extra cards from Studious"],
  ["Enter", "Continue an event"],
  ["Ctrl / ⌘ Z", "Undo"],
  ["?", "Field guide at the table"],
  ["F", "Fullscreen"],
];

export function FieldGuide({
  onPlay,
  hasGame,
  onExpanded,
}: {
  onPlay: () => void;
  hasGame: boolean;
  onExpanded?: () => void;
}) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = (text: string) =>
    terms.every((term) => text.toLowerCase().includes(term));
  const results = topics
    .map(({ title, icon, entries }) => ({
      title,
      icon,
      entries: entries.filter((entry) =>
        matches(title + " " + entry.join(" ")),
      ),
    }))
    .filter(({ entries }) => entries.length);
  const shortcuts = keys.filter((entry) =>
    matches("shortcuts keyboard " + entry.join(" ")),
  );
  const count =
    results.reduce((n, t) => n + t.entries.length, 0) + shortcuts.length;
  const clear = () => {
    setQuery("");
    search.current?.focus();
  };
  return (
    <div className="field-guide">
      <header>
        <div className="case-caption">
          <span />
          Arkham Chronicle
        </div>
        <h1>Field guide</h1>
        {!hasGame && (
          <p>
            Choose <strong>First game</strong> in setup for Joe Diamond on Easy
            at Smart tempo.
          </p>
        )}
        <button className="gold-action" onClick={onPlay}>
          {hasGame ? "Return to investigation" : "Set up a case"}{" "}
          <ArrowRight size={18} />
        </button>
      </header>
      <div className="guide-search" role="search">
        <MagnifyingGlass size={22} />
        <input
          ref={search}
          type="search"
          value={query}
          aria-label="Search field guide"
          placeholder="Search rules and shortcuts"
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <button aria-label="Clear guide search" onClick={clear}>
            <X size={19} />
          </button>
        )}
      </div>
      <div role="status" className="guide-results">
        {query &&
          (count
            ? `${count} ${count === 1 ? "match" : "matches"}`
            : "No matches. Try “clues”, “fight” or “undo”.")}
      </div>
      <div className="guide-index">
        {results.map(({ title, icon: Icon, entries }) => (
          <section key={title}>
            <h2>
              <Icon size={24} /> {title}
            </h2>
            {entries.map(([name, text, symbol]) => (
              <details key={name} open={!!query.trim()}>
                <summary>
                  {symbol && <GameSymbol symbol={symbol} size={19} />}
                  {name}
                </summary>
                <p>{text}</p>
              </details>
            ))}
          </section>
        ))}
      </div>
      {!!shortcuts.length && (
        <section className="guide-keys">
          <h2>
            <Keyboard size={24} /> Keyboard shortcuts
          </h2>
          <dl>
            {shortcuts.map(([key, action]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {onExpanded && (
        <footer>
          <button onClick={onExpanded}>
            Explore expansions &amp; campaigns <ArrowRight size={16} />
          </button>
          <a
            href="https://images-cdn.fantasyflightgames.com/filer_public/0e/d0/0ed09507-1705-47ed-a630-cd15885cabb0/ahc100_rulebook-web.pdf"
            target="_blank"
            rel="noreferrer"
          >
            2026 rulebook <ArrowUpRight size={15} />
          </a>
          <a
            href="https://arkhamdb.com/api/doc"
            target="_blank"
            rel="noreferrer"
          >
            ArkhamDB API <ArrowUpRight size={15} />
          </a>
          <a
            href="https://github.com/zzorba/arkhamdb-json-data"
            target="_blank"
            rel="noreferrer"
          >
            Card data repository <ArrowUpRight size={15} />
          </a>
        </footer>
      )}
    </div>
  );
}
