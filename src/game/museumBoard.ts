import type { Scenario } from "./scenario";
import type { GameState } from "./types";

export const MUSEUM = {
  scenario: "02118",
  door: "02122",
  quiet: "02123",
  broken: "02124",
  tome: "02125",
  entrance: "02126",
  halls: "02127",
  search: "02128",
  peek: "02129",
  resources: "02130",
  cards: "02131",
  athabaskan: "02132",
  medusa: "02133",
  nature: "02134",
  egyptian: "02135",
  dead: "02136",
  restricted: "02137",
  harold: "02138",
  adam: "02139",
  book: "02140",
  horror: "02141",
  shadow: "02142",
  stalked: "02143",
  passage: "02144",
  ephemeral: "02145",
  slither: "02146",
};
const M = MUSEUM;
export const EXHIBITS = [
  M.athabaskan,
  M.medusa,
  M.nature,
  M.egyptian,
  M.dead,
  M.restricted,
];
const security = [M.search, M.peek],
  admin = [M.resources, M.cards];
const adjacent = [M.entrance, ...security, ...admin, ...EXHIBITS];
const slots: [number, number][] = [
  [47, 17],
  [47, 83],
  [70, 17],
  [70, 83],
  [87, 34],
  [87, 67],
];
const exhibitSites = (s: GameState) =>
  s.locations.filter((l) => EXHIBITS.includes(l.code));
const positions: Record<string, [number, number]> = {
  [M.entrance]: [12, 50],
  [M.halls]: [36, 50],
  [M.search]: [16, 17],
  [M.peek]: [16, 17],
  [M.resources]: [16, 83],
  [M.cards]: [16, 83],
};
const qty = (code: string, n: number) => Array<string>(n).fill(code);
export const MUSEUM_SCENARIO: Scenario = {
  code: M.scenario,
  reference: M.scenario,
  name: "The Miskatonic Museum",
  campaign: "The Dunwich Legacy",
  introduction: {
    title: "The Night Watch",
    text: "A locked entrance stands between you and the book. Attract the guard’s attention with two clues or break the door down. Once inside, search the exhibit halls before a creature from the void catches up with you.",
  },
  outcomes: {
    museumR1: "The book is destroyed",
    museumR2: "The book is kept safe",
    museumLost: "Driven out of the museum",
  },
  start: M.entrance,
  locations: [M.entrance, M.halls, ...security, ...admin, ...EXHIBITS],
  connections: {
    [M.halls]: adjacent,
    ...Object.fromEntries(adjacent.map((c) => [c, [M.halls]])),
  },
  map: {
    early: positions,
    late: positions,
    narrowEarly: positions,
    narrowLate: positions,
  },
  position: (s, c) =>
    slots[exhibitSites(s).findIndex((l) => l.code === c)] || positions[c],
  agendas: ["02119", "02120", "02121"],
  agendaDoom: [5, 7, 7],
  acts: [M.door, M.quiet, M.tome],
  actClueCost: { 1: { perInvestigator: 0, fixed: 2 } },
  actObjective: (act) =>
    act === 1
      ? "Spend 2 group clues to alert the guard or break the door with combat (5)."
      : act === 2
        ? "Spend clues in Museum Halls to open exhibits. Enter the Restricted Hall."
        : "Remove all clues from the Restricted Hall. Hunting Horror prevents investigation while there.",
  // The exhibit order and encounter mix are local setup choices because
  // the catalog contains no campaign guide. Only placed exhibits are active.
  encounterDeck: [
    M.horror,
    ...qty(M.stalked, 2),
    ...qty(M.passage, 3),
    ...qty(M.ephemeral, 2),
    ...qty(M.slither, 2),
    ...qty("02083", 3),
    ...qty("02084", 3),
    ...qty("02100", 2),
    ...qty("02101", 2),
    ...qty("02102", 2),
    ...qty("01167", 2),
    ...qty("01168", 2),
  ],
  boss: M.horror,
  fireSetAside: 0,
  extraCards: [M.broken, M.harold, M.adam, M.book, M.shadow],
  validBoard: (s) => {
    const m = s.museum;
    if (
      !m ||
      !Array.isArray(m.exhibits) ||
      s.locations.length !== 10 ||
      !s.locations.some((l) => l.code === M.entrance && l.active) ||
      !s.locations.some((l) => l.code === M.halls && l.active)
    )
      return false;
    if (
      ![security, admin].every(
        (group) =>
          s.locations.filter((l) => group.includes(l.code)).length === 1,
      )
    )
      return false;
    if (EXHIBITS.some((c) => !s.locations.some((l) => l.code === c)))
      return false;
    if (
      exhibitSites(s)
        .filter((l) => !l.active)
        .map((l) => l.code)
        .join() !== m.exhibits.join()
    )
      return false;
    const horror = s.enemies.filter((en) => en.code === M.horror);
    return (
      horror.length <= 1 &&
      (!m.void || !horror.length) &&
      (m.shadow === undefined ||
        (Number.isInteger(m.shadow) && m.shadow >= 0)) &&
      (m.guide === undefined || [M.adam, M.harold].includes(m.guide)) &&
      (m.broken === undefined || typeof m.broken === "boolean") &&
      (m.void === undefined || typeof m.void === "boolean")
    );
  },
};
