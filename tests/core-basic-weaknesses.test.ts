import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  choose,
  enemy,
  equip,
  give,
  ready,
  resolve,
  settle,
} from "./upgradeFixtures";
import {
  code as C,
  card,
  STARTER_DECKS,
  CORE_BASIC_WEAKNESSES,
} from "../src/game/data";
import {
  canAct,
  canPlay,
  gameSummary,
  health,
  party,
  reduceGame as raw,
  sanity,
  totalDoom,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { visibleSnapshot } from "../src/game/presentation";
import type { GameState } from "../src/game/types";
import { tableProblems } from "./invariants";

const AMNESIA = C(97),
  BUG = C(98),
  LURKER = C(99),
  RELIC = C(96);
const JOE = C(4),
  DANI = C(1),
  DEXTER = C(10),
  MARIE = "60451";
const ROOM = C(113),
  DORMS = C(117),
  QUAD = C(116),
  HALL = C(118),
  OBSERVATORY = C(119),
  LIBRARY = C(120);
function draw(s: GameState, code: string) {
  s.player.deck.unshift({ id: `top-${s.nextId++}`, code });
  return resolve(s, { kind: "draw" });
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const decoded = decodeSave(json);
  assert.ok(decoded);
  assert.deepEqual(JSON.parse(JSON.stringify(decoded)), json);
  return decoded;
}
function open(s: GameState, ...locations: string[]) {
  for (const c of locations)
    s.locations.find((l) => l.code === c)!.active = true;
}
const actor = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const remove = (s: GameState, owner = s.player.code) =>
  step(s, { type: "act", kind: "removeThreat", target: BUG, source: owner });
const lurker = (s: GameState) => s.enemies.find((x) => x.code === LURKER)!;
const advance = (s: GameState) =>
  resolve(s, { kind: "investigationEnd", actor: "scenario" });
function activeLurker() {
  const s = ready([JOE]);
  open(s, DORMS, QUAD);
  return draw(s, LURKER);
}

for (const weakness of [AMNESIA, BUG, LURKER])
  test(`${card(weakness).name} can replace the supplied basic weakness and never opens in hand`, () => {
    const deck = STARTER_DECKS[JOE].map((x) =>
      CORE_BASIC_WEAKNESSES.includes(x) ? weakness : x,
    );
    let s = createGame("easy", 2634, [JOE], { [JOE]: deck });
    s = step(s, { type: "mulligan", ids: s.player.hand.map((c) => c.id) });
    assert.ok(!s.player.hand.some((c) => card(c.code).subtype_code));
    assert.ok(s.player.deck.some((c) => c.code === weakness));
    assert.deepEqual(tableProblems(reload(s)), []);
    const index = s.player.deck.findIndex((x) => x.code === weakness);
    s.player.deck.unshift(...s.player.deck.splice(index, 1));
    s = settle(step(s, { type: "act", kind: "draw" }));
    assert.deepEqual(tableProblems(reload(s)), []);
  });

test("Amnesia chooses one exact copy to retain and discards itself", () => {
  let s = ready([JOE]);
  const a = give(s, C(30)),
    b = give(s, C(30)),
    c = give(s, C(31));
  s = draw(s, AMNESIA);
  assert.equal(s.decision?.title, "Amnesia");
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [a.id, b.id, c.id],
  );
  s = choose(reload(s), b.id);
  assert.deepEqual(s.player.hand, [b]);
  assert.deepEqual(
    s.player.discard.map((x) => x.code),
    [AMNESIA, a.code, c.code],
  );
  assert.equal(s.player.actions, 3);
  assert.equal(s.queue.length, 0);
});
test("Amnesia protects weaknesses from chosen discards", () => {
  let s = ready([JOE]);
  const dead = give(s, C(6));
  give(s, C(30));
  give(s, C(32));
  s = draw(s, AMNESIA);
  assert.deepEqual(s.player.hand, [dead]);
  assert.equal(s.decision, null);
});
test("Amnesia handles a short hand without asking a pointless question", () => {
  for (const count of [0, 1]) {
    let s = ready([JOE]);
    if (count) give(s, C(89));
    s = draw(s, AMNESIA);
    assert.equal(s.decision, null);
    assert.equal(s.player.hand.length, count);
    assert.equal(s.player.discard[0].code, AMNESIA);
  }
});
test("A simultaneous draw never discards another resolving weakness via Amnesia", () => {
  let s = ready([JOE]);
  give(s, C(30));
  give(s, C(31));
  s.player.deck.unshift(
    { code: AMNESIA, id: "amnesia" },
    { code: BUG, id: "bug" },
  );
  s = resolve(s, { kind: "draw", amount: 2 });
  assert.equal(s.player.hand.length, 0);
  assert.deepEqual(s.player.threats, [BUG]);
  assert.deepEqual(
    s.player.discard.map((x) => x.code),
    [AMNESIA, C(30), C(31)],
  );
});

