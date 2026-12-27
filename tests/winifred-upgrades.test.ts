import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  card,
  code as C,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import { choose, play } from "./upgradeFixtures";
import * as fixture from "./upgradeFixtures";
import {
  canAct,
  canCommit,
  canPlay,
  canUncommit,
  commitOwner,
  commitValue,
  fastOptions,
  party,
  reduceGame as raw,
  testValue,
} from "../src/game/engine";
import {
  buy,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { decodeSave, validSave } from "../src/game/storage";
import { isUndoBarrier } from "../src/game/undo";
import type {
  Asset,
  Enemy,
  GameState,
  Instance,
  Investigator,
} from "../src/game/types";

const WIN = "60301",
  COURAGE = "60320",
  MAUSER = "60321",
  DARING = "60322",
  CHEAP = "60323",
  SLIP = "60324",
  MANUAL = "60325",
  CASE = "60326",
  SHARP = "60327",
  PILFER = "60328",
  BACKSTAB = "60329",
  COPYCAT = "60330",
  BERETTA = "60331",
  CHUCK = "60332";
const HOUND = C(122),
  SERVANT = C(114),
  DANI = C(1);

let serial = 0;
const item = (code: string): Instance => ({ code, id: `wini-${++serial}` });
const ready = (token = "0", codes = [WIN]) => fixture.ready(codes, [token]);
const give = (s: GameState, code: string, p: Investigator = s.player) =>
  fixture.give(s, code, p).id;
const equip = (s: GameState, code: string, extra: Partial<Asset> = {}) =>
  fixture.equip(s, code, extra).id;
const enemy = (s: GameState, code = HOUND, extra: Partial<Enemy> = {}) =>
  fixture.enemy(s, code, extra).id;
const member = (s: GameState, code = WIN) =>
  party(s).find((p) => p.code === code)!;
const held = (s: GameState, id: string) =>
  member(s).assets.find((x) => x.id === id)!;
const inHand = (s: GameState, id: string) =>
  member(s).hand.some((x) => x.id === id);
const commit = (s: GameState, id: string) => step(s, { type: "commit", id });
const investigate = (s: GameState) =>
  step(s, { type: "act", kind: "investigate" });
const end = (s: GameState) => step(s, { type: "endTurn" });
function until(s: GameState, stop?: string) {
  for (let n = 0; s.decision && s.decision.title !== stop; n++) {
    assert.ok(n < 15, s.decision.title);
    s = choose(s, s.decision.choices[0].id);
  }
  if (stop) assert.equal(s.decision?.title, stop);
  return s;
}
function finish(s: GameState) {
  s = step(s, { type: "reveal" });
  assert.equal(s.test?.stage, "revealed", s.decision?.title || "test missing");
  return step(s, { type: "resolve" });
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json), "save is valid");
  const result = decodeSave(json);
  assert.ok(result);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), json);
  return result;
}

test("Winifred can spend XP on all thirteen upgrades and brings the purchased cards", () => {
  const starter = [...STARTER_DECKS[WIN]];
  const offers = upgradeChoices(WIN, starter, 5);
  const codes = Array.from({ length: 13 }, (_, i) => String(60320 + i));
  assert.deepEqual(
    offers.map((x) => x.code),
    codes,
  );
  for (const c of offers) {
    assert.equal(
      UPGRADE_CARDS[WIN].filter((code) => code === c.code).length,
      2,
    );
    assert.equal(c.cost, card(c.code).xp);
    const purchase = buy({ deck: starter, xp: 5 }, WIN, c.code, "60305");
    assert.equal(purchase.deck.length, starter.length);
    assert.ok(purchase.deck.includes(c.code));
    assert.equal(purchase.xp, 5 - c.cost);
    assert.ok(validCampaignDeck(WIN, purchase.deck));
    const fresh = createGame("easy", 100, [WIN], { [WIN]: purchase.deck });
    assert.ok(
      [...fresh.player.hand, ...fresh.player.deck].some(
        (x) => x.code === c.code,
      ),
    );
  }
});

