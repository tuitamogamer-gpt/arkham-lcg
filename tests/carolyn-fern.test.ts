import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  fastOptions,
  health,
  party,
  reduceGame as raw,
  sanity,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Carolyn Fern's investigator deck, card by card. As in the Tommy Muldoon
// tests, each fixture holds a single chaos token so that the printed numbers
// decide every result.
const CAROLYN = "60251";
const PSYCH = "60252",
  WEB = "60253",
  CURIOSITY = "60254",
  CHRONICLE = "60255",
  RECORDS = "60256",
  PRACTICE = "60257",
  STUDENT = "60258",
  SCROLL = "60259",
  ARCHIVIST = "60260",
  CAUSTIC = "60261",
  UNFLAPPABLE = "60262",
  SKETCHES = "60263",
  PSYCHOANALYSIS = "60264",
  DEESCALATE = "60265",
  TRUTHS = "60266",
  DEDUCTION = "60267",
  MOTIVE = "60268",
  LITERARY = "60269";
const JOE = C(4),
  CANTOR = C(121), // fight 2, health 2, 1 damage, Retaliate
  HELLHOUND = C(122), // fight 2, health 3, evade 4, 1 damage and 1 horror
  FLASHLIGHT = C(88); // a Hand asset that is not a Tome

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
function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return step(s, { type: "choose", id: "go" });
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
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);

test("Carolyn Fern is a Seeker with 6 health, 9 sanity and her released 33-card deck", () => {
  const carolyn = card(CAROLYN);
  assert.deepEqual(
    [
      carolyn.skill_willpower,
      carolyn.skill_intellect,
      carolyn.skill_combat,
      carolyn.skill_agility,
    ],
    [3, 5, 1, 3],
  );
  const s = ready();
  assert.equal(health(s), 6);
  assert.equal(sanity(s), 9);
  const deck = STARTER_DECKS[CAROLYN];
  assert.equal(deck.length, 33);
  for (const one of [PSYCH, WEB, CURIOSITY])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60255; n <= 60269; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  const fresh = createGame("standard", 9, [CAROLYN]);
  assert.ok(fresh.player.hand.every((c) => !card(c.code).subtype_code));
});

test("Carolyn may discover 1 clue after she heals horror, once per round", () => {
  // "[reaction] After you heal 1 or more horror from an investigator or Ally
  // asset: Discover 1 clue at your location. (Limit once per round.)"
  let s = ready([CAROLYN, JOE]);
  member(s, JOE).horror = 3;
  s = resolve(s, { kind: "healTarget", target: JOE, amount: 1 });
  assert.equal(member(s, JOE).horror, 2);
  assert.equal(s.decision?.title, "Carolyn Fern");
  s = choose(s, "discover");
  assert.equal(s.player.clues, 1);
  s = resolve(s, { kind: "healTarget", target: JOE, amount: 1 });
  assert.equal(s.decision, null, "the limit is once per round");
  assert.equal(member(s, JOE).horror, 1);
  // Healing that removes nothing is not healing.
  let t = ready([CAROLYN, JOE]);
  t = resolve(t, { kind: "healTarget", target: JOE, amount: 2 });
  assert.equal(t.decision, null);
  // Another investigator's healing is not hers.
  let u = ready([JOE, CAROLYN]);
  u.player.horror = 2;
  u = resolve(u, { kind: "heal", horror: 1 });
  assert.equal(u.decision, null);
  assert.equal(u.player.horror, 1);
});

test("Carolyn's elder sign is +1 and heals 1 horror from an investigator at her location", () => {
  let s = ready([CAROLYN], ["elder_sign"]);
  s.player.horror = 2;
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.player.horror, 1);
  assert.equal(s.decision?.title, "Carolyn Fern", "her own ability answers");
  s = choose(s, "discover");
  assert.equal(s.test?.modifier, 1);
  s = step(s, { type: "resolve" });
  assert.equal(s.player.clues, 2, "one from her ability, one from the test");
  // With two hurt investigators she chooses.
  let t = ready([CAROLYN, JOE], ["elder_sign"]);
  t.player.horror = 1;
  member(t, JOE).horror = 1;
  t = step(t, { type: "act", kind: "investigate" });
  t = step(t, { type: "reveal" });
  assert.equal(t.decision?.title, "Carolyn’s elder sign");
  t = choose(t, JOE);
  assert.equal(member(t, JOE).horror, 0);
});

