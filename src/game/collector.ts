import { CARCOSA_INVESTIGATORS, classLegal } from "./carcosaDecks";
import { hasTrait } from "./cards";
import { PLAYER_CLASSES } from "./classTeam";
import {
  card,
  DUNWICH_INVESTIGATORS,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "./data";

export const COLLECTOR = "12181";
export const COLLECTOR_SIZE = 5;
export type CollectorPicks = Record<string, string[]>;

/** Reward access is a local campaign-history convention. Imported games
 * keep their own legal deck regardless of the destination device's history. */
export function collectorUnlocked(
  history: readonly { scenarioId?: string; result: string }[],
) {
  return history.some(
    (game) =>
      (!game.scenarioId || game.scenarioId === "12168") &&
      ["queenR1", "queenR2", "queenR3"].includes(game.result),
  );
}

// Only the supported investigators' actual scripted cards are considered.
// Signature cards, weaknesses, awards and investigator-specific cards are
// never candidates, even if another copy of a title is legal.
const starterPool = [...new Set(Object.values(STARTER_DECKS).flat())].filter(
  (code) => {
    const c = card(code);
    return (
      c.xp === 0 &&
      !c.subtype_code &&
      !c.encounter_code &&
      !c.permanent &&
      !/deck only\./i.test(c.text || "")
    );
  },
);
const upgrades = [...new Set(Object.values(UPGRADE_CARDS).flat())];
const relicOrCharm = (code: string) => {
  const c = card(code);
  return (
    c.type_code === "asset" &&
    c.xp !== undefined &&
    c.xp <= 3 &&
    PLAYER_CLASSES.some((faction) => c.faction_code === faction) &&
    (hasTrait(code, "Relic") || hasTrait(code, "Charm"))
  );
};

/** The published browser decks have simple faction/level rules.
 * Ignore restricted options rather than treating them as free access. */
function classAllows(investigator: string, code: string) {
  const c = card(code);
  if (CARCOSA_INVESTIGATORS.includes(investigator))
    return classLegal(investigator, c);
  if (
    DUNWICH_INVESTIGATORS.includes(investigator) &&
    STARTER_DECKS[investigator].includes(code) &&
    c.xp === 0 &&
    c.quantity === 1
  )
    return true;
  return (
    card(investigator).deck_options?.some((option) => {
      if (!option || typeof option !== "object") return false;
      const { faction, level, ...restrictions } = option as {
        faction?: string[];
        level?: { min: number; max: number };
      };
      return (
        !Object.keys(restrictions).length &&
        faction?.includes(c.faction_code) &&
        !!level &&
        c.xp !== undefined &&
        c.xp >= level.min &&
        c.xp <= level.max
      );
    }) ?? false
  );
}

export function collectorSlot(investigator: string, code: string) {
  return relicOrCharm(code) && !classAllows(investigator, code);
}

/** Keep the same pack-copy limits as the base upgrade pool. A Collector
 * may also upgrade an added card of an allowed class by title and purchase
 * scripted Relics and Charms at levels 1–3. */
export function collectorUpgrades(
  investigator: string,
  deck?: readonly string[],
) {
  const own = UPGRADE_CARDS[investigator] || [];
  const titles = new Set(
    (deck || starterPool)
      .filter(
        (code) =>
          !deck ||
          (starterPool.includes(code) &&
            copies(deck, code) > copies(STARTER_DECKS[investigator], code)),
      )
      .map((code) => card(code).name),
  );
  return [
    ...own,
    ...upgrades
      .filter(
        (code) =>
          !own.includes(code) &&
          !(investigator === "02002" && hasTrait(code, "Fortune")) &&
          (relicOrCharm(code) ||
            (titles.has(card(code).name) && classAllows(investigator, code))),
      )
      .flatMap((code) => Array<string>(card(code).quantity).fill(code)),
  ];
}

const copies = (deck: readonly string[], code: string) =>
  deck.filter((c) => c === code).length;

export function collectorCandidates(
  investigator: string,
  deck: readonly string[],
) {
  const slotUsed = deck.some((code) => collectorSlot(investigator, code));
  return starterPool.filter((code) => {
    const c = card(code);
    return (
      !(investigator === "02002" && hasTrait(code, "Fortune")) &&
      (classAllows(investigator, code) || (!slotUsed && relicOrCharm(code))) &&
      copies(deck, code) < c.quantity &&
      deck.filter((other) => card(other).name === c.name).length <
        (c.deck_limit || 2)
    );
  });
}

/** Fill all five positions immediately. The player can change each card or
 * leave the special slot free to use on an XP purchase later. */
export function collectorDefaults(investigator: string) {
  const picks: string[] = [];
  const base = STARTER_DECKS[investigator];
  const types = ["asset", "event", "skill", "asset", "event"];
  for (const type of types) {
    const choices = collectorCandidates(investigator, [...base, ...picks]);
    const selected =
      choices.find((code) =>
        !picks.length
          ? collectorSlot(investigator, code)
          : card(code).type_code === type && !picks.includes(code),
      ) || choices[0];
    if (!selected) throw new Error("No supported level 0 cards remain.");
    picks.push(selected);
  }
  return picks;
}

/** Called only by new-case setup. An investigator's randomized basic
 * weakness, if any, is already in their supplied list. */
export function collectorDecks(
  investigators: readonly string[],
  picks: CollectorPicks,
  base: Record<string, string[]> = {},
) {
  const decks = { ...base };
  for (const id of investigators) {
    if (!picks[id]) continue;
    const deck = [...(base[id] || STARTER_DECKS[id])];
    if (picks[id].length !== COLLECTOR_SIZE)
      throw new Error("Collector needs five extra cards.");
    for (const code of picks[id]) {
      if (!collectorCandidates(id, deck).includes(code))
        throw new Error("Choose a legal level 0 card for Collector.");
      deck.push(code);
    }
    decks[id] = [...deck, COLLECTOR];
  }
  return Object.keys(decks).length ? decks : undefined;
}

/** Deck lists retain no UI state. Check the number of added level-zero
 * cards, permitted classes and the single extra slot against the list. */
export function validCollectorCards(
  investigator: string,
  deck: readonly string[],
) {
  if (copies(deck, COLLECTOR) !== 1) return false;
  const base = STARTER_DECKS[investigator];
  let additions = 0;
  let offClass = 0;
  for (const code of new Set(deck)) {
    const n = copies(deck, code);
    if (collectorSlot(investigator, code)) offClass += n;
    if (!starterPool.includes(code)) continue;
    if (!classAllows(investigator, code) && !relicOrCharm(code)) return false;
    additions += Math.max(0, n - copies(base, code));
    const c = card(code);
    if (
      n > c.quantity ||
      deck.filter((other) => card(other).name === c.name).length >
        (c.deck_limit || 2)
    )
      return false;
  }
  return additions <= COLLECTOR_SIZE && offClass <= 1;
}

export const collectorLevelZero = (code: string) => starterPool.includes(code);
