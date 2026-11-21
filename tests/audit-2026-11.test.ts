import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canPlay,
  fireCopies,
  party,
  quadMoveAvailable,
} from "../src/game/engine";
import { code as C } from "../src/game/data";
import { decodeSave, validSave } from "../src/game/storage";
import type { Effect, GameState } from "../src/game/types";

// Regressions from the 21 November audit. Each state below was reached by
// random legal play before it was reduced to a direct fixture.
function ready(codes = [C(1)]) {
  let s = createGame("easy", 4711, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 20;
    p.deck = [
      { id: `draw-a-${p.code}`, code: C(89) },
      { id: `draw-b-${p.code}`, code: C(89) },
    ];
    p.flags.joe = true;
    p.flags.dexter = true;
  }
  s.bag = ["+1"];
  return s;
}
/** Resolve scripted effects exactly as a chosen option would. */
function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Audit fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return step(s, { type: "choose", id: "go" });
}
const room = (s: GameState) => s.locations.find((l) => l.code === C(113))!;
/** Every copy of Fire!, wherever it is. The scenario has exactly five. */
const fireCards = (s: GameState) =>
  s.fireSetAside +
  [...s.encounterDeck, ...s.encounterDiscard].filter((c) => c === C(129))
    .length +
  s.locations.reduce((n, l) => n + fireCopies(l), 0);

test("advancing Act 1 while Your Friend's Room already burns keeps both copies of Fire!", () => {
  let s = ready();
  // Agenda 2 has advanced: four copies went to the discard pile and one of
  // them was drawn onto the only location in play. One copy is still set aside.
  s.agenda = 3;
  s.fireSetAside = 1;
  s.encounterDiscard.push(C(129), C(129), C(129));
  room(s).fire = true;
  assert.equal(fireCards(s), 5);

  s = resolve(s, { kind: "advanceAct", actor: s.player.code });
  assert.equal(s.act, 2);
  assert.equal(s.fireSetAside, 0);
  assert.equal(room(s).fire, true);
  assert.equal(room(s).extraFire, 1);
  assert.equal(fireCopies(room(s)), 2);
  assert.equal(fireCards(s), 5, "no copy of Fire! may leave the game");

  // The second copy survives a save and an import.
  const saved = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(saved));
  assert.equal(room(decodeSave(saved)!).extraFire, 1);
  const orphan = JSON.parse(JSON.stringify(s));
  orphan.locations.find((l: { code: string }) => l.code === C(113)).fire =
    false;
  assert.equal(
    validSave(orphan),
    false,
    "extra copies need a burning location",
  );
});

test("each attached copy of Fire! burns separately and the action discards one copy", () => {
  let s = ready();
  s.agenda = 3;
  s.fireSetAside = 1;
  s.encounterDiscard.push(C(129), C(129), C(129));
  room(s).fire = true;
  s = resolve(s, { kind: "advanceAct", actor: s.player.code });
  // Keep the fixture about the fire itself.
  s.enemies = [];
  s.encounterDeck = s.encounterDeck.filter((c) => c !== C(129));
  const daniela = s.player;
  assert.equal(daniela.location, C(113));
  assert.equal(daniela.damage, 0);

  s = step(s, { type: "endTurn" });
  assert.equal(s.decision?.title, "Choose Fire order");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.label),
    ["Fire! · Your Friend's Room", "Fire! · Your Friend's Room · second copy"],
  );
  s = step(s, { type: "choose", id: s.decision!.choices[0].id });
  // The remaining copy resolves on its own once the first is finished.
  while (s.decision?.title === "Choose Fire order")
    s = step(s, { type: "choose", id: s.decision.choices[0].id });
  assert.equal(
    party(s).find((p) => p.code === C(1))!.damage,
    2,
    "two copies deal 1 direct damage each",
  );
});

