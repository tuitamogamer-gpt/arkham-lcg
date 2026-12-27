import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame as step } from "./helpers";
import {
  act,
  choose,
  copy,
  DAISY,
  doom,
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
  canAct,
  canCommit,
  canPlay,
  enemyEvade,
  enemyHealth,
  location,
  massive,
  movementBlocked,
  party,
  stats,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { linkedOnBoard } from "../src/game/scenario";
import { ALTAR as A, ALTAR_PAIRS } from "../src/game/altarBoard";
import { decodeSave } from "../src/game/storage";
import type { Difficulty, GameState } from "../src/game/types";

const village = (team = [DAISY], difficulty: Difficulty = "easy") =>
  ready(A.scenario, team, difficulty);
const hidden = (s: GameState, c: string) =>
  Object.entries(s.altar!.under).find(([, code]) => code === c)![0];
function swap(s: GameState, code: string) {
  const pair = ALTAR_PAIRS.find((pair) => pair.includes(code))!;
  const l = s.locations.find((l) => pair.includes(l.code))!;
  const under = s.altar!.under;
  if (l.code !== code) {
    under[code] = under[l.code];
    delete under[l.code];
    l.code = code;
  }
  return s;
}
function visit(s: GameState, code: string, clues = 1) {
  swap(s, code);
  s.player.location = code;
  Object.assign(location(s), { clues, revealed: true });
  return s;
}
function search(s: GameState, c: string) {
  visit(s, hidden(s, c), 0);
  return act(s, "altarDraw");
}
function chamber(s = village()) {
  s = search(search(s, A.key), A.chamber);
  s = act(s, "altarKey");
  return act(s, "move", A.chamber);
}
test("Altar setup selects one of each pair, conceals four encounters and two keys, and leaves the chamber off the map", () => {
  const s = village();
  assert.equal(s.locations.length, 8);
  assert.equal(s.locations.filter((l) => l.active).length, 7);
  assert.ok(
    ALTAR_PAIRS.every(
      (pair) => s.locations.filter((l) => pair.includes(l.code)).length === 1,
    ),
  );
  const under = Object.values(s.altar!.under);
  assert.equal(under.length, 6);
  for (const code of [A.key, A.chamber])
    assert.equal(under.filter((c) => c === code).length, 1);
  assert.deepEqual(save(s).altar, s.altar);
  const bad = structuredClone(s);
  bad.altar!.unlocked = true;
  assert.equal(decodeSave(bad), null);
});
test("Village searches require a cleared site and spend no actions, even on the last available action", () => {
  let s = village();
  const key = hidden(s, A.key);
  visit(s, key, 1);
  assert.match(canAct(s, "altarDraw")!, /clues/);
  location(s).clues = 0;
  s.player.actions = 0;
  s = act(s, "altarDraw");
  assert.equal(s.player.actions, 0);
  assert.ok(s.player.assets.some((a) => a.code === A.key));
  assert.ok(canAct(s, "altarDraw"));
  assert.ok(canAct(s, "altarKey"));
  assert.equal(save(s).altar!.under[key], undefined);
});
test("The chamber connects only to the location where found and accepts the key there", () => {
  let s = village();
  const from = hidden(s, A.chamber);
  s = search(s, A.chamber);
  assert.equal(save(s).altar!.chamberFrom, from);
  assert.ok(linkedOnBoard(s, from, A.chamber));
  assert.ok(!linkedOnBoard(s, A.commons, A.chamber));
  assert.match(movementBlocked(s, A.chamber)!, /key/);
  s = search(s, A.key);
  assert.match(canAct(s, "altarKey")!, /connected/);
  s.player.location = from;
  s = act(s, "altarKey");
  assert.ok(s.altar!.unlocked);
  assert.equal(movementBlocked(s, A.chamber), null);
  assert.ok(!s.player.assets.some((a) => a.code === A.key));
});
test("Chamber entry reveals the whole village, gathers clues on every investigator and spawns a Massive Silas", () => {
  let s = village([DAISY, ROLAND]);
  s.player.clues = 2;
  s.companions[0].clues = 1;
  s.companions[0].flags.game_coverUp = 2;
  s = chamber(s);
  assert.equal(s.act, 2);
  assert.ok(
    s.locations.every((l) => l.revealed && (l.code === A.chamber || !l.clues)),
  );
  assert.ok(location(s).clues >= 5);
  assert.ok(party(s).every((p) => !p.clues && !p.flags.game_coverUp));
  const silas = s.enemies.find((e) => e.code === A.silas)!;
  assert.equal(silas.location, A.chamber);
  assert.equal(enemyHealth(s, silas), 12);
  assert.ok(massive(silas));
  assert.equal(save(s).act, 2);
});
test("Silas cannot attack during investigation. Defeating him records R1 and Powder for the next chapter", () => {
  let s = chamber();
  const silas = s.enemies.find((e) => e.code === A.silas)!;
  s = act(s, "resource");
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 0);
  s = effects(s, { kind: "enemyDamage", id: silas.id, amount: 6 });
  assert.equal(save(s).campaign.result, "altarR1");
  assert.equal(s.campaign.dunwich!.silasFate, "defeated");
  assert.ok(s.campaign.storyCards?.[DAISY].includes(A.powder));
  assert.ok(s.victory.includes(A.silas));
});
for (const hasBook of [false, true])
  test(
    "Clearing the chamber resolves " +
      (hasBook ? "R2 with the translation" : "R3 without the translation"),
    () => {
      let s = chamber();
      location(s).clues = 1;
      if (hasBook) equip(s.player, "02140");
      else s.player.hand.push(copy("02140"));
      s = finish(act(s, "investigate"));
      assert.equal(save(s).campaign.result, hasBook ? "altarR2" : "altarR3");
      assert.equal(
        s.campaign.dunwich!.silasFate,
        hasBook ? "restored" : "banished",
      );
      assert.equal((s.campaign.dunwich!.survived as string[]).length, 5);
    },
  );
