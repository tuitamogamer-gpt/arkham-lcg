import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  reveal,
  resolve,
  settle,
} from "./upgradeFixtures";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import {
  availableConnections,
  canAct,
  continueCampaign,
  eliteProgress,
  fireCopies,
  gameSummary,
  location,
  party,
  successChance,
  tokenModifier,
} from "../src/game/engine";
import { canInspectCard, canReadReverse } from "../src/game/knowledge";
import {
  actCode,
  agendaCode,
  chapterObjective,
  mapPosition,
  nextScenario,
  SUSPECTS,
  TUNNELS,
} from "../src/game/scenario";
import { decodeSave, validSave } from "../src/game/storage";
import { scenarioResolution } from "../src/game/story";
import { isUndoBarrier } from "../src/game/undo";
import type { GameState, Difficulty } from "../src/game/types";

const joe = C(4),
  trish = C(7),
  daniela = C(1);
function fresh(
  n: number,
  team = [joe],
  difficulty: Difficulty = "standard",
  seed = 853,
) {
  let s = createGame(difficulty, seed, team, {}, { scenarioId: C(n) });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  s.bag = ["0"];
  return s;
}
function checkpoint(s: GameState) {
  assert.ok(
    validSave(s),
    "Invalid save during " +
      s.scenarioId +
      " " +
      s.phase +
      " " +
      (s.decision?.title || s.test?.title || ""),
  );
  const loaded = decodeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(loaded);
  return loaded;
}
function go(s: GameState, at: string) {
  s.player.location = at;
  const site = location(s);
  site.active = site.revealed = true;
  site.clues = card(at).clues || 0;
  return s;
}
const end = (s: GameState, source: string) =>
  resolve(s, { kind: "finish", actor: "scenario", source });
const doom = (s: GameState, amount: number) =>
  resolve(s, { kind: "doom", actor: "scenario", amount });
const members = (s: GameState) =>
  party(s)
    .map((p) => p.code)
    .sort();
const inventory = (s: GameState, c: string) =>
  party(s)
    .flatMap((p) =>
      [...p.deck, ...p.hand, ...p.assets, ...p.discard]
        .map((x) => x.code)
        .concat(p.threats),
    )
    .filter((x) => c === x).length;

test("all three chapters carry experience decks, Armitage, injuries, marks and discoveries through real save payloads", () => {
  const team = [joe, daniela];
  const first = fresh(105, team);
  first.campaign.armitageBearer = daniela;
  const closed = checkpoint(end(first, "saved"));
  assert.equal(nextScenario(closed)?.code, C(133));
  const decks = { [joe]: [...STARTER_DECKS[joe], C(95)] };
  const next = checkpoint(continueCampaign(closed, decks, 222));
  assert.equal(next.scenarioId, C(133));
  assert.deepEqual(next.partyOrder, team);
  assert.equal(next.introduction, "scenario");
  assert.equal(next.player.assets[0].code, C(95));
  assert.equal(inventory(next, C(115)), 1);
  assert.ok(next.locations.some((l) => l.code === C(156)));
  assert.ok(!Object.values(next.underLocations!).includes(C(138)));
  assert.ok(party(next).every((p) => p.damage === 1 && p.physicalTrauma === 1));
  assert.equal(next.campaign.result, null);
  assert.equal(next.campaign.xp, 0);
  assert.ok(canInspectCard(next, C(113)));
  assert.ok(!canInspectCard(next, C(174)));
  assert.deepEqual(closed.campaign.notes, next.campaign.notes);
  let s = reduceGame(next, { type: "continueIntroduction", page: "scenario" });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  s = checkpoint(doom(s, 10));
  assert.deepEqual(s.campaign.marked?.sort(), team.slice().sort());
  assert.ok(party(s).every((p) => p.threats.includes(C(137))));
  const second = checkpoint(doom(s, 8));
  assert.equal(second.campaign.result, "resigned");
  assert.ok(party(second).every((p) => p.status === "resigned"));
  const last = checkpoint(continueCampaign(second, {}, 33));
  assert.equal(last.scenarioId, C(168));
  assert.equal(nextScenario(last), undefined);
  assert.equal(inventory(last, C(115)), 1);
  assert.equal(inventory(last, C(137)), 2);
  assert.equal(inventory(last, C(95)), 1);
  assert.ok(
    party(last).every((p) => p.hand.every((x) => !card(x.code).subtype_code)),
  );
  assert.equal(last.locations.length, 8);
  assert.equal(last.encounterDeck.length, 24);
  assert.equal(last.fireSetAside, 5);
  assert.throws(() => continueCampaign(last), /final chapter/);
  assert.throws(() => continueCampaign(first), /completed case/);
  assert.throws(
    () => createGame("easy", 8, [joe], {}, { scenarioId: "12345" }),
    /Unknown/,
  );
});

