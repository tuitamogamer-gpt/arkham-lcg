import assert from "node:assert/strict";
import test from "node:test";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { upgradeChoices, buy } from "../src/game/progression";
import {
  canPlay,
  party,
  skillBoost,
  fastOptions,
  reduceGame as raw,
} from "../src/game/engine";
import { validSave } from "../src/game/storage";
import { reduceGame as step } from "./helpers";
import {
  ready,
  equip,
  give,
  enemy,
  begin,
  choose,
  inPlay,
  resolve,
  settle,
  play,
  reveal,
  finish,
} from "./upgradeFixtures";

const JAC = "60401";
const fresh = (bag = ["0"]) => {
  const s = ready([JAC], bag);
  s.player.flags.jacqueline = true;
  return s;
};
test("Jacqueline has all thirteen pack upgrades and the two-step spell costs only the difference", () => {
  const starter = STARTER_DECKS[JAC];
  assert.deepEqual(
    upgradeChoices(JAC, starter, 20).map((x) => x.code),
    Array.from({ length: 13 }, (_, i) => String(60420 + i)),
  );
  let entry = buy({ deck: starter, xp: 5 }, JAC, "60425");
  assert.equal(entry.xp, 2);
  entry = buy(entry, JAC, "60430");
  assert.equal(entry.xp, 0);
  assert.ok(!entry.deck.includes("60425"));
  assert.ok(entry.deck.includes("60430"));
  assert.equal(entry.deck.filter((c) => c === "60407").length, 1);
});

for (const [attack, clue, evade, bonus, amount] of [
  ["60425", "60426", "60427", 2, 1],
  ["60430", "60431", "60432", 3, 2],
] as const) {
  test(`Azure Flame (${card(attack).xp}) spends a charge and handles both damage amounts`, () => {
    let s = fresh();
    const a = equip(s, attack);
    const foe = enemy(s, C(114));
    s = begin(s, "fight", a.id, foe.id);
    assert.equal(s.test!.skill, "willpower");
    assert.equal(s.test!.bonus, bonus);
    assert.equal(inPlay(s, attack)?.uses, 3);
    s = finish(settle(reveal(s)));
    assert.equal(s.player.damage, amount);
    assert.equal(s.enemies.find((x) => x.id === foe.id)?.damage, 1 + amount);
  });
  test(`Clairvoyance (${card(clue).xp}) rewards clues and risks horror`, () => {
    let s = fresh();
    s = begin(s, "investigate", equip(s, clue).id);
    assert.equal(s.test!.skill, "willpower");
    assert.equal(s.test!.bonus, bonus);
    assert.equal(inPlay(s, clue)?.uses, 2);
    s = finish(settle(reveal(s)));
    assert.equal(s.player.horror, amount);
    assert.equal(s.player.clues, 1 + amount);
  });
  test(`Ineffable Truth (${card(evade).xp}) uses willpower, damages its target and spends only available resources`, () => {
    let s = fresh();
    const foe = enemy(s);
    s = begin(s, "evade", equip(s, evade).id, foe.id);
    assert.equal(s.test!.skill, "willpower");
    assert.equal(s.test!.bonus, bonus);
    assert.equal(inPlay(s, evade)?.uses, 2);
    s = finish(settle(reveal(s)));
    assert.equal(s.player.resources, 10 - amount);
    assert.equal(s.enemies[0]?.damage, amount);
    assert.equal(s.enemies[0]?.engaged, false);
  });
}

