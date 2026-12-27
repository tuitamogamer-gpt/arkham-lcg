import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  play,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import { DW as D } from "../src/game/dunwichInvestigators";
import {
  canAct,
  tokenModifier,
  skillBoost,
  testValue,
  locationClues,
  party,
  stats,
} from "../src/game/engine";
import { card, DUNWICH_INVESTIGATORS, STARTER_DECKS } from "../src/game/data";
import {
  randomWeaknessDecks,
  validCampaignDeck,
} from "../src/game/progression";
import { validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
const fresh = (id: string = D.zoey, bag = ["0"]) => ready([id], bag);
function draw(s: GameState, code: string) {
  return resolve(s, { kind: "drawnCard", ...give(s, code) });
}
const go = (s: GameState, kind: string, target?: string, source?: string) =>
  begin(s, kind, source, target);
const check = (s: GameState) => finish(reveal(s));
const challenge = (s: GameState) =>
  resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 2,
    title: "Test",
  });
for (const id of DUNWICH_INVESTIGATORS)
  test(card(id).name + " · local list and optional randomized weakness", () => {
    const deck = STARTER_DECKS[id];
    assert.equal(deck.length, 33);
    assert.equal(deck.filter((c) => card(c).xp === 0).length, 30);
    assert.equal(
      deck.filter(
        (c) =>
          !["neutral", card(id).faction_code].includes(card(c).faction_code),
      ).length,
      5,
    );
    assert.equal(validCampaignDeck(id, deck), true);
    for (const r of [0, 0.5, 0.99]) {
      const decks = randomWeaknessDecks([id], () => r);
      assert.ok(validCampaignDeck(id, decks[id]));
      assert.ok(validSave(createGame("easy", 84, [id], decks)));
    }
  });
test("Group-scaled clues leave fixed prints unchanged", () => {
  assert.equal(locationClues("02051", 3), 2);
  assert.equal(locationClues("01156", 3), 6);
});
test("Zoey can pay for her Cross with the reaction to the same engagement", () => {
  let s = fresh();
  s.player.resources = 0;
  equip(s, D.cross);
  const en = enemy(s, "01161", { engaged: false, engagedWith: undefined });
  s = go(s, "engage", en.id);
  assert.ok(validSave(s));
  s = choose(s, "both");
  assert.equal(s.player.resources, 0);
  assert.equal(s.enemies[0].damage, 1);
  assert.ok(s.player.assets[0].exhausted);
});
test("Zoey’s elder sign adds damage to a successful attack", () => {
  let s = fresh(D.zoey, ["elder_sign"]);
  const en = enemy(s, "01161");
  s = check(go(s, "fight", en.id));
  assert.equal(s.enemies[0].damage, 2);
});
test("Smite discards until an enemy, then attaches to it at a farthest location", () => {
  let s = fresh();
  s.locations[1].active = true;
  s.encounterDeck = ["01162", "01161", "01160"];
  s = settle(draw(s, D.smite));
  assert.equal(s.enemies[0].location, s.locations[1].code);
  assert.ok(s.player.threats.includes(D.smite));
  assert.ok(s.encounterDiscard.includes("01162"));
  s = settle(
    resolve(s, { kind: "enemyDamage", id: s.enemies[0].id, amount: 10 }),
  );
  assert.ok(!s.player.threats.includes(D.smite));
  assert.ok(s.player.discard.some((c) => c.code === D.smite));
});
test("Search for the Truth draws up to five", () => {
  let s = fresh(D.rex);
  s.player.clues = 7;
  s = play(s, D.truth);
  assert.equal(s.player.hand.length, 5);
});
test("Rex can discover one bonus clue on succeeding by two", () => {
  let s = fresh(D.rex, ["+2"]);
  s = check(go(s, "investigate"));
  assert.equal(s.player.clues, 2);
});
test("Rex can choose to fail and draw three cards", () => {
  let s = fresh(D.rex, ["elder_sign"]);
  s = reveal(challenge(s));
  s = choose(s, "replace");
  assert.equal(s.test?.success, false);
  s = finish(s);
  assert.equal(s.player.hand.length, 3);
});
test("Rex’s Curse redraws once and returns to his deck on a failed replacement", () => {
  let s = draw(fresh(D.rex), D.curse);
  s = reveal(go(s, "investigate"));
  assert.equal(s.test?.success, true);
  s.bag = ["auto_fail"];
  s = reduceGame(s, { type: "resolve" });
  assert.equal(s.test?.success, false);
  s = finish(s);
  assert.ok(!s.player.threats.includes(D.curse));
  assert.ok(s.player.deck.some((c) => c.code === D.curse));
});

