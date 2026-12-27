import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canCommit,
  canPlay,
  commitValue,
  fastOptions,
  seekerAbilities,
  location,
  party,
  reduceGame,
  stats,
  testValue,
} from "../src/game/engine";
import { code as C, STARTER_DECKS, UPGRADE_CARDS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  buy,
  PHARAOHS_NOTE,
  researchNotes,
  TOME_NOTE,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { decodeSave, validSave } from "../src/game/storage";
import type {
  Action,
  Asset,
  Effect,
  Enemy,
  GameState,
  Investigator,
} from "../src/game/types";
import { tableProblems } from "./invariants";

const HARVEY = "60201";
const DOCENT = "60220",
  GLIMPSE = "60221",
  ATLAS = "60222",
  WHITTON = "60223",
  WRITINGS = "60224",
  PLAN = "60225",
  MIND = "60226",
  SEEKING = "60227",
  PERCEPTION = "60228",
  DARK = "60229",
  SECRETS = "60230",
  FARSIGHT = "60231",
  FUNDING = "60232",
  NECRONOMICON = "60233";
const FRAGMENTS = "60206",
  TOME = "60210",
  LAB = "60212",
  OIL = "60214",
  SKETCHES = "60218",
  DEDUCTION = "60219";
const ROOM = C(113),
  QUAD = C(116),
  DORMS = C(117),
  HALL = C(118),
  LIBRARY = C(120),
  CANTOR = C(121);

let serial = 0;
const copy = (code: string) => ({ id: `card-${++serial}`, code });
const copies = (n: number, code = DEDUCTION) =>
  Array.from({ length: n }, () => copy(code));

function ready(others: string[] = []) {
  let s = createGame("easy", 60201, [HARVEY, ...others]);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.deck = copies(10);
    p.resources = 10;
    p.discard = [];
    p.assets = [];
  }
  // Most tests use exactly the printed draw count, with no extra draw.
  s.player.flags.harvey = true;
  location(s).clues = 5;
  s.bag = ["0"];
  return s;
}
function give(s: GameState, ...codes: string[]) {
  const cards = codes.map(copy);
  s.player.hand.push(...cards);
  return cards;
}
function equip(p: Investigator, code: string, changes: Partial<Asset> = {}) {
  const a = {
    ...copy(code),
    exhausted: false,
    uses: printedUses(code),
    damage: 0,
    horror: 0,
    ...changes,
  };
  p.assets.push(a);
  return a;
}
function enemy(s: GameState, code = CANTOR, changes: Partial<Enemy> = {}) {
  const en: Enemy = {
    ...copy(code),
    damage: 0,
    location: s.player.location,
    engaged: false,
    exhausted: true,
    ...changes,
  };
  s.enemies.push(en);
  return en;
}
function open(s: GameState, code: string, clues = 0, revealed = true) {
  const l = s.locations.find((x) => x.code === code)!;
  Object.assign(l, { active: true, revealed, clues });
  return l;
}
const held = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const play = (s: GameState, code: string) =>
  step(s, { type: "play", id: give(s, code)[0].id });
const act = (s: GameState, kind: string, target?: string) =>
  step(s, { type: "act", kind, target });
const choose = (s: GameState, id: string) => {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `Missing ${id} in ${s.decision?.title}: ${s.decision?.choices.map((c) => c.id)}`,
  );
  return step(s, { type: "choose", id });
};
function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return choose(s, "go");
}
function settle(s: GameState) {
  for (let n = 0; s.decision && n < 20; n++)
    s = choose(s, s.decision.choices[0].id);
  return s;
}
function windowStep(s: GameState, action: Action) {
  s = reduceGame(s, action);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}
const fast = (s: GameState, kind: string) => {
  const found = fastOptions(s).find(
    (o) => o.action.type === "act" && o.action.kind === kind,
  );
  assert.ok(found, `${kind} missing in ${s.window?.title}`);
  return windowStep(s, { type: "fast", id: found.id });
};
const finish = (s: GameState) =>
  step(step(s, { type: "reveal" }), { type: "resolve" });
const saved = (s: GameState) => {
  const out = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(out);
  return out;
};

