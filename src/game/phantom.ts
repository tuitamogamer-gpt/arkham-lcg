import { card } from "./data";
import { hasTrait, usesKind } from "./cards";
import { totalDoom } from "./doom";
import { isHidden } from "./carcosaEncounters";
import { slain } from "./lastKing";
import { atParis, conviction, P, parisPairs } from "./phantomBoard";
import type { GuestRuntime } from "./echoes";
import type { ScholarControl } from "./dunwichScholar";
import type {
  GameState,
  Effect,
  Enemy,
  Instance,
  Investigator,
  Skill,
  Test,
} from "./types";

export interface ParisRuntime extends GuestRuntime {
  stats(s: GameState, skill: Skill): number;
  assetPlayable(s: GameState, c: Instance, discount?: number): boolean;
  payCost(s: GameState, code: string): unknown;
  playCost(code: string, s?: GameState): number;
  movementBlocked(
    s: GameState,
    target: string,
    reserved?: number,
  ): string | null;
  removeHand(s: GameState, id: string, discard?: boolean): unknown;
}
export const paris = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "paris",
  source,
  ...extra,
});
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const site = (s: GameState, c = s.player.location) =>
  s.locations.find((l) => l.code === c)!;
export const organist = (s: GameState) =>
  s.enemies.find((e) => [P.hunter, P.aloof].includes(e.code));
const symbols = (c: string) =>
  (card(c).skill_willpower || 0) + (card(c).skill_wild || 0);
const nearby = (s: GameState, at: string) =>
  active(s).filter((p) => p.location === at);
const nearest = (s: GameState, c: string, r: ParisRuntime) =>
  Math.min(...active(s).map((p) => r.distance(s, c, p.location)));
export const parisRail = (s: GameState) =>
  s.locations.filter(
    (l) => l.active && l.code !== s.player.location && hasTrait(l.code, "Rail"),
  );
export const againstOrganist = (e: Enemy) =>
  !e.blanked && [P.hunter, P.aloof].includes(e.code);
// The attack may be dodged, but the card never spawns and is not a target
// for engagement, evasion, damage, or a return attack.
export function discardAttacker(s: GameState, e: Effect): Enemy | undefined {
  const id = e.kind === "dodgeOffer" ? e.target : e.id;
  if (
    !id ||
    e.source !== P.fate ||
    !e.code ||
    card(e.code).type_code !== "enemy"
  )
    return;
  return {
    id,
    code: e.code,
    location: s.player.location,
    exhausted: false,
    engaged: false,
    damage: 0,
  };
}
export const shrine = (s: GameState, e: Enemy) =>
  Number(e.location === P.cathedral && site(s, P.cathedral).revealed);
export const parisDoom = (s: GameState) =>
  atParis(s) && conviction(s)
    ? Math.max(0, 2 * s.doom - totalDoom(s))
    : totalDoom(s);
