import type { Scenario } from "./scenario";
import { LOST_IN_TIME_AND_SPACE } from "./lostBoard";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Skill,
  Test,
} from "./types";
export const HOUSE = {
  scenario: "02062",
  club: "02063",
  muscle: "02064",
  chaos: "02065",
  beginner: "02066",
  skin: "02067",
  allIn: "02068",
  fold: "02069",
  luna: "02070",
  lounge: "02071",
  bar: "02072",
  room: "02073",
  hall: "02074",
  gallery: "02075",
  vip: "02076",
  alley: "02077",
  boss: "02078",
  peter: "02079",
  morgan: "02080",
  drinks: "02081",
  suspicions: "02082",
};
const H = HOUSE;
export const doors = [H.gallery, H.vip, H.alley];
export const abominations = ["02103", "02103", "02104"];
export const fear = [
  "01163",
  "01163",
  "01163",
  "01164",
  "01164",
  "01165",
  "01165",
];
const positions: Record<string, [number, number]> = {
  [H.luna]: [15, 18],
  [H.lounge]: [50, 18],
  [H.bar]: [85, 18],
  [H.room]: [16, 49],
  [H.hall]: [50, 49],
  [H.gallery]: [16, 82],
  [H.vip]: [50, 82],
  [H.alley]: [84, 82],
};
export const THE_HOUSE_ALWAYS_WINS: Scenario = {
  code: H.scenario,
  name: "The House Always Wins",
  campaign: "The Dunwich Legacy",
  reference: H.scenario,
  start: H.luna,
  locations: Object.keys(positions),
  connections: {
    [H.luna]: [H.lounge],
    [H.lounge]: [H.luna, H.bar, H.room, H.hall],
    [H.bar]: [H.lounge, H.hall],
    [H.room]: [H.lounge, H.hall],
    [H.hall]: [H.lounge, H.bar, H.room, ...doors],
    ...Object.fromEntries(doors.map((c) => [c, [H.hall]])),
  },
  map: {
    early: positions,
    late: positions,
    narrowEarly: positions,
    narrowLate: positions,
  },
  position: (s, code) =>
    doors.includes(code)
      ? positions[
          doors[
            s.locations
              .filter((l) => doors.includes(l.code))
              .findIndex((l) => l.code === code)
          ]
        ]
      : undefined,
  agendas: [H.club, H.muscle, H.chaos],
  agendaDoom: [4, 3, 7],
  acts: [H.beginner, H.skin, H.allIn],
  actClueCost: {},
  actObjective: (stage, n) =>
    stage === 1
      ? `Collect ${4 * n} group clues to open the Darkened Hall. You can cheat once each round.`
      : stage === 2
        ? `Spend ${2 * n} group clues in the VIP Area to find Dr. Morgan.`
        : "Parley with the person in danger and resign through an exit.",
  encounterDeck: [
    H.drinks,
    H.drinks,
    H.suspicions,
    H.suspicions,
    "02097",
    "02097",
    "02098",
    "02098",
    "02099",
    "02099",
    "02092",
    "02092",
    "02092",
    "02093",
    "02093",
    "02093",
  ],
  extraCards: [
    H.fold,
    H.peter,
    H.morgan,
    ...new Set([...abominations, ...fear]),
  ],
  fireSetAside: 0,
  boss: H.boss,
  introduction: {
    title: "A private club",
    text: "The last lead on Dr. Morgan points to a gambling table. Start at La Bella Luna and gather clues in the Clover Club. The club’s criminals will leave you alone until the alarm is raised.",
  },
  outcomes: {
    houseR1: "An escape without a rescue",
    houseR2: "Dr. Morgan rescued",
    houseR3: "Peter Clover rescued",
    houseR4: "Overrun at the club",
    houseNone: "The investigation ends at the club",
  },
};
export const EXPRESS = {
  scenario: "02159",
  run: "02165",
  start: "02166",
  sleeping: "02172",
  dining: "02173",
  parlor: "02174",
  engine: "02175",
  grappleEngine: "02176",
  encounterEngine: "02177",
  across: "02178",
  passenger: "02179",
  steam: "02180",
  rails: "02181",
  horror: "02182",
  monstrosity: "02183",
};
const X = EXPRESS;
export const passengers = ["02167", "02168", "02169", "02170", "02171"];
export const coaches = [...passengers, X.sleeping, X.dining, X.parlor];
export const engines = [X.engine, X.grappleEngine, X.encounterEngine];
const allCars = [...coaches, ...engines];
export const sorcery = ["02083", "02083", "02083", "02084", "02084", "02084"];
const trainLayout: [number, number][] = [
  [15, 18],
  [38, 18],
  [61, 18],
  [84, 18],
  [84, 68],
  [53, 68],
  [22, 68],
];
const narrowTrain: [number, number][] = [
  [18, 12],
  [50, 12],
  [82, 12],
  [82, 48],
  [50, 48],
  [18, 48],
  [18, 83],
];
export const ESSEX_COUNTY_EXPRESS: Scenario = {
  code: X.scenario,
  name: "Essex County Express",
  campaign: "The Dunwich Legacy",
  reference: X.scenario,
  start: passengers[0],
  locations: allCars,
  connections: Object.fromEntries(
    allCars.map((c) => [c, allCars.filter((other) => other !== c)]),
  ),
  map: { early: {}, late: {}, narrowEarly: {}, narrowLate: {} },
  position: (s, code, narrow) =>
    (narrow ? narrowTrain : trainLayout)[
      s.locations.findIndex((l) => l.code === code)
    ],
  validBoard: (s) =>
    s.locations.length === 7 &&
    s.locations.every(
      (l, i) =>
        (i === 6 ? engines : coaches).includes(l.code) &&
        l.active === i >= [0, 1, 2, 4, 6, 6][s.agenda - 1] &&
        (l.passengers === undefined ||
          (l.active &&
            Number.isInteger(l.passengers) &&
            l.passengers >= 0 &&
            l.passengers <= 3)),
    ),
  agendas: ["02160", "02161", "02162", "02163", "02164"],
  agendaDoom: [4, 3, 4, 3, 3],
  acts: [X.run, X.start],
  actClueCost: {},
  actObjective: (stage) =>
    stage === 1
      ? "Clear each car of clues to open the next one. Reach the Engine Car before the rear cars disappear."
      : "Discover every clue in the Engine Car to restart the train.",
  encounterDeck: [
    X.passenger,
    X.passenger,
    X.passenger,
    X.steam,
    X.steam,
    X.steam,
    X.rails,
    X.rails,
    X.rails,
    X.horror,
    X.horror,
    X.monstrosity,
    X.monstrosity,
    ...sorcery,
    ...fear,
    "01166",
    "01166",
    "01166",
    "01169",
    "01169",
    "01169",
    "01170",
    "01171",
    "01171",
  ],
  extraCards: [X.across],
  fireSetAside: 0,
  boss: X.monstrosity,
  introduction: {
    title: "A train out of Arkham",
    text: "The tracks twist away into the sky. Search the six cars in order and start the engine. When the agenda advances, anyone still in a disappearing car is lost.",
  },
  outcomes: {
    expressR1: "The train pulls through",
    expressR2: "Out of time",
    expressNone: "Lost with the train",
  },
};
export const chapters: Scenario[] = [
  THE_HOUSE_ALWAYS_WINS,
  ESSEX_COUNTY_EXPRESS,
  LOST_IN_TIME_AND_SPACE,
];
export type TrainRules = {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(s: GameState, text: string, tone?: "good" | "bad" | "story"): void;
  shuffle<T>(s: GameState, a: T[]): T[];
  spawn(
    s: GameState,
    code: string,
    target?: string,
    id?: string,
    drawn?: boolean,
  ): void;
  engageEnemy(s: GameState, en: Enemy, actor: string): void;
  readyEnemy(s: GameState, en: Enemy): void;
  makeRoom(s: GameState, code: string, continuation: Effect): boolean;
  discardEnemy(s: GameState, en: Enemy): void;
  discardAttachment(s: GameState, id?: string): void;
  locationClues(code: string, size: number): number;
  focus(s: GameState, code: string): void;
  elimination(s: GameState, status: "defeated" | "resigned"): void;
  endTurn(s: GameState): void;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
  testTokenModifier(
    s: GameState,
    token: string,
    p: Investigator,
    t: Test,
  ): number;
  placeDoom(s: GameState, en: Enemy): boolean;
  finish(s: GameState, result: string): void;
  hard(s: GameState): boolean;
};
export interface TrainAction {
  kind: string;
  target?: string;
  label: string;
  fast?: boolean;
  blocked?: string;
}
