// Start Vite first. Creates temporary profiles with no remote asset access.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const url = process.env.BASE_URL || "http://127.0.0.1:5203/";
const out = "output/manual-table";
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 990 },
      reducedMotion: "reduce",
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("Failed to load resource"))
        errors.push(m.text());
    });
    page.setDefaultTimeout(7500);
    await page.route("**/*", (r) =>
      /^https?:/.test(r.request().url()) &&
      !r.request().url().startsWith(new URL(url).origin)
        ? r.abort()
        : r.continue(),
    );
    const click = (name) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    const state = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("chronicle.open-table.v1")),
      );
    const shot = async (label) => {
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      await page.screenshot({ path: out + "/" + label + width + ".png" });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "Overflow " + label + width,
      );
    };
    async function open() {
      await click("Expansions & campaigns");
      await click("Open manual table");
      await page.locator(".ot-root").waitFor();
    }
    try {
      await page.goto(url);
      await open();
      assert.ok(
        (await page
          .locator(".ot-setup select")
          .first()
          .locator("option")
          .count()) >= 154,
      );
      await shot("setup");
      await click(/^Edit deck/);
      await page.locator(".ot-editor").waitFor();
      await shot("deck");
      await page.getByText("Replace from card codes or deck JSON").click();
      await page
        .getByLabel("Deck list", { exact: true })
        .fill("2x 01088\n01087\n2x 01089\n01090\n01091\n01092\n01093");
      await click("Read list");
      await click("Use this list");
      await click("Deal the table");
      await page.locator(".ot-story").waitFor();
      const original = await state();
      assert.equal(original.seats[0].deck.length, 9);
      assert.equal(original.pieces.filter((c) => c.zone === "hand").length, 5);
      await click("Add resources");
      const money = async () =>
        (await state()).pieces.find((c) => c.zone === "investigator").counters
          .resources;
      assert.equal(await money(), 6);
      await click("Undo");
      assert.equal(await money(), 5);
      await click("Redo");
      assert.equal(await money(), 6);
      await page.locator(".ot-location").first().click();
      await shot("location");
      await click("Start here");
      await page.locator(".ot-here").first().click();
      await click(/^Investigate ·/);
      await page
        .locator(".ot-section")
        .filter({ has: page.getByRole("heading", { name: /^Hand/ }) })
        .locator(".ot-tile")
        .first()
        .click();
      await click("Commit to test");
      await click("Draw token");
      assert.equal((await state()).drawn.length, 1);
      await shot("test");
      await page.reload();
      await open();
      await click("Success");
      assert.equal(
        (await state()).pieces.filter((c) => c.zone === "discard").length,
        1,
      );
      await click(/^Draw encounter ·/);
      assert.equal(
        (await state()).pieces.filter((c) => c.zone === "active").length,
        1,
      );
      await click("Upkeep & new round");
      assert.equal((await state()).round, 2);
      await shot("board");
      await click("Collection");
      await page.getByPlaceholder("Name, code, class or trait").fill("01088");
      await page.locator(".ot-search-results button").first().click();
      assert.equal((await state()).pieces.length, original.pieces.length + 1);
      await click("Journal");
      await page.getByPlaceholder(/Record decisions/).fill("Clue on stage");
      await click("Prepare another scenario with this party");
      await page.locator(".ot-setup select").first().selectOption("01104");
      await click("Deal the table");
      await click("Replace manual save");
      assert.equal((await state()).scenario, "01104");
      assert.equal((await state()).journal, "Clue on stage");
      assert.equal((await state()).round, 1);
      const previous = await state();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        click("Download save"),
      ]);
      await click("Investigator files");
      await page
        .getByLabel("Search investigators and sets")
        .fill("Ursula Downs");
      await click("View Ursula Downs deck and source");
      await click("Set up manual play");
      const seat = page.locator(".ot-seat-edit select").first();
      await seat.waitFor();
      assert.equal(await seat.inputValue(), "04002");
      assert.match(
        await page.locator(".ot-seat-edit").first().innerText(),
        /33 cards/,
      );
      await shot("manual-ursula");
      await click("Deal the table");
      await page.getByRole("button", { name: "Replace manual save" }).waitFor();
      assert.deepEqual(await state(), previous);
      await click("Back");
      await page
        .locator(".ot-root")
        .getByRole("button", { name: "Campaigns", exact: true })
        .click();
      const products = page.locator(".collection-products article").filter({
        has: page.getByRole("heading", {
          name: "The Forgotten Age",
          exact: true,
        }),
      });
      await page
        .getByRole("searchbox", { name: "Search products" })
        .fill("Forgotten Age");
      await products.locator(".manual-chapters summary").click();
      await products.locator('[data-manual-chapter="04043"]').click();
      await seat.waitFor();
      assert.equal(
        await page.locator(".ot-setup select").first().inputValue(),
        "04043",
      );
      await seat.selectOption("04002");
      await click("Deal the table");
      await click("Replace manual save");
      assert.equal((await state()).scenario, "04043");
      assert.equal((await state()).seats[0].code, "04002");
      await page
        .locator('input[aria-label="Import manual save"]')
        .setInputFiles(await download.path());
      await click("Load table");
      assert.deepEqual(await state(), previous);
      assert.equal(
        await page.evaluate(() =>
          localStorage.getItem("arkham-chronicle:saves"),
        ),
        null,
      );
      console.log(
        width +
          " · setup, deck entry, actions, undo/redo, test, reload, round, import, journal, campaign, investigator and product links, save backup and restore passed",
      );
    } catch (e) {
      await page.screenshot({ path: out + "/failure.png" });
      console.error(
        errors,
        await page
          .locator("body")
          .innerText()
          .then((s) => s.slice(0, 1400)),
      );
      throw e;
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
