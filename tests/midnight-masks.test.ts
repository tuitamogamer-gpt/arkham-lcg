import assert from "node:assert/strict";
import { test } from "node:test";
import {
  availableConnections,
  canAct,
  canPlay,
  continueCampaign,
  enemyHealth,
  groupClues,
  party,
  playCost,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { card, code as C } from "../src/game/data";
import {
  MASK as M,
  MASKS_CULTISTS,
  MASKS_UNIQUE,
  masksHunterLocked,
  MIDNIGHT_MASKS,
} from "../src/game/midnightMasks";
import { validSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
import { createGame, reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  finish,
  give,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";

const starting = (seed = 1, players = [C(4)]) => {
  let s = createGame("standard", seed, players, {}, { scenarioId: M.scenario });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  return s;
};
const fixture = (seed = 1, players = [C(4)]) => {
  const s = starting(seed, players);
  for (const p of party(s)) {
    p.hand = [];
    p.resources = 10;
    p.assets = [];
    p.damage = 0;
    p.horror = 0;
    p.deck = Array.from({ length: 10 }, (_, i) => ({
      code: C(89),
      id: "card-" + p.code + "-" + i,
    }));
  }
  s.enemies = [];
  s.bag = ["0"];
  return s;
};
const room = (s: GameState, code = s.player.location) =>
  s.locations.find((l) => l.code === code)!;
const activate = (s: GameState) =>
  begin(s, "masksLocation", undefined, s.player.location);
const expose = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const relocated = (s: GameState, code: string) => {
  s.player.location = code;
  room(s).revealed = true;
  return s;
};
const named = (s: GameState, code: string) => {
  s.cultistDeck = s.cultistDeck?.filter((c) => c !== code);
  return enemy(s, code);
};
const mobile = (s: GameState, code: string, location: string) =>
  enemy(s, code, { location, engaged: false, engagedWith: undefined });

test("Masks seeds select one card per district, one Acolyte per seat, five separate Cultists and a connected map", () => {
  const variants = new Set<string>();
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = starting(seed, [C(4), C(1), C(7)]);
    assert.equal(s.locations.length, 9);
    assert.equal(new Set(s.locations.map((l) => card(l.code).name)).size, 9);
    assert.equal(room(s).code, M.house);
    assert.equal(room(s).clues, 3);
    assert.equal(s.locations.filter((l) => l.revealed).length, 1);
    assert.ok(party(s).every((p) => p.location === M.house));
    assert.equal(s.enemies.length, 3);
    assert.ok(s.enemies.every((en) => en.doom === 1 && en.code === "01169"));
    assert.equal(totalDoom(s), 3);
    assert.equal(
      s.encounterDeck.length,
      MIDNIGHT_MASKS.encounterDeck.length - 3,
    );
    assert.deepEqual(s.cultistDeck?.slice().sort(), MASKS_CULTISTS);
    assert.ok(!s.bag.includes("elder_thing") && s.bag.includes("cultist"));
    const seen = new Set([M.house]);
    for (const at of seen) {
      for (const target of availableConnections(s, at)) {
        assert.ok(availableConnections(s, target).includes(at));
        seen.add(target);
      }
    }
    assert.equal(seen.size, 9);
    assert.equal(validSave(s), true);
    s.locations.forEach((l) => variants.add(l.code));
  }
  assert.equal(variants.size, 11);
});
test("Masks rejects duplicate, absent and conflicting records while preserving the initial seed", () => {
  const s = starting();
  assert.deepEqual(s.cultistDeck, starting().cultistDeck);
  assert.equal(validSave({ ...s, cultistDeck: [M.ruth, M.ruth] }), false);
  assert.equal(validSave({ ...s, cultistDeck: [M.hunter] }), false);
  assert.equal(validSave({ ...s, victory: [M.drew] }), false);
  const t = structuredClone(s);
  room(t, M.river).code = t.locations.some((l) => l.code === M.southDraw)
    ? M.southAlly
    : M.southDraw;
  assert.equal(validSave(t), false);
  assert.equal(
    validSave({ ...s, campaign: { ...s.campaign, houseBurned: true } }),
    false,
  );
  assert.equal(
    validSave({
      ...s,
      campaign: {
        ...s.campaign,
        cultistsCaught: [M.ruth],
        cultistsEscaped: [M.ruth],
      },
    }),
    false,
  );
});
for (const burned of [true, false])
  test(
    "Gathering continuation carries a living Ghoul Priest and the fate of Your House (" +
      burned +
      ")",
    () => {
      const a = createGame("standard", 41, [C(4)], {}, { scenarioId: "01104" });
      a.status = "resolution";
      a.campaign.houseBurned = burned;
      a.campaign.ghoulPriestAlive = true;
      let s = continueCampaign(a, {}, 51);
      s = reduceGame(s, { type: "continueIntroduction", page: "scenario" });
      s = reduceGame(s, { type: "mulligan", ids: [] });
      assert.equal(s.scenarioId, M.scenario);
      assert.equal(s.locations.length, burned ? 8 : 9);
      assert.equal(s.player.location, burned ? M.river : M.house);
      assert.ok(s.encounterDeck.includes("01116"));
      assert.ok(validSave(s));
      relocated(s, M.east);
      s = expose(s, "01116");
      assert.equal(
        s.enemies.find((e) => e.code === "01116")?.location,
        burned ? M.east : M.house,
      );
    },
  );
test("Your House is limited per turn and unavailable elsewhere", () => {
  let s = fixture();
  assert.ok(canAct(s, "masksLocation", M.north));
  s = activate(s);
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.actions, 2);
  assert.match(canAct(s, "masksLocation", M.house)!, /turn/);
  s.encounterDeck = [M.shadow];
  s = settle(resolve(s, { kind: "newRound" }));
  assert.equal(canAct(s, "masksLocation", M.house), null);
});
for (const [at, seed] of [
  [M.southDraw, 1],
  [M.downtownGain, 1],
  [M.downtownHeal, 2],
  [M.hospital, 3],
] as const) {
  test("One use per investigator at " + card(at).name + " (" + at + ")", () => {
    let s = relocated(fixture(seed), at);
    s.player.damage = 4;
    s.player.horror = 4;
    s = activate(s);
    assert.equal(s.player.hand.length, at === M.southDraw ? 3 : 0);
    assert.equal(s.player.resources, at === M.downtownGain ? 13 : 10);
    assert.equal(s.player.damage, at === M.hospital ? 1 : 4);
    assert.equal(s.player.horror, at === M.downtownHeal ? 1 : 4);
    assert.match(canAct(s, "masksLocation", at)!, /game/);
  });
}
test("Southside finds an Ally asset at any depth and exhausts its once per game search", () => {
  let s = relocated(fixture(3), M.southAlly);
  s.player.deck[9].code = C(16);
  s = activate(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.label),
    [card(C(16)).name],
  );
  s = settle(s);
  assert.equal(s.player.hand[0].code, C(16));
  assert.equal(s.player.deck.length, 9);
  assert.ok(canAct(s, "masksLocation", M.southAlly));
});
test("University searches only six, including Spell events, and Dead Ends cancels a repeated search", () => {
  let s = relocated(fixture(), M.university);
  s.player.deck[0].code = "01031";
  s.player.deck[5].code = C(65);
  s.player.deck[6].code = C(62);
  const id = s.player.deck[5].id;
  s = activate(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.label),
    ["Old Book of Lore", "Ward of Protection"],
  );
  s = choose(s, id);
  assert.equal(s.player.hand[0].code, C(65));
  assert.equal(s.player.deck.length, 9);
  assert.equal(canAct(s, "masksLocation", M.university), null);
  s.player.deck[1].code = C(6);
  s = activate(s);
  assert.ok(s.player.hand.some((c) => c.code === C(6)));
  assert.equal(s.player.hand.length, 2);
});
test("University and Graveyard get two clues per investigator when revealed", () => {
  let s = relocated(fixture(3, [C(4), C(1)]), M.river);
  s = begin(s, "move", undefined, M.university);
  assert.equal(room(s).clues, 4);
  s = begin(s, "move", undefined, M.river);
  s = begin(s, "move", undefined, M.graveyard);
  assert.equal(room(s).clues, 4);
  assert.equal(s.test?.source, M.graveyard);
});
test("Easttown reduces played Ally costs by 2 including to zero and leaves unrelated cards unchanged", () => {
  let s = relocated(fixture(), M.east);
  assert.equal(playCost(C(32), s), 0);
  assert.equal(playCost(C(34), s), card(C(34)).cost);
  s.player.resources = 1;
  const ally = give(s, C(16));
  assert.equal(canPlay(s, ally.id), null);
  s = reduceGame(s, { type: "play", id: ally.id });
  assert.equal(s.player.resources, 0);
  assert.ok(s.player.assets.some((a) => a.code === C(16)));
  assert.equal(playCost(C(16), relocated(s, M.house)), 3);
});
test("Graveyard failure gives a choice between two horror and moving to Rivertown, with no second action", () => {
  let s = relocated(fixture(), M.river);
  s.bag = ["auto_fail"];
  s = begin(s, "move", undefined, M.graveyard);
  assert.equal(s.test?.difficulty, 3);
  assert.equal(s.test?.skill, "willpower");
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Graveyard");
  const flee = choose(s, "river");
  assert.equal(flee.player.location, M.river);
  assert.equal(flee.player.actions, 2);
  assert.equal(flee.player.horror, 0);
  const endure = settle(choose(s, "horror"));
  assert.equal(endure.player.location, M.graveyard);
  assert.equal(endure.player.horror, 2);
});
test("Northside costs 5, gains clues from the pool and has a group limit", () => {
  let s = relocated(fixture(1, [C(4), C(1)]), M.north);
  s.player.resources = 4;
  assert.ok(canAct(s, "masksLocation", M.north));
  s.player.resources = 5;
  s = activate(s);
  assert.equal(s.player.clues, 2);
  assert.equal(s.player.resources, 0);
  assert.equal(room(s).clues, 0);
  s.companions[0].location = M.north;
  const t = reduceGame(s, { type: "switchInvestigator", code: C(1) });
  assert.match(canAct(t, "masksLocation", M.north)!, /group/);
});
for (const [id, site] of [
  [M.drew, M.downtownGain],
  [M.herman, M.graveyard],
  [M.victoria, M.north],
  [M.peter, M.university],
  [M.ruth, M.hospital],
]) {
  test(
    "Act draw pays two clues and spawns " +
      card(id).name +
      " in " +
      card(site).name,
    () => {
      let s = fixture();
      s.cultistDeck = [id];
      assert.match(canAct(s, "masksDraw")!, /2/);
      s.player.clues = 2;
      s = begin(s, "masksDraw");
      assert.equal(s.player.actions, 2);
      assert.equal(s.player.clues, 0);
      assert.equal(s.enemies.find((e) => e.code === id)?.location, site);
      assert.deepEqual(s.cultistDeck, []);
      assert.match(canAct(s, "masksDraw")!, /empty/);
    },
  );
}
test("Act draw lets the group split contributions before any attack of opportunity", () => {
  let s = fixture(1, [C(4), C(7)]);
  s.player.clues = 2;
  s.companions[0].clues = 3;
  s.cultistDeck = [M.ruth, M.drew];
  enemy(s, "01169");
  s = begin(s, "masksDraw");
  assert.equal(s.decision?.title, "Spend group clues");
  assert.equal(s.player.damage, 0);
  s = choose(choose(s, C(4)), C(4));
  s = settle(s);
  assert.equal(groupClues(s), 1);
  assert.equal(s.player.damage, 1);
  assert.deepEqual(s.cultistDeck, [M.drew]);
});
test("Herman Collins requires and discards four chosen non-weakness cards without attacks", () => {
  let s = fixture();
  const en = named(s, M.herman);
  give(s, C(6));
  for (let n = 0; n < 3; n++) give(s, C(89));
  assert.ok(canAct(s, "parley", en.id));
  give(s, C(16));
  s = begin(s, "parley", undefined, en.id);
  assert.equal(s.decision?.choices.length, 4);
  for (let n = 4; n > 0; n--) {
    assert.equal(s.victory.includes(M.herman), false);
    assert.equal(s.decision?.choices.length, n);
    s = choose(s, s.decision!.choices[0].id);
  }
  assert.equal(s.victory.includes(M.herman), true);
  assert.equal(s.player.hand[0].code, C(6));
  assert.equal(s.player.discard.length, 4);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.actions, 2);
});
test("Peter Warren needs two personal clues, Victoria Devereux five resources", () => {
  let s = fixture(2, [C(4), C(7)]);
  const peter = named(s, M.peter);
  const victoria = named(s, M.victoria);
  s.companions[0].clues = 4;
  s.player.clues = 1;
  s.player.resources = 4;
  assert.ok(canAct(s, "parley", peter.id));
  assert.ok(canAct(s, "parley", victoria.id));
  s.player.resources = 5;
  s.player.clues = 3;
  s = begin(s, "parley", undefined, peter.id);
  assert.equal(s.player.clues, 1);
  assert.equal(s.companions[0].clues, 4);
  s = begin(s, "parley", undefined, victoria.id);
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 1);
  assert.deepEqual(s.victory, [M.peter, M.victoria]);
  assert.equal(s.enemies.length, 0);
});
test("Ruth Turner enters the victory display after both automatic and tested evasion", () => {
  const s = fixture();
  const ruth = named(s, M.ruth);
  const auto = resolve(s, { kind: "testEvade", id: ruth.id });
  assert.deepEqual(auto.victory, [M.ruth]);
  s.bag = ["+4"];
  const t = finish(reveal(begin(s, "evade", undefined, ruth.id)));
  assert.deepEqual(t.victory, [M.ruth]);
  assert.equal(t.enemies.length, 0);
});
test("Drew heals one damage whenever he attacks", () => {
  let s = fixture();
  const drew = named(s, M.drew);
  drew.damage = 2;
  s = settle(
    resolve(s, { kind: "attack", id: drew.id, source: "opportunity" }),
  );
  assert.equal(s.player.damage, 2);
  assert.equal(s.enemies[0].damage, 1);
});
test("Agenda one clears doom and places the Masked Hunter on the most clues, scaling its health", () => {
  let s = fixture(1, [C(4), C(1)]);
  s.doom = 4;
  mobile(s, "01169", M.university).doom = 1;
  s.player.clues = 1;
  s.companions[0].clues = 2;
  s.companions[0].location = M.river;
  s = resolve(s, { kind: "doom" });
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
  const hunter = s.enemies.find((e) => e.code === M.hunter)!;
  assert.equal(hunter.location, M.river);
  assert.equal(hunter.engagedWith, C(1));
  assert.equal(enemyHealth(s, hunter), 8);
});
test("Tied prey permits a choice and only the engaged investigator is barred from discovery and spending", () => {
  let s = fixture(1, [C(4), C(1)]);
  s.player.clues = 2;
  s.companions[0].clues = 2;
  s = resolve(s, { kind: "doom", amount: 6 });
  assert.deepEqual(
    s.decision?.choices.map((q) => q.id),
    [C(4), C(1)],
  );
  s = choose(s, C(4));
  assert.equal(masksHunterLocked(s), true);
  assert.equal(groupClues(s), 2);
  assert.ok(canAct(s, "masksDraw"));
  const peter = named(s, M.peter);
  assert.ok(canAct(s, "parley", peter.id));
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 2);
  assert.equal(room(s).clues, 2);
  const hunter = s.enemies.find((e) => e.code === M.hunter)!;
  s = resolve(s, { kind: "testEvade", id: hunter.id });
  assert.equal(groupClues(s), 4);
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 3);
});
test("Hunting Shadow is Peril, and cannot spend a clue locked by the Masked Hunter", () => {
  const s = fixture();
  s.player.clues = 2;
  const t = expose(s, M.shadow);
  assert.equal(t.peril, s.player.code);
  const pay = choose(t, "clue");
  assert.equal(pay.player.clues, 1);
  assert.equal(pay.peril, undefined);
  assert.ok(pay.encounterDiscard.includes(M.shadow));
  enemy(s, M.hunter);
  const trapped = expose(s, M.shadow);
  assert.deepEqual(
    trapped.decision?.choices.map((q) => q.id),
    ["damage"],
  );
  assert.equal(settle(trapped).player.damage, 2);
});
test("False Lead surges without clues or drops clues up to the margin of failure", () => {
  const s = fixture();
  s.encounterDeck = [M.shadow];
  const surge = expose(s, M.lead);
  assert.equal(surge.decision?.title, "Hunting Shadow");
  s.player.clues = 4;
  s.bag = ["-2"];
  const lead = expose(s, M.lead);
  assert.equal(lead.test?.difficulty, 4);
  assert.equal(lead.test?.skill, "intellect");
  const failed = finish(reveal(lead));
  assert.equal(failed.player.clues, 2);
  assert.equal(room(failed).clues, 3);
  s.player.clues = 1;
  s.bag = ["auto_fail"];
  const limited = finish(reveal(expose(s, M.lead)));
  assert.equal(limited.player.clues, 0);
  assert.equal(room(limited).clues, 2);
});
test("Skull counts the most doom on a Cultist or all doom in play on hard", () => {
  const s = fixture();
  s.doom = 2;
  assert.equal(tokenModifier(s, "skull", s.player), 0);
  mobile(s, "01169", M.river).doom = 2;
  mobile(s, "01170", M.east).doom = 3;
  mobile(s, "01172", M.hospital).doom = 4;
  assert.equal(tokenModifier(s, "skull", s.player), -3);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -11);
});
test("Cultist token chooses a nearest Cultist, adds to each on expert and chains only when none remain", () => {
  let s = fixture();
  const a = mobile(s, "01169", M.river);
  const b = mobile(s, "01170", M.southDraw);
  mobile(s, "01169", M.east);
  s.bag = ["cultist"];
  const t = reveal(begin(s, "investigate"));
  assert.deepEqual(
    t.decision?.choices.map((c) => c.id),
    [a.id, b.id],
  );
  const selected = choose(t, b.id);
  assert.equal(selected.enemies[1].doom, 1);
  assert.equal(totalDoom(selected), 1);
  s.difficulty = "expert";
  const all = reveal(begin(s, "investigate"));
  assert.equal(totalDoom(all), 3);
  s.enemies = [];
  s.bag = ["cultist", "0"];
  s.seed = 1;
  const again = reveal(begin(s, "investigate"));
  assert.deepEqual(again.test?.tokens, ["cultist", "0"]);
});
for (const difficulty of ["easy", "hard"] as const)
  test(
    "Failed tablet in Masks (" +
      difficulty +
      ") drops the correct number of clues",
    () => {
      let s = fixture();
      s.difficulty = difficulty;
      s.bag = ["tablet"];
      s.player.clues = 3;
      s = finish(reveal(begin(s, "investigate")));
      assert.equal(s.player.clues, difficulty === "easy" ? 2 : 0);
      assert.equal(room(s).clues, difficulty === "easy" ? 2 : 4);
    },
  );
