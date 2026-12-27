// Experience purchases follow the campaign of each investigator. Lower-level
// copies can be upgraded by title. Other purchases replace a level 0 card.
import {
  CARCOSA_INVESTIGATORS,
  CARCOSA_WEAKNESSES,
  classLegal,
  enoughClasses,
} from "./carcosaDecks";
import {
  card,
  cards,
  CORE_BASIC_WEAKNESSES,
  CORE_INVESTIGATORS,
  ORIGINAL_INVESTIGATORS,
  ORIGINAL_BASIC_WEAKNESSES,
  DUNWICH_INVESTIGATORS,
  DUNWICH_WEAKNESSES,
  STARTER_DECKS,
  UPGRADE_CARDS,
} from "./data";
import type { GameState } from "./types";
import {
  COLLECTOR,
  COLLECTOR_SIZE,
  collectorCandidates,
  collectorLevelZero,
  collectorSlot,
  collectorUpgrades,
  validCollectorCards,
} from "./collector";

export interface CampaignDeck {
  swapsUsed?: number;
  deck: string[];
  xp: number;
  /** Campaign log entries that unlock Researched cards. */
  notes?: string[];
  /** Only the last scenario's exiles are eligible for Déjà Vu. */
  exiled?: string[];
  /** Remaining reductions for each copy already owned during the scenario. */
  dejaVu?: number[];
  lastGame?: string;
}
export type CampaignDecks = Record<string, CampaignDeck>;

const count = (deck: readonly string[], code: string) =>
  deck.filter((c) => c === code).length;
const level = (code: string) => card(code).xp || 0;
/** Scroll of the Pharaohs records this in the campaign log. */
export const PHARAOHS_NOTE = "You have unearthed the secrets of the Pharaohs.";
/** The last secret on Forbidden Tome can unlock both translations. */
export const TOME_NOTE = "You have translated the tome.";
export const GLYPHS_NOTE = "You have translated the glyphs.";
export const SOLUTION_NOTE = "You have identified the solution.";
/** "Researched" cards may be purchased only once the campaign log holds the
 * entry their card refers to. */
export const RESEARCH_NOTES: Record<string, string> = {
  "03192": GLYPHS_NOTE,
  "03193": GLYPHS_NOTE,
  "02262": SOLUTION_NOTE,
  "02263": SOLUTION_NOTE,
  "02264": SOLUTION_NOTE,
  "60229": TOME_NOTE,
  "60230": TOME_NOTE,
  "60279": PHARAOHS_NOTE,
  "60280": PHARAOHS_NOTE,
  "60281": PHARAOHS_NOTE,
};
export const researched = (code: string) =>
  /^Researched\./.test(card(code).text || "");
/** Campaign log entries a later game keeps. */
export const researchNotes = (notes: readonly string[]) => [
  ...new Set(notes.filter((n) => Object.values(RESEARCH_NOTES).includes(n))),
];
export const exceptional = (code: string) =>
  !!(card(code) as { exceptional?: boolean }).exceptional ||
  /^Exceptional\./.test(card(code).text || "");
/** "Permanent" cards begin the game in play and do not count toward the
 * deck size: buying one adds it to the deck list without replacing a card. */
export const permanent = (code: string) =>
  !!card(code).permanent || /^Permanent\./.test(card(code).text || "");
/** Signatures and weaknesses never leave a deck. */
export const required = (code: string) =>
  !!card(code).subtype_code || /deck only\./i.test(card(code).text || "");

export interface UpgradeChoice {
  code: string;
  cost: number;
  /** The lower level copy this upgrade replaces, when there is one. */
  replaces?: string;
  discount?: number;
}

/** What an investigator may buy now: scripted upgrade cards of their deck,
 * not more copies than the pack holds, at most two copies of a title. */
