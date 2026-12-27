import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame as step } from "./helpers";
import {
  originalCode as C,
  card,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import { printedUses } from "../src/game/cards";
import {
  canAct,
  canCommit,
  canPlay,
  fastOptions,
  location,
  party,
  reduceGame,
  stats,
  successChance,
  testValue,
  tokenModifier,
} from "../src/game/engine";
import { decodeSave } from "../src/game/storage";
import { buy } from "../src/game/progression";
import { originalAbility } from "../src/game/originalGuardianSeeker";
import type {
  Action,
  Asset,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Skill,
} from "../src/game/types";
import {
  GATHERING,
  PRIEST,
  HALLWAY,
  ATTIC,
  CELLAR,
} from "../src/game/gathering";

const ROLAND = C(1),
  DAISY = C(2),
  RATS = C(159),
  MINION = C(160),
  GHOUL = C(161);
let serial = 0;
const copy = (code: string) => ({ code, id: `legacy-${++serial}` });
function ready(...team: string[]) {
  let s = createGame("easy", 444, team, {}, { scenarioId: GATHERING.code });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.discard = [];
    p.deck = Array.from({ length: 10 }, () => copy(C(93)));
    p.resources = 12;
    p.assets = [];
  }
  s.bag = ["0"];
  location(s).clues = 5;
  return s;
}
function save(s: GameState) {
  const saved = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(
    saved,
    `Save rejected at ${s.decision?.title || s.test?.title || s.window?.title || s.phase}`,
  );
  return saved;
}
function equip(p: Investigator, n: number, extra: Partial<Asset> = {}) {
  const a: Asset = {
    ...copy(C(n)),
    damage: 0,
    horror: 0,
    uses: printedUses(C(n)),
    exhausted: false,
    ...extra,
  };
  p.assets.push(a);
  return a;
}
function foe(
  s: GameState,
  code = GHOUL,
  owner?: string,
  changes: Partial<Enemy> = {},
) {
  const en: Enemy = {
    ...copy(code),
    damage: 0,
    location: s.player.location,
    engaged: !!owner,
    exhausted: !owner,
    ...(owner ? { engagedWith: owner } : {}),
    ...changes,
  };
  s.enemies.push(en);
  return en;
}
function give(p: Investigator, code: string) {
  const c = copy(code);
  p.hand.push(c);
  return c;
}
function play(s: GameState, n: number) {
  const c = give(s.player, C(n));
  assert.equal(canPlay(s, c.id), null, card(c.code).name);
  return step(s, { type: "play", id: c.id });
}
function act(s: GameState, kind: string, target?: string, source?: string) {
  assert.equal(canAct(s, kind, target, source), null, kind);
  return step(s, { type: "act", kind, target, source });
}
function windowStep(s: GameState, a: Action) {
  s = reduceGame(s, a);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}
function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `No choice ${id} in ${s.decision?.title} · ${s.decision?.choices.map((c) => c.id)}`,
  );
  return step(save(s), { type: "choose", id });
}
function effects(s: GameState, ...effects: Effect[]) {
  const t = structuredClone(s);
  t.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Go", effects }],
  };
  return step(t, { type: "choose", id: "go" });
}
function commit(s: GameState, n: number) {
  const c = give(s.player, C(n));
  assert.ok(canCommit(s, c.id));
  return step(s, { type: "commit", id: c.id });
}
function finish(s: GameState) {
  assert.equal(s.test?.stage, "commit", s.decision?.title || "Commit");
  s = step(save(s), { type: "reveal" });
  assert.equal(s.test?.stage, "revealed", s.decision?.title || "Revealed");
  return step(save(s), { type: "resolve" });
}
function draw(s: GameState, n: number) {
  s.player.deck.unshift(copy(C(n)));
  return effects(s, { kind: "draw", amount: 1 });
}
function hallway(s: GameState) {
  s.player.clues = 2 * party(s).length;
  const t = act(s, "leaveStudy");
  assert.equal(t.player.location, HALLWAY);
  return t;
}
const get = (s: GameState, n: number) =>
  s.player.assets.find((a) => a.code === C(n));
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;

test("The original starters include the two signatures and all printed level 0 class cards", () => {
  for (const [investigator, skills, levels] of [
    [ROLAND, [6, 7], [16, 30]],
    [DAISY, [8, 9], [30, 58]],
  ] as const) {
    const deck = STARTER_DECKS[investigator];
    for (const n of skills) assert.ok(deck.includes(C(n)));
    for (const level of levels)
      for (let i = 0; i < 10; i++)
        assert.ok(deck.includes(C(level + i)), C(level + i));
  }
  for (const n of [26, 27, 28, 29, 40, 41, 42, 43])
    assert.ok(UPGRADE_CARDS[n < 30 ? ROLAND : DAISY].includes(C(n)));
});

