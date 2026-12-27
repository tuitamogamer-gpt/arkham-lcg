import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import { card, code as C } from "../src/game/data";
import {
  availableConnections,
  canAct,
  canPlay,
  fastOptions,
  location,
  party,
  printedAloof,
  quadMoveAvailable,
  reduceGame,
} from "../src/game/engine";
import { printedUses } from "../src/game/cards";
import { districtName } from "../src/game/districts";
import type {
  Action,
  Asset,
  Effect,
  Enemy,
  GameState,
} from "../src/game/types";
import { isUndoBarrier } from "../src/game/undo";
import { decodeSave } from "../src/game/storage";

const TRISH = C(7),
  DEXTER = C(10),
  JOE = C(4);
let serial = 0;
const copy = (code: string) => ({ code, id: `district-${++serial}` });

function ready(at: number, investigators = [TRISH]) {
  let s = createGame("standard", 51, investigators, {}, { scenarioId: C(133) });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  // Pin the relevant printing while keeping the chapter map and hidden suspects.
  for (const pair of [
    [145, 146],
    [147, 148],
    [155, 156],
  ]) {
    if (!pair.includes(at) || s.locations.some((l) => l.code === C(at)))
      continue;
    const l = s.locations.find((x) => pair.map((n) => C(n)).includes(x.code))!;
    if (s.underLocations?.[l.code]) {
      s.underLocations[C(at)] = s.underLocations[l.code];
      delete s.underLocations[l.code];
    }
    l.code = C(at);
    if (at === 156) s.campaign.campusSaved = true;
  }
  for (const l of s.locations) {
    l.revealed = true;
    l.clues = 1;
  }
  for (const p of party(s)) {
    p.location = C(at);
    p.resources = 10;
    p.hand = [];
    p.assets = [];
    p.deck = [17, 19, 20, 30, 38, 39, 45, 48, 51, 52].map((n) => copy(C(n)));
    p.discard = [];
  }
  s.enemies = [];
  s.bag = ["0"];
  return s;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}) {
  const a = {
    ...copy(code),
    uses: printedUses(code),
    exhausted: false,
    horror: 0,
    damage: 0,
    ...extra,
  };
  s.player.assets.push(a);
  return a;
}
function spawn(s: GameState, n: number, extra: Partial<Enemy> = {}) {
  for (const [at, code] of Object.entries(s.underLocations || {}))
    if (code === C(n)) delete s.underLocations![at];
  const aloof = printedAloof(C(n));
  const en = {
    ...copy(C(n)),
    location: s.player.location,
    damage: 0,
    exhausted: false,
    ...(aloof
      ? { aloof: true, engaged: false }
      : { engaged: true, engagedWith: s.player.code }),
    ...extra,
  };
  s.enemies.push(en);
  return en;
}
function restored(s: GameState) {
  const saved = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(
    saved,
    `Can resume ${s.decision?.title || s.test?.title || s.player.location}`,
  );
  return saved;
}
function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `Missing ${id} in ${s.decision?.title}: ${s.decision?.choices.map((c) => c.id)}`,
  );
  return step(s.decision?.title === "Trigger" ? s : restored(s), {
    type: "choose",
    id,
  });
}
function effects(s: GameState, ...effects: Effect[]) {
  s = structuredClone(s);
  s.decision = {
    title: "Trigger",
    description: "",
    choices: [{ id: "go", label: "Go", effects }],
  };
  return choose(s, "go");
}
function district(s: GameState) {
  assert.equal(canAct(s, "district", s.player.location), null);
  return step(s, { type: "act", kind: "district", target: s.player.location });
}
function act(s: GameState, kind: string, target?: string, source?: string) {
  assert.equal(canAct(s, kind, target, source), null);
  return step(s, { type: "act", kind, target, source });
}
function testResult(s: GameState) {
  assert.equal(
    s.test?.stage,
    "commit",
    s.decision?.title || "Expected a skill test",
  );
  return step(step(restored(s), { type: "reveal" }), { type: "resolve" });
}
function windowStep(s: GameState, a: Action) {
  s = reduceGame(s, a);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}

