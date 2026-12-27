// Start Vite, then node --import tsx scripts/campaign-upgrade-browser-check.mjs.
// Optional FLAMES_REPLAY=output/cv-flames-victory.json uses the recorded solo
// win instead of a resolution fixture. Both use the normal campaign UI.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createGame } from "../src/game/engine.ts";
import {
  CAMPAIGN_DECKS_KEY,
  summarize,
  validSave,
} from "../src/game/storage.ts";
import { STARTER_DECKS } from "../src/game/data.ts";
import { reduceGame } from "../tests/helpers.ts";
import { resolve } from "../tests/upgradeFixtures.ts";
import { acknowledgeEvents } from "./browser-pacing.mjs";

const url = process.env.BASE_URL || "http://127.0.0.1:5203/";
const origin = new URL(url).origin;
const indexKey = "arkham-chronicle:saves";
const slot = (id) => "arkham-chronicle:save:" + id;

async function outcome() {
  if (process.env.FLAMES_REPLAY) {
    const replay = JSON.parse(
      await readFile(process.env.FLAMES_REPLAY, "utf8"),
    );
    let game = createGame("easy", replay.seed);
    for (const action of replay.actions) {
      game = reduceGame(game, action);
      assert.ok(!game.error, JSON.stringify(action) + " " + game.error);
    }
    assert.equal(game.campaign.xp, replay.campaign.xp);
    return game;
  }
  let game = createGame("easy", 5);
  for (const page of ["campaign", "scenario"])
    game = reduceGame(game, { type: "continueIntroduction", page });
  game = reduceGame(game, { type: "mulligan", ids: [] });
  return resolve(game, { kind: "finish", source: "saved", actor: "scenario" });
}

const save = await outcome();
assert.ok(validSave(save));
assert.equal(save.status, "resolution");
assert.equal(save.scenarioId, "12105");
assert.equal(save.campaign.result, "saved");
const joe = save.player.code;
assert.equal(joe, "12004");
const xp = save.player.xp;
assert.ok(xp > 2, "Need enough XP to buy Bodyguard (2) with XP left over.");
const deck = [...(save.player.deckList || STARTER_DECKS[joe])];
const old = deck.indexOf("12016");
assert.notEqual(old, -1);
deck[old] = "12027";

const browser = await chromium.launch();
try {
  // Seed an isolated profile exactly once. Reload must use the application's
  // own writes, even if it accidentally clears one of the storage keys.
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
    storageState: {
      cookies: [],
      origins: [
        {
          origin,
          localStorage: [
            {
              name: indexKey,
              value: JSON.stringify({
                active: save.id,
                slots: [summarize(save)],
              }),
            },
            { name: slot(save.id), value: JSON.stringify(save) },
          ],
        },
      ],
    },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource"))
      errors.push(m.text());
  });
  await page.route("**/*", (route) => {
    const target = new URL(route.request().url());
    return /^https?:$/.test(target.protocol) && target.origin !== origin
      ? route.abort()
      : route.continue();
  });
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const read = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const balance = (amount) =>
    page
      .getByRole("heading", {
        name: "Joe Diamond · " + amount + " XP",
        exact: true,
      })
      .waitFor();
  async function verifyPurchase() {
    const first = await read(slot(save.id));
    assert.ok(validSave(first), "First chapter no longer loads");
    const purchase = first.upgrades?.[joe];
    assert.ok(purchase, "Upgrade missing from the resolution save");
    assert.equal(purchase.xp, xp - 2);
    assert.deepEqual(purchase.deck, deck);
    return purchase;
  }
  async function verifyCarry(id, purchase) {
    const next = await read(slot(id));
    assert.ok(validSave(next), "Continuation cannot be reopened");
    assert.equal(next.scenarioId, "12133");
    assert.deepEqual(next.player.deckList, deck);
    assert.equal(next.carry?.[joe]?.xp, xp - 2);
    assert.deepEqual(next.carry[joe].notes || [], purchase.notes || []);
    assert.ok(
      !next.upgrades?.[joe],
      "New chapter must not restore the last resolution's purchases as its own",
    );
  }

  await page.goto(url);
  await button("Review the outcome").click();
  await balance(xp);
  await page
    .locator('.upgrade-investigator button[data-preview-code="12027"]')
    .click();
  await balance(xp - 2);
  await page.waitForFunction(
    ({ key, joe }) => JSON.parse(localStorage.getItem(key))?.upgrades?.[joe],
    { key: slot(save.id), joe },
  );
  const purchase = await verifyPurchase();

  // Simulate a portable save on another machine. A global deck cache must
  // not be necessary to recover the purchase from this investigation.
  await page.evaluate(
    (key) => localStorage.removeItem(key),
    CAMPAIGN_DECKS_KEY,
  );
  await page.reload();
  await button("Review the outcome").click();
  await balance(xp - 2);
  await button("Continue to Smoke and Mirrors").click();
  await page.locator(".intro-scenario").waitFor();
  await page.waitForFunction(
    ({ indexKey, previous }) => {
      const id = JSON.parse(localStorage.getItem(indexKey))?.active;
      return id && id !== previous;
    },
    { indexKey, previous: save.id },
  );
  const index = await read(indexKey);
  assert.ok(index.slots.some((x) => x.id === save.id));
  assert.ok(index.slots.some((x) => x.id === index.active));
  await verifyCarry(index.active, purchase);
  await verifyPurchase();

  await acknowledgeEvents(page);
  await button("Keep hand & begin").click();
  await acknowledgeEvents(page);
  await page.locator(".campus").waitFor();
  await page.reload();
  await button("Return to the table").click();
  await page.locator(".campus").waitFor();
  assert.equal((await read(indexKey)).active, index.active);
  await verifyCarry(index.active, purchase);
  assert.deepEqual(errors, []);
  console.log(
    "Passed Bodyguard (2) purchase, " +
      xp +
      " → " +
      (xp - 2) +
      " XP, outcome reload without global cache, Smoke and Mirrors continuation and table reload.",
  );
} finally {
  await browser.close();
}
