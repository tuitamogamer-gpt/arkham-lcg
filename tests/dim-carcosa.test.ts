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
  canCommit,
  location,
  party,
  successChance,
  tokenModifier,
  testValue,
  availableConnections,
  totalDoom,
  enemyFight,
  enemyHealth,
  sanity,
  massive,
} from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { DIM as D, city, stories, isHastur } from "../src/game/carcosaShores";
import { dim } from "../src/game/dimCarcosa";
import { actCode } from "../src/game/scenario";
import type { GameState } from "../src/game/types";
type Version = 1 | 2 | 3;
function setup(version: Version = 1, codes = ["01003"]) {
  let s = createGame("standard", 51, codes, {}, { scenarioId: D.scenario });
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
  s.dim!.version = version;
  return s;
}
function reload(s: GameState) {
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  const r = decodeSave(json);
  assert.ok(r);
  return r;
}
function here(s: GameState, code: string) {
  const l = s.locations.find((l) => l.code === code)!;
  assert.ok(l, "Missing location " + code);
  s.player.location = code;
  return s;
}
const act = (s: GameState, kind: string, target?: string) =>
  begin(s, kind, undefined, target);
const confront = (s: GameState, code: string) =>
  resolve(s, { kind: "revelation", code });
const boss = (s: GameState) => s.enemies.find((en) => isHastur(en.code))!;
const hit = (s: GameState, n: number, code = "03325b") =>
  resolve(s, { kind: "enemyDamage", amount: n, code, id: boss(s).id });