test("Experimental Psychology tests intellect (2) to heal 1 horror, and can then boost the healed investigator", () => {
  // "[action]: Test intellect (2). If you succeed, heal 1 horror from an
  // investigator or Ally asset at your location. [reaction] After you heal
  // horror from an investigator, exhaust Experimental Psychology: That
  // investigator gets +2 skill value to their next skill test this round."
  let s = ready([CAROLYN, JOE]);
  const psych = equip(s, PSYCH);
  member(s, JOE).horror = 2;
  s = step(s, { type: "act", kind: "psychology", target: psych.id });
  assert.equal(s.player.actions, 2);
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.difficulty, 2);
  s = finishTest(s);
  assert.equal(member(s, JOE).horror, 1, "the only hurt target is healed");
  assert.equal(s.decision?.title, "Choose healing reaction order");
  s = choose(
    s,
    s.decision!.choices.find((c) => /Experimental/.test(c.label))!.id,
  );
  s = choose(s, "boost");
  assert.equal(inPlay(s, PSYCH)!.exhausted, true);
  assert.equal(s.decision?.title, "Carolyn Fern");
  s = choose(s, "skip");
  assert.equal(member(s, JOE).flags.psych, 2);
  // Joe's next test gets +2, once.
  s = step(s, { type: "endTurn" });
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(s.player.code, JOE);
  assert.equal(s.test!.bonus, 2);
  assert.equal(member(s, JOE).flags.psych, undefined);
  // The action provokes attacks of opportunity.
  let t = ready();
  const again = equip(t, PSYCH);
  enemy(t, CANTOR);
  t = step(t, { type: "act", kind: "psychology", target: again.id });
  assert.equal(t.player.damage, 1);
});

test("Unbroken Web may take the clues Carolyn would discover as horror, and costs 2 experience while it stays", () => {
  // "Revelation - Put this card into play in your threat area. [reaction] When
  // you would discover any number of clues: Place that much horror on Unbroken
  // Web, instead. Then, discard this card if there is 4 or more horror on it.
  // Forced - When the game ends or you are eliminated: You earn 2 fewer
  // experience."
  let s = ready();
  s.player.deck.unshift({ id: id(), code: WEB });
  s = step(s, { type: "act", kind: "draw" });
  assert.deepEqual(s.player.threats, [WEB]);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  assert.equal(s.decision?.title, "Unbroken Web");
  s = choose(s, "web");
  assert.equal(s.player.clues, 0);
  assert.equal(here(s).clues, 6, "the clues stay on the location");
  assert.equal(s.player.flags.game_web, 1);
  s = resolve(s, { kind: "discover", amount: 2 });
  s = choose(s, "discover");
  assert.equal(s.player.clues, 2);
  s = resolve(s, { kind: "discover", amount: 3 });
  s = choose(s, "web");
  assert.deepEqual(s.player.threats, [], "4 horror: discarded");
  assert.ok(s.player.discard.some((c) => c.code === WEB));
  assert.equal(s.player.flags.game_web, undefined);

  const xp = (web: boolean) => {
    let t = ready();
    if (web) t.player.threats = [WEB];
    t = resolve(t, { kind: "finish", source: "saved" });
    return t.player.xp;
  };
  assert.equal(xp(false) - xp(true), 2);
});