test("extinguishing removes one copy at a time and Act 2 discards every copy with the room", () => {
  let s = ready();
  s.agenda = 3;
  s.fireSetAside = 1;
  s.encounterDiscard.push(C(129), C(129), C(129));
  room(s).fire = true;
  s = resolve(s, { kind: "advanceAct", actor: s.player.code });
  s.enemies = [];
  const discarded = () => s.encounterDiscard.filter((c) => c === C(129)).length;
  assert.equal(discarded(), 3);

  // Daniela has 2 agility; the fixture bag holds a single +1 for difficulty 3.
  s = step(s, { type: "act", kind: "extinguish" });
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  assert.equal(room(s).fire, true, "one copy is still attached");
  assert.equal(room(s).extraFire, undefined);
  assert.equal(discarded(), 4);
  assert.equal(fireCards(s), 5);

  s = step(s, { type: "act", kind: "extinguish" });
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  assert.equal(room(s).fire, false);
  assert.equal(discarded(), 5);
  assert.equal(fireCards(s), 5);

  // A room that still holds both copies gives both back when it is removed.
  let t = ready();
  t.agenda = 3;
  t.fireSetAside = 1;
  t.encounterDiscard.push(C(129), C(129), C(129));
  room(t).fire = true;
  t = resolve(t, { kind: "advanceAct", actor: t.player.code });
  t.enemies = [];
  t.player.location = C(116);
  t = resolve(t, { kind: "advanceAct", actor: t.player.code });
  assert.equal(t.act, 3);
  assert.equal(room(t).active, false);
  assert.equal(room(t).fire, false);
  assert.equal(room(t).extraFire, undefined);
  assert.equal(fireCards(t), 5);
  assert.ok(validSave(JSON.parse(JSON.stringify(t))));
});

test("a redrawn In Harm's Way starts without damage instead of discarding itself on the first hit", () => {
  let s = ready();
  s.player.threats = [C(3)];
  s.player.flags.game_harmsWay = 2;
  s.enemies = [
    {
      id: "audit-enemy",
      code: C(114),
      location: s.player.location,
      damage: 0,
      exhausted: true,
      engaged: true,
      engagedWith: s.player.code,
    },
  ];
  const hit = () =>
    resolve(s, {
      kind: "enemyDamage",
      id: "audit-enemy",
      amount: 1,
      actor: s.player.code,
    });
  s = hit();
  // Third point of damage on the weakness: it is discarded.
  assert.deepEqual(s.player.threats, []);
  assert.ok(s.player.discard.some((c) => c.code === C(3)));
  assert.equal(s.player.flags.game_harmsWay, undefined);
  assert.equal(s.player.damage, 1);

  // The deck cycles and the weakness is drawn again.
  s.player.discard = s.player.discard.filter((c) => c.code !== C(3));
  s.player.threats = [C(3)];
  s = hit();
  assert.deepEqual(s.player.threats, [C(3)], "one hit is not three");
  assert.equal(s.player.flags.game_harmsWay, 1);
  s = hit();
  assert.deepEqual(s.player.threats, [C(3)]);
  s = hit();
  assert.deepEqual(s.player.threats, []);
  assert.equal(s.player.damage, 4);
});

test("In Harm's Way still costs a physical trauma when the final agenda defeats its owner", () => {
  let s = ready([C(1), C(4)]);
  const daniela = party(s).find((p) => p.code === C(1))!;
  daniela.threats = [C(3)];
  s.agenda = 3;
  s.doom = 9;
  s = resolve(s, { kind: "doom", amount: 1, actor: s.leadInvestigator });
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "overrun");
  const after = (code: string) => party(s).find((p) => p.code === code)!;
  // Up in Flames: defeated with 1 physical trauma; the weakness adds another;
  // no resolution was reached, so each investigator also suffers 1 mental.
  assert.equal(after(C(1)).physicalTrauma, 2);
  assert.equal(after(C(1)).mentalTrauma, 1);
  assert.equal(after(C(4)).physicalTrauma, 1);
  assert.equal(after(C(4)).mentalTrauma, 1);
});

