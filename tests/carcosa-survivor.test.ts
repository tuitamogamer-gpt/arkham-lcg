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
import {
  CARCOSA_SURVIVOR as V,
  survivorPlay,
  survivorControls,
} from "../src/game/carcosaSurvivor";
import {
  canAct,
  canPlay,
  canCommit,
  commitValue,
  party,
  stats,
  testValue,
  fastOptions,
  reduceGame as step,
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
const turn = (s: GameState) => reduceGame(s, { type: "endTurn" });
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
const loose = { engaged: false, engagedWith: undefined };
const waiting = { ...loose, exhausted: true };

test("Carcosa's Survivor events, assets and skills are registered with their native definitions", () => {
  for (const c of Object.values(V)) {
    assert.ok(NATIVE_SCRIPT_CODES.includes(c), c + " " + card(c).name);
    if (card(c).xp) assert.ok(UPGRADE_CARDS["03005"].includes(c), c);
  }
});
test("Lantern lowers shroud by one or can be discarded to hurt a local enemy without provoking it", () => {
  let s = solo();
  const difficulty = begin(s, "investigate").test!.difficulty;
  s = play(s, V.lantern);
  const held = inPlay(s, V.lantern)!;
  s = begin(s, "investigate", held.id);
  assert.equal(s.test!.difficulty, difficulty - 1);
  assert.equal(testValue(s), stats(s, "intellect"));
  s = complete(s);
  const foe = enemy(s, C(122));
  assert.equal(survivorControls(s)[0].target, foe.id);
  s = begin(s, "lanternHit", undefined, foe.id);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.player.discard.at(-1)?.id, held.id);
  assert.equal(s.player.actions, 0);
  assert.ok(canAct(s, "lanternHit", foe.id));
});
test("The Shovel attacks at +2 combat and discarding it for a clue provokes attacks", () => {
  let s = solo();
  const shovel = equip(s, V.shovel);
  const foe = enemy(s, "01160");
  s = begin(s, "fight", shovel.id, foe.id);
  assert.equal(testValue(s), stats(s, "combat") + 2);
  s = complete(s);
  assert.equal(s.enemies[0].damage, 1);
  s = begin(s, "shovelClue", undefined, shovel.id);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.discard.at(-1)?.id, shovel.id);
  s = solo();
  here(s).clues = 0;
  assert.ok(canAct(s, "shovelClue", equip(s, V.shovel).id));
});
test("Hiding Spot is fast and can attach to an unrevealed active location", () => {
  let s = solo();
  const other = s.locations.find((l) => !l.revealed);
  assert.ok(other);
  other.active = true;
  const e = enemy(s, "01160", { ...loose, location: other.code });
  s = choose(play(s, V.spot), other.code);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 9);
  assert.ok(save(s).enemies.find((en) => en.id === e.id)?.aloof);
  assert.ok(!s.player.discard.length);
  s.enemies[0].location = s.player.location;
  s = resolve(s, { kind: "engagement" });
  assert.ok(!s.enemies[0].aloof);
  assert.ok(s.enemies[0].engaged);
});
test("Hiding Spot prevents engagement on a new draw, then discards with a ready enemy and permits engagement", () => {
  let s = solo();
  s = choose(play(s, V.spot), s.player.location);
  s = resolve(save(s), { kind: "revelation", code: "01160" });
  assert.ok(s.enemies[0].aloof);
  assert.ok(!s.enemies[0].engaged);
  s = resolve(save(s), survivorPlay("endSpots"));
  assert.ok(!here(s).attached);
  assert.equal(s.player.discard[0]?.code, V.spot);
  assert.ok(!s.enemies[0].aloof);
  assert.ok(s.enemies[0].engaged);
});
test("Hiding Spot survives exhausted enemies, respects Elite and preserves printed aloof after leaving play", () => {
  let s = solo();
  enemy(s, C(166), { ...waiting, aloof: true });
  s = choose(play(s, V.spot), s.player.location);
  s = resolve(s, survivorPlay("endSpots"));
  assert.equal(here(s).attached?.length, 1);
  enemy(s, "01116", loose);
  s = resolve(s, { kind: "engagement" });
  assert.ok(!s.enemies.at(-1)?.aloof);
  s = resolve(s, survivorPlay("endSpots"));
  assert.ok(!here(s).attached);
  assert.ok(s.enemies[0].aloof);
});
test("Resourceful returns a Survivor card to the committing investigator, excluding Resourceful itself", () => {
  let s = duo();
  const partner = s.companions[0];
  partner.discard.push(
    { code: V.resourceful, id: "excluded" },
    { code: V.lantern, id: "item" },
    { code: "01018", id: "guardian" },
  );
  const c = give(s, V.resourceful, partner);
  s = begin(s, "investigate");
  s = reduceGame(reveal(commit(s, c.id)), { type: "resolve" });
  if (s.decision?.title === "Choose skill test result order")
    s = choose(
      s,
      s.decision.choices.find((x) => x.label.includes("Resourceful"))!.id,
    );
  assert.equal(s.decision?.title, "Resourceful");
  assert.deepEqual(
    s.decision?.choices.map((q) => q.id),
    ["item"],
  );
  s = choose(save(s), "item");
  if (s.decision?.choices.some((x) => x.id === "skip")) s = choose(s, "skip");
  assert.equal(member(s, partner.code).hand[0].id, "item");
  assert.ok(member(s, partner.code).discard.some((x) => x.id === c.id));
  assert.equal(member(s, C(4)).hand.length, 0);
});
test("Resourceful cannot recover anything on a failed test", () => {
  let s = solo();
  s.bag = ["auto_fail"];
  const c = give(s, V.resourceful);
  s.player.discard.push({ id: "item", code: V.paper });
  s = complete(commit(begin(s, "investigate"), c.id));
  assert.ok(!s.player.hand.length);
  assert.equal(s.player.discard.length, 2);
});
test("Cherished Keepsake costs nothing and soaks exactly two points of horror before defeat", () => {
  let s = play(solo(), V.keepsake);
  const id = inPlay(s, V.keepsake)!.id;
  assert.equal(s.player.resources, 10);
  s = resolve(s, { kind: "damage", horror: 3 });
  s = choose(choose(s, id), id);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.discard[0].code, V.keepsake);
});
test("Fight or Flight is fast, scales as horror changes, stacks, and expires at round end", () => {
  let s = solo();
  const combat = stats(s, "combat"),
    agility = stats(s, "agility"),
    will = stats(s, "willpower");
  s.player.horror = 2;
  s = play(s, V.flight);
  assert.equal(s.player.actions, 3);
  assert.equal(stats(s, "combat"), combat + 2);
  assert.equal(stats(s, "agility"), agility + 2);
  assert.equal(stats(s, "willpower"), will);
  s = resolve(s, { kind: "damage", horror: 1 });
  assert.equal(stats(s, "combat"), combat + 3);
  s = play(s, V.flight);
  assert.equal(stats(s, "agility"), agility + 6);
  s.encounterDeck = [C(125)];
  s = turn(s);
  assert.equal(s.round, 2);
  assert.equal(stats(s, "combat"), combat);
  assert.equal(stats(s, "agility"), agility);
});
test("A Test of Will (1) lets another investigator here cancel and exile without a skill test", () => {
  let s = duo();
  const partner = s.companions[0],
    c = give(s, V.will, partner);
  s = resolve(s, { kind: "revelation", code: C(125) });
  assert.equal(s.decision?.title, "A Test of Will");
  s = choose(save(s), partner.code + ":1");
  const owner = member(s, partner.code);
  assert.equal(owner.exiled?.[0].id, c.id);
  assert.equal(owner.resources, 9);
  assert.ok(!owner.discard.length);
  assert.ok(s.encounterDiscard.includes(C(125)));
  assert.ok(!member(s, C(4)).threats.includes(C(125)));
  assert.ok(!s.test);
  assert.ok(save(s));
});
test("A Test of Will (1) respects Peril, location and ability to pay", () => {
  let s = duo();
  give(s, V.will, s.companions[0]);
  assert.notEqual(
    resolve(s, { kind: "revelation", code: C(124) }).decision?.title,
    "A Test of Will",
  );
  s.companions[0].location = C(113) === s.player.location ? C(116) : C(113);
  assert.ok(
    resolve(s, { kind: "revelation", code: C(125) }).player.threats.includes(
      C(125),
    ),
  );
  s = solo();
  s.player.resources = 0;
  give(s, V.will);
  assert.ok(
    resolve(s, { kind: "revelation", code: C(125) }).player.threats.includes(
      C(125),
    ),
  );
});
test("Devil's Luck exiles to cancel up to 10 damage and horror in any combination", () => {
  let s = solo();
  const c = give(s, V.luck);
  s = resolve(s, { kind: "damage", damage: 7, horror: 5, direct: true });
  assert.equal(s.decision?.title, card(V.luck).name);
  assert.ok(!s.decision?.choices.some((q) => q.id === "7-5"));
  s = choose(save(s), "6-4");
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.exiled?.[0].id, c.id);
  assert.ok(save(s));
});
test("Declining Devil's Luck preserves hand and resources, and a subsequent attack can be canceled", () => {
  let s = solo();
  give(s, V.luck);
  s = choose(resolve(s, { kind: "damage", damage: 1, horror: 1 }), "skip");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.hand[0].code, V.luck);
  const foe = enemy(s, "01160");
  s = choose(
    resolve(s, { kind: "attack", id: foe.id, source: "opportunity" }),
    "1-1",
  );
  assert.equal(s.player.damage + s.player.horror, 2);
  assert.equal(s.player.exiled?.length, 1);
});

