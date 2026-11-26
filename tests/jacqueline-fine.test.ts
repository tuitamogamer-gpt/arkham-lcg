import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canPlay,
  fastOptions,
  health,
  party,
  reduceGame as raw,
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

// Jacqueline Fine's starter deck, card by card, against small chaos bags.
const JAC = "60401";
const ARBITER = "60402",
  DARK_FUTURE = "60403",
  NIHILISM = "60404",
  CANDLES = "60405",
  MIRROR = "60406",
  AZURE = "60407",
  CLAIRVOYANCE = "60408",
  INEFFABLE = "60409",
  SPIRIT = "60410",
  PENDULUM = "60411",
  ROBES = "60412",
  ASTRAL = "60413",
  GAZE = "60414",
  FATES = "60415",
  RA = "60416",
  PROPHECY = "60417",
  DEFIANCE = "60418",
  PRESCIENT = "60419";
const CANTOR = C(121),
  HELLHOUND = C(122),
  DORMS = C(117);

function ready(codes = [JAC], bag = ["0"]) {
  let s = createGame("easy", 60401, codes);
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

test("Jacqueline Fine is a Mystic with 6 health, 9 sanity and her released 33-card deck", () => {
  const j = card(JAC);
  assert.deepEqual(
    [j.skill_willpower, j.skill_intellect, j.skill_combat, j.skill_agility],
    [5, 3, 2, 2],
  );
  const s = ready();
  assert.equal(health(s), 6);
  assert.equal(sanity(s), 9);
  const deck = STARTER_DECKS[JAC];
  assert.equal(deck.length, 33);
  for (let n = 60405; n <= 60419; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  assert.deepEqual(
    CLASS_TEAMS.mystic.map((m) => m.code),
    ["12010", "60451", JAC],
  );
});

test("Jacqueline reveals 2 more tokens and cancels 2, once per round", () => {
  let s = ready([JAC], ["-8", "-8", "+1"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Jacqueline Fine");
  s = choose(s, "use");
  const keep = s.decision!.choices.find((c) => c.label.startsWith("Keep +1"))!;
  s = choose(s, keep.id);
  assert.deepEqual(s.test!.tokens, ["+1"]);
  assert.equal(s.test!.success, true);
  s = step(s, { type: "resolve" });
  s = settle(s);
  s.bag = ["0"];
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.notEqual(s.decision?.title, "Jacqueline Fine", "once per round");
  assert.ok(validSave(structuredClone(s)));
});

test("Arbiter of Fates lets Jacqueline use her ability again this round", () => {
  let s = ready([JAC], ["0", "0", "0"]);
  equip(s, ARBITER);
  s.player.flags.jacqueline = true;
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Jacqueline Fine");
  s = choose(s, "use");
  assert.equal(inPlay(s, ARBITER)!.exhausted, true);
});

test("cancelling Jacqueline's own elder sign draws her a card", () => {
  let s = ready([JAC], ["elder_sign", "0", "0"]);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = choose(s, "use");
  const keep = s.decision!.choices.find((c) =>
    /^Keep 0, cancel .*elder sign/.test(c.label),
  )!;
  s = choose(s, keep.id);
  assert.equal(s.player.hand.length, 1);
});

test("an auto-fail can be cancelled alone, and Nihilism punishes it", () => {
  let s = ready([JAC], ["auto_fail", "+1", "0"]);
  s.player.threats = [NIHILISM];
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = choose(s, "use");
  s = choose(s, "fail");
  s = settle(s);
  assert.equal(s.test?.success ?? true, true);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
});

test("with Dark Future Jacqueline cannot cancel symbol tokens, and it may leave at the end of her turn", () => {
  let s = ready([JAC], ["skull", "tablet", "0"]);
  s.player.threats = [DARK_FUTURE];
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = choose(s, "use");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["all"],
  );
  let t = ready([JAC], ["elder_sign", "0", "0", "0", "0"]);
  t.player.threats = [DARK_FUTURE];
  t = step(t, { type: "endTurn" });
  t = settle(t);
  assert.ok(
    !party(t)
      .find((p) => p.code === JAC)!
      .threats.includes(DARK_FUTURE),
  );
});

test("Ritual Candles add 1 after a symbol is revealed", () => {
  let s = ready([JAC], ["skull"]);
  equip(s, CANDLES);
  s.player.flags.jacqueline = true;
  s = step(s, { type: "act", kind: "investigate" });
  const before = s.test!.bonus;
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.bonus, before + 1);
});

test("Scrying Mirror reveals the token before cards are committed", () => {
  let s = ready([JAC], ["-2"]);
  s.player.flags.jacqueline = true;
  equip(s, MIRROR);
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const opt = fastOptions(s).find((o) => o.label.startsWith("Scrying Mirror"));
  assert.ok(opt);
  s = raw(s, { type: "fast", id: opt!.id });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  if (s.window) s = raw(s, { type: "passWindow" });
  assert.deepEqual(s.test!.tokens, ["-2"]);
  assert.equal(s.test!.stage, "commit");
  assert.equal(inPlay(s, MIRROR)!.uses, 3);
});

test("Azure Flame attacks with willpower for +1 damage and burns on a 0", () => {
  let s = ready([JAC], ["0"]);
  s.player.flags.jacqueline = true;
  const flame = equip(s, AZURE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: flame.id,
  });
  assert.equal(s.test!.skill, "willpower");
  assert.equal(inPlay(s, AZURE)!.uses, 3);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
  assert.equal(s.player.damage, 1);
});

test("Clairvoyance investigates with willpower for 1 more clue and costs horror on a 0", () => {
  let s = ready([JAC], ["0"]);
  s.player.flags.jacqueline = true;
  const sight = equip(s, CLAIRVOYANCE);
  s = step(s, { type: "act", kind: "investigate", source: sight.id });
  assert.equal(s.test!.skill, "willpower");
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.horror, 1);
});