test("Harvey can buy 14 distinct pack upgrades, with both translations gated on the tome note", () => {
  const deck = [...STARTER_DECKS[HARVEY]];
  const pack = [...new Set(UPGRADE_CARDS[HARVEY])].filter((c) =>
    c.startsWith("602"),
  );
  assert.deepEqual(
    pack,
    Array.from({ length: 14 }, (_, n) => String(60220 + n)),
  );
  const unlocked = upgradeChoices(HARVEY, deck, 20, [TOME_NOTE]);
  for (const code of pack)
    assert.ok(
      unlocked.some((c) => c.code === code),
      code,
    );
  assert.equal(unlocked.find((c) => c.code === WHITTON)?.replaces, "60213");
  assert.equal(unlocked.find((c) => c.code === WRITINGS)?.replaces, "60215");
  for (const code of [DARK, SECRETS]) {
    assert.equal(unlocked.find((c) => c.code === code)?.replaces, TOME);
    assert.ok(
      !upgradeChoices(HARVEY, deck, 20, [PHARAOHS_NOTE]).some(
        (c) => c.code === code,
      ),
    );
    const locked = { deck, xp: 20 };
    assert.equal(buy(locked, HARVEY, code), locked);
  }
  const learned = researchNotes([TOME_NOTE, "unrelated", TOME_NOTE]);
  assert.deepEqual(learned, [TOME_NOTE]);
  const first = buy({ deck, xp: 6, notes: learned }, HARVEY, DARK);
  const second = buy(first, HARVEY, SECRETS);
  assert.equal(second.xp, 0);
  assert.ok(second.deck.includes(DARK) && second.deck.includes(SECRETS));
  assert.ok(!second.deck.includes(TOME));
  assert.ok(validCampaignDeck(HARVEY, second.deck));
});

test("Library Docent returns a Tome and plays a different title for 2 less", () => {
  let s = ready();
  const old = equip(s.player, TOME, { uses: 1, exhausted: true });
  const [atlas, other] = give(s, ATLAS, DARK);
  s = play(s, DOCENT);
  assert.equal(s.decision?.title, "Library Docent");
  assert.ok(!s.decision?.choices.some((x) => x.id.includes(other.id)));
  s = choose(saved(s), `${old.id}:${atlas.id}`);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
  assert.equal(held(s, ATLAS)?.uses, 4);
  assert.deepEqual(
    s.player.hand.find((c) => c.id === old.id),
    { id: old.id, code: TOME },
  );
  assert.ok(!held(s, TOME));
});

test("Library Docent can decline and cannot return an asset to play an unaffordable Tome", () => {
  let s = ready();
  equip(s.player, FRAGMENTS);
  give(s, NECRONOMICON);
  s.player.resources = 1;
  s = play(s, DOCENT);
  assert.equal(s.decision, null);
  assert.ok(held(s, FRAGMENTS));
  let t = ready();
  equip(t.player, ATLAS);
  give(t, FRAGMENTS);
  t = choose(play(t, DOCENT), "skip");
  assert.ok(held(t, ATLAS));
  assert.equal(t.player.resources, 9);
});

test("Glimpse the Unthinkable draws first, shuffles selected non-weakness cards and draws that many", () => {
  let s = ready();
  const [one, two, weak] = give(s, OIL, SKETCHES, "60204");
  const top = s.player.deck[0].id;
  const original = [...s.player.deck, ...s.player.hand].map((c) => c.id).sort();
  s = play(s, GLIMPSE);
  assert.equal(s.decision?.title, "Glimpse the Unthinkable");
  assert.ok(s.decision?.choices.some((c) => c.id === top));
  assert.ok(!s.decision?.choices.some((c) => c.id === weak.id));
  s = choose(s, one.id);
  assert.ok(!s.decision?.choices.some((c) => c.id === one.id));
  s = choose(saved(s), two.id);
  s = choose(s, "done");
  assert.equal(s.player.hand.length, 4);
  assert.equal(s.player.deck.length, 9);
  assert.deepEqual(
    [...s.player.hand, ...s.player.deck].map((c) => c.id).sort(),
    original,
  );
  assert.ok(s.player.hand.some((c) => c.id === weak.id));
  assert.ok(s.player.discard.some((c) => c.code === GLIMPSE));
});

