import assert from "node:assert/strict";
import test from "node:test";
import {
  amuletEvent,
  canAct,
  canCommit,
  canPlay,
  fastOptions,
  reduceGame as raw,
  skillBoost,
  successChance,
  tokenModifier,
} from "../src/game/engine";
import { SURVIVOR as W } from "../src/game/originalSurvivor";
import { card, code as C } from "../src/game/data";
import { decodeSave, validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
import { reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  inPlay,
  play,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";

const fixture = (tokens = ["0"], team = [W.wendy]) => ready(team, tokens);
function discard(s: GameState, code: string, p = s.player) {
  const c = { id: "discard-" + s.nextId++, code };
  p.discard.push(c);
  return c;
}
const reaction = (s: GameState, id = "play") => choose(s, id);
const commit = (s: GameState, id: string) =>
  reduceGame(s, { type: "commit", id });
const again = (s: GameState) => decodeSave(JSON.parse(JSON.stringify(s)))!;
const continueToWindow = (s: GameState) => {
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  return s;
};
const attack = (s: GameState, id: string) =>
  resolve(s, { kind: "attack", id, source: "opportunity" });
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;

test("Wendy can replace auto-fail once per test and only pays with uncommitted non-weakness cards", () => {
  let s = fixture(["auto_fail", "+1"]);
  s.seed = 1;
  const jacket = give(s, W.coat);
  const spare = give(s, W.bat);
  give(s, C(6));
  const skill = give(s, "01093");
  s = commit(begin(s, "investigate"), skill.id);
  s = reveal(s);
  assert.equal(s.decision?.title, "Wendy Adams");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["keep", jacket.id, spare.id],
  );
  assert.ok(validSave(s));
  const keep = choose(s, "keep");
  assert.equal(keep.test?.success, false);
  assert.equal(keep.player.hand.length, 3);
  s = choose(again(s), jacket.id);
  assert.deepEqual(s.test?.tokens, ["+1"]);
  assert.equal(s.test?.success, true);
  assert.equal(s.decision, null);
  assert.deepEqual(
    s.player.discard.map((c) => c.id),
    [jacket.id],
  );
  s = finish(s);
  assert.ok(s.player.discard.some((c) => c.id === skill.id));
  s = reveal(begin(s, "investigate"));
  assert.equal(s.decision?.title, "Wendy Adams");
});
test("Wendy can keep a tablet and replace a later token, or cancel a tablet before its redraw", () => {
  let s = fixture(["tablet", "auto_fail", "0"]);
  s.seed = 1;
  const c = give(s, W.coat);
  give(s, W.bat);
  s = reveal(begin(s, "investigate"));
  assert.match(s.decision!.description, /tablet/);
  const kept = choose(s, "keep");
  assert.match(kept.decision!.description, /auto fail/);
  const replaced = choose(kept, c.id);
  assert.equal(replaced.test?.tokens[0], "tablet");
  assert.equal(replaced.test?.tokens.length, 2);
  assert.equal(replaced.player.hand.length, 1);
  const cancelled = choose(s, c.id);
  assert.deepEqual(cancelled.test?.tokens, ["auto_fail"]);
  assert.equal(cancelled.player.hand.length, 1);
});
test("A replacement can reveal the same token and does not repeat Wendy's reaction", () => {
  let s = fixture(["-2"]);
  const a = give(s, W.coat);
  give(s, W.cat);
  s = choose(reveal(begin(s, "investigate")), a.id);
  assert.deepEqual(s.test?.tokens, ["-2"]);
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.decision, null);
  assert.deepEqual(s.bag, ["-2"]);
});
test("Stubborn Detective and a hand with no eligible costs shut off Wendy’s response", () => {
  let s = fixture(["elder_sign"]);
  give(s, C(6));
  equip(s, W.amulet);
  assert.equal(reveal(begin(s, "investigate")).decision, null);
  give(s, W.coat);
  enemy(s, "01103", { owner: W.wendy });
  assert.equal(successChance(s, 0, 7), 0);
  s = reveal(begin(s, "evade", undefined, s.enemies[0].id));
  assert.equal(s.decision, null);
  assert.ok(!s.test?.autoSuccess);
});
test("Wendy's elder sign is +0 or automatic success with her Amulet, including displayed odds", () => {
  let s = fixture(["elder_sign"]);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
  assert.equal(successChance(s, 1, 6), 0);
  equip(s, W.amulet);
  assert.equal(successChance(s, 1, 6), 1);
  s = begin(s, "investigate");
  s.test!.difficulty = 10;
  s = reveal(s);
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.autoSuccess, true);
  assert.equal(s.test?.difficulty, 0);
  assert.equal(s.test?.margin, 3);
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
});
test("Scrying Mirror offers Wendy the early token before commitment, once only", () => {
  let s = fixture(["auto_fail", "0"], [W.wendy, "60401"]);
  s.seed = 1;
  equip(s, "60406", { uses: 2 }, s.companions[0]);
  const c = give(s, W.coat);
  give(s, W.cat);
  s = continueToWindow(raw(s, { type: "act", kind: "investigate" }));
  const option = fastOptions(s).find((o) =>
    o.label.includes("Scrying Mirror"),
  )!;
  s = reduceGame(s, { type: "fast", id: option.id });
  assert.equal(s.decision?.title, "Wendy Adams");
  s = choose(again(s), c.id);
  assert.equal(s.test?.stage, "commit");
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.ok(s.test?.early);
  s = reveal(s);
  assert.equal(s.decision, null);
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.equal(s.player.code, W.wendy);
});
test("Wendy can cancel the sealed Premonition token and it returns to the bag exactly once", () => {
  let s = fixture(["0"]);
  s.seed = 1;
  const cost = give(s, W.coat);
  equip(s, C(64), { sealed: "auto_fail" });
  s = choose(reveal(begin(s, "investigate")), cost.id);
  assert.deepEqual(s.bag, ["0", "auto_fail"]);
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.equal(s.player.assets.length, 0);
});
test("Wendy can replace the Rope Trap ability token independently of a skill test", () => {
  let s = fixture(["skull", "0"]);
  s.seed = 1;
  const cost = give(s, W.coat);
  const en = enemy(s, "01161");
  here(s).attached = [
    { id: "trap", code: "60578", owner: W.wendy, exhausted: false },
  ];
  s = resolve(s, { kind: "ropeUse", id: "trap", target: en.id });
  assert.equal(s.decision?.title, "Wendy Adams");
  s = choose(s, cost.id);
  assert.equal(here(s).attached?.[0].exhausted, true);
  assert.equal(s.enemies[0].damage, 1);
});
test("Amulet exposes only the topmost event, even below a discarded asset, without offering commitments", () => {
  let s = fixture();
  equip(s, W.amulet);
  const older = discard(s, W.distraction);
  const latest = discard(s, "01088");
  discard(s, W.cat);
  assert.equal(amuletEvent(s.player)?.id, latest.id);
  assert.ok(canPlay(s, older.id));
  assert.equal(canPlay(s, latest.id), null);
  assert.ok(!canCommit(begin(s, "investigate"), latest.id));
  s = reduceGame(s, { type: "play", id: latest.id });
  assert.equal(s.player.resources, 13);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.deck.at(-1)?.id, latest.id);
  assert.equal(s.player.discard.length, 2);
  assert.equal(amuletEvent(s.player)?.id, older.id);
  assert.equal(s.limbo?.length, 0);
  assert.ok(validSave(s));
});
test("Playing an event from hand bottoms it, while discarding or committing an event leaves it in discard", () => {
  let s = fixture();
  equip(s, W.amulet);
  s = play(s, "01088");
  assert.equal(s.player.deck.at(-1)?.code, "01088");
  const icon = give(s, W.distraction);
  s = commit(begin(s, "investigate"), icon.id);
  s = finish(reveal(s));
  assert.equal(amuletEvent(s.player)?.id, icon.id);
  const another = give(s, "01050");
  s = resolve(s, { kind: "discard", id: another.id });
  assert.equal(amuletEvent(s.player)?.id, another.id);
});
test("A discarded reaction can be played through the Amulet and normal restrictions still apply", () => {
  let s = fixture(["-2"]);
  equip(s, W.amulet);
  const c = discard(s, W.lucky);
  assert.match(canPlay(s, c.id)!, /reaction/);
  const blocked = structuredClone(s);
  blocked.player.threats.push("01165");
  const muted = reveal(begin(blocked, "investigate"));
  assert.equal(muted.decision, null);
  s = reveal(begin(s, "investigate"));
  assert.equal(s.decision?.title, "Lucky!");
  s = reaction(s);
  assert.equal(s.test?.success, true);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.deck.at(-1)?.id, c.id);
  assert.equal(amuletEvent(s.player), undefined);
});
test("A fast event from discard is visible during a real window and leaves no extra card in hand", () => {
  let s = fixture();
  equip(s, W.amulet);
  const c = discard(s, W.survive);
  s = continueToWindow(raw(s, { type: "openWindow" }));
  const use = fastOptions(s).find(
    (q) => q.action.type === "play" && q.action.id === c.id,
  );
  assert.ok(use);
  s = reduceGame(s, { type: "fast", id: use.id });
  assert.equal(s.player.flags.surviveTurn, true);
  assert.equal(s.player.deck.at(-1)?.id, c.id);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.actions, 3);
});
test("Wendy's Amulet applies when a previously attached event is discarded from play", () => {
  let s = fixture(["skull"]);
  equip(s, W.amulet);
  const trap = discard(s, "60578");
  s = reduceGame(s, { type: "play", id: trap.id });
  assert.equal(here(s).attached?.[0].id, trap.id);
  assert.equal(s.limbo?.length || 0, 0);
  assert.ok(validSave(s));
  const en = enemy(s, "01161");
  s = resolve(s, { kind: "ropeUse", id: trap.id, target: en.id });
  assert.ok(!here(s).attached?.length);
  assert.equal(s.player.deck.at(-1)?.id, trap.id);
  assert.equal(s.player.discard.length, 0);
});
test("Abandoned and Alone deals direct horror and does not exile the cards it removes", () => {
  let s = fixture();
  equip(s, W.aquinnah);
  discard(s, W.bat);
  discard(s, "01088");
  s.player.deck[0].code = W.abandoned;
  s = begin(s, "draw");
  assert.equal(s.player.horror, 2);
  assert.equal(s.player.assets[0].horror, 0);
  assert.deepEqual(
    s.player.removed?.map((c) => c.code),
    [W.bat, "01088"],
  );
  assert.deepEqual(
    s.player.discard.map((c) => c.code),
    [W.abandoned],
  );
  assert.ok(!s.player.exiled?.length);
  assert.ok(validSave(s));
  assert.deepEqual(again(s).player.removed, s.player.removed);
  const broken = structuredClone(s);
  broken.player.hand.push(broken.player.removed![0]);
  assert.equal(validSave(broken), false);
});
test("Leather Coat costs zero, soaks two damage and is discarded once defeated", () => {
  let s = play(fixture(), W.coat);
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.actions, 2);
  const coat = inPlay(s, W.coat)!;
  s = resolve(s, { kind: "damage", damage: 2 });
  s = choose(choose(s, coat.id), coat.id);
  assert.equal(s.player.damage, 0);
  assert.equal(inPlay(s, W.coat), undefined);
  assert.ok(s.player.discard.some((c) => c.id === coat.id));
});
test("Scavenging needs a margin of two, an unexhausted copy and a discarded Item", () => {
  const base = fixture();
  equip(base, W.scavenging);
  const item = discard(base, W.bat);
  discard(base, "01088");
  assert.equal(
    finish(reveal(begin(base, "investigate"))).player.hand.length,
    0,
  );
  base.bag = ["+1"];
  let s = reduceGame(reveal(begin(base, "investigate")), { type: "resolve" });
  assert.equal(s.decision?.title, "Scavenging");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [item.id, "skip"],
  );
  s = choose(s, item.id);
  assert.equal(inPlay(s, W.scavenging)?.exhausted, true);
  assert.equal(s.player.hand[0].id, item.id);
  assert.deepEqual(
    s.player.discard.map((c) => c.code),
    ["01088"],
  );
});
for (const token of ["0", "skull", "auto_fail"])
  test(
    "Baseball Bat fights for +2 and +1 damage, then handles " + token,
    () => {
      let s = fixture([token]);
      const bat = equip(s, W.bat);
      const foe = enemy(s, "01161");
      s = begin(s, "fight", bat.id, foe.id);
      assert.equal(s.test?.bonus, 2);
      s = reveal(s);
      const won = s.test?.success;
      assert.ok(inPlay(s, W.bat));
      s = finish(s);
      assert.equal(s.enemies[0].damage, won ? 2 : 0);
      assert.equal(!!inPlay(s, W.bat), token === "0");
    },
  );
