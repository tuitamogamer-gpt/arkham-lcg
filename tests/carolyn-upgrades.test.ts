import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { canAct, canPlay, party, stats } from "../src/game/engine";
import { code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  buy,
  PHARAOHS_NOTE,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import type { Asset, Enemy, GameState, Instance } from "../src/game/types";

// Carolyn Fern's upgrade cards, card by card. Each fixture holds a single
// chaos token so that the printed numbers decide every result.
const CAROLYN = "60251";
const CHRONICLE = "60255",
  RECORDS = "60256",
  SCROLL = "60259",
  ALLY = "60258";
const GLASS1 = "60270",
  UNFLAPPABLE1 = "60271",
  TYPEWRITER = "60272",
  CAUSTIC2 = "60273",
  HYPNOTIZE = "60274",
  DEDUCTION2 = "60275",
  AUTOPSY = "60276",
  RHETORIC = "60277",
  PSYCHO3 = "60278",
  BAST = "60279",
  RA = "60280",
  SET = "60281",
  COMMUNE = "60282";
const CANTOR = C(121),
  HELLHOUND = C(122),
  SERVANT = C(114);

function ready(codes = [CAROLYN], bag = ["0"]) {
  let s = createGame("easy", 60251, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 8 }, (_, i) => ({
      id: `draw-${p.code}-${i}`,
      code: C(89),
    }));
    p.discard = [];
  }
  s.locations.find((l) => l.code === s.player.location)!.clues = 6;
  s.bag = bag;
  return s;
}
let serial = 0;
const id = () => `fixture-${++serial}`;
function give(s: GameState, ...codes: string[]): Instance[] {
  const cards = codes.map((code) => ({ id: id(), code }));
  s.player.hand.push(...cards);
  return cards;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}): Asset {
  const a: Asset = {
    id: id(),
    code,
    exhausted: false,
    uses: printedUses(code),
    damage: 0,
    horror: 0,
    ...extra,
  };
  s.player.assets.push(a);
  return a;
}
function enemy(s: GameState, code: string, extra: Partial<Enemy> = {}): Enemy {
  const e: Enemy = {
    id: id(),
    code,
    location: s.player.location,
    damage: 0,
    exhausted: false,
    engaged: true,
    engagedWith: s.player.code,
    ...extra,
  };
  s.enemies.push(e);
  return e;
}
const choose = (s: GameState, choice: string) =>
  step(s, { type: "choose", id: choice });
const finishTest = (s: GameState, ...commits: string[]) => {
  for (const c of commits) s = step(s, { type: "commit", id: c });
  s = step(s, { type: "reveal" });
  return step(s, { type: "resolve" });
};
const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
/** A token that leaves the test exactly `margin` above its difficulty. */
const tokenFor = (s: GameState, total: number, margin: number) =>
  String(margin + s.test!.difficulty - total);

test("Researched scrolls are bought only once the campaign log holds the Pharaohs entry", () => {
  const starter = STARTER_DECKS[CAROLYN];
  const locked = upgradeChoices(CAROLYN, starter, 10).map((c) => c.code);
  for (const code of [BAST, RA, SET]) assert.ok(!locked.includes(code));
  const open = upgradeChoices(CAROLYN, starter, 10, [PHARAOHS_NOTE]);
  const ra = open.find((c) => c.code === RA)!;
  assert.equal(ra.replaces, SCROLL, "replaces the level 0 scroll");
  assert.equal(ra.cost, 4);
  const entry = buy(
    { deck: [...starter], xp: 10, notes: [PHARAOHS_NOTE] },
    CAROLYN,
    RA,
  );
  assert.equal(entry.xp, 6);
  assert.ok(entry.deck.includes(RA));
  assert.equal(entry.deck.filter((c) => c === SCROLL).length, 1);
  assert.ok(validCampaignDeck(CAROLYN, entry.deck));
  assert.deepEqual(entry.notes, [PHARAOHS_NOTE], "the entry stays recorded");
  // Without the entry a purchase of a Researched card is refused.
  const refused = { deck: [...starter], xp: 10 };
  assert.equal(buy(refused, CAROLYN, SET), refused);
});

