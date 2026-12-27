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
  effectiveShroud,
  enemyEvade,
  enemyFight,
  enemyHealth,
  location,
  playCost,
  sanity,
  stats,
  testValue,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { ECHO as E, SOCIETY } from "../src/game/echoesBoard";
import { archive } from "../src/game/echoes";
import type { Difficulty, GameState } from "../src/game/types";
const start = (team = [DAISY], difficulty: Difficulty = "easy") =>
  ready(E.scenario, team, difficulty);
function visit(s: GameState, c: string, n = 1) {
  s.player.location = c;
  Object.assign(site(s, c), { revealed: true, clues: n });
  return s;
}
function startThird(s = start()) {
  s.player.clues = 7 * s.partyOrder.length;
  s = act(s, "echoAdvance");
  s = act(s, "echoAdvance");
  return choose(s, DAISY);
}
test("Echoes starts in Entry Hall, every room connects to the appropriate floor hub, and the library is set aside", () => {
  const s = start();
  assert.equal(s.player.location, E.entry);
  assert.equal(s.locations.length, 13);
  assert.equal(site(s, E.hidden).active, false);
  assert.ok(availableConnections(s).includes(E.second));
  assert.ok(!availableConnections(s).includes(E.third));
  assert.ok(availableConnections(s, E.second).includes(E.third));
  assert.ok(!availableConnections(s, E.meeting).includes(E.library));
  assert.equal(save(s).scenarioId, E.scenario);
});
test("Agenda checks proceed in mythos without free doom, then Seekers steal clues even while exhausted", () => {
  let s = start();
  s.encounterDeck = [E.seeker, E.astray];
  s = effects(s, { kind: "startMythos", actor: "scenario" });
  assert.equal(totalDoom(s), 0);
  assert.equal(s.decision?.title, "Seeker of Carcosa");
  s = choose(s, E.library);
  assert.equal(s.phase, "investigation");
  assert.equal(s.enemies[0].doom, 1);
  assert.equal(site(s, E.library).clues, 1);
  assert.ok(site(s, E.library).revealed);
  assert.ok(s.enemies[0].aloof);
  s.enemies[0].exhausted = true;
  s.phase = "mythos";
  site(s, E.library).clues = 0;
  s = effects(s, { kind: "investigation", actor: "scenario" });
  assert.equal(s.enemies[0].doom, 2);
  assert.equal(s.agenda, 1);
  s = effects(s, { kind: "archiveThreshold" });
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
});
test("Seeker spawns only at empty Historical Society sites. Other enemy clue transfers also become doom", () => {
  let s = visit(start(), E.records);
  const en = foe(s, "03099", E.reading, { clues: 2 });
  s = effects(s, reveal(E.seeker));
  assert.ok(
    s.decision!.choices.every(
      (c) => SOCIETY.includes(c.id) && ![E.reading, E.records].includes(c.id),
    ),
  );
  s = choose(s, E.museum);
  assert.ok(site(s, E.museum).revealed);
  assert.equal(s.enemies.find((x) => x.id === en.id)?.doom, 2);
  assert.equal(s.enemies.find((x) => x.id === en.id)?.clues, undefined);
});
test("Agendas reshuffle discards, spawn the Oathspeaker and check the campaign's slain VIPs before R4", () => {
  for (const slain of [false, true]) {
    let s = start([DAISY, ROLAND]);
    s.campaign.carcosa!.vipSlain = slain ? ["03068b"] : [];
    s.encounterDiscard = [E.astray];
    s = doom(s, 2);
    assert.equal(s.agenda, 2);
    assert.equal(s.encounterDiscard.length, 0);
    s = doom(s, 2);
    assert.equal(s.agenda, 3);
    const en = s.enemies.find((e) => e.code === E.oath)!;
    assert.equal(en.location, E.entry);
    assert.equal(enemyHealth(s, en), 10);
    assert.equal(
      s.enemies.some((e) => e.code === "03068b"),
      !slain,
    );
    s = effects(s, { kind: "enemyDamage", id: en.id, amount: 12 });
    assert.equal(s.enemies.find((e) => e.id === en.id)?.damage, 0);
    s = doom(s, 3);
    assert.equal(save(s).campaign.result, "echoesR4");
  }
});
test("Led Astray can surrender an investigator clue to a Cultist or advance the agenda immediately", () => {
  let s = start();
  const en = foe(s, E.seeker);
  s.player.clues = 1;
  s = effects(s, reveal(E.astray));
  assert.equal(s.peril, DAISY);
  s = choose(s, en.id);
  assert.equal(s.player.clues, 0);
  assert.equal(s.enemies[0].doom, 1);
  s = choose(effects(s, reveal(E.astray)), "doom");
  assert.equal(s.agenda, 2);
  assert.equal(totalDoom(s), 0);
});
test("The Cult's Search transfers doom only from Cultists to the agenda, or draws a Cultist from discard", () => {
  let s = start();
  s.agenda = 3;
  foe(s, E.seeker, E.office, { doom: 1 });
  foe(s, RATS, E.entry, { doom: 1 });
  s = effects(s, reveal(E.search));
  assert.equal(s.doom, 1);
  assert.ok(!s.enemies[0].doom);
  assert.equal(s.enemies[1].doom, 1);
  s = start();
  s.encounterDeck = [E.astray];
  s.encounterDiscard = [E.seeker];
  s = choose(effects(s, reveal(E.search)), E.seeker);
  s = choose(s, E.reading);
  assert.equal(s.enemies[0].code, E.seeker);
  assert.ok(!s.encounterDiscard.includes(E.seeker));
});
test("Both search acts replenish only revealed Historical Society clues and cap each location at its printed value", () => {
  let s = start([DAISY, ROLAND]);
  s.player.clues = 8;
  for (const c of [E.reading, E.library])
    Object.assign(site(s, c), { revealed: true, clues: 0 });
  s = act(s, "echoAdvance");
  assert.equal(site(s, E.reading).clues, 1);
  assert.equal(site(s, E.library).clues, 2);
  assert.equal(site(s, E.office).clues, 0);
  assert.equal(s.player.actions, 3);
  s = act(s, "echoAdvance");
  assert.equal(site(s, E.library).clues, 4);
  assert.equal(site(s, E.reading).clues, 1);
  assert.ok(site(s, E.hidden).active);
  s = choose(s, ROLAND);
  assert.ok(member(s, ROLAND).assets.some((a) => a.code === E.peabody));
  assert.match(canAct(s, "echoAdvance")!, /inside/);
  save(s);
});
test("Peabody opens only the selected passage until he readies. Enemies treat the Hidden Library as a passage automatically", () => {
  let s = startThird();
  assert.ok(availableConnections(s, E.meeting).includes(E.office));
  assert.ok(!availableConnections(s, E.library).includes(E.hidden));
  assert.ok(
    availableConnections(s, E.library, foe(s, RATS, E.second)).includes(
      E.hidden,
    ),
  );
  s = choose(act(s, "echoPeabody"), E.hidden);
  assert.equal(effectiveShroud(site(s, E.hidden)), 3);
  assert.ok(availableConnections(s, E.meeting).includes(E.hidden));
  assert.match(canAct(s, "echoPeabody")!, /exhausted/);
  s = act(s, "move", E.meeting);
  s = act(s, "move", E.hidden);
  assert.equal(s.player.location, E.hidden);
  assert.equal(location(s).clues, 3);
  s.player.assets[0].exhausted = false;
  s = effects(s, { kind: "gain", amount: 1 });
  assert.equal(s.echoes?.passage, undefined);
  assert.equal(effectiveShroud(location(s)), 4);
  assert.ok(!availableConnections(s).includes(E.meeting));
});
for (const ending of ["take", "leave"])
  test(
    "Hidden Library advancement requires the full local clue payment then allows " +
      ending,
    () => {
      let s = startThird();
      assert.ok(canAct(s, "echoAdvance"));
      s = visit(s, E.hidden);
      s = act(s, "echoAdvance");
      assert.equal(s.player.clues, 0);
      s = choose(s, ending);
      assert.equal(
        save(s).campaign.result,
        ending === "take" ? "echoesR1" : "echoesR2",
      );
      assert.equal(
        !!s.campaign.storyCards?.[DAISY]?.includes(E.clasp),
        ending === "take",
      );
    },
  );
