import { card, plain } from "./data";
import { hasTrait } from "./cards";
import { allyBlanked, resourceBlocked } from "./dunwichEncounters";
import { MUSEUM as M, EXHIBITS } from "./museumBoard";
import {
  awardStory,
  type ScholarRuntime,
  type ScholarControl,
} from "./dunwichScholar";
import type {
  Effect,
  GameState,
  Investigator,
  Enemy,
  Location,
  Test,
} from "./types";

const effect = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "museum",
  source,
  ...extra,
});
const site = (s: GameState, at = s.player.location) =>
  s.locations.find((l) => l.code === at)!;
const team = (s: GameState) => [s.player, ...s.companions];
const active = (s: GameState) => team(s).filter((p) => p.status === "active");
export const horror = (s: GameState) =>
  s.enemies.find((e) => e.code === M.horror);
export const shadowBonus = (en: Enemy) =>
  en.code === M.horror ? en.shadow || 0 : 0;
const hasGuide = (p: Investigator, code: string) =>
  p.assets.some((a) => a.code === code && !allyBlanked(p, a.code));

export function setupMuseum(s: GameState, r: ScholarRuntime) {
  const omit = [
    r.random(s) < 0.5 ? M.search : M.peek,
    r.random(s) < 0.5 ? M.resources : M.cards,
  ];
  const offices = s.locations.filter(
    (l) => !omit.includes(l.code) && !EXHIBITS.includes(l.code),
  );
  const deck = r.shuffle(
    s,
    EXHIBITS.filter((c) => c !== M.restricted),
  );
  // Make a long enough search possible without leaking which slot holds
  // the Restricted Hall. Unplaced locations are inactive and inaccessible.
  deck.splice(3 + Math.floor(r.random(s) * 3), 0, M.restricted);
  s.museum = { exhibits: [...deck] };
  s.locations = [
    ...offices,
    ...deck.map((c) => ({ ...site(s, c), active: false })),
  ];
}

export const museumOfficeCost = (p: Investigator) =>
  hasGuide(p, M.adam) ? 1 : 2;
export const museumActions = [
  "museumDoor",
  "museumGuard",
  "museumExhibit",
  "museumOffice",
  "museumTome",
];
export function museumControls(s: GameState): ScholarControl[] {
  const choices: ScholarControl[] = [];
  for (const a of s.player.assets)
    if (a.code === M.book)
      choices.push({
        kind: "museumTome",
        target: a.id,
        label: "The Necronomicon · gain 2 resources · 1 action",
      });
  if (!s.museum) return choices;
  const at = s.player.location;
  if (s.act === 1) {
    choices.push({
      kind: "museumGuard",
      label: "Alert the guard · spend 2 group clues · Fast",
      fast: true,
    });
    if (at === M.entrance)
      choices.push({
        kind: "museumDoor",
        label: "Break down the door · combat (5) · 1 action",
      });
  }
  if (at === M.halls && site(s).revealed)
    choices.push({
      kind: "museumExhibit",
      label: `Open an Exhibit Hall · ${s.partyOrder.length} clues here · ${s.museum.exhibits.length} left · 1 action`,
    });
  if ([M.search, M.peek].includes(at)) {
    const cost = museumOfficeCost(s.player);
    choices.push({
      kind: "museumOffice",
      label: `Security Office · ${at === M.search ? "search your top 6 cards" : "inspect an exhibit"} · ${cost} action${cost === 1 ? "" : "s"}`,
    });
  }
  return choices;
}
export function museumBlocked(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: ScholarRuntime,
) {
  if (!museumControls(s).some((c) => c.kind === kind && c.target === target))
    return "That museum ability is unavailable.";
  switch (kind) {
    case "museumGuard":
      if (r.groupClues(s) < 2) return "Spend 2 clues as a group.";
      break;
    case "museumTome":
      if (s.player.location === M.entrance || resourceBlocked(s))
        return "You cannot gain resources.";
      if (s.player.threats.includes("12012"))
        return "You cannot trigger other assets.";
      break;
    case "museumExhibit":
      if (!s.museum?.exhibits.length) return "The Exhibit deck is empty.";
      if (r.groupClues(s, M.halls) < s.partyOrder.length)
        return "You need 1 clue per investigator here.";
      break;
    case "museumOffice":
      if (s.player.flags.museumOffice) return "Limit once per turn.";
      if (s.player.location === M.search && !s.player.deck.length)
        return "Your deck is empty.";
      if (
        s.player.location === M.peek &&
        !s.museum?.exhibits.length &&
        !unseen(s).length
      )
        return "No hidden exhibits remain.";
      break;
  }
  return null;
}
export function museumInvestigationBlocked(
  s: GameState,
  l: Location,
  p = s.player,
) {
  if (l.code === M.resources && p.resources <= 4)
    return "Investigating here requires 5 or more resources.";
  if (l.code === M.cards && p.hand.length <= 4)
    return "Investigating here requires 5 or more cards in hand.";
  if (l.code === M.restricted && horror(s)?.location === M.restricted)
    return "Hunting Horror prevents investigating the Restricted Hall.";
  return null;
}
const unseen = (s: GameState) =>
  s.locations.filter(
    (l) => l.active && !l.revealed && EXHIBITS.includes(l.code),
  );

