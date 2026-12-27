import type { Scenario } from "./scenario";
import type { GameState } from "./types";

export const SPACE = {
  scenario: "02311",
  past: "02312",
  future: "02313",
  breaking: "02314",
  end: "02315",
  world: "02316",
  beyond: "02317",
  close: "02318",
  way: "02319",
  start: "02320",
  edge: "02321",
  time: "02322",
  yog: "02323",
  tear: "02324",
  cascade: "02325",
  bridge: "02326",
  steps: "02327",
  door: "02328",
  traveler: "02329",
  seeker: "02330",
  collapse: "02331",
  wormhole: "02332",
  expanse: "02333",
};
const S = SPACE;
export const atSpace = (s: GameState) => s.scenarioId === S.scenario;
export const extraDimensions = [S.tear, S.cascade, S.bridge, S.steps, S.door];
// These five additional physical copies have independent occupants, clues,
// attachments and doom. Decks, discards and the collection use printed codes.
export const extraCopies = [
  "02324.2",
  "02324.3",
  "02324.4",
  "02325.2",
  "02326.2",
];
export const dimensionPrinting = (code: string) =>
  extraCopies.includes(code) ? code.slice(0, 5) : code;
export const extradimensional = (code: string) =>
  extraDimensions.includes(dimensionPrinting(code));
const locations = [S.start, S.edge, S.time, ...extraDimensions];
const slots = [...locations, ...extraCopies];
export const spaceLinks = (s: GameState, code: string) => {
  const origin = s.locations.find((l) => l.code === code && l.active);
  if (!origin) return [];
  // The reference data omits printed map symbols. In the browser adaptation
  // an Extradimensional location links the origin to either objective.
  return s.locations
    .filter(
      (l) =>
        l.active &&
        l.code !== code &&
        extradimensional(code) !== extradimensional(l.code),
    )
    .map((l) => l.code);
};
function position(
  s: GameState,
  code: string,
  narrow: boolean,
): [number, number] | undefined {
  const sites = s.locations.filter((l) => l.active && extradimensional(l.code));
  if (code === S.start) return narrow ? [50, 10] : [12, 50];
  if (code === S.edge || code === S.time) return narrow ? [50, 90] : [88, 50];
  const i = sites.findIndex((l) => l.code === code);
  if (i < 0) return;
  const cols =
    Math.min(
      narrow ? 3 : sites.length <= 6 ? 2 : 3,
      Math.ceil(sites.length / 3),
    ) || 1;
  const rows = Math.ceil(sites.length / cols);
  const row = Math.floor(i / cols),
    inRow = Math.min(cols, sites.length - row * cols);
  return [
    50 + ((i % cols) - (inRow - 1) / 2) * (narrow ? 32 : 20),
    50 + (row - (rows - 1) / 2) * ((narrow ? 58 : 72) / rows),
  ];
}
export function validSpace(s: GameState) {
  return (
    s.locations.length === slots.length &&
    s.locations.every(
      (l) =>
        slots.includes(l.code) &&
        (l.code !== S.start || (l.active && l.revealed)) &&
        (l.code !== S.edge || l.active === (s.act === 2 || s.act === 3)) &&
        (l.code !== S.time || l.active === (s.act === 4)) &&
        (l.doom === undefined ||
          (l.active &&
            [S.tear, S.bridge].includes(dimensionPrinting(l.code)) &&
            Number.isSafeInteger(l.doom) &&
            l.doom >= 0)),
    )
  );
}
export const LOST_IN_TIME_AND_SPACE: Scenario = {
  code: S.scenario,
  name: "Lost in Time and Space",
  campaign: "The Dunwich Legacy",
  reference: S.scenario,
  start: S.start,
  locations,
  connections: Object.fromEntries(
    locations.map((c) => [
      c,
      locations.filter((t) => extradimensional(c) !== extradimensional(t)),
    ]),
  ),
  map: { early: {}, late: {}, narrowEarly: {}, narrowLate: {} },
  position,
  validBoard: validSpace,
  agendas: [S.past, S.future, S.breaking, S.end],
  agendaDoom: [4, 4, 6, 2],
  acts: [S.world, S.beyond, S.close, S.way],
  actClueCost: {
    1: { perInvestigator: 2 },
    3: { perInvestigator: 3, at: S.edge },
  },
  actObjective: (stage, n) =>
    [
      "Search the encounter deck for locations. Spend " +
        2 * n +
        " group clues to find the Edge of the Universe.",
      "Reach the Edge of the Universe with at least 2 clues.",
      "Spend " +
        3 * n +
        " clues as a group at the Edge of the Universe to close the rift.",
      "Reach Tear Through Time and spend 2 clues each to resign.",
    ][stage - 1],
  encounterDeck: [
    S.tear,
    S.tear,
    S.tear,
    S.tear,
    S.cascade,
    S.cascade,
    S.bridge,
    S.bridge,
    S.steps,
    S.door,
    S.traveler,
    S.traveler,
    S.traveler,
    S.seeker,
    S.seeker,
    S.collapse,
    S.collapse,
    S.collapse,
    S.wormhole,
    S.wormhole,
    S.expanse,
    S.expanse,
    S.expanse,
    "02083",
    "02083",
    "02083",
    "02084",
    "02084",
    "02084",
    "02103",
    "02103",
    "02104",
    "01166",
    "01166",
    "01166",
  ],
  fireSetAside: 0,
  boss: S.yog,
  introduction: {
    title: "Beyond the gate",
    text: "Begin in Another Dimension. Search the encounter deck for paths and follow them to the Edge of the Universe. In this adaptation each Extradimensional location connects the starting point and the current objective.",
  },
  outcomes: {
    lostR1: "A path home",
    lostR3: "Yog-Sothoth defeated",
    lostNone: "Lost beyond the gate",
  },
};
