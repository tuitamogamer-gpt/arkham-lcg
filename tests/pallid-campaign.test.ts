import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame, continueCampaign } from "../src/game/engine";
import { STARTER_DECKS } from "../src/game/data";
import {
  buy,
  decksAfterGame,
  validCampaignDeck,
  swapStartingCard,
} from "../src/game/progression";
import { decodeSave } from "../src/game/storage";
import { CARCOSA_SURVIVOR as V } from "../src/game/carcosaSurvivor";
import { PALLID as P } from "../src/game/catacombBoard";
import type { Action, GameState } from "../src/game/types";

const minh = "03002";
function deckForMinh() {
  let entry = { deck: [...STARTER_DECKS[minh]], xp: 8 };
  for (const [i, c] of [
    V.paper,
    V.paper,
    V.will,
    V.will,
    V.luck,
    V.luck,
  ].entries())
    entry = buy(entry, minh, c, "010" + (72 + i));
  for (const [i, c] of [
    V.lantern,
    V.resourceful,
    V.shovel,
    V.flight,
    V.fight,
    V.spot,
    V.labranche,
    V.waylay,
    V.keepsake,
  ].entries()) {
    const updated = swapStartingCard(minh, entry.deck, "010" + (30 + i), c);
    assert.ok(updated, c);
    entry.deck = updated;
  }
  assert.ok(validCampaignDeck(minh, entry.deck));
  assert.equal(entry.xp, 0);
  return entry;
}
const restore = (s: GameState, when: string) => {
  const restored = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(restored, "Failed to restore " + when);
  return restored;
};
const act = (kind: string, target?: string): Action => ({
  type: "act",
  kind,
  target,
});
const move = (to: string) => act("move", to);
const pass: Action = { type: "endTurn" };
const investigate = act("investigate");

test("Minh escapes the Catacombs with two exiles and takes her restored deck into Black Stars Rise", () => {
  const brought = deckForMinh();
  let s = restore(
    createGame(
      "easy",
      6,
      [minh],
      { [minh]: brought.deck },
      { scenarioId: P.scenario },
    ),
    "setup",
  );
  const newspaper = s.player.hand.find((c) => c.code === V.paper)!;
  assert.ok(newspaper);
  // This seed opens a second Labyrinth and a second Stone Archways.
  // Open the Tomb, follow the stranger, then explore the Crypt for an exit.
  const turns: Action[] = [
    { type: "play", id: newspaper.id },
    investigate,
    move(P.labyrinth),
    pass,
    move("03253.2"),
    investigate,
    move("03248.2"),
    pass,
    move(P.tomb),
    investigate,
    act("pallidClues"),
    investigate,
    pass,
    move("03248.2"),
    move("03253.2"),
    move(P.crypt),
    pass,
    move(P.passage),
  ];
  let checkpoints = 0;
  // Use the public reducer, including presentation, player windows, mythos
  // draws and the two Cancel effects. Never edit the map, deck, tokens or actions.
  while (s.status !== "resolution") {
    assert.ok(++checkpoints < 400, "checkpoint loop");
    let a: Action;
    if (s.introduction === "scenario" || s.introduction === "campaign")
      a = { type: "continueIntroduction", page: s.introduction };
    else if (s.event) a = { type: "continue", eventId: s.event.id };
    else if (s.window) a = { type: "passWindow" };
    else if (s.status === "mulligan") a = { type: "mulligan", ids: [] };
    else if (s.decision) {
      const options = s.decision.choices;
      const choice = ["pay", "1", minh + ":1", "play", "skip"]
        .map((id) => options.find((c) => c.id === id))
        .find(Boolean);
      assert.ok(choice, s.decision.title);
      a = { type: "choose", id: choice.id };
    } else if (s.test)
      a = s.test.stage === "commit" ? { type: "reveal" } : { type: "resolve" };
    else {
      const next = turns.shift();
      assert.ok(next, "Ran out of actions");
      a = next;
    }
    const after = reduceGame(s, a);
    assert.notEqual(after, s, JSON.stringify(a));
    assert.ok(!after.error, after.error || "");
    s = restore(after, "step " + checkpoints + " " + JSON.stringify(a));
  }
  assert.equal(turns.length, 0);
  assert.equal(s.campaign.result, "pallidR2");
  assert.equal(s.campaign.carcosa?.doubt, 2);
  assert.equal(s.round, 5);
  assert.equal(s.player.xp, 1);
  assert.equal(s.player.location, P.passage);
  assert.equal(s.player.damage, 0);
  assert.ok(s.player.discard.some((c) => c.code === "01080"));
  assert.equal(new Set(s.player.exiled?.map((c) => c.id)).size, 2);
  const duplicated = structuredClone(s);
  duplicated.player.hand.push(duplicated.player.exiled![0]);
  assert.equal(decodeSave(duplicated), null);
  const decks = decksAfterGame(s, { [minh]: brought });
  const record = decks[minh];
  assert.deepEqual(record.exiled, [V.will, V.will]);
  assert.equal(record.xp, 1);
  assert.ok(validCampaignDeck(minh, record.deck));
  assert.ok(!record.deck.includes(V.will));
  assert.deepEqual(
    decksAfterGame(restore(s, "reopened resolution"), decks),
    decks,
  );
  const next = restore(
    continueCampaign(s, { [minh]: record.deck }, 1560),
    "campaign continuation",
  );
  assert.equal(next.scenarioId, "03274");
  assert.equal(next.campaign.carcosa?.pallidResult, "pallidR2");
  assert.equal(next.campaign.carcosa?.doubt, 2);
  assert.ok(!next.catacombs);
  assert.deepEqual(next.player.deckList, record.deck);
  assert.equal(
    next.player.hand.concat(next.player.deck).filter((c) => c.code === P.mask)
      .length,
    1,
  );
});

test("Board state from a different chapter cannot redirect the loaded scenario's rules", () => {
  const keys = {
    museum: "02118",
    altar: "02195",
    unseen: "02236",
    king: "03061",
    echoes: "03120",
    oath: "03159",
    catacombs: P.scenario,
    rise: "03274",
    dim: "03316",
  } as const;
  const destination = createGame(
    "standard",
    45,
    [minh],
    {},
    { scenarioId: "03200" },
  );
  for (const key of Object.keys(keys) as (keyof typeof keys)[]) {
    const source = restore(
      createGame("standard", 46, [minh], {}, { scenarioId: keys[key] }),
      key,
    );
    assert.ok(source[key], key);
    assert.equal(decodeSave({ ...destination, [key]: source[key] }), null, key);
  }
  assert.ok(restore(destination, "the original Paris board"));
});

test("A story singleton can have one bearer, while the train weakness has a copy per lost investigator", () => {
  const second = "03005";
  const pair = [minh, second];
  const king = createGame("easy", 32, pair, {}, { scenarioId: "03061" });
  assert.ok(king.campaign.storyCards?.[minh]?.includes(P.mask));
  king.campaign.storyCards![second] = [P.mask];
  assert.equal(decodeSave(king), null);
  const train = createGame("standard", 83, pair, {}, { scenarioId: "02159" });
  train.campaign.storyCards = { [minh]: ["02178"], [second]: ["02178"] };
  assert.ok(restore(train, "two separate Across Space and Time copies"));
});
