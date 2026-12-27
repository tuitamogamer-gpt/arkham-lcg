import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import {
  AGENTS,
  DEV as D,
  WOODS,
  WOODS_SKILL,
  ritualProgress,
} from "../src/game/devourer";
import { card } from "../src/game/data";
import {
  canAct,
  continueCampaign,
  enemyEvade,
  enemyFight,
  enemyHealth,
  party,
  successChance,
  tokenModifier,
  availableConnections,
} from "../src/game/engine";
import { actCode, agendaCode, mapPosition } from "../src/game/scenario";
import { validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";

function start(seed = 5, n = 1) {
  let s = createGame(
    "standard",
    seed,
    ["12004", "12001", "12007", "12010"].slice(0, n),
    {},
    { scenarioId: D.scenario },
  );
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.actions = 3;
  }
  s.enemies = [];
  s.bag = ["+1"];
  return s;
}
const go = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const room = (s: GameState, c: string) =>
  s.locations.find((l) => l.code === c)!;
const seek = (c: string) => {
  for (let i = 1; i < 100; i++) {
    const s = start(i);
    if (room(s, c)) return s;
  }
  throw new Error(c);
};
const doom = (s: GameState, n = 5) => resolve(s, { kind: "doom", amount: n });
const resolveTest = (s: GameState) => finish(reveal(s));
test("Seeded setup includes four unique woods, one Agents set, and an inaccessible Ritual Site", () => {
  const sets = new Set<string>();
  for (let i = 1; i <= 60; i++) {
    const s = start(i);
    assert.equal(s.locations.length, 6);
    assert.equal(
      new Set(s.locations.map((l) => mapPosition(s, l.code, false).join(",")))
        .size,
      6,
    );
    assert.equal(availableConnections(s).length, 4);
    assert.ok(availableConnections(s).every((c) => WOODS.includes(c)));
    assert.equal(s.encounterDeck.length, 33);
    const agents = s.encounterDeck.filter((c) => c >= "01175").sort();
    assert.ok(AGENTS.some((a) => a.join() === agents.join()));
    sets.add(agents.join());
    assert.ok(validSave(s));
    room(s, D.site).active = true;
    assert.ok(!validSave(s));
  }
  assert.equal(sets.size, 4);
});
test("Past midnight, escaped cultists, the priest and Lita carry over from Midnight Masks", () => {
  let s = createGame("standard", 2, ["12004"], {}, { scenarioId: "01120" });
  s.campaign.ghoulPriestAlive = true;
  s.campaign.litaBearer = s.player.code;
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  s.agenda = 2;
  s = doom(s, 8);
  assert.equal(s.campaign.result, "masksR2");
  const next = continueCampaign(s, {}, 15);
  assert.ok(validSave(next));
  assert.equal(next.doom, 1);
  assert.ok(next.encounterDeck.includes("01116"));
  assert.equal(next.campaign.cultistsEscaped?.length, 6);
  assert.ok(
    [...next.player.hand, ...next.player.deck].some((c) => c.code === "01117"),
  );
});
test("Investigating the Trail is Fast and spends exactly three group clues per seat", () => {
  let s = start(2, 2);
  s.player.clues = 3;
  s.companions[0].clues = 2;
  assert.ok(canAct(s, "followTrail"));
  s.companions[0].clues = 3;
  s.campaign.cultistsEscaped = ["01137", "01121b"];
  s = settle(go(s, "followTrail"));
  assert.equal(s.act, 2);
  assert.equal(s.player.actions, 3);
  assert.equal(
    party(s).reduce((a, p) => a + p.clues, 0),
    0,
  );
  assert.ok(availableConnections(s).includes(D.site));
  assert.deepEqual(s.enemies.map((en) => en.code).sort(), ["01121b", "01137"]);
  assert.ok(canAct(s, "followTrail"));
});

test("The existing three-seat table still rejects a fourth investigator", () =>
  assert.throws(() => start(16, 4), /1–3/));
for (const n of [1, 2, 3])
  test(`Entering Ritual Site reveals the correct number of defenders for ${n} investigators`, () => {
    let s = start(16, n);
    s.act = 2;
    room(s, D.site).active = true;
    s.encounterDeck = ["01162", "01160", "01161"];
    s.encounterDiscard = [];
    s = settle(go(s, "move", D.site));
    assert.equal(s.act, 3);
    assert.equal(s.enemies.length, n < 3 ? 1 : 2);
    assert.ok(s.enemies.every((en) => en.location === D.site));
    assert.equal(room(s, D.site).clues, n * 2);
  });
