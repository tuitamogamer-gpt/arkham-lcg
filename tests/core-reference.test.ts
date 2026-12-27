import test from "node:test";
import assert from "node:assert/strict";
import { card, cards as runtime, chaosSymbolRule } from "../src/game/data";
const cards = runtime.filter(c=>c.pack_code==="core_2026" || /^60[1-5]/.test(c.code));
import { printedUses, usesKind } from "../src/game/cards";

// The browser engine reads a few printed keywords and traits to decide what a
// card does. A runtime data refresh may correct wording, and a newly scripted
// investigator deck adds cards, but neither may change one of these lists
// without a deliberate rules change and its tests.
const codes = (matches: (text: string, traits: string) => boolean) =>
  cards.filter((c) => matches(c.text || "", c.traits || "")).map((c) => c.code);

test("a data refresh cannot silently change the printed keywords and traits the engine reads", () => {
  assert.equal(cards.length, 519);
  assert.deepEqual(
    codes((text) => text.includes("Hunter")),
    [
      "12009",
      "12074",
      "12114",
      "12122",
      "12138",
      "12162",
      "12164",
      "12166",
      "12177",
      "12178",
      "12179b",
      "12180",
      "12189",
      // Tommy Malloy, Feline Hybrid and Blood Drinker.
      "60103",
      "60553",
      "60554",
      // Hunter's Instinct (2) names the keyword in its title.
      "60574",
    ],
  );
  assert.deepEqual(
    codes((text) => text.includes("Retaliate")),
    [
      "12114",
      "12121",
      "12138",
      "12141",
      "12164",
      "12179",
      "12179b",
      "12180",
      "12189",
      "60554",
    ],
  );
  assert.deepEqual(
    codes((text) => text.includes("Peril")),
    ["12124", "12195"],
  );
  assert.deepEqual(
    codes((text) => text.startsWith("Fast.")),
    [
      "12022",
      "12026",
      "12034",
      "12036",
      "12038",
      "12052",
      "12054",
      "12064",
      "12065",
      "12078",
      "12082",
      // Counterpunch, Dodge, Glory.
      "60112",
      "60113",
      "60115",
      "60120",
      "60121",
      "60122",
      "60123",
      "60124",
      "60129",
      "60130",
      // Tommy Muldoon: Bounty, Custom Grip, Iron Sights, Restrained, and the
      // upgrades Extended Barrel and On the Beat.
      "60161",
      "60162",
      "60163",
      "60165",
      "60172",
      "60173",
      "60226",
      // Magnifying Glass (1).
      "60270",
      // Switchblade, Leather Jacket, Daring Maneuver.
      "60307",
      "60310",
      "60313",
      "60322",
      // Right Under Their Noses.
      "60368",
      "60382",
      // Hypnotic Gaze and Dark Prophecy.
      "60414",
      "60417",
      "60420",
      "60423",
      // Mirror Form.
      "60465",
      // Blood Ward, Retribution, Ultimate Sacrifice.
      "60472",
      "60473",
      "60480",
      // Stella Clark's Fast events.
      "60512",
      "60513",
      "60514",
      "60515",
      "60516",
      "60517",
      "60518",
      "60523",
      "60524",
      "60525",
      "60528",
      // Decoy Trap, Glassing, Lie in Wait.
      "60562",
      "60563",
      "60566",
      // Field Dressing.
      "60571",
    ],
  );
  assert.deepEqual(
    codes((text) => text.includes("Max 1 committed")),
    [
      "12053",
      "12057",
      "12081",
      "12084",
      "12090",
      "12091",
      "12092",
      "12093",
      "12094",
      "60126",
      "60228",
      "60325",
      // Easy Street.
      "60369",
      // Prescient.
      "60419",
      "60424",
      // Blood Curse.
      "60467",
      "60471",
      "60477",
      // Take Heart.
      "60519",
      "60526",
      // On the Brink.
      "60569",
      "60582",
    ],
  );
  assert.deepEqual(
    codes((text) => text.includes("Limit 1 per investigator")),
    [
      "12048",
      "12054",
      "12074",
      "12125",
      "12193",
      "60257",
      "60357",
      // Well Connected.
      "60381",
      // Loner.
      "60557",
      "60574",
    ],
  );
  assert.deepEqual(
    Object.fromEntries(
      cards
        .filter((c) => printedUses(c.code))
        .map((c) => [c.code, printedUses(c.code)]),
    ),
    {
      "12014": 6,
      "12019": 4,
      "12029": 3,
      "12031": 3,
      "12033": 4,
      "12040": 4,
      "12045": 4,
      "12049": 6,
      "12059": 3,
      "12061": 4,
      "12062": 3,
      "12068": 3,
      "12071": 4,
      "12073": 3,
      "12074": 3,
      // Becky, M1911 and Service Revolver.
      "60152": 2,
      "60155": 4,
      "60158": 3,
      // M1911 (2) and Thompson Submachine Gun (5).
      "60171": 4,
      "60182": 6,
      // Dreamer's Chronicle, Occult Records, Scroll of the Pharaohs.
      "60255": 4,
      "60256": 3,
      "60259": 4,
      // Typewriter and the three Researched Scrolls of the Pharaohs.
      "60272": 3,
      "60279": 4,
      "60280": 4,
      "60281": 4,
      // Center Stage, Fame, The Grapevine, Extravagant Ring.
      "60357": 3,
      "60358": 4,
      "60359": 3,
      "60360": 3,
      // Lockpicks (1) and The Grapevine (2).
      "60372": 3,
      "60374": 3,
      // Offering Bowl, Cosmic Flame, Second Sight, Shadowmeld.
      "60456": 3,
      "60459": 3,
      "60460": 3,
      "60461": 4,
      // Second Sight (5) and Shadowmeld (5).
      "60481": 4,
      "60482": 5,
      // Same Old Thing.
      "60561": 5,
      // Extra Rations, Canteen, Hunter's Instinct (2), Winchester Model 52,
      // Longbow.
      "60570": 4,
      "60573": 3,
      "60574": 3,
      "60575": 2,
      "60580": 1,
      // Flesh Ward.
      "60106": 4,
      // Mauser C96.
      "60306": 5,
      // .18 Derringer, Grimm's Fairy Tales, Old Keyring.
      "60505": 2,
      "60506": 4,
      "60507": 2,
      // Scrying Mirror, Azure Flame, Clairvoyance, Ineffable Truth.
      "60406": 4,
      "60407": 4,
      "60408": 3,
      "60409": 3,
      // Encyclopedia, Feed the Mind, Forbidden Tome.
      "60208": 5,
      "60209": 3,
      "60210": 5,
      "60131": 2,
      "60222": 4,
      "60233": 6,
      "60320": 4,
      "60321": 5,
      "60331": 4,
      "60421": 3,
      "60425": 4,
      "60426": 3,
      "60427": 3,
      "60428": 2,
      "60430": 4,
      "60431": 3,
      "60432": 3,
      "60522": 3,
      "60529": 3,
    },
  );
  for (const c of cards.filter((c) => printedUses(c.code)))
    assert.match(
      usesKind(c.code) || "",
      /^(ammo|charges|supplies|secrets|renown|rumors|offerings|keys|arrows|resources)$/,
    );
  assert.deepEqual(
    codes((_, traits) => traits.includes("Elite")),
    [
      "12114",
      "12138",
      "12139",
      "12140",
      "12141",
      "12142",
      "12143",
      "12144",
      "12179",
      "12179b",
      "12180",
    ],
  );
  assert.deepEqual(
    codes((_, traits) => traits.includes("Ally")),
    [
      "12016",
      "12018",
      "12027",
      "12030",
      "12032",
      "12046",
      "12060",
      "12072",
      "12115",
      // Randall Cho and Grete Wagner.
      "60102",
      "60107",
      "60128",
      // Police Dog and Rookie Cop, Police Dog (1) and Detective Sherman.
      "60156",
      "60157",
      "60170",
      "60177",
      // Laboratory Assistant and Whitton Greene.
      "60212",
      "60213",
      "60220",
      "60223",
      // Psychology Student and University Archivist.
      "60258",
      "60260",
      // Lonnie Ritter.
      "60309",
      "60332",
      // Marcus Sengstacke.
      "60362",
      "60375",
      // Familiar Spirit.
      "60410",
      // Arcane Initiate.
      "60455",
      "60479",
      // Granny Orne and Mysterious Raven.
      "60508",
      "60509",
      "60527",
      // Daniel Jameson and Hunting Dog.
      "60555",
      "60556",
    ],
  );
  assert.deepEqual(
    codes((_, traits) => /Spell/.test(traits)),
    [
      "12011",
      "12059",
      "12062",
      "12065",
      "12067",
      "12070",
      "12071",
      // Feed the Mind and Occult Invocation.
      "60209",
      "60217",
      // Commune with the Cosmos.
      "60282",
      // Jacqueline Fine's Spells.
      "60407",
      "60408",
      "60409",
      "60413",
      "60414",
      "60416",
      "60420",
      "60423",
      "60425",
      "60426",
      "60427",
      "60429",
      "60430",
      "60431",
      "60432",
      // Marie Lambeau's Spells.
      "60459",
      "60460",
      "60461",
      "60462",
      "60464",
      "60465",
      "60466",
      "60467",
      // Marie Lambeau's upgrade Spells.
      "60472",
      "60473",
      "60474",
      "60477",
      "60480",
      "60481",
      "60482",
      "60483",
    ],
  );
  assert.deepEqual(
    codes((_, traits) => /Tool/.test(traits)),
    [
      "12002",
      "12028",
      "12031",
      "12034",
      "12049",
      "12083",
      "12088",
      // Magnifying Glass (1) and Typewriter.
      "60270",
      "60272",
      "60305",
      "60361",
      "60372",
      "60507",
      "60529",
      // Old Compass and Pocketknife.
      "60558",
      "60559",
    ],
  );
  assert.deepEqual(
    codes((_, traits) => /Weapon/.test(traits)),
    [
      "12002",
      "12014",
      "12019",
      "12020",
      "12028",
      "12029",
      "12045",
      "12077",
      "12085",
      "12086",
      "60105",
      "60127",
      "60152",
      "60155",
      "60158",
      "60171",
      "60182",
      "60306",
      "60307",
      "60321",
      "60331",
      "60363",
      "60475",
      "60505",
      "60522",
      "60529",
      "60559",
      "60575",
      "60580",
    ],
  );
  // Iron Sights (60163) is an Item event, the only Item that is not an asset.
  assert.equal(codes((_, traits) => traits.includes("Item")).length, 98);
  assert.deepEqual(
    cards
      .filter((c) => c.traits?.includes("Item") && c.type_code !== "asset")
      .map((c) => c.code),
    ["60163", "60172"],
  );
});

