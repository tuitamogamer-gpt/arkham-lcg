import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  play,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import {
  canAct,
  skillBoost,
  testValue,
  party,
  stats,
} from "../src/game/engine";
import { card, STARTER_DECKS } from "../src/game/data";
import {
  adaptDeck,
  adaptableLeft,
  buy,
  swapDunwichCard,
  validCampaignDeck,
  randomWeaknessDecks,
} from "../src/game/progression";
import { validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
const fresh = (bag = ["0"]) => ready(["12004"], bag);
const go = (s: GameState, kind: string, target?: string, source?: string) =>
  begin(s, kind, source, target);
const check = (s: GameState) => finish(reveal(s));
test("Blackjack prevents friendly fire", () => {
  let s = ready(["12004", "12001"], ["auto_fail"]);
  const a = equip(s, "02016"),
    en = enemy(s, "01160", { engagedWith: "12001" });
  s = check(go(s, "fight", en.id, a.id));
  assert.equal(s.companions[0].damage, 0);
});
for (const code of ["02017", "02019"])
  test(code + " Taunt chooses any number and upgraded Taunt also draws", () => {
    let s = fresh();
    for (let i = 0; i < 2; i++)
      enemy(s, "01160", { engaged: false, engagedWith: undefined });
    s = settle(play(s, code));
    assert.equal(s.player.actions, 3);
    assert.equal(s.player.hand.length, code === "02019" ? 2 : 0);
    assert.ok(s.enemies.every((en) => en.engaged && en.damage === 0));
  });
test("Teamwork moves physical assets, uses and resources between investigators", () => {
  let s = ready(["12004", "12001"]);
  const a = equip(s, "01087", { uses: 2 });
  s = play(s, "02018");
  s = choose(s, a.id + "-12001");
  s = choose(s, "12001-12004");
  s = choose(s, "done");
  const recipient = party(s).find((p) => p.code === "12001")!;
  assert.deepEqual(recipient.assets[0], a);
  assert.equal(recipient.resources, 9);
  assert.equal(party(s).find((p) => p.code === "12004")!.resources, 11);
});
test("Laboratory Assistant draws two on entry", () => {
  const s = settle(play(fresh(), "02020"));
  assert.equal(s.player.hand.length, 2);
});
test("Unidentified solution uses an intellect test, records research and discards itself", () => {
  let s = play(fresh(), "02021");
  const a = s.player.assets[0];
  s = check(go(s, "solution", a.id));
  assert.ok(s.campaign.notes.includes("You have identified the solution."));
  assert.equal(s.player.hand.length, 2);
  assert.ok(s.player.discard.some((x) => x.id === a.id));
});
test("Shortcut moves a teammate at Fast speed", () => {
  let s = ready(["12004", "12001"]);
  s.locations[1].active = true;
  s = choose(play(s, "02022"), "12001-" + s.locations[1].code);
  assert.equal(
    party(s).find((p) => p.code === "12001")!.location,
    s.locations[1].code,
  );
  assert.equal(party(s).find((p) => p.code === "12004")!.actions, 3);
});
test("Liquid Courage heals twice on success and discards at random only on failure", () => {
  for (const fail of [false, true]) {
    let s = play(fresh(fail ? ["auto_fail"] : ["0"]), "02024");
    give(s, "01088");
    s.player.horror = 2;
    s = settle(go(s, "legacyHeal", s.player.assets[0].id));
    s = check(s);
    assert.equal(s.player.horror, fail ? 1 : 0);
    assert.equal(s.player.hand.length, fail ? 0 : 1);
    assert.equal(s.player.assets[0].uses, 3);
  }
});
test("Think on Your Feet moves before engagement, without carrying the incoming enemy", () => {
  let s = fresh();
  s.locations[1].active = true;
  const next = s.locations[1].code;
  give(s, "02025");
  s = resolve(s, { kind: "revelation", code: "01160" });
  assert.ok(validSave(s));
  s = settle(choose(s, next));
  assert.equal(s.player.location, next);
  assert.notEqual(s.enemies[0].location, next);
  assert.equal(s.enemies[0].engaged, false);
  assert.equal(s.player.resources, 9);
});
test("Double or Nothing doubles, reverses when uncommitted, and resolves two successes", () => {
  let s = fresh(["+2"]);
  const c = give(s, "02026");
  s = go(s, "investigate");
  const d = s.test!.difficulty;
  for (const factor of [2, 1, 2]) {
    s = reduceGame(s, { type: "commit", id: c.id });
    assert.equal(s.test!.difficulty, d * factor);
  }
  s = check(s);
  assert.equal(s.player.clues, 2);
});
test("Hired Muscle requires upkeep and gives one combat", () => {
  let s = fresh();
  const n = stats(s, "combat");
  equip(s, "02027");
  assert.equal(stats(s, "combat"), n + 1);
  s.encounterDeck = ["01160"];
  s = resolve(s, { kind: "upkeep" });
  s = choose(s, "discard");
  assert.ok(s.player.discard.some((a) => a.code === "02027"));
});

test("Rite of Seeking uses willpower and finds an extra clue. A symbol ends the turn", () => {
  let s = ready(["02004", "12004"], ["skull"]);
  s.encounterDeck = ["01160"];
  const a = equip(s, "02028");
  equip(s, "02029");
  s = begin(s, "investigate", a.id);
  assert.equal(s.test?.skill, "willpower");
  s = reveal(s);
  assert.equal(s.test?.bonus, 1);
  s = finish(s);
  const jim = party(s).find((q) => q.code === "02004")!;
  assert.equal(jim.clues, 2);
  assert.equal(jim.assets[0].uses, 2);
  assert.ok(jim.turnEnded);
});
test("Clarity of Mind pays a charge to heal a teammate", () => {
  let s = ready(["12004", "12001"]);
  const a = equip(s, "02030");
  s.companions[0].horror = 1;
  s = choose(go(s, "legacyHeal", a.id), "12001");
  assert.equal(party(s).find((q) => q.code === "12001")!.horror, 0);
  assert.equal(party(s).find((q) => q.code === "12004")!.assets[0].uses, 2);
});
test("Fire Axe uses at most three boosts and does extra damage at zero resources", () => {
  let s = fresh();
  s.player.resources = 3;
  const a = equip(s, "02032");
  const en = enemy(s, "01161");
  s = go(s, "fight", en.id, a.id);
  const value = testValue(s);
  for (let i = 0; i < 3; i++) s = reduceGame(s, { type: "boost", id: a.id });
  assert.equal(testValue(s), value + 6);
  assert.equal(s.player.resources, 0);
  const extra = structuredClone(s);
  extra.player.resources = 1;
  assert.ok(!skillBoost(extra, extra.player.assets[0]));
  s = check(s);
  assert.equal(s.enemies[0].damage, 2);
});
for (const code of ["02033", "02035"])
  test(code + " Peter boosts stats and heals on turn end", () => {
    let s = ready(["12004", "12001"]);
    const will = stats(s, "willpower"),
      agi = stats(s, "agility");
    equip(s, code, { horror: 1 });
    assert.equal(stats(s, "agility"), agi + 1);
    assert.equal(stats(s, "willpower"), will + Number(code === "02035"));
    s = reduceGame(s, { type: "endTurn" });
    assert.equal(party(s).find((q) => q.code === "12004")!.assets[0].horror, 0);
  });
test("Bait and Switch evades and moves a non-Elite enemy", () => {
  let s = fresh(["+2"]);
  s.locations[1].active = true;
  enemy(s, "01160");
  s = settle(play(s, "02034"));
  assert.equal(s.test?.kind, "evade");
  s = check(s);
  assert.ok(s.enemies[0].exhausted);
  assert.equal(s.enemies[0].location, s.locations[1].code);
});

test("A Dunwich edit is preserved with random weaknesses and respects all five off-class slots", () => {
  const id = "02002",
    base = STARTER_DECKS[id];
  assert.ok(!swapDunwichCard(id, base, "01030", "01080"));
  assert.ok(!swapDunwichCard(id, base, "01030", "01045"));
  const changed = swapDunwichCard(id, base, "01030", "02023")!;
  assert.ok(changed.includes("02023"));
  assert.ok(validCampaignDeck(id, changed));
  assert.ok(!base.includes("02023"));
  const randomized = randomWeaknessDecks([id], () => 0.1, { [id]: changed });
  assert.ok(randomized[id].includes("02023"));
  assert.ok(validCampaignDeck(id, randomized[id]));
});
test("Adaptable allows two free level zero exchanges per game and copy", () => {
  const id = "02003",
    base = STARTER_DECKS[id];
  let entry = buy({ xp: 1, deck: base }, id, "02110");
  assert.equal(adaptableLeft(entry), 2);
  entry = adaptDeck(id, entry, "01047", "02116");
  entry = adaptDeck(id, entry, "01050", "02117");
  assert.equal(adaptableLeft(entry), 0);
  assert.equal(entry.xp, 0);
  assert.ok(validCampaignDeck(id, entry.deck));
  assert.deepEqual(adaptDeck(id, entry, "02116", "01047"), entry);
});
test("Kukri spends the additional action only after success", () => {
  let s = fresh();
  const a = equip(s, "02036");
  const en = enemy(s, "01161");
  s = reveal(go(s, "fight", en.id, a.id));
  s = reduceGame(s, { type: "resolve" });
  s = choose(s, "swing");
  assert.equal(s.player.actions, 1);
  assert.equal(s.enemies[0].damage, 2);
});
test("Seeking Answers discovers at a connecting location", () => {
  let s = fresh();
  const to = s.locations[1];
  to.active = to.revealed = true;
  to.clues = 2;
  s = check(play(s, "02023"));
  assert.equal(s.player.clues, 1);
  assert.equal(s.locations[1].clues, 1);
});
for (const [code, key, other] of [
  ["02116", "horror", "damage"],
  ["02117", "damage", "horror"],
] as const)
  test(card(code).name + " trades one point and exhausts", () => {
    let s = fresh();
    s.player[key] = 2;
    const a = equip(s, code);
    s = settle(go(s, "relief", a.id));
    assert.equal(s.player.actions, 3);
    assert.equal(s.player[key], 1);
    assert.equal(s.player[other], 1);
    assert.equal(s.player.assets[0].uses, 2);
    assert.ok(canAct(s, "relief", a.id));
  });
test("Emergency Cache level 2 and Moment of Respite each draw", () => {
  let s = play(fresh(), "02194");
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.resources, 13);
  s.player.horror = 4;
  s = play(s, "02273");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.hand.length, 2);
});
test("Red-Gloved Man grants two selected base skills until the mythos phase ends", () => {
  let s = choose(play(fresh(), "02310"), "willpower-combat");
  assert.equal(stats(s, "combat"), 6);
  assert.equal(stats(s, "willpower"), 6);
  assert.ok(validSave(s));
  s.phase = "mythos";
  s = resolve(s, { kind: "investigation" });
  assert.ok(!s.player.assets.length);
  assert.ok(s.player.discard.some((c) => c.code === "02310"));
});