test("Madame Labranche provides two distinct fast abilities sharing one exhaustion cost", () => {
  const s = solo(),
    ally = equip(s, V.labranche);
  s.player.resources = 0;
  assert.equal(survivorControls(s).length, 2);
  let draw = begin(s, "madameDraw", undefined, ally.id);
  assert.equal(draw.player.hand.length, 1);
  assert.equal(draw.player.resources, 0);
  assert.equal(draw.player.actions, 3);
  assert.equal(draw.player.assets[0].exhausted, true);
  assert.ok(canAct(draw, "madameResource", ally.id));
  const cash = begin(s, "madameResource", undefined, ally.id);
  assert.equal(cash.player.resources, 1);
  assert.equal(cash.player.hand.length, 0);
  assert.equal(cash.player.actions, 3);
  assert.equal(cash.player.assets[0].exhausted, true);
  assert.ok(canAct(cash, "madameDraw", ally.id));
  s.player.resources = 1;
  give(s, V.lantern);
  assert.equal(survivorControls(s).length, 0);
});
test("Madame Labranche exhausts in an actual skill test player window", () => {
  let s = solo();
  const ally = equip(s, V.labranche);
  s.player.resources = 0;
  s = step(s, { type: "act", kind: "investigate" });
  for (let i = 0; i < 20 && (s.event || !s.window); i++) {
    if (s.event) s = step(s, { type: "continue", eventId: s.event.id });
    else if (s.test?.stage === "commit") s = step(s, { type: "reveal" });
    else break;
  }
  const action = fastOptions(s).find((o) => o.id.includes("madameResource"));
  assert.ok(action);
  s = step(save(s), { type: "fast", id: action.id });
  for (let i = 0; i < 20 && s.event; i++)
    s = step(s, { type: "continue", eventId: s.event.id });
  assert.ok(s.player.assets.find((a) => a.id === ally.id)?.exhausted);
  assert.equal(s.player.resources, 1);
  assert.ok(!fastOptions(s).some((o) => o.id.includes("madameDraw")));
});
test("Snare Trap exhausts and disengages a newly drawn enemy, then prevents exactly one ready", () => {
  let s = play(solo(), V.snare);
  const trap = here(s).attached?.[0];
  assert.ok(trap);
  assert.ok(canPlay(s, give(s, V.snare).id));
  s = resolve(save(s), { kind: "revelation", code: "01160" });
  assert.ok(!here(s).attached);
  const en = s.enemies[0];
  assert.ok(en.exhausted);
  assert.ok(!en.engaged);
  assert.equal(inPlay(s, V.snare)?.attachedTo, en.id);
  s = resolve(save(s), { kind: "readySuspect", target: en.id });
  assert.ok(s.enemies[0].exhausted);
  assert.ok(!inPlay(s, V.snare));
  assert.equal(s.player.discard.at(-1)?.id, trap.id);
  s = resolve(save(s), { kind: "readySuspect", target: en.id });
  assert.ok(!s.enemies[0].exhausted);
});
test("Snare Trap is discarded if its host is defeated during exhaustion", () => {
  let s = play(solo(), V.snare);
  s = resolve(s, { kind: "revelation", code: "01160" });
  s = resolve(s, { kind: "enemyDamage", id: s.enemies[0].id, amount: 2 });
  assert.ok(!s.enemies.length);
  assert.equal(s.player.discard.at(-1)?.code, V.snare);
  assert.ok(!s.player.assets.length);
});
test("Waylay tests agility against evade, defeats a non-Elite on success and leaves it alone on failure", () => {
  for (const fail of [false, true]) {
    let s = solo();
    const c = give(s, V.waylay);
    enemy(s, "01116", waiting);
    enemy(s, "01160", loose);
    assert.ok(canPlay(s, c.id));
    const target = enemy(s, "01172", waiting);
    if (fail) s.bag = ["auto_fail"];
    s = reduceGame(s, { type: "play", id: c.id });
    assert.deepEqual(
      s.decision?.choices.map((x) => x.id),
      [target.id],
    );
    s = choose(s, target.id);
    assert.equal(s.test?.skill, "agility");
    assert.equal(s.test?.difficulty, 1);
    s = complete(save(s));
    assert.equal(
      s.enemies.some((en) => en.id === target.id),
      fail,
    );
    assert.equal(s.player.resources, 7);
    assert.ok(s.player.discard.some((x) => x.code === V.waylay));
  }
});
test("A Chance Encounter (2) costs the Ally's printed resources and gains permanent control across rounds", () => {
  let s = duo();
  s.player.resources = 2;
  const q = s.companions[0];
  q.discard.push(
    { code: V.labranche, id: "affordable" },
    { code: "01018", id: "expensive" },
  );
  const c = give(s, V.chance);
  s.player.resources = 1;
  assert.ok(canPlay(s, c.id));
  s.player.resources = 2;
  s = reduceGame(s, { type: "play", id: c.id });
  assert.equal(s.player.actions, 3);
  assert.deepEqual(
    s.decision?.choices.map((x) => x.id),
    ["affordable"],
  );
  s = choose(save(s), "affordable");
  assert.equal(s.player.resources, 0);
  const ally = inPlay(s, V.labranche);
  assert.equal(ally?.borrowedFrom, q.code);
  assert.ok(!ally?.temporaryAlly);
  s.encounterDeck = [C(125), C(125)];
  s = settle(resolve(save(s), { kind: "roundEnd", actor: "scenario" }));
  assert.ok(member(s, C(4)).assets.some((a) => a.id === "affordable"));
  s = resolve(s, { kind: "discardAsset", actor: C(4), id: "affordable" });
  assert.ok(member(s, q.code).discard.some((a) => a.id === "affordable"));
});
test("Improvisation discounts the chosen X before any attack of opportunity", () => {
  let s = ready(["03006"]);
  s.player.role = "survivor";
  s.player.flags.improv = true;
  s.player.resources = 1;
  s.player.discard.push({ code: "01018", id: "cop" });
  enemy(s, "01160");
  s = play(s, V.chance);
  assert.equal(s.player.damage, 0);
  assert.equal(s.player.actions, 3);
  assert.match(s.decision!.choices[0].label, /1 resource/);
  s = choose(save(s), "cop");
  assert.equal(s.player.resources, 0);
  assert.ok(!s.player.flags.improv);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.ok(inPlay(s, "01018"));
  assert.ok(save(s).player.discard.some((c) => c.code === V.chance));
});
test("Old Book of Lore grants a reduced play for the selected Ally without spending another action", () => {
  let s = solo();
  s.player.resources = 0;
  s.player.discard.push({ code: V.labranche, id: "madame" });
  const c = give(s, V.chance);
  s = resolve(s, { kind: "lorePlay", id: c.id });
  s = choose(save(s), "madame");
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 3);
  assert.ok(inPlay(s, V.labranche));
});
test("Not without a fight! needs engagement and counts enemies engaged with its owner, even when assisting", () => {
  let s = duo();
  const q = s.companions[0];
  const c = give(s, V.fight, q),
    target = enemy(s, "01160");
  s = begin(s, "fight", undefined, target.id);
  assert.equal(canCommit(s, c.id), false);
  enemy(s, "01160", { engagedWith: q.code });
  enemy(s, "01160", { engagedWith: q.code });
  assert.equal(canCommit(s, c.id), true);
  assert.equal(commitValue(s, c.id), 3);
  s = commit(s, c.id);
  assert.equal(testValue(s), stats(s, "combat") + 3);
  s.test!.skill = "agility";
  assert.equal(commitValue(s, c.id), 3);
  s.test!.skill = "willpower";
  assert.equal(commitValue(s, c.id), 3);
  s.test!.skill = "intellect";
  assert.equal(commitValue(s, c.id), 0);
});
test("True Survivor selects exactly three Innate skills from discard and recovers fewer if necessary", () => {
  let s = solo();
  const event = give(s, V.true);
  assert.ok(canPlay(s, event.id));
  for (const [i, code] of [
    V.fight,
    V.resourceful,
    V.resourceful,
    V.fight,
    V.paper,
    "01018",
  ].entries())
    s.player.discard.push({ id: "stored" + i, code });
  s = reduceGame(s, { type: "play", id: event.id });
  assert.equal(s.decision?.choices.length, 4);
  s = choose(choose(choose(s, "stored1"), "stored0"), "stored3");
  assert.deepEqual(
    s.player.hand.map((c) => c.id),
    ["stored1", "stored0", "stored3"],
  );
  assert.equal(s.player.resources, 7);
  s = play(save(s), V.true);
  assert.equal(s.player.hand.at(-1)?.id, "stored2");
  assert.equal(s.player.hand.length, 4);
});
test("Newspaper (2) grants +2 only when investigating with no clues, and offers an additional clue on any local discovery", () => {
  let s = solo();
  const base = stats(s, "intellect");
  equip(s, V.paper);
  s = begin(s, "investigate");
  assert.equal(testValue(s), base + 2);
  s = reduceGame(reveal(s), { type: "resolve" });
  assert.equal(s.decision?.title, "Newspaper (2)");
  const declined = choose(s, "0");
  assert.equal(declined.player.clues, 1);
  s = choose(save(s), "1");
  assert.equal(s.player.clues, 2);
  assert.equal(stats(s, "intellect", "investigate"), base);
  s = resolve(s, { kind: "discover", amount: 1 });
  assert.equal(s.player.clues, 3);
  assert.ok(!s.decision);
  s = solo();
  equip(s, V.paper);
  equip(s, V.paper);
  s = choose(resolve(s, { kind: "discover", amount: 2 }), "2");
  assert.equal(s.player.clues, 4);
});
test("Newspaper (2) does not increase remote discoveries or offer choices for the last clue", () => {
  let s = solo();
  equip(s, V.paper);
  const other = s.locations.find((l) => l.code !== s.player.location)!;
  other.active = true;
  other.revealed = true;
  other.clues = 3;
  s = resolve(s, { kind: "discover", target: other.code });
  assert.equal(s.player.clues, 1);
  assert.ok(!s.decision);
  s.player.clues = 0;
  here(s).clues = 1;
  s = resolve(s, { kind: "discover" });
  assert.equal(s.player.clues, 1);
  assert.ok(!s.decision);
});
test("Infighting cancels all non-Elite attacks against its player for one enemy phase", () => {
  let s = solo();
  const c = give(s, V.infighting);
  assert.ok(canPlay(s, c.id));
  enemy(s, "01160");
  enemy(s, "01160");
  s.encounterDeck = [C(125)];
  s = turn(s);
  assert.equal(s.decision?.title, "Infighting");
  s = choose(save(s), "play");
  assert.equal(s.player.discard.at(-1)?.id, c.id);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.player.resources, 10);
  assert.equal(s.round, 2);
  s = resolve(s, {
    kind: "attack",
    id: s.enemies[0].id,
    source: "opportunity",
  });
  assert.equal(s.player.damage + s.player.horror, 2);
});
test("Infighting permits Elite attacks and never cancels attacks on a companion", () => {
  let s = duo();
  const q = s.companions[0];
  give(s, V.infighting);
  enemy(s, "01116");
  enemy(s, "01160", { engagedWith: q.code });
  s.encounterDeck = [C(125), C(125)];
  s = resolve(s, { kind: "enemyPhase", actor: "scenario" });
  s = settle(choose(s, "play"));
  assert.ok(member(s, C(4)).damage > 0);
  assert.equal(member(s, q.code).damage, 1);
});
test("Carcosa's two exiled events persist through save and are replaced independently between scenarios", () => {
  const id = "03005",
    list = STARTER_DECKS[id],
    codes = [V.will, V.luck];
  let entry = { deck: list, xp: 2 };
  for (const [i, code] of codes.entries()) {
    assert.ok(
      upgradeChoices(id, entry.deck, entry.xp).some((c) => c.code === code),
    );
    entry = buy(entry, id, code, ["01072", "01073"][i]);
  }
  assert.equal(entry.xp, 0);
  assert.ok(validCampaignDeck(id, entry.deck));
  const restored = restoreExiles(id, entry.deck, codes);
  assert.deepEqual([...restored.deck].sort(), [...list].sort());
  let s = ready([id]);
  s.player.deckList = entry.deck;
  give(s, V.will);
  give(s, V.luck);
  s = choose(resolve(s, { kind: "revelation", code: C(125) }), id + ":1");
  s = choose(resolve(s, { kind: "damage", damage: 3, direct: true }), "3-0");
  const decks = decksAfterGame(save(s), {});
  assert.deepEqual(decks[id].exiled, codes);
  assert.ok(validCampaignDeck(id, decks[id].deck));
  const next = createGame(
    "standard",
    224,
    [id],
    { [id]: decks[id].deck },
    { scenarioId: "03240" },
  );
  assert.ok(save(next));
  assert.ok(!next.player.deckList?.some((c) => codes.includes(c)));
});