function stranger(version: Version = 1, codes = ["01003"]) {
  const s = setup(version, codes);
  return settle(resolve(s, { kind: "discover", amount: 2 * codes.length }));
}
function final(version: Version = 2, codes = ["01003"]) {
  let s = stranger(version, codes);
  here(s, D.palace);
  if (version === 1) s = act(s, "dimStranger");
  else if (version === 2) {
    s.bag = ["+1"];
    s = finish(reveal(act(s, "curtainMask", s.enemies[0].id)));
  } else
    s = resolve(s, { kind: "enemyDamage", amount: 20, id: s.enemies[0].id });
  assert.equal(s.act, 3);
  s.player.actions = 3;
  s.bag = ["0"];
  return s;
}
function flip(s: GameState, code: string) {
  here(s, code);
  location(s).clues = 0;
  return act(s, "dimFlip", code);
}
test("The lost city has seven revealed sites with two clues per investigator at the shore and the Mask set aside", () => {
  const s = reload(setup(1, ["01003", "01004"]));
  assert.deepEqual(
    s.locations.map((l) => l.code),
    city.map((g) => g[0]),
  );
  assert.equal(location(s).clues, 4);
  assert.deepEqual(
    availableConnections(s).sort(),
    [D.plains[0], D.ruins[0], D.depths[0]].sort(),
  );
  assert.ok(s.locations.every((l) => l.active && l.revealed));
  assert.ok(party(s).every((p) => !p.deck.some((c) => c.code === D.mask)));
  assert.ok(s.player.removed?.some((c) => c.code === D.mask));
  assert.equal(s.act, 1);
});
test("The log sets the version of the search at the transition from Black Stars Rise", () => {
  for (const [doubt, conviction, version] of [
    [0, 0, 1],
    [1, 0, 2],
    [1, 2, 3],
  ]) {
    let previous = createGame(
      "standard",
      51,
      ["01003"],
      {},
      { scenarioId: "03274" },
    );
    while (previous.status === "mulligan")
      previous = step(previous, { type: "mulligan", ids: [] });
    previous.campaign.carcosa = { doubt, conviction };
    previous = resolve(previous, { kind: "finish", source: "riseR1" });
    const s = createGame(
      "standard",
      51,
      ["01003"],
      {},
      { scenarioId: D.scenario, previous },
    );
    assert.equal(s.dim?.version, version);
  }
});
test("At 2 clues per investigator act 1 spends the clues and spawns the stranger without a weakness owner", () => {
  let s = resolve(setup(), { kind: "discover", amount: 1 });
  assert.equal(s.act, 1);
  s = reload(resolve(s, { kind: "discover", amount: 1 }));
  assert.equal(s.player.clues, 0);
  assert.equal(actCode(s), D.search[0]);
  assert.equal(s.enemies[0]?.location, D.palace);
  assert.equal(s.enemies[0].owner, undefined);
  here(s, D.palace);
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, 3);
});
test("Version I requires the lead's three actions, ignores attempts to defeat the stranger and imposes -2 sanity permanently", () => {
  let s = stranger(1);
  const id = s.enemies[0].id;
  const before = sanity(s);
  assert.ok(canAct(s, "dimStranger"));
  s = resolve(s, { kind: "enemyDamage", amount: 50, id });
  assert.equal(s.act, 2);
  assert.equal(s.enemies[0].id, id);
  here(s, D.palace);
  s.player.actions = 2;
  assert.ok(canAct(s, "dimStranger"));
  s.player.actions = 3;
  s = reload(act(s, "dimStranger"));
  assert.equal(s.player.actions, 0);
  assert.equal(s.act, 3);
  assert.equal(boss(s).code, D.tattered);
  assert.equal(sanity(s), before - 2);
  const mask = s.player.assets.find((a) => a.code === D.pallid)!;
  s = resolve(s, { kind: "discardAsset", id: mask.id });
  assert.ok(s.player.assets.some((a) => a.code === D.pallid));
});
test("Version II makes damage ineffective and takes the King off the map after a successful special investigation", () => {
  let s = stranger(2);
  assert.equal(actCode(s), D.search[1]);
  s = resolve(s, { kind: "enemyDamage", amount: 50, id: s.enemies[0].id });
  assert.equal(s.act, 2);
  here(s, D.palace);
  s.bag = ["+1"];
  s = act(s, "curtainMask", s.enemies[0].id);
  assert.equal(s.test?.difficulty, 4);
  s = reload(finish(reveal(s)));
  assert.equal(actCode(s), D.king);
  assert.equal(boss(s).code, D.yellow);
  assert.ok(!s.locations.some((l) => l.code === boss(s).location));
  const bad = structuredClone(s);
  boss(bad).location = D.shore;
  assert.equal(validSave(bad), false);
  assert.equal(boss(hit(s, 2, "01022")).damage, 0);
  assert.equal(boss(hit(s, 2)).damage, 2);
});
test("Version III only advances on damage, and spawns Massive Hastur at the stranger's last location", () => {
  let s = stranger(3);
  const id = s.enemies[0].id;
  here(s, D.palace);
  s.bag = ["+1"];
  assert.match(canAct(s, "curtainMask", id) || "", /prevents/);
  assert.equal(s.act, 2);
  s.enemies[0].location = D.shore;
  s = reload(resolve(s, { kind: "enemyDamage", amount: 50, id }));
  assert.equal(s.act, 3);
  assert.equal(boss(s).code, D.lord);
  assert.ok(massive(boss(s)));
  assert.equal(boss(s).location, D.shore);
});
test("Horror exceeding sanity is allowed, even with St Hubert's Key. Damage still defeats with physical trauma", () => {
  let s = setup();
  equip(s, "03269");
  s = resolve(s, { kind: "damage", horror: 15 });
  assert.equal(s.player.horror, 15);
  assert.equal(s.status, "playing");
  assert.equal(s.player.assets.length, 1);
  s = resolve(s, { kind: "damage", damage: 12 });
  assert.equal(s.player.physicalTrauma, 1);
  assert.equal(s.player.mentalTrauma, 0);
  assert.equal(s.status, "resolution");
  assert.equal(s.campaign.result, "dimR4");
});
test("First agenda choice can be made by either investigator, cannot retry a failed skill, and supports success", () => {
  let s = setup(1, ["01003", "01004"]);
  s = resolve(s, { kind: "doom", amount: 7 });
  s = choose(s, "willpower-01003");
  assert.equal(s.test?.difficulty, 4);
  s = step(reveal(s), { type: "resolve" });
  assert.ok(!s.decision?.choices.some((c) => c.id.startsWith("willpower")));
  s = choose(s, "intellect-01003");
  s.bag = ["+1"];
  s = finish(reveal(s));
  assert.equal(s.agenda, 2);
  assert.equal(s.doom, 0);
});
test("The agenda horror option affects all investigators", () => {
  const s = choose(
    resolve(setup(1, ["01003", "01004"]), { kind: "doom", amount: 7 }),
    "horror",
  );
  assert.equal(s.agenda, 2);
  assert.ok(party(s).every((p) => p.horror === 2));
});
test("Damage triggers agenda thresholds, adds fight, restores the encounter deck and spawns the Beast", () => {
  let s = final();
  const fight = enemyFight(s, boss(s));
  s.encounterDiscard.push(D.curse);
  s.doom = 3;
  s = hit(s, 3);
  assert.ok(s.decision);
  s = choose(s, "doom");
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 1);
  assert.equal(enemyFight(s, boss(s)), fight + 1);
  s = hit(s, 2);
  assert.equal(s.agenda, 3);
  assert.equal(totalDoom(s), 0);
  assert.equal(enemyFight(s, boss(s)), fight + 2);
  assert.equal(s.enemies.find((e) => e.code === D.beast)?.location, D.palace);
  assert.equal(s.encounterDiscard.length, 0);
});
for (const version of [1, 2, 3] as const)
  test(
    "Hastur " +
      version +
      " survives lethal damage until an investigator learns the secret",
    () => {
      let s = final(version);
      here(s, D.palace);
      assert.ok(canAct(s, "dimFlip", D.palace));
      s = choose(hit(s, enemyHealth(s, boss(s))), "doom");
      assert.equal(s.agenda, 3);
      assert.equal(s.status, "playing");
      s = flip(s, D.palace);
      assert.equal(s.status, "resolution");
      assert.equal(s.campaign.result, "dimR" + version);
      assert.equal(s.campaign.carcosa?.secret, s.player.code);
    },
  );
