import { card, cards, STARTER_DECKS } from "./data";
import { deckText } from "./deckText";
import { swapPool, validCampaignDeck } from "./progression";
import { nativeScriptCode } from "./scriptSupport";
import type { Card } from "./types";

// Archive records do not confer scripting rights. Check each physical printing
// before offering an equivalent, then validate the resulting game deck again.
const scripted = new Map(cards.map((c) => [c.code, c]));
export function readStartingDeck(
  id: string,
  text: string,
  library: readonly Card[] = cards,
) {
  const starter = STARTER_DECKS[id];
  if (!starter) throw Error("Choose a scripted investigator first.");
  const lib =
    library === cards ? scripted : new Map(library.map((c) => [c.code, c]));
  const replacements = new Set<string>();
  const supplied = deckText(text, lib, id, (code) => {
    const printing = lib.get(code);
    if (!printing || nativeScriptCode(printing) !== id) return false;
    replacements.add(code + " → " + id);
    return true;
  });
  const weakness = starter.find(
    (c) => card(c).subtype_code === "basicweakness",
  )!;
  const deck = supplied.map((code) => {
    if (code === "01000") {
      replacements.add(code + " → " + weakness);
      return weakness;
    }
    const printing = lib.get(code)!;
    const mapped = nativeScriptCode(printing);
    if (!mapped)
      throw Error(printing.name + " (" + code + ") needs the manual table.");
    if (mapped !== code) replacements.add(code + " → " + mapped);
    return mapped;
  });
  const added: string[] = [];
  const required = starter.filter(
    (c) => card(c).xp !== 0 && card(c).subtype_code !== "basicweakness",
  );
  for (const c of new Set(required)) {
    const missing =
      required.filter((copy) => copy === c).length -
      deck.filter((copy) => copy === c).length;
    for (let i = 0; i < missing; i++) added.push(c);
  }
  if (!deck.some((c) => card(c).subtype_code === "basicweakness"))
    added.push(weakness);
  deck.push(...added);
  const zeroes = swapPool(id);
  const counts = new Map<string, number>();
  for (const c of deck) {
    const def = card(c);
    if (required.includes(c) || def.subtype_code === "basicweakness") continue;
    if ((def.xp || 0) > 0)
      throw Error(
        "Spend XP between scenarios to add " + def.name + " (" + c + ").",
      );
    if (!zeroes.includes(c))
      throw Error(
        def.name + " (" + c + ") is outside this investigator’s starting pool.",
      );
    const count = (counts.get(def.name) || 0) + 1;
    counts.set(def.name, count);
    if (
      count > (def.deck_limit || 2) ||
      deck.filter((x) => x === c).length > def.quantity
    )
      throw Error("Too many copies of " + def.name + " (" + c + ").");
  }
  if (deck.length !== starter.length)
    throw Error(
      "Expected " +
        starter.length +
        " cards including signatures and the basic weakness. This list has " +
        deck.length +
        ".",
    );
  if (!validCampaignDeck(id, deck))
    throw Error(
      "Check required cards, the basic weakness, class limits and copies for " +
        card(id).name +
        ".",
    );
  return { deck, added, replacements: [...replacements] };
}
