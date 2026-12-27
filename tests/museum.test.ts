import test from "node:test";
import assert from "node:assert/strict";
import { reduceGame as step } from "./helpers";
import {
  act,
  cards,
  choose,
  copy,
  DAISY,
  doom,
  drain,
  effects,
  equip,
  finish,
  member,
  ready,
  reveal,
  ROLAND,
  save,
  site,
} from "./dunwich-scholars";
import {
  canAct,
  enemyEvade,
  enemyFight,
  enemyHealth,
  location,
  massive,
  movementBlocked,
  stats,
  tokenModifier,
} from "../src/game/engine";
import { actCode, mapPosition } from "../src/game/scenario";
import { EXHIBITS, MUSEUM as M } from "../src/game/museumBoard";
import { horror } from "../src/game/museum";
import type { Difficulty, GameState } from "../src/game/types";

const museum = (team = [DAISY], difficulty: Difficulty = "easy") =>
  ready(M.scenario, team, difficulty);
function alert(s = museum()) {
  s.player.clues = 2;
  s = choose(act(s, "museumGuard"), s.player.code);
  return act(s, "move", M.halls);
}
function broken() {
  let s = museum([ROLAND]);
  s.bag = ["+1"];
  s = finish(act(s, "museumDoor"));
  return act(s, "move", M.halls);
}
function open(s: GameState, code: string) {
  const exhibits = s.museum!.exhibits.filter((c) => c !== code);
  s.museum!.exhibits = [code, ...exhibits];
  s.locations.sort((a, b) => {
    const index = (c: string) => s.museum!.exhibits.indexOf(c);
    return index(a.code) - index(b.code);
  });
  s.player.clues += s.partyOrder.length;
  s.player.actions = 3;
  s = act(s, "museumExhibit");
  return act(s, "move", code);
}
function summon(s: GameState) {
  const t = effects(s, reveal(M.slither));
  assert.ok(horror(t));
  return t;
}
const testSkill = (s: GameState, token: string, difficulty = 6) => {
  s.bag = [token];
  return effects(s, {
    kind: "test",
    title: "Explore",
    skill: "intellect",
    difficulty,
  });
};

