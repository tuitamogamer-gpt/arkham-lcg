import assert from "node:assert/strict";
import test from "node:test";
import { canPlay, testValue, party } from "../src/game/engine";
import { decodeSave, validSave } from "../src/game/storage";
import { reduceGame } from "./helpers";
import {
  begin,
  choose,
  enemy,
  equip,
  finish,
  give,
  ready,
  reveal,
} from "./upgradeFixtures";

const event = "01692";
function setup(bag: string[], performer = "01003") {
  const s = ready([performer], bag);
  give(s, event);
  return s;
}
const investigate = (s: ReturnType<typeof setup>) =>
  reveal(begin(s, "investigate"));
test("Eucatastrophe is offered on the revealed auto-fail, never as a normal action. Skids resolves his printed elder sign", () => {
  let s = setup(["auto_fail"]);
  assert.match(canPlay(s, s.player.hand[0].id) || "", /reaction window/);
  s = investigate(s);
  assert.equal(s.decision?.title, "Eucatastrophe");
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["keep", "play"],
  );
  const json = JSON.parse(JSON.stringify(s));
  assert.ok(validSave(json));
  s = choose(decodeSave(json)!, "play");
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  assert.equal(s.test?.modifier, 2);
  assert.equal(s.test?.success, true);
  assert.deepEqual(s.bag, ["auto_fail"]);
  assert.equal(s.player.resources, 8);
  assert.equal(s.player.actions, 2);
  assert.equal(s.player.hand.length, 0);
  assert.equal(s.player.discard.at(-1)?.code, event);
  s = finish(s);
  assert.equal(s.player.resources, 10);
});
test("Keeping an automatic failure spends neither a card nor resources", () => {
  const s = choose(investigate(setup(["auto_fail"])), "keep");
  assert.deepEqual(s.test?.tokens, ["auto_fail"]);
  assert.equal(s.test?.success, false);
  assert.equal(s.player.resources, 10);
  assert.equal(s.player.hand[0].code, event);
});
for (const token of ["-2", "-3", "-4"]) {
  test(
    "A skill of three can replace " +
      token +
      " exactly when it would be reduced to zero",
    () => {
      const s = investigate(setup([token]));
      if (token === "-2") {
        assert.equal(s.decision, null);
        assert.equal(s.test?.success, false);
      } else {
        assert.equal(s.decision?.title, "Eucatastrophe");
        assert.equal(choose(s, "play").test?.success, true);
      }
    },
  );
}
test("Committed icons count when computing the trigger, and the committed event cannot be played", () => {
  let s = setup(["-3"]);
  const id = s.player.hand[0].id;
  give(s, event);
  s = reduceGame(begin(s, "investigate"), { type: "commit", id });
  assert.equal(testValue(s), 5);
  assert.equal(reveal(s).decision, null);
  s = setup(["auto_fail"]);
  const eventId = s.player.hand[0].id;
  s = reduceGame(begin(s, "investigate"), { type: "commit", id: eventId });
  assert.equal(reveal(s).decision, null);
});
test("An earlier tablet counts toward the threshold. The later replacement retains its predecessor", () => {
  let s = setup(["tablet", "-2"]);
  s.seed = 1;
  s = investigate(s);
  assert.equal(s.decision?.title, "Eucatastrophe");
  s = choose(s, "play");
  assert.deepEqual(s.test?.tokens, ["tablet", "elder_sign"]);
  assert.equal(s.test?.modifier, 1);
});
test("An eligible tablet is replaced before it can reveal another token", () => {
  let s = setup(["tablet", "auto_fail"], "01004");
  s.seed = 1;
  s.difficulty = "hard";
  s.player.horror = 3;
  s = investigate(s);
  assert.match(s.decision!.description, /tablet/);
  s = choose(s, "play");
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  assert.equal(s.test?.modifier, 3);
});
test("An ordinary failure, excessive cost or a prohibited cancellation never gives a free replacement", () => {
  for (const reason of ["cost", "prohibited", "events"]) {
    const s = setup(["auto_fail"]);
    if (reason === "cost") s.player.resources = 1;
    else if (reason === "prohibited") s.player.threats.push("60403");
    else s.player.flags.languor_event = true;
    const result = investigate(s);
    assert.equal(result.decision, null);
    assert.equal(result.test?.success, false);
  }
});
test("Dark Future still allows a numerical token to be canceled", () => {
  const s = setup(["-4"]);
  s.player.threats.push("60403");
  assert.equal(choose(investigate(s), "play").test?.success, true);
});
test("Wendy may pay, discard to redraw or keep the token. Her Amulet resolves the replacement and returns the event to her deck", () => {
  let s = setup(["auto_fail"], "01005");
  const id = s.player.hand[0].id;
  equip(s, "01014");
  s = investigate(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["keep", "play", id],
  );
  s = choose(s, "play");
  assert.equal(s.test?.autoSuccess, true);
  assert.equal(s.player.deck.at(-1)?.id, id);
  assert.equal(s.player.discard.length, 0);
});
test("Stella receives her ordinary elder sign choice independently of the replacement", () => {
  let s = choose(investigate(setup(["auto_fail"], "60501")), "play");
  assert.equal(s.decision?.title, "Stella’s elder sign");
  assert.equal(choose(s, "fail").test?.success, false);
  assert.equal(choose(s, "keep").test?.success, true);
});
test("Nihilism still remembers the canceled automatic failure", () => {
  let s = setup(["auto_fail"]);
  s.player.threats.push("60404");
  s = choose(investigate(s), "play");
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.horror, 1);
  assert.equal(s.test?.success, true);
});
test("Lucky Dice and Eucatastrophe offer the performer a single choice. The replacement does not roll the dice", () => {
  let s = setup(["-4", "auto_fail"]);
  equip(s, "02230");
  s.seed = 1;
  s = investigate(s);
  assert.deepEqual(
    s.decision?.choices.map((c) => c.id),
    ["keep", "play", "dice"],
  );
  s = choose(s, "play");
  assert.equal(s.player.assets[0].code, "02230");
  assert.equal(s.player.resources, 8);
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
});
test("Holding an ineligible Eucatastrophe does not suppress Sacrificial Doll's later reaction", () => {
  const s = setup(["0", "elder_thing"]);
  equip(s, "60458");
  s.seed = 1;
  const prompted = investigate(s);
  assert.equal(prompted.decision?.title, "Sacrificial Doll");
});
test("The sign can replace the auto-fail drawn by Sacrificial Doll after paying for the redraw", () => {
  let s = setup(["0", "auto_fail"]);
  s.seed = 1;
  equip(s, "60458");
  s = choose(investigate(s), "use");
  s = choose(s, "self");
  assert.equal(s.decision?.title, "Eucatastrophe");
  assert.equal(s.player.damage, 1);
  s = choose(s, "play");
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  assert.equal(s.test?.success, true);
});
test("A teammate paying for Contingency still lets the performer replace the next token, then offers the teammate the next redraw", () => {
  let s = ready(["01003", "60351"], ["-1"]);
  const helper = party(s)[1];
  const skill = give(s, "60383", helper);
  give(s, event);
  const foe = enemy(s);
  s = begin(s, "fight", undefined, foe.id);
  s = reduceGame(s, { type: "commit", id: skill.id });
  s = reveal(s);
  assert.equal(s.decision?.title, "Contingency");
  s.bag = ["auto_fail"];
  s = choose(s, "cancel");
  assert.equal(s.decision?.title, "Eucatastrophe");
  assert.equal(s.player.code, "01003");
  assert.ok(validSave(s));
  s = choose(s, "play");
  assert.equal(s.decision?.title, "Contingency");
  assert.equal(s.player.code, "60351");
  s = choose(s, "keep");
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  assert.equal(s.player.code, "01003");
  assert.equal(s.player.resources, 8);
  assert.equal(party(s)[1].resources, 7);
});
test("Premonition's sealed auto-fail becomes the performer’s elder sign and is returned to the bag only once", () => {
  let s = setup(["-2"]);
  equip(s, "12064", { sealed: "auto_fail" });
  s = choose(investigate(s), "play");
  assert.deepEqual(s.test?.tokens, ["elder_sign"]);
  assert.deepEqual(s.bag, ["-2", "auto_fail"]);
  assert.equal(s.player.assets.length, 0);
});
