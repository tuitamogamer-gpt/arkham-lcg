import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  health,
  party,
  sanity,
  stats,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { CLASS_TEAMS } from "../src/game/classTeam";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Harvey Walters's starter deck, card by card, against small chaos bags.
const HARVEY = "60201";
const VAULT = "60202",
  THRICE = "60203",
  OBSESSIVE = "60204",
  ENLIGHTEN = "60205",
  CELAENO = "60206",
  DISC = "60207",
  ENCYCLOPEDIA = "60208",
  FEED = "60209",
  FORBIDDEN = "60210",
  HIGHER = "60211",
  LAB = "60212",
  WHITTON = "60213",
  OIL = "60214",
  CRYPTIC = "60215",
  EXTENSIVE = "60216",
  INVOCATION = "60217",
  SKETCHES = "60218",
  DEDUCTION = "60219";
const CANTOR = C(121),
  HELLHOUND = C(122),
  DORMS = C(117);
const filler = (s: GameState, n: number) =>
  give(s, ...Array.from({ length: n }, () => C(89)));

function ready(codes = [HARVEY], bag = ["0"]) {
  let s = createGame("easy", 60201, codes);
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

test("Harvey Walters is a Seeker with 7 health, 8 sanity and his released 33-card deck", () => {
  const h = card(HARVEY);
  assert.deepEqual(
    [h.skill_willpower, h.skill_intellect, h.skill_combat, h.skill_agility],
    [4, 5, 1, 2],
  );
  const s = ready();
  assert.equal(health(s), 7);
  assert.equal(sanity(s), 8);
  const deck = STARTER_DECKS[HARVEY];
  assert.equal(deck.length, 33);
  for (let n = 60205; n <= 60219; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  assert.deepEqual(
    CLASS_TEAMS.seeker.map((m) => m.code),
    ["12004", "60251", HARVEY],
  );
});

test("Harvey lets an investigator at his location draw 1 more card, once per round", () => {
  let s = ready();
  s = step(s, { type: "act", kind: "draw" });
  assert.equal(s.decision?.title, "Harvey Walters");
  s = choose(s, "draw");
  s = settle(s);
  assert.equal(s.player.hand.length, 2);
  s = step(s, { type: "act", kind: "draw" });
  s = settle(s);
  assert.equal(s.player.hand.length, 3, "once per round");
  assert.ok(validSave(structuredClone(s)));
});

test("Harvey's elder sign is +1 and draws 1 card", () => {
  let s = ready([HARVEY], ["elder_sign"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 1);
  s = step(s, { type: "resolve" });
  s = settle(s);
  assert.ok(s.player.hand.length >= 1);
});

test("Vault of Knowledge raises the hand size and draws after a successful investigation", () => {
  let s = ready([HARVEY], ["0"]);
  equip(s, VAULT);
  s.player.flags.harvey = true;
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Vault of Knowledge")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, HARVEY);
  s = settle(s);
  assert.equal(s.player.hand.length, 1);
  assert.equal(inPlay(s, VAULT)!.exhausted, true);
});

test("Thrice-Damned Curiosity deals 1 damage for every 3 cards in hand", () => {
  let s = ready();
  filler(s, 7);
  s.player.hand.push({ id: "t", code: THRICE });
  s = resolve(s, { kind: "drawnCard", id: "t", code: THRICE } as Effect);
  s = settle(s);
  assert.equal(s.player.damage, 2);
  assert.ok(s.player.discard.some((c) => c.id === "t"));
});

test("Obsessive discards a random card when Harvey's turn begins, and 2 actions discard it", () => {
  let s = ready();
  s.player.threats = [OBSESSIVE];
  s.player.turnStarted = false;
  filler(s, 3);
  s = step(s, { type: "act", kind: "resource" });
  s = settle(s);
  assert.equal(s.player.hand.length, 2);
  assert.equal(canAct(s, "removeThreat", OBSESSIVE), null);
});

test("Arcane Enlightenment adds a Tome hand slot", () => {
  let s = ready();
  equip(s, ENLIGHTEN);
  equip(s, CELAENO);
  equip(s, FORBIDDEN);
  const [tome] = give(s, ENCYCLOPEDIA);
  s = step(s, { type: "play", id: tome.id });
  assert.equal(s.decision, null, "the third Tome takes the extra slot");
  assert.ok(inPlay(s, ENCYCLOPEDIA));
});

test("Celaeno Fragments grow with the hand", () => {
  const s = ready();
  equip(s, CELAENO);
  assert.equal(stats(s, "intellect"), 5);
  filler(s, 5);
  assert.equal(stats(s, "intellect"), 6);
  filler(s, 5);
  assert.equal(stats(s, "willpower"), 5);
  filler(s, 5);
  assert.equal(stats(s, "intellect"), 7);
});

test("Disc of Itzamna evades or damages a non-Elite enemy that spawns at Harvey's location", () => {
  let s = ready();
  equip(s, DISC);
  s.encounterDeck.unshift(HELLHOUND);
  s = resolve(s, { kind: "encounter" } as Effect);
  while (s.decision && s.decision.title !== "Disc of Itzamna")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "damage");
  s = settle(s);
  assert.equal(s.enemies.find((e) => e.code === HELLHOUND)!.damage, 2);
  assert.equal(inPlay(s, DISC), undefined);
});

test("Encyclopedia gives an investigator +2 to a skill until the end of the phase", () => {
  let s = ready();
  const ency = equip(s, ENCYCLOPEDIA);
  s = step(s, { type: "act", kind: "encyclopedia", target: ency.id });
  s = choose(s, `${HARVEY}:combat`);
  assert.equal(stats(s, "combat"), 3);
  assert.equal(inPlay(s, ENCYCLOPEDIA)!.uses, 4);
});

test("Feed the Mind draws 1 card for each point of success, up to 3", () => {
  let s = ready([HARVEY], ["0"]);
  s.player.flags.harvey = true;
  const feed = equip(s, FEED);
  s = step(s, { type: "act", kind: "feedMind", target: feed.id });
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.hand.length, 3, "5 against 1: by 4, capped at 3");
});

test("Forbidden Tome draws 1 card", () => {
  let s = ready();
  s.player.flags.harvey = true;
  const tome = equip(s, FORBIDDEN);
  s = step(s, { type: "act", kind: "forbiddenTome", target: tome.id });
  s = settle(s);
  assert.equal(s.player.hand.length, 1);
  assert.equal(inPlay(s, FORBIDDEN)!.uses, 4);
});

test("Higher Education boosts willpower or intellect only with 5 or more cards in hand", () => {
  let s = ready([HARVEY], ["0"]);
  const higher = equip(s, HIGHER);
  s = step(s, { type: "act", kind: "investigate" });
  const before = s.test!.bonus;
  s = step(s, { type: "boost", id: higher.id });
  assert.equal(s.test!.bonus, before, "4 cards: not yet");
  filler(s, 5);
  s = step(s, { type: "boost", id: higher.id });
  assert.equal(s.test!.bonus, before + 1);
});

test("Laboratory Assistant draws 2 cards when it enters play", () => {
  let s = ready();
  s.player.flags.harvey = true;
  const [lab] = give(s, LAB);
  s = step(s, { type: "play", id: lab.id });
  s = settle(s);
  assert.equal(s.player.hand.length, 2);
});

test("Whitton Greene gives +1 intellect with a Tome and searches after a location is revealed", () => {
  let s = ready();
  equip(s, WHITTON);
  assert.equal(stats(s, "intellect"), 5);
  equip(s, FORBIDDEN);
  assert.equal(stats(s, "intellect"), 6);
  s.player.deck = [{ id: "tome", code: CELAENO }, ...s.player.deck];
  open(s, DORMS).revealed = false;
  s = step(s, { type: "act", kind: "move", target: DORMS });
  while (s.decision && s.decision.title !== "Whitton Greene")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "search");
  s = choose(s, "tome");
  s = settle(s);
  assert.ok(s.player.hand.some((c) => c.id === "tome"));
});