test("Eldritch Inspiration cancels the horror, leaves the discovery and survives an intervening save", () => {
  let s = fresh();
  give(s, "60420");
  s = reveal(begin(s, "investigate", equip(s, "60431").id));
  assert.equal(s.decision?.title, "Eldritch Inspiration");
  assert.ok(validSave(s));
  s = choose(JSON.parse(JSON.stringify(s)), "cancel");
  s = finish(s);
  assert.equal(s.player.horror, 0);
  assert.equal(s.player.clues, 3);
  assert.ok(s.player.discard.some((c) => c.code === "60420"));
});
test("Eldritch Inspiration can repeat Recharge without drawing another token or replaying the event", () => {
  let s = fresh(["skull"]);
  const target = equip(s, "60425", { uses: 0 });
  give(s, "60420");
  s = choose(play(s, "60429"), target.id);
  assert.equal(s.decision?.title, "Eldritch Inspiration");
  const seed = s.seed;
  s = choose(s, "repeat");
  assert.equal(inPlay(s, "60425")!.uses, 2);
  assert.equal(s.seed, seed);
  assert.equal(s.player.discard.length, 2);
});
test("Grotesque Statue drops its last charge, removes itself and ignores the autofail at a cost to Nihilism", () => {
  let s = fresh(["auto_fail", "0"]);
  s.player.threats = ["60404"];
  const a = equip(s, "60421", { uses: 1 });
  s = reveal(begin(s, "investigate"));
  s = choose(s, a.id);
  assert.ok(!inPlay(s, "60421"));
  assert.ok(s.player.discard.some((c) => c.id === a.id));
  assert.ok(validSave(s));
  const ignore = s.decision!.choices.find((x) =>
    x.label.endsWith("ignore auto fail"),
  )!;
  s = settle(choose(structuredClone(s), ignore.id));
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
});
test("Grotesque Statue and Jacqueline share a draw without replacement", () => {
  let s = ready([JAC], ["0", "-1", "-2", "-3"]);
  const a = equip(s, "60421");
  s = choose(reveal(begin(s, "investigate")), a.id);
  s = choose(s, "use");
  assert.equal(s.decision!.choices.length, 6);
  s = choose(s, s.decision!.choices[0].id);
  s = choose(s, s.decision!.choices[0].id);
  assert.deepEqual([...s.test!.drawn!].sort(), [...s.bag].sort());
  assert.equal(s.test!.tokens.length, 1);
  assert.ok(s.player.flags.jacqueline);
  assert.equal(inPlay(s, "60421")!.uses, 2);
});
test("Dark Future prevents ignoring a symbol on Grotesque Statue", () => {
  let s = fresh(["0", "auto_fail"]);
  s.player.threats = ["60403"];
  const a = equip(s, "60421");
  s = choose(reveal(begin(s, "investigate")), a.id);
  assert.equal(s.decision?.choices.length, 1);
  s = settle(s);
  assert.deepEqual(s.test?.tokens, ["auto_fail"]);
});
test("Grotesque Statue can be spent on Recharge outside a test", () => {
  let s = fresh(["skull", "-1"]);
  const a = equip(s, "60421");
  const target = equip(s, "60426");
  s = choose(play(s, "60429"), target.id);
  s = choose(s, a.id);
  s = choose(
    s,
    s.decision!.choices.find((x) => x.label.endsWith("ignore skull"))!.id,
  );
  assert.equal(inPlay(s, "60426")!.uses, 7);
  assert.equal(inPlay(s, "60421")!.uses, 2);
});
test("Robes of Endless Night (2) reduce a Spell and protect against attacks until exhausted", () => {
  let s = fresh();
  enemy(s);
  equip(s, "60422");
  s = play(s, "60425");
  assert.ok(inPlay(s, "60425"));
  assert.equal(s.player.resources, 8);
  assert.ok(inPlay(s, "60422")!.exhausted);
  assert.equal(s.player.damage, 0);
  s = settle(play(s, "60426"));
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.resources, 4);
});
test("Hypnotic Gaze (2) uses the Robes on a reactive Spell and lets its player choose horror", () => {
  let s = fresh(["skull"]);
  equip(s, "60422");
  s.player.resources = 1;
  give(s, "60423");
  const foe = enemy(s, C(121));
  s = resolve(s, { kind: "attack", id: foe.id, source: "enemy" });
  s = choose(s, `gaze:${JAC}:2`);
  assert.equal(s.decision?.title, "Hypnotic Gaze");
  s = settle(choose(s, "horror"));
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.damage, 0);
  assert.equal(s.enemies[0].damage, 0);
  assert.ok(inPlay(s, "60422")!.exhausted);
});
test("Guts (2) rewards the assistant once or twice according to the actual margin", () => {
  for (const margin of [1, 2]) {
    let s = ready([C(1), JAC], ["0"]);
    const p = s.companions[0];
    p.flags.jacqueline = true;
    const skill = give(s, "60424", p);
    s = begin(s, "investigate");
    s.test!.skill = "willpower";
    s.test!.difficulty =
      card(C(1)).skill_willpower! + card("60424").skill_willpower! - margin;
    s = step(s, { type: "commit", id: skill.id });
    s = reveal(s);
    assert.equal(s.test!.margin, margin);
    s = finish(s);
    assert.equal(party(s).find((x) => x.code === JAC)!.hand.length, margin);
    assert.equal(s.player.hand.length, 0);
  }
});
test("Arcane Studies offers both payments, works at zero resources and rejects stale card payments", () => {
  let s = fresh();
  const a = equip(s, "60428");
  s = begin(s, "investigate");
  assert.deepEqual(skillBoost(s, a, true), { cost: 1, bonus: 1 });
  assert.deepEqual(skillBoost(s, a), { cost: 1, bonus: 1 });
  s = step(s, { type: "boost", id: a.id });
  assert.equal(s.player.resources, 9);
  s.player.resources = 0;
  const use = { type: "boost" as const, id: a.id, fromAsset: true };
  s = step(step(s, use), use);
  assert.equal(s.test?.bonus, 3);
  assert.equal(inPlay(s, a.code)!.uses, 0);
  assert.equal(skillBoost(s, a, true), undefined);
  assert.equal(step(s, use), s);
  assert.equal(s.player.resources, 0);
});
test("Arcane Studies can pay in a fast window, then replenishes at the start of a round", () => {
  let s = fresh();
  const a = equip(s, "60428");
  s.player.resources = 0;
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const use = fastOptions(s).find(
    (o) => o.action.type === "boost" && o.action.fromAsset,
  )!;
  assert.ok(use);
  s = step(s, { type: "fast", id: use.id });
  assert.equal(inPlay(s, a.code)!.uses, 1);
  assert.equal(s.test?.bonus, 1);
  s = finish(reveal(s));
  s = resolve(s, { kind: "newRound" });
  assert.equal(inPlay(s, a.code)!.uses, 2);
});
test("Recharge needs an eligible asset and reaches a teammate at this location", () => {
  let s = ready([JAC, C(10)], ["-1"]);
  const c = give(s, "60429");
  assert.ok(canPlay(s, c.id));
  equip(s, "60406"); // Mirrors use secrets, which exclude a second use type.
  const p = s.companions[0];
  const a = equip(s, "60407", { uses: 0 }, p);
  p.location = C(117);
  assert.ok(canPlay(s, c.id));
  p.location = s.player.location;
  assert.equal(canPlay(s, c.id), null);
  s = step(s, { type: "play", id: c.id });
  s = choose(s, a.id);
  assert.equal(party(s).find((x) => x.code === p.code)!.assets[0].uses, 4);
});
