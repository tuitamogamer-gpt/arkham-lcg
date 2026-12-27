import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Test,
} from "./types";
import type { TrainAction, TrainRules } from "./dunwichTrain";
import {
  SPACE as S,
  atSpace,
  extraCopies,
  extradimensional,
  dimensionPrinting,
} from "./lostBoard";

export type SpaceRules = TrainRules & {
  move(
    s: GameState,
    target: string,
    paid?: boolean,
    pathsChecked?: boolean,
    barriersChecked?: boolean,
    encounterMove?: boolean,
  ): void;
  discardTop(s: GameState, p: Investigator, n: number): Instance[];
  receiveDraw(s: GameState, cards: Instance[], fromDeck?: boolean): void;
  enemyEntered(s: GameState, at: string, enemyId?: string): void;
  placeDoom(s: GameState, target: { doom?: number }): boolean;
};
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const spaceEffect = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => effect("space", { source, ...extra });
const board = (s: GameState, code: string) =>
  s.locations.find((l) => l.code === code)!;
const living = (s: GameState) =>
  s.partyOrder
    .map((id) => [s.player, ...s.companions].find((p) => p.code === id)!)
    .filter((p) => p.status === "active");
const dimensions = (s: GameState) =>
  s.locations.filter((l) => l.active && extradimensional(l.code));
const count = (s: GameState) => dimensions(s).length;
const siteName = (code: string) =>
  card(code).name + (code.includes(".") ? " " + code.slice(-1) : "");
