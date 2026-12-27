import type { Difficulty, GameState, VisibleEvent } from "./types";
import { NATIVE_SCRIPT_CODES } from "./scriptSupport";
import { atSpace, dimensionPrinting } from "./lostBoard";
import { catacombPrinting, atPallid } from "./catacombBoard";
import { card, STARTER_DECKS } from "./data";
import { COLLECTOR } from "./collector";
import { validPlanCard } from "./carcosaGuardian";
import { P } from "./phantomBoard";
import { DEV, WOODS } from "./devourer";
import { MASK, MASKS_CULTISTS, MASKS_UNIQUE } from "./midnightMasks";
import {
  researchNotes,
  EXILE_CODES,
  validCampaignDeck,
  type CampaignDecks,
} from "./progression";
import { SUSPECTS, scenarioFor } from "./scenario";
import { recordDiscoveries } from "./knowledge";
import { validDailyDate } from "./daily";
// Legacy single-slot key from the first builds; migrated into a slot on load.
export const SAVE_KEY = "arkham-chronicle:spreading-flames:v1";
const INDEX_KEY = "arkham-chronicle:saves";
const RECORD_KEY = "arkham-chronicle:record";
const SLOT_PREFIX = "arkham-chronicle:save:";
const slotKey = (id: string) => `${SLOT_PREFIX}${id}`;
export const MAX_SLOTS = 12;
export interface SaveSummary {
  scenarioId?: string;
  dailyDate?: string;
  id: string;
  updatedAt: string;
  round: number;
  act: number;
  party: string[];
  difficulty: Difficulty;
  status: GameState["status"];
  result: string | null;
}
/** The revision is the exact persisted payload observed with this game. */
export interface SaveSnapshot {
  game: GameState;
  revision: string | null;
  /** Present only while an older, single-slot save awaits migration. */
  legacyRevision?: string;
}
export interface ResultRecord {
  scenarioId?: string;
  dailyDate?: string;
  id: string;
  finishedAt: string;
  party: string[];
  difficulty: Difficulty;
  result: string;
  rounds: number;
  xp: number;
}
const integer = (n: unknown, min = 0, max = 100000): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
// Bonus actions stack, including Guidance before a turn and Ace in the Hole
// during that turn. Use the same bounded counter for active and waiting players.
const actionCount = (n: unknown) => integer(n, 0, 99);
const record = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const identifier = (x: unknown): x is string =>
  typeof x === "string" && x.length > 0 && x.length <= 200;
const flags = (x: unknown): boolean =>
  record(x) &&
  Object.values(x).every(
    (v) =>
      typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)),
  );
const token = (x: unknown): x is string =>
  typeof x === "string" &&
  /^(?:[+-]?\d|skull|tablet|cultist|elder_thing|auto_fail|elder_sign)$/.test(x);
// A catalog definition is not a native engine script. Expanded games are saved
// by the companion engine and cannot be imported into the Core reducer.
const nativeCardCodes = new Set(NATIVE_SCRIPT_CODES);
const instances = (xs: unknown): boolean =>
  Array.isArray(xs) &&
  xs.every(
    (c) =>
      record(c) &&
      identifier(c.id) &&
      typeof c.code === "string" &&
      nativeCardCodes.has(c.code),
  );
const codes = (xs: unknown): boolean =>
  Array.isArray(xs) &&
  xs.every((c) => typeof c === "string" && nativeCardCodes.has(c));
const effects = (xs: unknown): boolean =>
  Array.isArray(xs) &&
  xs.length < 500 &&
  xs.every(
    (e) =>
      record(e) &&
      typeof e.kind === "string" &&
      (!e.code || (typeof e.code === "string" && !!card(e.code))),
  );
