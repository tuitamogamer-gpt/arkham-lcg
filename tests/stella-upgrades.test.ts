import assert from "node:assert/strict";
import test from "node:test";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { party, stats, canAct } from "../src/game/engine";
import { validSave } from "../src/game/storage";
import {
  buy,
  decksAfterGame,
  removable,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { reduceGame as step, createGame } from "./helpers";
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
  reveal,
  finish,
} from "./upgradeFixtures";

const STELLA = "60501";
const fresh = (bag = ["0"]) => {
  const s = ready([STELLA], bag);
  s.player.flags.stella = true;
  return s;
};
test("All twelve Stella upgrades are purchasable and both Permanents start outside the deck", () => {
  const starter = STARTER_DECKS[STELLA];
  assert.deepEqual(
    upgradeChoices(STELLA, starter, 20).map((x) => x.code),
    Array.from({ length: 12 }, (_, i) => String(60520 + i)),
  );
  let entry = buy({ deck: starter, xp: 9 }, STELLA, "60530");
  entry = buy(entry, STELLA, "60531");
  assert.equal(entry.deck.length, 37);
  const s = createGame("easy", 918, [STELLA], { [STELLA]: entry.deck });
  assert.equal(s.player.assets.length, 2);
  assert.equal(s.player.deck.length + s.player.hand.length, 35);
  assert.ok(validSave(s));
});

