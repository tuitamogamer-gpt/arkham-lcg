import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  party,
  playCost,
  stats,
  totalDoom,
} from "../src/game/engine";
import { code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  buy,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Marie Lambeau's upgrade cards, card by card, against one-token chaos bags.
const MARIE = "60451";
const BOLD = "60470",
  WHISPERS = "60471",
  WARD = "60472",
  RETRIBUTION = "60473",
  AZATHOTH = "60474",
  DAGGER = "60475",
  INTUITION = "60476",
  CURSE3 = "60477",
  EXPERIENCE = "60478",
  JIM4 = "60479",
  SACRIFICE = "60480",
  SIGHT5 = "60481",
  MELD5 = "60482",
  BEND = "60483";
const ROBES = BOLD;
const CANTOR = C(121), // fight 2, health 2, evade 2, damage 1, horror 1
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  SERVANT = C(114), // Elite
  DORMS = C(117);
const FLAME = "60459", // Cosmic Flame, Arcane, charges
  CONSUME = "60462"; // Consume Life, Spell event
function ready(codes = [MARIE], bag = ["0"]) {
  let s = createGame("easy", 60451, codes);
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

test("Arcane Experience is Permanent: bought outside the deck, it begins the game in play", () => {
  const starter = STARTER_DECKS[MARIE];
  const choice = upgradeChoices(MARIE, starter, 4).find(
    (c) => c.code === EXPERIENCE,
  )!;
  assert.equal(choice.cost, 4);
  const entry = buy({ deck: [...starter], xp: 4 }, MARIE, EXPERIENCE);
  assert.equal(entry.deck.length, starter.length + 1);
  assert.ok(validCampaignDeck(MARIE, entry.deck));
  assert.equal(
    validCampaignDeck(MARIE, [...entry.deck, EXPERIENCE]),
    false,
    "Limit 1 per deck",
  );
  let s = createGame("easy", 7, [MARIE], { [MARIE]: entry.deck });
  assert.ok(s.player.assets.some((a) => a.code === EXPERIENCE));
  assert.ok(!s.player.deck.some((c) => c.code === EXPERIENCE));
  assert.ok(validSave(structuredClone(s)));
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
});

test("Arcane Experience gives a third arcane slot", () => {
  let s = ready();
  equip(s, EXPERIENCE);
  equip(s, FLAME);
  equip(s, SIGHT5);
  const [meld] = give(s, MELD5);
  s = step(s, { type: "play", id: meld.id });
  assert.equal(s.decision, null, "no asset has to make room");
  assert.ok(inPlay(s, MELD5));
});

test("Ceremonial Robes (1) make the first Spell or Ritual card each round cost 1 less", () => {
  let s = ready();
  equip(s, ROBES);
  s.player.resources = 3;
  const [one, two] = give(s, SIGHT5, CONSUME);
  s.player.resources = 3;
  assert.equal(
    canPlay(s, one.id),
    null,
    "Second Sight (5) costs 4, 3 with the robes",
  );
  s = step(s, { type: "play", id: one.id });
  assert.equal(s.player.resources, 0);
  s.player.resources = 1;
  assert.equal(canPlay(s, two.id), "Not enough resources.", "only the first");
  void playCost;
});

test("Eldritch Whispers places 2 charges after a symbol token", () => {
  // A willpower test (Shadowmeld's evasion) for its willpower icons.
  let s = ready([MARIE], ["cultist"]);
  const flame = equip(s, FLAME, { uses: 1 });
  const meld = equip(s, "60461");
  const hound = enemy(s, HELLHOUND);
  const [skill] = give(s, WHISPERS);
  s = step(s, {
    type: "act",
    kind: "evade",
    target: hound.id,
    source: meld.id,
  });
  s = finishTest(s, skill.id);
  while (s.decision && s.decision.title !== "Eldritch Whispers")
    s = choose(s, s.decision.choices.at(-1)!.id);
  assert.equal(s.decision?.title, "Eldritch Whispers");
  s = choose(s, flame.id);
  s = choose(s, flame.id);
  assert.equal(inPlay(s, FLAME)!.uses, 3);
});

test("Blood Ward cancels a non-Elite enemy's attack and heals 2 damage from the target", () => {
  let s = ready();
  const [ward] = give(s, WARD);
  s.player.damage = 3;
  const cantor = enemy(s, CANTOR);
  s = resolve(s, {
    kind: "attack",
    actor: MARIE,
    id: cantor.id,
    source: "enemy",
  } as Effect);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, `ward:${MARIE}`);
  s = settle(s);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 0);
  assert.ok(s.player.discard.some((c) => c.id === ward.id));
  // Not against an Elite enemy.
  let t = ready();
  give(t, WARD);
  const servant = enemy(t, SERVANT);
  t = resolve(t, {
    kind: "attack",
    actor: MARIE,
    id: servant.id,
    source: "enemy",
  } as Effect);
  assert.notEqual(t.decision?.title, "Dodge");
});

