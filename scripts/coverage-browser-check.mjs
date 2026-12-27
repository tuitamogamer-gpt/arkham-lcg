// Open the card archive in a new profile and inspect the actual downloaded files.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const base = process.env.BASE_URL || "http://127.0.0.1:5203";
const out = "output/coverage-browser";
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    try {
      page.setDefaultTimeout(10000);
      await page.route("**/*", (r) =>
        /^https?:/.test(r.request().url()) &&
        !r.request().url().startsWith(new URL(base).origin)
          ? r.abort()
          : r.continue(),
      );
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(base);
      const button = (name) =>
        page.getByRole("button", { name, exact: true }).first();
      await button("Card archive").click();
      const support = page.getByLabel("Filter by browser rules");
      const search = page.getByRole("searchbox", { name: "Search cards" });
      const spoiler = page.getByRole("checkbox", {
        name: /Show encounter and story cards/,
      });
      const count = page.locator(".collection-result-count");
      const download = async () => {
        const [file] = await Promise.all([
          page.waitForEvent("download"),
          button("Export results · CSV").click(),
        ]);
        return readFile(await file.path(), "utf8");
      };
      await search.fill("01520");
      await support.selectOption("matching");
      await page
        .locator('.coverage-status[data-rules="matching"]')
        .first()
        .waitFor();
      assert.match(
        await page.locator(".coverage-status").first().innerText(),
        /01020/,
      );
      const match = await download();
      assert.ok(match.includes('"01520"') && match.includes('"01020"'));
      await search.fill("");
      await support.selectOption("manual");
      const hidden = await download();
      assert.ok(!hidden.includes('"04043"'));
      await spoiler.check();
      for (const [mode, n] of [
        ["manual", 4631],
        ["matching", 126],
        ["scripted", 1421],
        ["all", 6178],
      ]) {
        await support.selectOption(mode);
        assert.equal(
          Number((await count.innerText()).split(" ")[0].replace(/\D/g, "")),
          n,
        );
        if (mode === "manual") {
          const manual = await download();
          assert.ok(manual.includes('"04043"'));
          assert.ok(!manual.includes('"03043"'));
          assert.equal(manual.split("\r\n").length, n + 2);
          await page.screenshot({ path: out + "/manual-" + width + ".png" });
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
        }
      }
      await support.selectOption("manual");
      await button("Clear filters").click();
      assert.equal(await spoiler.isChecked(), false);
      assert.equal(await support.inputValue(), "all");
      await button("Investigator files").click();
      await page.getByLabel("Search investigators and sets").fill("01501");
      await page
        .getByLabel("Filter investigators by deck availability")
        .selectOption("playable");
      await button("View Roland Banks deck and source").click();
      await button("Play with Core #01001").click();
      const chosen = page.locator(
        ".setup-modal .investigator-choice[aria-pressed=true]",
      );
      assert.equal(await chosen.count(), 1);
      assert.match(await chosen.innerText(), /Roland Banks/);
      const menu = page.locator(".deck-swaps");
      await menu.locator("summary").first().click();
      await menu.locator(".starting-list summary").click();
      await button("Show current list").click();
      const input = menu.getByRole("textbox");
      const slots = {};
      for (const line of (await input.inputValue()).split("\n")) {
        const [qty, code] = line.split("x ");
        slots[code === "01020" ? "01520" : code] = Number(qty);
      }
      await input.fill(JSON.stringify({ investigator_code: "01501", slots }));
      await button("Check list").click();
      const review = await menu.locator(".deck-review").innerText();
      assert.match(review, /01501 → 01001/);
      assert.match(review, /01520 → 01020/);
      await button("Use this list").click();
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        width,
        "filter, revised investigator, deck aliases, hidden cards and CSV",
      );
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
