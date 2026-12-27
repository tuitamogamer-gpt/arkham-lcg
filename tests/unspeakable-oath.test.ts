import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import {
  availableConnections,
  canAct,
  canPlay,
  engaged,
  party,
  movementBlocked,
  movementExtras,
  tokenModifier,
} from "../src/game/engine";
import { code as C } from "../src/game/data";
import { actCode } from "../src/game/scenario";
import { campaignKnowledge } from "../src/game/knowledge";
import {
  OATH as O,
  west,
  east,
  cells,
  monsters,
  patients,
} from "../src/game/oathBoard";
import { oathEffect } from "../src/game/unspeakableOath";
import { site } from "../src/game/curtainCall";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function game(seed = 6, n = 1) {
  let s = createGame(
    "standard",
    seed,
    [C(4), C(1), C(7)].slice(0, n),
    {},
    { scenarioId: O.scenario },
  );
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 12 }, (_, i) => ({
      code: C(89),
      id: "oath-" + p.code + "-" + i,
    }));
  }
  s.bag = ["0"];
  return s;
}
function save(s: GameState) {
  assert.ok(validSave(s));
  return decodeSave(JSON.parse(JSON.stringify(s)))!;
}
function at(s: GameState, code: string) {
  const l = site(s, code);
  l.revealed = l.active = true;
  s.player.location = code;
  return s;
}
function basement(s: GameState) {
  s.act = 2;
  at(s, s.locations.find((l) => west.includes(l.code))!.code);
  s = move(s, O.basement);
  s.player.clues = 2;
  return s;
}
const move = (s: GameState, code: string) => begin(s, "move", undefined, code);
const draw = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const testSkill = (s: GameState, difficulty = 1) =>
  resolve(s, { kind: "test", title: "Test", skill: "intellect", difficulty });
const doom = (s: GameState, amount: number) =>
  resolve(s, { kind: "doom", amount });
