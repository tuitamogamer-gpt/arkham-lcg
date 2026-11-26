import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  fastOptions,
  party,
} from "../src/game/engine";
import { code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { upgradeChoices } from "../src/game/progression";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Miguel de la Cruz's upgrade cards, card by card, against one-token bags.
const MIGUEL = "60551";
const RATIONS = "60570",
  DRESSING = "60571",
  ROUGH = "60572",
  CANTEEN = "60573",
  INSTINCT2 = "60574",
  WINCHESTER = "60575",
  GUERRILLA2 = "60576",
  RESPITE = "60577",
  ROPE = "60578",
  LEVELHEADED = "60579",
  LONGBOW = "60580",
  BOMB = "60581",
  TIMELY3 = "60582";
const CANTOR = C(121), // fight 2, health 2, evade 2
  HELLHOUND = C(122), // Creature, fight 2, health 3, evade 4
  DORMS = C(117);
function ready(codes = [MIGUEL], bag = ["0"]) {
  let s = createGame("easy", 60551, codes);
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

const QUAD = C(116);
const enter = (s: GameState, e: Enemy, target: string) =>
  resolve(s, {
    kind: "enemyMove",
    id: e.id,
    target,
    actor: "scenario",
  } as Effect);
const loose = { engaged: false, engagedWith: undefined };

test("Miguel's pack offers all 13 upgrade cards", () => {
  const codes = upgradeChoices(MIGUEL, STARTER_DECKS[MIGUEL], 30).map(
    (c) => c.code,
  );
  for (let n = 60570; n <= 60582; n++)
    assert.ok(codes.includes(String(n)), String(n));
});

test("Extra Rations heals 1 damage from Miguel or his Ally and is discarded with its last supply", () => {
  let s = ready();
  const rations = equip(s, RATIONS, { uses: 1 });
  assert.match(canAct(s, "rations", rations.id)!, /damage/);
  s.player.damage = 2;
  s = step(s, { type: "act", kind: "rations", target: rations.id });
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.actions, 3, "Fast");
  assert.ok(!inPlay(s, RATIONS));
});

test("Field Dressing heals up to 3 damage after a Creature is defeated at Miguel's location", () => {
  let s = ready([MIGUEL], ["+1"]);
  give(s, DRESSING);
  s.player.damage = 4;
  const hound = enemy(s, HELLHOUND, { damage: 2 });
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Field Dressing")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Field Dressing");
  s = choose(s, "play");
  for (let n = 0; n < 3; n++) s = choose(s, MIGUEL);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.resources, 8);
});

test("Rough gains a wild icon for every 2 damage on Miguel, rounded up", () => {
  let s = ready();
  const [rough] = give(s, ROUGH);
  s.player.damage = 3;
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(
    commitValue(s, rough.id),
    1 + 2,
    "1 wild printed, 2 for 3 damage",
  );
});

test("Canteen heals 2 horror for 1 supply", () => {
  let s = ready();
  const canteen = equip(s, CANTEEN);
  s.player.horror = 3;
  s = step(s, { type: "act", kind: "canteen", target: canteen.id });
  assert.equal(s.player.horror, 1);
  assert.equal(inPlay(s, CANTEEN)!.uses, 2);
  assert.equal(inPlay(s, CANTEEN)!.exhausted, true);
});

test("Hunter's Instinct (2) recovers a level 0-2 event after Miguel engages an enemy", () => {
  let s = ready();
  equip(s, INSTINCT2);
  s.player.discard.push({ id: "g2", code: GUERRILLA2 });
  const hound = enemy(s, HELLHOUND, loose);
  s = step(s, { type: "act", kind: "engage", target: hound.id });
  while (s.decision && s.decision.title !== "Hunter’s Instinct")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Hunter’s Instinct");
  s = choose(s, "g2");
  assert.ok(s.player.hand.some((c) => c.id === "g2"));
  assert.equal(inPlay(s, INSTINCT2)!.uses, 2);
});