test("First Bank reacts once per discovery, including a multi-clue discovery, and may be declined", () => {
  let s = ready(145);
  location(s).clues = 3;
  s = effects(s, { kind: "discover", amount: 2 });
  assert.equal(s.decision?.title, "First Bank of Arkham");
  s = choose(s, "gain");
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.clues, 2);
  assert.equal(s.decision, null);
  s = choose(testResult(act(s, "investigate")), "skip");
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.clues, 3);
  s = effects(s, { kind: "discover" });
  assert.equal(s.decision, null);
});

test("Arkham Sanatorium heals an investigator or Ally there, including after a remote discovery", () => {
  let s = ready(146, [TRISH, DEXTER]);
  s.player.horror = 1;
  s.companions[0].horror = 2;
  const ally = equip(s, C(32), { horror: 1 });
  equip(s, C(61), { horror: 1 });
  s = effects(s, { kind: "discover" });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [TRISH, ally.id, DEXTER, "skip"],
  );
  s = choose(s, ally.id);
  assert.equal(s.player.assets[0].horror, 0);
  assert.equal(s.player.assets[1].horror, 1);
  location(s).clues = 1;
  s.player.location = C(149);
  s = effects(s, { kind: "discover", target: C(146) });
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [DEXTER, "skip"],
  );
  s = choose(s, DEXTER);
  assert.equal(party(s).find((p) => p.code === DEXTER)?.horror, 1);
});

test("St. Mary's Hospital divides up to 2 damage, excludes non-Allies and has a personal game limit", () => {
  let s = ready(147, [TRISH, DEXTER]);
  assert.match(canAct(s, "district", C(147)) || "", /damage/);
  s.player.damage = 3;
  s.companions[0].damage = 2;
  const ally = equip(s, C(27), { damage: 2 });
  s = district(s);
  assert.equal(s.decision?.title, districtName(C(147)));
  assert.equal(s.decision?.choices.length, 9);
  const both = choose(s, `${TRISH}:2`);
  assert.equal(both.player.damage, 1);
  s = choose(s, `${ally.id}:${DEXTER}`);
  assert.equal(s.player.damage, 3);
  assert.equal(s.player.assets[0].damage, 1);
  assert.equal(s.companions[0].damage, 1);
  assert.equal(s.player.actions, 2);
  assert.match(canAct(s, "district", C(147)) || "", /game/);
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, DEXTER);
  assert.equal(canAct(s, "district", C(147)), null);
});

test("Ye Olde Magick Shoppe adds Spell or Ritual assets from the top 9 and shuffles the deck", () => {
  const before = ready(148);
  const spell = copy(C(62)),
    ritual = copy("60205");
  before.player.deck[2] = spell;
  before.player.deck[5] = ritual;
  before.player.deck[6] = copy(C(65));
  before.player.deck[9] = copy("60407");
  const s = district(before);
  assert.equal(s.decision?.title, "Ye Olde Magick Shoppe");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [spell.id, ritual.id],
  );
  assert.ok(
    isUndoBarrier(before, s, { type: "act", kind: "district", target: C(148) }),
  );
  for (const c of [spell, ritual]) {
    const selected = choose(s, c.id);
    assert.deepEqual(selected.player.hand, [c]);
    assert.equal(selected.player.deck.length, 9);
    assert.ok(!selected.player.deck.some((x) => x.id === c.id));
    assert.notEqual(selected.seed, before.seed);
    assert.equal(canAct(selected, "district", C(148)), null);
  }
});

test("Magick Shoppe draws one on a miss, while Dead Ends cancels a search without a second draw", () => {
  let s = district(ready(148));
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.deck.length, 9);
  s = ready(148);
  const dead = copy(C(6));
  s.player.deck[1] = dead;
  s.player.deck[3] = copy(C(62));
  s = district(s);
  assert.deepEqual(s.player.hand, [dead]);
  assert.equal(s.decision, null);
});

test("Northside spends 5 resources once a round and can only discover from a revealed Arkham location", () => {
  let s = ready(149);
  s.player.resources = 4;
  assert.match(canAct(s, "district", C(149)) || "", /5 resources/);
  s.player.resources = 10;
  s.locations.find((l) => l.code === C(151))!.revealed = false;
  s.locations.find((l) => l.code === C(154))!.clues = 0;
  s = district(s);
  assert.equal(s.decision?.title, "Northside");
  assert.equal(s.player.resources, 5);
  assert.ok(!s.decision?.choices.some((c) => [C(151), C(154)].includes(c.id)));
  s = choose(s, C(152));
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.actions, 2);
  assert.equal(s.locations.find((l) => l.code === C(152))?.clues, 0);
  assert.match(canAct(s, "district", C(149)) || "", /round/);
  assert.ok(canAct(s, "district", C(153)));
});

