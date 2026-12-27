import test from "node:test";
import assert from "node:assert/strict";
import { card, code as C } from "../src/game/data";
import {
  availableConnections,
  canAct,
  canPlay,
  effectiveShroud,
  entryClues,
  groupClues,
  location,
  movementBlocked,
  movementTax,
  party,
  stats,
  totalDoom,
} from "../src/game/engine";
import type { GameState } from "../src/game/types";
import { validSave } from "../src/game/storage";
import { campaignKnowledge } from "../src/game/knowledge";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";

const joe = C(4),
  trish = C(7),
  dexter = C(10);
const room = C(113),
  quad = C(116),
  dorms = C(117),
  library = C(120);
const lock = C(157),
  rain = C(158),
  flood = C(159),
  suspicion = C(160),
  herring = C(161);
const bat = C(162),
  pursuit = C(163),
  gangster = C(164),
  crossfire = C(165),
  bird = C(166),
  eager = C(167);
const site = (s: GameState, code: string) =>
  s.locations.find((l) => l.code === code)!;
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const enemyAt = (s: GameState, code: string, at: string) =>
  enemy(s, code, { location: at, engaged: false, engagedWith: undefined });
const draw = (s: GameState, ...cards: string[]) => {
  s.encounterDeck.unshift(...cards);
  return resolve(s, { kind: "encounter" });
};
const doTest = (s: GameState) => finish(reveal(s));
const opened = (codes = [joe], bag = ["0"]) => {
  const s = ready(codes, bag);
  for (const l of s.locations) l.active = l.revealed = true;
  return s;
};

test("Arcane Lock stays on the location, discards an extra copy, and survives failed removal", () => {
  let s = draw(opened(), lock);
  assert.equal(location(s).arcaneLock, true);
  assert.deepEqual(s.encounterDiscard, []);
  assert.ok(campaignKnowledge(s).fronts.has(lock));
  s = draw(s, lock);
  assert.deepEqual(s.encounterDiscard, [lock]);
  assert.ok(canAct(s, "unlock", "agility"));
  s = begin(s, "unlock", undefined, "willpower");
  assert.equal(s.test?.difficulty, 4);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.player.actions, 2);
  s = doTest(s);
  assert.equal(location(s).arcaneLock, true);
  s = doTest(begin(s, "unlock", undefined, "intellect"));
  assert.equal(location(s).arcaneLock, undefined);
  assert.equal(s.player.actions, 1);
  assert.deepEqual(s.encounterDiscard, [lock, lock]);
  assert.ok(canAct(s, "unlock", "intellect"));
});

test("Leaving and entering locked sites costs one additional action apiece, not three separate actions", () => {
  let s = opened();
  location(s).arcaneLock = true;
  site(s, dorms).arcaneLock = true;
  assert.equal(movementTax(s, dorms), 2);
  s.player.actions = 2;
  assert.match(canAct(s, "move", dorms)!, /Arcane Lock/);
  const blocked = begin(s, "move", undefined, dorms);
  assert.equal(blocked.player.location, room);
  assert.equal(blocked.player.actions, 2);
  s.player.actions = 3;
  s = begin(s, "move", undefined, dorms);
  assert.equal(s.player.location, dorms);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 1);
  assert.equal(s.player.flags.spent, 3);
});

test("Fast travel still pays for locks, while unaffordable Olivier and Safeguard stay ready", () => {
  let s = opened([joe, trish]);
  for (const p of party(s)) p.location = quad;
  site(s, dorms).arcaneLock = true;
  const olivier = equip(s, C(46));
  const guard = equip(s, "60110", {}, s.companions[0]);
  s.player.actions = 0;
  assert.ok(canAct(s, "move", dorms));
  assert.ok(canAct(s, "olivier", dorms));
  assert.equal(olivier.exhausted, false);
  s.player.actions = 1;
  s = begin(s, "move", undefined, dorms);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.flags.quad, true);
  assert.equal(s.player.location, dorms);
  assert.equal(s.decision, null);
  assert.equal(member(s, trish).location, quad);
  assert.equal(
    member(s, trish).assets.find((a) => a.id === guard.id)?.exhausted,
    false,
  );
});

