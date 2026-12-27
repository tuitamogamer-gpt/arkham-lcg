import { DEVOURER, devourerAwake, WOODS, ritualProgress } from "./devourer";
import { chapters as scholar } from "./dunwichScholar";
import { chapters as train, EXPRESS } from "./dunwichTrain";
import { chapters as hills, hillVersion } from "./dunwichHills";
import { chapters as stage, atCurtain, strangerCode } from "./carcosaStage";
import { atOath, oathActTwo } from "./oathBoard";
import { chapters as guests } from "./carcosaGuests";
import { atParis, conviction } from "./phantomBoard";
import {
  chapters as shores,
  firstSide,
  secondSide,
  riseDeck,
  riseObjective,
  DIM,
  dimObjective,
} from "./carcosaShores";
import { GATHERING } from "./gathering";
import { MIDNIGHT_MASKS } from "./midnightMasks";
import type { GameState } from "./types";
const C = (n: number) => String(12000 + n);

// Scenario boards, encounter quantities and story decks are shared by the
// engine, the table, replay validation and the spoiler boundary.
export const SPREADING_FLAMES = {
  code: C(105),
  name: "Spreading Flames",
  campaign: "Brethren of Ash",
  start: C(113),
  locations: [C(113), C(117), C(116), C(118), C(119), C(120)],
  connections: {
    [C(113)]: [C(117)],
    [C(117)]: [C(113), C(116)],
    [C(116)]: [C(117), C(118), C(119), C(120)],
    [C(118)]: [C(116)],
    [C(119)]: [C(116)],
    [C(120)]: [C(116)],
  } as Record<string, string[]>,
  /** Map positions in percent per act, desktop and narrow screens. */
  map: {
    early: { [C(113)]: [18, 50], [C(117)]: [50, 50], [C(116)]: [82, 50] },
    late: {
      [C(117)]: [12, 50],
      [C(116)]: [39, 50],
      [C(118)]: [65, 24],
      [C(119)]: [65, 76],
      [C(120)]: [89, 50],
    },
    narrowEarly: { [C(113)]: [50, 17], [C(117)]: [50, 50], [C(116)]: [50, 83] },
    narrowLate: {
      [C(117)]: [24, 17],
      [C(116)]: [50, 50],
      [C(118)]: [76, 17],
      [C(119)]: [24, 83],
      [C(120)]: [76, 83],
    },
  } as Record<string, Record<string, [number, number]>>,
  agendas: [C(106), C(107), C(108)],
  agendaDoom: [3, 5, 10],
  acts: [C(109), C(110), C(111), C(112)],
  /** Group clue cost per investigator, and where it must be paid. */
  actClueCost: {
    1: { perInvestigator: 2 },
    3: { perInvestigator: 3, at: C(120) },
  } as Record<number, { perInvestigator: number; at?: string }>,
  actObjective: (act: number, partySize: number) =>
    [
      `Find ${2 * partySize} clues as a group. Advance at the end of the round.`,
      "Get every surviving investigator to Miskatonic Quad.",
      `Bring ${3 * partySize} group clues to Orne Library at the end of the round.`,
      "Defeat the Servant of Flame. Spend group clues to deal damage.",
    ][act - 1],
  encounterDeck: [
    121, 121, 122, 122, 123, 123, 123, 124, 124, 124, 125, 125, 126, 126, 127,
    127, 128, 128, 130, 130, 131, 131, 132, 132,
  ].map(C),
  fireSetAside: 5,
  boss: C(114),
  quad: C(116),
  dormitories: C(117),
  library: C(120),
  fire: C(129),
  reference: C(105),
};
type Board = Record<string, [number, number]>;
function staticBoard(points: Board) {
  return {
    early: points,
    late: points,
    narrowEarly: points,
    narrowLate: points,
  };
}

/** Both printings of each district have the same printed connections.
 * Setup chooses just one of each pair. */
