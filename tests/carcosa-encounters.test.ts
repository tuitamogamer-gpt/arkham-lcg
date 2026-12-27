import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  begin,
  play,
  reveal,
  finish,
  enemy,
  give,
  equip,
  resolve,
  choose,
  settle,
} from "./upgradeFixtures";
import { card } from "../src/game/data";
import { canInspectCard } from "../src/game/knowledge";
import {
  canAct,
  canPlay,
  canCommit,
  effectiveShroud,
  enemyFight,
  location,
  movementBlocked,
  party,
  skillBoost,
  totalDoom,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import {
  CURTAIN_SHARED as K,
  hiddenHandSize,
  isHidden,
} from "../src/game/carcosaEncounters";
import type { GameState } from "../src/game/types";
const SKIDS = "01003",
  AGNES = "01004",
  MINION = "01160",
  THEATER = "03049",
  LOBBY = "03050",
  BACKSTAGE = "03052";
function setup(bag = ["0"], codes = [SKIDS]) {
  let s = createGame("standard", 51, codes, {}, { scenarioId: "03043" });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.discard = [];
    p.resources = 10;
  }
  s.bag = bag;
  s.encounterDeck = [MINION, MINION, MINION];
  s.encounterDiscard = [];
  return s;
}
function here(s: GameState, c: string) {
  s.player.location = c;
  location(s).active = location(s).revealed = true;
  return s;
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const result = decodeSave(json);
  assert.ok(result);
  return result;
}
const draw = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const act = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const hit = (s: GameState, id: string) =>
  resolve(s, { kind: "attack", source: "enemy", id });
const check = (s: GameState) => finish(reveal(s));
for (const code of [
  K.dismay,
  K.dread,
  K.anxiety,
  K.doubt,
  "03186",
  "03187",
  "03340",
  "03341",
  "03342",
]) {
  test(
    code +
      " enters hand as a Hidden treachery and ordinary discard effects cannot remove it",
    () => {
      let s = draw(setup(), code);
      assert.ok(isHidden(code));
      assert.equal(s.player.hand[0].code, code);
      assert.equal(s.encounterDiscard.length, 0);
      assert.equal(s.peril, undefined);
      assert.match(canPlay(s, s.player.hand[0].id) || "", /Hidden/);
      s = resolve(s, { kind: "discardRandom" }, { kind: "discardChoice" });
      assert.equal(s.player.hand.length, 1);
      assert.equal(s.decision, null);
    },
  );
}
test("Dismay prevents committing skill cards, including assistance. Other card types remain legal", () => {
  let s = draw(setup(), K.dismay);
  const skill = give(s, "01090"),
    asset = give(s, "01030");
  s = begin(s, "investigate");
  assert.equal(canCommit(s, skill.id), false);
  assert.equal(canCommit(s, asset.id), true);
  s = setup(["0"], [SKIDS, AGNES]);
  give(s, K.dismay, s.companions[0]);
  const assist = give(s, "01090", s.companions[0]);
  s = begin(s, "investigate");
  assert.equal(canCommit(s, assist.id), false);
});
test("Dread checks the second move of the turn, including card movement", () => {
  let s = draw(setup(), K.dread);
  s.locations.find((l) => l.code === LOBBY)!.revealed = true;
  s = act(s, "move", LOBBY);
  assert.equal(s.player.location, LOBBY);
  assert.match(movementBlocked(s, THEATER) || "", /second move/);
  s = resolve(s, { kind: "move", target: THEATER });
  assert.equal(s.player.location, LOBBY);
});
test("Anxiety prevents triggered Fast abilities and resource boosts. Playing Fast cards remains legal", () => {
  let s = draw(setup(), K.anxiety);
  const a = equip(s, "02232");
  equip(s, "02189");
  assert.ok(canAct(s, "alyssa", a.id));
  assert.equal(canPlay(s, give(s, "02152").id), null);
  s = begin(s, "investigate");
  assert.equal(skillBoost(s, s.player.assets[1]), undefined);
});
test("Doubt blocks paid and reaction events. Spending two actions discards it to the encounter pile", () => {
  let s = reload(draw(setup(), K.doubt));
  const hidden = s.player.hand[0];
  const cache = give(s, "01088");
  give(s, "02307");
  assert.match(canPlay(s, cache.id) || "", /Whispers/);
  s = draw(s, MINION);
  assert.equal(s.decision, null);
  assert.equal(s.enemies[0].code, MINION);
  s.enemies = [];
  s = act(s, "discardWhisper", hidden.id);
  assert.equal(s.player.actions, 1);
  assert.equal(canPlay(s, cache.id), null);
  assert.ok(s.encounterDiscard.includes(K.doubt));
  assert.equal(s.player.discard.length, 0);
});
test("Backstage counts each Hidden treachery as three cards for hand-size checks", () => {
  let s = here(draw(setup(), K.doubt), BACKSTAGE);
  for (let i = 0; i < 6; i++) give(s, "01088");
  assert.equal(hiddenHandSize(s.player), 9);
  s = resolve(s, { kind: "handLimit" });
  assert.equal(s.decision?.choices.length, 6);
  s = settle(s);
  assert.equal(hiddenHandSize(s.player), 8);
  assert.ok(s.player.hand.some((c) => isHidden(c.code)));
});
test("Descent into Madness surges and loses an action only at three or more horror", () => {
  for (const n of [2, 3]) {
    let s = setup();
    s.player.horror = n;
    s = draw(s, K.descent);
    assert.equal(s.player.actions, n === 3 ? 2 : 3);
    assert.equal(s.enemies[0].code, MINION);
  }
});
test("Swift Byakhee moves all the way to the nearest investigator and cannot attack after two steps", () => {
  let s = here(setup(), BACKSTAGE);
  s.phase = "enemy";
  const en = enemy(s, K.swift, {
    location: LOBBY,
    engaged: false,
    engagedWith: undefined,
  });
  s = resolve(s, { kind: "hunt", id: en.id });
  assert.equal(s.enemies[0].location, BACKSTAGE);
  assert.ok(s.enemies[0].engaged);
  s = hit(s, en.id);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
});
test("A Swift Byakhee moving just one step can attack", () => {
  let s = setup();
  s.phase = "enemy";
  const en = enemy(s, K.swift, {
    location: LOBBY,
    engaged: false,
    engagedWith: undefined,
  });
  s = hit(resolve(s, { kind: "hunt", id: en.id }), en.id);
  assert.ok(s.player.damage + s.player.horror > 0);
});
for (const [code, who] of [
  [K.swift, SKIDS],
  [K.spawn, AGNES],
  [K.agent, AGNES],
] as const)
  test(code + " selects its printed prey for automatic engagement", () => {
    let s = setup(["0"], [SKIDS, AGNES]);
    s.companions[0].horror = 1;
    s.companions[0].clues = 1;
    enemy(s, code, { engaged: false, engagedWith: undefined });
    s = resolve(s, { kind: "engagement" });
    assert.equal(s.enemies[0].engagedWith, who);
  });
