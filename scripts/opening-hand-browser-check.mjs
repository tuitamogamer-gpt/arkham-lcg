import assert from "node:assert/strict";
import { chromium } from "playwright";
import { acknowledgeEvents } from "./browser-pacing.mjs";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const state = async () =>
    JSON.parse(await page.evaluate(() => window.render_game_to_text()));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:5187");
  await click("Begin your investigation");
  await click("Select Daniela Reyes");
  await click("Select Trish Scarborough");
  const comparison = page.locator(".party-decks");
  assert.match(await comparison.innerText(), /Included in the 2026 core set/);
  await comparison.locator("summary").click();
  assert.equal(await comparison.locator("strong").count(), 3);
  await click("Play solo as André Patel");
  assert.equal(await page.locator(".party-member").count(), 1);
  assert.match(await comparison.innerText(), /35 cards/);
  await click("Deck and source for André Patel");
  await page.locator(".setup-deck .library-deck-contents summary").click();
  await page.locator(".setup-deck .library-deck-card").first().click();
  await page.locator(".detail-art").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".detail-art").waitFor({ state: "detached" });
  await page.locator(".modal:has(> .setup-deck) > .close").click();
  assert.equal(
    await button("Deck and source for André Patel").evaluate(
      (el) => el === document.activeElement,
    ),
    true,
  );

  await page.getByLabel("Search investigators and sets").fill("Carolyn");
  await click("Select Carolyn Fern");
  await click("Reset filters");
  await click("Enter Miskatonic University");
  await page.locator(".intro-campaign").waitFor();
  await acknowledgeEvents(page);
  const cards = page.locator(".mulligan-hand .card-face");
  const marked = page.locator(".opening-card.replacing");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 5);
  const before = await state();
  await page.keyboard.press("1");
  await page.keyboard.press("3");
  assert.equal(await marked.count(), 2);
  await page.locator(".read-opening").first().click();
  await page.locator(".detail-art").waitFor();
  await page.keyboard.press("4");
  await page.keyboard.press("Escape");
  assert.equal(
    await marked.count(),
    2,
    "Reading a card suspends hand shortcuts",
  );
  await click("Clear marks");
  assert.equal(await marked.count(), 0);
  await click("Mark all");
  assert.equal(await marked.count(), 5);
  await cards.first().click();
  assert.equal(await marked.count(), 4);
  assert.deepEqual(await state(), before, "No game changes until confirmation");
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [820, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const box = await button("Replace 4 & begin").boundingBox();
    assert.ok(
      box && box.y >= 0 && box.y + box.height <= height,
      "Confirmation stays on screen",
    );
    assert.ok(
      await page
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      "No horizontal scroll",
    );
  }
  await click("Replace 4 & begin");
  await button("Keep hand & begin").waitFor();
  assert.equal(await marked.count(), 0);
  assert.equal((await state()).activeInvestigator, "60251");
  await click("Keep hand & begin");
  await acknowledgeEvents(page);
  assert.equal((await state()).status, "playing");
  assert.deepEqual(errors, []);
  console.log("Party selection, deck inspection and opening hands passed.");
} finally {
  await browser.close();
}