test("One hall per wing, a locked basement and four shuffled cells. Save rejects impossible monster pools", () => {
  const variants = new Set<string>();
  for (let seed = 1; seed <= 8; seed++) {
    let s = game(seed);
    assert.equal(s.player.location, O.mess);
    assert.equal(site(s).clues, 2);
    assert.equal(s.locations.filter((l) => l.active).length, 8);
    assert.equal(s.locations.length, 12);
    assert.equal(s.locations.filter((l) => west.includes(l.code)).length, 1);
    assert.equal(s.locations.filter((l) => east.includes(l.code)).length, 1);
    assert.ok(movementBlocked(s, O.garden));
    assert.ok(movementBlocked(s, O.kitchen));
    assert.ok(movementBlocked(s, O.basement));
    assert.deepEqual(s.oath!.monsters.slice().sort(), monsters.slice().sort());
    variants.add(s.locations.map((l) => l.code).join());
    s = save(s);
    s.oath!.beneath.push(O.gorger);
    assert.equal(validSave(s), false);
  }
  assert.ok(variants.size >= 3);
});
test("Nurse allows every investigator to attempt a different approach. A failed method cannot be retried by anyone", () => {
  let s = game(6, 2);
  s.player.clues = 6;
  s.bag = ["auto_fail"];
  s = begin(s, "oathAdvance");
  assert.equal(s.player.clues, 0);
  assert.equal(s.decision?.choices.length, 7);
  s = choose(save(s), "agility-" + C(1));
  assert.equal(s.test?.skill, "agility");
  assert.equal(s.test?.difficulty, 4);
  assert.equal(s.player.code, C(1));
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.choices.length, 5);
  assert.ok(!s.decision!.choices.some((c) => c.id.startsWith("agility")));
  s.bag = ["0"];
  s = choose(save(s), "intellect-" + C(4));
  s = finish(reveal(s));
  assert.equal(s.act, 2);
  assert.equal(actCode(s), O.friend);
  assert.equal(movementBlocked(s, O.garden), null);
  assert.equal(s.flags.game_forcedKeys, undefined);
});
test("Keys by force skip the tests. A cell costs its entrant 1 clue only before its first reveal", () => {
  let s = game(3, 2);
  s.player.clues = 6;
  s = choose(begin(s, "oathAdvance"), "force");
  assert.equal(s.act, 2);
  assert.equal(s.flags.game_forcedKeys, true);
  s = basement(s);
  assert.deepEqual(
    availableConnections(s).filter((c) => cells.includes(c)),
    cells,
  );
  s.player.clues = 0;
  s.companions[0].clues = 4;
  assert.ok(movementBlocked(s, O.familiar));
  assert.equal(movementExtras(s, O.familiar), "1 personal clue");
  s.player.clues = 1;
  s = move(s, O.familiar);
  assert.equal(s.player.clues, 0);
  assert.equal(site(s).clues, 1);
  s = move(s, O.basement);
  s.player.actions = 1;
  assert.equal(movementBlocked(s, O.familiar), null);
  s = move(save(s), O.familiar);
  assert.equal(s.player.location, O.familiar);
});
test("Friendly Daniel enters play at his cell, shuffles concealed Monsters, and can pass between investigators", () => {
  let s = basement(game(4, 2));
  s = resolve(s, oathEffect("monster"));
  assert.equal(s.oath!.beneath.length, 1);
  s = move(s, O.danielCell);
  assert.equal(s.act, 3);
  assert.equal(s.oath!.beneath.length, 0);
  const a = s.player.assets.find((a) => a.code === O.daniel)!;
  assert.ok(a);
  assert.equal(a.horror, 0);
  s.companions[0].location = O.danielCell;
  const id = s.companions[0].code;
  s = begin(save(s), "oathPass", undefined, id);
  const ally = party(s)
    .find((p) => p.code === id)!
    .assets.find((x) => x.id === a.id)!;
  assert.ok(ally.exhausted);
  assert.equal(party(s).flatMap((q) => q.assets).length, 1);
  save(s);
});
test("Daniel reacts once per horror assignment that misses him. Leaving play removes him instead of discarding", () => {
  let s = game();
  const daniel = equip(s, O.daniel);
  s = choose(resolve(s, { kind: "damage", horror: 1 }), daniel.id);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.assets[0].horror, 1);
  s = resolve(s, { kind: "damage", horror: 2 });
  s = choose(choose(s, daniel.id), "self");
  assert.equal(s.decision?.title, "Assign 1 damage");
  s = choose(s, "self");
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  s = choose(resolve(s, { kind: "damage", horror: 1 }), daniel.id);
  assert.equal(s.player.assets.length, 0);
  assert.ok(!s.player.discard.some((c) => c.code === O.daniel));
});
test("Other Daniel advances to act 3 with the cards beneath the act intact. Showing the Clasp adds him to victory", () => {
  let s = basement(game());
  s.oath!.version = 2;
  s = resolve(s, oathEffect("monster"));
  assert.equal(actCode(s), O.enemy);
  s = move(s, O.danielCell);
  assert.equal(s.act, 3);
  assert.equal(s.oath!.beneath.length, 1);
  const en = s.enemies.find((en) => en.code === O.husk)!;
  assert.ok(en?.engaged);
  assert.ok(canAct(s, "oathHusk", en.id));
  equip(s, O.onyx);
  s = begin(s, "oathHusk", undefined, en.id);
  assert.ok(s.victory.includes(O.husk));
  assert.equal(s.enemies.length, 0);
  assert.equal(s.player.damage, 0);
});
test("All six preparations have their own skill, clue and damage requirements. Plans made before locating Daniel count", () => {
  let s = basement(game());
  s.player.horror = 2;
  for (const [code, skill] of [
    [O.garden, "agility"],
    [O.kitchen, "willpower"],
    [O.dreary, "intellect"],
    [O.familiar, "willpower"],
    [O.occupied, "combat"],
    [O.yard, ""],
  ] as const) {
    s = at(s, code);
    s.player.actions = 3;
    site(s).clues = 1;
    if ([O.garden, O.yard, O.kitchen].includes(code))
      assert.ok(canAct(s, "oathPlan"));
    site(s).clues = 0;
    s = begin(s, "oathPlan");
    if (skill) {
      assert.equal(s.test?.skill, skill);
      assert.equal(s.test?.difficulty, 2);
      s = finish(reveal(s));
    }
    assert.ok(s.oath!.plans.includes(code));
    assert.ok(canAct(s, "oathPlan"));
  }
  assert.equal(s.player.damage, 1);
  assert.equal(s.act, 2);
  s = move(at(s, O.basement), O.danielCell);
  assert.equal(s.act, 4);
  save(s);
});
test("Three shuffled Monsters force the lowest willpower investigator to draw one, including a tie choice", () => {
  let s = game();
  s.act = 3;
  s.oath!.plans = [O.kitchen, O.yard, O.dreary, O.familiar];
  s.oath!.beneath = s.oath!.monsters.splice(0, 3);
  s.encounterDeck = [O.walls, O.jacket];
  s = settle(resolve(s, oathEffect("planCheck")));
  assert.equal(s.act, 4);
  assert.equal(s.oath!.beneath.length, 0);
  assert.equal(s.enemies.length, 1);
  assert.ok(monsters.includes(s.enemies[0].code));
});
test("A ready enemy or Misery blocks the Garden exit. The key acquisition controls both resolutions", () => {
  for (const force of [true, false]) {
    let s = at(game(), O.garden);
    s.act = 4;
    if (force) s.flags.game_forcedKeys = true;
    const en = enemy(s, O.patient);
    assert.ok(canAct(s, "resign"));
    en.exhausted = true;
    const gift = give(s, O.misery);
    assert.ok(canAct(s, "resign"));
    s = begin(s, "oathGift", undefined, gift.id);
    assert.equal(canAct(s, "resign"), null);
    s = begin(s, "resign");
    assert.equal(s.campaign.result, force ? "oathR2" : "oathR3");
    save(s);
  }
});
test("Agendas mix Possessed enemies, redirect hidden Monsters and check VIPs Slain before spawning Constance", () => {
  for (const slain of [true, false]) {
    let s = game();
    if (slain) s.campaign.carcosa!.vipSlain = [O.constance];
    s.encounterDiscard = [O.walls];
    const count = s.encounterDeck.length;
    s = doom(s, 2);
    assert.equal(s.agenda, 2);
    assert.equal(s.encounterDeck.length, count + 1 + patients.length);
    assert.equal(s.oath!.beneath.length, 1);
    assert.equal(s.encounterDiscard.length, 0);
    assert.ok(!campaignKnowledge(s).fronts.has(O.gorger));
    s = doom(save(s), 7);
    assert.equal(s.agenda, 3);
    assert.equal(
      s.enemies.some((e) => e.code === O.constance),
      !slain,
    );
    assert.equal(s.encounterDeck.length, count + 2 + patients.length);
    s = resolve(s, oathEffect("monster"));
    assert.equal(s.oath!.beneath.length, 1);
    assert.equal(s.encounterDeck.length, count + 3 + patients.length);
    s = doom(s, 8);
    assert.equal(s.status, "resolution");
    assert.equal(s.campaign.result, "oathNone");
    save(s);
  }
});
test("Haunted Patient spawns in a nearest hall and takes a point of sanity before a fight. Both western halls affect Possessed enemies", () => {
  let s = game(6);
  s = draw(s, O.patient);
  s = choose(s, O.lobbyDraw);
  const en = s.enemies[0];
  assert.equal(en.location, O.lobbyDraw);
  s = move(s, O.lobbyDraw);
  s = begin(s, "fight", undefined, en.id);
  assert.equal(s.player.horror, 1);
  assert.equal(s.test?.kind, "fight");
  s = finish(reveal(s));
  assert.equal(s.enemies[0].damage, 1);
  s = settle(resolve(s, { kind: "enemyDamage", id: en.id, amount: 1 }));
  assert.equal(s.player.hand.length, 1);
  s = at(game(1), O.lobbyHorror);
  const b = enemy(s, O.patient);
  s = resolve(s, { kind: "attack", id: b.id });
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
});
test("East Wing's action evades a Possessed enemy without a test or an attack of opportunity", () => {
  let s = at(game(6), O.lobbyEvade);
  const en = enemy(s, O.patient);
  s = begin(s, "oathEvade", undefined, en.id);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(engaged(s).length, 0);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 0);
  s = at(game(1, 1), O.lobbyGain);
  s.encounterDeck = [O.jacket];
  s = reduceGame(s, { type: "endTurn" });
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.resources, 13);
});
test("Asylum Gorger cannot make attacks of opportunity or attack in the enemy phase it moved", () => {
  let s = draw(game(), O.gorger);
  const en = s.enemies[0];
  assert.equal(en.location, O.basement);
  s = at(s, O.lobbyDraw);
  s.phase = "enemy";
  s = resolve(
    s,
    { kind: "enemyMove", id: en.id, target: O.lobbyDraw },
    { kind: "attack", source: "enemy", id: en.id },
  );
  assert.equal(s.player.damage, 0);
  s.phase = "investigation";
  s = resolve(s, { kind: "attack", id: en.id, source: "opportunity" });
  assert.equal(s.player.damage, 0);
  s = resolve(s, { kind: "attack", id: en.id });
  assert.equal(s.player.damage, 3);
  assert.equal(s.player.horror, 3);
});
test("Mess Hall discard, Yard's extra shroud and both Infirmary exchanges", () => {
  let s = game();
  const c = give(s, C(89));
  s = finish(reveal(begin(s, "investigate")));
  assert.ok(!s.player.hand.some((x) => x.id === c.id));
  s = at(s, O.yard);
  s.player.horror = 3;
  s = begin(s, "investigate");
  assert.equal(s.test?.difficulty, 4);
  for (const target of ["horror", "damage"]) {
    let s = at(game(), O.infirmary);
    s.player.horror = s.player.damage = 1;
    s = begin(s, "oathHeal", undefined, target);
    assert.equal(s.player.damage, target === "damage" ? 0 : 2);
    assert.equal(s.player.horror, target === "horror" ? 0 : 2);
    assert.ok(canAct(s, "oathHeal", target === "damage" ? "horror" : "damage"));
  }
});
test("Straitjacket returns held and worn assets and reserves the slots. Second copy goes to discard", () => {
  let s = game();
  const weapon = equip(s, "01016");
  equip(s, "01021");
  equip(s, "01031");
  s = draw(s, O.jacket);
  assert.ok(s.player.threats.includes(O.jacket));
  assert.ok(s.player.hand.some((c) => c.id === weapon.id));
  assert.equal(s.player.assets.length, 1);
  assert.ok(canPlay(s, weapon.id));
  s = draw(s, O.jacket);
  assert.equal(s.encounterDiscard.filter((c) => c === O.jacket).length, 1);
  s = begin(s, "oathJacket");
  assert.equal(s.player.actions, 1);
  assert.ok(!s.player.threats.includes(O.jacket));
  assert.equal(canPlay(s, weapon.id), null);
});
test("Both Gifts prohibit their named actions until successfully discarded", () => {
  let s = draw(game(), O.pity);
  const en = enemy(s, O.patient, { engaged: false });
  assert.ok(canAct(s, "fight", en.id));
  s = begin(s, "oathGift", undefined, s.player.hand[0].id);
  assert.equal(canAct(s, "fight", en.id), null);
  assert.equal(s.oath!.beneath.length, 1);
  s = at(draw(s, O.misery), O.kitchen);
  assert.ok(canAct(s, "oathPlan"));
  s = begin(s, "oathGift", undefined, s.player.hand[0].id);
  assert.equal(canAct(s, "oathPlan"), null);
  assert.equal(s.oath!.beneath.length, 2);
  assert.deepEqual(s.encounterDiscard, [O.pity, O.misery]);
});
test("Walls Closing In uses modified shroud and offers the Monster alternative only while enemies remain", () => {
  let s = game();
  site(s).fog = true;
  s.bag = ["auto_fail"];
  s = draw(s, O.walls);
  assert.equal(s.test?.difficulty, 4);
  s = reduceGame(reveal(s), { type: "resolve" });
  s = choose(save(s), "monster");
  assert.equal(s.player.horror, 0);
  assert.equal(s.oath!.beneath.length, 1);
  s.oath!.monsters = [];
  s = finish(reveal(draw(s, O.walls)));
  assert.equal(s.player.horror, 4);
});
test("Reference uses printed shroud and horror, with a choice on elder thing and one concealed Monster per failed skull test", () => {
  let s = game();
  s.player.horror = 2;
  site(s).fog = true;
  assert.equal(tokenModifier(s, "tablet", s.player), -2);
  assert.equal(tokenModifier(s, "cultist", s.player), -2);
  s.bag = ["elder_thing"];
  s = reveal(testSkill(s));
  s = choose(save(s), "fail");
  assert.equal(s.test?.success, false);
  s = finish(s);
  s = reveal(testSkill(s));
  s = choose(s, "monster");
  assert.equal(s.test?.success, true);
  s = finish(s);
  assert.equal(s.oath!.beneath.length, 1);
  s.difficulty = "hard";
  s.bag = ["skull", "skull"];
  s = finish(reveal(testSkill(s, 9)));
  assert.equal(s.oath!.beneath.length, 2);
  s.bag = ["cultist"];
  s = finish(reveal(testSkill(s, 8)));
  assert.equal(s.player.horror, 3);
  s.oath!.monsters = [];
  s.bag = ["elder_thing"];
  s = reveal(testSkill(s));
  assert.equal(s.test?.success, false);
});
