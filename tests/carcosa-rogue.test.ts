import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  begin,
  reveal,
  finish,
  enemy,
  give,
  resolve,
  choose,
  settle,
  equip,
  ready,
  play,
  inPlay,
} from "./upgradeFixtures";
import {
  canAct,
  canPlay,
  party,
  enemyEvade,
  testValue,
  sanity,
  health,
  engagedWith,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { CARCOSA_EVASION as C } from "../src/game/carcosaRogue";
import type { GameState } from "../src/game/types";
const SKIDS = "01003",
  AGNES = "01004";
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const r = decodeSave(json);
  assert.ok(r);
  return r;
}
const done = (s: GameState) => step(reveal(s), { type: "resolve" });
const attack = (s: GameState, id: string, source = "enemy") =>
  resolve(s, { kind: "attack", source, id });
const dmg = (s: GameState, damage: number, horror = 0) =>
  resolve(s, { kind: "damage", damage, horror });
const removed = (s: GameState, code: string) =>
  party(s)[0].removed?.some((c) => c.code === code);
const evade = (s: GameState, id: string, source?: string) =>
  begin(s, "evade", source, id);
const end = (s: GameState) => step(s, { type: "endTurn" });
test("Stealth exhausts to reduce evade by 2 to a minimum of zero and stops only that investigator's engagement", () => {
  let s = play(ready([SKIDS]), C.stealth);
  const a = inPlay(s, C.stealth)!,
    en = enemy(s, "01160"),
    base = enemyEvade(s, en);
  s = evade(s, en.id, a.id);
  assert.equal(s.test?.difficulty, Math.max(0, base - 2));
  assert.ok(inPlay(s, C.stealth)?.exhausted);
  s = reload(finish(reveal(s)));
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(s.enemies[0].exhausted, false);
  assert.ok(canAct(s, "engage", en.id));
  assert.equal(enemyEvade(s, s.enemies[0]), base);
  s = resolve(s, { kind: "engagement" });
  assert.equal(s.enemies[0].engaged, false);
  s = begin(s, "investigate");
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
});
test("A successful Stealth evade makes the enemy engage an eligible teammate immediately", () => {
  let s = ready([SKIDS, AGNES]);
  const a = equip(s, C.stealth),
    en = enemy(s, "01160");
  s = finish(reveal(evade(s, en.id, a.id)));
  assert.equal(s.enemies[0].engagedWith, AGNES);
  assert.ok(canAct(s, "engage", en.id));
});
test("Stealth protection expires at the end of the user's turn", () => {
  let s = ready([SKIDS, AGNES]);
  s.companions[0].location = s.locations[1].code;
  const a = equip(s, C.stealth),
    en = enemy(s, "01160");
  s = finish(reveal(evade(s, en.id, a.id)));
  s = end(s);
  assert.equal(s.player.code, AGNES);
  assert.equal(s.enemies[0].engagedWith, SKIDS);
  assert.ok(s.enemies[0].engaged);
});
test("Stealth does not exhaust Massive enemies or exempt other investigators from engagement", () => {
  let s = ready([SKIDS, AGNES]);
  const a = equip(s, C.stealth),
    en = enemy(s, "03335", { engaged: false, engagedWith: undefined });
  s = finish(reveal(evade(s, en.id, a.id)));
  assert.equal(engagedWith(s.enemies[0], s.player), false);
  assert.equal(engagedWith(s.enemies[0], s.companions[0]), true);
});
test("Stealth failure leaves the enemy engaged, and another attempt requires a ready asset", () => {
  let s = ready([SKIDS], ["auto_fail"]);
  const a = equip(s, C.stealth),
    en = enemy(s, "01160");
  s = finish(reveal(evade(s, en.id, a.id)));
  assert.equal(s.enemies[0].engaged, true);
  assert.ok(canAct(s, "evade", en.id, a.id));
});
for (const [token, cost] of [
  ["0", 0],
  ["-2", 0],
  ["-3", 1],
  ["auto_fail", 1],
] as const)
  test(
    "Suggestion adds willpower with " +
      token +
      " and spends " +
      cost +
      " charge",
    () => {
      let s = ready([SKIDS], [token]);
      const a = equip(s, C.suggestion),
        en = enemy(s, "01160");
      assert.equal(a.uses, 3);
      s = evade(s, en.id, a.id);
      assert.equal(s.test?.skill, "agility");
      assert.equal(testValue(s), 6);
      assert.equal(s.test?.difficulty, 2);
      s = finish(reveal(s));
      assert.equal(inPlay(s, C.suggestion)?.uses, 3 - cost);
      assert.equal(inPlay(s, C.suggestion)?.exhausted, true);
    },
  );
