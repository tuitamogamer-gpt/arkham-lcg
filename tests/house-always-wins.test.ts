import assert from "node:assert/strict";
import test from "node:test";
import { HOUSE as H } from "../src/game/dunwichTrain";
import { houseActions, houseHint } from "../src/game/houseAlwaysWins";
import { actCode } from "../src/game/scenario";
import {
  availableConnections,
  canAct,
  party,
  stats,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { card, code as C } from "../src/game/data";
import type { GameState } from "../src/game/types";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  inPlay,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";

function house(team = [C(4)], first = true) {
  let s = createGame("standard", 981, team, {}, { scenarioId: H.scenario });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  if (!first) s.campaign.dunwich!.activityCompleted = true;
  for (const p of party(s)) {
    p.hand = [];
    p.resources = 10;
    p.assets = [];
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      id: "card-" + p.code + "-" + i,
      code: C(89),
    }));
  }
  s.bag = ["0"];
  return s;
}
const at = (s: GameState, site: string) =>
  s.locations.find((l) => l.code === site)!;
const position = (s: GameState, site: string) => {
  s.player.location = site;
  const l = at(s, site);
  l.active = true;
  l.revealed = true;
  return s;
};
const revealCard = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const save = (s: GameState) => decodeSave(JSON.parse(JSON.stringify(s)))!;

test("House starts outside a four-room club, with aloof criminals and three hidden rear rooms", () => {
  let s = house([C(4), C(1)]);
  assert.equal(s.player.location, H.luna);
  assert.equal(at(s, H.luna).clues, 2);
  assert.equal(s.locations.filter((l) => l.active).length, 4);
  assert.equal(s.enemies[0].code, H.boss);
  assert.equal(s.enemies[0].aloof, true);
  assert.equal(s.encounterDeck.length, 16);
  assert.ok(validSave(s));
  assert.equal(canAct(s, "resign"), null);
  s = begin(s, "move", undefined, H.lounge);
  assert.ok(canAct(s, "resign"));
  s = revealCard(s, "02097");
  assert.ok(s.enemies.every((en) => en.aloof && !en.engaged));
  assert.ok(!availableConnections(s).includes(H.hall));
});
test("A damaged Criminal triggers an early agenda even with no doom, shuffling the discard and dropping Aloof", () => {
  let s = house();
  s.encounterDiscard = [H.drinks];
  s = resolve(s, { kind: "enemyDamage", id: s.enemies[0].id, amount: 1 });
  assert.equal(s.agenda, 2);
  assert.equal(s.encounterDiscard.length, 0);
  assert.equal(s.encounterDeck.length, 17);
  assert.ok(!s.enemies[0].aloof);
  assert.equal(totalDoom(s), 0);
});
test("A campaign that already completed Activity advances directly to the abomination attack", () => {
  let s = house([C(4)], false);
  s = settle(resolve(s, { kind: "doom", amount: 4 }));
  assert.equal(s.agenda, 3);
  assert.equal(s.player.location, H.lounge);
  assert.equal(at(s, H.luna).active, false);
  assert.ok(
    s.enemies.some(
      (e) =>
        card(e.code).traits?.includes("Abomination") && e.location === H.lounge,
    ),
  );
  assert.equal(s.encounterDeck.length, 25);
  assert.ok(s.encounterDeck.includes("01163"));
  assert.ok(validSave(s));
});
test("Act one immediately spends four clues per investigator, draws the next Criminal and reveals Hall connections", () => {
  let s = house();
  s.player.clues = 3;
  s.encounterDeck = [H.drinks, "02097", "02098"];
  s = resolve(s, { kind: "discover" });
  assert.equal(s.act, 2);
  assert.equal(s.player.clues, 0);
  assert.ok(s.encounterDiscard.includes(H.drinks));
  assert.equal(s.enemies.find((en) => en.code === "02097")?.location, H.hall);
  assert.equal(at(s, H.hall).active, true);
  assert.equal(at(s, H.vip).active, false);
  position(s, H.lounge);
  s = begin(s, "move", undefined, H.hall);
  for (const site of [H.vip, H.alley, H.gallery]) {
    assert.ok(availableConnections(s).includes(site));
    assert.equal(at(s, site).revealed, false);
  }
  s = begin(s, "move", undefined, H.alley);
  assert.equal(canAct(s, "resign"), null);
  assert.equal(at(s, H.alley).clues, 1);
});
test("The lounge discards an Ally as its cost and the Pit Boss readies and attacks when clues are gained", () => {
  let s = position(house(), H.lounge);
  const ally = give(s, C(16));
  const item = give(s, C(34));
  s.enemies[0].exhausted = true;
  assert.ok(canAct(s, "houseAlly", item.id));
  s = settle(begin(s, "houseAlly", undefined, ally.id));
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.discard[0].id, ally.id);
  assert.equal(s.player.clues, 2);
  assert.equal(s.enemies[0].engagedWith, C(4));
  assert.equal(s.enemies[0].exhausted, false);
  assert.equal(s.player.damage, card(H.boss).enemy_damage || 0);
  assert.equal(s.player.horror, card(H.boss).enemy_horror || 0);
  const other = give(s, C(16));
  assert.ok(canAct(s, "houseAlly", other.id));
});
test("The Bar gives two clues and two cards once, and Something in the Drinks surges and affects only drinkers", () => {
  let s = position(house([C(4), C(7)]), H.bar);
  s = begin(s, "houseDrink");
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.player.resources, 8);
  assert.ok(canAct(s, "houseDrink"));
  assert.deepEqual(s.campaign.dunwich?.houseDrinkers, [C(4)]);
  s.encounterDeck = [H.suspicions, "02098"];
  s = revealCard(s, H.drinks);
  assert.equal(s.player.actions, 1);
  assert.equal(s.companions[0].actions, 3);
  assert.equal(s.player.resources, 6);
  assert.deepEqual(s.encounterDeck, ["02098"]);
  assert.ok(s.encounterDiscard.includes(H.drinks));
  assert.ok(s.encounterDiscard.includes(H.suspicions));
});
test("Arousing Suspicions places doom on each local Criminal, without an immediate agenda check", () => {
  let s = position(house(), H.lounge);
  s.doom = 3;
  enemy(s, "02098");
  enemy(s, "02103");
  s = revealCard(s, H.suspicions);
  assert.equal(totalDoom(s), 5);
  assert.equal(s.agenda, 1);
  assert.equal(s.player.resources, 10);
});
for (const token of ["elder_sign", "-2", "0", "-3", "skull", "auto_fail"])
  test("Cardroom resolves " + token, () => {
    let s = position(house(), H.room);
    s.bag = [token];
    s = begin(s, "houseGamble");
    assert.equal(
      s.player.clues,
      ["elder_sign", "-2", "0"].includes(token) ? 2 : 0,
    );
    assert.equal(s.player.resources, token === "elder_sign" ? 10 : 8);
    assert.equal(s.player.actions, 2);
  });
