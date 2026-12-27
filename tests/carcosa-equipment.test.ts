import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame as step } from "./helpers";
import {
  ready,
  begin,
  settle,
  reveal,
  finish,
  enemy,
  equip,
  give,
  choose,
  resolve,
  play,
} from "./upgradeFixtures";
import { card } from "../src/game/data";
import {
  canAct,
  canPlay,
  canCommit,
  stats,
  skillBoost,
  sanity,
  fastOptions,
  reduceGame,
  successChance,
  party,
  testValue,
  commitValue,
} from "../src/game/engine";
import { copyInvestigation, decodeSave, validSave } from "../src/game/storage";
import { CG } from "../src/game/carcosaGear";
import type { GameState } from "../src/game/types";

const mystic = "03004",
  rogue = "03003";
function reload(s: GameState) {
  const raw = JSON.parse(JSON.stringify(s));
  assert.ok(
    validSave(raw),
    "Invalid " + s.player.code + " / " + s.decision?.title,
  );
  const game = decodeSave(raw);
  assert.ok(game);
  return game;
}
function use(s: GameState, code: string, kind: string) {
  const a = equip(s, code);
  return begin(s, kind, undefined, a.id);
}
function skipPauses(s: GameState) {
  for (let i = 0; s.event && i < 200; i++)
    s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}
test("Drawing and resolving Time Warp restores hand, deck, action, resources and seed after reload", () => {
  let s = ready([mystic]);
  const c = give(s, CG.warp);
  const list = structuredClone(s.player.deck),
    seed = s.seed;
  s = begin(s, "draw");
  assert.equal(s.decision?.title, "Time Warp");
  assert.equal(s.player.deck.length, list.length - 1);
  assert.equal(s.player.actions, 2);
  const invalid = structuredClone(s);
  invalid.rewind!.before.rewind = structuredClone(s.rewind);
  assert.equal(validSave(invalid), false);
  s = choose(reload(s), mystic);
  assert.equal(s.rewind, undefined);
  assert.deepEqual(s.player.deck, list);
  assert.equal(s.seed, seed);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.discard[0].id, c.id);
});
test("Importing or copying an active Time Warp decision keeps the new save independent", () => {
  let original = ready([mystic]);
  give(original, CG.warp);
  original = begin(original, "resource");
  const priorId = original.id;
  const before = JSON.stringify(original);
  for (const game of [original, reload(original)]) {
    const copy = copyInvestigation(game);
    assert.notEqual(copy.id, priorId);
    assert.equal(copy.rewind?.before.id, copy.id);
    const resolved = choose(reload(copy), mystic);
    assert.equal(resolved.id, copy.id);
    assert.equal(resolved.rewind, undefined);
    assert.ok(validSave(resolved));
  }
  assert.equal(JSON.stringify(original), before);
});