test("the table shows the corrected printed wording from the refreshed Core data", () => {
  assert.match(card("12110").text || "", /Hint: Sometimes it's better to run/);
  assert.equal(card("12193").name, "Languor");
  // Every playable investigator still exposes an elder sign effect to the guide.
  for (const code of [
    "12001",
    "12004",
    "12007",
    "12010",
    "12013",
    "60151",
    "60251",
    "60351",
    "60451",
    "60551",
    "60101",
    "60201",
    "60301",
    "60401",
    "60501",
  ])
    assert.ok(card(code).text?.split("[elder_sign] effect: ")[1], code);
});

test("chaos symbol rules read both source notations without leaving a stray symbol name", () => {
  assert.equal(
    chaosSymbolRule("Easy / Standard\n[skull] -X. X is the act.", "skull"),
    "-X. X is the act.",
  );
  assert.equal(
    chaosSymbolRule("Easy / Standard\n[skull]: -X. X is the act.", "skull"),
    "-X. X is the act.",
  );
  // "elder_thing" must not be confused with a shorter symbol name or leak out.
  assert.equal(
    chaosSymbolRule(
      "[elder_sign]: +1.\n[elder_thing]: -3. Fail.",
      "elder_thing",
    ),
    "-3. Fail.",
  );
  assert.equal(chaosSymbolRule("[skull]: -1.", "tablet"), "");
  assert.equal(chaosSymbolRule(undefined, "skull"), "");
  const reference = card("12105");
  for (const face of [reference.text, reference.back_text])
    for (const token of ["skull", "tablet", "elder_thing"]) {
      const rule = chaosSymbolRule(face, token);
      assert.match(rule, /^-\S/, `${token}: ${rule}`);
      assert.doesNotMatch(rule, /skull|tablet|elder_thing|[[\]:]/);
    }
  assert.equal(
    chaosSymbolRule(reference.text, "skull"),
    "-X. X is the current act number.",
  );
  assert.equal(
    chaosSymbolRule(reference.back_text, "elder_thing"),
    "-4. If you fail, draw the topmost copy of Fire! in the encounter discard pile, if able.",
  );
});