test("Jenny begins Indebted but gains two at upkeep and counts resources on the elder sign", () => {
  const initial = createGame("easy", 3, [D.jenny]);
  assert.equal(initial.player.resources, 3);
  let s = fresh(D.jenny);
  s.encounterDeck = ["01160"];
  s = settle(resolve(s, { kind: "upkeep" }));
  assert.equal(s.player.resources, 12);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 12);
});
test("Jenny's Twin .45s start with X ammo and spend one per attack", () => {
  let s = choose(play(fresh(D.jenny), D.twins), "4");
  assert.equal(s.player.resources, 6);
  const a = s.player.assets[0];
  assert.equal(a.uses, 4);
  const en = enemy(s, "01161");
  s = check(go(s, "fight", en.id, a.id));
  assert.equal(s.player.assets[0].uses, 3);
  assert.equal(s.enemies[0].damage, 2);
});
test("Searching for Izzie takes two actions and replaces the usual clue", () => {
  let s = draw(fresh(D.jenny, ["+2"]), D.izzie);
  s = check(go(s, "searchIzzie"));
  assert.equal(s.player.clues, 0);
  assert.equal(s.player.actions, 1);
  assert.ok(!s.player.threats.includes(D.izzie));
});
test("Jim changes an elder sign into a skull and plays the trumpet to heal horror", () => {
  let s = fresh(D.jim, ["elder_sign"]);
  s.player.horror = 2;
  equip(s, D.trumpet);
  s = choose(reveal(challenge(s)), "replace");
  s = choose(s, D.jim);
  assert.deepEqual(s.test?.tokens, ["skull"]);
  assert.equal(s.test?.modifier, 0);
  assert.equal(s.player.horror, 1);
  assert.ok(s.player.assets[0].exhausted);
});
test("Final Rhapsody reveals five tokens without removing any", () => {
  let s = fresh(D.jim, ["skull", "auto_fail", "0", "tablet", "-1"]);
  s = draw(s, D.rhapsody);
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  assert.equal(s.bag.length, 5);
});
test("Pete starts with Duke in play. He can discard once per round to ready an asset", () => {
  const initial = createGame("easy", 3, [D.pete]);
  assert.equal(initial.player.assets[0].code, D.duke);
  let s = fresh(D.pete);
  const a = equip(s, D.duke),
    x = give(s, "01088");
  const en = enemy(s, "01161");
  s = go(s, "fight", en.id, a.id);
  assert.equal(testValue(s), 4);
  s = check(s);
  assert.equal(s.enemies[0].damage, 2);
  assert.ok(s.player.assets[0].exhausted);
  s = choose(go(s, "readyPete", a.id), x.id);
  assert.ok(!s.player.assets[0].exhausted);
  assert.ok(canAct(s, "readyPete", a.id));
  assert.equal(s.player.actions, 2);
});
test("Duke moves before investigating, using base 4. Pete’s elder sign readies him", () => {
  let s = fresh(D.pete, ["elder_sign"]);
  const a = equip(s, D.duke);
  s.locations[1].active = true;
  const to = s.locations[1].code;
  s = choose(go(s, "investigate", undefined, a.id), to);
  assert.equal(s.player.location, to);
  assert.equal(testValue(s), 4);
  s = check(s);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.assets[0].exhausted, false);
});
test("Nightmares exhausts all assets and blocks readying until removed", () => {
  let s = fresh(D.pete);
  const a = equip(s, D.duke);
  give(s, "01088");
  s = draw(s, D.nightmares);
  assert.ok(s.player.assets[0].exhausted);
  assert.ok(canAct(s, "readyPete", a.id));
  s = resolve(s, { kind: "readyAsset", id: a.id });
  assert.ok(s.player.assets[0].exhausted);
  s = go(s, "removeThreat", D.nightmares);
  assert.equal(s.player.actions, 1);
  assert.equal(canAct(s, "readyPete", a.id), null);
});
for (const [code, key] of [
  [D.injury, "damage"],
  [D.chrono, "horror"],
] as const)
  test(card(code).name + " is a direct end-of-turn consequence", () => {
    let s = ready([D.zoey, D.pete]);
    s = draw(s, code);
    s = reduceGame(s, { type: "endTurn" });
    assert.equal(party(s).find((q) => q.code === D.zoey)![key], 1);
  });
