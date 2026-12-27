import type { Scenario } from "./scenario";
import type { GameState } from "./types";

export const OATH = {
  scenario: "03159",
  keys: "03163",
  friend: "03164",
  enemy: "03165",
  plans: "03166",
  escape: "03167",
  lobbyDraw: "03168",
  lobbyHorror: "03169",
  lobbyEvade: "03170",
  lobbyGain: "03171",
  kitchen: "03172",
  mess: "03173",
  infirmary: "03174",
  yard: "03175",
  garden: "03176",
  basement: "03177",
  danielCell: "03178",
  occupied: "03179",
  dreary: "03180",
  familiar: "03181",
  daniel: "03182a",
  husk: "03182b",
  gorger: "03183",
  patient: "03184",
  jacket: "03185",
  pity: "03186",
  misery: "03187",
  walls: "03188",
  onyx: "03142",
  constance: "03065b",
};
const O = OATH;
export const west = [O.lobbyDraw, O.lobbyHorror],
  east = [O.lobbyEvade, O.lobbyGain];
export const cells = [O.danielCell, O.occupied, O.dreary, O.familiar];
export const locks = [O.kitchen, O.garden, O.basement];
export const plans = [
  O.dreary,
  O.kitchen,
  O.yard,
  O.occupied,
  O.familiar,
  O.garden,
];
export const monsters = [
  O.gorger,
  O.gorger,
  "03086",
  "03086",
  "03089",
  "03089",
  "03093",
  "03093",
];
export const patients = [
  O.patient,
  O.patient,
  O.patient,
  "03095",
  "03095",
  "03096",
  "03096",
];
export const atOath = (s: GameState) => s.scenarioId === O.scenario;
export const oathActTwo = (s: GameState) =>
  s.oath?.version === 2 ? O.enemy : O.friend;
const positions: Record<string, [number, number]> = {
  [O.kitchen]: [13, 14],
  [O.mess]: [38, 14],
  [O.infirmary]: [62, 14],
  [O.garden]: [87, 14],
  [O.lobbyDraw]: [13, 46],
  [O.lobbyHorror]: [13, 46],
  [O.basement]: [38, 46],
  [O.lobbyEvade]: [62, 46],
  [O.lobbyGain]: [62, 46],
  [O.yard]: [87, 46],
  [O.danielCell]: [13, 80],
  [O.occupied]: [38, 80],
  [O.dreary]: [62, 80],
  [O.familiar]: [87, 80],
};
const narrow: Record<string, [number, number]> = {
  [O.kitchen]: [17, 12],
  [O.mess]: [50, 12],
  [O.infirmary]: [83, 12],
  [O.lobbyDraw]: [17, 37],
  [O.lobbyHorror]: [17, 37],
  [O.lobbyEvade]: [50, 37],
  [O.lobbyGain]: [50, 37],
  [O.garden]: [83, 37],
  [O.danielCell]: [17, 62],
  [O.basement]: [50, 62],
  [O.yard]: [83, 62],
  [O.occupied]: [17, 87],
  [O.dreary]: [50, 87],
  [O.familiar]: [83, 87],
};
const connections: Record<string, string[]> = {
  [O.kitchen]: [O.mess, ...west],
  [O.mess]: [O.kitchen, O.infirmary, ...west, ...east],
  [O.infirmary]: [O.mess, ...east, O.garden],
  [O.garden]: [O.infirmary, O.yard],
  [O.yard]: [O.garden, ...east],
  [O.basement]: [...west, ...east, ...cells],
  ...Object.fromEntries(west.map((c) => [c, [O.mess, O.kitchen, O.basement]])),
  ...Object.fromEntries(
    east.map((c) => [c, [O.mess, O.infirmary, O.yard, O.basement]]),
  ),
  ...Object.fromEntries(cells.map((c) => [c, [O.basement]])),
};
function validBoard(s: GameState) {
  const data = s.oath;
  if (!data || ![1, 2].includes(data.version) || s.locations.length !== 12)
    return false;
  if (
    ![west, east].every(
      (pool) => s.locations.filter((l) => pool.includes(l.code)).length === 1,
    )
  )
    return false;
  if (
    !Array.isArray(data.plans) ||
    new Set(data.plans).size !== data.plans.length ||
    !data.plans.every((c) => plans.includes(c))
  )
    return false;
  if (!Array.isArray(data.beneath) || !Array.isArray(data.monsters))
    return false;
  const deck = monsters.slice();
  for (const c of [...data.beneath, ...data.monsters]) {
    const i = deck.indexOf(c);
    if (i < 0) return false;
    deck.splice(i, 1);
  }
  const revealed = s.locations.some((l) => l.code === O.basement && l.revealed);
  return s.locations.every(
    (l) => l.active === (!cells.includes(l.code) || revealed),
  );
}
export const UNSPEAKABLE_OATH: Scenario = {
  code: O.scenario,
  name: "The Unspeakable Oath",
  campaign: "The Path to Carcosa",
  reference: O.scenario,
  start: O.mess,
  locations: Object.keys(positions),
  connections,
  map: {
    early: positions,
    late: positions,
    narrowEarly: narrow,
    narrowLate: narrow,
  },
  position: (s, c, phone) =>
    cells.includes(c)
      ? (phone ? narrow : positions)[
          cells[
            s.locations
              .filter((l) => cells.includes(l.code))
              .findIndex((l) => l.code === c)
          ]
        ]
      : undefined,
  validBoard,
  agendas: ["03160", "03161", "03162"],
  agendaDoom: [2, 7, 8],
  acts: [O.keys, O.friend, O.plans, O.escape],
  actClueCost: { 1: { perInvestigator: 3 } },
  actObjective: (stage, n) =>
    stage === 1
      ? "Spend " + 3 * n + " group clues for the keys to the locked rooms."
      : stage === 2
        ? "Enter the Basement Hall and pay 1 clue per unrevealed cell to find Daniel."
        : stage === 3
          ? "Complete four distinct preparations to escape."
          : "Resign at the Garden when no enemy there is ready.",
  encounterDeck: [
    O.jacket,
    O.jacket,
    O.pity,
    O.misery,
    O.walls,
    O.walls,
    O.walls,
    "03084a",
    "03084b",
    "03084c",
    "03084d",
    "03085",
    "03085",
    "03097",
    "03097",
    "03104",
    "03104",
    "03105",
    "01163",
    "01163",
    "01163",
    "01164",
    "01164",
    "01165",
    "01165",
  ],
  extraCards: [
    O.enemy,
    O.constance,
    O.daniel,
    O.husk,
    ...new Set([...monsters, ...patients]),
  ],
  boss: O.gorger,
  fireSetAside: 0,
  introduction: {
    title: "A visit to Arkham Asylum",
    text: "Find a way to get the nurse’s keys and search the cells beneath the asylum. You will also need a diversion to leave through the Garden. You can start preparing your escape before finding Daniel.",
  },
  outcomes: {
    oathR2: "Guards in pursuit",
    oathR3: "A quiet escape",
    oathNone: "Confined in the asylum",
  },
};