test("seeded districts have one of each variant, a traversable graph, hidden identities and printed encounter quantities", () => {
  const sites = new Set<string>();
  for (let seed = 1; seed <= 25; seed++) {
    const s = fresh(133, [joe], "easy", seed);
    assert.equal(s.locations.length, 9);
    assert.equal(new Set(s.locations.map((l) => card(l.code).name)).size, 9);
    assert.equal(s.locations.filter((l) => l.revealed).length, 1);
    assert.equal(s.encounterDeck.length, 23);
    assert.equal(s.encounterDeck.filter((c) => c === C(166)).length, 3);
    assert.ok(canReadReverse(s, C(133)));
    assert.ok(!canReadReverse(s, C(136)));
    assert.equal(s.player.location, C(151));
    assert.equal(s.bag.length, 1);
    assert.deepEqual(Object.values(s.underLocations!).sort(), [
      C(138),
      ...SUSPECTS,
    ]);
    for (const l of s.locations) {
      sites.add(l.code);
      const next = availableConnections(s, l.code);
      assert.ok(next.length);
      for (const dest of next)
        assert.ok(availableConnections(s, dest).includes(l.code));
    }
    for (const id of Object.values(s.underLocations!)) {
      assert.equal(canInspectCard(s, id), false);
      assert.ok(!JSON.stringify(gameSummary(s)).includes(id));
    }
    checkpoint(s);
  }
  assert.ok(
    sites.has(C(145)) &&
      sites.has(C(146)) &&
      sites.has(C(147)) &&
      sites.has(C(148)),
  );
});

test("suspect draw pays the group before revealing, remains hidden until then and cannot be undone", () => {
  let s = fresh(133, [joe, trish]);
  const site = Object.keys(s.underLocations!).find(
    (id) => s.underLocations![id] === C(139),
  )!;
  go(s, site);
  s.player.clues = 2;
  s.companions[0].clues = 1;
  assert.ok(canAct(s, "uncover"));
  s.companions[0].clues = 2;
  const old = s;
  s = checkpoint(begin(s, "uncover"));
  assert.equal(s.decision?.title, "Spend group clues");
  assert.equal(canInspectCard(s, C(139)), false);
  s = checkpoint(settle(s));
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.clues + s.companions[0].clues, 0);
  assert.equal(s.underLocations![site], undefined);
  assert.equal(s.enemies[0].code, C(139));
  assert.ok(isUndoBarrier(old, s, { type: "act", kind: "uncover" }));
  assert.ok(canInspectCard(s, C(139)));
  assert.ok(canAct(s, "uncover"));
});

test("six mixed leads and victories, including an actual Parley, conclude chapter II", () => {
  const s = fresh(133);
  s.underLocations = {};
  s.underAct = [C(139), C(140), C(142), C(143)];
  s.victory = [C(144)];
  const en = enemy(s, C(141));
  const done = checkpoint(begin(s, "parley", undefined, en.id));
  assert.equal(done.campaign.result, "smokeR1");
  assert.equal(done.status, "resolution");
  assert.equal(eliteProgress(done), 6);
  assert.ok(done.campaign.stirredUpTrouble);
  assert.equal(done.campaign.xp, 6);
  assert.equal(scenarioResolution(done)?.number, 1);
  assert.ok(canReadReverse(done, C(136)));
  assert.ok(done.underAct?.includes(C(141)));
});

