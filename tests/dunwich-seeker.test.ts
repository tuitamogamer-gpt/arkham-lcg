import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  act,
  cards,
  choose,
  copy,
  DAISY,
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
  site,
  windowStep,
} from "./dunwich-scholars";
import {
  canAct,
  canCommit,
  canPlay,
  enemyFight,
  fastOptions,
  location,
  skillBoost,
  testValue,
} from "../src/game/engine";
import { STARTER_DECKS } from "../src/game/data";
import {
  buy,
  researchNotes,
  SOLUTION_NOTE,
  upgradeChoices,
} from "../src/game/progression";
import { ALTAR as A } from "../src/game/altarBoard";
import { DWS as C, exposed } from "../src/game/dunwichSeeker";
import type { GameState } from "../src/game/types";

const REX = "02002",
  NIGHTGAUNT = "01172";
function fresh(team = [DAISY]) {
  const s = ready(A.scenario, team);
  location(s).clues = 3;
  return s;
}
function give(s: GameState, code: string) {
  const c = copy(code);
  s.player.hand.push(c);
  return c;
}
function play(s: GameState, code: string) {
  const c = give(s, code);
  assert.equal(
    canPlay(s, c.id),
    null,
    "Cannot play " + code + " · " + canPlay(s, c.id),
  );
  return step(s, { type: "play", id: c.id });
}
const engaged = (s: GameState, code = NIGHTGAUNT) =>
  foe(s, code, s.player.location, {
    engaged: true,
    engagedWith: s.player.code,
  });
function investigate(s: GameState, code: string) {
  const c = give(s, code);
  s = act(s, "investigate");
  assert.equal(canCommit(s, c.id), true);
  return step(s, { type: "commit", id: c.id });
}