test("The Gold Bug reduces both maxima, blocks accessory replacement and shuffles away for one action", () => {
  let s = ready([DEXTER]);
  const h = health(s),
    m = sanity(s);
  s.player.damage = s.player.horror = 1;
  s = draw(s, BUG);
  assert.deepEqual(s.player.threats, [BUG]);
  assert.equal(health(s), h - 1);
  assert.equal(sanity(s), m - 1);
  assert.equal(gameSummary(s).player.health, h - 2);
  assert.equal(gameSummary(s).player.sanity, m - 2);
  const charm = give(s, C(61));
  assert.match(canPlay(s, charm.id)!, /Gold Bug/);
  s.player.actions = 1;
  assert.equal(canAct(s, "removeThreat", BUG), null);
  const seed = s.seed;
  s = remove(reload(s));
  assert.equal(s.player.actions, 0);
  assert.deepEqual(s.player.threats, []);
  assert.equal(s.player.deck.filter((c) => c.code === BUG).length, 1);
  assert.ok(!s.player.discard.some((c) => c.code === BUG));
  assert.notEqual(s.seed, seed);
  assert.deepEqual([health(s), sanity(s)], [h, m]);
  s.player.actions = 1;
  assert.equal(canPlay(s, charm.id), null);
  assert.ok(canAct(s, "removeThreat", BUG));
});
test("An investigator at the same location can shuffle The Gold Bug into its owner's deck", () => {
  let s = ready([JOE, DANI]);
  const other = actor(s, DANI);
  other.threats = [BUG];
  open(s, DORMS);
  other.location = DORMS;
  assert.ok(canAct(s, "removeThreat", BUG, DANI));
  other.location = ROOM;
  assert.equal(canAct(s, "removeThreat", BUG, DANI), null);
  s = remove(s, DANI);
  assert.equal(s.player.actions, 2);
  assert.ok(!actor(s, JOE).deck.some((c) => c.code === BUG));
  assert.ok(actor(s, DANI).deck.some((c) => c.code === BUG));
  assert.equal(actor(s, DANI).threats.length, 0);
  assert.equal(actor(s, DANI).actions, 3);
});
test("The Gold Bug forces a held accessory out while keeping its own slot", () => {
  let s = ready([DEXTER]);
  const charm = equip(s, C(61));
  s = draw(s, BUG);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [charm.id],
  );
  s = choose(reload(s), charm.id);
  assert.equal(s.player.assets.length, 0);
  assert.deepEqual(s.player.threats, [BUG]);
  assert.equal(s.player.discard[0].id, charm.id);
});
test("Relic Hunter gives room alongside The Gold Bug, which itself cannot be replaced", () => {
  let s = ready([DEXTER]);
  equip(s, RELIC);
  const charm = equip(s, C(61));
  s = draw(s, BUG);
  assert.equal(s.decision, null);
  const replacement = give(s, C(44));
  assert.equal(canPlay(s, replacement.id), null);
  s = step(s, { type: "play", id: replacement.id });
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [charm.id],
  );
  s = choose(s, charm.id);
  assert.deepEqual(s.player.threats, [BUG]);
  assert.deepEqual(
    s.player.assets.map((x) => x.code),
    [RELIC, C(44)],
  );
});
for (const kind of ["physical", "mental", "both"])
  test(`The Gold Bug checks defeat immediately · ${kind}`, () => {
    let s = ready([JOE, DANI]);
    if (kind !== "mental") s.player.damage = health(s) - 1;
    if (kind !== "physical") s.player.horror = sanity(s) - 1;
    s = draw(s, BUG);
    if (kind === "both") {
      assert.equal(s.decision?.title, "Choose trauma");
      s = choose(s, "mental");
    }
    assert.equal(actor(s, JOE).status, "defeated");
    assert.equal(actor(s, JOE).physicalTrauma, kind === "physical" ? 1 : 0);
    assert.equal(actor(s, JOE).mentalTrauma, kind !== "physical" ? 1 : 0);
    assert.equal(actor(s, DANI).status, "active");
  });
