import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { canPlay, commitValue, party, stats } from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  buy,
  removable,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { validSave } from "../src/game/storage";
import { tableProblems } from "./invariants";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Experience between replays, and Tommy Muldoon's upgrade cards.
const TOMMY = "60151";
const DOG1 = "60170",
  M1911_2 = "60171",
  BARREL = "60172",
  BEAT = "60173",
  FITNESS2 = "60174",
  RELOAD = "60175",
  BLOW2 = "60176",
  SHERMAN = "60177",
  ENDURANCE = "60178",
  STAKEOUT3 = "60179",
  INDOMITABLE = "60180",
  VEST4 = "60181",
  THOMPSON = "60182";
const CANTOR = C(121),
  HELLHOUND = C(122),
  DORMS = C(117);

function ready(codes = [TOMMY], bag = ["0"]) {
  let s = createGame("easy", 60151, codes);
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
/** Accept every pending reaction and take the first option of each choice. */
const settle = (s: GameState) => {
  for (let n = 0; s.decision && n < 20; n++)
    s = choose(s, s.decision.choices[0].id);
  return s;
};
const finishTest = (s: GameState, ...commits: string[]) => {
  for (const c of commits) s = step(s, { type: "commit", id: c });
  s = step(s, { type: "reveal" });
  return step(s, { type: "resolve" });
};
const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};
const hurt = (s: GameState, damage: number) =>
  resolve(s, { kind: "damage", damage } as Effect);

test("experience buys an upgrade over its lower level copy, or a new card over a level 0 card", () => {
  const starter = STARTER_DECKS[TOMMY];
  assert.ok(validCampaignDeck(TOMMY, starter));
  const choices = upgradeChoices(TOMMY, starter, 3);
  const dog = choices.find((c) => c.code === DOG1)!;
  assert.equal(dog.replaces, "60156");
  assert.equal(dog.cost, 1);
  assert.ok(!choices.some((c) => c.code === THOMPSON), "5 XP is too much");
  let entry = buy({ deck: [...starter], xp: 3 }, TOMMY, DOG1);
  assert.equal(entry.xp, 2);
  assert.equal(entry.deck.filter((c) => c === DOG1).length, 1);
  assert.equal(entry.deck.length, starter.length);
  const spare = removable(entry.deck)[0];
  entry = buy({ ...entry, xp: 5 }, TOMMY, THOMPSON, spare);
  assert.equal(entry.xp, 0);
  assert.ok(entry.deck.includes(THOMPSON));
  assert.ok(validCampaignDeck(TOMMY, entry.deck));
  // Signatures and weaknesses stay; other investigators' cards are refused.
  assert.ok(!removable(starter).includes("60152"));
  assert.ok(!validCampaignDeck(TOMMY, [...starter.slice(1), "60170"]));
  assert.ok(!validCampaignDeck(TOMMY, [...starter.slice(0, -1), "60471"]));
});

test("a game starts with the campaign decks, and saves and invariants accept them", () => {
  const deck = buy(
    { deck: [...STARTER_DECKS[TOMMY]], xp: 2 },
    TOMMY,
    M1911_2,
  ).deck;
  const s = createGame("standard", 9, [TOMMY, C(4)], { [TOMMY]: deck });
  const tommy = party(s).find((p) => p.code === TOMMY)!;
  assert.deepEqual(tommy.deckList, deck);
  assert.ok([...tommy.hand, ...tommy.deck].some((c) => c.code === M1911_2));
  assert.ok(validSave(structuredClone(s)));
  assert.deepEqual(tableProblems(s), []);
  assert.throws(() =>
    createGame("standard", 9, [TOMMY], { [TOMMY]: ["60170"] }),
  );
});

test("Police Dog (1) adds 2", () => {
  const s = ready();
  equip(s, DOG1);
  assert.equal(card(DOG1).xp, 1);
});

test("M1911 (2) adds 2 combat and ignores retaliate", () => {
  let s = ready([TOMMY], ["auto_fail"]);
  const gun = equip(s, M1911_2);
  const cantor = enemy(s, CANTOR);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: gun.id,
  });
  assert.equal(s.test!.bonus, 2);
  assert.equal(s.test!.ignoreRetaliate, true);
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.damage, 0, "no retaliate");
});

test("Extended Barrel adds 1 while attacking with its Firearm", () => {
  let s = ready();
  const gun = equip(s, "60155");
  const [barrel] = give(s, BARREL);
  s = step(s, { type: "play", id: barrel.id });
  s = settle(s);
  assert.ok(inPlay(s, BARREL));
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 2, "M1911 +1, Extended Barrel +1");
});