const districts: Record<string, string[]> = {
  [C(145)]: [149, 150].map(C),
  [C(146)]: [149, 150].map(C),
  [C(147)]: [153, 155, 156].map(C),
  [C(148)]: [153, 155, 156].map(C),
  [C(149)]: [145, 146, 155, 156].map(C),
  [C(150)]: [145, 146, 151, 152].map(C),
  [C(151)]: [150, 152, 153, 155, 156].map(C),
  [C(152)]: [150, 151].map(C),
  [C(153)]: [147, 148, 151, 154].map(C),
  [C(154)]: [153].map(C),
  [C(155)]: [147, 148, 149, 151].map(C),
  [C(156)]: [147, 148, 149, 151].map(C),
};
export const SUSPECTS = [139, 140, 141, 142, 143, 144].map(C);
export const SMOKE_AND_MIRRORS = {
  code: C(133),
  name: "Smoke and Mirrors",
  campaign: "Brethren of Ash",
  reference: C(133),
  start: C(151),
  locations: Object.keys(districts),
  connections: districts,
  map: staticBoard({
    [C(149)]: [16, 17],
    [C(145)]: [50, 17],
    [C(146)]: [50, 17],
    [C(150)]: [84, 17],
    [C(155)]: [16, 50],
    [C(156)]: [16, 50],
    [C(151)]: [50, 50],
    [C(152)]: [84, 50],
    [C(147)]: [16, 83],
    [C(148)]: [16, 83],
    [C(153)]: [50, 83],
    [C(154)]: [84, 83],
  }),
  agendas: [134, 135].map(C),
  agendaDoom: [10, 8],
  acts: [C(136)],
  actClueCost: {} as typeof SPREADING_FLAMES.actClueCost,
  actObjective: (_act: number, size: number) =>
    `Spend ${2 * size} group clues to uncover a suspect here. Resolve 6 Elite enemies.`,
  encounterDeck: [
    157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167,
  ].flatMap((n) => Array(n === 166 ? 3 : 2).fill(C(n)) as string[]),
  fireSetAside: 0,
  boss: C(138),
};

export const TUNNELS = [183, 184, 185, 186, 187].map(C);
export const QUEEN_OF_ASH = {
  code: C(168),
  name: "Queen of Ash",
  campaign: "Brethren of Ash",
  reference: C(168),
  start: C(182),
  locations: [C(182), ...TUNNELS, C(174), C(175)],
  connections: {
    [C(182)]: TUNNELS,
    [C(174)]: [...TUNNELS, C(175)],
    [C(175)]: [C(174)],
    ...Object.fromEntries(TUNNELS.map((code) => [code, [C(182), C(174)]])),
  } as Record<string, string[]>,
  map: staticBoard({
    [C(182)]: [23, 50],
    [C(174)]: [72, 50],
    [C(175)]: [89, 83],
    [C(183)]: [16, 17],
    [C(184)]: [50, 17],
    [C(185)]: [84, 17],
    [C(186)]: [16, 83],
    [C(187)]: [50, 83],
  }),
  agendas: [169, 170, 171].map(C),
  // The special agenda replaces both decks. It has no doom threshold.
  agendaDoom: [6, 10, 0],
  acts: [172, 173].map(C),
  actClueCost: {} as typeof SPREADING_FLAMES.actClueCost,
  actObjective: (act: number, size: number) =>
    act === 1
      ? `Collect ${3 * size} group clues and enter Underground Cistern.`
      : "Defeat Elokoss or place 5 clues on her. The sluice valve is a last resort.",
  encounterDeck: [
    121, 121, 122, 122, 130, 130, 176, 176, 188, 188, 188, 189, 190, 190, 191,
    191, 192, 192, 193, 193, 194, 194, 195, 195,
  ].map(C),
  fireSetAside: 5,
  boss: C(179),
};

export interface Scenario {
  extraCards?: string[];
  validBoard?: (s: GameState) => boolean;
  position?: (
    s: GameState,
    code: string,
    narrow: boolean,
  ) => [number, number] | undefined;
  introduction?: { title: string; text: string };
  outcomes?: Record<string, string>;
  code: string;
  name: string;
  campaign: string;
  reference: string;
  start: string;
  locations: string[];
  connections: Record<string, string[]>;
  map: Record<string, Board>;
  agendas: string[];
  agendaDoom: number[];
  acts: string[];
  actClueCost: Record<
    number,
    { perInvestigator: number; at?: string; fixed?: number }
  >;
  actObjective: (act: number, size: number) => string;
  encounterDeck: string[];
  fireSetAside: number;
  boss: string;
}
export const CHAPTERS: Scenario[] = [
  SPREADING_FLAMES,
  SMOKE_AND_MIRRORS,
  QUEEN_OF_ASH,
  GATHERING,
  MIDNIGHT_MASKS,
  DEVOURER,
  ...[...scholar, ...train, ...hills].sort((a, b) =>
    a.code.localeCompare(b.code),
  ),
  ...[...stage, ...guests, ...shores].sort((a, b) =>
    a.code.localeCompare(b.code),
  ),
];
export const campaignChapters = (s: { scenarioId?: string }) =>
  CHAPTERS.filter((sc) => sc.campaign === scenarioFor(s).campaign);
export const chapterNumber = (s: { scenarioId?: string }) =>
  campaignChapters(s).indexOf(scenarioFor(s)) + 1;
export const chapterNumeral = (s: { scenarioId?: string }) =>
  ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][chapterNumber(s) - 1] ||
  String(chapterNumber(s));
