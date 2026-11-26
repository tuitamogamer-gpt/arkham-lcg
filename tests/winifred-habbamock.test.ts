import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canPlay,
  commitValue,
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

// Winifred Habbamock's starter deck, card by card, against small chaos bags.
const WIN = "60301";
const ANYTHING = "60302",
  ARROGANCE = "60303",
  RECKLESS = "60304",
  LOCKPICKS = "60305",
  MAUSER = "60306",
  SWITCHBLADE = "60307",
  CIGARETTE = "60308",
  LONNIE = "60309",
  JACKET = "60310",
  STREETWISE = "60311",
  CHEAP = "60312",
  DARING = "60313",
  SLIP = "60314",
  PILFER = "60315",
  SNEAK = "60316",
  NIMBLE = "60317",
  DAREDEVIL = "60318",
  OPPORTUNIST = "60319";
const CANTOR = C(121),
  HELLHOUND = C(122),
  DORMS = C(117);
const filler = (s: GameState, n: number) =>
  give(s, ...Array.from({ length: n }, () => C(89)));

function ready(codes = [WIN], bag = ["0"]) {
  let s = createGame("easy", 60301, codes);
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

test("Winifred Habbamock is a Rogue with 8 health, 7 sanity and her released 33-card deck", () => {
  const w = card(WIN);
  assert.deepEqual(
    [w.skill_willpower, w.skill_intellect, w.skill_combat, w.skill_agility],
    [1, 3, 3, 5],
  );
  const s = ready();
  assert.equal(health(s), 8);
  assert.equal(sanity(s), 7);
  const deck = STARTER_DECKS[WIN];
  assert.equal(deck.length, 33);
  for (let n = 60305; n <= 60319; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  assert.deepEqual(
    CLASS_TEAMS.rogue.map((m) => m.code),
    ["12007", "60351", WIN],
  );
});

test("Winifred draws 1 card once per test when 2 different cards of hers are committed", () => {
  let s = ready([WIN], ["0"]);
  const [a, b] = give(s, ANYTHING, OPPORTUNIST);
  s = raw(s, { type: "act", kind: "investigate" });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  if (s.window) s = raw(s, { type: "passWindow" });
  s = raw(s, { type: "commit", id: a.id });
  s = raw(s, { type: "commit", id: b.id });
  s = raw(s, { type: "reveal" });
  const option = fastOptions(s).find((o) => o.id.endsWith(":winifred"));
  assert.ok(option, "offered before the token");
  s = raw(s, { type: "fast", id: option!.id });
  while (s.event) s = raw(s, { type: "continue", eventId: s.event.id });
  assert.ok(
    !fastOptions(s).some((o) => o.id.endsWith(":winifred")),
    "once per test",
  );
  assert.equal(s.player.hand.length, 1);
});

test("Winifred's elder sign returns a committed card for every 2 points of success", () => {
  let s = ready([WIN], ["elder_sign"]);
  const [nimble] = give(s, NIMBLE);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: nimble.id });
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 1);
  s = step(s, { type: "resolve" });
  while (s.decision && s.decision.title !== "Winifred’s elder sign")
    s = choose(s, s.decision.choices.at(-1)!.id);
  s = choose(s, nimble.id);
  s = settle(s);
  assert.ok(s.player.hand.some((c) => c.id === nimble.id));
});

test("Anything You Can Do, Better adds six wild icons to her own test only", () => {
  let s = ready([WIN, C(1)]);
  const [any] = give(s, ANYTHING);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, any.id), 6);
});

test("Arrogance is committed by force, subtracts 1, and returns to hand after a success", () => {
  let s = ready([WIN], ["0"]);
  const [arrogance] = give(s, ARROGANCE);
  s = step(s, { type: "act", kind: "investigate" });
  assert.ok(s.test!.committed.includes(arrogance.id));
  assert.equal(commitValue(s, arrogance.id), -1);
  s = finishTest(s);
  s = settle(s);
  assert.ok(s.player.hand.some((c) => c.id === arrogance.id));
  assert.equal(s.player.clues, 1, "3 - 1 against shroud 2");
});

