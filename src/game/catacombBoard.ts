import type { Scenario } from "./scenario";
import type { GameState } from "./types";
export const PALLID = {
  scenario: "03240",
  specter: "03241b",
  through: "03243",
  shadow: "03244",
  way: "03245",
  lead: "03246",
  gate: "03247",
  arch: "03248",
  crypt: "03249",
  bone: "03250",
  well: "03251",
  tunnels: "03252",
  labyrinth: "03253",
  shaft: "03254",
  pools: "03255",
  passage: "03256",
  tomb: "03257",
  docent: "03258",
  dweller: "03259",
  eyes: "03260",
  behind: "03261",
  pit: "03262",
  ishimaru: "03067b",
  mask: "03059",
};
const P = PALLID;
const locations = [
  P.gate,
  P.arch,
  P.crypt,
  P.bone,
  P.well,
  P.tunnels,
  P.labyrinth,
  P.shaft,
  P.pools,
  P.passage,
  P.tomb,
];
export const extraCatacombs = ["03248.2", "03252.2", "03253.2"];
export const catacombPrinting = (c: string) =>
  extraCatacombs.includes(c) ? c.slice(0, 5) : c;
const slots = [...locations, ...extraCatacombs];
export const atPallid = (s: GameState) => s.scenarioId === P.scenario;
export type Point = [number, number];
export function catacombLinks(s: GameState, from: string) {
  const grid = s.catacombs?.grid;
  if (!grid || !grid[from]) return [];
  const [x, y] = grid[from];
  return Object.keys(grid).filter(
    (c) => Math.abs(grid[c][0] - x) + Math.abs(grid[c][1] - y) === 1,
  );
}
export function extents(s: GameState) {
  const points = Object.values(s.catacombs?.grid || {}),
    xs = points.map((a) => a[0]),
    ys = points.map((a) => a[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  return {
    left,
    top,
    columns: 1 + Math.max(...xs) - left,
    rows: 1 + Math.max(...ys) - top,
  };
}
function position(s: GameState, c: string): Point | undefined {
  const pos = s.catacombs?.grid[c];
  if (!pos) return;
  const { left, top, columns, rows } = extents(s);
  return [
    (100 * (0.5 + pos[0] - left)) / columns,
    (100 * (0.5 + pos[1] - top)) / rows,
  ];
}
function validBoard(s: GameState) {
  const map = s.catacombs;
  if (
    !map ||
    !Array.isArray(map.deck) ||
    !map.grid ||
    typeof map.grid !== "object" ||
    !Array.isArray(map.seen)
  )
    return false;
  if (
    s.locations.length !== slots.length ||
    !s.locations.every(
      (l) => slots.includes(l.code) && l.active === !!map.grid[l.code],
    )
  )
    return false;
  if (!s.locations.some((l) => l.active && l.revealed && l.code === P.gate))
    return false;
  const grid = Object.keys(map.grid);
  const all = [...grid, ...map.deck];
  // Until the collapse starts, each physical chamber must be present exactly
  // once, either on the board or in the draw pile. An inspected room never
  // goes back into that pile, even when it is removed by the collapse.
  if (map.route !== "gate" && all.length !== slots.length) return false;
  if (!all.every((c) => slots.includes(c)) || new Set(all).size !== all.length)
    return false;
  if (
    !map.seen.every((c) => slots.includes(c) && !map.deck.includes(c)) ||
    new Set(map.seen).size !== map.seen.length
  )
    return false;
  if (
    s.act === 3
      ? !["gate", "passage"].includes(map.route || "")
      : map.route !== undefined
  )
    return false;
  const coords = Object.values(map.grid);
  if (
    !coords.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every((x) => Number.isInteger(x) && Math.abs(x) <= slots.length),
    )
  )
    return false;
  if (
    new Set(coords.map((pair) => pair.join(","))).size !== coords.length ||
    map.grid[P.gate].join(",") !== "0,0"
  )
    return false;
  const connected = new Set([P.gate]);
  for (const c of connected)
    for (const d of catacombLinks(s, c)) connected.add(d);
  return connected.size === grid.length;
}
export const PALLID_MASK: Scenario = {
  code: P.scenario,
  name: "The Pallid Mask",
  campaign: "The Path to Carcosa",
  reference: P.scenario,
  start: P.gate,
  locations,
  connections: Object.fromEntries(
    locations.map((c) => [c, locations.filter((d) => d !== c)]),
  ),
  map: { early: {}, late: {}, narrowEarly: {}, narrowLate: {} },
  position,
  validBoard,
  agendas: ["03241", "03242"],
  agendaDoom: [6, 12],
  acts: [P.through, P.shadow, P.way],
  actClueCost: { 2: { perInvestigator: 2, at: P.tomb } },
  actObjective: (stage, n) =>
    stage === 1
      ? "Explore adjacent Catacombs to find the Tomb of Shadows."
      : stage === 2
        ? "Defeat the stranger or spend " +
          2 * n +
          " clues at the Tomb of Shadows."
        : "Bring every investigator to the exit.",
  encounterDeck: [
    P.docent,
    P.docent,
    P.docent,
    P.dweller,
    P.dweller,
    P.dweller,
    P.eyes,
    P.eyes,
    P.eyes,
    P.behind,
    P.behind,
    P.behind,
    P.pit,
    P.pit,
    P.pit,
    "01160",
    "01160",
    "01160",
    "01161",
    "01162",
    "01162",
    "01162",
    "03093",
    "03093",
    "03094",
    "03094",
    "03084a",
    "03084b",
    "03084c",
    "03084d",
    "03085",
    "03085",
  ],
  extraCards: [P.ishimaru, P.mask, P.lead],
  boss: P.specter,
  fireSetAside: 0,
  introduction: {
    title: "Below the streets",
    text: "Begin at the Gate to Hell. Paths spread from chamber to chamber. The party must spend clues together to enter an unrevealed chamber unless the Stone Archways open a free route. Find the stranger in the Tomb of Shadows.",
  },
  outcomes: {
    pallidR1: "Through the Gate to Hell",
    pallidR2: "A secret exit",
    pallidNone: "Buried beneath the city",
  },
};
