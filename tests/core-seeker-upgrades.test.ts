import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  accessorySlots,
  canAct,
  canPlay,
  fastOptions,
  location,
  party,
  reduceGame,
  seekerAbilities,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  buy,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { decodeSave } from "../src/game/storage";
import type { Action, Asset, GameState } from "../src/game/types";
import { isUndoBarrier } from "../src/game/undo";
import { tableProblems } from "./invariants";

const JOE = C(4),
  TRISH = C(7),
  DEXTER = C(10);
const GRIMOIRE = C(40),
  CRACKS = C(41),
  STUDIOUS = C(42),
  KNOWLEDGE = C(43);
const CHARISMA = C(95),
  RELIC_HUNTER = C(96),
  DEAD_ENDS = C(6);

let serial = 0;
const copy = (code: string) => ({ id: `test-${++serial}`, code });
function ready(investigators = [JOE]) {
  let s = createGame("easy", 12040, investigators);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.assets = [];
    p.hand = [];
    p.deck = [32, 34, 36, 38, 39, 89, 92, 93, 17, 16].map((n) => copy(C(n)));
    p.resources = 20;
    p.discard = [];
  }
  s.bag = ["0"];
  return s;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}) {
  const a = {
    ...copy(code),
    exhausted: false,
    damage: 0,
    horror: 0,
    uses: printedUses(code),
    ...extra,
  };
  s.player.assets.push(a);
  return a;
}
function play(s: GameState, code: string) {
  const c = copy(code);
  s.player.hand.push(c);
  return step(s, { type: "play", id: c.id });
}
function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `Missing ${id} in ${s.decision?.title}`,
  );
  return step(s, { type: "choose", id });
}
function restored(s: GameState) {
  const result = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(result, "a pending choice must be saveable");
  return result;
}
function windowStep(s: GameState, a: Action) {
  s = reduceGame(s, a);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}

test("Core Seeker upgrades use the printed level limits and Through the Cracks replaces its level 0 copy", () => {
  for (const investigator of [JOE, TRISH, DEXTER]) {
    const entry = { deck: [...STARTER_DECKS[investigator]], xp: 12 };
    const ids = upgradeChoices(investigator, entry.deck, 12).map((x) => x.code);
    for (const id of [CHARISMA, RELIC_HUNTER]) assert.ok(ids.includes(id));
    for (const id of [GRIMOIRE, CRACKS])
      assert.equal(ids.includes(id), investigator !== DEXTER);
    for (const id of [STUDIOUS, KNOWLEDGE])
      assert.equal(ids.includes(id), investigator === JOE);
    if (investigator === DEXTER) continue;
    const upgraded = buy(entry, investigator, CRACKS);
    assert.equal(upgraded.xp, 10);
    assert.ok(!upgraded.deck.includes(C(37)));
    assert.ok(validCampaignDeck(investigator, upgraded.deck));
  }
});

test("one or two copies of Studious enlarge only their owner's opening hand and mulligan", () => {
  for (const n of [1, 2]) {
    const deck = [...STARTER_DECKS[JOE], ...Array<string>(n).fill(STUDIOUS)];
    let s = createGame("easy", 12042, [JOE, TRISH], { [JOE]: deck });
    assert.equal(s.player.hand.length, 5 + n);
    assert.equal(s.companions[0].hand.length, 5);
    assert.ok(s.player.hand.every((c) => !card(c.code).subtype_code));
    assert.equal(s.player.assets.filter((a) => a.code === STUDIOUS).length, n);
    const old = s.player.hand.map((c) => c.id);
    s = step(restored(s), { type: "mulligan", ids: old });
    const joe = party(s).find((p) => p.code === JOE)!;
    assert.equal(joe.hand.length, 5 + n);
    assert.ok(
      joe.hand.every((c) => !old.includes(c.id) && !card(c.code).subtype_code),
    );
    assert.equal(joe.deck.length, 33 - 5 - n);
    s = step(s, { type: "mulligan", ids: [] });
    assert.deepEqual(tableProblems(s), []);
  }
});

test("Charisma stacks with itself and leaves Dr. Armitage's free ally slot intact", () => {
  let s = ready();
  for (const code of [CHARISMA, CHARISMA, C(115), C(16), C(30)]) equip(s, code);
  s = play(s, C(18));
  assert.equal(s.decision, null);
  assert.ok(s.player.assets.some((a) => a.code === C(18)));
  s = play(s, C(32));
  assert.match(s.decision?.title || "", /Make room/);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    s.player.assets
      .filter((a) => [C(16), C(30), C(18)].includes(a.code))
      .map((a) => a.id),
  );
});