test("stirred-up trouble deploys a different physical cultist on each starting tunnel", () => {
  for (const team of [[joe], [joe, daniela], [joe, daniela, trish]]) {
    const second = fresh(133, team);
    second.victory = [C(141)];
    const third = checkpoint(
      continueCampaign(end(second, "resigned"), {}, 913),
    );
    assert.equal(third.enemies.length, team.length);
    assert.equal(
      new Set(third.enemies.map((e) => e.location)).size,
      team.length,
    );
    assert.ok(third.enemies.every((e) => TUNNELS.includes(e.location)));
    const all = [...third.encounterDeck, ...third.enemies.map((e) => e.code)];
    assert.equal(all.length, 24);
    assert.equal(all.filter((c) => c === C(121)).length, 2);
    assert.equal(all.filter((c) => c === C(188)).length, 3);
    assert.equal(all.filter((c) => c === C(189)).length, 1);
    assert.equal(all.filter((c) => c === C(122)).length, 2);
    assert.equal(third.queue.length, 0);
  }
});

test("Mark of Elokoss takes two actions to remove, comes back from a deck and forces asset damage", () => {
  let s = fresh(133);
  const a = equip(s, C(18));
  s = doom(s, 10);
  assert.equal(s.agenda, 2);
  assert.equal(s.player.threats[0], C(137));
  s.player.actions = 1;
  assert.ok(canAct(s, "removeThreat", C(137)));
  s.player.actions = 2;
  s = begin(s, "removeThreat", undefined, C(137));
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.discard.at(-1)?.code, C(137));
  s.player.deck.unshift(s.player.discard.pop()!);
  s = resolve(s, { kind: "draw" });
  assert.ok(s.player.threats.includes(C(137)));
  s.encounterDeck = [C(159)];
  s = settle(reduceGame(s, { type: "endTurn" }));
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.assets.find((x) => x.id === a.id)?.damage, 1);
});

test("the Cistern opens the second act, puts Elokoss and Fire in play, then supports Fast extinguishing and clue replenishment", () => {
  let s = go(fresh(168), C(185));
  s.player.clues = 4;
  s = checkpoint(
    choose(checkpoint(begin(s, "move", undefined, C(174))), "pay"),
  );
  assert.equal(s.act, 2);
  assert.equal(actCode(s), C(173));
  assert.equal(s.player.location, C(174));
  assert.equal(s.player.clues, 1);
  assert.equal(s.encounterDeck.length, 30);
  assert.equal(s.encounterDeck.filter((c) => c === C(129)).length, 4);
  assert.equal(s.fireSetAside, 0);
  assert.equal(fireCopies(location(s)), 1);
  assert.equal(s.enemies[0].code, C(179));
  assert.ok(availableConnections(s).includes(C(175)));
  assert.equal(s.player.actions, 2);
  s = checkpoint(begin(s, "containFire"));
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.clues, 0);
  assert.equal(fireCopies(location(s)), 0);
  assert.deepEqual(s.encounterDiscard, [C(129)]);
  location(s).clues = 1;
  s = resolve(s, { kind: "discover", amount: 1, target: C(174) });
  assert.equal(location(s).clues, 2);
});

test("all tunnel backs connect to the Cistern, then only the three matching front symbols remain", () => {
  const s = fresh(168);
  assert.equal(
    new Set(s.locations.map((l) => mapPosition(s, l.code, false).join())).size,
    8,
  );
  assert.deepEqual(availableConnections(s).sort(), [...TUNNELS]);
  for (const id of TUNNELS) {
    assert.ok(availableConnections(s, id).includes(C(174)));
    go(s, id);
    assert.equal(
      availableConnections(s, id).includes(C(174)),
      ![C(184), C(186)].includes(id),
    );
    assert.equal(
      availableConnections(s, C(174)).includes(id),
      ![C(184), C(186)].includes(id),
    );
  }
});