test("Liquid Courage spends an action and a supply, heals the chosen investigator, and they test and draw", () => {
  let s = ready("0", [WIN, DANI]);
  const id = equip(s, COURAGE);
  assert.match(canAct(s, "courage", id)!, /horror/);
  s.player.horror = 2;
  member(s, DANI).horror = 2;
  s = step(s, { type: "act", kind: "courage", target: id });
  assert.equal(s.decision?.title, "Liquid Courage");
  s = choose(reload(s), DANI);
  assert.equal(s.player.code, DANI);
  assert.equal(s.player.horror, 1);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.test?.difficulty, 2);
  s = until(finish(s));
  assert.equal(s.player.code, WIN);
  assert.equal(member(s, DANI).hand.length, 1);
  assert.equal(s.player.horror, 2);
  assert.equal(s.player.actions, 2);
  assert.equal(held(s, id).uses, 3);
  assert.equal(held(s, id).exhausted, false);
});
test("Liquid Courage on failure heals again and discards at random from the drinker's hand", () => {
  let s = ready();
  const id = equip(s, COURAGE, { uses: 1 });
  s.player.horror = 2;
  give(s, C(89));
  give(s, C(89));
  s = step(s, { type: "act", kind: "courage", target: id });
  assert.equal(s.player.horror, 1);
  assert.equal(testValue(s), 1);
  s = until(finish(s));
  assert.equal(s.player.horror, 0);
  assert.equal(s.player.discard.length, 1);
  assert.equal(s.player.hand.length, 1);
  assert.equal(held(s, id).uses, 0);
  assert.match(canAct(s, "courage", id)!, /supplies/);
});
test("Liquid Courage cannot reach an investigator at another location", () => {
  const s = ready("0", [WIN, DANI]);
  const id = equip(s, COURAGE);
  member(s, DANI).horror = 1;
  member(s, DANI).location = C(117);
  assert.ok(canAct(s, "courage", id));
});
function shoot(s: GameState, weapon: string) {
  const id = equip(s, weapon);
  const target = enemy(s);
  s = step(s, { type: "act", kind: "fight", source: id, target });
  return { s, id, target };
}
for (const [token, branch, readied, gain] of [
  ["-2", "", false, 0],
  ["-1", "ready", true, 0],
  ["0", "gain", false, 1],
  ["+1", "", true, 1],
] as const)
  test(`Mauser C96 (2) handles margin ${3 + Number(token)}${branch ? " · " + branch : ""}`, () => {
    const attack = shoot(ready(token), MAUSER);
    const { id, target } = attack;
    let s = attack.s;
    assert.equal(s.test?.bonus, 2);
    assert.equal(held(s, id).exhausted, true);
    assert.equal(held(s, id).uses, 4);
    s = finish(s);
    if (branch) s = choose(until(s, "Mauser C96 (2)"), branch);
    else assert.ok(!s.decision);
    assert.equal(s.enemies[0].damage, 2);
    assert.equal(s.player.resources, 10 + gain);
    assert.equal(held(s, id).exhausted, !readied);
    assert.equal(!canAct(s, "fight", target, id), readied);
  });

for (const [token, branch, readied, kills] of [
  ["-4", "", false, false],
  ["-3", "ready", true, false],
  ["-2", "damage", false, true],
  ["-1", "", true, true],
] as const)
  test(`Beretta M1918 handles margin ${5 + Number(token)}${branch ? " · " + branch : ""}`, () => {
    const attack = shoot(ready(token), BERETTA);
    let s = attack.s;
    const { id } = attack;
    assert.equal(s.test?.bonus, 4);
    assert.equal(held(s, id).uses, 3);
    assert.equal(held(s, id).exhausted, true);
    s = finish(s);
    if (branch) s = choose(until(s, "Beretta M1918"), branch);
    else assert.ok(!s.decision);
    assert.equal(!s.enemies.length, kills);
    if (!kills) assert.equal(s.enemies[0].damage, 2);
    assert.equal(held(s, id).exhausted, !readied);
    assert.equal(s.player.actions, 2);
  });