test("In Harm's Way is charged once when its owner was eliminated before the game ended", () => {
  let s = ready([C(1), C(4)]);
  const before = party(s).find((p) => p.code === C(1))!;
  before.threats = [C(3)];
  before.damage = 8;
  // Daniela is the focused lead; one more damage defeats her.
  assert.equal(s.player.code, C(1));
  s = resolve(s, { kind: "damage", damage: 1, direct: true, actor: C(1) });
  while (s.decision)
    s = step(s, { type: "choose", id: s.decision.choices[0].id });
  let daniela = party(s).find((p) => p.code === C(1))!;
  assert.equal(daniela.status, "defeated");
  assert.equal(daniela.physicalTrauma, 2, "defeat by damage and the weakness");
  // The game ends later for the survivor; Daniela is not charged again.
  s.agenda = 3;
  s.doom = 9;
  s = resolve(s, { kind: "doom", amount: 1, actor: s.leadInvestigator });
  assert.equal(s.status, "resolution");
  daniela = party(s).find((p) => p.code === C(1))!;
  assert.equal(daniela.physicalTrauma, 2);
  assert.equal(daniela.mentalTrauma, 1);
});

test("Trish's evade-only action also pays for an Evade event, once per turn", () => {
  const engagedCantor = (code: string) => ({
    id: "cantor",
    code: C(121),
    location: C(113),
    damage: 0,
    exhausted: false,
    engaged: true,
    engagedWith: code,
  });
  let s = ready([C(7)]);
  s.player.hand = [
    { id: "cracks", code: C(37) },
    { id: "cracks-2", code: C(37) },
  ];
  s.enemies = [engagedCantor(C(7))];
  // Her three ordinary actions are spent; the evade-only action is not.
  s.player.turnStarted = true;
  s.player.actions = 0;
  s.player.actionsTaken = 3;
  assert.equal(canPlay(s, "cracks"), null);
  s = step(s, { type: "play", id: "cracks" });
  assert.equal(s.error, null);
  assert.equal(s.test?.kind, "evade");
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 4, "it is still an action");
  assert.equal(s.player.flags.extraEvade, true);
  assert.equal(s.player.resources, 17);
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  // One location and no other engaged enemy: nothing is left to decide.
  assert.equal(s.decision, null);
  assert.equal(s.enemies[0].exhausted, true);
  assert.equal(s.enemies[0].engaged, false);

  // The additional action is used up for this turn.
  s.enemies = [engagedCantor(C(7))];
  assert.match(canPlay(s, "cracks-2") || "", /No actions remaining/);
  s.player.actions = 1;
  s = step(s, { type: "play", id: "cracks-2" });
  assert.equal(s.player.actions, 0, "the second Evade event costs an action");

  // With actions to spare, the evade-only action is spent first.
  let fresh = ready([C(7)]);
  fresh.player.hand = [{ id: "cracks", code: C(37) }];
  fresh.enemies = [engagedCantor(C(7))];
  fresh = step(fresh, { type: "play", id: "cracks" });
  assert.equal(fresh.player.actions, 3);
  assert.equal(fresh.player.flags.extraEvade, true);

  // Only Trish has that action.
  const joe = ready([C(4)]);
  joe.player.hand = [{ id: "cracks", code: C(37) }];
  joe.enemies = [engagedCantor(C(4))];
  joe.player.turnStarted = true;
  joe.player.actions = 0;
  assert.match(canPlay(joe, "cracks") || "", /No actions remaining/);
});