const gateCost = (s: GameState) => s.partyOrder.length * (s.act === 1 ? 2 : 3);
export function setupSpace(s: GameState, r: SpaceRules) {
  s.campaign.dunwich ||= {};
  for (const code of extraCopies)
    s.locations.push({
      code,
      active: false,
      revealed: false,
      clues: 0,
      fire: false,
      reduction: 0,
    });
  for (const l of s.locations) {
    l.active = l.revealed = l.code === S.start;
    l.clues = 0;
  }
  r.log(
    s,
    "Another Dimension is the only stable ground. Use the act action to find paths.",
    "story",
  );
}
export function finishSpace(s: GameState, result: string) {
  const d = (s.campaign.dunwich ||= {});
  const escaped = [s.player, ...s.companions]
    .filter((p) => p.status === "resigned")
    .map((p) => p.code);
  d.escapedFromSpace = escaped;
  d.yogDefeated = result === "lostR3";
  d.lostCompleted = true;
  d.lostResult = s.campaign.result = d.yogDefeated
    ? "lostR3"
    : s.act === 4 && escaped.length
      ? "lostR1"
      : "lostNone";
  s.campaign.notes.push(
    d.yogDefeated
      ? "Yog-Sothoth is defeated at the threshold."
      : d.lostResult === "lostR1"
        ? "A path through time leads the survivors home."
        : "The last investigator vanishes beyond the gate.",
  );
}
export function spaceActions(s: GameState): TrainAction[] {
  if (!atSpace(s)) return [];
  const a: TrainAction[] = [
    {
      kind: "spaceSearch",
      label: "Search · discard 3 encounter cards and resolve a location",
    },
  ];
  if (s.act === 1 || s.act === 3) {
    const cost = gateCost(s);
    const here = s.act === 3;
    const total = living(s).reduce(
      (n, p) => n + (!here || p.location === S.edge ? p.clues : 0),
      0,
    );
    const price = cost + " group clues" + (here ? " at the Edge" : "");
    a.push({
      kind: "spaceAdvance",
      fast: true,
      label: "Advance · spend " + price,
      blocked:
        total < cost
          ? "Requires " + price + "."
          : s.phase !== "investigation" ||
              s.turnInvestigator !== s.player.code ||
              s.player.turnEnded
            ? "Advance during your turn."
            : undefined,
    });
  }
  return a;
}
export function spaceHint(s: GameState) {
  if (!atSpace(s)) return;
  const sites = count(s);
  return (
    (sites
      ? sites +
        " Extradimensional location" +
        (sites === 1 ? "" : "s") +
        " in play."
      : "No paths in play. Search with the act action.") +
    " Moving by encounter effect costs 1 horror."
  );
}
export function spaceModifier(
  s: GameState,
  token: string,
  hard: boolean,
  shroud: number,
) {
  switch (token) {
    case "skull":
      return -Math.min(hard ? Infinity : 5, count(s)) || 0;
    case "cultist":
      return 0;
    case "tablet":
      return hard ? -5 : -3;
    case "elder_thing":
      return -shroud * (hard ? 2 : 1) || 0;
  }
}
export function spaceTest(s: GameState, t: Test, success: boolean): Effect[] {
  const effects: Effect[] = [];
  if (t.source === S.steps)
    effects.push(
      success
        ? spaceEffect("move", {
            target: t.target,
            data: { skip: true, forced: t.variant === "encounterMove" },
          })
        : spaceEffect("leave", {
            target: S.steps,
            title: "shuffle",
            actor: "scenario",
          }),
    );
  if (!success && t.source === S.expanse)
    effects.push(
      effect("damage", { horror: Math.abs(t.margin || 0), source: S.expanse }),
    );
  if (!success && t.source === S.future)
    effects.push(
      effect("damage", { damage: Math.abs(t.margin || 0), source: S.future }),
    );
  return effects;
}
export function spaceAfter(
  s: GameState,
  t: Test,
  success: boolean,
  hard: boolean,
  canceled: boolean,
): Effect[] {
  const after: Effect[] = [];
  for (const token of t.tokens)
    if (token !== t.defiance) {
      if (token === "cultist" && (hard || (!success && !canceled)))
        after.push(
          spaceEffect("mill", { code: S.scenario, data: { move: true } }),
        );
      if (token === "tablet") {
        const yog = s.enemies.find((en) => en.code === S.yog);
        if (yog)
          after.push(effect("attack", { id: yog.id, source: S.scenario }));
      }
      if (
        token === "elder_thing" &&
        !success &&
        !canceled &&
        extradimensional(s.player.location)
      )
        after.push(
          spaceEffect("leave", {
            target: s.player.location,
            actor: "scenario",
          }),
        );
    }
  return after;
}
/** Resolving the revelation alone does not draw the card or trigger Surge.
 * Wormhole resolves the revelation. The cultist token only puts the card
 * into play. Multiple copies of a printed card occupy separate board slots. */