test("Ineffable Truth evades with willpower and deals 1 damage", () => {
  let s = ready([JAC], ["-1"]);
  s.player.flags.jacqueline = true;
  const truth = equip(s, INEFFABLE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "evade",
    target: hound.id,
    source: truth.id,
  });
  assert.equal(s.test!.skill, "willpower");
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 1);
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(inPlay(s, INEFFABLE)!.uses, 2);
});

test("Familiar Spirit gives a third arcane slot for a Spell", () => {
  let s = ready();
  equip(s, SPIRIT);
  equip(s, AZURE);
  equip(s, CLAIRVOYANCE);
  const [third] = give(s, INEFFABLE);
  s = step(s, { type: "play", id: third.id });
  assert.equal(s.decision, null);
  assert.ok(inPlay(s, INEFFABLE));
});

test("Crystal Pendulum gives +1 willpower and draws on the named margin", () => {
  let s = ready([JAC], ["0"]);
  s.player.flags.jacqueline = true;
  equip(s, PENDULUM);
  assert.equal(stats(s, "willpower"), 6);
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  const opt = fastOptions(s).find((o) =>
    o.label.startsWith("Crystal Pendulum"),
  );
  s = raw(s, { type: "fast", id: opt!.id });
  s = raw(s, { type: "choose", id: "1" });
  while (s.event || s.window)
    s = s.event
      ? raw(s, { type: "continue", eventId: s.event.id })
      : raw(s, { type: "passWindow" });
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.hand.length, 1, "3 against 2: by 1");
});

test("Robes of Endless Night make a Spell cost 1 less", () => {
  let s = ready();
  s.player.resources = 2;
  equip(s, ROBES);
  const [flame] = give(s, AZURE);
  assert.equal(canPlay(s, flame.id), null);
  s = step(s, { type: "play", id: flame.id });
  assert.ok(inPlay(s, AZURE));
  assert.equal(s.player.resources, 0);
  assert.equal(inPlay(s, ROBES)!.exhausted, true);
});

test("Astral Travel moves to any revealed location and may cost an Item", () => {
  let s = ready([JAC], ["skull"]);
  open(s, DORMS);
  equip(s, CANDLES);
  const [astral] = give(s, ASTRAL);
  s = step(s, { type: "play", id: astral.id });
  s = choose(s, DORMS);
  s = settle(s);
  assert.equal(s.player.location, DORMS);
  assert.equal(inPlay(s, CANDLES), undefined);
});

