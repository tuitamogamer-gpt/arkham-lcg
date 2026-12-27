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
import {
  canAct,
  canPlay,
  enemyFight,
  enemyEvade,
  enemyHealth,
  engaged,
  location,
  party,
  stats,
  successChance,
  tokenModifier,
  availableConnections,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { U, HILL_PAIRS } from "../src/game/dunwichHills";
import { broods, ruins, village } from "../src/game/undimensioned";
import type { GameState } from "../src/game/types";
const AGNES = "01004",
  SKIDS = "01003";
function setup(codes = [AGNES], seed = 51) {
  let s = createGame("standard", seed, codes, {}, { scenarioId: U.scenario });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      code: "01088",
      id: `deck-${p.code}-${i}`,
    }));
    p.resources = 10;
  }
  s.bag = ["0"];
  return s;
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const next = decodeSave(json);
  assert.ok(next);
  return next;
}
function here(s: GameState, at: string) {
  const i = HILL_PAIRS.findIndex((pair) => pair.includes(at));
  const site = s.locations.find((l) => HILL_PAIRS[i].includes(l.code))!;
  const before = site.code;
  for (const en of s.enemies) if (en.location === before) en.location = at;
  site.code = at;
  site.revealed = true;
  for (const p of party(s)) p.location = at;
  return s;
}
function formula(s = setup()) {
  here(s, ruins(s)!);
  s.player.clues = 2 * s.partyOrder.length;
  return begin(s, "obtainFormula");
}
const confront = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const act = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const broodHere = (s: GameState, n = 0) => {
  const en = broods(s)[0];
  en.location = s.player.location;
  en.clues = n;
  return en;
};
function attack(s: GameState) {
  const spell = s.player.assets.find((a) => a.code === U.formula)!;
  return begin(s, "fight", spell.id, broods(s)[0].id);
}
test("Undimensioned and Unseen chooses one location of each pair and opens in a revealed village", () => {
  const layouts = new Set<string>();
  for (let seed = 1; seed < 16; seed++) {
    const s = reload(setup([AGNES, SKIDS], seed));
    assert.equal(s.locations.length, 6);
    for (const pair of HILL_PAIRS)
      assert.equal(s.locations.filter((l) => pair.includes(l.code)).length, 1);
    assert.ok(village(location(s).code));
    assert.equal(s.locations.filter((l) => l.revealed).length, 1);
    assert.equal(location(s).clues, card(location(s).code).clues);
    assert.ok(party(s).every((p) => p.location === location(s).code));
    assert.equal(broods(s).length, 1);
    assert.equal(s.unseen?.setAside, 2);
    for (const l of s.locations) {
      assert.ok(availableConnections(s, l.code).length >= 2);
      for (const n of availableConnections(s, l.code))
        assert.ok(availableConnections(s, n).includes(l.code));
    }
    layouts.add(s.locations.map((l) => l.code).join(","));
  }
  assert.ok(layouts.size > 5);
});
test("Only clues at Whateley Ruins count for the Formula, which every investigator receives", () => {
  let s = setup([AGNES, SKIDS]);
  s.player.clues = 2;
  s.companions[0].clues = 2;
  s.player.location = ruins(s)!;
  location(s).revealed = true;
  assert.ok(canAct(s, "obtainFormula"));
  s.companions[0].location = s.player.location;
  s = settle(begin(s, "obtainFormula"));
  assert.equal(s.act, 2);
  assert.equal(s.player.actions, 3);
  assert.equal(s.doom, 0);
  for (const p of party(s)) {
    assert.equal(p.clues, 0);
    assert.ok(p.assets.some((a) => a.code === U.formula));
  }
  assert.ok(canAct(s, "obtainFormula"));
});
test("Armitage’s sacrifice adds doom while translating, with no immediate advancement", () => {
  const s = setup();
  s.campaign.dunwich!.sacrificed = ["02040"];
  s.doom = 4;
  const next = formula(s);
  assert.equal(next.doom, 5);
  assert.equal(next.agenda, 1);
});
test("Brood are Massive, scale with party size, and reject basic attacks, Backstab and direct damage", () => {
  let s = setup([AGNES, SKIDS]);
  const en = broodHere(s);
  assert.equal(enemyHealth(s, en), 3);
  assert.equal(engaged(s)[0].id, en.id);
  assert.ok(canAct(s, "fight", en.id));
  assert.ok(canPlay(s, give(s, "01051").id));
  assert.ok(canAct(s, "fight", en.id, equip(s, "01060").id));
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 5 });
  assert.equal(broods(s)[0].damage, 0);
});
test("Esoteric Formula can only attack Abominations and adds +2 willpower per clue", () => {
  let s = formula();
  const en = broodHere(s, 2);
  const spell = s.player.assets[0];
  const other = enemy(s, "01160");
  assert.ok(canAct(s, "fight", other.id, spell.id));
  assert.equal(canAct(s, "fight", en.id, spell.id), null);
  s = attack(s);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.test?.bonus, 4);
  assert.equal(s.test?.difficulty, 6);
  s = finish(reveal(s));
  assert.equal(broods(s)[0].damage, 1);
  s = finish(reveal(attack(s)));
  assert.equal(broods(s).length, 0);
  assert.deepEqual(s.victory, [U.brood]);
  assert.equal(s.status, "playing");
});
test("The last Brood advances the objective and counts each copy’s victory point", () => {
  let s = formula();
  const en = broodHere(s, 2);
  en.damage = 1;
  s.victory = [U.brood, U.brood];
  s.unseen!.setAside = 0;
  s = finish(reveal(attack(s)));
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "unseenR2");
  assert.equal(s.player.xp, 3);
  assert.equal(s.campaign.dunwich?.broodsEscaped, 0);
  assert.equal(s.campaign.dunwich?.broodsDefeated, 3);
  assert.ok(validSave(s));
});
test("Powder of Ibn Ghazi gets one clue per survivor and transfers only to an exhausted Brood here", () => {
  let s = setup();
  s.campaign.dunwich!.survived = ["02040", "02061"];
  s = play(s, U.powder);
  const powder = s.player.assets.find((a) => a.code === U.powder)!;
  assert.equal(powder.uses, 2);
  const en = broodHere(s);
  assert.ok(canAct(s, "powder", powder.id));
  en.exhausted = true;
  s = act(s, "powder", powder.id);
  assert.equal(s.player.assets[0].uses, 1);
  assert.equal(broods(s)[0].clues, 1);
  assert.equal(s.player.actions, 2);
});
for (const [at, n] of [
  [U.hounds, 1],
  [U.trees, 2],
  [U.sand, 2],
  [U.paint, 3],
  [U.fog, 2],
] as const)
  test(`${card(at).name} ${at} respects the placement limit and shares the once-per-game limit`, () => {
    let s = here(setup(), at);
    s.player.clues = 4;
    if (at !== U.hounds) broodHere(s);
    s = settle(act(s, "trackBrood", at));
    assert.equal(s.player.clues, 4 - n);
    assert.equal(broods(s)[0].clues, n);
    assert.ok(canAct(s, "trackBrood", at));
    assert.equal(s.player.actions, 3);
    assert.ok(validSave(s));
  });