test("Magnifying Glass (1) adds 1 intellect while investigating and returns to hand once the location is empty", () => {
  // "Fast. You get +1 [intellect] while investigating. [fast] If there are no
  // clues on your location: Return Magnifying Glass to your hand."
  let s = ready();
  const [glass] = give(s, GLASS1);
  s = step(s, { type: "play", id: glass.id });
  assert.equal(s.player.actions, 3, "Fast: no action spent");
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(s.test!.skill, "intellect");
  assert.equal(stats(s, "intellect", "investigate"), 6);
  s = finishTest(s);
  const a = inPlay(s, GLASS1)!;
  assert.match(canAct(s, "magnify", a.id)!, /clues on your location/);
  here(s).clues = 0;
  assert.equal(canAct(s, "magnify", a.id), null);
  s = step(s, { type: "act", kind: "magnify", target: a.id });
  assert.ok(!inPlay(s, GLASS1));
  assert.ok(s.player.hand.some((c) => c.id === a.id));
});

test("Unflappable (1) evades at +3 and heals 2 horror from among Carolyn's cards", () => {
  // "Evade (agility). You get +3 [agility] for this evasion. If you succeed,
  // heal 2 horror from among cards you control."
  let s = ready();
  const [card] = give(s, UNFLAPPABLE1);
  assert.equal(canPlay(s, card.id), "No engaged enemy to evade.");
  const hound = enemy(s, HELLHOUND);
  s.player.horror = 1;
  equip(s, ALLY, { horror: 1 });
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.player.damage, 0, "an Evade provokes no attack");
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(s.decision?.title, "Unflappable");
  s = choose(s, s.player.code);
  assert.equal(s.player.horror, 0);
  assert.equal(inPlay(s, ALLY)!.horror, 0, "the second horror is healed");
});

test("Typewriter's secrets pay for a Tome's ability; it is discarded when empty", () => {
  // "Uses (3 secrets). If there are no secrets on Typewriter, discard it.
  // Secrets on Typewriter may be spent as if they were on Tome assets you
  // control."
  let s = ready();
  const book = equip(s, CHRONICLE, { uses: 0 });
  assert.match(canAct(s, "investigate", undefined, book.id)!, /no uses left/);
  equip(s, TYPEWRITER, { uses: 1 });
  assert.equal(canAct(s, "investigate", undefined, book.id), null);
  s = step(s, { type: "act", kind: "investigate", source: book.id });
  assert.equal(inPlay(s, CHRONICLE)!.uses, 0);
  assert.ok(!inPlay(s, TYPEWRITER), "no secrets left on Typewriter");
  assert.ok(s.player.discard.some((c) => c.code === TYPEWRITER));
  // A Tome with secrets of its own spends those first.
  let t = ready();
  const records = equip(t, RECORDS, { uses: 1 });
  equip(t, TYPEWRITER);
  t.player.horror = 2;
  t = step(t, { type: "openWindow" });
  t = step(t, { type: "act", kind: "occultRecords", target: records.id });
  assert.equal(inPlay(t, RECORDS)!.uses, 0);
  assert.equal(inPlay(t, TYPEWRITER)!.uses, 3);
});

test("Caustic Reaction (2) fights at intellect +2 for 2 damage, 3 with 2 clues", () => {
  // "Fight (intellect). You get +2 [intellect] and deal +1 damage for this
  // attack. If you succeed and you control 2 or more clues, this attack deals
  // +2 damage instead."
  let s = ready();
  const [one, two] = give(s, CAUSTIC2, CAUSTIC2);
  assert.equal(canPlay(s, one.id), "No enemy at your location.");
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "play", id: one.id });
  assert.equal(s.player.damage, 0, "a Fight provokes no attack");
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
  let t = ready();
  t.player.hand.push(two);
  const other = enemy(t, HELLHOUND);
  t.player.clues = 2;
  t = step(t, { type: "play", id: two.id });
  t = finishTest(t);
  assert.ok(!foe(t, other), "3 damage defeats the Hellhound");
});

test("Hypnotize parleys against a non-Elite enemy's remaining health and shuffles it into the encounter deck", () => {
  // "Parley (intellect). You get +2 [intellect] for this parley. Choose a
  // non-Elite enemy at your location. This test's difficulty is equal to
  // that enemy's remaining health. If you succeed, shuffle that enemy into
  // the encounter deck."
  let s = ready();
  const [card] = give(s, HYPNOTIZE);
  enemy(s, SERVANT);
  assert.equal(canPlay(s, card.id), "No non-Elite enemy at your location.");
  s.enemies = [];
  const hound = enemy(s, HELLHOUND, { damage: 1 });
  const deck = s.encounterDeck.length;
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.player.damage, 0, "a Parley provokes no attack");
  assert.equal(s.test!.kind, "parley");
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.difficulty, 2);
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.ok(!foe(s, hound));
  assert.equal(s.encounterDeck.length, deck + 1);
  assert.ok(s.encounterDeck.includes(HELLHOUND));
  assert.ok(!s.encounterDiscard.includes(HELLHOUND));
});

