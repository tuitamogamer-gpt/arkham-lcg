// Run with node --import tsx scripts/campaign-browser-check.mjs after starting Vite.
// Use isolated browser profiles and real exported states for later checkpoints.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { createGame, reduceGame } from "../tests/helpers.ts";
import { resolve } from "../tests/upgradeFixtures.ts";
import { validSave, summarize } from "../src/game/storage.ts";
import { acknowledgeEvents } from "./browser-pacing.mjs";
const url = process.env.BASE_URL || "http://127.0.0.1:5203/";
const out = "output/campaign-browser";
await mkdir(out, { recursive: true });
const errors = [];
const browser = await chromium.launch();
const session = async (save, width = 1440, height = 960) => {
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource"))
      errors.push(m.text());
  });
  await page.route("**/*", (route) =>
    /^https?:/.test(route.request().url()) &&
    !route.request().url().startsWith(new URL(url).origin)
      ? route.abort()
      : route.continue(),
  );
  page.setDefaultTimeout(9000);
  if (save) {
    assert.ok(validSave(save), "invalid initial save");
    await page.addInitScript(
      ({ save, summary }) => {
        if (localStorage.getItem("arkham-chronicle:saves")) return;
        localStorage.setItem(
          "arkham-chronicle:saves",
          JSON.stringify({ active: save.id, slots: [summary] }),
        );
        localStorage.setItem(
          "arkham-chronicle:save:" + save.id,
          JSON.stringify(save),
        );
      },
      { save, summary: summarize(save) },
    );
  }
  await page.goto(url);
  await page.waitForFunction(
    () => typeof window.render_game_to_text === "function",
  );
  return page;
};
const button = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" }).first();
const state = async (page) =>
  JSON.parse(await page.evaluate(() => window.render_game_to_text()));
const shot = async (page, name) => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll(".campus img")].map((i) =>
        i.decode().catch(() => null),
      ),
    );
  });
  await page.screenshot({ path: out + "/" + name + ".png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
    "page overflows " + name,
  );
};
const fixture = (code, seed = 289) => {
  let s = createGame("standard", seed, ["12004"], {}, { scenarioId: code });
  while (s.status === "mulligan")
    s = reduceGame(s, { type: "mulligan", ids: [] });
  return s;
};
async function begin(page) {
  await page.locator(".intro-scenario").waitFor();
  await acknowledgeEvents(page);
  await button(page, "Keep hand & begin").click();
  await acknowledgeEvents(page);
  await page.locator(".campus").waitFor();
}
async function testIntro(code, name, next, count) {
  const save = resolve(fixture(code), {
    kind: "finish",
    source: code === "12105" ? "saved" : "smokeR1",
    actor: "scenario",
  });
  const page = await session(save);
  await button(page, "Review the outcome").click();
  const play = button(page, "Continue to " + name);
  await play.scrollIntoViewIfNeeded();
  await shot(page, code + "-resolution");
  await play.click();
  await begin(page);
  const game = await state(page);
  assert.equal(game.scenarioId, next);
  assert.equal(game.locations.length, count);
  assert.equal(await page.locator(".map-location").count(), count);
  assert.equal(await page.locator(".story-card").count(), 2);
  await shot(page, next + "-map");
  await button(page, "List view").click();
  await page.locator(".campus-list").waitFor();
  await shot(page, next + "-list");
  await page.reload();
  if (await page.locator(".home-session").count())
    await button(page, "Return to the table").click();
  assert.equal((await state(page)).scenarioId, next);
  await page.close();
}
try {
  await testIntro("12105", "Smoke and Mirrors", "12133", 9);
  await testIntro("12133", "Queen of Ash", "12168", 7);
  for (const [code, name] of [
    ["12133", "Smoke and Mirrors"],
    ["12168", "Queen of Ash"],
  ]) {
    const page = await session(undefined, 390, 844);
    await page.locator(".night-chapter").filter({ hasText: name }).click();
    await button(page, "Begin " + name).click();
    await begin(page);
    assert.equal((await state(page)).scenarioId, code);
    await page.locator(".campus").scrollIntoViewIfNeeded();
    await shot(page, code + "-phone");
    assert.ok(
      await page
        .locator(".campus-list")
        .evaluate((el) =>
          [...el.querySelectorAll(".map-location")].every(
            (row) =>
              row.clientWidth > el.clientWidth * 0.74 &&
              [...row.querySelectorAll("h3")].every(
                (h) => h.scrollWidth <= h.clientWidth + 2,
              ),
          ),
        ),
      "mobile location titles must fit their list",
    );
    await page.close();
  }
  const cistern = fixture("12168");
  cistern.player.location = "12185";
  cistern.locations.find((l) => l.code === "12185").revealed = true;
  cistern.player.clues = 4;
  const page = await session(cistern);
  await button(page, "Return to the table").click();
  await page.locator(".campus").waitFor();
  await button(page, /Move to Underground Cistern/).click();
  await acknowledgeEvents(page);
  await button(page, /Spend clues and enter/).click();
  await acknowledgeEvents(page);
  assert.equal((await state(page)).act, 2);
  await shot(page, "cistern");
  await button(page, /Fast · Discard Fire!/).click();
  await acknowledgeEvents(page);
  assert.equal((await state(page)).player.clues, 0);
  assert.ok(
    !(await state(page)).locations.find((l) => l.code === "12174").fire,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Browser campaign handoffs, two mobile launches, maps, payments, Fast extinguishing and reload passed.",
  );
} catch (err) {
  console.error(errors.slice(0, 5));
  for (const context of browser.contexts())
    for (const page of context.pages()) {
      await page.screenshot({ path: out + "/failure.png" });
      console.error((await page.locator("body").innerText()).slice(-780));
    }
  throw err;
} finally {
  await browser.close();
}