test("Six Cultists end the scenario even if the last is caught by parley", () => {
  let s = fixture();
  s.cultistDeck = [];
  s.victory = MASKS_UNIQUE.filter((c) => c !== M.peter);
  const en = named(s, M.peter);
  s.player.clues = 2;
  s = begin(s, "parley", undefined, en.id);
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "masksR1");
  assert.deepEqual(s.campaign.cultistsCaught, MASKS_UNIQUE);
  assert.deepEqual(s.campaign.cultistsEscaped, []);
  assert.equal(s.campaign.pastMidnight, false);
  assert.equal(s.player.xp, 7);
});
test("Defeating the Masked Hunter as the sixth Cultist ends the scenario and applies XP penalties", () => {
  let s = fixture();
  s.cultistDeck = [];
  s.victory = [...MASKS_CULTISTS];
  give(s, C(6));
  const en = enemy(s, M.hunter);
  s = settle(resolve(s, { kind: "enemyDamage", id: en.id, amount: 6 }));
  assert.equal(s.campaign.result, "masksR1");
  assert.equal(s.player.xp, 5);
});
test("Final doom records captured and escaped Cultists for the campaign and a past-midnight flag", () => {
  let s = fixture();
  s.agenda = 2;
  s.campaign.ghoulPriestAlive = true;
  s.victory = [M.victoria, "01116"];
  s.cultistDeck = MASKS_CULTISTS.filter((c) => c !== M.victoria);
  s = resolve(s, { kind: "doom", amount: 8 });
  assert.equal(s.campaign.result, "masksR2");
  assert.equal(s.campaign.pastMidnight, true);
  assert.equal(s.campaign.ghoulPriestAlive, false);
  assert.deepEqual(s.campaign.cultistsCaught, [M.victoria]);
  assert.deepEqual(
    s.campaign.cultistsEscaped,
    MASKS_UNIQUE.filter((c) => c !== M.victoria),
  );
});
for (const agenda of [1, 2])
  test("Investigators may resign safely during agenda " + agenda, () => {
    let s = starting();
    s.agenda = agenda;
    assert.equal(canAct(s, "resign"), null);
    s = begin(s, "resign");
    assert.equal(s.player.status, "resigned");
    assert.equal(s.campaign.result, "masksNone");
    assert.deepEqual(s.campaign.cultistsEscaped, MASKS_UNIQUE);
    assert.equal(s.campaign.pastMidnight, false);
    assert.equal(validSave(s), true);
  });
