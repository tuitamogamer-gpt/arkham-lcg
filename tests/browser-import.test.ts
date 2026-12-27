import assert from "node:assert/strict";
import test from "node:test";
import {
  PLAYABLE_INVESTIGATORS,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import { createGame } from "../src/game/engine";
import { CHAPTERS } from "../src/game/scenario";
import { decodeSave, validSave } from "../src/game/storage";
import { collectorDefaults, collectorDecks } from "../src/game/collector";
import {
  RESEARCH_NOTES,
  buy,
  caseDecks,
  upgradeChoices,
  removable,
  legalReplacement,
  permanent,
  validCampaignDeck,
} from "../src/game/progression";
import { ready, resolve } from "./upgradeFixtures";

test("Every chapter can reopen an ordinary starting save for every scripted investigator", () => {
  assert.equal(PLAYABLE_INVESTIGATORS.length, 31);
  assert.equal(CHAPTERS.length, 22);
  for (const id of PLAYABLE_INVESTIGATORS)
    for (const chapter of CHAPTERS) {
      const game = createGame(
        "standard",
        813,
        [id],
        {},
        { scenarioId: chapter.code },
      );
      const state = decodeSave(JSON.parse(JSON.stringify(game)));
      assert.ok(state, chapter.code + " with " + id);
      assert.equal(state.player.code, id);
      assert.equal(state.scenarioId, chapter.code);
      assert.deepEqual(
        state.player.deckList ?? STARTER_DECKS[id],
        STARTER_DECKS[id],
      );
    }
});

for (const collector of [false, true])
  test(
    "A sample purchase of every available upgrade can be saved " +
      (collector ? "with" : "without") +
      " Collector",
    () => {
      const used = new Set<string>();
      const notes = [...new Set(Object.values(RESEARCH_NOTES))];
      for (const id of PLAYABLE_INVESTIGATORS) {
        const s = resolve(ready([id]), {
          kind: "finish",
          source: "saved",
          actor: "scenario",
        });
        const entry = caseDecks(s)[id];
        entry.xp = 30;
        entry.notes = notes;
        if (collector)
          entry.deck = collectorDecks([id], { [id]: collectorDefaults(id) })![
            id
          ];
        assert.ok(validCampaignDeck(id, entry.deck), id);
        const choices = upgradeChoices(id, entry.deck, entry.xp, notes, entry);
        assert.ok(choices.length, id);
        for (const c of choices) {
          const out =
            c.replaces ??
            (permanent(c.code)
              ? undefined
              : removable(entry.deck).find((code) =>
                  legalReplacement(id, entry.deck, c.code, code),
                ));
          const paid = buy(entry, id, c.code, out);
          const label = id + " buying " + c.code;
          assert.equal(paid.xp, entry.xp - c.cost, label);
          assert.ok(validCampaignDeck(id, paid.deck), label);
          s.upgrades = { [id]: paid };
          assert.ok(validSave(s), label);
          used.add(c.code);
        }
      }
      for (const code of new Set(Object.values(UPGRADE_CARDS).flat()))
        assert.ok(used.has(code), "Unreachable upgrade " + code);
    },
  );