test("Lethal Curiosity tests willpower (4); each failed point costs 1 damage or 1 clue", () => {
  // "Revelation - Test willpower (4). For each point you fail by, you must
  // either take 1 damage or place 1 of your clues on your location."
  let s = ready([CAROLYN], ["-2"]);
  s.player.clues = 1;
  s.player.deck.unshift({ id: id(), code: CURIOSITY });
  s = step(s, { type: "act", kind: "draw" });
  assert.equal(s.test!.title, "Lethal Curiosity");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Lethal Curiosity");
  assert.match(s.decision!.description, /3 points failed/);
  s = choose(s, "clue");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["damage"],
    "with no clue left only damage remains",
  );
  s = choose(s, "damage");
  s = choose(s, "damage");
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.clues, 0);
  assert.equal(here(s).clues, 7);
  assert.ok(s.player.discard.some((c) => c.code === CURIOSITY));
});

test("Dreamer's Chronicle gives the first card Carolyn commits a wild icon and trades 1 horror for a clue", () => {
  // "Uses (4 secrets). [action] Spend 1 secret: Investigate (intellect). The
  // first card you commit to this investigation gains [wild]. If you succeed,
  // you may take 1 horror to discover 1 additional clue at your location."
  let s = ready();
  const book = equip(s, CHRONICLE);
  const [truths, other] = give(s, TRUTHS, TRUTHS);
  s = step(s, { type: "act", kind: "investigate", source: book.id });
  assert.equal(inPlay(s, CHRONICLE)!.uses, 3);
  assert.equal(commitValue(s, truths.id), 1, "no intellect icon, but wild");
  s = step(s, { type: "commit", id: truths.id });
  assert.equal(commitValue(s, truths.id), 1);
  assert.equal(commitValue(s, other.id), 0, "only the first card");
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  assert.equal(s.decision?.title, "Dreamer’s Chronicle");
  s = choose(s, "horror");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.clues, 2);
  // A basic investigation gives no wild icon.
  let t = ready();
  const [plain] = give(t, TRUTHS);
  t = step(t, { type: "act", kind: "investigate" });
  assert.equal(commitValue(t, plain.id), 0);
});

test("Occult Records heals 2 horror between actions, then a failed willpower test discards a random card", () => {
  // "Uses (3 secrets). [fast] During your turn, spend 1 secret and exhaust
  // Occult Records: Heal 2 horror from an investigator at your location. Then,
  // test willpower (2). If you fail, discard 1 card at random from your hand."
  let s = ready([CAROLYN], ["auto_fail"]);
  const records = equip(s, RECORDS);
  give(s, TRUTHS);
  s.player.horror = 3;
  s.locations.find((l) => l.code === s.player.location)!.clues = 0;
  s = raw(s, { type: "openWindow" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const option = fastOptions(s).find((o) => o.id.includes("occult:"));
  assert.ok(option, "offered in a player window during her turn");
  s = step(s, { type: "fast", id: option!.id });
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, RECORDS)!.uses, 2);
  assert.equal(inPlay(s, RECORDS)!.exhausted, true);
  assert.equal(s.test!.title, "Occult Records");
  s = finishTest(s);
  assert.equal(s.player.hand.length, 0, "the failed test discards a card");
  assert.equal(s.player.actions, 3, "no action was spent");
  assert.match(canAct(s, "occultRecords", records.id)!, /exhausted/);
});

test("Private Practice gains 1 resource after Carolyn heals horror, and only one copy may be in play", () => {
  // "Limit 1 per investigator. [reaction] After you heal 1 or more horror,
  // exhaust Private Practice: Gain 1 resource."
  let s = ready();
  equip(s, PRACTICE);
  const [second] = give(s, PRACTICE);
  assert.equal(canPlay(s, second.id), "Limit 1 per investigator.");
  s.player.horror = 1;
  s.locations.find((l) => l.code === s.player.location)!.clues = 0;
  s = resolve(s, { kind: "heal", horror: 1 });
  assert.equal(s.decision?.title, "Private Practice");
  s = choose(s, "gain");
  assert.equal(s.player.resources, 11);
  assert.equal(inPlay(s, PRACTICE)!.exhausted, true);
});

