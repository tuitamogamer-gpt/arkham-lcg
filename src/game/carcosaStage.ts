import type { Scenario } from "./scenario";
import type { GameState } from "./types";
import { UNSPEAKABLE_OATH } from "./oathBoard";
import { PALLID_MASK } from "./catacombBoard";
export const CURTAIN = {
  scenario: "03043",
  theatre: "03049",
  lobby: "03050",
  balcony: "03051",
  backstage: "03052",
  lighting: "03053",
  office: "03054",
  green: "03055",
  dressing: "03056",
  rehearsal: "03057",
  trap: "03058",
  mask: "03059",
  emissary: "03060",
  rats: "01159",
};
const T = CURTAIN;
export const strangers = ["03047a", "03047b", "03047c"];
export const lobbyDoors = [T.lighting, T.office, T.green];
export const backstageDoors = [T.dressing, T.rehearsal, T.trap];
export const atCurtain = (s: GameState) => s.scenarioId === T.scenario;
export const strangerCode = (s: GameState) =>
  strangers[Number(s.flags.game_strangerVariant || 0)];
const positions: Record<string, [number, number]> = {
  [T.theatre]: [50, 68],
  [T.balcony]: [50, 30],
  [T.lobby]: [31, 47],
  [T.backstage]: [69, 47],
  [T.lighting]: [11, 16],
  [T.office]: [11, 48],
  [T.green]: [11, 80],
  [T.dressing]: [89, 16],
  [T.rehearsal]: [89, 48],
  [T.trap]: [89, 80],
};
const narrow: Record<string, [number, number]> = {
  [T.theatre]: [66, 50],
  [T.balcony]: [34, 50],
  [T.lobby]: [50, 30],
  [T.backstage]: [50, 70],
  [T.lighting]: [18, 10],
  [T.office]: [50, 10],
  [T.green]: [82, 10],
  [T.dressing]: [18, 90],
  [T.rehearsal]: [50, 90],
  [T.trap]: [82, 90],
};
export const CURTAIN_CALL: Scenario = {
  code: T.scenario,
  name: "Curtain Call",
  campaign: "The Path to Carcosa",
  reference: T.scenario,
  start: T.theatre,
  locations: Object.keys(positions),
  connections: {
    [T.theatre]: [T.lobby, T.balcony, T.backstage],
    [T.balcony]: [T.theatre, T.lobby],
    [T.lobby]: [T.theatre, T.balcony, ...lobbyDoors],
    [T.backstage]: [T.theatre, ...backstageDoors],
    ...Object.fromEntries(lobbyDoors.map((c) => [c, [T.lobby]])),
    ...Object.fromEntries(backstageDoors.map((c) => [c, [T.backstage]])),
  },
  map: {
    early: positions,
    late: positions,
    narrowEarly: narrow,
    narrowLate: narrow,
  },
  position: (s, c, phone) => {
    const doors = lobbyDoors.includes(c)
      ? lobbyDoors
      : backstageDoors.includes(c)
        ? backstageDoors
        : undefined;
    if (!doors) return;
    const index = s.locations
      .filter((l) => doors.includes(l.code))
      .findIndex((l) => l.code === c);
    return (phone ? narrow : positions)[doors[index]];
  },
  validBoard: (s) =>
    s.locations.length === 10 &&
    (s.act === 1 || [0, 1, 2].includes(Number(s.flags.game_strangerVariant))),
  agendas: ["03044", "03045"],
  agendaDoom: [6, 6],
  acts: ["03046", strangers[0], "03048"],
  actClueCost: { 1: { perInvestigator: 3 } },
  actObjective: (stage, n) =>
    stage === 1
      ? "Search the theatre and spend " +
        3 * n +
        " group clues to find the stranger."
      : stage === 2
        ? "Defeat the stranger by investigation or combat."
        : "Defeat the stranger again and resign at the Lobby.",
  encounterDeck: [
    T.rats,
    T.rats,
    T.rats,
    "03084a",
    "03084b",
    "03084c",
    "03084d",
    "03085",
    "03085",
    "03086",
    "03086",
    "03087",
    "03087",
    "03093",
    "03093",
    "03094",
    "03094",
    "03101",
    "03101",
    "03102",
    "03102",
    "03103",
    "03103",
    "01163",
    "01163",
    "01163",
    "01164",
    "01164",
  ],
  extraCards: [T.mask, ...strangers.slice(1)],
  boss: T.emissary,
  fireSetAside: 0,
  introduction: {
    title: "After the performance",
    text: "The audience has vanished and the doors are shut. Search the Balcony, Lobby and Backstage for traces of the stranger. If the Royal Emissary returns, defeating it buys time.",
  },
  outcomes: {
    curtainR1: "The police are warned",
    curtainR2: "An independent investigation",
    curtainNone: "Lost in the theatre",
  },
};
export const chapters: Scenario[] = [
  CURTAIN_CALL,
  UNSPEAKABLE_OATH,
  PALLID_MASK,
];
