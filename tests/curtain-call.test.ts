import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  finish,
  give,
  resolve,
  reveal,
  settle,
  play,
} from "./upgradeFixtures";
import {
  availableConnections,
  canAct,
  engaged,
  party,
  playCost,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { code as C } from "../src/game/data";
import { actCode } from "../src/game/scenario";
import { campaignKnowledge } from "../src/game/knowledge";
import {
  CURTAIN as T,
  lobbyDoors,
  backstageDoors,
  strangers,
} from "../src/game/carcosaStage";
import { curtainEffect, site } from "../src/game/curtainCall";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function game(n = 1, seed = 162) {
  let s = createGame(
    "standard",
    seed,
    [C(4), C(1), C(7), C(10)].slice(0, n),
    {},
    { scenarioId: T.scenario },
  );
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 12 }, (_, i) => ({
      code: C(89),
      id: "theatre-" + p.code + "-" + i,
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
const move = (s: GameState, code: string) => begin(s, "move", undefined, code);
function act(s: GameState) {
  s.player.clues = 3 * s.partyOrder.length;
  return settle(begin(s, "curtainAdvance"));
}
const defeat = (s: GameState, code: string) =>
  settle(
    resolve(s, {
      kind: "enemyDamage",
      id: s.enemies.find((e) => e.code === code)!.id,
      amount: 20,
    }),
  );
function last(version: number) {
  let s = act(game());
  s.flags.game_strangerVariant = version;
  s = defeat(s, T.mask);
  s.bag = ["0"];
  return s;
}
test("Theatre initially has three routes. Each doorway group is shuffled and revealed once", () => {
  const order = new Set<string>();
  for (let seed = 2; seed < 12; seed++) {
    let s = game(2, seed);
    assert.deepEqual(availableConnections(s), [
      T.lobby,
      T.balcony,
      T.backstage,
    ]);
    assert.equal(s.locations.filter((l) => l.active).length, 4);
    assert.equal(s.encounterDeck.filter((c) => c === T.rats).length, 3);
    s = move(s, T.lobby);
    assert.equal(site(s).clues, 1);
    const open = s.locations.filter(
      (l) => l.active && lobbyDoors.includes(l.code),
    );
    assert.equal(open.length, 2);
    order.add(open.map((l) => l.code).join());
    s = move(move(s, T.theatre), T.backstage);
    assert.equal(site(s).clues, 1);
    assert.equal(
      s.locations.filter((l) => l.active && backstageDoors.includes(l.code))
        .length,
      2,
    );
    save(s);
  }
  assert.ok(order.size > 1);
});
test("Balcony damage requires a move action. Lobby draw, Dressing Room healing and Box Office limits spend printed costs", () => {
  let s = settle(move(at(game(), T.balcony), T.theatre));
  assert.equal(s.player.damage, 2);
  s = resolve(at(game(), T.balcony), { kind: "move", target: T.theatre });
  assert.equal(s.player.damage, 0);
  s = begin(at(s, T.lobby), "curtainDraw");
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.hand.length, 3);
  s = begin(at(s, T.office), "curtainOffice");
  assert.equal(s.player.resources, 15);
  assert.equal(s.campaign.carcosa!.boxOffice, s.player.code);
  s.player.actions = 3;
  assert.ok(canAct(s, "curtainOffice"));
  s.player.horror = 4;
  s = begin(at(s, T.dressing), "curtainHeal");
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.horror, 1);
});
test("Green Room discards the entire non-hidden hand after pass and fail. Rehearsal Room punishes oversuccess", () => {
  for (const token of ["0", "auto_fail"]) {
    let s = at(game(), T.green);
    site(s).clues = 1;
    give(s, C(89));
    give(s, "03084a");
    give(s, "01013");
    s.bag = [token];
    s = begin(s, "curtainGreen");
    assert.equal(s.test?.bonus, 3);
    assert.equal(s.player.hand.length, 3);
    s = finish(reveal(s));
    assert.deepEqual(
      s.player.hand.map((c) => c.code),
      ["03084a"],
    );
    assert.equal(
      s.player.discard.filter((c) => c.id.startsWith("fixture-")).length,
      2,
    );
    assert.equal(s.player.clues, Number(token === "0"));
  }
  let s = at(game(), T.rehearsal);
  site(s).clues = 1;
  s = finish(reveal(begin(s, "investigate")));
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.clues, 1);
});
test("Lighting Box adds two to a hand play and its resource check", () => {
  let s = at(game(), T.lighting);
  give(s, "01088");
  assert.equal(playCost("01088", s), 2);
  s = play(s, "01088");
  assert.equal(s.player.resources, 11);
});
test("Trap Room searches both piles and engages one or two swarms", () => {
  for (const n of [1, 3]) {
    let s = at(game(n), T.backstage);
    site(s, T.trap).active = true;
    s.encounterDiscard.push(T.rats);
    s = settle(move(s, T.trap));
    assert.equal(s.enemies.length, n === 3 ? 2 : 1);
    assert.equal(engaged(s).length, s.enemies.length);
    assert.equal(s.encounterDiscard.length, 0);
    assert.equal(
      s.encounterDeck.filter((c) => c === T.rats).length,
      n === 3 ? 2 : 3,
    );
  }
});
test("Act 1 spends 3 clues per investigator. Only the selected Act 2 printing is learned", () => {
  let variants = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    let s = game(2, seed);
    s.player.clues = 5;
    assert.ok(canAct(s, "curtainAdvance"));
    s = act(s);
    assert.equal(s.act, 2);
    assert.equal(s.player.clues, 0);
    assert.equal(s.player.actions, 3);
    const en = s.enemies.find((e) => e.code === T.mask)!;
    assert.ok(en.aloof);
    assert.ok(site(s, en.location).active);
    assert.ok(!en.owner);
    assert.equal(s.locations.filter((l) => l.active).length, 5);
    const variant = actCode(s);
    variants.add(variant);
    assert.ok(strangers.includes(variant));
    assert.deepEqual(
      strangers.filter((c) => campaignKnowledge(s).fronts.has(c)),
      [variant],
    );
    save(s);
  }
  assert.equal(variants.size, 3);
});
test("Each resolution of The Stranger returns him to the Lobby, adds matching symbols, and leaves different hazards", () => {
  for (let i = 0; i < 3; i++) {
    let s = act(game());
    s.flags.game_strangerVariant = i;
    const original = s.enemies[0].location,
      id = s.enemies[0].id;
    site(s, T.green).active = true;
    s = defeat(s, T.mask);
    assert.equal(s.act, 3);
    assert.equal(s.campaign.carcosa!.stranger, 1);
    assert.equal(s.enemies[0].id, id);
    assert.equal(s.enemies[0].damage, 0);
    assert.equal(s.enemies[0].location, T.lobby);
    const symbol = ["cultist", "tablet", "elder_thing"][i];
    assert.deepEqual(s.bag.slice(-2), [symbol, symbol]);
    assert.equal(site(s, i === 0 ? T.theatre : original).horror, 1);
    if (i === 2) assert.equal(site(s, T.green).horror, 1);
    save(s);
  }
});
test("Mask investigation replaces discovery. Each survivor can resign and the last one makes a persistent choice", () => {
  for (const id of ["police", "alone"]) {
    let s = at(last(0), T.lobby);
    site(s).clues = 1;
    s.bag = ["+1"];
    s.player.assets = [];
    assert.ok(canAct(s, "resign"));
    const en = s.enemies.find((en) => en.code === T.mask)!;
    s = begin(s, "curtainMask", undefined, en.id);
    assert.equal(s.test?.difficulty, 6);
    s.test!.bonus += 3;
    s = finish(reveal(save(s)));
    assert.equal(s.player.clues, 0);
    assert.equal(site(s).clues, 1);
    assert.equal(s.enemies.length, 0);
    assert.equal(s.campaign.carcosa!.stranger, 2);
    assert.equal(canAct(s, "resign"), null);
    s = begin(s, "resign");
    assert.equal(s.decision?.title, "Curtain Call");
    s = choose(save(s), id);
    assert.equal(s.status, "resolution");
    assert.equal(
      s.campaign.result,
      id === "police" ? "curtainR1" : "curtainR2",
    );
    assert.deepEqual(s.campaign.storyCards![s.leadInvestigator], [T.mask]);
    save(s);
  }
});
test("Hazards spread one step per round. Flames test once per round at the same site", () => {
  let s = at(last(0), T.lobby);
  s = move(s, T.theatre);
  assert.equal(s.test?.difficulty, 3);
  s = finish(reveal(s));
  assert.equal(s.player.damage, 1);
  s = move(move(s, T.lobby), T.theatre);
  assert.equal(s.test, null);
  site(s, T.trap).active = true;
  s = resolve(s, curtainEffect("spread"));
  assert.equal(site(s, T.backstage).horror, 1);
  assert.equal(site(s, T.trap).horror, undefined);
  s = resolve(s, curtainEffect("spread"));
  assert.equal(site(s, T.trap).horror, 1);
});
test("Ooze tests after leaving and deals both types on failure. Flooding cancels a failed move, preserving the action cost", () => {
  let s = last(1);
  site(s).horror = 1;
  s = move(s, T.lobby);
  assert.equal(s.player.location, T.lobby);
  assert.equal(s.test?.difficulty, 4);
  s = finish(reveal(s));
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
  s = last(2);
  site(s).horror = 1;
  s.bag = ["auto_fail"];
  s = move(s, T.lobby);
  assert.equal(s.player.location, T.theatre);
  assert.equal(s.test?.difficulty, 2);
  s = finish(reveal(save(s)));
  assert.equal(s.player.location, T.theatre);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.actions, 2);
  s = move(s, T.lobby);
  assert.equal(s.player.location, T.lobby);
  assert.equal(s.test, null);
  s = at(last(2), T.balcony);
  site(s).horror = 1;
  s = move(s, T.theatre);
  s = finish(reveal(s));
  assert.equal(s.player.location, T.theatre);
  assert.equal(s.player.damage, 2);
});
test("The reference scales skulls by horror and resolves the other three symbols even on a passing draw", () => {
  let s = game();
  assert.equal(tokenModifier(s, "skull", s.player), -1);
  s.player.horror = 3;
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  s.player.horror = 4;
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -4);
  s.player.horror = 0;
  for (const token of ["cultist", "tablet", "elder_thing"]) {
    s.bag = [token];
    assert.equal(tokenModifier(s, token, s.player), -5);
    s = resolve(s, {
      kind: "test",
      skill: "intellect",
      title: "Test",
      difficulty: 0,
    });
    s = finish(settle(reveal(s)));
    assert.equal(site(s).horror, 1);
  }
  assert.equal(s.player.horror, 2);
  site(s).horror = 3;
  assert.equal(validSave(s), false);
});
test("Royal Emissary damages only the adjacent area, cycles through victory and resets every source of doom", () => {
  let s = resolve(game(2), { kind: "doom", amount: 6 });
  assert.equal(s.agenda, 2);
  assert.equal(s.enemies[0].location, T.theatre);
  assert.equal(engaged(s).length, 1);
  const distant = s.companions[0];
  site(s, T.trap).active = true;
  distant.location = T.trap;
  s = settle(resolve(s, curtainEffect("endEnemy")));
  assert.equal(party(s).find((q) => q.code === distant.code)!.horror, 0);
  assert.equal(
    party(s).reduce((n, p) => n + p.horror, 0),
    1,
  );
  s.player.doom = 1;
  s.doom = 1;
  enemy(s, T.rats, { doom: 1 });
  s = defeat(s, T.emissary);
  assert.equal(s.agenda, 1);
  assert.equal(totalDoom(s), 3);
  assert.equal(s.doom, 3);
  assert.ok(s.victory.includes(T.emissary));
  s = resolve(s, { kind: "doom", amount: 3 });
  assert.equal(s.agenda, 2);
  assert.ok(!s.victory.includes(T.emissary));
  s = resolve(s, { kind: "doom", amount: 6 });
  assert.equal(s.status, "resolution");
  assert.ok(
    party(s).every(
      (q) => q.horror >= 100 && q.mentalTrauma === 1 && q.status === "defeated",
    ),
  );
  save(s);
});
test("The weakness preserves its owner, spawns aloof at a farthest site, and can be recovered by The Pale Mask Beckons", () => {
  let s = game(2);
  s.scenarioId = "03061";
  const bearer = s.companions[0];
  const c = give(s, T.mask, bearer);
  s = settle(resolve(s, { kind: "drawnCard", actor: bearer.code, id: c.id }));
  const en = s.enemies.find((e) => e.id === c.id)!;
  assert.equal(en.owner, bearer.code);
  assert.ok(en.aloof);
  assert.notEqual(en.location, T.theatre);
  s = defeat(s, T.mask);
  assert.ok(
    party(s)
      .find((q) => q.code === bearer.code)!
      .discard.some((x) => x.id === c.id),
  );
  s = settle(resolve(s, { kind: "revelation", code: "03105" }));
  assert.equal(s.enemies.find((e) => e.code === T.mask)?.id, c.id);
});