test("Deduction (2) discovers 1 more clue, 2 more when it succeeds by 2", () => {
  // "If this skill test is successful while investigating a location,
  // discover 1 additional clue at that location (2 additional clues instead
  // if it succeeds by 2 or more)."
  for (const [margin, clues] of [
    [0, 2],
    [2, 3],
  ]) {
    let s = ready();
    const [skill] = give(s, DEDUCTION2);
    s = step(s, { type: "act", kind: "investigate" });
    s.bag = [tokenFor(s, 5 + 2, margin)];
    s = finishTest(s, skill.id);
    assert.equal(s.player.clues, clues, `margin ${margin}`);
  }
});

test("Autopsy Report investigates at +X after an enemy at Carolyn's location is defeated", () => {
  // "[reaction] After an enemy at your location is defeated, exhaust Autopsy
  // Report: Investigate ([intellect]). You get +X [intellect] for this
  // investigation, where X is the defeated enemy's printed health (to a
  // maximum of +5)."
  let s = ready([CAROLYN], ["+1"]);
  const report = equip(s, AUTOPSY);
  const cantor = enemy(s, CANTOR, { damage: 1 });
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s);
  assert.ok(!foe(s, cantor));
  assert.equal(s.decision?.title, "Autopsy Report");
  s = choose(s, "investigate");
  assert.equal(inPlay(s, AUTOPSY)!.exhausted, true);
  assert.equal(s.test!.kind, "investigate");
  assert.equal(s.test!.bonus, 2, "the Cantor's printed health");
  assert.equal(s.test!.source, report.id);
  s = finishTest(s);
  assert.equal(s.player.clues, 1);
});

test("Sharp Rhetoric is a Starting card and adds +2 intellect to an investigation for 1 resource", () => {
  // "Starting. [fast] Spend 1 resource: You get +1 [intellect] for this skill
  // test (+2 [intellect] instead if this is an investigation or parley)."
  let s = ready();
  const rhetoric = equip(s, RHETORIC);
  s = step(s, { type: "act", kind: "investigate" });
  const before = s.test!.bonus;
  s = step(s, { type: "boost", id: rhetoric.id });
  assert.equal(s.test!.bonus, before + 2);
  assert.equal(s.player.resources, 9);
  // In the opening hand.
  const deck = [...STARTER_DECKS[CAROLYN]];
  deck.splice(deck.indexOf("60255"), 1, RHETORIC);
  let g = createGame("easy", 4, [CAROLYN], { [CAROLYN]: deck });
  assert.ok(g.player.hand.some((c) => c.code === RHETORIC));
  while (g.status === "mulligan") g = step(g, { type: "mulligan", ids: [] });
});

test("Psychoanalysis (3): each investigator at the location draws 1 of 3 cards and heals 2 horror", () => {
  // "One at a time, each investigator at your location reveals the top 3
  // cards of their deck, draws 1 of those cards, shuffles the remaining
  // cards into their deck, and heals 2 horror."
  let s = ready([CAROLYN, "60151"]);
  const [card] = give(s, PSYCHO3);
  const [carolyn, tommy] = party(s);
  carolyn.horror = 2;
  tommy.horror = 3;
  tommy.location = carolyn.location;
  tommy.deck[0] = { id: "tommy-top", code: "60156" };
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.decision?.title, "Psychoanalysis");
  s = choose(s, s.decision!.choices[0].id);
  assert.equal(party(s)[0].horror, 0);
  // Carolyn's own reaction to healing horror comes in between.
  assert.equal(s.decision?.title, "Carolyn Fern");
  s = choose(s, s.decision!.choices.at(-1)!.id);
  assert.equal(s.decision?.title, "Psychoanalysis");
  s = choose(s, "tommy-top");
  const t = party(s).find((p) => p.code === "60151")!;
  assert.ok(t.hand.some((c) => c.id === "tommy-top"));
  assert.equal(t.horror, 1);
  assert.equal(t.deck.length, 7);
});

