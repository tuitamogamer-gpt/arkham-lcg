import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame as step } from "./helpers";
import {
  act,
  choose,
  DAISY,
  doom,
  drain,
  effects,
  foe,
  ready,
  save,
  site,
} from "./dunwich-scholars";
import { continueCampaign } from "../src/game/engine";
import { actCode } from "../src/game/scenario";
import { K } from "../src/game/lastKingBoard";
import { ECHO as E } from "../src/game/echoesBoard";
import { OATH as O } from "../src/game/oathBoard";
import { P } from "../src/game/phantomBoard";
import type { GameState } from "../src/game/types";

function proceed(s: GameState, code: string) {
  assert.equal(s.status, "resolution", s.decision?.title || "Resolution");
  s = save(continueCampaign(save(s), {}, 123));
  assert.equal(s.scenarioId, code);
  s = step(s, { type: "continueIntroduction", page: "campaign" });
  s = step(s, { type: "continueIntroduction", page: "scenario" });
  while (s.status === "mulligan")
    s = step(save(s), { type: "mulligan", ids: [] });
  return save(s);
}
function aboard(s: GameState, c: string) {
  const p = s.player;
  return [...p.hand, ...p.deck, ...p.discard, ...p.assets].filter(
    (x) => x.code === c,
  ).length;
}
function leaveParty(interview = true, kill = true) {
  let s = ready(K.scenario);
  if (interview) {
    const room = s.king!.guests.find((g) => g.code === K.ashleigh)!.at;
    s.player.location = room;
    site(s, room).revealed = true;
    s = drain(act(s, "kingParley", K.ashleigh));
    assert.deepEqual(s.campaign.carcosa?.interviewed, [K.ashleigh]);
  }
  if (kill)
    for (const code of ["03066b", "03068b"]) {
      const en = foe(s, code);
      s = drain(effects(s, { kind: "enemyDamage", id: en.id, amount: 20 }));
    }
  s.player.location = K.foyer;
  s = act(s, "resign");
  assert.equal(s.campaign.result, interview ? "kingR1" : "kingR2");
  return s;
}
function library(s: GameState, branch: "take" | "leave" | "confront") {
  s.player.clues = 7;
  s = choose(act(act(s, "echoAdvance"), "echoAdvance"), DAISY);
  if (branch === "confront") {
    s = doom(doom(s, 2), 2);
    const en = s.enemies.find((en) => en.code === E.oath)!;
    assert.ok(en);
    return effects(s, { kind: "enemyDamage", id: en.id, amount: 10 });
  }
  s.player.location = E.hidden;
  site(s, E.hidden).revealed = true;
  return choose(act(s, "echoAdvance"), branch);
}
function escape(s: GameState) {
  s.act = 4;
  s.player.location = O.garden;
  site(s, O.garden).revealed = true;
  return act(s, "resign");
}

test("Guest interviews and defeated VIPs persist beyond the party and prevent later spawns", () => {
  let s = proceed(leaveParty(), E.scenario);
  assert.deepEqual(s.campaign.carcosa?.interviewed, [K.ashleigh]);
  assert.deepEqual(s.campaign.carcosa?.vipSlain, ["03066b", "03068b"]);
  assert.equal(s.campaign.carcosa?.kingClues, 1);
  assert.equal(s.campaign.carcosa?.conviction, 1);
  s = library(s, "confront");
  assert.equal(s.campaign.result, "echoesR3");
  assert.ok(!s.enemies.some((en) => en.code === "03068b"));
  assert.equal(s.campaign.carcosa?.intruded, true);
  assert.match(s.campaign.notes.at(-1)!, /secret meeting/);
  s = proceed(s, O.scenario);
  assert.equal(s.oath?.version, 1);
  assert.equal(aboard(s, E.cloak), 1);
  s = proceed(escape(s), P.scenario);
  assert.equal(aboard(s, E.cloak), 1);
  assert.equal(actCode(s), "03205");
  s.player.clues = 2;
  s = drain(act(s, "parisAdvance"));
  assert.ok(s.enemies.some((en) => en.code === P.hunter));
  s = drain(doom(s, 6));
  s = drain(doom(s, 5));
  assert.ok(!s.enemies.some((en) => en.code === "03066b"));
  s = doom(s, 5);
  assert.equal(s.campaign.result, "parisR2");
  s = proceed(s, "03240");
  assert.equal(s.campaign.carcosa?.parisResult, "parisR2");
  assert.equal(s.campaign.carcosa?.parisSurvived, true);
  assert.equal(aboard(s, E.cloak), 1);
});
test("The Clasp carries into the second asylum version and yields the conviction pursuit without an intrusion", () => {
  let s = proceed(
    library(proceed(leaveParty(true, false), E.scenario), "take"),
    O.scenario,
  );
  assert.equal(s.oath?.version, 2);
  assert.equal(aboard(s, E.clasp), 1);
  assert.equal(s.campaign.carcosa?.conviction, 2);
  s = proceed(escape(s), P.scenario);
  assert.equal(actCode(s), "03205");
  assert.equal(aboard(s, E.clasp), 1);
  s.act = 2;
  s.agenda = 3;
  s = doom(s, 5);
  assert.equal(save(s).campaign.result, "parisR1");
});
test("Skipping interviews and leaving the artifact behind produces the doubt pursuit and no story asset", () => {
  let s = proceed(
    library(proceed(leaveParty(false, false), E.scenario), "leave"),
    O.scenario,
  );
  assert.equal(s.oath?.version, 1);
  assert.equal(s.campaign.carcosa?.doubt, 2);
  assert.equal(aboard(s, E.clasp) + aboard(s, E.cloak), 0);
  s = proceed(escape(s), P.scenario);
  assert.equal(actCode(s), "03204");
  s.player.clues = 2;
  s = drain(act(s, "parisAdvance"));
  assert.ok(s.enemies.some((en) => en.code === P.aloof));
  s.agenda = 3;
  s = doom(s, 5);
  assert.equal(save(s).campaign.result, "parisR3");
  s = proceed(s, "03240");
  assert.equal(s.campaign.carcosa?.parisSurvived, false);
});