test("Infested Pipes discards to the first enemy, Overgrown Tunnels costs one extra action", () => {
  let s = fresh(168);
  s.encounterDeck = [C(192), C(194), C(122), C(176)];
  s = checkpoint(begin(s, "move", undefined, C(183)));
  assert.deepEqual(s.encounterDiscard, [C(192), C(194)]);
  assert.equal(s.enemies[0].code, C(122));
  assert.equal(s.enemies[0].location, C(183));
  s = begin(fresh(168), "move", undefined, C(184));
  assert.equal(s.player.actions, 1);
  assert.ok(canAct(s, "resign"));
  s = begin(s, "move", undefined, C(182));
  s.player.actions = 1;
  assert.equal(begin(s, "resign").campaign.result, "resigned");
});

test("the three end-turn tunnels resolve horror, optional resources and a chosen discard", () => {
  for (const at of [185, 186, 187]) {
    let s = go(fresh(168, [joe, daniela]), C(at));
    const p = s.player;
    s = reduceGame(s, { type: "endTurn" });
    if (at !== 185)
      s = choose(checkpoint(s), at === 186 ? "gain" : p.hand[0].id);
    const after = party(s).find((m) => m.code === joe)!;
    assert.equal(after.horror, Number(at === 185));
    assert.equal(after.resources, 5 + Number(at === 186));
    assert.equal(after.hand.length, 5 - Number(at === 187));
  }
});

test("A Gathering spawns the Servant once, tests each investigator and preserves the damage when Elokoss flips", () => {
  let s = fresh(168, [joe, daniela]);
  s.bag = ["auto_fail"];
  s = checkpoint(doom(s, 6));
  assert.equal(s.enemies[0].code, C(180));
  assert.equal(s.enemies[0].location, C(174));
  assert.equal(s.test?.difficulty, 4);
  s = finish(reveal(s));
  s = finish(reveal(s));
  assert.ok(party(s).every((p) => p.horror === 1));
  s.act = 2;
  const queen = enemy(s, C(179), {
    location: C(174),
    engaged: false,
    damage: 4,
  });
  s = checkpoint(doom(s, 10));
  assert.equal(s.enemies.find((e) => e.id === queen.id)?.code, "12179b");
  assert.equal(s.enemies.find((e) => e.id === queen.id)?.damage, 4);
  assert.equal(agendaCode(s), C(171));
  assert.equal(actCode(s), C(171));
  assert.match(chapterObjective(s), /direct damage/);
  s = checkpoint(doom(s, 1));
  assert.ok(party(s).every((p) => p.damage === 1));
  assert.equal(s.doom, 0);
});

test("the ritual can complete before the Cistern is entered, replacing doom and killing the party on defeat", () => {
  let s = fresh(168);
  s.agenda = 2;
  s = doom(s, 10);
  assert.equal(s.enemies.filter((e) => e.code === "12179b").length, 1);
  assert.ok(s.locations.find((l) => l.code === C(174))?.revealed);
  s.player.damage = card(joe).health! - 1;
  s = checkpoint(doom(s, 1));
  assert.equal(s.campaign.result, "queenLost");
  assert.deepEqual(s.campaign.killed, [joe]);
});

test("a ready non-Elite cultist is sacrificed at the end of investigation, others remain", () => {
  let s = go(fresh(168), C(174));
  s.player.location = C(182);
  s.act = 2;
  const a = enemy(s, C(188), { location: C(174), engaged: false });
  const b = enemy(s, C(188), {
    location: C(174),
    engaged: false,
    exhausted: true,
  });
  const c = enemy(s, C(180), { location: C(174), engaged: false });
  s.encounterDeck = [C(191)];
  s = settle(reduceGame(s, { type: "endTurn" }));
  assert.ok(!s.enemies.some((en) => en.id === a.id));
  assert.ok([b, c].every((en) => s.enemies.some((left) => left.id === en.id)));
  assert.equal(s.doom, 2);
  assert.ok(s.encounterDiscard.includes(C(188)));
});

test("Stop the Rite pulls a cultist from engagement a single step and keeps its exhaustion", () => {
  let s = go(fresh(168), C(185));
  s.act = 2;
  enemy(s, C(188), { exhausted: true });
  s = resolve(s, { kind: "gatherCultists", actor: "scenario" });
  assert.equal(s.enemies[0].location, C(174));
  assert.ok(s.enemies[0].exhausted);
  assert.ok(!s.enemies[0].engaged);
});

