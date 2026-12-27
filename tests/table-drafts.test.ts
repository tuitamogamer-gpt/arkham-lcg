import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { catalog } from "../src/game/catalog";
import { STARTER_DECKS } from "../src/game/data";
import { prepareDeck } from "../src/game/decks";
import type { Card } from "../src/game/types";
import {
  draftOptions,
  draftNotes,
  forPartySize,
  tableDraft,
} from "../src/game/tableDrafts";
import {
  decodeOpenTable,
  makeOpenTable,
  piecesIn,
  deckSlots,
} from "../src/game/openTable";
const cards: Card[] = catalog.cardFiles.flatMap((path) =>
  JSON.parse(readFileSync("public" + path, "utf8")),
);
const lib = new Map(cards.map((c) => [c.code, c]));
const deal = (...ids: string[]) =>
  makeOpenTable(
    lib,
    {
      scenario: "01104",
      sets: ["ghouls"],
      difficulty: "easy",
      seats: ids.map((code) => ({
        code,
        deck: tableDraft(lib, code, ids.length),
      })),
    },
    1712,
  );

test("All 101 regular investigators have editable examples and 20 auxiliary records remain manual", () => {
  let passed = 0,
    drafts = 0;
  const review: string[] = [];
  for (const c of cards.filter((c) => c.type_code === "investigator")) {
    const deck = tableDraft(lib, c.code);
    if (c.hidden || c.miniature || !c.deck_requirements) {
      assert.deepEqual(deck, []);
      assert.ok(draftNotes(lib, c.code).length);
      continue;
    }
    if (STARTER_DECKS[c.code]) assert.deepEqual(deck, STARTER_DECKS[c.code]);
    else drafts++;
    const prepared = prepareDeck(
      c.code,
      deckSlots(deck),
      lib,
      draftOptions(lib, c.code, deck),
    );
    if (!prepared.validation.valid) {
      assert.ok(
        prepared.validation.issues.every((i) =>
          ["unsupported-rule", "barkham-artwork"].includes(i.code),
        ),
        c.code,
      );
      review.push(c.code);
    } else {
      assert.equal(prepared.validation.xp, 0, c.code);
      passed++;
    }
    const s = deal(c.code);
    assert.ok(piecesIn(s, "hand", c.code).length >= 5, c.code);
    assert.ok(decodeOpenTable(JSON.parse(JSON.stringify(s)), lib), c.code);
  }
  assert.equal(drafts, 70);
  assert.equal(passed, 97);
  assert.deepEqual(review.sort(), [
    "barkham-004",
    "barkham-007",
    "barkham-010",
    "barkham-013",
  ]);
});
test("Special opening assets, a hunch deck and a spirit deck stay out of the player draw pile", () => {
  const s = deal("05002", "90049", "03001");
  assert.equal(
    piecesIn(s, "side", "05002").filter((p) =>
      lib.get(p.code)?.traits?.includes("Insight."),
    ).length,
    11,
  );
  assert.ok(piecesIn(s, "side", "05002").some((p) => p.code === "05010"));
  assert.ok(piecesIn(s, "side", "90049").some((p) => p.code === "90053"));
  assert.equal(
    piecesIn(s, "side", "90049").filter((p) =>
      lib.get(p.code)?.traits?.includes("Ally."),
    ).length,
    9,
  );
  assert.ok(piecesIn(s, "play", "03001").some((p) => p.code === "03009"));
  assert.ok(
    piecesIn(deal("02005"), "play", "02005").some((p) => p.code === "02014"),
  );
});
test("Vincent's required cards follow the number of investigators in each example party", () => {
  const solo = { code: "09004", deck: tableDraft(lib, "09004") };
  const party = forPartySize([
    solo,
    { code: "01001", deck: STARTER_DECKS["01001"] },
  ]);
  assert.equal(party[0].deck.filter((c) => c === "09006").length, 2);
  assert.equal(
    forPartySize(party.slice(0, 1))[0].deck.filter((c) => c === "09006").length,
    1,
  );
  assert.equal(
    piecesIn(deal("01001", "09004", "03005"), "side", "09004").filter(
      (c) => c.code === "09006",
    ).length,
    3,
  );
});