test("Psychology Student may heal 2 horror when it enters play", () => {
  // "[reaction] After you play Psychology Student: Heal 2 horror from an
  // investigator or Ally asset at your location."
  let s = ready([CAROLYN, JOE]);
  const [student] = give(s, STUDENT);
  member(s, JOE).horror = 3;
  s.locations.find((l) => l.code === s.player.location)!.clues = 0;
  s = step(s, { type: "play", id: student.id });
  assert.equal(s.decision?.title, "Psychology Student");
  s = choose(s, JOE);
  assert.equal(member(s, JOE).horror, 1);
  // With nobody hurt, nothing is asked.
  let t = ready();
  const [calm] = give(t, STUDENT);
  t = step(t, { type: "play", id: calm.id });
  assert.equal(t.decision, null);
  assert.ok(inPlay(t, STUDENT));
});

test("Scroll of the Pharaohs deals 1 horror, and its last secret draws 3 cards into the campaign log", () => {
  // "Uses (4 secrets). [action] Spend 1 secret and exhaust Scroll of the
  // Pharaohs: Deal 1 horror to an investigator or Ally asset at your
  // location. Then, if there are no secrets on Scroll of the Pharaohs, discard
  // it, draw 3 cards, and record "you have unearthed the secrets of the
  // Pharaohs" in your campaign log."
  let s = ready([CAROLYN, JOE]);
  const scroll = equip(s, SCROLL, { uses: 1 });
  s = step(s, { type: "act", kind: "scroll", target: scroll.id });
  assert.equal(s.decision?.title, "Scroll of the Pharaohs");
  s = choose(s, JOE);
  assert.equal(member(s, JOE).horror, 1);
  assert.equal(inPlay(s, SCROLL), undefined);
  assert.equal(s.player.hand.length, 3);
  assert.ok(
    s.campaign.notes.includes(
      "You have unearthed the secrets of the Pharaohs.",
    ),
  );
  // With secrets left it stays, exhausted.
  let t = ready();
  const full = equip(t, SCROLL);
  t = step(t, { type: "act", kind: "scroll", target: full.id });
  assert.equal(t.player.horror, 1, "alone, Carolyn is the only target");
  assert.equal(inPlay(t, SCROLL)!.uses, 3);
  assert.match(canAct(t, "scroll", full.id)!, /exhausted/);
});

test("University Archivist holds an extra Tome and searches the top 6 cards for one", () => {
  // "You have 1 additional hand slot, which can only be used to hold a Tome
  // asset. [reaction] After University Archivist enters play: Search the top 6
  // cards of your deck for a Tome asset and add it to your hand."
  let s = ready();
  const [archivist] = give(s, ARCHIVIST);
  const tome = { id: id(), code: SCROLL };
  s.player.deck.splice(2, 0, tome);
  s = step(s, { type: "play", id: archivist.id });
  assert.equal(s.decision?.title, "University Archivist");
  s = choose(s, "search");
  s = choose(s, tome.id);
  assert.ok(s.player.hand.some((c) => c.id === tome.id));
  equip(s, CHRONICLE);
  equip(s, FLASHLIGHT);
  s = step(s, { type: "play", id: tome.id });
  assert.equal(s.decision, null, "a third hand slot for a Tome");
  assert.equal(s.player.assets.length, 4);
  assert.ok(validSave(structuredClone(s)));
  // A second non-Tome hand asset still needs room.
  const [light] = give(s, FLASHLIGHT);
  s = step(s, { type: "play", id: light.id });
  assert.equal(s.decision?.title, "Make room for Hand-Crank Flashlight");
  s = choose(s, s.decision!.choices[0].id);
  // When the Archivist leaves play, the extra Tome must go.
  let t = ready();
  const keeper = equip(t, ARCHIVIST);
  equip(t, CHRONICLE);
  equip(t, SCROLL);
  equip(t, FLASHLIGHT);
  t = resolve(t, { kind: "discardAsset", id: keeper.id });
  assert.match(t.decision!.title, /^Make room for/);
  t = choose(t, t.decision!.choices[0].id);
  assert.equal(t.player.assets.length, 2);
});

