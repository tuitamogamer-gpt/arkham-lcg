import test from "node:test";
import assert from "node:assert/strict";
import {
  canAct,
  canCommit,
  canPlay,
  commitValue,
  continueCampaign,
  createGame,
  engagedWith,
  reduceGame,
  testValue,
} from "../src/game/engine";
import { B, DIM as D } from "../src/game/carcosaShores";
import { nextScenario } from "../src/game/scenario";
import { decodeSave, validSave } from "../src/game/storage";
import type { Action, GameState } from "../src/game/types";

/** Replay real player inputs against seeded starter decks. Cards are selected
 * by printing rather than transient instance IDs. No fixture enemy, hand,
 * campaign flag, encounter, token, location, clue or phase is injected. */
const JOE = "12004",
  GLASS = "12034",
  DOROTHY = "12030",
  GUN = "12019",
  KIT = "12031";
const keep = new Set([
  GUN,
  "12020",
  GLASS,
  DOROTHY,
  KIT,
  "12039",
  "12038",
  "12035",
  "12088",
]);
type Turn = (s: GameState) => Action;
const play =
  (code: string): Turn =>
  (s) => {
    const c = s.player.hand.find((c) => c.code === code);
    assert.ok(c, "Missing " + code);
    assert.equal(canPlay(s, c.id), null);
    return { type: "play", id: c.id };
  };
const act =
  (kind: string, at?: string, using?: string): Turn =>
  (s) => {
    const source = using
      ? s.player.assets.find((a) => a.code === using)?.id
      : undefined;
    if (using) assert.ok(source, "Missing " + using);
    const target =
      kind === "fight" || kind === "curtainMask"
        ? s.enemies.find(
            (en) =>
              en.code === at &&
              en.location === s.player.location &&
              (kind === "curtainMask" || engagedWith(en, s.player)),
          )?.id
        : at;
    assert.equal(
      canAct(s, kind, target, source),
      null,
      kind + " / " + at + " / round " + s.round,
    );
    return { type: "act", kind, source, target };
  };
const move = (to: string) => act("move", to);
const investigate = act("investigate"),
  useKit = act("investigate", undefined, KIT);
const attack = act("fight", "03086"),
  fanatic = act("fight", "03098"),
  shoot = act("fight", "03086", GUN);
const flip: Turn = (s) => act("dimFlip", s.player.location)(s);
const stranger = act("curtainMask", D.mask),
  guide = act("riseGuide"),
  key = act("riseKey"),
  discard = act("riseDiscard");
const tide = act("risePush", "a"),
  ritual = act("risePush", "c");
const island: Turn[][] = [
  [play(GLASS), investigate, play(DOROTHY), move(B.rue)],
  [attack, attack, attack],
  [attack, investigate, move(B.northPain)],
  [fanatic, fanatic, fanatic],
  [fanatic, fanatic, move(B.cultist)],
  [move(B.church), investigate, tide, move(B.cloister)],
  [play(GUN), investigate, tide, guide],
  [shoot, shoot, guide],
  [shoot, shoot, guide],
  [move(B.chapel), investigate, investigate],
];
const tower: Turn[][] = [
  [play("12020"), investigate, investigate],
  [play(DOROTHY), investigate],
  [move(B.rue), investigate, move(B.northEasier)],
  [investigate, move(B.omen)],
  [move(B.church), investigate, ritual, move(B.hall)],
  [investigate, ritual, key, key],
  [play(GLASS), move(B.tower), discard, discard, play("12038")],
  [discard, investigate],
];
const city: Turn[][] = [
  [play(GLASS), play(KIT), useKit, move(D.depths[0])],
  [move(D.palace), stranger, stranger],
  [useKit, investigate, move(D.spires)],
  [useKit, flip, move(D.plains[0]), investigate, flip],
  [investigate, flip, move(D.shore), flip, move(D.ruins[0])],
  [investigate, flip, investigate, flip, investigate, flip],
  [move(D.shore), move(D.depths[0]), investigate, flip],
  [investigate, flip, move(D.palace), flip],
];

