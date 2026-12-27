import type { Scenario } from "./scenario";
import type { GameState } from "./types";
/** The locally supplied collection provides card fronts and reverses. It
 * has no map or campaign guide, so these maps and initial mixes are local. */
export const B = {
  scenario: "03274",
  tide1: "03275",
  tide2: "03276a",
  tide2Open: "03276b",
  tide3: "03277",
  ritual1: "03278",
  ritual2: "03279a",
  ritual2Open: "03279b",
  ritual3: "03280",
  below: "03281",
  above: "03282",
  porte: "03283",
  rue: "03284",
  wallPain: "03285",
  wallIcons: "03286",
  northPain: "03287",
  northEasier: "03288",
  omen: "03289",
  cultist: "03290",
  church: "03291",
  choirHeal: "03292",
  choirSoothe: "03293",
  cloister: "03294",
  hall: "03295",
  chapel: "03296",
  chapelClosed: "03297",
  tower: "03298",
  towerClosed: "03299",
  terror: "03300",
  rift: "03301",
  flood: "03302",
  worlds: "03303",
  ashleigh: "03069b",
  beast: "03088",
};
export const island = [
  [B.porte],
  [B.rue],
  [B.wallPain, B.wallIcons],
  [B.northPain, B.northEasier],
  [B.omen, B.cultist],
  [B.church],
  [B.choirHeal, B.choirSoothe],
  [B.cloister],
  [B.hall],
  [B.chapel, B.chapelClosed],
  [B.tower, B.towerClosed],
];
const roads = [
  [1, 2],
  [0, 3, 4],
  [0, 4],
  [1, 4],
  [1, 2, 3, 5],
  [4, 6, 7, 8],
  [5, 7, 8],
  [5, 6, 9],
  [5, 6, 10],
  [7],
  [8],
];
const coords: [number, number][] = [
  [50, 90],
  [27, 84],
  [73, 78],
  [9, 64],
  [43, 66],
  [50, 43],
  [50, 16],
  [26, 38],
  [74, 38],
  [10, 16],
  [90, 16],
];
function mapOf(groups: string[][], coordinates: [number, number][]) {
  const all = Object.fromEntries(
    groups.flatMap((group, i) => group.map((c) => [c, coordinates[i]])),
  );
  return { early: all, late: all, narrowEarly: all, narrowLate: all };
}
function connections(groups: string[][], routes: number[][]) {
  return Object.fromEntries(
    groups.flatMap((group, i) =>
      group.map((c) => [c, routes[i].flatMap((n) => groups[n])]),
    ),
  );
}
const mix = (...sets: [string, number][]) =>
  sets.flatMap(([c, n]) => Array<string>(n).fill(c));
export type AgendaSide = "a" | "c";
export const riseDeck = (
  s: GameState,
  side: AgendaSide,
  stage = s.rise![side],
) => {
  const flood = s.rise?.mode === "flood";
  return side === "a"
    ? [B.tide1, flood ? B.tide2Open : B.tide2, flood ? B.below : B.tide3][
        stage - 1
      ]
    : [
        B.ritual1,
        flood ? B.ritual2 : B.ritual2Open,
        flood ? B.ritual3 : B.above,
      ][stage - 1];
};
export const riseIsAct = (s: GameState, side: AgendaSide) =>
  s.rise?.[side] === 3 && s.rise.mode === (side === "a" ? "flood" : "vortex");
export const firstSide = (s: GameState): AgendaSide =>
  riseIsAct(s, "a") ? "c" : "a";
export const secondSide = (s: GameState): AgendaSide =>
  firstSide(s) === "a" ? "c" : "a";