test("Spend one clue per attempt and finish only after two successes per investigator", () => {
  let s = start();
  s.act = 3;
  room(s, D.site).active = true;
  s.player.clues = 3;
  s.bag = ["auto_fail"];
  s = resolveTest(go(s, "disruptRitual", "willpower"));
  assert.equal(ritualProgress(s), 0);
  assert.equal(s.player.clues, 2);
  for (const stat of ["willpower", "agility"]) {
    s.bag = ["+2"];
    s = go(s, "disruptRitual", stat);
    assert.equal(s.test?.skill, stat);
    s = resolveTest(s);
  }
  assert.equal(s.campaign.result, "devourerR1");
  assert.equal(s.player.clues, 0);
  assert.ok(validSave(s));
});
test("Unhallowed Ground checks willpower on entry, failure deals damage and horror", () => {
  let s = seek(D.ground);
  s.bag = ["auto_fail"];
  s = go(s, "move", D.ground);
  assert.equal(s.test?.difficulty, 4);
  s = resolveTest(s);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
});
test("Twisting Paths spends the action once even when the move fails", () => {
  let s = go(seek(D.paths), "move", D.paths);
  s.bag = ["auto_fail"];
  s = resolveTest(go(s, "move", D.start));
  assert.equal(s.player.location, D.paths);
  assert.equal(s.player.actions, 1);
  s.bag = ["0"];
  s = resolveTest(go(s, "move", D.start));
  assert.equal(s.player.location, D.start);
  assert.equal(s.player.actions, 0);
});
for (const [c, skill] of Object.entries(WOODS_SKILL))
  test(`${c} uses ${skill} even with a Flashlight`, () => {
    let s = go(seek(c), "move", c);
    const a = equip(s, "01087");
    s = begin(s, "investigate", a.id);
    assert.equal(s.test?.skill, skill);
    assert.equal(s.player.assets[0].uses, 2);
  });
test("Quiet Glade allows one heal of either kind in a turn", () => {
  let s = go(seek(D.glade), "move", D.glade);
  s.player.damage = 1;
  s.player.horror = 1;
  s = go(s, "quietGlade", "damage");
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 1);
  assert.ok(canAct(s, "quietGlade", "horror"));
});
test("Ritual Site replenishes clues at round end only once revealed", () => {
  let s = start();
  s.act = 2;
  room(s, D.site).active = true;
  s.encounterDeck = ["01160"];
  s = settle(resolve(s, { kind: "roundEnd" }));
  assert.equal(room(s, D.site).clues, 0);
  room(s, D.site).revealed = true;
  s = settle(resolve(s, { kind: "roundEnd" }));
  assert.equal(room(s, D.site).clues, 2);
});
test("The first agenda forces a Monster out of the discard pile, adds doom and increases enemy values", () => {
  let s = start();
  s.encounterDeck = [];
  s.encounterDiscard = ["01160"];
  s = settle(doom(s, 4));
  const en = s.enemies[0];
  assert.ok(en);
  assert.equal(en.location, D.start);
  assert.equal(en.doom, 1);
  assert.equal(s.agenda, 2);
  assert.equal(enemyEvade(s, en), card(en.code).enemy_evade! + 1);
  assert.equal(enemyFight(s, en), card(en.code).enemy_fight! + 1);
});

