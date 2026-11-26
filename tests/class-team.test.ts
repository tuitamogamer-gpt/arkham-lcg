import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGame } from "./helpers";
import { party } from "../src/game/engine";
import { card, PLAYABLE_INVESTIGATORS, STARTER_DECKS } from "../src/game/data";
import {
  CLASS_TEAMS,
  PLAYER_CLASSES,
  classAccessLevel,
  partyClass,
} from "../src/game/classTeam";
import type { Card } from "../src/game/types";

const codes = (playerClass: (typeof PLAYER_CLASSES)[number]) =>
  CLASS_TEAMS[playerClass].map((member) => member.code);

test("a class team is the class's own investigator, then the one who takes its cards", () => {
  // Core 2026 Deckbuilding Options: each class is one investigator's own
  // class (level 0–5) and another's second class (level 0–2). Tommy Muldoon's
  // own deck adds a second Guardian.
  assert.deepEqual(CLASS_TEAMS, {
    guardian: [{ code: "12001" }, { code: "60151" }, { code: "60101" }],
    seeker: [
      { code: "12004" },
      { code: "60251" },
      { code: "12007", guestLevel: 2 },
    ],
    rogue: [
      { code: "12007" },
      { code: "60351" },
      { code: "12010", guestLevel: 2 },
    ],
    mystic: [
      { code: "12010" },
      { code: "60451" },
      { code: "12013", guestLevel: 2 },
    ],
    survivor: [
      { code: "12013" },
      { code: "60551" },
      { code: "12001", guestLevel: 2 },
    ],
  });
});

test("every member of a class team brings that class's cards to the table", () => {
  for (const playerClass of PLAYER_CLASSES)
    for (const member of CLASS_TEAMS[playerClass]) {
      const cards = STARTER_DECKS[member.code].filter(
        (code) => card(code).faction_code === playerClass,
      );
      assert.ok(
        cards.length >= 6,
        `${card(member.code).name} plays ${cards.length} ${playerClass} cards`,
      );
    }
  // Nobody else does: the option leaves no user of a class behind, unless
  // the team already fills all three seats (Joe Diamond's Guardian cards,
  // once Nathaniel Cho made Guardian a full table of its own class).
  for (const playerClass of PLAYER_CLASSES.filter(
    (c) => CLASS_TEAMS[c].length < 3,
  ))
    for (const code of PLAYABLE_INVESTIGATORS.filter(
      (code) => !codes(playerClass).includes(code),
    ))
      assert.ok(
        STARTER_DECKS[code].every((c) => card(c).faction_code !== playerClass),
        `${card(code).name} holds ${playerClass} cards outside its team`,
      );
});

test("a whole class team can start Spreading Flames with its own investigator in the lead", () => {
  for (const playerClass of PLAYER_CLASSES) {
    const team = codes(playerClass);
    // The table seats one to three investigators.
    assert.ok(team.length >= 1 && team.length <= 3, playerClass);
    const s = createGame("standard", 20261121, team);
    assert.deepEqual(s.partyOrder, team);
    assert.deepEqual(
      party(s).map((p) => p.code),
      team,
    );
    assert.equal(s.player.code, team[0]);
    assert.equal(card(team[0]).faction_code, playerClass);
    assert.equal(s.status, "mulligan");
  }
});

test("the chosen class is read from the party, whoever leads it", () => {
  for (const playerClass of PLAYER_CLASSES) {
    const team = codes(playerClass);
    assert.equal(partyClass(team), playerClass);
    assert.equal(partyClass([...team].reverse()), playerClass);
    // One seat short, or one seat more, is no longer that class's team.
    assert.equal(partyClass(team.slice(0, 1)), undefined);
    const outsider = PLAYABLE_INVESTIGATORS.find((c) => !team.includes(c))!;
    assert.equal(partyClass([...team, outsider]), undefined);
  }
  // Joe Diamond and Dexter Drake share no class.
  assert.equal(partyClass(["12004", "12010"]), undefined);
  assert.equal(partyClass([]), undefined);
});

test("no two classes field the same party", () => {
  const parties = PLAYER_CLASSES.map((playerClass) =>
    [...codes(playerClass)].sort().join(),
  );
  assert.equal(new Set(parties).size, PLAYER_CLASSES.length);
});

test("limited deckbuilding options do not make an investigator part of a class", () => {
  const manifest = JSON.parse(
    readFileSync(
      new URL("../public/data/catalog.json", import.meta.url),
      "utf8",
    ),
  );
  const catalog: Card[] = manifest.cardFiles.flatMap((path: string) =>
    JSON.parse(
      readFileSync(new URL(`../public${path}`, import.meta.url), "utf8"),
    ),
  );
  const investigator = (code: string) => catalog.find((c) => c.code === code)!;
  // Roland Banks: Guardian 0–5, Seeker 0–2.
  assert.equal(classAccessLevel(investigator("01001"), "guardian"), 5);
  assert.equal(classAccessLevel(investigator("01001"), "seeker"), 2);
  assert.equal(classAccessLevel(investigator("01001"), "mystic"), undefined);
  // Zoey Samaras: at most five level 0 cards of the other classes.
  assert.equal(classAccessLevel(investigator("02001"), "guardian"), 5);
  assert.equal(classAccessLevel(investigator("02001"), "rogue"), undefined);
  // Carolyn Fern: Guardian 0–3, and at most fifteen Seeker or Mystic cards.
  assert.equal(classAccessLevel(investigator("05001"), "guardian"), 3);
  assert.equal(classAccessLevel(investigator("05001"), "seeker"), undefined);
  // Mandy Thompson chooses her second class while building the deck.
  assert.equal(classAccessLevel(investigator("06002"), "seeker"), 5);
  assert.equal(classAccessLevel(investigator("06002"), "mystic"), undefined);
});
