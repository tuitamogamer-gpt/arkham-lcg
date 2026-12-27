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
import { EXPRESS as X, passengers, engines } from "../src/game/dunwichTrain";
import { expressHint } from "../src/game/essexCounty";
import {
  availableConnections,
  canAct,
  canPlay,
  party,
  movementBlocked,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { code as C } from "../src/game/data";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function train(team = [C(4)], seed = 144) {
  let s = createGame("standard", seed, team, {}, { scenarioId: X.scenario });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 9;
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      id: "train-" + p.code + "-" + i,
      code: C(89),
    }));
  }
  s.bag = ["0"];
  return s;
}
function place(s: GameState, i: number, code?: string) {
  const slot = s.locations[i];
  if (code) {
    const old = s.locations.find((l) => l.code === code);
    if (old) old.code = slot.code;
    slot.code = code;
  }
  return slot;
}
function position(s: GameState, i: number) {
  for (const l of s.locations.slice(0, i + 1)) {
    l.revealed = true;
    l.clues = 0;
  }
  s.player.location = s.locations[i].code;
  return s;
}
function enter(s: GameState, i: number, code: string) {
  place(s, i, code);
  position(s, i - 1);
  return begin(s, "move", undefined, code);
}
const draw = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const save = (s: GameState) => {
  assert.ok(validSave(s));
  return decodeSave(JSON.parse(JSON.stringify(s)))!;
};
const agenda = (s: GameState) => resolve(s, { kind: "doom", amount: 4 });
test("The train is a connected line with randomized coaches, locked unrevealed doors and a single engine", () => {
  const variants = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) {
    let s = train([C(4), C(1)], seed);
    assert.equal(s.locations.length, 7);
    assert.ok(passengers.includes(s.locations[0].code));
    assert.ok(engines.includes(s.locations[6].code));
    assert.equal(s.player.location, s.locations[0].code);
    assert.equal(s.companions[0].location, s.player.location);
    assert.equal(s.locations.filter((l) => l.revealed).length, 1);
    assert.deepEqual(availableConnections(s), [s.locations[1].code]);
    assert.deepEqual(
      availableConnections(s, s.locations[3].code).sort(),
      [s.locations[2].code, s.locations[4].code].sort(),
    );
    assert.ok(movementBlocked(s, s.locations[1].code));
    assert.ok(canAct(s, "resign"));
    assert.ok(estimate(s));
    variants.add(s.locations.map((l) => l.code).join());
    assert.equal(save(s).locations.length, 7);
    s.locations[6].code = s.locations[5].code;
    assert.equal(validSave(s), false);
  }
  assert.ok(variants.size > 1);
});
const estimate = (s: GameState) => expressHint(s)?.includes("Car 1 of 7");
for (const [i, card] of [91, 92, 90, 93, 94].entries()) {
  test(
    "Passenger Car " +
      passengers[i] +
      " accepts matching icons and offers the printed consequence",
    () => {
      let s = train();
      const item = give(s, C(card));
      s = enter(s, 1, passengers[i]);
      assert.ok(s.decision?.choices.some((c) => c.id === item.id));
      const hit = choose(save(s), "take");
      assert.equal(hit.player.damage, i < 2 ? 2 : i === 4 ? 1 : 0);
      assert.equal(hit.player.horror, i === 4 ? 1 : i >= 2 ? 2 : 0);
      s = choose(s, item.id);
      assert.equal(s.player.damage + s.player.horror, 0);
      assert.equal(s.player.discard.at(-1)?.code, C(card));
      assert.equal(movementBlocked(s, s.locations[0].code), null);
    },
  );
}
test("An insufficient hand cannot be discarded. Two separate icons are payable in order, including wild", () => {
  let short = train();
  give(short, C(87));
  short = enter(short, 1, passengers[0]);
  assert.ok(!short.decision);
  assert.equal(short.player.damage, 2);
  let s = train();
  const first = give(s, C(87)),
    second = give(s, C(82));
  s = enter(s, 1, passengers[0]);
  s = choose(s, first.id);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [second.id],
  );
  assert.equal(choose(save(s), second.id).player.discard.length, 2);
});
test("Sleeping Car has one fixed clue and a once per group action to steal luggage", () => {
  let s = enter(train([C(4), C(1)]), 1, X.sleeping);
  assert.equal(s.locations[1].clues, 1);
  assert.equal(canAct(s, "expressLuggage"), null);
  s = begin(s, "expressLuggage");
  assert.equal(s.player.resources, 12);
  assert.equal(s.player.actions, 1);
  assert.equal(s.campaign.dunwich?.luggageStolenBy, C(4));
  assert.ok(canAct(s, "expressLuggage"));
});
test("Parlor Car blocks Investigate actions and events, with an alternative three-resource action", () => {
  let s = enter(train(), 1, X.parlor);
  assert.ok(canAct(s, "investigate"));
  assert.ok(canPlay(s, give(s, "02023").id));
  s.player.resources = 2;
  assert.ok(canAct(s, "expressParlor"));
  s.player.resources = 3;
  s = begin(s, "expressParlor");
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.clues, 1);
  assert.equal(s.locations[1].clues, 0);
  assert.ok(canAct(s, "expressParlor"));
});
test("Dining Car finds a Grappling Horror in the discard. Its engagement prevents movement", () => {
  let s = train();
  s.encounterDeck = [X.rails];
  s.encounterDiscard = [X.horror];
  s = enter(s, 1, X.dining);
  assert.equal(s.enemies[0].code, X.horror);
  assert.ok(s.enemies[0].engaged);
  assert.ok(movementBlocked(s, s.locations[0].code));
  s.enemies[0].engaged = false;
  assert.equal(movementBlocked(s, s.locations[0].code), null);
});
test("Emergent Monstrosity spawns exhausted in the next car or the engine if drawn there", () => {
  for (const n of [0, 6]) {
    let s = draw(position(train(), n), X.monstrosity);
    assert.equal(s.enemies[0].location, s.locations[Math.min(n + 1, 6)].code);
    assert.ok(s.enemies[0].exhausted);
    assert.ok(!s.enemies[0].engaged);
  }
});
test("A Helpless Passenger surges, can be rescued without an attack, and frightens everyone if discarded", () => {
  let s = position(train([C(4), C(1)]), 1);
  s.encounterDeck = [X.monstrosity];
  s = draw(s, X.passenger);
  assert.equal(s.locations[0].passengers, 1);
  assert.equal(s.enemies[0].code, X.monstrosity);
  assert.ok(canAct(s, "expressParley"));
  position(s, 0);
  enemy(s, X.horror);
  s = begin(save(s), "expressParley");
  const passenger = s.player.assets.find((a) => a.code === X.passenger)!;
  assert.ok(passenger);
  assert.equal(s.player.damage, 0);
  assert.equal(s.locations[0].passengers, undefined);
  s = resolve(s, { kind: "discardAsset", id: passenger.id });
  assert.deepEqual(
    party(s).map((p) => p.horror),
    [1, 1],
  );
  assert.ok(s.encounterDiscard.includes(X.passenger));
});
test("Claws of Steam must first damage one's own assets, then the investigator, and blocks movement this round", () => {
  let s = position(train(), 1);
  s.bag = ["auto_fail"];
  const passenger = equip(s, X.passenger);
  s = draw(s, X.steam);
  assert.equal(s.test?.difficulty, 3);
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [passenger.id],
  );
  s = choose(save(s), passenger.id);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.ok(movementBlocked(s, s.locations[0].code));
  s = resolve(s, { kind: "newRound", actor: "scenario" });
  assert.equal(movementBlocked(s, s.locations[0].code), null);
});
test("Broken Rails steals an action from everyone here and discards an asset only at four damage", () => {
  let s = train([C(4), C(1), C(10)]);
  const here = s.companions[0];
  here.damage = 4;
  s.companions[1].location = s.locations[2].code;
  equip(s, C(87));
  equip(s, C(87), {}, here);
  s = settle(draw(s, X.rails));
  assert.deepEqual(
    party(s).map((p) => [p.code, p.actions]),
    party(s).map((p) => [p.code, p.location === s.locations[0].code ? 2 : 3]),
  );
  assert.deepEqual(
    party(s).map((p) => [p.code, p.assets.length]),
    party(s).map((p) => [p.code, p.code === C(4) ? 1 : 0]),
  );
});
test("Across Space and Time discards three cards from the investigator's deck even outside Essex", () => {
  let s = train();
  s.player.deck.unshift({ id: "across", code: X.across });
  s = resolve(s, { kind: "draw", amount: 1 });
  assert.equal(s.player.deck.length, 7);
  assert.deepEqual(
    s.player.discard.map((c) => c.code),
    [C(89), C(89), C(89), X.across],
  );
});
test("The first four agendas remove one, one, two and two cars. Victory, assets, passengers, enemies and clues resolve once", () => {
  let s = train();
  place(s, 1, X.parlor);
  position(s, 6);
  s.player.clues = 5;
  s.locations[0].passengers = 1;
  s.locations[0].attached = [
    { id: "left", code: "01038", exhausted: false, owner: s.player.code },
  ];
  enemy(s, X.horror, { engaged: false, location: s.locations[0].code });
  for (const active of [6, 5, 3, 1]) {
    s = agenda(s);
    assert.equal(s.status, "playing");
    assert.equal(s.locations.filter((l) => l.active).length, active);
    assert.equal(s.player.clues, 0);
    assert.equal(s.player.horror, 1);
    assert.equal(s.enemies.length, 0);
    assert.ok(s.encounterDiscard.includes(X.horror));
    assert.equal(s.player.discard[0].code, "01038");
    s = save(s);
  }
  assert.deepEqual(s.victory, [X.parlor]);
  s = agenda(s);
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "expressR2");
  assert.equal(s.player.mentalTrauma, 1);
  assert.ok(save(s));
});
test("An investigator in a lost car is defeated, the others survive, and the weakness is carried forward", () => {
  let s = train([C(4), C(1)]);
  s.companions[0].location = s.locations[1].code;
  s = agenda(s);
  assert.equal(party(s).find((p) => p.code === C(4))?.status, "defeated");
  assert.equal(s.status, "playing");
  s = agenda(save(s));
  assert.equal(s.campaign.result, "expressNone");
  assert.deepEqual(s.campaign.storyCards?.[C(4)], [X.across]);
  assert.deepEqual(s.campaign.storyCards?.[C(1)], [X.across]);
  assert.ok(save(s));
});
for (const skill of ["agility", "combat"]) {
  test(
    "Run! · failing " +
      skill +
      " adds the matching trauma before completing the engine objective",
    () => {
      let s = train();
      s.bag = ["auto_fail"];
      s = enter(s, 6, X.engine);
      assert.equal(s.act, 2);
      assert.equal(s.locations[6].clues, 2);
      s = choose(save(s), skill);
      assert.equal(s.test?.skill, skill);
      assert.equal(s.test?.difficulty, 3);
      s = finish(reveal(s));
      assert.equal(s.player.mentalTrauma, Number(skill === "agility"));
      assert.equal(s.player.physicalTrauma, Number(skill === "combat"));
      s = resolve(s, { kind: "discover", amount: 2 });
      assert.equal(s.campaign.result, "expressR1");
      assert.equal(
        s.player.xp,
        1 + Number(s.locations.some((l) => l.code === X.parlor)),
      );
      assert.ok(save(s));
    },
  );
}
test("Engine Car variants draw a searched Grappling Horror or three encounter cards only when revealed", () => {
  for (const engine of [X.grappleEngine, X.encounterEngine]) {
    let s = train();
    s.encounterDeck = [X.rails, X.rails, X.monstrosity, X.horror];
    s = enter(s, 6, engine);
    s = choose(s, "agility");
    s.test!.bonus += 10;
    s = finish(reveal(s));
    assert.equal(
      s.enemies[0]?.code,
      engine === X.grappleEngine ? X.horror : X.monstrosity,
    );
    assert.equal(s.encounterDeck.length, engine === X.grappleEngine ? 3 : 1);
    assert.equal(s.player.mentalTrauma, 0);
  }
});
test("Reference skull scales with agenda, tablet gives doom to nearest or all Cultists", () => {
  for (const difficulty of ["standard", "hard"] as const) {
    let s = train();
    s.difficulty = difficulty;
    assert.equal(
      tokenModifier(s, "skull", s.player),
      difficulty === "hard" ? -2 : -1,
    );
    s.bag = ["tablet"];
    enemy(s, "01169", { engaged: false, location: s.locations[1].code });
    enemy(s, "01170", { engaged: false, location: s.locations[3].code });
    s = reveal(begin(s, "investigate"));
    assert.equal(s.test?.modifier, difficulty === "hard" ? -4 : -2);
    assert.equal(totalDoom(s), difficulty === "hard" ? 2 : 1);
    assert.equal(s.enemies[0].doom, 1);
  }
});
test("On a failed test the cultist token ends the investigator's turn. Hard draws another token", () => {
  for (const hard of [true, false]) {
    let s = train([C(4), C(1)]);
    s.phase = "investigation";
    s.difficulty = hard ? "hard" : "standard";
    s.bag = hard ? ["cultist", "0"] : ["cultist"];
    s = begin(s, "investigate");
    s.test!.difficulty = 10;
    s.seed = 1;
    s = reveal(s);
    assert.equal(s.test?.tokens.length, hard ? 2 : 1);
    s = finish(s);
    assert.equal(party(s).find((p) => p.code === C(4))?.turnEnded, true);
  }
});
test("A failed elder thing token discards one card on standard and one per point on hard", () => {
  for (const hard of [true, false]) {
    let s = train();
    s.difficulty = hard ? "hard" : "standard";
    s.bag = ["elder_thing"];
    for (let n = 0; n < 4; n++) give(s, C(89));
    s = begin(s, "investigate");
    s.test!.difficulty = 10;
    s = finish(reveal(s));
    assert.equal(s.player.hand.length, hard ? 0 : 3);
  }
});