test("Glimpse can keep every card after the first draw", () => {
  let s = ready();
  const top = s.player.deck[0].id;
  const seed = s.seed;
  s = choose(play(s, GLIMPSE), "done");
  assert.deepEqual(
    s.player.hand.map((c) => c.id),
    [top],
  );
  assert.equal(s.seed, seed);
});

test("Esoteric Atlas spends a secret and one action to move directly up to three connections", () => {
  let s = ready();
  const atlas = equip(s.player, ATLAS);
  assert.match(canAct(s, "esotericAtlas", atlas.id) || "", /revealed/);
  open(s, DORMS, 0, false);
  open(s, QUAD);
  open(s, LIBRARY);
  s = act(s, "esotericAtlas", atlas.id);
  assert.deepEqual(s.decision?.choices.map((c) => c.id).sort(), [
    QUAD,
    LIBRARY,
  ]);
  s = choose(s, LIBRARY);
  assert.equal(s.player.location, LIBRARY);
  assert.equal(s.locations.find((l) => l.code === DORMS)?.revealed, false);
  assert.equal(held(s, ATLAS)?.uses, 3);
  assert.equal(held(s, ATLAS)?.exhausted, false);
  assert.equal(s.player.actions, 2);
  held(s, ATLAS)!.uses = 0;
  assert.match(canAct(s, "esotericAtlas", atlas.id) || "", /secret/);
});

test("Whitton Greene (2) grants both bonuses and draws a Tome or Relic within the top nine", () => {
  let s = ready();
  const whitton = equip(s.player, WHITTON);
  assert.deepEqual([stats(s, "intellect"), stats(s, "willpower")], [5, 4]);
  equip(s.player, FRAGMENTS);
  assert.deepEqual([stats(s, "intellect"), stats(s, "willpower")], [6, 5]);
  assert.match(canPlay(s, give(s, "60213")[0].id) || "", /unique/);
  const ninth = copy(DARK);
  const tenth = copy(ATLAS);
  s.player.deck = [...copies(8), ninth, tenth];
  open(s, DORMS, 0, false);
  s = act(s, "move", DORMS);
  assert.equal(s.decision?.title, "Whitton Greene (2)");
  s = choose(s, "search");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [ninth.id],
  );
  s = choose(saved(s), ninth.id);
  assert.ok(s.player.hand.some((c) => c.id === ninth.id));
  assert.ok(s.player.deck.some((c) => c.id === tenth.id));
  assert.ok(s.player.assets.find((a) => a.id === whitton.id)?.exhausted);
});

test("Cryptic Writings (2) counts only other cards for both normal and drawn play", () => {
  for (const n of [9, 10]) {
    const gain = n === 9 ? 3 : 4;
    let s = ready();
    s.player.hand = copies(n);
    s = play(s, WRITINGS);
    assert.equal(s.player.resources, 10 + gain);
    let t = ready();
    t.player.hand = copies(n);
    t.player.deck.unshift(copy(WRITINGS));
    t = act(t, "draw");
    assert.equal(t.decision?.title, "Cryptic Writings (2)");
    t = choose(t, "play");
    assert.equal(t.player.resources, 10 + gain);
    assert.equal(t.player.actions, 2);
    assert.ok(t.player.discard.some((c) => c.code === WRITINGS));
  }
});

test("I've got a plan! uses intellect +2, adds at most 3 damage, and does not provoke", () => {
  let s = ready();
  const [event] = give(s, PLAN);
  assert.match(canPlay(s, event.id) || "", /enemy/);
  const en = enemy(s, C(114), {
    engaged: true,
    exhausted: false,
    engagedWith: HARVEY,
  });
  s.player.clues = 5;
  s = step(s, { type: "play", id: event.id });
  assert.equal(s.test?.skill, "intellect");
  assert.equal(s.test?.bonus, 2);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  s = finish(s);
  assert.equal(s.enemies.find((x) => x.id === en.id)?.damage, 4);
  assert.equal(s.player.clues, 5);
});