test("A secret can be learned before the final blow and does not force premature victory", () => {
  let s = choose(hit(final(3), 5), "doom");
  s = reload(flip(s, D.palace));
  assert.equal(s.status, "playing");
  assert.equal(s.dim?.secret, s.player.code);
  assert.ok(canAct(s, "dimFlip", D.palace));
  s = hit(s, 4, "01032");
  assert.equal(s.campaign.result, "dimR3");
});
for (const [doubt, conviction, result] of [
  [0, 0, "dimR4"],
  [2, 1, "dimR5"],
] as const)
  test("Last agenda with doubt " + doubt + " ends in " + result, () => {
    let s = setup();
    s.agenda = 3;
    s.campaign.carcosa = { doubt, conviction };
    s = resolve(s, { kind: "doom", amount: 9 });
    assert.equal(s.status, "resolution");
    assert.equal(s.campaign.result, result);
  });
test("Shores of Hali is fast, clears everyone's clues, exhausts and damages Hastur once", () => {
  let s = final(2, ["01003", "01004"]);
  for (const p of party(s)) p.clues = 2;
  s = flip(s, D.shore);
  assert.ok(party(s).every((p) => !p.clues));
  assert.equal(boss(s).damage, 2);
  assert.equal(boss(s).exhausted, true);
  assert.equal(s.player.actions, 3);
  assert.ok(canAct(s, "dimFlip", D.shore));
  assert.ok(s.dim!.spent.includes(D.shore));
});
test("A location with clues cannot be flipped and no stories may be flipped before act 3", () => {
  const s = setup();
  location(s).clues = 0;
  assert.ok(canAct(s, "dimFlip", D.shore));
  const f = here(final(), D.palace);
  assert.ok(canAct(f, "dimFlip", D.palace));
});
test("Bleak Plains suppresses allies, heals everyone, damages an enemy and carries attachments into a second story", () => {
  let s = here(final(), D.plains[0]);
  s.player.horror = 4;
  assert.match(canPlay(s, give(s, "01018").id) || "", /Bleak Plains/);
  const minion = enemy(s, D.winged, { exhausted: true });
  location(s).fog = true;
  s = reload(flip(s, D.plains[0]));
  assert.equal(s.player.horror, 1);
  assert.ok(!s.enemies.some((en) => en.id === minion.id));
  assert.equal(s.player.location, D.plains[1]);
  assert.equal(location(s).clues, 1);
  assert.ok(location(s).fog);
  s = flip(s, D.plains[1]);
  assert.equal(boss(s).damage, 2);
});
test("Ruins of Carcosa costs damage at the last clue. All three stories resolve sequentially", () => {
  let s = here(final(), D.ruins[0]);
  s.player.horror = 8;
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.damage, 1);
  s = flip(s, D.ruins[0]);
  assert.equal(s.player.horror, 5);
  s = choose(flip(s, D.ruins[1]), "heal");
  assert.equal(s.player.horror, 0);
  s = flip(s, D.ruins[2]);
  assert.equal(boss(s).damage, 1);
});
test("A Moment's Rest may exhaust and disengage an enemy rather than heal", () => {
  let s = flip(final(), D.ruins[0]);
  const en = enemy(s, D.winged);
  s = choose(flip(s, D.ruins[1]), en.id);
  assert.ok(s.enemies.find((e) => e.id === en.id)?.exhausted);
  assert.equal(s.enemies.find((e) => e.id === en.id)?.engaged, false);
});
test("Dim Streets costs an action on the last clue. Its three tests heal, exhaust and damage", () => {
  let s = here(final(), D.streets[0]);
  s.player.horror = 4;
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.actions, 2);
  s = flip(s, D.streets[0]);
  assert.equal(s.test?.skill, "willpower");
  s = finish(reveal(s));
  assert.equal(s.player.horror, 3);
  s = flip(s, D.streets[1]);
  assert.equal(s.test?.skill, "combat");
  s = finish(reveal(s));
  assert.ok(boss(s).exhausted);
  s = flip(s, D.streets[2]);
  assert.equal(s.test?.skill, "intellect");
  s.bag = ["-2"];
  s = finish(reveal(s));
  assert.equal(s.player.horror, 5);
  assert.equal(boss(s).damage, 1);
});
test("Depths blocks fast cards but permits fast abilities. Stories heal and exhaust", () => {
  let s = here(final(), D.depths[0]);
  s.player.horror = 8;
  assert.ok(canPlay(s, give(s, "01050").id));
  s = flip(s, D.depths[0]);
  assert.equal(s.player.horror, 3);
  s = flip(s, D.depths[1]);
  assert.equal(boss(s).damage, 1);
  assert.equal(boss(s).exhausted, true);
});
test("Dark Spires can be revisited after declining the first time", () => {
  let s = choose(flip(final(), D.spires), "wait");
  assert.equal(canAct(s, "dimFlip", D.spires), null);
  s = choose(flip(s, D.spires), "push");
  assert.equal(s.player.horror, 2);
  assert.equal(boss(s).damage, 2);
  assert.ok(canAct(s, "dimFlip", D.spires));
});
test("The off-map King attacks each investigator independently at the start of the enemy phase", () => {
  let s = final(2, ["01003", "01004"]);
  s.player.horror = sanity(s) - 1;
  s = settle(resolve(s, { kind: "enemyPhase", actor: "scenario" }));
  const p = party(s);
  assert.equal(p[0].horror, 7);
  assert.equal(p[0].damage, 1);
  assert.equal(p[1].horror, 2);
});
test("A willpower test at Hastur's current fight value can suppress off-map attacks", () => {
  let s = final(2, ["01003", "01004"]);
  s.player.actions = 2;
  const id = give(s, "01089").id;
  s = act(s, "dimExhaust");
  assert.equal(s.test?.difficulty, 4);
  s = step(s, { type: "commit", id });
  s = finish(reveal(s));
  assert.ok(boss(s).exhausted);
  s = settle(resolve(s, { kind: "enemyPhase", actor: "scenario" }));
  assert.ok(party(s).every((p) => p.horror === 0));
});
test("Tattered King targets the most remaining sanity", () => {
  const s = stranger(1, ["01003", "01004"]);
  for (const p of party(s)) p.location = D.palace;
  const result = act(s, "dimStranger");
  assert.equal(boss(result).engagedWith, "01004");
});
for (const token of ["elder_sign", "+1", "0", "-1"])
  test(
    "At no remaining sanity " + token + " fails against the Lord of Carcosa",
    () => {
      let s = final(3);
      s.player.horror = sanity(s);
      s.bag = [token];
      s = act(s, "evade", boss(s).id);
      assert.ok(s.test);
      assert.equal(successChance(s, testValue(s), s.test!.difficulty), 0);
      s = reveal(s);
      assert.deepEqual(s.test!.tokens, ["auto_fail"]);
      assert.equal(s.test?.success, false);
    },
  );