export function performMuseum(s: GameState, kind: string, r: ScholarRuntime) {
  switch (kind) {
    case "museumGuard":
      r.front(s, { kind: "payGroup", amount: 2 }, { kind: "advanceAct" });
      break;
    case "museumDoor":
      r.testStart(
        s,
        "ability",
        "combat",
        5,
        "Break down the door",
        M.halls,
        M.door,
      );
      break;
    case "museumTome":
      r.front(s, { kind: "gain", amount: 2 });
      break;
    case "museumExhibit": {
      const c = s.museum!.exhibits.shift();
      if (!c) break;
      site(s, c).active = true;
      r.log(
        s,
        "An unrevealed Exhibit Hall opens off the Museum Halls.",
        "story",
      );
      break;
    }
    case "museumOffice": {
      s.player.flags.museumOffice = true;
      s.flags.game_lastDeckLook = s.nextId;
      if (s.player.location === M.search) {
        const cards = s.player.deck.slice(0, 6);
        if (cards.length)
          r.choice(
            s,
            "Security Office",
            "Choose one of the top 6 cards to add to your hand. Shuffle the remaining cards back into your deck.",
            cards.map((c) => ({
              id: c.id,
              label: card(c.code).name,
              detail: card(c.code).subname,
              effects: [{ kind: "takeSearch", id: c.id }],
            })),
          );
      } else {
        const next = s.museum!.exhibits[0];
        const targets = unseen(s);
        r.choice(
          s,
          "Security Office",
          "Choose an exhibit to inspect without revealing it.",
          [
            ...targets.map((l) => ({
              id: l.code,
              label: `Exhibit Hall ${exhibitNumber(s, l.code)}`,
              effects: [effect("peek", { code: l.code })],
            })),
            ...(next
              ? [
                  {
                    id: "deck",
                    label: "Top card of the Exhibit deck",
                    effects: [effect("peek", { code: next })],
                  },
                ]
              : []),
          ],
        );
      }
      break;
    }
  }
}
export const exhibitNumber = (s: GameState, c: string) =>
  s.locations
    .filter((l) => l.active && EXHIBITS.includes(l.code))
    .findIndex((l) => l.code === c) + 1;