test("Mind over Matter (2) draws a card and adds current intellect to combat and agility for the round", () => {
  let s = ready();
  equip(s.player, FRAGMENTS);
  s.player.hand = copies(4);
  s = play(s, MIND);
  assert.equal(s.player.hand.length, 5);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 9);
  assert.deepEqual([stats(s, "combat"), stats(s, "agility")], [7, 8]);
  s.player.hand.pop();
  assert.deepEqual([stats(s, "combat"), stats(s, "agility")], [6, 7]);
  s.phase = "enemy";
  assert.equal(stats(s, "combat"), 6);
  s = resolve(s, { kind: "newRound" });
  assert.equal(stats(s, "combat"), 1);
  assert.equal(stats(s, "agility"), 2);
});

test("Seeking Answers splits the two clues, with Deduction still discovering at the investigated location", () => {
  let s = ready();
  open(s, DORMS, 3);
  open(s, QUAD, 3);
  const [deduction] = give(s, DEDUCTION);
  s = play(s, SEEKING);
  assert.equal(s.test?.target, ROOM);
  s = step(s, { type: "commit", id: deduction.id });
  s = settleUntil(finish(s), "Seeking Answers");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [`${ROOM}:${ROOM}`, `${ROOM}:${DORMS}`, `${DORMS}:${DORMS}`],
  );
  s = choose(saved(s), `${ROOM}:${DORMS}`);
  assert.equal(s.player.clues, 3);
  assert.equal(location(s).clues, 3);
  assert.equal(s.locations.find((l) => l.code === DORMS)?.clues, 2);
  assert.equal(s.locations.find((l) => l.code === QUAD)?.clues, 3);
});

function settleUntil(s: GameState, title: string) {
  for (let i = 0; s.decision && s.decision.title !== title && i < 20; i++)
    s = choose(s, s.decision.choices[0].id);
  return s;
}

test("Seeking Answers can investigate a location with no clues and fire a connecting location's effect once", () => {
  let s = ready();
  s.player.location = QUAD;
  open(s, QUAD);
  open(s, HALL, 2);
  s.player.hand = copies(3);
  s = finish(play(s, SEEKING));
  assert.equal(s.decision?.title, "Science Hall");
  s = settle(s);
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.hand.length, 2);
  assert.equal(s.locations.find((l) => l.code === HALL)?.clues, 0);
});

test("Seeking Answers discovers the single remaining clue and has no effect on failure", () => {
  for (const token of ["0", "auto_fail"]) {
    let s = ready();
    s.bag = [token];
    location(s).clues = 0;
    open(s, DORMS, 1);
    s = settle(finish(play(s, SEEKING)));
    assert.equal(s.player.clues, token === "0" ? 1 : 0);
  }
});

test("Perception (2) has three intellect icons, max one copy and its draw scales with success margin", () => {
  for (const [token, draw] of [
    ["-5", 1],
    ["-4", 2],
    ["auto_fail", 0],
  ] as const) {
    let s = ready();
    const [first, second] = give(s, PERCEPTION, PERCEPTION);
    s.bag = [token];
    s = act(s, "investigate");
    assert.equal(commitValue(s, first.id), 3);
    s = step(s, { type: "commit", id: first.id });
    assert.ok(!canCommit(s, second.id));
    s = settle(finish(s));
    assert.equal(s.player.hand.length, 1 + draw);
  }
});

test("when assisting, Perception (2) rewards the owner", () => {
  let s = ready([C(1)]);
  const [perception] = give(s, PERCEPTION);
  s = step(s, { type: "switchInvestigator", code: C(1) });
  s = act(s, "investigate");
  s = step(s, { type: "commit", id: perception.id });
  assert.ok(s.test?.committed.includes(perception.id));
  s = settle(finish(s));
  assert.equal(party(s).find((p) => p.code === HARVEY)?.hand.length, 2);
  assert.equal(party(s).find((p) => p.code === C(1))?.hand.length, 0);
});

