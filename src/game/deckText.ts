/** Accept card codes, quantities or an ArkhamDB-style JSON list. No network or
 * catalog registration here. A caller explicitly chooses its set of printings. */
export function deckText(
  text: string,
  lib: { has(code: string): boolean },
  investigator?: string,
  acceptsPrinting?: (code: string) => boolean,
) {
  const raw = text.trim();
  if (raw.length > 64000)
    throw Error("Use a deck list of up to 64,000 characters.");
  const deck: string[] = [];
  const add = (code: unknown, quantity: unknown) => {
    if (typeof code !== "string" || !lib.has(code))
      throw Error("Unknown card code " + String(code).slice(0, 32) + ".");
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 30
    )
      throw Error(
        "Use a whole number of copies from 1 to 30 for " + code + ".",
      );
    if (deck.length + quantity > 160)
      throw Error("Provide between 1 and 160 cards.");
    deck.push(...Array<string>(quantity).fill(code));
  };
  if (raw.startsWith("{") || raw.startsWith("[")) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw Error("Check the JSON syntax of the deck list.");
    }
    if (
      investigator &&
      data.investigator_code !== undefined &&
      data.investigator_code !== investigator &&
      !(
        typeof data.investigator_code === "string" &&
        acceptsPrinting?.(data.investigator_code)
      )
    )
      throw Error("This list belongs to a different investigator.");
    const slots = data.slots ?? data;
    if (Array.isArray(slots)) {
      for (const slot of slots) {
        if (typeof slot === "string") add(slot, 1);
        else add(slot?.code, slot?.quantity);
      }
    } else {
      if (!slots || typeof slots !== "object")
        throw Error("The slots must be an object or array.");
      for (const [code, quantity] of Object.entries(slots)) add(code, quantity);
    }
  } else {
    for (const line of raw.split(/[,\n]+/)) {
      if (!line.trim()) continue;
      const m = line.trim().match(/^(?:(\d{1,2})(?:[x×]\s*|\s+))?([\w-]+)$/i);
      if (!m) throw Error("Use one code per line, such as 2x 01088.");
      add(m[2], Number(m[1] || 1));
    }
  }
  if (!deck.length) throw Error("Provide between 1 and 160 cards.");
  return deck;
}

export function deckLines(cards: readonly string[]) {
  const counts = new Map<string, number>();
  for (const code of cards) counts.set(code, (counts.get(code) || 0) + 1);
  return [...counts].map(([code, n]) => n + "x " + code).join("\n");
}
