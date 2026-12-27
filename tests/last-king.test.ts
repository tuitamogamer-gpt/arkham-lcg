import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  cards,
  choose,
  copy,
  DAISY,
  doom,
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
} from "./dunwich-scholars";
import {
  canAct,
  enemyFight,
  location,
  tokenModifier,
  totalDoom,
} from "../src/game/engine";
import { K, POSSESSED, VIP, TALES, rooms } from "../src/game/lastKingBoard";
import { reception } from "../src/game/lastKing";
import type { Difficulty, GameState } from "../src/game/types";
const party = (team = [DAISY], difficulty: Difficulty = "easy") =>
  ready(K.scenario, team, difficulty);
const guest = (s: GameState, code: string) =>
  s.king!.guests.find((g) => g.code === code)!;
function visit(s: GameState, code: string, room = K.dining) {
  const g = guest(s, code);
  s.king!.guests.find((x) => x.at === room)!.at = g.at;
  g.at = room;
  s.player.location = room;
  location(s).revealed = true;
  return s;
}
test("The Last King assigns a different guest to each room and preserves the random order in saves", () => {
  const s = party([DAISY, ROLAND]);
  assert.equal(s.player.location, K.foyer);
  assert.deepEqual(
    s.king!.guests.map((g) => g.at),
    rooms,
  );
  assert.deepEqual(s.king!.guests.map((g) => g.code).sort(), [...VIP].sort());
  assert.ok(s.king!.guests.every((g) => g.clues === 2));
  assert.deepEqual(save(s).king, s.king);
});
for (const [i, code] of VIP.entries())
  test(
    "Interview " +
      code +
      " checks the printed cost and skill, records the story, then restores the asset",
    () => {
      let s = visit(party(), code);
      if (code === K.jordan) {
        assert.match(canAct(s, "kingParley", code)!, /10 resources/);
        s.player.resources = 10;
      }
      if (code === K.haruko) {
        assert.match(canAct(s, "kingParley", code)!, /6 cards/);
        s.player.hand = cards(6);
      }
      if (code === K.ashleigh) {
        s.player.actions = 1;
        assert.match(canAct(s, "kingParley", code)!, /2 action/);
        s.player.actions = 3;
      }
      s = act(s, "kingParley", code);
      if (code !== K.ashleigh) {
        assert.equal(s.test?.skill, i < 2 ? "intellect" : "willpower");
        assert.equal(s.test?.difficulty, [3, 2, 2, 3][i]);
        s = finish(s);
      }
      assert.equal(s.player.actions, code === K.ashleigh ? 1 : 2);
      assert.ok(s.decision?.title);
      assert.ok(TALES[i]);
      s = choose(s, "return");
      assert.equal(guest(s, code).clues, 0);
      assert.equal(s.player.clues, 1);
      assert.deepEqual(s.campaign.carcosa!.interviewed, [code]);
      assert.ok(canAct(s, "kingParley", code));
    },
  );
