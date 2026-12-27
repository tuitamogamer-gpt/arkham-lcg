import { card } from "./data";
import {
  D,
  ALTERED,
  DIVERGING,
  SENTINEL,
  hillVersion,
  hillEffect as eff,
  hillPrompt,
  stepToward,
} from "./dunwichHills";
import type { HillAction, HillsRules } from "./dunwichHills";
import type { Effect, GameState, Investigator, Test } from "./types";

const sentinel = (source: string, extra: Partial<Effect> = {}) =>
  eff("sentinel", { source, ...extra });
export const atSentinel = (s: GameState) => s.scenarioId === D.scenario;
const price = (s: GameState) => 2 * s.partyOrder.length;
const paths = (from: string) => (from === D.base ? DIVERGING : ALTERED);
const hiddenPaths = (s: GameState, from: string) =>
  s.locations.filter((l) => !l.active && paths(from).includes(l.code));
const isAltered = (s: GameState, code: string) =>
  ALTERED.includes(code) &&
  s.locations.some((l) => l.code === code && l.revealed);
const column = (s: GameState, code: string) =>
  s.locations
    .filter(
      (l) =>
        l.active &&
        (ALTERED.includes(code) ? ALTERED : DIVERGING).includes(l.code),
    )
    .findIndex((l) => l.code === code) + 1;
