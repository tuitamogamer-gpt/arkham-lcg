// Runtime definitions for the separately sold investigator decks that the
// browser game scripts. They are copied from the imported catalog, never
// retyped, and written beside the preserved Core snapshot. Like that snapshot
// they change only when this script is run on purpose: a later catalog import
// that alters one of these cards fails tests/script-support.test.ts until the
// card's script has been reviewed and this file rebuilt.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** Investigators whose released starter list has a script in src/game. */
export const SCRIPTED_DECK_INVESTIGATORS = [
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
];

/** Investigators whose pack's upgrade cards are scripted too. */
export const SCRIPTED_UPGRADES = ["60151", "60251", "60351", "60451", "60551"];

export function investigatorDeckCards(
  manifest,
  definitions,
  investigators,
  upgrades = SCRIPTED_UPGRADES,
) {
  const byCode = new Map(definitions.map((card) => [card.code, card]));
  const codes = new Set();
  for (const investigator of investigators) {
    const deck = manifest.starterDecks.find(
      (starter) => starter.investigatorCode === investigator,
    );
    if (!deck)
      throw new Error(`No starter list for investigator ${investigator}.`);
    const extra = upgrades.includes(investigator)
      ? (deck.upgrades || []).map((slot) => slot.code)
      : [];
    for (const code of [
      investigator,
      ...deck.slots.map((slot) => slot.code),
      ...extra,
    ]) {
      if (!byCode.has(code))
        throw new Error(`Card ${code} is not in the catalog.`);
      codes.add(code);
    }
  }
  return [...codes].sort().map((code) => byCode.get(code));
}

export async function buildInvestigatorDecks(
  dataDir = "public/data",
  investigators = SCRIPTED_DECK_INVESTIGATORS,
) {
  const read = async (name) =>
    JSON.parse(await readFile(resolve(dataDir, name), "utf8"));
  const manifest = await read("catalog.json");
  const definitions = (
    await Promise.all(
      manifest.cardFiles.map((path) => read(path.split("/").at(-1))),
    )
  ).flat();
  const cards = investigatorDeckCards(manifest, definitions, investigators);
  const body = JSON.stringify(cards, null, 2) + "\n";
  const source = {
    source: "catalog.json",
    revision: manifest.revision,
    asOf: manifest.asOf,
    investigators: investigators.map((code) => {
      const deck = manifest.starterDecks.find(
        (starter) => starter.investigatorCode === code,
      );
      return { code, product: deck.productCode, deck: deck.name };
    }),
    count: cards.length,
    sha256: createHash("sha256").update(body).digest("hex"),
    notes:
      `Starter lists: the investigator, signature cards, the supplied basic weakness and the 30 deck cards, plus the upgrade cards of ${SCRIPTED_UPGRADES.length} packs (${SCRIPTED_UPGRADES.join(", ")}). Content remains property of Fantasy Flight Games.`,
  };
  await writeFile(resolve(dataDir, "investigator-decks.json"), body);
  await writeFile(
    resolve(dataDir, "investigator-decks-source.json"),
    JSON.stringify(source, null, 2) + "\n",
  );
  return source;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  console.log(JSON.stringify(await buildInvestigatorDecks(), null, 2));