test("An empty Beretta cannot attack and occupies two hands", () => {
  let s = ready();
  const jacket = equip(s, "60310");
  const blade = equip(s, "60307");
  s = play(s, BERETTA);
  s = until(s);
  assert.ok(held(s, jacket));
  assert.ok(!held(s, blade));
  const gun = s.player.assets.find((a) => a.code === BERETTA)!;
  gun.uses = 0;
  assert.match(canAct(s, "fight", enemy(s), gun.id)!, /ammunition/);
});

for (const [id, skill, difficulty, value] of [
  ["skip", "combat", 2, 6],
  ["agility", "agility", 2, 8],
  ["evade", "combat", 4, 6],
  ["both", "agility", 4, 8],
] as const)
  test(`Sharpshooter · ${id} transfers combat modifiers and pays firearm costs once`, () => {
    const start = ready();
    const sharp = equip(start, SHARP);
    equip(start, "60309");
    const attack = shoot(start, MAUSER);
    let s = choose(reload(attack.s), id);
    assert.equal(s.test?.skill, skill);
    assert.equal(s.test?.difficulty, difficulty);
    assert.equal(testValue(s), value);
    assert.equal(s.player.actions, 2);
    assert.equal(held(s, sharp).exhausted, id !== "skip");
    assert.equal(held(s, attack.id).uses, 4);
    assert.equal(held(s, attack.id).exhausted, true);
    assert.equal(s.test?.source, attack.id);
  });
test("Sharpshooter does not modify attacks made with a Switchblade", () => {
  const start = ready();
  const sharp = equip(start, SHARP);
  const { s } = shoot(start, "60307");
  assert.ok(!s.decision);
  assert.equal(held(s, sharp).exhausted, false);
});

test("Daring Maneuver (2) is a reaction only, adds 3, draws one, and permits another Maneuver", () => {
  let s = ready();
  const id = give(s, DARING);
  const other = give(s, "60313");
  assert.match(canPlay(s, id)!, /reaction/);
  s = step(investigate(s), { type: "reveal" });
  assert.equal(s.decision?.title, "Daring Maneuver (2)");
  s = choose(reload(s), "play");
  assert.equal(s.decision?.title, "Daring Maneuver");
  assert.equal(inHand(s, id), false);
  assert.ok(inHand(s, other));
  assert.equal(s.player.hand.length, 2);
  s = choose(s, "play");
  assert.equal(s.test?.margin, 6);
  assert.equal(s.player.discard.length, 2);
  assert.equal(s.player.hand.length, 1);
});
test("Daring Maneuver (2) cannot turn a failed test into a success", () => {
  let s = ready("-2");
  const id = give(s, DARING);
  s = step(investigate(s), { type: "reveal" });
  assert.equal(s.test?.success, false);
  assert.ok(!s.decision);
  assert.ok(inHand(s, id));
});
test("Lucky Cigarette Case (3) reveals exactly the success margin, draws one and shuffles", () => {
  let s = ready("+1");
  const id = equip(s, CASE);
  s.player.deck = [item("60310"), item(BERETTA), item(MAUSER), item("60313")];
  const [first, second, ...rest] = s.player.deck;
  const initialSeed = s.seed;
  s = until(finish(investigate(s)), "Lucky Cigarette Case (3)");
  assert.equal(held(s, id).exhausted, false);
  const before = s;
  s = choose(s, "search");
  assert.equal(held(s, id).exhausted, true);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [first.id, second.id],
  );
  assert.equal(
    isUndoBarrier(before, s, { type: "choose", id: "search" }),
    true,
  );
  const seed = s.seed;
  s = choose(reload(s), second.id);
  assert.ok(inHand(s, second.id));
  assert.deepEqual(
    s.player.deck.map((c) => c.id).sort(),
    [first, ...rest].map((c) => c.id).sort(),
  );
  assert.notEqual(s.seed, seed);
  assert.notEqual(s.seed, initialSeed);
  assert.equal(s.player.hand.length, 1);
});
test("Lucky Cigarette Case (3) triggers at +1 and can be declined without looking", () => {
  let s = ready();
  const id = equip(s, CASE);
  const before = s.player.deck;
  s = until(finish(investigate(s)), "Lucky Cigarette Case (3)");
  s = choose(s, "skip");
  assert.equal(held(s, id).exhausted, false);
  assert.deepEqual(s.player.deck, before);
  s.bag = ["-1"];
  s = finish(investigate(s));
  assert.ok(!s.decision);
});
test("Lucky Cigarette Case (3) cannot search an empty deck", () => {
  let s = ready();
  const id = equip(s, CASE);
  s.player.deck = [];
  s = finish(investigate(s));
  assert.ok(!s.decision);
  assert.equal(held(s, id).exhausted, false);
});