export function upgradeChoices(
  investigator: string,
  deck: readonly string[],
  xp: number,
  notes: readonly string[] = [],
  history?: Pick<CampaignDeck, "exiled" | "dejaVu">,
): UpgradeChoice[] {
  const collector = deck.includes(COLLECTOR);
  const pool = collector
    ? collectorUpgrades(investigator, deck)
    : UPGRADE_CARDS[investigator] || [];
  const occupied =
    collector && deck.find((code) => collectorSlot(investigator, code));
  const out: UpgradeChoice[] = [];
  for (const code of [...new Set(pool)]) {
    if (count(deck, code) >= count(pool, code)) continue;
    if (researched(code) && !notes.includes(RESEARCH_NOTES[code])) continue;
    const name = card(code).name;
    const lower = [...new Set(deck)]
      .filter((c) => card(c).name === name && level(c) < level(code))
      .sort((a, b) => level(b) - level(a))[0];
    const titleCopies = deck.filter((c) => card(c).name === name).length;
    if (!lower && titleCopies >= (card(code).deck_limit || 2)) continue;
    if (!lower && !permanent(code) && !removable(deck).length) continue;
    // A new off-class purchase must either upgrade the asset already using
    // Collector or replace that level 0 card. Never spend a second slot.
    // A Permanent uses the Collector allowance without freeing a deck slot.
    if (occupied && collectorSlot(investigator, code) && permanent(code))
      continue;
    let replaces = lower;
    if (occupied && collectorSlot(investigator, code) && lower !== occupied) {
      if (lower || !removable(deck).includes(occupied)) continue;
      replaces = occupied;
    }
    // Exceptional: "costs twice the normal amount of experience".
    const price = Math.max(
      1,
      (level(code) - (lower ? level(lower) : 0)) * (exceptional(code) ? 2 : 1),
    );
    const discount = history?.exiled?.includes(code)
      ? Math.min(price, history.dejaVu?.filter((n) => n > 0).length || 0)
      : 0;
    const cost = price - discount;
    if (cost <= xp)
      out.push({
        code,
        cost,
        replaces,
        ...(discount ? { discount } : {}),
      });
  }
  return out;
}

/** Level 0 cards a new card may replace. */
export const removable = (deck: readonly string[]) =>
  [...new Set(deck)].filter(
    (c) => !required(c) && !permanent(c) && level(c) === 0,
  );

export function legalReplacement(
  investigator: string,
  deck: readonly string[],
  code: string,
  out?: string,
) {
  if (investigator !== "03006" || !out) return true;
  const next = [...deck];
  const index = next.indexOf(out);
  if (index === -1) return false;
  next.splice(index, 1, code);
  return enoughClasses(next, card);
}

export function buy(
  entry: CampaignDeck,
  investigator: string,
  code: string,
  remove?: string,
): CampaignDeck {
  const choice = upgradeChoices(
    investigator,
    entry.deck,
    entry.xp,
    entry.notes,
    entry,
  ).find((c) => c.code === code);
  if (!choice) return entry;
  if (permanent(code) && !choice.replaces)
    return {
      ...entry,
      deck: [...entry.deck, code],
      xp: entry.xp - choice.cost,
    };
  const out = choice.replaces || remove;
  if (!out || !entry.deck.includes(out)) return entry;
  if (!choice.replaces && !removable(entry.deck).includes(out)) return entry;
  const deck = [...entry.deck];
  deck.splice(deck.indexOf(out), 1, code);
  if (!legalReplacement(investigator, entry.deck, code, out)) return entry;
  const next = { ...entry, deck, xp: entry.xp - choice.cost };
  if (entry.exiled?.includes(code)) {
    next.exiled = [...entry.exiled];
    next.exiled.splice(next.exiled.indexOf(code), 1);
    // Use the most plentiful discounts first, preserving a chance to stack
    // two copies of Déjà Vu on a later two-XP repurchase.
    let reductions = choice.discount || 0;
    next.dejaVu = [...(entry.dejaVu || [])]
      .sort((a, b) => b - a)
      .map((n) => (n && reductions-- > 0 ? n - 1 : n));
  }
  return next;
}

export const EXILE_CODES = [
  "60520",
  "60521",
  "60523",
  "02114",
  "02115",
  "02271",
  "03156",
  "03157",
];
/** Refill the empty slots without XP, from the published starter cards
 * that came out of the deck. Keep both copies separate. */
export function restoreExiles(
  investigator: string,
  list: readonly string[],
  exiled: readonly string[],
) {
  const deck = [...list];
  const removed: string[] = [];
  for (const code of exiled) {
    const i = deck.indexOf(code);
    if (i < 0 || !EXILE_CODES.includes(code)) continue;
    deck.splice(i, 1);
    removed.push(code);
  }
  for (const code of [...removed].sort((a, b) => b.localeCompare(a))) {
    const starter = STARTER_DECKS[investigator];
    // A customized Dunwich deck may already have used all five off-class
    // cards. Restoring an old starter card must not exceed that limit.
    const dunwich = DUNWICH_INVESTIGATORS.includes(investigator);
    const legal = (c: string) => {
      if (dunwich)
        return validDunwichList(
          investigator,
          [...deck, c],
          deck.includes(COLLECTOR),
        );
      if (investigator === "03006" && !enoughClasses([...deck, c], card))
        return card(code).faction_code === card(c).faction_code;
      return true;
    };
    const options = removable(starter).filter(
      (c) =>
        count(deck, c) < count(starter, c) &&
        legal(c) &&
        deck.filter((other) => card(other).name === card(c).name).length <
          (card(c).deck_limit || 2),
    );
    const replacement =
      options.find((c) => card(c).name === card(code).name) ||
      options[0] ||
      (dunwich && swapPool(investigator).find(legal)) ||
      (deck.includes(COLLECTOR) && collectorCandidates(investigator, deck)[0]);
    if (replacement) deck.push(replacement);
  }
  return { deck, removed };
}

