import { withoutRemoteArt } from "./browser-offline-art.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createGame, reduceGame } from "../tests/helpers.ts";
const base = process.env.BASE_URL || "http://localhost:5187";
await mkdir("output/review", { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const state = async () =>
  JSON.parse(await page.evaluate(() => window.render_game_to_text()));
const advance = async () => {
  for (let guard = 0; guard < 80; guard++) {
    const s = await state();
    if (s.event)
      await page.getByRole("button", { name: "Continue game" }).click();
    else if (s.window)
      await page.getByRole("button", { name: "Pass Fast window" }).click();
    else if (s.decision?.choices.some((c) => c.id === "skip"))
      await page
        .locator(".decision-list>button")
        .filter({
          hasText: s.decision.choices.find((c) => c.id === "skip").label,
        })
        .click();
    else return s;
  }
  throw new Error("Checkpoint loop");
};
let fixture = createGame("easy", 42);
fixture = reduceGame(fixture, { type: "mulligan", ids: [] });
fixture.player.deck = [
  { id: "hidden-draw", code: "12089" },
  ...fixture.player.deck,
];
fixture.bag = ["0"];
await page.addInitScript((game) => {
  Object.defineProperty(navigator, "webdriver", { get: () => false });
  if (!localStorage.getItem("review-initialized")) {
    localStorage.setItem(
      "arkham-chronicle:spreading-flames:v1",
      JSON.stringify(game),
    );
    localStorage.setItem("review-initialized", "1");
  }
}, fixture);
await withoutRemoteArt(page, base);
await page.goto(base);
await page.getByRole("button", { name: "Current investigation" }).click();
await page.locator(".tutorial-next").click();
await page.locator(".tutorial-next").click();
await page.locator(".tutorial-next").click();
assert.match(
  await page.locator(".tutorial-card h3").innerText(),
  /Take an action/,
);
await page.getByRole("button", { name: "Investigate", exact: true }).click();
await advance();
await page.getByRole("button", { name: "Draw from the chaos bag" }).click();
await page.getByRole("button", { name: "Resolve the test" }).click();
await advance();
await page.waitForTimeout(150);
assert.match(
  await page.locator(".tutorial-card h3").innerText(),
  /How skill tests work/,
  "tutorial continues beyond the test without resetting",
);
await page.locator(".tutorial-next").click();
assert.match(await page.locator(".tutorial-card h3").innerText(), /Your hand/);
await page.screenshot({ path: "output/review/tutorial-after-test.png" });
await page.getByRole("button", { name: "Close tutorial" }).click();
await page.getByRole("button", { name: "Resource", exact: true }).click();
await advance();
assert.ok(await page.locator(".undo-button").isEnabled());
await page.getByRole("button", { name: "Draw card", exact: true }).click();
await advance();
assert.ok(
  await page.locator(".undo-button").isDisabled(),
  "draw discards earlier undo snapshots",
);
const drawn = await state();
await page.keyboard.press("Meta+z");
assert.equal(
  (await state()).actions,
  drawn.actions,
  "keyboard cannot undo a hidden draw",
);
await page.getByRole("button", { name: "Campaigns", exact: true }).click();
await page.getByRole("button", { name: "Start a new investigation" }).click();
await page.getByRole("button", { name: "Select Dexter Drake" }).click();
await page.getByRole("button", { name: "Select Isabelle Barnes" }).click();
assert.ok(
  await page.getByRole("button", { name: "Select Daniela Reyes" }).isDisabled(),
);
assert.ok(
  await page
    .getByRole("button", { name: "Select Trish Scarborough" })
    .isDisabled(),
);
await page.screenshot({ path: "output/review/five-investigator-setup.png" });
await page.getByRole("button", { name: "Enter Miskatonic University" }).click();
await page.getByRole("button", { name: "Continue to scenario intro" }).click();
await page.getByRole("button", { name: "Prepare opening hands" }).click();
for (let i = 0; i < 3; i++)
  await page.getByRole("button", { name: /Keep hand/ }).click();
await advance();
assert.equal((await state()).party.length, 3);
await page.screenshot({ path: "output/review/new-investigator-party.png" });
await page.getByRole("button", { name: "Settings & saves" }).click();
// Fill the slots with valid independent investigations, then attempt import.
const slots = Array.from({ length: 12 }, (_, i) => ({
  ...fixture,
  id: `review-slot-${i}`,
}));
await page.evaluate((games) => {
  for (const game of games)
    localStorage.setItem(
      `arkham-chronicle:save:${game.id}`,
      JSON.stringify(game),
    );
  localStorage.setItem(
    "arkham-chronicle:saves",
    JSON.stringify({
      active: games[0].id,
      slots: games.map((g) => ({
        id: g.id,
        updatedAt: new Date().toISOString(),
        party: g.partyOrder,
        round: g.round,
        act: g.act,
        difficulty: g.difficulty,
        status: g.status,
        result: null,
      })),
    }),
  );
}, slots);
const beforeImport = await state();
await page.locator('input[type="file"]').setInputFiles({
  name: "new-case.json",
  mimeType: "application/json",
  buffer: Buffer.from(JSON.stringify({ ...fixture, id: "review-import-case" })),
});
await page
  .getByRole("status")
  .filter({ hasText: "save slots are full" })
  .waitFor();
assert.equal(
  (await state()).party.length,
  beforeImport.party.length,
  "failed import preserves the party",
);
await page.screenshot({ path: "output/review/full-slots-import.png" });
const doomPage = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
});
doomPage.on("pageerror", (e) => errors.push(e.message));
const doomCase = structuredClone(fixture);
doomCase.player.doom = 2;
doomCase.doom = 1;
doomCase.player.assets.push({
  id: "doom-tool",
  code: "12017",
  exhausted: false,
  uses: 0,
  damage: 0,
  horror: 0,
  doom: 1,
});
await doomPage.addInitScript((game) => {
  localStorage.setItem(
    "arkham-chronicle:spreading-flames:v1",
    JSON.stringify(game),
  );
  localStorage.setItem("arkham-chronicle:tutorial", "done");
}, doomCase);
await withoutRemoteArt(doomPage, base);
await doomPage.goto(base);
await doomPage.getByRole("button", { name: "Current investigation" }).click();
await doomPage.getByText("1 on agenda · 3 on player cards").waitFor();
assert.ok(await doomPage.getByLabel("2 doom on Joe Diamond").isVisible());
await doomPage.locator(".investigator-mat").scrollIntoViewIfNeeded();
await doomPage.screenshot({ path: "output/review/doom-diagnostic.png" });
assert.ok(await doomPage.getByLabel("1 doom on Endurance").isVisible());
await doomPage.screenshot({
  path: "output/review/player-card-doom.png",
  fullPage: true,
});
// Tommy Muldoon's own action, a Fast upgrade and its attached ability, with
// real clicks at the table.
const tommyPage = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
tommyPage.on("pageerror", (e) => errors.push(e.message));
let tommy = createGame("easy", 60151, ["60151"]);
while (tommy.status === "mulligan")
  tommy = reduceGame(tommy, { type: "mulligan", ids: [] });