test("Agenda two tests in player order and deals out Madness weaknesses on failures", () => {
  let s = start(6, 2);
  s.agenda = 2;
  s.bag = ["auto_fail"];
  s = doom(s);
  for (const c of s.partyOrder) {
    assert.equal(s.player.code, c);
    assert.equal(s.test?.difficulty, 6);
    s = resolveTest(s);
  }
  assert.equal(s.agenda, 3);
  const drawn = party(s).flatMap((p) => [
    ...p.threats,
    ...p.discard.map((x) => x.code),
  ]);
  assert.equal(drawn.length, 2);
  assert.equal(new Set(drawn).size, 2);
  assert.ok(drawn.every((c) => card(c).traits === "Madness."));
});
test("The arrival of Umôrdhoth supersedes both decks, clears the site, removes the clue victory and scales health", () => {
  let s = start(2, 3);
  s.act = 3;
  s.agenda = 3;
  s.player.clues = 8;
  room(s, D.site).active = true;
  enemy(s, "01160", { engaged: false, location: D.site });
  s = settle(doom(s));
  const en = s.enemies[0];
  assert.equal(s.enemies.length, 1);
  assert.equal(en.code, D.boss);
  assert.equal(enemyHealth(s, en), 18);
  assert.equal(actCode(s), D.vengeance);
  assert.equal(agendaCode(s), D.vengeance);
  assert.ok(canAct(s, "disruptRitual", "agility"));
  assert.ok(validSave(s));
  s = settle(doom(s, 30));
  assert.equal(s.agenda, 4);
  assert.equal(s.status, "playing");
  s = settle(resolve(s, { kind: "enemyDamage", id: en.id, amount: 18 }));
  assert.equal(s.campaign.result, "devourerR2");
});
test("The boss can arrive at Act I and readies at the end of each turn", () => {
  let s = start(3, 2);
  s.agenda = 3;
  s = doom(s);
  assert.equal(room(s, D.site).active, true);
  assert.ok(canAct(s, "followTrail"));
  s.enemies[0].exhausted = true;
  s = reduceGame(s, { type: "endTurn" });
  assert.equal(s.enemies[0].exhausted, false);
  assert.equal(s.turnInvestigator, s.partyOrder[1]);
});
test("Only the investigator controlling Lita at the boss location can sacrifice her", () => {
  let s = start();
  s.agenda = 3;
  s = doom(s);
  assert.ok(canAct(s, "offerLita"));
  equip(s, "01117");
  assert.ok(canAct(s, "offerLita"));
  s.player.location = D.site;
  room(s, D.site).revealed = true;
  s.enemies[0].exhausted = true;
  assert.equal(canAct(s, "offerLita"), null);
  s = go(s, "offerLita");
  assert.equal(s.campaign.result, "devourerR3");
  assert.ok(!s.player.assets.some((a) => a.code === "01117"));
});
test("Wrath offers one choice for each failed point, preserving the pending choices through a save", () => {
  let s = start();
  s.bag = ["0"];
  const x = give(s, "01088");
  give(s, "01089");
  s = resolve(s, { kind: "revelation", code: D.wrath });
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.ok(s.decision?.choices.some((c) => c.id === x.id));
  assert.ok(validSave(s));
  s = choose(JSON.parse(JSON.stringify(s)), x.id);
  while (s.decision) s = choose(s, "hurt");
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
  assert.ok(s.encounterDiscard.includes(D.wrath));
});
test("The Main Path is the only place to resign", () => {
  let s = start();
  const l = s.locations[1];
  s.player.location = l.code;
  assert.ok(canAct(s, "resign"));
  s.player.location = D.start;
  s = go(s, "resign");
  assert.equal(s.campaign.result, "devourerNone");
});

function testWithToken(token: string, hard = false) {
  const s = start();
  s.bag = [token];
  if (hard) s.difficulty = "hard";
  enemy(s, "01160", { engaged: false, exhausted: true });
  return s;
}
const attempt = (s: GameState) =>
  resolve(s, {
    kind: "test",
    skill: "intellect",
    difficulty: 6,
    title: "Test",
  });
test("Skull counts Monsters and on hard searches both piles for a Monster after failure", () => {
  let s = testWithToken("skull");
  assert.equal(tokenModifier(s, "skull", s.player), -1);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  s.encounterDeck = ["01161"];
  s.encounterDiscard = ["01160"];
  s = reduceGame(reveal(attempt(s)), { type: "resolve" });
  assert.ok(s.decision?.choices.some((c) => c.id === "01161"));
  s = settle(choose(s, "01161"));
  assert.ok(s.enemies.some((en) => en.code === "01161"));
});
for (const hard of [true, false]) {
  test(`Cultist places doom on a nearest enemy, hard=${hard}`, () => {
    let s = testWithToken("cultist", hard);
    enemy(s, "01161", { location: s.locations[1].code, engaged: false });
    s = resolveTest(attempt(s));
    assert.equal(s.enemies[0].doom, hard ? 2 : 1);
    assert.equal(s.enemies[1].doom, undefined);
  });
  test(`Tablet at a Monster location, hard=${hard}`, () => {
    let s = testWithToken("tablet", hard);
    s = resolveTest(attempt(s));
    assert.equal(s.player.damage, 1);
    assert.equal(s.player.horror, hard ? 1 : 0);
  });
}
test("Elder Thing chains only when there is an Ancient One and the odds count the symbol penalty", () => {
  let s = testWithToken("elder_thing");
  s.bag = ["elder_thing", "0"];
  assert.equal(successChance(s, 6, 1), 1);
  enemy(s, D.boss, { engaged: false, exhausted: true });
  assert.equal(successChance(s, 5, 1), 0.5);
  for (let i = 1; i < 200; i++) {
    s.seed = i;
    const t = reveal(attempt(s)).test;
    if (t?.tokens[0] === "elder_thing") {
      assert.deepEqual(t.tokens, ["elder_thing", "0"]);
      return;
    }
  }
  assert.fail("Elder Thing was never revealed");
});
