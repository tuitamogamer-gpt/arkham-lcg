import {
  CARCOSA_INVESTIGATORS,
  CARCOSA_LISTS,
  classLegal,
} from "./carcosaDecks";
import scans from "../../public/data/art-manifest.json";
import raw from "../../public/data/core-2026.json";
import deckCards from "../../public/data/investigator-decks.json";
import scenarioCards from "../../public/data/scenario-cards.json";
import dunwichCards from "../../public/data/dunwich.json";
import carcosaCards from "../../public/data/carcosa.json";
import originalCore from "../../public/data/original-core.json";
import revisedUpgrades from "../../public/data/revised-upgrades.json";
import { reverseCardPrinting } from "../../scripts/card-artwork.mjs";
import type { Card, Difficulty } from "./types";
import { CHAPTERS } from "./scenario";
import { dimensionPrinting } from "./lostBoard";
import { catacombPrinting } from "./catacombBoard";
// Only the local scripted extracts belong to this array. The archive is loaded separately.
export const cards = [
  ...(raw as Card[]),
  ...(deckCards as Card[]),
  ...(scenarioCards as Card[]),
  ...(originalCore as Card[]),
  ...(dunwichCards as Card[]),
  ...(carcosaCards as Card[]),
  ...(revisedUpgrades as Card[]),
];
// Null-prototype maps: a code such as "__proto__" or "constructor" from an
// imported file must look up nothing, never an Object.prototype member.
export const cardMap: Record<string, Card> = Object.assign(
  Object.create(null),
  Object.fromEntries(cards.map((c) => [c.code, c])),
);
export const printedCode = (code: string) =>
  catacombPrinting(dimensionPrinting(code));