const phases = ["investigation", "enemy", "upkeep", "mythos", "roundEnd"];
function validEvent(x: unknown, party: string[]): x is VisibleEvent {
  if (!record(x)) return false;
  return (
    integer(x.id, 1, 1000000) &&
    integer(x.round, 1, 999) &&
    phases.includes(String(x.phase)) &&
    (x.actor === "scenario" || party.includes(String(x.actor))) &&
    [x.title, x.description, x.continueLabel].every(
      (t) => typeof t === "string" && t.length <= 10000,
    ) &&
    (!x.card || (typeof x.card === "string" && !!card(x.card))) &&
    (x.motion === undefined ||
      (record(x.motion) &&
        typeof x.motion.kind === "string" &&
        x.motion.kind.length <= 100 &&
        [x.motion.source, x.motion.target].every(
          (v) => v === undefined || (typeof v === "string" && v.length <= 100),
        ))) &&
    (x.story === undefined ||
      (record(x.story) &&
        ["act", "agenda"].includes(String(x.story.kind)) &&
        typeof x.story.previous === "string" &&
        !!card(x.story.previous) &&
        (x.story.current === undefined ||
          (typeof x.story.current === "string" && !!card(x.story.current))))) &&
    (x.encounter === undefined ||
      (record(x.encounter) &&
        ["revealed", "resolving", "resolved"].includes(
          String(x.encounter.stage),
        ) &&
        typeof x.encounter.destination === "string" &&
        x.encounter.destination.length <= 1000)) &&
    ["neutral", "good", "bad", "story"].includes(String(x.tone)) &&
    Array.isArray(x.changes) &&
    x.changes.length <= 256 &&
    x.changes.every(
      (c) =>
        record(c) &&
        [c.label, c.before, c.after].every(
          (t) => typeof t === "string" && t.length <= 1000,
        ),
    )
  );
}
export function validSave(x: unknown): x is GameState {
  try {
    if (!record(x)) return false;
    const s = x as unknown as GameState,
      p = s.player;
    if (
      s.version !== 3 ||
      !record(p) ||
      !STARTER_DECKS[p.code] ||
      !identifier(s.id) ||
      !(s.error === null || typeof s.error === "string")
    )
      return false;
    if (
      !Array.isArray(s.companions) ||
      s.companions.length > 2 ||
      !Array.isArray(s.partyOrder)
    )
      return false;
    if (s.carry !== undefined || s.upgrades !== undefined) {
      const sameParty = (entries: object) =>
        Object.keys(entries).length === s.partyOrder.length &&
        s.partyOrder.every((code) => Object.hasOwn(entries, code));
      const validResearch = (notes: string[]) =>
        Array.isArray(notes) &&
        notes.length <= 10 &&
        researchNotes(notes).length === notes.length;
      if (
        s.carry !== undefined &&
        (!record(s.carry) ||
          !sameParty(s.carry) ||
          !Object.values(s.carry).every(
            (c) => c && integer(c.xp) && validResearch(c.notes),
          ))
      )
        return false;
      if (s.upgrades !== undefined) {
        if (
          s.status !== "resolution" ||
          !record(s.upgrades) ||
          !sameParty(s.upgrades)
        )
          return false;
        for (const [code, entry] of Object.entries(s.upgrades)) {
          if (
            !entry ||
            !Array.isArray(entry.deck) ||
            entry.deck.length > 160 ||
            !validCampaignDeck(code, entry.deck) ||
            entry.lastGame !== s.id ||
            !integer(entry.xp) ||
            (entry.notes !== undefined && !validResearch(entry.notes)) ||
            (entry.swapsUsed !== undefined &&
              (!entry.deck.includes("02110") ||
                !integer(entry.swapsUsed, 0, 4))) ||
            (entry.exiled !== undefined &&
              (!Array.isArray(entry.exiled) ||
                entry.exiled.length > EXILE_CODES.length * 2 ||
                entry.exiled.some((c) => !EXILE_CODES.includes(c)))) ||
            (entry.dejaVu !== undefined &&
              (!Array.isArray(entry.dejaVu) ||
                entry.dejaVu.length >
                  entry.deck.filter((c) => c === "60531").length ||
                entry.dejaVu.some((n) => !integer(n, 0, 3))))
          )
            return false;
        }
      }
    }
    if (s.rewind !== undefined) {
      const w = s.rewind;
      if (
        !record(w) ||
        !w.before ||
        w.before.rewind !== undefined ||
        w.before.id !== s.id ||
        w.before.scenarioId !== s.scenarioId ||
        w.before.player?.code !== w.actor ||
        !s.partyOrder.includes(w.actor) ||
        w.before.partyOrder.join() !== s.partyOrder.join() ||
        w.before.status !== "playing" ||
        w.before.phase !== "investigation" ||
        (w.offered !== undefined && typeof w.offered !== "boolean") ||
        !validSave(w.before)
      )
        return false;
    }
    const party = [p, ...s.companions];
    const scenario = scenarioFor(s);
    if (s.scenarioId !== undefined && scenario.code !== s.scenarioId)
      return false;
    const districts = scenario.code === "12133";
    const masks = scenario.code === MASK.scenario;
    const forest = scenario.code === DEV.scenario;
    if (
      forest &&
      (s.locations.filter((l) => WOODS.includes(l.code)).length !== 4 ||
        !s.locations.some(
          (l) => l.code === DEV.start && l.active && l.revealed,
        ) ||
        !s.locations.some(
          (l) =>
            l.code === DEV.site && l.active === (s.act > 1 || s.agenda === 4),
        ) ||
        !integer(s.flags.game_ritualProgress ?? 0, 0, s.partyOrder.length * 2))
    )
      return false;
    const locationCount = forest
      ? 6
      : districts
        ? 9
        : masks
          ? s.campaign.houseBurned
            ? 8
            : 9
          : scenario.locations.length;
    if (masks) {
      if (
        !Array.isArray(s.cultistDeck) ||
        new Set(s.cultistDeck).size !== s.cultistDeck.length ||
        !s.cultistDeck.every(
          (c) =>
            MASKS_CULTISTS.includes(c) &&
            !s.victory.includes(c) &&
            !s.enemies.some((en) => en.code === c),
        ) ||
        s.locations.some((l) => l.code === MASK.house) ===
          !!s.campaign.houseBurned ||
        new Set(s.locations.map((l) => card(l.code).name)).size !==
          locationCount
      )
        return false;
    } else if (s.cultistDeck !== undefined) return false;
    if (districts) {
      if (
        !record(s.underLocations) ||
        !Array.isArray(s.underAct) ||
        !Object.keys(s.underLocations).every((code) =>
          s.locations.some((l) => l.code === code),
        ) ||
        !Object.values(s.underLocations).every(
          (c) => c === "12138" || SUSPECTS.includes(c),
        ) ||
        !s.underAct.every((c) => SUSPECTS.includes(c)) ||
        new Set(s.locations.map((l) => card(l.code).name)).size !==
          locationCount
      )
        return false;
      const hidden = [...Object.values(s.underLocations), ...s.underAct];
      if (new Set(hidden).size !== hidden.length) return false;
    } else if (s.underLocations !== undefined || s.underAct !== undefined)
      return false;
    if (
      s.introduction !== undefined &&
      (!["campaign", "scenario", "complete"].includes(s.introduction) ||
        (s.introduction !== "complete" &&
          (s.status !== "mulligan" ||
            party.some((p) => p.mulliganDone) ||
            s.event ||
            s.test ||
            s.decision ||
            s.window ||
            s.queue.length)))
    )
      return false;
    if (
      s.discoveries !== undefined &&
      (!record(s.discoveries) ||
        !codes(s.discoveries.cards) ||
        !codes(s.discoveries.storyBacks) ||
        s.discoveries.cards.length > NATIVE_SCRIPT_CODES.length ||
        s.discoveries.storyBacks.length > NATIVE_SCRIPT_CODES.length ||
        !s.discoveries.storyBacks.every((c) =>
          ["act", "agenda"].includes(card(c).type_code),
        ))
    )
      return false;
    if (
      s.resolutionDepth !== undefined &&
      (!integer(s.resolutionDepth, 0, 100) ||
        s.queue.filter((e) => e.kind === "endResolution").length !==
          s.resolutionDepth)
    )
      return false;
    if (
      s.quick !== undefined &&
      (!Array.isArray(s.quick) ||
        s.quick.length > 20 ||
        !s.quick.every(
          (q) =>
            s.partyOrder.includes(q.actor) &&
            s.partyOrder.includes(q.turn) &&
            phases.includes(q.phase) &&
            effects(q.queue) &&
            integer(q.depth, 0, 100) &&
            q.queue.filter((e) => e.kind === "endResolution").length ===
              q.depth &&
            integer(q.actions) &&
            integer(q.taken) &&
            integer(q.spent) &&
            [q.started, q.ended, q.used].every((b) => typeof b === "boolean"),
        ))
    )
      return false;
    if (s.window !== undefined) {
      const w = s.window;
      if (
        !record(w) ||
        !["phase", "turn", "beforeCommit", "beforeToken"].includes(w.timing) ||
        typeof w.title !== "string" ||
        !s.partyOrder.includes(w.actor) ||
        s.test ||
        s.decision
      )
        return false;
      if (["beforeCommit", "beforeToken"].includes(w.timing) !== !!w.test)
        return false;
      if (w.test && w.test.stage !== "commit") return false;
      if (w.test && !validSave({ ...s, window: undefined, test: w.test }))
        return false;
    }
    if (
      (s.testInProgress !== undefined &&
        typeof s.testInProgress !== "boolean") ||
      (s.queuedTests !== undefined &&
        (!Array.isArray(s.queuedTests) ||
          s.queuedTests.length > 100 ||
          !s.queuedTests.every(
            (q) =>
              record(q) &&
              s.partyOrder.includes(q.actor) &&
              record(q.test) &&
              ["willpower", "intellect", "combat", "agility"].includes(
                q.test.skill,
              ) &&
              [q.test.difficulty, q.test.base, q.test.bonus].every((n) =>
                integer(n),
              ) &&
              typeof q.test.title === "string" &&
              typeof q.test.kind === "string" &&
              q.test.stage === "commit" &&
              Array.isArray(q.test.committed) &&
              q.test.committed.length === 0 &&
              Array.isArray(q.test.tokens) &&
              q.test.tokens.length === 0 &&
              Number.isFinite(q.test.modifier),
          )))
    )
      return false;
    if (
      (s.peril !== undefined && !s.partyOrder.includes(s.peril)) ||
      (s.limbo !== undefined &&
        (!instances(s.limbo) ||
          !s.limbo.every((c) => s.partyOrder.includes(c.owner)) ||
          !s.limbo.every(
            (c) =>
              c.played === undefined ||
              (c.played === true && card(c.code).type_code === "event"),
          ) ||
          !s.limbo.every(
            (c) =>
              c.bottomOf === undefined ||
              (c.locked === true &&
                c.bottomOf !== c.owner &&
                s.partyOrder.includes(c.bottomOf) &&
                card(c.code)?.type_code === "skill"),
          ) ||
          new Set(s.limbo.map((c) => c.id)).size !== s.limbo.length ||
          s.limbo.some((c) =>
            party.some((p) =>
              [...p.hand, ...p.deck, ...p.discard, ...p.assets].some(
                (x) => x.id === c.id,
              ),
            ),
          )))
    )
      return false;
    if (
      !integer(s.eventSerial, 0, 1000000) ||
      !Array.isArray(s.eventHistory) ||
      s.eventHistory.length > 500 ||
      !s.eventHistory.every(
        (e) => validEvent(e, s.partyOrder) && e.id <= s.eventSerial,
      ) ||
      new Set(s.eventHistory.map((e) => e.id)).size !== s.eventHistory.length ||
      !(
        s.event === null ||
        (validEvent(s.event, s.partyOrder) &&
          s.event.id === s.eventSerial &&
          s.eventHistory.some((e) => e.id === s.event!.id))
      )
    )
      return false;
    if (
      party.length < 1 ||
      party.length > 3 ||
      new Set(party.map((p) => p.code)).size !== party.length ||
      s.partyOrder.length !== party.length ||
      new Set(s.partyOrder).size !== party.length ||
      !s.partyOrder.every((c) => party.some((p) => p.code === c)) ||
      !s.partyOrder.includes(s.leadInvestigator) ||
      !s.partyOrder.includes(s.turnInvestigator)
    )
      return false;
    for (const member of party) {
      if (
        !record(member) ||
        !STARTER_DECKS[member.code] ||
        (member.deckList !== undefined &&
          !validCampaignDeck(member.code, member.deckList)) ||
        (member.exiled !== undefined &&
          (!instances(member.exiled) ||
            !member.exiled.every((c) => EXILE_CODES.includes(c.code)))) ||
        (member.removed !== undefined && !instances(member.removed)) ||
        (member.planned !== undefined &&
          (!instances(member.planned) ||
            member.planned.length > 3 ||
            member.planned.some((c) => !validPlanCard(c.code)) ||
            new Set(member.planned.map((c) => card(c.code).name)).size !==
              member.planned.length)) ||
        (member.beneath !== undefined &&
          (member.code !== "03003" ||
            !instances(member.beneath) ||
            member.beneath.length > 5 ||
            member.beneath.some(
              (c) => card(c.code).type_code !== "event" || c.code === "03012",
            ))) ||
        (member.role !== undefined &&
          (member.code !== "03006" ||
            ![
              "guardian",
              "seeker",
              "rogue",
              "mystic",
              "survivor",
              "neutral",
            ].includes(member.role))) ||
        !["active", "defeated", "resigned"].includes(member.status) ||
        !flags(member.flags) ||
        (member.doom !== undefined && !integer(member.doom)) ||
        ![
          member.resources,
          member.clues,
          member.damage,
          member.horror,
          member.actionsTaken,
          member.xp,
          member.physicalTrauma,
          member.mentalTrauma,
        ].every((n) => integer(n)) ||
        !actionCount(member.actions) ||
        ![member.turnStarted, member.turnEnded, member.mulliganDone].every(
          (b) => typeof b === "boolean",
        )
      )
        return false;
      if (
        !s.locations.some((l) => l.code === member.location) ||
        ![member.hand, member.deck, member.discard, member.assets].every(
          instances,
        ) ||
        !codes(member.threats) ||
        (member.chords !== undefined &&
          (!Array.isArray(member.chords) ||
            !member.chords.every((n) => integer(n, 1)))) ||
        (member.chords?.length || 0) !==
          member.threats.filter((c) => c === P.chords).length
      )
        return false;
      if (
        !member.assets.every(
          (a) =>
            integer(a.uses) &&
            integer(a.damage) &&
            integer(a.horror) &&
            typeof a.exhausted === "boolean" &&
            (a.doom === undefined || integer(a.doom)) &&
            (a.mirrored === undefined || typeof a.mirrored === "boolean") &&
            (a.borrowedFrom === undefined ||
              (s.partyOrder.includes(a.borrowedFrom) &&
                card(a.code)?.traits?.includes("Ally"))) &&
            (a.temporaryAlly === undefined ||
              (typeof a.temporaryAlly === "boolean" &&
                card(a.code)?.traits?.includes("Ally"))) &&
            (a.chosenSkills === undefined ||
              (a.code === "02310" &&
                Array.isArray(a.chosenSkills) &&
                a.chosenSkills.length === 2 &&
                new Set(a.chosenSkills).size === 2 &&
                a.chosenSkills.every((k) =>
                  ["combat", "intellect", "agility", "willpower"].includes(k),
                ))) &&
            (a.sealed === undefined ||
              (typeof a.sealed === "string" && a.sealed.length <= 20)) &&
            // An attachment names the asset or enemy it is attached to.
            (a.attachedTo === undefined || identifier(a.attachedTo)),
        )
      )
        return false;
      // Collector is never shuffled or played from hand. A portable save
      // carries its permission in the legal deck list, not local history.
      const collector = member.deckList?.includes(COLLECTOR);
      if (
        member.assets.filter((a) => a.code === COLLECTOR).length !==
          (collector && member.status === "active" ? 1 : 0) ||
        [...member.hand, ...member.deck, ...member.discard].some(
          (c) => c.code === COLLECTOR,
        )
      )
        return false;
      if (
        member.status === "active" &&
        !s.locations?.some((l) => l.code === member.location && l.active)
      )
        return false;
    }
    if (
      !["mulligan", "playing", "resolution"].includes(s.status) ||
      !["investigation", "enemy", "upkeep", "mythos", "roundEnd"].includes(
        s.phase,
      ) ||
      !["easy", "standard", "hard", "expert"].includes(s.difficulty)
    )
      return false;
    if (
      !integer(s.round, 1, 999) ||
      !integer(s.seed, 1, 4294967295) ||
      !validDailyDate(s.dailyDate) ||
      !integer(s.nextId, 1) ||
      !integer(s.act, 1, scenario.acts.length) ||
      !integer(
        s.agenda,
        1,
        scenario.agendas.length + Number(s.status === "resolution"),
      ) ||
      !integer(s.doom) ||
      (s.lights !== undefined &&
        (!record(s.lights) ||
          (s.lights.act !== undefined && s.lights.act !== s.act) ||
          (s.lights.agenda !== undefined && s.lights.agenda !== s.agenda))) ||
      !actionCount(p.actions) ||
      !integer(p.actionsTaken)
    )
      return false;
    if (
      ![p.resources, p.clues, p.damage, p.horror].every((n) => integer(n)) ||
      !scenario.locations.includes(
        atSpace(s)
          ? dimensionPrinting(p.location)
          : atPallid(s)
            ? catacombPrinting(p.location)
            : p.location,
      )
    )
      return false;
    if (
      ![p.hand, p.deck, p.discard, p.assets, s.enemies].every(instances) ||
      !codes(p.threats) ||
      !codes(s.encounterDeck) ||
      !codes(s.encounterDiscard) ||
      !codes(s.victory)
    )
      return false;
    if (
      !p.assets.every(
        (a) =>
          integer(a.uses) &&
          integer(a.damage) &&
          integer(a.horror) &&
          typeof a.exhausted === "boolean" &&
          (a.doom === undefined || integer(a.doom)) &&
          (a.mirrored === undefined || typeof a.mirrored === "boolean") &&
          (a.sealed === undefined ||
            (typeof a.sealed === "string" && a.sealed.length <= 20)) &&
          (a.attachedTo === undefined || identifier(a.attachedTo)),
      )
    )
      return false;
    if (
      !s.enemies.every(
        (e) =>
          integer(e.damage) &&
          card(e.code).type_code === "enemy" &&
          (e.code === "03332"
            ? s.scenarioId === "03316" &&
              e.location === "03324" &&
              !e.engaged &&
              !e.engagedWith
            : s.locations.some((l) => l.code === e.location)) &&
          typeof e.exhausted === "boolean" &&
          typeof e.engaged === "boolean" &&
          (e.aloof === undefined || typeof e.aloof === "boolean") &&
          (e.hidingSpot === undefined ||
            (e.hidingSpot === true && e.aloof === true)) &&
          (e.alteredBeasts === undefined ||
            (integer(e.alteredBeasts, 1, 2) &&
              card(e.code).traits?.includes("Abomination"))) &&
          (e.blanked === undefined ||
            (typeof e.blanked === "boolean" &&
              (!e.blanked || !card(e.code).traits?.includes("Elite")))) &&
          (e.doom === undefined || integer(e.doom)) &&
          (e.towering === undefined ||
            (e.code === "02255" && integer(e.towering, 1, 4))) &&
          (e.clues === undefined ||
            (scenario.campaign === "The Path to Carcosa" &&
              card(e.code).traits?.includes("Cultist") &&
              integer(e.clues)) ||
            (s.scenarioId === "03200" &&
              e.code === "03221b" &&
              integer(e.clues, 0, 3 * s.partyOrder.length)) ||
            (s.scenarioId === "02236" &&
              card(e.code).traits?.includes("Abomination") &&
              integer(e.clues)) ||
            (["12179", "12179b"].includes(e.code) &&
              integer(e.clues) &&
              e.clues <= 5)) &&
          (e.code !== "12099" ||
            (!!e.owner &&
              (e.aloof === true || e.blanked === true) &&
              (e.doom || 0) <= 1)) &&
          (!e.engagedWith || s.partyOrder.includes(e.engagedWith)) &&
          (!e.owner || s.partyOrder.includes(e.owner)),
      )
    )
      return false;
    if (
      !Array.isArray(s.locations) ||
      // Chapter-only board state also selects rule and resolution handlers.
      // Keep campaign records across chapters, never an old board.
      (s.museum !== undefined && s.scenarioId !== "02118") ||
      (s.altar !== undefined && s.scenarioId !== "02195") ||
      (s.unseen !== undefined && s.scenarioId !== "02236") ||
      (s.king !== undefined && s.scenarioId !== "03061") ||
      (s.echoes !== undefined && s.scenarioId !== "03120") ||
      (s.dim !== undefined && s.scenarioId !== "03316") ||
      (s.rise !== undefined && s.scenarioId !== "03274") ||
      (s.oath !== undefined && s.scenarioId !== "03159") ||
      (s.catacombs !== undefined && !atPallid(s)) ||
      (scenario.validBoard
        ? !scenario.validBoard(s)
        : s.locations.length !== locationCount) ||
      new Set(s.locations.map((l) => l.code)).size !== s.locations.length ||
      !s.locations.every(
        (l) =>
          scenario.locations.includes(
            atSpace(s)
              ? dimensionPrinting(l.code)
              : atPallid(s)
                ? catacombPrinting(l.code)
                : l.code,
          ) &&
          (l.pit === undefined ||
            (atPallid(s) && l.active && l.pit === true)) &&
          (l.horror === undefined ||
            (s.scenarioId === "03043" && integer(l.horror, 1, 2))) &&
          (l.abbeyShroud === undefined ||
            (s.scenarioId === "03274" &&
              l.code === "03291" &&
              [0, 2].includes(l.abbeyShroud))) &&
          (l.ooze === undefined || integer(l.ooze, 1, 2)) &&
          (l.torments === undefined || integer(l.torments, 1, 2)) &&
          (l.spires === undefined || integer(l.spires, 1, 2)) &&
          (l.doom === undefined ||
            atSpace(s) ||
            (l.revealed &&
              integer(l.doom, 1) &&
              ((s.scenarioId === "02195" && l.code === "02205") ||
                (s.scenarioId === "03061" && l.code === "03075"))) ||
            (!!l.spires && integer(l.doom)) ||
            (s.scenarioId === "02274" &&
              l.code === "02287" &&
              Number.isSafeInteger(l.doom) &&
              l.doom >= 0)) &&
          card(l.code)?.type_code === "location" &&
          integer(l.clues) &&
          integer(l.reduction) &&
          (l.arcaneInsight === undefined || integer(l.arcaneInsight)) &&
          (l.rossDiscount === undefined || integer(l.rossDiscount)) &&
          (l.arcaneLock === undefined || typeof l.arcaneLock === "boolean") &&
          (l.fog === undefined || typeof l.fog === "boolean") &&
          (l.lockedDoor === undefined || typeof l.lockedDoor === "boolean") &&
          (l.sordid === undefined || integer(l.sordid, 1, 2)) &&
          (l.barriers === undefined || integer(l.barriers, 1, 2)) &&
          (l.flashFloods === undefined ||
            (integer(l.flashFloods) && l.flashFloods <= 2)) &&
          typeof l.active === "boolean" &&
          typeof l.revealed === "boolean" &&
          typeof l.fire === "boolean" &&
          (l.attached === undefined ||
            (Array.isArray(l.attached) &&
              l.attached.every(
                (a) =>
                  identifier(a.id) &&
                  typeof a.code === "string" &&
                  nativeCardCodes.has(a.code) &&
                  s.partyOrder.includes(a.owner) &&
                  typeof a.exhausted === "boolean",
              ))) &&
          // Extra copies of Fire! exist only on a location that is burning.
          (l.extraFire === undefined || (integer(l.extraFire, 1, 4) && l.fire)),
      )
    )
      return false;
    if (
      (p.status === "active" &&
        !s.locations.some((l) => l.code === p.location && l.active)) ||
      !integer(s.fireSetAside, 0, 5) ||
      !flags(s.flags) ||
      !effects(s.queue)
    )
      return false;
    if (
      !Array.isArray(s.bag) ||
      s.bag.length < 1 ||
      s.bag.length > 44 ||
      !s.bag.every(token)
    )
      return false;
    if (
      !Array.isArray(s.log) ||
      !s.log.every(
        (l) =>
          integer(l.id) &&
          integer(l.round, 1) &&
          typeof l.text === "string" &&
          ["neutral", "good", "bad", "story"].includes(l.tone),
      )
    )
      return false;
    if (
      !record(s.campaign) ||
      (s.campaign.dunwich !== undefined &&
        (!record(s.campaign.dunwich) ||
          scenario.campaign !== "The Dunwich Legacy" ||
          !Object.values(s.campaign.dunwich).every(
            (v) =>
              typeof v === "string" ||
              typeof v === "boolean" ||
              (typeof v === "number" && Number.isSafeInteger(v)) ||
              (Array.isArray(v) && v.every((c) => typeof c === "string")),
          ))) ||
      (s.campaign.carcosa !== undefined &&
        (!record(s.campaign.carcosa) ||
          scenario.campaign !== "The Path to Carcosa" ||
          !["conviction", "doubt", "stranger"].every((k) =>
            integer(s.campaign.carcosa?.[k], 0, 9999),
          ) ||
          !Object.values(s.campaign.carcosa).every(
            (v) =>
              typeof v === "boolean" ||
              typeof v === "string" ||
              (typeof v === "number" && Number.isSafeInteger(v)) ||
              (Array.isArray(v) && v.every((c) => typeof c === "string")),
          ))) ||
      (scenario.campaign === "The Path to Carcosa" && !s.campaign.carcosa) ||
      (s.campaign.storyCards !== undefined &&
        (!record(s.campaign.storyCards) ||
          !["The Dunwich Legacy", "The Path to Carcosa"].includes(
            scenario.campaign,
          ) ||
          !Object.entries(s.campaign.storyCards).every(
            ([id, codes]) =>
              s.partyOrder.includes(id) &&
              Array.isArray(codes) &&
              new Set(codes).size === codes.length &&
              codes.every(
                (c) =>
                  typeof c === "string" &&
                  c.startsWith(scenario.code.slice(0, 2)) &&
                  !!card(c)?.encounter_code &&
                  (card(c).type_code === "asset" ||
                    card(c).subtype_code === "weakness") &&
                  nativeCardCodes.has(c),
              ),
          ))) ||
      !(s.campaign.result === null || typeof s.campaign.result === "string") ||
      (s.campaign.armitageBearer !== undefined &&
        !s.partyOrder.includes(s.campaign.armitageBearer)) ||
      (s.campaign.litaBearer !== undefined &&
        !s.partyOrder.includes(s.campaign.litaBearer)) ||
      (s.campaign.marked !== undefined &&
        (!Array.isArray(s.campaign.marked) ||
          !s.campaign.marked.every((c) => s.partyOrder.includes(c)) ||
          new Set(s.campaign.marked).size !== s.campaign.marked.length)) ||
      (s.campaign.killed !== undefined &&
        (!Array.isArray(s.campaign.killed) ||
          !s.campaign.killed.every(
            (c) =>
              typeof c === "string" &&
              !!STARTER_DECKS[c] &&
              (s.partyOrder.includes(c) ||
                s.campaign.notes?.some(
                  (n) => n === card(c).name + " was killed by Charon’s Obol.",
                ) ||
                ["The Dunwich Legacy", "The Path to Carcosa"].includes(
                  scenario.campaign,
                )),
          ) ||
          new Set(s.campaign.killed).size !== s.campaign.killed.length)) ||
      ![
        s.campaign.campusSaved,
        s.campaign.pursuerDefeated,
        s.campaign.servantDefeated,
        s.campaign.stirredUpTrouble,
        s.campaign.houseBurned,
        s.campaign.ghoulPriestAlive,
        s.campaign.pastMidnight,
      ].every((flag) => flag === undefined || typeof flag === "boolean") ||
      ![s.campaign.cultistsCaught, s.campaign.cultistsEscaped].every(
        (list) =>
          list === undefined ||
          (Array.isArray(list) &&
            list.every((code) => MASKS_UNIQUE.includes(code)) &&
            new Set(list).size === list.length),
      ) ||
      s.campaign.cultistsCaught?.some((code) =>
        s.campaign.cultistsEscaped?.includes(code),
      ) ||
      (s.campaign.leads !== undefined &&
        (!Array.isArray(s.campaign.leads) ||
          !s.campaign.leads.every((c) => SUSPECTS.includes(c)))) ||
      !Array.isArray(s.campaign.notes) ||
      !s.campaign.notes.every((n) => typeof n === "string") ||
      ![
        s.campaign.xp,
        s.campaign.physicalTrauma,
        s.campaign.mentalTrauma,
      ].every((n) => integer(n))
    )
      return false;
    // Set-aside rewards are physical cards. A singleton like the stranger
    // can only have one bearer, while each lost train passenger may receive
    // a separate copy of Across Space and Time.
    if (s.campaign.storyCards) {
      const assigned = Object.values(s.campaign.storyCards).flat();
      if (
        assigned.some(
          (c) =>
            assigned.filter((code) => code === c).length > card(c).quantity,
        )
      )
        return false;
    }
    if (
      s.decision !== null &&
      (!record(s.decision) ||
        typeof s.decision.title !== "string" ||
        typeof s.decision.description !== "string" ||
        !Array.isArray(s.decision.choices) ||
        !s.decision.choices.length ||
        !s.decision.choices.every(
          (c) =>
            typeof c.id === "string" &&
            typeof c.label === "string" &&
            (c.detail === undefined || typeof c.detail === "string") &&
            effects(c.effects),
        ))
    )
      return false;
    if (
      s.test !== null &&
      (!record(s.test) ||
        !["commit", "revealed"].includes(s.test.stage) ||
        !["willpower", "intellect", "combat", "agility"].includes(
          s.test.skill,
        ) ||
        typeof s.test.title !== "string" ||
        typeof s.test.kind !== "string" ||
        (s.test.commitClosed !== undefined &&
          typeof s.test.commitClosed !== "boolean") ||
        ![s.test.difficulty, s.test.base, s.test.bonus].every((n) =>
          integer(n),
        ) ||
        !Array.isArray(s.test.committed) ||
        !s.test.committed.every(
          (id) =>
            party.some((p) => p.hand.some((c) => c.id === id)) ||
            s.limbo?.some((c) => c.id === id),
        ) ||
        (s.test.addedSkill !== undefined &&
          !["willpower", "intellect", "combat", "agility"].includes(
            s.test.addedSkill,
          )) ||
        !Array.isArray(s.test.tokens) ||
        !s.test.tokens.every(token) ||
        !Number.isFinite(s.test.modifier))
    )
      return false;
    const physicalCards = [
      ...party.flatMap((p) => [
        ...p.hand,
        ...p.deck,
        ...p.discard,
        ...p.assets,
        ...(p.exiled || []),
        ...(p.removed || []),
        ...(p.beneath || []),
        ...(p.planned || []),
      ]),
      ...s.enemies,
      ...(s.limbo || []),
      ...s.locations.flatMap((l) => l.attached || []),
    ];
    return (
      new Set(physicalCards.map((c) => c.id)).size === physicalCards.length
    );
  } catch {
    return false;
  }
}
/** A separate save owns every checkpoint that can replace the active game.
 * Piece IDs and the game seed stay unchanged. */