test("Canceling a skull with Wendy prevents Baseball Bat from breaking", () => {
  let s = fixture(["skull", "0"]);
  s.seed = 1;
  const bat = equip(s, W.bat);
  const foe = enemy(s, "01161");
  const cost = give(s, W.coat);
  s = finish(choose(reveal(begin(s, "fight", bat.id, foe.id)), cost.id));
  assert.ok(inPlay(s, W.bat));
  assert.equal(s.enemies[0].damage, 2);
});
test("Rabbit's Foot gives one optional draw after failure and exhausts", () => {
  let s = fixture(["auto_fail"]);
  equip(s, W.rabbit);
  s = reduceGame(reveal(begin(s, "investigate")), { type: "resolve" });
  assert.equal(s.decision?.title, "Rabbit’s Foot");
  s = settle(s);
  assert.equal(s.player.hand.length, 1);
  assert.ok(inPlay(s, W.rabbit)?.exhausted);
});
test("Stray Cat is Fast, can evade a teammate's enemy, cannot target Elite, immune or distant enemies", () => {
  let s = fixture(["0"], [W.wendy, C(4)]);
  equip(s, W.cat);
  const foe = enemy(s, "01161", { engagedWith: C(4) });
  const elite = enemy(s, "01116");
  const immune = enemy(s, "60553");
  const other = enemy(s, "01169", { location: C(116), engaged: false });
  for (const en of [elite, immune, other])
    assert.ok(canAct(s, "strayCat", en.id));
  const window = continueToWindow(raw(s, { type: "openWindow" }));
  assert.ok(fastOptions(window).some((o) => o.label.includes("Stray Cat")));
  s = begin(s, "strayCat", undefined, foe.id);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.damage, 0);
  assert.equal(inPlay(s, W.cat), undefined);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(s.enemies[0].engaged, false);
  assert.ok(canAct(s, "strayCat", foe.id));
});
test("Dig Deep buys willpower or agility but no intellect bonus", () => {
  let s = fixture();
  const dig = equip(s, W.dig);
  s = begin(s, "investigate");
  assert.equal(skillBoost(s, dig), undefined);
  for (const skill of ["willpower", "agility"] as const) {
    s.test!.skill = skill;
    assert.deepEqual(skillBoost(s, dig), { cost: 1, bonus: 1 });
    s = reduceGame(s, { type: "boost", id: dig.id });
  }
  assert.equal(s.test?.bonus, 2);
  assert.equal(s.player.resources, 8);
});
test("Cunning Distraction evades all enemies here, including Elites, without provoking attacks", () => {
  let s = fixture();
  const c = give(s, W.distraction);
  assert.ok(canPlay(s, c.id));
  enemy(s, "01161");
  enemy(s, "01116");
  enemy(s, "01169", { engaged: false, engagedWith: undefined });
  enemy(s, "01172", {
    engaged: false,
    engagedWith: undefined,
    location: C(116),
  });
  s = reduceGame(s, { type: "play", id: c.id });
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 5);
  assert.equal(s.player.damage, 0);
  assert.deepEqual(
    s.enemies.map((e) => e.exhausted),
    [true, true, true, false],
  );
  assert.ok(s.enemies.every((e) => !e.engaged));
});
test("Look what I found! reacts to an investigation failed by two and discovers up to two clues", () => {
  let s = fixture(["-3"]);
  give(s, W.found);
  s = choose(reveal(begin(s, "investigate")), "keep");
  s = reduceGame(s, { type: "resolve" });
  assert.equal(s.decision?.title, "Look what I found!");
  s = reaction(s);
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.resources, 8);
  assert.equal(here(s).clues, 4);
});
for (const lucky of [W.lucky, W.lucky2])
  test(
    "Lucky! (" +
      card(lucky).xp +
      ") adds 2 before failure and draws on level two only",
    () => {
      let s = fixture(["-3"]);
      give(s, lucky);
      s = choose(reveal(begin(s, "investigate")), "keep");
      assert.equal(s.decision?.title, "Lucky!");
      s = reaction(s);
      assert.equal(s.test?.success, true);
      assert.equal(s.test?.margin, 0);
      assert.equal(s.player.resources, 9);
      assert.equal(s.player.hand.length, lucky === W.lucky ? 0 : 1);
      assert.equal(s.player.discard[0].code, lucky);
    },
  );