for (const at of [U.bait, U.mud])
  test(`${card(at).name} permits each investigator to place only one clue`, () => {
    let s = here(setup([AGNES, SKIDS]), at);
    broodHere(s);
    for (const p of party(s)) p.clues = 3;
    s = choose(act(s, "trackBrood", at), AGNES);
    assert.ok(!s.decision?.choices.some((c) => c.id === AGNES));
    s = choose(s, SKIDS);
    assert.equal(broods(s)[0].clues, 2);
    assert.deepEqual(
      party(s).map((p) => p.clues),
      [2, 2],
    );
  });
test("Rain adds a clue from the bank, then removes just that clue at round end", () => {
  let s = here(setup(), U.rain);
  broodHere(s, 1);
  s = act(s, "trackBrood", U.rain);
  assert.equal(broods(s)[0].clues, 2);
  assert.equal(s.player.clues, 0);
  s.encounterDeck = ["01160", "01160"];
  s = resolve(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(broods(s)[0].clues, 1);
});
test("Village action brings a Brood one step closer, and the Village is the only place to resign", () => {
  let s = here(setup(), U.village);
  const old = broods(s)[0].location;
  s = settle(begin(s, "lureBrood"));
  assert.ok(availableConnections(s, old).includes(broods(s)[0].location));
  assert.equal(s.player.actions, 2);
  assert.ok(canAct(here(structuredClone(s), U.glen), "resign"));
  s = begin(s, "resign");
  assert.equal(s.campaign.result, "unseenR1");
  assert.equal(s.campaign.dunwich?.broodsEscaped, 3);
});
test("Whateley Ruins tests intellect to steer a Brood and lowers willpower by 1", () => {
  let s = here(setup([SKIDS]), U.ruins);
  assert.equal(stats(s, "willpower"), 1);
  const prior = broods(s)[0].location;
  s.bag = ["+1"];
  s = begin(s, "steerBrood");
  assert.equal(s.test?.difficulty, 4);
  s = finish(reveal(s));
  assert.ok(availableConnections(s, prior).includes(broods(s)[0].location));
});
test("Blasted Heath deals damage on turn end, Cold Spring Glen lowers all evasion difficulties", () => {
  let s = here(setup(), U.heath);
  s.encounterDeck = ["01160", "01160"];
  s.enemies = [];
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.damage, 1);
  s = here(setup(), U.trees);
  const en = broodHere(s);
  assert.equal(enemyEvade(s, en), 2);
});
test("Towering Beasts increases health and fight, triggers damage locally, and follows the enemy to discard", () => {
  let s = formula();
  broodHere(s, 3);
  s = reload(confront(s, U.tower));
  assert.equal(s.player.damage, 1);
  assert.equal(enemyHealth(s, broods(s)[0]), 3);
  assert.equal(enemyFight(s, broods(s)[0]), 7);
  assert.ok(!s.encounterDiscard.includes(U.tower));
  broods(s)[0].damage = 2;
  s = finish(reveal(attack(s)));
  assert.ok(s.encounterDiscard.includes(U.tower));
});
test("Ruin and Destruction tests only investigators near a Brood; otherwise it surges", () => {
  let s = setup([AGNES, SKIDS]);
  s.encounterDeck = ["01160", "01160"];
  s = confront(s, U.ruin);
  assert.equal(s.enemies.length, 2);
  s = setup([AGNES, SKIDS]);
  broodHere(s);
  s.companions[0].location = s.locations[2].code;
  s.bag = ["-2"];
  s = confront(s, U.ruin);
  assert.equal(s.test?.difficulty, 3);
  s = finish(reveal(s));
  assert.equal(s.player.damage, 2);
  assert.ok(!s.test);
});
test("Attracting Attention moves a Brood and draws an extra encounter", () => {
  let s = setup();
  s.encounterDeck = ["01160", "01160"];
  const old = broods(s)[0].location;
  s = settle(confront(s, U.attention));
  assert.equal(s.enemies.length, 2);
  assert.ok(availableConnections(s, old).includes(broods(s)[0].location));
});
test("The Creatures’ Tracks offers two horror or a random spawn while any remain", () => {
  let s = setup([SKIDS]);
  s = confront(s, U.tracks);
  assert.equal(s.peril, SKIDS);
  s = choose(s, "spawn");
  assert.equal(s.unseen?.setAside, 1);
  assert.equal(broods(s).length, 2);
  s.unseen!.setAside = 0;
  s = confront(s, U.tracks);
  assert.equal(s.player.horror, 2);
  assert.equal(s.peril, undefined);
});
test("The first two agendas spawn set-aside Brood; the second attacks those who fail agility", () => {
  let s = setup([SKIDS]);
  s = resolve(s, { kind: "doom", amount: 5 });
  assert.equal(s.agenda, 2);
  assert.equal(broods(s).length, 2);
  s = resolve(s, { kind: "doom", amount: 6 });
  assert.equal(s.agenda, 3);
  assert.equal(s.test?.source, U.two);
  assert.equal(s.test?.difficulty, 4);
  assert.equal(broods(s).length, 3);
  s.bag = ["-1"];
  s = finish(reveal(s));
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  assert.equal(enemyFight(s, broods(s)[0]), 7);
  assert.equal(enemyEvade(s, broods(s)[0]), 4);
  s = resolve(s, { kind: "doom", amount: 7 });
  assert.equal(s.campaign.result, "unseenR1");
});
test("Skull counts Brood in play; elder thing triggers an immediate attack", () => {
  let s = setup([SKIDS]);
  const en = broodHere(s);
  assert.equal(tokenModifier(s, "skull", s.player), -1);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -2);
  s.bag = ["elder_thing"];
  s = reveal(act(s, "evade", en.id));
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  assert.equal(s.test?.modifier, -5);
});
for (const mode of ["standard", "hard"] as const) {
  test(`Tablet at ${mode} resolves with or without removing clues`, () => {
    let s = setup();
    s.difficulty = mode;
    s.bag = ["tablet"];
    s = begin(s, "investigate");
    assert.equal(successChance(s, 10, 1), mode === "hard" ? 0 : 1);
    s = setup();
    s.difficulty = mode;
    s.bag = ["tablet"];
    const en = broods(s)[0];
    en.clues = 3;
    s = reveal(begin(s, "investigate"));
    const keep = choose(s, "keep");
    assert.equal(keep.test?.modifier, mode === "hard" ? 0 : -4);
    assert.equal(keep.test?.success, false);
    s = choose(reload(s), en.id);
    assert.equal(broods(s)[0].clues, 0);
    assert.equal(s.test?.modifier, 0);
  });
  test(`Cultist at ${mode} forces another token and applies failure costs`, () => {
    let s = setup();
    s.difficulty = mode;
    s.bag = ["cultist", "auto_fail"];
    s.seed = 1;
    s = reveal(begin(s, "investigate"));
    assert.deepEqual(s.test?.tokens, ["cultist", "auto_fail"]);
    s = finish(s);
    assert.equal(s.player.horror, 1);
    assert.equal(s.player.damage, mode === "hard" ? 1 : 0);
  });
}
