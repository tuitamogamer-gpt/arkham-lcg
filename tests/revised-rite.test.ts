import test from "node:test";
import assert from "node:assert/strict";
import { begin, equip, finish, ready, reveal } from "./upgradeFixtures";
import { testValue, party, stats } from "../src/game/engine";
import { STARTER_DECKS } from "../src/game/data";
import { buy, validCampaignDeck } from "../src/game/progression";

for (const token of ["0", "skull", "auto_fail"]) {
  test(
    "Revised Rite of Seeking (2) spends a charge, grants +2 and resolves " +
      token,
    () => {
      let s = ready(["02004", "12004"], [token]);
      s.encounterDeck = ["01160"];
      const a = equip(s, "01689");
      assert.equal(a.uses, 3);
      s = begin(s, "investigate", a.id);
      assert.equal(s.test?.skill, "willpower");
      assert.equal(testValue(s), stats(s, "willpower") + 2);
      s = finish(reveal(s));
      const jim = party(s).find((q) => q.code === "02004")!;
      assert.equal(jim.clues, token === "auto_fail" ? 0 : 2);
      assert.equal(jim.assets[0].uses, 2);
      assert.equal(!!jim.turnEnded, token !== "0");
    },
  );
}
test("Jim upgrades Rite of Seeking in two steps and pays only the difference at each step", () => {
  const id = "02004";
  const initial = { xp: 4, deck: STARTER_DECKS[id] };
  const first = buy(initial, id, "01689");
  assert.equal(first.xp, 2);
  assert.ok(first.deck.includes("01689") && validCampaignDeck(id, first.deck));
  const final = buy(first, id, "02233");
  assert.equal(final.xp, 0);
  assert.ok(
    !final.deck.includes("01689") &&
      final.deck.includes("02233") &&
      validCampaignDeck(id, final.deck),
  );
});