for (const [code, skill, added, expectedValue, ret, diff] of [
  [CHEAP, "combat", "agility", 8, 3, 2],
  [SLIP, "agility", "intellect", 8, 3, 4],
  [PILFER, "agility", undefined, 5, 2, 2],
  [BACKSTAB, "agility", undefined, 5, 2, 2],
] as const)
  for (const margin of [0, 1, ret - 1, ret].filter(
    (n, i, l) => l.indexOf(n) === i,
  ))
    test(`${card(code).name} · margin ${margin} · correct effect and only the played copy can return`, () => {
      let s = ready(String(diff + margin - expectedValue), [WIN, DANI]);
      const first = item(code);
      s.player.discard.push(first);
      if (code !== PILFER) enemy(s);
      const id = give(s, code);
      s = step(s, { type: "play", id });
      assert.equal(s.test?.skill, skill);
      assert.equal(s.test?.addedSkill, added);
      assert.equal(testValue(s), expectedValue);
      assert.equal(s.test?.eventId, id);
      assert.equal(s.player.damage, 0);
      assert.equal(s.player.actions, 2);
      s = until(finish(s));
      assert.ok(!inHand(s, id), "wait until turn end");
      assert.ok(s.player.discard.some((c) => c.id === id));
      switch (code) {
        case CHEAP:
          assert.equal(s.enemies[0].damage, 1);
          assert.equal(s.enemies[0].exhausted, margin >= 1);
          assert.equal(s.enemies[0].engaged, margin === 0);
          break;
        case SLIP:
          assert.equal(s.enemies[0].exhausted, true);
          assert.equal(!!s.enemies[0].skipReady, margin >= 1);
          break;
        case PILFER:
          assert.equal(s.player.clues, 3);
          break;
        case BACKSTAB:
          assert.equal(s.enemies.length, 0);
          break;
      }
      s = end(s);
      assert.equal(inHand(s, id), margin >= ret);
      assert.equal(inHand(s, first.id), false);
    });