test("Hunted by Byakhee checks only the failed margin and draws one Byakhee. An Omen also deals horror", () => {
  let s = setup(["auto_fail"]);
  s.encounterDeck = [K.swift, K.stars, MINION, MINION];
  s = draw(s, K.hunted);
  assert.equal(s.test?.skill, "agility");
  assert.equal(s.test?.difficulty, 6);
  s = check(s);
  assert.equal(s.player.horror, 1);
  assert.equal(s.enemies[0].code, K.swift);
  assert.equal(s.encounterDeck.length, 3);
});
test("Beast of Aldebaran forces assignment of both kinds of harm to the first recipient up to its capacity", () => {
  let s = setup();
  const en = enemy(s, K.beast, { engaged: false, engagedWith: undefined });
  const ally = equip(s, "01021");
  equip(s, "01016");
  s = hit(s, en.id);
  assert.match(s.decision?.description || "", /single card/);
  assert.match(
    s.decision?.choices.find((c) => c.id === ally.id)?.label || "",
    /2 damage.*1 horror/,
  );
  s = settle(choose(s, ally.id));
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  assert.ok(!s.player.assets.some((a) => a.id === ally.id));
});
for (const margin of [2, 3])
  test("Spawn of Hali evaded by " + margin, () => {
    let s = setup();
    const en = enemy(s, K.spawn);
    s = act(s, "evade", en.id);
    s.test!.bonus = margin - 2;
    s = check(s);
    assert.equal(s.player.horror, Number(margin <= 2));
    assert.ok(s.enemies[0].exhausted);
  });
for (const option of ["doom", "horror"])
  test(
    "Black Stars Rise offers immediate doom or horror by failure · " + option,
    () => {
      let s = draw(setup(["auto_fail"]), K.stars);
      assert.equal(s.test?.difficulty, 4);
      s = step(reveal(s), { type: "resolve" });
      s = choose(s, option);
      assert.equal(s.doom, Number(option === "doom"));
      assert.equal(s.player.horror, option === "horror" ? 4 : 0);
    },
  );