test("Movement paid by an event checks taxes before playing or healing", () => {
  let s = opened();
  location(s).arcaneLock = true;
  const fitness = give(s, "60164");
  const astral = give(s, "60413");
  const atlas = equip(s, "60222", { uses: 2 });
  s.player.actions = 1;
  assert.ok(canPlay(s, fitness.id));
  assert.ok(canPlay(s, astral.id));
  assert.ok(canAct(s, "esotericAtlas", atlas.id));
  s.player.actions = 2;
  assert.equal(canAct(s, "esotericAtlas", atlas.id), null);
  s.player.damage = 4;
  s = reduceGame(s, { type: "play", id: fitness.id });
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.location, dorms);
  assert.equal(s.player.damage, 2);
});

test("The Grapevine checks both sides of an intermediate lock and pays each step exactly once", () => {
  let s = opened(["60351"]);
  const vine = equip(s, "60359");
  const target = enemyAt(s, C(122), quad);
  site(s, dorms).arcaneLock = true;
  s.player.actions = 2;
  assert.match(canAct(s, "grapevine", vine.id, target.id)!, /movement costs/);
  s.player.actions = 3;
  s = begin(s, "grapevine", target.id, vine.id);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.location, quad);
  assert.equal(s.enemies[0].engagedWith, "60351");
});

test("Flash Flood stacks with shroud reductions, persists in play while investigating, leaves at round end", () => {
  let s = draw(draw(opened(), flood), flood);
  location(s).reduction = 1;
  assert.equal(location(s).flashFloods, 2);
  assert.equal(s.encounterDiscard.length, 0);
  assert.equal(effectiveShroud(location(s)), 9);
  assert.ok(campaignKnowledge(s).fronts.has(flood));
  s = begin(s, "investigate");
  assert.equal(s.test?.difficulty, 9);
  s = doTest(s);
  s.player.clues = 6;
  s = resolve(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(s.decision?.title, "Advance the act?");
  assert.equal(location(s).flashFloods, undefined);
  assert.deepEqual(s.encounterDiscard, [flood, flood]);
  assert.equal(effectiveShroud(location(s)), 1);
});

test("Remote investigation uses the target's Flash Flood and ignores the investigator's own", () => {
  let s = opened();
  const map = equip(s, C(33));
  location(s).flashFloods = 2;
  site(s, dorms).flashFloods = 1;
  site(s, dorms).clues = 2;
  s = begin(s, "investigate", map.id, dorms);
  assert.equal(s.test?.difficulty, 7);
});

test("Ward of Protection puts both canceled location attachments in the discard exactly once", () => {
  for (const code of [lock, flood]) {
    let s = opened();
    give(s, C(65));
    s = choose(draw(s, code), "ward");
    assert.deepEqual(s.encounterDiscard, [code]);
    assert.equal(location(s).arcaneLock, undefined);
    assert.equal(location(s).flashFloods, undefined);
    assert.equal(s.player.horror, 1);
  }
});

test("Downpour resolves one consequence per point failed, with choices until one pool runs out", () => {
  let s = opened([joe], ["auto_fail"]);
  s.player.clues = 1;
  s = draw(s, rain);
  assert.equal(s.test?.skill, "agility");
  assert.equal(s.test?.difficulty, 3);
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Downpour");
  s = choose(s, "action");
  assert.equal(s.player.actions, 2);
  s = choose(s, "clue");
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.player.flags.spent, undefined);
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, 7);
  assert.deepEqual(s.encounterDiscard, [rain]);
});

test("Downpour takes available actions during mythos, never removes unavailable clues or goes negative", () => {
  let s = opened([joe], ["auto_fail"]);
  s.phase = "mythos";
  s.player.actions = 1;
  s = doTest(draw(s, rain));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, 6);
  assert.equal(s.player.turnStarted, false);
  assert.equal(s.decision, null);
});

test("Red Herring scales with personal clues, returning one and dealing horror only on failure", () => {
  for (const clues of [0, 1, 2, 4]) {
    let s = opened([joe, trish], ["auto_fail"]);
    member(s, trish).clues = 5;
    s.player.clues = clues;
    s = draw(s, herring);
    assert.equal(s.test?.skill, "intellect");
    assert.equal(s.test?.difficulty, clues >= 2 ? 4 : 2);
    s = doTest(s);
    assert.equal(s.player.clues, Math.max(0, clues - 1));
    assert.equal(location(s).clues, 6 + Number(clues > 0));
    assert.equal(s.player.horror, 1);
    assert.equal(member(s, trish).clues, 5);
  }
});

