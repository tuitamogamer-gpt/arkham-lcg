import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame } from "./helpers";
import { location, party } from "../src/game/engine";
import { SPREADING_FLAMES as scenario } from "../src/game/scenario";
import { campusRoute, turnGuide } from "../src/game/turnGuide";
import type { GameState } from "../src/game/types";

function ready(codes = ["12004"]) {
  let s = createGame("standard", 912, codes);
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) p.hand = [];
  return s;
}
function enemy(s: GameState, code = "12121") {
  s.enemies.push({
    id: "foe",
    code,
    location: s.player.location,
    engaged: true,
    engagedWith: s.player.code,
    damage: 0,
    exhausted: false,
  });
  return s.enemies[0];
}
function campus(s: GameState, act: number) {
  s.act = act;
  for (const site of s.locations)
    site.active =
      act === 2
        ? [scenario.start, scenario.quad, scenario.dormitories].includes(
            site.code,
          )
        : site.code !== scenario.start;
  if (act > 2) {
    for (const p of party(s)) p.location = scenario.quad;
    location(s).revealed = true;
  }
}
const controls = (s: GameState) => turnGuide(s)!.hints.map((h) => h.control);

test("the guide never acts, predicts shuffled draws or reveals an unexplored face", () => {
  const s = ready();
  const before = structuredClone(s);
  assert.deepEqual(controls(s), ["investigate"]);
  assert.deepEqual(s, before);
  campus(s, 3);
  const plan = turnGuide(s);
  s.seed = 1;
  s.encounterDeck.reverse();
  s.player.deck.reverse();
  for (const l of s.locations.filter((l) => !l.revealed)) {
    l.clues = 50;
    l.reduction = 5;
  }
  assert.deepEqual(turnGuide(s), plan);
});

test("a pending event, decision, test or Fast window has no competing suggestions", () => {
  const s = ready();
  assert.equal(turnGuide(createGame()), null);
  assert.equal(turnGuide({ ...s, event: s.eventHistory[0] }), null);
  assert.equal(
    turnGuide({ ...s, decision: { title: "", description: "", choices: [] } }),
    null,
  );
  assert.equal(
    turnGuide({
      ...s,
      window: { title: "", actor: s.player.code, timing: "turn" },
    }),
    null,
  );
  assert.equal(
    turnGuide(reduceGame(s, { type: "act", kind: "investigate" })),
    null,
  );
});

test("only ready enemies engaged with the current investigator suppress risky actions", () => {
  const s = ready(["12004", "12007"]);
  const foe = enemy(s, "12123");
  assert.match(turnGuide(s)!.warnings[0], /attack of opportunity/);
  assert.deepEqual(controls(s), ["parley-foe", "evade-foe"]);
  foe.engagedWith = s.companions[0].code;
  assert.deepEqual(controls(s), ["investigate"]);
  foe.engagedWith = s.player.code;
  foe.exhausted = true;
  assert.deepEqual(controls(s), ["investigate"]);
  foe.exhausted = false;
  s.player.assets.push({
    id: "protect",
    code: "12115",
    exhausted: false,
    damage: 0,
    horror: 0,
    uses: 0,
  });
  assert.ok(controls(s).includes("investigate"));
  s.player.actionsTaken++;
  assert.ok(!controls(s).includes("investigate"));
});

test("fire stacks, and only a weapon with legal ammunition is suggested", () => {
  const s = ready();
  location(s).fire = true;
  location(s).extraFire = 1;
  assert.match(turnGuide(s)!.warnings[0], /2 direct damage/);
  assert.equal(controls(s)[0], "extinguish");
  enemy(s);
  s.player.assets.push({
    id: "gun",
    code: "12019",
    exhausted: false,
    damage: 0,
    horror: 0,
    uses: 0,
  });
  assert.deepEqual(controls(s), ["evade-foe", "fight-foe-"]);
  s.player.assets[0].uses = 1;
  assert.ok(controls(s).includes("fight-foe-gun"));
});

test("the next step follows active connections and counts only surviving investigators", () => {
  const s = ready(["12004", "12007"]);
  assert.deepEqual(campusRoute(s, scenario.quad), []);
  campus(s, 2);
  s.companions[0].status = "defeated";
  assert.deepEqual(campusRoute(s, scenario.quad), [
    scenario.dormitories,
    scenario.quad,
  ]);
  assert.match(turnGuide(s)!.progress, /0 of 1/);
  assert.equal(controls(s)[0], `move-${scenario.dormitories}`);
});

test("Act 3 distinguishes group clues from clues payable at the Library", () => {
  const s = ready(["12004", "12007"]);
  campus(s, 3);
  s.companions[0].location = scenario.library;
  s.player.clues = s.companions[0].clues = 3;
  s.player.actions = 0;
  assert.match(turnGuide(s)!.progress, /3 of 6 clues at Orne Library/);
  assert.deepEqual(controls(s), [`move-${scenario.library}`]);
  s.flags.quad = true;
  assert.deepEqual(controls(s), ["end"]);
  s.player.location = scenario.library;
  assert.match(turnGuide(s)!.progress, /Ready to advance/);
});

test("Trish can still evade and the party can still spend clues at zero actions", () => {
  const s = ready(["12007", "12004"]);
  campus(s, 4);
  enemy(s, scenario.boss);
  s.player.actions = 0;
  s.companions[0].clues = 2;
  assert.deepEqual(controls(s), ["clueDamage-foe", "evade-foe"]);
  s.player.flags.extraEvade = true;
  s.companions[0].clues--;
  assert.deepEqual(controls(s), ["end"]);
});

test("the guide offers a clue carrier before a turn starts and respects seat locks", () => {
  const s = ready(["12004", "12007"]);
  campus(s, 3);
  s.player.location = scenario.library;
  s.companions[0].clues = 6;
  assert.deepEqual(controls(s), ["seat-12007"]);
  s.player.turnStarted = true;
  assert.ok(!controls(s).includes("seat-12007"));
});

test("an unavailable Local Map never points at a disabled investigation", () => {
  const s = ready();
  s.player.hand = [{ id: "map", code: "12033" }];
  assert.deepEqual(controls(s), ["investigate"]);
  s.player.hand = [];
  s.player.assets.push({
    id: "map",
    code: "12033",
    uses: 1,
    exhausted: false,
    damage: 0,
    horror: 0,
  });
  assert.equal(
    turnGuide(s, s.player.location, "map")!.hints[0].control,
    "tool",
  );
  campus(s, 3);
  const library = s.locations.find((l) => l.code === scenario.library)!;
  library.revealed = true;
  library.clues = 2;
  assert.equal(
    turnGuide(s, library.code, "map")!.hints[0].control,
    "investigate",
  );
});
