import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:5187";
const output = "output/browser-first";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const checks = [],
  errors = [],
  localRequests = [];
try {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      url.origin !== new URL(base).origin
    )
      localRequests.push(request.url());
  });
  await page.goto(base);
  await page
    .locator(".night-dossier")
    .filter({ hasText: "Isabelle Barnes" })
    .click();
  const selected = page.locator(
    ".setup-modal .investigator-choice[aria-pressed='true']",
  );
  assert.equal(await selected.count(), 1);
  assert.match(await selected.innerText(), /Isabelle Barnes/);

  // One choice seats every playable investigator who uses a class's cards.
  const classTeams = page.getByRole("group", { name: "Or play a whole class" });
  const classTeam = (name) =>
    classTeams.getByRole("button", { name: new RegExp(`^${name} class team`) });
  const seated = () =>
    selected.evaluateAll((seats) =>
      seats.map((seat) => seat.getAttribute("aria-label")),
    );
  const lead = page.getByRole("combobox", { name: "Lead investigator" });
  const teamNote = page.locator(".class-team-description");
  assert.equal(await classTeams.getByRole("button").count(), 5);
  assert.equal(
    await classTeam("Seeker").getAttribute("aria-label"),
    "Seeker class team: Joe Diamond, Carolyn Fern and Harvey Walters",
  );
  assert.equal(
    await classTeam("Rogue").getAttribute("aria-label"),
    "Rogue class team: Trish Scarborough, André Patel and Winifred Habbamock",
  );
  assert.equal(
    await classTeams.getByRole("button", { pressed: true }).count(),
    0,
    "one investigator alone is not a class team",
  );
  await classTeams
    .getByRole("button", {
      name: "Mystic class team: Dexter Drake, Marie Lambeau and Isabelle Barnes",
      exact: true,
    })
    .click();
  assert.deepEqual(await seated(), [
    "Select Dexter Drake",
    "Select Isabelle Barnes",
    "Select Marie Lambeau",
  ]);
  assert.equal(await lead.inputValue(), "12010");
  assert.equal(
    await teamNote.innerText(),
    "Mystic team: Dexter Drake (Mystic) leads; Marie Lambeau (Mystic) joins; Isabelle Barnes (Survivor, Mystic cards up to level 2) joins.",
  );
  assert.match(
    await page.locator(".party-setup-heading").innerText(),
    /3 \/ 3 selected/,
  );
  await lead.selectOption("12013");
  assert.equal(await classTeam("Mystic").getAttribute("aria-pressed"), "true");
  assert.equal(
    await teamNote.innerText(),
    "Mystic team: Isabelle Barnes (Survivor, Mystic cards up to level 2) leads; Dexter Drake (Mystic) joins; Marie Lambeau (Mystic) joins.",
    "the note follows the seats after the lead changes",
  );
  await page
    .getByRole("button", { name: "Select Marie Lambeau", exact: true })
    .click();
  assert.equal(
    await classTeams.getByRole("button", { pressed: true }).count(),
    0,
    "a member removed by hand leaves a party that is no longer a class team",
  );
  // Guardian is a full table of Guardians: Daniela Reyes, Tommy Muldoon and
  // Nathaniel Cho with their own decks. Joe Diamond, who takes Guardian cards
  // as a second class, has no seat left.
  await classTeams
    .getByRole("button", {
      name: "Guardian class team: Daniela Reyes, Tommy Muldoon and Nathaniel Cho",
      exact: true,
    })
    .click();
  assert.deepEqual(await seated(), [
    "Select Daniela Reyes",
    "Select Tommy Muldoon",
    "Select Nathaniel Cho",
  ]);
  assert.equal(await lead.inputValue(), "12001");
  assert.equal(
    await classTeam("Guardian").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await teamNote.innerText(),
    "Guardian team: Daniela Reyes (Guardian) leads; Tommy Muldoon (Guardian) joins; Nathaniel Cho (Guardian) joins.",
  );
  assert.match(
    await page.locator(".party-setup-heading").innerText(),
    /3 \/ 3 selected/,
  );
  await page.screenshot({ path: `${output}/class-team.png` });
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  checks.push(
    "Home investigator dossier selects that investigator for a new party",
    "A class choice seats that class's whole team, follows the lead and yields to choices made by hand",
  );

  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const table = await phone.newPage();
  table.on("pageerror", (error) => errors.push(error.message));
  await table.goto(base);
  await table
    .getByRole("button", { name: "Begin your investigation", exact: true })
    .click();
  await table
    .getByRole("button", {
      name: "Guardian class team: Daniela Reyes, Tommy Muldoon and Nathaniel Cho",
      exact: true,
    })
    .click();
  for (const width of [390, 320]) {
    await table.setViewportSize({ width, height: 844 });
    assert.ok(
      await table.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".class-team-options > button")].every(
            (button) => button.scrollWidth <= button.clientWidth,
          ),
      ),
      `Class choices are cut off at ${width}`,
    );
    await table
      .getByRole("group", { name: "Or play a whole class" })
      .scrollIntoViewIfNeeded();
    await table.screenshot({ path: `${output}/class-team-${width}.png` });
  }
  await table
    .getByRole("button", { name: "Enter Miskatonic University", exact: true })
    .click();
  // Starting a case waits for the open one to be saved, so wait for the table.
  await table.waitForFunction(
    () => JSON.parse(window.render_game_to_text()).page === "game",
  );
  const begun = JSON.parse(
    await table.evaluate(() => window.render_game_to_text()),
  );
  assert.deepEqual(
    begun.party.map((seat) => seat.name),
    ["Daniela Reyes", "Tommy Muldoon", "Nathaniel Cho"],
  );
  assert.equal(begun.activeInvestigator, "12001");
  await phone.close();
  checks.push(
    "A class team fits a phone and enters Spreading Flames in the order shown",
  );

  await page
    .getByRole("button", { name: "Expansions & campaigns", exact: true })
    .click();
  const library = page.getByRole("region", {
    name: "Campaign and expansion library",
  });
  await library.waitFor();
  assert.equal(await page.locator(".rules-connect-panel").count(), 0);
  await page
    .getByRole("searchbox", { name: "Search products" })
    .fill("zealot return");
  assert.ok(
    (await library.locator(".collection-products article").count()) > 0,
  );
  await page
    .getByRole("combobox", { name: "Product category", exact: true })
    .selectOption("starter-deck");
  await page
    .getByRole("heading", { name: "No products found.", exact: true })
    .waitFor();
  await library
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Search products" })
    .fill("dunwich legacy");
  const browse = library.locator(".collection-products article").first();
  const productName = await browse.locator("h2").innerText();
  await browse.getByRole("button", { name: /^Browse cards:/ }).click();
  await page.locator(".collection-product-context").waitFor();
  assert.match(
    await page.locator(".collection-product-context").innerText(),
    new RegExp(productName),
  );
  assert.equal(
    await page
      .getByRole("checkbox", { name: /Show encounter and story cards/ })
      .isChecked(),
    false,
  );
  checks.push(
    "Product search, categories, reset and scoped archive navigation preserve sealed spoilers",
  );

  await page
    .getByRole("button", { name: "Investigator files", exact: true })
    .click();
  await page
    .getByPlaceholder("Investigator, set, or card number…")
    .fill("patel andre");
  await page
    .getByRole("button", {
      name: "View André Patel deck and source",
      exact: true,
    })
    .click();
  assert.equal(
    await page
      .getByRole("button", { name: "Play with expansions", exact: true })
      .count(),
    0,
  );
  checks.push(
    "Investigator search accepts reversed words and accents without unavailable play links",
  );

  await page
    .getByRole("button", { name: "Expansions & campaigns", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Search products" })
    .fill("dunwich legacy");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `Overflow at ${width}`,
    );
    await page.screenshot({
      path: `${output}/library-${width}.png`,
      fullPage: true,
    });
  }
  checks.push("Campaign library fits desktop and 390px/320px mobile screens");
  await page
    .getByRole("button", { name: "Choose party & play", exact: true })
    .click();
  await page.getByRole("dialog").waitFor();
  checks.push(
    "Browser game setup is directly accessible from the expansion library",
  );
  await page.goto(
    `${base}/#investigation=00000000-0000-4000-8000-000000000031`,
  );
  await page.reload();
  await page
    .getByText(/This link belongs to a separate rules-engine investigation/)
    .waitFor();
  assert.deepEqual(localRequests, []);
  assert.deepEqual(errors, []);
  checks.push(
    "Legacy investigation links remain intact and never contact localhost",
  );
  await writeFile(
    `${output}/report.json`,
    JSON.stringify({ passed: true, checks, errors, localRequests }, null, 2),
  );
  console.log(JSON.stringify({ passed: true, checks }, null, 2));
} finally {
  await browser.close();
}