/** A reopened resolution must retain the purchases already made, even when
 * they changed the deck list. Never credit the same scenario twice. */
export function decksAfterGame(
  s: GameState,
  stored: CampaignDecks,
): CampaignDecks {
  const out: CampaignDecks = {};
  for (const p of [s.player, ...s.companions]) {
    const kept = stored[p.code];
    if (kept?.lastGame === s.id) {
      out[p.code] = structuredClone(kept);
      continue;
    }
    const brought = p.deckList || STARTER_DECKS[p.code];
    const same =
      kept && [...kept.deck].sort().join() === [...brought].sort().join();
    const { deck, removed } = restoreExiles(
      p.code,
      brought,
      (p.exiled || []).map((c) => c.code),
    );
    out[p.code] = {
      deck,
      xp: p.xp + (same ? kept.xp : 0),
      lastGame: s.id,
      notes: researchNotes([
        ...(same ? kept.notes || [] : []),
        ...s.campaign.notes,
      ]),
      ...(removed.length
        ? {
            exiled: removed,
            dejaVu: brought.filter((c) => c === "60531").map(() => 3),
          }
        : {}),
    };
  }
  return out;
}

/** Read an old device-wide purchase only when it belongs to this exact case.
 * Unrelated investigations can share the same starting list. */
export function caseDecks(
  s: GameState,
  legacy: CampaignDecks = {},
): CampaignDecks {
  if (s.upgrades) return structuredClone(s.upgrades);
  const next = decksAfterGame(s, {});
  for (const code of Object.keys(next)) {
    const prior = legacy[code];
    if (prior?.lastGame === s.id) {
      next[code] = structuredClone(prior);
      continue;
    }
    const carry = s.carry?.[code];
    if (carry) {
      next[code].xp += carry.xp;
      next[code].notes = researchNotes([
        ...carry.notes,
        ...(next[code].notes ?? []),
      ]);
    }
  }
  return next;
}

export function campaignCarry(decks: CampaignDecks, party: string[]) {
  return Object.fromEntries(
    party.map((code) => [
      code,
      {
        xp: decks[code].xp,
        notes: researchNotes(decks[code].notes ?? []),
      },
    ]),
  );
}

/** Deal Core weaknesses without replacement from the printed copies. The
 * published lists remain the default and the daily game always uses them. */
export function randomWeaknessDecks(
  investigators: string[],
  random = Math.random,
  custom: Record<string, string[]> = {},
) {
  const pool = CORE_BASIC_WEAKNESSES.flatMap((c) =>
    Array<string>(card(c).quantity).fill(c),
  );
  const originalPool = ORIGINAL_BASIC_WEAKNESSES.flatMap((c) =>
    Array<string>(card(c).quantity).fill(c),
  );
  const carcosaPool = CARCOSA_WEAKNESSES.flatMap((c) =>
    Array<string>(card(c).quantity).fill(c),
  );
  const dunwichPool = DUNWICH_WEAKNESSES.flatMap((c) =>
    Array<string>(card(c).quantity).fill(c),
  );
  const decks: Record<string, string[]> = { ...custom };
  for (const id of investigators) {
    const carcosa = CARCOSA_INVESTIGATORS.includes(id);
    if (DUNWICH_INVESTIGATORS.includes(id) || carcosa) {
      const all = [
        ...originalPool,
        ...dunwichPool,
        ...(carcosa ? carcosaPool : []),
      ];
      const selected = all[Math.floor(random() * all.length)];
      const from = [originalPool, dunwichPool, carcosaPool].find((p) =>
        p.includes(selected),
      )!;
      const [draw] = from.splice(from.indexOf(selected), 1);
      decks[id] = (custom[id] || STARTER_DECKS[id]).map((c) =>
        card(c).subtype_code === "basicweakness" ? draw : c,
      );
      continue;
    }
    const original = ORIGINAL_INVESTIGATORS.includes(id);
    if (!CORE_INVESTIGATORS.includes(id) && !original) continue;
    const eligible = original ? originalPool : pool;
    const [draw] = eligible.splice(Math.floor(random() * eligible.length), 1);
    decks[id] = (custom[id] || STARTER_DECKS[id]).map((c) =>
      (original ? ORIGINAL_BASIC_WEAKNESSES : CORE_BASIC_WEAKNESSES).includes(c)
        ? draw
        : c,
    );
  }
  return decks;
}
/** Keep the investigator's signatures, one Core basic weakness or the
 * pack's supplied weakness, and the original deck size plus Permanents. */