test("Easttown offers a once-per-game paid Ally search only on discovering the last clue", () => {
  let s = ready(150);
  location(s).clues = 2;
  const ally = copy(C(16));
  s.player.deck = [
    ...Array.from({ length: 9 }, () => copy(C(19))),
    ally,
    copy(C(18)),
  ];
  s.player.resources = 3;
  s = effects(s, { kind: "discover" });
  assert.equal(s.decision, null);
  s = effects(s, { kind: "discover" });
  assert.equal(s.decision?.title, "Easttown");
  assert.ok(!choose(s, "skip").player.flags.game_easttown);
  s = choose(s, "search");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [ally.id],
  );
  s = choose(s, ally.id);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.assets[0]?.id, ally.id);
  assert.ok(!s.player.deck.some((c) => c.id === ally.id));
  location(s).clues = 1;
  s = effects(s, { kind: "discover" });
  assert.equal(s.decision, null);
});

test("Southside spends two actions and a group limit to distribute three draws among those present", () => {
  let s = ready(153, [TRISH, DEXTER, JOE]);
  s.player.actions = 1;
  assert.match(canAct(s, "district", C(153)) || "", /2 actions/);
  s.player.actions = 3;
  assert.equal(district(s).decision?.choices.length, 10);
  party(s).find((p) => p.code === JOE)!.location = C(151);
  s = district(s);
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.actionsTaken, 1);
  assert.equal(s.decision?.choices.length, 4);
  s = choose(s, "1-2");
  assert.deepEqual(
    party(s).map((p) => p.hand.length),
    [1, 2, 0],
  );
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, DEXTER);
  assert.match(canAct(s, "district", C(153)) || "", /group/);
  assert.equal(district(ready(153)).player.hand.length, 3);
});

test("French Hill discards as a cost before adding a charge or secret, even above printed uses", () => {
  let s = ready(154);
  s.player.hand = [copy(C(6))];
  assert.match(canAct(s, "district", C(154)) || "", /discard/);
  const payment = copy(C(19));
  s.player.hand.push(payment);
  equip(s, C(19));
  assert.match(canAct(s, "district", C(154)) || "", /charges/);
  const charges = equip(s, C(61)),
    secret = equip(s, C(40));
  s = district(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [payment.id, "cancel"],
  );
  const cancel = choose(s, "cancel");
  assert.equal(cancel.player.actions, 3);
  assert.equal(cancel.player.hand.length, 2);
  s = choose(s, payment.id);
  assert.equal(s.player.actions, 2);
  assert.deepEqual(s.player.discard, [payment]);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [charges.id, secret.id],
  );
  for (const a of [charges, secret]) {
    const after = choose(s, a.id);
    assert.equal(
      after.player.assets.find((x) => x.id === a.id)?.uses,
      a.uses + 1,
    );
    assert.match(canAct(after, "district", C(154)) || "", /round/);
  }
});

test("In Flames deals direct damage to every player card with health at the university, leaving enemies unharmed", () => {
  let s = ready(155, [TRISH, DEXTER, JOE]);
  party(s).find((p) => p.code === JOE)!.location = C(151);
  equip(s, C(27));
  equip(s, C(61));
  spawn(s, 121, { engaged: false, engagedWith: undefined, exhausted: true });
  s = effects(s, { kind: "investigationEnd", actor: "scenario" });
  const people = party(s);
  assert.deepEqual(
    people.map((p) => p.damage),
    [1, 1, 0],
  );
  assert.deepEqual(
    people[0].assets.map((a) => a.damage),
    [1, 0],
  );
  assert.equal(s.enemies[0].damage, 0);
});

