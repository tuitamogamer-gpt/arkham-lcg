import { deckText, deckLines } from "../game/deckText";
import {
  draftOptions,
  draftNotes,
  tableDraft,
  forPartySize,
} from "../game/tableDrafts";
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowCounterClockwise,
  ArrowClockwise,
  BookOpen,
  CaretRight,
  DownloadSimple,
  Plus,
  Minus,
  UploadSimple,
  Stack,
  MapPin,
  Hand,
  DiceFive,
  Notebook,
} from "@phosphor-icons/react";
import { catalog, productForCard } from "../game/catalog";
import { STARTER_DECKS } from "../game/data";
import { validateDeck } from "../game/decks";
import { matchesSearch } from "../game/search";
import {
  applyOpenAction,
  atSeat,
  BAG_VALUES,
  decodeOpenTable,
  deckSlots,
  getPiece,
  makeOpenTable,
  piecesIn,
  SKILLS,
  TABLE_KEY,
  TABLE_ZONES,
  testScore,
  track,
  TRACKS,
  type Library,
  type OpenAction,
  type OpenSeat,
  type OpenSetup,
  type OpenTable,
  type Piece,
  type Track,
  type Zone,
} from "../game/openTable";
import type { Card, Difficulty, Skill } from "../game/types";
import { Button, Modal, RulesText } from "./Common";
import { useCatalog } from "./useCatalog";
import "./open-table.css";

type Dispatch = (action: OpenAction) => void;
type Props = { s: OpenTable; lib: Library; act: Dispatch };
const zones = Object.keys(TABLE_ZONES) as Zone[];
const name = (c: Card) =>
  c.name +
  (c.subname ? " · " + c.subname : "") +
  (c.xp ? " (" + c.xp + ")" : "");
const byName = (a: Card, b: Card) =>
  a.name.localeCompare(b.name) || a.code.localeCompare(b.code);
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Unable to load this table.";
const tokenName = (s: string) => s.replaceAll("_", " ");
const counts = (items: string[]) =>
  new Map(deckSlots(items).map((x) => [x.code, x.quantity]));