test("Suggestion is usable for evasion without charges and cannot spend below zero", () => {
  let s = ready([SKIDS], ["auto_fail"]);
  const a = equip(s, C.suggestion, { uses: 0 }),
    en = enemy(s, "01160");
  assert.equal(canAct(s, "evade", en.id, a.id), null);
  s = finish(reveal(evade(s, en.id, a.id)));
  assert.equal(inPlay(s, C.suggestion)?.uses, 0);
  assert.ok(canAct(s, "evade", en.id, a.id));
});
test("An exhausted Suggestion cancels a non-Elite attack and spends the last charge. An enemy-phase attacker exhausts", () => {
  let s = ready([SKIDS]);
  const a = equip(s, C.suggestion, { uses: 1, exhausted: true }),
    en = enemy(s, "01160");
  s = choose(reload(attack(s, en.id)), "suggestion:" + a.id);
  assert.equal(inPlay(s, C.suggestion)?.uses, 0);
  assert.equal(s.player.damage, 0);
  assert.equal(s.enemies[0].exhausted, true);
  s.enemies[0].exhausted = false;
  s = attack(s, en.id);
  assert.ok(!s.decision);
  assert.equal(s.player.damage, 1);
});
test("Suggestion cannot cancel an Elite attack or protect a teammate", () => {
  let s = ready([SKIDS, AGNES]);
  equip(s, C.suggestion);
  const en = enemy(s, "01116");
  s = attack(s, en.id);
  assert.equal(s.player.damage, 2);
  const minion = enemy(s, "01160", { engagedWith: AGNES });
  s = resolve(s, {
    kind: "attack",
    source: "enemy",
    actor: AGNES,
    id: minion.id,
  });
  assert.equal(party(s)[1].damage, 1);
  assert.notEqual(s.decision?.title, "Dodge");
});
for (const outcome of ["both", "gain", "draw", "skip"])
  test(
    "Pickpocketing (2) is fast and awards " +
      outcome +
      " on a successful evasion",
    () => {
      let s = play(
        ready([SKIDS], outcome === "both" ? ["0"] : ["-2"]),
        C.pockets,
      );
      assert.equal(s.player.actions, 3);
      assert.equal(s.player.resources, 8);
      const en = enemy(s, "01160");
      s = done(evade(s, en.id));
      s = choose(s, outcome);
      assert.equal(
        s.player.resources,
        ["both", "gain"].includes(outcome) ? 9 : 8,
      );
      assert.equal(
        s.player.hand.length,
        ["both", "draw"].includes(outcome) ? 1 : 0,
      );
      assert.equal(inPlay(s, C.pockets)?.exhausted, outcome !== "skip");
    },
  );