export const card = (code: string) => cardMap[printedCode(code)];
// Keep the scripted scenario's pool fixed. The collection is loaded on demand
// and registered only for read-only inspection, never for game setup or saves.
export function registerCatalogCards(imported: Card[]) {
  for (const c of imported) if (!cardMap[c.code]) cardMap[c.code] = c;
}
export const code = (n: number) => String(12000 + n);
export const investigators = cards.filter(
  (c) => c.type_code === "investigator",
);
export const JOE_DECK = [
  30, 31, 32, 33, 34, 35, 16, 17, 18, 19, 20, 21, 87, 87, 88, 88, 5, 36, 37, 38,
  22, 23, 24, 89, 89, 39, 25, 93, 93, 92, 92, 6, 100,
].map(code);
export const DANIELA_DECK = [
  2, 16, 17, 18, 19, 20, 21, 72, 73, 74, 75, 76, 77, 86, 86, 88, 88, 22, 23, 24,
  78, 79, 89, 89, 25, 80, 81, 92, 92, 94, 94, 3, 104,
].map(code);
export const TRISH_DECK = [
  8, 44, 45, 46, 47, 48, 49, 30, 31, 32, 33, 34, 35, 86, 86, 88, 88, 50, 51, 52,
  36, 37, 38, 89, 89, 53, 39, 91, 91, 93, 93, 9, 103,
].map(code);
// Rulebook pages 28–29: Dexter Drake and Isabelle Barnes starter decks.
export const DEXTER_DECK = [
  58, 59, 60, 61, 62, 63, 44, 45, 46, 47, 48, 49, 86, 86, 88, 88, 11, 64, 65,
  66, 50, 51, 52, 89, 89, 67, 53, 90, 90, 91, 91, 12, 101,
].map(code);
export const ISABELLE_DECK = [
  14, 72, 73, 74, 75, 76, 77, 58, 59, 60, 61, 62, 63, 86, 86, 88, 88, 78, 79,
  64, 65, 66, 89, 89, 80, 81, 67, 94, 94, 90, 90, 15, 102,
].map(code);
// Tommy Muldoon investigator deck: Becky, Loose Cannon and the supplied basic
// weakness Overconfident, then two copies of each of the fifteen level 0 cards.
export const TOMMY_DECK = [
  "60152",
  "60153",
  "60154",
  ...Array.from({ length: 15 }, (_, i) => String(60155 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Carolyn Fern investigator deck: Experimental Psychology, Unbroken Web and
// the supplied basic weakness Lethal Curiosity, then two copies of each of the
// fifteen level 0 cards.
export const CAROLYN_DECK = [
  "60252",
  "60253",
  "60254",
  ...Array.from({ length: 15 }, (_, i) => String(60255 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// André Patel investigator deck: Know the Exit, Know the Line, Know the
// Scene, Weight of the World and the supplied basic weakness Unaware, then two
// copies of each of the fifteen level 0 cards. 35 cards.
export const ANDRE_DECK = [
  "60352",
  "60353",
  "60354",
  "60355",
  "60356",
  ...Array.from({ length: 15 }, (_, i) => String(60357 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Marie Lambeau investigator deck: Grand-Mère's Charm, Called to Guinée and
// the supplied basic weakness Hemophobia, then two copies of each of the
// fifteen level 0 cards.
export const MARIE_DECK = [
  "60452",
  "60453",
  "60454",
  ...Array.from({ length: 15 }, (_, i) => String(60455 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Miguel de la Cruz's released deck: Miguel's Knapsack, his signature
// weakness Feline Hybrid, the supplied basic weakness Blood Drinker, then two
// copies of each of the fifteen level 0 cards.
export const MIGUEL_DECK = [
  "60552",
  "60553",
  "60554",
  ...Array.from({ length: 15 }, (_, i) => String(60555 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Nathaniel Cho's released starter deck: Randall Cho, his signature weakness
// Tommy Malloy, the supplied basic weakness Self-Destructive, then two copies
// of each of the fifteen level 0 cards.
export const NATHANIEL_DECK = [
  "60102",
  "60103",
  "60104",
  ...Array.from({ length: 15 }, (_, i) => String(60105 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Harvey Walters's released starter deck: Vault of Knowledge, his signature
// weakness Thrice-Damned Curiosity, the supplied basic weakness Obsessive,
// then two copies of each of the fifteen level 0 cards.
export const HARVEY_DECK = [
  "60202",
  "60203",
  "60204",
  ...Array.from({ length: 15 }, (_, i) => String(60205 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Winifred Habbamock's released starter deck: Anything You Can Do, Better,
// her signature weakness Arrogance, the supplied basic weakness Reckless,
// then two copies of each of the fifteen level 0 cards.
export const WINIFRED_DECK = [
  "60302",
  "60303",
  "60304",
  ...Array.from({ length: 15 }, (_, i) => String(60305 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Jacqueline Fine's released starter deck: Arbiter of Fates, her signature
// weakness Dark Future, the supplied basic weakness Nihilism, then two copies
// of each of the fifteen level 0 cards.
export const JACQUELINE_DECK = [
  "60402",
  "60403",
  "60404",
  ...Array.from({ length: 15 }, (_, i) => String(60405 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// Stella Clark's released starter deck: three copies of Neither Rain nor
// Snow, her signature weakness Called by the Mists, the supplied basic
// weakness Atychiphobia, then two copies of each of the fifteen level 0
// cards.
export const STELLA_DECK = [
  "60502",
  "60502",
  "60502",
  "60503",
  "60504",
  ...Array.from({ length: 15 }, (_, i) => String(60505 + i)).flatMap((c) => [
    c,
    c,
  ]),
];
// These are local starting lists for the original Core classes. Each uses
// ten different cards per class plus ten neutral cards, then both signatures
// and one basic weakness. The catalog's fifteen published lists stay intact.
export const originalCode = (n: number) => String(n + 1000).padStart(5, "0");
export const ORIGINAL_INVESTIGATORS = [1, 2, 3, 4, 5].map(originalCode);
export const ORIGINAL_BASIC_WEAKNESSES = [
  96, 97, 98, 99, 100, 101, 102, 103,
].map(originalCode);
function originalDeck(
  id: number,
  first: number,
  second: number,
  skills: number[],
  weakness: number,
) {
  return [
    4 + id * 2,
    5 + id * 2,
    weakness,
    ...[first, second].flatMap((from) =>
      Array.from({ length: 10 }, (_, i) => from + i),
    ),
    ...[86, 87, 88, ...skills].flatMap((c) => [c, c]),
  ].map(originalCode);
}
export const dunwichCode = (n: number) => String(n + 2000).padStart(5, "0");
export const DUNWICH_INVESTIGATORS = [1, 2, 3, 4, 5].map(dunwichCode);
export const DUNWICH_WEAKNESSES = [37, 38, 39].map(dunwichCode);
// Local 30-card lists. Ten primary-class cards, five off-class cards, five
// cards from the investigator's expansion and five pairs of neutrals.
function dunwichDeck(
  id: number,
  first: number,
  other: number[],
  newCards: number[],
  skills: number[],
  weakness: number,
) {
  return [
    dunwichCode(4 + 2 * id),
    dunwichCode(5 + 2 * id),
    weakness < 96 ? dunwichCode(weakness) : originalCode(weakness),
    ...Array.from({ length: 10 }, (_, i) => originalCode(first + i)),
    ...other.map(originalCode),
    ...newCards.map(dunwichCode),
    ...[87, 88, 93, ...skills].flatMap((n) => [
      originalCode(n),
      originalCode(n),
    ]),
  ];
}
export const STARTER_DECKS: Record<string, string[]> = Object.assign(
  Object.create(null),
  {
    ...CARCOSA_LISTS,
    "02001": dunwichDeck(
      1,
      16,
      [30, 33, 37, 39, 59],
      [16, 16, 17, 17, 18],
      [89, 91],
      38,
    ),
    "02002": dunwichDeck(
      2,
      30,
      [16, 20, 23, 60, 65],
      [20, 20, 21, 21, 22],
      [89, 90],
      39,
    ),
    "02003": dunwichDeck(
      3,
      44,
      [20, 23, 30, 37, 39],
      [24, 24, 25, 25, 26],
      [90, 92],
      37,
    ),
    "02004": dunwichDeck(
      4,
      58,
      [20, 30, 39, 72, 80],
      [28, 28, 29, 29, 30],
      [89, 90],
      96,
    ),
    "02005": dunwichDeck(
      5,
      72,
      [22, 30, 33, 39, 65],
      [32, 32, 33, 33, 34],
      [90, 91],
      97,
    ),
    "01001": originalDeck(1, 16, 30, [91, 93], 96),
    "01002": originalDeck(2, 30, 58, [90, 93], 97),
    "01003": originalDeck(3, 44, 16, [92, 93], 101),
    "01004": originalDeck(4, 58, 72, [89, 93], 98),
    "01005": originalDeck(5, 72, 44, [92, 93], 100),
    "12004": JOE_DECK,
    "12001": DANIELA_DECK,
    "12007": TRISH_DECK,
    "12010": DEXTER_DECK,
    "12013": ISABELLE_DECK,
    "60151": TOMMY_DECK,
    "60251": CAROLYN_DECK,
    "60351": ANDRE_DECK,
    "60451": MARIE_DECK,
    "60551": MIGUEL_DECK,
    "60101": NATHANIEL_DECK,
    "60201": HARVEY_DECK,
    "60301": WINIFRED_DECK,
    "60401": JACQUELINE_DECK,
    "60501": STELLA_DECK,
  },
);
// Pin the upgrade ranges to the reviewed cards. The snapshot records the
// number of physical copies, including singletons such as The Black Fan.
function packUpgrades(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) =>
    String(first + i),
  ).flatMap((id) => Array<string>(card(id).quantity).fill(id));
}
/** Upgrade cards of each released deck, one entry per physical copy. */
export const UPGRADE_CARDS: Record<string, string[]> = Object.assign(
  Object.create(null),
  {
    "60101": packUpgrades(60120, 60132),
    "60201": packUpgrades(60220, 60233),
    "60301": packUpgrades(60320, 60332),
    "60401": packUpgrades(60420, 60432),
    "60501": packUpgrades(60520, 60531),
    "60151": packUpgrades(60170, 60182),
    "60251": packUpgrades(60270, 60282),
    "60351": packUpgrades(60372, 60384),
    "60451": packUpgrades(60470, 60483),
    "60551": packUpgrades(60570, 60582),
  },
);
// The five Core starter lists share one card pool. Their printed primary,
// secondary and neutral level limits determine which upgrades each can buy.
export const CORE_BASIC_WEAKNESSES = cards
  .filter(
    (c) => c.pack_code === "core_2026" && c.subtype_code === "basicweakness",
  )
  .map((c) => c.code);
export const CORE_INVESTIGATORS = investigators
  .filter((c) => c.pack_code === "core_2026")
  .map((c) => c.code);
for (const investigator of [...CORE_INVESTIGATORS, ...ORIGINAL_INVESTIGATORS]) {
  const options = card(investigator).deck_options as {
    faction: string[];
    level: { min: number; max: number };
  }[];
  UPGRADE_CARDS[investigator] = cards
    .filter(
      (c) =>
        (c.pack_code === card(investigator).pack_code ||
          (ORIGINAL_INVESTIGATORS.includes(investigator) &&
            c.pack_code === "rcore")) &&
        !c.encounter_code &&
        c.xp &&
        c.xp > 0 &&
        options.some(
          ({ faction, level }) =>
            faction.includes(c.faction_code) &&
            c.xp! >= level.min &&
            c.xp! <= level.max,
        ),
    )
    .flatMap((c) => Array<string>(c.quantity).fill(c.code));
}
// Keep XP purchases separate from the level-zero cards used at setup.
const dunwichPlayers = cards.filter(
  (c) => c.code.startsWith("02") && !c.encounter_code,
);
export const DUNWICH_XP = dunwichPlayers
  .filter((c) => (c.xp || 0) > 0)
  .map((c) => c.code);
export const DUNWICH_ZERO = dunwichPlayers
  .filter((c) => c.xp === 0)
  .map((c) => c.code);
export const DUNWICH_POOL = [
  ...cards
    .filter((c) => c.pack_code === "core" && c.xp === 0 && !c.encounter_code)
    .map((c) => c.code),
  ...DUNWICH_ZERO,
];
for (const id of DUNWICH_INVESTIGATORS)
  UPGRADE_CARDS[id] = cards
    .filter(
      (c) =>
        (c.pack_code === "core" ||
          c.pack_code === "rcore" ||
          DUNWICH_XP.includes(c.code)) &&
        !c.encounter_code &&
        (c.xp || 0) > 0 &&
        ["neutral", card(id).faction_code].includes(c.faction_code) &&
        !(id === "02002" && c.traits?.includes("Fortune.")),
    )
    .flatMap((c) =>
      Array<string>(Math.min(c.quantity, c.deck_limit || 2)).fill(c.code),
    );
const classicPlayers = cards.filter(
  (c) =>
    !c.encounter_code &&
    !c.subtype_code &&
    (c.pack_code === "core" ||
      c.pack_code === "rcore" ||
      c.code.startsWith("02") ||
      c.code.startsWith("03")),
);
export const CARCOSA_POOL = classicPlayers
  .filter((c) => c.xp === 0)
  .map((c) => c.code);
for (const id of CARCOSA_INVESTIGATORS)
  UPGRADE_CARDS[id] = classicPlayers
    .filter((c) => (c.xp || 0) > 0 && classLegal(id, c))
    .flatMap((c) =>
      Array<string>(Math.min(c.quantity, c.deck_limit || 2)).fill(c.code),
    );
export const PLAYABLE_INVESTIGATORS = [
  "12004",
  "12001",
  "12007",
  "12010",
  "12013",
  "60151",
  "60251",
  "60351",
  "60451",
  "60551",
  "60101",
  "60201",
  "60301",
  "60401",
  "60501",
  ...ORIGINAL_INVESTIGATORS,
  ...DUNWICH_INVESTIGATORS,
  ...CARCOSA_INVESTIGATORS,
];
export const BAGS: Record<Difficulty, string[]> = {
  easy: [
    "+1",
    "+1",
    "0",
    "0",
    "0",
    "-1",
    "-1",
    "-1",
    "-2",
    "-2",
    "skull",
    "skull",
    "tablet",
    "elder_thing",
    "auto_fail",
    "elder_sign",
  ],
  standard: [
    "+1",
    "0",
    "0",
    "-1",
    "-1",
    "-1",
    "-2",
    "-2",
    "-3",
    "-4",
    "skull",
    "skull",
    "tablet",
    "elder_thing",
    "auto_fail",
    "elder_sign",
  ],
  hard: [
    "0",
    "0",
    "0",
    "-1",
    "-1",
    "-2",
    "-2",
    "-3",
    "-3",
    "-4",
    "-5",
    "skull",
    "skull",
    "tablet",
    "elder_thing",
    "auto_fail",
    "elder_sign",
  ],
  expert: [
    "0",
    "-1",
    "-1",
    "-2",
    "-2",
    "-3",
    "-3",
    "-4",
    "-4",
    "-5",
    "-6",
    "-8",
    "skull",
    "skull",
    "tablet",
    "elder_thing",
    "auto_fail",
    "elder_sign",
  ],
};
export const CONNECTIONS: Record<string, string[]> = Object.assign(
  Object.create(null),
  ...CHAPTERS.map((sc) => sc.connections),
);
export const MAP_POS: Record<string, [number, number]> = {
  "12113": [10, 50],
  "12117": [29, 50],
  "12116": [50, 50],
  "12118": [71, 18],
  "12119": [71, 82],
  "12120": [91, 50],
};
export const plain = (s = "") =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[action\]/g, "→")
    .replace(/\[fast\]/g, "◇")
    .replace(/\[reaction\]/g, "↳")
    .replace(/\[per_investigator\]/g, "per investigator")
    .replace(/\[([^\]]+)\]/g, "$1");
/** One chaos symbol's printed rule from a scenario reference face. The source
 * writes the symbol with or without a colon ("[skull] -X" or "[skull]: -X"). */
export const chaosSymbolRule = (rules = "", token: string) =>
  plain(
    rules
      .split("\n")
      .find((line) => line.startsWith(`[${token}]`))
      ?.slice(token.length + 2)
      .replace(/^\s*:?\s*/, ""),
  );
export const CARD_ART: Record<string, string> = {
  ...scans,
  // Visually verified against both faces: the campus locations use `b` for
  // their revealed side, but Your Friend's Room uses the opposite convention.
  // Default inspection should show the same rules face as the current text.
  ...Object.fromEntries(
    ["12116", "12117", "12118", "12119", "12120"]
      .filter((code) => (scans as Record<string, string>)[`${code}b`])
      .map((code) => [code, (scans as Record<string, string>)[`${code}b`]]),
  ),
  "12004": "/art/joe-card.webp",
  "12005": "/art/intuition.webp",
  "12031": "/art/fingerprint.webp",
  "12034": "/art/magnifying.webp",
};
// Table, hand and archive views use the smaller face; inspection and
// magnification use the full face. Both are generated by scripts/optimize-art.mjs.
export const thumbArt = (src?: string) =>
  src && src.startsWith("/art/cards/")
    ? src.replace("/art/cards/", "/art/cards/thumb/")
    : src;
export const cardArt = (c: Card, reverse = false) => {
  const local =
    CARD_ART[reverse ? reverseCardPrinting(c.code, c.type_code) : c.code];
  if (local) return local;
  const src = reverse ? c.backimagesrc : c.imagesrc;
  return src?.startsWith("/") ? `https://arkhamdb.com${src}` : src;
};
/** Keep the existing local scans first. The published rules asset host offers
 * a second source for exact printing identifiers when ArkhamDB is unavailable.
 * An unavailable printing falls back to the readable card face.
 */
export const cardArtSources = (c: Card, reverse = false): string[] => {
  const primary = cardArt(c, reverse);
  const printing = reverse ? reverseCardPrinting(c.code, c.type_code) : c.code;
  const published = /^\d{5}[a-z]*$/.test(c.code)
    ? `https://assets.arkhamhorror.app/img/arkham/cards/${printing}.avif`
    : undefined;
  return [...new Set([primary, published].filter((v): v is string => !!v))];
};
export const CARD_BACKS = {
  player: "/art/backs/player.webp",
  encounter: "/art/backs/encounter.webp",
} as const;
// Do not infer a location's reveal state from ArkhamDB's filename suffix.
export const LOCATION_ART: Record<
  string,
  { revealed: string; unrevealed: string }
> = {
  "12113": { revealed: "12113", unrevealed: "12113b" },
  "12116": { revealed: "12116b", unrevealed: "12116" },
  "12117": { revealed: "12117b", unrevealed: "12117" },
  "12118": { revealed: "12118b", unrevealed: "12118" },
  "12119": { revealed: "12119b", unrevealed: "12119" },
  "12120": { revealed: "12120b", unrevealed: "12120" },
  ...Object.fromEntries(
    (raw as Card[])
      .filter((c) => c.type_code === "location" && Number(c.code) >= 12145)
      .map((c) => [c.code, { revealed: c.code, unrevealed: c.code + "b" }]),
  ),
};
