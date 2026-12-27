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
  site,
} from "./dunwich-scholars";
import {
  availableConnections,
  canAct,
  canPlay,
  commitValue,
  enemyEvade,
  enemyFight,
  location,
  playCost,
  successChance,
  testValue,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { actCode } from "../src/game/scenario";
import { organist, paris, parisDoom } from "../src/game/phantom";
import { P, parisPairs } from "../src/game/phantomBoard";
import { CS } from "../src/game/carcosaScholar";
import { validSave } from "../src/game/storage";
import type { Difficulty, GameState } from "../src/game/types";
function start(
  conviction = false,
  team = [DAISY],
  difficulty: Difficulty = "easy",
) {
  const s = ready(P.scenario, team, difficulty);
  s.campaign.carcosa!.conviction = Number(conviction);
  return s;
}
function visit(s: GameState, c: string, n = 1) {
  const pair = parisPairs.find((pair) => pair.includes(c));
  if (pair) s.locations.find((l) => pair.includes(l.code))!.code = c;
  s.player.location = c;
  Object.assign(location(s), { revealed: true, clues: n });
  return s;
}
function settle(s: GameState) {
  let i = 0;
  while (s.decision && i++ < 10) s = choose(s, s.decision.choices[0].id);
  assert.ok(i < 10);
  return s;
}
function find(conviction = false) {
  let s = start(conviction);
  s.player.clues = 2;
  return settle(act(s, "parisAdvance"));
}
test("Paris selects exactly one of each variant pair and the act faces follow the conviction balance", () => {
  for (const hunt of [true, false]) {
    const s = start(hunt);
    assert.equal(s.locations.length, 10);
    assert.ok(
      parisPairs.every(
        (pair) => s.locations.filter((l) => pair.includes(l.code)).length === 1,
      ),
    );
    assert.equal(s.player.location, P.start);
    assert.equal(actCode(s), hunt ? "03205" : "03204");
    assert.equal(actCode(s, 2), hunt ? "03207" : "03206");
    assert.equal(save(s).scenarioId, P.scenario);
  }
});
test("Paying for the lead or timing out reverses both Organist spawns. The timeout costs everyone 2 horror", () => {
  for (const hunt of [true, false]) {
    let s = find(hunt);
    assert.equal(s.act, 2);
    assert.equal(organist(s)?.code, hunt ? P.hunter : P.aloof);
    assert.equal(organist(s)?.location === P.start, !hunt);
    assert.equal(s.player.actions, 3);
    assert.equal(s.player.clues, 0);
    assert.equal(s.player.horror, 0);
    s = settle(effects(start(hunt, [DAISY, ROLAND]), paris("timeout")));
    assert.equal(organist(s)?.location === P.start, hunt);
    assert.equal(s.player.horror, 2);
    assert.equal(s.companions[0].horror, 2);
  }
});
test("Three doom at round end advances the conspiracy automatically before the next mythos", () => {
  let s = start(true);
  s.doom = 3;
  s.encounterDeck = [P.frozen, P.soul];
  s = effects(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(s.act, 2);
  assert.equal(s.player.horror, 2);
  assert.equal(organist(s)?.code, P.hunter);
});
test("Pursuing Shadows places clues for successful attacks, caps the group reaction, and finishes at three clues", () => {
  for (const intruded of [true, false]) {
    let s = find();
    s.campaign.carcosa!.intruded = intruded;
    const en = organist(s)!;
    s = act(s, "engage", en.id);
    s.player.clues = 4;
    s.bag = ["+1"];
    s = finish(act(s, "fight", en.id));
    s = choose(s, DAISY);
    assert.equal(organist(s)?.clues, 1);
    assert.equal(organist(s)?.damage, 0);
    s = finish(act(s, "fight", en.id));
    assert.equal(s.decision, null);
    assert.equal(organist(s)?.clues, 1);
    for (let i = 0; i < 2; i++) {
      delete s.flags.organClues;
      s.player.actions = 3;
      s = choose(finish(act(s, "fight", en.id)), DAISY);
    }
    assert.equal(save(s).campaign.result, intruded ? "parisR2" : "parisR1");
  }
});
test("Stalked by Shadows spends one group clue per player once per round to evade or place doom", () => {
  for (const id of ["doom", "evade"]) {
    let s = find(true);
    s.player.clues = 3;
    s = settle(choose(act(s, "parisStalked"), id));
    assert.equal(s.player.clues, 2);
    assert.equal(s.doom, id === "doom" ? 1 : 0);
    assert.equal(organist(s)?.exhausted, id === "evade");
    assert.match(canAct(s, "parisStalked")!, /round/);
  }
});
test("Other doom subtracts from the agenda only under Conviction, while the skull token still counts every doom", () => {
  for (const hunt of [true, false]) {
    let s = start(hunt, [DAISY], "hard");
    foe(s, RATS, P.theatre, { doom: 2 });
    s.doom = 4;
    assert.equal(totalDoom(s), 6);
    assert.equal(parisDoom(s), hunt ? 2 : 6);
    assert.equal(tokenModifier(s, "skull", s.player), -6);
    s = doom(s, 1);
    assert.equal(s.agenda, hunt ? 1 : 2);
  }
});
test("Each new night disengages investigators, optionally moves them and checks whether Jordan was slain", () => {
  for (const slain of [true, false]) {
    let s = start();
    s.campaign.carcosa!.vipSlain = slain ? ["03066b"] : [];
    foe(s, RATS, P.start, { engaged: true, engagedWith: DAISY });
    s = doom(s, 6);
    s = choose(s, P.gardens);
    assert.equal(s.player.location, P.gardens);
    assert.equal(s.enemies[0].engaged, false);
    s = choose(doom(s, 5), "stay");
    assert.equal(s.agenda, 3);
    assert.equal(
      s.enemies.some((e) => e.code === "03066b"),
      !slain,
    );
    s = doom(s, 5);
    assert.equal(save(s).campaign.result, "parisR3");
  }
  let s = start(true);
  s.act = 2;
  s.agenda = 3;
  s = doom(s, 5);
  assert.equal(s.campaign.result, "parisR1");
});
test("The hunting Organist moves twice if still unengaged but then cannot attack this phase", () => {
  let s = visit(start(true), P.start);
  s.phase = "enemy";
  s.act = 2;
  const en = foe(s, P.hunter, P.theatre);
  s = effects(s, { kind: "hunt", id: en.id, actor: "scenario" });
  assert.equal(organist(s)?.location, P.start);
  assert.equal(s.flags.parisDouble, true);
  s = effects(s, { kind: "attack", id: en.id, source: "enemy" });
  assert.equal(s.player.horror, 0);
  delete s.flags.parisDouble;
  s = effects(s, { kind: "attack", id: en.id, source: "enemy" });
  assert.equal(s.player.horror, 3);
});
test("The aloof Organist disengages without moving or flees from an unengaged location", () => {
  let s = find();
  const id = organist(s)!.id;
  s = act(s, "engage", id);
  s = effects(s, paris("flee", { id }));
  assert.equal(organist(s)?.engaged, false);
  assert.equal(organist(s)?.location, P.start);
  s = settle(effects(s, paris("flee", { id })));
  assert.notEqual(organist(s)?.location, P.start);
});
test("Montparnasse converts printed willpower icons without spending actions and rejects repeated payments", () => {
  let s = start();
  const c = copy("01089");
  s.player.hand = [c, copy(c.code)];
  s = act(s, "parisDiscard", c.id);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.discard[0].id, c.id);
  assert.ok(canAct(s, "parisDiscard", s.player.hand[0].id));
});
test("Montmartre either plays a paid asset from another revealed deck or restores a supply", () => {
  let s = visit(start(false, [DAISY, ROLAND]), P.look);
  const card = copy("01030");
  s.companions[0].deck.unshift(card);
  s = choose(act(s, "parisLook"), ROLAND);
  assert.equal(s.player.assets[0].id, card.id);
  assert.equal(s.player.assets[0].borrowedFrom, ROLAND);
  assert.equal(s.player.resources, 6);
  assert.ok(canAct(s, "parisLook"));
  s = visit(start(), P.refill);
  const item = equip(s.player, "02264", { uses: 1 });
  s = act(s, "parisRefill", item.id);
  assert.equal(s.player.assets[0].uses, 2);
  assert.equal(s.player.resources, 6);
  assert.ok(canAct(s, "parisRefill", item.id));
});
test("Grand Guignol preserves weaknesses while replacing normal cards or deals 2 horror", () => {
  for (const id of ["horror", "shuffle"]) {
    let s = start();
    s.player.location = P.station;
    const weak = copy("03142");
    s.player.hand = [weak, copy("01089")];
    s = choose(act(s, "move", P.theatre), id);
    assert.equal(s.player.horror, id === "horror" ? 2 : 0);
    assert.equal(s.player.hand.length, 2);
    assert.ok(s.player.hand.some((c) => c.id === weak.id));
  }
});
test("The Opéra doubles only committed icons or only the base skill before applying modifiers", () => {
  for (const c of [P.icons, P.base]) {
    let s = visit(start(), c);
    equip(s.player, "01033");
    const skill = copy("01090");
    s.player.hand = [skill];
    s = act(s, "investigate");
    assert.equal(testValue(s), c === P.icons ? 6 : 11);
    assert.equal(commitValue(s, skill.id), c === P.icons ? 4 : 2);
  }
});
test("Rail travel costs 1 resource, the Cemetery prevents departure after success and Le Marais applies its alternate restrictions", () => {
  let s = visit(start(), P.station);
  s = act(s, "parisRail", P.cathedral);
  assert.equal(s.player.resources, 6);
  assert.equal(s.player.location, P.cathedral);
  s = visit(start(), P.cemetery);
  s = finish(act(s, "investigate"));
  assert.match(canAct(s, "move", P.cathedral)!, /leave/);
  s = visit(start(), P.stay);
  s.player.location = P.cathedral;
  s = act(s, "move", P.stay);
  assert.match(canAct(s, "move", P.cathedral)!, /leave/);
  s = visit(start(), P.draw);
  s = choose(act(s, "resource"), "use");
  assert.equal(s.player.hand.length, 1);
  assert.equal(s.flags.parisDraw, true);
});
test("In the Know can investigate the Cemetery remotely without preventing departure from Montparnasse", () => {
  let s = start();
  Object.assign(site(s, P.cemetery), { revealed: true, clues: 2 });
  const a = equip(s.player, "03027");
  s = finish(act(s, "investigate", P.cemetery, a.id));
  assert.equal(s.player.clues, 1);
  assert.equal(canAct(s, "move", P.gardens), null);
});
test("Notre-Dame modifies enemies and allows one willpower test per game. Stealthy Byakhee loses fight when exhausted", () => {
  let s = visit(start(), P.cathedral);
  const en = foe(s, P.stealth);
  assert.equal(enemyFight(s, en), 4);
  assert.equal(enemyEvade(s, en), 4);
  en.exhausted = true;
  assert.equal(enemyFight(s, en), 1);
  s.bag = ["+3"];
  s = choose(finish(act(s, "parisCathedral")), "doom");
  assert.equal(s.doom, 1);
  assert.ok(canAct(s, "parisCathedral"));
});
test("The Canal can move an evaded foe and the Gardens create a direct link for moving Byakhee", () => {
  let s = visit(start(), P.canal);
  const en = foe(s, RATS, P.canal, { engaged: true, engagedWith: DAISY });
  s.bag = ["+1"];
  s = choose(finish(act(s, "evade", en.id)), P.cemetery);
  assert.equal(s.enemies[0].location, P.cemetery);
  assert.equal(s.player.flags.parisCanal, true);
  s = visit(start(), P.gardens);
  const hunter = foe(s, P.stealth, P.cemetery);
  assert.ok(availableConnections(s, P.cemetery, hunter).includes(P.gardens));
  assert.ok(!availableConnections(s, P.cemetery).includes(P.gardens));
  s = effects(s, { kind: "hunt", id: hunter.id });
  assert.equal(s.enemies[0].location, P.gardens);
});
test("Torturous Chords adds costs, tracks independent counters on plays and returns to discard at zero", () => {
  let s = start();
  s = finish(effects(s, reveal(P.chords)));
  assert.deepEqual(s.player.chords, [2]);
  assert.ok(!s.encounterDiscard.includes(P.chords));
  for (let n = 0; n < 2; n++) {
    const card = copy("01030");
    s.player.hand.push(card);
    assert.equal(playCost(card.code, s), 2);
    assert.equal(canPlay(s, card.id), null);
    s = step(s, { type: "play", id: card.id });
  }
  assert.equal(s.player.resources, 3);
  assert.ok(!s.player.threats.includes(P.chords));
  assert.ok(s.encounterDiscard.includes(P.chords));
  assert.equal(playCost("01030", s), 1);
});
test("Logical Reasoning can discard a specific copy of Torturous Chords and preserve the remaining surcharge", () => {
  let s = start();
  s.player.clues = 1;
  s = finish(effects(s, reveal(P.chords)));
  s.bag = ["-2"];
  s = finish(effects(s, reveal(P.chords)));
  assert.deepEqual(save(s).player.chords, [2, 4]);
  const invalid = structuredClone(s);
  invalid.player.chords = [2];
  assert.equal(validSave(invalid), false);
  const event = copy(CS.reasoning);
  s.player.hand.push(event);
  s = step(s, { type: "play", id: event.id });
  s = choose(s, DAISY + P.chords + "-1");
  assert.deepEqual(save(s).player.chords, [1]);
  assert.equal(playCost("01030", s), 2);
  assert.equal(s.encounterDiscard.filter((c) => c === P.chords).length, 1);
});
test("Frozen in Fear taxes the first move and discards only on a successful end-turn willpower test", () => {
  let s = effects(start(), reveal(P.frozen));
  s = act(s, "move", P.station);
  assert.equal(s.player.actions, 1);
  s = act(s, "move", P.start);
  assert.equal(s.player.actions, 0);
  s = effects(s, { kind: "forcedEndTurn" });
  assert.equal(s.test?.source, P.frozen);
  s = finish(s);
  assert.ok(!s.player.threats.includes(P.frozen));
  assert.ok(s.encounterDiscard.includes(P.frozen));
});
test("Twin Suns, Lost Soul and Deadly Fate resolve each failure branch", () => {
  let s = start();
  s.doom = 1;
  s.bag = ["-2"];
  s = choose(finish(effects(s, reveal(P.suns))), "remove");
  assert.equal(s.doom, 0);
  for (const conviction of [true, false]) {
    let s = start(conviction);
    s.bag = ["auto_fail"];
    s = effects(s, reveal(P.soul));
    assert.equal(s.test?.skill, conviction ? "willpower" : "intellect");
    assert.equal(s.test?.difficulty, conviction ? 5 : 3);
    s = finish(s);
    assert.equal(s.player.damage, 2);
  }
  for (const id of ["attack", "draw", "none"]) {
    let s = start();
    s.bag = ["-2"];
    s.encounterDeck = id === "none" ? [P.soul] : [P.soul, P.stealth];
    s = finish(effects(s, reveal(P.fate)));
    if (id !== "none") s = choose(s, id);
    assert.equal(s.enemies.length, id === "draw" ? 1 : 0);
    assert.equal(s.player.horror, id === "draw" ? 0 : 1);
    assert.equal(s.player.damage, id === "attack" ? 2 : 0);
  }
});
test("Deadly Fate attacks from the discard. Dodge is legal but Counterpunch cannot target that enemy", () => {
  let s = start();
  s.bag = ["-2"];
  s.player.hand.push(copy("60122"), copy("01023"));
  s.encounterDeck = [P.stealth, P.suns];
  s = choose(finish(effects(s, reveal(P.fate))), "attack");
  assert.equal(s.decision?.title, "Dodge");
  assert.equal(s.enemies.length, 0);
  assert.ok(s.encounterDiscard.includes(P.stealth));
  s = choose(s, DAISY);
  assert.equal(s.player.damage + s.player.horror, 0);
  assert.equal(s.player.hand[0].code, "60122");
});
test("Tablet cancels committed skill icons and effects. Cultist moves unengaged Byakhees and elder thing drains resources by margin", () => {
  let s = start();
  const c = copy("01090");
  s.player.hand = [c];
  s.bag = ["tablet"];
  s = act(s, "investigate");
  s = step(s, { type: "commit", id: c.id });
  assert.equal(successChance(s, testValue(s), 3), 0);
  s = finish(s);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.clues, 1);
  s = start(true, [DAISY], "hard");
  foe(s, P.stealth, P.theatre);
  s.bag = ["cultist"];
  s = finish(
    effects(s, {
      kind: "test",
      skill: "intellect",
      difficulty: 1,
      title: "Paris",
    }),
  );
  assert.equal(s.enemies[0].location, P.station);
  s.bag = ["elder_thing"];
  s = finish(
    effects(s, {
      kind: "test",
      skill: "intellect",
      difficulty: 4,
      title: "Paris",
    }),
  );
  assert.equal(s.player.resources, 5);
});