test("Pickpocketing (2) offers a single benefit after automatic evasion", () => {
  let s = ready([SKIDS]);
  equip(s, C.pockets);
  const en = enemy(s, "01160");
  s = resolve(s, { kind: "testEvade", id: en.id });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["draw", "gain", "skip"],
  );
  s = choose(s, "gain");
  assert.equal(s.player.resources, 11);
});
test("Two Narrow Escapes stack on the next test, then expire", () => {
  let s = ready([SKIDS]);
  for (let i = 0; i < 2; i++) {
    const c = give(s, C.narrow);
    assert.match(canPlay(s, c.id) || "", /reaction/i);
    const en = enemy(s, "01160");
    s = choose(attack(s, en.id, "opportunity"), "narrow:" + SKIDS);
  }
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.flags.narrowEscape, 4);
  s = evade(s, s.enemies[0].id);
  assert.equal(testValue(s), 8);
  s = finish(reveal(s));
  s = evade(s, s.enemies[1].id);
  assert.equal(testValue(s), 4);
});
test("Narrow Escape cancels exactly the opportunity attack and boosts the interrupted investigation", () => {
  let s = ready([SKIDS]);
  give(s, C.narrow);
  const en = enemy(s, "01160");
  assert.equal(attack(structuredClone(s), en.id).player.damage, 1);
  s = begin(s, "investigate");
  s = choose(s, "narrow:" + SKIDS);
  assert.equal(s.test?.kind, "investigate");
  assert.equal(testValue(s), 5);
  assert.equal(s.enemies[0].exhausted, false);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.discard[0].code, C.narrow);
});
test("Unused Narrow Escape bonus ends at the turn boundary", () => {
  let s = ready([SKIDS, AGNES]);
  give(s, C.narrow);
  enemy(s, "01160");
  s = choose(begin(s, "resource"), "narrow:" + SKIDS);
  assert.equal(s.player.flags.narrowEscape, 2);
  s = end(s);
  assert.ok(!party(s)[0].flags.narrowEscape);
});
test("Narrow Escape and Suggestion share the original Dodge response. Each protects only the victim", () => {
  let s = ready([SKIDS, AGNES]);
  give(s, C.narrow);
  give(s, "01023");
  give(s, C.narrow, s.companions[0]);
  const a = equip(s, C.suggestion);
  equip(s, C.suggestion, {}, s.companions[0]);
  const en = enemy(s, "01160");
  s = attack(s, en.id, "opportunity");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id).sort(),
    ["narrow:" + SKIDS, "suggestion:" + a.id, SKIDS, "skip"].sort(),
  );
});
test("A Gold Bug reduction can trigger Cheat Death. Gold Bug cannot be discarded by the escape", () => {
  let s = ready([SKIDS]);
  give(s, C.cheat);
  s.player.damage = health(s) - 1;
  s.player.deck.unshift(give(s, "12098"));
  s.player.hand.pop();
  s = resolve(s, { kind: "draw" });
  assert.equal(s.decision?.title, "Cheat Death");
  s = choose(s, "cheat");
  assert.ok(s.player.threats.includes("12098"));
  assert.equal(s.player.damage, 5);
});
test("Cheat Death may interrupt damage and horror at once, discards threats to their correct piles, heals, disengages and ends the turn", () => {
  let s = begin(ready([SKIDS, AGNES]), "resource");
  const p = s.player;
  const c = give(s, C.cheat);
  assert.ok(canPlay(s, c.id));
  const en = enemy(s, "01160");
  p.threats.push("60503", "01164");
  p.horror = sanity(s) - 1;
  p.damage = health(s) - 1;
  const dest = s.locations[1];
  dest.active = dest.revealed = true;
  s = dmg(s, 1, 1);
  assert.equal(s.decision?.title, "Cheat Death");
  s = choose(reload(s), "cheat");
  const hero = party(s)[0];
  assert.equal(hero.resources, 10);
  assert.equal(hero.horror, 4);
  assert.equal(hero.damage, 6);
  assert.equal(hero.status, "active");
  assert.equal(hero.turnEnded, true);
  assert.equal(hero.location, dest.code);
  assert.equal(s.enemies.find((x) => x.id === en.id)?.engagedWith, AGNES);
  assert.equal(s.player.code, AGNES);
  assert.equal(hero.threats.length, 0);
  assert.equal(hero.discard[0]?.code, "60503");
  assert.ok(s.encounterDiscard.includes("01164"));
  assert.ok(removed(s, C.cheat));
  assert.equal(hero.physicalTrauma + hero.mentalTrauma, 0);
});
test("Cheat Death filters out unrevealed and occupied destinations and lets the investigator choose among the rest", () => {
  let s = ready([SKIDS]);
  give(s, C.cheat);
  s.phase = "enemy";
  for (const l of s.locations.slice(0, 4)) l.active = l.revealed = true;
  enemy(s, "01160", {
    location: s.locations[3].code,
    engaged: false,
    engagedWith: undefined,
  });
  s = choose(dmg(s, 8), "cheat");
  assert.equal(s.decision?.title, "Cheat Death");
  const options = s.locations.slice(1, 3).map((l) => l.code);
  assert.deepEqual(s.decision?.choices.map((c) => c.id).sort(), options.sort());
  s = choose(s, options[0]);
  assert.equal(s.player.location, options[0]);
  assert.equal(s.player.turnEnded, false);
});
test("Declining Cheat Death completes defeat exactly once", () => {
  let s = ready([SKIDS]);
  give(s, C.cheat);
  s = choose(dmg(s, 8), "decline");
  assert.equal(s.status, "resolution");
  assert.equal(s.player.physicalTrauma, 1);
});
test("Cheat Death is unavailable if unaffordable or prohibited by an encounter", () => {
  for (const blocked of ["cost", "event"]) {
    let s = ready([SKIDS]);
    give(s, C.cheat);
    if (blocked === "cost") s.player.resources = 0;
    else s.player.flags.languor_event = true;
    s = dmg(s, 8);
    assert.equal(s.status, "resolution");
    assert.ok(!s.decision);
  }
});
test("Cheat Death healing too late for excessive damage still results in physical defeat", () => {
  let s = ready([SKIDS]);
  give(s, C.cheat);
  s = choose(dmg(s, 10), "cheat");
  assert.equal(s.player.damage, 8);
  assert.equal(s.player.status, "defeated");
  assert.ok(removed(s, C.cheat));
  assert.equal(s.player.physicalTrauma, 1);
});
test("A lost Black Fan threshold queues the same Cheat Death reaction without looping", () => {
  let s = ready([SKIDS]);
  give(s, C.cheat);
  equip(s, "60379");
  s.player.resources = 10;
  s.player.horror = 6;
  s = resolve(s, { kind: "gain", amount: -1 });
  assert.equal(s.decision?.title, "Cheat Death");
  s = choose(s, "cheat");
  assert.equal(s.player.horror, 4);
  assert.ok(removed(s, C.cheat));
});
test("At Dim Carcosa the Key and Cheat Death only react to actual defeat", () => {
  let s = createGame("standard", 51, [SKIDS], {}, { scenarioId: "03316" });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  s.player.hand = [];
  equip(s, "03269");
  give(s, C.cheat);
  s = dmg(s, 0, 8);
  assert.ok(!s.decision);
  assert.equal(s.player.hand.length, 1);
  s = dmg(s, 8);
  assert.equal(s.decision?.title, "Cheat Death");
});
