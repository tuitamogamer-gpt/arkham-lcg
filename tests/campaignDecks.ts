// Bots also play upgraded decks: every other game, each investigator with
// scripted upgrade cards spends up to 20 experience on them.
import { STARTER_DECKS, UPGRADE_CARDS } from "../src/game/data";
import {
  buy,
  PHARAOHS_NOTE,
  TOME_NOTE,
  removable,
  upgradeChoices,
  type CampaignDeck,
} from "../src/game/progression";

export function campaignDecks(members: string[], game: number) {
  if (game % 2) return {};
  const decks: Record<string, string[]> = {};
  for (const code of members) {
    if (!UPGRADE_CARDS[code]?.length) continue;
    // Every other upgraded game has unlocked the Researched cards.
    const notes = game % 4 ? [] : [PHARAOHS_NOTE, TOME_NOTE];
    let entry: CampaignDeck = { deck: [...STARTER_DECKS[code]], xp: 20, notes };
    for (let n = 0; n < 30; n++) {
      const choices = upgradeChoices(code, entry.deck, entry.xp, notes);
      if (!choices.length) break;
      const pick = choices[(game + n) % choices.length];
      const next = buy(entry, code, pick.code, removable(entry.deck)[0]);
      if (next === entry) break;
      entry = next;
    }
    decks[code] = entry.deck;
  }
  return decks;
}
