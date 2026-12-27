import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import { card } from "../src/game/data";
import {
  GATHERING,
  STUDY,
  HALLWAY,
  ATTIC,
  CELLAR,
  PARLOR,
  PRIEST,
  LITA,
} from "../src/game/gathering";
import {
  actCode,
  agendaCode,
  chapterObjective,
  mapPosition,
  scenarioFor,
} from "../src/game/scenario";
import { decodeSave } from "../src/game/storage";
import type {
  Action,
  Difficulty,
  Effect,
  Enemy,
  GameState,
  Investigator,
} from "../src/game/types";
import {
  availableConnections,
  canAct,
  enemyHealth,
  fastOptions,
  location,
  movementBlocked,
  party,
  reduceGame,
  stats,
  successChance,
  tokenModifier,
} from "../src/game/engine";

const TRISH = "12007",
  DANIELA = "12001",
  DEXTER = "12010",
  JOE = "12004";
const MINION = "01160",
  RAVENOUS = "01161",
  RATS = "01159",
  FLESH = "01118",
  ICY = "01119";
const chapter = { scenarioId: GATHERING.code };
let serial = 0;
const copy = (code: string) => ({ code, id: `gathering-${++serial}` });
function ready(team = [TRISH], difficulty: Difficulty = "standard") {
  let s = createGame(difficulty, 1116, team, {}, chapter);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.deck = Array.from({ length: 10 }, () => copy("12019"));
    p.assets = [];
    p.flags.joe = true;
    p.flags.daniela = true;
  }
  s.bag = ["0"];
  return s;
}
function save(s: GameState) {
  const saved = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(
    saved,
    `Can reload ${s.decision?.title || s.test?.title || s.status} (act ${s.act}, agenda ${s.agenda})`,
  );
  return saved;
}
function effects(s: GameState, ...effects: Effect[]) {
  const t = structuredClone(s);
  t.decision = {
    title: "Trigger",
    description: "",
    choices: [{ id: "go", label: "Go", effects }],
  };
  return step(t, { type: "choose", id: "go" });
}
function choose(s: GameState, id: string) {
  assert.ok(
    s.decision?.choices.some((c) => c.id === id),
    `Missing ${id} at ${s.decision?.title}: ${s.decision?.choices.map((c) => c.id)}`,
  );
  return step(save(s), { type: "choose", id });
}
function act(s: GameState, kind: string, target?: string) {
  assert.equal(
    canAct(s, kind, target),
    null,
    `${kind} ${target || ""}: ${canAct(s, kind, target)}`,
  );
  return step(s, { type: "act", kind, target });
}
function drawToken(s: GameState) {
  assert.equal(s.test?.stage, "commit");
  return step(save(s), { type: "reveal" });
}
function finish(s: GameState) {
  s = drawToken(s);
  assert.equal(
    s.test?.stage,
    "revealed",
    s.decision?.title || "Expected revealed test",
  );
  return step(save(s), { type: "resolve" });
}
function windowStep(s: GameState, a: Action) {
  s = reduceGame(s, a);
  while (s.event) s = reduceGame(s, { type: "continue", eventId: s.event.id });
  return s;
}
function enemy(s: GameState, code: string, extra: Partial<Enemy> = {}) {
  const en = {
    ...copy(code),
    location: s.player.location,
    exhausted: false,
    damage: 0,
    engaged: false,
    ...extra,
  };
  s.enemies.push(en);
  return en;
}
function equip(p: Investigator, code: string) {
  const a = { ...copy(code), damage: 0, horror: 0, uses: 0, exhausted: false };
  p.assets.push(a);
  return a;
}
function hallway(team = [TRISH], difficulty: Difficulty = "standard") {
  let s = ready(team, difficulty);
  s.player.clues = team.length * 2;
  s = act(s, "leaveStudy");
  assert.equal(s.act, 2);
  return s;
}
function parlor(team = [TRISH]) {
  let s = hallway(team);
  s = effects(s, { kind: "advanceAct" });
  if (s.decision?.title === "Choose engagement") s = choose(s, team[0]);
  assert.equal(s.act, 3);
  s.enemies = [];
  for (const p of party(s)) p.location = PARLOR;
  return s;
}

