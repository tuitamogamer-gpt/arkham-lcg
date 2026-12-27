// Run with node --import tsx scripts/chapter-browser-check.mjs on the Vite preview.
// Each run uses a fresh temporary profile, a real opening hand and no network art.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import {
  PLAYABLE_INVESTIGATORS as investigators,
  STARTER_DECKS,
  card,
} from "../src/game/data.ts";
import { CHAPTERS } from "../src/game/scenario.ts";
import { validSave } from "../src/game/storage.ts";
import { acknowledgeEvents } from "./browser-pacing.mjs";
const output = "output/chapter-browser";
const base = process.env.BASE_URL || "http://127.0.0.1:5203";
const browser = await chromium.launch();
await mkdir(output, { recursive: true });
const errors = [];
async function play(index) {
  const chapter = CHAPTERS[index % CHAPTERS.length];
  const code = investigators[index % investigators.length];
  const width = index % 2 ? 390 : 1440;
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 990 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const label = chapter.code + "-" + code + "-" + width;
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push([label, e.message]));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource"))
      errors.push([label, m.text()]);
  });
  await page.route("**/*", (r) =>
    /^https?:/.test(r.request().url()) &&
    !r.request().url().startsWith(new URL(base).origin)
      ? r.abort()
      : r.continue(),
  );
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const state = () =>
    page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: output + "/" + label + "-" + name + ".png" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "Screen overflow " + label + " " + name,
    );
  };
  try {
    await page.goto(base);
    await button("Expansions & campaigns").click();
    await page.locator(".campaign-index").waitFor();
    assert.equal(await page.locator("[data-chapter]").count(), CHAPTERS.length);
    if (index < 2) {
      await page.locator(".campaign-index").scrollIntoViewIfNeeded();
      await shot("index");
    }
    await page.locator('[data-chapter="' + chapter.code + '"]').click();
    assert.equal(
      await page.locator(".briefing-header h2").textContent(),
      chapter.name,
    );
    const name = card(code).name;
    const solo = button("Play solo as " + name);
    await solo.waitFor();
    assert.equal(
      await page.locator(".choose-solo").count(),
      investigators.length,
    );
    await page.getByLabel("Search investigators and sets").fill(name);
    await solo.click();
    let imported;
    if (index === 15 || index === 16) {
      const menu = page.locator(".deck-swaps");
      await menu.locator("summary").first().click();
      await menu.locator(".starting-list summary").click();
      const textarea = menu.getByRole("textbox");
      await textarea.fill("04193");
      await button("Check list").click();
      assert.match(await menu.getByRole("alert").innerText(), /manual table/);
      await button("Show current list").click();
      assert.ok((await textarea.inputValue()).includes(STARTER_DECKS[code][0]));
      const original = STARTER_DECKS[code];
      const add = index === 15 ? "03020" : "03024";
      imported = [...original];
      imported[3] = add;
      await textarea.fill(
        JSON.stringify({ investigator_code: code, slots: imported.slice(3) }),
      );
      await button("Check list").click();
      await menu.locator(".deck-review").waitFor();
      await shot("deck-review");
      await button("Use this list").click();
      assert.match(
        await menu.getByRole("status").innerText(),
        /33 cards ready/,
      );
    }
    if (code.startsWith("03")) {
      await button("Deck and source for " + name).click();
      assert.match(await page.locator(".setup-deck").innerText(), /Carcosa/i);
      await page.locator(".modal:has(> .setup-deck) > .close").click();
      await shot("party");
    }
    await page.locator(".setup-confirm .button").click();
    await page.waitForFunction(
      () => JSON.parse(window.render_game_to_text()).page === "game",
    );
    await acknowledgeEvents(page);
    if (code === "03003") {
      const rows = page.locator(".artist-row select");
      await rows.first().waitFor();
      assert.equal(await rows.count(), 13);
      const store = await rows.evaluateAll((items) =>
        items.map((e) => e.querySelector("[value=store]") !== null),
      );
      const order = store
        .map((_, i) => i)
        .sort((a, b) => Number(store[b]) - Number(store[a]));
      for (const i of order.slice(0, 5))
        await rows.nth(i).selectOption(store[i] ? "store" : "discard");
      await shot("opening");
      await button("Keep eight & begin").click();
    } else {
      if (code === "03006") {
        await page.getByLabel("Starting role").selectOption("seeker");
        await shot("opening");
      }
      await button("Keep hand & begin").click();
    }
    await acknowledgeEvents(page);
    let s = await state();
    assert.equal(s.scenarioId, chapter.code);
    assert.equal(s.activeInvestigator, code);
    assert.equal(s.status, "playing");
    assert.ok(s.locations.length > 0);
    await page.locator(".campus").waitFor();
    await shot("start");
    const action = (await button("Resource").isEnabled())
      ? button("Resource")
      : button("Draw card");
    if (
      !s.decision &&
      !s.test &&
      (await action.count()) &&
      (await action.isEnabled())
    ) {
      await action.click();
      await acknowledgeEvents(page);
      const next = await state();
      assert.ok(
        next.actions < s.actions || next.decision || next.test,
        "No action taken",
      );
      s = next;
    }
    await page.waitForFunction((actions) => {
      const id = JSON.parse(
        localStorage.getItem("arkham-chronicle:saves"),
      )?.active;
      const save = JSON.parse(
        localStorage.getItem("arkham-chronicle:save:" + id),
      );
      return save?.status === "playing" && save.player.actions === actions;
    }, s.actions);
    const raw = await page.evaluate(() => {
      const id = JSON.parse(
        localStorage.getItem("arkham-chronicle:saves"),
      ).active;
      return JSON.parse(localStorage.getItem("arkham-chronicle:save:" + id));
    });
    assert.ok(validSave(raw), "Invalid browser save " + label);
    if (imported)
      assert.deepEqual([...raw.player.deckList].sort(), imported.sort());
    if (code === "03006") assert.equal(raw.player.role, "seeker");
    if (code === "03003") {
      assert.equal(raw.player.hand.length, 8);
      assert.equal(raw.player.discard.length + raw.player.beneath.length, 5);
    }
    await page.reload();
    await page.waitForFunction(
      () => typeof window.render_game_to_text === "function",
    );
    if ((await state()).page !== "game")
      await button("Return to the table").click();
    await page.locator(".campus").waitFor();
    const resumed = await state();
    for (const key of ["scenarioId", "activeInvestigator", "actions", "round"])
      assert.equal(resumed[key], s[key], key + " after reload");
    console.log(
      "PASS",
      label,
      chapter.name,
      name,
      "·",
      s.actions,
      "actions left",
    );
  } catch (error) {
    await page
      .screenshot({ path: output + "/" + label + "-failed.png" })
      .catch(() => {});
    errors.push([label, String(error).slice(0, 440)]);
    console.error("FAIL", label, String(error).slice(0, 220));
  } finally {
    await page.close();
  }
}
try {
  const total = Math.max(investigators.length, CHAPTERS.length);
  let i = Number(process.env.START_CASE || "0");
  const indices = process.env.CASES?.split(",").map(Number);
  const playAll = async () => {
    while (indices ? indices.length > 0 : i < total)
      await play(indices ? indices.shift() : i++);
  };
  await Promise.all([playAll(), playAll()]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
