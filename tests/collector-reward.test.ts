import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Card } from "../src/game/types";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CollectorSetup } from "../src/components/CollectorSetup";
import {
  card,
  code as C,
  CORE_BASIC_WEAKNESSES,
  PLAYABLE_INVESTIGATORS,
  STARTER_DECKS,
} from "../src/game/data";
import {
  COLLECTOR,
  collectorCandidates,
  collectorDecks,
  collectorDefaults,
  collectorSlot,
  collectorUnlocked,
} from "../src/game/collector";
import { validateDeck, upgradeDeck } from "../src/game/decks";
import {
  buy,
  decksAfterGame,
  randomWeaknessDecks,
  removable,
  restoreExiles,
  TOME_NOTE,
  upgradeChoices,
  validCampaignDeck,
} from "../src/game/progression";
import { continueCampaign, party } from "../src/game/engine";
import {
  validSave,
  decodeSave,
  readCampaignDecks,
  readRecord,
  recordResult,
  writeCampaignDecks,
} from "../src/game/storage";
import { createGame, reduceGame } from "./helpers";
import { tableProblems } from "./invariants";

// Original Core investigators list replacement and advanced alternatives
// from other packs. The full deck validator checks the entire signature
// bundle, including those variants outside the native gameplay pool.
const manifest = JSON.parse(
  readFileSync(new URL("../public/data/catalog.json", import.meta.url), "utf8"),
);
const catalog: Card[] = manifest.cardFiles.flatMap((path: string) =>
  JSON.parse(
    readFileSync(new URL("../public" + path, import.meta.url), "utf8"),
  ),
);
const cards = new Map(catalog.map((c) => [c.code, c]));

const joe = C(4),
  tommy = "60151",
  stella = "60501";
const mask = C(68),
  lucky = C(44),
  charm = C(61),
  upgradedLucky = "60326",
  statue = "60421",
  tome = "60210";
const starter = (id: string) => STARTER_DECKS[id];
const deckFor = (id: string, picks = collectorDefaults(id)) =>
  collectorDecks([id], { [id]: picks })![id];
const slots = (deck: readonly string[]) =>
  [...new Set(deck)].map((code) => ({
    code,
    quantity: deck.filter((c) => c === code).length,
  }));
const validate = (id: string, deck: string[]) =>
  validateDeck(id, slots(deck), cards, { earnedRewards: [COLLECTOR] });
const replace = (deck: readonly string[], from: string, to: string) => {
  const changed = [...deck];
  assert.ok(changed.includes(from));
  changed[changed.indexOf(from)] = to;
  return changed;
};

test("Only Queen of Ash resolutions 1, 2 and 3 unlock Collector for future setup", () => {
  assert.equal(collectorUnlocked([]), false);
  for (const result of ["queenLost", "overrun", "queenR4", "escaped"])
    assert.equal(collectorUnlocked([{ scenarioId: C(168), result }]), false);
  for (const result of ["queenR1", "queenR2", "queenR3"]) {
    assert.equal(collectorUnlocked([{ scenarioId: C(168), result }]), true);
    assert.equal(collectorUnlocked([{ scenarioId: C(133), result }]), false);
  }
});

test("Published decks stay unchanged unless selected, and random basic weaknesses still work", () => {
  const ids = [joe, C(7), tommy];
  const published = structuredClone(starter(joe));
  assert.equal(collectorDecks(ids, {}), undefined);
  const random = randomWeaknessDecks(ids, () => 0);
  const custom = collectorDecks(
    ids,
    { [joe]: collectorDefaults(joe), [stella]: collectorDefaults(stella) },
    random,
  )!;
  assert.deepEqual(starter(joe), published);
  assert.equal(custom[joe].length, published.length + 6);
  assert.deepEqual(custom[C(7)], random[C(7)]);
  assert.equal(custom[tommy], undefined);
  assert.equal(custom[stella], undefined);
  assert.equal(
    custom[joe].filter((c) => CORE_BASIC_WEAKNESSES.includes(c)).length,
    1,
  );
  assert.equal(
    custom[joe].find((c) => CORE_BASIC_WEAKNESSES.includes(c)),
    CORE_BASIC_WEAKNESSES[0],
  );
  assert.equal(validCampaignDeck(joe, custom[joe]), true);
  assert.equal(validCampaignDeck(joe, [...starter(joe), COLLECTOR]), false);
});