test("Crossfire deals assignable damage to each investigator here only", () => {
  let s = opened([joe, trish, dexter]);
  member(s, dexter).location = dorms;
  equip(s, C(16), {}, member(s, trish));
  s = draw(s, crossfire);
  assert.equal(s.test?.difficulty, 3);
  assert.equal(s.test?.skill, "agility");
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Assign 1 damage");
  s = settle(s);
  assert.equal(member(s, joe).damage, 1);
  assert.equal(member(s, trish).damage, 1);
  assert.equal(member(s, dexter).damage, 0);
});

test("Eager for Death counts damage on the investigator alone and deals two horror on failure", () => {
  let s = opened();
  s.player.damage = 3;
  equip(s, C(16), { damage: 1 });
  s = draw(s, eager);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.test?.difficulty, 5);
  s = doTest(s);
  assert.equal(s.player.horror, 2);
  assert.equal(s.player.damage, 3);
});

test("Passing the four revelation tests prevents each failure consequence", () => {
  for (const code of [rain, herring, crossfire, eager]) {
    let s = opened([trish]);
    s.player.clues = 3;
    s = doTest(draw(s, code));
    assert.equal(s.player.actions, 3);
    assert.equal(s.player.clues, 3);
    assert.equal(s.player.horror, 0);
    assert.equal(s.player.damage, 0);
    assert.deepEqual(s.encounterDiscard, [code]);
  }
});

test("Raising Suspicions ignores enemies with doom and lets the investigator choose among nearest ties", () => {
  let s = opened();
  const nearest = enemy(s, C(121), { doom: 1 });
  const distant = enemyAt(s, gangster, quad);
  const first = enemyAt(s, bat, dorms);
  const second = enemyAt(s, C(114), dorms);
  s = draw(s, suspicion);
  assert.equal(s.decision?.title, "Raising Suspicions");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [first.id, second.id],
  );
  s = choose(s, second.id);
  assert.equal(totalDoom(s), 2);
  assert.equal(s.enemies.find((e) => e.id === second.id)?.doom, 1);
  assert.equal(s.enemies.find((e) => e.id === nearest.id)?.doom, 1);
  assert.equal(s.enemies.find((e) => e.id === distant.id)?.doom, undefined);
  assert.deepEqual(s.encounterDiscard, [suspicion]);
});

test("Raising Suspicions gains surge only when no doom was placed", () => {
  let s = opened();
  enemy(s, C(121), { doom: 1 });
  s = draw(s, suspicion, flood);
  assert.equal(location(s).flashFloods, 1);
  assert.deepEqual(s.encounterDiscard, [suspicion]);
  assert.equal(totalDoom(s), 1);
  s = opened();
  enemy(s, C(121));
  s.doom = 3;
  s = draw(s, suspicion, flood);
  assert.equal(totalDoom(s), 4);
  assert.equal(s.agenda, 1);
  assert.equal(s.encounterDeck[0], flood);
});

test("Brethren of Ash replaces Raising Suspicions doom, so the treachery also surges", () => {
  let s = opened([joe, trish]);
  s.scenarioId = C(168);
  s.agenda = 3;
  enemy(s, C(121));
  s = draw(s, suspicion, flood);
  assert.equal(totalDoom(s), 0);
  assert.equal(location(s).flashFloods, 1);
  for (const p of party(s)) assert.equal(p.damage, 1);
});

test("Aerial Pursuit skips Elite enemies and attacks the investigator engaged at the intermediate step", () => {
  let s = opened([joe, trish]);
  member(s, trish).location = dorms;
  enemy(s, C(114));
  const foe = enemyAt(s, C(122), quad);
  s = draw(s, pursuit, flood);
  assert.equal(s.enemies.find((e) => e.id === foe.id)?.location, dorms);
  assert.equal(s.enemies.find((e) => e.id === foe.id)?.engagedWith, trish);
  assert.equal(s.enemies.find((e) => e.id === foe.id)?.exhausted, false);
  assert.equal(member(s, trish).damage, card(foe.code).enemy_damage);
  assert.equal(member(s, joe).damage, 0);
  assert.equal(site(s, room).flashFloods, 1);
  assert.deepEqual(s.encounterDiscard, [pursuit]);
});

