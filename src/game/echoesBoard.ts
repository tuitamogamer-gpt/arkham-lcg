import type { Scenario } from "./scenario";
export const ECHO = {
  scenario: "03120",
  entry: "03127",
  meeting: "03128",
  records: "03129",
  museum: "03130",
  second: "03131",
  museum2: "03132",
  library: "03133",
  reading: "03134",
  third: "03135",
  library2: "03136",
  office: "03137",
  records2: "03138",
  hidden: "03139",
  oath: "03140",
  peabody: "03141",
  clasp: "03142",
  cloak: "03143",
  seeker: "03144",
  astray: "03145",
  search: "03146",
};
const E = ECHO;
const floors = [
  [E.entry, E.meeting, E.records, E.museum],
  [E.second, E.museum2, E.library, E.reading],
  [E.third, E.library2, E.office, E.records2],
];
export const SOCIETY = floors.flatMap((f) => f.slice(1));
export const PASSAGES = [E.meeting, E.library, E.library2, E.office];
const graph: Record<string, string[]> = { [E.hidden]: [] };
const map: Record<string, [number, number]> = { [E.hidden]: [88, 16] };
for (const [i, floor] of floors.entries()) {
  const [hall, ...rooms] = floor;
  graph[hall] = [
    ...rooms,
    ...floors.filter((_, j) => Math.abs(i - j) === 1).map((f) => f[0]),
  ];
  map[hall] = [13, 84 - i * 34];
  for (const [j, at] of rooms.entries()) {
    graph[at] = [hall];
    map[at] = [32 + j * 20, 84 - i * 34];
  }
}
const qty = (code: string, n: number) => Array<string>(n).fill(code);
export const ECHOES: Scenario = {
  code: E.scenario,
  reference: E.scenario,
  name: "Echoes of the Past",
  campaign: "The Path to Carcosa",
  introduction: {
    title: "A race through the archives",
    text: "Cultists are searching the Historical Society. Each clue they take becomes doom. Explore all three floors and find a passage to the Hidden Library before they finish their search.",
  },
  outcomes: {
    echoesR1: "A discovery taken",
    echoesR2: "A discovery left behind",
    echoesR3: "The Oathspeaker falls",
    echoesR4: "The cultists escape",
  },
  start: E.entry,
  locations: [...floors.flat(), E.hidden],
  connections: graph,
  map: { early: map, late: map, narrowEarly: map, narrowLate: map },
  agendas: ["03121", "03122", "03123"],
  agendaDoom: [2, 2, 3],
  acts: ["03124", "03125", "03126"],
  actClueCost: {
    1: { perInvestigator: 2 },
    2: { perInvestigator: 2 },
    3: { perInvestigator: 3, at: E.hidden },
  },
  actObjective: (act, n) =>
    act === 1
      ? "Find " + 2 * n + " clues to advance the search."
      : act === 2
        ? "Spend " + 2 * n + " clues to question Mr. Peabody."
        : "Use Mr. Peabody to open a passage. Spend " +
          3 * n +
          " clues in the Hidden Library or defeat the Oathspeaker.",
  encounterDeck: [
    ...qty(E.seeker, 3),
    ...qty(E.astray, 3),
    ...qty(E.search, 2),
    ...qty("03098", 3),
    "03099",
    ...qty("03100", 2),
    ...qty("03093", 2),
    ...qty("03094", 2),
    ...qty("03090", 2),
    ...qty("03091", 2),
    ...qty("03092", 2),
    ...qty("01169", 3),
    "01170",
    ...qty("01171", 2),
  ],
  extraCards: [E.oath, E.peabody, E.clasp, E.cloak, "03068b"],
  boss: E.oath,
  fireSetAside: 0,
  validBoard: (s) =>
    !!s.echoes &&
    s.locations.length === 13 &&
    s.locations.every(
      (l) => l.active === (l.code !== E.hidden || s.act >= 3),
    ) &&
    (!s.echoes.passage ||
      s.locations.some((l) => l.code === s.echoes?.passage && l.active)),
};
