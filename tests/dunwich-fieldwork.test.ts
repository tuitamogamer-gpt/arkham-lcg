import assert from "node:assert/strict";
import test from "node:test";
import { createGame, reduceGame } from "./helpers";
import {
  ready,
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  inPlay,
  play,
  resolve,
  reveal,
  settle,
} from "./upgradeFixtures";
import { FIELD as F } from "../src/game/dunwichFieldwork";
import {
  canAct,
  canPlay,
  canCommit,
  commitValue,
  party,
  stats,
  testValue,
  skillBoost,
} from "../src/game/engine";
import {
  code as C,
  card,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "../src/game/data";
import { NATIVE_SCRIPT_CODES } from "../src/game/scriptSupport";
import { decodeSave, validSave } from "../src/game/storage";
import {
  decksAfterGame,
  validCampaignDeck,
  restoreExiles,
  swapDunwichCard,
  upgradeChoices,
  buy,
} from "../src/game/progression";
import type { GameState } from "../src/game/types";
const solo = () => ready([C(4)]);
const duo = () => ready([C(4), C(10)]);
const member = (s: GameState, code: string) =>
  party(s).find((p) => p.code === code)!;
const save = (s: GameState) => {
  assert.ok(validSave(s));
  return decodeSave(JSON.parse(JSON.stringify(s)))!;
};
const commit = (s: GameState, id: string) =>
  reduceGame(s, { type: "commit", id });
const complete = (s: GameState) => finish(reveal(s));
const boost = (s: GameState, id: string) =>
  reduceGame(s, { type: "boost", id });
const turn = (s: GameState) => reduceGame(s, { type: "endTurn" });
test("All 26 chapter-pack Guardian and Survivor scripts are available to the browser", () => {
  assert.equal(Object.keys(F).length, 26);
  for (const c of Object.values(F))
    assert.ok(NATIVE_SCRIPT_CODES.includes(c), c + " " + card(c).name);
  assert.ok(UPGRADE_CARDS["02001"].includes(F.gun));
  assert.ok(UPGRADE_CARDS["02005"].includes(F.stroke));
});
test("Emergency Aid heals a single investigator or Ally at your location", () => {
  const s = duo();
  const q = s.companions[0];
  assert.ok(canPlay(s, give(s, F.aid).id));
  q.damage = 4;
  const ally = equip(s, F.xavier, { damage: 1 }, q);
  const gun = equip(s, F.bandolier, { damage: 1 });
  const active = play(s, F.aid);
  assert.deepEqual(
    active.decision?.choices.map((c) => c.id),
    [q.code, ally.id],
  );
  assert.equal(member(choose(active, q.code), q.code).damage, 2);
  const healed = choose(save(active), ally.id);
  assert.equal(
    member(healed, q.code).assets.find((c) => c.id === ally.id)?.damage,
    0,
  );
  assert.equal(healed.player.assets.find((a) => a.id === gun.id)?.damage, 1);
});
test("Brother Xavier raises willpower, soaks a companion's damage and horror and deals 2 on defeat", () => {
  let s = duo();
  const p = s.companions[0];
  const initial = stats(s, "willpower", "", p);
  const a = equip(s, F.xavier, { damage: 2, horror: 1 }, p);
  assert.equal(stats(s, "willpower", "", p), initial + 1);
  const foe = enemy(s, "02183");
  s = resolve(s, { kind: "damage", damage: 1, horror: 1 });
  s = choose(choose(s, a.id), a.id);
  assert.equal(s.decision?.title, "Brother Xavier");
  s = choose(save(s), foe.id);
  assert.equal(s.enemies[0].damage, 2);
  assert.equal(member(s, p.code).assets.length, 0);
  assert.equal(member(s, p.code).discard.at(-1)?.code, F.xavier);
});
test("Oops! reacts to a narrow failed attack against an engaged enemy and uses weapon damage", () => {
  let s = solo();
  const event = give(s, F.oops);
  assert.ok(canPlay(s, event.id));
  const rifle = equip(s, F.gun);
  const a = enemy(s, "02183"),
    b = enemy(s, "02183");
  s = begin(s, "fight", rifle.id, a.id);
  s.test!.difficulty = 10;
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Oops!");
  s = choose(s, b.id);
  assert.deepEqual(
    s.enemies.map((e) => e.damage),
    [0, 3],
  );
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.discard.at(-1)?.code, F.oops);
});
test("Fire Extinguisher can attack repeatedly or exile to evade every enemy engaged with its controller", () => {
  let s = solo();
  const a = equip(s, F.extinguisher);
  const target = enemy(s, "02183");
  enemy(s, "02182");
  s = begin(s, "fight", a.id, target.id);
  assert.equal(testValue(s), 5);
  s = complete(s);
  assert.equal(s.enemies[0].damage, 1);
  assert.ok(inPlay(s, F.extinguisher));
  s = begin(s, "evade", a.id, target.id);
  assert.equal(testValue(s), 5);
  assert.deepEqual(
    s.player.exiled?.map((c) => c.code),
    [F.extinguisher],
  );
  assert.equal(s.player.assets.length, 0);
  s = complete(save(s));
  assert.ok(s.enemies.every((e) => !e.engaged && e.exhausted));
});
test("An unsuccessful extinguisher evasion still pays the exile cost", () => {
  let s = solo();
  const a = equip(s, F.extinguisher);
  s.bag = ["auto_fail"];
  const target = enemy(s, "02183");
  s = complete(begin(s, "evade", a.id, target.id));
  assert.equal(s.player.exiled?.[0].id, a.id);
  assert.equal(s.enemies[0].engaged, true);
});
test("Flare's fight mode adds three combat, two damage, never provokes and exiles on hit or miss", () => {
  for (const miss of [false, true]) {
    let s = solo();
    const foe = enemy(s, "02183");
    if (miss) s.bag = ["auto_fail"];
    s = choose(play(s, F.flare), foe.id);
    assert.equal(testValue(s), 7);
    s = complete(s);
    assert.equal(s.enemies[0].damage, miss ? 0 : 3);
    assert.equal(s.player.damage + s.player.horror, 0);
    assert.equal(s.player.resources, 8);
    assert.equal(s.player.exiled?.[0].code, F.flare);
    assert.ok(!s.player.discard.some((c) => c.code === F.flare));
    assert.ok(save(s));
  }
});
test("Flare can search another investigator's top nine cards and take control of an Ally, preserving ownership on discard", () => {
  let s = duo();
  const partner = s.companions[0];
  partner.deck.push(
    { id: "ninth", code: F.xavier },
    { id: "tenth", code: "01018" },
  );
  s = choose(play(s, F.flare), partner.code);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["ninth"],
  );
  s = choose(save(s), "ninth");
  assert.equal(s.player.assets[0].borrowedFrom, partner.code);
  assert.equal(member(s, partner.code).deck.length, 9);
  assert.equal(s.player.exiled?.[0].code, F.flare);
  s = resolve(save(s), { kind: "discardAsset", id: "ninth" });
  assert.equal(member(s, partner.code).discard.at(-1)?.id, "ninth");
  assert.ok(!s.player.discard.some((c) => c.id === "ninth"));
});
test("Flare's search mode provokes attacks and still exiles if no Ally is found", () => {
  let s = solo();
  enemy(s, "01169");
  s = choose(play(s, F.flare), s.player.code);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.exiled?.[0].code, F.flare);
});
test("Bandolier supplies a restricted Weapon slot that disappears on discard", () => {
  let s = solo();
  const belt = equip(s, F.bandolier);
  equip(s, "01086");
  equip(s, C(88));
  s = play(s, C(88));
  assert.equal(s.decision, null);
  assert.equal(s.player.assets.length, 4);
  s = resolve(s, { kind: "discardAsset", id: belt.id });
  assert.ok(s.decision?.title.startsWith("Make room"));
  s = settle(s);
  assert.equal(s.player.assets.length, 2);
  let plain = solo();
  equip(plain, F.bandolier);
  equip(plain, C(88));
  equip(plain, C(88));
  plain = play(plain, "01087");
  assert.ok(plain.decision?.title.startsWith("Make room"));
});
test("Stand Together draws and gives 2 resources to each participant, requiring another investigator here", () => {
  let s = solo();
  assert.ok(canPlay(s, give(s, F.stand).id));
  s = duo();
  const other = s.companions[0];
  s = choose(play(s, F.stand), other.code);
  assert.ok(party(s).every((p) => p.resources === 12 && p.hand.length === 2));
  assert.equal(s.player.actions, 2);
});
test("Newspaper's +2 applies only during investigation while its owner controls no clues", () => {
  const s = solo();
  equip(s, F.newspaper);
  assert.equal(stats(s, "intellect", "investigate"), 6);
  assert.equal(stats(s, "intellect"), 4);
  s.player.clues = 1;
  assert.equal(stats(s, "intellect", "investigate"), 4);
});
test("Lure changes the Hunter's path during the enemy phase and returns to the owner's discard at round end", () => {
  let s = solo();
  s.player.location = C(120);
  s.locations.forEach((l) => (l.active = l.revealed = true));
  s = play(s, F.lure);
  assert.ok(s.locations.find((l) => l.code === C(120))?.attached?.length);
  s.player.location = C(113);
  s.phase = "enemy";
  const h = enemy(s, "02182", {
    engaged: false,
    engagedWith: undefined,
    location: C(116),
  });
  s = resolve(s, { kind: "hunt", id: h.id });
  assert.equal(s.enemies[0].location, C(120));
  s.enemies = [];
  s.encounterDeck = ["02183"];
  s = resolve(s, { kind: "roundEnd", actor: "scenario" });
  assert.ok(s.player.discard.some((c) => c.code === F.lure));
  assert.ok(
    !s.locations.some((l) => l.attached?.some((c) => c.code === F.lure)),
  );
});
test("Prepared for the Worst only takes a Weapon asset from the top nine cards", () => {
  let s = solo();
  s.player.deck.unshift({ id: "tool", code: F.extinguisher });
  s.player.deck[8] = { id: "gun", code: F.gun };
  s.player.deck.push({ id: "too-late", code: F.springfield });
  s = play(s, F.prepared);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["gun"],
  );
  s = choose(s, "gun");
  assert.equal(s.player.hand.at(-1)?.code, F.gun);
  assert.equal(s.player.deck.length, 9);
});
test("Keen Eye spends two resources before or during a test. Its stat increases persist only through this phase", () => {
  let s = solo();
  const a = equip(s, F.eye);
  s = begin(s, "keenMind");
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 8);
  assert.equal(stats(s, "intellect"), 5);
  s = begin(s, "investigate");
  assert.equal(skillBoost(s, a)?.cost, 2);
  s = boost(s, a.id);
  assert.equal(testValue(s), 6);
  s = complete(s);
  assert.equal(s.player.resources, 6);
  assert.equal(stats(s, "intellect"), 6);
  assert.equal(stats(s, "combat"), 4);
  s = begin(s, "keenFight");
  assert.equal(stats(s, "combat"), 5);
  s.phase = "enemy";
  assert.equal(stats(s, "combat"), 4);
  assert.equal(stats(s, "intellect"), 4);
});
test("Rise to the Occasion compares printed base skill and is restricted to one's own test", () => {
  let s = duo();
  const own = give(s, F.rise);
  const ally = give(s, F.rise, s.companions[0]);
  equip(s, F.newspaper);
  s = begin(s, "investigate");
  s.test!.difficulty = 5;
  assert.equal(canCommit(s, own.id), false);
  s.test!.difficulty = 6;
  assert.equal(canCommit(s, own.id), true);
  assert.equal(commitValue(s, own.id), 3);
  assert.equal(canCommit(s, ally.id), false);
});
test("Scrapper spends one resource for combat or agility only", () => {
  let s = solo();
  const a = equip(s, F.scrapper);
  assert.equal(skillBoost(begin(s, "investigate"), a), undefined);
  const foe = enemy(s, "02183");
  for (const kind of ["fight", "evade"]) {
    const t = begin(s, kind, undefined, foe.id);
    const before = testValue(t);
    const boosted = boost(t, a.id);
    assert.equal(testValue(boosted), before + 1);
    assert.equal(boosted.player.resources, 9);
  }
});
test("If it bleeds heals the whole team for a defeated Monster's horror, never for a Humanoid", () => {
  let s = duo();
  for (const p of party(s)) p.horror = 3;
  give(s, F.bleeds);
  const foe = enemy(s, "02183");
  s = resolve(s, { kind: "enemyDamage", id: foe.id, amount: 5 });
  assert.equal(s.decision?.title, card(F.bleeds).name);
  s = choose(save(s), "play");
  assert.ok(party(s).every((p) => p.horror === 1));
  assert.equal(s.player.resources, 9);
  give(s, F.bleeds);
  const other = enemy(s, "01169");
  s = resolve(s, { kind: "enemyDamage", id: other.id, amount: 5 });
  assert.equal(s.decision, null);
});
for (const code of [F.springfield, F.gun]) {
  test(
    card(code).name +
      " spends ammo on a three-damage shot and enforces engagement restrictions",
    () => {
      let s = solo();
      const a = equip(s, code);
      const en = enemy(s, "02183");
      assert.equal(a.uses, 3);
      if (code === F.springfield) {
        assert.ok(canAct(s, "fight", en.id, a.id));
        en.engaged = false;
        delete en.engagedWith;
      }
      s = begin(s, "fight", a.id, en.id);
      assert.equal(testValue(s), code === F.gun ? 9 : 7);
      assert.equal(s.player.assets[0].uses, 2);
      s = complete(s);
      assert.equal(s.enemies[0].damage, 3);
    },
  );
}
test("Dark Horse adds one to all four skills at zero resources and permits declining upkeep gains", () => {
  let s = solo();
  equip(s, F.horse);
  s.player.resources = 0;
  assert.deepEqual(
    ["agility", "combat", "intellect", "willpower"].map((skill) =>
      stats(s, skill as "agility"),
    ),
    [3, 5, 5, 3],
  );
  s.phase = "upkeep";
  s = resolve(s, { kind: "gain", amount: 1 });
  const gain = choose(s, "gain");
  assert.equal(stats(gain, "agility"), 2);
  s = choose(s, "skip");
  assert.equal(s.player.resources, 0);
  s.phase = "investigation";
  s = resolve(s, { kind: "gain", amount: 1 });
  assert.equal(s.player.resources, 1);
  assert.ok(canPlay(s, give(s, F.horse).id));
});
test("Survival Instinct (2) evades other engaged enemies before an optional move", () => {
  let s = solo();
  s.locations.find((l) => l.code === C(117))!.active = true;
  const a = enemy(s, "02183");
  enemy(s, "02182");
  const instinct = give(s, F.instinct);
  s = commit(begin(s, "evade", undefined, a.id), instinct.id);
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Survival Instinct");
  s = choose(s, "leave:" + C(117));
  assert.equal(s.player.location, C(117));
  assert.ok(s.enemies.every((en) => en.exhausted && !en.engaged));
});
test("Leadership gains a wild and a willpower icon only for a teammate's test", () => {
  let s = duo();
  const own = give(s, F.leadership);
  const assist = give(s, F.leadership, s.companions[0]);
  s = begin(s, "investigate");
  assert.equal(commitValue(s, own.id), 1);
  assert.equal(commitValue(s, assist.id), 2);
  s.test!.skill = "willpower";
  assert.equal(commitValue(s, own.id), 1);
  assert.equal(commitValue(s, assist.id), 3);
});
test("I've had worse cancels up to 5 mixed damage and horror, gaining the amount cancelled", () => {
  let s = solo();
  give(s, F.worse);
  s.player.resources = 0;
  s = resolve(s, { kind: "damage", damage: 3, horror: 4 });
  assert.equal(s.decision?.title, card(F.worse).name);
  assert.ok(!s.decision?.choices.some((c) => c.id === "3-3"));
  const canceled = choose(save(s), "2-3");
  assert.equal(canceled.player.damage, 1);
  assert.equal(canceled.player.horror, 1);
  assert.equal(canceled.player.resources, 5);
  const declined = choose(s, "skip");
  assert.equal(declined.player.damage, 3);
  assert.equal(declined.player.horror, 4);
  assert.equal(declined.player.resources, 0);
});
test("A Chance Encounter borrows a discarded Ally then returns it to its original owner at round end", () => {
  let s = duo();
  const p = s.companions[0];
  p.discard.push({ id: "borrowed", code: F.xavier });
  s = choose(play(s, F.chance), "borrowed");
  assert.equal(inPlay(s, F.xavier)?.borrowedFrom, p.code);
  assert.equal(s.player.resources, 9);
  s.encounterDeck = ["02183", "02183"];
  s = resolve(save(s), { kind: "roundEnd", actor: "scenario" });
  assert.ok(!inPlay(s, F.xavier));
  assert.equal(member(s, p.code).discard.at(-1)?.id, "borrowed");
});
test("Stroke of Luck exiles itself to convert a failed test unless an autofail token appeared", () => {
  let s = duo();
  const own = give(s, F.stroke);
  const assist = give(s, F.stroke, s.companions[0]);
  s = begin(s, "investigate");
  s.test!.difficulty = 10;
  assert.equal(canCommit(s, assist.id), false);
  s = commit(s, own.id);
  const failed = structuredClone(s);
  failed.bag = ["auto_fail"];
  assert.equal(reveal(failed).test?.success, false);
  s = reveal(s);
  assert.equal(s.decision?.title, "Stroke of Luck");
  assert.equal(choose(s, "skip").test?.success, false);
  s = choose(save(s), "exile");
  assert.equal(s.test?.success, true);
  assert.equal(s.test?.autoSuccess, true);
  s = finish(s);
  assert.equal(s.player.exiled?.[0].id, own.id);
  assert.ok(!s.player.discard.some((c) => c.id === own.id));
  assert.ok(save(s));
});
test("Vicious Blow (2) adds one damage or two if the margin is at least two", () => {
  for (const margin of [1, 2]) {
    let s = solo();
    const foe = enemy(s, "02183");
    const c = give(s, F.blow);
    s = commit(begin(s, "fight", undefined, foe.id), c.id);
    s.test!.difficulty = testValue(s) - margin;
    s = complete(s);
    assert.equal(s.enemies[0].damage, margin + 1);
  }
});
test("Monster Slayer defeats a non-Elite on success, but only deals ordinary attack damage to an Elite", () => {
  for (const elite of [true, false]) {
    let s = solo();
    const foe = enemy(s, elite ? C(114) : "02183");
    s = choose(play(s, F.slayer), foe.id);
    assert.ok(s.test);
    s.test!.bonus += 10;
    s = complete(s);
    if (elite) assert.equal(s.enemies[0].damage, 1);
    else assert.equal(s.enemies.length, 0);
    assert.equal(s.player.damage + s.player.horror, 0);
  }
});
test("Aquinnah (3) can redirect damage to the attacking enemy itself", () => {
  let s = solo();
  const ally = equip(s, F.aquinnah);
  const foe = enemy(s, "02183");
  s = resolve(s, { kind: "attack", id: foe.id });
  assert.equal(s.decision?.title, "Aquinnah");
  s = settle(choose(s, foe.id));
  assert.equal(s.enemies[0].damage, 2);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.horror, 2);
  assert.equal(inPlay(s, F.aquinnah)?.horror, 1);
  assert.ok(s.player.assets.find((a) => a.id === ally.id)?.exhausted);
});
test("Try and Try Again recovers a skill committed to another investigator's failed test", () => {
  let s = duo();
  const owner = s.companions[0];
  const a = equip(s, F.again, {}, owner);
  const c = give(s, C(93), owner);
  s = commit(begin(s, "investigate"), c.id);
  s.test!.difficulty = 10;
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, card(a.code).name);
  s = choose(save(s), c.id);
  assert.equal(member(s, owner.code).hand[0].id, c.id);
  assert.ok(member(s, owner.code).assets[0].exhausted);
});