test("Oathspeaker offers the ready-or-doom decision, becomes vulnerable in act 3 and awards the cloak on R3", () => {
  let s = startThird();
  const en = foe(s, E.oath, E.entry, { exhausted: true });
  s = choose(effects(s, archive("oath", { id: en.id })), "doom");
  assert.equal(s.enemies[0].doom, 1);
  s = choose(effects(s, archive("oath", { id: en.id })), "ready");
  assert.equal(s.enemies[0].exhausted, false);
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 5 });
  assert.equal(save(s).campaign.result, "echoesR3");
  assert.ok(s.campaign.storyCards?.[DAISY].includes(E.cloak));
});
test("Meeting Room exhausts the chosen Ally and Quiet Halls restore clues only after fully exhausting the board", () => {
  let s = visit(start(), E.meeting, 2);
  const ally = equip(s.player, "01021");
  s = act(s, "echoAlly", ally.id);
  assert.equal(s.player.clues, 1);
  assert.equal(s.player.assets[0].exhausted, true);
  s.player.assets[0].exhausted = false;
  assert.match(canAct(s, "echoAlly", ally.id)!, /round/);
  s = visit(s, E.second, 0);
  assert.ok(canAct(s, "echoHalls"));
  for (const l of s.locations)
    if (l.active) {
      l.revealed = true;
      l.clues = 0;
    }
  s = act(s, "echoHalls");
  assert.equal(location(s).clues, 1);
});
test("Record Offices modify enemy stats, museums cap intellect, and Peabody reduces his own office's shroud", () => {
  for (const c of [E.records, E.records2]) {
    const s = visit(start(), c);
    const en = foe(s, RATS);
    assert.equal(enemyFight(s, en), 2);
    assert.equal(enemyEvade(s, en), 4);
  }
  for (const c of [E.museum, E.museum2]) {
    let s = visit(start(), c);
    equip(s.player, "01033");
    s = act(s, "investigate");
    assert.equal(testValue(s), 5);
  }
  let s = visit(startThird(), E.office);
  s = effects(s, { kind: "gain", amount: 1 });
  assert.equal(effectiveShroud(location(s)), 2);
  s = choose(act(s, "echoPeabody"), E.office);
  assert.equal(effectiveShroud(location(s)), 1);
});
test("Reading Room converts enemy doom instead of discovering and the historical libraries offer a once-per-round extra clue", () => {
  let s = visit(start(), E.reading);
  const en = foe(s, E.seeker, E.library, { doom: 2 });
  s = finish(act(s, "echoReading"));
  s = choose(s, en.id);
  assert.equal(s.player.clues, 1);
  assert.equal(location(s).clues, 1);
  assert.equal(s.enemies[0].doom, 1);
  assert.match(canAct(s, "echoReading")!, /round/);
  for (const c of [E.library, E.library2]) {
    s = visit(start(), c, 4);
    s = choose(finish(act(s, "investigate")), "use");
    assert.equal(s.player.clues, 2);
    assert.equal(s.player.horror, 2);
    s = finish(act(s, "investigate"));
    assert.equal(s.player.clues, 3);
    assert.equal(s.decision, null);
  }
});
test("Clasp taxes other cards only while held. The Tattered Cloak changes sanity and three stats at low remaining sanity", () => {
  let s = start();
  const clasp = copy(E.clasp),
    cloak = copy(E.cloak);
  s.player.deck = [clasp, cloak];
  s = effects(s, { kind: "draw", amount: 2 });
  assert.equal(playCost(E.clasp, s), 1);
  assert.equal(playCost(E.cloak, s), 3);
  assert.equal(canPlay(s, clasp.id), null);
  s = step(s, { type: "play", id: clasp.id });
  assert.equal(playCost(E.cloak, s), 2);
  s = step(s, { type: "play", id: cloak.id });
  assert.equal(sanity(s), 8);
  assert.equal(stats(s, "willpower"), 3);
  s.player.horror = 5;
  assert.equal(stats(s, "willpower"), 4);
  assert.equal(stats(s, "agility"), 3);
  assert.equal(stats(s, "combat"), 3);
  assert.equal(stats(s, "intellect"), 5);
});
test("Echoes symbols count enemy doom only and apply the other penalties on failure or unconditionally on hard", () => {
  for (const difficulty of ["easy", "hard"] as const) {
    let s = start([DAISY], difficulty);
    s.doom = 1;
    foe(s, E.seeker, E.entry, { doom: 1 });
    foe(s, E.seeker, E.office, { doom: 2 });
    assert.equal(
      tokenModifier(s, "skull", s.player),
      difficulty === "hard" ? -3 : -2,
    );
    s.player.hand = [copy("01088")];
    for (const token of ["cultist", "tablet", "elder_thing"]) {
      s.bag = [token];
      s = finish(
        effects(s, {
          kind: "test",
          title: "Archives",
          skill: "intellect",
          difficulty: difficulty === "hard" ? 1 : 4,
        }),
      );
    }
    assert.equal(s.enemies[0].doom, 2);
    assert.equal(s.player.hand.length, 0);
    assert.equal(s.player.horror, 1);
  }
});
