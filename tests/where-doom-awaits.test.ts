import assert from "node:assert/strict";
import test from "node:test";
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
} from "./upgradeFixtures";
import {
  canAct,
  location,
  party,
  successChance,
  tokenModifier,
  testValue,
  availableConnections,
  entryClues,
  movementBlocked,
  totalDoom,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { D, DIVERGING, ALTERED, SENTINEL } from "../src/game/dunwichHills";
import { pathName } from "../src/game/whereDoomAwaits";
import { actCode } from "../src/game/scenario";
import type { GameState } from "../src/game/types";
const AGNES = "01004",
  SKIDS = "01003";
function setup(codes = [AGNES], seed = 51) {
  let s = createGame("standard", seed, codes, {}, { scenarioId: D.scenario });
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.discard = [];
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      code: "01088",
      id: `deck-${p.code}-${i}`,
    }));
    p.resources = 10;
  }
  s.bag = ["0"];
  return s;
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const next = decodeSave(json);
  assert.ok(next);
  return next;
}
function here(s: GameState, code: string) {
  const l = s.locations.find((l) => l.code === code)!;
  l.active = l.revealed = true;
  s.player.location = code;
  return s;
}
const act = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const confront = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
function path(code: string, n = 3, s = setup()) {
  if (ALTERED.includes(code)) {
    s.act = 2;
    here(s, D.ascending);
  }
  s.locations.find((l) => l.code === code)!.active = true;
  s.player.actions = n;
  return act(s, "move", code);
}
function ascending(s = setup()) {
  s.act = 2;
  return here(s, D.ascending);
}
test("Where Doom Awaits begins on the three hill locations only, with all eight paths set aside", () => {
  const s = reload(setup());
  assert.deepEqual(
    s.locations.filter((l) => l.active).map((l) => l.code),
    SENTINEL,
  );
  assert.equal(location(s).code, D.base);
  assert.deepEqual(availableConnections(s), [D.ascending]);
  assert.match(movementBlocked(s, D.ascending) || "", /Ascending Path/);
  assert.ok(movementBlocked(s, D.peak));
  assert.equal(s.encounterDeck.filter((c) => c === D.devotee).length, 2);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.act, 1);
});
for (const base of [D.base, D.ascending])
  test(`${base} uses its own once per round investigate and puts one random unrevealed path into play`, () => {
    const paths = base === D.base ? DIVERGING : ALTERED;
    const seen = new Set<string>();
    for (let i = 1; i <= 12; i++) {
      let s =
        base === D.base ? setup([AGNES], i) : ascending(setup([AGNES], i));
      s.bag = ["+1"];
      s = act(s, "sentinelInvestigate", base);
      assert.equal(s.test?.skill, "intellect");
      assert.equal(s.test?.difficulty, 3);
      s = reload(finish(reveal(s)));
      const active = s.locations.filter(
        (l) => paths.includes(l.code) && l.active,
      );
      assert.equal(active.length, 1);
      const l = active[0];
      seen.add(l.code);
      assert.equal(l.revealed, false);
      assert.match(
        pathName(s, l.code),
        base === D.base ? /Diverging Path 1/ : /Altered Path 1/,
      );
      assert.ok(availableConnections(s).includes(l.code));
      assert.deepEqual(availableConnections(s, l.code), [base]);
      assert.match(canAct(s, "sentinelInvestigate", base) || "", /round/);
      assert.equal(canAct(s, "investigate"), null);
      assert.equal(s.player.actions, 2);
    }
    assert.ok(seen.size >= 3);
  });