function materialize(
  s: GameState,
  code: string,
  r: SpaceRules,
  revelation = true,
) {
  const l = s.locations.find(
    (l) => !l.active && dimensionPrinting(l.code) === code,
  );
  if (!l) {
    r.log(s, "All copies of " + card(code).name + " are already in play.");
    return;
  }
  l.active = true;
  l.revealed = true;
  l.clues = r.locationClues(code, s.partyOrder.length);
  r.log(
    s,
    siteName(l.code) + " enters play with " + l.clues + " clues.",
    "story",
  );
  if (revelation) {
    if (code === S.cascade) r.front(s, effect("discardRandom", { code }));
    if (code === S.bridge) r.front(s, effect("gain", { amount: -2, code }));
    if (code === S.steps) {
      const pile = s.player.discard;
      for (let i = pile.length - 1; i >= 0; i--)
        if (hasTrait(pile[i].code, "Madness")) {
          r.receiveDraw(s, pile.splice(i, 1), false);
          break;
        }
    }
    if (code === S.door) {
      const pile = s.encounterDiscard;
      for (let i = pile.length - 1; i >= 0; i--)
        if (hasTrait(pile[i], "Hex")) {
          r.front(s, effect("revelation", { code: pile.splice(i, 1)[0] }));
          break;
        }
    }
  }
  return l.code;
}
function leave(s: GameState, code: string, r: SpaceRules, mode = "discard") {
  const l = board(s, code);
  if (!l?.active || code === S.start) return;
  l.active = false;
  l.revealed = false;
  l.clues = 0;
  l.reduction = 0;
  delete l.doom;
  for (const a of [...(l.attached || [])]) r.discardAttachment(s, a.id);
  // The mandatory move cannot be canceled. Removing the site first prevents
  // "leave this location" choices from recursively triggering during cleanup.
  const original = s.player.code;
  for (const p of living(s).filter((p) => p.location === code)) {
    r.focus(s, p.code);
    r.move(s, S.start, true, true, true, true);
  }
  r.focus(s, original);
  for (const en of s.enemies.filter((en) => en.location === code)) {
    en.location = S.start;
    r.enemyEntered(s, S.start, en.id);
  }
  if (mode === "shuffle") {
    s.encounterDeck.push(dimensionPrinting(code));
    r.shuffle(s, s.encounterDeck);
  } else if (mode !== "remove")
    s.encounterDiscard.push(dimensionPrinting(code));
  r.front(s, effect("engagement", { actor: "scenario" }));
  r.log(
    s,
    siteName(code) + " leaves play. Occupants return to Another Dimension.",
    "story",
  );
}
export function spaceLastClue(s: GameState, l: Location, r: SpaceRules) {
  if (l.active && dimensionPrinting(l.code) === S.cascade && !l.clues)
    r.front(s, spaceEffect("leave", { actor: "scenario", target: l.code }));
}
export function travelerEntered(
  s: GameState,
  en: Enemy | undefined,
  r: SpaceRules,
) {
  if (!en || en.code !== S.traveler || en.blanked) return;
  const l = board(s, en.location);
  if (l.clues) {
    l.clues--;
    spaceLastClue(s, l, r);
  }
  r.placeDoom(s, en);
}
export function spaceEntered(
  s: GameState,
  from: string,
  target: string,
  forced: boolean,
  r: SpaceRules,
) {
  if (!atSpace(s) || from === target) return;
  const effects: Effect[] = [];
  if (target === S.edge && s.act === 2)
    effects.push(effect("advanceAct", { actor: "scenario" }));
  if (forced)
    effects.push(
      effect("damage", { horror: 1, source: "0231" + (s.agenda + 1) }),
    );
  if (dimensionPrinting(from) === S.bridge && board(s, from).active)
    effects.push(spaceEffect("keep", { target: from }));
  if (effects.length) r.front(s, ...effects);
}
export function spaceAct(s: GameState, r: SpaceRules) {
  if (s.act === 1) {
    board(s, S.edge).active = true;
    s.act = 2;
    r.log(
      s,
      "The Edge of the Universe is now in play. Carry 2 clues to reach it.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    r.log(
      s,
      "Close the rift by spending clues at the Edge of the Universe.",
      "story",
    );
  } else if (s.act === 3) {
    s.act = 4;
    board(s, S.time).active = true;
    leave(s, S.edge, r, "remove");
    r.log(
      s,
      "A Tear Through Time opens. Each investigator needs 2 clues to resign.",
      "story",
    );
  }
}
export function spaceAgenda(s: GameState, r: SpaceRules) {
  const d = s.campaign.dunwich || {};
  if (s.agenda <= 3) {
    s.encounterDeck.push(...s.encounterDiscard.splice(0));
    r.shuffle(s, s.encounterDeck);
    const next = [
      spaceEffect("mill", {
        code: s.agenda === 2 ? S.past : S.future,
        actor: s.leadInvestigator,
        data: { reveal: true },
      }),
    ];
    if (s.agenda === 2 && d.studentsRescued === false)
      next.push(
        effect("damageGroup", {
          actor: "scenario",
          source: S.past,
          data: {
            effects: living(s).map((p) =>
              effect("damage", { source: S.past, horror: 1, actor: p.code }),
            ),
          },
        }),
      );
    if (s.agenda === 3 && Array.isArray(d.sacrificed) && d.sacrificed.length) {
      const difficulty = d.sacrificed.length;
      next.push(
        ...living(s).map((p) =>
          effect("test", {
            source: S.future,
            skill: "willpower",
            actor: p.code,
            difficulty,
            title: card(S.future).name,
          }),
        ),
      );
    }
    r.front(s, ...next);
  } else if (s.agenda === 4) {
    const target = board(s, S.edge).active ? S.edge : S.start;
    r.spawn(s, S.yog, target);
  } else {
    s.agenda = 4;
    const yog = s.enemies.find((en) => en.code === S.yog);
    if (yog)
      r.front(
        s,
        ...living(s).map((p) =>
          effect("attack", { actor: p.code, id: yog.id, source: S.end }),
        ),
      );
  }
}
export function spaceEncounter(s: GameState, c: string, r: SpaceRules) {
  if (!atSpace(s)) return false;
  if (extradimensional(c)) {
    materialize(s, c, r);
    return true;
  }
  switch (c) {
    case S.traveler: {
      const sites = dimensions(s);
      if (!sites.length) {
        s.encounterDiscard.push(c);
        r.log(s, "Interstellar Traveler finds no location and is discarded.");
      } else if (sites.length === 1) r.spawn(s, c, sites[0].code);
      else
        r.choice(
          s,
          card(c).name,
          "Choose an Extradimensional location for the Traveler.",
          sites.map((l) => ({
            id: l.code,
            label: siteName(l.code),
            detail: l.clues + " clues",
            effects: [spaceEffect("spawn", { code: c, target: l.code })],
          })),
        );
      break;
    }
    case S.seeker:
      r.spawn(s, c, S.start);
      break;
    case S.collapse: {
      const here = s.player.location;
      const extra = extradimensional(here);
      r.front(
        s,
        ...(extra
          ? [spaceEffect("leave", { target: here, actor: "scenario" })]
          : []),
        effect("damage", { source: c, damage: extra ? 1 : 2 }),
      );
      break;
    }
    case S.wormhole:
      r.front(
        s,
        spaceEffect("mill", { code: c, data: { reveal: true, move: true } }),
      );
      break;
    case S.expanse: {
      const n = count(s);
      if (!n) r.front(s, effect("surge"));
      else
        r.testStart(
          s,
          "treachery",
          "willpower",
          Math.min(n, 5),
          card(c).name,
          undefined,
          c,
        );
      break;
    }
    default:
      return false;
  }
  return true;
}
function dig(s: GameState, r: SpaceRules) {
  const top = s.encounterDeck.splice(0, 3);
  s.encounterDiscard.push(...top);
  const sites = [...new Set(top.filter(extradimensional))];
  if (!sites.length) {
    r.log(s, "No location was discarded by the act.");
    return;
  }
  r.choice(
    s,
    "Search for a path",
    "Resolve one of the discarded locations.",
    sites.map((code) => ({
      id: code,
      label: card(code).name,
      effects: [spaceEffect("resolve", { code })],
    })),
  );
}
function mill(s: GameState, e: Effect, r: SpaceRules) {
  const index = s.encounterDeck.findIndex(extradimensional);
  if (index < 0) {
    s.encounterDiscard.push(...s.encounterDeck.splice(0));
    r.log(s, "The encounter deck contains no location.");
    return;
  }
  s.encounterDiscard.push(...s.encounterDeck.splice(0, index));
  const code = s.encounterDeck.shift()!;
  // Place the follow-up move behind the entire revelation including any
  // nested draws, e.g. the most recent Hex at Dimensional Doorway.
  const site = s.locations.find(
    (l) => !l.active && dimensionPrinting(l.code) === code,
  );
  if (site && e.data?.move)
    r.front(
      s,
      spaceEffect("move", {
        target: site.code,
        data: { forced: e.code === S.wormhole },
      }),
    );
  materialize(s, code, r, !!e.data?.reveal);
}
/** Yog-Sothoth's optional reaction occurs after attack cancellation windows. */
export function yogReaction(s: GameState, e: Effect, r: SpaceRules) {
  const p = s.player;
  const max = Math.min(p.deck.length, card(S.yog).enemy_horror || 0);
  if (!max || e.data?.yog || e.data?.redirect) return false;
  r.choice(
    s,
    "Yog-Sothoth",
    "Discard cards from the top of your deck instead of taking that much horror. An empty deck drives you insane.",
    Array.from({ length: max + 1 }, (_, n) => ({
      id: String(n),
      label: n
        ? "Discard " + n + " · prevent " + n + " horror"
        : "Take the attack normally",
      detail: n === p.deck.length ? "You will be driven insane." : undefined,
      effects: [
        ...(n ? [spaceEffect("discardDeck", { amount: n })] : []),
        {
          ...e,
          data: {
            ...e.data,
            yog: true,
            substitute: n,
            dodgeAsked: true,
            counterAsked: true,
          },
        },
      ],
    })),
  );
  return true;
}
export function spaceHandler(s: GameState, e: Effect, r: SpaceRules) {
  const p = s.player;
  switch (e.source) {
    case "spaceSearch":
      return dig(s, r);
    case "spaceAdvance":
      r.front(
        s,
        effect("payGroup", {
          amount: gateCost(s),
          source: s.act === 3 ? S.edge : undefined,
        }),
        effect("advanceAct", { actor: "scenario" }),
      );
      break;
    case "resolve": {
      const i = s.encounterDiscard.lastIndexOf(e.code!);
      if (i >= 0) materialize(s, s.encounterDiscard.splice(i, 1)[0], r);
      break;
    }
    case "move":
      if (board(s, e.target!)?.active)
        r.move(
          s,
          e.target!,
          false,
          !!e.data?.skip,
          !!e.data?.skip,
          !!e.data?.forced,
        );
      break;
    case "leave":
      return leave(s, e.target!, r, e.title);
    case "mill":
      return mill(s, e, r);
    case "spawn":
      r.spawn(s, e.code!, e.target!);
      break;
    case "keep": {
      const l = board(s, e.target!);
      if (!l?.active) break;
      r.choice(
        s,
        siteName(l.code),
        "Keep this location in play with 1 additional doom, or discard it and return its occupants to Another Dimension.",
        [
          {
            id: "doom",
            label: "Place 1 doom",
            effects: [spaceEffect("doom", { target: l.code })],
          },
          {
            id: "discard",
            label: "Discard the location",
            effects: [
              spaceEffect("leave", { target: l.code, actor: "scenario" }),
            ],
          },
        ],
      );
      break;
    }
    case "doom": {
      const l = board(s, e.target!);
      if (l?.active) r.placeDoom(s, l);
      break;
    }
    case "door": {
      if (p.location !== S.door) break;
      const remove = spaceEffect("leave", {
        target: S.door,
        title: "shuffle",
        actor: "scenario",
      });
      if (p.resources < 2) r.front(s, remove);
      else
        r.choice(
          s,
          card(S.door).name,
          "Spend 2 resources or shuffle the Doorway into the encounter deck.",
          [
            {
              id: "pay",
              label: "Spend 2 resources",
              effects: [effect("gain", { amount: -2, code: S.door })],
            },
            {
              id: "shuffle",
              label: "Shuffle Dimensional Doorway away",
              effects: [remove],
            },
          ],
        );
      break;
    }
    case "discardDeck":
      r.discardTop(s, p, e.amount!);
      if (!p.deck.length) {
        p.mentalTrauma = Math.max(p.mentalTrauma, card(p.code).sanity || 7);
        const d = (s.campaign.dunwich ||= {});
        d.insane = [...(Array.isArray(d.insane) ? d.insane : []), p.code];
        s.campaign.notes.push(card(p.code).name + " was driven insane.");
        r.elimination(s, "defeated");
      }
      break;
  }
}