export function scenarioFor(s: { scenarioId?: string }): Scenario {
  return CHAPTERS.find((sc) => sc.code === s.scenarioId) || SPREADING_FLAMES;
}
export const continuingParty = (s: GameState) =>
  s.partyOrder.filter((id) => !s.campaign.killed?.includes(id));
export function nextScenario(s: GameState) {
  if (s.status === "resolution" && !continuingParty(s).length) return;
  return campaignChapters(s)[chapterNumber(s)];
}
export const agendaDoomLimit = (agenda: number, scenarioId?: string) => {
  const limits = scenarioFor({ scenarioId }).agendaDoom;
  return limits[Math.min(agenda, limits.length) - 1];
};
export const ritualAwake = (s: GameState) =>
  s.scenarioId === C(168) && s.agenda === 3;
export const agendaCode = (s: GameState, stage = s.agenda) =>
  s.rise ? riseDeck(s, firstSide(s), stage) : scenarioFor(s).agendas[stage - 1];
export const actCode = (s: GameState, stage = s.act) =>
  s.dim && stage === 2
    ? DIM.search[s.dim.version - 1]
    : atParis(s) && conviction(s)
      ? stage === 1
        ? "03205"
        : "03207"
      : s.rise
        ? riseDeck(s, secondSide(s), stage)
        : atCurtain(s) && stage === 2
          ? strangerCode(s)
          : atOath(s) && stage === 2
            ? oathActTwo(s)
            : s.catacombs?.route === "passage" && stage === 3
              ? "03246"
              : s.scenarioId === "02274" && stage === 2
                ? hillVersion(s)
                : s.scenarioId === "02118" && stage === 2 && s.museum?.broken
                  ? "02124"
                  : s.scenarioId === "02062" &&
                      stage === 3 &&
                      s.campaign.dunwich?.activityCompleted
                    ? "02069"
                    : devourerAwake(s)
                      ? agendaCode(s)
                      : ritualAwake(s)
                        ? C(171)
                        : scenarioFor(s).acts[stage - 1];
export const chapterObjective = (s: GameState) =>
  s.catacombs?.route === "gate"
    ? "Bring every investigator to the Gate to Hell before the Catacombs collapse."
    : s.catacombs?.route === "passage"
      ? "Bring every investigator to Blocked Passage. Its forced ability is inactive."
      : s.dim
        ? dimObjective(s)
        : atParis(s) && conviction(s) && s.act === 2
          ? "Survive the third night. Spend group clues once per round to evade the Organist or add agenda doom."
          : s.rise
            ? riseObjective(s)
            : devourerAwake(s)
              ? "Defeat Umôrdhoth. An investigator with Lita Chantler may sacrifice her here."
              : s.scenarioId === DEVOURER.code && s.act === 3
                ? `${ritualProgress(s)} / ${2 * s.partyOrder.length} · ${DEVOURER.actObjective(3, s.partyOrder.length)}`
                : ritualAwake(s)
                  ? "Defeat Elokoss. Each doom now deals 1 direct damage to everyone."
                  : scenarioFor(s).actObjective(s.act, s.partyOrder.length);

/** All unrevealed Sewer Tunnels have the same triangle. Two lose their
 * connection to the Cistern once their individual symbols are revealed. */
export function linkedOnBoard(s: GameState, from: string, to: string) {
  if (s.altar && (from === "02214" || to === "02214"))
    return (from === "02214" ? to : from) === s.altar.chamberFrom;
  if (s.scenarioId === EXPRESS.scenario) {
    const a = s.locations.findIndex((l) => l.active && l.code === from);
    const b = s.locations.findIndex((l) => l.active && l.code === to);
    return a >= 0 && b >= 0 && Math.abs(a - b) === 1;
  }
  const tunnel = from === C(174) ? to : to === C(174) ? from : "";
  return !(
    [C(184), C(186)].includes(tunnel) &&
    s.locations.some((l) => l.code === tunnel && l.revealed)
  );
}
export function mapPosition(s: GameState, code: string, narrow: boolean) {
  const scenario = scenarioFor(s);
  const override = scenario.position?.(s, code, narrow);
  if (override) return override;
  const board = scenario.map;
  const early = s.scenarioId === GATHERING.code ? s.act === 1 : s.act <= 2;
  const positions = narrow
    ? early
      ? board.narrowEarly
      : board.narrowLate
    : early
      ? board.early
      : board.late;
  const variants = s.scenarioId === DEVOURER.code ? WOODS : TUNNELS;
  const slots = s.locations.filter((l) => variants.includes(l.code));
  const index = slots.findIndex((l) => l.code === code);
  return positions[index < 0 ? code : variants[index]] || [50, 50];
}