test("A failed path search still uses this round's ability", () => {
  let s = setup();
  s.bag = ["auto_fail"];
  s = finish(reveal(act(s, "sentinelInvestigate", D.base)));
  assert.equal(s.locations.filter((l) => l.active).length, 3);
  assert.match(canAct(s, "sentinelInvestigate", D.base) || "", /round/);
});
test("The first objective immediately spends clues across the group, clears existing clues and reveals Ascending Path", () => {
  let s = here(setup([AGNES, SKIDS]), D.woods);
  location(s).clues = 3;
  s.player.clues = 1;
  s.companions[0].clues = 2;
  s = settle(resolve(s, { kind: "discover", amount: 1, target: D.woods }));
  assert.equal(s.act, 2);
  assert.ok(s.locations.every((l) => l.clues === 0));
  assert.ok(party(s).every((p) => !p.clues));
  assert.ok(s.locations.find((l) => l.code === D.ascending)?.revealed);
  assert.equal(movementBlocked(s, D.ascending), null);
  s = reload(s);
});
test("Non-Altered locations cannot receive clues during the second act", () => {
  let s = ascending();
  s.player.location = D.base;
  s = path(D.woods, 3, s);
  assert.equal(location(s).clues, 0);
  s = path(D.uprooted, 3, s);
  assert.equal(location(s).clues, 1);
});
for (const [fate, version, damage] of [
  ["restored", D.absent, -1],
  ["escaped", D.healthy, 0],
  ["defeated", D.wounded, 2],
] as const)
  test(`The ${fate} outcome selects ${version}. First entry spends four clues, reveals the Peak and resolves Seth Bishop`, () => {
    let s = ascending(setup([AGNES, SKIDS]));
    s.campaign.dunwich = { silasFate: fate };
    assert.equal(actCode(s), version);
    assert.equal(entryClues(s, D.peak), 4);
    assert.match(movementBlocked(s, D.peak) || "", /4 group/);
    s.player.clues = 4;
    s = act(s, "move", D.peak);
    assert.equal(s.player.clues, 4);
    s = choose(s, "pay");
    assert.equal(s.act, 3);
    assert.equal(location(s).code, D.peak);
    assert.equal(location(s).clues, 4);
    assert.equal(s.player.clues, 0);
    const seth = s.enemies.find((en) => en.code === D.bishop);
    assert.equal(seth?.damage ?? -1, damage);
    assert.equal(entryClues(s, D.peak), 0);
    assert.equal(s.player.actions, 2);
    reload(s);
  });