test("Retribution takes the attack's damage and horror and deals 1 damage per point to an enemy", () => {
  let s = ready([MARIE, C(1)]);
  give(s, RETRIBUTION);
  const daniela = party(s).find((p) => p.code === C(1))!;
  daniela.location = s.player.location;
  const cantor = enemy(s, CANTOR, { engagedWith: C(1) });
  s = resolve(s, {
    kind: "attack",
    actor: C(1),
    id: cantor.id,
    source: "enemy",
  } as Effect);
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, `retribution:${MARIE}`);
  s = settle(s);
  const marie = party(s).find((p) => p.code === MARIE)!;
  const dani = party(s).find((p) => p.code === C(1))!;
  assert.equal(dani.damage + dani.horror, 0);
  // The Cantor's attack is 1 damage: Marie takes it and deals 1 damage back.
  assert.equal(marie.damage + marie.horror, 1);
  assert.equal(foe(s, cantor)!.damage, 1);
});

test("Dread Curse of Azathoth places doom to fight at willpower +2 for 2 damage, and loses doom on a kill", () => {
  let s = ready();
  const curse = equip(s, AZATHOTH);
  const cantor = enemy(s, CANTOR);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: curse.id,
  });
  assert.equal(inPlay(s, AZATHOTH)!.doom, 1);
  assert.equal(totalDoom(s) >= 1, true);
  assert.equal(s.test!.skill, "willpower");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  s = settle(s);
  assert.ok(!foe(s, cantor));
  assert.equal(inPlay(s, AZATHOTH)!.doom, 0, "the kill removes the doom");
  // A skull removes all doom.
  let t = ready([MARIE], ["skull"]);
  const other = equip(t, AZATHOTH, { doom: 2 });
  const hound = enemy(t, HELLHOUND);
  t = step(t, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: other.id,
  });
  t = finishTest(t);
  t = settle(t);
  assert.equal(inPlay(t, AZATHOTH)!.doom, 0);
});

test("Ritual Dagger adds willpower to combat and shuffles a played Spell event into the deck", () => {
  let s = ready();
  const dagger = equip(s, DAGGER);
  const cantor = enemy(s, CANTOR);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: dagger.id,
  });
  assert.equal(s.test!.skill, "combat");
  assert.equal(s.test!.addedSkill, "willpower");
  s = finishTest(s);
  s = settle(s);
  let t = ready();
  equip(t, DAGGER);
  const [life] = give(t, CONSUME);
  enemy(t, HELLHOUND);
  t = step(t, { type: "play", id: life.id });
  t = finishTest(t);
  while (t.decision && t.decision.title !== "Ritual Dagger")
    t = choose(t, t.decision.choices.at(-1)!.id);
  assert.equal(t.decision?.title, "Ritual Dagger");
  t = choose(t, "shuffle");
  t = settle(t);
  assert.ok(t.player.deck.some((c) => c.id === life.id));
  assert.ok(!t.player.discard.some((c) => c.id === life.id));
  assert.equal(inPlay(t, DAGGER)!.exhausted, true);
});

