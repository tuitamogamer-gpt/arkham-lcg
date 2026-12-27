import { card } from "./data";
import { hasTrait } from "./cards";
import { isHidden } from "./carcosaEncounters";
import {
  B,
  island,
  firstSide,
  secondSide,
  riseIsAct,
  riseDeck,
} from "./carcosaShores";
import type { AgendaSide } from "./carcosaShores";
import type { CarcosaRules } from "./carcosaEncounters";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Test,
} from "./types";

type Rules = CarcosaRules & {
  clearDoom(s: GameState): void;
  discardEnemy(s: GameState, en: Enemy): void;
  discardable(s: GameState): { id: string; code: string }[];
  finish(s: GameState, result: string): void;
  groupClues(s: GameState, at?: string): number;
};
const eff = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const rise = (source: string, extra: Partial<Effect> = {}) =>
  eff("rise", { source, actor: "scenario", ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const choose = (
  s: GameState,
  r: Rules,
  title: string,
  description: string,
  choices: Choice[],
) => {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, title, description, choices);
};
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const sides: AgendaSide[] = ["a", "c"];
const agendas = (s: GameState) => sides.filter((side) => !riseIsAct(s, side));
const opposite = (a: AgendaSide) => (a === "a" ? "c" : "a");
const counter = (a: AgendaSide) => (a === "a" ? "tide" : "ritual");
const label = (s: GameState, side: AgendaSide) =>
  `${s.rise![side]}${side} · ${card(riseDeck(s, side)).name}`;
export const riseThreshold = (s: GameState, a: AgendaSide) =>
  card(riseDeck(s, a)).doom || 0;
export const riseDoom = (s: GameState, a: AgendaSide) => s.rise![counter(a)];
const hill = (s: GameState, i: number) =>
  s.locations.find((l) => island[i].includes(l.code))!;
export function setupRise(s: GameState, r: Rules) {
  const mode = r.shuffle<"vortex" | "flood">(s, ["vortex", "flood"])[0];
  const selected = island.map((pair, i) =>
    i === 9
      ? mode === "flood"
        ? B.chapel
        : B.chapelClosed
      : i === 10
        ? mode === "vortex"
          ? B.tower
          : B.towerClosed
        : r.shuffle(s, [...pair])[0],
  );
  s.locations = s.locations.filter((l) => selected.includes(l.code));
  for (const [i, l] of s.locations.entries()) l.active = i < 6;
  s.rise = { mode, a: 1, c: 1, tide: 0, ritual: 0 };
  sync(s);
  r.log(s, "Two threats face the island. Watch both agenda decks.", "story");
}
function sync(s: GameState) {
  const x = s.rise!;
  s.agenda = x[firstSide(s)];
  s.act = x[secondSide(s)];
  s.doom = x.tide + x.ritual;
  const church = hill(s, 5);
  if (church)
    church.abbeyShroud = agendas(s).length === 2 && x.a !== x.c ? 2 : 0;
}
export function finishRise(s: GameState, result: string) {
  const below = result === "riseR1",
    above = result === "riseR2";
  const ledger = (s.campaign.carcosa ??= {});
  ledger.path = below ? "below" : above ? "above" : "lost";
  s.campaign.result = below || above ? result : "riseR3";
  s.campaign.notes.push(
    below
      ? "The investigators found the crossing beneath the rising waters."
      : above
        ? "The investigators found their way to Carcosa above the abbey."
        : "The sea and the sky swallowed the island before the investigators could escape.",
  );
}
export function riseObjectiveCheck(s: GameState, r: Rules) {
  const destination = riseIsAct(s, "a")
    ? B.chapel
    : riseIsAct(s, "c")
      ? B.tower
      : undefined;
  if (
    !destination ||
    !s.locations.some(
      (l) => l.code === destination && l.active && l.revealed && !l.clues,
    )
  )
    return;
  if (active(s).length && active(s).every((p) => p.location === destination))
    r.finish(s, destination === B.chapel ? "riseR1" : "riseR2");
}
function add(s: GameState, side: AgendaSide, r: Rules, n = 1) {
  if (riseIsAct(s, side) || n <= 0) return;
  s.rise![counter(side)] += n;
  sync(s);
  r.log(s, `${label(s, side)} receives ${n} doom.`, "bad");
  const pain = side === "a" ? B.wallPain : B.northPain;
  if (s.locations.some((l) => l.code === pain && l.revealed))
    r.front(
      s,
      ...active(s)
        .filter((p) => p.location === pain)
        .map((p) =>
          eff("damage", {
            actor: p.code,
            source: pain,
            damage: Number(side === "a"),
            horror: Number(side === "c"),
          }),
        ),
    );
}
function advance(s: GameState, side: AgendaSide, r: Rules) {
  const x = s.rise!,
    stage = x[side];
  if (riseIsAct(s, side)) return;
  if (stage === 3) {
    r.finish(s, "riseR3");
    return;
  }
  const other = opposite(side),
    code = riseDeck(s, side);
  r.clearDoom(s);
  x[counter(side)] = 0;
  x[side]++;
  sync(s);
  r.log(s, `${card(code).name} advances to ${label(s, side)}.`, "story");
  if (stage === 1) {
    const enemy = side === "a" ? B.terror : B.rift;
    s.encounterDeck.push(...s.encounterDiscard.splice(0), enemy, enemy);
    r.shuffle(s, s.encounterDeck);
    if (x[other] === 1) {
      const mark = riseDoom(s, other) >= 3 ? "doubt" : "conviction";
      const ledger = (s.campaign.carcosa ??= {});
      ledger[mark] = Number(ledger[mark] || 0) + 1;
      r.log(s, `Record 1 ${mark}.`, "story");
    }
  } else if (riseIsAct(s, side)) {
    r.log(s, `The ${side} agenda gives way to ${label(s, side)}.`, "good");
  } else {
    const target = hill(s, side === "a" ? 10 : 9);
    if (target.active) r.spawn(s, B.beast, target.code);
    else r.log(s, "The Beast of Aldebaran has no legal spawn location.", "bad");
    const slain = s.campaign.carcosa?.vipSlain;
    if (!Array.isArray(slain) || !slain.includes(B.ashleigh))
      r.spawn(s, B.ashleigh, B.porte);
  }
}
export function checkRiseAgenda(s: GameState, r: Rules, forced = false) {
  const shared = r.totalDoom(s) - s.doom;
  const due = agendas(s).filter(
    (a) => forced || riseDoom(s, a) + shared >= riseThreshold(s, a),
  );
  choose(
    s,
    r,
    "Black Stars Rise",
    "Choose an agenda to advance.",
    due.map((side) =>
      option(side, label(s, side), rise("advance", { target: side })),
    ),
  );
}
export function riseMovementBlocked(s: GameState, target: string, r: Rules) {
  if (!s.rise) return;
  if (
    target === B.church &&
    !hill(s, 5).revealed &&
    r.groupClues(s, hill(s, 4).code) < 3 * s.partyOrder.length
  )
    return `Gather ${3 * s.partyOrder.length} clues at Broken Steps to enter the Abbey Church.`;
  if (island[9].includes(target) && !s.rise.guide)
    return "Find a guide at the Cloister first.";
  if (island[10].includes(target) && !s.rise.key)
    return "Find the tower key at Knight’s Hall first.";
}
export const entrySource = (s: GameState, target?: string) =>
  s.rise && target === B.church ? hill(s, 4).code : undefined;
export function riseDiscoverBlocked(
  s: GameState,
  target: string,
  r: Rules,
  leavingHand?: string,
) {
  if (target === B.chapel && r.sanity(s, s.player) - s.player.horror > 3)
    return "Only investigators with at most 3 remaining sanity can discover clues in the Chapel.";
  if (target === B.tower && s.player.hand.some((c) => c.id !== leavingHand))
    return "Empty your hand to discover clues in the Abbey Tower.";
}
export function revealChurch(s: GameState, r: Rules) {
  for (const l of s.locations) l.active = true;
  r.log(
    s,
    "The church opens. The Cloister leads to a guide and Knight’s Hall to the tower key.",
    "story",
  );
}
export const riseActions = [
  "risePush",
  "riseShift",
  "riseHeal",
  "riseGuide",
  "riseKey",
  "riseFear",
  "riseDiscard",
  "riseParley",
];
type Action = {
  kind: string;
  label: string;
  target?: string;
  blocked?: string;
};
export function riseControls(s: GameState): Action[] {
  const x = s.rise;
  if (!x) return [];
  const actions: Action[] = [];
  const p = s.player,
    at = p.location;
  const required = s.partyOrder.length;
  const clues = active(s).reduce((n, p) => n + p.clues, 0);
  for (const side of agendas(s))
    if (x[side] < 3) {
      actions.push({
        kind: "risePush",
        target: side,
        label: `Place 1 doom on ${x[side]}${side} · ${required} group clue${required === 1 ? "" : "s"} · each ${side === "a" ? "gains 2 resources" : "draws 1 card"}`,
        blocked: s.flags["risePush_" + riseDeck(s, side)]
          ? "Used this round."
          : clues < required
            ? "Collect more clues."
            : undefined,
      });
    }
  if (at === B.porte && agendas(s).length === 2)
    for (const side of sides)
      if (riseDoom(s, side))
        actions.push({
          kind: "riseShift",
          target: side,
          label: `Move 1 doom from ${side} to ${opposite(side)} and place 2 clues · 2 actions`,
        });
  if (island[6].includes(at)) {
    const side = at === B.choirHeal ? "a" : "c",
      type = side === "a" ? "damage" : "horror";
    actions.push({
      kind: "riseHeal",
      target: side,
      label: `Place 1 doom on ${side} to heal 2 ${type}`,
      blocked: !p[type]
        ? "Nothing to heal."
        : s.flags.game_choir
          ? "Used this game."
          : riseIsAct(s, side)
            ? "That agenda is gone."
            : undefined,
    });
  }
  if (at === B.cloister && !x.guide)
    actions.push({
      kind: "riseGuide",
      label: "Parley · find a guide · willpower 3",
      blocked: hill(s, 7).clues ? "Collect all clues here first." : undefined,
    });
  if (at === B.hall && !x.key)
    actions.push({
      kind: "riseKey",
      label: "Investigate · find the key · agility",
      blocked: hill(s, 8).clues ? "Collect all clues here first." : undefined,
    });
  if (at === B.chapel)
    actions.push({ kind: "riseFear", label: "Take up to 3 horror" });
  if (at === B.tower)
    actions.push({
      kind: "riseDiscard",
      label: "Discard up to 3 cards",
      blocked: !p.hand.some(
        (c) => !card(c.code).subtype_code && !isHidden(c.code),
      )
        ? "There are no discardable cards in your hand."
        : undefined,
    });
  for (const en of s.enemies)
    if (en.code === B.rift && !en.blanked && en.location === at)
      actions.push({
        kind: "riseParley",
        target: en.id,
        label:
          "Parley · 1 doom on each agenda and 2 horror to discard Rift Seeker",
      });
  return actions;
}
export function riseAction(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: Rules,
) {
  const p = s.player,
    actor = p.code,
    code = p.location;
  if (kind === "risePush") {
    s.flags["risePush_" + riseDeck(s, target as AgendaSide)] = true;
    r.front(
      s,
      eff("payGroup", { amount: s.partyOrder.length }),
      rise("place", { target, data: { check: true } }),
      ...active(s).map((q) =>
        target === "a"
          ? eff("gain", { actor: q.code, amount: 2 })
          : eff("draw", { actor: q.code }),
      ),
    );
  } else if (kind === "riseShift") {
    const side = target as AgendaSide;
    if (!riseDoom(s, side) || agendas(s).length < 2) return;
    s.rise![counter(side)]--;
    hill(s, 0).clues += 2;
    add(s, opposite(side), r);
  } else if (kind === "riseHeal") {
    s.flags.game_choir = true;
    r.front(
      s,
      rise("place", { target }),
      eff("heal", {
        actor,
        damage: target === "a" ? 2 : 0,
        horror: target === "c" ? 2 : 0,
      }),
    );
  } else if (kind === "riseGuide")
    r.testStart(s, "parley", "willpower", 3, "Find a guide", code, code);
  else if (kind === "riseKey")
    r.testStart(
      s,
      "investigate",
      "agility",
      r.effectiveShroud(hill(s, 8)),
      "Find the tower key",
      code,
      code,
    );
  else if (kind === "riseFear" || kind === "riseDiscard") {
    const fear = kind === "riseFear",
      n = fear ? 3 : Math.min(3, r.discardable(s).length);
    if (n)
      r.choice(
        s,
        card(code).name,
        fear
          ? "How much horror do you take?"
          : "How many cards do you discard?",
        Array.from({ length: n }, (_, i) =>
          option(
            String(i + 1),
            String(i + 1),
            fear
              ? eff("damage", { source: code, horror: i + 1 })
              : eff("discardChoice", { amount: i + 1, title: card(code).name }),
          ),
        ),
      );
  } else if (kind === "riseParley")
    r.front(
      s,
      rise("both"),
      eff("damage", { actor, horror: 2, source: B.rift }),
      rise("discardRift", { id: target }),
    );
}
export function riseSymbol(s: GameState, token: string, hard: boolean) {
  if (token === "skull")
    return -(hard ? s.doom : Math.max(s.rise!.tide, s.rise!.ritual)) || 0;
  if (token === "tablet" || token === "cultist") return 0;
  if (token === "elder_thing") return hard ? -3 : -2;
}
export function riseFailure(
  s: GameState,
  t: Test | null | undefined,
  hard: boolean,
  p = s.player,
) {
  return hard
    ? s.enemies.some((en) => en.location === p.location && en.doom)
    : !!(
        t &&
        ["fight", "evade"].includes(t.kind) &&
        s.enemies.some((en) => en.id === t.target && en.doom)
      );
}
export function riseEncounter(s: GameState, c: string, r: Rules) {
  if (c === B.terror) {
    choose(
      s,
      r,
      card(c).name,
      "Choose a spawn location.",
      [hill(s, 0), hill(s, 9)]
        .filter((l) => l.active)
        .map((l) =>
          option(l.code, card(l.code).name, rise("terror", { target: l.code })),
        ),
    );
  } else if (c === B.rift) r.spawn(s, c, s.player.location, undefined, true);
  else if ([B.flood, B.worlds].includes(c))
    r.testStart(
      s,
      "treachery",
      c === B.flood ? "agility" : "willpower",
      3,
      card(c).name,
      undefined,
      c,
    );
  else return false;
  return true;
}
export function riseTestEffects(
  s: GameState,
  t: Test,
  success: boolean,
  hard: boolean,
) {
  const effects: Effect[] = [],
    x = s.rise!;
  if (success) {
    if (t.source === B.cloister) x.guide = true;
    if (t.source === B.hall) x.key = true;
    if (t.kind === "investigate" && t.target === B.rue && (t.margin || 0) <= 1)
      effects.push(rise("most"));
  } else if (t.source === B.flood)
    effects.push(
      eff("damage", { source: B.flood, damage: x.a }),
      rise("lose", { amount: x.a, actor: s.player.code }),
    );
  else if (t.source === B.worlds)
    effects.push(
      eff("damage", { source: B.worlds, horror: x.c }),
      eff("discardChoice", { amount: x.c, title: "Worlds Merge" }),
    );
  for (const token of t.tokens)
    if (token !== t.defiance) {
      if (token === "tablet" && (!success || (hard && (t.margin || 0) < 1)))
        effects.push(rise("both"));
      if (token === "elder_thing" && !success)
        effects.push(rise("byakhee", { actor: s.player.code }));
    }
  return effects;
}
export function resolveRise(s: GameState, e: Effect, r: Rules) {
  if (!s.rise) return;
  const p = s.player,
    side = e.target as AgendaSide;
  switch (e.source) {
    case "choose":
    case "most": {
      const options = agendas(s);
      const max = Math.max(...options.map((a) => riseDoom(s, a)));
      choose(
        s,
        r,
        "Black Stars Rise",
        e.source === "most"
          ? "Choose a tied agenda with the most doom."
          : "Choose an agenda to receive the doom.",
        options
          .filter((a) => e.source !== "most" || riseDoom(s, a) === max)
          .map((a) =>
            option(
              a,
              `${label(s, a)} · ${riseDoom(s, a)} / ${riseThreshold(s, a)} doom`,
              rise("place", { target: a, amount: e.amount, data: e.data }),
            ),
          ),
      );
      break;
    }
    case "place":
      if (e.data?.check) r.front(s, rise("check"));
      add(s, side, r, e.amount);
      break;
    case "both":
      r.front(s, ...agendas(s).map((a) => rise("place", { target: a })));
      break;
    case "check":
      checkRiseAgenda(s, r);
      break;
    case "advance":
      advance(s, side, r);
      break;
    case "lose":
      p.actions = Math.max(0, p.actions - (e.amount || 1));
      break;
    case "steps": {
      const omen = e.code === B.omen;
      const discarded = [...s.encounterDiscard]
        .reverse()
        .find(
          (c) =>
            card(c).type_code === (omen ? "treachery" : "enemy") &&
            hasTrait(c, omen ? "Omen" : "Cultist"),
        );
      const options: Choice[] = [];
      if (omen && p.actions)
        options.push(
          option("lose", "Lose 1 action", rise("lose", { actor: p.code })),
        );
      if (
        !omen &&
        p.assets.some(
          (a) => card(a.code).type_code === "asset" && !card(a.code).permanent,
        )
      )
        options.push(
          option(
            "discard",
            "Discard an asset",
            eff("discardAssetChoice", { code: e.code }),
          ),
        );
      if (discarded)
        options.push(
          option(
            "draw",
            `Draw ${card(discarded).name}`,
            rise("redraw", { actor: p.code, code: discarded }),
          ),
        );
      choose(
        s,
        r,
        card(e.code!).name,
        "Choose a consequence of entering Broken Steps.",
        options,
      );
      break;
    }
    case "redraw": {
      const index = s.encounterDiscard.lastIndexOf(e.code!);
      if (index >= 0) {
        s.encounterDiscard.splice(index, 1);
        r.front(s, eff("revelation", { code: e.code }));
      }
      break;
    }
    case "terror":
      r.spawn(s, B.terror, e.target);
      break;
    case "rift":
      r.choice(s, card(B.rift).name, "Choose the consequence of this attack.", [
        option(
          "harm",
          "Take 1 additional damage and 1 horror",
          eff("damage", { damage: 1, horror: 1, source: B.rift }),
        ),
        option("doom", "Place 1 doom on each agenda", rise("both")),
      ]);
      break;
    case "discardRift": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (en) r.discardEnemy(s, en);
      break;
    }
    case "byakhee": {
      const codes = [
        ...new Set(
          [...s.encounterDeck, ...s.encounterDiscard].filter(
            (c) => card(c).type_code === "enemy" && hasTrait(c, "Byakhee"),
          ),
        ),
      ];
      if (!codes.length) r.shuffle(s, s.encounterDeck);
      else
        choose(
          s,
          r,
          "Black Stars Rise",
          "Choose a Byakhee enemy to draw.",
          codes.map((c) =>
            option(c, card(c).name, rise("draw", { actor: p.code, code: c })),
          ),
        );
      break;
    }
    case "draw": {
      const deck = s.encounterDiscard.includes(e.code!)
        ? s.encounterDiscard
        : s.encounterDeck;
      const i = deck.lastIndexOf(e.code!);
      if (i >= 0) deck.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      r.front(s, eff("revelation", { code: e.code }));
      break;
    }
  }
}
