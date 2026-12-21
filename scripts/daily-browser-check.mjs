import assert from "node:assert/strict";
import { chromium } from "playwright";
import { acknowledgeEvents } from "./browser-pacing.mjs";

const browser = await chromium.launch();
const base = process.env.BASE_URL || "http://127.0.0.1:5187";
const errors = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(8000);
page.on("pageerror", (error) => errors.push(error.message));
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const saves = () =>
  page.evaluate(() => {
    const { slots } = JSON.parse(
      localStorage.getItem("arkham-chronicle:saves"),
    );
    return slots.map((slot) =>
      JSON.parse(localStorage.getItem("arkham-chronicle:save:" + slot.id)),
    );
  });
const state = () => page.evaluate(() => window.render_game_to_text());
const snapshot = () =>
  page.waitForFunction(() => {
    const index = JSON.parse(localStorage.getItem("arkham-chronicle:saves"));
    const game = JSON.parse(
      localStorage.getItem("arkham-chronicle:save:" + index?.active),
    );
    return game?.introduction === "complete" && game.status === "mulligan";
  });
try {
  await page.goto(base);
  await page.locator(".campaign-cover").waitFor();
  assert.equal(await page.locator(".cover-scene video").count(), 0);
  await click("Begin your investigation");
  await page.locator(".setup-modal").waitFor();
  await page.waitForTimeout(420);
  assert.equal(
    await page.getByRole("tooltip").count(),
    0,
    "no accidental preview on opening setup",
  );
  await page.keyboard.press("Escape");
  await click("Next investigators");
  await page.waitForFunction(
    () => document.querySelector(".portrait-rail").scrollLeft > 0,
  );
  await click("Previous investigators");
  await click("Daily case");
  await click("Start daily case");
  await page.locator(".intro-campaign").waitFor();
  await acknowledgeEvents(page);
  await snapshot();
  const [first] = await saves();
  assert.ok(first.dailyDate);
  assert.equal(first.partyOrder.length, 1);
  assert.equal(first.difficulty, "standard");
  await page.locator(".mulligan-hand .card-face").first().click();
  await page.locator(".read-opening").first().click();
  await page.locator(".detail-art").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Replace 1 & begin" }).waitFor();
  await page.reload();
  await click("Daily case");
  await click("Resume today’s case");
  await click("Keep hand & begin");
  await acknowledgeEvents(page);
  const before = await state();
  for (const [key, area] of [
    ["h", ".hand-section"],
    ["m", ".location-board"],
    ["a", ".objective-ribbon"],
  ]) {
    await page.keyboard.press(key);
    assert.ok(
      await page.locator(area).evaluate((el) => document.activeElement === el),
    );
  }
  assert.equal(before, await state(), "navigation spends no actions");
  await click("Campaigns");
  await click("Daily case");
  await click("Replay in a new slot");
  await page.locator(".intro-campaign").waitFor();
  await acknowledgeEvents(page);
  await snapshot();
  const games = await saves();
  assert.equal(games.length, 2);
  const replay = games.find((s) => s.id !== first.id);
  assert.equal(first.dailyDate, replay.dailyDate);
  assert.deepEqual(first.player.hand, replay.player.hand);
  assert.deepEqual(first.encounterDeck, replay.encounterDeck);
  await page.reload();
  await page.setViewportSize({ width: 320, height: 680 });
  await click("Start a new investigation");
  await page.locator(".quick-setup-nav button").last().click();
  await click("First game");
  assert.equal(
    await page
      .getByRole("button", { name: "easy", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await page
      .getByRole("button", { name: "smart", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Random party");
  assert.equal(await page.locator(".party-member").count(), 1);
  assert.doesNotMatch(
    await page.locator(".party-summary").innerText(),
    /Joe Diamond/,
  );
  await click("Preview the chaos bag");
  await page.locator(".chaos-bag-preview").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".quick-setup-nav button").first().click();
  await page.getByRole("button", { name: "Select Daniela Reyes" }).waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click("Pause background animation");
  assert.equal(
    await page.locator(".cover-scene video").evaluate((el) => el.paused),
    true,
  );
  await click("Play background animation");
  await page.waitForFunction(
    () => document.querySelector(".cover-scene video")?.paused === false,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".cover-scene video").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log(
    "Daily case, replay, restore, card reading, shortcuts, mobile setup, motion controls passed.",
  );
} finally {
  await browser.close();
}
