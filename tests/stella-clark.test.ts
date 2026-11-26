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

// Stella Clark's starter deck, card by card, against small chaos bags.
const STELLA = "60501";
const RAIN = "60502",
  MISTS = "60503",
  ATYCHIPHOBIA = "60504",
  DERRINGER = "60505",
  GRIMM = "60506",
  KEYRING = "60507",
  GRANNY = "60508",
  RAVEN = "60509",
  RABBIT = "60510",
  SCRAPPER = "60511",
  WILL = "60512",
  TEST_OF_WILL = "60513",
  DUMB_LUCK = "60514",
  GRIT = "60515",
  LIVE = "60516",
  LOOK = "60517",
  OOPS = "60518",
  HEART = "60519";
const CANTOR = C(121),
  HELLHOUND = C(122),
  DORMS = C(117);

function ready(codes = [STELLA], bag = ["0"]) {
  let s = createGame("easy", 60501, codes);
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

const skipUntil = (s: GameState, title: string) => {
  for (let n = 0; s.decision && s.decision.title !== title && n < 10; n++)
    s = choose(s, s.decision.choices.at(-1)!.id);
  return s;
};

test("Stella Clark is a Survivor with 8 health, 8 sanity and her released 35-card deck", () => {
  const st = card(STELLA);
  assert.deepEqual(
    [st.skill_willpower, st.skill_intellect, st.skill_combat, st.skill_agility],
    [3, 2, 3, 4],
  );
  const s = ready();
  assert.equal(health(s), 8);
  assert.equal(sanity(s), 8);
  const deck = STARTER_DECKS[STELLA];
  assert.equal(deck.length, 35);
  assert.equal(deck.filter((c) => c === RAIN).length, 3);
  assert.deepEqual(
    CLASS_TEAMS.survivor.map((m) => m.code),
    ["12013", "60551", STELLA],
  );
});

test("Stella takes an additional action after failing, once per round", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Stella Clark");
  s = choose(s, "yes");
  s = settle(s);
  assert.equal(s.player.actions, 3);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Stella Clark");
  assert.notEqual(s.decision?.title, "Stella Clark");
});

test("Stella's elder sign may fail the test to heal 1 damage and 1 horror", () => {
  let s = ready([STELLA], ["elder_sign"]);
  s.player.damage = 1;
  s.player.horror = 1;
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Stella’s elder sign");
  s = choose(s, "fail");
  assert.equal(s.test!.success, false);
  s = step(s, { type: "resolve" });
  s = settle(s);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
});

test("Neither Rain nor Snow cancels the effects of a failed test", () => {
  let s = ready([STELLA], ["tablet"]);
  s.player.flags.stella = true;
  const [rain] = give(s, RAIN);
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 9,
    title: "Fixture",
    source: "agenda2",
  } as Effect);
  assert.equal(commitValue(s, rain.id), 3);
  s = finishTest(s, rain.id);
  s = settle(s);
  assert.equal(
    s.player.damage,
    0,
    "neither the tablet nor the agenda's damage",
  );
});

test("Called by the Mists hurts on difficulty 4 or more; Atychiphobia costs horror on a failure", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.threats = [MISTS, ATYCHIPHOBIA];
  s.player.flags.stella = true;
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 4,
    title: "Fixture",
  } as Effect);
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(canAct(s, "removeThreat", MISTS), null);
});

test(".18 Derringer gets +2 and +1 damage, and keeps its ammo on a failure", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  const gun = equip(s, DERRINGER);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  s = settle(s);
  assert.equal(inPlay(s, DERRINGER)!.uses, 2);
});

test("Grimm's Fairy Tales heal 1 horror after a failure by 2 or more", () => {
  let s = ready([STELLA], ["-8"]);
  s.player.flags.stella = true;
  s.player.horror = 1;
  equip(s, GRIMM);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Grimm's Fairy Tales");
  s = choose(s, "heal");
  s = settle(s);
  assert.equal(s.player.horror, 0);
  assert.equal(inPlay(s, GRIMM)!.uses, 3);
});

test("Old Keyring lowers the shroud by 2 and loses a key on success", () => {
  let s = ready([STELLA], ["0"]);
  const keys = equip(s, KEYRING, { uses: 1 });
  s = step(s, { type: "act", kind: "investigate", source: keys.id });
  assert.equal(s.test!.difficulty, 0);
  s = finishTest(s);
  s = settle(s);
  assert.equal(inPlay(s, KEYRING), undefined, "the last key: discarded");
});

test("Granny Orne gives +1 willpower and changes how much a test fails by", () => {
  let s = ready([STELLA], ["-3"]);
  s.player.flags.stella = true;
  equip(s, GRANNY);
  assert.equal(stats(s, "willpower"), 4);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Granny Orne");
  s = choose(s, "less");
  assert.equal(s.test!.success, false);
  assert.equal(inPlay(s, GRANNY)!.exhausted, true);
});

test("Mysterious Raven trades itself and 1 horror for a clue", () => {
  let s = ready();
  const raven = equip(s, RAVEN);
  s = step(s, { type: "act", kind: "raven", target: raven.id });
  s = settle(s);
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, RAVEN), undefined);
});

test("Rabbit's Foot from Stella's deck draws after a failure", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  equip(s, RABBIT);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Rabbit’s Foot");
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 1);
});