test("Caustic Reaction fights with intellect +1 and deals +1 damage when Carolyn holds 2 clues", () => {
  // "Fight (intellect). You get +1 intellect for this attack. If you control
  // 2 or more clues, this attack deals +1 damage."
  let s = ready();
  const [caustic] = give(s, CAUSTIC);
  assert.equal(canPlay(s, caustic.id), "No enemy at your location.");
  const hound = enemy(s, HELLHOUND);
  s.player.clues = 2;
  s = step(s, { type: "play", id: caustic.id });
  assert.equal(s.player.damage, 0, "a Fight provokes no attack");
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.bonus, 1);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Unflappable evades with +2 agility and heals 1 horror when Carolyn holds 2 clues", () => {
  // "Evade (agility). You get +2 agility for this evasion. If you succeed and
  // you control 2 or more clues, heal 1 horror."
  let s = ready();
  const [card] = give(s, UNFLAPPABLE);
  const hound = enemy(s, HELLHOUND);
  s.player.clues = 2;
  s.player.horror = 2;
  s.locations.find((l) => l.code === s.player.location)!.clues = 0;
  s = step(s, { type: "play", id: card.id });
  assert.equal(s.test!.kind, "evade");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(s.player.horror, 1);
});

test("Preposterous Sketches draws 3 cards while a clue is on Carolyn's location", () => {
  let s = ready();
  const [sketches] = give(s, SKETCHES);
  here(s).clues = 0;
  assert.equal(canPlay(s, sketches.id), "No clue on your location.");
  here(s).clues = 1;
  s = step(s, { type: "play", id: sketches.id });
  assert.equal(s.player.hand.length, 3);
});

test("Psychoanalysis draws a revealed card or heals 2 horror and returns the cards in the chosen order", () => {
  // "Choose an investigator at your location and reveal the top 3 cards of
  // their deck. That investigator may choose to either draw 1 revealed card
  // and shuffle the rest into their deck, or heal 2 horror and return the
  // revealed cards to the top of their owner's deck in any order."
  const top = (t: GameState) => {
    const joe = member(t, JOE);
    const cards = [CAUSTIC, SKETCHES, TRUTHS].map((code) => ({
      id: id(),
      code,
    }));
    joe.deck.unshift(...cards);
    return cards;
  };
  let s = ready([CAROLYN, JOE]);
  const [play] = give(s, PSYCHOANALYSIS);
  const [a, b, c] = top(s);
  member(s, JOE).horror = 3;
  s = step(s, { type: "play", id: play.id });
  assert.equal(s.decision?.title, "Psychoanalysis");
  s = choose(s, JOE);
  assert.equal(s.player.code, JOE, "Joe chooses");
  s = choose(s, "heal");
  assert.equal(member(s, JOE).horror, 1);
  // The cards go back before the "after you heal" reactions resolve.
  assert.equal(s.decision?.title, "Psychoanalysis");
  s = choose(s, c.id);
  s = choose(s, a.id);
  assert.equal(s.decision?.title, "Carolyn Fern", "Carolyn healed him");
  s = choose(s, "skip");
  assert.deepEqual(
    member(s, JOE)
      .deck.slice(0, 3)
      .map((x) => x.id),
    [c.id, a.id, b.id],
  );

  let t = ready([CAROLYN, JOE]);
  const [again] = give(t, PSYCHOANALYSIS);
  const [, wanted] = top(t);
  t = step(t, { type: "play", id: again.id });
  t = choose(t, JOE);
  t = choose(t, wanted.id);
  assert.ok(member(t, JOE).hand.some((x) => x.id === wanted.id));
  assert.equal(member(t, JOE).deck.length, 10);
});

test("De-Escalate heals horror equal to an enemy's horror value without an attack of opportunity", () => {
  let s = ready();
  const [calm] = give(s, DEESCALATE);
  enemy(s, HELLHOUND);
  s.player.horror = 3;
  here(s).clues = 0;
  s = step(s, { type: "play", id: calm.id });
  assert.equal(s.player.horror, 2, "Hellhound's horror value is 1");
  assert.equal(s.player.damage, 0);
});