test("Forbidden Tome reduces action cost per four cards, to a minimum of one, and exhausts", () => {
  for (const [size, cost] of [
    [3, 4],
    [4, 3],
    [7, 3],
    [8, 2],
    [11, 2],
    [12, 1],
    [16, 1],
  ]) {
    let s = ready();
    const tome = equip(s.player, SECRETS);
    s.player.hand = copies(size);
    assert.ok(seekerAbilities(s, tome)[0].label.includes(`${cost} action`));
    s.player.actions = cost - 1;
    assert.match(canAct(s, "secretsRevealed", tome.id) || "", /action/);
    s.player.actions = cost;
    s = act(s, "secretsRevealed", tome.id);
    assert.equal(s.player.actions, 0);
    assert.equal(s.player.actionsTaken, 1);
    assert.equal(s.player.clues, 1);
    assert.equal(held(s, SECRETS)?.exhausted, true);
    assert.match(canAct(s, "secretsRevealed", tome.id) || "", /exhausted/);
  }
});

test("Secrets Revealed can move before discovering a clue or stay where it started", () => {
  for (const dest of ["stay", DORMS]) {
    let s = ready();
    s.player.hand = copies(8);
    const tome = equip(s.player, SECRETS);
    open(s, DORMS, 0, false);
    s = act(s, "secretsRevealed", tome.id);
    assert.equal(s.decision?.title, "Secrets Revealed");
    s = choose(saved(s), dest);
    assert.equal(s.player.location, dest === "stay" ? ROOM : DORMS);
    assert.equal(s.player.clues, 1);
    assert.equal(location(s).clues, dest === "stay" ? 4 : 0);
  }
});

test("Dark Knowledge moves damage from a nearby investigator or asset without healing it", () => {
  let s = ready(["60451"]);
  s.player.hand = copies(8);
  const tome = equip(s.player, DARK);
  const marie = s.companions[0];
  marie.threats.push("60453");
  marie.damage = 2;
  const target = enemy(s);
  const other = enemy(s, C(122));
  const immune = enemy(s, "60553");
  const ally = equip(marie, WHITTON, { horror: 1 });
  ally.damage = 1;
  s = act(s, "darkKnowledge", tome.id);
  assert.equal(s.decision?.title, "Dark Knowledge");
  assert.equal(s.decision?.choices.length, 4);
  assert.ok(!s.decision?.choices.some((x) => x.id.endsWith(immune.id)));
  const fromMarie = choose(saved(s), `${marie.code}:${target.id}`);
  assert.equal(fromMarie.companions[0].damage, 1);
  assert.equal(fromMarie.enemies.find((x) => x.id === target.id)?.damage, 1);
  assert.equal(held(fromMarie, DARK)?.exhausted, true);
  const fromAlly = choose(s, `${ally.id}:${other.id}`);
  assert.equal(fromAlly.companions[0].assets[0].damage, 0);
  assert.equal(fromAlly.enemies.find((x) => x.id === other.id)?.damage, 1);
  assert.equal(fromAlly.player.actions, 1);
});

test("Dark Knowledge requires a legal source and target and can defeat an enemy", () => {
  let s = ready([C(4)]);
  s.player.hand = copies(12);
  const tome = equip(s.player, DARK);
  assert.match(canAct(s, "darkKnowledge", tome.id) || "", /enemy/);
  const en = enemy(s, CANTOR, { damage: 1 });
  s.companions[0].location = DORMS;
  s.companions[0].damage = 1;
  open(s, DORMS);
  assert.match(canAct(s, "darkKnowledge", tome.id) || "", /damaged/);
  s.player.damage = 1;
  s = act(s, "darkKnowledge", tome.id);
  assert.equal(s.player.damage, 0);
  assert.ok(!s.enemies.some((x) => x.id === en.id));
  assert.ok(s.encounterDiscard.includes(CANTOR));
});

test("Farsight without actions still pays the event's resource cost and filters invalid plays", () => {
  let s = ready();
  const a = equip(s.player, FARSIGHT);
  s.player.actions = 0;
  s.player.hand = copies(6);
  const [sketches] = give(s, SKETCHES);
  assert.match(canAct(s, "farsight", a.id) || "", /8/);
  const [plan] = give(s, PLAN);
  s.player.resources = 1;
  assert.match(canAct(s, "farsight", a.id) || "", /event/);
  s.player.resources = 2;
  assert.match(canPlay(s, sketches.id) || "", /actions/);
  s = act(s, "farsight", a.id);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [sketches.id, "cancel"],
  );
  assert.ok(!s.decision?.choices.some((x) => x.id === plan.id));
  const decline = choose(s, "cancel");
  assert.equal(held(decline, FARSIGHT)?.exhausted, false);
  assert.equal(decline.player.resources, 2);
  s = choose(saved(s), sketches.id);
  assert.equal(held(s, FARSIGHT)?.exhausted, true);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.player.hand.length, 10);
  assert.ok(s.player.discard.some((c) => c.id === sketches.id));
});