test("Museum setup selects two offices, conceals six distinct exhibits and validates their saved order", () => {
  const s = museum([DAISY, ROLAND]);
  assert.equal(s.locations.length, 10);
  assert.equal(s.locations.filter((l) => l.active).length, 4);
  assert.equal(location(s).clues, 2);
  assert.ok(s.museum!.exhibits.indexOf(M.restricted) >= 3);
  assert.deepEqual([...s.museum!.exhibits].sort(), EXHIBITS);
  assert.equal(s.encounterDeck.filter((c) => c === M.horror).length, 1);
  assert.ok(!s.encounterDeck.includes(M.shadow));
  assert.equal(
    new Set(s.locations.map((l) => mapPosition(s, l.code, false).join())).size,
    10,
  );
  assert.deepEqual(save(s).museum, s.museum);
  assert.ok(movementBlocked(s, M.halls));
  assert.ok(canAct(s, "resource"));
  s.player.resources = 0;
  const t = effects(s, { kind: "gain", amount: 4 });
  assert.equal(t.player.resources, 0);
  assert.equal(member(act(t, "resign"), DAISY).status, "resigned");
});
test("Paying a fixed two clues even in a group grants Adam and reveals the Museum Halls without an action", () => {
  let s = museum([DAISY, ROLAND]);
  s.player.clues = 1;
  assert.ok(canAct(s, "museumGuard"));
  member(s, ROLAND).clues = 1;
  s = choose(act(s, "museumGuard"), ROLAND);
  s = choose(s, DAISY);
  assert.equal(s.act, 2);
  assert.equal(actCode(s), M.quiet);
  assert.ok(site(s, M.halls).revealed);
  assert.equal(s.player.actions, 3);
  assert.equal(s.player.clues, 0);
  assert.equal(member(s, ROLAND).clues, 0);
  assert.ok(s.player.assets.some((a) => a.code === M.adam));
  assert.equal(movementBlocked(s, M.halls), null);
});
test("Breaking the door tests combat 5, changes Act 2 only on success and recruits Harold in the Restricted Hall", () => {
  let s = museum([ROLAND]);
  s = finish(act(s, "museumDoor"));
  assert.equal(s.act, 1);
  assert.ok(movementBlocked(s, M.halls));
  s = broken();
  assert.equal(actCode(s), M.broken);
  assert.equal(s.player.assets.length, 0);
  s = open(s, M.restricted);
  assert.equal(s.decision?.title, "Harold Walsted");
  s = choose(s, ROLAND);
  assert.equal(s.act, 3);
  assert.equal(actCode(s), M.tome);
  assert.equal(stats(s, "intellect", "investigate"), 5);
  assert.equal(stats(s, "intellect"), 3);
  assert.equal(horror(s)?.location, M.restricted);
  assert.ok(canAct(s, "investigate"));
});
test("Opening exhibits requires clues at the Museum Halls, keeps the next location unrevealed, and removes it from the stack", () => {
  let s = alert(museum([DAISY, ROLAND]));
  const next = s.museum!.exhibits[0];
  member(s, ROLAND).clues = 2;
  assert.ok(canAct(s, "museumExhibit"));
  member(s, ROLAND).location = M.halls;
  s = act(s, "museumExhibit");
  assert.equal(member(s, ROLAND).clues, 0);
  assert.equal(site(s, next).active, true);
  assert.equal(site(s, next).revealed, false);
  assert.equal(save(s).museum!.exhibits.length, 5);
  assert.equal(s.player.actions, 1);
});
test("Security Office searches the top six and Adam reduces its cost only for his controller", () => {
  let s = alert();
  const security = s.locations.find((l) =>
    [M.search, M.peek].includes(l.code),
  )!;
  security.code = M.search;
  s = act(s, "move", M.search);
  const target = s.player.deck[5];
  s = act(s, "museumOffice");
  assert.equal(s.decision?.choices.length, 6);
  s = choose(s, target.id);
  assert.equal(s.player.hand[0].id, target.id);
  assert.equal(s.player.actions, 0);
  s.player.actions = 3;
  assert.ok(canAct(s, "museumOffice"));
  let t = broken();
  t.locations.find((l) => [M.search, M.peek].includes(l.code))!.code = M.search;
  t = act(t, "move", M.search);
  t.player.actions = 1;
  assert.ok(canAct(t, "museumOffice"));
  t.player.actions = 2;
  assert.equal(act(t, "museumOffice").player.actions, 0);
});
test("The other Security Office inspects an unopened hall or deck top without moving or revealing it", () => {
  let s = alert();
  s.locations.find((l) => [M.search, M.peek].includes(l.code))!.code = M.peek;
  const top = s.museum!.exhibits[0];
  s.player.clues = 1;
  s = act(s, "museumExhibit");
  s = act(s, "move", M.peek);
  s.player.actions = 1;
  const next = s.museum!.exhibits[0];
  s = act(s, "museumOffice");
  assert.equal(s.decision?.choices.length, 2);
  for (const choice of [top, "deck"]) {
    const inspected = choose(s, choice);
    assert.match(inspected.decision?.description || "", /Shroud/);
    const t = choose(inspected, "done");
    assert.equal(t.museum?.exhibits[0], next);
    assert.ok(!site(t, top).revealed);
  }
});
test("Administration Office blocks investigations by resource or hand threshold", () => {
  for (const code of [M.resources, M.cards]) {
    let s = alert();
    s.locations.find((l) => [M.resources, M.cards].includes(l.code))!.code =
      code;
    s = act(s, "move", code);
    s.player.resources = 4;
    s.player.hand = cards(4);
    assert.ok(canAct(s, "investigate"));
    if (code === M.resources) s.player.resources++;
    else s.player.hand.push(copy("01093"));
    assert.equal(canAct(s, "investigate"), null);
  }
});
test("Athabaskan ends the investigator’s turn and increases agility. Nature discards two at random", () => {
  const s = open(alert(museum([DAISY, ROLAND])), M.athabaskan);
  assert.equal(member(s, DAISY).actions, 0);
  assert.ok(member(s, DAISY).turnEnded);
  assert.equal(s.player.code, ROLAND);
  assert.equal(stats(s, "agility", undefined, member(s, DAISY)), 4);
  let t = alert();
  t.player.hand = cards(4);
  t = open(t, M.nature);
  assert.equal(t.player.hand.length, 2);
  assert.equal(t.player.discard.length, 2);
});
test("Failed exhibit investigations discard an asset, cost an action or inflict horror", () => {
  for (const c of [M.medusa, M.egyptian, M.dead]) {
    let s = open(alert(), c);
    s.player.actions = 3;
    s.bag = ["auto_fail"];
    s = finish(act(s, "investigate"));
    if (c === M.medusa) {
      const id = s.player.assets[0].id;
      s = choose(s, id);
      assert.equal(s.player.assets.length, 0);
      assert.ok(!s.player.discard.some((x) => x.id === id));
      assert.equal(s.campaign.dunwich?.museumTablets, 1);
      assert.equal(s.bag.at(-1), "tablet");
    } else if (c === M.egyptian) assert.equal(s.player.actions, 1);
    else {
      if (s.decision)
        s = choose(
          s,
          s.decision.choices.find((c) => c.label.includes("Daisy"))!.id,
        );
      assert.equal(s.player.horror, 1);
    }
  }
});
test("Hunting Horror carries Shadow-spawned into the void, grows with each re-entry, and gains Massive at three resources", () => {
  let s = museum();
  for (let level = 0; level <= 3; level++) {
    s = summon(s);
    const en = horror(s)!;
    assert.equal(en.shadow, level);
    assert.equal(enemyFight(s, en), 2 + level);
    assert.equal(enemyEvade(s, en), 2 + level);
    assert.equal(enemyHealth(s, en), 3 + level);
    assert.equal(massive(en), level >= 3);
    assert.equal(en.engaged, level < 3);
    assert.equal(save(s).museum?.void, false);
    s = effects(s, { kind: "enemyDamage", id: en.id, amount: 3 + level });
    assert.equal(s.enemies.length, 0);
    assert.equal(s.museum?.void, true);
    assert.equal(s.museum?.shadow, level);
    assert.ok(!s.encounterDiscard.includes(M.horror));
  }
});
test("On entry to the Restricted Hall a Hunting Horror already in play is moved and readied without growing", () => {
  let s = summon(alert());
  const initial = horror(s)!;
  initial.engaged = false;
  initial.exhausted = true;
  delete initial.engagedWith;
  s = open(s, M.restricted);
  assert.equal(s.act, 3);
  assert.equal(horror(s)?.id, initial.id);
  assert.equal(horror(s)?.location, M.restricted);
  assert.equal(horror(s)?.shadow, 0);
  assert.equal(horror(s)?.exhausted, false);
  assert.ok(canAct(s, "investigate"));
});
test("Removing the last Restricted Hall clue ends with a choice to destroy the book or add it to a deck", () => {
  let s = open(alert(), M.restricted);
  assert.equal(s.act, 3);
  assert.equal(location(s).clues, 2);
  s = effects(s, { kind: "enemyDamage", id: horror(s)!.id, amount: 3 });
  assert.equal(canAct(s, "investigate"), null);
  s.player.actions = 3;
  s = finish(act(s, "investigate"));
  assert.equal(location(s).clues, 1);
  s = finish(act(s, "investigate"));
  assert.equal(s.decision?.title, "The Necronomicon");
  const destroyed = choose(s, "destroy");
  assert.equal(save(destroyed).campaign.result, "museumR1");
  assert.equal(destroyed.campaign.dunwich?.necronomiconDestroyed, true);
  assert.equal(destroyed.player.xp, 1);
  const kept = choose(choose(s, "keep"), DAISY);
  assert.equal(save(kept).campaign.result, "museumR2");
  assert.equal(kept.campaign.dunwich?.necronomiconKept, true);
  assert.deepEqual(kept.campaign.storyCards?.[DAISY], [M.book]);
});
test("The Olaus Wormius Translation adds intellect and can use Daisy’s extra Tome action in a later scenario", () => {
  let s = ready("02041");
  const a = equip(s.player, M.book);
  assert.equal(stats(s, "intellect"), 6);
  s = act(s, "museumTome", a.id);
  assert.equal(s.player.resources, 9);
  assert.equal(s.player.actions, 3);
  s = act(s, "museumTome", a.id);
  assert.equal(s.player.resources, 11);
  assert.equal(s.player.actions, 2);
});
test("Leaving play removes the guide even on a return to hand and adds exactly one tablet", () => {
  let s = alert();
  const count = s.bag.length;
  const ally = s.player.assets[0];
  s = effects(s, { kind: "returnAsset", id: ally.id });
  assert.ok(!s.player.hand.some((c) => c.id === ally.id));
  assert.equal(s.bag.length, count + 1);
  s = effects(s, { kind: "gain", amount: 1 });
  assert.equal(s.bag.length, count + 1);
});
test("Agenda searches, doom placement and final forced defeat respect investigators who already resigned", () => {
  let s = museum([DAISY, ROLAND]);
  s.encounterDiscard.push(s.encounterDeck.pop()!);
  s = doom(s, 5);
  assert.equal(horror(s)?.location, M.halls);
  assert.equal(s.encounterDiscard.length, 0);
  s = doom(s, 7);
  assert.equal(horror(s)?.doom, 1);
  member(s, ROLAND).status = "resigned";
  s = doom(s, 6);
  assert.equal(save(s).campaign.result, "museumLost");
  assert.equal(member(s, DAISY).status, "defeated");
  assert.equal(member(s, DAISY).physicalTrauma, 1);
  assert.equal(member(s, ROLAND).status, "resigned");
  assert.equal(member(s, ROLAND).physicalTrauma, 0);
});
test("The enemy phase reveals one random token and readies an exhausted Hunting Horror only for a bad symbol", () => {
  for (const token of ["skull", "auto_fail", "elder_sign", "0"]) {
    let s = summon(museum());
    const en = horror(s)!;
    en.exhausted = true;
    en.engaged = false;
    delete en.engagedWith;
    s.bag = [token];
    s.encounterDeck = ["01166"];
    s = effects(s, { kind: "enemyPhase", actor: "scenario" });
    assert.equal(
      s.player.damage,
      ["skull", "auto_fail"].includes(token) ? 1 : 0,
      token,
    );
  }
});
test("Museum skull, cultist, tablet and elder thing apply their conditional effects on both difficulties", () => {
  for (const hard of [false, true]) {
    const s = museum([DAISY], hard ? "hard" : "easy");
    assert.equal(tokenModifier(s, "skull", s.player), hard ? -2 : -1);
    const found = finish(testSkill(s, "cultist"));
    assert.equal(horror(found)?.location, M.entrance);
    assert.equal(tokenModifier(found, "skull", found.player), hard ? -4 : -3);
    found.player.clues = 2;
    const tablet = finish(testSkill(found, "tablet"));
    assert.equal(tablet.player.clues, hard ? 2 : 1);
    assert.equal(tablet.player.damage, hard ? 1 : 0);
    const a = equip(s.player, "01030");
    const discarded = choose(finish(testSkill(s, "elder_thing")), a.id);
    assert.ok(discarded.player.discard.some((c) => c.id === a.id));
  }
});
test("Stalked in the Dark surges when absent, otherwise readies, engages and attacks everyone here", () => {
  let s = museum([DAISY, ROLAND]);
  s.encounterDeck.unshift(M.stalked, "01166");
  s = effects(s, { kind: "encounter" });
  assert.equal(s.doom, 1);
  s = summon(s);
  const en = horror(s)!;
  en.location = M.halls;
  en.engaged = false;
  delete en.engagedWith;
  en.exhausted = true;
  s = effects(s, reveal(M.stalked));
  assert.equal(horror(s)?.engagedWith, DAISY);
  for (const p of [s.player, ...s.companions]) {
    assert.equal(p.damage, 1);
    assert.equal(p.horror, 1);
  }
});
test("Passage into the Veil offers discarding or damaging the investigator and all allies. Ephemeral Exhibits loses actions by margin", () => {
  let s = museum();
  const ally = equip(s.player, "01021");
  const second = equip(s.player, "01018");
  s.bag = ["auto_fail"];
  const passage = effects(s, reveal(M.passage));
  assert.equal(passage.test?.difficulty, 3);
  const failed = finish(passage);
  const discard = choose(failed, "discard");
  assert.equal(discard.player.deck.length, 7);
  const hit = choose(failed, "damage");
  assert.equal(hit.player.damage, 1);
  assert.equal(hit.player.assets.find((a) => a.id === ally.id)?.damage, 1);
  assert.equal(hit.player.assets.find((a) => a.id === second.id)?.damage, 1);
  s = summon(s);
  assert.equal(effects(s, reveal(M.passage)).test?.difficulty, 5);
  s = finish(effects(s, reveal(M.ephemeral)));
  assert.equal(s.player.actions, 0);
});
test("Slithering Behind You finds the enemy in discard and adds doom rather than duplicating it", () => {
  let s = museum();
  s.encounterDeck = s.encounterDeck.filter((c) => c !== M.horror);
  s.encounterDiscard.push(M.horror);
  s = summon(s);
  assert.equal(horror(s)?.engagedWith, DAISY);
  s = summon(s);
  assert.equal(s.enemies.length, 1);
  assert.equal(horror(s)?.doom, 1);
});