test("Keen Eye and Scrapper are purchased as permanent cards outside the ordinary deck size", () => {
  for (const [id, code] of [
    ["02001", F.eye],
    ["02005", F.scrapper],
  ]) {
    const list = STARTER_DECKS[id];
    const entry = buy({ deck: list, xp: 3 }, id, code);
    assert.equal(entry.deck.length, list.length + 1);
    assert.equal(entry.xp, 0);
    assert.ok(validCampaignDeck(id, entry.deck));
    const s = createGame(
      "standard",
      32,
      [id],
      { [id]: entry.deck },
      { scenarioId: "02062" },
    );
    assert.ok(inPlay(s, code));
    assert.ok(
      !s.player.deck.concat(s.player.hand).some((c) => c.code === code),
    );
    assert.ok(validSave(s));
  }
});
test("Every new exile is refilled from legal starter cards with separate slots, and carried into the next upgrade panel", () => {
  const id = "02005",
    list = STARTER_DECKS[id];
  const codes = [F.extinguisher, F.flare, F.stroke];
  let entry = { deck: list, xp: 4 };
  for (const [n, code] of codes.entries()) {
    assert.ok(
      upgradeChoices(id, entry.deck, entry.xp).some((c) => c.code === code),
    );
    entry = buy(entry, id, code, ["01072", "01073", "01074"][n]);
  }
  assert.equal(entry.xp, 0);
  assert.ok(validCampaignDeck(id, entry.deck));
  const restored = restoreExiles(id, entry.deck, codes);
  assert.deepEqual([...restored.deck].sort(), [...list].sort());
  const s = ready([id]);
  s.player.deckList = entry.deck;
  s.player.exiled = codes.map((code, i) => ({ code, id: "exiled-" + i }));
  assert.ok(save(s));
  const decks = decksAfterGame(s, {});
  assert.deepEqual(decks[id].exiled, codes);
  assert.ok(validCampaignDeck(id, decks[id].deck));
});
test("Replacing an exiled card after custom deck swaps never restores an illegal sixth off-class card", () => {
  const id = "02005";
  const entry = buy({ deck: STARTER_DECKS[id], xp: 1 }, id, F.flare, "01022");
  const swapped = swapDunwichCard(id, entry.deck, "01072", F.aid);
  assert.ok(swapped);
  const restored = restoreExiles(id, swapped, [F.flare]);
  assert.ok(validCampaignDeck(id, restored.deck));
  assert.ok(!restored.deck.includes("01022"));
});
test("A Chance Encounter respects Ally slots and the lender receives the Ally if bounced early", () => {
  let s = duo();
  const owner = s.companions[0];
  owner.discard.push({ id: "borrowed", code: F.xavier });
  const old = equip(s, "01018");
  s = choose(play(s, F.chance), "borrowed");
  assert.match(s.decision?.title || "", /Make room/);
  s = choose(s, old.id);
  assert.equal(s.player.discard[0].id, old.id);
  s = resolve(s, { kind: "returnAsset", id: "borrowed" });
  assert.equal(member(s, owner.code).hand.at(-1)?.id, "borrowed");
  assert.ok(!s.player.assets.length);
});