test("Quiet Campus plays a discarded Tome or Spell asset for two less once per investigator", () => {
  let s = ready(156);
  const spell = copy(C(62)),
    tome = copy(C(40));
  s.player.discard = [copy(C(65)), copy(C(19)), copy("60205")];
  assert.match(canAct(s, "district", C(156)) || "", /Tome/);
  s.player.discard.push(spell, tome);
  s = district(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [spell.id, tome.id],
  );
  for (const c of [spell, tome]) {
    const after = choose(s, c.id);
    assert.equal(
      after.player.resources,
      10 - Math.max(0, card(c.code).cost! - 2),
    );
    assert.equal(after.player.actions, 2);
    assert.equal(after.player.assets[0].id, c.id);
    assert.equal(after.player.assets[0].uses, printedUses(c.code));
    assert.ok(!after.player.discard.some((x) => x.id === c.id));
    assert.match(canAct(after, "district", C(156)) || "", /game/);
  }
});

test("Merchant District has a free move per investigator, not a group move, for up to two survivors", () => {
  let s = ready(151, [TRISH, DEXTER]);
  const target = availableConnections(s)[0];
  assert.ok(quadMoveAvailable(s));
  const withEnemy = structuredClone(s);
  spawn(withEnemy, 121);
  const free = act(withEnemy, "move", target);
  assert.equal(free.player.actions, 3);
  assert.equal(free.player.damage, 0);
  assert.equal(free.player.horror, 0);
  assert.equal(free.enemies[0].location, target);
  s = act(s, "move", target);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.actionsTaken, 0);
  s = act(s, "move", C(151));
  assert.equal(s.player.actions, 2);
  assert.ok(!quadMoveAvailable(s));
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, DEXTER);
  assert.ok(quadMoveAvailable(s));
  s = act(s, "move", target);
  assert.equal(s.player.actions, 3);
  const three = ready(151, [TRISH, DEXTER, JOE]);
  assert.ok(!quadMoveAvailable(three));
  assert.equal(act(three, "move", target).player.actions, 2);
  three.companions[0].status = "defeated";
  assert.ok(quadMoveAvailable(three));
});

test("Merchant District offers the Fast move only in its owner's turn and still respects Arcane Lock", () => {
  let s = ready(151, [TRISH, DEXTER]);
  const target = availableConnections(s)[0];
  s = windowStep(s, { type: "act", kind: "investigate" });
  const options = fastOptions(s).filter((o) =>
    o.label.includes("Merchant District"),
  );
  assert.ok(options.length);
  assert.ok(options.every((o) => o.actor === TRISH));
  s = windowStep(s, {
    type: "fast",
    id: options.find((o) => o.id.includes(target))!.id,
  });
  assert.equal(s.player.location, target);
  assert.equal(s.player.actions, 2);
  assert.ok(s.player.flags.merchantDistrict);
  s = ready(151);
  location(s).arcaneLock = true;
  s.player.actions = 0;
  s.player.turnStarted = true;
  assert.ok(canAct(s, "move", target));
  s.player.actions = 1;
  s = act(s, "move", target);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.location, target);
});

test("Waterfront District adds one action to basic, tool and event investigations, but not discovering clues", () => {
  let s = ready(152);
  s.player.actions = 1;
  const event = copy("60214");
  s.player.hand.push(event);
  assert.match(canAct(s, "investigate") || "", /2 actions/);
  assert.match(canPlay(s, event.id) || "", /additional action/);
  const direct = effects(s, { kind: "discover" });
  assert.equal(direct.player.actions, 1);
  assert.equal(direct.player.clues, 1);
  s.player.actions = 2;
  const base = act(s, "investigate");
  assert.equal(base.player.actions, 0);
  assert.equal(base.player.actionsTaken, 1);
  const play = step(s, { type: "play", id: event.id });
  assert.equal(play.player.actions, 0);
  assert.equal(play.player.resources, 12);
  assert.equal(play.test?.kind, "investigate");
  s = ready(151);
  const map = equip(s, C(33));
  s.player.actions = 1;
  assert.match(canAct(s, "investigate", C(152), map.id) || "", /2 actions/);
  s.player.actions = 2;
  s = act(s, "investigate", C(152), map.id);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.assets[0].uses, 3);
  assert.equal(s.test?.target, C(152));
  s = ready(152);
  const back = equip(s, C(33));
  s = act(s, "investigate", C(151), back.id);
  assert.equal(s.player.actions, 2);
});

