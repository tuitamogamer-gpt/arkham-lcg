import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { acknowledgeEvents } from "./browser-pacing.mjs";

const browser = await chromium.launch();
const base = process.env.BASE_URL || "http://127.0.0.1:5187";
const output = "output/scenes-check";
await mkdir(output, { recursive: true });
const errors = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "no-preference",
  serviceWorkers: "block",
});
page.setDefaultTimeout(18000);
page.on("pageerror", (e) => errors.push(e.message));
const shot = async (name) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.screenshot({ path: output + "/" + name + ".png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    name,
  );
};
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const media = page.locator(".cover-scene video");
const playing = () =>
  page.waitForFunction(() => {
    const video = document.querySelector(".cover-scene video");
    return video && !video.paused && video.currentTime > 0.05 && video.muted;
  });
const state = () => page.evaluate(() => window.render_game_to_text());
try {
  await page.goto(base);
  await playing();
  const roster = page.locator(".portrait-rail button");
  await roster.first().focus();
  await page.keyboard.press("End");
  assert.ok(
    await roster.last().evaluate((el) => el === document.activeElement),
  );
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  assert.ok(
    await roster.nth(1).evaluate((el) => el === document.activeElement),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await click("Pause background animation");
  await click("Daily case");
  await click("Start daily case");
  await page.locator(".intro-campaign").waitFor();
  assert.ok(await media.evaluate((el) => el.paused));
  await click("Play background animation");
  await playing();
  await shot("flood");
  await click("Continue to scenario intro");
  await page.locator(".intro-scenario").waitFor();
  await playing();
  await shot("study");
  const before = await state();
  await page.keyboard.press("?");
  const guide = page.getByRole("dialog", { name: "Field guide" });
  await guide.waitFor();
  assert.ok(await media.evaluate((el) => el.paused));
  const search = guide.getByRole("searchbox");
  await search.fill("shroud");
  assert.ok((await guide.locator("details[open]").count()) > 0);
  await shot("guide-search");
  await search.fill("xxxxxxxx");
  await guide.getByText(/No matches/).waitFor();
  await click("Clear guide search");
  await page.keyboard.press("Escape");
  await guide.waitFor({ state: "detached" });
  assert.equal(await state(), before);
  await playing();
  await page.setViewportSize({ width: 375, height: 760 });
  await shot("study-phone");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await media.waitFor({ state: "detached" });
  await click("Prepare opening hands");
  await click("Keep hand & begin");
  await acknowledgeEvents(page);
  const atTable = await state();
  await click("Field guide");
  await guide.waitFor();
  await shot("guide-phone");
  await click("Return to investigation");
  await guide.waitFor({ state: "detached" });
  assert.equal(await state(), atTable);
  await click("Campaigns");
  await click("Daily case");
  await click("Replay in a new slot");
  await page.locator(".intro-campaign").waitFor();
  await click("Campaigns");
  await click("Daily case");
  await page.getByText("Earlier saves today (1)").click();
  await page.locator(".daily-others button").first().click();
  await page.locator(".game-page").waitFor();
  assert.equal(await state(), atTable);
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("Campaigns");
  await click("Field guide");
  await shot("guide");
  await page.setViewportSize({ width: 320, height: 670 });
  await shot("guide-narrow");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const blocked = page.waitForEvent("requestfailed", (request) =>
    request.url().endsWith("/art/chronicle/midnight.mp4"),
  );
  await page.route("**/art/chronicle/*.mp4", (route) => route.abort());
  await click("Campaigns");
  await blocked;
  await media.waitFor({ state: "detached" });
  assert.ok(
    await page
      .locator(".cover-scene img")
      .evaluate((el) => el.naturalWidth > 0),
  );
  await click("Continue investigation");
  await page.locator(".game-page").waitFor();

  // Exercise a rollover while the briefing is open. No saved case is
  // replaced and a data-saving connection should not request any video.
  const day = await browser.newPage({ serviceWorkers: "block" });
  day.setDefaultTimeout(18000);
  day.on("pageerror", (e) => errors.push(e.message));
  const videos = [];
  day.on("request", (request) => {
    if (request.url().endsWith(".mp4")) videos.push(request.url());
  });
  await day.addInitScript(() =>
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true },
    }),
  );
  await day.clock.install({ time: new Date("2026-12-26T23:59:05Z") });
  await day.goto(base);
  await day.getByRole("button", { name: "Daily case", exact: true }).click();
  const name = await day.locator(".daily-lead h3").innerText();
  await day.clock.fastForward("01:00");
  await day.locator('time[datetime="2026-12-27"]').waitFor();
  assert.notEqual(await day.locator(".daily-lead h3").innerText(), name);
  await day.getByRole("button", { name: "Start daily case" }).click();
  await day.locator(".intro-campaign").waitFor();
  assert.equal(await day.locator(".cover-scene video").count(), 0);
  assert.deepEqual(videos, []);
  await day.close();
  assert.deepEqual(errors, []);
  console.log(
    "Scenes, motion preferences, field guide, keyboard navigation and daily saves passed.",
  );
} finally {
  await browser.close();
}