test("Burning the Midnight Oil gains 2 resources and investigates", () => {
  let s = ready();
  const [oil] = give(s, OIL);
  s = step(s, { type: "play", id: oil.id });
  assert.equal(s.player.resources, 12);
  assert.equal(s.test?.kind, "investigate");
});

test("Cryptic Writings may be played for free when drawn during Harvey's turn", () => {
  let s = ready();
  s.player.flags.harvey = true;
  s.player.deck = [{ id: "cw", code: CRYPTIC }, ...s.player.deck];
  s = step(s, { type: "act", kind: "draw" });
  assert.equal(s.decision?.title, "Cryptic Writings");
  s = choose(s, "play");
  s = settle(s);
  assert.equal(s.player.resources, 12);
  assert.ok(s.player.discard.some((c) => c.id === "cw"));
});

test("Extensive Research costs 1 less for each other card in hand and discovers 2 clues", () => {
  let s = ready();
  s.player.resources = 2;
  const [research] = give(s, EXTENSIVE);
  assert.match(canPlay(s, research.id) || "", /resources/);
  filler(s, 10);
  assert.equal(canPlay(s, research.id), null);
  s = step(s, { type: "play", id: research.id });
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.clues, 2);
});

test("Occult Invocation discards up to 2 cards for +1 intellect and +1 damage each", () => {
  let s = ready([HARVEY], ["0"]);
  const hound = enemy(s, HELLHOUND);
  const [inv] = give(s, INVOCATION);
  filler(s, 2);
  s = step(s, { type: "play", id: inv.id });
  s = choose(s, "2");
  s = settle(s);
  assert.equal(s.test!.skill, "intellect");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "1 + 2 damage");
});