test("Farsight and Chuck Fergus do not waive Waterfront's additional investigation cost", () => {
  let s = ready(152);
  const event = copy("60214");
  s.player.hand = [event, ...Array.from({ length: 7 }, () => copy(C(19)))];
  const farsight = equip(s, "60231");
  s.player.turnStarted = true;
  s.player.actions = 0;
  assert.ok(canAct(s, "farsight", farsight.id));
  s.player.actions = 1;
  s = choose(act(s, "farsight", farsight.id), event.id);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.test?.kind, "investigate");
  s = ready(152);
  equip(s, "60332");
  const pilfer = copy("60315");
  s.player.hand.push(pilfer);
  s.player.actions = 1;
  s = step(s, { type: "play", id: pilfer.id });
  assert.equal(s.decision?.title, "Chuck Fergus");
  assert.ok(!s.decision?.choices.some((c) => c.id === "costSkill"));
  s = choose(s, "fastCost");
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 0);
});

test("Waterfront's extra action is paid for an investigating reaction, never for attaching Glassing", () => {
  let s = ready(152);
  const glass = copy("60563");
  s.player.hand.push(glass);
  s = step(s, { type: "play", id: glass.id });
  assert.equal(s.player.actions, 3);
  const en = spawn(s, 121);
  s = effects(s, { kind: "trapOffer", id: glass.id, target: en.id });
  s = choose(s, "intellect");
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.actionsTaken, 0);
  assert.equal(s.test?.kind, "investigate");
  s = ready(152);
  equip(s, "60276");
  const enemy = spawn(s, 121);
  const used = effects(s, { kind: "enemyDamage", id: enemy.id, amount: 20 });
  assert.equal(used.decision?.title, "Autopsy Report");
  const test = choose(used, "investigate");
  assert.equal(test.player.actions, 2);
  assert.equal(test.test?.kind, "investigate");
  s.player.actions = 0;
  const unavailable = effects(s, {
    kind: "enemyDamage",
    id: enemy.id,
    amount: 20,
  });
  assert.equal(unavailable.decision, null);
});

test("David Renfield is Aloof and reacts to a successful investigation, even at range with no clues left", () => {
  let s = ready(151);
  const david = spawn(s, 139, { location: C(152) });
  const map = equip(s, C(33));
  s.locations.find((l) => l.code === C(152))!.clues = 0;
  s = testResult(act(s, "investigate", C(152), map.id));
  s = choose(s, "stay");
  assert.equal(s.decision?.title, card(C(139)).name);
  assert.ok(choose(s, "skip").enemies.some((en) => en.id === david.id));
  s = choose(s, "codex");
  assert.ok(restored(s).underAct?.includes(C(139)));
  assert.equal(s.enemies.length, 0);
  assert.equal(s.victory.length, 0);
  s = ready(151);
  const other = spawn(s, 139);
  assert.match(canAct(s, "fight", other.id) || "", /aloof/);
  s.bag = ["auto_fail"];
  assert.equal(testResult(act(s, "investigate")).decision, null);
});

test("Cornelia Akely can be readied for Codex 2 after successful evasion, or left exhausted", () => {
  let s = ready(151);
  const en = spawn(s, 140);
  s = testResult(act(s, "evade", en.id));
  assert.equal(s.decision?.title, card(C(140)).name);
  assert.ok(s.enemies[0].exhausted);
  const declined = choose(s, "skip");
  assert.ok(declined.enemies[0].exhausted);
  assert.ok(!declined.enemies[0].engaged);
  const effects = s.decision?.choices.find((c) => c.id === "codex")?.effects;
  assert.equal(effects?.[0].kind, "readySuspect");
  assert.equal(effects?.[1].kind, "suspectCodex");
  s = choose(s, "codex");
  assert.ok(s.underAct?.includes(C(140)));
  assert.equal(s.enemies.length, 0);
});

test("Alert attacks after failing to evade a ready Cornelia and Retaliate attacks after failing to hit Naomi", () => {
  for (const [n, kind] of [
    [140, "evade"],
    [141, "fight"],
  ] as const) {
    let s = ready(151);
    s.bag = ["auto_fail"];
    const en = spawn(s, n);
    const exhausted = structuredClone(s);
    exhausted.enemies[0].exhausted = true;
    const miss = testResult(act(exhausted, kind, en.id));
    assert.equal(miss.player.damage, 0);
    s = testResult(act(s, kind, en.id));
    assert.equal(s.player.damage, 1);
    assert.equal(s.player.horror, n === 141 ? 1 : 0);
    assert.ok(s.enemies[0].engaged);
    assert.equal(s.decision, null);
  }
});