test("Winchester Model 52 fights at +3 for 2 damage, or is discarded to fight at +3 and evade", () => {
  let s = ready();
  const gun = equip(s, WINCHESTER);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: gun.id });
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
  assert.equal(inPlay(s, WINCHESTER)!.uses, 1);
  s = step(s, {
    type: "act",
    kind: "winchester",
    target: hound.id,
    source: gun.id,
  });
  assert.ok(!inPlay(s, WINCHESTER));
  assert.equal(s.test!.bonus, 3);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "1 more damage defeats it");
  let t = ready();
  const other = equip(t, WINCHESTER);
  const cantor = enemy(t, HELLHOUND, { damage: 0 });
  t.enemies[0].code = C(114); // an Elite with more health
  t = step(t, {
    type: "act",
    kind: "winchester",
    target: cantor.id,
    source: other.id,
  });
  t.bag = ["+8"];
  t = finishTest(t);
  t = settle(t);
  assert.equal(foe(t, cantor)!.engaged, false, "evaded");
});

test("Guerrilla Tactics (2) fights at +2 at a connecting location and deals 1 more damage", () => {
  let s = ready();
  open(s, DORMS);
  const hound = enemy(s, HELLHOUND, { location: DORMS, ...loose });
  const [tactics] = give(s, GUERRILLA2);
  s = step(s, { type: "play", id: tactics.id });
  s = choose(s, `fight:${hound.id}`);
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
});

test("Respite shuffles up to 3 level 0 events or skills back and draws 1", () => {
  let s = ready();
  const [respite] = give(s, RESPITE);
  s.player.discard.push(
    { id: "a", code: "60572" },
    { id: "b", code: "60564" },
    { id: "w", code: "60576" },
  );
  const deck = s.player.deck.length;
  s = step(s, { type: "play", id: respite.id });
  assert.equal(s.decision?.title, "Respite");
  assert.ok(
    !s.decision!.choices.some((c) => c.id === "a" || c.id === "w"),
    "level 0 only",
  );
  s = choose(s, "b");
  s = choose(s, "done");
  assert.equal(s.player.deck.length, deck + 1 - 1);
  assert.ok(!s.player.discard.some((c) => c.id === "b"));
  enemy(s, CANTOR);
  const [again] = give(s, RESPITE);
  assert.match(canPlay(s, again.id)!, /no enemies/);
});

test("Rope Trap deals 1 damage to an entering enemy and goes on a skull", () => {
  let s = ready([MIGUEL], ["skull"]);
  const [rope] = give(s, ROPE);
  s = step(s, { type: "play", id: rope.id });
  open(s, DORMS);
  const hound = enemy(s, HELLHOUND, { location: DORMS, ...loose });
  s = enter(s, hound, s.player.location);
  while (s.decision && s.decision.title !== "Rope Trap")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Rope Trap");
  s = choose(s, "use");
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 1);
  assert.ok(!s.locations.some((l) => l.attached?.some((a) => a.code === ROPE)));
});

test("Levelheaded adds +2 on a test against a scenario card", () => {
  let s = ready();
  const level = equip(s, LEVELHEADED);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  const bonus = s.test!.bonus;
  s = step(s, { type: "boost", id: level.id });
  assert.equal(s.test!.bonus, bonus + 2);
});

test("Longbow fights at agility +2 for 3 damage, ignores aloof and replenishes its arrow", () => {
  let s = ready();
  const bow = equip(s, LONGBOW);
  const hound = enemy(s, HELLHOUND, { ...loose, aloof: true });
  assert.equal(canAct(s, "fight", hound.id, bow.id), null, "ignores aloof");
  s = step(s, { type: "act", kind: "fight", target: hound.id, source: bow.id });
  assert.equal(s.test!.skill, "agility");
  assert.equal(s.test!.bonus, 2);
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "3 damage");
  assert.equal(inPlay(s, LONGBOW)!.uses, 0);
  assert.equal(canAct(s, "longbow", bow.id), null);
  s = step(s, { type: "act", kind: "longbow", target: bow.id });
  assert.equal(inPlay(s, LONGBOW)!.uses, 1);
  assert.match(canAct(s, "longbow", bow.id)!, /already/);
});