export function copyInvestigation(game: GameState): GameState {
  const copy = structuredClone(game);
  copy.id = crypto.randomUUID();
  if (copy.rewind) copy.rewind.before.id = copy.id;
  for (const entry of Object.values(copy.upgrades ?? {}))
    entry.lastGame = copy.id;
  return copy;
}

export function decodeSave(value: unknown): GameState | null {
  try {
    const x = structuredClone(value);
    if (record(x) && x.version === 1 && record(x.player)) {
      const p = x.player;
      const campaign = record(x.campaign) ? x.campaign : {};
      Object.assign(p, {
        actions: x.actions,
        actionsTaken: x.actionsTaken,
        turnEnded: x.status === "resolution",
        turnStarted: Number(x.actionsTaken) > 0,
        mulliganDone: x.status !== "mulligan",
        status:
          x.status === "resolution" && campaign.result === "defeat"
            ? "defeated"
            : x.status === "resolution" && campaign.result === "resigned"
              ? "resigned"
              : "active",
        flags: { ...(record(x.flags) ? x.flags : {}) },
        xp: campaign.xp ?? 0,
        physicalTrauma: campaign.physicalTrauma ?? 0,
        mentalTrauma: campaign.mentalTrauma ?? 0,
      });
      Object.assign(x, {
        version: 2,
        companions: [],
        partyOrder: [p.code],
        leadInvestigator: p.code,
        turnInvestigator: p.code,
      });
      delete x.actions;
      delete x.actionsTaken;
      if (Array.isArray(x.enemies))
        x.enemies.forEach((e) => {
          if (record(e) && e.engaged) e.engagedWith = p.code;
        });
    }
    if (record(x) && x.version === 2) {
      x.version = 3;
      x.event = null;
      x.eventHistory = [];
      x.eventSerial = 0;
    }
    if (!validSave(x)) return null;
    // Older saves kept committed cards in hand and had no persistent test scope.
    const pending = [
      x.test,
      x.window?.test,
      ...x.queue
        .filter((e) => e.kind === "resumeWindow")
        .map((e) => (e.data?.window as { test?: unknown })?.test),
      ...x.queue
        .filter((e) => e.kind === "resumeTest")
        .map((e) => e.data?.test),
    ].filter((t) => record(t) && Array.isArray(t.committed)) as {
      committed: string[];
    }[];
    for (const t of pending)
      for (const id of t.committed) {
        const owner = [x.player, ...x.companions].find((p) =>
          p.hand.some((c) => c.id === id),
        );
        if (!owner) continue;
        const index = owner.hand.findIndex((c) => c.id === id);
        const [c] = owner.hand.splice(index, 1);
        (x.limbo ||= []).push({ ...c, owner: owner.code });
      }
    if (
      x.testInProgress === undefined &&
      (pending.length > 0 || x.queue.some((e) => e.kind === "endTest"))
    )
      x.testInProgress = true;
    // Older saves could retain the test marker when Called by the Mists
    // defeated the last queued performer. Only repair a fully idle table.
    if (
      x.testInProgress &&
      x.status === "playing" &&
      !x.test &&
      !x.window &&
      !x.event &&
      !x.decision &&
      !x.queue.length &&
      !x.queuedTests?.length &&
      !x.limbo?.length
    )
      x.testInProgress = false;
    // Pre-window v3 saves have no enclosing resolution marker. Restore that
    // boundary around an already drawn encounter/event, so an empty deck is
    // not shuffled before its pending revelation or test completes.
    if (x.resolutionDepth === undefined) {
      let after = -1;
      x.queue.forEach((e, i) => {
        if (["revelation", "endEncounter", "finishLimbo"].includes(e.kind))
          after = i + 1;
      });
      if (after >= 0) {
        x.resolutionDepth = 1;
        x.queue.splice(after, 0, { kind: "endResolution", actor: "scenario" });
      }
    }
    recordDiscoveries(x);
    return x;
  } catch {
    return null;
  }
}
function validSummary(x: unknown): x is SaveSummary {
  return (
    record(x) &&
    validDailyDate(x.dailyDate) &&
    identifier(x.id) &&
    typeof x.updatedAt === "string" &&
    Number.isFinite(Date.parse(x.updatedAt)) &&
    integer(x.round, 1, 999) &&
    integer(x.act, 1, 4) &&
    Array.isArray(x.party) &&
    x.party.length >= 1 &&
    x.party.length <= 3 &&
    new Set(x.party).size === x.party.length &&
    x.party.every((c) => typeof c === "string" && !!STARTER_DECKS[c]) &&
    ["easy", "standard", "hard", "expert"].includes(String(x.difficulty)) &&
    ["mulligan", "playing", "resolution"].includes(String(x.status)) &&
    (x.result === null || typeof x.result === "string")
  );
}
function readIndex(): { active: string | null; slots: SaveSummary[] } {
  const slots: SaveSummary[] = [];
  let active: unknown = null;
  try {
    const x: unknown = JSON.parse(localStorage.getItem(INDEX_KEY) || "null");
    if (record(x) && Array.isArray(x.slots)) {
      active = x.active;
      for (const v of x.slots) {
        if (!record(v) || !identifier(v.id) || slots.some((s) => s.id === v.id))
          continue;
        if (validSummary(v)) slots.push(v);
        else {
          // The summary is only an index. Recover a damaged entry from its
          // actual investigation instead of letting it crash the saves panel.
          const saved = loadSave(v.id);
          if (saved)
            slots.push({
              ...summarize(saved),
              updatedAt:
                typeof v.updatedAt === "string" &&
                Number.isFinite(Date.parse(v.updatedAt))
                  ? v.updatedAt
                  : new Date(0).toISOString(),
            });
        }
      }
    }
  } catch {
    /* A damaged index must not hide healthy investigation payloads. */
  }
  // A valid index can still be stale after another tab publishes a payload,
  // or after an interrupted save. Always include healthy orphaned payloads.
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(SLOT_PREFIX)) continue;
      const id = key.slice(SLOT_PREFIX.length);
      if (!identifier(id) || slots.some((slot) => slot.id === id)) continue;
      // loadSave also checks that the payload belongs to this exact slot.
      const saved = loadSave(id);
      if (saved)
        slots.push({
          ...summarize(saved),
          updatedAt: new Date(0).toISOString(),
        });
    }
  } catch {
    /* Storage can be unavailable; retain any investigations already recovered. */
  }
  // Payloads have no timestamp or active marker. Keep them available to open
  // without inventing recency or writing anything during recovery.
  return {
    active: slots.some((slot) => slot.id === active)
      ? (active as string)
      : null,
    slots,
  };
}
function writeIndex(index: { active: string | null; slots: SaveSummary[] }) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(index));
}
export function summarize(s: GameState): SaveSummary {
  return {
    scenarioId: s.scenarioId,
    ...(s.dailyDate && { dailyDate: s.dailyDate }),
    id: s.id,
    updatedAt: new Date().toISOString(),
    round: s.round,
    act: s.act,
    party: [...s.partyOrder],
    difficulty: s.difficulty,
    status: s.status,
    result: s.campaign.result,
  };
}
export function listSaves(): SaveSummary[] {
  return [...readIndex().slots].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}