function automatic(s: GameState, above: boolean): Action | undefined {
  if (s.introduction && s.introduction !== "complete")
    return { type: "continueIntroduction", page: s.introduction };
  if (s.event) return { type: "continue", eventId: s.event.id };
  if (s.status === "mulligan")
    return {
      type: "mulligan",
      ids: s.player.hand.filter((c) => !keep.has(c.code)).map((c) => c.id),
    };
  if (s.decision) {
    const ids = s.decision.choices.map((c) => c.id);
    let id = ids[0];
    if (ids.includes("a") && ids.includes("c") && s.rise)
      id =
        above || (s.rise.a === 1 && s.rise.c === 1 && s.rise.ritual < 3)
          ? "c"
          : "a";
    if (
      ids.includes("discard") &&
      ids.includes("draw") &&
      s.decision.title === "Broken Steps"
    )
      id = "draw";
    if (ids.includes("push")) id = "push";
    if (ids.includes("doom") && ids.includes("horror")) id = "doom";
    if (ids.includes("heal") && s.decision.title.includes("Rest")) id = "heal";
    if (ids.includes("3") && s.decision.title === "Abbey Tower") id = "3";
    return { type: "choose", id };
  }
  if (s.window) return { type: "passWindow" };
  if (s.test) {
    if (s.test.stage === "revealed") return { type: "resolve" };
    const target = s.test.difficulty + (s.test.kind === "fight" ? 2 : 1);
    const cards = s.player.hand
      .filter(
        (c) =>
          canCommit(s, c.id) &&
          ![GLASS, "12020", GUN, KIT, DOROTHY, "12038", D.traitor].includes(
            c.code,
          ),
      )
      .sort((a, b) => commitValue(s, b.id) - commitValue(s, a.id));
    const bonus = cards.find(
      (c) =>
        c.code ===
        (s.test!.kind === "fight"
          ? "12025"
          : s.test!.kind === "investigate"
            ? "12039"
            : ""),
    );
    const c = bonus ?? (testValue(s) < target ? cards[0] : undefined);
    return c ? { type: "commit", id: c.id } : { type: "reveal" };
  }
}
function playthrough(start: GameState, rounds: Turn[][]) {
  let s = start;
  let round = 0,
    index = 0,
    resumes = 0;
  for (let n = 0; n < 600; n++) {
    // Round-trip every player input and story advance, including prompts
    // during skill tests, clue payments and enemy attacks.
    if (!s.event || s.event.story || s.status === "resolution") {
      const json = JSON.parse(JSON.stringify(s));
      assert.ok(
        validSave(json),
        "Bad save in " + s.scenarioId + " at round " + s.round + ", input " + n,
      );
      const loaded = decodeSave(json);
      assert.ok(loaded);
      s = loaded;
      resumes++;
    }
    if (s.status === "resolution" && !s.event) {
      assert.ok(resumes > 10);
      if (rounds.length) {
        assert.equal(round, rounds.length);
        assert.equal(index, rounds[round - 1].length);
      }
      return s;
    }
    let action = automatic(s, rounds === tower);
    if (!action) {
      if (round !== s.round) {
        round = s.round;
        index = 0;
      }
      const turn = rounds[round - 1]?.[index];
      if (turn) {
        action = turn(s);
        index++;
      } else action = { type: "endTurn" };
    }
    const next = reduceGame(s, action, { tempo: "fast" });
    assert.notEqual(next, s, "No progress at input " + n);
    assert.ok(!next.error, next.error || "");
    s = next;
  }
  throw Error("Replay did not terminate.");
}
test("Pallid Mask → Black Stars Rise → Dim Carcosa, preserving a real starter deck, trauma and story choices through JSON resumes", () => {
  const previous = playthrough(
    createGame("easy", 1, [JOE], {}, { scenarioId: "03240" }),
    [],
  );
  assert.equal(previous.campaign.result, "pallidNone");
  assert.equal(previous.player.physicalTrauma, 1);
  assert.equal(nextScenario(previous)?.code, B.scenario);
  const start = continueCampaign(previous, {}, 14);
  assert.equal(start.player.damage, 1);
  const below = playthrough(start, island);
  assert.equal(below.campaign.result, "riseR1");
  assert.equal(below.campaign.carcosa?.path, "below");
  assert.equal(below.campaign.carcosa?.doubt, 1);
  assert.equal(nextScenario(below)?.code, D.scenario);
  const finale = continueCampaign(below, {}, 79);
  assert.equal(finale.dim?.version, 2);
  assert.equal(finale.player.damage, 1);
  assert.ok(finale.player.removed?.some((c) => c.code === D.mask));
  const win = playthrough(finale, city);
  assert.equal(win.campaign.result, "dimR2");
  assert.equal(win.dim?.secret, JOE);
  assert.equal(win.campaign.carcosa?.path, "below");
  assert.equal(win.campaign.carcosa?.hastur, "dimR2");
  assert.equal(nextScenario(win), undefined);
  assert.throws(() => continueCampaign(win));
});
test("A second seeded island crosses the tower route by spending clues and emptying the investigator's hand", () => {
  const win = playthrough(
    createGame("easy", 5, [JOE], {}, { scenarioId: B.scenario }),
    tower,
  );
  assert.equal(win.campaign.result, "riseR2");
  assert.equal(win.campaign.carcosa?.path, "above");
  assert.equal(win.player.hand.length, 0);
  assert.ok(win.rise?.key);
});
test("An Expert team can continue from a failed island crossing into the finale without losing its ledger", () => {
  const lost = playthrough(
    createGame("expert", 69, [JOE, "01004"], {}, { scenarioId: B.scenario }),
    [],
  );
  assert.equal(lost.campaign.result, "riseR3");
  assert.equal(nextScenario(lost)?.code, D.scenario);
  const below = continueCampaign(lost, {}, 17);
  assert.equal(below.difficulty, "expert");
  assert.equal(below.campaign.carcosa?.path, lost.campaign.carcosa?.path);
  const last = playthrough(below, []);
  assert.ok(["dimR4", "dimR5"].includes(last.campaign.result!));
  assert.equal(nextScenario(last), undefined);
});