test("Slip Away (2) evades an Elite but never prevents it readying", () => {
  let s = ready();
  enemy(s, SERVANT);
  s = until(finish(play(s, SLIP)));
  assert.equal(s.enemies[0].exhausted, true);
  assert.ok(!s.enemies[0].skipReady);
});
test("Two successful upgraded Pilfers return separately through a save and turn handoff", () => {
  let s = ready("0", [WIN, DANI]);
  const first = give(s, PILFER);
  const second = give(s, PILFER);
  for (const id of [first, second])
    s = until(finish(step(s, { type: "play", id })));
  assert.equal(s.player.clues, 6);
  s = end(reload(s));
  assert.deepEqual(
    member(s)
      .hand.map((c) => c.id)
      .sort(),
    [first, second].sort(),
  );
});
test("Events without a legal target cost nothing", () => {
  const s = ready();
  s.locations.find((l) => l.code === s.player.location)!.clues = 0;
  for (const code of [CHEAP, SLIP, PILFER, BACKSTAB]) {
    const id = give(s, code);
    assert.ok(canPlay(s, id));
    const after = step(s, { type: "play", id });
    assert.equal(after.player.actions, 3);
    assert.equal(after.player.resources, 10);
  }
});
test("Backstab (3) can still hit an engaged teammate on failure and does not return", () => {
  let s = ready("auto_fail", [WIN, DANI]);
  enemy(s, HOUND, { engagedWith: DANI });
  const id = give(s, BACKSTAB);
  s = until(finish(step(s, { type: "play", id })));
  assert.equal(member(s, DANI).damage, 3);
  assert.equal(s.enemies[0].damage, 0);
  s = end(s);
  assert.ok(!inHand(s, id));
});

for (const [token, n] of [
  ["-3", 1],
  ["-2", 2],
  ["auto_fail", 0],
] as const)
  test(`Manual Dexterity (2) commits 3 icons, max one by title and draws ${n} at token ${token}`, () => {
    let s = ready(token);
    const id = give(s, MANUAL);
    const other = give(s, C(91));
    const hound = enemy(s);
    s = step(s, { type: "act", kind: "evade", target: hound });
    s = commit(s, id);
    assert.equal(commitValue(s, id), 3);
    assert.ok(!canCommit(s, other));
    s = until(finish(s));
    assert.equal(s.player.hand.length, 1 + n);
  });
test("Manual Dexterity (2) draws for Winifred when she assists Daniela", () => {
  let s = ready("+1", [DANI, WIN]);
  const id = give(s, MANUAL, member(s));
  const hound = enemy(s);
  s = step(s, { type: "act", kind: "evade", target: hound });
  s = until(finish(commit(s, id)));
  assert.equal(member(s, DANI).hand.length, 0);
  assert.equal(member(s).hand.length, 2);
});