test("Words of Bast: 1 horror and 2 secrets reveal 6 encounter cards, discard 1 and return the rest in order", () => {
  // "Take 1 horror and spend 1 or 2 secrets: For each secret you spent as
  // part of this ability's cost, reveal 3 cards from the top of the
  // encounter deck. Choose and discard 1 non-peril, non-Elite card among
  // them, then return the rest to the top of the encounter deck in any
  // order."
  let s = ready();
  const scroll = equip(s, BAST);
  s.encounterDeck = [C(121), C(122), C(123), C(124), C(126), C(127), C(128)];
  s = step(s, { type: "act", kind: "bast", target: scroll.id });
  assert.equal(s.player.actions, 2);
  s = choose(s, "two");
  assert.equal(inPlay(s, BAST)!.uses, 2);
  assert.equal(s.player.horror, 1);
  assert.equal(s.decision?.title, "Words of Bast");
  s = choose(s, C(122));
  assert.ok(s.encounterDiscard.includes(C(122)));
  // Five cards to return: the first one chosen ends on top.
  for (const c of [C(127), C(126), C(124), C(123)]) {
    assert.match(s.decision!.description, /choose card \d of 5/);
    s = choose(s, `place-${c}`);
  }
  assert.deepEqual(s.encounterDeck, [
    C(127),
    C(126),
    C(124),
    C(123),
    C(121),
    C(128),
  ]);
});

test("Words of Ra fights at intellect +3 and deals +1 damage for each secret spent", () => {
  // "Take 1 horror and spend 1 or 2 secrets: Fight ([intellect]). You get +3
  // [intellect] for this attack. If you succeed, this attack deals +1 damage
  // for each secret you spent as part of this ability's cost."
  let s = ready();
  const scroll = equip(s, RA);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: scroll.id,
  });
  s = choose(s, "one");
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, RA)!.uses, 3);
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Words of Set investigates at intellect +3 and discovers 1 more clue for each secret spent", () => {
  // "Take 1 horror and spend 1 or 2 secrets: Investigate ([intellect]). You
  // get +3 [intellect] for this investigation. If you succeed, discover 1
  // additional clue at your location for each secret you spent as part of
  // this ability's cost."
  let s = ready();
  const scroll = equip(s, SET);
  s = step(s, { type: "act", kind: "investigate", source: scroll.id });
  s = choose(s, "two");
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, SET)!.uses, 2);
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  assert.equal(s.player.clues, 3);
  // A scroll with no secrets cannot be used.
  inPlay(s, SET)!.uses = 0;
  assert.match(
    canAct(s, "investigate", undefined, inPlay(s, SET)!.id)!,
    /no secrets left/,
  );
});

test("Commune with the Cosmos discovers 1 more clue per horror on Carolyn, at most 4", () => {
  // "When you play Commune with the Cosmos, you may take up to 3 horror.
  // Investigate ([intellect]). You get +2 [intellect] for this
  // investigation. If you succeed, discover X additional clues at your
  // location, where X is the amount of horror on you (to a maximum of 4
  // additional clues)."
  let s = ready();
  const [card] = give(s, COMMUNE);
  s.player.horror = 2;
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.decision?.title, "Commune with the Cosmos");
  s = choose(s, "3");
  assert.equal(s.player.horror, 5);
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(s.player.clues, 5, "1 clue and 4 additional");
});

test("a Hypnotized weakness enemy goes back to its owner's deck", () => {
  let s = ready();
  const [card] = give(s, HYPNOTIZE);
  const hybrid = enemy(s, CANTOR, { owner: CAROLYN } as Partial<Enemy>);
  s = step(s, { type: "play", id: card.id });
  s = finishTest(s);
  assert.ok(!foe(s, hybrid));
  assert.ok(s.player.deck.some((c) => c.id === hybrid.id));
});

test("Words of Bast orders repeated encounter cards without a repeated question", () => {
  // Review finding: two steps with the same cards left read alike and were
  // refused as a choice that changed nothing.
  let s = ready();
  const scroll = equip(s, BAST);
  s.encounterDeck = [C(121), C(123), C(123), C(122), C(124), C(126), C(127)];
  s = step(s, { type: "act", kind: "bast", target: scroll.id });
  s = choose(s, "two");
  s = choose(s, C(121));
  for (const c of [C(126), C(123), C(123), C(122)]) {
    s = choose(s, `place-${c}`);
    assert.ok(!s.error, s.error || "");
  }
  assert.deepEqual(s.encounterDeck, [
    C(126),
    C(123),
    C(123),
    C(122),
    C(124),
    C(127),
  ]);
});
