import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChaosBagPreview } from "../src/components/ChaosBagPreview";
import { createGame } from "../src/game/engine";
import { CHAPTERS } from "../src/game/scenario";

test("setup previews the actual starting bag for every chapter and difficulty", () => {
  const names: Record<string, string> = {
    skull: "Skull",
    cultist: "Cultist",
    tablet: "Tablet",
    elder_thing: "Elder Thing",
    auto_fail: "Auto-fail",
    elder_sign: "Elder Sign",
  };
  const investigators = ["12004"];
  for (const { code: scenarioId, name } of CHAPTERS) {
    for (const difficulty of ["easy", "standard", "hard", "expert"] as const) {
      const { bag } = createGame(
        difficulty,
        42,
        investigators,
        {},
        { scenarioId },
      );
      const html = renderToStaticMarkup(
        createElement(ChaosBagPreview, {
          scenarioId,
          difficulty,
          investigators,
        }),
      );
      const expected = bag.map((token) => names[token] ?? token);
      const shown = [
        ...html.matchAll(/aria-label="([^"]+): (\d+) tokens?"/g),
      ].flatMap(([, label, count]) => Array<string>(Number(count)).fill(label));
      assert.deepEqual(
        shown.sort(),
        expected.sort(),
        name + " · " + difficulty,
      );
      assert.ok(html.includes(`<strong>${bag.length} tokens</strong>`));
    }
  }
});