test("Relic Hunter stacks, and a threat occupying an accessory slot counts toward its limit", () => {
  let s = ready();
  equip(s, RELIC_HUNTER);
  equip(s, RELIC_HUNTER);
  s.player.threats.push(C(98));
  assert.equal(accessorySlots(s.player), 3);
  const first = equip(s, C(44));
  s = play(s, C(61));
  assert.equal(s.decision, null);
  s = play(s, "60207");
  assert.match(s.decision?.title || "", /Make room/);
  assert.equal(s.decision?.choices.length, 2);
  s = choose(s, first.id);
  assert.ok(s.player.assets.some((a) => a.code === "60207"));
  assert.ok(s.player.threats.includes(C(98)));
});

test("Dexter's ability and elder sign cannot return Charisma or Relic Hunter to a hand", () => {
  let s = ready([DEXTER]);
  equip(s, CHARISMA);
  equip(s, RELIC_HUNTER);
  s = play(s, C(60));
  assert.equal(s.decision, null);
  s.bag = ["elder_sign"];
  s = step(s, { type: "act", kind: "investigate" });
  s = step(step(s, { type: "reveal" }), { type: "resolve" });
  for (
    let n = 0;
    s.decision && s.decision.title !== "Dexter’s elder sign" && n < 12;
    n++
  )
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Dexter’s elder sign");
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [s.player.assets.find((a) => a.code === C(60))!.id, "skip"],
  );
});

test("Mysterious Grimoire uses a secret, searches three, draws the choice and every weakness together", () => {
  let s = ready();
  const book = equip(s, GRIMOIRE);
  const weak = copy(C(101));
  s.player.deck[2] = weak;
  const [a, b, , outside] = s.player.deck;
  const seed = s.seed;
  s = step(s, { type: "act", kind: "grimoire", target: book.id });
  assert.equal(s.player.actions, 3);
  assert.equal(s.decision?.title, "Mysterious Grimoire");
  s = choose(s, "1");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [a.id, b.id, weak.id],
  );
  assert.ok(!s.decision?.choices.some((c) => c.id === outside.id));
  s = choose(restored(s), b.id);
  assert.equal(s.player.resources, 0, "Paranoia resolves");
  assert.deepEqual(
    s.player.hand.map((c) => c.id),
    [b.id],
  );
  assert.deepEqual(
    s.player.discard.map((c) => c.id),
    [weak.id],
  );
  assert.equal(s.player.deck.length, 8);
  assert.notEqual(s.seed, seed);
  assert.equal(s.player.assets[0].uses, 3);
  assert.match(canAct(s, "grimoire", book.id) || "", /exhausted/);
});

test("Mysterious Grimoire can spend two secrets to search six or decline before paying", () => {
  let s = ready();
  const book = equip(s, GRIMOIRE);
  const sixth = s.player.deck[5].id;
  s = step(s, { type: "act", kind: "grimoire", target: book.id });
  const decline = choose(s, "cancel");
  assert.equal(decline.player.assets[0].uses, 4);
  assert.equal(decline.player.assets[0].exhausted, false);
  s = choose(s, "2");
  assert.equal(s.decision?.choices.length, 6);
  s = choose(s, sixth);
  assert.ok(s.player.hand.some((c) => c.id === sixth));
  assert.equal(s.player.assets[0].uses, 2);
});

test("Dead Ends cancels the Grimoire search, including the other automatic weakness draws", () => {
  let s = ready();
  const book = equip(s, GRIMOIRE);
  s.player.deck[0] = copy(C(101));
  s.player.deck[4] = copy(DEAD_ENDS);
  s = step(s, { type: "act", kind: "grimoire", target: book.id });
  s = choose(s, "2");
  assert.equal(s.decision, null);
  assert.deepEqual(
    s.player.hand.map((c) => c.code),
    [DEAD_ENDS],
  );
  assert.equal(s.player.resources, 20);
  assert.equal(s.player.assets[0].uses, 2);
  assert.ok(s.player.deck.some((c) => c.code === C(101)));
});

test("Mysterious Grimoire can search in the owner's skill test but not in another investigator's turn", () => {
  let s = ready([JOE, TRISH]);
  const book = equip(s, GRIMOIRE, { uses: 1 });
  assert.ok(seekerAbilities(s, book).some((x) => x.kind === "grimoire"));
  const teammate = step(s, { type: "switchInvestigator", code: TRISH });
  const other = windowStep(teammate, { type: "act", kind: "investigate" });
  assert.ok(!fastOptions(other).some((o) => o.id.includes("grimoire")));
  s = windowStep(s, { type: "act", kind: "investigate" });
  const option = fastOptions(s).find((o) => o.id.includes("grimoire"));
  assert.ok(option);
  s = windowStep(s, { type: "fast", id: option.id });
  assert.equal(s.decision?.choices.length, 3);
  s = choose(s, s.decision!.choices[0].id);
  assert.equal(s.test?.kind, "investigate");
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.assets[0].uses, 0);
});

test("Mysterious Grimoire needs an available secret and at least one card to search", () => {
  const s = ready();
  const a = equip(s, GRIMOIRE, { uses: 0 });
  assert.match(canAct(s, "grimoire", a.id) || "", /secret/);
  a.uses = 1;
  s.player.deck = [];
  assert.match(canAct(s, "grimoire", a.id) || "", /empty/);
});