test("Creature out of Demhe attacks when a connecting location flips and Winged One moves toward it", () => {
  let s = confront(confront(final(), D.creature), D.winged);
  assert.equal(
    s.enemies.find((en) => en.code === D.creature)?.location,
    D.depths[0],
  );
  assert.equal(
    s.enemies.find((en) => en.code === D.winged)?.location,
    D.plains[0],
  );
  s = flip(s, D.shore);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
  assert.equal(s.enemies.find((en) => en.code === D.winged)?.location, D.shore);
});
for (const [horror, difficulty, damage] of [
  [0, 3, 2],
  [6, 5, 2],
  [12, 5, 2],
  [13, 5, 4],
])
  test("Dismal Curse while carrying " + horror + " horror", () => {
    let s = setup();
    s.player.horror = horror;
    s.bag = ["auto_fail"];
    s = confront(s, D.curse);
    assert.equal(s.test?.difficulty, difficulty);
    s = finish(reveal(s));
    assert.equal(s.player.damage, damage);
  });
test("Realm of Madness discards cards from both zones using their printed costs", () => {
  let s = setup();
  s.player.horror = 6;
  equip(s, "01018");
  const id = give(s, "01016").id;
  s = settle(choose(confront(s, D.realm), id));
  assert.equal(s.player.assets.length, 0);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.horror, 6);
});
test("Realm of Madness gives 2 horror if no cards are discarded", () => {
  const s = confront(setup(), D.realm);
  assert.equal(s.player.horror, 2);
});
test("The Final Act surges and advances the agenda at zero remaining sanity", () => {
  let s = setup();
  s.player.horror = sanity(s);
  s.doom = 5;
  s.encounterDeck = [D.winged];
  s = confront(s, D.final);
  s = choose(s, "doom");
  assert.equal(s.agenda, 2);
  assert.equal(s.doom, 1);
  assert.equal(s.enemies[0].code, D.winged);
});
for (const code of [D.traitor, D.torture, D.murder])
  test(
    code + " kills only past twice sanity and records the investigator",
    () => {
      let s = setup();
      s.player.horror = 2 * sanity(s);
      s = confront(s, code);
      assert.equal(s.status, "playing");
      assert.equal(s.player.hand[0].code, code);
      s = settle(resolve(s, { kind: "damage", horror: 1 }));
      assert.equal(s.status, "resolution");
      assert.ok(s.campaign.killed?.includes(s.player.code));
    },
  );