test("a card and a committed skill that both offer a move never report a false decision loop", () => {
  const cantor = (id: string, exhausted = false) => ({
    id,
    code: C(121),
    location: C(113),
    damage: 0,
    exhausted,
    engaged: true,
    engagedWith: C(7),
  });
  // Act 1 has a single location: there is nowhere to move.
  let s = ready([C(7)]);
  s.player.hand = [
    { id: "cracks", code: C(37) },
    { id: "sight", code: C(53) },
  ];
  s.enemies = [cantor("first")];
  s = step(s, { type: "play", id: "cracks" });
  s = step(s, { type: "commit", id: "sight" });
  s = step(s, { type: "reveal" });
  s = step(s, { type: "resolve" });
  // Trish 4 agility + Out of Sight + the +1 token against evade 2: by 4.
  // The evaded enemy was her only one, so neither effect has anything to ask.
  while (s.decision?.title === "Choose skill test result order")
    s = step(s, { type: "choose", id: s.decision.choices[0].id });
  assert.equal(s.decision, null);
  assert.equal(s.error, null);
  assert.equal(s.test, null);
  assert.equal(s.enemies[0].engaged, false);

  // A second, exhausted enemy is still engaged: she may leave it behind
  // without moving. The ready one would simply engage her again.
  let t = ready([C(7)]);
  t.player.hand = [
    { id: "cracks", code: C(37) },
    { id: "sight", code: C(53) },
  ];
  t.enemies = [cantor("first"), cantor("tired", true), cantor("ready")];
  t = step(t, { type: "play", id: "cracks" });
  assert.equal(t.decision?.title, "Through the Cracks");
  t = step(t, { type: "choose", id: "first" });
  t = step(t, { type: "commit", id: "sight" });
  t = step(t, { type: "reveal" });
  t = step(t, { type: "resolve" });
  const titles: string[] = [];
  let guard = 0;
  while (t.decision && guard++ < 10) {
    titles.push(t.decision.title);
    assert.equal(t.error, null, t.decision.title);
    const pick =
      t.decision.choices.find((c) => c.id === "disengage") ||
      t.decision.choices[0];
    t = step(t, { type: "choose", id: pick.id });
  }
  assert.equal(t.error, null);
  assert.ok(titles.includes("Through the Cracks"), titles.join());
  const enemy = (id: string) => t.enemies.find((e) => e.id === id)!;
  assert.equal(enemy("tired").engaged, false, "the exhausted enemy is left");
  assert.equal(enemy("ready").engaged, true, "the ready enemy engages again");
  assert.equal(enemy("ready").engagedWith, C(7));

  // With somewhere to go, both effects ask in turn; declining the first is
  // not a loop, and the second names its own source.
  let u = ready([C(7)]);
  u.act = 2;
  for (const code of [C(116), C(117)]) {
    const l = u.locations.find((x) => x.code === code)!;
    l.active = true;
    l.revealed = true;
  }
  u.player.location = C(117);
  u.player.hand = [
    { id: "cracks", code: C(37) },
    { id: "sight", code: C(53) },
  ];
  u.enemies = [{ ...cantor("first"), location: C(117) }];
  u = step(u, { type: "play", id: "cracks" });
  u = step(u, { type: "commit", id: "sight" });
  u = step(u, { type: "reveal" });
  u = step(u, { type: "resolve" });
  const asked: string[] = [];
  guard = 0;
  while (u.decision && guard++ < 10) {
    assert.equal(u.error, null);
    if (u.decision.choices.some((c) => c.id === "stay")) {
      asked.push(u.decision.title);
      u = step(u, { type: "choose", id: "stay" });
    } else u = step(u, { type: "choose", id: u.decision.choices[0].id });
  }
  assert.equal(u.error, null);
  assert.deepEqual(asked.sort(), ["Out of Sight", "Through the Cracks"]);
  assert.equal(u.player.location, C(117));
});