test("Removing The Gold Bug provokes an attack of opportunity", () => {
  let s = ready([JOE]);
  s = draw(s, BUG);
  enemy(s, C(121));
  s = settle(remove(s));
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage, card(C(121)).enemy_damage || 0);
  assert.equal(s.player.horror, card(C(121)).enemy_horror || 0);
  assert.ok(s.player.deck.some((c) => c.code === BUG));
});

test("The Nameless Lurker goes to its owner's discard if no location is empty", () => {
  let s = ready([JOE]);
  s = draw(s, LURKER);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.player.discard[0].code, LURKER);
  assert.ok(!s.encounterDiscard.includes(LURKER));
});
test("The Nameless Lurker can spawn at an unrevealed location and stays Aloof when you approach", () => {
  let s = activeLurker();
  assert.equal(lurker(s).owner, JOE);
  assert.equal(lurker(s).location, QUAD);
  assert.equal(lurker(s).aloof, true);
  assert.equal(lurker(s).engaged, false);
  assert.ok(!s.locations.find((l) => l.code === QUAD)?.revealed);
  const id = lurker(s).id;
  s.player.location = QUAD;
  s = resolve(s, { kind: "engagement" });
  assert.equal(lurker(s).engaged, false);
  assert.match(canAct(s, "fight", id)!, /aloof/);
  s = step(s, { type: "act", kind: "engage", target: id });
  assert.equal(lurker(s).engagedWith, JOE);
  assert.equal(canAct(s, "fight", id), null);
  s = step(s, { type: "act", kind: "fight", target: id });
  s = settle(step(step(s, { type: "reveal" }), { type: "resolve" }));
  assert.equal(s.enemies.length, 0);
  assert.ok(s.player.discard.some((c) => c.id === id && c.code === LURKER));
  assert.ok(!s.encounterDiscard.includes(LURKER));
});
test("Lurker spawn excludes investigators and enemies, with a player choice among tied farthest locations", () => {
  let s = ready([JOE, DANI]);
  open(s, DORMS, QUAD, HALL, OBSERVATORY, LIBRARY);
  actor(s, DANI).location = LIBRARY;
  s = draw(s, LURKER);
  assert.equal(s.decision?.title, "The Nameless Lurker");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id).sort(),
    [HALL, OBSERVATORY].sort(),
  );
  s = choose(reload(s), HALL);
  assert.equal(lurker(s).location, HALL);
  assert.equal(lurker(s).owner, JOE);
  const other = ready([JOE, DANI]);
  open(other, DORMS, QUAD, HALL, OBSERVATORY, LIBRARY);
  actor(other, DANI).location = LIBRARY;
  enemy(other, C(121), {
    engaged: false,
    engagedWith: undefined,
    location: HALL,
  });
  s = draw(other, LURKER);
  assert.equal(lurker(s).location, OBSERVATORY);
  assert.equal(s.decision, null);
});
function toEnemyPhase(s: GameState) {
  let state = raw(s, { type: "endTurn" });
  for (let i = 0; state.phase !== "enemy" && i < 30; i++) {
    assert.ok(state.event, "expected a pending checkpoint");
    state = raw(state, { type: "continue", eventId: state.event.id });
  }
  assert.equal(state.phase, "enemy");
  return state;
}
test("A ready Lurker receives exactly one doom at phase end without advancing the agenda", () => {
  let s = activeLurker();
  s.doom = 2;
  s = toEnemyPhase(s);
  assert.equal(s.agenda, 1);
  assert.equal(s.doom, 2);
  assert.equal(lurker(s).doom, 1);
  assert.equal(totalDoom(s), 3);
  assert.equal(visibleSnapshot(s).doom, 3);
  assert.equal(gameSummary(s).doom, 3);
  const history = s.eventHistory.find(
    (e) => e.title === "Doom placed on The Nameless Lurker",
  )!;
  assert.equal(history.card, LURKER);
  assert.ok(
    history.changes.some((x) => x.label === "The Nameless Lurker · Doom"),
  );
  assert.equal(lurker(reload(s)).doom, 1);
});
test("An exhausted Lurker never gains doom and a ready one already bearing doom gains no more", () => {
  let s = activeLurker();
  lurker(s).exhausted = true;
  s = toEnemyPhase(s);
  assert.equal(totalDoom(s), 0);
  s = activeLurker();
  lurker(s).doom = 1;
  s = toEnemyPhase(s);
  assert.equal(totalDoom(s), 1);
  assert.ok(
    !s.eventHistory.some(
      (e) => e.title === "Doom placed on The Nameless Lurker",
    ),
  );
});
test("Lurker doom counts at the next check, clears on advancement and vanishes with the enemy", () => {
  let s = activeLurker();
  lurker(s).doom = 1;
  s.doom = 1;
  s = resolve(s, { kind: "doom", amount: 1 });
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
  assert.ok(!lurker(s).doom);
  s = activeLurker();
  const id = lurker(s).id;
  lurker(s).doom = 1;
  s = resolve(s, { kind: "enemyDamage", id, amount: 1 });
  assert.equal(s.enemies.length, 0);
  assert.equal(totalDoom(s), 0);
  assert.ok(s.player.discard.some((c) => c.id === id));
});
test("Aloof printed on the Lurker survives round cleanup, unlike temporary Aloof", () => {
  let s = activeLurker();
  const temp = enemy(s, C(121), {
    engaged: false,
    engagedWith: undefined,
    aloof: true,
  });
  s.player.location = QUAD;
  s.encounterDeck = [C(121)];
  s = settle(resolve(s, { kind: "newRound", actor: "scenario" }));
  assert.equal(lurker(s).aloof, true);
  assert.equal(lurker(s).engaged, false);
  assert.equal(s.enemies.find((e) => e.id === temp.id)?.aloof, undefined);
});
test("Fire and the Lurker are simultaneous, and fire can defeat it before the doom trigger resolves", () => {
  let s = activeLurker();
  s.locations.find((l) => l.code === QUAD)!.fire = true;
  s.encounterDeck = [C(121)];
  s = advance(s);
  assert.equal(s.decision?.title, "Choose phase-end order");
  assert.equal(s.decision?.choices.length, 2);
  const fire = s.decision!.choices.find((c) => c.label.startsWith("Fire!"))!;
  s = choose(s, fire.id);
  assert.ok(!lurker(s));
  assert.ok(s.player.discard.some((c) => c.code === LURKER));
  assert.ok(
    !s.eventHistory.some(
      (e) => e.title === "Doom placed on The Nameless Lurker",
    ),
  );
});
test("The Lurker's Forced trigger resolves before an optional Ultimate Sacrifice", () => {
  let s = ready([JOE, MARIE]);
  open(s, DORMS);
  give(s, "60480", actor(s, MARIE));
  s = draw(s, LURKER);
  s = advance(s);
  assert.equal(s.decision?.title, "Ultimate Sacrifice");
  assert.equal(lurker(s).doom, 1);
  s = choose(s, MARIE);
  assert.equal(s.phase, "investigation");
  assert.equal(lurker(s).doom, 1);
});
test("Invalid enemy doom, missing owner or missing printed Aloof cannot enter a save", () => {
  const s = activeLurker();
  assert.ok(validSave(s));
  for (const patch of [
    { doom: -1 },
    { doom: 0.5 },
    { doom: 2 },
    { doom: "1" },
    { owner: undefined },
    { aloof: false },
  ]) {
    const broken = structuredClone(s);
    Object.assign(lurker(broken), patch);
    assert.equal(validSave(broken), false);
  }
});
