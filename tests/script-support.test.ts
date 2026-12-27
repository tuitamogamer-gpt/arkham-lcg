import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  NATIVE_INVESTIGATOR_CODES,
  NATIVE_SCRIPT_CODES,
  NATIVE_SUPPORT_COUNT,
  isNativeInvestigator,
  nativeScriptCode,
  nativeSupport,
} from "../src/game/scriptSupport";
import { card, STARTER_DECKS, UPGRADE_CARDS } from "../src/game/data";
import type { Card } from "../src/game/types";

const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../public/data/${name}`, import.meta.url), "utf8"),
  );
const manifest = read("catalog.json");
const imported: Card[] = manifest.cardFiles.flatMap((path: string) =>
  read(path.split("/").at(-1)!),
);
const byCode = new Map(imported.map((c) => [c.code, c]));

test("browser coverage includes the reachable starting lists, scenario decks and rewards", () => {
  assert.equal(new Set(NATIVE_SCRIPT_CODES).size, NATIVE_SUPPORT_COUNT);
  assert.equal(NATIVE_INVESTIGATOR_CODES.length, 31);
  assert.equal(
    NATIVE_SCRIPT_CODES.filter((c) => card(c).pack_code === "core_2026").length,
    196,
  );
  assert.equal(NATIVE_SCRIPT_CODES.includes("01000"), false);
  for (const code of NATIVE_SCRIPT_CODES) {
    assert.equal(nativeScriptCode(card(code)), code);
    assert.equal(nativeScriptCode(byCode.get(code)!), code);
    assert.deepEqual(nativeSupport(card(code)), {
      supported: true,
      scriptCode: code,
    });
  }
  for (const [investigator, deck] of Object.entries(STARTER_DECKS)) {
    assert.ok(isNativeInvestigator(card(investigator)));
    assert.ok(deck.every((code) => nativeScriptCode(card(code)) === code));
  }
  assert.equal(nativeScriptCode(card("12133")), "12133");
  assert.equal(nativeScriptCode(card("12168")), "12168");
  assert.equal(nativeScriptCode(card("12028")), "12028");
  assert.equal(isNativeInvestigator(byCode.get("01001")!), true);
});

test("all ten published investigator decks have their exact upgrade quantities", () => {
  const packs = manifest.starterDecks.filter(
    (s: { upgrades: unknown[] }) => s.upgrades.length,
  );
  assert.equal(packs.length, 10);
  for (const starter of packs) {
    const copies = starter.upgrades.flatMap(
      (slot: { quantity: number; code: string }) =>
        Array(slot.quantity).fill(slot.code),
    );
    assert.deepEqual(
      UPGRADE_CARDS[starter.investigatorCode],
      copies,
      starter.name,
    );
  }
});

test("identical Emergency Cache printings resolve to the scripted behavior without losing identity", () => {
  for (const code of ["01088", "01588", "12089"]) {
    const printing = byCode.get(code)!;
    const before = JSON.stringify(printing);
    assert.equal(
      nativeScriptCode(printing),
      code === "01088" ? "01088" : "12089",
    );
    assert.equal(nativeSupport(printing).supported, true);
    assert.equal(JSON.stringify(printing), before);
    assert.equal(printing.code, code);
  }
});

test("duplicate_of cannot alias the older Machete rules to the changed 2026 script", () => {
  assert.equal(byCode.get("12020")!.duplicate_of, "01020");
  assert.equal(nativeScriptCode(byCode.get("12020")!), "12020");
  assert.equal(nativeScriptCode(byCode.get("01020")!), "01020");
  assert.equal(nativeScriptCode(byCode.get("01520")!), "01020");
  assert.equal(nativeSupport(byCode.get("01020")!).supported, true);
});

test("rule equality permits printing metadata and whitespace changes but rejects mechanical changes", () => {
  const native = card("12089");
  const reprint: Card = {
    ...native,
    code: "hypothetical-cache",
    pack_code: "another-product",
    position: 999,
    quantity: 1,
    text: " \nGain  3\tresources.  ",
    illustrator: "Another illustrator",
    flavor: "New flavor text",
    imagesrc: "/another-scan.jpg",
    duplicate_of: "unrelated-parent",
  };
  assert.equal(nativeScriptCode(reprint), "12089");
  assert.equal(
    nativeScriptCode({ ...reprint, text: "Gain 4 resources." }),
    null,
  );
  assert.equal(nativeScriptCode({ ...reprint, cost: 1 }), null);
  assert.equal(nativeScriptCode({ ...reprint, xp: 1 }), null);
  assert.equal(nativeScriptCode({ ...reprint, skill_wild: 1 }), null);
  assert.equal(nativeScriptCode({ ...reprint, traits: "Spell." }), null);
  assert.equal(
    nativeScriptCode({ ...reprint, back_text: "Forced: Take 1 horror." }),
    null,
  );
  assert.equal(nativeScriptCode({ ...reprint, name: "Different Card" }), null);
  assert.equal(
    nativeScriptCode({ ...reprint, hypotheticalMechanic: true } as Card),
    null,
  );
});

test("Revised Core has three direct upgrades and 113 verified matches", () => {
  const revised = imported.filter((c) => c.pack_code === "rcore");
  assert.equal(revised.length, 116);
  assert.deepEqual(
    revised
      .filter((c) => nativeScriptCode(c) === c.code)
      .map((c) => c.code)
      .sort(),
    ["01686", "01689", "01692"],
  );
  for (const c of revised) {
    assert.ok(nativeScriptCode(c), c.code);
    if (c.type_code !== "investigator") continue;
    assert.equal(nativeScriptCode(c), "0100" + c.code.slice(-1));
    assert.equal(
      nativeScriptCode({ ...c, back_text: "Changed deckbuilding." }),
      null,
    );
    assert.equal(nativeScriptCode({ ...c, duplicate_of: "01009" }), null);
    assert.ok(isNativeInvestigator(c));
  }
});

test("a known code with amended rules and an imported unsupported card both fail closed", () => {
  const amended = { ...card("12089"), text: "Gain 4 resources." };
  assert.equal(nativeScriptCode(amended), null);
  assert.equal(nativeSupport(amended).supported, false);
  assert.match(nativeSupport(amended).reason!, /differs/);
  assert.equal(nativeScriptCode({ ...card("12038"), code: "12089" }), null);
  const importedUnsupported = byCode.get("90017")!;
  assert.equal(nativeScriptCode(importedUnsupported), null);
  assert.equal(isNativeInvestigator(importedUnsupported), false);
  assert.match(nativeSupport(importedUnsupported).reason!, /no verified/);
});
