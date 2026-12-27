import assert from "node:assert/strict";
import test from "node:test";
import { canInspectCard, canReadReverse } from "../src/game/knowledge";
import { createGame, reduceGame as step } from "./helpers";
import {
  begin,
  reveal,
  finish,
  enemy,
  give,
  resolve,
  choose,
  settle,
  equip,
} from "./upgradeFixtures";
import {
  canAct,
  canPlay,
  location,
  party,
  successChance,
  tokenModifier,
  testValue,
  availableConnections,
  entryClues,
  movementBlocked,
  totalDoom,
  effectiveShroud,
  enemyFight,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { B, island, riseIsAct } from "../src/game/carcosaShores";
import { rise, riseDoom } from "../src/game/blackStarsRise";
import { actCode, agendaCode } from "../src/game/scenario";
import type { GameState } from "../src/game/types";
type Side = "a" | "c";
function setup(mode?: "flood" | "vortex", codes = ["01003"], seed = 51) {
  let s = createGame("standard", seed, codes, {}, { scenarioId: B.scenario });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.discard = [];
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      code: "01088",
      id: "deck-" + p.code + "-" + i,
    }));
    p.resources = 10;
  }
  s.bag = ["0"];
  if (mode) {
    s.rise!.mode = mode;
    hill(s, 9).code = mode === "flood" ? B.chapel : B.chapelClosed;
    hill(s, 10).code = mode === "vortex" ? B.tower : B.towerClosed;
  }
  return s;
}
function hill(s: GameState, i: number) {
  return s.locations.find((l) => island[i].includes(l.code))!;
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const r = decodeSave(json);
  assert.ok(r);
  return r;
}
function here(s: GameState, i: number, code?: string) {
  const l = hill(s, i);
  if (i >= 5) {
    hill(s, 5).revealed = true;
    for (const x of s.locations) x.active = true;
  }
  if (code) l.code = code;
  s.player.location = l.code;
  l.revealed = true;
  return s;
}
const act = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const confront = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const add = (s: GameState, target: Side, amount: number, check = true) =>
  resolve(s, rise("place", { target, amount, data: { check } }));
const third = (s: GameState, side: Side) => add(add(s, side, 5), side, 6);

test("Each seeded island has one variant per location, six starting sites and two agendas", () => {
  const modes = new Set();
  for (let i = 0; i < 20; i++) {
    const s = reload(setup(undefined, ["01003"], i + 1));
    modes.add(s.rise!.mode);
    assert.equal(s.locations.filter((l) => l.active).length, 6);
    assert.deepEqual(
      availableConnections(s).sort(),
      [B.rue, hill(s, 2).code].sort(),
    );
    assert.equal(agendaCode(s), B.tide1);
    assert.equal(actCode(s), B.ritual1);
    assert.equal(
      hill(s, 10).code,
      s.rise!.mode === "vortex" ? B.tower : B.towerClosed,
    );
    assert.equal(
      hill(s, 9).code,
      s.rise!.mode === "flood" ? B.chapel : B.chapelClosed,
    );
    assert.equal(totalDoom(s), 0);
  }
  assert.equal(modes.size, 2);
});
test("Illegal shared doom and mismatched decks are rejected in saved games", () => {
  const s = setup();
  s.rise!.ritual = 2;
  assert.equal(validSave(s), false);
  s.doom = 2;
  assert.equal(validSave(s), true);
  s.act = 3;
  assert.equal(validSave(s), false);
});
test("Agenda doom prompts for a side and adds other-card doom to either threshold", () => {
  let s = setup();
  location(s).doom = 1;
  s = choose(resolve(s, { kind: "doom", amount: 3 }), "a");
  assert.equal(totalDoom(s), 4);
  s = choose(resolve(s, { kind: "doom", amount: 4 }), "c");
  assert.equal(totalDoom(s), 3);
  assert.equal(s.rise?.c, 2);
  assert.equal(s.campaign.carcosa?.doubt, 1);
  assert.equal(s.encounterDeck.filter((c) => c === B.rift).length, 2);
  s = reload(add(s, "a", 2));
  assert.equal(totalDoom(s), 0);
  assert.equal(s.rise?.a, 2);
  assert.equal(s.campaign.carcosa?.doubt, 1);
  assert.ok(!s.campaign.carcosa?.conviction);
});
test("When both agendas could advance choose one and clear shared doom only once", () => {
  let s = add(add(setup(), "a", 4), "c", 4);
  location(s).doom = 1;
  s = choose(resolve(s, rise("check")), "a");
  assert.equal(totalDoom(s), 4);
  assert.equal(s.rise!.c, 1);
  assert.equal(s.rise!.a, 2);
});
for (const side of ["a", "c"] as const)
  test(
    "Advancing " +
      side +
      " first with 2 doom on the other side adds conviction and shuffles discards",
    () => {
      let s = add(setup(), side === "a" ? "c" : "a", 2);
      s.encounterDiscard.push("03103");
      s = reload(add(s, side, 5));
      assert.equal(s.campaign.carcosa?.conviction, 1);
      assert.equal(riseDoom(s, side), 0);
      assert.equal(
        s.encounterDeck.filter((c) => c === (side === "a" ? B.terror : B.rift))
          .length,
        2,
      );
      assert.equal(s.encounterDiscard.length, 0);
      assert.ok(s.encounterDeck.includes("03103"));
      assert.equal(effectiveShroud(hill(s, 5)), 5);
    },
  );