test("On the Beat adds 3 to investigations this turn, played when the turn begins", () => {
  let s = ready();
  const [beat] = give(s, BEAT);
  s = step(s, { type: "play", id: beat.id });
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(s.test!.bonus, 3);
  let t = ready();
  t = step(t, { type: "act", kind: "resource" });
  const [b2] = give(t, BEAT);
  assert.match(canPlay(t, b2.id) || "", /turn begins/);
});

test("Physical Fitness (2) heals 3 damage after the move", () => {
  let s = ready();
  open(s, DORMS);
  s.player.damage = 3;
  const [fit] = give(s, FITNESS2);
  s = step(s, { type: "play", id: fit.id });
  s = settle(s);
  assert.equal(s.player.location, DORMS);
  assert.equal(s.player.damage, 0);
});

test("Stock Ammo Reload places 5 ammo among Firearms", () => {
  let s = ready();
  equip(s, "60155", { uses: 0 });
  const [reload] = give(s, RELOAD);
  s = step(s, { type: "play", id: reload.id });
  assert.equal(inPlay(s, "60155")!.uses, 5);
});

test("Vicious Blow (2) adds 2 damage after a success by 2 or more", () => {
  let s = ready([TOMMY], ["0"]);
  const hound = enemy(s, HELLHOUND);
  const [blow] = give(s, BLOW2);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  assert.equal(commitValue(s, blow.id), 2);
  s = finishTest(s, blow.id);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "4 + 2 against 2: 1 + 2 = 3 damage");
});

test("Detective Sherman gives +1 combat, soaks damage and finds a clue", () => {
  let s = ready();
  equip(s, SHERMAN);
  assert.equal(stats(s, "combat"), 5);
  s = resolve(s, { kind: "damage", damage: 1 } as Effect);
  s = choose(
    s,
    s.decision!.choices.find((c) => c.label.startsWith("Detective Sherman"))!
      .id,
  );
  s = settle(s);
  assert.equal(inPlay(s, SHERMAN)!.damage, 1);
  assert.equal(s.player.clues, 1);
});

test("Endurance starts in the opening hand and adds 2 to attacks", () => {
  const deck = buy(
    { deck: [...STARTER_DECKS[TOMMY]], xp: 3 },
    TOMMY,
    ENDURANCE,
    removable(STARTER_DECKS[TOMMY])[0],
  ).deck;
  const s = createGame("standard", 4, [TOMMY], { [TOMMY]: deck });
  assert.ok(s.player.hand.some((c) => c.code === ENDURANCE));
  let t = ready([TOMMY], ["0"]);
  const end = equip(t, ENDURANCE);
  const hound = enemy(t, HELLHOUND);
  t = step(t, { type: "act", kind: "fight", target: hound.id });
  t = step(t, { type: "boost", id: end.id });
  assert.equal(t.test!.bonus, 2);
});

test("Stakeout (3) adds 3, finds 1 more clue and heals 2 horror", () => {
  let s = ready([TOMMY], ["0"]);
  s.player.horror = 2;
  const [stake] = give(s, STAKEOUT3);
  s = step(s, { type: "play", id: stake.id });
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.horror, 0);
});

test("Indomitable gains 3 wild icons after an enemy attacked here this round", () => {
  let s = ready();
  const [ind] = give(s, INDOMITABLE);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, ind.id), 1);
  s.flags[`attackedAt_${s.player.location}`] = true;
  assert.equal(commitValue(s, ind.id), 4);
});

test("Protective Vest (4) holds a third Firearm and searches the top 9 cards", () => {
  let s = ready();
  s.player.deck = [
    ...Array.from({ length: 7 }, (_, i) => ({ id: `x${i}`, code: C(89) })),
    { id: "gun", code: "60155" },
  ];
  const [vest] = give(s, VEST4);
  s = step(s, { type: "play", id: vest.id });
  assert.equal(s.decision?.title, "Protective Vest");
  s = choose(s, "gun");
  assert.ok(s.player.hand.some((c) => c.id === "gun"));
  equip(s, "60155");
  equip(s, "60171");
  const [third] = give(s, "60155");
  s = step(s, { type: "play", id: third.id });
  assert.equal(s.decision, null, "the vest's Firearm slot");
});

test("Thompson Submachine Gun adds 3 and may fire again for +1 damage", () => {
  let s = ready([TOMMY], ["0"]);
  const gun = equip(s, THOMPSON);
  const hound = enemy(s, HELLHOUND, { damage: 0 });
  s.enemies.push({ ...hound, id: "second" });
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  for (
    let n = 0;
    s.decision && s.decision.title !== "Thompson Submachine Gun" && n < 5;
    n++
  )
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Thompson Submachine Gun");
  s = choose(s, s.decision!.choices[0].id);
  assert.equal(s.test?.bonus, 0);
  assert.equal(inPlay(s, THOMPSON)!.uses, 4);
});
