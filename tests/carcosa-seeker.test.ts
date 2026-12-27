import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame as step } from "./helpers";
import {
  act,
  choose,
  copy,
  DAISY,
  drain,
  effects,
  equip,
  finish,
  foe,
  member,
  ready,
  reveal,
  ROLAND,
  save,
  site,
  windowStep,
} from "./dunwich-scholars";
import {
  availableConnections,
  canAct,
  canCommit,
  canPlay,
  effectiveShroud,
  enemyFight,
  enemyEvade,
  fastOptions,
  location,
  playCost,
  testValue,
} from "../src/game/engine";
import { CS as C } from "../src/game/carcosaScholar";
import { validSave } from "../src/game/storage";
import { GLYPHS_NOTE, researchNotes } from "../src/game/progression";
import type { GameState } from "../src/game/types";

const NIGHT = "01172",
  TREACHERY = "01166";
function fresh(team = [DAISY]) {
  const s = ready("03200", team);
  location(s).clues = 6;
  return s;
}
function give(s: GameState, code: string) {
  const c = copy(code);
  s.player.hand.push(c);
  return c;
}
function play(s: GameState, code: string) {
  const c = give(s, code);
  assert.equal(canPlay(s, c.id), null, code + " · " + canPlay(s, c.id));
  return step(s, { type: "play", id: c.id });
}
function fast(s: GameState, needle: string) {
  const options = fastOptions(s);
  const found = options.find((o) => o.id.includes(needle));
  assert.ok(found, "No " + needle + " in " + options.map((o) => o.id));
  return windowStep(s, { type: "fast", id: found.id });
}
test("Fieldwork triggers on entering a clue location and boosts only the next skill test", () => {
  let s = fresh();
  const a = equip(s.player, C.field);
  const to = availableConnections(s)[0];
  Object.assign(site(s, to), { revealed: true, clues: 3 });
  s = choose(act(s, "move", to), "yes");
  assert.equal(s.player.assets.find((x) => x.id === a.id)?.exhausted, true);
  s = act(s, "investigate");
  assert.equal(testValue(s), 7);
  s = act(finish(s), "investigate");
  assert.equal(testValue(s), 5);
});
test("Fieldwork skips empty sites and an unused bonus expires at phase end", () => {
  let s = fresh();
  equip(s.player, C.field);
  const to = availableConnections(s)[0];
  Object.assign(site(s, to), { revealed: true, clues: 0 });
  s = act(s, "move", to);
  assert.equal(s.decision, null);
  assert.equal(s.player.assets[0].exhausted, false);
  s.player.flags.fieldwork_mythos = 2;
  assert.equal(testValue(act(s, "investigate")), 5);
});
test("Translating three intellect or wild cards uses Daisy's Tome action once and persists the research note", () => {
  let s = play(fresh(), C.glyphs);
  const id = s.player.assets[0].id;
  give(s, "01091");
  assert.match(canAct(s, "translate", id)!, /intellect/);
  for (const code of ["01090", "01093", "01090"]) {
    const c = give(s, code);
    s = choose(act(s, "translate", id), c.id);
  }
  assert.equal(s.player.actions, 0);
  assert.equal(s.player.assets.length, 0);
  assert.equal(s.player.discard.filter((c) => c.code === C.glyphs).length, 1);
  assert.equal(s.player.resources, 12);
  assert.deepEqual(researchNotes(save(s).campaign.notes), [GLYPHS_NOTE]);
});
test("Guiding Stones discovers one additional clue per full two points of success", () => {
  for (const token of ["+1", "0", "auto_fail"]) {
    let s = fresh();
    s.bag = [token];
    const a = equip(s.player, C.guiding);
    s = act(s, "investigate", undefined, a.id);
    const margin = 5 - s.test!.difficulty + Number(token);
    s = finish(s);
    assert.equal(s.player.assets[0].uses, 2);
    assert.equal(
      s.player.clues,
      token === "auto_fail" ? 0 : 1 + Math.floor(margin / 2),
    );
  }
});
test("Prophecy Foretold avoids attacks of opportunity even on failure. Success can evade one enemy", () => {
  for (const token of ["0", "auto_fail"]) {
    let s = fresh();
    s.bag = [token];
    const a = equip(s.player, C.prophecy);
    const en = foe(s, NIGHT, s.player.location, {
      engaged: true,
      engagedWith: DAISY,
    });
    s = finish(act(s, "investigate", undefined, a.id));
    if (token === "0") s = choose(s, en.id);
    assert.equal(s.player.damage + s.player.horror, 0);
    assert.equal(s.enemies[0].exhausted, token === "0");
    assert.equal(s.player.assets[0].uses, 2);
  }
});
test("In the Know investigates a non-adjacent location without moving or bypassing a locked door", () => {
  let s = fresh();
  const c = equip(s.player, C.know);
  const remote = s.locations.find(
    (l) =>
      !availableConnections(s).includes(l.code) && l.code !== s.player.location,
  )!;
  assert.ok(canAct(s, "investigate", remote.code, c.id));
  Object.assign(remote, { revealed: true, clues: 3, lockedDoor: true });
  assert.match(canAct(s, "investigate", remote.code, c.id)!, /Locked Door/);
  remote.lockedDoor = false;
  const at = s.player.location;
  s = finish(act(s, "investigate", remote.code, c.id));
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.assets[0].uses, 2);
  assert.equal(site(s, remote.code).clues, 2);
  assert.equal(s.player.location, at);
});
test("Remote investigation uses the other site for stat modifiers and ally commitments", () => {
  let s = fresh([DAISY, ROLAND, "01003"]);
  const a = equip(s.player, C.know);
  const remote = s.locations.find((l) => l.code !== s.player.location)!;
  Object.assign(remote, { revealed: true, clues: 3 });
  const c = copy("01090"),
    other = copy("01090");
  member(s, ROLAND).location = remote.code;
  member(s, ROLAND).hand = [c];
  member(s, "01003").hand = [other];
  foe(s, "12166", remote.code);
  s = act(s, "investigate", remote.code, a.id);
  assert.ok(canCommit(s, c.id));
  assert.equal(canCommit(s, other.id), false);
  assert.equal(testValue(s), 4);
});
test("No Stone Unturned searches another investigator's top six or the entire deck, and draws on their behalf", () => {
  for (const code of [C.stone, C.stone5]) {
    let s = fresh([DAISY, ROLAND]);
    const q = member(s, ROLAND);
    const sixth = (q.deck[5] = copy("01090")),
      last = (q.deck[11] = copy("01089"));
    s = choose(play(s, code), ROLAND);
    assert.equal(
      s.decision?.choices.some((o) => o.id === last.id),
      code === C.stone5,
    );
    const selected = code === C.stone5 ? last : sixth;
    s = choose(s, selected.id);
    assert.equal(member(s, ROLAND).deck.length, 11);
    assert.equal(member(s, ROLAND).hand[0].id, selected.id);
    assert.equal(member(s, DAISY).actions, code === C.stone5 ? 3 : 2);
  }
});
test("Eureka! searches top three on success and draws as the investigator performing the test", () => {
  let s = fresh([DAISY, ROLAND]);
  const c = copy(C.eureka);
  member(s, ROLAND).hand.push(c);
  const third = (s.player.deck[2] = copy("01090")),
    fourth = (s.player.deck[3] = copy("01089"));
  s = step(act(s, "investigate"), {
    type: "commit",
    id: c.id,
    actor: ROLAND,
  } as Parameters<typeof step>[1]);
  assert.deepEqual(s.test?.committed, [c.id]);
  s = finish(s);
  if (s.decision?.title === "Choose skill test result order")
    s = choose(s, "0");
  assert.ok(!s.decision?.choices.some((o) => o.id === fourth.id));
  s = choose(s, third.id);
  assert.equal(member(s, DAISY).hand[0].id, third.id);
  assert.equal(member(s, ROLAND).hand.length, 0);
});
test("Anatomical Diagrams checks remaining sanity and non-Elite status and expires on changing turns", () => {
  let s = fresh([DAISY, ROLAND]);
  const c = give(s, C.diagrams);
  foe(s, "01116");
  assert.ok(canPlay(s, c.id));
  const e = foe(s, NIGHT),
    fight = enemyFight(s, e),
    evade = enemyEvade(s, e);
  s.player.horror = 5;
  assert.match(canPlay(s, c.id)!, /sanity/);
  s.player.horror = 4;
  s = choose(step(s, { type: "play", id: c.id }), e.id);
  assert.equal(enemyFight(s, s.enemies[1]), fight - 2);
  assert.equal(enemyEvade(s, s.enemies[1]), Math.max(0, evade - 2));
  assert.equal(s.player.actions, 3);
  s = step(s, { type: "endTurn" });
  assert.equal(enemyFight(s, s.enemies[1]), fight);
});
test("Charles Ross can pay any part of another investigator’s Item and does not pay for non-Items", () => {
  let s = fresh([DAISY, ROLAND]);
  const q = member(s, ROLAND);
  equip(q, C.ross);
  s = choose(play(s, "01016"), "3");
  assert.equal(member(s, DAISY).resources, 6);
  assert.equal(member(s, ROLAND).resources, 4);
  s.player.resources = 0;
  assert.ok(canPlay(s, give(s, C.field).id));
  s = play(s, "01020");
  assert.equal(member(s, DAISY).resources, 0);
  assert.equal(member(s, ROLAND).resources, 1);
});
test("Charles Ross reduces only the next Item at the location where the ability was used", () => {
  let s = fresh([DAISY, ROLAND]);
  const a = equip(s.player, C.ross);
  s = act(s, "charlesRoss", a.id);
  assert.equal(s.player.assets[0].exhausted, true);
  assert.equal(playCost("01016", s), 3);
  assert.equal(playCost(C.field, s), 2);
  s = play(s, "01016");
  assert.equal(s.player.resources, 4);
  assert.equal(playCost("01016", s), 4);
});
test("Forewarned places a clue, cancels a revelation and discards the treachery just once", () => {
  let s = fresh();
  give(s, C.forewarned);
  s.player.clues = 1;
  s = choose(effects(s, reveal(TREACHERY)), "yes");
  assert.equal(s.player.clues, 0);
  assert.equal(location(s).clues, 7);
  assert.equal(s.test, null);
  assert.equal(s.encounterDiscard.filter((c) => c === TREACHERY).length, 1);
  assert.equal(s.player.discard[0].code, C.forewarned);
  give(s, C.forewarned);
  s = effects(s, reveal("01164"));
  assert.notEqual(s.decision?.title, "Forewarned");
});
test("Logical Reasoning requires a clue, heals another investigator, or removes their Terror", () => {
  for (const terror of [false, true]) {
    let s = fresh([DAISY, ROLAND]);
    const q = member(s, ROLAND);
    q.horror = 3;
    q.threats.push("01164");
    const c = give(s, C.reasoning);
    assert.match(canPlay(s, c.id)!, /clue/);
    s.player.clues = 1;
    s = choose(
      step(s, { type: "play", id: c.id }),
      ROLAND + (terror ? "01164" : ""),
    );
    assert.equal(member(s, ROLAND).horror, terror ? 3 : 1);
    assert.equal(member(s, ROLAND).threats.length, terror ? 0 : 1);
    assert.equal(member(s, DAISY).clues, 1);
  }
});
test("Shortcut attaches to a location and any investigator there may exhaust it to move for free", () => {
  let s = play(fresh([DAISY, ROLAND]), C.shortcut);
  const l = location(s),
    a = l.attached![0];
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, ROLAND);
  const to = availableConnections(s)[0];
  s = choose(act(s, "shortcutMove", a.id), to);
  assert.equal(site(s, l.code).attached?.[0].exhausted, true);
  assert.equal(s.player.location, to);
  assert.equal(s.player.actions, 3);
  assert.ok(canAct(s, "shortcutMove", a.id));
});
test("Guidance grants one extra action only to another unstarted investigator here", () => {
  let s = fresh([DAISY, ROLAND]);
  s = choose(play(s, C.guidance), ROLAND);
  assert.equal(member(s, ROLAND).actions, 4);
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.actions, 4);
  assert.ok(canPlay(s, give(s, C.guidance).id));
});
test("Guidance and Ace in the Hole stack above six actions and survive a save with either investigator selected", () => {
  const SKIDS = "01003";
  let s = fresh([DAISY, SKIDS]);
  for (let i = 0; i < 2; i++) s = choose(play(s, C.guidance), SKIDS);
  s = step(s, { type: "endTurn" });
  assert.equal(s.player.code, SKIDS);
  s = play(s, "02266");
  assert.equal(s.player.actions, 8);
  s = save(s);
  const malformed = structuredClone(s);
  malformed.player.actions = 100;
  assert.equal(validSave(malformed), false);
  [s.player, s.companions[0]] = [s.companions[0], s.player];
  assert.equal(member(save(s), SKIDS).actions, 8);
  s.companions[0].actions = -1;
  assert.equal(validSave(s), false);
});
test("Arcane Insight lowers shroud once per turn, then can be spent by the non-active investigator in a Fast window", () => {
  let s = fresh([DAISY, ROLAND]);
  const a = equip(s.player, C.insight);
  const base = effectiveShroud(location(s));
  s = act(s, "arcaneInsight", a.id);
  assert.equal(effectiveShroud(location(s)), Math.max(0, base - 2));
  assert.match(canAct(s, "arcaneInsight", a.id)!, /once/);
  s = step(s, { type: "endTurn" });
  assert.equal(effectiveShroud(location(s)), base);
  s = windowStep(s, { type: "act", kind: "investigate" });
  while (s.window && !s.window.test) s = windowStep(s, { type: "passWindow" });
  s = fast(s, "arcaneInsight");
  assert.equal(member(s, DAISY).assets[0].uses, 1);
  assert.equal(
    s.window?.test?.difficulty ?? s.test?.difficulty,
    Math.max(0, base - 2),
  );
  assert.equal(effectiveShroud(location(s)), Math.max(0, base - 2));
});
test("Eidetic Memory copies an Insight across locations, pays its cost and removes both cards", () => {
  let s = fresh([DAISY, ROLAND]);
  const remote = member(s, ROLAND);
  remote.location = availableConnections(s)[0];
  remote.discard.push(copy(C.field), copy(C.stone));
  const c = remote.discard[1];
  s = choose(play(s, C.memory), c.id);
  s = choose(s, DAISY);
  s = drain(s);
  assert.equal(member(s, DAISY).resources, 5);
  assert.equal(member(s, DAISY).actions, 2);
  assert.equal(member(s, ROLAND).removed?.[0].code, C.stone);
  assert.equal(member(s, DAISY).removed?.[0].code, C.memory);
  assert.equal(member(s, DAISY).discard.length, 0);
});
test("Eidetic Memory copies both printings of Evidence! and uses the turn's defeated health total", () => {
  for (const c of ["01022", "60120"]) {
    let s = fresh([DAISY, ROLAND]);
    member(s, ROLAND).discard.push(copy(c));
    give(s, C.memory);
    const en = foe(s, "01116");
    s = choose(
      effects(s, { kind: "enemyDamage", id: en.id, amount: 10 }),
      "copy",
    );
    assert.equal(s.player.clues, c === "01022" ? 1 : 2);
    assert.equal(s.player.resources, 6);
    assert.equal(member(s, ROLAND).removed?.[0].code, c);
    assert.equal(s.player.removed?.[0].code, C.memory);
  }
});
test("Eidetic Memory can copy a legal Insight as an enemy enters or attacks", () => {
  for (const code of ["12036", "12022", "60124"]) {
    let s = fresh();
    s.player.discard.push(copy(code));
    give(s, C.memory);
    if (code === "12036") s = effects(s, reveal("01159"));
    else {
      const en = foe(s, "01172", s.player.location, {
        engaged: true,
        engagedWith: DAISY,
      });
      s = effects(s, { kind: "attack", id: en.id, source: "enemy" });
    }
    s = choose(s, "copy");
    assert.equal(s.player.resources, 6);
    if (code === "12036") assert.equal(s.player.hand.length, 2);
    else assert.equal(s.player.clues, code === "12022" ? 1 : 2);
    assert.deepEqual(
      s.player.removed?.map((c) => c.code),
      [code, C.memory],
    );
  }
});
test("Sure Gamble can be copied from a discard pile only after revealing a negative token", () => {
  let s = fresh();
  give(s, C.memory);
  s.player.discard.push(copy("01056"));
  s.bag = ["-4"];
  s = step(act(s, "investigate"), { type: "reveal" });
  s = choose(s, "copy:0");
  assert.equal(s.test?.modifier, 4);
  assert.equal(s.player.resources, 5);
  assert.deepEqual(
    s.player.removed?.map((x) => x.code),
    ["01056", C.memory],
  );
});
test("Eidetic Memory can also copy Forewarned in the draw window", () => {
  let s = fresh();
  s.player.clues = 1;
  s.player.discard = [copy(C.forewarned)];
  give(s, C.memory);
  s = choose(effects(s, reveal(TREACHERY)), "copy");
  assert.deepEqual(
    s.player.removed?.map((c) => c.code),
    [C.forewarned, C.memory],
  );
  assert.equal(s.player.clues, 0);
  assert.equal(s.test, null);
});