test("Reckless must be alone, returns after a failure, and costs 2 resources at the end of the turn", () => {
  let s = ready([WIN], ["auto_fail"]);
  const [reckless, nimble] = give(s, RECKLESS, NIMBLE);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: reckless.id });
  assert.ok(s.test!.committed.includes(reckless.id));
  s = step(s, { type: "commit", id: nimble.id });
  assert.ok(!s.test!.committed.includes(nimble.id));
  s = finishTest(s);
  s = settle(s);
  assert.ok(s.player.hand.some((c) => c.id === reckless.id));
  s = step(s, { type: "endTurn" });
  s = settle(s);
  // 10 - 2 for Reckless, + 1 in the upkeep that follows.
  assert.equal(party(s).find((p) => p.code === WIN)!.resources, 9);
});

test("Lockpicks from her deck add agility to an investigation", () => {
  let s = ready();
  const picks = equip(s, LOCKPICKS);
  s = step(s, { type: "act", kind: "investigate", source: picks.id });
  assert.equal(s.test!.addedSkill, "agility");
});

test("Mauser C96 exhausts, adds 1 combat and 1 damage, and may ready after a success by 2", () => {
  let s = ready([WIN], ["0"]);
  const mauser = equip(s, MAUSER);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: mauser.id,
  });
  assert.equal(s.test!.bonus, 1);
  assert.equal(inPlay(s, MAUSER)!.exhausted, true);
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Mauser C96")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "ready");
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2);
  assert.equal(inPlay(s, MAUSER)!.exhausted, false);
  assert.equal(inPlay(s, MAUSER)!.uses, 4);
});

test("Switchblade deals 1 more damage after a success by 2 or more", () => {
  let s = ready([WIN], ["+1"]);
  const blade = equip(s, SWITCHBLADE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: hound.id,
    source: blade.id,
  });
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.damage, 2, "3 + 1 against 2: by 2");
});

test("Lucky Cigarette Case draws after a success by 2 or more", () => {
  let s = ready([WIN], ["+1"]);
  equip(s, CIGARETTE);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s);
  while (s.decision && s.decision.title !== "Lucky Cigarette Case")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 1);
});

test("Lonnie Ritter gives +1 combat and repairs an Item for 1 resource", () => {
  let s = ready();
  const lonnie = equip(s, LONNIE, { horror: 1 });
  assert.equal(stats(s, "combat"), 4);
  equip(s, JACKET, { damage: 1 });
  s = step(s, { type: "act", kind: "lonnie", target: lonnie.id });
  s = settle(s);
  assert.equal(inPlay(s, JACKET)!.damage, 0);
  assert.equal(inPlay(s, LONNIE)!.horror, 0);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.actions, 3);
});

test("Leather Jacket is a Fast asset", () => {
  let s = ready();
  const [jacket] = give(s, JACKET);
  s = step(s, { type: "play", id: jacket.id });
  assert.ok(inPlay(s, JACKET));
  assert.equal(s.player.actions, 3);
});

test("Streetwise adds 2 intellect or agility for 2 resources", () => {
  let s = ready();
  const street = equip(s, STREETWISE);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "boost", id: street.id });
  assert.equal(s.test!.bonus, 2);
  assert.equal(s.player.resources, 8);
});

test("Cheap Shot adds agility and evades after a success by 2 or more", () => {
  let s = ready([WIN], ["0"]);
  const cantor = enemy(s, CANTOR, { damage: 0 });
  const [cheap] = give(s, CHEAP);
  s = step(s, { type: "play", id: cheap.id });
  assert.equal(s.test!.addedSkill, "agility");
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, cantor)!.damage, 1);
  assert.equal(foe(s, cantor)!.engaged, false);
});

test("Daring Maneuver adds 2 when Winifred would succeed", () => {
  let s = ready([WIN], ["0"]);
  give(s, DARING);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Daring Maneuver");
  s = choose(s, "play");
  assert.equal(s.test!.margin, 3);
});

test("Slip Away adds intellect and keeps a non-Elite enemy exhausted after a success by 2", () => {
  let s = ready([WIN], ["0"]);
  const hound = enemy(s, HELLHOUND);
  const [slip] = give(s, SLIP);
  s = step(s, { type: "play", id: slip.id });
  assert.equal(s.test!.addedSkill, "intellect");
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, hound)!.engaged, false);
  assert.equal(foe(s, hound)!.skipReady, true);
});

