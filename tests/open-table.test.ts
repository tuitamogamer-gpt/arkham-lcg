import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STARTER_DECKS } from "../src/game/data";
import type { Card } from "../src/game/types";
import {
  applyOpenAction as step,
  atSeat,
  decodeOpenTable,
  getPiece,
  makeOpenTable,
  piecesIn,
  testScore,
  track,
  type OpenAction,
  type OpenSetup,
  type OpenTable,
} from "../src/game/openTable";

const cards: Card[] = [1, 2, 3].flatMap((n) =>
  JSON.parse(readFileSync("public/data/cards-00" + n + ".json", "utf8")),
);
const lib = new Map(cards.map((c) => [c.code, c]));
const setup = (...ids: string[]): OpenSetup => ({
  scenario: "01104",
  difficulty: "standard",
  sets: ["ghouls"],
  seats: (ids.length ? ids : ["01001"]).map((code) => ({
    code,
    deck: STARTER_DECKS[code] || [],
  })),
});
const load = (s: OpenTable) =>
  decodeOpenTable(JSON.parse(JSON.stringify(s)), lib);
function room(...ids: string[]) {
  let s = makeOpenTable(lib, setup(...ids), 100);
  return {
    get s() {
      return s;
    },
    run(a: OpenAction) {
      const result = step(s, lib, a);
      assert.deepEqual(
        load(result),
        JSON.parse(JSON.stringify(result)),
        a.kind,
      );
      s = result;
    },
    get(code: string) {
      return s.pieces.find((p) => p.code === code)!;
    },
    put(code: string) {
      this.run({ kind: "add", code, zone: "hand" });
      return s.pieces.at(-1)!.id;
    },
  };
}
test("every reference opens a serializable table and every investigator can take a seat", () => {
  const scenarios = cards.filter((c) => c.type_code === "scenario");
  const investigators = cards.filter((c) => c.type_code === "investigator");
  assert.equal(scenarios.length, 154);
  assert.equal(investigators.length, 121);
  for (const ref of scenarios) {
    const s = makeOpenTable(lib, { ...setup(), scenario: ref.code }, 1);
    assert.equal(piecesIn(s, "reference")[0].code, ref.code);
    assert.ok(load(s), ref.code);
  }
  for (const c of investigators) {
    const s = makeOpenTable(lib, setup(c.code), 1);
    assert.equal(atSeat(s).code, c.code);
    assert.ok(load(s), c.code);
  }
});
test("each of the 6,178 printings can be placed, with random weakness resolved to a physical card", () => {
  assert.equal(lib.size, 6178);
  const s = makeOpenTable(
    lib,
    { ...setup(), sets: [], seats: [{ code: "01001", deck: [] }] },
    123,
  );
  for (const code of lib.keys()) {
    const next = step(s, lib, { kind: "add", code, zone: "side" });
    const last = next.pieces.at(-1)!;
    if (code === "01000")
      assert.equal(lib.get(last.code)?.subtype_code, "basicweakness");
    else assert.equal(last.code, code);
    assert.notEqual(last.code, "01000");
    assert.ok(decodeOpenTable(next, lib), code);
  }
});
test("set selection deduplicates, respects quantities and opening hands skip weaknesses", () => {
  const s = makeOpenTable(
    lib,
    {
      ...setup("02005", "01001", "12004"),
      sets: ["ghouls", "ghouls", "torch"],
    },
    12,
  );
  assert.equal(
    s.pieces.filter((c) => c.code === "01160").length,
    lib.get("01160")!.quantity,
  );
  assert.equal(piecesIn(s, "location").length, 5);
  assert.equal(
    piecesIn(s, "play", "02005").find((p) => p.code === "02014")?.owner,
    "02005",
  );
  for (const q of s.seats) {
    const hand = piecesIn(s, "hand", q.code);
    assert.equal(hand.length, 5);
    assert.ok(hand.every((p) => !lib.get(p.code)?.subtype_code));
  }
  assert.equal(piecesIn(s, "agenda").length, 1);
  assert.equal(piecesIn(s, "act").length, 1);
  assert.equal(piecesIn(s, "future").length, 4);
  assert.ok(load(s));
});
test("location visit, test, companion commitment, numeric and symbol tokens, transfer of clues", () => {
  const r = room("01001", "01002"),
    id = r.get("01111").id;
  r.run({ kind: "visit", id });
  assert.equal(track(getPiece(r.s, id)!, "clues"), 4);
  r.run({
    kind: "test",
    test: {
      kind: "investigate",
      actor: r.s.turn,
      target: id,
      skill: "intellect",
      base: 3,
      difficulty: 2,
      adjustment: 0,
    },
  });
  assert.equal(track(atSeat(r.s), "actions"), 2);
  r.run({ kind: "select", owner: "01002" });
  const card = r.put("01093");
  r.run({ kind: "commit", id: card });
  assert.equal(testScore(r.s, lib)?.icons, 2);
  r.run({ kind: "modify", by: -1 });
  r.run({ kind: "chaos" });
  assert.throws(() => step(r.s, lib, { kind: "commit", id: card }));
  assert.equal(testScore({ ...r.s, drawn: ["-3"] }, lib)?.total, 1);
  assert.equal(testScore({ ...r.s, drawn: ["auto_fail"] }, lib)?.pass, false);
  assert.deepEqual(testScore({ ...r.s, drawn: ["skull"] }, lib)?.symbols, [
    "skull",
  ]);
  r.run({ kind: "result", success: true, apply: true });
  assert.equal(track(atSeat(r.s, "01001"), "clues"), 1);
  assert.equal(track(getPiece(r.s, id)!, "clues"), 3);
  assert.equal(piecesIn(r.s, "discard", "01002")[0].id, card);
  assert.deepEqual(r.s.drawn, []);
  r.run({ kind: "flip", id });
  r.run({ kind: "flip", id });
  assert.equal(track(getPiece(r.s, id)!, "clues"), 3);
});
test("same-code assets have independent counters, exhaust and owner, failed costs never partially mutate", () => {
  const r = room(),
    a = r.put("01087"),
    b = r.put("01087"),
    c = r.put("01087");
  r.run({ kind: "play", id: a });
  r.run({ kind: "play", id: b });
  r.run({ kind: "count", id: a, counter: "uses", by: -1 });
  r.run({ kind: "exhaust", id: b });
  assert.equal(track(getPiece(r.s, a)!, "uses"), 2);
  assert.equal(track(getPiece(r.s, b)!, "uses"), 3);
  assert.ok(!getPiece(r.s, a)!.exhausted);
  const before = structuredClone(r.s);
  assert.throws(() => step(r.s, lib, { kind: "play", id: c }));
  assert.deepEqual(r.s, before);
  r.run({ kind: "discard", id: a });
  assert.equal(track(getPiece(r.s, a)!, "uses"), 0);
  r.run({ kind: "upkeep" });
  assert.equal(r.s.round, 2);
  assert.equal(r.s.phase, "Mythos");
  assert.equal(track(atSeat(r.s), "actions"), 3);
  assert.equal(track(atSeat(r.s), "resources"), 2);
  assert.ok(!getPiece(r.s, b)!.exhausted);
});
test("engaged enemies follow moves, evade disengages, fight applies damage, movement off the map detaches links", () => {
  const r = room(),
    id = r.get("01111").id,
    hall = r.get("01112").id;
  r.run({ kind: "visit", id });
  r.run({ kind: "draw", zone: "encounter" });
  const target = piecesIn(r.s, "active")[0].id;
  r.run({ kind: "link", id: target, at: id, host: atSeat(r.s).id });
  r.run({ kind: "visit", id: hall });
  assert.equal(getPiece(r.s, target)?.at, hall);
  for (const kind of ["fight", "evade"] as const) {
    r.run({
      kind: "test",
      test: {
        kind,
        target,
        skill: kind === "fight" ? "combat" : "agility",
        difficulty: 2,
        base: 3,
        adjustment: 0,
        actor: r.s.turn,
      },
    });
    r.run({ kind: "result", success: true, apply: true });
  }
  assert.equal(track(getPiece(r.s, target)!, "damage"), 1);
  assert.ok(getPiece(r.s, target)?.exhausted);
  assert.equal(getPiece(r.s, target)?.host, undefined);
  r.run({ kind: "move", id: hall, zone: "side" });
  assert.equal(atSeat(r.s).at, undefined);
  assert.equal(getPiece(r.s, target)?.at, undefined);
});
test("story cards flip and advance independently, agenda clears doom, tests may be cancelled", () => {
  const r = room(),
    id = r.get("01111").id;
  r.run({ kind: "count", id, counter: "doom", by: 2 });
  r.run({ kind: "advance", zone: "act" });
  assert.equal(r.get("01108").zone, "side");
  assert.equal(r.get("01108").back, true);
  assert.equal(r.get("01109").zone, "act");
  assert.equal(track(getPiece(r.s, id)!, "doom"), 2);
  r.run({ kind: "advance", zone: "agenda", id: r.get("01107").id });
  assert.equal(r.get("01107").zone, "agenda");
  assert.equal(track(getPiece(r.s, id)!, "doom"), 0);
  r.run({ kind: "visit", id });
  r.run({
    kind: "test",
    test: {
      kind: "investigate",
      actor: r.s.turn,
      target: id,
      skill: "intellect",
      base: 3,
      difficulty: 2,
      adjustment: 0,
    },
  });
  const commit = r.put("01093");
  r.run({ kind: "commit", id: commit });
  assert.throws(() => step(r.s, lib, { kind: "upkeep" }));
  r.run({ kind: "cancel" });
  assert.equal(getPiece(r.s, commit)?.zone, "hand");
  assert.equal(track(atSeat(r.s), "actions"), 3);
});
test("draws without replacement, notes, edited bag, trauma and XP survive campaign transition", () => {
  const r = room(),
    id = atSeat(r.s).id;
  for (const counter of ["XP", "physical", "mental"] as const)
    r.run({ kind: "count", id, counter, by: 2 });
  r.run({ kind: "note", text: "Save the detective." });
  r.run({ kind: "bag", token: "bless", by: 1 });
  for (let n = 0; n < r.s.bag.length; n++) r.run({ kind: "chaos" });
  assert.deepEqual([...r.s.drawn].sort(), [...r.s.bag].sort());
  assert.throws(() => step(r.s, lib, { kind: "chaos" }));
  assert.throws(() => step(r.s, lib, { kind: "bag", token: "curse", by: 1 }));
  r.run({ kind: "return" });
  const next = makeOpenTable(lib, { ...setup(), scenario: "03043" }, 999, r.s);
  assert.equal(next.journal, r.s.journal);
  assert.deepEqual(next.bag, r.s.bag);
  assert.equal(track(atSeat(next), "XP"), 2);
  assert.equal(track(atSeat(next), "damage"), 2);
  assert.equal(track(atSeat(next), "horror"), 2);
  assert.ok(load(next));
});
test("malformed backups cannot inject pieces, invalid token draws, ownership or cyclic attachments", () => {
  const s = room().s;
  for (const alter of [
    (q: OpenTable) => (q.pieces[0].code = "__proto__"),
    (q: OpenTable) => (q.pieces[0].owner = "01002"),
    (q: OpenTable) => (q.pieces[1].id = q.pieces[0].id),
    (q: OpenTable) => (q.pieces[0].counters.damage = -1),
    (q: OpenTable) => (q.pieces[0].host = q.pieces[0].id),
    (q: OpenTable) => (q.pieces[0].at = q.pieces[1].id),
    (q: OpenTable) => (q.drawn = ["frost", "frost"]),
    (q: OpenTable) => (q.pieces[0].zone = "committed"),
    (q: OpenTable) => q.seats[0].deck.push("0109999"),
    (q: OpenTable) => (q.bag = []),
  ]) {
    const clone = structuredClone(s);
    alter(clone);
    assert.equal(load(clone), null);
  }
  assert.ok(load(s));
});