test("Canceling Peak entry leaves the action and clues unspent", () => {
  let s = ascending();
  s.player.clues = 2;
  s = choose(act(s, "move", D.peak), "cancel");
  assert.equal(s.player.location, D.ascending);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 2);
});
test("Only investigators at the Peak can fund the last objective", () => {
  let s = here(setup([AGNES, SKIDS]), D.peak);
  s.act = 3;
  s.player.clues = 3;
  s.companions[0].clues = 1;
  assert.match(canAct(s, "sentinelGate") || "", /Peak/);
  s.companions[0].location = D.peak;
  assert.equal(canAct(s, "sentinelGate"), null);
  s = settle(act(s, "sentinelGate"));
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "sentinelR1");
  assert.equal(s.campaign.dunwich?.sentinelGateOpen, true);
  assert.equal(
    party(s).reduce((n, p) => n + p.clues, 0),
    0,
  );
});
test("Resigning is confined to the Base and records the unsuccessful ritual", () => {
  let s = ascending();
  assert.match(canAct(s, "resign") || "", /Base/);
  s.player.location = D.base;
  s = act(s, "resign");
  assert.equal(s.campaign.result, "sentinelR2");
});
test("Destroyed Path places doom per investigator, survives a reload and allows repeated investigations to remove it", () => {
  let s = reload(path(D.destroyed, 3, setup([AGNES, SKIDS])));
  assert.equal(location(s).doom, 2);
  assert.equal(totalDoom(s), 2);
  s.bag = ["+1"];
  s = finish(reveal(act(s, "sentinelInvestigate", D.destroyed)));
  assert.equal(totalDoom(s), 1);
  assert.equal(s.player.clues, 0);
  assert.equal(canAct(s, "sentinelInvestigate", D.destroyed), null);
  const copy = structuredClone(s);
  location(copy).doom = -1;
  assert.equal(validSave(copy), false);
  s = finish(reveal(act(s, "sentinelInvestigate", D.destroyed)));
  assert.equal(totalDoom(s), 0);
});
test("Agenda one counts location doom, clears it and shuffles the encounter discard pile. Agenda two ends the chapter", () => {
  let s = path(D.destroyed);
  s.doom = 10;
  s.encounterDiscard = [D.vortex];
  s.encounterDeck = [D.spaces];
  s = resolve(s, { kind: "doom", amount: 1 });
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
  assert.equal(s.encounterDiscard.length, 0);
  assert.equal(s.encounterDeck.length, 2);
  s.doom = 9;
  s = resolve(s, { kind: "doom", amount: 1 });
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "sentinelR2");
});
test("Slaughtered Woods and Tear only hurt an investigator entering with the last action", () => {
  for (const [code, field] of [
    [D.woods, "horror"],
    [D.tear, "damage"],
  ] as const) {
    assert.equal(settle(path(code, 1)).player[field], 2);
    assert.equal(path(code, 2).player[field], 0);
  }
});
test("Eerie Glade and Lost Memories count actions left after paying for movement", () => {
  assert.equal(path(D.glade).player.discard.length, 4);
  assert.equal(path(D.glade, 2).player.discard.length, 2);
  assert.equal(settle(path(D.memories)).player.horror, 2);
  assert.equal(path(D.memories, 1).player.horror, 0);
});
test("Uprooted Woods discards five on the final action only", () => {
  assert.equal(path(D.uprooted, 1).player.discard.length, 5);
  assert.equal(path(D.uprooted, 2).player.discard.length, 0);
});
test("Frozen Spring immediately ends the moving investigator's turn", () => {
  const s = path(D.spring, 3, setup([AGNES, SKIDS]));
  const p = party(s).find((p) => p.code === AGNES)!;
  assert.equal(p.actions, 0);
  assert.ok(p.turnEnded);
});
test("Dimensional Gap discards cards until an enemy is found and overrides its printed spawn", () => {
  let s = setup();
  s.encounterDeck = [D.rites, D.spaces, D.devotee, D.vortex];
  s = path(D.gap, 3, s);
  assert.deepEqual(s.encounterDeck, [D.vortex]);
  assert.deepEqual(s.encounterDiscard, [D.rites, D.spaces]);
  assert.equal(s.enemies[0].location, D.gap);
  assert.ok(s.enemies[0].engaged);
});
test("A Hex at Sentinel Peak hurts its drawer before the revelation resolves", () => {
  let s = here(setup(), D.peak);
  s.act = 3;
  s = settle(confront(s, D.rites));
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.discard.length, 3);
});
test("Rites Howled mills everyone. Only investigators at an Altered location reshuffle all discarded weaknesses", () => {
  let s = here(ascending(setup([AGNES, SKIDS])), D.uprooted);
  for (const p of party(s)) {
    p.deck[1].code = "01013";
    p.discard.push({ code: "01011", id: "old-" + p.code });
  }
  s = settle(confront(s, D.rites));
  const [a, b] = party(s);
  assert.equal(a.discard.length, 2);
  assert.equal(a.deck.length, 9);
  assert.equal(b.discard.length, 4);
  assert.equal(b.deck.length, 7);
});
test("Spaces Between returns investigators and enemies to their nearest hill and flips only non-hill locations", () => {
  let s = here(ascending(setup([AGNES, SKIDS])), D.woods);
  const en = enemy(s, D.shoggoth);
  s.companions[0].location = D.gap;
  for (const l of s.locations)
    if ([D.woods, D.gap, D.tear].includes(l.code)) {
      l.active = l.revealed = true;
      l.clues = 1;
    }
  s = confront(s, D.spaces);
  assert.equal(party(s)[0].location, D.base);
  assert.equal(party(s)[1].location, D.ascending);
  assert.equal(s.enemies.find((e) => e.id === en.id)?.location, D.base);
  assert.ok(
    s.locations
      .filter((l) => !SENTINEL.includes(l.code))
      .every((l) => !l.revealed && !l.clues),
  );
  assert.equal(s.locations.filter((l) => l.active).length, 6);
  reload(s);
});
test("Vortex of Time only tests investigators on the hill and deals two damage for a failure", () => {
  let s = here(setup([AGNES, SKIDS]), D.woods);
  s.bag = ["auto_fail"];
  s = confront(s, D.vortex);
  assert.equal(s.player.code, SKIDS);
  assert.equal(s.test?.skill, "willpower");
  assert.equal(s.test?.difficulty, 4);
  s = finish(reveal(s));
  assert.equal(s.test, null);
  assert.equal(party(s)[0].damage, 0);
  assert.equal(party(s)[1].damage, 2);
});
test("Devotees spawn at the base and move even if engaged. A third trigger discards the enemy for two doom", () => {
  let s = confront(setup(), D.devotee);
  assert.equal(s.enemies[0].location, D.base);
  assert.ok(s.enemies[0].engaged);
  const end = { kind: "sentinel", source: "endEnemy", actor: "scenario" };
  s = resolve(s, end);
  assert.equal(s.enemies[0].location, D.ascending);
  assert.equal(s.enemies[0].engaged, false);
  s = resolve(s, end);
  assert.equal(s.enemies[0].location, D.peak);
  s = resolve(s, end);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.doom, 2);
  assert.ok(s.encounterDiscard.includes(D.devotee));
});
test("Shoggoth requires a revealed Altered location and chooses the nearest", () => {
  let s = ascending();
  s.locations.find((l) => l.code === D.gap)!.active = true;
  s = confront(s, D.shoggoth);
  assert.equal(s.enemies.length, 0);
  assert.ok(s.encounterDiscard.includes(D.shoggoth));
  here(s, D.gap);
  here(s, D.uprooted);
  s = confront(s, D.shoggoth);
  assert.equal(s.enemies[0].location, D.uprooted);
});
test("A lethal Shoggoth attack kills the investigator instead of giving defeat trauma", () => {
  let s = ascending();
  s.player.damage = 4;
  const en = enemy(s, D.shoggoth);
  s = settle(resolve(s, { kind: "attack", source: "enemy", id: en.id }));
  assert.equal(s.status, "resolution");
  assert.deepEqual(s.campaign.killed, [AGNES]);
  assert.equal(s.player.physicalTrauma, 0);
});
test("Skull checks the revealed Altered trait. Tablet checks current agenda, with automatic failure on hard", () => {
  let s = ascending();
  assert.equal(tokenModifier(s, "skull", s.player), -1);
  here(s, D.gap);
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  assert.equal(tokenModifier(s, "tablet", s.player), -2);
  s.agenda = 2;
  assert.equal(tokenModifier(s, "tablet", s.player), -4);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -5);
  s.bag = ["tablet"];
  assert.equal(successChance(s, 12, 3), 0);
  s = act(s, "investigate");
  s.test!.bonus = 10;
  s = reveal(s);
  assert.equal(s.test?.success, false);
});
test("Cultist redraw cancels skill icons and their effects, while cards still go to discard", () => {
  let s = setup();
  s.bag = ["cultist", "0"];
  const perception = give(s, "01090");
  s = act(s, "investigate");
  s = step(s, { type: "commit", id: perception.id });
  assert.equal(testValue(s), 4);
  assert.equal(successChance(s, 4, 3), 0.5);
  s.test!.bonus = 1;
  for (let i = 1; i < 80; i++) {
    s.seed = i * 143391;
    const a = reveal(s);
    if (a.test?.tokens.includes("cultist")) {
      assert.equal(a.test.tokens.length, 2);
      assert.equal(testValue(a), 3);
      assert.equal(a.test.success, true);
      const b = finish(a);
      assert.equal(b.player.hand.length, 0);
      assert.ok(b.player.discard.some((c) => c.id === perception.id));
      return;
    }
  }
  assert.fail("No cultist drawn");
});
for (const difficulty of ["standard", "hard"] as const)
  test(`Elder Thing uses the discarded cards' printed cost on ${difficulty}, without revealing deck order in the odds`, () => {
    let s = setup();
    s.difficulty = difficulty;
    s.bag = ["elder_thing"];
    s.player.deck = s.player.deck.slice(0, 4);
    s.player.deck[0].code = "01044";
    const odds = successChance(s, 3, 3);
    assert.equal(odds, difficulty === "hard" ? 0.25 : 0.5);
    s.player.deck.reverse();
    assert.equal(successChance(s, 3, 3), odds);
    s.player.deck.reverse();
    s = reveal(act(s, "investigate"));
    assert.equal(s.test?.modifier, -1);
    assert.equal(s.player.discard.length, difficulty === "hard" ? 3 : 2);
  });
