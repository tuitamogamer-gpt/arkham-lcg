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
  engaged,
  enemyHealth,
  party,
  movementBlocked,
  entryClues,
  tokenModifier,
  effectiveShroud,
} from "../src/game/engine";
import { code as C, card } from "../src/game/data";
import { actCode, mapPosition } from "../src/game/scenario";
import { campaignKnowledge, canInspectCard } from "../src/game/knowledge";
import {
  PALLID as P,
  extraCatacombs,
  catacombPrinting,
  type Point,
} from "../src/game/catacombBoard";
import { pallidEffect } from "../src/game/pallidMask";
import { site } from "../src/game/curtainCall";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function game(seed = 20, n = 1) {
  let s = createGame(
    "standard",
    seed,
    [C(4), C(1), C(7)].slice(0, n),
    {},
    { scenarioId: P.scenario },
  );
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  assert.ok(
    party(s).every(
      (q) =>
        ![...q.deck, ...q.hand, ...q.discard].some((c) => c.code === P.mask),
    ),
  );
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 12 }, (_, i) => ({
      code: C(89),
      id: "tomb-" + p.code + "-" + i,
    }));
  }
  s.bag = ["0"];
  return s;
}
function save(s: GameState) {
  assert.ok(validSave(s));
  return decodeSave(JSON.parse(JSON.stringify(s)))!;
}
function put(
  s: GameState,
  code: string,
  point: Point = [1, 0],
  revealed = true,
) {
  const map = s.catacombs!;
  map.deck = map.deck.filter((c) => c !== code);
  map.grid[code] = point;
  const l = site(s, code);
  l.revealed = revealed;
  l.active = true;
  return l;
}
function at(s: GameState, code: string) {
  if (!site(s, code).active) put(s, code);
  s.player.location = code;
  site(s).revealed = true;
  return s;
}
const move = (s: GameState, code: string) => begin(s, "move", undefined, code);
const enter = (s: GameState, code: string) => {
  s = move(s, code);
  if (s.decision?.choices.some((c) => c.id === "pay")) s = choose(s, "pay");
  return s;
};
const draw = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const testSkill = (s: GameState, difficulty = 1) =>
  resolve(s, { kind: "test", title: "Test", skill: "intellect", difficulty });
const doom = (s: GameState, amount: number) =>
  resolve(s, { kind: "doom", amount });