test("Naomi O'Bannion requires the acting investigator to pay one resource per investigator and never provokes", () => {
  let s = ready(151, [TRISH, DEXTER]);
  const en = spawn(s, 141);
  s.player.resources = 1;
  assert.match(canAct(s, "parley", en.id) || "", /2 resources/);
  s.player.resources = 2;
  s = act(s, "parley", en.id);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  assert.equal(s.test, null);
  assert.ok(restored(s).underAct?.includes(C(141)));
});

test("Sgt. Earl Monroe reduces the combat Parley difficulty by his damage and uses Elusive when attacked", () => {
  let s = ready(151);
  const en = spawn(s, 142, { damage: 2 });
  const fight = testResult(act(s, "fight", en.id));
  assert.ok(fight.enemies[0].exhausted);
  assert.match(fight.decision?.title || "", /elusive/);
  const to = availableConnections(fight)[0];
  const moved = choose(fight, to);
  assert.equal(moved.enemies[0].location, to);
  assert.ok(!moved.enemies[0].engaged);
  s = act(s, "parley", en.id);
  assert.equal(s.test?.skill, "combat");
  assert.equal(s.test?.difficulty, 2);
  s = testResult(s);
  assert.ok(s.underAct?.includes(C(142)));
  assert.equal(s.player.damage, 0);
});

test("Abigail Foreman tests against actual clues and places a pool clue before resolving her entry", () => {
  let s = ready(151);
  const en = spawn(s, 143);
  assert.ok(en.aloof);
  location(s).clues = 3;
  s = act(s, "parley", en.id);
  assert.equal(s.test?.skill, "intellect");
  assert.equal(s.test?.difficulty, 3);
  const failure = structuredClone(s);
  failure.bag = ["auto_fail"];
  const failed = testResult(failure);
  assert.equal(location(failed).clues, 3);
  assert.equal(failed.enemies.length, 1);
  s = testResult(s);
  assert.equal(location(s).clues, 4);
  assert.equal(s.player.clues, 0);
  assert.ok(s.underAct?.includes(C(143)));
});

test("Margaret Liu reacts to any test at her location by 2 or more and can be declined", () => {
  let s = ready(151);
  spawn(s, 144);
  assert.equal(testResult(act(s, "investigate")).decision, null);
  s.bag = ["+1"];
  const success = testResult(act(s, "investigate"));
  assert.equal(success.decision?.title, card(C(144)).name);
  assert.equal(choose(success, "skip").enemies.length, 1);
  assert.ok(choose(success, "codex").underAct?.includes(C(144)));
  s = ready(151);
  spawn(s, 144);
  const en = spawn(s, 143);
  location(s).clues = 2;
  s = testResult(act(s, "parley", en.id));
  assert.ok(s.underAct?.includes(C(143)));
  assert.equal(s.decision?.title, card(C(144)).name);
});

test("Servant of Flame scales health with party size and resolving its defeat does not add a suspect under the act", () => {
  let s = ready(151, [TRISH, DEXTER]);
  const en = spawn(s, 138);
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 9 });
  assert.equal(s.enemies[0].damage, 9);
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 1 });
  assert.equal(s.enemies.length, 0);
  assert.deepEqual(s.victory, [C(138)]);
  assert.deepEqual(s.underAct, []);
  assert.equal(restored(s).campaign.servantDefeated, true);
  assert.equal(
    s.campaign.notes.filter((n) => n.includes("Servant of Flame")).length,
    1,
  );
});

test("A sixth lead from defeating the Servant resolves its forced entry before ending the chapter", () => {
  let s = ready(151);
  const en = spawn(s, 138);
  s.underAct = [139, 140, 141, 142, 143].map((n) => C(n));
  for (const [at, c] of Object.entries(s.underLocations!))
    if (s.underAct.includes(c)) delete s.underLocations![at];
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 5 });
  assert.equal(s.decision, null);
  assert.equal(s.status, "resolution");
  assert.equal(restored(s).campaign.servantDefeated, true);
  assert.deepEqual(s.victory, [C(138)]);
});