test("Random sacrifices respect both agenda thresholds and multiple attachments before final compulsory resignation", () => {
  let s = village([DAISY, ROLAND]);
  s.altar!.kidnapped = 2;
  s = doom(s, 6);
  assert.equal(s.agenda, 2);
  assert.equal(s.altar!.potential.length, 2);
  assert.equal(s.altar!.sacrificed.length, 3);
  assert.equal(s.encounterDiscard.filter((c) => c === A.kidnapped).length, 2);
  s = doom(save(s), 6);
  assert.equal(s.altar!.potential.length, 1);
  assert.equal(s.altar!.sacrificed.length, 4);
  s = doom(s, 7);
  assert.ok(party(s).every((p) => p.status === "resigned"));
  assert.equal((s.campaign.dunwich!.sacrificed as string[]).length, 5);
  assert.equal(s.campaign.dunwich!.silasFate, "escaped");
  save(s);
});
test("Below each threshold the villagers remain safe and resignation is only offered at Village Commons", () => {
  let s = village();
  s.altar!.potential = [A.earl, A.zebulon];
  s = doom(s, 6);
  assert.equal(s.altar!.sacrificed.length, 0);
  s.altar!.potential = [A.earl];
  s = doom(s, 6);
  assert.equal(s.altar!.sacrificed.length, 0);
  visit(s, A.brook);
  assert.match(canAct(s, "resign")!, /Commons/);
  s.player.location = A.commons;
  s = act(s, "resign");
  assert.deepEqual(s.campaign.dunwich!.sacrificed, [A.earl]);
});
test("Kidnapped! allows both skills and assigns an Ally to the pool, keeping the treachery out of discard", () => {
  let s = village();
  const ally = equip(s.player, "01033");
  s = effects(s, reveal(A.kidnapped));
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["willpower", "agility"],
  );
  s = finish(choose(s, "agility"));
  s = choose(s, ally.id);
  assert.equal(s.player.assets.length, 0);
  assert.equal(s.player.discard.length, 0);
  assert.equal(s.altar!.potential.at(-1), ally.code);
  assert.equal(s.altar!.kidnapped, 1);
  assert.ok(!s.encounterDiscard.includes(A.kidnapped));
  s = doom(s, 6);
  assert.ok(s.encounterDiscard.includes(A.kidnapped));
  assert.equal(s.altar!.sacrificed.length, 2);
});
test("Failing Kidnapped! without an Ally deals 2 damage. Success discards the unattached treachery", () => {
  let s = village();
  s = finish(choose(effects(s, reveal(A.kidnapped)), "willpower"));
  assert.equal(s.player.damage, 2);
  assert.equal(s.altar!.kidnapped, 0);
  s.bag = ["+1"];
  s = finish(choose(effects(s, reveal(A.kidnapped)), "willpower"));
  assert.equal(s.player.damage, 2);
  assert.equal(s.encounterDiscard.filter((c) => c === A.kidnapped).length, 2);
});
test("Psychopomp’s Song surges after choosing a recipient and increases only that investigator’s next damage", () => {
  let s = village([DAISY, ROLAND]);
  s.encounterDeck = [A.signs];
  s = effects(s, reveal(A.song));
  assert.equal(s.peril, DAISY);
  s = choose(s, ROLAND);
  assert.equal(s.test?.source, A.signs);
  assert.ok(member(s, ROLAND).threats.includes(A.song));
  s = finish(s);
  s = effects(s, { kind: "damage", actor: ROLAND, horror: 1 });
  assert.equal(member(s, ROLAND).horror, 1);
  assert.ok(!s.encounterDiscard.includes(A.song));
  s = effects(s, { kind: "damage", actor: ROLAND, damage: 1, direct: true });
  assert.equal(member(s, ROLAND).damage, 3);
  assert.ok(!member(s, ROLAND).threats.includes(A.song));
  assert.ok(s.encounterDiscard.includes(A.song));
  s = effects(s, { kind: "damage", actor: ROLAND, damage: 1 });
  assert.equal(member(s, ROLAND).damage, 4);
});
test("Strange Signs scales by investigator count and Rotting Remains uses the failed margin", () => {
  for (const team of [[DAISY], [DAISY, ROLAND, "01003"]]) {
    let s = village(team);
    s.bag = ["-3"];
    s = finish(effects(s, reveal(A.signs)));
    assert.equal(location(s).clues, team.length === 1 ? 1 : 2);
    s = finish(effects(s, reveal(A.remains)));
    assert.equal(s.player.horror, 3);
  }
});
test("Servant spawns only at empty sites and gives the defeating investigator an optional remote clue", () => {
  let s = village();
  visit(s, A.school, 1);
  s.player.location = A.commons;
  foe(s, RATS, A.school);
  s = effects(s, reveal(A.servant));
  const ids = s.decision!.choices.map((c) => c.id);
  assert.ok(
    !ids.includes(A.commons) &&
      !ids.includes(A.school) &&
      !ids.includes(A.chamber),
  );
  s = choose(s, ids[0]);
  const en = s.enemies.find((e) => e.code === A.servant)!;
  assert.equal(en.location, ids[0]);
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 2 });
  s = choose(s, A.school);
  assert.equal(s.player.clues, 1);
});
test("The two Brooks separately increase attack horror and enforce single occupancy", () => {
  let s = visit(village(), A.brook);
  const en = foe(s, RATS, s.player.location, {
    engaged: true,
    engagedWith: DAISY,
  });
  s = effects(s, { kind: "attack", id: en.id, source: "enemy" });
  assert.equal(s.player.horror, 1);
  const t = swap(village([DAISY, ROLAND]), A.privateBrook);
  t.companions[0].location = A.privateBrook;
  assert.match(canAct(t, "move", A.privateBrook)!, /one investigator/);
});
test("Burned Ruins gives +1 evade or flips exactly one clue on failure and clears doom on advancement", () => {
  const t = visit(village(), A.ruins);
  const rat = foe(t, RATS);
  assert.equal(enemyEvade(t, rat), 4);
  let s = visit(village(), A.doomed, 2);
  s.bag = ["auto_fail"];
  s = finish(act(s, "investigate"));
  assert.equal(location(s).clues, 1);
  assert.equal(totalDoom(s), 1);
  s = save(s);
  assert.equal(location(s).doom, 1);
  const bad = structuredClone(s);
  location(bad).doom = -1;
  assert.equal(decodeSave(bad), null);
  delete location(bad).doom;
  bad.locations.find((l) => l.code === A.commons)!.doom = 1;
  assert.equal(decodeSave(bad), null);
  s = doom(s, 5);
  assert.equal(totalDoom(s), 0);
  assert.equal(location(s).clues, 1);
  assert.equal(s.agenda, 2);
});
test("Osborn’s printed variants deny all gains or search just the top three cards for a paid Item", () => {
  let s = visit(village(), A.store);
  assert.match(canAct(s, "resource")!, /cannot gain/);
  assert.equal(effects(s, { kind: "gain", amount: 4 }).player.resources, 7);
  s = visit(s, A.shop);
  const item = copy("01030");
  s.player.deck = [copy("01093"), item, copy("01093"), copy("01032")];
  s = act(s, "altarShop");
  assert.equal(s.player.resources, 6);
  assert.equal(s.player.actions, 2);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    [item.id],
  );
  s = choose(s, item.id);
  assert.equal(s.player.hand[0].code, item.code);
});
test("Church and House reveals force trait searches at the Commons. Their alternate sites change card play", () => {
  for (const [code, enemy] of [
    [A.church, A.servant],
    [A.reeds, "01172"],
  ]) {
    let s = swap(village(), code);
    s.encounterDeck = [A.signs, enemy];
    s = act(s, "move", code);
    assert.ok(
      s.enemies.some((e) => e.code === enemy && e.location === A.commons),
    );
    assert.deepEqual(s.encounterDeck, [A.signs]);
  }
  let s = visit(village(), A.chapel);
  const cost = copy("01093");
  s.player.hand.push(cost);
  assert.ok(canAct(s, "altarChurch", "absent"));
  s = act(s, "altarChurch", cost.id);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.discard[0].id, cost.id);
  s = visit(s, A.house);
  const event = copy("01088");
  s.player.hand.push(event);
  assert.match(canPlay(s, event.id)!, /cannot play events/);
});
test("Schoolhouse restrictions distinguish skill cards from other icons and investigation from testless clues", () => {
  let s = visit(village(), A.school);
  const skill = copy("01090"),
    asset = copy("01030");
  s.player.hand = [skill, asset];
  s = act(s, "investigate");
  assert.equal(canCommit(s, skill.id), false);
  assert.equal(canCommit(s, asset.id), true);
  s = visit(village(), A.classroom, 2);
  s = effects(s, { kind: "discover", amount: 2 });
  assert.equal(location(s).clues, 2);
  s = finish(act(s, "investigate"));
  assert.equal(location(s).clues, 1);
});
test("Zebulon and Earl apply static bonuses and exhaust optionally on the right success", () => {
  let s = village();
  const ally = equip(s.player, A.zebulon);
  assert.equal(stats(s, "willpower"), 4);
  s = finish(effects(s, reveal(A.remains)));
  s = choose(s, "use");
  assert.equal(s.player.hand.length, 1);
  assert.ok(s.player.assets.find((a) => a.id === ally.id)?.exhausted);
  s = village();
  equip(s.player, A.earl);
  assert.equal(stats(s, "agility"), 3);
  const rat = foe(s, RATS, s.player.location, {
    engaged: true,
    engagedWith: DAISY,
  });
  s = finish(act(s, "evade", rat.id));
  s = choose(s, "use");
  assert.equal(s.player.hand.length, 1);
  assert.ok(s.player.assets[0].exhausted);
});
test("Altar symbols count searched sites, add clues on cultist failures and distinguish elder thing timing", () => {
  for (const mode of ["easy", "hard"] as const) {
    const hard = mode === "hard";
    let s = village([DAISY], mode);
    assert.equal(tokenModifier(s, "skull", s.player), -1);
    s.altar!.under = {};
    assert.equal(tokenModifier(s, "skull", s.player), hard ? -7 : -4);
    assert.equal(tokenModifier(s, "cultist", s.player), hard ? -4 : -2);
    s.bag = ["cultist"];
    s = finish(
      effects(s, {
        kind: "test",
        difficulty: 7,
        skill: "intellect",
        title: "Cultist",
      }),
    );
    assert.equal(location(s).clues, 1);
    s.bag = ["elder_thing"];
    s = finish(
      effects(s, {
        kind: "test",
        difficulty: 1,
        skill: "intellect",
        title: "Elder Thing",
      }),
    );
    assert.equal(s.doom, hard ? 1 : 0);
    s = finish(
      effects(s, {
        kind: "test",
        difficulty: 6,
        skill: "intellect",
        title: "Elder Thing",
      }),
    );
    assert.equal(s.doom, hard ? 2 : 1);
  }
});
test("Tablet reveals another token on hard, or only inside the chamber on easy", () => {
  for (const [mode, atChamber, expected] of [
    ["easy", false, 1],
    ["easy", true, 2],
    ["hard", false, 2],
  ] as const) {
    let s = village([DAISY], mode);
    if (atChamber) s = chamber(s);
    s.bag = ["tablet", "tablet", "tablet"];
    s = effects(s, {
      kind: "test",
      skill: "willpower",
      difficulty: 3,
      title: "Tablet",
    });
    s = step(s, { type: "reveal" });
    assert.ok(s.test!.tokens.length >= expected);
    if (expected === 1) assert.equal(s.test!.tokens.length, 1);
  }
});
