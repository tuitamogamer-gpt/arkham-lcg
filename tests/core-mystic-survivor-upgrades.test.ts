import assert from "node:assert/strict";
import test from "node:test";
import {
  card,
  code as C,
  CORE_INVESTIGATORS,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import {
  randomWeaknessDecks,
  validCampaignDeck,
  upgradeChoices,
  buy,
  removable,
} from "../src/game/progression";
import { party, testValue } from "../src/game/engine";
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

test("Core purchases stay in the printed classes and levels, with both Neutral Permanents", () => {
  const expected = [
    [26, 27, 28, 29, 82, 83, 84],
    [26, 27, 40, 41, 42, 43],
    [40, 41, 54, 55, 56, 57],
    [54, 55, 68, 69, 70, 71],
    [68, 69, 82, 83, 84, 85],
  ];
  const all = new Set<string>();
  for (const [i, investigator] of CORE_INVESTIGATORS.entries()) {
    const starter = STARTER_DECKS[investigator];
    const choices = upgradeChoices(investigator, starter, 10);
    assert.deepEqual(
      choices.map((x) => x.code),
      [...expected[i], 95, 96].map(C),
    );
    for (const choice of choices) {
      all.add(choice.code);
      const bought = buy(
        { deck: starter, xp: 10 },
        investigator,
        choice.code,
        removable(starter)[0],
      );
      assert.equal(bought.xp, 10 - choice.cost);
      assert.ok(validCampaignDeck(investigator, bought.deck));
      assert.equal(
        UPGRADE_CARDS[investigator].filter((x) => x === choice.code).length,
        card(choice.code).quantity,
      );
    }
  }
  assert.equal(all.size, 22);
});
test("An optional random draw respects physical copies and cannot replace a signature", () => {
  const ids = [C(1), C(4), C(7), "60101"];
  const decks = randomWeaknessDecks(ids, () => 0);
  assert.deepEqual(Object.keys(decks), ids.slice(0, 3));
  assert.equal(decks[C(1)].at(-1), C(97));
  assert.equal(decks[C(4)].at(-1), C(97));
  assert.equal(decks[C(7)].at(-1), C(98));
  assert.equal(STARTER_DECKS[C(1)].at(-1), C(104));
  assert.ok(validCampaignDeck(C(1), decks[C(1)]));
  assert.ok(
    !validCampaignDeck(
      C(1),
      decks[C(1)].map((c) => (c === C(2) ? C(99) : c)),
    ),
  );
  assert.ok(
    !validCampaignDeck(
      "60101",
      STARTER_DECKS["60101"].map((c) => (c === "60104" ? C(99) : c)),
    ),
  );
});
for (const token of ["skull", "0"]) {
  test(`Mask of Silenus spends a charge and penalizes only the resolved symbol · ${token}`, () => {
    let s = ready([C(10)], ["skull", "0"]);
    const a = equip(s, C(68), { uses: 1 });
    s = choose(reveal(begin(s, "investigate")), a.id);
    s = choose(
      s,
      s.decision!.choices.find((x) => x.label.startsWith("Resolve " + token))!
        .id,
    );
    assert.deepEqual(s.test!.tokens, [token]);
    assert.equal(inPlay(s, a.code)?.uses, 0);
    assert.equal(s.player.horror, token === "skull" ? 1 : 0);
  });
}
for (const margin of [1, 2]) {
  test(`Fearless (2) heals its owner on an assisted success by ${margin}`, () => {
    let s = ready([C(1), C(10)]);
    s.companions[0].horror = 3;
    const c = give(s, C(69), s.companions[0]);
    s = resolve(s, {
      kind: "test",
      skill: "willpower",
      difficulty: 5 - margin,
      title: "Fearless",
    });
    s = step(s, { type: "commit", id: c.id });
    s = finish(reveal(s));
    assert.equal(party(s)[1].horror, 3 - margin);
  });
}
test("Augur of Elokoss adds willpower, discovers an extra clue and can discard a distant Terror", () => {
  let s = ready([C(10), C(13)], ["skull"]);
  const p = s.companions[0];
  p.location = C(117);
  p.threats.push(C(102));
  s = play(s, C(70));
  assert.equal(s.test?.addedSkill, "willpower");
  assert.equal(
    testValue(s),
    card(C(10)).skill_intellect! + card(C(10)).skill_willpower!,
  );
  s = step(reveal(s), { type: "resolve" });
  s = settle(choose(s, p.code + ":" + C(102)));
  assert.equal(s.player.clues, 2);
  assert.deepEqual(party(s)[1].threats, []);
  assert.ok(party(s)[1].discard.some((x) => x.code === C(102)));
});
test("Cosmic Flame (5) attacks for two and can spend a charge on a different enemy", () => {
  let s = ready([C(10)]);
  const a = equip(s, C(71)),
    first = enemy(s),
    other = enemy(s);
  s = begin(s, "fight", a.id, first.id);
  assert.equal(s.test?.bonus, 2);
  s = step(reveal(s), { type: "resolve" });
  s = settle(choose(s, other.id));
  assert.equal(inPlay(s, a.code)?.uses, 3);
  assert.deepEqual(
    s.enemies.map((x) => x.damage),
    [2, 1],
  );
});
test("An empty Cosmic Flame (5) on a skull still deals the printed attack damage", () => {
  let s = ready([C(10)], ["skull"]);
  const a = equip(s, C(71), { uses: 0 }),
    foe = enemy(s);
  s = finish(reveal(begin(s, "fight", a.id, foe.id)));
  assert.equal(s.player.damage, 1);
  assert.equal(s.enemies[0].damage, 2);
  assert.ok(!inPlay(s, a.code));
});
test("Scrape By converts a symbol failure to an exact success at the cost of 1 horror", () => {
  let s = ready([C(13)], ["skull"]);
  give(s, C(82));
  s = begin(s, "investigate");
  s.test!.difficulty = 5;
  s = choose(reveal(s), "play");
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.margin, 0);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.resources, 9);
  s = finish(s);
  assert.equal(s.player.clues, 1);
});
test("Scrape By cannot trigger on the sole autofail token", () => {
  let s = ready([C(13)], ["auto_fail"]);
  give(s, C(82));
  s = reveal(begin(s, "investigate"));
  assert.equal(s.decision, null);
  assert.equal(s.test?.success, false);
});
test("Old Compass (2) exhausts on the retry and lowers shroud by two instead", () => {
  let s = ready([C(13)], ["auto_fail"]);
  const a = equip(s, C(83));
  s = begin(s, "investigate", a.id);
  assert.equal(s.test?.difficulty, 1);
  s = step(reveal(s), { type: "resolve" });
  s = choose(s, "again");
  assert.equal(s.test?.difficulty, 0);
  assert.ok(inPlay(s, a.code)!.exhausted);
  assert.equal(s.player.actions, 2);
});
test("On the Brink (2) returns teammate cards and draws a card for its committer on failure", () => {
  let s = ready([C(13), C(4)], ["auto_fail"]);
  const brink = give(s, C(84)),
    other = give(s, C(93), s.companions[0]);
  s = begin(s, "investigate");
  for (const c of [brink, other]) s = step(s, { type: "commit", id: c.id });
  s = finish(reveal(s));
  assert.equal(s.player.hand.length, 1);
  assert.deepEqual(s.companions[0].hand, [other]);
  assert.ok(s.player.discard.some((c) => c.id === brink.id));
});
test("Meat Cleaver (3) checks remaining sanity after the paid horror and heals on a defeat", () => {
  let s = ready([C(13)]);
  const a = equip(s, C(85)),
    foe = enemy(s, C(121));
  const horror = (s.player.horror = card(C(13)).sanity! - 4);
  s = choose(begin(s, "fight", a.id, foe.id), "horror");
  assert.equal(s.test?.bonus, 3);
  s = finish(reveal(s));
  assert.ok(!s.enemies.length);
  assert.equal(s.player.horror, horror);
});
