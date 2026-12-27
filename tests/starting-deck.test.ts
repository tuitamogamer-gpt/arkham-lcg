import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog } from "../src/game/catalog";
import {
  card,
  cards,
  PLAYABLE_INVESTIGATORS,
  STARTER_DECKS,
  registerCatalogCards,
} from "../src/game/data";
import { readStartingDeck } from "../src/game/startingDeck";
import { deckLines, deckText } from "../src/game/deckText";
import {
  swapPool,
  removable,
  swapStartingCard,
  randomWeaknessDecks,
  validCampaignDeck,
} from "../src/game/progression";
import { createGame, reduceGame } from "./helpers";
import { validSave, decodeSave } from "../src/game/storage";
import type { Card } from "../src/game/types";
import {
  nativeScriptCode,
  NATIVE_SCRIPT_CODES,
} from "../src/game/scriptSupport";
const archive: Card[] = catalog.cardFiles.flatMap((path) =>
  JSON.parse(readFileSync("public" + path, "utf8")),
);
const lib = new Map(archive.map((c) => [c.code, c]));
test("All 31 starter lists survive text and JSON input including the exact quantities of signatures", () => {
  for (const id of PLAYABLE_INVESTIGATORS) {
    const deck = STARTER_DECKS[id];
    const slots = deck.filter((c) => card(c).xp === 0);
    for (const raw of [
      deckLines(deck),
      JSON.stringify({ investigator_code: id, slots }),
      JSON.stringify(deck),
    ]) {
      const result = readStartingDeck(id, raw, archive);
      assert.deepEqual(result.deck.sort(), [...deck].sort(), id);
      assert.deepEqual(result.replacements, []);
    }
  }
});
test("Each investigator can make a legal nonstarter choice, keep it after weakness selection and resume play", () => {
  const additions = new Set(
    PLAYABLE_INVESTIGATORS.flatMap((id) => swapPool(id)),
  );
  assert.equal(additions.size, 358);
  assert.ok(!additions.has("12181"));
  for (const id of PLAYABLE_INVESTIGATORS) {
    const list = STARTER_DECKS[id];
    let deck: string[] | undefined;
    for (const out of removable(list)) {
      for (const code of swapPool(id).filter((c) => !list.includes(c))) {
        deck = swapStartingCard(id, list, out, code);
        if (deck) break;
      }
      if (deck) break;
    }
    assert.ok(deck, id);
    const result = readStartingDeck(id, deckLines(deck), archive);
    const decks = randomWeaknessDecks([id], () => 0.45, { [id]: result.deck });
    const same = (d: string[]) => d.filter((c) => card(c).xp === 0).sort();
    assert.deepEqual(same(decks[id]), same(deck));
    const s = reduceGame(createGame("easy", 950, [id], decks), {
      type: "mulligan",
      ids: [],
    });
    assert.ok(validSave(s), id);
    assert.deepEqual(same(decodeSave(s)!.player.deckList!), same(deck));
  }
});
test("A revised printing can be previewed as its verified equivalent. A random weakness slot is resolved once", () => {
  const id = "01001";
  const raw = STARTER_DECKS[id].map((c) =>
    c === "01020" ? "01520" : c === "01096" ? "01000" : c,
  );
  const result = readStartingDeck(id, JSON.stringify(raw), archive);
  assert.deepEqual(result.deck, STARTER_DECKS[id]);
  assert.deepEqual(result.replacements.sort(), [
    "01000 → 01096",
    "01520 → 01020",
  ]);
  const modified = archive.map((c) =>
    c.code === "01520" ? { ...c, text: "Changed text." } : c,
  );
  assert.throws(
    () => readStartingDeck(id, JSON.stringify(raw), modified),
    /manual table/,
  );
});
test("Only a rules-identical revised investigator can import into the matching original seat", () => {
  for (const digit of [1, 2, 3, 4, 5]) {
    const id = "0100" + digit,
      revised = "0150" + digit;
    const raw = JSON.stringify({
      investigator_code: revised,
      slots: STARTER_DECKS[id],
    });
    const result = readStartingDeck(id, raw, archive);
    assert.deepEqual(result.deck, STARTER_DECKS[id]);
    assert.deepEqual(result.replacements, [revised + " → " + id]);
    assert.throws(
      () =>
        readStartingDeck(
          id,
          raw,
          archive.map((c) =>
            c.code === revised
              ? { ...c, back_text: "Different deckbuilding." }
              : c,
          ),
        ),
      /different investigator/,
    );
  }
});
test("Registering a catalog never authorizes off-class, unscripted, XP, story or excess cards", () => {
  registerCatalogCards(archive);
  const original = STARTER_DECKS["01001"];
  for (const code of [
    "01060",
    "04193",
    "01094",
    "12181",
    "01093",
    "__proto__",
    "01006",
  ]) {
    const changed = original.map((c) => (c === "01016" ? code : c));
    assert.throws(
      () => readStartingDeck("01001", JSON.stringify(changed), archive),
      Error,
      code,
    );
    // Only a campaign with an earned upgrade can use Bulletproof Vest.
    assert.equal(validCampaignDeck("01001", changed), code === "01094", code);
  }
  assert.throws(
    () =>
      readStartingDeck(
        "01001",
        JSON.stringify({ investigator_code: "03006", slots: original }),
        archive,
      ),
    /different investigator/,
  );
  assert.throws(() => readStartingDeck("01001", "01088", archive), /33/);
});
test("Lists and quantities are bounded before expansion, including malformed JSON", () => {
  assert.deepEqual(deckText("2x 01088,\n 01087\n", lib), [
    "01088",
    "01088",
    "01087",
  ]);
  assert.deepEqual(deckText('{"slots":{"01088":2}}', lib), ["01088", "01088"]);
  assert.deepEqual(deckText('[{"code":"01088","quantity":1}]', lib), ["01088"]);
  for (const raw of [
    "[]",
    "0x 01088",
    "[null]",
    "{",
    '{"01088":1.5}',
    '{"slots":{"01088":30000000}}',
    "30x 01088\n".repeat(6),
    "__proto__",
    "9".repeat(65000),
  ])
    assert.throws(() => deckText(raw, lib));
});
test("The scripted collection has only one nonplayable placeholder, and all exact aliases resolve to a registered script", () => {
  const registered = new Set(NATIVE_SCRIPT_CODES);
  assert.equal(registered.size, 1421);
  assert.deepEqual(
    cards.filter((c) => !registered.has(c.code)).map((c) => c.code),
    ["01000"],
  );
  const aliases = archive.filter(
    (c) => !registered.has(c.code) && nativeScriptCode(c),
  );
  assert.equal(aliases.length, 126);
  assert.ok(aliases.every((c) => registered.has(nativeScriptCode(c)!)));
});