test("A failed parley still offers the room reward, once per phase, without giving up a clue", () => {
  for (const room of [K.living, K.ballroom]) {
    let s = visit(party(), K.constance, room);
    s.bag = ["auto_fail"];
    s = choose(finish(act(s, "kingParley", K.constance)), "use");
    assert.equal(s.player.clues, 0);
    assert.equal(s.player.resources, room === K.ballroom ? 9 : 7);
    assert.equal(s.player.hand.length, room === K.living ? 1 : 0);
    s = finish(act(s, "kingParley", K.constance));
    assert.equal(s.decision, null);
  }
});
test("Tough Crowd stacks, increases the two-action interview, and leaves the agenda at round end", () => {
  let s = visit(party(), K.ashleigh);
  s = effects(s, reveal(K.crowd));
  assert.equal(s.king!.crowd, 1);
  assert.ok(!s.encounterDiscard.includes(K.crowd));
  s = act(s, "kingParley", K.ashleigh);
  assert.equal(s.player.actions, 0);
  s = choose(s, "return");
  s = effects(s, reveal(K.crowd));
  assert.equal(s.king!.crowd, 2);
  s = effects(s, { kind: "roundEnd", actor: "scenario" });
  assert.equal(s.king!.crowd, 0);
});
test("In the Know applies Dianne's restriction at the investigated room and keeps the real investigator in the foyer", () => {
  for (const at of [K.foyer, K.dining]) {
    let s = party();
    const book = equip(s.player, "03027");
    Object.assign(site(s, K.dining), { revealed: true, clues: 2 });
    foe(s, K.dianne, at, { aloof: true });
    s = finish(act(s, "investigate", K.dining, book.id));
    assert.equal(s.player.location, K.foyer);
    assert.equal(s.player.clues, Number(at === K.foyer));
    assert.equal(site(s, K.dining).clues, 2 - Number(at === K.foyer));
  }
});
test("Rex uses the remote room for both discoveries and the Last King token uses that room's shroud", () => {
  let s = party(["02002"]);
  const book = equip(s.player, "03027");
  Object.assign(site(s, K.gallery), { revealed: true, clues: 3 });
  s.bag = ["elder_thing"];
  s = choose(finish(act(s, "investigate", K.gallery, book.id)), "discover");
  assert.equal(s.player.clues, 2);
  assert.equal(site(s, K.gallery).clues, 1);
  assert.equal(s.player.location, K.foyer);
});
test("Dianne follows the fewest clues, blocks both discovery and parley, and moves as that changes", () => {
  let s = visit(party(), K.jordan);
  guest(s, K.jordan).clues = 0;
  s.encounterDiscard.push(K.fine);
  s = doom(s, 3);
  assert.equal(s.encounterDiscard.length, 0);
  const en = s.enemies.find((x) => x.code === K.dianne)!;
  assert.equal(en.location, K.dining);
  assert.ok(en.aloof);
  assert.match(canAct(s, "kingParley", K.jordan)!, /Dianne/);
  location(s).clues = 2;
  s = effects(s, { kind: "discover", amount: 2 });
  assert.equal(s.player.clues, 0);
  guest(s, K.jordan).clues = 1;
  guest(s, K.haruko).clues = 0;
  s = effects(s, { kind: "enemyPhase", actor: "scenario" });
  assert.equal(
    s.enemies.find((e) => e.id === en.id)?.location,
    guest(s, K.haruko).at,
  );
});
test("Sickening Reality transfers clues, deals horror there, never repeats a guest and resolves R3 only when empty", () => {
  let s = party();
  s.agenda = 2;
  s.seed = 1;
  const first = s.king!.guests[0];
  s.player.location = first.at;
  location(s).revealed = true;
  s = doom(s, 3);
  assert.equal(s.player.horror, 1);
  assert.equal(location(s).clues, 1);
  assert.equal(s.king!.guests.length, 4);
  assert.equal(s.enemies[0].code, POSSESSED[VIP.indexOf(first.code)]);
  for (let i = 0; i < 4; i++) s = doom(save(s), 3);
  assert.equal(s.king!.guests.length, 0);
  assert.deepEqual(s.enemies.map((e) => e.code).sort(), POSSESSED);
  s = doom(s, 3);
  assert.equal(save(s).campaign.result, "kingR3");
});
test("Constance gains fight while exhausted, Jordan heals at enemy phase, Ashleigh suppresses local upkeep draws", () => {
  let s = party();
  const en = foe(s, POSSESSED[0], K.living, { exhausted: true });
  assert.equal(enemyFight(s, en), 7);
  en.exhausted = false;
  assert.equal(enemyFight(s, en), 4);
  s = party();
  const jordan = foe(s, POSSESSED[1], K.living, { damage: 3, exhausted: true });
  s = effects(s, { kind: "enemyPhase", actor: "scenario" });
  assert.equal(s.enemies.find((e) => e.id === jordan.id)?.damage, 2);
  s = party();
  s.phase = "upkeep";
  foe(s, POSSESSED[4]);
  s = effects(s, { kind: "draw" });
  assert.equal(s.player.hand.length, 0);
});
test("Haruko triggers only on non-attack damage and defeated VIPs stay in the log and out of the discard pile", () => {
  let s = party();
  const en = foe(s, POSSESSED[2]);
  s.encounterDeck = [K.crowd, K.fine];
  s.bag = ["+5"];
  s = finish(act(s, "fight", en.id));
  assert.equal(s.enemies[0].damage, 1);
  assert.equal(s.king!.crowd, 0);
  s = effects(s, { kind: "enemyDamage", id: en.id, amount: 3 });
  assert.equal(s.king!.crowd, 1);
  assert.ok(!s.encounterDiscard.includes(en.code));
  assert.deepEqual(s.campaign.carcosa!.vipSlain, [en.code]);
  assert.ok(s.victory.includes(en.code));
});
test("Sebastien cannot be dodged", () => {
  let s = party();
  const en = foe(s, POSSESSED[3]);
  s.player.hand = [copy("01023")];
  s = effects(s, { kind: "attack", id: en.id, source: "forced" });
  assert.equal(s.decision, null);
  assert.equal(s.player.damage, 2);
  assert.equal(s.player.horror, 2);
});
test("Fine Dining either transfers a clue back to a guest or inflicts damage and horror under Peril", () => {
  let s = party();
  s.player.clues = 1;
  s = effects(s, reveal(K.fine));
  assert.equal(s.peril, DAISY);
  s = choose(s, K.jordan);
  assert.equal(s.player.clues, 0);
  assert.equal(guest(s, K.jordan).clues, 2);
  s = choose(effects(s, reveal(K.fine)), "damage");
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
});
test("Courtyard draws enemies and discards other cards. Dining Room can restore horror or place doom", () => {
  for (const c of [K.crowd, "03095"]) {
    let s = party();
    s.encounterDeck = [c, K.fine];
    s = act(s, "move", K.courtyard);
    if (c === K.crowd) {
      assert.equal(s.king!.crowd, 0);
      assert.deepEqual(s.encounterDiscard, [c]);
    } else assert.ok(s.enemies.some((e) => e.code === c));
  }
  for (const token of ["skull", "0"]) {
    let s = party();
    s.player.horror = 2;
    s.bag = [token];
    s = act(s, "move", K.dining);
    s = save(act(s, "kingDinner"));
    assert.equal(s.player.horror, token === "skull" ? 2 : 1);
    assert.equal(totalDoom(s), token === "skull" ? 1 : 0);
  }
});
test("A Gallery failure drops one held clue and resignation places each investigator's remaining clues on the act", () => {
  let s = party([DAISY, ROLAND]);
  s.player.clues = 3;
  s.companions[0].clues = 2;
  s = act(s, "move", K.gallery);
  s.bag = ["auto_fail"];
  s = finish(effects(s, { kind: "forcedEndTurn" }));
  assert.equal(site(s, K.gallery).clues, 1);
  assert.equal(member(s, DAISY).clues, 2);
  s = effects(
    s,
    { kind: "perform", title: "resign", actor: ROLAND },
    { kind: "perform", title: "resign", actor: DAISY },
  );
  assert.equal(s.king!.actClues, 4);
  assert.equal(s.campaign.carcosa!.kingClues, 4);
});
test("Hard skull chooses the healthiest Possessed. Other symbols cause printed effects even on success", () => {
  let s = party([DAISY], "hard");
  const small = foe(s, POSSESSED[0]),
    large = foe(s, POSSESSED[1]);
  s = effects(s, reception("possessed", { amount: 1 }));
  assert.equal(s.enemies.find((e) => e.id === large.id)?.doom, 1);
  assert.ok(!s.enemies.find((e) => e.id === small.id)?.doom);
  assert.equal(tokenModifier(s, "elder_thing", s.player), -2);
  s.player.clues = 1;
  for (const token of ["cultist", "tablet", "elder_thing"]) {
    s.bag = [token];
    s = finish(
      effects(s, {
        kind: "test",
        skill: "intellect",
        difficulty: token === "elder_thing" ? 5 : 1,
        title: "Reception",
      }),
    );
  }
  assert.equal(s.player.clues, 0);
  assert.equal(s.player.horror, 1);
  assert.equal(s.player.damage, 1);
});