test("Traitorous can be committed without icons and forces a failed test without entering the player discard pile", () => {
  let s = confront(setup(), D.traitor);
  const id = s.player.hand[0].id;
  s = act(s, "investigate");
  assert.ok(canCommit(s, id));
  s = reload(step(s, { type: "commit", id }));
  assert.equal(successChance(s, testValue(s), s.test!.difficulty), 0);
  s = reveal(s);
  assert.equal(s.test?.success, false);
  s = finish(s);
  assert.ok(s.encounterDiscard.includes(D.traitor));
  assert.equal(s.player.discard.length, 0);
});
test("Torturous costs 5 resources, Murderous deals 2 damage to an investigator at your location", () => {
  let s = confront(confront(setup(1, ["01003", "01004"]), D.torture), D.murder);
  s = act(s, "dimTorture");
  assert.equal(s.player.resources, 5);
  assert.ok(s.encounterDiscard.includes(D.torture));
  s = act(s, "dimMurder", "01004");
  assert.equal(party(s)[1].damage, 2);
  assert.ok(s.encounterDiscard.includes(D.murder));
});
test("Skull follows sanity on standard and horror on hard. Tablet adds a clue only with Hastur in play", () => {
  let s = final();
  assert.equal(tokenModifier(s, "skull", s.player), -2);
  s.player.horror = 8;
  assert.equal(tokenModifier(s, "skull", s.player), -4);
  s.difficulty = "hard";
  assert.equal(tokenModifier(s, "skull", s.player), -8);
  assert.equal(tokenModifier(s, "tablet", s.player), -5);
  s.bag = ["tablet"];
  s = finish(reveal(act(s, "investigate")));
  assert.equal(location(s).clues, 4);
});
test("Cultist chains and inflicts horror on failure while Elder Thing costs an action against a Monster", () => {
  let s = setup();
  s.bag = ["cultist", "auto_fail"];
  s = act(s, "investigate");
  s.seed = 1;
  s = finish(reveal(s));
  assert.equal(s.player.horror, 1);
  const en = enemy(s, D.winged);
  s.bag = ["elder_thing"];
  s = finish(reveal(act(s, "evade", en.id)));
  assert.equal(s.player.actions, 0);
});
test("The card browser reveals only the selected search and stories actually resolved", () => {
  let s = stranger(2);
  assert.ok(canInspectCard(s, D.search[1]));
  assert.ok(!canInspectCard(s, D.search[0]));
  assert.ok(!canReadReverse(s, D.search[1]));
  s = final(2);
  assert.ok(canReadReverse(s, D.search[1]));
  assert.ok(!canInspectCard(s, stories[D.plains[0]]));
  s = flip(s, D.plains[0]);
  assert.ok(canInspectCard(s, stories[D.plains[0]]));
  assert.ok(!canInspectCard(s, stories[D.plains[1]]));
});
test("The Pallid Mask cannot be returned to hand", () => {
  let s = final(1);
  const mark = s.player.assets.find((a) => a.code === D.pallid)!;
  s = resolve(s, { kind: "returnAsset", id: mark.id });
  assert.ok(s.player.assets.some((a) => a.id === mark.id));
  assert.ok(!s.player.hand.some((c) => c.id === mark.id));
});
test("Expert cultist draws another token and inflicts two horror on failure", () => {
  let s = setup();
  s.difficulty = "expert";
  s.bag = ["cultist", "auto_fail"];
  s = act(s, "investigate");
  s.seed = 1;
  s = reveal(s);
  assert.deepEqual(s.test?.tokens, ["cultist", "auto_fail"]);
  s = finish(s);
  assert.equal(s.player.horror, 2);
});
test("The search bars pure clue events and suppresses their reaction costs", () => {
  const s = here(stranger(2), D.palace);
  const hunch = give(s, "12038");
  assert.match(canPlay(s, hunch.id) || "", /cannot discover clues/);
  give(s, "12022");
  give(s, "60124");
  assert.equal(resolve(s, { kind: "lessonLearned" }).decision, null);
  assert.equal(
    resolve(s, { kind: "discoverEvent", code: "60124" }).decision,
    null,
  );
});
