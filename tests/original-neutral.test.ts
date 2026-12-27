import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  play,
  ready,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import {
  canAct,
  enemyHealth,
  printedInvestigator,
  stats,
  tokenModifier,
} from "../src/game/engine";
import {
  card,
  ORIGINAL_INVESTIGATORS,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import { validCampaignDeck } from "../src/game/progression";
import type { GameState, Skill } from "../src/game/types";
const fresh = () => ready(["12004"]);
function draw(s: GameState, code: string) {
  const c = give(s, code);
  return resolve(s, { kind: "drawnCard", ...c });
}
test("Original Core local decks have 30 level zero choices, two signatures and one basic weakness", () => {
  for (const id of ORIGINAL_INVESTIGATORS) {
    const deck = STARTER_DECKS[id];
    assert.equal(deck.length, 33);
    assert.equal(deck.filter((c) => card(c).xp === 0).length, 30);
    assert.equal(
      deck.filter((c) => card(c).subtype_code === "basicweakness").length,
      1,
    );
    assert.ok(validCampaignDeck(id, deck));
    assert.ok(UPGRADE_CARDS[id].includes("01094"));
    assert.ok(UPGRADE_CARDS[id].includes("01095"));
    assert.ok(!validCampaignDeck(id, ["01093", ...deck.slice(1)]));
  }
});
for (const mode of ["keep", "throw"])
  test("Knife · " + mode, () => {
    let s = fresh();
    const en = enemy(s, "01161"),
      a = equip(s, "01086");
    s = choose(begin(s, "fight", a.id, en.id), mode);
    assert.equal(s.test?.bonus, mode === "keep" ? 1 : 2);
    s = finish(reveal(s));
    assert.equal(
      s.enemies[0]?.damage ?? enemyHealth(s, en),
      mode === "keep" ? 1 : 2,
    );
    assert.equal(s.player.assets.length, mode === "keep" ? 1 : 0);
  });
test("The original Flashlight spends one supply for a temporary shroud reduction", () => {
  let s = fresh();
  const a = equip(s, "01087"),
    loc = s.locations.find((l) => l.code === s.player.location)!;
  s = begin(s, "investigate", a.id);
  assert.equal(s.test?.difficulty, Math.max(0, card(loc.code).shroud! - 2));
  assert.equal(s.player.assets[0].uses, 2);
  s = begin(finish(reveal(s)), "investigate");
  assert.equal(s.test?.difficulty, card(loc.code).shroud);
});
test("Emergency Cache spends one action and gives three resources", () => {
  const s = play(fresh(), "01088");
  assert.equal(s.player.resources, 13);
  assert.equal(s.player.actions, 2);
});
for (const [code, skill] of Object.entries({
  "01089": "willpower",
  "01090": "intellect",
  "01091": "combat",
  "01092": "agility",
  "01093": "agility",
}))
  test(card(code).name + " · printed commitment and draw", () => {
    let s = fresh();
    const a = give(s, code),
      b = give(s, code);
    s = resolve(s, {
      kind: "test",
      skill: skill as Skill,
      difficulty: 1,
      title: "Skill check",
    });
    for (const c of [a, b]) s = reduceGame(s, { type: "commit", id: c.id });
    assert.deepEqual(s.test?.committed, [a.id]);
    s = finish(reveal(s));
    assert.equal(s.player.hand.length, code === "01093" ? 1 : 2);
  });
for (const [code, key] of [
  ["01094", "damage"],
  ["01095", "horror"],
] as const)
  test(card(code).name + " · can absorb up to the printed limit", () => {
    let s = play(fresh(), code);
    const a = s.player.assets[0];
    for (let i = 1; i <= 4; i++) {
      s = resolve(s, { kind: "damage", [key]: 1 });
      const soak = s.decision?.choices.find((c) =>
        c.label.includes(card(code).name),
      );
      assert.ok(soak, JSON.stringify(s.decision));
      s = settle(choose(s, soak.id));
      assert.equal(s.player[key], 0);
      if (i < 4) assert.equal(s.player.assets[0][key], i);
    }
    assert.ok(s.player.discard.some((x) => x.id === a.id));
  });

test("Amnesia lets the owner keep a card and Paranoia removes all resources", () => {
  let s = fresh();
  const a = give(s, "01089");
  give(s, "01090");
  s = choose(draw(s, "01096"), a.id);
  assert.deepEqual(s.player.hand, [a]);
  s = draw(s, "01097");
  assert.equal(s.player.resources, 0);
});
test("Haunted reduces each stat and costs two actions to clear", () => {
  let s = fresh();
  const base = s;
  s = draw(s, "01098");
  for (const skill of ["willpower", "intellect", "combat", "agility"] as const)
    assert.equal(stats(s, skill), stats(base, skill) - 1);
  s = begin(s, "removeThreat", undefined, "01098");
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.threats.length, 0);
});
for (const [code, from, to] of [
  ["01099", "horror", "damage"],
  ["01100", "damage", "horror"],
] as const)
  test(
    card(code).name + " · a single direct consequence per damage assignment",
    () => {
      let s = draw(fresh(), code);
      s = settle(resolve(s, { kind: "damage", [from]: 2, direct: true }));
      assert.equal(s.player[from], 2);
      assert.equal(s.player[to], 1);
      s = begin(s, "removeThreat", undefined, code);
      assert.equal(s.player.threats.length, 0);
    },
  );
test("Mob Enforcer follows the bearer and is paid from that investigator’s resources", () => {
  let s = draw(fresh(), "01101");
  const en = s.enemies[0];
  assert.equal(en.owner, s.player.code);
  s.player.resources = 3;
  assert.ok(canAct(s, "parley", en.id));
  s.player.resources = 4;
  s = begin(s, "parley", undefined, en.id);
  assert.equal(s.player.resources, 0);
  assert.equal(s.enemies.length, 0);
  assert.ok(s.player.discard.some((c) => c.id === en.id));
  assert.ok(!s.encounterDiscard.includes(en.code));
});
test("Acolyte attack adds doom without checking the threshold", () => {
  let s = draw(fresh(), "01102");
  s.doom = 2;
  s = settle(resolve(s, { kind: "attack", id: s.enemies[0].id }));
  assert.equal(s.doom, 3);
  assert.equal(s.agenda, 1);
});
test("Stubborn Detective blanks the printed investigator box for every investigator at its location", () => {
  let s = draw(ready(["12004", "12001"]), "01103");
  assert.equal(printedInvestigator(s), "");
  assert.equal(printedInvestigator(s, s.companions[0]), "");
  assert.equal(tokenModifier(s, "elder_sign", s.player), 0);
  s.companions[0].location = "12117";
  assert.equal(printedInvestigator(s, s.companions[0]), "12001");
  s.enemies[0].blanked = true;
  assert.equal(printedInvestigator(s), "12004");
});