test("Spiritual Intuition adds +2 willpower to a test on a Spell for 1 resource", () => {
  let s = ready();
  const intuition = equip(s, INTUITION);
  const flame = equip(s, FLAME);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: flame.id,
  });
  const bonus = s.test!.bonus;
  s = step(s, { type: "boost", id: intuition.id });
  assert.equal(s.test!.bonus, bonus + 2);
});

test("Blood Curse (3) deals 1 damage to a card with health at Marie's location after a success", () => {
  let s = ready();
  const [skill] = give(s, CURSE3);
  const hound = enemy(s, HELLHOUND, { engaged: false, engagedWith: undefined });
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s, skill.id);
  while (s.decision && s.decision.title !== "Blood Curse")
    s = choose(s, s.decision.choices.at(-1)!.id);
  assert.equal(s.decision?.title, "Blood Curse");
  s = choose(s, hound.id);
  assert.equal(foe(s, hound)!.damage, 1);
});

test("Jim Culver (4) adds 1 willpower and draws 1 card and gains 1 resource after Marie is hurt", () => {
  let s = ready();
  equip(s, JIM4);
  assert.equal(stats(s, "willpower"), 5);
  const before = s.player.resources;
  s = hurt(s, 1);
  while (s.decision && s.decision.title !== "Jim Culver")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Jim Culver");
  s = choose(s, "draw");
  s = settle(s);
  assert.equal(s.player.resources, before + 1);
  assert.ok(s.player.hand.length >= 1);
});

test("Ultimate Sacrifice repeats the investigation phase, then Marie is defeated with 1 physical trauma", () => {
  let s = ready();
  give(s, SACRIFICE);
  s = step(s, { type: "endTurn" });
  assert.equal(s.decision?.title, "Ultimate Sacrifice");
  s = choose(s, MARIE);
  s = settle(s);
  assert.equal(s.phase, "investigation");
  assert.equal(s.player.turnEnded, false);
  assert.equal(s.player.actions, 3);
  const trauma = s.player.physicalTrauma;
  s = step(s, { type: "endTurn" });
  s = settle(s);
  const marie = party(s).find((p) => p.code === MARIE)!;
  assert.notEqual(marie.status, "active");
  assert.equal(marie.physicalTrauma, trauma + 1);
});

test("Second Sight (5) investigates at willpower +2 and may spend a charge for a clue at a connecting location", () => {
  let s = ready();
  const sight = equip(s, SIGHT5);
  const dorms = open(s, DORMS);
  dorms.clues = 1;
  s = step(s, { type: "act", kind: "investigate", source: sight.id });
  assert.equal(s.test!.skill, "willpower");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(s.decision?.title, "Second Sight");
  s = choose(s, DORMS);
  assert.equal(s.player.clues, 2);
  assert.equal(inPlay(s, SIGHT5)!.uses, 3);
});

test("Shadowmeld (5) evades at willpower +2 and may move up to 2 connections away", () => {
  let s = ready();
  const meld = equip(s, MELD5);
  const hound = enemy(s, HELLHOUND);
  open(s, DORMS);
  open(s, C(116));
  s = step(s, {
    type: "act",
    kind: "evade",
    target: hound.id,
    source: meld.id,
  });
  assert.equal(s.test!.skill, "willpower");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  assert.equal(s.decision?.title, "Shadowmeld");
  assert.ok(s.decision!.choices.some((c) => c.id === C(116)));
  s = choose(s, C(116));
  assert.equal(s.player.location, C(116));
});