test("Every supported investigator can start with five legal additions and a single permanent Collector", () => {
  for (const id of PLAYABLE_INVESTIGATORS) {
    const picks = collectorDefaults(id);
    assert.equal(picks.length, 5);
    // Lola already has access to all five factions at level zero.
    assert.equal(
      picks.filter((c) => collectorSlot(id, c)).length,
      id === "03006" ? 0 : 1,
    );
    assert.ok(picks.every((c) => card(c).xp === 0 && !card(c).subtype_code));
    const deck = deckFor(id, picks);
    const check = validate(id, deck);
    assert.ok(check.valid, JSON.stringify(check.issues));
    const expectedSize = id === "03003" ? 38 : id === "03006" ? 40 : 35;
    assert.equal(check.deckSize, expectedSize);
    assert.equal(check.countedSize, expectedSize);
    assert.equal(validCampaignDeck(id, deck), true);
    let s = createGame("easy", 117, [id], { [id]: deck });
    assert.equal(s.player.assets.filter((a) => a.code === COLLECTOR).length, 1);
    assert.equal(
      s.player.deck.length +
        s.player.hand.length +
        s.player.assets.filter(
          (a) => a.code === "02037" || a.code === "02014" || a.code === "03009",
        ).length,
      starter(id).length + 5,
    );
    assert.ok(
      ![...s.player.hand, ...s.player.deck].some((c) => c.code === COLLECTOR),
    );
    s = reduceGame(s, { type: "mulligan", ids: [] });
    assert.ok(validSave(s));
    assert.deepEqual(tableProblems(s), []);
    assert.deepEqual(
      decodeSave(JSON.parse(JSON.stringify(s)))?.player.deckList,
      deck,
    );
  }
});

test("Setup renders five independent selectors only for opted-in investigators", () => {
  const markup = renderToStaticMarkup(
    createElement(CollectorSetup, {
      investigators: [joe, tommy],
      picks: { [joe]: collectorDefaults(joe) },
      onChange: () => {},
      inspect: () => {},
    }),
  );
  assert.equal(markup.match(/<select /g)?.length, 5);
  assert.match(markup, /Collector for Joe Diamond/);
  assert.match(markup, /Collector for Tommy Muldoon/);
  assert.match(markup, /Other classes · Relics and Charms/);
  assert.match(markup, /Other class slot in use/);
  assert.doesNotMatch(markup, /The Black Fan|Grotesque Statue|Wounded/);
});

test("Signatures, weaknesses, title limits and the one special slot cannot be bypassed with another printing", () => {
  const picks = collectorDefaults(joe);
  const deck = deckFor(joe, picks);
  const candidates = collectorCandidates(joe, [...starter(joe), lucky]);
  assert.ok(!candidates.includes(charm));
  assert.ok(!candidates.includes("60308"));
  assert.ok(candidates.includes("60207"), "native Seeker relic remains legal");
  assert.ok(!candidates.includes(C(5)));
  assert.ok(!candidates.includes(C(98)));
  assert.ok(!candidates.includes(mask));
  assert.throws(() => deckFor(joe, picks.slice(1)), /five extra/);
  assert.throws(
    () => deckFor(joe, [lucky, charm, ...picks.slice(2)]),
    /legal level 0/,
  );
  assert.equal(validCampaignDeck(joe, replace(deck, picks[1], charm)), false);
  assert.equal(validCampaignDeck(joe, replace(deck, picks[1], "60308")), false);
  assert.equal(validCampaignDeck(joe, replace(deck, picks[1], "60119")), false);
  assert.equal(validCampaignDeck(joe, replace(deck, picks[1], C(7))), false);
  assert.equal(validCampaignDeck(joe, replace(deck, C(5), C(2))), false);
  assert.equal(validCampaignDeck(joe, replace(deck, C(6), C(16))), false);
  assert.equal(validCampaignDeck(joe, replace(deck, picks[1], "60410")), false);
  assert.equal(validCampaignDeck(joe, replace(deck, C(31), "60213")), false);
  assert.equal(validCampaignDeck(joe, [...deck, COLLECTOR]), false);
  assert.equal(validCampaignDeck(joe, deck.slice(0, -1)), false);
  assert.equal(validCampaignDeck(joe, deck.slice(1)), false);
});