test("Roland discovers one clue per round, can decline, and only counts clues on his own location", () => {
  let s = ready(ROLAND);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 5);
  location(s).clues = 2;
  const rat = foe(s, RATS);
  s = finish(act(s, "fight", rat.id));
  assert.equal(s.decision?.title, "Roland Banks");
  const declined = choose(s, "skip");
  assert.equal(declined.player.clues, 0);
  assert.ok(!declined.player.flags.roland);
  s = choose(s, "use");
  assert.equal(s.player.clues, 1);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 1);
  s = finish(act(s, "fight", foe(s, RATS).id));
  assert.ok(!s.decision);
  assert.equal(s.player.clues, 1);
  foe(s, C(103));
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
});
test("The .38 Special checks local clues, both pistols spend ammo and .45 Automatic always adds 1 combat", () => {
  for (const [n, clues, bonus] of [
    [6, 2, 3],
    [6, 0, 1],
    [16, 1, 1],
  ]) {
    let s = play(ready(ROLAND), n);
    const pistol = get(s, n)!;
    assert.equal(pistol.uses, 4);
    location(s).clues = clues;
    const en = foe(s);
    s = act(s, "fight", en.id, pistol.id);
    assert.equal(get(s, n)?.uses, 3);
    assert.equal(s.test?.bonus, bonus);
    s = finish(s);
    assert.equal(s.enemies[0].damage, 2);
    get(s, n)!.uses = 0;
    assert.ok(canAct(s, "fight", en.id, pistol.id));
  }
});
test("Cover Up replaces the entire discovery, never claims the location's clues and clears its trauma", () => {
  let s = draw(ready(ROLAND), 7);
  assert.ok(s.player.threats.includes(C(7)));
  assert.equal(s.player.flags.game_coverUp, 3);
  s = finish(commit(act(s, "investigate"), 39));
  const take = choose(s, "discover");
  assert.equal(take.player.clues, 2);
  assert.equal(take.player.flags.game_coverUp, 3);
  s = choose(s, ROLAND);
  assert.equal(s.player.flags.game_coverUp, 1);
  assert.equal(location(s).clues, 5);
  assert.equal(s.player.clues, 0);
  s = choose(finish(commit(act(s, "investigate"), 39)), ROLAND);
  assert.equal(s.player.flags.game_coverUp, 0);
  assert.equal(location(s).clues, 5);
  s = effects(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 1);
  s = effects(s, { kind: "perform", title: "resign" });
  assert.equal(s.player.mentalTrauma, 0);
});
test("A teammate may resolve Cover Up only at its location. Roland suffers unresolved trauma once on elimination", () => {
  let s = ready(DAISY, ROLAND);
  member(s, ROLAND).deck.unshift(copy(C(7)));
  s = effects(s, { kind: "draw", actor: ROLAND });
  s = choose(play(s, 37), ROLAND);
  assert.equal(member(s, ROLAND).flags.game_coverUp, 2);
  member(s, ROLAND).location = HALLWAY;
  s = effects(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 1);
  member(s, ROLAND).location = s.player.location;
  s = effects(s, { kind: "perform", actor: ROLAND, title: "resign" });
  assert.equal(member(s, ROLAND).mentalTrauma, 1);
  s = effects(s, { kind: "perform", actor: DAISY, title: "resign" });
  assert.equal(member(s, ROLAND).mentalTrauma, 1);
  assert.equal(member(s, DAISY).mentalTrauma, 0);
});
test("Physical Training and Hyperawareness boost only their printed skills and cost one per point", () => {
  for (const [n, skills] of [
    [17, ["combat", "willpower"]],
    [34, ["intellect", "agility"]],
  ] as const) {
    for (const skill of [
      "combat",
      "willpower",
      "intellect",
      "agility",
    ] as Skill[]) {
      const s = ready(ROLAND);
      const a = equip(s.player, n);
      const before = effects(s, {
        kind: "test",
        title: "Test",
        skill,
        difficulty: 3,
      });
      const boosted = step(before, { type: "boost", id: a.id });
      const valid = (skills as readonly Skill[]).includes(skill);
      assert.equal(boosted.player.resources, 12 - Number(valid));
      assert.equal(testValue(boosted), testValue(before) + Number(valid));
    }
  }
});
test("Both Beat Cops add combat. One discards, the other exhausts and may die dealing the damage", () => {
  for (const [n, injury] of [
    [18, 0],
    [28, 0],
    [28, 2],
  ]) {
    let s = ready(ROLAND);
    const a = equip(s.player, n, { damage: injury });
    assert.equal(stats(s, "combat"), 5);
    assert.ok(canAct(s, "beatCop", a.id));
    const enemy = foe(s);
    s = choose(act(s, "beatCop", a.id), enemy.id);
    assert.equal(s.player.actions, 3);
    assert.equal(s.enemies[0].damage, 1);
    if (n === 28 && !injury) {
      assert.equal(get(s, n)?.damage, 1);
      assert.equal(get(s, n)?.exhausted, true);
      assert.ok(canAct(s, "beatCop", a.id));
    } else {
      assert.ok(!get(s, n));
      assert.ok(s.player.discard.some((c) => c.id === a.id));
    }
  }
});
test("First Aid spends a supply per heal, works on another investigator and discards after the last supply", () => {
  let s = ready(ROLAND, DAISY);
  const aid = equip(s.player, 19);
  assert.ok(canAct(s, "firstAid", aid.id));
  member(s, DAISY).horror = 2;
  s.player.damage = 1;
  s = choose(act(s, "firstAid", aid.id), `${ROLAND}:damage`);
  assert.equal(s.player.damage, 0);
  assert.equal(get(s, 19)?.uses, 2);
  for (let i = 0; i < 2; i++)
    s = choose(act(s, "firstAid", aid.id), `${DAISY}:horror`);
  assert.equal(member(s, DAISY).horror, 0);
  assert.ok(!get(s, 19));
  assert.ok(s.player.discard.some((c) => c.id === aid.id));
});
test("Original Machete checks which enemy is engaged and never exhausts. Vicious Blow adds damage on success", () => {
  for (const [other, who, damage] of [
    [0, ROLAND, 2],
    [1, ROLAND, 1],
    [0, DAISY, 1],
    [0, undefined, 1],
  ] as const) {
    let s = ready(ROLAND, DAISY);
    const a = equip(s.player, 20);
    const en = foe(s, GHOUL, who);
    if (other) foe(s, RATS, ROLAND);
    s = finish(act(s, "fight", en.id, a.id));
    assert.equal(s.enemies[0].damage, damage);
    assert.equal(get(s, 20)?.exhausted, false);
    assert.ok(!s.decision);
  }
  let s = ready(ROLAND);
  s = finish(commit(act(s, "fight", foe(s).id), 25));
  assert.equal(s.enemies[0].damage, 2);
});
test("Guard Dog can bite the attacking copy before lethal damage lands, never on horror or attack-independent damage", () => {
  let s = ready(ROLAND);
  const dog = equip(s.player, 21, { damage: 2 });
  foe(s, RATS);
  const attacker = foe(s, RATS, ROLAND);
  s = effects(s, { kind: "attack", id: attacker.id, source: "opportunity" });
  s = choose(s, dog.id);
  assert.equal(s.decision?.title, "Guard Dog");
  s = choose(s, "use");
  if (s.decision?.title === "Roland Banks") s = choose(s, "skip");
  assert.equal(s.enemies.length, 1);
  assert.notEqual(s.enemies[0].id, attacker.id);
  assert.ok(!get(s, 21));
  s = ready(ROLAND);
  const second = equip(s.player, 21);
  const en = foe(s, GHOUL, ROLAND);
  s = effects(s, {
    kind: "applyDamage",
    data: { allocations: { [second.id]: { damage: 1, horror: 0 } } },
  });
  assert.equal(get(s, 21)?.damage, 1);
  assert.ok(!s.decision);
  s = effects(s, {
    kind: "applyDamage",
    data: {
      enemyAttack: true,
      attacker: en.id,
      allocations: { [second.id]: { damage: 0, horror: 1 } },
    },
  });
  assert.equal(s.enemies[0].damage, 0);
  assert.ok(!s.decision);
});
test("Original Evidence! only discovers 1 after a defeat, regardless of defeated health", () => {
  let s = ready(ROLAND);
  s.player.flags.roland = true;
  s.player.flags.evidenceHealth = 5;
  const evidence = give(s.player, C(22));
  assert.ok(canPlay(s, evidence.id));
  s = finish(act(s, "fight", foe(s, RATS).id));
  assert.equal(s.decision?.title, "Evidence!");
  s = choose(s, "play");
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.resources, 11);
  assert.ok(s.player.discard.some((c) => c.id === evidence.id));
});
test("Dodge cancels another investigator's attack only at the same location", () => {
  let s = ready(DAISY, ROLAND);
  const en = foe(s, RATS, DAISY);
  give(member(s, ROLAND), C(23));
  const hit = { kind: "attack", id: en.id, source: "opportunity" };
  const cancel = choose(effects(s, hit), ROLAND);
  assert.equal(member(cancel, DAISY).damage, 0);
  assert.equal(member(cancel, ROLAND).resources, 11);
  member(s, ROLAND).location = ATTIC;
  s = effects(s, hit);
  assert.ok(!s.decision);
  assert.equal(member(s, DAISY).damage, 1);
});
test("Dynamite Blast costs an action, damages friends, and can hit a connecting location", () => {
  let s = hallway(ready(ROLAND, DAISY));
  member(s, DAISY).location = ATTIC;
  s.player.flags.roland = true;
  foe(s, RATS, undefined, { location: ATTIC });
  foe(s, MINION, undefined, { location: ATTIC });
  foe(s);
  s = play(s, 24);
  assert.ok(!s.decision?.choices.some((c) => c.id === CELLAR));
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.resources, 7);
  const local = choose(s, HALLWAY);
  assert.equal(member(local, ROLAND).damage, 3);
  assert.equal(member(local, DAISY).damage, 0);
  s = choose(s, ATTIC);
  assert.equal(s.enemies.length, 1);
  assert.equal(member(s, DAISY).damage, 3);
  assert.equal(member(s, ROLAND).damage, 0);
});
test("Extra Ammunition adds 3 ammo to a teammate's Firearm, not another weapon or a remote one", () => {
  let s = ready(ROLAND, DAISY);
  equip(s.player, 20);
  const event = give(s.player, C(26));
  assert.ok(canPlay(s, event.id));
  member(s, DAISY).location = ATTIC;
  const gun = equip(member(s, DAISY), 16);
  assert.ok(canPlay(s, event.id));
  member(s, DAISY).location = s.player.location;
  s = choose(step(s, { type: "play", id: event.id }), gun.id);
  assert.equal(member(s, DAISY).assets[0].uses, 7);
});
test("Police Badge can grant 2 actions to the other active investigator during their turn", () => {
  let s = ready(DAISY, ROLAND);
  equip(member(s, ROLAND), 27);
  assert.equal(stats(s, "willpower", undefined, member(s, ROLAND)), 4);
  s = act(s, "resource");
  s = windowStep(s, { type: "openWindow" });
  const badge = fastOptions(s).find(
    (o) =>
      o.actor === ROLAND &&
      o.action.type === "act" &&
      o.action.kind === "policeBadge",
  );
  assert.ok(badge);
  s = step(save(s), { type: "fast", id: badge.id });
  assert.equal(member(s, DAISY).actions, 4);
  assert.ok(!member(s, ROLAND).assets.length);
  assert.equal(member(s, ROLAND).actions, 3);
});
test("Shotgun deals the clamped success margin and replaces friendly fire by the failure margin", () => {
  for (const [token, damage] of [
    ["-3", 1],
    ["-1", 2],
    ["+1", 4],
    ["+3", 5],
  ] as const) {
    let s = ready(ROLAND, DAISY);
    s.bag = [token];
    const shot = equip(s.player, 29);
    const en = foe(s, PRIEST);
    s = finish(act(s, "fight", en.id, shot.id));
    assert.equal(s.enemies[0].damage, damage, token);
    assert.equal(get(s, 29)?.uses, 1);
  }
  let s = ready(ROLAND, DAISY);
  s.bag = ["auto_fail"];
  const shot = equip(s.player, 29);
  const en = foe(s, PRIEST, DAISY, { exhausted: true });
  s = finish(commit(act(s, "fight", en.id, shot.id), 25));
  assert.equal(member(s, DAISY).damage, 4);
  assert.equal(s.enemies[0].damage, 0);
});

