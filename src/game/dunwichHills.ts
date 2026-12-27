import type { Scenario } from "./scenario";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Skill,
  Test,
  TimingGroup,
} from "./types";

/** Map topology and initial mixes are local campaign choices. The supplied
 * catalog gives the cards and quantities, but no separate setup guide. */
export const U = {
  scenario: "02236",
  one: "02237",
  two: "02238",
  three: "02239",
  script: "02240",
  destroy: "02241",
  hounds: "02242",
  village: "02243",
  trees: "02244",
  glen: "02245",
  rain: "02246",
  bait: "02247",
  sand: "02248",
  heath: "02249",
  paint: "02250",
  ruins: "02251",
  fog: "02252",
  mud: "02253",
  formula: "02254",
  brood: "02255",
  tower: "02256",
  ruin: "02257",
  attention: "02258",
  tracks: "02259",
  powder: "02219",
};
export const HILL_PAIRS = [
  [U.hounds, U.village],
  [U.trees, U.glen],
  [U.rain, U.bait],
  [U.sand, U.heath],
  [U.paint, U.ruins],
  [U.fog, U.mud],
];
const roads = [
  [1, 5],
  [0, 2, 4],
  [1, 3],
  [2, 4],
  [1, 3, 5],
  [0, 4],
];
const points: [number, number][] = [
  [16, 21],
  [50, 21],
  [84, 21],
  [84, 79],
  [50, 79],
  [16, 79],
];
const hillMap = Object.fromEntries(
  HILL_PAIRS.flatMap((pair, i) => pair.map((code) => [code, points[i]])),
);
const staticBoard = (map: Record<string, [number, number]>) => ({
  early: map,
  late: map,
  narrowEarly: map,
  narrowLate: map,
});
function mix(...pairs: [string, number][]) {
  return pairs.flatMap(([code, count]) => Array<string>(count).fill(code));
}
export const UNDIMENSIONED: Scenario = {
  code: U.scenario,
  reference: U.scenario,
  name: "Undimensioned and Unseen",
  campaign: "The Dunwich Legacy",
  start: U.hounds,
  locations: HILL_PAIRS.flat(),
  connections: Object.fromEntries(
    HILL_PAIRS.flatMap((pair, i) =>
      pair.map((c) => [c, roads[i].flatMap((j) => HILL_PAIRS[j])]),
    ),
  ),
  map: staticBoard(hillMap),
  validBoard: (s) =>
    s.locations.length === 6 &&
    HILL_PAIRS.every(
      (pair) =>
        s.locations.filter((l) => pair.includes(l.code) && l.active).length ===
        1,
    ) &&
    Number.isInteger(s.unseen?.setAside) &&
    s.unseen!.setAside >= 0 &&
    s.unseen!.setAside <= 5,
  agendas: [U.one, U.two, U.three],
  agendaDoom: [5, 6, 7],
  acts: [U.script, U.destroy],
  actClueCost: {},
  actObjective: (act, size) =>
    act === 1
      ? `Bring ${2 * size} group clues to Whateley Ruins to obtain the Esoteric Formula.`
      : "Track the Brood. Put clues on each creature and attack with Esoteric Formula.",
  encounterDeck: mix(
    [U.tower, 4],
    [U.ruin, 3],
    [U.attention, 2],
    [U.tracks, 2],
    ["02088", 2],
    ["02089", 2],
    ["02090", 3],
    ["02091", 2],
    ["02094", 2],
    ["02095", 2],
    ["02096", 2],
    ["01162", 3],
    ["01163", 3],
  ),
  extraCards: [U.formula, U.powder],
  boss: U.brood,
  fireSetAside: 0,
  introduction: {
    title: "Tracks across the valley",
    text: "Buildings collapse under unseen weight. Start in Dunwich Village, gather clues and take them to Whateley Ruins. Once you know the formula, use the village and countryside to make the creatures easier to hit.",
  },
  outcomes: {
    unseenR1: "The creatures escape",
    unseenR2: "The Brood is destroyed",
  },
};
export const D = {
  scenario: "02274",
  one: "02275",
  two: "02276",
  path: "02277",
  absent: "02278",
  healthy: "02279",
  wounded: "02280",
  gate: "02281",
  base: "02282",
  ascending: "02283",
  peak: "02284",
  woods: "02285",
  glade: "02286",
  destroyed: "02287",
  spring: "02288",
  gap: "02289",
  tear: "02290",
  uprooted: "02291",
  memories: "02292",
  bishop: "02293",
  devotee: "02294",
  shoggoth: "02295",
  rites: "02296",
  spaces: "02297",
  vortex: "02298",
};
export const SENTINEL = [D.base, D.ascending, D.peak];
export const DIVERGING = [D.woods, D.glade, D.destroyed, D.spring];
export const ALTERED = [D.gap, D.tear, D.uprooted, D.memories];
export function hillVersion(s: GameState) {
  const fate = s.campaign.dunwich?.silasFate;
  return fate === "restored" || fate === "banished"
    ? D.absent
    : fate === "defeated"
      ? D.wounded
      : D.healthy;
}
const summitMap: Record<string, [number, number]> = {
  [D.base]: [50, 84],
  [D.ascending]: [50, 50],
  [D.peak]: [50, 16],
};
export const DOOM_AWAITS: Scenario = {
  code: D.scenario,
  reference: D.scenario,
  name: "Where Doom Awaits",
  campaign: "The Dunwich Legacy",
  start: D.base,
  locations: [...SENTINEL, ...DIVERGING, ...ALTERED],
  connections: {
    [D.base]: [D.ascending, ...DIVERGING],
    [D.ascending]: [D.base, D.peak, ...ALTERED],
    [D.peak]: [D.ascending],
    ...Object.fromEntries(DIVERGING.map((c) => [c, [D.base]])),
    ...Object.fromEntries(ALTERED.map((c) => [c, [D.ascending]])),
  },
  map: staticBoard(summitMap),
  position(s, code) {
    if (SENTINEL.includes(code)) return summitMap[code];
    const group = ALTERED.includes(code) ? ALTERED : DIVERGING;
    const index = s.locations
      .filter((l) => l.active && group.includes(l.code))
      .findIndex((l) => l.code === code);
    if (index < 0) return;
    return [[30, 70, 10, 90][index], group === ALTERED ? 42 : 80];
  },
  validBoard: (s) =>
    s.locations.length === 11 &&
    SENTINEL.every((c) => s.locations.some((l) => l.code === c && l.active)) &&
    s.locations.some((l) => l.code === D.base && l.revealed) &&
    s.locations.every((l) => l.active || (!l.revealed && !l.clues && !l.doom)),
  agendas: [D.one, D.two],
  agendaDoom: [12, 10],
  acts: [D.path, D.healthy, D.gate],
  actClueCost: {},
  actObjective: (act, n) =>
    act === 1
      ? `Investigate the Base to find paths. Collect ${2 * n} clues to reveal Ascending Path.`
      : act === 2
        ? `Find Altered Paths and spend ${2 * n} group clues to reach Sentinel Peak.`
        : `Spend ${2 * n} group clues at Sentinel Peak to advance through the gate.`,
  encounterDeck: mix(
    [D.devotee, 2],
    [D.shoggoth, 1],
    [D.rites, 3],
    [D.spaces, 3],
    [D.vortex, 3],
    ["02083", 3],
    ["02084", 3],
    ["02085", 2],
    ["02086", 3],
    ["02087", 1],
    ["02100", 2],
    ["02101", 2],
    ["02102", 2],
    ["02103", 2],
    ["02104", 1],
  ),
  extraCards: [D.absent, D.wounded],
  boss: D.bishop,
  fireSetAside: 0,
  introduction: {
    title: "The hidden road",
    text: "The trail on Sentinel Hill keeps shifting. Use each hillside’s investigation ability to uncover paths. The first clues reveal a route higher up. Look for more clues on the altered paths, then regroup at the summit.",
  },
  outcomes: {
    sentinelR1: "Through the gate",
    sentinelR2: "The ritual succeeds",
  },
};
export const chapters: Scenario[] = [UNDIMENSIONED, DOOM_AWAITS];