test("Copycat in solo adds its own wild icon without searching your own discard pile", () => {
  let s = ready();
  const id = give(s, COPYCAT);
  s.player.discard.push(item(C(39)));
  s = commit(investigate(s), id);
  assert.ok(!s.decision);
  assert.equal(commitValue(s, id), 1);
  assert.deepEqual(s.test!.committed, [id]);
  s = finish(s);
  assert.equal(s.player.clues, 1);
});
test("Copycat borrows another investigator's legal skill across the map and puts it under the owner's deck", () => {
  let s = ready("0", [WIN, DANI]);
  const owner = member(s, DANI);
  owner.location = C(117);
  Object.assign(
    s.locations.find((l) => l.code === owner.location)!,
    {
      active: true,
      revealed: true,
    },
  );
  const ded = item(C(39)),
    wrong = item(C(91)),
    notSkill = item(C(22)),
    own = item(C(39));
  owner.discard = [wrong, notSkill, ded];
  s.player.discard = [own];
  const deck = owner.deck;
  const id = give(s, COPYCAT);
  s = commit(investigate(s), id);
  assert.equal(s.decision?.title, "Copycat");
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    [ded.id],
  );
  s = choose(reload(s), ded.id);
  assert.equal(commitOwner(s, ded.id)?.code, WIN);
  assert.equal(commitValue(s, ded.id), 1);
  assert.equal(canUncommit(s, ded.id), false);
  assert.equal(canUncommit(s, id), false);
  assert.deepEqual(member(s, DANI).discard, [wrong, notSkill]);
  const broken = structuredClone(s);
  broken.limbo!.find((c) => c.id === ded.id)!.bottomOf = "unknown";
  assert.equal(validSave(broken), false);
  s = until(finish(reload(s)));
  assert.equal(s.player.clues, 2);
  assert.deepEqual(member(s, DANI).deck, [...deck, ded]);
  assert.deepEqual(
    s.player.discard.map((c) => c.id),
    [own.id, id],
  );
  assert.ok(!s.limbo?.length);
});
test("Copycat triggers a borrowed skill's commitment effects and returns it even after failure", () => {
  let s = ready("auto_fail", [WIN, "60351"]);
  const door = item("60370");
  member(s, "60351").discard.push(door);
  const id = give(s, COPYCAT);
  s = choose(commit(investigate(s), id), door.id);
  assert.equal(s.player.resources, 12);
  s = until(finish(s));
  assert.equal(member(s).resources, 10);
  assert.equal(member(s, "60351").deck.at(-1)?.id, door.id);
});
test("Copycat pays Soul Link's additional cost and resumes the same skill test", () => {
  let s = ready("0", [WIN, C(10)]);
  const link = item(C(67));
  member(s, C(10)).discard.push(link);
  const id = give(s, COPYCAT);
  s = until(choose(commit(investigate(s), id), link.id));
  assert.equal(s.player.horror, 1);
  assert.equal(testValue(s), 7);
  s = until(finish(s));
  assert.equal(member(s, C(10)).deck.at(-1)?.id, link.id);
});
test("Copycat respects the title limit and attack-only restrictions", () => {
  let s = ready("0", [WIN, DANI]);
  member(s, DANI).discard.push(item("60228"), item("60167"));
  const perception = give(s, C(93)),
    copy = give(s, COPYCAT);
  s = commit(commit(investigate(s), perception), copy);
  assert.ok(!s.decision);
  assert.deepEqual(s.test!.committed, [perception, copy]);
});
test("Daredevil can commit Copycat, which can borrow a skill to assist another investigator", () => {
  let s = ready("0", [DANI, WIN, "60201"]);
  const borrowed = item(C(39)),
    ownOnly = item("60369");
  const copy = item(COPYCAT);
  member(s, "60201").discard.push(borrowed, ownOnly);
  member(s).deck.unshift(copy);
  const dare = give(s, "60318", member(s));
  s = commit(investigate(s), dare);
  assert.equal(s.decision?.title, "Copycat");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [borrowed.id],
  );
  s = choose(s, borrowed.id);
  assert.deepEqual(s.test!.committed, [dare, copy.id, borrowed.id]);
  assert.ok(!canUncommit(s, copy.id));
  s = until(finish(s));
  assert.equal(member(s, DANI).clues, 2);
  assert.equal(member(s, "60201").deck.at(-1)?.id, borrowed.id);
  assert.equal(member(s).discard.length, 2);
});
test("Copycat and its borrowed skill qualify for Winifred's once-per-test draw, but only Copycat may return on elder sign", () => {
  let s = ready("elder_sign", [WIN, DANI]);
  const borrowed = item(C(39));
  member(s, DANI).discard.push(borrowed);
  const copy = give(s, COPYCAT);
  s = choose(commit(investigate(s), copy), borrowed.id);
  s = raw(s, { type: "reveal" });
  const win = fastOptions(s).find((o) => o.id.endsWith(":winifred"));
  assert.ok(win);
  s = step(s, { type: "fast", id: win.id });
  assert.equal(s.player.hand.length, 1);
  s = until(step(s, { type: "resolve" }), "Winifred’s elder sign");
  assert.ok(!s.decision?.choices.some((c) => c.id === borrowed.id));
  s = until(choose(s, copy));
  assert.ok(inHand(s, copy));
  assert.equal(member(s, DANI).deck.at(-1)?.id, borrowed.id);
});