/** Validate a Dunwich custom list independently of which slots used to be
 * starters. Keep every required printing, physical count and off-class cap. */
function validDunwichList(id: string, list: string[], collector: boolean) {
  const basic = [...ORIGINAL_BASIC_WEAKNESSES, ...DUNWICH_WEAKNESSES];
  if (list.filter((c) => basic.includes(c)).length !== 1) return false;
  const sig = STARTER_DECKS[id].slice(0, 2);
  if (!sig.every((c) => count(list, c) === 1)) return false;
  const xp = collector ? collectorUpgrades(id) : UPGRADE_CARDS[id];
  let off = 0,
    eligible = 0;
  const names = new Map<string, number>();
  for (const code of list) {
    if (basic.includes(code) || sig.includes(code) || code === COLLECTOR)
      continue;
    const c = card(code);
    if (
      !c ||
      (!swapPool(id).includes(code) &&
        !xp.includes(code) &&
        !(collector && collectorLevelZero(code)))
    )
      return false;
    if (id === "02002" && c.traits?.includes("Fortune.")) return false;
    if (count(list, code) > c.quantity) return false;
    names.set(c.name, (names.get(c.name) || 0) + 1);
    if (names.get(c.name)! > (c.deck_limit || 2)) return false;
    if (!["neutral", card(id).faction_code].includes(c.faction_code)) {
      const relic =
        collector &&
        c.type_code === "asset" &&
        /\b(Relic|Charm)\./.test(c.traits || "") &&
        (c.xp || 0) <= 3;
      if (c.xp && !relic) return false;
      if (c.xp) eligible++;
      else off++;
    }
  }
  if (eligible > 1) return false;
  if (
    collector &&
    !eligible &&
    list.some(
      (c) =>
        card(c).xp === 0 &&
        card(c).type_code === "asset" &&
        !["neutral", card(id).faction_code].includes(card(c).faction_code) &&
        /\b(Relic|Charm)\./.test(card(c).traits || ""),
    )
  )
    off--;
  return off <= 5 && count(list, COLLECTOR) === Number(collector);
}
function validCarcosaList(id: string, deck: string[], collector: boolean) {
  const basics = [
    ...ORIGINAL_BASIC_WEAKNESSES,
    ...DUNWICH_WEAKNESSES,
    ...CARCOSA_WEAKNESSES,
  ];
  const signatures = STARTER_DECKS[id].filter(
    (c) =>
      c.startsWith("03") && !basics.includes(c) && card(c).xp === undefined,
  );
  if (
    count(deck, COLLECTOR) !== Number(collector) ||
    deck.filter((c) => basics.includes(c)).length !== 1 ||
    signatures.some((c) => count(deck, c) !== count(signatures, c))
  )
    return false;
  if (id === "03006" && !enoughClasses(deck, card)) return false;
  let off = 0;
  const upgrades = collector ? collectorUpgrades(id) : UPGRADE_CARDS[id];
  const titles = new Map<string, number>();
  for (const code of deck) {
    if (
      code === COLLECTOR ||
      basics.includes(code) ||
      signatures.includes(code)
    )
      continue;
    const c = card(code);
    if (
      !swapPool(id).includes(code) &&
      !upgrades.includes(code) &&
      !(collector && collectorLevelZero(code))
    )
      return false;
    if (
      !classLegal(id, c) &&
      (!collector || !collectorSlot(id, code) || ++off > 1)
    )
      return false;
    if (count(deck, code) > c.quantity) return false;
    titles.set(c.name, (titles.get(c.name) || 0) + 1);
    if (titles.get(c.name)! > (c.deck_limit || 2)) return false;
  }
  return true;
}
// Snapshot the scripted definitions once. Loading the archive must never
// make an unimplemented printing playable through the starting deck picker.
const zeroes = cards.filter(
  (c) =>
    c.xp === 0 &&
    !c.subtype_code &&
    !c.encounter_code &&
    !c.permanent &&
    c.code !== COLLECTOR &&
    !required(c.code) &&
    ["asset", "event", "skill"].includes(c.type_code),
);
const startingPool = new Map(
  Object.keys(STARTER_DECKS).map((id) => {
    const codes = zeroes
      .filter((c) => {
        if (CARCOSA_INVESTIGATORS.includes(id)) return classLegal(id, c);
        if (DUNWICH_INVESTIGATORS.includes(id))
          return id !== "02002" || !c.traits?.includes("Fortune.");
        return card(id).deck_options?.some((option) => {
          const rule = option as {
            faction?: string[];
            level?: { min: number; max: number };
          };
          return (
            rule.faction?.includes(c.faction_code) && rule.level?.min === 0
          );
        });
      })
      .map((c) => c.code);
    return [id, Object.freeze(codes)] as const;
  }),
);
export function swapPool(id: string): readonly string[] {
  return startingPool.get(id) || [];
}
export function swapStartingCard(
  id: string,
  deck: readonly string[],
  out: string,
  add: string,
) {
  if (
    !removable(deck).includes(out) ||
    !swapPool(id).includes(add) ||
    out === add
  )
    return;
  const result = [...deck];
  result[result.indexOf(out)] = add;
  if (validCampaignDeck(id, result)) return result;
}
// Compatibility for saved test fixtures and callers using the original name.
export const swapDunwichCard = swapStartingCard;
export function adaptableLeft(entry: CampaignDeck) {
  return Math.max(0, 2 * count(entry.deck, "02110") - (entry.swapsUsed || 0));
}
export function adaptDeck(
  id: string,
  entry: CampaignDeck,
  out: string,
  add: string,
) {
  if (!adaptableLeft(entry)) return entry;
  const deck = swapDunwichCard(id, entry.deck, out, add);
  return deck
    ? { ...entry, deck, swapsUsed: (entry.swapsUsed || 0) + 1 }
    : entry;
}
export function validCampaignDeck(investigator: string, deck: unknown) {
  const starter = STARTER_DECKS[investigator];
  if (!starter || !Array.isArray(deck)) return false;
  if (!deck.every((c) => typeof c === "string")) return false;
  if (!deck.every((c) => card(c))) return false;
  const extra = (deck as string[]).filter(
    (c) => permanent(c) && !card(c).subtype_code,
  ).length;
  const collector = deck.includes(COLLECTOR);
  if (deck.length !== starter.length + extra + (collector ? COLLECTOR_SIZE : 0))
    return false;
  if (CARCOSA_INVESTIGATORS.includes(investigator))
    return validCarcosaList(investigator, deck, collector);
  if (DUNWICH_INVESTIGATORS.includes(investigator))
    return validDunwichList(investigator, deck, collector);
  if (collector && !validCollectorCards(investigator, deck)) return false;
  const pool = collector
    ? collectorUpgrades(investigator)
    : UPGRADE_CARDS[investigator] || [];
  const core =
    CORE_INVESTIGATORS.includes(investigator) ||
    ORIGINAL_INVESTIGATORS.includes(investigator);
  const weaknessPool = ORIGINAL_INVESTIGATORS.includes(investigator)
    ? ORIGINAL_BASIC_WEAKNESSES
    : CORE_BASIC_WEAKNESSES;
  if (core && deck.filter((c) => weaknessPool.includes(c)).length !== 1)
    return false;
  for (const code of new Set(deck as string[])) {
    if (!card(code)) return false;
    if (core && weaknessPool.includes(code)) continue;
    if (collector && (code === COLLECTOR || collectorLevelZero(code))) continue;
    if (!collector && swapPool(investigator).includes(code)) {
      const c = card(code);
      if (
        count(deck, code) > c.quantity ||
        deck.filter((other) => card(other).name === c.name).length >
          (c.deck_limit || 2)
      )
        return false;
      continue;
    }
    const allowed = Math.max(count(starter, code), count(pool, code));
    if (count(deck as string[], code) > allowed) return false;
    if (
      pool.includes(code) &&
      deck.filter((c) => card(c).name === card(code).name).length >
        (card(code).deck_limit || 2)
    )
      return false;
  }
  return starter
    .filter((c) => required(c) && !(core && weaknessPool.includes(c)))
    .every((c) => count(deck as string[], c) === count(starter, c));
}