const hold = (code) => {
  for (const zone of [tommy.player.hand, tommy.player.deck]) {
    const index = zone.findIndex((c) => c.code === code);
    if (index >= 0) return zone.splice(index, 1)[0];
  }
  throw new Error(`Card ${code} is not in Tommy Muldoon's deck`);
};
const opening = [hold("60155"), hold("60163")];
tommy.player.deck.push(...tommy.player.hand.splice(0));
tommy.player.hand = opening;
tommy.player.resources = 10;
await tommyPage.addInitScript((game) => {
  localStorage.setItem(
    "arkham-chronicle:spreading-flames:v1",
    JSON.stringify(game),
  );
  localStorage.setItem("arkham-chronicle:tutorial", "done");
}, tommy);
await withoutRemoteArt(tommyPage, base);
await tommyPage.goto(base);
await tommyPage.getByRole("button", { name: "Current investigation" }).click();
const seat = async () => {
  for (let guard = 0; guard < 40; guard++) {
    const t = JSON.parse(
      await tommyPage.evaluate(() => window.render_game_to_text()),
    );
    if (t.event)
      await tommyPage.getByRole("button", { name: "Continue game" }).click();
    else if (t.window)
      await tommyPage.getByRole("button", { name: "Pass Fast window" }).click();
    else return t;
  }
  throw new Error("Checkpoint loop");
};
await tommyPage
  .getByRole("button", {
    name: "Tommy Muldoon · play a Firearm with 2 extra ammo · 1 action",
  })
  .click();
await tommyPage
  .getByRole("button", { name: /M1911 · spend 1 resource/ })
  .click();
let tommySeat = await seat();
assert.equal(
  tommySeat.player.resources,
  6,
  "1 for the ability, 3 for the M1911",
);
assert.equal(tommySeat.actions, 2);
assert.equal(
  tommySeat.player.assets.find((a) => a.name === "M1911").uses,
  6,
  "4 printed ammo and 2 additional",
);
// Iron Sights is Fast: it attaches to the only Firearm without an action.
await tommyPage.getByRole("button", { name: "Play · 1 resources" }).click();
tommySeat = await seat();
assert.equal(tommySeat.actions, 2);
await tommyPage
  .getByRole("button", { name: "Iron Sights, attached to M1911", exact: true })
  .waitFor();
await tommyPage
  .getByRole("button", {
    name: /^Iron Sights · \+3 to the next attack with M1911/,
  })
  .click();
tommySeat = await seat();
assert.equal(tommySeat.actions, 1);
await tommyPage
  .getByRole("button", {
    name: "Iron Sights, attached to M1911, exhausted",
    exact: true,
  })
  .waitFor();
await tommyPage.screenshot({
  path: "output/review/tommy-muldoon.png",
  fullPage: true,
});
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "Review browser regressions passed: tutorial, hidden draws, party limit, new seats, full-slot import, Tommy Muldoon's Firearm action and Iron Sights.",
);