test("Scrapper adds 1 combat or agility for 1 resource", () => {
  let s = ready();
  const scrap = equip(s, SCRAPPER);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = step(s, { type: "boost", id: scrap.id });
  assert.equal(s.test!.bonus, 1);
});

test("Will to Survive skips the chaos token of her next test this turn", () => {
  let s = ready([STELLA], ["auto_fail"]);
  const [will] = give(s, WILL);
  s = step(s, { type: "play", id: will.id });
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.deepEqual(s.test!.tokens, []);
  assert.equal(s.test!.success, true);
});

test("A Test of Will cancels a treachery's revelation on a success", () => {
  let s = ready([STELLA], ["0"]);
  give(s, TEST_OF_WILL);
  s.encounterDeck.unshift(C(128));
  s = resolve(s, { kind: "encounter" } as Effect);
  assert.equal(s.decision?.title, "A Test of Will");
  s = choose(s, STELLA);
  assert.equal(s.test?.title, "A Test of Will");
  s = finishTest(s);
  s = settle(s);
  assert.ok(s.encounterDiscard.includes(C(128)));
  assert.equal(s.player.resources, 9);
});

test("Dumb Luck puts a non-Elite enemy on top of the encounter deck after a near miss", () => {
  let s = ready([STELLA], ["-1"]);
  s.player.flags.stella = true;
  const hound = enemy(s, HELLHOUND);
  give(s, DUMB_LUCK);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  s = finishTest(s);
  s = skipUntil(s, "Dumb Luck");
  s = choose(s, "play");
  s = settle(s);
  assert.equal(foe(s, hound), undefined);
  assert.equal(s.encounterDeck[0], HELLHOUND);
});

test("Grit Your Teeth adds 1 to each skill for the round after a failure", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  give(s, GRIT);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Grit Your Teeth");
  s = choose(s, "play");
  s = settle(s);
  assert.equal(stats(s, "agility"), 5);
});

test("Live and Learn attempts a failed test again with +2", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  give(s, LIVE);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Live and Learn");
  s = choose(s, "play");
  s = settle(s);
  assert.equal(s.test?.kind, "investigate");
  assert.equal(s.test!.bonus, 2);
});

test("“Look what I found!” from Stella's deck discovers 2 clues after a near miss", () => {
  let s = ready([STELLA], ["-1"]);
  s.player.flags.stella = true;
  give(s, LOOK);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  s = skipUntil(s, "Look what I found!");
  s = choose(s, "play");
  s = settle(s);
  assert.equal(s.player.clues, 2);
});

test("Oops! sends a missed attack's damage to another enemy here", () => {
  let s = ready([STELLA], ["-2"]);
  s.player.flags.stella = true;
  const hound = enemy(s, HELLHOUND);
  const cantor = enemy(s, CANTOR, { engaged: false, engagedWith: undefined });
  give(s, OOPS);
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  s = skipUntil(s, "Oops!");
  s = choose(s, cantor.id);
  s = settle(s);
  assert.equal(foe(s, cantor)!.damage, 1);
  assert.equal(foe(s, hound)!.damage, 0);
});

test("Take Heart may join any test and pays out on a failure", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  const [heart] = give(s, HEART);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: heart.id });
  assert.ok(s.test!.committed.includes(heart.id));
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.resources, 12);
  assert.equal(s.player.hand.length, 2);
  assert.ok(validSave(structuredClone(s)));
});

test("Called by the Mists and Atychiphobia go to the threat area when drawn", () => {
  let s = ready();
  for (const code of [MISTS, ATYCHIPHOBIA]) {
    s.player.hand.push({ id: code, code });
    s = resolve(s, { kind: "drawnCard", id: code, code } as Effect);
  }
  assert.deepEqual(s.player.threats, [MISTS, ATYCHIPHOBIA]);
});

test("Granny Orne moves the margin by one and never heals Stella", () => {
  let s = ready([STELLA], ["-3"]);
  s.player.flags.stella = true;
  s.player.damage = 2;
  equip(s, GRANNY);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = choose(s, "less");
  assert.equal(s.test!.margin, -1, "2 - 3 against 2 fails by 2; by 1 less");
  assert.equal(s.test!.success, false);
  s = step(s, { type: "resolve" });
  s = settle(s);
  assert.equal(s.player.damage, 2);
});

test("Neither Rain nor Snow also stops a retaliate attack", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  const [rain] = give(s, RAIN);
  const cantor = enemy(s, CANTOR);
  s = step(s, { type: "act", kind: "fight", target: cantor.id });
  s = finishTest(s, rain.id);
  s = settle(s);
  assert.equal(s.player.damage, 0);
});

test("two Grit Your Teeth add 2 to each skill", () => {
  let s = ready([STELLA], ["auto_fail"]);
  s.player.flags.stella = true;
  give(s, GRIT, GRIT);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  for (let n = 0; s.decision && n < 10; n++)
    s = choose(
      s,
      s.decision.title === "Grit Your Teeth"
        ? "play"
        : s.decision.choices.at(-1)!.id,
    );
  assert.equal(stats(s, "agility"), 6);
});

test("Called by the Mists hurts before cards are committed", () => {
  let s = ready([STELLA], ["0"]);
  s.player.threats = [MISTS];
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 4,
    title: "Fixture",
  } as Effect);
  assert.equal(s.test?.stage, "commit");
  assert.equal(s.player.damage, 1);
});
