// Bots also play upgraded decks: every other game, each investigator with
// scripted upgrade cards spends up to 20 experience on them.
import { STARTER_DECKS, UPGRADE_CARDS } from "../src/game/data";
import { buy, removable, upgradeChoices } from "../src/game/progression";

export function campaignDecks(members: string[], game: number) {
  if (game % 2) return {};
  const decks: Record<string, string[]> = {};
  for (const code of members) {
    if (!UPGRADE_CARDS[code]?.length) continue;
    let entry = { deck: [...STARTER_DECKS[code]], xp: 20 };
    for (let n = 0; n < 30; n++) {
      const choices = upgradeChoices(code, entry.deck, entry.xp);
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