test("Dunwich and Harvey printings of I've got a plan! have different bonuses, both avoid attacks of opportunity", () => {
  for (const code of [C.plan, "60225"]) {
    let s = fresh();
    s.player.clues = 1;
    const en = engaged(s);
    s = play(s, code);
    assert.equal(s.test?.skill, "intellect");
    assert.equal(testValue(s), code === C.plan ? 5 : 7);
    assert.equal(s.player.damage, 0);
    assert.equal(s.player.horror, 0);
    s = finish(s);
    assert.equal(s.enemies.find((e) => e.id === en.id)?.damage, 2);
    assert.equal(s.player.actions, 2);
  }
});
test("I've got a plan! requires a legal target and counts at most 3 clues at resolution", () => {
  let s = fresh();
  const card = give(s, C.plan);
  assert.match(canPlay(s, card.id)!, /enemy/);
  const target = foe(s, A.silas);
  s = step(s, { type: "play", id: card.id });
  s.player.clues = 6;
  s = finish(s);
  assert.equal(s.enemies.find((en) => en.id === target.id)?.damage, 4);
});
test("Pathfinder moves to a connecting site without costing actions and exhausts only its own copy", () => {
  let s = fresh();
  const a = equip(s.player, C.pathfinder),
    b = equip(s.player, C.pathfinder);
  s.player.actions = 0;
  s = act(s, "pathfinder", a.id);
  assert.equal(s.decision?.title, "Pathfinder");
  assert.ok(!s.decision?.choices.some((c) => c.id === A.chamber));
  s = choose(s, A.ruins);
  assert.equal(s.player.location, A.ruins);
  assert.equal(s.player.actions, 0);
  assert.match(canAct(s, "pathfinder", a.id)!, /exhausted/);
  assert.equal(canAct(s, "pathfinder", b.id), null);
});
test("Pathfinder checks engagement, investigator turn, window eligibility and cannot impersonate another asset", () => {
  const s = fresh([DAISY, ROLAND]);
  const a = equip(s.player, C.pathfinder);
  const b = equip(s.companions[0], C.pathfinder);
  assert.ok(canAct(s, "pathfinder", b.id));
  s.player.turnStarted = true;
  s.window = { title: "Player window", timing: "turn", actor: DAISY };
  const available = fastOptions(s).filter(
    (x) => x.action.type === "act" && x.action.kind === "pathfinder",
  );
  assert.deepEqual(
    available.map((x) => x.actor),
    [DAISY],
  );
  engaged(s);
  assert.match(canAct(s, "pathfinder", a.id)!, /enemies/);
});
test("Art Student can decline, takes one clue without a test or remains silent at an empty site", () => {
  for (const id of ["use", "skip"]) {
    let s = play(fresh(), C.student);
    s = choose(s, id);
    assert.equal(s.player.clues, id === "use" ? 1 : 0);
    assert.equal(s.player.assets[0].code, C.student);
    assert.equal(s.player.resources, 5);
  }
  const s = fresh();
  location(s).clues = 0;
  assert.equal(play(s, C.student).decision, null);
});
test("Deduction (2) adds one clue or two depending on the actual success margin, none after failure", () => {
  for (const [token, expected] of [
    ["-3", 2],
    ["-2", 3],
    ["auto_fail", 0],
  ] as const) {
    let s = fresh();
    s.bag = [token];
    s = finish(investigate(s, C.deduction));
    assert.equal(s.player.clues, expected);
  }
});
test("Preposterous Sketches requires a local clue, costs 2 resources and draws three cards", () => {
  let s = fresh();
  location(s).clues = 0;
  const event = give(s, C.sketches);
  assert.match(canPlay(s, event.id)!, /clue/);
  location(s).clues = 1;
  s = step(s, { type: "play", id: event.id });
  assert.equal(s.player.hand.length, 3);
  assert.equal(s.player.resources, 5);
  assert.equal(location(s).clues, 1);
});
test("Higher Education (3) is permanent and leaves the opening draw intact", () => {
  const deck = buy({ deck: STARTER_DECKS[REX], xp: 3 }, REX, C.education);
  assert.equal(deck.xp, 0);
  assert.equal(deck.deck.length, STARTER_DECKS[REX].length + 1);
  const s = createGame(
    "standard",
    159,
    [REX],
    { [REX]: deck.deck },
    { scenarioId: A.scenario },
  );
  assert.equal(s.player.hand.length, 5);
  assert.ok(s.player.assets.some((a) => a.code === C.education));
  assert.ok(
    ![...s.player.hand, ...s.player.deck].some((c) => c.code === C.education),
  );
});
test("Higher Education (3) checks the five card threshold and pays 1 per +2 boost to either printed skill", () => {
  for (const skill of ["willpower", "intellect", "combat"] as const) {
    let s = fresh();
    const a = equip(s.player, C.education);
    s.player.hand = cards(4);
    s = effects(s, { kind: "test", skill, difficulty: 3, title: "Education" });
    assert.equal(skillBoost(s, a), undefined);
    give(s, "01093");
    const before = testValue(s);
    if (skill === "combat") {
      assert.equal(skillBoost(s, a), undefined);
      continue;
    }
    assert.deepEqual(skillBoost(s, a), { cost: 1, bonus: 2 });
    s = step(s, { type: "boost", id: a.id });
    s = step(s, { type: "boost", id: a.id });
    assert.equal(testValue(s), before + 4);
    assert.equal(s.player.resources, 5);
  }
});
test("Inquiring Mind checks for a clue at the contributor's location before committing its three wild icons", () => {
  let s = fresh([DAISY, ROLAND]);
  const c = copy(C.mind);
  s.companions[0].hand = [c];
  s = act(s, "investigate");
  location(s).clues = 0;
  assert.equal(canCommit(s, c.id), false);
  location(s).clues = 1;
  assert.equal(canCommit(s, c.id), true);
  const value = testValue(s);
  s = step(s, { type: "commit", id: c.id });
  assert.equal(testValue(s), value + 3);
});
test("Expose Weakness uses the chosen enemy's fight, applies once to that enemy, and costs no action", () => {
  let s = fresh();
  const c = give(s, C.expose);
  assert.match(canPlay(s, c.id)!, /enemy/);
  const first = foe(s, NIGHTGAUNT),
    second = foe(s, NIGHTGAUNT);
  s = step(s, { type: "play", id: c.id });
  s = choose(s, second.id);
  assert.equal(s.test?.difficulty, 3);
  assert.equal(s.player.actions, 3);
  s = finish(s);
  assert.equal(exposed(s, second.id), 2);
  assert.equal(enemyFight(s, first), 3);
  s = act(s, "fight", first.id);
  assert.equal(s.test?.difficulty, 3);
  s = finish(s);
  s = act(s, "fight", second.id);
  assert.equal(s.test?.difficulty, 1);
  assert.equal(exposed(s, second.id), 0);
  s = finish(s);
  assert.equal(act(s, "fight", second.id).test?.difficulty, 3);
});
test("Expose Weakness expires this phase, never applies on failure, and can be played in another investigator’s player window", () => {
  for (const token of ["auto_fail", "0"]) {
    let s = fresh([DAISY, ROLAND]);
    const en = foe(s, NIGHTGAUNT);
    const c = give(s, C.expose);
    s.bag = [token];
    s.phase = "enemy";
    s.window = { title: "Enemy phase", timing: "phase", actor: ROLAND };
    const option = fastOptions(s).find(
      (x) => x.action.type === "play" && x.action.id === c.id,
    )!;
    s = windowStep(save(s), { type: "fast", id: option.id });
    s = choose(s, en.id);
    s = finish(s);
    assert.equal(exposed(s, en.id), token === "0" ? 2 : 0);
    s.phase = "upkeep";
    assert.equal(exposed(s, en.id), 0);
  }
});
test("A successful Strange Solution research test carries the exact note into all three upgrades and retains the base on failure", () => {
  for (const fail of [true, false]) {
    let s = fresh();
    const acid = equip(s.player, "02021");
    if (fail) s.bag = ["auto_fail"];
    s = finish(act(s, "solution", acid.id));
    assert.equal(s.player.assets.length, fail ? 1 : 0);
    assert.equal(s.player.hand.length, fail ? 0 : 2);
    const notes = researchNotes(s.campaign.notes);
    assert.deepEqual(notes, fail ? [] : [SOLUTION_NOTE]);
    const options = upgradeChoices(REX, STARTER_DECKS[REX], 4, notes);
    for (const code of [C.restorative, C.acid, C.freezing]) {
      const choice = options.find((c) => c.code === code);
      if (fail) assert.equal(choice, undefined);
      else {
        assert.equal(choice?.cost, 4);
        assert.equal(choice?.replaces, "02021");
        assert.ok(
          buy(
            { deck: STARTER_DECKS[REX], xp: 4, notes },
            REX,
            code,
          ).deck.includes(code),
        );
      }
    }
  }
});
test("Restorative Concoction heals 2 investigator damage here only, ignores Ally damage and spends a supply", () => {
  let s = fresh([DAISY, ROLAND]);
  s = play(s, C.restorative);
  const a = s.player.assets[0];
  assert.equal(a.uses, 4);
  equip(s.player, "01021", { damage: 1 });
  s.companions[0].damage = 3;
  s.companions[0].location = A.ruins;
  assert.match(canAct(s, "solutionHeal", a.id)!, /investigator/);
  s.companions[0].location = A.commons;
  s = act(s, "solutionHeal", a.id);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [ROLAND],
  );
  s = choose(s, ROLAND);
  assert.equal(member(s, ROLAND).damage, 1);
  assert.equal(s.player.assets[0].uses, 3);
  assert.equal(s.player.actions, 1);
  s.player.assets[0].uses = 0;
  assert.match(canAct(s, "solutionHeal", a.id)!, /supplies/);
});
test("Acidic Ichor uses base combat 6, keeps printed boosts, costs one supply and deals 3 damage", () => {
  let s = play(fresh(), C.acid);
  const a = s.player.assets[0];
  assert.equal(a.uses, 3);
  equip(s.player, "01018");
  const en = engaged(s);
  s = act(s, "fight", en.id, a.id);
  assert.equal(s.test?.base, 7);
  assert.equal(testValue(s), 7);
  s = finish(s);
  assert.equal(s.enemies[0].damage, 3);
  assert.equal(s.player.assets[0].uses, 2);
  s.player.assets[0].uses = 0;
  assert.match(canAct(s, "fight", en.id, a.id)!, /supplies/);
});
test("Freezing Variant evades at base agility 6, spends a supply even on failure and cannot evade a distant enemy", () => {
  let s = play(fresh(), C.freezing);
  const a = s.player.assets[0];
  assert.equal(a.uses, 4);
  const en = engaged(s, RATS);
  en.location = A.ruins;
  assert.ok(canAct(s, "evade", en.id, a.id));
  en.location = A.commons;
  s.bag = ["auto_fail"];
  s = act(s, "evade", en.id, a.id);
  assert.equal(testValue(s), 6);
  s = finish(s);
  assert.equal(s.player.assets[0].uses, 3);
  assert.ok(s.enemies[0].engaged);
  s.bag = ["0"];
  s = finish(act(s, "evade", en.id, a.id));
  assert.ok(s.enemies[0].exhausted);
  assert.equal(s.player.assets[0].uses, 2);
});
test("Maleson cancels the original draw before the Song can surge and shuffles it back into the encounter deck", () => {
  let s = fresh();
  const a = equip(s.player, C.maleson);
  s.player.clues = 1;
  s.encounterDeck = [A.song, A.signs];
  s.seed = 8192;
  s = effects(s, { kind: "encounter" });
  assert.equal(s.decision?.title, "Dr. William T. Maleson");
  assert.ok(!s.peril);
  s = choose(s, "use");
  assert.ok(s.player.assets.find((c) => c.id === a.id)?.exhausted);
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, 4);
  assert.equal(s.test?.source, A.signs);
  s = finish(s);
  assert.deepEqual(s.encounterDeck, [A.song]);
  assert.deepEqual(s.encounterDiscard, [A.signs]);
  assert.ok(!s.player.threats.includes(A.song));
});
test("Maleson checks available clues, exhaustion, blanked Ally text and encounter source, and can decline", () => {
  for (const mode of [
    "no clue",
    "exhausted",
    "blanked",
    "other source",
    "skip",
  ]) {
    let s = fresh();
    equip(s.player, C.maleson, { exhausted: mode === "exhausted" });
    s.player.clues = mode === "no clue" ? 0 : 1;
    if (mode === "blanked") s.player.threats.push("02088");
    s.encounterDeck = [A.signs];
    s = effects(
      s,
      mode === "other source" ? reveal(A.signs) : { kind: "encounter" },
    );
    if (mode === "skip") s = choose(s, "skip");
    assert.equal(s.test?.source, A.signs);
    assert.equal(s.player.clues, mode === "no clue" ? 0 : 1);
    assert.equal(location(s).clues, 3);
  }
});
test("Deciphered Reality tests the highest revealed shroud and collects one clue per revealed site, plus local Deduction", () => {
  let s = fresh();
  const ruins = site(s, A.ruins);
  Object.assign(ruins, { revealed: true, clues: 2 });
  Object.assign(site(s, A.school), { revealed: true, clues: 2 });
  Object.assign(site(s, A.church), { revealed: false, clues: 2 });
  const deduction = give(s, C.deduction);
  s = play(s, C.reality);
  assert.equal(s.test?.difficulty, 4);
  s = step(s, { type: "commit", id: deduction.id });
  s = finish(s);
  assert.equal(s.player.clues, 5);
  assert.equal(location(s).clues, 0);
  assert.equal(site(s, A.ruins).clues, 1);
  assert.equal(site(s, A.school).clues, 1);
  assert.equal(site(s, A.church).clues, 2);
  assert.equal(s.player.resources, 3);
});
test("Deciphered Reality gets the remote clues even on an empty local site and none on failure", () => {
  for (const token of ["auto_fail", "0"]) {
    let s = fresh();
    location(s).clues = 0;
    Object.assign(site(s, A.ruins), { revealed: true, clues: 2 });
    s.bag = [token];
    s = finish(play(s, C.reality));
    assert.equal(s.player.clues, token === "0" ? 1 : 0);
  }
});