test("A seeded Joe Diamond run reaches R1 through legal actions, with unmodified hands, bag and encounter deck", () => {
  let s = createGame("easy", 1081, [JOE], {}, chapter);
  s = step(s, { type: "mulligan", ids: [] });
  const machete = s.player.hand.find((c) => c.code === "12020")!;
  s = step(s, { type: "play", id: machete.id });
  for (let i = 0; i < 2; i++) s = choose(finish(act(s, "investigate")), "skip");
  s = act(s, "leaveStudy");
  s = step(save(s), { type: "endTurn" });
  assert.equal(s.test?.title, "Grasping Hands");
  s = finish(s);
  s = act(s, "move", ATTIC);
  s = act(s, "investigate");
  const deduction = s.player.hand.find((c) => c.code === "12039")!;
  s = step(s, { type: "commit", id: deduction.id });
  s = choose(choose(finish(s), "0"), "skip");
  assert.equal(s.player.clues, 2);
  s = act(s, "move", HALLWAY);
  s = step(save(s), { type: "endTurn" });
  s = act(s, "move", CELLAR);
  s = choose(choose(finish(act(s, "investigate")), "0"), "skip");
  assert.equal(s.player.clues, 3);
  s = act(s, "move", HALLWAY);
  s = step(save(s), { type: "endTurn" });
  s = choose(choose(choose(s, "advance"), "skip"), "discard");
  const priest = s.enemies.find((en) => en.code === PRIEST)!;
  const fight = (state: GameState) =>
    finish(
      step(save(state), {
        type: "act",
        kind: "fight",
        target: priest.id,
        source: machete.id,
      }),
    );
  s = choose(fight(s), "exhaust");
  s = fight(fight(s));
  assert.equal(s.enemies.find((en) => en.code === PRIEST)?.damage, 4);
  s = step(save(s), { type: "endTurn" });
  s = choose(fight(s), "burn");
  assert.equal(save(s).campaign.result, "gatheringR1");
  assert.equal(s.player.xp, 3);
  assert.equal(s.campaign.litaBearer, JOE);
});

test("The Gathering sets aside the four locations, Ghoul Priest and Lita and uses the supplied encounter quantities", () => {
  for (const difficulty of ["easy", "standard", "hard", "expert"] as const) {
    const s = createGame(
      difficulty,
      104,
      [TRISH, DANIELA, DEXTER],
      {},
      chapter,
    );
    assert.equal(scenarioFor(s), GATHERING);
    assert.equal(agendaCode(s), "01105");
    assert.equal(actCode(s), "01108");
    assert.equal(s.locations.length, 5);
    assert.equal(location(s).code, STUDY);
    assert.equal(location(s).clues, 6);
    assert.deepEqual(
      s.locations.filter((l) => l.active || l.revealed).map((l) => l.code),
      [STUDY],
    );
    assert.ok(party(s).every((p) => p.location === STUDY));
    assert.deepEqual(availableConnections(s), []);
    assert.equal(s.encounterDeck.length, 26);
    for (const code of new Set(s.encounterDeck))
      assert.equal(
        s.encounterDeck.filter((c) => c === code).length,
        card(code).quantity,
      );
    assert.ok(
      !s.encounterDeck.includes(PRIEST) && !s.encounterDeck.includes(LITA),
    );
    assert.equal(s.bag.filter((t) => t === "cultist").length, 1);
    assert.ok(!s.bag.includes("elder_thing"));
    assert.deepEqual(save(s).encounterDeck, s.encounterDeck);
  }
});