test("Farsight plays an event in the owner's skill window and preserves the original test", () => {
  let s = ready();
  equip(s.player, FARSIGHT);
  s.player.hand = copies(7);
  const [event] = give(s, WRITINGS);
  s = windowStep(s, { type: "act", kind: "investigate" });
  assert.equal(s.window?.timing, "beforeCommit");
  s = fast(s, "farsight");
  s = windowStep(saved(s), { type: "choose", id: event.id });
  assert.equal(s.test?.kind, "investigate");
  assert.equal(s.player.resources, 13);
  assert.equal(s.player.actions, 2);
  s = finish(s);
  assert.equal(s.player.clues, 1);
  assert.ok(!s.testInProgress && !s.limbo?.length);
});

test("Farsight queues the investigation on a played event until the interrupted test resolves", () => {
  let s = ready();
  equip(s.player, FARSIGHT);
  s.player.hand = copies(7);
  const [event] = give(s, OIL);
  s = windowStep(s, { type: "act", kind: "investigate" });
  s = fast(s, "farsight");
  s = windowStep(saved(s), { type: "choose", id: event.id });
  assert.equal(s.test?.source, undefined);
  assert.equal(s.queuedTests?.length, 1);
  assert.equal(s.player.resources, 12);
  assert.equal(s.player.actions, 2);
  s = finish(saved(s));
  assert.equal(s.player.clues, 1);
  assert.equal(s.test?.source, OIL);
  s = finish(saved(s));
  assert.equal(s.player.clues, 2);
  assert.ok(!s.testInProgress && !s.limbo?.length && !s.queuedTests?.length);
  assert.ok(s.player.discard.some((c) => c.id === event.id));
});

test("Farsight cannot be invoked in a teammate's turn", () => {
  let s = ready([C(1)]);
  equip(s.player, FARSIGHT);
  s.player.hand = copies(7);
  give(s, OIL);
  s = step(s, { type: "switchInvestigator", code: C(1) });
  s = windowStep(s, { type: "act", kind: "investigate" });
  assert.ok(
    !fastOptions(s).some(
      (o) => o.actor === HARVEY && o.label.includes("Farsight"),
    ),
  );
});

test("Miskatonic Archaeology Funding starts outside the deck and both high-level singletons are limited to one", () => {
  const starter = [...STARTER_DECKS[HARVEY]];
  const grant = buy({ deck: starter, xp: 20 }, HARVEY, FUNDING);
  assert.equal(grant.xp, 16);
  assert.equal(grant.deck.length, starter.length + 1);
  const translation = buy(grant, HARVEY, NECRONOMICON, FRAGMENTS);
  assert.equal(translation.xp, 11);
  for (const code of [FUNDING, NECRONOMICON])
    assert.equal(buy(translation, HARVEY, code, SKETCHES), translation);
  let s = createGame("easy", 60232, [HARVEY], { [HARVEY]: translation.deck });
  assert.ok(held(s, FUNDING));
  assert.equal(s.player.deck.length + s.player.hand.length, 33);
  s = step(s, { type: "mulligan", ids: [] });
  assert.deepEqual(tableProblems(s), []);
  assert.ok(validSave(s));
});

test("Funding permits up to two extra Miskatonic allies, leaving the ordinary ally slot unrestricted", () => {
  let s = ready();
  equip(s.player, FUNDING);
  equip(s.player, DOCENT);
  equip(s.player, WHITTON);
  s = play(s, C(16));
  assert.ok(held(s, C(16)));
  assert.ok(!s.decision);
  s = play(s, C(18));
  assert.match(s.decision?.title || "", /Make room/);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [held(s, C(16))!.id],
  );
  s = choose(s, held(s, C(16))!.id);
  assert.ok(held(s, C(18)));
  assert.ok(held(s, DOCENT));
  assert.ok(held(s, WHITTON));
});