for (const [code, kind] of [
  ["60520", "horror"],
  ["60521", "damage"],
] as const) {
  test(`${card(code).name} is exiled only when defeated by ${kind}`, () => {
    let s = fresh();
    const a = equip(s, code, { [kind]: 3 });
    s = choose(resolve(s, { kind: "damage", [kind]: 1 }), a.id);
    assert.deepEqual(s.player.exiled, [{ id: a.id, code }]);
    assert.ok(!inPlay(s, code));
    assert.ok(!s.player.discard.some((x) => x.id === a.id));
    assert.ok(validSave(s));
    const b = equip(s, code);
    s = resolve(s, { kind: "discardAsset", id: b.id });
    assert.equal(s.player.exiled?.length, 1);
    assert.ok(s.player.discard.some((x) => x.id === b.id));
  });
}
test("Derringer (2) restores ammo and its next attack gets the extra point only once", () => {
  let s = fresh(["auto_fail"]);
  const gun = equip(s, "60522"),
    foe = enemy(s, C(114));
  s = begin(s, "fight", gun.id, foe.id);
  assert.equal(s.test!.bonus, 2);
  s = finish(reveal(s));
  assert.equal(inPlay(s, gun.code)?.uses, 3);
  s.bag = ["0"];
  s = begin(s, "fight", gun.id, foe.id);
  assert.equal(s.test!.bonus, 3);
  s = finish(reveal(s));
  assert.equal(s.enemies[0].damage, 2);
  s = begin(s, "fight", gun.id, foe.id);
  assert.equal(s.test!.bonus, 2);
});
for (const token of ["auto_fail", "0"]) {
  test(`A Test of Will (2) cancels first and tests for exile · ${token}`, () => {
    let s = fresh([token]);
    s.player.resources = 0;
    const c = give(s, "60523");
    s.encounterDeck.unshift(C(125));
    s = resolve(s, { kind: "encounter" });
    s = choose(s, STELLA + ":2");
    assert.equal(s.test?.difficulty, 3);
    assert.equal(s.encounterDiscard.filter((x) => x === C(125)).length, 1);
    assert.ok(!s.player.threats.includes(C(125)));
    s = finish(reveal(s));
    assert.equal(
      s.player.discard.some((x) => x.id === c.id),
      token === "0",
    );
    assert.equal(
      !!s.player.exiled?.some((x) => x.id === c.id),
      token === "auto_fail",
    );
    assert.equal(s.encounterDiscard.filter((x) => x === C(125)).length, 1);
  });
}
test("Look what I found! (2) splits two clues between connecting locations on a failure by three", () => {
  let s = fresh(["-4"]);
  const neighbor = s.locations.find((x) => x.code === C(117))!;
  neighbor.revealed = neighbor.active = true;
  neighbor.clues = 2;
  give(s, "60524");
  s = begin(s, "investigate");
  s.test!.difficulty = 3;
  s = reveal(s);
  assert.equal(s.test!.margin, -3);
  s = step(s, { type: "resolve" });
  s = choose(s, "nearby");
  const split = s.decision!.choices.find((x) => x.id.includes(":"))!;
  s = settle(choose(s, split.id));
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.resources, 8);
  assert.equal(s.locations.find((x) => x.code === C(117))!.clues, 1);
  assert.equal(s.locations.find((x) => x.code === C(113))!.clues, 5);
});
test("Dumb Luck (2) puts the enemy at the bottom on an evasion miss by three", () => {
  let s = fresh(["-3"]);
  const foe = enemy(s);
  const previous = s.encounterDeck.slice();
  give(s, "60525");
  give(s, "60514");
  s = begin(s, "evade", undefined, foe.id);
  s.test!.difficulty = 4;
  s = reveal(s);
  assert.equal(s.test!.margin, -3);
  s = step(s, { type: "resolve" });
  assert.ok(!s.decision?.choices.some((c) => c.id === "play"));
  s = settle(choose(s, "bottom"));
  assert.equal(s.enemies.length, 0);
  assert.deepEqual(s.encounterDeck, [...previous, foe.code]);
});
test("Unexpected Courage (2) returns to the committing investigator after failure", () => {
  let s = ready([C(4), STELLA], ["auto_fail"]);
  const c = give(s, "60526", s.companions[0]);
  s = step(begin(s, "investigate"), { type: "commit", id: c.id });
  s = finish(reveal(s));
  assert.deepEqual(party(s).find((p) => p.code === STELLA)?.hand, [c]);
  assert.ok(!s.limbo?.length);
});
test("Granny Orne (3) can turn failure into success before a Lucky! prompt", () => {
  let s = fresh(["-2"]);
  equip(s, "60527");
  give(s, "60528");
  assert.equal(stats(s, "intellect"), 3);
  assert.equal(stats(s, "willpower"), 4);
  s = choose(reveal(begin(s, "investigate")), "less");
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.margin, 0);
  assert.ok(inPlay(s, "60527")?.exhausted);
  assert.equal(s.player.hand[0].code, "60528");
});
test("Lucky! (3) raises a teammate's skill and the tester draws, even if Stella had no resources", () => {
  let s = ready([C(1), STELLA], ["-1"]);
  s.companions[0].resources = 0;
  give(s, "60528", s.companions[0]);
  s = begin(s, "investigate");
  s.test!.difficulty = 3;
  s = choose(reveal(s), "play");
  assert.equal(s.test?.success, true);
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.companions[0].hand.length, 0);
  assert.equal(s.companions[0].discard[0].code, "60528");
});
test("Lucky! cannot undo an auto-fail, nor assist on a Peril test", () => {
  let s = ready([C(1), STELLA], ["auto_fail"]);
  give(s, "60528", s.companions[0]);
  s = begin(s, "investigate");
  const blocked = structuredClone(s);
  blocked.peril = blocked.player.code;
  assert.equal(reveal(blocked).decision, null);
  s = choose(reveal(s), "play");
  assert.equal(s.test?.success, false);
  assert.equal(s.player.hand.length, 1);
});
for (const result of ["damage", "supply", "hit"]) {
  test(`Chainsaw · ${result}`, () => {
    let s = fresh([result === "hit" ? "0" : "auto_fail"]);
    const a = equip(s, "60529", { uses: 1 });
    const foe = enemy(s, C(114));
    s = begin(s, "fight", a.id, foe.id);
    assert.equal(s.test!.bonus, 2);
    s = step(reveal(s), { type: "resolve" });
    if (result !== "hit") s = choose(s, result);
    s = settle(s);
    assert.equal(inPlay(s, "60529")?.uses, result === "supply" ? 1 : 0);
    assert.equal(
      s.enemies[0].damage,
      result === "hit" ? 3 : result === "damage" ? 1 : 0,
    );
    if (result !== "supply") assert.ok(canAct(s, "fight", foe.id, a.id));
  });
}
test("Quick Learner scales only tests on Stella's turn, with distinct first and third actions", () => {
  let s = fresh();
  equip(s, "60530");
  s = begin(s, "investigate");
  assert.equal(s.test!.difficulty, 3);
  s = finish(reveal(s));
  s = resolve(s, {
    kind: "test",
    difficulty: 2,
    skill: "combat",
    title: "Between actions",
  });
  assert.equal(s.test!.difficulty, 2);
  s = finish(reveal(s));
  s = begin(s, "investigate");
  assert.equal(s.test!.difficulty, 2);
  s = finish(reveal(s));
  s = begin(s, "investigate");
  assert.equal(s.test!.difficulty, 1);
  s = finish(reveal(s));
  s.phase = "enemy";
  s = resolve(s, {
    kind: "test",
    difficulty: 2,
    skill: "combat",
    title: "Outside turn",
  });
  assert.equal(s.test!.difficulty, 2);
});
test("Déjà Vu refills exiled slots, discounts up to three repurchases, and reopening does not reset XP", () => {
  const starter = STARTER_DECKS[STELLA];
  let entry = buy({ deck: starter, xp: 20 }, STELLA, "60531");
  const lost = ["60520", "60520", "60521", "60523"];
  for (const code of lost)
    entry = buy(entry, STELLA, code, removable(entry.deck)[0]);
  const s = fresh();
  s.player.deckList = entry.deck;
  s.player.xp = 4;
  s.player.exiled = lost.map((code, i) => ({ id: `ex-${i}`, code }));
  const result = decksAfterGame(s, {})[STELLA];
  assert.ok(validCampaignDeck(STELLA, result.deck));
  assert.ok(!result.deck.some((c) => lost.includes(c)));
  assert.equal(result.deck.filter((x) => x === "60513").length, 2);
  let current = result;
  for (const code of lost.slice(0, 3))
    current = buy(current, STELLA, code, removable(current.deck)[0]);
  assert.equal(current.xp, 4);
  assert.deepEqual(current.dejaVu, [0]);
  current = buy(current, STELLA, "60523");
  assert.equal(current.xp, 2);
  assert.deepEqual(decksAfterGame(s, { [STELLA]: current })[STELLA], current);
  assert.deepEqual(current.exiled, []);
  assert.ok(validCampaignDeck(STELLA, current.deck));
});