test("Pilfer investigates with agility and finds 2 more clues", () => {
  let s = ready([WIN], ["0"]);
  const [pilfer] = give(s, PILFER);
  s = step(s, { type: "play", id: pilfer.id });
  assert.equal(s.test!.skill, "agility");
  s = finishTest(s);
  s = settle(s);
  assert.equal(s.player.clues, 3);
});

test("Sneak By gains 2 resources and evades", () => {
  let s = ready();
  enemy(s, HELLHOUND);
  const [sneak] = give(s, SNEAK);
  s = step(s, { type: "play", id: sneak.id });
  assert.equal(s.player.resources, 12);
  assert.equal(s.test?.kind, "evade");
});

test("Nimble moves once for each point of success, up to 3", () => {
  let s = ready([WIN], ["0"]);
  open(s, DORMS);
  const [nimble] = give(s, NIMBLE);
  const hound = enemy(s, HELLHOUND);
  s = step(s, { type: "act", kind: "evade", target: hound.id });
  s = finishTest(s, nimble.id);
  while (s.decision && s.decision.title !== "Nimble")
    s = choose(s, s.decision.choices[0].id);
  s = choose(s, DORMS);
  assert.equal(s.player.location, DORMS);
});

test("Daredevil commits the first Rogue skill it finds and shuffles weaknesses back", () => {
  let s = ready();
  s.player.deck = [
    { id: "w", code: RECKLESS },
    { id: "x", code: C(89) },
    { id: "skill", code: OPPORTUNIST },
    { id: "y", code: C(89) },
  ];
  const [dare] = give(s, DAREDEVIL);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: dare.id });
  assert.ok(s.test!.committed.includes("skill"));
  assert.ok(s.player.discard.some((c) => c.id === "x"));
  assert.ok(
    s.player.deck.some((c) => c.id === "w"),
    "the weakness goes back",
  );
  assert.ok(validSave(structuredClone(s)));
});

test("Opportunist returns to hand after a success by 3 or more", () => {
  let s = ready([WIN], ["+1"]);
  const [opp] = give(s, OPPORTUNIST);
  s = step(s, { type: "act", kind: "investigate" });
  s = finishTest(s, opp.id);
  s = settle(s);
  assert.ok(
    s.player.hand.some((c) => c.id === opp.id),
    "3 + 1 + 1 against 2: by 3",
  );
});

test("Arrogance is committed only when a queued test opens, so saves stay valid", () => {
  let s = ready([WIN], ["0"]);
  give(s, ARROGANCE);
  s.testInProgress = true;
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 1,
    title: "Queued fixture",
  } as Effect);
  assert.equal(s.queuedTests?.[0]?.test.committed.length, 0);
  assert.ok(validSave(structuredClone(s)));
});

test("cards Daredevil commits cannot be taken back", () => {
  let s = ready();
  s.player.deck = [
    { id: "skill", code: OPPORTUNIST },
    { id: "y", code: C(89) },
  ];
  const [dare] = give(s, DAREDEVIL);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "commit", id: dare.id });
  s = step(s, { type: "commit", id: "skill" });
  s = step(s, { type: "commit", id: dare.id });
  assert.ok(s.test!.committed.includes("skill"));
  assert.ok(s.test!.committed.includes(dare.id));
});

test("Daredevil on a teammate's test skips skills she may only commit to her own", () => {
  let s = ready([C(1), WIN], ["0"]);
  const win = party(s).find((p) => p.code === WIN)!;
  win.location = s.player.location;
  win.deck = [
    { id: "opp", code: OPPORTUNIST },
    { id: "nim", code: NIMBLE },
    { id: "y", code: C(89) },
  ];
  win.hand.push({ id: "dare", code: DAREDEVIL });
  s = step(s, { type: "act", kind: "evade", target: enemy(s, HELLHOUND).id });
  s = step(s, { type: "commit", id: "dare" });
  assert.ok(!s.test!.committed.includes("opp"));
  assert.ok(s.test!.committed.includes("nim"));
});

test("Lonnie Ritter may choose an undamaged Item to heal her own horror", () => {
  let s = ready();
  const lonnie = equip(s, LONNIE, { horror: 1 });
  equip(s, JACKET);
  s = step(s, { type: "act", kind: "lonnie", target: lonnie.id });
  s = settle(s);
  assert.equal(inPlay(s, LONNIE)!.horror, 0);
});