test("the sluice test uses the selected skill, defeats all enemies and spares a resigned investigator", () => {
  let s = fresh(168, [joe, trish]);
  s = begin(s, "resign");
  assert.equal(s.player.code, trish);
  go(s, C(175));
  s.act = 2;
  s.bag = ["+1"];
  enemy(s, C(179), { location: C(174), engaged: false });
  enemy(s, C(121), { location: C(182), engaged: false });
  assert.ok(canAct(s, "sluice", undefined, "willpower"));
  s = begin(s, "sluice", "agility");
  assert.equal(s.test?.difficulty, 5);
  assert.equal(s.test?.skill, "agility");
  s = checkpoint(finish(reveal(s)));
  assert.deepEqual(s.campaign.killed, [trish]);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.campaign.result, "queenR3");
  assert.equal(scenarioResolution(s)?.number, 3);
  assert.equal(s.companions[0].status, "resigned");
});

test("Smoke skull, elder thing and targeted cultist use the printed modifiers and exact odds", () => {
  let s = fresh(133);
  s.underLocations = {};
  s.underAct = [C(140), C(141)];
  s.victory = [C(138)];
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  s.player.clues = 2;
  assert.equal(tokenModifier(s, "elder_thing", s.player), -2);
  const target = enemy(s, C(142));
  s.bag = ["cultist", "0"];
  s = begin(s, "fight", undefined, target.id);
  assert.equal(successChance(s, 3, 3), 0.5);
  s.bag = ["cultist", "cultist"];
  s = reveal(s);
  assert.equal(s.test?.tokens.length, 2);
  assert.equal(s.test?.modifier, -2);
  s.difficulty = "expert";
  assert.equal(tokenModifier(s, "skull", s.player), -5);
  assert.equal(tokenModifier(s, "elder_thing", s.player), -4);
});

test("Smoke tablet returns a clue instead of chaining, Queen Ritual Site tablet automatically fails on Hard", () => {
  let s = fresh(133);
  s.player.clues = 1;
  s.bag = ["tablet"];
  s = begin(s, "investigate");
  assert.equal(successChance(s, 4, 2), 0);
  s = finish(reveal(s));
  assert.equal(s.player.clues, 0);
  assert.equal(s.player.damage, 0);
  assert.equal(location(s).clues, 2);
  s = go(fresh(168, [joe], "hard"), C(174));
  s.bag = ["tablet"];
  s = begin(s, "investigate");
  s.test!.bonus = 30;
  assert.equal(successChance(s, 35, 4), 0);
  s = checkpoint(reveal(s));
  assert.equal(s.test?.success, false);
  assert.equal(s.test?.margin, -4);
});

test("Queen skull counts all copies of Fire and elder thing recovers the last discarded Fire even on a narrow failure", () => {
  let s = go(fresh(168), C(185));
  location(s).fire = true;
  location(s).extraFire = 1;
  assert.equal(tokenModifier(s, "skull", s.player), -2);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -4);
  s.difficulty = "standard";
  location(s).fire = false;
  delete location(s).extraFire;
  s.encounterDiscard = [C(129), C(130), C(129), C(122)];
  s.bag = ["elder_thing"];
  s = begin(s, "investigate");
  s.test!.difficulty = 2;
  s = finish(reveal(s));
  assert.equal(fireCopies(location(s)), 1);
  assert.deepEqual(s.encounterDiscard, [C(129), C(130), C(122)]);
});

test("invalid cross-chapter saves and unknown concealed identities are rejected", () => {
  const s = fresh(133);
  assert.equal(validSave({ ...s, scenarioId: C(168) }), false);
  assert.equal(validSave({ ...s, scenarioId: "99999" }), false);
  assert.equal(
    validSave({ ...s, underLocations: { [C(151)]: C(115) } }),
    false,
  );
  assert.equal(validSave({ ...s, underAct: [C(139)] }), false);
  assert.equal(
    validSave({
      ...s,
      locations: s.locations.map((l, i) =>
        i === 0 ? { ...l, code: C(113) } : l,
      ),
    }),
    false,
  );
  assert.deepEqual(members(checkpoint(s)), [joe]);
});