test("Insidious Truths may discard up to 2 cards for +2 combat and +1 damage each", () => {
  // "As an additional cost to play Insidious Truths, you may discard up to 2
  // cards from hand. Fight (combat). For each card discarded as part of this
  // card's cost, you get +2 combat and deal +1 damage for this attack."
  let s = ready();
  const [truths, x, y] = give(s, TRUTHS, SKETCHES, SKETCHES);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "play", id: truths.id });
  assert.equal(s.decision?.title, "Insidious Truths");
  s = choose(s, x.id);
  s = choose(s, y.id);
  assert.equal(s.test!.bonus, 4);
  assert.equal(s.test!.skill, "combat");
  s = finishTest(s);
  assert.equal(foe(s, hound), undefined, "1 + 2 damage defeats it");
  assert.equal(s.player.discard.length, 3);
});

test("Deduction, Establish Motive and Literary Analysis reward a successful test", () => {
  let s = ready();
  const book = equip(s, CHRONICLE, { uses: 2 });
  const insight = { id: id(), code: DEESCALATE };
  s.player.deck.splice(3, 0, insight);
  const [deduction, motive, literary] = give(s, DEDUCTION, MOTIVE, LITERARY);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s, deduction.id, motive.id, literary.id);
  // The three results resolve in the order Carolyn chooses.
  assert.equal(s.decision?.title, "Choose skill test result order");
  for (let n = 0; n < 8 && s.decision; n++) {
    const c = s.decision.choices;
    s = choose(s, (c.find((x) => x.id === insight.id) || c[0]).id);
  }
  assert.equal(s.player.clues, 2, "Deduction: 1 additional clue");
  assert.ok(
    s.player.hand.some((c) => c.id === insight.id),
    "drew the Insight event",
  );
  assert.equal(
    s.player.assets.find((a) => a.id === book.id)!.uses,
    3,
    "replenished up to its printed 4",
  );
});

test("review: Occult Records' test comes before the healing reactions, and needs someone hurt", () => {
  let s = ready([CAROLYN], ["-2"]);
  const records = equip(s, RECORDS);
  equip(s, PSYCH);
  give(s, TRUTHS);
  assert.equal(
    canAct(s, "occultRecords", records.id),
    "Nobody at your location has horror to heal.",
  );
  s.player.horror = 3;
  s = step(s, { type: "act", kind: "occultRecords", target: records.id });
  assert.equal(s.player.horror, 1);
  assert.equal(s.test?.title, "Occult Records", "the test comes first");
  assert.equal(s.test!.bonus, 0);
  s = finishTest(s);
  assert.equal(s.player.hand.length, 0, "3 - 2 fails against 2");
  assert.equal(s.decision?.title, "Choose healing reaction order");
});

test("review: a second University Archivist replaces the first without costing a Tome", () => {
  let s = ready();
  equip(s, ARCHIVIST);
  equip(s, SCROLL);
  equip(s, CHRONICLE);
  equip(s, RECORDS);
  const [second] = give(s, ARCHIVIST);
  s = step(s, { type: "play", id: second.id });
  assert.equal(s.decision?.title, "Make room for University Archivist");
  s = choose(s, s.decision!.choices[0].id);
  if (s.decision?.title === "University Archivist") s = choose(s, "skip");
  assert.equal(s.decision, null);
  assert.equal(
    s.player.assets.filter((a) => [SCROLL, CHRONICLE, RECORDS].includes(a.code))
      .length,
    3,
  );
});

test("review: the investigator who commits Literary Analysis chooses the Tome", () => {
  let s = ready([JOE, CAROLYN]);
  const carolyn = member(s, CAROLYN);
  const lit = { id: id(), code: LITERARY };
  carolyn.hand.push(lit);
  for (const code of [CHRONICLE, SCROLL])
    carolyn.assets.push({
      id: id(),
      code,
      exhausted: false,
      uses: 1,
      damage: 0,
      horror: 0,
    });
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s, lit.id);
  while (s.decision?.title === "Choose skill test result order")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Literary Analysis");
  assert.equal(s.player.code, CAROLYN);
});