test("Lucky! can spend its draw on an auto-fail without making the test pass", () => {
  let s = fixture(["auto_fail"]);
  give(s, W.lucky2);
  s = reaction(choose(reveal(begin(s, "investigate")), "keep"));
  assert.equal(s.test?.success, false);
  assert.equal(s.player.hand.length, 1);
});
test("Survival Instinct lets the evader disengage and move into an unrevealed connecting location", () => {
  let s = fixture();
  s.locations.find((l) => l.code === C(117))!.active = true;
  const first = enemy(s, "01161");
  enemy(s, "01169");
  const skill = give(s, W.instinct);
  s = commit(begin(s, "evade", undefined, first.id), skill.id);
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Survival Instinct");
  const move = s.decision!.choices.find((q) => q.id.startsWith("leave:"));
  assert.ok(move);
  s = choose(s, move.id);
  assert.equal(s.player.location, move.id.slice(6));
  assert.equal(here(s).revealed, true);
  assert.equal(s.player.actions, 2);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(s.enemies[1].exhausted, false);
  assert.equal(s.enemies[1].engaged, false);
});
test("Aquinnah exhausts, takes one horror and redirects only damage to another enemy", () => {
  let s = fixture();
  equip(s, W.aquinnah);
  const attacker = enemy(s, "01161");
  const target = enemy(s, "01172");
  s = attack(s, attacker.id);
  assert.equal(s.decision?.title, "Aquinnah");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [target.id, "skip"],
  );
  s = settle(choose(s, target.id));
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 1);
  assert.equal(s.enemies[1].damage, 1);
  assert.equal(inPlay(s, W.aquinnah)?.horror, 1);
  assert.equal(inPlay(s, W.aquinnah)?.exhausted, true);
});
test("Aquinnah may pay her last sanity to redirect and cannot redirect to the attacker", () => {
  let s = fixture();
  equip(s, W.aquinnah, { horror: 3 });
  const attacker = enemy(s, "01161");
  assert.notEqual(attack(s, attacker.id).decision?.title, "Aquinnah");
  const target = enemy(s, "01172");
  s = settle(choose(attack(s, attacker.id), target.id));
  assert.equal(inPlay(s, W.aquinnah), undefined);
  assert.equal(s.enemies[1].damage, 1);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 1);
});
test("Close Call can respond from a teammate at the location and shuffles the enemy into the encounter deck", () => {
  let s = fixture(["0"], [C(4), W.wendy]);
  const p = s.companions[0];
  const foe = enemy(s, "01161");
  equip(s, W.amulet, {}, p);
  discard(s, W.close, p);
  const count = s.encounterDeck.length;
  s = resolve(s, { kind: "testEvade", id: foe.id });
  assert.equal(s.decision?.title, "Close Call");
  s = reaction(s);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.encounterDeck.length, count + 1);
  assert.ok(s.encounterDeck.includes(foe.code));
  assert.ok(!s.encounterDiscard.includes(foe.code));
  const owner = [s.player, ...s.companions].find((x) => x.code === W.wendy)!;
  assert.equal(owner.resources, 8);
  assert.equal(owner.deck.at(-1)?.code, W.close);
});
test("Close Call cannot remove an Elite, a weakness or a Cultist already taken by a forced effect", () => {
  for (const code of ["01116", "01103", "01141"]) {
    let s = fixture();
    const foe = enemy(s, code);
    give(s, W.close);
    s = resolve(s, { kind: "testEvade", id: foe.id });
    assert.equal(s.decision, null);
    assert.equal(s.player.resources, 10);
    if (code === "01141") assert.ok(s.victory.includes(code));
  }
});
test("Will to Survive (3) applies throughout the turn, skips tokens and leaves Premonition sealed", () => {
  let s = fixture(["auto_fail"]);
  equip(s, C(64), { sealed: "auto_fail" });
  s = play(s, W.survive);
  assert.equal(s.player.resources, 6);
  assert.equal(s.player.actions, 3);
  for (let i = 0; i < 2; i++) {
    s = begin(s, "investigate");
    assert.equal(successChance(s, 3, 2), 1);
    s = reveal(s);
    assert.deepEqual(s.test?.tokens, []);
    assert.equal(s.test?.success, true);
    s = finish(s);
  }
  assert.equal(inPlay(s, C(64))?.sealed, "auto_fail");
  s = reduceGame(s, { type: "endTurn" });
  assert.ok(!s.player.flags.surviveTurn);
});