test("Both group agenda abilities charge clues once per round and reward the entire party", () => {
  let s = setup(undefined, ["01003", "01004"]);
  s.player.clues = 4;
  s = settle(act(s, "risePush", "a"));
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 2);
  assert.ok(party(s).every((p) => p.resources === 12));
  assert.equal(s.rise!.tide, 1);
  assert.ok(canAct(s, "risePush", "a"));
  s = settle(act(s, "risePush", "c"));
  assert.equal(s.player.clues, 0);
  assert.ok(party(s).every((p) => p.hand.length === 1));
  assert.equal(s.rise!.ritual, 1);
});
test("The Porte transfers doom without advancing either deck and adds clues", () => {
  let s = add(add(setup(), "a", 1), "c", 4);
  const clues = location(s).clues;
  s = act(s, "riseShift", "a");
  assert.equal(s.player.actions, 1);
  assert.equal(location(s).clues, clues + 2);
  assert.equal(s.rise!.ritual, 5);
  assert.equal(s.rise!.tide, 0);
  assert.equal(s.rise!.c, 1);
});
for (const mode of ["flood", "vortex"] as const) {
  const side = mode === "flood" ? "a" : "c";
  const other = side === "a" ? "c" : "a";
  test(
    mode +
      " path turns the correct deck into an act, leaves opposite doom in place and continues",
    () => {
      let s = reload(third(add(setup(mode), other, 3), side));
      assert.ok(riseIsAct(s, side));
      assert.equal(totalDoom(s), 3);
      assert.equal(actCode(s), mode === "flood" ? B.below : B.above);
      assert.equal(agendaCode(s), mode === "flood" ? B.ritual1 : B.tide1);
      assert.equal(effectiveShroud(hill(s, 5)), 3);
      s = resolve(s, { kind: "doom" });
      assert.equal(s.rise![other], 1);
      assert.equal(riseDoom(s, other), 4);
    },
  );
  test(
    mode +
      " opposite agenda spawns Beast and Ashleigh and on advancing resolves R3",
    () => {
      let s = reload(third(here(setup(mode), 5), other));
      assert.equal(
        s.enemies.find((e) => e.code === B.beast)?.location,
        mode === "flood" ? B.chapel : B.tower,
      );
      assert.equal(
        s.enemies.find((e) => e.code === B.ashleigh)?.location,
        B.porte,
      );
      s = add(s, other, 8);
      assert.equal(s.status, "resolution");
      assert.equal(s.campaign.result, "riseR3");
    },
  );
  test(mode + " objective waits for everyone and every clue", () => {
    let s = third(
      here(setup(mode, ["01003", "01004"]), mode === "flood" ? 9 : 10),
      side,
    );
    location(s).clues = 1;
    if (mode === "flood") s.player.horror = 3;
    s = resolve(s, { kind: "discover", amount: 1 });
    assert.equal(location(s).clues, 0);
    assert.equal(s.status, "playing");
    s.companions[0].location = s.player.location;
    s = resolve(s, rise("check"));
    assert.equal(s.status, "resolution");
    assert.equal(s.campaign.result, mode === "flood" ? "riseR1" : "riseR2");
    assert.equal(
      s.campaign.carcosa?.path,
      mode === "flood" ? "below" : "above",
    );
  });
}
test("A slain Ashleigh stays out of play", () => {
  const s = here(setup("flood"), 5);
  (s.campaign.carcosa ??= {}).vipSlain = [B.ashleigh];
  assert.equal(
    third(s, "c").enemies.some((e) => e.code === B.ashleigh),
    false,
  );
});
test("Ancient Evils gains Surge from the tide agenda", () => {
  let s = add(setup("vortex"), "a", 5);
  s.encounterDeck = [B.rift];
  s = choose(confront(s, "01166"), "c");
  assert.equal(s.rise!.ritual, 1);
  assert.equal(s.enemies[0]?.code, B.rift);
});
test("Stage 2c gives Monsters +1 fight until the act replaces the agenda", () => {
  let s = setup("vortex");
  enemy(s, B.terror);
  const base = enemyFight(s, s.enemies[0]);
  s = add(s, "c", 5);
  assert.equal(enemyFight(s, s.enemies[0]), base + 1);
  s = add(s, "c", 6);
  assert.equal(enemyFight(s, s.enemies[0]), base);
});
test("Only clues at Broken Steps can pay the Abbey cost. Entry puts all five interior locations into play", () => {
  let s = here(setup("vortex", ["01003", "01004"]), 4);
  s.player.clues = 3;
  s.companions[0].clues = 3;
  assert.equal(entryClues(s, B.church), 6);
  assert.ok(movementBlocked(s, B.church));
  s.companions[0].location = s.player.location;
  assert.equal(movementBlocked(s, B.church), null);
  s = reload(settle(act(s, "move", B.church)));
  assert.equal(location(s).code, B.church);
  assert.ok(party(s).every((p) => p.clues === 0));
  assert.equal(entryClues(s, B.church), 0);
  assert.ok(s.locations.every((l) => l.active));
});
test("Omen Steps redraws a discarded Omen or loses an action", () => {
  let s = here(setup(), 1);
  hill(s, 4).code = B.omen;
  s.encounterDiscard = [B.flood, "03103"];
  s = act(s, "move", B.omen);
  assert.equal(choose(s, "draw").test?.source, B.flood);
  assert.equal(choose(s, "lose").player.actions, 1);
});
test("Cultist Steps can discard an asset or draw a Cultist", () => {
  let s = here(setup(), 1);
  hill(s, 4).code = B.cultist;
  s.encounterDiscard = [B.rift, B.flood];
  equip(s, "01087");
  s = act(s, "move", B.cultist);
  assert.equal(choose(s, "draw").enemies[0]?.code, B.rift);
  assert.equal(settle(choose(s, "discard")).player.assets.length, 0);
});
test("Outer Wall and North Tower harm investigators when their agenda receives one or more doom", () => {
  let s = add(here(setup(), 2, B.wallPain), "a", 2);
  assert.equal(s.player.damage, 1);
  s = add(here(s, 3, B.northPain), "c", 3);
  assert.equal(s.player.horror, 1);
});
test("North Tower reduces difficulty when the other side is ahead", () => {
  let s = add(here(setup(), 3, B.northEasier), "a", 2);
  s = act(s, "investigate");
  assert.equal(s.test?.difficulty, 3);
});
test("Outer Wall doubles committed icons while ritual leads", () => {
  let s = add(here(setup(), 2, B.wallIcons), "c", 2);
  const id = give(s, "01090").id;
  s = act(s, "investigate");
  const before = testValue(s);
  s = step(s, { type: "commit", id });
  assert.equal(testValue(s) - before, 4);
});
test("Grand Rue places doom only on the leading deck on narrow success", () => {
  let s = add(here(setup(), 1), "c", 2);
  s.bag = ["-1"];
  s = finish(reveal(act(s, "investigate")));
  assert.equal(s.rise!.ritual, 3);
});
for (const [code, side, type] of [
  [B.choirHeal, "a", "damage"],
  [B.choirSoothe, "c", "horror"],
] as const)
  test("Choir heals " + type + " at a price and only once", () => {
    let s = here(setup(), 6, code);
    s.player[type] = 3;
    s = act(s, "riseHeal", side);
    assert.equal(s.player[type], 1);
    assert.equal(riseDoom(s, side), 1);
    assert.ok(canAct(s, "riseHeal", side));
  });