export const chordCost = (p: Investigator) => p.chords?.length || 0;
export function useChords(s: GameState) {
  const p = s.player;
  if (!p.chords?.length) return;
  const remaining = p.chords.map((n) => n - 1).filter((n) => n > 0);
  for (let i = remaining.length; i < p.chords.length; i++) {
    const index = p.threats.indexOf(P.chords);
    if (index >= 0) p.threats.splice(index, 1);
    s.encounterDiscard.push(P.chords);
  }
  p.chords = remaining;
}
export function setupParis(s: GameState, r: ParisRuntime) {
  // Campaigns saved before the secret meeting was recorded retain the result.
  if (s.campaign.carcosa?.echoesResult === "echoesR3")
    s.campaign.carcosa.intruded ??= true;
  const omit = parisPairs.map((pair) => pair[Math.floor(r.random(s) * 2)]);
  s.locations = s.locations.filter((l) => !omit.includes(l.code));
}
export const parisFast = ["parisAdvance", "parisStalked", "parisDiscard"];
export const parisActions = [
  ...parisFast,
  "parisLook",
  "parisRefill",
  "parisRail",
  "parisCathedral",
];
export function parisControls(s: GameState): ScholarControl[] {
  if (!atParis(s)) return [];
  const p = s.player,
    n = s.partyOrder.length,
    at = p.location,
    list: ScholarControl[] = [];
  if (s.act === 1)
    list.push({
      kind: "parisAdvance",
      label: "Find the Organist · spend " + 2 * n + " clues · Fast",
      fast: true,
    });
  else if (conviction(s))
    list.push({
      kind: "parisStalked",
      label: "Stalked by Shadows · spend " + n + " clues · Fast",
      fast: true,
    });
  if (at === P.start && !p.flags.parisDiscard)
    for (const c of p.hand)
      if (!card(c.code).subtype_code && !isHidden(c.code) && symbols(c.code))
        list.push({
          kind: "parisDiscard",
          target: c.id,
          label:
            "Discard " +
            card(c.code).name +
            " · gain " +
            symbols(c.code) +
            " resources · Fast",
          fast: true,
        });
  if (at === P.look)
    list.push({
      kind: "parisLook",
      label: "View the top card of each deck and play an asset",
    });
  if (at === P.refill)
    for (const a of p.assets)
      if (["supplies", "ammo"].includes(usesKind(a.code) || ""))
        list.push({
          kind: "parisRefill",
          target: a.id,
          label:
            "Add 1 " +
            (usesKind(a.code) === "ammo" ? "ammo" : "supply") +
            " to " +
            card(a.code).name +
            " · 1 resource",
        });
  if (at === P.station)
    for (const l of parisRail(s))
      list.push({
        kind: "parisRail",
        target: l.code,
        label: "Ride to " + card(l.code).name + " · 1 resource",
      });
  if (at === P.cathedral)
    list.push({
      kind: "parisCathedral",
      label: "Add or remove 1 doom · Willpower (6)",
    });
  return list;
}
export function parisBlocked(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: ParisRuntime,
) {
  if (!parisControls(s).some((c) => c.kind === kind && c.target === target))
    return "This Paris action is unavailable.";
  const p = s.player;
  if (kind === "parisAdvance" && r.groupClues(s) < s.partyOrder.length * 2)
    return "Collect enough clues as a group.";
  if (kind === "parisStalked") {
    if (s.flags.parisStalked) return "The group used this ability this round.";
    if (r.groupClues(s) < s.partyOrder.length)
      return "Each use costs 1 clue per investigator.";
  }
  if (["parisRail", "parisRefill"].includes(kind) && p.resources < 1)
    return "Spend 1 resource.";
  if (kind === "parisRefill" && p.flags.parisRefill)
    return "You already replenished a card this round.";
  if (kind === "parisRail") return r.movementBlocked(s, target!, 1);
  if (
    kind === "parisLook" &&
    (s.flags.parisLook || !active(s).some((q) => q.deck.length))
  )
    return "No deck can be searched again this round.";
  if (kind === "parisCathedral" && s.flags.game_cathedral)
    return "The group used this ability this game.";
  return null;
}
export function performParis(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: ParisRuntime,
) {
  const p = s.player;
  switch (kind) {
    case "parisAdvance":
      r.front(
        s,
        { kind: "payGroup", amount: 2 * s.partyOrder.length },
        { kind: "advanceAct", actor: "scenario" },
      );
      break;
    case "parisStalked":
      s.flags.parisStalked = true;
      r.front(
        s,
        { kind: "payGroup", amount: s.partyOrder.length },
        paris("stalked"),
      );
      break;
    case "parisDiscard": {
      const c = p.hand.find((c) => c.id === target);
      if (!c) break;
      p.flags.parisDiscard = true;
      r.removeHand(s, c.id);
      r.front(s, { kind: "gain", amount: symbols(c.code) });
      break;
    }
    case "parisRail":
      r.front(s, { kind: "move", target });
      break;
    case "parisRefill": {
      const a = p.assets.find((a) => a.id === target);
      if (a) {
        a.uses++;
        p.flags.parisRefill = true;
      }
      break;
    }
    case "parisLook": {
      s.flags.parisLook = true;
      s.flags.game_lastDeckLook = s.nextId;
      const owners = active(s).filter((q) => q.deck.length);
      const options = owners.filter((q) => r.assetPlayable(s, q.deck[0]));
      r.choice(
        s,
        "Montmartre",
        owners
          .map(
            (q) => card(q.code).name + " reveals " + card(q.deck[0].code).name,
          )
          .join(". ") + ". Play one asset at its cost?",
        [
          ...options.map((q) => ({
            id: q.code,
            label:
              card(q.deck[0].code).name +
              " · " +
              r.playCost(q.deck[0].code, s) +
              " resources",
            effects: [paris("look", { target: q.code })],
          })),
          { id: "skip", label: "Shuffle all decks", effects: [paris("look")] },
        ],
      );
      break;
    }
    case "parisCathedral":
      s.flags.game_cathedral = true;
      r.testStart(
        s,
        "ability",
        "willpower",
        6,
        "Notre-Dame",
        P.cathedral,
        P.cathedral,
      );
      break;
  }
}
export function advanceParisAct(
  s: GameState,
  r: ParisRuntime,
  timeout = false,
) {
  const hunt = conviction(s);
  if (s.act === 2) {
    r.finish(s, s.campaign.carcosa?.intruded ? "parisR2" : "parisR1");
    return;
  }
  s.act = 2;
  const lead = active(s).find((p) => p.code === s.leadInvestigator) || s.player;
  const positions = s.locations
    .filter((l) => l.active)
    .map((l) => ({ at: l.code, n: nearest(s, l.code, r) }));
  const max = Math.max(...positions.map((x) => x.n));
  const targets =
    hunt !== timeout
      ? positions.filter((x) => x.n === max).map((x) => x.at)
      : [lead.location];
  const code = hunt ? P.hunter : P.aloof;
  r.front(
    s,
    ...(timeout
      ? active(s).map((p) => ({
          kind: "damage",
          horror: 2,
          actor: p.code,
          source: hunt ? "03205" : "03204",
        }))
      : []),
    paris("spawn", { actor: "scenario", code, data: { targets } }),
  );
}
export function advanceParisAgenda(s: GameState, r: ParisRuntime) {
  if (s.agenda > 3) {
    s.agenda = 3;
    if (conviction(s))
      r.finish(s, s.campaign.carcosa?.intruded ? "parisR2" : "parisR1");
    else r.finish(s, "parisR3");
    return;
  }
  for (const en of s.enemies) {
    en.engaged = false;
    delete en.engagedWith;
  }
  r.front(
    s,
    ...active(s).map((p) => paris("night", { actor: p.code })),
    paris("flee", { actor: "scenario" }),
    ...(s.agenda === 3 && !slain(s, "03066b")
      ? [paris("jordan", { actor: "scenario" })]
      : []),
    { kind: "engagement", actor: "scenario" },
  );
}
export function parisEncounter(s: GameState, code: string, r: ParisRuntime) {
  const p = s.player;
  switch (code) {
    case P.suns:
      r.testStart(
        s,
        "treachery",
        "intellect",
        4,
        card(code).name,
        undefined,
        code,
      );
      break;
    case P.fate:
      r.testStart(
        s,
        "treachery",
        "willpower",
        3,
        card(code).name,
        undefined,
        code,
      );
      break;
    case P.chords:
      r.testStart(
        s,
        "treachery",
        "willpower",
        5,
        card(code).name,
        undefined,
        code,
      );
      break;
    case P.frozen:
      p.threats.push(code);
      break;
    case P.soul:
      r.testStart(
        s,
        "treachery",
        conviction(s) ? "willpower" : "intellect",
        r.stats(s, conviction(s) ? "intellect" : "willpower"),
        card(code).name,
        undefined,
        code,
      );
      break;
    case P.stealth:
      r.spawn(s, code, p.location, undefined, true);
      break;
    default:
      return false;
  }
  return true;
}
export function parisSymbol(s: GameState, token: string, hard: boolean) {
  if (token === "skull")
    return -Math.min(totalDoom(s), hard ? Infinity : 5) || 0;
  if (token === "cultist") return -2;
  if (token === "tablet") return hard ? -4 : -3;
  if (token === "elder_thing") return hard ? -3 : -2;
}
export function parisTokens(
  s: GameState,
  t: Test,
  hard: boolean,
  failed = false,
) {
  const effects: Effect[] = [];
  for (const token of t.tokens) {
    if (token === t.defiance) continue;
    if (token === "elder_thing" && failed)
      effects.push(paris("lose", { amount: Math.abs(t.margin || 0) }));
    if (token === "cultist" && hard !== failed)
      for (const en of s.enemies.filter(
        (en) => !en.engaged && hasTrait(en.code, "Byakhee"),
      ))
        effects.push(paris("byakhee", { actor: "scenario", id: en.id }));
  }
  return effects;
}
export function parisResult(s: GameState, t: Test): Effect[] {
  if (t.success) {
    if (t.source === P.cathedral) return [paris("cathedral")];
    if (t.source === P.frozen) return [paris("thaw")];
    if (t.kind === "investigate" && t.target === P.cemetery)
      s.player.flags.parisCemetery = true;
    return [];
  }
  const amount = Math.abs(t.margin || 0);
  switch (t.source) {
    case P.suns:
      return [paris("suns", { amount })];
    case P.fate:
      return [paris("fate")];
    case P.soul:
      return [{ kind: "damage", damage: 2, source: P.soul }];
    case P.chords:
      return [paris("chords", { amount })];
  }
  return [];
}
const chooseMove = (
  s: GameState,
  r: ParisRuntime,
  en: Enemy,
  targets: string[],
) => {
  const move = (target: string): Effect => ({
    kind: "enemyMove",
    id: en.id,
    target,
    actor: "scenario",
    source: en.code,
  });
  if (targets.length === 1) r.front(s, move(targets[0]));
  else if (targets.length)
    r.choice(
      s,
      card(en.code).name,
      "Choose the enemy's destination.",
      targets.map((c) => ({ id: c, label: card(c).name, effects: [move(c)] })),
    );
};
export function resolveParis(s: GameState, e: Effect, r: ParisRuntime) {
  const p = s.player,
    en = s.enemies.find((en) => en.id === e.id),
    organ = organist(s);
  switch (e.source) {
    case "timeout":
      advanceParisAct(s, r, true);
      break;
    case "spawn": {
      const targets = e.data?.targets as string[];
      if (targets.length === 1) r.spawn(s, e.code!, targets[0]);
      else
        r.choice(
          s,
          card(e.code!).name,
          "Choose a location farthest from all investigators.",
          targets.map((c) => ({
            id: c,
            label: card(c).name,
            effects: [
              paris("spawn", {
                code: e.code,
                actor: "scenario",
                data: { targets: [c] },
              }),
            ],
          })),
        );
      break;
    }
    case "night": {
      const links = r
        .availableConnections(s)
        .filter((c) => !r.movementBlocked(s, c));
      if (links.length)
        r.choice(
          s,
          "A new night",
          card(p.code).name + " may move to a connecting location.",
          [
            { id: "stay", label: "Stay here", effects: [] },
            ...links.map((c) => ({
              id: c,
              label: card(c).name,
              effects: [{ kind: "move", target: c }],
            })),
          ],
        );
      break;
    }
    case "flee": {
      if (!organ) break;
      if (e.id && organ.engaged) {
        organ.engaged = false;
        delete organ.engagedWith;
        break;
      }
      const links = r.availableConnections(s, organ.location);
      const open = links.filter((c) => !nearby(s, c).length);
      const candidates = open.length ? open : links;
      const far = Math.max(...candidates.map((c) => nearest(s, c, r)));
      chooseMove(
        s,
        r,
        organ,
        candidates.filter((c) => nearest(s, c, r) === far),
      );
      break;
    }
    case "jordan":
      r.spawn(s, "03066b", P.start);
      break;
    case "second":
      if (organ && !organ.engaged && !organ.blanked && !s.flags.parisDouble) {
        s.flags.parisDouble = true;
        r.front(s, { kind: "hunt", id: organ.id, actor: "scenario" });
      }
      break;
    case "stalked":
      r.choice(
        s,
        "Stalked by Shadows",
        "Spend the group clues to advance time or evade the Organist.",
        [
          {
            id: "doom",
            label: "Place 1 doom on the agenda",
            effects: [paris("doom")],
          },
          ...(organ
            ? [
                {
                  id: "evade",
                  label: "Automatically evade the Organist",
                  effects: [{ kind: "evadeEnemy", id: organ.id }],
                },
              ]
            : []),
        ],
      );
      break;
    case "pursue": {
      if (!organ || Number(s.flags.organClues || 0) >= s.partyOrder.length)
        break;
      const owners = nearby(s, p.location).filter((q) => q.clues);
      if (owners.length)
        r.choice(
          s,
          "Pursuing Shadows",
          "One investigator here may place 1 clue on the Organist.",
          [
            ...owners.map((q) => ({
              id: q.code,
              label: card(q.code).name,
              effects: [paris("place", { target: q.code })],
            })),
            { id: "skip", label: "Decline", effects: [] },
          ],
        );
      break;
    }
    case "place": {
      const q = active(s).find((q) => q.code === e.target);
      if (!q?.clues || !organ) break;
      q.clues--;
      organ.clues = (organ.clues || 0) + 1;
      s.flags.organClues = Number(s.flags.organClues || 0) + 1;
      if (organ.clues >= 3 * s.partyOrder.length)
        r.front(s, { kind: "advanceAct", actor: "scenario" });
      break;
    }
    case "byakhee": {
      if (!en || en.engaged) break;
      if (nearby(s, en.location).length) break;
      if (nearby(s, P.gardens).length) {
        chooseMove(s, r, en, [P.gardens]);
        break;
      }
      const targets = r.availableConnections(s, en.location);
      const min = Math.min(...targets.map((c) => nearest(s, c, r)));
      chooseMove(
        s,
        r,
        en,
        targets.filter((c) => nearest(s, c, r) === min),
      );
      break;
    }
    case "canal": {
      if (!en || p.flags.parisCanal) break;
      r.choice(
        s,
        "Canal Saint-Martin",
        "Move the evaded enemy to a connecting location?",
        [
          ...r.availableConnections(s, en.location).map((c) => ({
            id: c,
            label: card(c).name,
            effects: [
              paris("canalUsed"),
              { kind: "enemyMove", target: c, id: en.id },
            ],
          })),
          { id: "skip", label: "Decline", effects: [] },
        ],
      );
      break;
    }
    case "canalUsed":
      p.flags.parisCanal = true;
      break;
    case "marais":
      if (!s.flags.parisDraw)
        r.choice(s, "Le Marais", "Draw 1 card at the start of your turn?", [
          {
            id: "use",
            label: "Draw",
            effects: [paris("maraisUsed"), { kind: "draw" }],
          },
          { id: "skip", label: "Decline", effects: [] },
        ]);
      break;
    case "maraisUsed":
      s.flags.parisDraw = true;
      break;
    case "cathedral":
      r.choice(s, "Notre-Dame", "Change the doom on the current agenda.", [
        { id: "doom", label: "Place 1 doom", effects: [paris("doom")] },
        ...(s.doom
          ? [
              {
                id: "remove",
                label: "Remove 1 doom",
                effects: [paris("remove")],
              },
            ]
          : []),
      ]);
      break;
    case "doom":
      r.placeDoom(s, s);
      break;
    case "remove":
      s.doom = Math.max(0, s.doom - 1);
      break;
    case "look": {
      const q = active(s).find((q) => q.code === e.target);
      if (q?.deck.length) {
        const c = q.deck.shift()!;
        r.payCost(s, c.code);
        p.hand.push(q === p ? c : Object.assign(c, { borrowedFrom: q.code }));
        r.front(s, { kind: "equip", id: c.id });
      }
      for (const owner of active(s)) r.shuffle(s, owner.deck);
      break;
    }
    case "theatre":
      r.choice(
        s,
        "Grand Guignol",
        "Take 2 horror or shuffle your non-weakness cards back into your deck.",
        [
          {
            id: "horror",
            label: "Take 2 horror",
            effects: [{ kind: "damage", horror: 2, source: P.theatre }],
          },
          {
            id: "shuffle",
            label: "Replace the non-weakness cards in hand",
            effects: [paris("shuffle")],
          },
        ],
      );
      break;
    case "shuffle": {
      const cards = p.hand.filter((c) => !card(c.code).subtype_code);
      for (const c of cards) r.removeHand(s, c.id, false);
      p.deck.push(...cards);
      r.shuffle(s, p.deck);
      if (cards.length) r.front(s, { kind: "draw", amount: cards.length });
      break;
    }
    case "suns":
      r.choice(s, card(P.suns).name, "Choose how to resolve the failed test.", [
        ...(s.doom
          ? [
              {
                id: "remove",
                label: "Remove 1 doom",
                effects: [paris("remove")],
              },
            ]
          : []),
        {
          id: "horror",
          label: "Take " + e.amount + " horror",
          effects: [{ kind: "damage", horror: e.amount, source: P.suns }],
        },
      ]);
      break;
    case "chords": {
      if (!e.amount) break;
      p.threats.push(P.chords);
      (p.chords ??= []).push(e.amount);
      const boundary = s.queue.find(
        (q) => q.kind === "endEncounter" && q.code === P.chords,
      );
      if (boundary) boundary.data = { ...boundary.data, attached: true };
      break;
    }
    case "thaw": {
      const i = p.threats.indexOf(P.frozen);
      if (i >= 0) {
        p.threats.splice(i, 1);
        s.encounterDiscard.push(P.frozen);
      }
      break;
    }
    case "lose":
      p.resources = Math.max(0, p.resources - (e.amount || 0));
      break;
    case "fate": {
      const i = s.encounterDeck.findIndex((c) => card(c).type_code === "enemy");
      if (i < 0) {
        s.encounterDiscard.push(...s.encounterDeck.splice(0));
        r.front(s, { kind: "damage", horror: 1, source: P.fate });
        break;
      }
      s.encounterDiscard.push(...s.encounterDeck.splice(0, i));
      const code = s.encounterDeck.shift()!;
      r.choice(
        s,
        card(P.fate).name,
        "Draw " +
          card(code).name +
          " or take its attack from the discard pile.",
        [
          {
            id: "draw",
            label: "Draw the enemy",
            effects: [{ kind: "revelation", code }],
          },
          {
            id: "attack",
            label: "Resolve its attack",
            effects: [paris("attack", { code })],
          },
        ],
      );
      break;
    }
    case "attack": {
      const temp = r.instance(s, e.code!);
      s.encounterDiscard.push(temp.code);
      r.front(s, {
        kind: "attack",
        source: P.fate,
        id: temp.id,
        code: temp.code,
      });
      break;
    }
  }
}
export function finishParis(s: GameState, result: string) {
  const d = (s.campaign.carcosa ??= {});
  d.parisResult = result;
  d.parisSurvived = ["parisR1", "parisR2"].includes(result);
  s.campaign.notes.push(
    result === "parisR2"
      ? "The Organist recognized the investigators from the secret meeting."
      : d.parisSurvived
        ? "The investigators survived the Organist’s pursuit."
        : "The Organist vanished from the streets of Paris.",
  );
}