test("Preposterous Sketches needs a clue here and draws 3 cards", () => {
  let s = ready();
  s.player.flags.harvey = true;
  const [sketch] = give(s, SKETCHES);
  s = step(s, { type: "play", id: sketch.id });
  s = settle(s);
  assert.equal(s.player.hand.length, 3);
  let t = ready();
  t.locations.find((l) => l.code === t.player.location)!.clues = 0;
  const [s2] = give(t, SKETCHES);
  assert.match(canPlay(t, s2.id) || "", /clue/);
});

test("Deduction discovers 1 additional clue on a successful investigation", () => {
  let s = ready([HARVEY], ["0"]);
  const [ded] = give(s, DEDUCTION);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, ded.id), 1);
  s = finishTest(s, ded.id);
  s = settle(s);
  assert.equal(s.player.clues, 2);
});

test("Obsessive resolves before Harvey pays for the card he plays first", () => {
  let s = ready();
  s.player.threats = [OBSESSIVE];
  s.player.turnStarted = false;
  const [lab] = give(s, LAB);
  s = step(s, { type: "play", id: lab.id });
  // His only card was discarded when the turn began: nothing was paid.
  assert.ok(s.player.discard.some((c) => c.id === lab.id));
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.actions, 3);
});

test("losing Arcane Enlightenment asks to make room for the third Tome", () => {
  let s = ready();
  const ae = equip(s, ENLIGHTEN);
  equip(s, CELAENO);
  equip(s, FORBIDDEN);
  equip(s, ENCYCLOPEDIA);
  s = resolve(s, { kind: "discardAsset", id: ae.id } as Effect);
  assert.match(s.decision?.title || "", /Make room/);
});

test("translating the Forbidden Tome is recorded in the campaign log", () => {
  let s = ready();
  s.player.flags.harvey = true;
  filler(s, 9);
  const tome = equip(s, FORBIDDEN, { uses: 1 });
  s = step(s, { type: "act", kind: "forbiddenTome", target: tome.id });
  while (s.decision && s.decision.title !== "Forbidden Tome")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "record");
  assert.ok(s.campaign.notes.includes("You have translated the tome."));
  assert.ok(validSave(structuredClone(s)));
});
