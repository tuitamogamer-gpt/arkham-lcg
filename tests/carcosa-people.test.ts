import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  give,
  enemy,
  ready,
  equip,
  play,
  begin,
  settle,
  resolve,
  choose,
  finish,
  reveal,
} from "./upgradeFixtures";
import { CARCOSA_INVESTIGATORS } from "../src/game/carcosaDecks";
import { CI, canStore } from "../src/game/carcosaInvestigators";
import { STARTER_DECKS, card } from "../src/game/data";
import {
  validCampaignDeck,
  swapDunwichCard,
  randomWeaknessDecks,
} from "../src/game/progression";
import {
  stats,
  canAct,
  canCommit,
  canPlay,
  party,
  tokenModifier,
  commitValue,
  playCost,
} from "../src/game/engine";
import { validSave, decodeSave } from "../src/game/storage";
import type { GameState } from "../src/game/types";
function reload(s: GameState) {
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(copy), s.player.code + " " + s.decision?.title);
  const result = decodeSave(copy);
  assert.ok(result);
  return result;
}
function drawWeak(s: GameState, code: string) {
  const c = give(s, code);
  return resolve(s, { kind: "drawnCard", id: c.id });
}

for (const id of CARCOSA_INVESTIGATORS)
  test(
    card(id).name + " opens a legal case and can save after the opening hand",
    () => {
      const s = createGame("standard", 24, [id]);
      assert.ok(validCampaignDeck(id, STARTER_DECKS[id]));
      assert.ok(
        validCampaignDeck(id, randomWeaknessDecks([id], () => 0.95)[id]),
      );
      assert.equal(s.player.hand.length, id === CI.sefina ? 13 : 5);
      const next = reload(
        step(reload(s), { type: "mulligan", ids: [], role: "guardian" }),
      );
      assert.equal(next.player.hand.length, id === CI.sefina ? 8 : 5);
      if (id === CI.mark) assert.equal(next.player.assets[0].code, CI.sophie);
      if (id === CI.lola) assert.equal(next.player.role, "guardian");
      assert.equal(next.status, "playing");
    },
  );