for (const [branch, spent, price, bonus] of [
  ["fastCost", 0, 2, 0],
  ["fastSkill", 0, 4, 2],
  ["costSkill", 1, 2, 2],
  ["skip", 1, 4, 0],
] as const)
  test(`Chuck Fergus · Pilfer · ${branch} applies exactly the selected pair and scopes the boost`, () => {
    let s = ready();
    const chuck = equip(s, CHUCK);
    s = play(s, PILFER);
    assert.equal(s.decision?.title, "Chuck Fergus");
    assert.equal(s.player.resources, 10);
    assert.equal(s.player.actions, 3);
    s = choose(reload(s), branch);
    assert.equal(s.test?.bonus, bonus);
    assert.equal(s.player.actions, 3 - spent);
    assert.equal(s.player.actionsTaken, spent);
    assert.equal(s.player.resources, 10 - price);
    assert.equal(held(s, chuck).exhausted, branch !== "skip");
    s = until(finish(s));
    assert.equal(s.player.clues, 3);
    s = investigate(s);
    assert.equal(s.test?.bonus, 0);
  });
test("Chuck can make a Tactic Fast and affordable with no actions left, and cancel is free", () => {
  let s = ready();
  s.player.resources = 1;
  s.player.actions = 0;
  enemy(s);
  const chuck = equip(s, CHUCK);
  const id = give(s, BACKSTAB);
  assert.equal(canPlay(s, id), null);
  s = step(s, { type: "play", id });
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    ["fastCost", "cancel"],
  );
  s = choose(s, "cancel");
  assert.equal(held(s, chuck).exhausted, false);
  assert.ok(inHand(s, id));
  s = choose(step(s, { type: "play", id }), "fastCost");
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 0);
  assert.equal(s.test?.skill, "agility");
  s = until(finish(s));
  assert.equal(s.enemies.length, 0);
});
test("Chuck must be ready and a Trick's reduced cost still matters", () => {
  const s = ready();
  s.player.resources = 1;
  const a = equip(s, CHUCK);
  assert.match(canPlay(s, give(s, PILFER))!, /resources/);
  held(s, a).exhausted = true;
  enemy(s);
  assert.match(canPlay(s, give(s, CHEAP))!, /resources/);
  assert.ok(canPlay(s, give(s, DARING))?.includes("reaction"));
});
test("Chuck adds skill to a fighting Trick without provoking, including before target selection", () => {
  let s = ready();
  equip(s, CHUCK);
  enemy(s);
  const other = enemy(s);
  s = choose(play(s, CHEAP), "costSkill");
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  assert.equal(s.player.resources, 10);
  s = choose(s, other);
  assert.equal(s.test?.target, other);
  assert.equal(testValue(s), 10);
  assert.equal(s.test?.bonus, 2);
  s = until(finish(s));
  assert.equal(s.enemies.find((e) => e.id === other)?.damage, 1);
});
test("Chuck prevents attacks of opportunity on Fast Pilfer but normal-speed Pilfer still provokes", () => {
  for (const branch of ["fastCost", "costSkill"]) {
    const s = ready();
    equip(s, CHUCK);
    enemy(s);
    const result = until(choose(play(s, PILFER), branch));
    assert.equal(
      result.player.damage,
      branch === "fastCost" ? 0 : card(HOUND).enemy_damage,
    );
    assert.equal(result.test?.source, PILFER);
  }
});
test("Chuck can grant Fast to Slip Away in a turn window without spending an action or resource", () => {
  let s = ready();
  const chuck = equip(s, CHUCK);
  const slip = give(s, SLIP);
  s = step(s, { type: "act", kind: "resource" });
  enemy(s);
  s = raw(s, { type: "openWindow" });
  const option = fastOptions(s).find(
    (o) => o.action.type === "play" && o.action.id === slip,
  );
  assert.ok(option);
  s = step(s, { type: "fast", id: option.id });
  assert.equal(s.decision?.title, "Chuck Fergus");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["fastCost", "fastSkill", "cancel"],
  );
  s = choose(s, "fastCost");
  assert.equal(s.test?.source, SLIP);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 11);
  assert.equal(held(s, chuck).exhausted, true);
  s = until(finish(s));
  assert.equal(s.enemies[0].skipReady, true);
  assert.equal(s.queue.length, 0);
});