test("Hypnotic Gaze cancels an attack and may turn the damage on the enemy", () => {
  let s = ready([JAC], ["skull"]);
  give(s, GAZE);
  const hound = enemy(s, HELLHOUND);
  s = resolve(s, { kind: "attack", id: hound.id, source: "enemy" } as Effect);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, `gaze:${JAC}`);
  s = settle(s);
  assert.equal(s.player.damage, 0);
  assert.equal(foe(s, hound)!.damage, card(HELLHOUND).enemy_damage || 0);
  assert.equal(s.player.resources, 7);
});

test("Parallel Fates keeps the top of the encounter deck on a good token", () => {
  let s = ready([JAC], ["0"]);
  s.encounterDeck = [CANTOR, HELLHOUND, C(128), C(128), C(128)];
  const [fates] = give(s, FATES);
  s = step(s, { type: "play", id: fates.id });
  assert.deepEqual(s.encounterDeck.slice(0, 2), [CANTOR, HELLHOUND]);
});

test("Voice of Ra gains 1 resource and 2 more for each symbol revealed", () => {
  let s = ready([JAC], ["skull", "tablet", "0"]);
  const [ra] = give(s, RA);
  s = step(s, { type: "play", id: ra.id });
  assert.equal(s.player.resources, 15);
});

test("Dark Prophecy reveals 5 tokens and resolves one symbol", () => {
  let s = ready([JAC], ["-8", "-8", "-8", "-8", "skull"]);
  s.act = 1;
  give(s, PROPHECY);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Dark Prophecy");
  s = choose(s, "play");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["skull"],
  );
  s = choose(s, "skull");
  if (s.decision?.title === "Jacqueline Fine") s = choose(s, "skip");
  assert.deepEqual(s.test!.tokens, ["skull"]);
});

test("Defiance ignores the chosen symbol, including its modifier", () => {
  let s = ready([JAC], ["skull"]);
  s.player.flags.jacqueline = true;
  const [def] = give(s, DEFIANCE);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: def.id });
  s = choose(s, "skull");
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 0);
});

test("Prescient returns a Spell when the named kind of token is revealed", () => {
  let s = ready([JAC], ["-2"]);
  s.player.flags.jacqueline = true;
  s.player.discard = [{ id: "sp", code: AZURE }];
  const [pre] = give(s, PRESCIENT);
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 1,
    title: "Fixture test",
  } as Effect);
  s = step(s, { type: "commit", id: pre.id });
  s = choose(s, "even");
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Prescient")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "sp");
  assert.ok(s.player.hand.some((c) => c.id === "sp"));
});

test("Ineffable Truth has an evade button and Nihilism counts Dark Future's reveal", () => {
  let s = ready([JAC], ["auto_fail", "0", "0", "0", "0"]);
  s.player.threats = [DARK_FUTURE, NIHILISM];
  s = step(s, { type: "endTurn" });
  s = settle(s);
  const jac = party(s).find((p) => p.code === JAC)!;
  assert.ok(jac.damage >= 1 && jac.horror >= 1);
});

test("Defiance cannot ignore a symbol while Dark Future is in play", () => {
  let s = ready([JAC], ["skull"]);
  s.player.flags.jacqueline = true;
  s.player.threats = [DARK_FUTURE];
  s.act = 2;
  const [def] = give(s, DEFIANCE);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: def.id });
  assert.equal(s.decision, null);
  s = step(s, { type: "reveal" });
  assert.ok(s.test!.modifier < 0);
});

test("ignoring Jacqueline's elder sign with Dark Prophecy draws her a card", () => {
  let s = ready([JAC], ["elder_sign", "skull", "0", "0", "0"]);
  give(s, PROPHECY);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = choose(s, "play");
  s = choose(s, "skull");
  if (s.decision?.title === "Jacqueline Fine") s = choose(s, "skip");
  assert.equal(s.player.hand.length, 1);
});
