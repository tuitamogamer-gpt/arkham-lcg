import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  act,
  choose,
  copy,
  DAISY,
  drain,
  effects,
  equip,
  finish,
  foe,
  member,
  RATS,
  ready,
  reveal,
  ROLAND,
  save,
} from "./dunwich-scholars";
import {
  availableConnections,
  canAct,
  canPlay,
  location,
  playableEvents,
  successChance,
  testValue,
} from "../src/game/engine";
import { GU as C, pendingPlan, planOptions } from "../src/game/carcosaGuardian";
import { STARTER_DECKS } from "../src/game/data";
import { decodeSave } from "../src/game/storage";
import { buy } from "../src/game/progression";
import type { GameState } from "../src/game/types";

const NIGHT = "01172",
  PRIEST = "01116",
  MARK = "03001";
const fresh = (team = [ROLAND]) => ready("03200", team);
function give(s: GameState, code: string) {
  const c = copy(code);
  s.player.hand.push(c);
  return c;
}
function play(s: GameState, code: string) {
  const c = give(s, code);
  assert.equal(canPlay(s, c.id), null, code + " · " + canPlay(s, c.id));
  return step(s, { type: "play", id: c.id });
}
function engaged(s: GameState, code = NIGHT) {
  return foe(s, code, s.player.location, {
    engaged: true,
    engagedWith: s.player.code,
  });
}
function stick() {
  const { deck, xp } = buy({ deck: STARTER_DECKS[MARK], xp: 6 }, MARK, C.plan);
  assert.equal(xp, 0);
  assert.ok(deck.includes(C.plan));
  return createGame(
    "easy",
    6252,
    [MARK],
    { [MARK]: deck },
    { scenarioId: "03200" },
  );
}
test("Stick to the Plan searches before opening draws, attaches unique titles only and preserves all cards across a mulligan", () => {
  let s = stick();
  assert.ok(pendingPlan(s.player));
  assert.equal(s.player.hand.length, 0);
  const n = s.player.deck.length;
  assert.equal(planOptions(s.player).length, 5);
  const cache = s.player.deck.filter((c) => c.code === "01088");
  const rest = ["02105", "01023", "02184", "01024"].map((code) =>
    s.player.deck.find((c) => c.code === code)!,
  );
  s = step(save(s), {
    type: "mulligan",
    ids: [],
    planned: [...cache, ...rest].map((c) => c.id),
  });
  assert.equal(s.status, "mulligan");
  assert.equal(s.player.hand.length, 5);
  assert.deepEqual(
    s.player.planned?.map((c) => c.code),
    ["01088", "01023", "02184"],
  );
  assert.ok(
    !s.player.hand.some((c) => s.player.planned?.some((x) => x.id === c.id)),
  );
  s = step(save(s), {
    type: "mulligan",
    ids: s.player.hand.slice(0, 2).map((c) => c.id),
  });
  assert.equal(
    s.player.hand.length + s.player.deck.length + s.player.planned!.length,
    n,
  );
  assert.equal(s.status, "playing");
  assert.equal(save(s).player.planned?.length, 3);
  const bad = structuredClone(s);
  bad.player.planned![0].code = "01022";
  assert.equal(decodeSave(bad), null);
});
test("Stick to the Plan plays an attached event as if in hand and exhausts until upkeep", () => {
  let s = stick();
  const first = s.player.deck.find((c) => c.code === "01088")!,
    second = s.player.deck.find((c) => c.code === "02184")!;
  s = step(s, { type: "mulligan", ids: [], planned: [first.id, second.id] });
  s = step(save(s), { type: "mulligan", ids: [] });
  assert.ok(playableEvents(s.player).some((c) => c.id === first.id));
  assert.equal(canPlay(s, first.id), null);
  s = step(s, { type: "play", id: first.id });
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
  assert.ok(s.player.assets.find((a) => a.code === C.plan)?.exhausted);
  assert.ok(s.player.discard.some((c) => c.id === first.id));
  assert.ok(!playableEvents(s.player).some((c) => c.id === second.id));
  assert.ok(canPlay(s, second.id));
  assert.equal(save(s).player.planned?.length, 1);
});
test("An attached reaction like Dodge is available during attacks without adding a hand card", () => {
  let s = fresh();
  equip(s.player, C.plan);
  s.player.planned = [copy("01023")];
  const en = engaged(s);
  s = effects(s, { kind: "attack", id: en.id, source: "enemy" });
  assert.equal(s.decision?.title, "Dodge");
  s = choose(s, s.decision!.choices[0].id);
  assert.equal(s.player.resources, 6);
  assert.equal(s.player.planned?.length, 0);
  assert.equal(s.player.assets[0].exhausted, true);
  assert.equal(s.player.damage + s.player.horror, 0);
});
test("The Colt and Automatic consume one ammo and deal two damage at their printed combat bonus", () => {
  for (const [code, uses, bonus] of [
    [C.colt, 6, 0],
    [C.automatic, 4, 2],
  ] as const) {
    let s = play(fresh(), code);
    const a = s.player.assets[0],
      en = engaged(s);
    assert.equal(a.uses, uses);
    s = act(s, "fight", en.id, a.id);
    assert.equal(testValue(s), 4 + bonus);
    s = finish(s);
    assert.equal(s.enemies[0].damage, 2);
    assert.equal(s.player.assets[0].uses, uses - 1);
    s.player.assets[0].uses = 0;
    assert.match(canAct(s, "fight", en.id, a.id)!, /ammunition/);
  }
});
test("Only the upgraded Automatic ignores Retaliate on a failed test", () => {
  for (const code of [C.automatic, C.colt]) {
    let s = fresh();
    s.bag = ["auto_fail"];
    const a = equip(s.player, code);
    const en = engaged(s, PRIEST);
    s = finish(act(s, "fight", en.id, a.id));
    assert.equal(s.player.damage, code === C.colt ? 2 : 0);
    assert.equal(s.player.horror, code === C.colt ? 2 : 0);
  }
});
test("Trench Knife safeguards Engage actions and dynamically counts all enemies engaged with its user", () => {
  let s = fresh();
  const knife = equip(s.player, C.knife),
    en = engaged(s),
    rats = foe(s, RATS);
  s = act(s, "engage", rats.id);
  assert.equal(s.player.damage + s.player.horror, 0);
  s = act(s, "fight", en.id, knife.id);
  assert.equal(testValue(s), 6);
  s = finish(s);
  assert.equal(s.enemies[0].damage, 1);
});
test("Eat lead! spends chosen extra ammo and ignores unchosen auto-fail without replacing the token", () => {
  let s = fresh();
  s.bag = ["auto_fail", "0", "-5"];
  give(s, C.lead);
  const a = equip(s.player, C.colt),
    en = engaged(s);
  s = choose(act(s, "fight", en.id, a.id), "2");
  assert.equal(s.player.assets[0].uses, 3);
  assert.equal(s.player.discard[0].code, C.lead);
  const hand = save(s);
  s = step(hand, { type: "reveal" });
  assert.equal(s.decision?.choices.length, 3);
  s = choose(s, s.decision!.choices.find((o) => o.label === "0")!.id);
  assert.equal(s.test?.success, true);
  assert.deepEqual(s.test?.tokens, ["0"]);
  assert.equal(s.test?.drawn?.length, 3);
  s = step(save(s), { type: "resolve" });
  assert.equal(s.enemies[0].damage, 2);
  assert.equal(s.player.actions, 2);
});
test("Eat lead! previews the chance of choosing a passing token from a draw without replacement", () => {
  let s = fresh();
  s.bag = ["auto_fail", "0", "-5"];
  give(s, C.lead);
  const a = equip(s.player, C.colt),
    en = engaged(s);
  s = choose(act(s, "fight", en.id, a.id), "1");
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 2 / 3);
  s.bag = ["0", "0", "0", "auto_fail", "-4", "-5"];
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 12 / 15);
  s.bag = ["auto_fail", "-5"];
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 0);
});
test("Eat lead! can resolve a redraw only from tokens still in the bag", () => {
  let s = ready("03061", [ROLAND]);
  s.bag = ["0", "skull", "auto_fail"];
  give(s, C.lead);
  const a = equip(s.player, C.colt),
    en = engaged(s);
  s = choose(act(s, "fight", en.id, a.id), "1");
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 1);
});
test("Eat lead! is only offered with spare Firearm ammunition and can be declined", () => {
  for (const n of [1, 2]) {
    let s = fresh();
    give(s, C.lead);
    const a = equip(s.player, C.automatic, { uses: n }),
      en = engaged(s);
    s = act(s, "fight", en.id, a.id);
    if (n === 2) s = choose(s, "skip");
    assert.equal(s.test?.stage, "commit");
    assert.equal(s.player.hand.length, 1);
    assert.equal(s.player.assets[0].uses, n - 1);
  }
});
test("True Grit can absorb another investigator's damage locally but cannot absorb horror or direct damage", () => {
  let s = fresh([DAISY, ROLAND]);
  const a = equip(member(s, ROLAND), C.grit);
  s = choose(effects(s, { kind: "damage", damage: 1, horror: 1 }), a.id);
  assert.equal(member(s, ROLAND).assets[0].damage, 1);
  assert.equal(member(s, DAISY).horror, 1);
  s = effects(s, { kind: "damage", damage: 1, direct: true });
  assert.equal(s.player.damage, 1);
  member(s, ROLAND).location = availableConnections(s)[0];
  s = effects(s, { kind: "damage", damage: 1 });
  assert.equal(s.player.damage, 2);
});
test("Armor of Ardennes cancels one assigned damage before simultaneous damage and defeat checks", () => {
  let s = fresh();
  const a = equip(s.player, C.armor, { damage: 2 });
  s = effects(s, { kind: "damage", damage: 2 });
  s = choose(choose(s, a.id), a.id);
  assert.equal(s.decision?.title, "Armor of Ardennes");
  s = choose(s, "cancel");
  assert.equal(s.player.assets[0].damage, 3);
  assert.equal(s.player.assets[0].exhausted, true);
  s = choose(effects(s, { kind: "damage", damage: 1 }), a.id);
  assert.equal(s.player.assets.length, 0);
  assert.equal(s.player.discard[0].code, C.armor);
});
test("Let me handle this! takes a teammate's draw across locations, receives +2 and then loses the bonus", () => {
  let s = fresh([DAISY, ROLAND]);
  member(s, ROLAND).location = availableConnections(s)[0];
  member(s, ROLAND).hand.push(copy(C.handle));
  s = choose(effects(s, reveal("01163")), ROLAND);
  assert.equal(s.player.code, ROLAND);
  assert.equal(testValue(s), 5);
  s = finish(s);
  assert.equal(member(s, ROLAND).flags.handle, undefined);
  assert.equal(member(s, ROLAND).discard[0].code, C.handle);
  s = effects(s, reveal("01163", ROLAND));
  assert.equal(testValue(s), 3);
});
test("Surge draws for the replacement investigator after the Let me handle this! skill bonus has ended", () => {
  let s = fresh([DAISY, ROLAND]);
  s.encounterDeck = ["01163"];
  member(s, ROLAND).hand.push(copy(C.handle));
  s = choose(effects(s, reveal("03092")), ROLAND);
  assert.equal(s.player.code, ROLAND);
  assert.equal(s.test?.source, "01163");
  assert.equal(testValue(s), 3);
  assert.equal(finish(s).test, null);
});
test("Let me handle this! redirects enemy draws and cannot be played on Peril", () => {
  let s = fresh([DAISY, ROLAND]);
  member(s, ROLAND).location = availableConnections(s)[0];
  member(s, ROLAND).hand.push(copy(C.handle));
  const alt = effects(s, reveal("02085"));
  assert.notEqual(alt.decision?.title, '"Let me handle this!"');
  s = choose(effects(s, reveal(RATS)), ROLAND);
  assert.equal(s.enemies[0].engagedWith, ROLAND);
  assert.equal(s.enemies[0].location, member(s, ROLAND).location);
});
test("Ever Vigilant offers affordable assets one at a time, discounts each and stops after three", () => {
  let s = fresh();
  const ids = [C.colt, "01030", C.grit, C.knife].map(
    (code) => give(s, code).id,
  );
  s.player.resources = 4;
  s = play(s, C.vigilant);
  for (let i = 0; i < 3; i++) s = choose(s, ids[i]);
  assert.equal(s.decision, null);
  assert.deepEqual(
    s.player.assets.map((c) => c.id),
    ids.slice(0, 3),
  );
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 2);
});
test("Ever Vigilant can stop early instead of paying for a further asset", () => {
  let s = fresh();
  const colt = give(s, C.colt);
  give(s, C.grit);
  s = choose(choose(play(s, C.vigilant), colt.id), "skip");
  assert.equal(s.player.resources, 5);
  assert.equal(s.player.assets.length, 1);
});
test("Heroic Rescue engages the attacking non-Elite enemy, transfers the attack, then deals 1 damage", () => {
  let s = fresh([DAISY, ROLAND]);
  const q = member(s, ROLAND);
  q.hand.push(copy(C.rescue));
  const en = engaged(s);
  s = choose(
    effects(s, { kind: "attack", source: "enemy", id: en.id }),
    ROLAND,
  );
  assert.equal(member(s, DAISY).damage, 0);
  assert.equal(member(s, ROLAND).damage, 1);
  assert.equal(s.enemies[0].engagedWith, ROLAND);
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(member(s, ROLAND).resources, 6);
});
test("Heroic Rescue cannot intercept an Elite or a remote attack", () => {
  let s = fresh([DAISY, ROLAND]);
  const q = member(s, ROLAND);
  q.hand.push(copy(C.rescue));
  const elite = engaged(s, PRIEST);
  const en = engaged(s);
  const alt = effects(s, { kind: "attack", source: "enemy", id: elite.id });
  assert.equal(alt.decision, null);
  q.location = availableConnections(s)[0];
  s = effects(s, { kind: "attack", source: "enemy", id: en.id });
  assert.equal(s.decision, null);
  assert.equal(s.player.damage, 1);
});
test("Ambush is consumed when an enemy spawns and is discarded if the location becomes empty", () => {
  let s = play(fresh(), C.ambush);
  const from = location(s);
  const alt = effects(s, reveal(NIGHT));
  assert.equal(alt.enemies[0].damage, 2);
  assert.equal(location(alt).attached, undefined);
  assert.equal(alt.player.discard[0].code, C.ambush);
  s = act(s, "move", availableConnections(s)[0]);
  assert.equal(
    s.locations.find((l) => l.code === from.code)?.attached,
    undefined,
  );
  assert.equal(save(s).player.discard[0].code, C.ambush);
});
test("Mano a Mano can be used only as the first action and deals its damage without retaliation or opportunity attacks", () => {
  let s = fresh();
  const en = engaged(s, PRIEST);
  s = play(s, C.mano);
  assert.equal(s.enemies.find((e) => e.id === en.id)?.damage, 1);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.actions, 2);
  assert.match(canPlay(s, give(s, C.mano).id)!, /first/);
});
test("I'll see you in hell! defeats only engaged non-Elites and then causes exactly one physical trauma", () => {
  let s = fresh([DAISY, ROLAND]);
  engaged(s);
  engaged(s, RATS);
  const elite = engaged(s, PRIEST),
    other = foe(s, NIGHT);
  s = drain(play(s, C.hell));
  const p = member(s, DAISY);
  assert.equal(p.status, "defeated");
  assert.equal(p.physicalTrauma, 1);
  assert.equal(p.damage, 0);
  assert.deepEqual(
    s.enemies.map((x) => x.id),
    [elite.id, other.id],
  );
});
test("First Aid heals both damage and horror from an investigator or Ally and is discarded when empty", () => {
  let s = fresh([DAISY, ROLAND]);
  const a = equip(s.player, C.aid, { uses: 2 }),
    p = member(s, ROLAND);
  p.damage = 1;
  p.horror = 1;
  const ally = equip(p, "01033", { damage: 1, horror: 1 });
  s = choose(act(s, "fieldAid", a.id), ROLAND);
  assert.equal(member(s, ROLAND).damage + member(s, ROLAND).horror, 0);
  s = choose(act(s, "fieldAid", a.id), ally.id);
  const healed = member(s, ROLAND).assets[0];
  assert.equal(healed.damage + healed.horror, 0);
  assert.equal(s.player.assets.length, 0);
  assert.equal(s.player.discard[0].code, C.aid);
});
test("Inspiring Presence readies another investigator's Ally and heals only the chosen counter", () => {
  let s = fresh([DAISY, ROLAND]);
  const c = give(s, C.inspire);
  const a = equip(member(s, ROLAND), "01033", {
    damage: 1,
    horror: 1,
    exhausted: true,
  });
  s = step(act(s, "investigate"), { type: "commit", id: c.id });
  s = finish(s);
  if (s.decision?.title === "Choose skill test result order")
    s = choose(s, "0");
  s = choose(s, a.id + "horror");
  const ally = member(s, ROLAND).assets[0];
  assert.equal(ally.exhausted, false);
  assert.equal(ally.damage, 1);
  assert.equal(ally.horror, 0);
});
test("On the Hunt replaces only a mythos draw, overrides enemy Spawn, shuffles and engages", () => {
  let s = fresh();
  give(s, C.hunt);
  s.phase = "mythos";
  s.encounterDeck = [
    "01163",
    "01169",
    "01165",
    "01164",
    "01159",
    "01163",
    "01163",
    "01165",
    "01163",
    "01170",
  ];
  s = choose(effects(s, { kind: "encounter" }), "hunt");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["01169", "01159"],
  );
  s = choose(s, "01169");
  assert.equal(s.player.resources, 6);
  assert.equal(s.encounterDeck.length, 9);
  assert.equal(s.enemies[0].engagedWith, ROLAND);
  assert.equal(s.enemies[0].doom, 1);
});
test("On the Hunt with no enemy draws a replacement card once, or can be declined", () => {
  for (const id of ["hunt", "skip"]) {
    let s = fresh();
    give(s, C.hunt);
    s.phase = "mythos";
    s.encounterDeck = ["01166", "01166"];
    s = choose(effects(s, { kind: "encounter" }), id);
    assert.equal(s.doom, 1);
    assert.equal(s.encounterDeck.length, 1);
    assert.equal(s.player.resources, id === "hunt" ? 6 : 7);
  }
});
