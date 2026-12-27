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
} from "./upgradeFixtures";
import {
  SPACE as S,
  extraCopies,
  dimensionPrinting,
} from "../src/game/lostBoard";
import {
  availableConnections,
  canAct,
  enemyHealth,
  engaged,
  party,
  movementBlocked,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { code as C, card } from "../src/game/data";
import { canInspectCard, availableCards } from "../src/game/knowledge";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function lost(team = [C(4)]) {
  let s = createGame("standard", 448, team, {}, { scenarioId: S.scenario });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 9;
    p.deck = Array.from({ length: 12 }, (_, i) => ({
      id: "lost-" + p.code + "-" + i,
      code: C(89),
    }));
  }
  s.bag = ["0"];
  s.encounterDeck = [];
  s.encounterDiscard = [];
  return s;
}
const draw = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const save = (s: GameState) => {
  assert.ok(validSave(s));
  return decodeSave(JSON.parse(JSON.stringify(s)))!;
};
const agenda = (s: GameState) => resolve(s, { kind: "doom", amount: 6 });
const site = (s: GameState, code: string) =>
  s.locations.find((l) => l.code === code)!;
function put(s: GameState, code: string, clues = 1) {
  const l = site(s, code);
  l.active = l.revealed = true;
  l.clues = clues;
  return l;
}
const at = (s: GameState, code: string) => {
  s.player.location = code;
  return s;
};
test("Only Another Dimension starts active. Board keys for extra copies do not duplicate catalog entries", () => {
  let s = lost();
  assert.deepEqual(
    s.locations.filter((l) => l.active).map((l) => l.code),
    [S.start],
  );
  assert.deepEqual(availableConnections(s), []);
  assert.ok(canAct(s, "resign"));
  assert.ok(canAct(s, "spaceAdvance"));
  assert.ok(!canInspectCard(s, "02326.2"));
  s = draw(draw(s, S.bridge), S.bridge);
  assert.equal(s.player.resources, 5);
  assert.deepEqual(availableConnections(s), [S.bridge, "02326.2"]);
  assert.ok(canInspectCard(s, "02326.2"));
  assert.equal(card("02326.2"), card(S.bridge));
  assert.equal(availableCards(s).filter((c) => c.code === S.bridge).length, 1);
  assert.equal(s.discoveries!.cards.includes("02326.2"), false);
  s = begin(save(s), "move", undefined, "02326.2");
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(site(s, S.bridge).clues, 2);
  assert.equal(site(s, "02326.2").clues, 1);
  s = save(s);
  for (const invalid of [
    "02326.3",
    "02324.5",
    "02327.2",
    "02326.20",
    "02324.1",
    "12004.2",
  ]) {
    assert.equal(card(invalid), undefined);
    const copy = structuredClone(s);
    site(copy, "02326.2").code = copy.player.location = invalid;
    assert.equal(validSave(copy), false);
  }
});
test("Each of the five additional copies has its own legal saved slot, independent of siblings", () => {
  let s = lost();
  for (const key of extraCopies) {
    put(s, key);
    s.player.location = key;
    s = save(s);
    assert.equal(dimensionPrinting(key), card(key).code);
    assert.ok(availableConnections(s).includes(S.start));
  }
  site(s, S.start).doom = 1;
  assert.equal(validSave(s), false);
});
test("Act search costs one action, discards three, and resolves the chosen revelation without triggering Surge", () => {
  let s = lost();
  s.encounterDeck = [S.tear, S.collapse, S.cascade, S.seeker];
  s = begin(s, "spaceSearch");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [S.tear, S.cascade],
  );
  s = choose(save(s), S.tear);
  assert.equal(s.player.actions, 2);
  assert.ok(site(s, S.tear).revealed);
  assert.deepEqual(s.encounterDeck, [S.seeker]);
  assert.deepEqual(s.encounterDiscard, [S.collapse, S.cascade]);
  assert.equal(s.enemies.length, 0);
  s = begin(s, "spaceSearch");
  assert.equal(s.player.actions, 1);
  // Once the search resolves the empty encounter deck is refilled.
  assert.deepEqual(
    [...s.encounterDeck].sort(),
    [S.collapse, S.cascade, S.seeker].sort(),
  );
});
test("Act 1 opens the Edge. Act 2 requires two personal clues. Closing the rift removes the Edge and displaces occupants", () => {
  let s = lost();
  put(s, S.cascade, 3);
  s.player.clues = 2;
  s = begin(s, "spaceAdvance");
  assert.equal(s.act, 2);
  assert.equal(s.player.clues, 0);
  assert.equal(s.player.actions, 3);
  s = begin(s, "move", undefined, S.cascade);
  assert.ok(movementBlocked(s, S.edge));
  s.player.clues = 3;
  s = begin(s, "move", undefined, S.edge);
  assert.equal(s.act, 3);
  assert.equal(site(s, S.edge).clues, 2);
  assert.equal(s.player.clues, 3);
  enemy(s, S.seeker, { engaged: false, exhausted: true });
  s = begin(save(s), "spaceAdvance");
  assert.equal(s.act, 4);
  assert.equal(s.player.location, S.start);
  assert.equal(s.enemies[0].location, S.start);
  assert.equal(s.player.horror, 1);
  assert.ok(!site(s, S.edge).active && site(s, S.time).active);
  assert.ok(!s.encounterDiscard.includes(S.edge));
  s.player.actions = 3;
  s = begin(s, "move", undefined, S.cascade);
  s = begin(s, "move", undefined, S.time);
  assert.ok(canAct(s, "resign"));
  s = resolve(s, { kind: "discover", amount: 2 });
  s = begin(save(s), "resign");
  assert.equal(s.campaign.result, "lostR1");
  assert.equal(s.player.status, "resigned");
  assert.equal(site(s, S.time).clues, 0);
  assert.ok(save(s));
});
test("Only investigators at the Edge can spend the six group clues, and each displaced investigator suffers horror", () => {
  let s = lost([C(4), C(1)]);
  s.act = 3;
  put(s, S.edge);
  s.player.location = S.edge;
  s.player.clues = 5;
  s.companions[0].clues = 1;
  assert.ok(canAct(s, "spaceAdvance"));
  s.companions[0].location = S.edge;
  s = settle(begin(s, "spaceAdvance"));
  assert.equal(s.act, 4);
  assert.ok(
    party(s).every(
      (p) => p.clues === 0 && p.horror === 1 && p.location === S.start,
    ),
  );
  assert.ok(save(s));
});
test("Edge of the Universe blocks draws during upkeep only, with no change to resource gain", () => {
  let s = lost();
  s.act = 3;
  put(s, S.edge);
  s.player.location = S.edge;
  s.phase = "upkeep";
  s = resolve(s, { kind: "draw" }, { kind: "gain", amount: 1 });
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.resources, 10);
  s.phase = "investigation";
  s = resolve(s, { kind: "draw" });
  assert.equal(s.player.hand.length, 1);
});
test("The first two agendas shuffle discard, resolve a location, then apply recorded students and sacrifices", () => {
  let s = lost([C(4), C(1)]);
  s.campaign.dunwich!.studentsRescued = false;
  s.campaign.dunwich!.sacrificed = ["02080", "02040"];
  s.encounterDiscard = [S.bridge];
  s = agenda(s);
  assert.equal(s.agenda, 2);
  assert.ok(site(s, S.bridge).active);
  assert.equal(s.player.resources, 7);
  assert.ok(party(s).every((p) => p.horror === 1));
  s.encounterDeck = [S.tear];
  s.bag = ["auto_fail"];
  s = agenda(save(s));
  assert.equal(s.agenda, 3);
  assert.ok(site(s, S.tear).active);
  assert.equal(s.test?.difficulty, 2);
  s = finish(reveal(s));
  assert.equal(s.test?.difficulty, 2);
  s = finish(reveal(s));
  assert.ok(party(s).every((p) => p.damage === 2));
  assert.ok(validSave(s));
});
test("When earlier chapters saved the students and no names were sacrificed, only the location revelation resolves", () => {
  let s = lost();
  s.campaign.dunwich!.studentsRescued = true;
  s.encounterDeck = [S.bridge, S.tear];
  s = agenda(agenda(s));
  assert.equal(s.agenda, 3);
  assert.ok(!s.test);
  assert.equal(s.player.damage + s.player.horror, 0);
});
test("Breaking Through chooses the Edge if available and otherwise Another Dimension. The last agenda loops through attacks in player order", () => {
  for (const edge of [true, false]) {
    let s = lost([C(4), C(10)]);
    if (edge) {
      s.act = 2;
      site(s, S.edge).active = true;
    }
    s.agenda = 3;
    s = agenda(s);
    assert.equal(s.agenda, 4);
    const yog = s.enemies[0];
    assert.equal(yog.code, S.yog);
    assert.equal(yog.location, edge ? S.edge : S.start);
    assert.equal(enemyHealth(s, yog), 16);
    assert.equal(engaged(s).length, edge ? 0 : 1);
    s = agenda(save(s));
    assert.equal(s.agenda, 4);
    assert.equal(s.doom, 0);
    assert.equal(s.player.code, C(4));
    s = choose(s, "5");
    assert.equal(s.player.code, C(10));
    s = choose(save(s), "5");
    assert.ok(
      party(s).every(
        (p) => p.damage === 1 && p.horror === 0 && p.deck.length === 7,
      ),
    );
    assert.ok(save(s));
  }
});
test("Yog-Sothoth is Massive, cannot evade or make attacks of opportunity, and defeating it immediately wins", () => {
  let s = lost();
  s.agenda = 3;
  s = agenda(s);
  const yog = s.enemies[0];
  assert.equal(enemyHealth(s, yog), 10);
  assert.ok(canAct(s, "evade", yog.id));
  s = resolve(s, { kind: "evadeEnemy", id: yog.id });
  assert.ok(!s.enemies[0].exhausted);
  s = begin(s, "resource");
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.player.resources, 10);
  s = resolve(s, { kind: "enemyDamage", id: yog.id, amount: 10 });
  assert.equal(s.campaign.result, "lostR3");
  assert.equal(s.campaign.dunwich?.yogDefeated, true);
});
test("Yog's replacement reaction can prevent part of the horror. Using the last card drives the investigator insane", () => {
  let s = lost();
  s.agenda = 3;
  s = agenda(s);
  s = resolve(s, { kind: "attack", source: S.end, id: s.enemies[0].id });
  const reduced = choose(s, "3");
  assert.equal(reduced.player.damage, 1);
  assert.equal(reduced.player.horror, 2);
  assert.equal(reduced.player.deck.length, 9);
  s.player.deck.length = 2;
  s = choose(s, "2");
  assert.equal(s.campaign.result, "lostNone");
  assert.equal(s.player.mentalTrauma, card(s.player.code).sanity);
  assert.deepEqual(s.campaign.dunwich?.insane, [s.player.code]);
  assert.ok(save(s));
});
test("Tear Through Space surges only on draw. At round end it can take doom or discard and displace its occupants", () => {
  let s = lost();
  s.encounterDeck = [S.seeker];
  s = draw(s, S.tear);
  assert.equal(s.enemies[0].code, S.seeker);
  assert.ok(site(s, S.tear).active);
  s.enemies = [];
  s.player.location = S.tear;
  s.encounterDeck = [S.seeker];
  s = resolve(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(s.decision?.title, "Tear Through Space");
  const keep = choose(save(s), "doom");
  assert.equal(site(keep, S.tear).doom, 1);
  assert.equal(totalDoom(keep), 2);
  assert.ok(save(keep));
  const drop = choose(s, "discard");
  assert.ok(!site(drop, S.tear).active);
  assert.equal(drop.player.location, S.start);
  assert.equal(drop.player.horror, 1);
});
test("Prismatic Cascade forces a random discard, then discards the location after the last clue", () => {
  let s = lost();
  give(s, C(89));
  s = draw(s, S.cascade);
  assert.equal(s.player.hand.length, 0);
  s = begin(s, "move", undefined, S.cascade);
  s = resolve(s, { kind: "discover", amount: 3 });
  assert.equal(s.player.clues, 3);
  assert.ok(!site(s, S.cascade).active);
  assert.equal(s.player.location, S.start);
  assert.equal(s.player.horror, 1);
  assert.ok(s.encounterDiscard.includes(S.cascade));
});
test("Endless Bridge offers doom or discard after leaving. The departing investigator is not displaced twice", () => {
  let s = lost([C(4), C(1)]);
  s = draw(s, S.bridge);
  for (const p of party(s)) p.location = S.bridge;
  s = begin(s, "move", undefined, S.start);
  const keep = choose(s, "doom");
  assert.equal(totalDoom(keep), 1);
  assert.equal(site(keep, S.bridge).doom, 1);
  const drop = choose(s, "discard");
  assert.equal(party(drop).find((p) => p.code === C(4))?.horror, 0);
  assert.equal(party(drop).find((p) => p.code === C(1))?.horror, 1);
  assert.ok(!site(drop, S.bridge).active);
});
test("Steps draws the topmost Madness. A failed departure shuffles the location and redirects the move", () => {
  let s = lost();
  s.player.discard = [
    { id: "first", code: "01096" },
    { id: "second", code: "02178" },
    { id: "third", code: C(89) },
  ];
  s = draw(s, S.steps);
  assert.equal(s.player.deck.length, 9);
  assert.equal(s.player.discard.at(-1)?.code, "02178");
  s.act = 2;
  site(s, S.edge).active = true;
  s.player.clues = 2;
  s.player.location = S.steps;
  s = begin(s, "move", undefined, S.edge);
  assert.equal(s.test?.difficulty, 2);
  const success = structuredClone(s);
  success.test!.bonus = 10;
  assert.equal(finish(reveal(success)).player.location, S.edge);
  s.bag = ["auto_fail"];
  s = finish(reveal(s));
  assert.equal(s.player.location, S.start);
  assert.equal(s.player.horror, 1);
  assert.ok(!site(s, S.steps).active);
  assert.ok(s.encounterDeck.includes(S.steps));
});
test("Dimensional Doorway draws the latest discarded Hex, then charges two resources or returns to the encounter deck", () => {
  let s = lost([C(4), C(10)]);
  s.encounterDeck = [S.seeker];
  s.encounterDiscard = ["02084", "02083", S.collapse];
  s = draw(s, S.door);
  assert.equal(s.test?.source, "02083");
  s.test!.bonus += 10;
  s = finish(reveal(s));
  s.player.location = S.door;
  s = reduceGame(s, { type: "endTurn" });
  assert.equal(s.decision?.title, "Dimensional Doorway");
  const pay = choose(save(s), "pay");
  assert.equal(party(pay).find((p) => p.code === C(4))?.resources, 7);
  const drop = choose(s, "shuffle");
  assert.ok(drop.encounterDeck.includes(S.door));
  assert.equal(party(drop).find((p) => p.code === C(4))?.horror, 1);
});
test("Traveler chooses a spawn location, flips a clue, and forces a spent Cascade out of play", () => {
  let s = lost();
  put(s, S.cascade, 1);
  put(s, S.bridge);
  s = draw(s, S.traveler);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [S.cascade, S.bridge],
  );
  s = choose(s, S.cascade);
  assert.ok(!site(s, S.cascade).active);
  assert.equal(s.enemies[0].location, S.start);
  assert.equal(s.enemies[0].doom, 2);
  s = lost();
  s.encounterDeck = [S.seeker];
  s = draw(s, S.traveler);
  assert.equal(s.enemies.length, 0);
  assert.ok(s.encounterDiscard.includes(S.traveler));
});
test("When a Traveler moves with the investigator it flips a clue at the destination", () => {
  let s = lost();
  put(s, S.bridge, 2);
  enemy(s, S.traveler);
  s = resolve(s, { kind: "move", target: S.bridge });
  assert.equal(site(s, S.bridge).clues, 1);
  assert.equal(s.enemies[0].doom, 1);
});
test("Yithian Starseeker spawns at the origin and adds doom only over ten discarded cards", () => {
  for (const n of [10, 11]) {
    let s = lost();
    put(s, S.steps);
    s.player.location = S.steps;
    s = draw(s, S.seeker);
    assert.equal(s.enemies[0].location, S.start);
    s.player.discard = Array.from({ length: n }, (_, i) => ({
      id: "trash" + i,
      code: C(89),
    }));
    s = resolve(s, { kind: "attack", source: S.end, id: s.enemies[0].id });
    assert.equal(totalDoom(s), Number(n === 11));
  }
});
test("Collapsing Reality deals two damage on stable ground and one plus the agenda horror on unstable ground", () => {
  let s = draw(lost(), S.collapse);
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 0);
  s = lost();
  put(s, S.tear);
  s = draw(at(s, S.tear), S.collapse);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.location, S.start);
});
test("Wormhole discards until a location, resolves its revelation and moves there for 1 horror", () => {
  let s = lost();
  s.encounterDeck = [S.seeker, S.bridge, S.collapse];
  s = draw(s, S.wormhole);
  assert.deepEqual(s.encounterDiscard, [S.seeker, S.wormhole]);
  assert.equal(s.player.resources, 7);
  assert.equal(s.player.location, S.bridge);
  assert.equal(s.player.horror, 1);
  assert.deepEqual(s.encounterDeck, [S.collapse]);
});
test("Vast Expanse surges without a path and otherwise tests the number of locations capped at five", () => {
  let s = lost();
  s.encounterDeck = [S.seeker];
  s = draw(s, S.expanse);
  assert.equal(s.enemies[0].code, S.seeker);
  s = lost();
  for (const key of [...extraCopies, S.tear]) put(s, key);
  assert.equal(tokenModifier(s, "skull", s.player), -5);
  s.difficulty = "expert";
  assert.equal(tokenModifier(s, "skull", s.player), -6);
  s.bag = ["auto_fail"];
  s = draw(s, S.expanse);
  assert.equal(s.test?.difficulty, 5);
  s = finish(reveal(s));
  assert.equal(s.player.horror, 5);
});
test("Cultist redraws and forces a move on standard failure or hard regardless of outcome. No revelation occurs", () => {
  for (const hard of [true, false]) {
    let s = lost();
    s.bag = ["cultist", "0"];
    s.seed = 1;
    s.difficulty = hard ? "hard" : "standard";
    s.encounterDeck = [S.collapse, S.bridge];
    s = begin(s, "investigate");
    s.test!.difficulty = hard ? 0 : 10;
    s = reveal(s);
    assert.deepEqual(s.test?.tokens, ["cultist", "0"]);
    s = finish(s);
    assert.equal(s.player.location, S.bridge);
    assert.equal(s.player.resources, 9);
    assert.equal(s.player.horror, 0);
  }
});
test("Tablet brings an attack from Yog-Sothoth after the test, even at another location", () => {
  let s = lost();
  s.agenda = 3;
  s = agenda(s);
  put(s, S.tear);
  s.player.location = S.tear;
  s.bag = ["tablet"];
  s.difficulty = "hard";
  s = reveal(begin(s, "investigate"));
  assert.equal(s.test?.modifier, -5);
  s = reduceGame(s, { type: "resolve" });
  assert.equal(s.decision?.title, "Yog-Sothoth");
  s = choose(s, "4");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
});
test("Elder thing uses the current effective shroud and discards an unstable site on failure", () => {
  let s = lost();
  put(s, "02326.2", 2).reduction = 1;
  s.encounterDeck = [S.seeker];
  s.player.location = "02326.2";
  s.bag = ["elder_thing"];
  assert.equal(tokenModifier(s, "elder_thing", s.player), -3);
  s.difficulty = "hard";
  s = reveal(begin(s, "investigate"));
  assert.equal(s.test?.modifier, -6);
  s = finish(s);
  assert.equal(s.player.location, S.start);
  assert.equal(s.player.horror, 1);
  assert.ok(s.encounterDiscard.includes(S.bridge));
  assert.ok(!s.encounterDiscard.includes("02326.2"));
  assert.ok(save(s));
});