test("Makeshift Bomb deals 3 damage to each enemy and investigator when one enters", () => {
  let s = ready();
  const [bomb] = give(s, BOMB);
  open(s, DORMS);
  const start = s.player.location;
  s = step(s, { type: "play", id: bomb.id });
  s = step(s, { type: "act", kind: "move", target: DORMS });
  const hound = enemy(s, HELLHOUND, { location: start, ...loose });
  s = step(s, { type: "act", kind: "move", target: start });
  while (s.decision && s.decision.title !== "Makeshift Bomb")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.decision?.title, "Makeshift Bomb");
  s = choose(s, "use");
  s = settle(s);
  assert.equal(foe(s, hound), undefined, "3 damage defeats the Hellhound");
  assert.equal(s.player.damage, 3);
});

test("Timely Intervention (3) may be committed after the chaos token is revealed", () => {
  let s = ready([MIGUEL], ["-2"]);
  const [timely] = give(s, TIMELY3);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  s = step(s, { type: "commit", id: timely.id });
  assert.ok(s.test!.committed.includes(timely.id));
  void fastOptions;
  void party;
});

test("review: Makeshift Bomb deals all its damage before defeat reactions", () => {
  let s = ready();
  const [bomb] = give(s, BOMB);
  give(s, DRESSING);
  open(s, DORMS);
  const start = s.player.location;
  s = step(s, { type: "play", id: bomb.id });
  s = step(s, { type: "act", kind: "move", target: DORMS });
  s.player.damage = 2;
  const hound = enemy(s, HELLHOUND, { location: start, ...loose });
  s = step(s, { type: "act", kind: "move", target: start });
  while (s.decision && s.decision.title !== "Makeshift Bomb")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "use");
  while (s.decision && s.decision.title !== "Field Dressing")
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.player.damage, 5, "the Bomb's 3 damage came first");
  assert.equal(foe(s, hound), undefined);
  s = choose(s, "play");
  for (let n = 0; n < 3; n++) s = choose(s, MIGUEL);
  assert.equal(s.player.damage, 2);
});

test("review: Field Dressing offers Miguel's Knapsack draw", () => {
  let s = ready([MIGUEL], ["+1"]);
  give(s, DRESSING);
  equip(s, "60552");
  s.player.damage = 2;
  const hound = enemy(s, HELLHOUND, { damage: 2 });
  s = step(s, { type: "act", kind: "fight", target: hound.id });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Field Dressing")
    s = choose(s, s.decision.choices[0].id);
  const hand = s.player.hand.length;
  s = choose(s, "play");
  assert.equal(s.decision?.title, "Miguel’s Knapsack");
  s = choose(s, "draw");
  assert.equal(
    s.player.hand.length,
    hand - 1 + 1,
    "Field Dressing left, 1 drawn",
  );
});

test("review: Makeshift Bomb is offered once when Miguel moves in with an engaged enemy", () => {
  let s = ready();
  const [bomb] = give(s, BOMB);
  open(s, DORMS);
  const start = s.player.location;
  s = step(s, { type: "play", id: bomb.id });
  s = step(s, { type: "act", kind: "move", target: DORMS });
  enemy(s, CANTOR, { location: DORMS });
  s = step(s, { type: "act", kind: "move", target: start });
  let offers = 0;
  for (let n = 0; s.decision && n < 10; n++) {
    if (s.decision.title === "Makeshift Bomb") {
      offers++;
      s = choose(s, "skip");
    } else s = choose(s, s.decision.choices.at(-1)!.id);
  }
  assert.equal(offers, 1);
});