export function activeSaveId(): string | null {
  return readIndex().active;
}
/** Read raw bytes even when they cannot be decoded: corruption is a change. */
export function saveStorageRevision(id: string): string | null {
  return localStorage.getItem(slotKey(id));
}
export function isSaveStorageKey(key: string | null): boolean {
  return (
    key === null ||
    key === SAVE_KEY ||
    key === INDEX_KEY ||
    key === RECORD_KEY ||
    key.startsWith(SLOT_PREFIX)
  );
}
export function loadSaveSnapshot(id: string): SaveSnapshot | null {
  try {
    const revision = saveStorageRevision(id);
    const game = decodeSave(JSON.parse(revision || "null"));
    return game?.id === id && revision !== null ? { game, revision } : null;
  } catch {
    return null;
  }
}
export function loadSave(id: string): GameState | null {
  return loadSaveSnapshot(id)?.game ?? null;
}
/** Loading never writes: legacy migration happens during a guarded save. */
export function readSaveSnapshot(): SaveSnapshot | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const legacy = raw ? decodeSave(JSON.parse(raw)) : null;
    if (legacy) {
      // Legacy payloads have no reliable date. A valid slot must never be
      // replaced merely because an older browser build left this key behind.
      const current = loadSaveSnapshot(legacy.id);
      if (current) {
        const active = readIndex().active;
        return (active ? loadSaveSnapshot(active) : null) ?? current;
      }
      return {
        game: legacy,
        // The legacy game did not come from the modern slot. A corrupt or
        // unsupported payload there must conflict, never authorize overwrite.
        revision: null,
        legacyRevision: raw!,
      };
    }
  } catch {
    // A broken legacy save must not prevent reading a healthy active slot.
  }
  const active = readIndex().active;
  return active ? loadSaveSnapshot(active) : null;
}
export function readSave(): GameState | null {
  return readSaveSnapshot()?.game ?? null;
}
export function setActiveSave(id: string) {
  const index = readIndex();
  if (index.slots.some((v) => v.id === id))
    writeIndex({ ...index, active: id });
}
/** Stores the game in its own slot and makes it the active investigation. */
export function writeSave(s: GameState) {
  const index = readIndex();
  const existing = index.slots.findIndex((v) => v.id === s.id);
  if (existing < 0 && index.slots.length >= MAX_SLOTS) throw new Error("slots");
  const key = slotKey(s.id);
  const previous = localStorage.getItem(key);
  localStorage.setItem(key, JSON.stringify(s));
  const summary = summarize(s);
  const slots =
    existing < 0
      ? [...index.slots, summary]
      : index.slots.map((v, i) => (i === existing ? summary : v));
  try {
    writeIndex({ active: s.id, slots });
  } catch (error) {
    // Publishing a save requires both writes. Restore the previous payload if
    // the index exceeds the browser quota, so a failed import changes neither.
    if (previous === null) localStorage.removeItem(key);
    else localStorage.setItem(key, previous);
    throw error;
  }
}
export function deleteSave(id: string) {
  const previousIndex = localStorage.getItem(INDEX_KEY);
  const previousPayload = localStorage.getItem(slotKey(id));
  let matchingLegacy: string | null = null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw && decodeSave(JSON.parse(raw))?.id === id) matchingLegacy = raw;
  } catch {
    // Unreadable legacy data is not evidence that it belongs to this case.
  }
  const index = readIndex();
  writeIndex({
    active: index.active === id ? null : index.active,
    slots: index.slots.filter((v) => v.id !== id),
  });
  try {
    localStorage.removeItem(slotKey(id));
    // Explicit deletion includes the same investigation in the old format,
    // otherwise its legacy copy could reactivate on the next page load.
    if (matchingLegacy !== null) localStorage.removeItem(SAVE_KEY);
  } catch (error) {
    // A failed deletion must keep all payloads and their previous index.
    if (previousPayload !== null)
      localStorage.setItem(slotKey(id), previousPayload);
    if (matchingLegacy !== null) localStorage.setItem(SAVE_KEY, matchingLegacy);
    if (previousIndex === null) localStorage.removeItem(INDEX_KEY);
    else localStorage.setItem(INDEX_KEY, previousIndex);
    throw error;
  }
}
export function readRecord(): ResultRecord[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(RECORD_KEY) || "null");
    return Array.isArray(x)
      ? (x.filter(
          (v) =>
            record(v) &&
            identifier(v.id) &&
            typeof v.finishedAt === "string" &&
            Number.isFinite(Date.parse(v.finishedAt)) &&
            Array.isArray(v.party) &&
            v.party.length > 0 &&
            v.party.length <= 3 &&
            v.party.every((c) => typeof c === "string" && !!STARTER_DECKS[c]) &&
            ["easy", "standard", "hard", "expert"].includes(
              String(v.difficulty),
            ) &&
            validDailyDate(v.dailyDate) &&
            typeof v.result === "string" &&
            integer(v.rounds, 1, 999) &&
            integer(v.xp),
        ) as ResultRecord[])
      : [];
  } catch {
    return [];
  }
}
/** Appends a finished investigation once; the game id keeps it idempotent. */
export function recordResult(s: GameState) {
  if (s.status !== "resolution" || !s.campaign.result) return;
  const entries = readRecord();
  if (entries.some((v) => v.id === s.id)) return;
  entries.push({
    scenarioId: s.scenarioId,
    ...(s.dailyDate && { dailyDate: s.dailyDate }),
    id: s.id,
    finishedAt: new Date().toISOString(),
    party: [...s.partyOrder],
    difficulty: s.difficulty,
    result: s.campaign.result,
    rounds: s.round,
    xp: s.campaign.xp,
  });
  localStorage.setItem(RECORD_KEY, JSON.stringify(entries.slice(-200)));
}
export function exportSave(s: GameState) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `arkham-${s.id}-round-${s.round}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Campaign decks kept on this device between replays: each investigator's
 * deck after spending experience, the experience left, and the last game
 * whose experience was added. */
export const CAMPAIGN_DECKS_KEY = "arkham-chronicle:campaign-decks:v1";
export type StoredCampaignDecks = Record<
  string,
  CampaignDecks[string] & { lastGame?: string }
>;
export function readCampaignDecks(): StoredCampaignDecks {
  try {
    const x: unknown = JSON.parse(
      localStorage.getItem(CAMPAIGN_DECKS_KEY) || "{}",
    );
    if (!x || typeof x !== "object") return {};
    const out: StoredCampaignDecks = {};
    for (const [code, v] of Object.entries(x as Record<string, unknown>)) {
      const entry = v as StoredCampaignDecks[string];
      if (
        entry &&
        validCampaignDeck(code, entry.deck) &&
        Number.isInteger(entry.xp) &&
        entry.xp >= 0
      )
        out[code] = {
          deck: entry.deck,
          xp: entry.xp,
          ...(entry.deck.includes("02110") && Number.isInteger(entry.swapsUsed)
            ? { swapsUsed: Math.min(4, Math.max(0, entry.swapsUsed!)) }
            : {}),
          ...(Array.isArray(entry.exiled)
            ? {
                exiled: entry.exiled
                  .filter((c) => EXILE_CODES.includes(c))
                  .slice(0, EXILE_CODES.length * 2),
                dejaVu: Array.isArray(entry.dejaVu)
                  ? entry.dejaVu
                      .filter((n) => Number.isInteger(n) && n >= 0 && n <= 3)
                      .slice(0, entry.deck.filter((c) => c === "60531").length)
                  : [],
              }
            : {}),
          lastGame:
            typeof entry.lastGame === "string" ? entry.lastGame : undefined,
          notes: Array.isArray(entry.notes)
            ? researchNotes(
                entry.notes.filter((n): n is string => typeof n === "string"),
              )
            : [],
        };
    }
    return out;
  } catch {
    return {};
  }
}
export function writeCampaignDecks(decks: StoredCampaignDecks) {
  try {
    localStorage.setItem(CAMPAIGN_DECKS_KEY, JSON.stringify(decks));
    return true;
  } catch {
    return false;
  }
}