test("a defeated Dr. Armitage is set aside instead of joining his controller's discard pile", () => {
  let s = ready([C(4)]);
  s.act = 4;
  s.player.assets = [
    {
      id: "armitage",
      code: C(115),
      uses: 0,
      damage: 2,
      horror: 0,
      exhausted: false,
    },
    {
      id: "bodyguard",
      code: C(16),
      uses: 0,
      damage: 1,
      horror: 0,
      exhausted: false,
    },
  ];
  // One damage each: both allies reach their health.
  s = resolve(s, {
    kind: "applyDamage",
    actor: "scenario",
    data: {
      allocations: {
        armitage: { damage: 1, horror: 0 },
        bodyguard: { damage: 1, horror: 0 },
      },
    },
  });
  while (s.decision)
    s = step(s, { type: "choose", id: s.decision.choices[0].id });
  assert.deepEqual(s.player.assets, []);
  // The player's own ally is discarded as usual.
  assert.ok(s.player.discard.some((c) => c.code === C(16)));
  // The story asset is in no player zone and cannot be redrawn or replayed.
  for (const zone of [s.player.hand, s.player.deck, s.player.discard])
    assert.ok(!zone.some((c) => c.code === C(115)));
  assert.ok(!s.encounterDeck.includes(C(115)));
  assert.ok(!s.encounterDiscard.includes(C(115)));
  assert.match(
    s.log.map((l) => l.text).join("\n"),
    /Dr\. Henry Armitage is defeated and set aside/,
  );
  assert.ok(validSave(JSON.parse(JSON.stringify(s))));

  // Hellhound's forced discard treats him the same way.
  let t = ready([C(4)]);
  t.act = 4;
  t.player.assets = [
    {
      id: "armitage",
      code: C(115),
      uses: 0,
      damage: 0,
      horror: 0,
      exhausted: false,
    },
  ];
  t = resolve(t, { kind: "discardAsset", id: "armitage", actor: C(4) });
  assert.deepEqual(t.player.assets, []);
  assert.deepEqual(t.player.discard, []);
});

test("a card canceled by Ward of Protection is discarded even if the horror defeats its player", () => {
  for (const code of [C(125), C(129)]) {
    let s = ready([C(10), C(4)]);
    const dexter = party(s).find((p) => p.code === C(10))!;
    dexter.hand = [{ id: "ward", code: C(65) }];
    dexter.horror = 7; // 8 sanity: Ward's 1 horror is the last
    const before = [...s.encounterDeck, ...s.encounterDiscard].length;
    s.encounterDeck = [code, ...s.encounterDeck];
    if (code === C(129)) s.fireSetAside--; // the copy now on top of the deck
    s = resolve(s, { kind: "encounter", actor: C(10) });
    assert.equal(s.decision?.title, "Ward of Protection");
    s = step(s, { type: "choose", id: "ward" });
    let guard = 0;
    while (s.decision && guard++ < 10)
      s = step(s, { type: "choose", id: s.decision.choices[0].id });
    assert.equal(party(s).find((p) => p.code === C(10))!.status, "defeated");
    assert.equal(s.status, "playing", "the other investigator carries on");
    // The canceled card is in the discard pile, not gone and not attached.
    assert.equal(s.encounterDiscard.filter((c) => c === code).length, 1, code);
    assert.equal(
      [...s.encounterDeck, ...s.encounterDiscard].length,
      before + 1,
    );
    assert.ok(s.locations.every((l) => !l.fire));
    assert.ok(party(s).every((p) => !p.threats.includes(C(125))));
  }
});

test("Miskatonic Quad's free move counts only investigators still in the game", () => {
  const atQuad = (codes: string[]) => {
    const s = ready(codes);
    s.act = 3;
    for (const l of s.locations) {
      l.active = l.code !== C(113);
      l.revealed = l.active;
    }
    for (const p of party(s)) p.location = C(116);
    return s;
  };
  // Three investigators in the game: the Quad offers nothing and a move costs
  // an action.
  let three = atQuad([C(4), C(1), C(7)]);
  assert.equal(quadMoveAvailable(three), false);
  three = step(three, { type: "act", kind: "move", target: C(117) });
  assert.equal(three.player.actions, 2);

  // One of the three is eliminated: exactly two remain in the game.
  let two = atQuad([C(4), C(1), C(7)]);
  party(two).find((p) => p.code === C(7))!.status = "defeated";
  assert.equal(quadMoveAvailable(two), true);
  two = step(two, { type: "act", kind: "move", target: C(117) });
  assert.equal(two.player.actions, 3, "the move was free");
  assert.equal(two.player.location, C(117));
  assert.equal(two.flags.quad, true);
  // Group limit once per round: the other investigator pays for theirs.
  two = step(two, { type: "endTurn" });
  assert.equal(two.player.code, C(1));
  assert.equal(quadMoveAvailable(two), false);
});