test("Cloister requires cleared clues and a successful parley before entry to the Chapel", () => {
  let s = here(setup("flood"), 7);
  location(s).clues = 1;
  assert.ok(movementBlocked(s, B.chapel));
  assert.ok(canAct(s, "riseGuide"));
  location(s).clues = 0;
  s.bag = ["+1"];
  s = act(s, "riseGuide");
  assert.equal(s.test?.kind, "parley");
  s = finish(reveal(s));
  assert.ok(s.rise?.guide);
  assert.equal(movementBlocked(s, B.chapel), null);
});
test("Knight’s Hall investigates with agility for a key, replacing clue discovery", () => {
  let s = here(setup("vortex"), 8);
  location(s).clues = 0;
  assert.ok(movementBlocked(s, B.tower));
  s = act(s, "riseKey");
  assert.equal(s.test?.skill, "agility");
  location(s).clues = 1;
  s = finish(reveal(s));
  assert.ok(s.rise?.key);
  assert.equal(location(s).clues, 1);
  assert.equal(movementBlocked(s, B.tower), null);
});
test("Chapel allows clue discovery with 3 remaining sanity, with horror action", () => {
  let s = here(setup("flood"), 9);
  location(s).clues = 2;
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(location(s).clues, 2);
  s = choose(act(s, "riseFear"), "3");
  assert.equal(s.player.horror, 3);
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(location(s).clues, 1);
});
test("Tower requires an empty hand and offers an action to discard cards", () => {
  let s = here(setup("vortex"), 10);
  location(s).clues = 2;
  give(s, "01088");
  give(s, "01088");
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(location(s).clues, 2);
  s = settle(choose(act(s, "riseDiscard"), "2"));
  assert.equal(s.player.hand.length, 0);
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(location(s).clues, 1);
});
test("Tidal Terror spawn is restricted to active locations", () => {
  const s = setup("flood");
  assert.equal(confront(s, B.terror).enemies[0].location, B.porte);
  assert.equal(
    choose(confront(here(s, 5), B.terror), B.chapel).enemies[0].location,
    B.chapel,
  );
});
test("Rift Seeker's parley discards it and pays both agenda and horror costs", () => {
  let s = confront(setup(), B.rift);
  s = act(s, "riseParley", s.enemies[0].id);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.player.horror, 2);
  assert.equal(totalDoom(s), 2);
  assert.equal(s.player.damage, 0);
});
test("Rift Seeker's attack demands extra harm or two doom", () => {
  let s = confront(setup(), B.rift);
  s = resolve(s, { kind: "attack", source: "enemy", id: s.enemies[0].id });
  assert.equal(totalDoom(choose(s, "doom")), 2);
  assert.equal(
    choose(s, "harm").player.damage,
    choose(s, "doom").player.damage + 1,
  );
});
for (const stage of [1, 2, 3]) {
  test(
    "Crashing Floods scales lost actions and damage at stage " + stage,
    () => {
      let s = setup("flood");
      if (stage >= 2) s = add(s, "a", 5);
      if (stage >= 3) s = add(s, "a", 6);
      s.bag = ["auto_fail"];
      s = finish(reveal(confront(s, B.flood)));
      assert.equal(s.player.damage, stage);
      assert.equal(s.player.actions, 3 - stage);
    },
  );
  test("Worlds Merge scales lost cards and horror at stage " + stage, () => {
    let s = setup("vortex");
    if (stage >= 2) s = add(s, "c", 5);
    if (stage >= 3) s = add(s, "c", 6);
    give(s, "01088");
    give(s, "01089");
    give(s, "01090");
    s.bag = ["auto_fail"];
    s = finish(reveal(confront(s, B.worlds)));
    assert.equal(s.player.horror, stage);
    assert.equal(s.player.hand.length, 3 - stage);
  });
}
test("Reference skull counts personal agenda counters only. Cultist auto-fails tests against enemies with doom", () => {
  let s = add(add(setup(), "a", 1), "c", 3);
  const en = enemy(s, B.rift, { doom: 1 });
  s.bag = ["cultist"];
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  s = act(s, "evade", en.id);
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 0);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -4);
});
test("Reference tablet adds doom to both agendas after failing a chained test", () => {
  let s = setup();
  s.bag = ["tablet", "auto_fail"];
  s = act(s, "investigate");
  s.seed = 1;
  s = reveal(s);
  assert.deepEqual(s.test?.tokens, ["tablet", "auto_fail"]);
  s = finish(s);
  assert.equal(totalDoom(s), 2);
});
test("Reference elder thing brings a Byakhee from the discard", () => {
  let s = setup();
  s.encounterDeck = [];
  s.encounterDiscard = [B.rift];
  s.bag = ["elder_thing"];
  s = finish(reveal(act(s, "investigate")));
  assert.equal(s.enemies[0]?.code, B.rift);
});
for (const mode of ["flood", "vortex"] as const)
  test(
    "History names the advancing deck and the act that replaces it for " + mode,
    () => {
      const side = mode === "flood" ? "a" : "c";
      let s = add(setup(mode), side, 5);
      const first = s.eventHistory.filter((event) => event.story).at(-1);
      assert.deepEqual(first?.story, {
        kind: "agenda",
        previous: side === "a" ? B.tide1 : B.ritual1,
        current: side === "a" ? B.tide2Open : B.ritual2Open,
      });
      s = add(s, side, 6);
      const second = s.eventHistory.filter((event) => event.story).at(-1);
      assert.deepEqual(second?.story, {
        kind: "act",
        previous: side === "a" ? B.tide2Open : B.ritual2Open,
        current: side === "a" ? B.below : B.above,
      });
    },
  );
