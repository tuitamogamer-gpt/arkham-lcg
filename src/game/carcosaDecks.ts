import type { Card } from "./types";

const id = (n: number) => String(n).padStart(5, "0");
const coreClass = (start: number) =>
  Array.from({ length: 10 }, (_, i) => 1000 + start + i);
const neutral = (...skills: number[]) =>
  [86, 87, 88, ...skills].flatMap((n) => [1000 + n, 1000 + n]);
const pairs = (...codes: number[]) => codes.flatMap((c) => [c, c]);
/** Local decks for the six investigators in the supplied cycle. No guide or
 * official starting lists for these investigators are part of this snapshot. */
export const CARCOSA_LISTS: Record<string, string[]> = {
  "03001": [
    3007,
    3008,
    3009,
    3040,
    ...coreClass(16),
    ...pairs(2016, 2017, 2105, 2184, 2260),
    ...neutral(91, 93),
  ].map(id),
  "03002": [
    3010,
    3011,
    3041,
    ...coreClass(30),
    ...coreClass(72),
    ...neutral(90, 93),
  ].map(id),
  "03003": [
    3012,
    3012,
    3012,
    3013,
    3042,
    ...coreClass(44),
    ...coreClass(58),
    2025,
    2153,
    2111,
    ...neutral(89, 92),
  ].map(id),
  "03004": [
    3014,
    3015,
    1097,
    ...coreClass(58),
    ...pairs(2028, 2029, 2030, 2153, 2190),
    ...neutral(89, 93),
  ].map(id),
  "03005": [
    3016,
    3017,
    2038,
    ...coreClass(72),
    ...coreClass(16),
    ...neutral(91, 93),
  ].map(id),
  "03006": [
    3018,
    3018,
    3019,
    3019,
    1096,
    ...coreClass(16),
    ...coreClass(30),
    ...coreClass(72),
    1087,
    1088,
    1088,
    1093,
    1093,
  ].map(id),
};
export const CARCOSA_INVESTIGATORS = Object.keys(CARCOSA_LISTS);
export const CARCOSA_WEAKNESSES = ["03040", "03041", "03042"];
export const ROLES = [
  "guardian",
  "seeker",
  "rogue",
  "mystic",
  "survivor",
  "neutral",
];
export function classLegal(id: string, c: Card) {
  if (c.xp === undefined || c.xp === null || c.encounter_code || c.subtype_code)
    return false;
  const level = c.xp,
    faction = c.faction_code;
  if (faction === "neutral") return level <= 5;
  switch (id) {
    case "03001":
      return (
        (faction === "guardian" && level <= 5) ||
        (level === 0 && !!c.traits?.includes("Tactic."))
      );
    case "03002":
      return (
        (faction === "seeker" && level <= 5) ||
        (faction === "survivor" && level <= 2)
      );
    case "03003":
      return (
        (faction === "rogue" && level <= 5) ||
        (faction === "mystic" && level <= 2)
      );
    case "03004":
      return (
        (faction === "mystic" && level <= 5) ||
        (level <= 4 && /Uses \(\d+ charges?\)/i.test(c.text || "")) ||
        (level === 0 && !!c.traits?.includes("Occult."))
      );
    case "03005":
      return (
        (faction === "survivor" && level <= 5) ||
        (faction === "guardian" && level <= 2)
      );
    case "03006":
      return ROLES.includes(faction) && level <= 3;
  }
  return false;
}
export const enoughClasses = (
  deck: readonly string[],
  card: (code: string) => Card,
) =>
  ROLES.filter(
    (f) =>
      f !== "neutral" &&
      deck.filter((c) => card(c).faction_code === f).length >= 7,
  ).length >= 3;
