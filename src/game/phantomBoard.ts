import type { GameState } from "./types";
import type { Scenario } from "./scenario";
export const P = {
  scenario: "03200",
  start: "03208",
  look: "03209",
  refill: "03210",
  theatre: "03211",
  icons: "03212",
  base: "03213",
  station: "03214",
  cemetery: "03215",
  canal: "03216",
  draw: "03217",
  stay: "03218",
  cathedral: "03219",
  gardens: "03220",
  hunter: "03221",
  aloof: "03221b",
  stealth: "03222",
  suns: "03223",
  fate: "03224",
  chords: "03225",
  frozen: "03226",
  soul: "03227",
};
export const conviction = (s: GameState) =>
  Number(s.campaign.carcosa?.conviction || 0) >
  Number(s.campaign.carcosa?.doubt || 0);
export const atParis = (s: GameState) => s.scenarioId === P.scenario;
export const parisPairs = [
  [P.look, P.refill],
  [P.icons, P.base],
  [P.draw, P.stay],
];
const groups = [
  [P.theatre],
  parisPairs[0],
  [P.canal],
  [P.station],
  parisPairs[1],
  parisPairs[2],
  [P.cemetery],
  [P.start],
  [P.gardens],
  [P.cathedral],
];
const points: [number, number][] = [
  [15, 15],
  [42, 15],
  [78, 15],
  [13, 50],
  [37, 50],
  [61, 50],
  [85, 50],
  [18, 85],
  [47, 85],
  [76, 85],
];
const graph: Record<string, string[]> = {},
  map: Record<string, [number, number]> = {};
for (const [i, g] of groups.entries())
  for (const code of g) {
    graph[code] = [];
    map[code] = points[i];
  }
for (const [a, b] of [
  [0, 1],
  [0, 3],
  [1, 2],
  [1, 4],
  [2, 5],
  [2, 6],
  [3, 4],
  [3, 7],
  [4, 5],
  [4, 8],
  [5, 6],
  [5, 9],
  [6, 9],
  [7, 8],
  [8, 9],
]) {
  for (const c of groups[a]) graph[c].push(...groups[b]);
  for (const c of groups[b]) graph[c].push(...groups[a]);
}
const qty = (code: string, n: number) => Array<string>(n).fill(code);
export const PHANTOM: Scenario = {
  code: P.scenario,
  reference: P.scenario,
  name: "A Phantom of Truth",
  campaign: "The Path to Carcosa",
  introduction: {
    title: "Three nights in Paris",
    text: "Explore the city before the Organist appears. Your campaign's balance of doubt and conviction determines whether you must pursue him or escape his pursuit.",
  },
  outcomes: {
    parisR1: "The music falls silent",
    parisR2: "An unwelcome discovery",
    parisR3: "The trail goes cold",
  },
  start: P.start,
  locations: groups.flat(),
  connections: graph,
  map: { early: map, late: map, narrowEarly: map, narrowLate: map },
  agendas: ["03201", "03202", "03203"],
  agendaDoom: [6, 5, 5],
  acts: ["03204", "03206"],
  actClueCost: { 1: { perInvestigator: 2 } },
  actObjective: (act, n) =>
    act === 1
      ? "Spend " + n * 2 + " clues before a round ends with 3 doom in play."
      : "Place " + n * 3 + " clues on the Organist after successful attacks.",
  encounterDeck: [
    ...qty(P.stealth, 2),
    ...qty(P.suns, 2),
    ...qty(P.fate, 3),
    ...qty(P.chords, 3),
    ...qty(P.frozen, 2),
    ...qty(P.soul, 4),
    ...qty("03086", 2),
    ...qty("03087", 2),
    ...qty("03090", 2),
    ...qty("03091", 2),
    ...qty("03092", 2),
    ...qty("03095", 2),
    ...qty("03096", 2),
    ...qty("03097", 2),
  ],
  extraCards: ["03205", "03207", P.hunter, P.aloof, "03066b"],
  boss: P.hunter,
  fireSetAside: 0,
  validBoard: (s) =>
    s.locations.length === groups.length &&
    groups.every(
      (group) =>
        s.locations.filter((l) => l.active && group.includes(l.code)).length ===
        1,
    ),
};