test("The last action can find the last Study clue and the group can immediately advance without an attack", () => {
  let s = ready();
  s.player.actions = 2;
  assert.match(canAct(s, "leaveStudy") || "", /2 group clues/);
  s = finish(act(s, "investigate"));
  s = finish(act(s, "investigate"));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.clues, 2);
  enemy(s, MINION, { engaged: true, engagedWith: TRISH });
  location(s).fog = true;
  const trap = { ...copy("60563"), owner: TRISH, exhausted: false };
  location(s).attached = [trap];
  s = act(s, "leaveStudy");
  assert.equal(s.act, 2);
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.actionsTaken, 2);
  assert.equal(s.player.clues, 0);
  assert.equal(s.player.damage, 0);
  assert.equal(s.enemies.length, 0);
  assert.ok(s.encounterDiscard.includes(MINION));
  assert.ok(s.encounterDiscard.includes("01168"));
  assert.ok(s.player.discard.some((c) => c.id === trap.id));
  assert.equal(location(s).code, HALLWAY);
  assert.equal(location(s).revealed, true);
  assert.equal(s.locations.find((l) => l.code === STUDY)?.active, false);
  assert.deepEqual(availableConnections(s), [ATTIC, CELLAR, PARLOR]);
  assert.match(chapterObjective(s), /3 clues/);
  for (const narrow of [true, false])
    assert.equal(
      new Set(
        s.locations
          .filter((l) => l.active)
          .map((l) => mapPosition(s, l.code, narrow).join()),
      ).size,
      4,
    );
  assert.ok(canAct(save(s), "leaveStudy"));
});

test("Each investigator can contribute their own clues to Trapped, including in a Fast window", () => {
  let s = ready([TRISH, DANIELA]);
  s.player.clues = 2;
  s.companions[0].clues = 2;
  s = act(s, "resource");
  s = windowStep(s, { type: "openWindow" });
  const opt = fastOptions(s).find((o) => o.id.includes("leaveStudy"));
  assert.ok(opt);
  s = step(save(s), { type: "fast", id: opt.id });
  s = choose(s, TRISH);
  s = choose(s, TRISH);
  assert.ok(party(s).every((p) => p.location === HALLWAY && !p.clues));
  assert.equal(s.player.actions, 2);
  assert.equal(s.act, 2);
});

test("The Parlor barrier stops movement by action or effect while Attic and Cellar harm each entrant", () => {
  let s = hallway([TRISH, DEXTER]);
  assert.match(canAct(s, "move", PARLOR) || "", /barrier/);
  assert.match(movementBlocked(s, PARLOR) || "", /barrier/);
  assert.equal(
    effects(s, { kind: "move", target: PARLOR }).player.location,
    HALLWAY,
  );
  s = act(s, "move", ATTIC);
  assert.equal(location(s).clues, 4);
  assert.equal(s.player.horror, 1);
  s = act(s, "move", HALLWAY);
  s = act(s, "move", CELLAR);
  assert.equal(location(s).clues, 4);
  assert.equal(s.player.damage, 1);
  s = effects(
    s,
    { kind: "move", target: HALLWAY },
    { kind: "move", target: ATTIC },
  );
  assert.equal(s.player.horror, 2);
  assert.equal(s.companions[0].horror, 0);
  assert.ok(canAct(s, "resign"));
});

