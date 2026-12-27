import { STARTER_DECKS } from "./data";
import { validateDeck, type DeckOptions } from "./decks";
import type { Library, OpenSeat } from "./openTable";

/** Vincent supplies an On the Mend for every investigator. */
export function forPartySize(seats: OpenSeat[]) {
  return seats.map((seat) =>
    seat.code === "09004" && seat.deck.includes("09006")
      ? {
          ...seat,
          deck: [
            ...seat.deck.filter((c) => c !== "09006"),
            ...Array<string>(seats.length).fill("09006"),
          ],
        }
      : seat,
  );
}

// Editable examples built from the local collection. These are independent
// lists for the manual table, with no effect on the scripted card registry.
const codes = (...items: number[]) =>
  items.map((c) => String(c).padStart(5, "0"));
const pairs = (...items: number[]) => codes(...items).flatMap((c) => [c, c]);
const kits: Record<string, string[]> = {
  guardian: [
    ...codes(1020, 1018, 1025, 1016, 1023, 1022, 1021, 1019, 1017, 1024),
    ...pairs(2184, 3021, 2105, 3020, 3228, 3022, 3106, 3263, 2225, 2017, 2260),
  ],
  seeker: [
    ...codes(1030, 1033, 1039, 1037, 1031, 1032, 1036, 1034, 1035, 1038),
    ...pairs(
      2022,
      2107,
      3024,
      2186,
      3231,
      3026,
      3191,
      2023,
      2020,
      2149,
      2227,
      3108,
    ),
  ],
  rogue: [
    ...codes(1048, 1051, 1046, 1047, 1052, 1050, 1049, 1044, 1053, 1045),
    ...pairs(
      2188,
      2229,
      3194,
      3233,
      2025,
      3028,
      3267,
      3029,
      2024,
      3151,
      3030,
      2151,
    ),
  ],
  mystic: [
    ...codes(1060, 1059, 1065, 1063, 1064, 1067, 1066, 1058, 1062, 1061),
    ...pairs(
      2028,
      3033,
      3153,
      2029,
      2153,
      3235,
      3112,
      3196,
      2190,
      2267,
      3034,
      2030,
    ),
  ],
  survivor: [
    ...codes(1080, 1079, 1075, 1072, 1074, 1081, 1073, 1077, 1078, 1076),
    ...pairs(
      2032,
      3039,
      2033,
      3036,
      3114,
      2192,
      3038,
      3037,
      3155,
      3237,
      2155,
      2270,
    ),
  ],
};
const selections: Record<string, Record<string, string>> = {
  "90037": { "Trait Choice": "blessed" },
  "11001": { "Trait Choice": "improvised" },
  "11014": { "Secondary Class": "seeker" },
  "06002": { "Secondary Class": "mystic", "Deck Size": "30" },
  "06003": { "Secondary Class": "guardian" },
  "09001": { "Secondary Class": "seeker" },
  "09018": { faction_1: "guardian", faction_2: "seeker" },
  "90087": { faction_1: "guardian", faction_2: "seeker" },
};
export function draftOptions(
  lib: Library,
  id: string,
  deck: readonly string[],
  playerCount = 1,
): DeckOptions {
  const options: DeckOptions = { playerCount, selections: selections[id] };
  if (id.startsWith("barkham-")) options.barkham = true;
  if (id === "90049")
    options.sideDeck = [
      ...codes(1018, 1021, 1032, 1033, 1048, 1063, 2020, 2033, 2149),
      "90053",
    ].map((code) => ({ code, quantity: 1 }));
  if (id === "05002") {
    const events = deck.filter(
      (c) =>
        c !== "05010" &&
        lib.get(c)?.type_code === "event" &&
        lib.get(c)?.traits?.includes("Insight."),
    );
    options.hunchDeck = ["05010", ...events.slice(0, 10)].map((code) => ({
      code,
      quantity: 1,
    }));
  }
  return options;
}

export function draftNotes(lib: Library, id: string) {
  const notes = Object.entries(selections[id] || {}).map(
    ([label, value]) => label.replace("faction_", "Class ") + " · " + value,
  );
  if (id === "08010") notes.push("Discipline · Alignment of Spirit");
  if (id === "90049") notes.push("Example spirit deck in set-aside cards");
  if (id === "05002")
    notes.push(
      "Unsolved Case and the first ten Insight events form the hunch deck",
    );
  if (id.startsWith("barkham-"))
    notes.push("Barkham only. Review the artwork restrictions yourself.");
  if (
    lib.get(id)?.hidden ||
    lib.get(id)?.miniature ||
    !lib.get(id)?.deck_requirements
  )
    notes.push(
      "This printing is a variant, story character or alternate face. Check your setup before choosing it as a seat.",
    );
  return notes;
}

export function tableDraft(
  lib: Library,
  id: string,
  playerCount = 1,
): string[] {
  if (STARTER_DECKS[id]) return [...STARTER_DECKS[id]];
  const inv = lib.get(id);
  if (
    !inv ||
    inv.type_code !== "investigator" ||
    inv.hidden ||
    inv.miniature ||
    !inv.deck_requirements
  )
    return [];
  const requirements = validateDeck(
    id,
    [],
    lib,
    draftOptions(lib, id, [], playerCount),
  );
  if (!requirements.deckSize) return [];
  const required = requirements.requiredCards.flatMap((r) =>
    Array<string>(r.quantity).fill(r.alternatives[0]),
  );
  if (id === "08010") required.push("08011a");
  required.push(
    ...["01096", "01097"].slice(0, requirements.requiredBasicWeaknesses),
  );
  const size = requirements.deckSize;
  if (id === "89001" || id === "90087")
    return [
      ...required,
      ...Object.values(kits).flatMap((kit) => kit.slice(0, size / 5)),
    ];
  const faction = inv.faction_code;
  const skills: Record<string, number[]> = {
    guardian: [1091, 1089],
    seeker: [1090, 1089],
    rogue: [1092, 1090],
    mystic: [1089, 1092],
    survivor: [1092, 1091],
    neutral: [1090, 1091],
  };
  let pool = kits[faction] || [];
  if (id === "09018")
    pool = [...kits.guardian.slice(0, 10), ...kits.seeker.slice(0, 10)];
  if (id === "05003")
    pool = pool.filter((c) => !lib.get(c)?.traits?.includes("Illicit."));
  if (id === "90078")
    pool = pool.filter(
      (c) => !/Fortune\.|Blessed\./.test(lib.get(c)?.traits || ""),
    );
  if (id === "barkham-013") pool = pool.filter((c) => c !== "01076");
  const neutral = pairs(1088, 1093, 1087, ...skills[faction]);
  return [...required, ...neutral, ...pool.slice(0, size - neutral.length)];
}