test("Aerial Pursuit resolves tied enemies and tied engagement once each before surge", () => {
  let s = opened([joe, trish]);
  const chosen = enemyAt(s, C(121), dorms);
  const other = enemyAt(s, gangster, dorms);
  s = draw(s, pursuit, flood);
  assert.equal(s.decision?.title, "Aerial Pursuit");
  s = choose(s, chosen.id);
  assert.equal(s.decision?.title, "Choose engagement");
  assert.equal(s.encounterDeck[0], flood);
  s = choose(s, trish);
  assert.equal(member(s, trish).damage, card(chosen.code).enemy_damage || 0);
  assert.equal(member(s, trish).horror, card(chosen.code).enemy_horror || 0);
  assert.equal(s.enemies.find((e) => e.id === other.id)?.location, dorms);
  assert.equal(s.enemies.find((e) => e.id === chosen.id)?.engagedWith, trish);
  assert.equal(site(s, room).flashFloods, 1);
});

test("Aerial Pursuit moves an already engaged enemy elsewhere but never attacks without a new engagement", () => {
  let s = opened([joe, trish]);
  member(s, trish).location = quad;
  enemy(s, gangster, { location: quad, engagedWith: trish });
  s = draw(s, pursuit, flood);
  assert.equal(s.enemies[0].location, dorms);
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(s.enemies[0].engagedWith, undefined);
  for (const p of party(s)) {
    assert.equal(p.resources, 10);
    assert.equal(p.damage, 0);
  }
  s = opened();
  enemy(s, gangster);
  s = draw(s, pursuit, flood);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.resources, 10);
  assert.equal(location(s).flashFloods, 1);
});

test("Canceling Aerial Pursuit prevents movement without canceling printed surge", () => {
  let s = opened();
  enemyAt(s, gangster, dorms);
  give(s, C(65));
  s = choose(draw(s, pursuit, flood), "ward");
  assert.equal(s.enemies[0].location, dorms);
  assert.equal(location(s).flashFloods, 1);
  assert.deepEqual(s.encounterDiscard, [pursuit]);
});

test("Rogue Gangster takes a resource once per engagement, including manual engagement and engagement after evasion", () => {
  let s = opened([trish]);
  const id = enemyAt(s, gangster, dorms).id;
  s = begin(s, "engage", undefined, id);
  assert.equal(s.enemies[0].location, room);
  assert.equal(s.player.resources, 9);
  s = resolve(s, { kind: "engagement" });
  assert.equal(s.player.resources, 9);
  s = doTest(begin(s, "evade", undefined, id));
  assert.equal(s.enemies[0].engaged, false);
  s.enemies[0].exhausted = false;
  s = resolve(s, { kind: "engagement" });
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.damage, 0);
});

test("Rogue Gangster prioritizes the richest among the nearest targets when hunting and engaging", () => {
  let s = opened([joe, trish, dexter]);
  member(s, joe).location = quad;
  member(s, trish).location = quad;
  member(s, dexter).location = room;
  member(s, trish).resources = 12;
  member(s, dexter).resources = 11;
  const id = enemyAt(s, gangster, dorms).id;
  s = resolve(s, { kind: "hunt", id });
  assert.equal(s.enemies[0].location, quad);
  assert.equal(s.enemies[0].engagedWith, trish);
  assert.equal(member(s, trish).resources, 11);
  assert.equal(member(s, dexter).resources, 11);
  assert.equal(member(s, joe).resources, 10);
});

test("Rogue Gangster does not prefer a richer investigator farther away", () => {
  let s = opened([joe, trish]);
  member(s, joe).location = dorms;
  member(s, trish).resources = 20;
  const id = enemyAt(s, gangster, quad).id;
  s = resolve(s, { kind: "hunt", id });
  assert.equal(s.enemies[0].location, dorms);
  assert.equal(s.enemies[0].engagedWith, joe);
  assert.equal(member(s, joe).resources, 9);
  assert.equal(member(s, trish).resources, 20);
});