test("Beginner’s Luck changes cardroom tokens and is limited across the entire group each round", () => {
  let s = position(house([C(4), C(1)]), H.room);
  s.seed = 1;
  s.bag = ["skull", "elder_sign", "auto_fail"];
  s = begin(s, "houseGamble");
  assert.equal(s.decision?.title, "Beginner’s Luck");
  assert.equal(validSave(s), true);
  s = choose(save(s), "elder_sign");
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.resources, 10);
  assert.equal(s.campaign.dunwich?.houseCheated, true);
  assert.match(houseHint(s)!, /already used/);
  s = begin(s, "houseGamble");
  assert.equal(s.decision, null);
});
test("Beginner’s Luck replaces an auto-fail before token effects and skull payment", () => {
  let s = house();
  s.seed = 1;
  s.bag = ["auto_fail", "skull", "+1"];
  s = reveal(begin(s, "investigate"));
  assert.equal(s.decision?.title, "Beginner’s Luck");
  const lost = choose(s, "keep");
  assert.equal(lost.test?.success, false);
  s = choose(s, "skull");
  assert.equal(s.decision?.title, "The House Always Wins");
  s = choose(s, "pay");
  assert.equal(s.player.resources, 8);
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.equal(s.test?.modifier, 0);
  assert.equal(s.test?.success, true);
});
test("Hard skull payment can be declined or paid at three resources, no cheating after act one", () => {
  let s = house();
  s.act = 2;
  s.difficulty = "hard";
  s.bag = ["skull"];
  s = reveal(begin(s, "investigate"));
  const declined = choose(s, "keep");
  assert.equal(declined.test?.modifier, -3);
  assert.equal(declined.player.resources, 10);
  s = choose(s, "pay");
  assert.equal(s.player.resources, 7);
  assert.equal(s.test?.modifier, 0);
  assert.equal(s.test?.success, true);
});
test("House cultist and tablet losses, success rewards, and Art Gallery use the correct difficulty", () => {
  let s = house();
  s.act = 2;
  s.bag = ["cultist"];
  assert.equal(tokenModifier(s, "cultist", s.player), -3);
  const high = begin(s, "investigate");
  high.test!.bonus += 2;
  assert.equal(finish(reveal(high)).player.resources, 13);
  assert.equal(finish(reveal(begin(s, "investigate"))).player.resources, 10);
  s.difficulty = "expert";
  assert.equal(finish(reveal(begin(s, "investigate"))).player.resources, 7);
  s.bag = ["tablet"];
  const t = reveal(begin(s, "investigate"));
  assert.equal(t.player.resources, 7);
  assert.deepEqual(t.test?.tokens, ["tablet"]);
  s.difficulty = "standard";
  position(s, H.gallery);
  s.bag = ["auto_fail"];
  assert.equal(finish(reveal(begin(s, "investigate"))).player.resources, 8);
  s.bag = ["tablet"];
  const failed = begin(s, "investigate");
  failed.test!.difficulty = 3;
  assert.equal(finish(reveal(failed)).player.resources, 5);
});
test("Only VIP investigators may pay to advance and each parley success contributes one clue to Morgan", () => {
  let s = position(house([C(4), C(1)]), H.vip);
  s.act = 2;
  s.player.clues = 2;
  s.companions[0].clues = 2;
  assert.ok(canAct(s, "houseVIP"));
  s.companions[0].location = H.vip;
  s = settle(begin(s, "houseVIP"));
  assert.equal(s.act, 3);
  assert.equal(actCode(s), H.allIn);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 0);
  assert.equal(s.companions[0].clues, 0);
  s.bag = ["+1"];
  s = finish(reveal(begin(s, "houseParley")));
  assert.equal(s.flags.game_houseClues, 1);
  assert.equal(inPlay(s, H.morgan), undefined);
  const power = stats(s, "combat");
  s = finish(reveal(begin(s, "houseParley")));
  assert.ok(inPlay(s, H.morgan));
  assert.equal(stats(s, "combat"), power + 1);
  assert.equal(s.player.actions, 1);
});
test("Morgan draws a card after a defeat, and escaping with him records a future story asset", () => {
  let s = position(house(), H.vip);
  s.act = 2;
  s.player.clues = 2;
  s = begin(s, "houseVIP");
  s.bag = ["+1"];
  s = finish(reveal(begin(s, "houseParley")));
  const en = enemy(s, "01169");
  s = settle(resolve(s, { kind: "enemyDamage", id: en.id, amount: 1 }));
  assert.equal(s.player.hand.length, 1);
  assert.equal(inPlay(s, H.morgan)?.exhausted, true);
  position(s, H.alley);
  s = begin(s, "resign");
  assert.equal(s.campaign.result, "houseR2");
  assert.equal(s.campaign.dunwich?.morganRescued, true);
  assert.deepEqual(s.campaign.storyCards?.[C(4)], [H.morgan]);
  assert.ok(validSave(s));
});
test("Fold brings Clover and an Abomination to the bar. Peter carries his pre-rescue damage and evades a Criminal", () => {
  let s = position(house([C(4)], false), H.vip);
  s.act = 2;
  s.player.clues = 2;
  s = begin(s, "houseVIP");
  assert.equal(actCode(s), H.fold);
  assert.ok(
    s.enemies.some(
      (e) =>
        e.location === H.bar && card(e.code).traits?.includes("Abomination"),
    ),
  );
  assert.equal(canAct(s, "houseParley") === null, false);
  position(s, H.bar);
  s.enemies = [];
  s.flags.game_houseDamage = 1;
  s.bag = ["+1"];
  s = finish(reveal(begin(s, "houseParley")));
  assert.equal(inPlay(s, H.peter)?.damage, 1);
  const criminal = enemy(s, H.boss);
  const action = houseActions(s).find((a) => a.kind === "housePeter");
  assert.ok(action);
  s = begin(s, "housePeter", undefined, criminal.id);
  assert.equal(inPlay(s, H.peter)?.exhausted, true);
  assert.equal(s.enemies[0].exhausted, true);
  position(s, H.alley);
  s = begin(s, "resign");
  assert.equal(s.campaign.result, "houseR3");
  assert.equal(s.campaign.dunwich?.cloverRescued, true);
});
test("Enemy phase damages uncontrolled Clover and removes criminals at Abomination locations", () => {
  let s = position(house([C(4)], false), H.vip);
  s.agenda = 3;
  s.act = 3;
  s.flags.game_houseHost = true;
  s.flags.game_houseDamage = 2;
  enemy(s, "02103", {
    engaged: false,
    engagedWith: undefined,
    location: H.lounge,
    exhausted: true,
  });
  s.encounterDeck = [H.suspicions, "02098"];
  s = settle(resolve(s, { kind: "enemyPhase" }));
  assert.ok(!s.enemies.some((en) => en.code === H.boss));
  assert.ok(s.encounterDiscard.includes(H.boss));
  assert.equal(s.flags.game_houseHost, undefined);
  assert.equal(s.flags.game_houseDamage, 3);
});
test("VIP blocks upkeep resources and draws for its occupants only", () => {
  let s = position(house([C(4), C(7)]), H.vip);
  s.encounterDeck = [H.suspicions, H.suspicions];
  s = settle(resolve(s, { kind: "upkeep" }));
  const vip = party(s).find((p) => p.code === C(4))!,
    other = party(s).find((p) => p.code === C(7))!;
  assert.equal(vip.hand.length, 0);
  assert.equal(other.hand.length, 1);
  assert.equal(vip.resources, 8);
  assert.equal(other.resources, 9);
});
test("A late agenda ends the scenario at R4, a voluntary departure at R1", () => {
  let s = house();
  s.agenda = 3;
  const escape = begin(s, "resign");
  assert.equal(escape.campaign.result, "houseR1");
  assert.equal(escape.campaign.dunwich?.houseCompleted, true);
  s = resolve(s, { kind: "doom", amount: 7 });
  assert.equal(s.campaign.result, "houseR4");
  assert.equal(s.campaign.dunwich?.houseCompleted, true);
  assert.ok(validSave(s));
});