test("The Barrier only counts Hallway clues at round end and puts Lita and the Priest in their proper places", () => {
  let s = hallway([TRISH, DANIELA]);
  s.encounterDeck = [RATS, RATS];
  s.player.clues = 5;
  s.companions[0].clues = 1;
  s.companions[0].location = ATTIC;
  const insufficient = effects(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(insufficient.act, 2);
  assert.equal(insufficient.round, 2);
  s.companions[0].location = HALLWAY;
  s = effects(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(s.decision?.title, "Advance the act?");
  assert.match(s.decision!.description, /Hallway/);
  assert.equal(choose(s, "wait").act, 2);
  s = choose(s, "advance");
  s = choose(s, DANIELA);
  assert.equal(s.act, 3);
  assert.ok(party(s).every((p) => p.clues === 0));
  const priest = s.enemies.find((en) => en.code === PRIEST)!;
  assert.equal(priest.location, HALLWAY);
  assert.equal(enemyHealth(s, priest), 10);
  assert.equal(priest.engagedWith, DANIELA);
  assert.equal(movementBlocked(s, PARLOR), null);
  assert.equal(s.locations.find((l) => l.code === PARLOR)?.revealed, true);
  assert.equal(save(s).flags.game_litaInParlor, true);
});

test("Flesh-Eater and Icy Ghoul go to their named locations, including unrevealed ones, or discard if set aside", () => {
  for (const [code, at] of [
    [FLESH, ATTIC],
    [ICY, CELLAR],
  ]) {
    let s = ready();
    s.encounterDeck = [code, RATS];
    s = effects(s, { kind: "encounter" });
    assert.equal(s.enemies.length, 0);
    assert.deepEqual(s.encounterDiscard, [code]);
    s = hallway();
    s.encounterDeck = [code, RATS];
    s = effects(s, { kind: "encounter" });
    assert.equal(s.enemies[0].location, at);
    assert.ok(!s.enemies[0].engaged);
    assert.ok(!s.locations.find((l) => l.code === at)!.revealed);
    s = act(s, "move", at);
    assert.equal(s.enemies[0].engagedWith, TRISH);
  }
});

test("The first agenda lets the lead choose between 2 horror and one random discard per investigator", () => {
  let s = ready([TRISH, DEXTER]);
  for (const p of party(s)) p.hand = [copy("12019"), copy("12020")];
  s.doom = 2;
  s = effects(s, { kind: "doom", actor: "scenario" });
  assert.equal(s.agenda, 2);
  assert.equal(s.doom, 0);
  assert.equal(s.player.code, TRISH);
  const horror = choose(s, "horror");
  assert.equal(horror.player.horror, 2);
  assert.equal(horror.companions[0].horror, 0);
  const discarded = choose(s, "discard");
  assert.ok(
    party(discarded).every(
      (p) => p.hand.length === 1 && p.discard.length === 1,
    ),
  );
});

test("Rise of the Ghouls shuffles in discards, discards until a Ghoul and has the lead draw it", () => {
  let s = ready([TRISH, DANIELA]);
  s.agenda = 2;
  s.doom = 6;
  s.encounterDeck = [RATS, "01162", "01168"];
  s.encounterDiscard = [MINION];
  const none = structuredClone(s);
  none.encounterDiscard = [];
  const miss = effects(none, { kind: "doom", actor: "scenario" });
  assert.equal(
    miss.encounterDeck.length,
    3,
    "an empty encounter deck is reshuffled after resolving",
  );
  assert.equal(miss.encounterDiscard.length, 0);
  assert.equal(miss.enemies.length, 0);
  s = effects(s, { kind: "doom", actor: "scenario" });
  assert.equal(s.agenda, 3);
  assert.equal(s.enemies[0].code, MINION);
  assert.equal(s.enemies[0].location, STUDY);
  assert.equal(s.enemies[0].engagedWith, TRISH);
  assert.equal(s.encounterDeck.length + s.encounterDiscard.length, 3);
  assert.ok(!s.encounterDiscard.includes(MINION));
});

test("End-of-enemy-phase movement affects unengaged Ghouls even if exhausted, and only Ghoul occupants add doom", () => {
  let s = hallway();
  s.agenda = 3;
  s.player.location = CELLAR;
  enemy(s, FLESH, { location: ATTIC, exhausted: true });
  enemy(s, RATS, { location: HALLWAY, exhausted: true });
  enemy(s, MINION, {
    location: CELLAR,
    engaged: true,
    engagedWith: TRISH,
    exhausted: true,
  });
  s.encounterDeck = [RATS];
  s = effects(s, { kind: "enemyAttacks", actor: "scenario" });
  assert.equal(s.enemies.find((en) => en.code === FLESH)?.location, HALLWAY);
  assert.equal(s.enemies.find((en) => en.code === MINION)?.location, CELLAR);
  assert.equal(s.enemies.find((en) => en.code === RATS)?.location, HALLWAY);
  assert.equal(s.doom, 2);
  s = effects(s, { kind: "gatheringMove", actor: "scenario" });
  assert.equal(s.enemies.find((en) => en.code === FLESH)?.location, PARLOR);
});

test("The final agenda differentiates R3 in Acts 1–2 and one physical trauma only to non-resigned investigators in Act 3", () => {
  for (const first of [ready(), hallway()]) {
    first.agenda = 3;
    first.doom = 9;
    const s = effects(first, { kind: "doom" });
    assert.equal(s.status, "resolution");
    assert.equal(save(s).campaign.result, "gatheringR3");
    assert.equal(s.player.status, "defeated");
  }
  let s = parlor([TRISH, DEXTER]);
  s.companions[0].status = "resigned";
  s.agenda = 3;
  s.doom = 9;
  s = effects(s, { kind: "doom" });
  assert.equal(s.campaign.result, "gatheringEscaped");
  assert.equal(s.player.physicalTrauma, 1);
  assert.equal(s.player.status, "defeated");
  assert.equal(s.companions[0].physicalTrauma, 0);
  assert.equal(s.companions[0].status, "resigned");
  assert.equal(save(s).campaign.ghoulPriestAlive, true);
});

test("Ghoul Priest hunts toward the highest-combat investigator among equally close targets and retaliates", () => {
  let s = hallway([TRISH, DANIELA]);
  s.player.location = ATTIC;
  s.companions[0].location = CELLAR;
  const priest = enemy(s, PRIEST, { location: HALLWAY });
  s = effects(s, { kind: "hunt", actor: "scenario", id: priest.id });
  assert.equal(s.enemies[0].location, CELLAR);
  assert.equal(s.enemies[0].engagedWith, DANIELA);
  s = hallway();
  const boss = enemy(s, PRIEST, { engaged: true, engagedWith: TRISH });
  s = finish(act(s, "fight", boss.id));
  assert.equal(s.player.damage, card(PRIEST).enemy_damage);
  assert.equal(s.player.horror, card(PRIEST).enemy_horror);
  assert.equal(s.enemies[0].damage, 0);
});

test("A drawn Ravenous Ghoul engages the drawing investigator, even with its prey at that location", () => {
  let s = ready([TRISH, DEXTER]);
  s.encounterDeck = [RAVENOUS, RATS];
  s.companions[0].damage = 4;
  s = effects(s, { kind: "encounter", actor: TRISH });
  assert.equal(s.enemies[0].engagedWith, TRISH);
  assert.equal(s.decision, null);
  s.enemies[0].engaged = false;
  delete s.enemies[0].engagedWith;
  s = effects(s, { kind: "engagement", actor: "scenario" });
  assert.equal(s.enemies[0].engagedWith, DEXTER);
});

test("Lita requires an intellect 4 Parley in the Parlor, does not provoke and takes an Ally slot", () => {
  let s = parlor();
  const old = equip(s.player, "12016");
  enemy(s, MINION, { engaged: true, engagedWith: TRISH });
  const test = act(s, "parleyLita");
  assert.equal(test.test?.kind, "parley");
  assert.equal(test.test?.skill, "intellect");
  assert.equal(test.test?.difficulty, 4);
  assert.equal(test.player.damage, 0);
  const failed = structuredClone(test);
  failed.bag = ["auto_fail"];
  const retry = finish(failed);
  assert.ok(retry.flags.game_litaInParlor);
  assert.equal(canAct(retry, "parleyLita"), null);
  s = finish(test);
  if (s.decision) s = choose(s, old.id);
  assert.ok(!s.flags.game_litaInParlor);
  assert.deepEqual(
    s.player.assets.map((a) => a.code),
    [LITA],
  );
  assert.ok(s.player.discard.some((c) => c.id === old.id));
  assert.ok(canAct(s, "parleyLita"));
  assert.equal(stats(s, "combat"), 3);
  assert.equal(s.player.actions, 2);
});

test("Lita boosts every investigator here, offering the controller optional extra damage only against Monsters", () => {
  let s = parlor([TRISH, DEXTER]);
  equip(s.companions[0], LITA);
  delete s.flags.game_litaInParlor;
  assert.equal(stats(s, "combat"), 3);
  assert.equal(stats(s, "combat", "", s.companions[0]), 3);
  const minion = enemy(s, MINION, { engaged: true, engagedWith: TRISH });
  const hit = finish(act(s, "fight", minion.id));
  assert.equal(hit.decision?.title, "Lita Chantler");
  assert.equal(hit.player.code, DEXTER);
  const declined = choose(hit, "skip");
  assert.equal(declined.enemies[0].damage, 1);
  const boosted = choose(hit, "damage");
  assert.equal(boosted.enemies.length, 0);
  assert.ok(boosted.encounterDiscard.includes(MINION));
  assert.equal(boosted.player.code, TRISH);
  s.companions[0].location = HALLWAY;
  assert.equal(stats(s, "combat"), 2);
  assert.equal(finish(act(s, "fight", minion.id)).decision, null);
  s.companions[0].location = PARLOR;
  s.enemies[0].code = RATS;
  const rats = finish(act(s, "fight", minion.id));
  assert.equal(rats.decision, null);
  assert.equal(rats.enemies.length, 0);
});

test("Defeating the Ghoul Priest lets the lead burn or keep the house, preserving Victory and bearer notes", () => {
  let s = parlor([TRISH, DEXTER]);
  s.companions[0].assets = [];
  equip(s.companions[0], LITA);
  delete s.flags.game_litaInParlor;
  s.locations.find((l) => l.code === ATTIC)!.revealed = true;
  const priest = enemy(s, PRIEST, { damage: 9 });
  s = effects(s, {
    kind: "enemyDamage",
    id: priest.id,
    amount: 1,
    actor: DEXTER,
  });
  assert.equal(s.player.code, TRISH);
  assert.equal(s.decision?.title, "What Have You Done?");
  assert.deepEqual(s.victory, [PRIEST]);
  for (const option of ["burn", "keep"]) {
    const outcome = save(choose(s, option));
    assert.equal(outcome.status, "resolution");
    assert.equal(
      outcome.campaign.result,
      option === "burn" ? "gatheringR1" : "gatheringR2",
    );
    assert.equal(outcome.campaign.houseBurned, option === "burn");
    assert.equal(outcome.campaign.ghoulPriestAlive, false);
    assert.equal(
      outcome.campaign.litaBearer,
      option === "burn" ? DEXTER : undefined,
    );
    assert.ok(party(outcome).every((p) => p.xp === 3));
  }
});

test("Resigning from the Parlor ends an unfinished chapter and records the surviving Priest", () => {
  let s = parlor();
  s = act(s, "resign");
  assert.equal(s.status, "resolution");
  assert.equal(s.player.status, "resigned");
  assert.equal(s.campaign.result, "gatheringNone");
  assert.equal(s.campaign.litaBearer, TRISH);
  assert.equal(save(s).campaign.ghoulPriestAlive, true);
});

test("The Gathering skull counts only local Ghouls on easy and standard and is fixed at −2 on harder settings", () => {
  for (const difficulty of ["easy", "standard", "hard", "expert"] as const) {
    const s = hallway([TRISH], difficulty);
    const hard = difficulty === "hard" || difficulty === "expert";
    enemy(s, RATS);
    enemy(s, MINION, { location: ATTIC });
    assert.equal(tokenModifier(s, "skull", s.player), hard ? -2 : 0);
    enemy(s, MINION);
    enemy(s, RAVENOUS);
    enemy(s, PRIEST);
    assert.equal(tokenModifier(s, "skull", s.player), hard ? -2 : -3);
    assert.equal(tokenModifier(s, "tablet", s.player), hard ? -4 : -2);
    assert.equal(tokenModifier(s, "cultist", s.player), hard ? 0 : -1);
  }
});

test("Tablet hurts once with a local Ghoul on either outcome and never draws another token", () => {
  for (const hard of [false, true]) {
    let s = ready([TRISH], hard ? "hard" : "standard");
    s.bag = ["tablet"];
    const noGhoul = finish(act(s, "investigate"));
    assert.equal(noGhoul.player.damage, 0);
    assert.equal(noGhoul.player.horror, 0);
    enemy(s, MINION, { exhausted: true });
    enemy(s, MINION, { exhausted: true });
    const revealed = drawToken(act(s, "investigate"));
    assert.deepEqual(revealed.test?.tokens, ["tablet"]);
    assert.equal(revealed.test?.success, !hard);
    s = step(revealed, { type: "resolve" });
    assert.equal(s.player.damage, 1);
    assert.equal(s.player.horror, hard ? 1 : 0);
  }
});

test("Normal cultist gives −1 with horror only on failure. Hard cultist chains and gives 2 horror on failure", () => {
  const normal = ready([DEXTER]);
  normal.bag = ["cultist"];
  const failed = finish(act(normal, "investigate"));
  assert.equal(failed.player.horror, 1);
  const success = ready();
  success.bag = ["cultist"];
  assert.equal(finish(act(success, "investigate")).player.horror, 0);
  let s = ready([DEXTER], "hard");
  s.bag = ["cultist", "-1"];
  s.seed = 2;
  s = act(s, "investigate");
  assert.equal(successChance(s, 2, 2), 0);
  s = drawToken(s);
  assert.deepEqual(s.test?.tokens, ["cultist", "-1"]);
  assert.equal(s.test?.modifier, -1);
  s = step(s, { type: "resolve" });
  assert.equal(s.player.horror, 2);
});

test("Hard skull failure searches both piles after the test, draws the selected Ghoul and shuffles", () => {
  let s = ready([DEXTER], "hard");
  s.bag = ["skull"];
  s.encounterDeck = [MINION, RATS, "01168"];
  s.encounterDiscard = [RAVENOUS, "01164"];
  s = finish(act(s, "investigate"));
  assert.equal(s.test, null);
  assert.ok(!s.testInProgress);
  assert.equal(s.decision?.title, "The Gathering");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["deck-" + MINION, "discard-" + RAVENOUS],
  );
  const drawDeck = choose(s, "deck-" + MINION);
  assert.equal(drawDeck.enemies[0].code, MINION);
  assert.equal(drawDeck.encounterDeck.length, 2);
  const drawDiscard = choose(s, "discard-" + RAVENOUS);
  assert.equal(drawDiscard.enemies[0].code, RAVENOUS);
  assert.equal(drawDiscard.enemies[0].engagedWith, DEXTER);
  assert.deepEqual(drawDiscard.encounterDiscard, ["01164"]);
  assert.notEqual(drawDiscard.seed, s.seed);
});

test("No Ghoul search on successful hard skull or Defiance, and a failed search with no enemy terminates", () => {
  let s = ready([TRISH], "expert");
  s.bag = ["skull"];
  assert.equal(finish(act(s, "investigate")).decision, null);
  s = ready([DEXTER], "expert");
  s.bag = ["skull"];
  const ignored = act(s, "investigate");
  ignored.test!.defiance = "skull";
  const result = finish(ignored);
  assert.equal(result.player.clues, 1);
  assert.equal(result.decision, null);
  s.encounterDeck = [RATS, "01164"];
  s = finish(act(s, "investigate"));
  assert.equal(s.decision, null);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.encounterDeck.length, 2);
});