test("A split agenda shows doom transfers in the history even when their combined total stays the same", () => {
  let s = add(setup(), "a", 1);
  s = act(s, "riseShift", "a");
  const changes = s.eventHistory.flatMap((event) => event.changes);
  assert.ok(
    changes.some(
      (change) =>
        change.label === "Tide · doom" &&
        change.before === "1" &&
        change.after === "0",
    ),
  );
  assert.ok(
    changes.some(
      (change) => change.label === "Ritual · doom" && change.after === "1",
    ),
  );
});
test("The discovered agenda backs follow the original piles even when act 3a enters and the piles switch", () => {
  let s = add(setup("flood"), "a", 5);
  assert.ok(canReadReverse(s, B.tide1));
  assert.ok(canInspectCard(s, B.tide2Open));
  assert.ok(!canReadReverse(s, B.tide2Open));
  assert.ok(!canInspectCard(s, B.tide2));
  s = add(s, "a", 6);
  assert.ok(canReadReverse(s, B.tide2Open));
  assert.ok(canInspectCard(s, B.below));
  assert.ok(!canInspectCard(s, B.tide3));
  assert.ok(!canInspectCard(s, B.ritual2));
  assert.ok(!canInspectCard(s, B.ritual3));
});
test("A newly revealed agenda has its own printed group limit", () => {
  let s = add(setup(), "a", 4);
  s.player.clues = 2;
  s = act(s, "risePush", "a");
  assert.equal(s.rise!.a, 2);
  assert.equal(canAct(s, "risePush", "a"), null);
  s = act(s, "risePush", "a");
  assert.equal(s.rise!.tide, 1);
  assert.ok(canAct(s, "risePush", "a"));
});
test("Expert tablet adds doom to both agendas on a narrow success only", () => {
  for (const difficulty of ["standard", "expert"] as const) {
    let s = setup();
    s.difficulty = difficulty;
    s.bag = ["tablet", "0"];
    s = act(s, "investigate");
    s.seed = 1;
    s = reveal(s);
    assert.deepEqual(s.test?.tokens, ["tablet", "0"]);
    assert.equal(s.test?.margin, 0);
    assert.equal(s.test?.success, true);
    s = finish(s);
    assert.equal(totalDoom(s), difficulty === "expert" ? 2 : 0);
  }
});
test("Hard cultist checks every enemy with doom here, even on an investigation", () => {
  for (const difficulty of ["standard", "hard"] as const) {
    let s = setup();
    enemy(s, B.rift, {
      doom: 1,
      exhausted: true,
      engaged: false,
      engagedWith: undefined,
    });
    s.difficulty = difficulty;
    s.bag = ["cultist", "0"];
    s = act(s, "investigate");
    s.seed = 1;
    s = reveal(s);
    assert.deepEqual(
      s.test?.tokens,
      difficulty === "standard" ? ["cultist", "0"] : ["cultist"],
    );
    assert.equal(s.test?.success, difficulty === "standard");
  }
});
test("A clue-only event at the Tower can empty your hand before resolving", () => {
  const s = here(setup("vortex"), 10);
  location(s).clues = 2;
  const hunch = give(s, "01037");
  assert.equal(canPlay(s, hunch.id), null);
  const used = step(s, { type: "play", id: hunch.id });
  assert.equal(location(used).clues, 1);
  give(s, "01088");
  assert.match(canPlay(s, hunch.id) || "", /Empty your hand/);
  give(s, "12022");
  assert.equal(resolve(s, { kind: "lessonLearned" }).decision, null);
});
test("The Chapel prohibits pure clue events until sanity meets the threshold", () => {
  const s = here(setup("flood"), 9);
  location(s).clues = 2;
  const scene = give(s, "12024");
  assert.match(canPlay(s, scene.id) || "", /sanity/);
  s.player.horror = 3;
  assert.equal(canPlay(s, scene.id), null);
});