test("Daisy takes her extra Tome action after spending three actions, never for another ability", () => {
  let s = ready(DAISY);
  const book = equip(s.player, 31);
  const texts = equip(s.player, 35);
  for (let i = 0; i < 3; i++) s = act(s, "resource");
  assert.ok(canAct(s, "draw"));
  assert.equal(s.player.actions, 0);
  s = act(s, "bookOfLore", book.id);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 4);
  s = choose(s, DAISY);
  assert.equal(s.decision?.title, "Old Book of Lore");
  const drawn = s.player.deck[1];
  s = choose(s, drawn.id);
  assert.ok(s.player.hand.some((c) => c.id === drawn.id));
  assert.equal(get(s, 31)?.exhausted, true);
  assert.ok(canAct(s, "medicalTexts", texts.id));
  assert.equal(s.player.flags.daisyTome, true);
});
test("The extra Tome action provokes an attack, obeys Stubborn Detective and works on Book of Shadows", () => {
  let s = ready(DAISY);
  const texts = equip(s.player, 35);
  foe(s, RATS, DAISY);
  s = act(s, "medicalTexts", texts.id);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.damage, 1);
  s = finish(choose(s, DAISY));
  assert.equal(s.player.damage, 0);
  s = ready(DAISY);
  foe(s, C(103));
  const book = equip(s.player, 31);
  s.player.actions = 0;
  assert.ok(canAct(s, "bookOfLore", book.id));
  s = ready(DAISY);
  const shadows = equip(s.player, 70);
  equip(s.player, 60, { uses: 1 });
  s = act(s, "bookShadows", shadows.id);
  assert.equal(s.player.actions, 3);
});
test("Daisy pays one fewer action for a multi-action Tome and uses a normal action for a second Tome", () => {
  let s = ready(DAISY);
  const dark = { ...equip(s.player, 31), code: "60229" };
  s.player.assets = [dark];
  s.player.damage = 1;
  foe(s, GHOUL);
  s.player.actions = 2;
  assert.ok(canAct(s, "darkKnowledge", dark.id));
  s.player.actions = 3;
  s = act(s, "darkKnowledge", dark.id);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.flags.daisyTome, true);
  s = ready(DAISY);
  const texts = equip(s.player, 35);
  s = finish(choose(act(s, "medicalTexts", texts.id), DAISY));
  s = finish(choose(act(s, "medicalTexts", texts.id), DAISY));
  assert.equal(s.player.actions, 2);
});
test("The elder sign adds 0 and draws one card per Tome only on success, unless Stubborn Detective is present", () => {
  for (const result of ["success", "fail", "detective"]) {
    let s = ready(DAISY);
    s.bag = ["elder_sign"];
    equip(s.player, 31);
    equip(s.player, 35);
    equip(s.player, 8);
    if (result === "detective") foe(s, C(103));
    assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
    s = finish(
      effects(s, {
        kind: "test",
        skill: "intellect",
        difficulty: result === "fail" ? 6 : 5,
        title: "Read",
      }),
    );
    assert.equal(s.player.hand.length, result === "success" ? 2 : 0);
  }
});
test("Tote Bag provides restricted slots, includes the weakness and rechecks when the bag leaves play", () => {
  let s = ready(DAISY);
  equip(s.player, 30);
  equip(s.player, 40);
  const tote = equip(s.player, 8);
  s = play(s, 31);
  assert.ok(get(s, 31));
  assert.ok(!s.decision);
  s = draw(s, 9);
  assert.ok(!s.decision);
  assert.ok(s.player.threats.includes(C(9)));
  s = effects(s, { kind: "discardAsset", id: tote.id });
  assert.match(s.decision?.title || "", /Make room/);
  s = choose(s, get(s, 30)!.id);
  assert.match(s.decision?.title || "", /Make room/);
  s = choose(s, get(s, 40)!.id);
  assert.ok(!s.decision);
  assert.ok(get(s, 31));
  s = ready(DAISY);
  equip(s.player, 8);
  equip(s.player, 30);
  equip(s.player, 40);
  s = play(s, 16);
  assert.match(s.decision?.title || "", /Make room/);
  assert.ok(!get(s, 16));
});
test("The Necronomicon occupies a hand, substitutes automatic failure and discards only once all 3 horror move to Daisy", () => {
  let s = ready(DAISY);
  const glass = equip(s.player, 30);
  equip(s.player, 35);
  equip(s.player, 32);
  s = draw(s, 9);
  assert.match(s.decision?.title || "", /Make room/);
  s = choose(s, glass.id);
  assert.equal(s.player.flags.game_bookHorror, 3);
  assert.ok(s.player.threats.includes(C(9)));
  s = effects(s, { kind: "removeThreat", code: C(9) });
  assert.ok(s.player.threats.includes(C(9)));
  s.bag = ["elder_sign", "0"];
  assert.equal(successChance(s, 9, 0), 0.5);
  s.bag = ["elder_sign"];
  const t = step(act(s, "investigate"), { type: "reveal" });
  assert.equal(t.test?.success, false);
  assert.deepEqual(t.test?.tokens, ["auto_fail"]);
  const failed = step(t, { type: "resolve" });
  assert.equal(failed.player.hand.length, 0);
  assert.equal(failed.player.clues, 0);
  for (let i = 1; i <= 3; i++) {
    s = act(s, "readNecronomicon");
    assert.equal(s.player.horror, i);
    assert.equal(get(s, 32)?.horror, 0);
    assert.equal(s.player.flags.game_bookHorror, 3 - i);
    assert.equal(s.player.threats.includes(C(9)), i < 3);
  }
  assert.ok(s.player.discard.some((c) => c.code === C(9)));
  assert.ok(canAct(s, "readNecronomicon"));
  assert.equal(s.player.actions, 1);
  assert.equal(successChance(s, 9, 0), 1);
});
test("An investigator at Daisy's location may move horror from The Necronomicon to her", () => {
  let s = ready(ROLAND, DAISY);
  member(s, DAISY).deck.unshift(copy(C(9)));
  s = effects(s, { kind: "draw", actor: DAISY });
  s = act(s, "readNecronomicon");
  assert.equal(member(s, DAISY).horror, 1);
  assert.equal(member(s, ROLAND).horror, 0);
  assert.equal(member(s, ROLAND).actions, 2);
  member(s, DAISY).location = ATTIC;
  assert.ok(canAct(s, "readNecronomicon"));
});
test("Both original Magnifying Glass cards are Fast, stack only during investigations and only the upgrade can return", () => {
  let s = play(play(ready(DAISY), 30), 40);
  assert.equal(s.player.actions, 3);
  assert.equal(stats(s, "intellect"), 5);
  assert.equal(stats(s, "intellect", "investigate"), 7);
  assert.equal(stats(s, "intellect", "parley"), 5);
  assert.ok(canAct(s, "magnify", get(s, 40)!.id));
  location(s).clues = 0;
  assert.ok(canAct(s, "magnify", get(s, 30)!.id));
  const id = get(s, 40)!.id;
  s = act(s, "magnify", id);
  assert.ok(s.player.hand.some((c) => c.id === id));
  assert.equal(stats(s, "intellect", "investigate"), 6);
  assert.equal(s.player.actions, 3);
});
test("Old Book of Lore searches another local investigator's top 3, resolves the chosen weakness and shuffles", () => {
  let s = ready(DAISY, ROLAND);
  const book = equip(s.player, 31);
  const p = member(s, ROLAND);
  p.deck[1] = copy(C(7));
  const selected = p.deck[1].id;
  const expected = p.deck.filter((c) => c.id !== selected).map((c) => c.id);
  s = choose(act(s, "bookOfLore", book.id), ROLAND);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    p.deck.slice(0, 3).map((c) => c.id),
  );
  s = choose(s, selected);
  assert.deepEqual(member(s, ROLAND).threats, [C(7)]);
  assert.notDeepEqual(
    member(s, ROLAND).deck.map((c) => c.id),
    expected,
  );
  assert.deepEqual(
    member(s, ROLAND)
      .deck.map((c) => c.id)
      .sort(),
    expected.sort(),
  );
  assert.equal(member(s, DAISY).hand.length, 0);
});
test("Revised Old Book of Lore upgrades the original and has two optional secrets when played", () => {
  const deck = buy({ deck: STARTER_DECKS[DAISY], xp: 3 }, DAISY, C(686));
  assert.equal(deck.xp, 0);
  assert.ok(deck.deck.includes(C(686)));
  assert.ok(!deck.deck.includes(C(31)));
  let s = save(play(ready(DAISY), 686));
  assert.equal(s.player.resources, 10);
  const book = get(s, 686)!;
  assert.equal(book.uses, 2);
  assert.equal(originalAbility(book)?.kind, "bookOfLore");
  assert.match(originalAbility(book)!.label, /2 secrets/);
  const drawn = copy(C(37));
  s.player.deck[2] = drawn;
  s.player.resources = 0;
  s = choose(choose(act(s, "bookOfLore", book.id), DAISY), drawn.id);
  assert.equal(s.decision?.title, "Old Book of Lore (3)");
  assert.equal(s.player.hand[0].id, drawn.id);
  assert.equal(s.player.actions, 2);
  assert.ok(get(s, 686)!.exhausted);
  s = choose(s, "play");
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.actions, 2);
  assert.equal(get(s, 686)!.uses, 1);
  assert.ok(canAct(s, "bookOfLore", book.id));
  assert.equal(s.player.discard[0].id, drawn.id);
});
test("Old Book of Lore (3) charges only the reader's discounted resource price even after their turn has ended", () => {
  let s = ready(ROLAND, DAISY);
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, DAISY);
  const book = equip(s.player, 686);
  const reader = member(s, ROLAND);
  reader.resources = 2;
  const gun = (reader.deck[0] = copy(C(16)));
  assert.equal(reader.turnEnded, true);
  s = choose(choose(act(s, "bookOfLore", book.id), ROLAND), gun.id);
  assert.equal(s.player.code, DAISY);
  assert.match(s.decision!.choices[0].label, /2 resources/);
  s = save(choose(s, "play"));
  assert.equal(member(s, DAISY).resources, 12);
  assert.equal(member(s, DAISY).assets[0].uses, 1);
  assert.equal(member(s, DAISY).actions, 3);
  assert.equal(member(s, ROLAND).resources, 0);
  assert.equal(member(s, ROLAND).assets[0].id, gun.id);
  assert.equal(member(s, ROLAND).assets[0].uses, 4);
  assert.equal(member(s, ROLAND).turnEnded, true);
});
test("Old Book of Lore (3) keeps the selected card on a declined, unaffordable, skill, reaction or secretless draw", () => {
  for (const [n, uses, resources] of [
    [16, 2, 2],
    [16, 2, 1],
    [93, 2, 2],
    [23, 2, 2],
    [16, 0, 2],
  ]) {
    let s = ready(DAISY);
    s.player.resources = resources;
    const book = equip(s.player, 686, { uses });
    const c = (s.player.deck[0] = copy(C(n)));
    s = choose(choose(act(s, "bookOfLore", book.id), DAISY), c.id);
    if (n === 16 && uses && resources === 2) s = choose(s, "skip");
    assert.equal(s.decision, null);
    assert.equal(s.player.resources, resources);
    assert.equal(s.player.hand[0].id, c.id);
    assert.equal(get(s, 686)?.uses, uses);
  }
});
test("Old Book of Lore (3) resolves a weakness before offering a secret and can borrow a secret from Typewriter", () => {
  let s = ready(DAISY, ROLAND);
  let book = equip(s.player, 686);
  let p = member(s, ROLAND);
  const weak = (p.deck[0] = copy(C(7)));
  s = choose(choose(act(s, "bookOfLore", book.id), ROLAND), weak.id);
  assert.deepEqual(member(s, ROLAND).threats, [C(7)]);
  assert.equal(s.decision, null);
  assert.equal(member(s, DAISY).assets[0].uses, 2);
  s = ready(DAISY);
  book = equip(s.player, 686, { uses: 0 });
  equip(s.player, 30, { code: "60272", uses: 1 });
  const event = (s.player.deck[0] = copy(C(88)));
  s = choose(
    choose(choose(act(s, "bookOfLore", book.id), DAISY), event.id),
    "play",
  );
  assert.equal(s.player.resources, 15);
  assert.equal(s.player.assets.length, 1);
  assert.equal(s.player.assets[0].id, book.id);
  assert.ok(s.player.discard.some((c) => c.code === "60272"));
});
test("Research Librarian optionally searches all cards for a Tome asset, adding and shuffling without Harvey's draw reaction", () => {
  let s = ready(DAISY, "60201");
  const tome = copy(C(35));
  const weakness = copy(C(9));
  s.player.deck.push(tome, weakness);
  s = play(s, 32);
  assert.equal(s.decision?.title, "Research Librarian");
  const decline = choose(s, "skip");
  assert.equal(decline.player.hand.length, 0);
  const found = choose(s, "search");
  assert.deepEqual(
    found.decision?.choices.map((c) => c.id),
    [tome.id, weakness.id],
  );
  const picked = choose(found, tome.id);
  assert.ok(!picked.decision);
  assert.ok(picked.player.hand.some((c) => c.id === tome.id));
  assert.equal(picked.player.deck.length, 11);
  const revelation = choose(found, weakness.id);
  assert.equal(revelation.player.flags.game_bookHorror, 3);
});
test("Dr. Milan's +1 intellect is always active and the resource reaction is optional on every successful investigation", () => {
  let s = ready(DAISY);
  equip(s.player, 33);
  assert.equal(stats(s, "intellect"), 6);
  for (let n = 1; n <= 2; n++) {
    s = finish(act(s, "investigate"));
    assert.equal(s.decision?.title, "Dr. Milan Christopher");
    const decline = choose(s, "skip");
    assert.equal(decline.player.resources, 11 + n);
    s = choose(s, "use");
    assert.equal(s.player.resources, 12 + n);
  }
  s.bag = ["auto_fail"];
  s = finish(act(s, "investigate"));
  assert.ok(!s.decision);
});
test("Medical Texts tests the reader's intellect and heals or damages the chosen local investigator", () => {
  for (const token of ["0", "auto_fail"]) {
    let s = ready(DAISY, ROLAND);
    const texts = equip(s.player, 35);
    member(s, ROLAND).damage = 2;
    s.bag = [token];
    s = choose(act(s, "medicalTexts", texts.id), ROLAND);
    assert.equal(s.test?.skill, "intellect");
    assert.equal(s.test?.difficulty, 2);
    assert.equal(s.test?.base, 5);
    s = finish(s);
    assert.equal(member(s, ROLAND).damage, token === "0" ? 1 : 3);
    assert.equal(member(s, DAISY).damage, 0);
    assert.equal(get(s, 35)?.exhausted, false);
  }
});
test("Mind over Matter offers a replacement before commitments, preserving the original skill as a choice until round end", () => {
  let s = play(ready(DAISY), 36);
  const foeId = foe(s).id;
  assert.equal(s.player.actions, 3);
  s = act(s, "fight", foeId);
  assert.equal(s.decision?.title, "Mind over Matter");
  const combat = choose(s, "combat");
  assert.equal(combat.test?.base, 2);
  s = choose(s, "intellect");
  assert.equal(s.test?.kind, "fight");
  assert.equal(s.test?.skill, "intellect");
  assert.equal(s.test?.base, 5);
  assert.ok(!canCommit(s, give(s.player, C(25)).id));
  assert.ok(canCommit(s, give(s.player, C(39)).id));
  s = finish(s);
  assert.equal(s.enemies[0].damage, 1);
  s = effects(s, {
    kind: "test",
    skill: "agility",
    title: "Agility",
    difficulty: 2,
  });
  assert.equal(choose(s, "intellect").test?.base, 5);
  s = finish(choose(s, "agility"));
  s = effects(s, {
    kind: "test",
    skill: "willpower",
    title: "Willpower",
    difficulty: 2,
  });
  assert.equal(s.test?.skill, "willpower");
  s = finish(s);
  s.encounterDeck = [RATS];
  s = step(s, { type: "endTurn" });
  assert.ok(!s.player.flags.useIntellect);
});
test("Working a Hunch is Fast, discovers one clue without a test and requires a local clue", () => {
  const s = play(ready(DAISY), 37);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 1);
  assert.equal(location(s).clues, 4);
  location(s).clues = 0;
  assert.ok(canPlay(s, give(s.player, C(37)).id));
});
test("Barricade blocks non-Elite movement and engaged followers, permits spawns and discards when any investigator leaves", () => {
  let s = hallway(ready(DAISY, ROLAND));
  s = play(s, 38);
  assert.equal(location(s).attached?.[0].code, C(38));
  const ghoul = foe(s, MINION, undefined, { location: ATTIC });
  const priest = foe(s, PRIEST, undefined, { location: ATTIC });
  s = effects(
    s,
    { kind: "enemyMove", id: ghoul.id, target: HALLWAY },
    { kind: "enemyMove", id: priest.id, target: HALLWAY },
  );
  assert.equal(s.enemies.find((e) => e.id === ghoul.id)?.location, ATTIC);
  assert.equal(s.enemies.find((e) => e.id === priest.id)?.location, HALLWAY);
  s = effects(s, { kind: "revelation", code: RATS, actor: ROLAND });
  assert.ok(s.enemies.some((e) => e.code === RATS && e.location === HALLWAY));
  member(s, ROLAND).location = ATTIC;
  const follower = foe(s, GHOUL, ROLAND, { location: ATTIC });
  s = effects(s, { kind: "move", actor: ROLAND, target: HALLWAY });
  assert.equal(s.enemies.find((e) => e.id === follower.id)?.location, ATTIC);
  assert.equal(s.enemies.find((e) => e.id === follower.id)?.engaged, false);
  s = effects(s, { kind: "move", actor: ROLAND, target: CELLAR });
  assert.ok(!location(s).attached?.length);
  assert.ok(s.player.discard.some((c) => c.code === C(38)));
});
test("Deduction adds a clue only for a successful investigation, including when a teammate commits it", () => {
  let s = ready(DAISY, ROLAND);
  const extra = give(member(s, ROLAND), C(39));
  s = act(s, "investigate");
  s = step(s, { type: "commit", id: extra.id });
  s = finish(s);
  assert.equal(s.player.clues, 2);
  assert.ok(member(s, ROLAND).discard.some((c) => c.id === extra.id));
  s.bag = ["auto_fail"];
  s = finish(commit(act(s, "investigate"), 39));
  assert.equal(s.player.clues, 2);
});
test("Disc of Itzamna (2) discards a spawning non-Elite without a defeat, never an Elite", () => {
  let s = ready(ROLAND);
  equip(s.player, 41);
  const spawn = effects(s, { kind: "revelation", code: MINION });
  assert.equal(spawn.decision?.title, "Disc of Itzamna");
  const no = choose(spawn, "skip");
  assert.equal(no.enemies.length, 1);
  assert.ok(get(no, 41));
  s = choose(spawn, "use");
  assert.ok(!s.enemies.length);
  assert.ok(!get(s, 41));
  assert.ok(s.encounterDiscard.includes(MINION));
  assert.equal(s.player.clues, 0);
  assert.ok(!s.decision);
  s = ready(DAISY);
  equip(s.player, 41);
  s = effects(s, { kind: "revelation", code: PRIEST });
  assert.equal(s.enemies.length, 1);
  assert.ok(!s.decision);
  assert.ok(get(s, 41));
});
test("Encyclopedia (2) exhausts without secrets and grants a chosen investigator +2 to a chosen skill for this phase only", () => {
  let s = ready(DAISY, ROLAND);
  const asset = equip(s.player, 42);
  s = choose(act(s, "originalEncyclopedia", asset.id), `${ROLAND}:combat`);
  assert.equal(stats(s, "combat", undefined, member(s, ROLAND)), 6);
  assert.equal(stats(s, "combat"), 2);
  assert.equal(s.player.actions, 3);
  assert.ok(canAct(s, "originalEncyclopedia", asset.id));
  s.phase = "enemy";
  assert.equal(stats(s, "combat", undefined, member(s, ROLAND)), 4);
});
test("Cryptic Research draws three for a chosen local investigator and resolves weaknesses in the batch", () => {
  let s = ready(DAISY, ROLAND);
  member(s, ROLAND).deck.unshift(copy(C(7)));
  s = choose(play(s, 43), ROLAND);
  assert.equal(member(s, ROLAND).hand.length, 2);
  assert.equal(member(s, ROLAND).flags.game_coverUp, 3);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.hand.length, 0);
});