test("Through the Cracks (2) uses Trish's evade-only action, adds up to 6 and moves to a revealed connection", () => {
  for (const clues of [0, 1, 2, 5]) {
    let s = ready([TRISH]);
    s.player.actions = 0;
    s.player.turnStarted = true;
    s.player.clues = clues;
    const event = copy(CRACKS);
    s.player.hand.push(event);
    assert.match(canPlay(s, event.id) || "", /engaged/);
    const here = location(s).code;
    s.enemies = [C(121), C(122)].map((code) => ({
      ...copy(code),
      location: here,
      engaged: true,
      engagedWith: TRISH,
      exhausted: false,
      damage: 0,
    }));
    const target = s.enemies[0].id;
    const dorms = s.locations.find((l) => l.code === C(117))!;
    dorms.active = true;
    dorms.revealed = true;
    s = step(s, { type: "play", id: event.id });
    assert.equal(s.decision?.title, "Through the Cracks (2)");
    s = choose(s, target);
    assert.equal(s.test?.bonus, Math.min(6, 2 * clues));
    assert.equal(s.player.flags.extraEvade, true);
    assert.equal(s.player.actions, 0);
    assert.equal(s.player.damage, 0);
    s = step(step(s, { type: "reveal" }), { type: "resolve" });
    assert.equal(s.decision?.title, "Through the Cracks (2)");
    s = choose(s, C(117));
    assert.equal(s.player.location, C(117));
    assert.ok(s.enemies.every((en) => !en.engaged && en.location === here));
  }
});

test("Through the Cracks (2) does not move or disengage on a failure", () => {
  let s = ready();
  s.bag = ["auto_fail"];
  s.enemies.push({
    ...copy(C(121)),
    location: s.player.location,
    engaged: true,
    engagedWith: JOE,
    exhausted: false,
    damage: 0,
  });
  s = play(s, CRACKS);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 18);
  s = step(step(s, { type: "reveal" }), { type: "resolve" });
  assert.ok(s.enemies[0].engaged);
  assert.equal(s.decision, null);
});

test("Unbridled Knowledge at one clue reveals five, draws three, and returns cards to both ends", () => {
  let s = ready();
  s.player.clues = 1;
  const cards = s.player.deck.map((c) => c.id);
  const event = copy(KNOWLEDGE);
  s.player.hand.push(event);
  const action: Action = { type: "play", id: event.id };
  const revealed = step(s, action);
  assert.ok(isUndoBarrier(s, revealed, action));
  assert.equal(revealed.decision?.choices.length, 5);
  const select: Action = { type: "choose", id: `draw-${cards[1]}` };
  s = step(revealed, select);
  assert.equal(isUndoBarrier(revealed, s, select), false);
  s = choose(s, `draw-${cards[4]}`);
  s = choose(restored(s), `draw-${cards[0]}`);
  assert.deepEqual(
    s.player.hand.map((c) => c.id),
    [cards[1], cards[4], cards[0]],
  );
  s = choose(restored(s), `bottom-${cards[2]}`);
  s = choose(s, `top-${cards[3]}`);
  assert.deepEqual(
    s.player.deck.map((c) => c.id),
    [cards[3], ...cards.slice(5), cards[2]],
  );
  assert.equal(s.player.discard[0].id, event.id);
});

test("Unbridled Knowledge with two clues reveals eight, not a search, and controls order at both ends", () => {
  let s = ready();
  s.player.clues = 2;
  s.player.deck[1] = copy(DEAD_ENDS);
  const cards = s.player.deck.map((c) => c.id);
  s = play(s, KNOWLEDGE);
  assert.equal(s.decision?.choices.length, 8);
  for (const n of [0, 4, 7]) s = choose(s, `draw-${cards[n]}`);
  s = choose(s, `top-${cards[5]}`);
  s = choose(s, `bottom-${cards[6]}`);
  s = choose(s, `bottom-${cards[2]}`);
  s = choose(s, "keep-order");
  assert.deepEqual(
    s.player.deck.map((c) => c.id),
    [cards[5], cards[1], cards[3], cards[8], cards[9], cards[6], cards[2]],
  );
  assert.equal(s.player.deck[1].code, DEAD_ENDS);
  assert.equal(s.player.hand.length, 3);
});

test("Unbridled Knowledge resolves the drawn weaknesses and works with a short deck", () => {
  let s = ready();
  s.player.deck = [copy(C(101)), copy(C(16))];
  s = play(s, KNOWLEDGE);
  assert.equal(s.decision, null);
  assert.equal(s.player.hand[0].code, C(16));
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.deck.length, 0);
  const second = copy(KNOWLEDGE);
  s.player.hand.push(second);
  s.player.resources = 1;
  assert.match(canPlay(s, second.id) || "", /deck/);
});