test("Carcosa deck edits preserve signatures, faction caps, title counts and size", () => {
  const mark = STARTER_DECKS[CI.mark];
  assert.ok(swapDunwichCard(CI.mark, mark, "01016", "03020"));
  assert.ok(!swapDunwichCard(CI.mark, mark, "01016", "03031"));
  assert.ok(!swapDunwichCard(CI.mark, mark, CI.home, "03020"));
  assert.equal(
    validCampaignDeck(
      CI.lola,
      STARTER_DECKS[CI.lola].map((c) =>
        card(c).faction_code === "survivor" ? "01088" : c,
      ),
    ),
    false,
  );
});
test("Sefina stores only selected events and retrieves one without an attack of opportunity", () => {
  let s = createGame("easy", 2712, [CI.sefina]);
  const target = s.player.hand.find((c) => canStore(c.code))!;
  const rest = s.player.hand.filter((c) => c !== target).slice(0, 4);
  s = step(s, {
    type: "mulligan",
    ids: [target, ...rest].map((c) => c.id),
    beneath: [target.id],
  });
  assert.equal(s.player.hand.length, 8);
  assert.equal(s.player.discard.length, 4);
  assert.deepEqual(s.player.beneath, [target]);
  enemy(s);
  s = begin(reload(s), "artistDraw", undefined, target.id);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.beneath?.length, 0);
  assert.ok(s.player.hand.some((c) => c.id === target.id));
});
test("The Painted World copies an eligible event without consuming the original", () => {
  let s = ready([CI.sefina]);
  s.player.beneath = [{ id: "original", code: "01088" }];
  s = play(s, CI.painted);
  assert.equal(s.decision?.title, "The Painted World");
  s = choose(reload(s), "original");
  assert.equal(s.player.resources, 13);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.removed?.[0].code, CI.painted);
  assert.equal(s.player.beneath?.length, 1);
  assert.equal(s.player.discard.length, 0);
});
test("Stars of Hyades removes a stored event or deals damage and horror, returning to a sufficiently large deck", () => {
  let s = ready([CI.sefina]);
  s.player.beneath = [{ id: "x", code: "01088" }];
  s = drawWeak(s, CI.stars);
  assert.equal(s.player.removed?.[0].code, "01088");
  assert.ok(s.player.deck.some((c) => c.code === CI.stars));
  s.player.deck = [];
  s = settle(drawWeak(s, CI.stars));
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.discard[0].code, CI.stars);
});
test("Akachi grants an extra charge on entry and can move one to Angered Spirits", () => {
  let s = play(ready([CI.akachi]), "01060");
  const spell = s.player.assets[0];
  assert.equal(spell.uses, 5);
  s = drawWeak(s, CI.spirits);
  s = begin(s, "angerSpirits", undefined, spell.id);
  assert.equal(s.player.flags.game_spirits, 1);
  assert.equal(s.player.assets[0].uses, 4);
  assert.ok(s.player.assets[0].exhausted);
  assert.equal(s.player.actions, 2);
  s = resolve(s, { kind: "finish", source: "pursuer" });
  assert.equal(s.player.physicalTrauma, 1);
});
test("Akachi's elder sign restores a charge and Spirit-Speaker turns charges into resources", () => {
  let s = ready([CI.akachi], ["elder_sign"]);
  const a = equip(s, "01060", { uses: 2 });
  equip(s, CI.speaker);
  s = finish(reveal(begin(s, "investigate")));
  assert.equal(s.player.assets[0].uses, 3);
  s = begin(s, "spiritSpeaker");
  s = choose(reload(s), "convert" + a.id);
  assert.equal(s.player.resources, 13);
  assert.equal(s.player.discard[0].code, "01060");
  assert.ok(s.player.assets[0].exhausted);
});
test("Sophie changes sides at five damage, Shell Shock and Mark's elder sign use actual damage", () => {
  let s = ready([CI.mark]);
  equip(s, CI.sophie);
  s.player.damage = 4;
  s = resolve(s, {
    kind: "damage",
    source: CI.sophie,
    damage: 1,
    direct: true,
  });
  assert.equal(s.decision?.title, "Mark Harrigan");
  s = choose(s, "draw");
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.assets[0].code, CI.ruin);
  assert.equal(stats(s, "combat"), 4);
  assert.equal(tokenModifier(s, "elder_sign", s.player), 5);
  s = settle(drawWeak(s, CI.shock));
  assert.equal(s.player.horror, 2);
  s = resolve(s, { kind: "heal", damage: 1 });
  assert.equal(s.player.assets[0].code, CI.sophie);
});
test("Mark moves damage with The Home Front on a successful attack", () => {
  let s = ready([CI.mark]);
  s.player.damage = 2;
  const en = enemy(s, "01116");
  const c = give(s, CI.home);
  s = begin(s, "fight", undefined, en.id);
  s = step(s, { type: "commit", id: c.id });
  s = finish(reveal(s));
  assert.equal(s.player.damage, 1);
  assert.equal(s.enemies[0].damage, 2);
});
test("Minh may add one wild icon per investigator per round and exhaust Analytical Mind to draw", () => {
  let s = ready([CI.minh]);
  const c = give(s, "01090");
  equip(s, CI.mind);
  s = begin(s, "investigate");
  s = step(s, { type: "commit", id: c.id });
  s = reveal(s);
  assert.equal(s.decision?.title, "Minh Thi Phan");
  s = choose(reload(s), c.id);
  s = choose(s, "draw");
  assert.equal(s.test?.stage, "revealed");
  assert.equal(commitValue(s, c.id), 3);
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.player.flags["minh_" + CI.minh], true);
  s = finish(s);
  assert.equal(s.player.hand.length, 2);
});
test("The King in Yellow bars one or two commitments and can leave after six matching icons", () => {
  let s = drawWeak(ready([CI.minh]), CI.king);
  const cs = ["01090", "01093", "01039"].map((code) => give(s, code));
  s = begin(s, "investigate");
  s = step(s, { type: "commit", id: cs[0].id });
  s = reveal(s);
  assert.match(s.error || "", /three/);
  assert.equal(s.test?.stage, "commit");
  for (const c of cs.slice(1)) s = step(s, { type: "commit", id: c.id });
  s = finish(settle(reveal(s)));
  assert.ok(!s.player.threats.includes(CI.king));
  assert.ok(s.player.discard.some((c) => c.code === CI.king));
});
test("Analytical Mind permits a single remote assist, including the choice to return a skill via the elder sign", () => {
  let s = ready([CI.mark, CI.minh]);
  const p = party(s)[1];
  p.location = "12117";
  equip(s, CI.mind, {}, p);
  const c = give(s, "01090", p);
  s = begin(s, "investigate");
  assert.equal(canCommit(s, c.id), true);
  s = ready([CI.minh], ["elder_sign"]);
  const x = give(s, "01090");
  s = begin(s, "investigate");
  s = step(s, { type: "commit", id: x.id });
  s = finish(settle(reveal(s)));
  assert.ok(s.player.hand.some((c) => c.id === x.id));
});
test("Lola changes role once per round, plays Improvisation Fast and receives one discount", () => {
  let s = ready([CI.lola]);
  const ally = give(s, "01018");
  assert.match(canPlay(s, ally.id) || "", /Lola/);
  s = begin(s, "switchRole");
  s = choose(s, "seeker");
  assert.equal(s.player.role, "seeker");
  assert.ok(canAct(s, "switchRole"));
  s = play(s, CI.improv);
  s = choose(s, "guardian");
  assert.equal(s.player.role, "guardian");
  assert.equal(s.player.actions, 3);
  assert.equal(playCost("01018", s), 1);
  s = step(s, { type: "play", id: ally.id });
  assert.equal(s.player.resources, 9);
  assert.equal(playCost("01018", s), 4);
});
test("Crisis of Identity discards the current role's assets and adopts the top card's faction", () => {
  let s = ready([CI.lola]);
  s.player.role = "guardian";
  equip(s, "01018");
  equip(s, "01087");
  s.player.deck[0].code = "01060";
  s = drawWeak(s, CI.crisis);
  assert.equal(s.player.role, "mystic");
  assert.deepEqual(
    s.player.assets.map((a) => a.code),
    ["01087"],
  );
});
test("Yorick pays to replay a discarded asset, and Bury Them Deep scores an enemy", () => {
  let s = ready([CI.yorick]);
  const en = enemy(s, "01160");
  s.player.discard.push({ id: "lost", code: "01087" });
  give(s, CI.bury);
  s = settle(resolve(s, { kind: "enemyDamage", id: en.id, amount: 5 }));
  assert.equal(s.player.assets[0]?.code, "01087");
  assert.equal(s.player.resources, 8);
  assert.ok(s.victory.includes(CI.bury) && s.victory.includes(en.code));
});
test("Graveyard Ghouls blocks Yorick's discard recovery while engaged", () => {
  let s = settle(drawWeak(ready([CI.yorick]), CI.ghouls));
  assert.equal(s.enemies[0].owner, CI.yorick);
  s.player.discard.push({ id: "lost", code: "01087" });
  const en = enemy(s, "01160");
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 5 });
  assert.equal(s.decision, null);
  assert.equal(s.player.assets.length, 0);
});
test("The Thing That Follows replaces defeat by returning to its owner's deck", () => {
  let s = settle(drawWeak(ready([CI.sefina]), CI.thing));
  const en = s.enemies[0];
  assert.equal(en.owner, CI.sefina);
  s = resolve(s, { kind: "enemyDamage", id: en.id, amount: 99 });
  assert.ok(s.player.deck.some((c) => c.code === CI.thing));
  assert.equal(s.enemies.length, 0);
});
test("Drawing the Sign costs two actions to discard and Overzealous draws two encounters", () => {
  let s = drawWeak(ready([CI.mark]), CI.sign);
  s = begin(s, "removeThreat", undefined, CI.sign);
  assert.equal(s.player.actions, 1);
  assert.equal(s.player.threats.length, 0);
  s.encounterDeck = ["01160", "01160"];
  s = settle(drawWeak(s, CI.zealous));
  assert.equal(s.enemies.length, 2);
});
