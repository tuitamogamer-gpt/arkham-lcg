import assert from "node:assert/strict";
import test from "node:test";
import { ready, resolve } from "./upgradeFixtures";
import { continueCampaign } from "../src/game/engine";
import {
  buy,
  campaignCarry,
  caseDecks,
  removable,
  upgradeChoices,
  TOME_NOTE,
} from "../src/game/progression";
import { validSave, copyInvestigation, decodeSave } from "../src/game/storage";

const joe = "12004",
  daniela = "12001";
const close = () => {
  const s = resolve(ready([joe, daniela]), {
    kind: "finish",
    source: "saved",
    actor: "scenario",
  });
  s.player.xp = 6;
  s.companions[0].xp = 2;
  assert.equal(s.status, "resolution");
  assert.ok(validSave(s));
  return s;
};
test("Unrelated saved games with the same starter deck cannot pool experience", () => {
  const first = close(),
    simultaneous = copyInvestigation(first);
  const purchases = caseDecks(first);
  purchases[joe].xp = 1;
  purchases[joe].notes = [TOME_NOTE];
  // Legacy device-wide entries are restored only in their originating case.
  assert.equal(caseDecks(first, purchases)[joe].xp, 1);
  assert.equal(caseDecks(simultaneous, purchases)[joe].xp, 6);
  assert.deepEqual(caseDecks(simultaneous, purchases)[joe].notes, []);
});
test("Purchases and unused XP follow copies, survive reload and reach only the next party", () => {
  const first = close();
  const entries = caseDecks(first);
  const choice = upgradeChoices(joe, entries[joe].deck, entries[joe].xp)[0];
  entries[joe] = buy(
    entries[joe],
    joe,
    choice.code,
    removable(entries[joe].deck)[0],
  );
  entries[daniela].notes = [TOME_NOTE];
  first.upgrades = entries;
  assert.ok(validSave(first));
  const copy = copyInvestigation(first);
  assert.notEqual(copy.id, first.id);
  const reopened = decodeSave(JSON.parse(JSON.stringify(copy)))!;
  assert.ok(reopened);
  const loaded = caseDecks(reopened);
  assert.equal(loaded[joe].xp, 6 - choice.cost);
  assert.ok(loaded[joe].deck.includes(choice.code));
  assert.equal(loaded[joe].lastGame, reopened.id);
  assert.equal(entries[joe].lastGame, first.id);
  const game = continueCampaign(
    reopened,
    Object.fromEntries(
      Object.entries(loaded).map(([code, entry]) => [code, entry.deck]),
    ),
    381,
  );
  game.carry = campaignCarry(loaded, game.partyOrder);
  assert.ok(validSave(game));
  assert.deepEqual(campaignCarry(loaded, [joe]), { [joe]: game.carry[joe] });
  const r = decodeSave(JSON.parse(JSON.stringify(game)))!;
  r.player.xp = 2;
  assert.equal(
    caseDecks(r)[r.player.code].xp,
    game.carry[r.player.code].xp + 2,
  );
  assert.deepEqual(caseDecks(r)[daniela].notes, [TOME_NOTE]);
  assert.deepEqual(caseDecks(r)[joe].notes, []);
  r.carry![joe].xp = -1;
  assert.equal(decodeSave(r), null);
});
test("Malformed or cross-case upgrade records fail closed", () => {
  const first = close();
  first.upgrades = caseDecks(first);
  for (const amend of [
    { xp: -1 },
    { xp: 3.5 },
    { deck: ["04043"] },
    { lastGame: "different" },
    { notes: ["unsupported"] },
    { dejaVu: [999] },
    { exiled: ["04043"] },
  ]) {
    const other = structuredClone(first);
    Object.assign(other.upgrades![joe], amend);
    assert.equal(decodeSave(other), null, JSON.stringify(amend));
  }
  delete first.upgrades[joe];
  assert.equal(decodeSave(first), null);
});
