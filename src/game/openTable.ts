import type { Card, Difficulty, Skill } from "./types";
import { BAGS } from "./data";
import { prepareDeck } from "./decks";
import { draftOptions } from "./tableDrafts";

/**
 * A separate, physical table for resolving cards from the complete local
 * collection. The browser rules reducer never receives these pieces. Always
 * read the selected printing directly, even if another printing has a script.
 */
export type Library = ReadonlyMap<string, Card>;
export const TABLE_KEY = "chronicle.open-table.v1";
export const TABLE_ZONES = {
  investigator: "Investigator",
  deck: "Player deck",
  hand: "Hand",
  play: "In play",
  threat: "Threat area",
  discard: "Player discard",
  location: "Map",
  active: "Current encounter",
  encounter: "Encounter deck",
  past: "Encounter discard",
  act: "Act",
  agenda: "Agenda",
  future: "Story deck",
  reference: "Reference",
  side: "Set aside",
  victory: "Victory display",
  removed: "Removed",
  committed: "Committed",
} as const;
export type Zone = keyof typeof TABLE_ZONES;
export const TRACKS = [
  "resources",
  "clues",
  "damage",
  "horror",
  "doom",
  "actions",
  "uses",
  "progress",
  "secrets",
  "keys",
  "XP",
  "physical",
  "mental",
] as const;
export type Track = (typeof TRACKS)[number];
export const SKILLS: Skill[] = ["willpower", "intellect", "combat", "agility"];
export const PHASES = ["Investigation", "Enemy", "Upkeep", "Mythos"] as const;
export const SYMBOLS = [
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "elder_sign",
  "auto_fail",
  "bless",
  "curse",
  "frost",
];
export const BAG_VALUES = [
  "+2",
  "+1",
  "0",
  "-1",
  "-2",
  "-3",
  "-4",
  "-5",
  "-6",
  "-7",
  "-8",
  ...SYMBOLS,
];
const PERSONAL: Zone[] = [
  "deck",
  "hand",
  "play",
  "discard",
  "threat",
  "investigator",
];
export interface Piece {
  id: number;
  code: string;
  zone: Zone;
  owner?: string;
  at?: number;
  host?: number;
  back?: boolean;
  exhausted?: boolean;
  counters: Partial<Record<Track, number>>;
}
export interface OpenTest {
  skill: Skill;
  kind: "investigate" | "fight" | "evade" | "skill";
  difficulty: number;
  base: number;
  target?: number;
  adjustment: number;
  actor: string;
}
export interface OpenSeat {
  code: string;
  deck: string[];
}
export interface OpenSetup {
  scenario: string;
  sets: string[];
  seats: OpenSeat[];
  difficulty: Difficulty;
}
export interface OpenTable extends OpenSetup {
  version: 1;
  seed: number;
  serial: number;
  round: number;
  phase: (typeof PHASES)[number];
  turn: string;
  pieces: Piece[];
  bag: string[];
  drawn: string[];
  test?: OpenTest;
  journal: string;
  log: string[];
}
export type OpenAction =
  | { kind: "select"; owner: string }
  | { kind: "count"; id: number; counter: Track; by: number }
  | { kind: "add"; code: string; zone: Zone; owner?: string; quantity?: number }
  | { kind: "move"; id: number; zone: Zone; owner?: string; top?: boolean }
  | { kind: "link"; id: number; at?: number; host?: number }
  | {
      kind: "flip" | "exhaust" | "play" | "visit" | "commit" | "discard";
      id: number;
    }
  | { kind: "draw" | "shuffle" | "browse"; zone: "encounter" | "deck" }
  | { kind: "advance"; zone: "act" | "agenda"; id?: number }
  | { kind: "phase" | "upkeep" | "chaos" | "return" | "cancel" }
  | { kind: "bag"; token: string; by: number }
  | { kind: "test"; test: OpenTest }
  | { kind: "modify"; by: number }
  | { kind: "result"; success: boolean; apply: boolean }
  | { kind: "note"; text: string }
  | { kind: "record"; text: string };