export interface HillsRules {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(
    s: GameState,
    text: string,
    tone?: "neutral" | "good" | "bad" | "story",
  ): void;
  party(s: GameState): Investigator[];
  survivors(s: GameState): Investigator[];
  instance(s: GameState, code: string): Instance;
  shuffle<T>(s: GameState, cards: T[]): T[];
  spawn(s: GameState, code: string, at?: string, id?: string): void;
  discardEnemy(s: GameState, en: Enemy): void;
  ordered(
    s: GameState,
    title: string,
    groups: TimingGroup[],
    actor?: string,
  ): void;
  distance(s: GameState, a: string, b: string): number;
  availableConnections(s: GameState, from: string): string[];
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
  placeDoom(s: GameState, target: { doom?: number }, amount?: number): boolean;
  effectiveShroud(l: Location): number;
  locationClues(code: string, size: number): number;
  revealLocation(s: GameState, code: string): void;
  discardTop(s: GameState, p: Investigator, n: number): Instance[];
  finish(s: GameState, result: string): void;
}
export type HillAction = {
  kind: string;
  label: string;
  target?: string;
  blocked?: string;
};
export const hillEffect = (
  kind: string,
  extra: Partial<Effect> = {},
): Effect => ({ kind, ...extra });
export function hillPrompt(
  s: GameState,
  r: HillsRules,
  title: string,
  description: string,
  choices: Choice[],
) {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, title, description, choices);
}
export function stepToward(
  s: GameState,
  r: HillsRules,
  en: Enemy,
  destination: string,
) {
  const n = r.distance(s, en.location, destination);
  if (!n || !Number.isFinite(n)) return [];
  return r
    .availableConnections(s, en.location)
    .filter((at) => r.distance(s, at, destination) === n - 1);
}