export const riseObjective = (s: GameState) => {
  const r = s.rise!;
  const goal = riseIsAct(s, "a")
    ? "Clear the Chapel and gather there."
    : riseIsAct(s, "c")
      ? "Clear the Tower and gather there."
      : s.locations.some((l) => l.code === B.church && l.revealed)
        ? "Advance an agenda to stage 3 and seek the open path."
        : `Bring ${3 * s.partyOrder.length} clues to Broken Steps to open the Abbey Church.`;
  return (
    goal +
    (r.guide ? " · Guide found" : "") +
    (r.key ? " · Tower key found" : "")
  );
};
export const BLACK_STARS: Scenario = {
  code: B.scenario,
  reference: B.scenario,
  name: "Black Stars Rise",
  campaign: "The Path to Carcosa",
  start: B.porte,
  locations: island.flat(),
  map: mapOf(island, coords),
  connections: connections(island, roads),
  agendas: [B.tide1, B.tide2, B.tide3],
  agendaDoom: [5, 6, 8],
  acts: [B.ritual1, B.ritual2, B.ritual3],
  actClueCost: {},
  actObjective: () =>
    "Investigate the island. One of the two agendas conceals a way to Carcosa.",
  validBoard: (s) =>
    !!s.rise &&
    ["flood", "vortex"].includes(s.rise.mode) &&
    [s.rise.a, s.rise.c].every(
      (n) => Number.isInteger(n) && n >= 1 && n <= 3,
    ) &&
    [s.rise.tide, s.rise.ritual].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) &&
    s.rise.tide + s.rise.ritual === s.doom &&
    [s.rise.key, s.rise.guide].every(
      (flag) => flag === undefined || typeof flag === "boolean",
    ) &&
    (!riseIsAct(s, "a") || s.rise.tide === 0) &&
    (!riseIsAct(s, "c") || s.rise.ritual === 0) &&
    s.agenda === s.rise[firstSide(s)] &&
    s.act === s.rise[secondSide(s)] &&
    s.locations.length === island.length &&
    island.every((pair, i) =>
      s.locations.some(
        (l) =>
          pair.includes(l.code) &&
          l.active ===
            (i < 6 || !!s.locations.find((x) => x.code === B.church)?.revealed),
      ),
    ) &&
    s.locations.some(
      (l) => l.code === (s.rise!.mode === "flood" ? B.chapel : B.chapelClosed),
    ) &&
    s.locations.some(
      (l) => l.code === (s.rise!.mode === "vortex" ? B.tower : B.towerClosed),
    ),
  encounterDeck: mix(
    [B.flood, 3],
    [B.worlds, 3],
    ["01166", 3],
    ["03086", 2],
    ["03087", 2],
    ["03090", 2],
    ["03091", 2],
    ["03092", 2],
    ["03098", 3],
    ["03099", 1],
    ["03100", 2],
    ["03104", 2],
    ["03105", 1],
  ),
  boss: B.beast,
  extraCards: [
    B.tide2Open,
    B.ritual2Open,
    B.below,
    B.above,
    B.terror,
    B.rift,
    B.ashleigh,
    "03059",
  ],
  fireSetAside: 0,
  introduction: {
    title: "Two threats on Mont Saint-Michel",
    text: "The tide is rising and a ritual is under way. Choose which agenda receives doom. Each compares its own doom plus doom on other cards against its threshold. Advancing one clears the shared doom but leaves the other agenda’s tokens intact. The correct route is hidden in one of the decks.",
  },
  outcomes: {
    riseR1: "The path below",
    riseR2: "The path above",
    riseR3: "The stars align",
  },
};
export const DIM = {
  scenario: "03316",
  coils: "03317",
  drowns: "03318",
  dies: "03319",
  lost: "03320",
  search: ["03321a", "03322a", "03323a"],
  pallid: "03321b",
  king: "03324",
  shore: "03325",
  plains: ["03326a", "03326c"],
  ruins: ["03327a", "03327c", "03327e"],
  streets: ["03328e", "03328c", "03328a"],
  depths: ["03329a", "03329c"],
  spires: "03330",
  palace: "03331",
  yellow: "03332",
  lord: "03333",
  tattered: "03334",
  creature: "03335",
  winged: "03336",
  curse: "03337",
  realm: "03338",
  final: "03339",
  traitor: "03340",
  torture: "03341",
  murder: "03342",
  mask: "03059",
  beast: "03088",
};
export const city = [
  [DIM.shore],
  DIM.plains,
  DIM.ruins,
  DIM.streets,
  DIM.depths,
  [DIM.spires],
  [DIM.palace],
];
export const stories: Record<string, string> = {
  "03325": "03325b",
  "03326a": "03326b",
  "03326c": "03326d",
  "03327a": "03327b",
  "03327c": "03327d",
  "03327e": "03327f",
  "03328a": "03328b",
  "03328c": "03328d",
  "03328e": "03328f",
  "03329a": "03329b",
  "03329c": "03329d",
  "03330": "03330b",
  "03331": "03331b",
};
export const isHastur = (code: string) =>
  [DIM.yellow, DIM.tattered, DIM.lord].includes(code);