test("Spires places two doom on a location. Its reduced investigate removes doom and never discovers clues", () => {
  let s = reload(draw(setup(["+4"]), K.spires));
  assert.equal(totalDoom(s), 2);
  assert.equal(location(s).spires, 1);
  for (let i = 1; i >= 0; i--) {
    s = act(s, "clearSpires", THEATER);
    assert.equal(s.test?.difficulty, effectiveShroud(location(s)));
    s = check(s);
    assert.equal(totalDoom(s), i);
    assert.equal(s.player.clues, 0);
  }
  assert.equal(location(s).spires, undefined);
  assert.ok(s.encounterDiscard.includes(K.spires));
});
test("Twisted to His Will tests the doom in play and discards two cards on failure", () => {
  let s = draw(setup(["auto_fail"]), K.spires);
  s.doom = 2;
  give(s, "01088");
  give(s, "01090");
  s = draw(s, K.twisted);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.test?.difficulty, 4);
  s = check(s);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.discard.length, 2);
  s = draw(setup(), K.twisted);
  assert.equal(s.enemies[0].code, MINION);
});
test("Poltergeist resists mundane weapons, but Spells, Relics and encounter cards damage it", () => {
  let s = setup(["+3"]);
  const geist = enemy(s, K.geist);
  const weapon = equip(s, "01016");
  s = check(begin(s, "fight", weapon.id, geist.id));
  assert.equal(s.enemies[0].damage, 0);
  s = resolve(s, {
    kind: "enemyDamage",
    code: "02269",
    id: geist.id,
    amount: 1,
  });
  assert.equal(s.enemies[0].damage, 1);
  const spell = equip(s, "01060");
  s = check(begin(s, "fight", spell.id, geist.id));
  assert.equal(s.enemies.length, 0);
});
test("Banish Poltergeist is a safe intellect parley and deals one damage on success", () => {
  let s = setup();
  const en = enemy(s, K.geist);
  s = act(s, "banishGeist", en.id);
  assert.equal(s.test?.skill, "intellect");
  assert.equal(s.test?.difficulty, 3);
  assert.equal(s.player.damage + s.player.horror, 0);
  s = check(s);
  assert.equal(s.enemies[0].damage, 1);
});
test("Spirit's Torment offers horror or lost actions on exit. Placing a clue discards it", () => {
  let s = draw(setup(), K.torment);
  s.locations.find((l) => l.code === LOBBY)!.revealed = true;
  s = choose(act(s, "move", LOBBY), "lose");
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.horror, 0);
  here(s, THEATER);
  s.player.clues = 1;
  const before = location(s).clues;
  s = act(s, "clearTorment", THEATER);
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, before + 1);
  assert.ok(s.encounterDiscard.includes(K.torment));
});
test("Seer of the Sign hurts itself and the investigator on engagement", () => {
  const s = draw(setup(), K.seer);
  assert.equal(s.player.damage, 1);
  assert.equal(s.enemies[0].damage, 1);
});
test("Puppet of Hastur may gain three fight on engagement or deal one horror", () => {
  for (const choice of ["horror", "fight"]) {
    let s = choose(draw(setup(), K.puppet), choice);
    assert.equal(s.player.horror, Number(choice === "horror"));
    assert.equal(enemyFight(s, s.enemies[0]), choice === "fight" ? 5 : 2);
  }
});
test("Dance of the Yellow King surges without a Possessed enemy and otherwise readies, moves, engages and attacks", () => {
  let s = draw(setup(), K.dance);
  assert.equal(s.enemies[0].code, MINION);
  s = here(setup(["auto_fail"]), BACKSTAGE);
  enemy(s, K.seer, {
    location: LOBBY,
    engaged: false,
    engagedWith: undefined,
    exhausted: true,
  });
  s = check(draw(s, K.dance));
  const en = s.enemies[0];
  assert.equal(en.location, BACKSTAGE);
  assert.equal(en.engagedWith, SKIDS);
  assert.equal(s.player.damage, 1 + (card(K.seer).enemy_damage || 0));
  assert.equal(en.damage, 1);
});
test("Fanatic spawns at the revealed location with most clues, moves one and gives it to its defeater", () => {
  let s = setup();
  const l = s.locations.find((l) => l.code === LOBBY)!;
  l.revealed = true;
  l.clues = 9;
  s = reload(draw(s, K.fanatic));
  assert.equal(s.enemies[0].location, LOBBY);
  assert.equal(s.enemies[0].clues, 1);
  assert.equal(s.locations.find((l) => l.code === LOBBY)?.clues, 8);
  s = resolve(s, { kind: "enemyDamage", id: s.enemies[0].id, amount: 2 });
  assert.equal(s.player.clues, 1);
});
test("Agent of the King steals a clue after attacking and returns it when defeated", () => {
  let s = setup();
  s.player.clues = 2;
  const en = enemy(s, K.agent);
  s = hit(s, en.id);
  assert.equal(s.player.clues, 1);
  assert.equal(s.enemies[0].clues, 1);
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 4 });
  assert.equal(s.player.clues, 2);
});
test("The King's Edict moves clues, boosts each Cultist by all of its clue and doom tokens, and surges if none move", () => {
  let s = setup();
  location(s).clues = 3;
  enemy(s, K.fanatic, { doom: 1 });
  enemy(s, K.agent, { clues: 2 });
  s = draw(s, K.edict);
  assert.equal(location(s).clues, 1);
  assert.equal(enemyFight(s, s.enemies[0]), 5);
  assert.equal(enemyFight(s, s.enemies[1]), 7);
  s = draw(setup(), K.edict);
  assert.equal(s.enemies[0].code, MINION);
});
test("Ooze and Filth adds shroud everywhere, modifying Roach Swarm's fight, and expires at round end", () => {
  let s = setup();
  const n = effectiveShroud(location(s));
  enemy(s, K.roach);
  s = draw(s, K.ooze);
  assert.equal(effectiveShroud(location(s)), n + 1);
  assert.equal(enemyFight(s, s.enemies[0]), n + 1);
  s = resolve(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(effectiveShroud(location(s)), n);
  assert.ok(s.encounterDiscard.includes(K.ooze));
});
test("Corrosion chooses Items from hand and play until the required printed total is met", () => {
  let s = setup();
  const light = equip(s, "01087");
  const gun = give(s, "01016");
  give(s, "01088");
  s = draw(s, K.corrosion);
  assert.equal(s.decision?.choices.length, 2);
  s = choose(s, gun.id);
  assert.ok(s.player.assets.some((a) => a.id === light.id));
  assert.ok(s.player.discard.some((c) => c.id === gun.id));
  assert.equal(s.enemies.length, 0);
  s = draw(setup(), K.corrosion);
  assert.equal(s.enemies[0].code, MINION);
});
test("Marked by the Sign raises its difficulty to four and assigns direct horror while the Stranger is in play", () => {
  let s = setup(["auto_fail"]);
  enemy(s, K.mask, { engaged: false, aloof: true, engagedWith: undefined });
  equip(s, "01032");
  s = draw(s, K.marked);
  assert.equal(s.test?.difficulty, 4);
  s = check(s);
  assert.equal(s.player.horror, 2);
  s = draw(setup(), K.marked);
  assert.equal(s.test?.difficulty, 2);
});
test("The Pale Mask Beckons makes the Stranger attack every investigator regardless of distance", () => {
  let s = setup(["0"], [SKIDS, AGNES]);
  enemy(s, K.mask, {
    location: LOBBY,
    engaged: false,
    aloof: true,
    engagedWith: undefined,
  });
  s = settle(draw(s, K.pale));
  assert.deepEqual(
    party(s).map((p) => p.horror),
    [1, 1],
  );
});
test("Hidden treacheries stay out of the public chronicle and a teammate's card browser until discarded", () => {
  let s = setup(["0"], [SKIDS, AGNES]);
  s.encounterDeck.unshift(K.doubt);
  s = resolve(s, { kind: "encounter" });
  assert.equal(s.player.hand[0].code, K.doubt);
  assert.equal(canInspectCard(s, K.doubt), true);
  assert.ok(!s.discoveries?.cards.includes(K.doubt));
  assert.ok(!s.eventHistory.some((e) => e.card === K.doubt));
  assert.ok(
    !s.eventHistory.some((e) => e.description.includes(card(K.doubt).name)),
  );
  assert.ok(!s.log.some((e) => e.text.includes(card(K.doubt).name)));
  assert.match(
    s.eventHistory.findLast((e) => !!e.encounter)?.encounter?.destination || "",
    /Hidden in hand/,
  );
  const mate = step(s, { type: "endTurn" });
  assert.equal(mate.player.code, AGNES);
  assert.equal(canInspectCard(mate, K.doubt), false);
  const discarded = act(s, "discardWhisper", s.player.hand[0].id);
  assert.ok(discarded.discoveries?.cards.includes(K.doubt));
});