function Action({
  children,
  click,
  disabled,
  title,
  style = "",
}: {
  children: ReactNode;
  click: () => void;
  disabled?: boolean;
  title?: string;
  style?: string;
}) {
  return (
    <button
      type="button"
      className={"ot-action " + style}
      onClick={click}
      title={title}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
function Counters({
  s,
  act,
  p,
  keys,
}: {
  s: OpenTable;
  act: Dispatch;
  p: Piece;
  keys: readonly Track[];
}) {
  return (
    <div className="ot-counters">
      {keys.map((k) => (
        <div key={k} className={"ot-counter " + k}>
          <span>{k}</span>
          <button
            type="button"
            aria-label={"Remove " + k}
            disabled={!track(p, k)}
            onClick={() => act({ kind: "count", counter: k, id: p.id, by: -1 })}
          >
            <Minus size={12} />
          </button>
          <b>{track(p, k)}</b>
          <button
            type="button"
            aria-label={"Add " + k}
            onClick={() => act({ kind: "count", counter: k, id: p.id, by: 1 })}
          >
            <Plus size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
function SearchCards({
  lib,
  choose,
  player = false,
}: {
  lib: Library;
  choose: (c: Card) => void;
  player?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [pack, setPack] = useState("");
  const [page, setPage] = useState(0);
  const options = useMemo(
    () =>
      [...lib.values()]
        .filter(
          (c) =>
            !player ||
            (c.type_code !== "investigator" &&
              ["asset", "event", "skill", "treachery", "enemy", "key"].includes(
                c.type_code,
              )),
        )
        .sort(byName),
    [lib, player],
  );
  const matches = useMemo(
    () =>
      options.filter(
        (c) =>
          (!pack || c.pack_code === pack) &&
          (!type || c.type_code === type) &&
          matchesSearch(
            [c.code, c.name, c.subname, c.traits, c.faction_code].join(" "),
            query,
          ),
      ),
    [query, pack, options, type],
  );
  return (
    <div className="ot-search">
      <div className="ot-filters">
        <label>
          Card search
          <input
            value={query}
            placeholder="Name, code, class or trait"
            onChange={(e) => {
              setPage(0);
              setQuery(e.target.value);
            }}
          />
        </label>
        <label>
          Type
          <select
            value={type}
            onChange={(e) => {
              setPage(0);
              setType(e.target.value);
            }}
          >
            <option value="">All types</option>
            {[...new Set(options.map((c) => c.type_code))].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Product
          <select
            value={pack}
            onChange={(e) => {
              setPage(0);
              setPack(e.target.value);
            }}
          >
            <option value="">All products</option>
            {catalog.products
              .filter((p) => p.cardCodes.length)
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="ot-search-results">
        {matches.slice(page * 10, page * 10 + 10).map((c) => (
          <button type="button" key={c.code} onClick={() => choose(c)}>
            <span>
              <b>{name(c)}</b>
              <small>
                {c.code} · {c.type_code} · {c.faction_code}
              </small>
            </span>
            <Plus size={16} />
          </button>
        ))}
      </div>
      <div className="ot-row">
        <Action click={() => setPage(page - 1)} disabled={!page}>
          Previous
        </Action>
        <small>
          {matches.length ? 1 + page * 10 : 0}–
          {Math.min(matches.length, page * 10 + 10)} of {matches.length}
        </small>
        <Action
          click={() => setPage(page + 1)}
          disabled={matches.length <= (page + 1) * 10}
        >
          Next
        </Action>
      </div>
    </div>
  );
}
function DeckEditor({
  lib,
  seat,
  playerCount,
  update,
  exit,
}: {
  lib: Library;
  seat: OpenSeat;
  playerCount: number;
  update: (deck: string[]) => void;
  exit: () => void;
}) {
  const [deck, setDeck] = useState([...seat.deck]),
    [text, setText] = useState(""),
    [error, setError] = useState("");
  const review = useMemo(
    () =>
      validateDeck(
        seat.code,
        deckSlots(deck),
        lib,
        draftOptions(lib, seat.code, deck, playerCount),
      ),
    [deck, seat.code, lib, playerCount],
  );
  return (
    <Modal
      wide
      title={lib.get(seat.code)!.name + " · prepare deck"}
      onClose={exit}
    >
      <div className="ot ot-editor">
        <div>
          <h3>
            {deck.length} cards · {review.countedSize} / {review.deckSize}{" "}
            counted
          </h3>
          <p>
            {review.valid
              ? "This list passes the available deck checks."
              : "Manual play allows incomplete lists and special setups. Verify deck restrictions with your guide."}
          </p>
          {draftNotes(lib, seat.code).map((note) => (
            <p key={note}>{note}</p>
          ))}
          {!!review.issues.length && (
            <details>
              <summary>{review.issues.length} deck notes</summary>
              {review.issues.slice(0, 20).map((x, i) => (
                <p key={i}>{x.message}</p>
              ))}
            </details>
          )}
          <div className="ot-deck-list">
            {deckSlots(deck).map(({ code, quantity }) => (
              <div key={code}>
                <span>
                  {quantity} × {name(lib.get(code)!)}
                </span>
                <button
                  type="button"
                  aria-label={"Remove " + lib.get(code)!.name}
                  onClick={() =>
                    setDeck(deck.filter((_, i) => i !== deck.indexOf(code)))
                  }
                >
                  <Minus />
                </button>
              </div>
            ))}
          </div>
          <details>
            <summary>Replace from card codes or deck JSON</summary>
            <Action
              click={() => {
                setText(deckLines(deck));
                setError("");
              }}
            >
              Show current list
            </Action>
            <textarea
              value={text}
              maxLength={64000}
              placeholder={"2x 01088\n01087"}
              aria-label="Deck list"
              onChange={(e) => setText(e.target.value)}
            />
            <Action
              click={() => {
                try {
                  setDeck(deckText(text, lib));
                  setError("");
                } catch (e) {
                  setError(errorText(e));
                }
              }}
            >
              Read list
            </Action>
          </details>
          {error && <p role="alert">{error}</p>}
          <div className="ot-row">
            <Action
              click={() => {
                setDeck([]);
                setError("");
              }}
            >
              Clear list
            </Action>
            {(STARTER_DECKS[seat.code] ||
              tableDraft(lib, seat.code, playerCount).length > 0) && (
              <Action
                click={() => {
                  setDeck(tableDraft(lib, seat.code, playerCount));
                  setError("");
                }}
              >
                Load example
              </Action>
            )}
            <Button arrow onClick={() => update(deck)}>
              Use this list
            </Button>
          </div>
        </div>
        <div>
          <h3>Add a card</h3>
          <SearchCards
            lib={lib}
            player
            choose={(c) => {
              if (deck.length < 160) setDeck([...deck, c.code]);
              else setError("Deck limit reached.");
            }}
          />
        </div>
      </div>
    </Modal>
  );
}

export type ManualStart = { scenario?: string; investigator?: string };
function TableSetup({
  lib,
  preset,
  previous,
  start,
  exit,
  carry,
}: {
  lib: Library;
  previous?: OpenTable;
  preset: ManualStart;
  start: (setup: OpenSetup) => void;
  exit: () => void;
  carry: boolean;
}) {
  const investigators = useMemo(
    () =>
      [...lib.values()]
        .filter((c) => c.type_code === "investigator")
        .sort(byName),
    [lib],
  );
  const scenarios = useMemo(
    () =>
      [...lib.values()].filter((c) => c.type_code === "scenario").sort(byName),
    [lib],
  );
  const sets = useMemo(() => {
    const grouped = new Map<string, Card[]>();
    for (const c of lib.values())
      if (c.encounter_code) {
        if (!grouped.has(c.encounter_code)) grouped.set(c.encounter_code, []);
        grouped.get(c.encounter_code)!.push(c);
      }
    const labels = new Map(
      (
        catalog as typeof catalog & {
          encounterSets: { code: string; name: string }[];
        }
      ).encounterSets.map((c) => [c.code, c.name]),
    );
    return [...grouped]
      .map(([key, cards]) => ({
        key,
        cards,
        label: labels.get(key) || tokenName(key),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [lib]);
  const suggestion =
    previous &&
    scenarios
      .filter(
        (c) =>
          c.code > previous.scenario &&
          productForCard(c)?.cycleCode ===
            productForCard(lib.get(previous.scenario)!)?.cycleCode,
      )
      .sort((a, b) => a.code.localeCompare(b.code))[0];
  const selected = preset.investigator || "01001";
  const opening =
    preset.scenario ||
    (selected.startsWith("barkham-") ? "barkham-022" : "03043");
  const [scenario, setScenario] = useState(
    carry ? suggestion?.code || previous?.scenario || "03043" : opening,
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    carry ? previous?.difficulty || "standard" : "standard",
  );
  const [seats, setSeats] = useState<OpenSeat[]>(
    carry && previous
      ? previous.seats
      : [{ code: selected, deck: tableDraft(lib, selected) }],
  );
  const [extra, setExtra] = useState<string[]>(
    carry || opening !== "03043" ? [] : ["striking_fear", "ancient_evils"],
  );
  const [editing, setEditing] = useState<number>();
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState(false);
  const ref = lib.get(scenario)!;
  const base = ref.encounter_code!;
  const chosen = sets.filter((x) => x.key === base || extra.includes(x.key));
  const related = chosen.flatMap((x) => x.cards);
  const count = (types: string[]) =>
    related
      .filter((c) => types.includes(c.type_code))
      .reduce((n, c) => n + (c.quantity || 1), 0);
  const addSeat = (code: string, index: number) =>
    setSeats((a) =>
      forPartySize([
        ...a.slice(0, index),
        { code, deck: tableDraft(lib, code, Math.max(a.length, index + 1)) },
        ...a.slice(index + 1),
      ]),
    );
  return (
    <div className="ot-setup">
      <div className="ot-panel">
        <span className="ot-label">01 · Case file</span>
        <h2>Choose a scenario</h2>
        <label>
          Scenario reference · {scenarios.length} cards
          <select
            value={scenario}
            onChange={(e) => {
              setScenario(e.target.value);
              setExtra([]);
              setConfirm(false);
            }}
          >
            {scenarios.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} · {c.code}
              </option>
            ))}
          </select>
        </label>
        <p>
          {productForCard(ref)?.name} · {count(["location", "enemy_location"])}{" "}
          locations · {count(["enemy", "treachery"])} encounter cards
        </p>
        <p>
          The reference supplies its own encounter set. Add the other sets
          listed in your guide. Return to scenarios often need their original
          set too.
        </p>
        <div className="ot-chips">
          {chosen.map((x) =>
            x.key === base ? (
              <span key={x.key}>{x.label}</span>
            ) : (
              <button
                type="button"
                key={x.key}
                onClick={() => setExtra(extra.filter((k) => k !== x.key))}
              >
                {x.label} ×
              </button>
            ),
          )}
        </div>
        {!carry &&
          scenario === "03043" &&
          extra.some((k) => ["striking_fear", "ancient_evils"].includes(k)) && (
            <small>
              Striking Fear and Ancient Evils are sample sets. Remove them to
              follow a different setup.
            </small>
          )}
        <details>
          <summary>Choose more encounter sets</summary>
          <input
            value={query}
            placeholder="Search by set, product or code"
            aria-label="Find an encounter set"
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="ot-sets">
            {sets
              .filter(
                (x) =>
                  x.key !== base &&
                  matchesSearch(
                    x.label +
                      " " +
                      x.key +
                      " " +
                      productForCard(x.cards[0])?.name +
                      " " +
                      x.cards[0].code,
                    query,
                  ),
              )
              .map((x) => (
                <label key={x.key}>
                  <input
                    type="checkbox"
                    checked={extra.includes(x.key)}
                    onChange={() =>
                      setExtra(
                        extra.includes(x.key)
                          ? extra.filter((k) => k !== x.key)
                          : [...extra, x.key],
                      )
                    }
                  />
                  {x.label} · {x.cards.length}
                </label>
              ))}
          </div>
        </details>
        {!carry && (
          <label>
            Starting chaos bag
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            >
              {["easy", "standard", "hard", "expert"].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        )}
        <p>
          {carry
            ? "Keep the previous bag, deck lists, notes, XP and trauma. Edit the lists for earned or lost cards."
            : "The starting bag uses the app’s difficulty values and the symbols on the reference. You can change its contents."}
        </p>
      </div>
      <div className="ot-panel">
        <span className="ot-label">02 · Party</span>
        <h2>Prepare investigators</h2>
        {seats.map((q, i) => (
          <div className="ot-seat-edit" key={q.code}>
            <label>
              Seat {i + 1}
              <select
                value={q.code}
                onChange={(e) => addSeat(e.target.value, i)}
              >
                {investigators.map((c) => (
                  <option
                    key={c.code}
                    disabled={
                      c.code !== q.code && seats.some((p) => p.code === c.code)
                    }
                    value={c.code}
                  >
                    {c.name} · {c.code}
                    {STARTER_DECKS[c.code]
                      ? " · starter"
                      : c.deck_requirements && !c.hidden && !c.miniature
                        ? " · example"
                        : " · special"}
                  </option>
                ))}
              </select>
            </label>
            <div className="ot-row">
              <Action click={() => setEditing(i)}>
                Edit deck · {q.deck.length} cards
              </Action>
              {seats.length > 1 && (
                <Action
                  click={() =>
                    setSeats(forPartySize(seats.filter((_, j) => i !== j)))
                  }
                >
                  Remove
                </Action>
              )}
            </div>
            {draftNotes(lib, q.code).map((note) => (
              <small key={note}>{note}</small>
            ))}
            {!q.deck.length && (
              <p>
                No starting list selected. Build a deck above or add cards at
                the table.
              </p>
            )}
          </div>
        ))}
        {seats.length < 3 && (
          <Action
            click={() =>
              addSeat(
                investigators.find(
                  (c) =>
                    STARTER_DECKS[c.code] &&
                    !seats.some((q) => q.code === c.code),
                )!.code,
                seats.length,
              )
            }
          >
            + Add investigator
          </Action>
        )}
        <p>
          Examples are editable lists built for this app. Review signatures,
          weaknesses and choices before dealing. Follow your guide for set-aside
          cards, locations, variant acts and special effects.
        </p>
        {confirm && (
          <p role="alert">
            This will replace the saved manual table on this device. Return to
            your current table first to download a backup.
          </p>
        )}
        <div className="ot-row">
          <Action click={exit}>Back</Action>
          <Button
            arrow
            onClick={() => {
              if (previous && !confirm) {
                setConfirm(true);
                return;
              }
              start({
                scenario,
                seats,
                sets: extra.filter((k) => k !== base),
                difficulty,
              });
            }}
          >
            {confirm ? "Replace manual save" : "Deal the table"}
          </Button>
        </div>
      </div>
      {editing !== undefined && (
        <DeckEditor
          lib={lib}
          seat={seats[editing]}
          playerCount={seats.length}
          exit={() => setEditing(undefined)}
          update={(deck) => {
            setSeats(seats.map((q, i) => (i === editing ? { ...q, deck } : q)));
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}

function ShowCard({ s, lib, p }: { s: OpenTable; lib: Library; p: Piece }) {
  const c = lib.get(p.code)!;
  const hidden = p.zone === "location" && p.back;
  const text = p.back ? c.back_text : c.text;
  const stats = hidden
    ? []
    : [
        c.cost !== undefined && c.cost !== null
          ? "Cost " + (c.cost < 0 ? "X" : c.cost)
          : "",
        c.shroud !== undefined ? "Shroud " + c.shroud : "",
        c.clues !== undefined && c.clues !== null
          ? c.clues + " clues" + (c.clues_fixed ? "" : " per investigator")
          : "",
        c.enemy_fight !== undefined ? "Fight " + c.enemy_fight : "",
        c.enemy_evade !== undefined ? "Evade " + c.enemy_evade : "",
        c.health !== undefined
          ? "Health " +
            c.health +
            (c.health_per_investigator ? " per investigator" : "")
          : "",
        c.sanity !== undefined ? "Sanity " + c.sanity : "",
        c.enemy_damage !== undefined ? c.enemy_damage + " damage" : "",
        c.enemy_horror !== undefined ? c.enemy_horror + " horror" : "",
        c.doom ? c.doom + " doom" : "",
        c.victory ? "Victory " + c.victory : "",
        ...SKILLS.map((k) =>
          c[`skill_${k}`] ? k + " " + c[`skill_${k}`] : "",
        ),
        c.skill_wild ? "wild " + c.skill_wild : "",
      ].filter(Boolean);
  return (
    <div className={"ot-folio faction-" + c.faction_code}>
      <div className="ot-row">
        <span className="ot-label">
          {c.type_code} · {p.back ? "reverse" : c.faction_code}
        </span>
        <small>
          {hidden ? "Unexplored" : p.code} · #{p.id}
        </small>
      </div>
      <h2>{p.back ? c.back_name || c.name : name(c)}</h2>
      {!p.back && c.traits && <em>{c.traits}</em>}
      {stats.length > 0 && <p className="ot-attributes">{stats.join(" · ")}</p>}
      <p>
        <RulesText
          text={
            text ||
            (p.back ? c.back_flavor : c.flavor) ||
            (hidden
              ? "Enter this location or reveal it to read its rules."
              : "")
          }
        />
      </p>
      {!p.back && c.type_code === "investigator" && (
        <div className="ot-attributes">
          {track(p, "damage")} damage · {track(p, "horror")} horror ·{" "}
          {s.turn === p.code ? "Active seat" : "Companion"}
        </div>
      )}
    </div>
  );
}
type Actions = Props & { inspect: (id: number) => void };
function PieceList({
  s,
  lib,
  act,
  inspect,
  items,
}: { items: Piece[] } & Actions) {
  return (
    <div className="ot-tiles">
      {items.map((p) => {
        const c = lib.get(p.code)!;
        const people =
          p.zone === "location"
            ? s.seats.filter((q) => atSeat(s, q.code).at === p.id)
            : [];
        const counters = Object.entries(p.counters)
          .filter(([, v]) => v)
          .map(([k, n]) => n + " " + k);
        const parent = getPiece(s, p.host || p.at);
        return (
          <button
            type="button"
            key={p.id}
            className={
              "ot-tile ot-" +
              c.type_code +
              (p.exhausted ? " ot-spent" : "") +
              (people.some((q) => q.code === s.turn) ? " ot-here" : "")
            }
            onClick={() => inspect(p.id)}
          >
            <small>
              {p.zone === "location" && p.back ? "Unexplored" : c.type_code} · #
              {p.id}
              {p.exhausted ? " · Exhausted" : ""}
            </small>
            <b>{p.back ? c.back_name || c.name : name(c)}</b>
            {p.zone === "hand" && c.cost !== undefined && (
              <span>Cost {c.cost === null || c.cost < 0 ? "X" : c.cost}</span>
            )}
            {p.zone === "location" && !p.back && (
              <span>
                Shroud {c.shroud} · {track(p, "clues")} clues
              </span>
            )}
            {p.zone === "active" && c.type_code === "enemy" && (
              <span>
                Fight {c.enemy_fight} · Evade {c.enemy_evade} · Health{" "}
                {c.health}
              </span>
            )}
            {parent && <span>↳ {lib.get(parent.code)!.name}</span>}
            {!!people.length && (
              <strong>
                {people.map((q) => lib.get(q.code)!.name).join(", ")}
              </strong>
            )}
            {p.zone !== "location" && counters.length > 0 && (
              <span>{counters.join(" · ")}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
function Section({
  title,
  items,
  empty,
  children,
  ...props
}: {
  title: string;
  items: Piece[];
  empty?: string;
  children?: ReactNode;
} & Actions) {
  return (
    <section className="ot-section">
      <div className="ot-row">
        <h3>
          {title} <small>· {items.length}</small>
        </h3>
        {children}
      </div>
      {items.length ? (
        <PieceList {...props} items={items} />
      ) : empty ? (
        <p>{empty}</p>
      ) : null}
    </section>
  );
}
function ManageCard({
  s,
  lib,
  p,
  act,
  exit,
}: Props & { p: Piece; exit: () => void }) {
  const c = lib.get(p.code)!;
  const [dest, setDest] = useState<Zone>(
    p.zone === "hand"
      ? "play"
      : p.zone === "deck"
        ? "hand"
        : p.zone === "encounter"
          ? "side"
          : p.owner
            ? "hand"
            : "active",
  );
  const [target, setTarget] = useState(p.owner || s.turn);
  const [top, setTop] = useState(true);
  const actor = atSeat(s);
  const own = p.owner === s.turn;
  const story = p.zone === "act" || p.zone === "agenda";

  const send = (a: OpenAction) => {
    act(a);
    exit();
  };
  const test = (kind: "investigate" | "fight" | "evade") => {
    const skill =
      kind === "fight" ? "combat" : kind === "evade" ? "agility" : "intellect";
    const difficulty =
      kind === "fight"
        ? c.enemy_fight
        : kind === "evade"
          ? c.enemy_evade
          : c.shroud;
    send({
      kind: "test",
      test: {
        skill,
        difficulty: difficulty || 0,
        kind,
        actor: s.turn,
        base: lib.get(s.turn)![`skill_${skill}`] || 0,
        target: p.id,
        adjustment: 0,
      },
    });
  };
  const locations = piecesIn(s, "location");
  const colocated = p.at === actor.at;
  return (
    <Modal wide title={TABLE_ZONES[p.zone] + " · card " + p.id} onClose={exit}>
      <div className="ot ot-editor">
        <div>
          <ShowCard s={s} lib={lib} p={p} />
          <div className="ot-row ot-tools">
            {(c.back_name ||
              c.back_text ||
              c.double_sided ||
              p.zone === "location") && (
              <Action click={() => act({ kind: "flip", id: p.id })}>
                {p.zone === "location" && p.back ? "Reveal" : "Flip"}
              </Action>
            )}
            <Action click={() => act({ kind: "exhaust", id: p.id })}>
              {p.exhausted ? "Ready" : "Exhaust"}
            </Action>
            {p.zone === "location" && actor.at !== p.id && (
              <Action
                style="gold"
                click={() => send({ kind: "visit", id: p.id })}
              >
                {actor.at ? "Move here · 1 action" : "Start here"}
              </Action>
            )}
            {p.zone === "location" &&
              actor.at === p.id &&
              !p.back &&
              !s.test && (
                <Action style="gold" click={() => test("investigate")}>
                  Investigate · 1 action
                </Action>
              )}
            {p.zone === "active" &&
              c.type_code === "enemy" &&
              colocated &&
              !s.test && (
                <>
                  <Action style="gold" click={() => test("fight")}>
                    Fight · 1 action
                  </Action>
                  <Action click={() => test("evade")}>Evade · 1 action</Action>
                </>
              )}
            {p.zone === "hand" &&
              own &&
              ["asset", "event"].includes(c.type_code) && (
                <Action
                  style="gold"
                  click={() => send({ kind: "play", id: p.id })}
                >
                  Play · {Math.max(0, c.cost || 0)} resources
                  {c.text?.startsWith("Fast.") ? "" : " · 1 action"}
                </Action>
              )}
            {s.test &&
              ["hand", "committed"].includes(p.zone) &&
              !s.drawn.length && (
                <Action
                  style="gold"
                  click={() => send({ kind: "commit", id: p.id })}
                >
                  {p.zone === "hand" ? "Commit to test" : "Return to hand"}
                </Action>
              )}
            {p.zone !== "investigator" && (
              <Action click={() => send({ kind: "discard", id: p.id })}>
                Discard
              </Action>
            )}
            {story && (
              <Action
                click={() =>
                  send({ kind: "advance", zone: p.zone as "act" | "agenda" })
                }
              >
                Advance {p.zone}
              </Action>
            )}
          </div>
          <p>
            Apply costs and effects shown here. Handle additional icons,
            restrictions and card text manually.
          </p>
        </div>
        <div>
          <h3>Card counters</h3>
          <Counters s={s} act={act} p={p} keys={TRACKS} />
          {p.zone !== "location" && (
            <label>
              Place at
              <select
                value={p.at || 0}
                onChange={(e) =>
                  act({
                    kind: "link",
                    id: p.id,
                    at: Number(e.target.value) || undefined,
                    host: p.host,
                  })
                }
              >
                <option value={0}>No location</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {lib.get(l.code)!.name} · #{l.id}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Attach or engage
            <select
              value={p.host || 0}
              onChange={(e) =>
                act({
                  kind: "link",
                  id: p.id,
                  at: p.at,
                  host: Number(e.target.value) || undefined,
                })
              }
            >
              <option value={0}>No attachment</option>
              {s.pieces
                .filter(
                  (q) =>
                    q.id !== p.id &&
                    [
                      "play",
                      "active",
                      "investigator",
                      "location",
                      "agenda",
                      "act",
                      "threat",
                    ].includes(q.zone),
                )
                .map((q) => (
                  <option key={q.id} value={q.id}>
                    {lib.get(q.code)!.name} · #{q.id}
                  </option>
                ))}
            </select>
          </label>
          {p.zone !== "investigator" && (
            <>
              <div className="ot-filters">
                <label>
                  Move card to
                  <select
                    value={dest}
                    onChange={(e) => setDest(e.target.value as Zone)}
                  >
                    {zones
                      .filter((z) => !["committed", "investigator"].includes(z))
                      .map((z) => (
                        <option value={z} key={z}>
                          {TABLE_ZONES[z]}
                        </option>
                      ))}
                  </select>
                </label>
                {["hand", "deck", "discard", "play", "threat"].includes(
                  dest,
                ) && (
                  <label>
                    For
                    <select
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    >
                      {s.seats.map((q) => (
                        <option key={q.code} value={q.code}>
                          {lib.get(q.code)!.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {["deck", "encounter", "future"].includes(dest) && (
                  <label>
                    Position
                    <select
                      value={Number(top)}
                      onChange={(e) => setTop(e.target.value === "1")}
                    >
                      <option value={1}>On top</option>
                      <option value={0}>On bottom</option>
                    </select>
                  </label>
                )}
              </div>
              <Action
                click={() =>
                  send({
                    kind: "move",
                    id: p.id,
                    zone: dest,
                    owner: target,
                    top,
                  })
                }
              >
                Move card
              </Action>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

function TestPanel({ s, lib, act, inspect }: Actions) {
  const [skill, setSkill] = useState<Skill>("intellect");
  const [difficulty, setDifficulty] = useState(3);
  const [apply, setApply] = useState(true);
  const score = testScore(s, lib);
  const t = s.test;
  const base = lib.get(s.turn)![`skill_${skill}`] || 0;
  return (
    <section className="ot-panel ot-test">
      {t && score ? (
        <>
          <span className="ot-label">
            {lib.get(t.actor)!.name} · {t.kind}
          </span>
          <h2>
            {t.skill} {score.total} <small>vs</small> {t.difficulty}
          </h2>
          <p>
            Base {t.base} · icons {score.icons} · tokens {score.numeric} ·
            adjustment {t.adjustment}
          </p>
          {score.symbols.length > 0 && (
            <p className="ot-warning">
              Resolve {score.symbols.map(tokenName).join(", ")} using the
              reference and adjust your total.
            </p>
          )}
          <div className="ot-row">
            <Action click={() => act({ kind: "modify", by: -1 })}>−1</Action>
            <Action click={() => act({ kind: "modify", by: 1 })}>+1</Action>
            <Action click={() => act({ kind: "cancel" })}>Cancel test</Action>
          </div>
          <div className="ot-reference">
            <RulesText
              text={
                ["hard", "expert"].includes(s.difficulty)
                  ? lib.get(s.scenario)?.back_text
                  : lib.get(s.scenario)?.text
              }
            />
          </div>
          <Section
            {...{ s, lib, act, inspect }}
            title="Committed"
            items={piecesIn(s, "committed")}
            empty="Select cards in your hand to commit icons before the draw."
          />
        </>
      ) : (
        <>
          <span className="ot-label">Manual test</span>
          <h3>Choose a skill</h3>
          <p>
            For a basic action, open your location or an enemy. Start a custom
            test here for other abilities.
          </p>
          <div className="ot-filters">
            <label>
              Skill
              <select
                value={skill}
                onChange={(e) => setSkill(e.target.value as Skill)}
              >
                {SKILLS.map((k) => (
                  <option key={k} value={k}>
                    {k} · {lib.get(s.turn)![`skill_${k}`] || 0}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Difficulty
              <input
                type="number"
                min={0}
                max={99}
                value={difficulty}
                onChange={(e) => setDifficulty(Number(e.target.value))}
              />
            </label>
            <Action
              click={() =>
                act({
                  kind: "test",
                  test: {
                    actor: s.turn,
                    kind: "skill",
                    skill,
                    difficulty,
                    base,
                    adjustment: 0,
                  },
                })
              }
            >
              Begin test
            </Action>
          </div>
        </>
      )}
      <div className="ot-row ot-tools">
        <Action style="gold" click={() => act({ kind: "chaos" })}>
          <DiceFive size={18} /> Draw token
        </Action>
        {!!s.drawn.length && (
          <Action click={() => act({ kind: "return" })}>Return tokens</Action>
        )}
        <small>{s.bag.length - s.drawn.length} in bag</small>
      </div>
      <div className="ot-tokens">
        {s.drawn.map((x, i) => (
          <b key={i}>
            <RulesText
              text={isNaN(Number(x)) && x !== "frost" ? "[" + x + "]" : x}
            />
            <small>{isNaN(Number(x)) ? tokenName(x) : ""}</small>
          </b>
        ))}
      </div>
      {s.test && score && (
        <>
          {s.test.kind !== "skill" && (
            <label className="ot-inline">
              <input
                type="checkbox"
                checked={apply}
                onChange={(e) => setApply(e.target.checked)}
              />
              {s.test.kind === "fight"
                ? "Deal 1 damage on success"
                : s.test.kind === "evade"
                  ? "Exhaust and disengage on success"
                  : "Take 1 clue on success"}
            </label>
          )}
          <div className="ot-row">
            <Action
              style={score.pass ? "gold" : ""}
              click={() => act({ kind: "result", success: true, apply })}
            >
              Success
            </Action>
            <Action
              style={!score.pass ? "gold" : ""}
              click={() =>
                act({ kind: "result", success: false, apply: false })
              }
            >
              Failure
            </Action>
          </div>
          <p>
            Confirm the result after resolving modifiers. Committed cards will
            go to their owners’ discards.
          </p>
        </>
      )}
      <details>
        <summary>Edit bag · {s.bag.length} tokens</summary>
        <div className="ot-counters">
          {BAG_VALUES.map((token) => (
            <div className="ot-counter" key={token}>
              <span>{tokenName(token)}</span>
              <button
                aria-label={"Remove " + token}
                disabled={!s.bag.includes(token) || !!s.drawn.length}
                onClick={() => act({ kind: "bag", token, by: -1 })}
              >
                −
              </button>
              <b>{s.bag.filter((t) => t === token).length}</b>
              <button
                aria-label={"Add " + token}
                disabled={!!s.drawn.length}
                onClick={() => act({ kind: "bag", token, by: 1 })}
              >
                +
              </button>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

function Scene({ s, lib, act, inspect }: Actions) {
  const props = { s, lib, act, inspect };
  const doom = s.pieces.reduce((n, q) => n + track(q, "doom"), 0);
  const decks = piecesIn(s, "encounter");
  return (
    <>
      <div className="ot-story">
        {(["agenda", "act"] as const).map((zone) => {
          const p = piecesIn(s, zone)[0];
          const c = p && lib.get(p.code);
          return (
            <section key={zone}>
              <div className="ot-row">
                <span className="ot-label">{TABLE_ZONES[zone]}</span>
                {zone === "agenda" ? (
                  <b>
                    {doom} / {c?.doom ?? "–"} doom
                  </b>
                ) : (
                  <b>
                    {s.seats.reduce(
                      (n, q) => n + track(atSeat(s, q.code), "clues"),
                      0,
                    )}{" "}
                    group clues
                  </b>
                )}
              </div>
              <h3>{c?.name || "No active card"}</h3>
              {c && (
                <p>
                  <RulesText text={p.back ? c.back_text : c.text} />
                </p>
              )}
              {c && <Action click={() => inspect(p.id)}>Inspect {zone}</Action>}
            </section>
          );
        })}
      </div>
      <Section
        {...props}
        title="Locations"
        items={piecesIn(s, "location")}
        empty="Add a location or move one here from the set-aside cards."
      />
      <Section
        {...props}
        title="Encounters"
        items={piecesIn(s, "active")}
        empty="No active encounters. Choose Draw encounter or add cards from the collection."
      >
        <Action
          disabled={!decks.length}
          click={() => act({ kind: "draw", zone: "encounter" })}
        >
          Draw encounter · {decks.length}
        </Action>
      </Section>
      <Section
        {...props}
        title="Scenario reference"
        items={piecesIn(s, "reference")}
      />
    </>
  );
}
function Piles({ s, lib, act, inspect }: Actions) {
  const [zone, setZone] = useState<Zone>("side");
  const [revealed, setRevealed] = useState("");
  const owner = zone === "deck" || zone === "discard" ? s.turn : undefined;
  const list = piecesIn(s, zone, owner);
  const hidden = zone === "encounter" || zone === "deck" || zone === "future";
  const key = zone + s.turn + list.length;
  return (
    <section className="ot-panel">
      <span className="ot-label">Physical cards</span>
      <h2>Decks &amp; other piles</h2>
      <label>
        Choose a pile
        <select
          value={zone}
          onChange={(e) => {
            setZone(e.target.value as Zone);
            setRevealed("");
          }}
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {TABLE_ZONES[z]} ·{" "}
              {
                piecesIn(
                  s,
                  z,
                  ["deck", "discard"].includes(z) ? s.turn : undefined,
                ).length
              }
            </option>
          ))}
        </select>
      </label>
      {hidden && revealed !== key && (
        <p>
          This pile is face down. Looking inside may reveal future draws or
          story cards.
        </p>
      )}
      <div className="ot-row ot-tools">
        {hidden && (
          <Action click={() => setRevealed(revealed === key ? "" : key)}>
            {revealed === key ? "Hide pile" : "Reveal pile"}
          </Action>
        )}
        {(zone === "deck" || zone === "encounter") && (
          <>
            <Action
              click={() => {
                act({ kind: "shuffle", zone });
                setRevealed("");
              }}
            >
              Shuffle
            </Action>
            <Action
              click={() => {
                act({ kind: "browse", zone });
                setRevealed("");
              }}
            >
              Shuffle in discard
            </Action>
          </>
        )}
      </div>
      {(!hidden || revealed === key) && (
        <Section
          {...{ s, lib, act, inspect }}
          title={TABLE_ZONES[zone]}
          items={list}
          empty="This pile is empty."
        />
      )}
    </section>
  );
}
function Collection({ s, lib, act }: Props) {
  const [zone, setZone] = useState<Zone>("hand");
  const [note, setNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  return (
    <section className="ot-panel">
      <span className="ot-label">
        All {lib.size.toLocaleString()} definitions
      </span>
      <h2>Add cards</h2>
      <p>
        Searching here reveals titles from the full collection. Add story cards,
        missing encounter sets or any other printing. Player cards go to the
        active seat.
      </p>
      <div className="ot-filters">
        <label>
          Destination
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value as Zone)}
          >
            {zones
              .filter((z) => !["committed", "investigator"].includes(z))
              .map((z) => (
                <option value={z} key={z}>
                  {TABLE_ZONES[z]}
                </option>
              ))}
          </select>
        </label>
        <label>
          Copies
          <input
            type="number"
            value={quantity}
            min="1"
            max="30"
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </label>
      </div>
      {note && (
        <p role="status" className="ot-added">
          {note}
        </p>
      )}
      <SearchCards
        lib={lib}
        choose={(c) => {
          act({ kind: "add", code: c.code, zone, quantity });
          setNote(`${name(c)} · ${TABLE_ZONES[zone]} × ${quantity}`);
        }}
      />
    </section>
  );
}

function Board({ s, lib, act, carry }: Props & { carry: () => void }) {
  const [selected, select] = useState<number>();
  const piece = getPiece(s, selected);
  const [view, setView] = useState("Scene");
  const mode = s.test ? "Skill test" : view;
  const inspect = (id: number) => select(id);
  const props = { s, lib, act, inspect };
  const p = atSeat(s),
    def = lib.get(p.code)!;
  const site = getPiece(s, p.at);
  const compass = site
    ? lib.get(site.code)!.name
    : "Choose your starting location";
  const deck = piecesIn(s, "deck", s.turn);
  return (
    <>
      <div className="ot-control">
        <div className="ot-row">
          <span className="ot-label">
            Round {s.round} · {s.phase}
          </span>
          <div className="ot-row">
            <Action disabled={!!s.test} click={() => act({ kind: "phase" })}>
              Next phase <CaretRight />
            </Action>
            <Action disabled={!!s.test} click={() => act({ kind: "upkeep" })}>
              Upkeep &amp; new round
            </Action>
          </div>
        </div>
        <p aria-live="polite">{s.log[0]}</p>
      </div>
      <div className="ot-layout">
        <aside className="ot-panel ot-party">
          {s.seats.length > 1 && (
            <label>
              Selected investigator
              <select
                value={s.turn}
                onChange={(e) => act({ kind: "select", owner: e.target.value })}
              >
                {s.seats.map((q) => (
                  <option value={q.code} key={q.code}>
                    {lib.get(q.code)!.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="ot-person" onClick={() => inspect(p.id)}>
            <span>{def.name}</span>
            <CaretRight size={16} />
          </button>
          <p>
            <MapPin size={15} /> {compass}
          </p>
          <div className="ot-stats">
            {SKILLS.map((k) => (
              <span key={k}>
                {k}
                <strong>{def[`skill_${k}`] || 0}</strong>
              </span>
            ))}
          </div>
          <p>
            Health {def.health || "–"} · Sanity {def.sanity || "–"}
          </p>
          <Counters
            s={s}
            act={act}
            p={p}
            keys={["actions", "resources", "clues", "damage", "horror", "XP"]}
          />
          <div className="ot-row ot-tools">
            <Action
              disabled={!deck.length}
              click={() => act({ kind: "draw", zone: "deck" })}
            >
              <Hand size={17} /> Draw card · {deck.length}
            </Action>
            <Action click={() => inspect(p.id)}>Details</Action>
          </div>
          <details className="ot-help">
            <summary>Turn guide</summary>
            <p>
              The first visit is free. Basic actions and printed card costs
              update counters. Follow your own map connections, unusual costs
              and timing instructions.
            </p>
            <p>
              Use Next phase to move the marker only. Upkeep &amp; new round
              readies the table, draws a card, grants a resource and resets
              actions for each seat. Resolve the mythos manually.
            </p>
            <p>
              Inspect the active act or agenda to flip or advance it. Advancing
              the agenda clears doom. Use the other piles to adjust variants and
              retrieve set-aside cards.
            </p>
          </details>
        </aside>
        <div className="ot-work">
          <nav className="ot-tabs" aria-label="Manual table sections">
            {(
              [
                ["Scene", MapPin],
                ["Skill test", DiceFive],
                ["Piles", Stack],
                ["Collection", BookOpen],
                ["Journal", Notebook],
              ] as const
            ).map(([label, Icon]) => (
              <button
                key={label}
                type="button"
                aria-pressed={mode === label}
                disabled={!!s.test && label !== "Skill test"}
                onClick={() => setView(label)}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>
          {mode === "Scene" && <Scene {...props} />}
          {mode === "Skill test" && <TestPanel {...props} />}
          {mode === "Piles" && <Piles {...props} />}
          {mode === "Collection" && <Collection {...props} />}
          {mode === "Journal" && (
            <section className="ot-panel">
              <span className="ot-label">Campaign record</span>
              <label>
                Notes &amp; resolutions
                <textarea
                  rows={5}
                  maxLength={12000}
                  placeholder="Record decisions, rewards and setup changes."
                  value={s.journal}
                  onChange={(e) => act({ kind: "note", text: e.target.value })}
                />
              </label>
              <p>
                Before continuing, adjust XP and trauma on each investigator and
                record any deck changes here.
              </p>
              <Action click={carry}>
                Prepare another scenario with this party
              </Action>
              <h3>Recent activity</h3>
              <ol className="ot-log">
                {s.log.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            </section>
          )}
          {(mode === "Scene" || mode === "Skill test") && (
            <>
              <Section
                {...props}
                title="Hand"
                items={piecesIn(s, "hand", s.turn)}
                empty="Draw a card or add one from the collection."
              />
              <Section
                {...props}
                title="In play"
                items={piecesIn(s, "play", s.turn)}
                empty="Cards you play will appear here."
              />
              <Section
                {...props}
                title="Threat area"
                items={piecesIn(s, "threat", s.turn)}
              />
            </>
          )}
        </div>
      </div>
      {piece && (
        <ManageCard
          key={piece.id}
          {...props}
          p={piece}
          exit={() => select(undefined)}
        />
      )}
    </>
  );
}
function TableRoom({
  lib,
  exit,
  preset,
}: {
  lib: Library;
  exit: () => void;
  preset: ManualStart;
}) {
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(TABLE_KEY);
      if (!raw) return { game: null, error: "" };
      const game = decodeOpenTable(JSON.parse(raw), lib);
      return {
        game,
        error: game
          ? ""
          : "Saved table could not be read. Your copy is unchanged.",
      };
    } catch {
      return { game: null, error: "Unable to read this device’s manual save." };
    }
  });
  const [game, setGame] = useState(initial.game),
    [error, setError] = useState(initial.error);
  const [mode, setMode] = useState<"board" | "setup" | "carry">(
    game && !preset.scenario && !preset.investigator ? "board" : "setup",
  );
  const [saved, setSaved] = useState(true);
  const [pending, setPending] = useState<OpenTable>();
  const history = useRef<{ past: OpenTable[]; future: OpenTable[] }>({
    past: [],
    future: [],
  });
  const file = useRef<HTMLInputElement>(null);
  const show = (s: OpenTable) => {
    setError("");
    setGame(s);
    try {
      localStorage.setItem(TABLE_KEY, JSON.stringify(s));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };
  const begin = (s: OpenTable) => {
    history.current = { past: [], future: [] };
    setMode("board");
    setPending(undefined);
    show(s);
  };
  const act = (a: OpenAction) => {
    if (!game) return;
    try {
      const next = applyOpenAction(game, lib, a);
      if (a.kind !== "note")
        history.current.past = [...history.current.past.slice(-34), game];
      history.current.future = [];
      show(next);
    } catch (e) {
      setError(errorText(e));
    }
  };
  const step = (way: "past" | "future") => {
    const s = history.current[way].pop();
    if (!s || !game) return;
    history.current[way === "past" ? "future" : "past"].push(game);
    show({ ...s, journal: game.journal });
  };
  const backup = () => {
    if (!game) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(game)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `manual-table-${game.scenario}-round-${game.round}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };
  const importFile = async (f: File) => {
    try {
      if (f.size > 3000000)
        throw Error("This file exceeds the 3 MB table limit.");
      const s = decodeOpenTable(JSON.parse(await f.text()), lib);
      if (!s) throw Error("Choose a valid manual table backup.");
      if (game || initial.error) setPending(s);
      else begin(s);
    } catch (e) {
      setError(errorText(e));
    }
  };
  const playing = mode === "board" && !!game;
  return (
    <section className="page-content ot ot-root">
      <div className="ot-row">
        <Action click={exit}>
          <ArrowLeft /> Campaigns
        </Action>
        <span className="ot-label">
          Manual table · {saved ? "Local save" : "Session only"}
        </span>
      </div>
      <h1>{playing ? lib.get(game.scenario)!.name : "Set the table"}</h1>
      <p className="ot-subtitle">
        You resolve special rules and campaign outcomes. This table has its own
        save, separate from scripted play.
      </p>
      <div className="ot-row ot-toolbar">
        {playing && (
          <>
            <Action
              click={() => step("past")}
              disabled={!history.current.past.length}
            >
              <ArrowCounterClockwise /> Undo
            </Action>
            <Action
              click={() => step("future")}
              disabled={!history.current.future.length}
            >
              <ArrowClockwise /> Redo
            </Action>
            <Action click={() => setMode("setup")}>New table</Action>
          </>
        )}
        {game && (
          <Action click={backup}>
            <DownloadSimple /> Download save
          </Action>
        )}
        <Action click={() => file.current?.click()}>
          <UploadSimple /> Import save
        </Action>
        <input
          type="file"
          ref={file}
          accept="application/json,.json"
          hidden
          aria-label="Import manual save"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            e.target.value = "";
            if (selected) void importFile(selected);
          }}
        />
      </div>
      {!saved && (
        <p role="alert">
          Could not save to this device. Download a copy before leaving.
        </p>
      )}
      {error && (
        <div role="alert">
          {error} <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {playing ? (
        <Board s={game} lib={lib} act={act} carry={() => setMode("carry")} />
      ) : (
        <TableSetup
          lib={lib}
          preset={preset}
          previous={game || undefined}
          carry={mode === "carry"}
          start={(setup) => {
            try {
              const prepared = makeOpenTable(
                lib,
                setup,
                Date.now(),
                mode === "carry" ? game || undefined : undefined,
              );
              if (!game && initial.error) setPending(prepared);
              else begin(prepared);
            } catch (e) {
              setError(errorText(e));
            }
          }}
          exit={() => (game ? setMode("board") : exit())}
        />
      )}
      {pending && (
        <Modal
          title="Replace manual save?"
          onClose={() => setPending(undefined)}
        >
          <p>
            Load {lib.get(pending.scenario)!.name}, round {pending.round},
            replacing this device’s manual table.
          </p>
          <Button onClick={() => begin(pending)}>Load table</Button>
        </Modal>
      )}
    </section>
  );
}
export function ManualTable({
  exit,
  initial,
}: {
  exit: () => void;
  initial: ManualStart;
}) {
  const { cards, error, retry, loading } = useCatalog();
  const lib = useMemo(() => new Map(cards.map((c) => [c.code, c])), [cards]);
  if (loading || error)
    return (
      <section className="page-content">
        <h2>Manual table</h2>
        <p>{error || "Opening the collection…"}</p>
        {error && <Button onClick={retry}>Try again</Button>}{" "}
        <Button onClick={exit} secondary>
          Back
        </Button>
      </section>
    );
  return <TableRoom lib={lib} exit={exit} preset={initial} />;
}