export function pathName(s: GameState, code: string) {
  const c = card(code);
  return c.back_name &&
    atSentinel(s) &&
    !s.locations.find((l) => l.code === code)?.revealed
    ? `${c.back_name} ${column(s, code)}`
    : c.name;
}
export function setupSentinel(s: GameState, r: HillsRules) {
  for (const l of s.locations) l.active = SENTINEL.includes(l.code);
  const count = Number(s.campaign.dunwich?.broodsEscaped || 0);
  if (count > 0) {
    r.placeDoom(s, s, count);
    r.log(s, `The escaped Brood cost the group ${count} doom.`, "bad");
  }
  r.log(s, "Explore diverging paths from the Base of the Hill.", "story");
}
export function finishSentinel(s: GameState, result: string) {
  const success = result === "sentinelR1";
  const ledger = (s.campaign.dunwich ??= {});
  ledger.sentinelGateOpen = success;
  s.campaign.result = success ? "sentinelR1" : "sentinelR2";
  s.campaign.notes.push(
    success
      ? "The investigators crossed the threshold at Sentinel Peak."
      : "The ritual on Sentinel Hill ran its course. The worlds have begun to overlap.",
  );
}
export function sentinelAgenda(s: GameState, r: HillsRules) {
  if (s.agenda > 2) return r.finish(s, "sentinelR2");
  s.encounterDeck.push(...s.encounterDiscard.splice(0));
  r.shuffle(s, s.encounterDeck);
  r.log(
    s,
    "Calling Forth the Old Ones returns the encounter discard pile to the deck.",
    "bad",
  );
}
export function sentinelAct(s: GameState, r: HillsRules) {
  if (s.act === 1) {
    s.act = 2;
    for (const l of s.locations) l.clues = 0;
    r.revealLocation(s, D.ascending);
  } else if (s.act === 2) {
    s.act = 3;
    const version = hillVersion(s);
    if (version === D.absent) {
      r.log(s, "Seth Bishop is absent from the ritual.", "story");
      return;
    }
    const id = r.instance(s, D.bishop).id;
    r.spawn(s, D.bishop, D.peak, id);
    const bishop = s.enemies.find((en) => en.id === id);
    if (bishop && version === D.wounded) bishop.damage = s.partyOrder.length;
  } else r.finish(s, "sentinelR1");
}
export function sentinelObjective(s: GameState, r: HillsRules) {
  if (s.act === 2) {
    for (const l of s.locations)
      if (l.clues && !isAltered(s, l.code)) l.clues = 0;
  } else if (
    s.act === 1 &&
    !s.flags.game_foundHill &&
    r.survivors(s).reduce((n, p) => n + p.clues, 0) >= price(s)
  ) {
    s.flags.game_foundHill = true;
    r.front(
      s,
      eff("payGroup", { amount: price(s), actor: "scenario" }),
      eff("advanceAct", { actor: "scenario" }),
    );
  }
}
export const sentinelActions = ["sentinelInvestigate", "sentinelGate"];
export function sentinelControls(s: GameState): HillAction[] {
  if (!atSentinel(s)) return [];
  const loc = s.locations.find((l) => l.code === s.player.location);
  if (!loc) return [];
  if (loc.code === D.peak && s.act === 3) {
    const clues = [s.player, ...s.companions]
      .filter((p) => p.status === "active" && p.location === D.peak)
      .reduce((n, p) => n + p.clues, 0);
    return [
      {
        kind: "sentinelGate",
        label: `Enter the gate · ${price(s)} group clues here · Fast`,
        blocked:
          clues < price(s)
            ? "Gather enough clues at Sentinel Peak."
            : undefined,
      },
    ];
  }
  if (![D.ascending, D.base, D.destroyed].includes(loc.code)) return [];
  const destroyed = loc.code === D.destroyed;
  const noun = loc.code === D.base ? "Diverging" : "Altered";
  return [
    {
      kind: "sentinelInvestigate",
      target: loc.code,
      label: destroyed
        ? "Investigate to remove 1 doom · 1 action"
        : `Investigate to find a ${noun} Path · 1 action`,
      blocked: loc.lockedDoor
        ? "Locked Door prevents investigation."
        : destroyed
          ? !loc.doom
            ? "There is no doom here."
            : undefined
          : s.player.flags["find_" + loc.code]
            ? "Already searched here this round."
            : !hiddenPaths(s, loc.code).length
              ? "All paths are in play."
              : undefined,
    },
  ];
}
export function sentinelAction(s: GameState, kind: string, r: HillsRules) {
  if (kind === "sentinelGate") {
    r.front(
      s,
      eff("payGroup", { amount: price(s), source: D.peak }),
      eff("advanceAct"),
    );
    return;
  }
  const l = s.locations.find((l) => l.code === s.player.location)!;
  if (l.code !== D.destroyed) s.player.flags["find_" + l.code] = true;
  r.testStart(
    s,
    "investigate",
    "intellect",
    r.effectiveShroud(l),
    card(l.code).name,
    l.code,
    l.code,
  );
}
export function sentinelReveal(s: GameState, code: string, r: HillsRules) {
  const actions = s.player.actions;
  if (code === D.woods && !actions)
    r.front(s, eff("damage", { horror: 2, source: code }));
  if (code === D.glade && actions) r.discardTop(s, s.player, 2 * actions);
  if (code === D.destroyed)
    r.placeDoom(
      s,
      s.locations.find((l) => l.code === code)!,
      s.partyOrder.length,
    );
  if (code === D.spring) r.front(s, eff("forcedEndTurn"));
  if (code === D.gap) {
    while (s.encounterDeck.length) {
      const c = s.encounterDeck.shift()!;
      if (card(c).type_code === "enemy") {
        r.spawn(s, c, code);
        break;
      }
      s.encounterDiscard.push(c);
    }
  }
  if (code === D.tear && !actions)
    r.front(s, eff("damage", { damage: 2, source: code }));
  if (code === D.uprooted && !actions) r.discardTop(s, s.player, 5);
  if (code === D.memories && actions)
    r.front(s, eff("damage", { horror: actions, source: code }));
}
export function sentinelEncounter(s: GameState, code: string, r: HillsRules) {
  if (code === D.devotee) r.spawn(s, code, D.base);
  else if (code === D.shoggoth) {
    const candidates = s.locations.filter(
      (l) => l.active && isAltered(s, l.code),
    );
    const nearest = Math.min(
      ...candidates.map((l) => r.distance(s, s.player.location, l.code)),
    );
    if (!Number.isFinite(nearest)) {
      s.encounterDiscard.push(code);
      r.log(
        s,
        "Crazed Shoggoth has no revealed Altered location at which to spawn.",
      );
    } else
      hillPrompt(
        s,
        r,
        card(code).name,
        "Choose a nearest Altered location.",
        candidates
          .filter((l) => r.distance(s, s.player.location, l.code) === nearest)
          .map((l) => ({
            id: l.code,
            label: card(l.code).name,
            effects: [sentinel("spawn", { code, target: l.code })],
          })),
      );
  } else if (code === D.rites) {
    r.front(
      s,
      ...r
        .survivors(s)
        .map((p) => sentinel("discard", { actor: p.code, code })),
      ...r
        .survivors(s)
        .filter((p) => isAltered(s, p.location))
        .map((p) => sentinel("weakness", { actor: p.code, code })),
    );
  } else if (code === D.spaces) {
    const move = (c: string) =>
      DIVERGING.includes(c) ? D.base : ALTERED.includes(c) ? D.ascending : c;
    for (const l of s.locations)
      if (l.active && !SENTINEL.includes(l.code)) {
        l.revealed = false;
        l.clues = 0;
      }
    for (const p of r.survivors(s)) p.location = move(p.location);
    for (const en of s.enemies) en.location = move(en.location);
    const locations = s.locations.filter(
      (l) => l.active && !SENTINEL.includes(l.code),
    );
    r.shuffle(s, locations);
    s.locations = [
      ...s.locations.filter((l) => !locations.includes(l)),
      ...locations,
    ];
    r.front(s, eff("engagement"));
    r.log(
      s,
      "The paths shift. Investigators and enemies return to the hill.",
      "bad",
    );
  } else if (code === D.vortex) {
    r.front(
      s,
      ...r
        .survivors(s)
        .filter((p) => SENTINEL.includes(p.location))
        .map((p) =>
          eff("test", {
            actor: p.code,
            source: code,
            title: card(code).name,
            skill: "willpower",
            difficulty: 4,
          }),
        ),
    );
  } else return false;
  return true;
}
export function resolveSentinel(s: GameState, e: Effect, r: HillsRules) {
  if (e.source === "spawn") r.spawn(s, e.code!, e.target);
  if (e.source === "find") {
    if (e.target === D.destroyed) {
      const l = s.locations.find((l) => l.code === D.destroyed)!;
      l.doom = Math.max(0, (l.doom || 0) - 1);
    } else {
      const l = r.shuffle(s, hiddenPaths(s, e.target!))[0];
      if (!l) return;
      l.active = true;
      s.locations.splice(s.locations.indexOf(l), 1);
      s.locations.push(l);
      r.log(s, `${pathName(s, l.code)} enters play.`, "good");
    }
  }
  if (e.source === "discard") r.discardTop(s, s.player, 3);
  if (e.source === "weakness") {
    const p = s.player;
    const weaknesses = p.discard.filter((c) =>
      card(c.code).subtype_code?.includes("weakness"),
    );
    if (!weaknesses.length) return;
    p.discard = p.discard.filter((c) => !weaknesses.includes(c));
    p.deck.push(...weaknesses);
    r.shuffle(s, p.deck);
    r.log(
      s,
      `Rites Howled returns ${weaknesses.length} weakness cards to ${card(p.code).name}’s deck.`,
      "bad",
    );
  }
  if (e.source === "endEnemy") {
    r.ordered(
      s,
      "Choose Devotee movement order",
      s.enemies
        .filter((en) => !en.blanked && en.code === D.devotee)
        .map((en) => ({
          label: `Devotee at ${pathName(s, en.location)}`,
          priority: 1,
          effects: [sentinel("devotee", { actor: "scenario", id: en.id })],
        })),
      s.leadInvestigator,
    );
  }
  if (e.source === "devotee") {
    const en = s.enemies.find((en) => en.id === e.id);
    if (!en || en.blanked) return;
    if (en.location === D.peak) {
      r.discardEnemy(s, en);
      r.placeDoom(s, s, 2);
      r.log(s, "A Devotee at Sentinel Peak adds 2 doom to the agenda.", "bad");
    } else {
      const target = stepToward(s, r, en, D.peak)[0];
      if (target)
        r.front(
          s,
          eff("enemyMove", {
            actor: "scenario",
            source: D.devotee,
            id: en.id,
            target,
          }),
        );
    }
  }
}
export function sentinelSymbol(
  s: GameState,
  token: string,
  p: Investigator,
  hard: boolean,
) {
  if (token === "skull")
    return isAltered(s, p.location) ? (hard ? -5 : -3) : hard ? -2 : -1;
  if (token === "cultist") return 0;
  if (token === "tablet") return hard ? -3 : s.agenda === 2 ? -4 : -2;
  if (token === "elder_thing") return -(s.test?.activityPenalty || 0);
  return undefined;
}
export function cancelSkills(s: GameState, t?: Test | null) {
  if (s.scenarioId === "03200")
    return !!(t && t.defiance !== "tablet" && t.tokens.includes("tablet"));
  return !!(
    atSentinel(s) &&
    t &&
    t.defiance !== "cultist" &&
    t.tokens.includes("cultist")
  );
}