test("Bend Blood fights at willpower +3 for 2 damage, hurts each other enemy, and those enemies cannot attack Marie this round", () => {
  let s = ready();
  const [bend] = give(s, BEND);
  const hound = enemy(s, HELLHOUND);
  const cantor = enemy(s, CANTOR, { damage: 0 });
  s = step(s, { type: "play", id: bend.id });
  while (s.decision && s.decision.title === "Bend Blood")
    s = choose(s, hound.id);
  assert.equal(s.test!.skill, "willpower");
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
  assert.equal(foe(s, cantor)!.damage, 1);
  s = resolve(s, {
    kind: "attack",
    actor: MARIE,
    id: hound.id,
    source: "enemy",
  } as Effect);
  s = settle(s);
  assert.equal(s.player.damage + s.player.horror, 0, "it cannot attack her");
});

test("review: an Exceptional card costs twice its level in experience", () => {
  const starter = STARTER_DECKS[MARIE];
  const curse = upgradeChoices(MARIE, starter, 10).find(
    (c) => c.code === AZATHOTH,
  )!;
  assert.equal(curse.cost, 6);
  assert.ok(
    !upgradeChoices(MARIE, starter, 5).some((c) => c.code === AZATHOTH),
  );
  // André's Exceptional relics too.
  const andre = upgradeChoices("60351", STARTER_DECKS["60351"], 20);
  assert.equal(andre.find((c) => c.code === "60379")!.cost, 6);
  assert.equal(andre.find((c) => c.code === "60384")!.cost, 10);
});

test("review: a Permanent card is never offered for discard", () => {
  let s = ready();
  equip(s, EXPERIENCE);
  const flame = equip(s, FLAME);
  s = resolve(s, { kind: "discardAssetChoice" } as Effect);
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    [flame.id],
  );
});

test("review: Ritual Dagger is offered when Marie protects a companion with Retribution", () => {
  let s = ready([MARIE, C(1)]);
  const [ret] = give(s, RETRIBUTION);
  equip(s, DAGGER);
  const daniela = party(s).find((p) => p.code === C(1))!;
  daniela.location = s.player.location;
  const hound = enemy(s, HELLHOUND, { engagedWith: C(1) });
  s = resolve(s, {
    kind: "attack",
    actor: C(1),
    id: hound.id,
    source: "enemy",
  } as Effect);
  s = choose(s, `retribution:${MARIE}`);
  while (s.decision && s.decision.title !== "Ritual Dagger")
    s = choose(s, s.decision.choices.at(-1)!.id);
  assert.equal(s.decision?.title, "Ritual Dagger");
  s = choose(s, "shuffle");
  s = settle(s);
  const marie = party(s).find((p) => p.code === MARIE)!;
  assert.ok(marie.deck.some((c) => c.id === ret.id));
  // The attack still happened: Daniela was attacked, Marie took its damage.
  const dani = party(s).find((p) => p.code === C(1))!;
  assert.equal(dani.damage + dani.horror, 0);
  assert.equal(dani.flags[`attacked_${hound.id}`], true);
});

test("review: Ceremonial Robes also discount a Spell played in the attack window", () => {
  let s = ready();
  equip(s, ROBES);
  s.player.resources = 0;
  s.player.damage = 2;
  give(s, WARD);
  const cantor = enemy(s, CANTOR);
  s = resolve(s, {
    kind: "attack",
    actor: MARIE,
    id: cantor.id,
    source: "enemy",
  } as Effect);
  assert.equal(s.decision?.title, "Dodge", "Blood Ward costs 0 with the robes");
  s = choose(s, `ward:${MARIE}`);
  s = settle(s);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.flags.ceremonial, true);
});

test("review: Blood Curse (0) and Blood Curse (3) share the Max 1 committed limit", () => {
  let s = ready();
  const [low, high] = give(s, "60467", CURSE3);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: low.id });
  s = step(s, { type: "commit", id: high.id });
  assert.deepEqual(s.test!.committed, [low.id]);
});