test("The general deck validator honors earned Reward assets and still rejects purchasing one mid-campaign", () => {
  const deck = deckFor(joe);
  const locked = validateDeck(joe, slots(deck), cards);
  assert.equal(locked.valid, false);
  assert.ok(locked.issues.some((i) => i.code === "reward"));
  assert.ok(validate(joe, deck).valid);
  const change = { add: slots(deck.slice(starter(joe).length)), remove: [] };
  const upgraded = upgradeDeck(joe, slots(starter(joe)), change, cards, 10, {
    earnedRewards: [COLLECTOR],
  });
  assert.equal(upgraded.valid, false);
  assert.ok(
    upgraded.validation.issues.some((i) => i.code === "purchase-timing"),
  );
  assert.ok(
    !upgradeChoices(joe, starter(joe), 60).some((c) => c.code === COLLECTOR),
  );
  assert.ok(!removable(deck).includes(COLLECTOR));
  assert.equal(buy({ deck, xp: 5 }, joe, COLLECTOR).xp, 5);
});

test("Every initial XP offer remains legal for every Collector deck and agrees with the full validator", () => {
  for (const id of PLAYABLE_INVESTIGATORS) {
    const deck = deckFor(id);
    const entry = { deck, xp: 20 };
    const options = upgradeChoices(id, deck, 20);
    for (const option of options) {
      const next = buy(entry, id, option.code, removable(deck)[0]);
      assert.notEqual(next, entry);
      assert.equal(next.xp, 20 - option.cost);
      assert.ok(validCampaignDeck(id, next.deck), id + " " + option.code);
      const result = validate(id, next.deck);
      assert.ok(
        result.valid,
        JSON.stringify({ id, option, issues: result.issues }),
      );
    }
  }
});

test("An off-class XP purchase replaces the existing special card, never a second slot", () => {
  const deck = deckFor(joe);
  const options = upgradeChoices(joe, deck, 20);
  assert.equal(options.find((c) => c.code === statue)?.replaces, lucky);
  assert.equal(options.find((c) => c.code === upgradedLucky)?.replaces, lucky);
  assert.equal(options.find((c) => c.code === "60379")?.cost, 6);
  const purchased = buy({ deck, xp: 4 }, joe, statue, C(30));
  assert.equal(purchased.xp, 2);
  assert.ok(purchased.deck.includes(C(30)));
  assert.ok(!purchased.deck.includes(lucky));
  assert.ok(purchased.deck.includes(statue));
  assert.ok(validCampaignDeck(joe, purchased.deck));
  assert.equal(
    validCampaignDeck(joe, replace(purchased.deck, C(30), mask)),
    false,
  );
  const later = upgradeChoices(joe, purchased.deck, 20);
  assert.ok(
    !later.some(
      (c) => c.code === statue || c.code === mask || c.code === upgradedLucky,
    ),
  );
  assert.ok(
    !upgradeChoices(joe, starter(joe), 20).some((c) => c.code === statue),
  );
});

test("A free Collector slot can be reserved for experience, and research restrictions and secondary classes still apply", () => {
  const picks = collectorDefaults(joe);
  picks[0] = "60207";
  const base = deckFor(joe, picks);
  assert.equal(
    base.some((c) => collectorSlot(joe, c)),
    false,
  );
  const purchase = buy({ deck: base, xp: 2 }, joe, statue, C(30));
  assert.equal(purchase.xp, 0);
  assert.equal(purchase.deck.includes(C(30)), false);
  const tommyPicks = collectorDefaults(tommy);
  tommyPicks[0] = tome;
  const deck = deckFor(tommy, tommyPicks);
  assert.ok(!upgradeChoices(tommy, deck, 3).some((c) => c.code === "60229"));
  const tomeUpgrade = upgradeChoices(tommy, deck, 3, [TOME_NOTE]).find(
    (c) => c.code === "60229",
  );
  assert.equal(tomeUpgrade?.replaces, tome);
  assert.equal(tomeUpgrade?.cost, 3);
  assert.equal(collectorSlot(C(7), tome), false);
  assert.equal(collectorSlot(C(7), "60229"), true);
  assert.equal(validCampaignDeck(tommy, replace(deck, tome, "60233")), false);
});