test("A broke investigator suffers the Gangster's forced attack and its separate retaliate attack", () => {
  let s = opened([joe], ["auto_fail"]);
  s.player.resources = 0;
  s = draw(s, gangster);
  assert.equal(s.player.damage, 1);
  assert.equal(s.enemies[0].exhausted, false);
  s = doTest(begin(s, "fight", undefined, s.enemies[0].id));
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.resources, 0);
});

test("Aerial Pursuit and an unpaid Gangster engagement each trigger an immediate attack", () => {
  let s = opened();
  s.player.resources = 0;
  enemyAt(s, gangster, dorms);
  s = draw(s, pursuit, flood);
  assert.equal(s.player.damage, 2);
  assert.equal(s.enemies[0].engagedWith, joe);
  assert.equal(s.enemies[0].exhausted, false);
});

test("Whippoorwills remain aloof after upkeep and their penalties stack for everyone at the location", () => {
  let s = opened([joe, trish, dexter]);
  member(s, dexter).location = dorms;
  s = draw(draw(s, bird), bird);
  for (const en of s.enemies) {
    assert.equal(en.aloof, true);
    assert.equal(en.engaged, false);
  }
  const first = s.enemies[0].id;
  assert.ok(canAct(s, "fight", first));
  s = begin(s, "engage", undefined, first);
  s.enemies[1].exhausted = true;
  for (const p of party(s))
    for (const skill of [
      "intellect",
      "willpower",
      "combat",
      "agility",
    ] as const)
      assert.equal(
        stats(s, skill, "", p),
        card(p.code)[`skill_${skill}`]! - (p.code === dexter ? 0 : 2),
      );
  s.encounterDeck.unshift(flood, flood, lock);
  s = resolve(s, { kind: "newRound", actor: "scenario" });
  assert.ok(s.enemies.every((e) => e.aloof));
});

test("Three Whippoorwills offset even a positive chaos token without producing a negative skill result", () => {
  let s = opened([joe], ["+1"]);
  s = draw(draw(draw(s, bird), bird), bird);
  assert.equal(stats(s, "willpower"), 0);
  s = draw(s, eager);
  assert.equal(s.test?.base, 0);
  s = reveal(s);
  assert.equal(s.test?.margin, -2);
  assert.ok(validSave(s));
});

test("A Whippoorwill hunts without engaging or attacking, even during Aerial Pursuit", () => {
  let s = opened();
  const id = enemyAt(s, bird, quad).id;
  s.enemies[0].aloof = true;
  s = resolve(s, { kind: "hunt", id });
  assert.equal(s.enemies[0].location, dorms);
  s = draw(s, pursuit, flood);
  assert.equal(s.enemies[0].location, room);
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(s.player.horror, 0);
  assert.equal(stats(s, "intellect"), 3);
});

test("Bat Horror hunts, then exhausts and slips away after attacking or being attacked", () => {
  let s = opened();
  const id = enemyAt(s, bat, dorms).id;
  s = resolve(s, { kind: "hunt", id }, { kind: "attack", id, source: "enemy" });
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.enemies[0].location, dorms);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(s.enemies[0].engaged, false);
  s = draw(opened(), bat);
  s = doTest(begin(s, "fight", undefined, s.enemies[0].id));
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.enemies[0].location, dorms);
  assert.equal(s.enemies[0].exhausted, true);
});

function chapter(scenarioId: string, codes = [joe]) {
  let s = createGame("standard", 51, codes, {}, { scenarioId });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
  }
  s.bag = ["0"];
  return s;
}

test("Merchant District grants its one Fast move while Arcane Lock adds one action in chapter II", () => {
  let s = chapter(C(133));
  assert.equal(s.player.location, C(151));
  s = draw(s, lock);
  const target = availableConnections(s)[0];
  s = begin(s, "move", undefined, target);
  assert.equal(s.player.location, target);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.player.actions, 2);
  assert.equal(movementTax(s, C(151)), 1);
  s = begin(s, "move", undefined, C(151));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 1);
  assert.equal(s.player.location, C(151));
});

