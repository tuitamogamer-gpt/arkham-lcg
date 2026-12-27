import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame } from "./helpers";
import { resolve, settle, enemy } from "./upgradeFixtures";
import { continueCampaign, party } from "../src/game/engine";
import { nextScenario } from "../src/game/scenario";
import { validSave, decodeSave } from "../src/game/storage";
import { D } from "../src/game/dunwichHills";
import { STARTER_DECKS } from "../src/game/data";
import type { GameState } from "../src/game/types";

const agnes = "01004",
  skids = "01003";
function opening(s: GameState) {
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  return s;
}
function shot(s: GameState) {
  const raw = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(raw), s.scenarioId + " / " + s.status);
  const loaded = decodeSave(raw);
  assert.ok(loaded);
  return loaded;
}
function kill(party: string[]) {
  let s = opening(
    createGame("standard", 37, party, {}, { scenarioId: D.scenario }),
  );
  for (const p of [s.player, ...s.companions]) p.deck.push(...p.hand.splice(0));
  s.player.damage = 4;
  const en = enemy(s, D.shoggoth);
  return settle(resolve(s, { kind: "attack", source: "enemy", id: en.id }));
}
test("A killed solo investigator cannot start the next scenario from the case file", () => {
  const s = shot(kill([agnes]));
  assert.deepEqual(s.campaign.killed, [agnes]);
  assert.equal(nextScenario(s), undefined);
  assert.throws(() => continueCampaign(s));
});
test("A surviving partner carries their own log and deck into Lost in Time and Space", () => {
  let s = kill([agnes, skids]);
  assert.deepEqual(s.campaign.killed, [agnes]);
  s.campaign.storyCards = { [agnes]: ["02040"], [skids]: ["02080"] };
  const alive = party(s).find((p) => p.code === skids)!;
  alive.mentalTrauma = 2;
  s = shot(
    resolve(s, { kind: "finish", source: "sentinelR1", actor: "scenario" }),
  );
  assert.equal(nextScenario(s)?.code, "02311");
  const next = shot(continueCampaign(s, {}, 820));
  assert.deepEqual(next.partyOrder, [skids]);
  assert.equal(next.leadInvestigator, skids);
  assert.deepEqual(next.campaign.storyCards, { [skids]: ["02080"] });
  assert.deepEqual(next.campaign.killed, [agnes]);
  assert.equal(next.player.horror, 2);
  assert.deepEqual(next.player.deckList, STARTER_DECKS[skids]);
  assert.ok(
    [...next.player.hand, ...next.player.deck].some((p) => p.code === "02080"),
  );
  assert.equal(next.campaign.dunwich?.sentinelGateOpen, true);
  assert.throws(() =>
    createGame(
      s.difficulty,
      12,
      [agnes, skids],
      {},
      { scenarioId: "02311", previous: s },
    ),
  );
});
