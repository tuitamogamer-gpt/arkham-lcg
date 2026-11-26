// Experience between replays of Spreading Flames: each investigator spends
// the experience they earned on the upgrade cards of their own released deck
// that the browser engine scripts. A purchase always keeps the deck size: an
// upgrade replaces a lower level copy of the same card, a new card replaces a
// level 0 card the player chooses (Rules Reference, "Campaign Play").
import { card, STARTER_DECKS, UPGRADE_CARDS } from "./data";

export interface CampaignDeck {
  deck: string[];
  xp: number;
  /** Campaign log entries that unlock Researched cards. */
  notes?: string[];
}
export type CampaignDecks = Record<string, CampaignDeck>;

const count = (deck: readonly string[], code: string) =>
  deck.filter((c) => c === code).length;
const level = (code: string) => card(code).xp || 0;
/** Scroll of the Pharaohs records this in the campaign log. */
export const PHARAOHS_NOTE = "You have unearthed the secrets of the Pharaohs.";
/** "Researched" cards may be purchased only once the campaign log holds the
 * entry their card refers to. */
export const RESEARCH_NOTES: Record<string, string> = {
  "60279": PHARAOHS_NOTE,
  "60280": PHARAOHS_NOTE,
  "60281": PHARAOHS_NOTE,
};
export const researched = (code: string) =>
  /^Researched\./.test(card(code).text || "");
/** Campaign log entries a later game keeps. */
export const researchNotes = (notes: readonly string[]) => [
  ...new Set(notes.filter((n) => Object.values(RESEARCH_NOTES).includes(n))),
];
export const exceptional = (code: string) =>
  !!(card(code) as { exceptional?: boolean }).exceptional ||
  /^Exceptional\./.test(card(code).text || "");
/** "Permanent" cards begin the game in play and do not count toward the
 * deck size: buying one adds it to the deck list without replacing a card. */
export const permanent = (code: string) =>
  /^Permanent\./.test(card(code).text || "");
/** Signatures and weaknesses never leave a deck. */
export const required = (code: string) =>
  !!card(code).subtype_code || /deck only\./i.test(card(code).text || "");

export interface UpgradeChoice {
  code: string;
  cost: number;
  /** The lower level copy this upgrade replaces, when there is one. */
  replaces?: string;
}

/** What an investigator may buy now: scripted upgrade cards of their deck,
 * not more copies than the pack holds, at most two copies of a title. */
export function upgradeChoices(
  investigator: string,
  deck: readonly string[],
  xp: number,
  notes: readonly string[] = [],
): UpgradeChoice[] {
  const pool = UPGRADE_CARDS[investigator] || [];
  const out: UpgradeChoice[] = [];
  for (const code of [...new Set(pool)]) {
    if (count(deck, code) >= count(pool, code)) continue;
    if (researched(code) && !notes.includes(RESEARCH_NOTES[code])) continue;
    const name = card(code).name;
    const lower = [...new Set(deck)]
      .filter((c) => card(c).name === name && level(c) < level(code))
      .sort((a, b) => level(b) - level(a))[0];
    const titleCopies = deck.filter((c) => card(c).name === name).length;
    if (!lower && titleCopies >= 2) continue;
    // Exceptional: "costs twice the normal amount of experience".
    const cost = Math.max(
      1,
      (level(code) - (lower ? level(lower) : 0)) * (exceptional(code) ? 2 : 1),
    );
    if (cost <= xp) out.push({ code, cost, replaces: lower });
  }
  return out;
}

/** Level 0 cards a new card may replace. */
export const removable = (deck: readonly string[]) =>
  [...new Set(deck)].filter((c) => !required(c) && level(c) === 0);

export function buy(
  entry: CampaignDeck,
  investigator: string,
  code: string,
  remove?: string,
): CampaignDeck {
  const choice = upgradeChoices(
    investigator,
    entry.deck,
    entry.xp,
    entry.notes,
  ).find((c) => c.code === code);
  if (!choice) return entry;
  if (permanent(code) && !choice.replaces)
    return {
      ...entry,
      deck: [...entry.deck, code],
      xp: entry.xp - choice.cost,
    };
  const out = choice.replaces || remove;
  if (!out || !entry.deck.includes(out)) return entry;
  if (!choice.replaces && !removable(entry.deck).includes(out)) return entry;
  const deck = [...entry.deck];
  deck.splice(deck.indexOf(out), 1, code);
  return { ...entry, deck, xp: entry.xp - choice.cost };
}

/** A deck this investigator may bring: the starter's size, the starter's
 * signatures and weaknesses, and only starter or scripted upgrade cards. */
export function validCampaignDeck(investigator: string, deck: unknown) {
  const starter = STARTER_DECKS[investigator];
  if (!starter || !Array.isArray(deck)) return false;
  if (!deck.every((c) => typeof c === "string")) return false;
  if (!deck.every((c) => card(c))) return false;
  const extra = (deck as string[]).filter((c) => permanent(c)).length;
  if (deck.length !== starter.length + extra) return false;
  const pool = UPGRADE_CARDS[investigator] || [];
  for (const code of new Set(deck as string[])) {
    if (!card(code)) return false;
    const allowed = Math.max(count(starter, code), count(pool, code));
    if (count(deck as string[], code) > allowed) return false;
  }
  return starter
    .filter(required)
    .every((c) => count(deck as string[], c) === count(starter, c));
}