test("Aerial Pursuit offers tied shortest routes on the chapter II district map", () => {
  let s = chapter(C(133));
  const campus = s.locations.find((l) =>
    [C(155), C(156)].includes(l.code),
  )!.code;
  const origin = s.locations.find((l) =>
    [C(147), C(148)].includes(l.code),
  )!.code;
  enemyAt(s, gangster, origin);
  s = draw(s, pursuit, flood);
  assert.equal(s.decision?.title, "Aerial Pursuit");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id).sort(),
    [C(153), campus].sort(),
  );
  s = choose(s, campus);
  assert.equal(s.enemies[0].location, campus);
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(location(s).flashFloods, 1);
  assert.ok(validSave(s));
});

test("Locked and flooded locations, removal tests and pending choices survive save validation", () => {
  let s = draw(draw(chapter(C(133)), lock), flood);
  assert.ok(validSave(s));
  const saved = JSON.parse(JSON.stringify(s)) as GameState;
  assert.equal(location(saved).arcaneLock, true);
  assert.equal(location(saved).flashFloods, 1);
  s = begin(saved, "unlock", undefined, "intellect");
  assert.ok(validSave(s));
  s = doTest(s);
  assert.equal(location(s).arcaneLock, undefined);
  assert.equal(location(s).flashFloods, 1);
  location(s).flashFloods = -1;
  assert.equal(validSave(s), false);
  location(s).flashFloods = 3;
  assert.equal(validSave(s), false);
  location(s).flashFloods = 1;
  (location(s) as any).arcaneLock = "yes";
  assert.equal(validSave(s), false);
});

const cistern = C(174),
  sluice = C(175);
function sewers(codes = [joe]) {
  const s = chapter(C(168), codes);
  const tunnel = availableConnections(s)[0];
  s.player.location = tunnel;
  site(s, tunnel).revealed = true;
  return s;
}

test("Queen of Ash entry is forbidden without group clues, and cancel spends neither actions nor clues", () => {
  let s = sewers();
  assert.equal(entryClues(s, cistern), 3);
  assert.match(movementBlocked(s, cistern)!, /3 group clues/);
  s.player.clues = 2;
  assert.ok(canAct(s, "move", cistern));
  s.player.clues = 3;
  assert.equal(canAct(s, "move", cistern), null);
  const from = s.player.location;
  s = begin(s, "move", undefined, cistern);
  assert.equal(s.decision?.title, "Enter Underground Cistern");
  assert.ok(validSave(s));
  s = choose(s, "cancel");
  assert.equal(s.player.location, from);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 3);
  assert.equal(site(s, cistern).revealed, false);
});

test("Group clues and a lock are paid together for the first entry, with contributors chosen individually", () => {
  let s = sewers([joe, trish]);
  location(s).arcaneLock = true;
  member(s, joe).clues = 4;
  member(s, trish).clues = 3;
  assert.equal(entryClues(s, cistern), 6);
  assert.ok(movementBlocked(s, cistern, 3));
  s = choose(begin(s, "move", undefined, cistern), "pay");
  assert.equal(s.decision?.title, "Spend group clues");
  s = choose(s, trish);
  assert.equal(member(s, trish).clues, 2);
  s = settle(s);
  assert.equal(groupClues(s), 1);
  assert.equal(member(s, joe).location, cistern);
  assert.equal(member(s, joe).actions, 1);
  assert.equal(member(s, joe).actionsTaken, 1);
  assert.equal(site(s, cistern).revealed, true);
  assert.equal(entryClues(s, cistern), 0);
});

test("Sluice Control's first entry costs one group clue per investigator, then no clues", () => {
  let s = sewers([joe, trish]);
  s.player.location = cistern;
  site(s, cistern).revealed = true;
  site(s, sluice).active = true;
  s.act = 2;
  const olivier = equip(s, C(46));
  s.player.clues = 2;
  assert.equal(entryClues(s, sluice), 2);
  s = choose(begin(s, "olivier", undefined, sluice), "cancel");
  assert.equal(
    s.player.assets.find((a) => a.id === olivier.id)?.exhausted,
    false,
  );
  assert.equal(groupClues(s), 2);
  s = choose(begin(s, "olivier", undefined, sluice), "pay");
  assert.equal(
    s.player.assets.find((a) => a.id === olivier.id)?.exhausted,
    true,
  );
  assert.equal(s.player.location, sluice);
  assert.equal(s.player.actions, 3);
  assert.equal(groupClues(s), 0);
  assert.equal(entryClues(s, sluice), 0);
});