test("Funding limits damage and horror assigned to Miskatonic allies from the same source", () => {
  let s = ready();
  equip(s.player, FUNDING);
  const ally = equip(s.player, WHITTON);
  equip(s.player, LAB);
  s = resolve(s, { kind: "damage", damage: 2, horror: 2 });
  s = choose(s, ally.id);
  assert.match(s.decision?.title || "", /horror/);
  s = choose(saved(s), ally.id);
  assert.equal(s.decision, null);
  assert.deepEqual([s.player.damage, s.player.horror], [1, 1]);
  assert.deepEqual(
    [held(s, WHITTON)?.damage, held(s, WHITTON)?.horror],
    [1, 1],
  );
  s = resolve(s, { kind: "damage", damage: 1 });
  assert.ok(s.decision?.choices.some((x) => x.id === ally.id));
});

test("The Necronomicon spends 1 secret per +2 boost in the owner's skill test", () => {
  let s = ready();
  equip(s.player, NECRONOMICON);
  s.player.resources = 0;
  s = windowStep(s, { type: "act", kind: "investigate" });
  assert.equal(held(s, NECRONOMICON)?.uses, 6);
  s = fast(s, "petrusBoost");
  s = fast(saved(s), "petrusBoost");
  s = step(s, { type: "passWindow" });
  assert.equal(held(s, NECRONOMICON)?.uses, 4);
  assert.equal(testValue(s), 9);
  assert.equal(s.player.resources, 0);
  s = finish(s);
  assert.equal(s.player.clues, 1);
});

test("The Necronomicon draws 2 cards, can discover a clue anywhere, and never spends more secrets than it has", () => {
  let s = ready();
  const a = equip(s.player, NECRONOMICON);
  open(s, LIBRARY, 2);
  s = act(s, "petrusDraw", a.id);
  assert.equal(s.player.hand.length, 2);
  assert.equal(held(s, NECRONOMICON)?.uses, 4);
  s = act(s, "petrusClue", a.id);
  s = choose(saved(s), LIBRARY);
  assert.equal(s.player.clues, 1);
  assert.equal(location(s).clues, 5);
  assert.equal(s.locations.find((l) => l.code === LIBRARY)?.clues, 1);
  assert.equal(s.player.actions, 3);
  assert.equal(held(s, NECRONOMICON)?.uses, 1);
  assert.match(canAct(s, "petrusDraw", a.id) || "", /secrets/);
  s = act(s, "petrusDraw", a.id);
  assert.equal(held(s, NECRONOMICON)?.uses, 1);
  assert.equal(s.player.hand.length, 2);
});

test("The Necronomicon deals 3 damage only to an enemy engaged with the controller", () => {
  let s = ready([C(1)]);
  const a = equip(s.player, NECRONOMICON);
  enemy(s, CANTOR, { engaged: true, engagedWith: C(1) });
  enemy(s, "60553", { engaged: true, engagedWith: HARVEY });
  assert.match(canAct(s, "petrusDamage", a.id) || "", /engaged/);
  const en = enemy(s, C(122), {
    engaged: true,
    engagedWith: HARVEY,
    exhausted: false,
  });
  s = act(s, "petrusDamage", a.id);
  assert.ok(!s.enemies.some((x) => x.id === en.id));
  assert.equal(s.enemies.length, 2);
  assert.equal(held(s, NECRONOMICON)?.uses, 2);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.damage, 0);
});

test("The Necronomicon's other Fast abilities work in a teammate's window, but the skill boost does not", () => {
  let s = ready([C(1)]);
  equip(s.player, NECRONOMICON);
  s = step(s, { type: "switchInvestigator", code: C(1) });
  s = windowStep(s, { type: "act", kind: "investigate" });
  assert.ok(!fastOptions(s).some((o) => o.id.includes("petrusBoost")));
  s = fast(s, "petrusDraw");
  assert.equal(s.window?.actor, C(1));
  assert.equal(party(s).find((p) => p.code === HARVEY)?.hand.length, 2);
  s = step(s, { type: "passWindow" });
  assert.equal(s.player.code, C(1));
  assert.equal(s.test?.kind, "investigate");
});
