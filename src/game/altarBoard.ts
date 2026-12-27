import type { Scenario } from "./scenario";
export const ALTAR = {
  scenario: "02195",
  commons: "02201",
  brook: "02202",
  privateBrook: "02203",
  ruins: "02204",
  doomed: "02205",
  store: "02206",
  shop: "02207",
  church: "02208",
  chapel: "02209",
  house: "02210",
  reeds: "02211",
  school: "02212",
  classroom: "02213",
  chamber: "02214",
  key: "02215",
  silas: "02216",
  zebulon: "02217",
  earl: "02218",
  powder: "02219",
  kidnapped: "02220",
  song: "02221",
  signs: "02222",
  remains: "02223",
  servant: "02224",
};
const A = ALTAR;
export const ALTAR_PAIRS = [
  [A.brook, A.privateBrook],
  [A.ruins, A.doomed],
  [A.store, A.shop],
  [A.church, A.chapel],
  [A.house, A.reeds],
  [A.school, A.classroom],
];
const sites = ALTAR_PAIRS.flat();
const map: Record<string, [number, number]> = {
  [A.commons]: [49, 50],
  [A.chamber]: [86, 50],
};
const positions: [number, number][] = [
  [15, 17],
  [49, 17],
  [83, 17],
  [83, 83],
  [49, 83],
  [15, 83],
];
const graph: Record<string, string[]> = {
  [A.commons]: sites,
  [A.chamber]: sites,
};
for (const [index, pair] of ALTAR_PAIRS.entries())
  for (const c of pair) {
    graph[c] = [
      A.commons,
      ...ALTAR_PAIRS[(index + 5) % 6],
      ...ALTAR_PAIRS[(index + 1) % 6],
      A.chamber,
    ];
    map[c] = positions[index];
  }
const qty = (code: string, n: number) => Array<string>(n).fill(code);
export const BLOOD_ON_THE_ALTAR: Scenario = {
  code: A.scenario,
  name: "Blood on the Altar",
  reference: A.scenario,
  campaign: "The Dunwich Legacy",
  introduction: {
    title: "Where are the missing villagers?",
    text: "Search the buildings around Village Commons. Clear the clues from a location to uncover its hidden card. Find both the chamber and its key before more villagers disappear.",
  },
  outcomes: {
    altarR1: "Silas Bishop is defeated",
    altarR2: "Silas Bishop is restored",
    altarR3: "The creature is banished",
  },
  start: A.commons,
  locations: [A.commons, ...sites, A.chamber],
  connections: graph,
  map: { early: map, late: map, narrowEarly: map, narrowLate: map },
  agendas: ["02196", "02197", "02198"],
  agendaDoom: [6, 6, 7],
  acts: ["02199", "02200"],
  actClueCost: {},
  actObjective: (act) =>
    act === 1
      ? "Find the Hidden Chamber and its key. Attach the key at the adjoining location, then enter."
      : "Defeat Silas Bishop or clear the Hidden Chamber of clues.",
  encounterDeck: [
    ...qty(A.kidnapped, 3),
    ...qty(A.song, 2),
    ...qty(A.signs, 2),
    ...qty(A.remains, 3),
    ...qty(A.servant, 3),
    ...qty("02088", 2),
    ...qty("02089", 2),
    ...qty("02090", 3),
    ...qty("02091", 2),
    ...qty("01172", 2),
    ...qty("01173", 2),
    ...qty("01166", 3),
  ],
  extraCards: [A.key, A.silas, A.zebulon, A.earl, A.powder],
  boss: A.silas,
  fireSetAside: 0,
  validBoard: (s) => {
    const a = s.altar;
    if (
      !a ||
      typeof a.under !== "object" ||
      !a.under ||
      !Array.isArray(a.potential) ||
      !Array.isArray(a.sacrificed)
    )
      return false;
    const chamber = s.locations.find((l) => l.code === A.chamber);
    return (
      s.locations.length === 8 &&
      s.locations.some((l) => l.code === A.commons && l.active) &&
      ALTAR_PAIRS.every(
        (pair) =>
          s.locations.filter((l) => pair.includes(l.code) && l.active)
            .length === 1,
      ) &&
      chamber?.active === !!a.chamberFrom &&
      (!a.chamberFrom ||
        s.locations.some(
          (l) => l.code === a.chamberFrom && sites.includes(l.code),
        )) &&
      (!a.unlocked || !!a.chamberFrom) &&
      Number.isInteger(a.kidnapped) &&
      a.kidnapped >= 0 &&
      a.kidnapped <= 3 &&
      Object.entries(a.under).every(
        ([code, c]) =>
          sites.includes(code) &&
          s.locations.some((l) => l.code === code) &&
          typeof c === "string",
      ) &&
      [...a.potential, ...a.sacrificed].every(
        (code) => typeof code === "string",
      )
    );
  },
};