function guide(s: GameState, code: string, r: ScholarRuntime) {
  const investigators = active(s);
  if (!investigators.length) return;
  r.choice(
    s,
    card(code).name,
    "Choose an investigator to take control of this ally.",
    investigators.map((p) => ({
      id: p.code,
      label: card(p.code).name,
      effects: [effect("guide", { actor: p.code, code })],
    })),
  );
}
export function museumGuideLeft(s: GameState, r: ScholarRuntime) {
  const code = s.museum?.guide;
  if (!code || team(s).some((p) => p.assets.some((a) => a.code === code)))
    return;
  delete s.museum!.guide;
  for (const p of team(s)) {
    p.hand = p.hand.filter((c) => c.code !== code);
    p.discard = p.discard.filter((c) => c.code !== code);
    p.deck = p.deck.filter((c) => c.code !== code);
  }
  s.bag.push("tablet");
  const d = (s.campaign.dunwich ??= {});
  d.museumTablets = Number(d.museumTablets || 0) + 1;
  r.log(
    s,
    `${card(code).name} leaves play. One tablet is added to the chaos bag for the rest of this campaign.`,
    "bad",
  );
}
export function advanceMuseumAct(s: GameState, r: ScholarRuntime) {
  if (s.act === 1) {
    s.act = 2;
    r.revealLocation(s, M.halls);
    if (!s.museum!.broken) guide(s, M.adam, r);
    r.log(
      s,
      s.museum!.broken
        ? "The entrance is broken. The guard flees."
        : "The guard opens the museum.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    if (s.museum!.broken) guide(s, M.harold, r);
    r.front(s, effect("restricted"));
  } else {
    r.choice(
      s,
      "The Necronomicon",
      "The Restricted Hall has no clues left. Decide what to do with the book.",
      [
        {
          id: "destroy",
          label: "Destroy the book",
          effects: [effect("finish", { target: "museumR1" })],
        },
        {
          id: "keep",
          label: "Keep it safe",
          effects: [effect("chooseBearer")],
        },
      ],
    );
  }
}
export function sweepMuseum(s: GameState, r: ScholarRuntime) {
  museumGuideLeft(s, r);
  if (
    s.status === "playing" &&
    s.act === 3 &&
    !s.flags.game_bookDecision &&
    !site(s, M.restricted).clues &&
    !s.queue.some((e) => e.kind === "museum" && e.source === "restricted")
  ) {
    s.flags.game_bookDecision = true;
    r.front(s, { kind: "advanceAct", actor: "scenario" });
  }
}
export function enteredMuseum(s: GameState, c: string, r: ScholarRuntime) {
  if (c === M.athabaskan) r.front(s, { kind: "forcedEndTurn", code: c });
  if (c === M.nature)
    r.front(
      s,
      { kind: "discardRandom", code: c },
      { kind: "discardRandom", code: c },
    );
  if (c === M.restricted && s.act === 2) r.front(s, { kind: "advanceAct" });
}

/** Keep the attachment with the enemy when it leaves play. Moving it in play
 * is not a spawn and cannot increase the attachment's resources. */
export function attachShadow(s: GameState, en: Enemy, r: ScholarRuntime) {
  if (!s.museum || en.code !== M.horror) return;
  en.shadow = s.museum.shadow = (s.museum.shadow ?? -1) + 1;
  s.museum.void = false;
  r.log(
    s,
    en.shadow
      ? `Shadow-spawned now has ${en.shadow} resources.`
      : "Shadow-spawned attaches to Hunting Horror.",
    "bad",
  );
}
export function horrorLeaves(s: GameState, en: Enemy, r: ScholarRuntime) {
  if (!s.museum || en.code !== M.horror || en.blanked) return false;
  s.museum.void = true;
  s.museum.shadow = en.shadow || 0;
  r.log(s, "Hunting Horror enters the void with Shadow-spawned.");
  return true;
}
function summon(s: GameState, at: string, r: ScholarRuntime, engage = false) {
  if (horror(s)) return;
  const found =
    s.encounterDeck.includes(M.horror) ||
    s.encounterDiscard.includes(M.horror) ||
    !!s.museum?.void;
  if (!found) return;
  s.encounterDeck = s.encounterDeck.filter((c) => c !== M.horror);
  s.encounterDiscard = s.encounterDiscard.filter((c) => c !== M.horror);
  r.shuffle(s, s.encounterDeck);
  r.spawn(s, M.horror, at);
  const en = horror(s);
  if (engage && en) r.engageEnemy(s, en, s.player.code);
}
export function advanceMuseumAgenda(s: GameState, r: ScholarRuntime) {
  if (s.agenda > 3) {
    s.agenda = 3;
    for (const p of team(s)) {
      if (p.status === "resigned") continue;
      p.status = "defeated";
      p.turnEnded = true;
      p.physicalTrauma++;
    }
    r.finish(s, "museumLost");
    return;
  }
  const en = horror(s);
  if (en) r.placeDoom(s, en);
  else {
    summon(s, M.halls, r);
    s.encounterDeck = r.shuffle(s, [
      ...s.encounterDeck,
      ...s.encounterDiscard.splice(0),
    ]);
  }
}
export function museumEnemyPhase(s: GameState, r: ScholarRuntime) {
  const en = horror(s);
  if (!en || en.blanked) return;
  const [token] = r.drawTokens(s, 1);
  const ready = [
    "skull",
    "cultist",
    "tablet",
    "elder_thing",
    "auto_fail",
  ].includes(token);
  if (ready) en.exhausted = false;
  r.log(
    s,
    `Hunting Horror reveals ${token?.replaceAll("_", " ")}${ready ? " and readies" : ""}.`,
  );
}
export function museumSymbol(
  s: GameState,
  token: string,
  p: Investigator,
  hard: boolean,
) {
  const here = horror(s)?.location === p.location;
  if (token === "skull") return -(1 + Number(hard) + (here ? 2 : 0));
  if (token === "cultist") return hard ? -3 : -1;
  if (token === "tablet") return hard ? -4 : -2;
  if (token === "elder_thing") return hard ? -5 : -3;
  return undefined;
}
export function museumTokenEffects(
  s: GameState,
  t: Test,
  hard: boolean,
): Effect[] {
  if (t.defiance === "tablet") return [];
  return t.tokens
    .filter((c) => c === "tablet")
    .flatMap(() => {
      if (!hard) return [{ kind: "dropClue", source: M.scenario }];
      const en = horror(s);
      return en?.location === s.player.location
        ? [{ kind: "attack", id: en.id, source: M.scenario }]
        : [];
    });
}
export function museumFailure(s: GameState, t: Test): Effect[] {
  const effects: Effect[] = [];
  if (s.museum)
    for (const token of t.tokens) {
      if (token === t.defiance) continue;
      if (token === "cultist") effects.push(effect("summon"));
      if (token === "elder_thing")
        effects.push({ kind: "discardAssetChoice", code: M.scenario });
    }
  if (t.kind === "investigate") {
    if (t.target === M.medusa)
      effects.push({ kind: "discardAssetChoice", code: M.medusa });
    if (t.target === M.egyptian) effects.push(effect("lose", { amount: 1 }));
    if (t.target === M.dead)
      effects.push({ kind: "damage", horror: 1, source: M.dead });
  }
  if (t.source === M.passage) effects.push(effect("passage"));
  if (t.source === M.ephemeral)
    effects.push(effect("lose", { amount: Math.abs(t.margin || 0) }));
  return effects;
}
export function encounterMuseum(s: GameState, c: string, r: ScholarRuntime) {
  const en = horror(s);
  switch (c) {
    case M.stalked:
      if (!en) r.front(s, { kind: "surge" });
      else {
        en.exhausted = false;
        en.location = s.player.location;
        r.engageEnemy(s, en, s.player.code);
        r.front(
          s,
          ...active(s)
            .filter((p) => p.location === s.player.location)
            .map((p) => ({
              kind: "attack",
              actor: p.code,
              id: en.id,
              source: c,
            })),
        );
      }
      return true;
    case M.passage:
    case M.ephemeral:
      r.testStart(
        s,
        "treachery",
        c === M.passage ? "willpower" : "intellect",
        c === M.passage && en?.location === s.player.location ? 5 : 3,
        card(c).name,
        undefined,
        c,
      );
      return true;
    case M.slither:
      if (en) r.placeDoom(s, en);
      else summon(s, s.player.location, r, true);
      return true;
    default:
      return false;
  }
}
export function resolveMuseum(s: GameState, e: Effect, r: ScholarRuntime) {
  switch (e.source) {
    case "guide":
      s.player.assets.push({
        ...r.instance(s, e.code!),
        damage: 0,
        horror: 0,
        exhausted: false,
        uses: 0,
      });
      s.museum!.guide = e.code;
      break;
    case "peek": {
      const c = card(e.code!);
      r.choice(
        s,
        c.subname || c.name,
        `Shroud ${c.shroud} · ${c.clues || 0} clues per investigator. ${plain(c.text)}`,
        [{ id: "done", label: "Leave it unrevealed", effects: [] }],
      );
      break;
    }
    case "break":
      s.museum!.broken = true;
      advanceMuseumAct(s, r);
      break;
    case "restricted": {
      const en = horror(s);
      if (!en) summon(s, M.restricted, r);
      else {
        en.exhausted = false;
        en.engaged = false;
        delete en.engagedWith;
        en.location = M.restricted;
        r.front(s, { kind: "engagement" });
      }
      break;
    }
    case "summon":
      summon(s, s.player.location, r);
      break;
    case "lose": {
      const amount = Math.min(s.player.actions, e.amount || 0);
      s.player.actions -= amount;
      r.log(s, `Lost ${amount} action${amount === 1 ? "" : "s"}.`, "bad");
      break;
    }
    case "passage": {
      const hits: Record<string, { damage: number; horror: number }> = {
        [s.player.code]: { damage: 1, horror: 0 },
      };
      for (const a of s.player.assets)
        if (hasTrait(a.code, "Ally")) hits[a.id] = { damage: 1, horror: 0 };
      r.choice(s, card(M.passage).name, "Choose what to lose.", [
        {
          id: "discard",
          label: "Discard the top 5 cards of your deck",
          effects: [effect("discard")],
        },
        {
          id: "damage",
          label: "Take 1 direct damage and deal 1 damage to each Ally",
          effects: [
            {
              kind: "applyDamage",
              source: M.passage,
              data: { allocations: hits },
            },
          ],
        },
      ]);
      break;
    }
    case "discard":
      r.discardTop(s, s.player, 5);
      break;
    case "chooseBearer":
      r.choice(
        s,
        "Keep the Necronomicon",
        "Choose whose deck the book will join.",
        active(s).map((p) => ({
          id: p.code,
          label: card(p.code).name,
          effects: [effect("finish", { actor: p.code, target: "museumR2" })],
        })),
      );
      break;
    case "finish":
      r.finish(s, e.target!);
      break;
  }
}
export function finishMuseum(s: GameState, result: string, r: ScholarRuntime) {
  museumGuideLeft(s, r);
  const d = (s.campaign.dunwich ??= {});
  d.museumResult = result;
  d.museumDoorBroken = !!s.museum?.broken;
  d.necronomiconDestroyed = result === "museumR1";
  d.necronomiconKept = result === "museumR2";
  if (d.necronomiconKept) awardStory(s, s.player.code, M.book);
  s.campaign.notes.push(
    d.necronomiconKept
      ? `${card(s.player.code).name} kept the Necronomicon safe.`
      : d.necronomiconDestroyed
        ? "The investigators destroyed the Necronomicon."
        : result === "museumLost"
          ? "The investigators were driven out of the museum."
          : "The Necronomicon was left in the museum.",
  );
}