test("Time Warp can wait through a skill test, then decline without retaining the checkpoint", () => {
  let s = ready([mystic]);
  give(s, CG.warp);
  s = begin(s, "investigate");
  assert.ok(s.rewind);
  s = step(reveal(reload(s)), { type: "resolve" });
  assert.equal(s.decision?.title, "Time Warp");
  s = choose(s, "skip");
  assert.equal(s.player.clues, 1);
  assert.equal(s.rewind, undefined);
});
test("A teammate can pay Time Warp only at the same location", () => {
  let s = ready([rogue, mystic]);
  give(s, CG.warp, s.companions[0]);
  s = begin(s, "resource");
  s = choose(s, mystic);
  assert.equal(s.player.resources, 10);
  assert.equal(s.companions[0].resources, 9);
  s = ready([rogue, mystic]);
  give(s, CG.warp, s.companions[0]);
  s.companions[0].location = "12117";
  s = begin(s, "resource");
  assert.ok(!s.rewind);
  assert.equal(s.decision, null);
});
test("Charon's Obol grants two extra XP only if its bearer survives", () => {
  for (const defeated of [true, false]) {
    let s = ready([rogue, mystic]);
    equip(s, "03308");
    if (defeated) s.player.status = "defeated";
    s = resolve(s, { kind: "finish", source: "pursuer", actor: "scenario" });
    const [a, b] = party(s);
    assert.equal(a.xp - b.xp, defeated ? 0 : 2);
    assert.equal(!!s.campaign.killed?.includes(rogue), defeated);
    assert.ok(reload(s));
  }
});
test("St. Hubert's Key lowers sanity, improves skills, prevents horror defeat and heals on discard", () => {
  let s = ready([mystic]);
  const before = sanity(s);
  equip(s, "03269");
  assert.equal(sanity(s), before - 2);
  assert.equal(stats(s, "willpower"), 6);
  s.player.horror = sanity(s) - 1;
  s = resolve(s, { kind: "damage", horror: 1, direct: true });
  assert.equal(s.decision?.title, card("03269").name);
  s = choose(reload(s), "heal");
  assert.equal(s.player.status, "active");
  assert.equal(s.player.assets.length, 0);
  assert.equal(sanity(s), before);
  assert.equal(s.player.horror, before - 4);
});
test("Key of Ys diverts one horror per source, adds one per horror and discards ten on leaving play", () => {
  let s = ready([rogue]);
  const a = equip(s, CG.key);
  s.player.deck.push(
    ...s.player.deck.slice(0, 5).map((c) => ({ ...c, id: c.id + "x" })),
  );
  s = resolve(s, { kind: "damage", horror: 2 });
  s = choose(s, "self");
  s = choose(s, "self");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.assets[0].horror, 1);
  assert.equal(stats(s, "agility"), 5);
  s = resolve(s, { kind: "discardAsset", id: a.id });
  assert.equal(s.player.deck.length, 3);
});
test("Composure assets are Fast and must absorb horror before the investigator", () => {
  for (const [id, skill] of Object.entries({
    "03107": "agility",
    "03109": "combat",
    "03111": "willpower",
    "03115": "intellect",
  })) {
    let s = play(ready([rogue]), id);
    assert.equal(s.player.actions, 3);
    const another = give(s, "03113");
    assert.match(canPlay(s, another.id) || "", /Composure/);
    let probe = begin(s, "investigate");
    probe.test!.skill = skill as "intellect";
    assert.equal(skillBoost(probe, probe.player.assets[0])?.bonus, 1);
    s = resolve(s, { kind: "damage", horror: 1 });
    assert.ok(!s.decision?.choices.some((c) => c.id === "self"));
    s = settle(s);
    assert.equal(s.player.horror, 0);
    assert.equal(s.player.assets.length, 0);
  }
});
test("Grounded and Spirit Athame apply only on Spell tests, exhaust the blade and can boost together", () => {
  let s = ready([mystic]);
  const a = equip(s, CG.athame),
    g = equip(s, "03113"),
    spell = equip(s, "01060");
  assert.equal(skillBoost(begin(s, "investigate"), g), undefined);
  const en = enemy(s, "01116");
  s = skipPauses(
    reduceGame(s, {
      type: "act",
      kind: "fight",
      source: spell.id,
      target: en.id,
    }),
  );
  const boost = fastOptions(s).find((x) => x.label.includes("Spirit Athame"));
  assert.ok(boost);
  s = step(s, { type: "fast", id: boost.id });
  assert.equal(s.player.assets.find((x) => x.id === a.id)?.exhausted, true);
  assert.equal(skillBoost(s, g)?.bonus, 1);
  assert.ok(testValue(s) >= 7);
});
test("Four desperate skills require three or fewer remaining sanity", () => {
  for (const id of ["03116", "03117", "03118", "03119"]) {
    let s = ready([rogue]);
    const c = give(s, id);
    s = begin(s, "investigate");
    const kind = (
      ["willpower", "intellect", "combat", "agility"] as const
    ).find((k) => card(id)[("skill_" + k) as "skill_intellect"] === 4)!;
    s.test!.skill = kind;
    assert.equal(canCommit(s, c.id), false);
    s.player.horror = sanity(s) - 3;
    assert.equal(canCommit(s, c.id), true);
    assert.equal(commitValue(s, c.id), 4);
  }
});
test("Emergency Cache distributes four units across friendly supplies and resources", () => {
  let s = ready([rogue, mystic]);
  const a = equip(s, "01087", {}, s.companions[0]);
  s = play(s, CG.cache);
  s = choose(s, a.id);
  s = choose(reload(s), a.id);
  s = choose(s, "all");
  assert.equal(s.player.resources, 12);
  assert.equal(s.companions[0].assets[0].uses, 5);
});
test("Calling in Favors returns an ally then pays only the cost difference for one of the top nine", () => {
  let s = ready([rogue]);
  equip(s, "01018");
  s.player.deck[2].code = "01048";
  s = play(s, CG.favors);
  assert.ok(s.player.hand.some((c) => c.code === "01018"));
  s = choose(reload(s), s.player.deck[2].id);
  assert.equal(s.player.resources, 7);
  assert.equal(s.player.assets[0].code, "01048");
  assert.equal(s.player.deck.length, 7);
});
test("David Renfield optionally takes doom, gains resources and supplies willpower", () => {
  let s = ready([mystic]);
  s = use(s, CG.renfield, "renfield");
  s = choose(s, "doom");
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.assets[0].doom, 1);
  assert.equal(stats(s, "willpower"), 6);
  assert.equal(s.player.actions, 3);
});
test("Dario checks for enemies before his action and checks ten resources for modifiers", () => {
  let s = ready([rogue]);
  s.player.resources = 8;
  s = use(s, CG.dario, "dario");
  assert.equal(s.player.resources, 10);
  assert.equal(stats(s, "intellect"), 3);
  assert.equal(stats(s, "willpower"), 5);
  s.player.assets[0].exhausted = false;
  enemy(s);
  assert.match(canAct(s, "dario", s.player.assets[0].id) || "", /enemies/);
});
test("Alchemical Transmutation caps gains at three, spends a charge, and damages on bad symbols", () => {
  for (const token of ["0", "skull"]) {
    let s = ready([mystic], [token]);
    s = use(s, CG.alchemy, "transmute");
    s = finish(reveal(s));
    assert.equal(s.player.resources, 13);
    assert.equal(s.player.assets[0].uses, 2);
    assert.equal(s.player.damage, Number(token === "skull"));
    assert.equal(s.player.assets[0].exhausted, true);
  }
});
test("Uncage the Soul casts a Spell with a three-resource reduction in one action", () => {
  let s = ready([mystic]);
  s.player.resources = 0;
  give(s, "01060");
  s = play(s, CG.uncage);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.assets[0].code, "01060");
  assert.equal(s.player.assets[0].uses, 5);
});
test("Book of Shadows pays one to recharge a Spell", () => {
  let s = ready([mystic]);
  equip(s, "01060");
  s = use(s, CG.book, "bookOne");
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.assets[0].uses, 5);
  assert.equal(s.player.assets[1].exhausted, true);
});
test("Recharge (2) adds three charges or discards its target on a symbol", () => {
  for (const token of ["0", "cultist"]) {
    let s = ready([mystic], [token]);
    equip(s, "01060");
    s = settle(play(s, "03197"));
    if (token === "0") assert.equal(s.player.assets[0].uses, 7);
    else assert.equal(s.player.assets.length, 0);
  }
});
test("Scrying (3) is Fast, reorders without replacing identical cards and applies horror for Terror", () => {
  let s = ready([mystic]);
  s.encounterDeck = ["01163", "01160", "01160"];
  s = use(s, CG.scry, "scryThree");
  s = choose(s, "encounter");
  s = choose(s, "2");
  s = choose(s, "0");
  s = choose(s, "1");
  s = settle(s);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.assets[0].uses, 2);
  assert.deepEqual(s.encounterDeck, ["01160", "01163", "01160"]);
  assert.equal(s.player.horror, 1);
});
test("Ward of Protection (2) cancels a teammate's treachery across the map, with the caster paying", () => {
  let s = ready([rogue, mystic]);
  s.companions[0].location = "12117";
  give(s, CG.ward, s.companions[0]);
  s = resolve(s, { kind: "revelation", code: "01166" });
  s = choose(s, "ward");
  const caster = party(s).find((p) => p.code === mystic)!;
  assert.equal(s.doom, 0);
  assert.equal(caster.horror, 1);
  assert.equal(caster.resources, 9);
  assert.ok(caster.discard.some((c) => c.code === CG.ward));
  assert.equal(s.encounterDiscard.filter((c) => c === "01166").length, 1);
});
test("Arcane Initiate (3) offers doom or horror and can search for a Spell", () => {
  let s = ready([mystic]);
  s.player.deck[1].code = "01060";
  s = play(s, CG.initiate);
  s = choose(s, "horror");
  const a = s.player.assets[0];
  assert.equal(a.horror, 2);
  s = settle(begin(s, "initiate", undefined, a.id));
  assert.ok(s.player.hand.some((c) => c.code === "01060"));
});
test("Seal of the Elder Sign does not draw even from a bag of auto-fails and is removed after the test", () => {
  let s = ready([mystic], ["auto_fail"]);
  const c = give(s, CG.seal);
  s = begin(s, "investigate");
  s = step(s, { type: "commit", id: c.id });
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 1);
  s = reveal(s);
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  s = finish(s);
  assert.ok(s.player.removed?.some((x) => x.id === c.id));
  assert.equal(s.player.clues, 1);
});
test("Sleight of Hand puts an Item directly into play and returns it at turn end", () => {
  let s = ready([rogue]);
  const c = give(s, "01087");
  s = play(s, CG.sleight);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.assets[0].id, c.id);
  s = settle(step(s, { type: "endTurn" }));
  assert.ok(s.player.hand.some((x) => x.id === c.id));
});
test("Lockpicks lose a supply on low margins, Daring Maneuver can save the supply", () => {
  for (const improve of [false, true]) {
    let s = ready([rogue]);
    const a = equip(s, CG.lock);
    s.locations.find((l) => l.code === s.player.location)!.reduction = 0;
    if (improve) give(s, "03030");
    s = begin(s, "investigate", a.id);
    s.test!.difficulty = 6;
    s = reveal(s);
    if (improve) s = choose(s, "play");
    s = finish(s);
    assert.equal(s.player.assets[0].uses, improve ? 3 : 2);
    assert.ok(s.player.assets[0].exhausted);
  }
});
test("Watch this! doubles a successful stake, while Torrent converts two charges into matching icons", () => {
  let s = ready([rogue]);
  const c = give(s, "03233");
  s = begin(s, "investigate");
  s.test!.skill = "agility";
  s = step(s, { type: "commit", id: c.id });
  s = choose(s, "3");
  s.test!.difficulty = 1;
  s = finish(reveal(s));
  assert.equal(s.player.resources, 13);
  s = ready([mystic]);
  const a = equip(s, "01060");
  const x = give(s, "03235");
  s = begin(s, "investigate");
  s.test!.skill = "willpower";
  const before = commitValue(s, x.id);
  s = step(s, { type: "commit", id: x.id });
  s = settle(choose(s, "2"));
  assert.equal(s.player.assets[0].uses, a.uses - 2);
  assert.equal(commitValue(s, x.id), before + 4);
});
test("Cheap Shot adds agility and evades on the required margin", () => {
  let s = ready([rogue]);
  enemy(s, "01116");
  s = play(s, "03194");
  s.test!.bonus = 9;
  s = finish(reveal(s));
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.enemies[0].exhausted, true);
});
test("Sneak Attack (2) only needs the enemy not to be engaged with the caster", () => {
  let s = ready([rogue]);
  enemy(s, "01116", { engaged: false, engagedWith: undefined });
  s = play(s, CG.sneak);
  assert.equal(s.enemies[0].damage, 2);
});
test("Storm of Spirits deals two to each enemy and one damage to each investigator on a symbol", () => {
  let s = ready([mystic, rogue], ["skull"]);
  const en = enemy(s, "01116");
  enemy(s, "01116");
  s = play(s, CG.storm);
  s = choose(s, en.id);
  s.test!.bonus = 6;
  s = finish(reveal(s));
  assert.deepEqual(
    s.enemies.map((e) => e.damage),
    [2, 2],
  );
  assert.deepEqual(
    party(s).map((p) => p.damage),
    [1, 1],
  );
});
test("Quantum Flux shuffles the discard, draws one, and removes itself", () => {
  let s = ready([mystic]);
  s.player.discard.push({ code: "01087", id: "light" });
  s = play(s, CG.flux);
  assert.equal(s.player.deck.length, 8);
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.discard.length, 0);
  assert.equal(s.player.removed?.[0].code, CG.flux);
});
test("Derringer offers at most one extra action per turn", () => {
  let s = ready([rogue]);
  const en = enemy(s, "01116");
  const a = equip(s, CG.derringer);
  s = begin(s, "fight", a.id, en.id);
  s.test!.bonus = 9;
  s = finish(reveal(s));
  assert.equal(s.player.actions, 3);
  assert.equal(s.enemies[0].damage, 2);
  s = begin(s, "fight", a.id, en.id);
  s.test!.bonus = 9;
  s = finish(reveal(s));
  assert.equal(s.player.actions, 2);
});
test("Lupara deals three on its entry turn and has a two-ammo magazine", () => {
  let s = play(ready([rogue]), CG.lupara);
  const en = enemy(s, "01116");
  const a = s.player.assets[0];
  s = begin(s, "fight", a.id, en.id);
  s.test!.bonus = 9;
  s = finish(reveal(s));
  assert.equal(s.enemies[0].damage, 3);
  assert.equal(s.player.assets[0].uses, 1);
});
test("Astral Travel reaches a revealed location and forces an Item discard or damage on a symbol", () => {
  for (const item of [true, false]) {
    let s = ready([mystic], ["skull"]);
    if (item) equip(s, "01087");
    const destination = s.locations.find((l) => l.code !== s.player.location)!;
    destination.active = true;
    destination.revealed = true;
    s = play(s, "03034");
    s = settle(choose(s, destination.code));
    assert.equal(s.player.location, destination.code);
    assert.equal(s.player.assets.length, 0);
    assert.equal(s.player.damage, item ? 0 : 1);
  }
});
test("Knuckleduster causes retaliation on a failed attack even against an ordinary ghoul", () => {
  let s = ready([rogue], ["auto_fail"]);
  const en = enemy(s, "01160");
  const a = equip(s, "03110");
  s = begin(s, "fight", a.id, en.id);
  s = finish(reveal(s));
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
});
test("Spirit Athame exhausts to fight with two bonus combat", () => {
  let s = ready([mystic]);
  const en = enemy(s, "01116");
  const a = equip(s, CG.athame);
  s = begin(s, "fight", a.id, en.id);
  assert.equal(testValue(s), stats(s, "combat") + 2);
  assert.ok(s.player.assets[0].exhausted);
  s = finish(reveal(s));
  assert.equal(s.enemies[0].damage, 1);
});
test("Sophie grants two points on a live skill test in exchange for direct damage", () => {
  let s = ready(["03001"]);
  equip(s, "03009");
  s = skipPauses(reduceGame(s, { type: "act", kind: "investigate" }));
  const boost = fastOptions(s).find((x) => x.label.includes("Sophie"));
  assert.ok(boost);
  s = step(s, { type: "fast", id: boost.id });
  s = settle(s);
  assert.equal(s.player.damage, 1);
  assert.equal(testValue(s), stats(s, "intellect") + 2);
});
