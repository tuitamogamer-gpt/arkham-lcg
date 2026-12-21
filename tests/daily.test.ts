import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyCase } from "../src/game/daily";
import { PLAYABLE_INVESTIGATORS } from "../src/game/data";
import { createGame } from "../src/game/engine";
import { decodeSave, summarize, validSave } from "../src/game/storage";

test("daily deal rotates every UTC midnight and covers the playable roster", () => {
  const start = new Date("2026-12-21T00:00:00Z");
  const cases = PLAYABLE_INVESTIGATORS.map((_, i) =>
    dailyCase(new Date(start.getTime() + i * 86400000)),
  );
  assert.deepEqual(cases[0], dailyCase(new Date("2026-12-22T00:59:59+01:00")));
  assert.equal(cases[1].date, "2026-12-22");
  assert.equal(new Set(cases.map((d) => d.seed)).size, cases.length);
  assert.deepEqual(
    new Set(cases.map((d) => d.investigator)),
    new Set(PLAYABLE_INVESTIGATORS),
  );
  for (const day of cases) {
    const deal = () => createGame(day.difficulty, day.seed, [day.investigator]);
    const game = deal();
    assert.deepEqual(game.player.hand, deal().player.hand);
    assert.deepEqual(game.encounterDeck, deal().encounterDeck);
    assert.equal(validSave(game), true);
    game.dailyDate = day.date;
    assert.equal(decodeSave(game)?.dailyDate, day.date);
    assert.equal(summarize(game).dailyDate, day.date);
    for (const bad of ["2026-02-30", "unknown", null, {}])
      assert.equal(validSave({ ...game, dailyDate: bad }), false);
  }
});
