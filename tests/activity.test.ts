import assert from "node:assert/strict";
import test from "node:test";
import { reduceGame as step } from "./helpers";
import {
  act,
  cards,
  choose,
  copy,
  DAISY,
  doom,
  drain,
  effects,
  equip,
  finish,
  foe,
  member,
  ready,
  ROLAND,
  save,
  site,
  windowStep,
} from "./dunwich-scholars";
import {
  canAct,
  enemyHealth,
  fastOptions,
  location,
  movementBlocked,
  party,
  stats,
  successChance,
  tokenModifier,
} from "../src/game/engine";
import { ACTIVITY, CAMPUS as M } from "../src/game/activityBoard";
import { setupActivity } from "../src/game/activity";
import { card } from "../src/game/data";
import { agendaDoomLimit, mapPosition } from "../src/game/scenario";
import type { GameState } from "../src/game/types";

function campus(team = [DAISY]) {
  return ready(M.scenario, team);
}
function search(s: GameState) {
  s.player.clues = 3 * party(s).length + 1;
  const result = act(s, "campusSearch");
  assert.equal(result.act, 2);
  assert.equal(result.player.clues, 1);
  assert.ok(result.encounterDeck.includes(M.jazz));
  return result;
}
function janitor(s: GameState) {
  let t = search(s);
  t.encounterDeck = [M.jazz, ...t.encounterDeck.filter((c) => c !== M.jazz)];
  t = act(t, "findJazz");
  assert.ok(location(t).jazz);
  return t;
}
function late(s: GameState) {
  s.campaign.dunwich!.houseCompleted = true;
  s.locations.push({ ...site(s, M.offices), code: M.late });
  setupActivity(s);
  return s;
}
test("Activity starts on the Quad with six buildings, distinct set-asides and a complete board", () => {
  for (const alt of [false, true]) {
    const s = alt ? late(campus()) : campus();
    assert.equal(location(s).code, M.quad);
    assert.equal(s.locations.filter((l) => l.active).length, 6);
    assert.equal(s.locations.length, 9);
    assert.equal(s.encounterDeck.length, 26);
    assert.ok(s.encounterDeck.every((c) => !!card(c)));
    assert.deepEqual(
      s.locations
        .filter((l) => !l.active)
        .map((l) => l.code)
        .sort(),
      [M.lab, M.dorm, alt ? M.late : M.offices].sort(),
    );
    assert.ok(!s.encounterDeck.includes(M.experiment));
    assert.ok(!s.encounterDeck.includes(M.jazz));
    assert.deepEqual(
      ACTIVITY.agendas.map((_, i) => agendaDoomLimit(i + 1, M.scenario)),
      [7, 3, 2],
    );
    for (const narrow of [true, false])
      assert.equal(
        new Set(s.locations.map((l) => mapPosition(s, l.code, narrow).join()))
          .size,
        9,
      );
    assert.equal(save(s).player.location, M.quad);
  }
});
test("The first act takes three clues per player at a Fast opportunity and shuffles in Jazz with discarded encounters", () => {
  let s = campus([DAISY, ROLAND]);
  s.player.clues = 5;
  assert.ok(canAct(s, "campusSearch"));
  member(s, ROLAND).clues = 1;
  s.encounterDiscard.push(s.encounterDeck.shift()!);
  s = act(s, "resource");
  s = windowStep(s, { type: "openWindow" });
  const opt = fastOptions(s).find(
    (o) => o.action.type === "act" && o.action.kind === "campusSearch",
  );
  assert.ok(opt);
  s = step(save(s), { type: "fast", id: opt.id });
  s = choose(s, ROLAND);
  assert.equal(s.act, 2);
  assert.equal(s.encounterDeck.length, 27);
  assert.equal(s.encounterDiscard.length, 0);
  assert.equal(member(s, DAISY).actions, 2);
  assert.ok(party(s).every((p) => p.clues === 0));
  assert.ok(canAct(s, "findJazz"));
});
test("The search uses one action and one clue, discards ten cards solo or five in a group and resolves discarded Jazz", () => {
  for (const team of [[DAISY], [DAISY, ROLAND]]) {
    const s = janitor(campus(team));
    assert.equal(s.player.clues, 0);
    assert.equal(s.player.actions, 2);
    assert.equal(s.encounterDiscard.length, team.length === 1 ? 9 : 4);
    assert.ok(!s.encounterDiscard.includes(M.jazz));
    assert.ok(!s.encounterDeck.includes(M.jazz));
    assert.equal(location(save(s)).jazz, true);
    const fail = finish(act({ ...s, bag: ["auto_fail"] }, "parleyJazz"));
    assert.ok(location(fail).jazz);
    assert.equal(fail.act, 2);
    const pass = finish(act(s, "parleyJazz"));
    assert.equal(pass.act, 3);
    assert.ok(!location(pass).jazz);
    assert.ok(pass.player.assets.some((a) => a.code === M.jazz));
    assert.equal(
      pass.enemies.find((e) => e.code === M.experiment)?.location,
      M.lab,
    );
    assert.ok(!site(pass, M.lab).concoction);
    assert.equal(enemyHealth(pass, pass.enemies[0]), 7 + 3 * team.length);
  }
});
test("A normal draw and any other encounter discard both resolve the janitor's revelation", () => {
  let s = search(campus());
  s.encounterDeck = [M.jazz, ...s.encounterDeck.filter((c) => c !== M.jazz)];
  const normal = effects(s, { kind: "encounter" });
  assert.ok(location(normal).jazz);
  s.encounterDiscard.push(s.encounterDeck.shift()!);
  const other = effects(s, { kind: "gain", amount: 1 });
  assert.ok(location(other).jazz);
  assert.ok(!other.encounterDiscard.includes(M.jazz));
});
test("The Student Union reveals the Dormitories, healing costs two actions and only Jazz's controller can open a locked building", () => {
  let s = act(campus([DAISY, ROLAND]), "move", M.union);
  assert.equal(location(s).clues, 2);
  assert.ok(site(s, M.dorm).active);
  assert.ok(canAct(s, "studentUnion"));
  s.player.horror = 2;
  s.player.damage = 1;
  s = act(s, "studentUnion");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.actions, 0);
  assert.ok(movementBlocked(s, M.dorm));
  equip(member(s, ROLAND), M.jazz);
  assert.ok(movementBlocked(s, M.dorm));
  member(s, ROLAND).location = M.union;
  s = effects(s, { kind: "move", actor: ROLAND, target: M.dorm });
  assert.equal(site(s, M.dorm).clues, 6);
  assert.equal(movementBlocked(s, M.dorm), null);
});
test("Orne Library taxes investigations. Humanities and Administration discard at the end of the investigator’s own turn", () => {
  let s = act(campus(), "move", M.library);
  s = finish(act(s, "investigate"));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.clues, 1);
  assert.equal(location(s).clues, 0);
  for (const [at, n] of [
    [M.admin, 1],
    [M.humanities, 3],
  ] as const) {
    let t = act(campus([DAISY, ROLAND]), "move", at);
    t.player.horror = 3;
    t = step(t, { type: "endTurn" });
    assert.equal(member(t, DAISY).discard.length, n);
    assert.equal(member(t, ROLAND).discard.length, 0);
    if (at === M.admin) assert.ok(site(t, M.offices).active);
  }
});
test("The Faculty Offices search both encounter piles, spawn the chosen Humanoid and offer the Rice objective", () => {
  let s = act(campus(), "move", M.admin);
  equip(s.player, M.jazz);
  s.act = 3;
  s.encounterDeck = ["02086", "02083", "02090"];
  s.encounterDiscard = ["02087"];
  s = act(s, "move", M.offices);
  assert.deepEqual(s.decision?.choices.map((c) => c.id).sort(), [
    "02086",
    "02087",
  ]);
  s = choose(s, "02087");
  assert.equal(s.enemies[0].code, "02087");
  assert.equal(s.enemies[0].location, M.offices);
  assert.equal(s.encounterDiscard.length, 0);
  assert.equal(location(s).clues, 2);
  assert.ok(canAct(s, "findRice"));
  s.player.clues = 2;
  s = act(s, "findRice");
  assert.equal(save(s).campaign.result, "activityR1");
  assert.ok(s.campaign.dunwich?.riceRescued);
  assert.deepEqual(s.campaign.storyCards?.[DAISY], [M.rice]);
  assert.equal(s.player.clues, 0);
});
test("Dormitory evacuation takes only clues on site and records the student ending", () => {
  let s = campus([DAISY, ROLAND]);
  s.act = 3;
  equip(s.player, M.jazz);
  s = act(act(s, "move", M.union), "move", M.dorm);
  member(s, ROLAND).clues = 6;
  assert.ok(canAct(s, "saveStudents"));
  member(s, ROLAND).location = M.dorm;
  s = act(s, "saveStudents");
  assert.equal(s.campaign.result, "activityR2");
  assert.equal(member(s, ROLAND).clues, 0);
  assert.equal(s.campaign.dunwich?.studentsRescued, true);
  assert.equal(s.campaign.dunwich?.riceRescued, false);
});
test("Science Building hurts only when failing willpower and reveals the Labs", () => {
  const s = act(campus(), "move", M.science);
  assert.ok(site(s, M.lab).active);
  for (const [skill, difficulty, damage] of [
    ["willpower", 5, 1],
    ["agility", 5, 0],
    ["willpower", 1, 0],
  ] as const) {
    const t = finish(
      effects(s, { kind: "test", skill, difficulty, title: "Experiment" }),
    );
    assert.equal(t.player.damage, damage);
  }
});
test("The alternate order enables the Alchemical Concoction, searched instead of clues, retained on a miss and consumed on a hit", () => {
  let s = finish(act(janitor(late(campus())), "parleyJazz"));
  assert.equal(site(s, M.lab).concoction, true);
  s.player.actions = 6;
  s = act(act(s, "move", M.science), "move", M.lab);
  const beast = s.enemies[0];
  beast.exhausted = true;
  location(s).clues = 2;
  s = finish(act(s, "alchemy"));
  assert.equal(location(s).clues, 2);
  assert.ok(!location(s).concoction);
  assert.ok(s.player.assets.some((a) => a.code === M.concoction));
  const missed = finish(
    act({ ...s, bag: ["auto_fail"] }, "concoction", beast.id),
  );
  assert.ok(missed.player.assets.some((a) => a.code === M.concoction));
  assert.equal(missed.enemies[0].damage, 0);
  const t = act(s, "concoction", beast.id);
  assert.equal(t.test?.skill, "intellect");
  s = finish(t);
  assert.equal(s.enemies[0].damage, 7);
  assert.ok(!s.player.assets.some((a) => a.code === M.concoction));
  assert.ok(!s.player.discard.some((c) => c.code === M.concoction));
});
test("Defeating The Experiment before Act 3 still reaches the beast's ending and awards victory points", () => {
  let s = campus();
  const beast = foe(s, M.experiment);
  s = effects(s, { kind: "enemyDamage", amount: 10, id: beast.id });
  assert.equal(save(s).campaign.result, "activityR3");
  assert.equal(s.act, 3);
  assert.deepEqual(s.victory, [M.experiment]);
  assert.equal(s.player.xp, 2);
  assert.ok(s.campaign.dunwich?.experimentDefeated);
});
test("Agenda 1 applies personal horror thresholds. Agenda 2 reduces upkeep hand size before spawning The Experiment", () => {
  let s = campus([DAISY, ROLAND]);
  s.player.discard = cards(5);
  member(s, ROLAND).discard = cards(10);
  s = doom(s, 7);
  assert.equal(s.agenda, 2);
  assert.equal(member(s, DAISY).horror, 1);
  assert.equal(member(s, ROLAND).horror, 2);
  s.phase = "upkeep";
  s.player.hand = cards(7);
  s = drain(effects(s, { kind: "handLimit" }));
  assert.equal(s.player.hand.length, 5);
  s.phase = "investigation";
  s = doom(s, 3);
  assert.equal(s.agenda, 3);
  assert.equal(s.enemies[0].location, M.science);
  assert.ok(site(s, M.dorm).active);
});
test("After House the middle agenda resolves immediately, and a loose Experiment moves one step instead of duplicating", () => {
  let s = late(campus());
  foe(s, M.experiment, M.lab);
  site(s, M.lab).active = true;
  s = doom(s, 7);
  assert.equal(s.agenda, 3);
  assert.equal(s.enemies.length, 1);
  assert.equal(s.enemies[0].location, M.science);
});
test("Final agenda repeatedly clears doom, advances only on the beast's arrival and deals horror before R4", () => {
  let s = doom(doom(campus(), 7), 3);
  s = doom(s, 2);
  assert.equal(s.agenda, 3);
  assert.equal(s.doom, 0);
  assert.equal(s.enemies[0].location, M.quad);
  s.enemies[0].doom = 1;
  s = doom(s, 1);
  assert.equal(s.enemies[0].location, M.union);
  assert.equal(s.enemies[0].doom || 0, 0);
  s = doom(s, 2);
  assert.equal(s.status, "resolution");
  assert.equal(s.player.horror, 3);
  assert.equal(save(s).campaign.result, "activityR4");
  assert.ok(s.campaign.dunwich?.activityDelayed);
  assert.ok(s.campaign.dunwich?.activityCompleted);
});
test("An exhausted Experiment readies before its massive enemy phase attack", () => {
  let s = campus();
  foe(s, M.experiment, M.quad, { exhausted: true });
  s.encounterDeck = ["01166"];
  s = effects(s, { kind: "enemyPhase", actor: "scenario" });
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
});
test("Campus skull failures discard three or five cards, cultists check ten, and no symbol overrides another scenario", () => {
  for (const hard of [false, true]) {
    let s = ready(M.scenario, [DAISY], hard ? "hard" : "standard");
    assert.equal(tokenModifier(s, "skull", s.player), hard ? -2 : -1);
    assert.equal(tokenModifier(s, "cultist", s.player), -1);
    s.player.discard = cards(10);
    assert.equal(tokenModifier(s, "cultist", s.player), hard ? -5 : -3);
    s.bag = ["skull"];
    s = finish(
      effects(s, {
        kind: "test",
        title: "Penalty",
        skill: "agility",
        difficulty: 4,
      }),
    );
    assert.equal(s.player.deck.length, hard ? 7 : 9);
  }
});
test("The elder thing uses printed costs and public odds never reveal the deck order", () => {
  for (const hard of [false, true]) {
    let s = ready(M.scenario, [DAISY], hard ? "hard" : "standard");
    s.player.deck = ["01016", "01018", "01030", "01093"].map(copy);
    s.bag = ["elder_thing"];
    const before = successChance(s, 5, 2);
    assert.ok(before === (hard ? 0 : 1 / 6));
    const reversed = structuredClone(s);
    reversed.player.deck.reverse();
    assert.equal(successChance(reversed, 5, 2), before);
    s = effects(s, {
      kind: "test",
      skill: "intellect",
      title: "The price of knowledge",
      difficulty: 2,
    });
    s = step(s, { type: "reveal" });
    assert.equal(s.test?.modifier, hard ? -9 : -8);
    assert.equal(s.player.discard.length, hard ? 3 : 2);
    assert.equal(save(s).test?.success, false);
  }
});
test("Dr. Armitage converts only a just-drawn non-weakness into 3 resources and Professor Rice draws for the last clue", () => {
  let s = campus();
  const old = copy("01019");
  s.player.hand.push(old);
  equip(s.player, M.armitage);
  const rice = equip(s.player, M.rice);
  assert.equal(stats(s, "intellect"), 6);
  location(s).clues = 2;
  s = effects(s, { kind: "discover", amount: 1 });
  assert.ok(!s.decision);
  assert.ok(!s.player.assets.find((a) => a.id === rice.id)?.exhausted);
  s = choose(effects(s, { kind: "discover", amount: 1 }), "draw");
  const fresh = s.player.hand.find((c) => c.id !== old.id)!;
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [fresh.id, "skip"],
  );
  s = choose(s, fresh.id);
  assert.equal(s.player.resources, 10);
  assert.ok(s.player.assets.every((a) => a.exhausted));
  assert.equal(s.player.hand[0].id, old.id);
  assert.ok(s.player.discard.some((c) => c.id === fresh.id));
  s = campus();
  equip(s.player, M.armitage);
  s.player.deck.unshift(copy("01009"));
  s = effects(s, { kind: "draw" });
  assert.ok(!s.decision);
  assert.ok(s.player.threats.includes("01009"));
});
test("Resigning on the Quad records the chapter but awards no rescue", () => {
  let s = campus();
  assert.ok(canAct(act(s, "move", M.science), "resign"));
  s = act(s, "resign");
  assert.equal(save(s).campaign.result, "resigned");
  assert.equal(s.campaign.dunwich?.activityCompleted, true);
  assert.equal(s.campaign.dunwich?.riceRescued, false);
});