test("Collector can upgrade a matching added card of a permitted class", () => {
  const picks = collectorDefaults(joe);
  picks[2] = "60156";
  const deck = deckFor(joe, picks);
  const options = upgradeChoices(joe, deck, 10);
  assert.equal(options.find((c) => c.code === "60170")?.replaces, "60156");
  const next = buy({ deck, xp: 1 }, joe, "60170");
  assert.equal(next.xp, 0);
  assert.ok(validCampaignDeck(joe, next.deck));
  assert.ok(
    !upgradeChoices(joe, starter(joe), 10).some((c) => c.code === "60170"),
  );
  const changed = replace(deck, "60156", "60105");
  assert.ok(!upgradeChoices(joe, changed, 10).some((c) => c.code === "60127"));
});

test("An exiled off-class Keepsake restores a legal level 0 slot even when the entire starter list remains", () => {
  const base = deckFor(tommy);
  const deck = buy({ deck: base, xp: 1 }, tommy, "60520").deck;
  assert.ok(deck.includes("60520"));
  const restored = restoreExiles(tommy, deck, ["60520"]);
  assert.equal(restored.deck.length, deck.length);
  assert.deepEqual(restored.removed, ["60520"]);
  assert.ok(validCampaignDeck(tommy, restored.deck));
  assert.ok(restored.deck.includes(COLLECTOR));
});

test("Chapter continuation preserves Collector and rejects adding or removing it between chapters", () => {
  const decks = collectorDecks([joe, tommy], {
    [joe]: collectorDefaults(joe),
  })!;
  const game = createGame("easy", 7, [joe, tommy], decks);
  game.status = "resolution";
  game.campaign.result = "escaped";
  const next = continueCampaign(game, {}, 8);
  assert.ok(
    party(next)
      .find((p) => p.code === joe)
      ?.assets.some((a) => a.code === COLLECTOR),
  );
  assert.ok(
    !party(next)
      .find((p) => p.code === tommy)
      ?.assets.some((a) => a.code === COLLECTOR),
  );
  assert.throws(
    () => continueCampaign(game, { [joe]: starter(joe) }, 9),
    /deck creation/,
  );
  assert.throws(
    () => continueCampaign(game, { [tommy]: deckFor(tommy) }, 10),
    /deck creation/,
  );
  const after = decksAfterGame(game, {});
  assert.deepEqual(after[joe].deck, decks[joe]);
});

test("A legal portable save includes the permanent in play and no shuffled Collector", () => {
  const deck = deckFor(joe);
  const s = createGame("easy", 22, [joe], { [joe]: deck });
  assert.ok(validSave(s));
  const saved = decodeSave(JSON.parse(JSON.stringify(s)))!;
  assert.ok(saved);
  const extra = structuredClone(s);
  extra.player.assets.push({ ...extra.player.assets[0], id: "extra" });
  assert.equal(validSave(extra), false);
  const shuffled = structuredClone(s);
  shuffled.player.deck.push({ code: COLLECTOR, id: "bad" });
  assert.equal(validSave(shuffled), false);
  s.player.assets = [];
  assert.equal(validSave(s), false);
});

test("A completed Queen record unlocks setup, and saved campaign decks keep the reward across reloads", () => {
  const values = new Map<string, string>();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  try {
    const s = createGame("easy", 301, [joe], {}, { scenarioId: C(168) });
    s.status = "resolution";
    s.campaign.result = "queenR2";
    assert.equal(collectorUnlocked(readRecord()), false);
    recordResult(s);
    assert.equal(collectorUnlocked(readRecord()), true);
    const deck = deckFor(joe);
    assert.equal(writeCampaignDecks({ [joe]: { deck, xp: 3 } }), true);
    assert.deepEqual(readCampaignDecks()[joe].deck, deck);
    assert.equal(
      writeCampaignDecks({ [joe]: { deck: [...deck, COLLECTOR], xp: 3 } }),
      true,
    );
    assert.deepEqual(readCampaignDecks(), {});
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