function tomb(s: GameState, slain = true) {
  if (slain) s.campaign.carcosa!.vipSlain = [P.ishimaru];
  put(s, P.tomb, [1, 0], false);
  s.player.clues = s.partyOrder.length;
  return settle(enter(s, P.tomb));
}
test("Gate to Hell starts with two adjacent Catacombs, a physical deck of eleven cards and distinct extra copies", () => {
  const s = game();
  assert.equal(s.player.location, P.gate);
  assert.equal(site(s).clues, 2);
  assert.deepEqual(availableConnections(s), [P.arch, P.labyrinth]);
  assert.equal(s.catacombs!.deck.length, 11);
  for (const key of extraCatacombs) {
    assert.equal(card(key), card(catacombPrinting(key)));
    assert.equal(canInspectCard(s, key), false);
  }
  assert.equal(s.locations.length, 14);
  save(s);
  for (const fake of [
    "03248.3",
    "03252.3",
    "03253.4",
    "03251.2",
    "03257.2",
    "03253.02",
  ]) {
    assert.equal(card(fake), undefined);
    const invalid = structuredClone(s);
    invalid.catacombs!.deck[0] = fake;
    assert.equal(validSave(invalid), false);
  }
  const copy = structuredClone(s);
  copy.catacombs!.grid[P.arch] = [0, 0];
  assert.equal(validSave(copy), false);
  const broken = structuredClone(s);
  broken.catacombs!.grid[P.labyrinth] = [4, 0];
  assert.equal(validSave(broken), false);
  const missing = structuredClone(s);
  missing.catacombs!.deck.pop();
  assert.equal(validSave(missing), false);
  const unplaced = structuredClone(s);
  unplaced.catacombs!.seen.push(unplaced.catacombs!.deck[0]);
  assert.equal(validSave(unplaced), false);
});
test("Only investigators together can pay the entry cost. Cancel keeps clues. A revealed Stone Archways opens connected locations for free", () => {
  let s = game(20, 2);
  s.player.clues = 1;
  s.companions[0].clues = 1;
  s.companions[0].location = P.labyrinth;
  assert.ok(movementBlocked(s, P.arch));
  s.companions[0].location = P.gate;
  assert.equal(movementBlocked(s, P.arch), null);
  s = move(s, P.arch);
  assert.equal(s.decision?.title, "Enter Catacombs");
  s = choose(save(s), "cancel");
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 1);
  s = settle(enter(s, P.arch));
  assert.equal(
    party(s).reduce((sum, q) => sum + q.clues, 0),
    0,
  );
  const adjacent = availableConnections(s).find((c) => c !== P.gate)!;
  assert.ok(adjacent);
  assert.equal(entryClues(s, adjacent), 0);
  s = move(save(s), adjacent);
  assert.equal(s.player.location, adjacent);
});
test("Each placement respects direction, avoids overlap, and exposes independent duplicate clues and artwork", () => {
  let s = game();
  s.player.clues = 3;
  s = enter(s, P.arch);
  assert.deepEqual(s.catacombs!.grid[P.crypt], [1, -1]);
  s = enter(s, P.crypt);
  assert.deepEqual(s.catacombs!.grid["03253.2"], [1, -2]);
  assert.deepEqual(s.catacombs!.grid[P.bone], [2, -1]);
  s = enter(s, "03253.2");
  assert.equal(site(s).clues, 2);
  assert.equal(site(s, P.labyrinth).clues, 0);
  assert.equal(canInspectCard(s, "03253.2"), true);
  assert.equal(campaignKnowledge(s).fronts.has("03253.2"), false);
  assert.deepEqual(s.catacombs!.grid[P.crypt], [1, -1]);
  assert.notDeepEqual(
    mapPosition(s, "03253.2", false),
    mapPosition(s, P.labyrinth, false),
  );
  save(s);
});
test("Every seeded arrangement exposes both objectives through legal, orthogonal chamber placement", () => {
  for (let seed = 1; seed <= 30; seed++) {
    let s = game(seed);
    s.player.clues = 100;
    s.campaign.carcosa!.vipSlain = [P.ishimaru];
    for (let step = 0; step < 14; step++) {
      const room = Object.keys(s.catacombs!.grid).find(
        (c) => !site(s, c).revealed,
      );
      if (!room) break;
      const source = availableConnections(s, room).find(
        (c) => site(s, c).revealed,
      )!;
      assert.ok(source);
      at(s, source);
      s.player.actions = 3;
      delete s.player.flags.blockedPassage;
      s = settle(enter(s, room));
      if (s.test) {
        s.test.bonus += 4;
        s = finish(reveal(s));
      }
      if (site(s, P.tomb).revealed && site(s, P.passage).revealed) break;
    }
    assert.ok(
      site(s, P.tomb).revealed && site(s, P.passage).revealed,
      "inaccessible objective at seed " + seed,
    );
    save(s);
  }
});
test("Tomb spawns the masked stranger with additional health and blocks his printed action. Unslain Ishimaru arrives at the Gate", () => {
  for (const slain of [true, false]) {
    let s = tomb(game(20, 2), slain);
    const en = s.enemies.find((en) => en.code === P.mask)!;
    assert.equal(s.act, 2);
    assert.equal(en.location, P.tomb);
    assert.equal(enemyHealth(s, en), 5);
    assert.ok(canAct(s, "curtainMask", en.id));
    assert.equal(
      s.enemies.some((x) => x.code === P.ishimaru && x.location === P.gate),
      !slain,
    );
    save(s);
  }
});
test("Defeating the stranger marks conviction, counts his defeat and enables the retreat to Gate to Hell", () => {
  let s = tomb(game());
  const en = s.enemies.find((en) => en.code === P.mask)!;
  s = settle(resolve(s, { kind: "enemyDamage", amount: 4, id: en.id }));
  assert.equal(s.act, 3);
  assert.equal(actCode(s), P.way);
  assert.equal(s.campaign.carcosa!.stranger, 1);
  assert.equal(s.campaign.carcosa!.conviction, 2);
  assert.ok(!s.enemies.length);
  assert.ok(!s.encounterDiscard.includes(P.mask));
  s = move(save(s), P.gate);
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "pallidR1");
  save(s);
});
test("Spending clues in the Tomb marks doubt without a defeat. Blocked Passage is then a safe exit", () => {
  let s = tomb(game());
  put(s, P.passage, [2, 0], false);
  assert.ok(canAct(s, "pallidClues"));
  s.player.clues = 2;
  s = begin(s, "pallidClues");
  assert.equal(s.act, 3);
  assert.equal(actCode(s), P.lead);
  assert.equal(s.campaign.carcosa!.stranger, 0);
  assert.equal(s.campaign.carcosa!.doubt, 2);
  assert.equal(s.player.clues, 0);
  assert.equal(s.enemies.length, 0);
  s.player.clues = 1;
  s = enter(save(s), P.passage);
  assert.equal(s.player.damage, 0);
  assert.equal(s.campaign.result, "pallidR2");
  save(s);
});
test("Blocked Passage normally wounds its discoverer and prevents leaving for a round", () => {
  let s = game();
  put(s, P.passage, [1, 0], false);
  s.player.clues = 1;
  s = enter(s, P.passage);
  assert.equal(s.player.damage, 2);
  assert.ok(movementBlocked(s, P.gate));
  s.encounterDeck = [P.behind];
  s = settle(reduceGame(s, { type: "endTurn" }));
  assert.equal(movementBlocked(s, P.gate), null);
});
test("A collapse discards the most distant room, transfers occupants and applies two damage to investigators and enemies", () => {
  let s = game();
  put(s, P.bone, [1, 0]);
  put(s, P.crypt, [2, 0]);
  at(s, P.crypt);
  s.act = 3;
  s.catacombs!.route = "gate";
  const en = enemy(s, P.dweller, { engaged: false, exhausted: true });
  s = resolve(s, pallidEffect("collapse"));
  assert.equal(s.player.location, P.bone);
  assert.equal(s.player.damage, 2);
  assert.equal(s.enemies.find((a) => a.id === en.id)?.damage, 2);
  assert.equal(s.enemies[0].location, P.bone);
  assert.equal(site(s, P.crypt).active, false);
  assert.equal(s.catacombs!.grid[P.crypt], undefined);
  save(s);
});
test("Crypt always uses willpower. Bone-Filled Cavern enforces reduced hand capacity before committing", () => {
  let s = at(game(), P.crypt);
  site(s).clues = 1;
  s = begin(s, "investigate");
  assert.equal(s.test?.skill, "willpower");
  s = at(game(), P.bone);
  const a = equip(s, "01016");
  equip(s, "01087");
  s = begin(s, "investigate");
  assert.equal(s.test, null);
  assert.ok(s.decision?.choices.some((c) => c.id === a.id));
  s = choose(save(s), a.id);
  assert.equal(s.test?.kind, "investigate");
  assert.equal(s.player.assets.length, 1);
  s = finish(reveal(s));
  assert.equal(s.player.flags.boneSlot, undefined);
});
test("Well and Pools offer directional placement and end-turn costs. Narrow Shaft cancels a failed move after paying", () => {
  for (const code of [P.well, P.pools, P.shaft]) {
    let s = game();
    put(s, code, [1, 0], false);
    s.player.clues = 3;
    s = enter(s, code);
    assert.ok(s.decision?.choices.some((c) => c.id === "right"));
    s = choose(save(s), "right");
    const next = availableConnections(s).find((c) => c !== P.gate)!;
    assert.deepEqual(s.catacombs!.grid[next], [2, 0]);
    if (code === P.shaft) {
      s = enter(s, next);
      assert.equal(s.test?.difficulty, 3);
      s = finish(reveal(s));
      assert.equal(s.player.location, P.shaft);
      assert.equal(s.player.damage, 1);
      assert.equal(s.player.clues, 1);
      s = enter(s, next);
      s.test!.bonus += 3;
      s = finish(reveal(s));
      assert.equal(s.player.location, next);
    } else {
      give(s, C(89));
      give(s, C(89));
      s.encounterDeck = [P.behind];
      s = reduceGame(s, { type: "endTurn" });
      s = choose(s, "lose");
      assert.equal(s.player.damage, 0);
      assert.equal(s.player.horror, 0);
      if (code === P.well) assert.equal(s.player.hand.length, 1);
      else assert.equal(s.player.resources, 6);
    }
  }
});
test("Sign and Docent have group limits and permit inspection without revelation or placing adjoining rooms", () => {
  for (const kind of ["pallidSign", "pallidDocent"]) {
    let s = game();
    if (kind === "pallidSign") at(s, P.tunnels);
    const en = kind === "pallidDocent" ? enemy(s, P.docent) : undefined;
    const before = s.catacombs!.deck.slice();
    s = begin(s, kind, undefined, en?.id);
    assert.equal(s.player.horror, 0);
    s = reduceGame(reveal(s), { type: "resolve" });
    s = choose(save(s), P.arch);
    assert.ok(s.decision?.title.includes("Stone Archways"));
    s = choose(s, "done");
    assert.equal(site(s, P.arch).revealed, false);
    assert.ok(canInspectCard(s, P.arch));
    assert.deepEqual(s.catacombs!.deck, before);
    assert.ok(canAct(s, kind, en?.id));
    save(s);
  }
});
test("Docent chooses the nearest closed room. Corpse Dweller replaces a Humanoid or surges", () => {
  let s = draw(game(), P.docent);
  s = choose(s, P.arch);
  assert.equal(s.enemies[0].location, P.arch);
  s = draw(s, P.dweller);
  assert.equal(s.enemies.length, 1);
  assert.equal(s.enemies[0].code, P.dweller);
  assert.equal(s.enemies[0].location, P.arch);
  assert.ok(s.encounterDiscard.includes(P.docent));
  s = game();
  s.encounterDeck = [P.behind, P.eyes];
  s = draw(s, P.dweller);
  assert.ok(s.player.threats.includes(P.behind));
  assert.ok(s.encounterDiscard.includes(P.dweller));
});
test("Eyes in the Walls distributes horror as evenly as eligible card capacities allow", () => {
  let s = game();
  s.bag = ["auto_fail"];
  const ally = equip(s, "01033");
  s = draw(s, P.eyes);
  s = reduceGame(reveal(s), { type: "resolve" });
  s = choose(s, "self");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [ally.id],
  );
  s = choose(s, ally.id);
  assert.ok(s.decision?.choices.some((c) => c.id === "self"));
  s = choose(s, "self");
  assert.equal(s.player.horror, 2);
  assert.equal(s.player.assets[0].horror, 1);
});
test("The Shadow Behind You persists only if the action was taken. The Pit increases shroud then damages the whole local party", () => {
  let s = draw(game(), P.behind);
  s.encounterDeck = [P.pit];
  s = begin(s, "pallidBehind");
  s = reduceGame(s, { type: "endTurn" });
  assert.ok(s.player.threats.includes(P.behind));
  assert.ok(site(s).pit);
  assert.equal(effectiveShroud(site(s)), 2);
  s.encounterDeck = [P.eyes];
  s = reduceGame(s, { type: "endTurn" });
  s = choose(s, "resources");
  assert.equal(s.player.resources, 1);
  assert.equal(s.player.damage, 3);
  assert.ok(!site(s).pit);
  assert.ok(!s.player.threats.includes(P.behind));
  s = draw(game(1, 2), P.pit);
  s = resolve(save(s), pallidEffect("pit", { code: P.gate }));
  assert.ok(party(s).every((p) => p.damage === 3));
  assert.ok(!site(s).pit);
  assert.ok(s.encounterDiscard.includes(P.pit));
});
test("Specter attacks after a failed evade, resists attacks while exhausted, and the last agenda inflicts physical trauma", () => {
  let s = doom(game(), 6);
  const en = s.enemies[0];
  assert.equal(en.code, P.specter);
  assert.equal(en.location, P.gate);
  assert.equal(engaged(s).length, 1);
  s = finish(reveal(begin(s, "evade", undefined, en.id)));
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  s.enemies[0].exhausted = true;
  s = finish(reveal(begin(s, "fight", undefined, en.id)));
  assert.equal(s.enemies[0].damage, 0);
  s = resolve(s, {
    kind: "enemyDamage",
    id: en.id,
    amount: 2,
    data: { attackDamage: true },
  });
  assert.equal(s.enemies[0].damage, 1);
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 2 });
  assert.equal(s.enemies[0].damage, 3);
  s = doom(s, 12);
  assert.equal(s.campaign.result, "pallidNone");
  assert.equal(s.player.physicalTrauma, 1);
  save(s);
});
test("Reference skull caps at five on standard. Cultist reduces or cancels even an otherwise successful attack", () => {
  let s = game();
  const path = [P.well, P.crypt, P.bone, P.pools, P.shaft, P.tunnels];
  path.forEach((code, i) => put(s, code, [i + 1, 0]));
  s.player.location = P.tunnels;
  assert.equal(tokenModifier(s, "skull", s.player), -5);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -6);
  for (const hard of [false, true]) {
    s = game();
    s.bag = ["cultist"];
    if (hard) s.difficulty = "hard";
    const en = enemy(s, P.dweller);
    s = begin(s, "fight", undefined, en.id);
    s.test!.bonus += 6;
    s.test!.extraDamage = 1;
    s = finish(reveal(s));
    assert.equal(s.enemies[0].damage, hard ? 0 : 1);
  }
});
test("Tablet can ready a Geist to attack on hard. Elder thing searches a selected Ghoul in the discard and draws it", () => {
  let s = game();
  s.difficulty = "hard";
  s.bag = ["tablet"];
  enemy(s, P.specter, { exhausted: true });
  s = finish(settle(reveal(testSkill(s))));
  assert.equal(s.enemies[0].exhausted, false);
  assert.equal(s.player.horror, 2);
  assert.equal(s.player.damage, 2);
  s = game();
  s.bag = ["elder_thing"];
  s.encounterDiscard = ["01160"];
  s = reduceGame(reveal(testSkill(s, 5)), { type: "resolve" });
  s = choose(save(s), "encounterDiscard-01160");
  assert.equal(s.enemies[0].code, "01160");
  assert.ok(s.enemies[0].engaged);
});