export const deckSlots = (deck: string[]) =>
  [...new Set(deck)].map((code) => ({
    code,
    quantity: deck.filter((c) => c === code).length,
  }));
const has = (x: object, key: string) =>
  Object.prototype.hasOwnProperty.call(x, key);
const integer = (n: unknown, min = 0, max = 9999): n is number =>
  Number.isSafeInteger(n) && Number(n) >= min && Number(n) <= max;
function requireRule(condition: unknown, text: string): asserts condition {
  if (!condition) throw Error(text);
}
export const piecesIn = (s: OpenTable, zone: Zone, owner?: string) =>
  s.pieces.filter((p) => p.zone === zone && (!owner || owner === p.owner));
export const atSeat = (s: OpenTable, code = s.turn) =>
  piecesIn(s, "investigator", code)[0];
export function getPiece(s: OpenTable, id?: number) {
  return s.pieces.find((p) => p.id === id);
}
export function track(p: Piece, c: Track) {
  return p.counters[c] || 0;
}
function change(p: Piece, c: Track, delta: number) {
  const n = track(p, c) + delta;
  requireRule(integer(n), "That counter would go outside the table range.");
  p.counters[c] = n;
}
function record(s: OpenTable, text: string) {
  s.log = [text.slice(0, 400), ...s.log].slice(0, 100);
}
function roll(s: OpenTable, n: number) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((s.seed / 4294967296) * n);
}
function shuffle<T>(s: OpenTable, items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = roll(s, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function reorder(s: OpenTable, zone: Zone, owner?: string) {
  const changed = shuffle(s, piecesIn(s, zone, owner));
  s.pieces = [
    ...s.pieces.filter(
      (p) => p.zone !== zone || (!!owner && p.owner !== owner),
    ),
    ...changed,
  ];
}
function add(
  s: OpenTable,
  lib: Library,
  code: string,
  zone: Zone,
  owner?: string,
) {
  if (code === "01000") {
    const pool = [...lib.values()]
      .filter(
        (c) =>
          c.subtype_code === "basicweakness" &&
          c.code !== "01000" &&
          !c.encounter_code,
      )
      .flatMap((c) => Array<string>(c.quantity || 1).fill(c.code));
    requireRule(pool.length, "No basic weaknesses in this collection.");
    code = pool[roll(s, pool.length)];
  }
  const c = lib.get(code);
  requireRule(
    c && s.pieces.length < 4000 && s.serial < 100000,
    "Unknown card or table limit reached.",
  );
  const p: Piece = { id: s.serial++, code, zone, owner, counters: {} };
  if (zone === "location") p.back = true;
  if (zone === "play")
    p.counters.uses = Number(c.text?.match(/Uses \((\d+)/)?.[1] || 0);
  s.pieces.push(p);
  return p;
}
function relocate(
  s: OpenTable,
  p: Piece,
  zone: Zone,
  owner?: string,
  top = false,
) {
  requireRule(
    zone !== "investigator" && p.zone !== "investigator",
    "Investigator cards stay in their seats.",
  );
  p.zone = zone;
  if (PERSONAL.includes(zone)) p.owner = owner || p.owner || s.turn;
  else if (!["committed", "victory", "side", "removed"].includes(zone))
    delete p.owner;
  delete p.host;
  if (zone !== "active" && zone !== "threat") delete p.at;
  for (const q of s.pieces) {
    if (
      q.host === p.id &&
      ["deck", "discard", "past", "encounter", "removed"].includes(zone)
    )
      delete q.host;
    if (q.at === p.id && zone !== "location") delete q.at;
  }
  if (
    ["deck", "hand", "discard", "encounter", "past", "future"].includes(zone)
  ) {
    p.counters = {};
    delete p.back;
    delete p.exhausted;
  }
  s.pieces.splice(s.pieces.indexOf(p), 1);
  if (top) s.pieces.unshift(p);
  else s.pieces.push(p);
}
function discard(s: OpenTable, p: Piece) {
  relocate(s, p, p.owner ? "discard" : "past", p.owner);
}
function take(
  s: OpenTable,
  lib: Library,
  from: "encounter" | "deck",
  owner = s.turn,
) {
  const p = piecesIn(s, from, from === "deck" ? owner : undefined)[0];
  if (!p) return false;
  const c = lib.get(p.code)!;
  if (from === "deck") {
    relocate(s, p, "hand", owner);
    record(s, `${lib.get(owner)!.name} drew a card.`);
  } else {
    relocate(s, p, "active");
    p.at = atSeat(s, owner)?.at;
    record(s, `Encounter · ${c.name}. Resolve its card text.`);
  }
  return true;
}
function buildStory(s: OpenTable, lib: Library) {
  const ref = lib.get(s.scenario)!;
  add(s, lib, s.scenario, "reference");
  const included = new Set([ref.encounter_code, ...s.sets]);
  const stage = (c: Card) => c.stage ?? c.position ?? 0;
  const pool = [...lib.values()]
    .filter(
      (c) =>
        c.encounter_code &&
        included.has(c.encounter_code) &&
        c.type_code !== "scenario",
    )
    .sort((a, b) => stage(a) - stage(b) || a.code.localeCompare(b.code));
  for (const c of pool) {
    for (let i = 0; i < (c.quantity || 1); i++) {
      const type = c.type_code;
      let zone: Zone = "side";
      if (type === "act" || type === "agenda")
        zone = piecesIn(s, type).length ? "future" : type;
      else if (type === "location" || type === "enemy_location")
        zone = "location";
      else if (type === "treachery" || type === "enemy") zone = "encounter";
      add(s, lib, c.code, zone);
    }
  }
  reorder(s, "encounter");
}
function openSeat(s: OpenTable, lib: Library, seat: OpenSeat, prior?: Piece) {
  const p = add(s, lib, seat.code, "investigator", seat.code);
  const { physical = 0, mental = 0, XP = 0 } = prior?.counters || {};
  p.counters = {
    resources: 5,
    actions: 3,
    damage: physical,
    horror: mental,
    physical,
    mental,
    XP,
  };
  const prepared = prepareDeck(
    seat.code,
    deckSlots(seat.deck),
    lib,
    draftOptions(lib, seat.code, seat.deck, s.seats.length),
  );
  const put = (codes: string[], where: Zone) =>
    codes.forEach((c) => add(s, lib, c, where, seat.code));
  if (prepared.validation.valid) {
    put(prepared.deck, "deck");
    put(prepared.permanents, "play");
    put(prepared.startingHand, "hand");
    put(
      [
        ...prepared.setAside,
        ...prepared.sideDeck,
        ...prepared.hunchDeck,
        ...prepared.marketDeck,
        ...prepared.ancestralSkills,
      ],
      "side",
    );
  } else {
    for (const code of seat.deck)
      add(s, lib, code, lib.get(code)?.permanent ? "play" : "deck", seat.code);
  }
  const startingAsset =
    seat.code === "03001"
      ? "03009"
      : ["02005", "90046"].includes(seat.code)
        ? "02014"
        : undefined;
  if (startingAsset) {
    const asset = piecesIn(s, "deck", seat.code).find(
      (a) => a.code === startingAsset,
    );
    if (asset) relocate(s, asset, "play", seat.code);
  }
  if (piecesIn(s, "play", seat.code).some((a) => a.code === "02037"))
    p.counters.resources = 3;
  reorder(s, "deck", seat.code);
  const opening = piecesIn(s, "deck", seat.code)
    .filter((a) => !lib.get(a.code)?.subtype_code)
    .slice(0, Math.max(0, 5 - piecesIn(s, "hand", seat.code).length));
  for (const a of opening) relocate(s, a, "hand", seat.code);
  reorder(s, "deck", seat.code);
}
export function makeOpenTable(
  lib: Library,
  setup: OpenSetup,
  seed: number,
  previous?: OpenTable,
) {
  const ref = lib.get(setup.scenario);
  requireRule(ref?.type_code === "scenario", "Select a scenario reference.");
  requireRule(
    setup.seats.length > 0 &&
      setup.seats.length <= 3 &&
      new Set(setup.seats.map((q) => q.code)).size === setup.seats.length,
    "Choose one to three different investigators.",
  );
  for (const seat of setup.seats)
    requireRule(
      lib.get(seat.code)?.type_code === "investigator" &&
        seat.deck.length <= 160 &&
        seat.deck.every((code) => lib.has(code)),
      "Check investigator and deck codes.",
    );
  const s: OpenTable = {
    ...structuredClone(setup),
    version: 1,
    seed: seed >>> 0,
    serial: 1,
    phase: "Investigation",
    round: 1,
    turn: setup.seats[0].code,
    pieces: [],
    bag: previous ? [...previous.bag] : [...BAGS[setup.difficulty]],
    drawn: [],
    log: [],
    journal: previous?.journal || "",
  };
  if (!previous)
    for (const symbol of ["skull", "cultist", "tablet", "elder_thing"]) {
      const printed = ref.text?.includes("[" + symbol + "]");
      if (printed && !s.bag.includes(symbol)) s.bag.push(symbol);
      if (!printed) s.bag = s.bag.filter((t) => t !== symbol);
    }
  buildStory(s, lib);
  for (const q of s.seats)
    openSeat(s, lib, q, previous ? atSeat(previous, q.code) : undefined);
  record(
    s,
    `${ref.name} · arrange the map and set aside any cards required by your guide.`,
  );
  return s;
}

export function testScore(s: OpenTable, lib: Library) {
  const t = s.test;
  if (!t) return;
  const icons = piecesIn(s, "committed").reduce((n, p) => {
    const c = lib.get(p.code)!;
    return n + (c.skill_wild || 0) + (c[`skill_${t.skill}`] || 0);
  }, 0);
  const numeric = s.drawn.reduce((n, x) => n + (Number(x) || 0), 0);
  const total = Math.max(0, t.base + icons + t.adjustment + numeric);
  return {
    icons,
    numeric,
    total,
    pass: total >= t.difficulty && !s.drawn.includes("auto_fail"),
    symbols: s.drawn.filter((x) => SYMBOLS.includes(x) && x !== "auto_fail"),
  };
}
function finishTest(
  s: OpenTable,
  lib: Library,
  success: boolean,
  apply: boolean,
) {
  const t = s.test;
  requireRule(t, "Start a test first.");
  const target = getPiece(s, t.target);
  if (apply && success && target) {
    if (t.kind === "investigate" && track(target, "clues")) {
      change(target, "clues", -1);
      change(atSeat(s, t.actor), "clues", 1);
    } else if (t.kind === "fight") change(target, "damage", 1);
    else if (t.kind === "evade") {
      target.exhausted = true;
      delete target.host;
    }
  }
  for (const p of piecesIn(s, "committed")) discard(s, p);

  record(
    s,
    `${lib.get(t.actor)!.name} · ${t.kind} ${success ? "succeeded" : "failed"} against ${t.difficulty}. ${s.drawn.join(" ")}`,
  );
  delete s.test;
  s.drawn = [];
}
function newRound(s: OpenTable, lib: Library) {
  for (const p of s.pieces) delete p.exhausted;
  for (const seat of s.seats) {
    const p = atSeat(s, seat.code);
    p.counters.actions = 3;
    change(p, "resources", 1);
    take(s, lib, "deck", seat.code);
  }
  requireRule(s.round < 100000, "Round limit reached.");
  s.round++;
  s.phase = "Mythos";
  s.turn = s.seats[0].code;
  record(
    s,
    `Round ${s.round} · Mythos. Place doom, check the threshold and draw encounters.`,
  );
}
function showLocation(s: OpenTable, p: Piece, c: Card) {
  if (p.back && p.zone === "location" && p.counters.clues === undefined)
    p.counters.clues =
      (c.clues || 0) *
      (c.clues_fixed || c.clues_per_investigator === false
        ? 1
        : s.seats.length);
  p.back = !p.back;
}
export function applyOpenAction(
  before: OpenTable,
  lib: Library,
  a: OpenAction,
): OpenTable {
  const s = structuredClone(before);
  const actor = atSeat(s);
  const selected = (id: number) => {
    const p = getPiece(s, id);
    requireRule(p, "Choose an existing card.");
    return p;
  };
  switch (a.kind) {
    case "select":
      requireRule(atSeat(s, a.owner), "Choose a seated investigator.");
      s.turn = a.owner;
      break;
    case "count":
      change(selected(a.id), a.counter, a.by);
      break;
    case "add": {
      const count = a.quantity ?? 1;
      requireRule(
        integer(count, 1, 30) &&
          a.zone !== "investigator" &&
          a.zone !== "committed",
        "Check quantity or destination.",
      );
      for (let i = 0; i < count; i++) {
        const p = add(
          s,
          lib,
          a.code,
          a.zone,
          PERSONAL.includes(a.zone) ? a.owner || s.turn : undefined,
        );
        if (p.zone === "active") p.at = actor.at;
      }
      record(s, `Added ${count} to ${TABLE_ZONES[a.zone]}.`);
      break;
    }
    case "move": {
      requireRule(
        a.zone !== "committed" && a.zone !== "investigator",
        "Use the skill test to commit cards.",
      );
      const p = selected(a.id);
      relocate(s, p, a.zone, a.owner, a.top);
      if (a.zone === "active") p.at = actor.at;
      if (a.zone === "location") p.back = true;
      break;
    }
    case "link": {
      const p = selected(a.id);
      if (a.at !== undefined)
        requireRule(
          selected(a.at).zone === "location" && a.at !== p.id,
          "Choose a location.",
        );
      if (a.host !== undefined) {
        let node: Piece | undefined = selected(a.host);
        while (node) {
          requireRule(
            node !== p,
            "Two cards cannot be attached to each other.",
          );
          node = getPiece(s, node.host);
        }
      }
      p.at = a.at;
      p.host = a.host;
      break;
    }
    case "flip": {
      const p = selected(a.id);
      showLocation(s, p, lib.get(p.code)!);
      break;
    }
    case "visit": {
      const p = selected(a.id);
      requireRule(p.zone === "location", "Choose a location.");
      if (actor.at !== undefined && actor.at !== p.id)
        change(actor, "actions", -1);
      actor.at = p.id;
      for (const en of s.pieces.filter(
        (q) => q.host === actor.id && q.zone === "active",
      ))
        en.at = p.id;
      if (p.back) showLocation(s, p, lib.get(p.code)!);
      record(s, `${lib.get(s.turn)!.name} entered ${lib.get(p.code)!.name}.`);
      break;
    }
    case "exhaust": {
      const p = selected(a.id);
      p.exhausted = !p.exhausted;
      break;
    }
    case "play": {
      const p = selected(a.id),
        c = lib.get(p.code)!;
      requireRule(
        p.zone === "hand" &&
          p.owner === s.turn &&
          ["asset", "event"].includes(c.type_code),
        "Select an asset or event in hand.",
      );
      change(actor, "resources", -Math.max(0, c.cost || 0));
      if (!c.text?.startsWith("Fast.")) change(actor, "actions", -1);
      relocate(s, p, "play", s.turn);
      p.counters.uses = Number(c.text?.match(/Uses \((\d+)/)?.[1] || 0);
      record(
        s,
        `Played ${c.name}. Resolve its text, then discard it if required.`,
      );
      break;
    }
    case "discard":
      discard(s, selected(a.id));
      break;
    case "draw":
      requireRule(
        take(s, lib, a.zone),
        "This deck is empty. Rebuild it from the discard pile.",
      );
      break;
    case "browse": {
      const from = a.zone === "deck" ? "discard" : "past";
      const owner = a.zone === "deck" ? s.turn : undefined;
      for (const p of piecesIn(s, from, owner)) relocate(s, p, a.zone, owner);
      reorder(s, a.zone, owner);
      record(s, "Shuffled the discard pile back into its deck.");
      break;
    }
    case "shuffle":
      reorder(s, a.zone, a.zone === "deck" ? s.turn : undefined);
      record(s, "Shuffled the deck.");
      break;
    case "advance": {
      const current = piecesIn(s, a.zone)[0];
      const candidates = piecesIn(s, "future").filter(
        (p) => lib.get(p.code)?.type_code === a.zone,
      );
      const next = a.id ? candidates.find((p) => p.id === a.id) : candidates[0];
      requireRule(current || next, "No more cards in that story deck.");
      if (current) {
        relocate(s, current, "side");
        current.back = true;
      }
      if (next) relocate(s, next, a.zone);
      if (a.zone === "agenda") for (const p of s.pieces) delete p.counters.doom;
      record(
        s,
        next
          ? `Advanced to ${lib.get(next.code)!.name}.`
          : "Last card reached. Record the resolution.",
      );
      break;
    }
    case "phase":
      requireRule(!s.test, "Resolve the current test first.");
      s.phase = PHASES[(PHASES.indexOf(s.phase) + 1) % PHASES.length];
      break;
    case "upkeep":
      requireRule(!s.test, "Resolve the current test first.");
      newRound(s, lib);
      break;
    case "bag": {
      requireRule(
        BAG_VALUES.includes(a.token) && !s.drawn.length,
        "Return tokens before adjusting your bag.",
      );
      if (a.by === 1 && s.bag.length < 100) s.bag.push(a.token);
      else if (a.by === -1 && s.bag.length > 1 && s.bag.includes(a.token))
        s.bag.splice(s.bag.indexOf(a.token), 1);
      else throw Error("That token change is not possible.");
      break;
    }
    case "chaos": {
      const remaining = [...s.bag];
      for (const token of s.drawn)
        remaining.splice(remaining.indexOf(token), 1);
      requireRule(remaining.length, "All tokens are out of the bag.");
      const token = remaining[roll(s, remaining.length)];
      s.drawn.push(token);
      record(s, `Chaos token · ${token}`);
      break;
    }
    case "return":
      s.drawn = [];
      break;
    case "test": {
      requireRule(
        !s.test &&
          a.test.actor === s.turn &&
          integer(a.test.difficulty, 0, 99) &&
          integer(a.test.base, 0, 99),
        "Check the test values.",
      );
      if (a.test.kind !== "skill") {
        const target = selected(a.test.target!);
        requireRule(
          a.test.kind === "investigate"
            ? target.id === actor.at
            : target.at === actor.at,
          "Move to the target first.",
        );
        change(actor, "actions", -1);
      }
      s.test = { ...a.test };
      s.drawn = [];
      break;
    }
    case "modify": {
      requireRule(
        s.test && integer(s.test.adjustment + a.by, -99, 99),
        "No active test or modifier outside the range.",
      );
      s.test.adjustment += a.by;
      break;
    }
    case "commit": {
      const p = selected(a.id);
      requireRule(
        s.test &&
          !s.drawn.length &&
          (p.zone === "hand" || p.zone === "committed"),
        "Commit a hand card before drawing a token.",
      );
      if (p.zone === "committed") relocate(s, p, "hand", p.owner);
      else relocate(s, p, "committed");
      break;
    }
    case "cancel": {
      if (s.test && s.test.kind !== "skill")
        change(atSeat(s, s.test.actor), "actions", 1);
      for (const p of piecesIn(s, "committed")) relocate(s, p, "hand", p.owner);
      delete s.test;
      s.drawn = [];
      break;
    }
    case "result":
      finishTest(s, lib, a.success, a.apply);
      break;
    case "note":
      s.journal = a.text.slice(0, 12000);
      break;
    case "record":
      record(s, a.text);
      break;
  }
  return s;
}

/** A table file is an untrusted list of physical pieces, with no executable
 * choices or rules. Reject malformed references instead of partially loading. */
export function decodeOpenTable(
  value: unknown,
  lib: Library,
): OpenTable | null {
  try {
    const s = value as OpenTable;
    if (
      !s ||
      s.version !== 1 ||
      !integer(s.round, 1, 100000) ||
      !integer(s.seed, 0, 4294967295) ||
      !integer(s.serial, 1, 100000) ||
      !PHASES.includes(s.phase) ||
      !has(BAGS, s.difficulty) ||
      lib.get(s.scenario)?.type_code !== "scenario" ||
      !Array.isArray(s.seats) ||
      !integer(s.seats.length, 1, 3) ||
      !Array.isArray(s.pieces) ||
      s.pieces.length > 4000 ||
      !Array.isArray(s.bag) ||
      !integer(s.bag.length, 1, 100) ||
      s.bag.some((t) => !BAG_VALUES.includes(t)) ||
      !Array.isArray(s.drawn) ||
      s.drawn.length > s.bag.length ||
      !Array.isArray(s.log) ||
      s.log.length > 100 ||
      s.log.some((x) => typeof x !== "string" || x.length > 400) ||
      typeof s.journal !== "string" ||
      s.journal.length > 12000 ||
      !Array.isArray(s.sets) ||
      s.sets.length > 420 ||
      s.sets.some((x) => typeof x !== "string" || x.length > 120)
    )
      return null;
    const tokens = [...s.bag];
    for (const t of s.drawn) {
      if (!tokens.includes(t)) return null;
      tokens.splice(tokens.indexOf(t), 1);
    }
    const ids = new Map(s.pieces.map((p) => [p.id, p]));
    const party = new Set(s.seats.map((q) => q.code));
    if (
      ids.size !== s.pieces.length ||
      party.size !== s.seats.length ||
      !party.has(s.turn) ||
      piecesIn(s, "investigator").length !== party.size
    )
      return null;
    for (const q of s.seats)
      if (
        lib.get(q.code)?.type_code !== "investigator" ||
        atSeat(s, q.code)?.code !== q.code ||
        !Array.isArray(q.deck) ||
        q.deck.length > 160 ||
        q.deck.some((c) => !lib.has(c))
      )
        return null;
    for (const p of s.pieces) {
      if (
        !integer(p.id, 1, s.serial - 1) ||
        !lib.has(p.code) ||
        p.code === "01000" ||
        typeof p.zone !== "string" ||
        !has(TABLE_ZONES, p.zone) ||
        ((PERSONAL.includes(p.zone) ||
          p.zone === "committed" ||
          p.owner !== undefined) &&
          (!p.owner || !party.has(p.owner))) ||
        (p.at !== undefined &&
          (!integer(p.at, 1) ||
            ids.get(p.at)?.zone !== "location" ||
            p.id === p.at)) ||
        (p.back !== undefined && typeof p.back !== "boolean") ||
        (p.exhausted !== undefined && typeof p.exhausted !== "boolean") ||
        !p.counters ||
        typeof p.counters !== "object" ||
        Array.isArray(p.counters) ||
        Object.entries(p.counters).some(
          ([k, n]) => !TRACKS.includes(k as Track) || !integer(n),
        )
      )
        return null;
      let host = p.host;
      const seen = new Set([p.id]);
      while (host !== undefined) {
        if (!ids.has(host) || seen.has(host)) return null;
        seen.add(host);
        host = ids.get(host)!.host;
      }
    }
    const t = s.test;
    if (t !== undefined) {
      if (
        !t ||
        !party.has(t.actor) ||
        !SKILLS.includes(t.skill) ||
        !["skill", "investigate", "fight", "evade"].includes(t.kind) ||
        !integer(t.base, 0, 99) ||
        !integer(t.difficulty, 0, 99) ||
        !integer(t.adjustment, -99, 99) ||
        (t.kind !== "skill" && !ids.has(t.target!))
      )
        return null;
    } else if (piecesIn(s, "committed").length) return null;
    return structuredClone(s);
  } catch {
    return null;
  }
}