export const dimObjective = (s: GameState) => {
  const x = s.dim!;
  if (s.act === 1)
    return `Collect ${2 * s.partyOrder.length} group clues to find the stranger.`;
  if (s.act === 2)
    return [
      "The lead investigator must spend 3 actions at the stranger’s location.",
      "Investigate the stranger using his printed action to defeat him.",
      "Defeat the stranger with damage.",
    ][x.version - 1];
  const king = s.enemies.find((e) => isHastur(e.code));
  const purpose = x.secret
    ? "The secret is known. Defeat Hastur."
    : (king?.damage || 0) < 5 * s.partyOrder.length
      ? `Inflict ${5 * s.partyOrder.length} damage on Hastur, then flip the Palace.`
      : "Clear and flip the Palace to learn the secret.";
  return purpose + " Clear a location to flip it and resolve its story.";
};
const dimCarcosa: Scenario = {
  code: DIM.scenario,
  name: "Dim Carcosa",
  campaign: "The Path to Carcosa",
  reference: DIM.scenario,
  start: DIM.shore,
  locations: city.flat(),
  connections: connections(city, [
    [1, 2, 4],
    [0, 2, 5],
    [0, 1, 3],
    [2, 4, 5, 6],
    [0, 3, 6],
    [1, 3, 6],
    [3, 4, 5],
  ]),
  map: mapOf(city, [
    [50, 86],
    [16, 74],
    [46, 58],
    [52, 32],
    [84, 68],
    [16, 28],
    [84, 22],
  ]),
  agendas: [DIM.coils, DIM.drowns, DIM.dies],
  agendaDoom: [7, 7, 9],
  acts: [DIM.lost, DIM.search[0], DIM.king],
  actClueCost: { 1: { perInvestigator: 2 } },
  actObjective: () => "Learn the secret at the Palace of the King.",
  encounterDeck: mix(
    [DIM.creature, 1],
    [DIM.winged, 1],
    [DIM.curse, 3],
    [DIM.realm, 2],
    [DIM.final, 1],
    [DIM.traitor, 1],
    [DIM.torture, 1],
    [DIM.murder, 1],
    ["03084a", 1],
    ["03084b", 1],
    ["03084c", 1],
    ["03084d", 1],
    ["03085", 2],
    ["03086", 2],
    ["03087", 2],
    ["03089", 2],
    ["03090", 2],
    ["03091", 2],
    ["03092", 2],
    ["01166", 3],
  ),
  extraCards: [
    ...DIM.search.slice(1),
    DIM.pallid,
    DIM.mask,
    DIM.beast,
    DIM.tattered,
    DIM.yellow,
    DIM.lord,
    ...Object.values(stories),
  ],
  boss: DIM.tattered,
  fireSetAside: 0,
  validBoard: (s) =>
    !!s.dim &&
    [1, 2, 3].includes(s.dim.version) &&
    Array.isArray(s.dim.spent) &&
    s.dim.spent.every(
      (c) => typeof c === "string" && Object.hasOwn(stories, c),
    ) &&
    new Set(s.dim.spent).size === s.dim.spent.length &&
    (s.dim.paid === undefined || typeof s.dim.paid === "boolean") &&
    (s.dim.killing === undefined || s.partyOrder.includes(s.dim.killing)) &&
    (s.dim.secret === undefined ||
      (s.partyOrder.includes(s.dim.secret) &&
        s.dim.spent.includes(DIM.palace))) &&
    (s.dim.tried === undefined ||
      (Array.isArray(s.dim.tried) &&
        s.agenda === 1 &&
        new Set(s.dim.tried).size === s.dim.tried.length &&
        s.dim.tried.every((v) => v === "willpower" || v === "intellect"))) &&
    s.locations.length === city.length &&
    city.every((group) =>
      s.locations.some((l) => group.includes(l.code) && l.active && l.revealed),
    ),
  introduction: {
    title: "The last act",
    text: "In this city horror may exceed sanity without defeating you. Possessions become deadly beyond twice your sanity. Gather clues on the shores, find the stranger, then clear and flip locations to learn how to defeat the King. The version of your search depends on Doubt and Conviction.",
  },
  outcomes: {
    dimR1: "The Tattered King falls",
    dimR2: "The King in Yellow falls",
    dimR3: "The Lord of Carcosa falls",
    dimR4: "The curtain never falls",
    dimR5: "A final doubt",
  },
};
export const chapters: Scenario[] = [BLACK_STARS, dimCarcosa];
