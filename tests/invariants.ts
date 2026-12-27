import {
  enemyHealth,
  massive,
  fireCopies,
  health,
  party,
  sanity,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { agendaDoomLimit } from "../src/game/scenario";
import type { GameState } from "../src/game/types";

// Table invariants for Spreading Flames. Bot play found every defect these
// describe: a copy of Fire! that left the game, a story asset shuffled into a
// player's deck, a canceled treachery that was never discarded. They are
// checked whenever nothing is pending, so cards in transit are never counted.

/** Nothing is waiting: no queued effect, choice, test, window or event. */
export const settled = (s: GameState) =>
  s.status === "playing" &&
  !s.queue.length &&
  !s.decision &&
  !s.test &&
  !s.window &&
  !s.event;

const slot = (code: string) => card(code).slot?.replace(/ x\d+$/, "");
const slotSize = (code: string) =>
  Number(/ x(\d+)$/.exec(card(code).slot || "")?.[1] || 1);

/** Every way the table is currently illegal; empty when it is sound. */
export function tableProblems(s: GameState): string[] {
  const problems: string[] = [];
  const everyone = party(s);
  for (const p of everyone) {
    if (p.resources < 0 || p.clues < 0 || p.actions < 0)
      problems.push(`${p.code} has a negative counter`);
    if (p.damage < 0 || p.horror < 0) problems.push(`${p.code} healed below 0`);
    for (const a of p.assets)
      if (a.uses < 0 || a.damage < 0 || a.horror < 0)
        problems.push(`${card(a.code).name} has a negative counter`);
  }
  if (s.locations.some((l) => l.clues < 0)) problems.push("negative clues");
  if (s.doom < 0 || s.fireSetAside < 0) problems.push("negative doom or fire");
  if (!settled(s)) return problems;
  if (s.limbo?.length) problems.push("cards left in limbo");
  if (s.testInProgress || s.queuedTests?.length || s.peril)
    problems.push("a finished test or peril left its marker");
  if (s.doom >= agendaDoomLimit(s.agenda,s.scenarioId))
    problems.push("the agenda is over its doom threshold");
  for (const p of everyone.filter((p) => p.status === "active")) {
    if (p.damage >= health(s, p) || p.horror >= sanity(s, p))
      problems.push(`${p.code} should have been defeated`);
    // Dr. Armitage is the scenario's card, never the investigator's.
    const own = [
      ...(p.exiled || []).map((c) => c.code),
      ...(p.removed || []).map((c) => c.code),
      ...(p.beneath || []).map(c=>c.code),
      ...[...p.hand, ...p.deck, ...p.discard, ...p.assets].map((c) => c.code),
      ...p.threats.filter((c) => card(c).subtype_code),
      ...s.enemies.filter((e) => e.owner === p.code).map((e) => e.code),
      // Miguel de la Cruz's Traps and Hidden Shelter attached to locations.
      ...s.locations
        .flatMap((l) => l.attached || [])
        .filter((a) => a.owner === p.code)
        .map((a) => a.code),
    ].filter((code) => code !== C(115)).map(c=>c==="03009b"?"03009":c);
    if (
      own.sort().join() !==
      [...(p.deckList || STARTER_DECKS[p.code])].sort().join()
    )
      problems.push(`${p.code} no longer owns exactly the starter deck`);
    const used: Record<string, number> = {};
    // Sacrificial Doll takes no hand slot at 3 or fewer remaining health.
    const dollFree = (card(p.code).health || 7) - p.damage <= 3;
    for (const code of [
      ...p.assets
        .filter((a) => a.code !== C(115) && !(a.code === "60458" && dollFree))
        .map((a) => a.code),
      ...p.threats,
    ])
      if (slot(code))
        used[slot(code)!] = (used[slot(code)!] || 0) + slotSize(code);
    // University Archivist adds a hand slot that only a Tome may use.
    const tomeHands = [...p.assets,...p.threats.map(code=>({code}))]
      .filter(
        (a) => slot(a.code) === "Hand" && card(a.code).traits?.includes("Tome"),
      )
      .reduce((n, a) => n + slotSize(a.code), 0);
    // University Archivist, Arcane Enlightenment and Daisy's Tote Bag.
    const archivists = p.assets.filter((a) =>
      ["60260", "60205"].includes(a.code),
    ).length + 2*p.assets.filter(a=>a.code==="01008").length;
    // Protective Vest (4): one more hand slot for a Firearm.
    const firearmHands = p.assets
      .filter(
        (a) =>
          slot(a.code) === "Hand" && card(a.code).traits?.includes("Firearm"),
      )
      .reduce((n, a) => n + slotSize(a.code), 0);
    const vests = p.assets.filter((a) => a.code === "60181").length;
    const funded = p.assets.some((a) => a.code === "60232")
      ? Math.min(
          2,
          p.assets.filter(
            (a) =>
              a.code !== C(115) &&
              slot(a.code) === "Ally" &&
              card(a.code).traits?.includes("Miskatonic"),
          ).length,
        )
      : 0;
    for (const [name, n] of Object.entries(used))
      if (
        n >
        (name === "Hand"
          ? 2 + Math.min(archivists, tomeHands) + Math.min(vests, firearmHands)
          : name === "Arcane"
            ? // Familiar Spirit: one more arcane slot for a Spell.
              2 +
              Math.min(
                p.assets.filter((a) => a.code === "60410").length,
                p.assets.filter(
                  (a) =>
                    slot(a.code) === "Arcane" &&
                    card(a.code).traits?.includes("Spell"),
                ).length,
              ) +
              // Arcane Experience: one more arcane slot.
              p.assets.filter((a) => ["60478", "01070"].includes(a.code)).length
            : name === "Ally"
              ? 1 + funded + p.assets.filter((a) => a.code === C(95)).length
              : name === "Accessory"
                ? 1 + p.assets.filter((a) => a.code === C(96)).length
                : 1)
      )
        problems.push(`${p.code} uses ${n} ${name} slots`);
    for (const a of p.assets) {
      const d = card(a.code);
      if (
        (d.health && a.damage >= d.health) ||
        (d.sanity && a.horror >= d.sanity)
      )
        problems.push(`${d.name} should have been defeated`);
    }
  }
  // Custom Grip and Iron Sights stay attached to a Firearm of their own
  // investigator; Restrained stays on an enemy that cannot ready.
  for (const p of everyone.filter((p) => p.status === "active"))
    for (const a of p.assets.filter((a) => a.attachedTo)) {
      const host = p.assets.find((x) => x.id === a.attachedTo);
      const held = s.enemies.find((e) => e.id === a.attachedTo);
      if (a.code === "60165") {
        if (!held) problems.push("Restrained is attached to no enemy");
        else if (!held.exhausted) problems.push("a restrained enemy is ready");
        else if (card(held.code).traits?.includes("Elite"))
          problems.push("Restrained holds an Elite enemy");
      } else if (!host || !card(host.code).traits?.includes("Firearm"))
        problems.push(`${card(a.code).name} is attached to no Firearm`);
    }
  for (const p of everyone)
    for (const a of p.assets)
      if (card(a.code).type_code === "event" && !a.attachedTo && !a.sealed)
        problems.push(`${card(a.code).name} stays in play unattached`);
  const unique = everyone
    .filter((p) => p.status === "active")
    .flatMap((p) => p.assets)
    .filter((a) => card(a.code).is_unique)
    .map((a) => a.code);
  if (new Set(unique).size !== unique.length)
    problems.push("two copies of a unique asset are in play");
  for (const e of s.enemies) {
    if (e.damage >= enemyHealth(s, e))
      problems.push(`${card(e.code).name} should have been defeated`);
    if (!s.locations.some((l) => l.code === e.location && l.active))
      problems.push(`${card(e.code).name} stands on a removed location`);
    const target = everyone.find((p) => p.code === e.engagedWith);
    if (
      e.engaged &&
      (!target || target.status !== "active" || target.location !== e.location)
    )
      problems.push(`${card(e.code).name} is engaged with nobody here`);
    const prey = everyone.filter(
      (p) =>
        p.status === "active" &&
        p.location === e.location &&
        !p.flags["stealth_"+e.id] &&
        // "Prey (X only)": the Black Chamber Operative engages only Trish
        // and Feline Hybrid only Miguel.
        (e.code !== C(9) || p.code === C(7)) &&
        (e.code !== "60553" || p.code === "60551") &&
        (e.code !== "60103" || p.code === "60101"),
    );
    // An aloof enemy (Pay Your Dues) does not engage of its own accord.
    if (!e.engaged && !e.exhausted && !e.aloof && !massive(e.code) && prey.length)
      problems.push(
        `${card(e.code).name} is ready beside an investigator but unengaged`,
      );
  }
  // 24 shuffled encounter cards and 5 copies of Fire!. The Servant of Flame
  // and Dr. Armitage are set aside and tracked separately.
  const encounter =
    s.encounterDeck.length +
    s.encounterDiscard.length +
    s.enemies.filter((e) => !e.owner && e.code !== C(114)).length +
    everyone.reduce(
      (n, p) => n + p.threats.filter((c) => !card(c).subtype_code).length,
      0,
    ) +
    s.locations.reduce((n, l) => n + fireCopies(l), 0) +
    s.fireSetAside;
  if (encounter !== 29) problems.push(`${encounter} encounter cards, not 29`);
  return problems;
}
