import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Test,
  Skill,
} from "./types";

/** Guardian and Survivor player cards from the six Dunwich chapter packs. */
export const FIELD = {
  aid: "02105",
  xavier: "02106",
  oops: "02113",
  extinguisher: "02114",
  flare: "02115",
  bandolier: "02147",
  stand: "02148",
  newspaper: "02155",
  lure: "02156",
  prepared: "02184",
  eye: "02185",
  rise: "02192",
  scrapper: "02193",
  bleeds: "02225",
  springfield: "02226",
  horse: "02234",
  instinct: "02235",
  leadership: "02260",
  worse: "02261",
  chance: "02270",
  stroke: "02271",
  blow: "02299",
  slayer: "02300",
  gun: "02301",
  aquinnah: "02308",
  again: "02309",
};
const F = FIELD;
const fx = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const fieldEffect = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => fx("field", { source, ...extra });
export const keenEye = (s: GameState) =>
  s.player.assets.some((a) => a.code === F.eye);
export const keenActions = ["keenMind", "keenFight"];
export type FieldRules = {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: {
      id: string;
      label: string;
      effects: Effect[];
      detail?: string;
    }[],
  ): void;
  log(s: GameState, text: string, tone?: "good" | "bad" | "story"): void;
  party(s: GameState): Investigator[];
  eventFightTargets(s: GameState): Enemy[];
  playableEvents(p: Investigator): Instance[];
  canPayWindow(
    s: GameState,
    p: Investigator,
    code: string,
    base: number,
  ): boolean;
  shuffle<T>(s: GameState, arr: T[]): T[];
  makeRoom(s: GameState, code: string, continuation: Effect): boolean;
  equip(s: GameState, id: string): void;
  damageTargets(s: GameState): { id: string; label: string; damage: number }[];
  discardEnemy(s: GameState, en: Enemy, defeated?: boolean): void;
  engaged(s: GameState): Enemy[];
  exile(s: GameState, p: Investigator, c: Instance): void;
  mayParticipate(s: GameState, actor: string): boolean;
  spend(s: GameState, n: number): void;
  distance(s: GameState, a: string, b: string): number;
  availableConnections(s: GameState, from: string): string[];
  barricaded(s: GameState, en: Enemy, code: string): boolean;
};
const team = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const here = (s: GameState) =>
  team(s).filter((p) => p.location === s.player.location);
const eligibleAlly = (s: GameState, c: Instance) =>
  hasTrait(c.code, "Ally") &&
  card(c.code).type_code === "asset" &&
  !card(c.code).subtype_code &&
  (!card(c.code).is_unique ||
    !team(s).some((p) =>
      p.assets.some((a) => card(a.code).name === card(c.code).name),
    ));
export const chanceTargets = (s: GameState) =>
  team(s).flatMap((owner) =>
    owner.discard.filter((c) => eligibleAlly(s, c)).map((c) => ({ owner, c })),
  );
export function fieldBlock(s: GameState, code: string, r: FieldRules) {
  if (code === F.aid && !r.damageTargets(s).length)
    return "No investigator or Ally here can heal damage.";
  if (code === F.stand && here(s).length < 2)
    return "Choose another investigator at your location.";
  if (code === F.prepared && !s.player.deck.length)
    return "Your deck is empty.";
  if (code === F.slayer && !r.eventFightTargets(s).length)
    return "No enemy here can be attacked.";
  if (code === F.chance && !chanceTargets(s).length)
    return "No Ally asset is available in a discard pile.";
  if (
    code === F.flare &&
    !r.eventFightTargets(s).length &&
    !team(s).some((p) => p.deck.length)
  )
    return "No enemy to fight or deck to search.";
  return null;
}

export function keenBoost(s: GameState, skill: Skill) {
  const key = "keen_" + s.phase + "_" + skill;
  s.player.flags[key] = Number(s.player.flags[key] || 0) + 1;
}
export const keenValue = (s: GameState, p: Investigator, skill: Skill) =>
  Number(p.flags["keen_" + s.phase + "_" + skill] || 0);
function allyAction(s: GameState, e: Effect, r: FieldRules) {
  const owner = team(s).find((q) => q.code === e.target);
  const flare = e.code === F.flare;
  const pile = flare ? owner?.deck : owner?.discard;
  const c = pile?.find((c) => c.id === e.id);
  if (!owner || !c || !pile || !eligibleAlly(s, c)) return;
  if (r.makeRoom(s, c.code, e)) return;
  pile.splice(pile.indexOf(c), 1);
  // Equip through the ordinary asset path. This also runs "enters play"
  // abilities, includes no play cost, and preserves the card's physical id.
  s.player.hand.push(c);
  r.equip(s, c.id);
  const ally = s.player.assets.find((a) => a.id === c.id);
  if (ally) {
    if (owner.code !== s.player.code) ally.borrowedFrom = owner.code;
    if (e.code === F.chance) ally.temporaryAlly = true;
  }
}
function flareChoice(s: GameState, e: Effect, r: FieldRules) {
  const attacks = r.eventFightTargets(s).map((en) => ({
    id: en.id,
    label: "Fight " + card(en.code).name + " · +3 combat, +2 damage",
    effects: [
      fx("eventFight", {
        target: en.id,
        source: F.flare,
        amount: 3,
        data: { extra: 2 },
      }),
      fx("exileEvent", { id: e.id }),
    ],
  }));
  const searches = team(s)
    .filter((p) => p.deck.length)
    .map((p) => ({
      id: p.code,
      label:
        "Search the top 9 cards of " +
        card(p.code).name +
        "’s deck for an Ally",
      effects: [
        // The search mode is a normal Play action. The fight mode is safe.
        ...(!e.data?.fast && r.engaged(s).length
          ? [
              fx("orderAttacks", {
                source: "opportunity",
                data: { ids: r.engaged(s).map((en) => en.id) },
              }),
            ]
          : []),
        fieldEffect("searchAlly", { target: p.code }),
        fx("exileEvent", { id: e.id }),
        fieldEffect("shuffle", { target: p.code }),
      ],
    }));
  if (attacks.length + searches.length)
    r.choice(s, "Flare", "Choose one effect. Exile Flare after it resolves.", [
      ...attacks,
      ...searches,
    ]);
}
function offerBleeds(s: GameState, e: Effect, r: FieldRules) {
  const c = r.playableEvents(s.player).find((c) => c.code === F.bleeds);
  if (
    !c ||
    !e.amount ||
    !r.canPayWindow(s, s.player, c.code, 1) ||
    !r.mayParticipate(s, s.player.code)
  )
    return;
  const friends = here(s).filter((p) => p.horror > 0);
  if (!friends.length) return;
  r.choice(
    s,
    card(c.code).name,
    "Pay 1 resource after defeating a Monster to heal " +
      e.amount +
      " horror from each investigator here.",
    [
      {
        id: "play",
        label: "Heal each investigator",
        effects: [
          fx("payEvent", { id: c.id, amount: 1 }),
          ...friends.map((q) =>
            fx("heal", { horror: e.amount, actor: q.code }),
          ),
          fx("finishLimbo", { data: { ids: [c.id] } }),
        ],
      },
      { id: "skip", label: "Decline", effects: [] },
    ],
  );
}
export function offerWorse(s: GameState, e: Effect, r: FieldRules) {
  const p = s.player;
  if (e.data?.worse || !r.mayParticipate(s, p.code)) return false;
  const c = r.playableEvents(p).find((c) => c.code === F.worse);
  if (!c || !r.canPayWindow(s, p, c.code, 0)) return false;
  const damage = e.damage || 0,
    horror = e.horror || 0;
  const choices = [];
  for (let n = Math.min(5, damage + horror); n > 0; n--)
    for (let d = Math.min(damage, n); d >= 0; d--) {
      const h = n - d;
      if (h > horror) continue;
      choices.push({
        id: d + "-" + h,
        label:
          "Cancel " +
          [d && d + " damage", h && h + " horror"]
            .filter(Boolean)
            .join(" and ") +
          " · gain " +
          n +
          " resources",
        effects: [
          fx("payEvent", { id: c.id, amount: 0 }),
          fx("gain", { amount: n, code: c.code }),
          fx("finishLimbo", { data: { ids: [c.id] } }),
          { ...e, damage: damage - d, horror: horror - h },
        ],
      });
    }
  r.choice(
    s,
    card(F.worse).name,
    "Cancel up to 5 damage and horror just dealt to you.",
    [
      ...choices,
      {
        id: "skip",
        label: "Decline",
        effects: [{ ...e, data: { ...e.data, worse: true } }],
      },
    ],
  );
  return true;
}
function strokeOfLuck(s: GameState, e: Effect, r: FieldRules) {
  const t = s.queue.find(
    (item) => item.kind === "resumeTest" && item.actor === s.player.code,
  )?.data?.test as Test | undefined;
  const c =
    s.player.hand.find((c) => c.id === e.id) ||
    s.limbo?.find(
      (c) => c.id === e.id && c.owner === s.player.code && !c.bottomOf,
    );
  if (
    !t ||
    !c ||
    t.autoSuccess ||
    !t.committed.includes(c.id) ||
    t.tokens.includes("auto_fail") ||
    t.autoFail
  )
    return;
  if (!e.data?.accepted) {
    r.choice(
      s,
      "Stroke of Luck",
      "Exile this skill to make the test automatically successful?",
      [
        {
          id: "exile",
          label: "Exile Stroke of Luck",
          effects: [{ ...e, data: { accepted: true } }],
        },
        { id: "skip", label: "Keep the current result", effects: [] },
      ],
    );
    return;
  }
  s.player.hand = s.player.hand.filter((x) => x.id !== c.id);
  s.limbo = s.limbo?.filter((x) => x.id !== c.id);
  t.committed = t.committed.filter((id) => id !== c.id);
  r.exile(s, s.player, c);
  t.difficulty = 0;
  t.autoSuccess = t.success = true;
}
function tryAgain(s: GameState, e: Effect, r: FieldRules) {
  const a = s.player.assets.find((a) => a.id === e.id && !a.exhausted);
  if (!a || !r.mayParticipate(s, s.player.code)) return;
  const candidates = (s.limbo || []).filter(
    (c) =>
      c.owner === s.player.code &&
      !c.bottomOf &&
      !c.returnToDeck &&
      !c.locked &&
      (e.data?.ids as string[]).includes(c.id),
  );
  if (!candidates.length) return;
  r.choice(
    s,
    card(F.again).name,
    "Exhaust to return a skill you committed to the failed test to your hand.",
    [
      ...candidates.map((c) => ({
        id: c.id,
        label: "Recover " + card(c.code).name,
        effects: [
          fx("exhaust", { id: a.id }),
          fx("returnCommitted", { data: { ids: [c.id] } }),
        ],
      })),
      { id: "skip", label: "Decline", effects: [] },
    ],
  );
}
/** Each moving enemy still moves only its printed distance. Route every
 * step toward the nearest Lure, including moves outside the Hunter step. */
export function lureMovement(
  s: GameState,
  en: Enemy,
  e: Effect,
  r: FieldRules,
) {
  if (s.phase !== "enemy" || e.data?.lured) return false;
  const sites = s.locations.filter(
    (l) => l.active && l.attached?.some((a) => a.code === F.lure),
  );
  if (!sites.length) return false;
  const distance = (from: string) =>
    Math.min(...sites.map((l) => r.distance(s, from, l.code)));
  const steps = distance(en.location);
  if (!steps || !Number.isFinite(steps)) return true;
  const next = r
    .availableConnections(s, en.location)
    .filter(
      (code) => !r.barricaded(s, en, code) && distance(code) === steps - 1,
    );
  const move = (target: string) =>
    fx("enemyMove", {
      ...e,
      kind: "enemyMove",
      target,
      data: { ...e.data, lured: true },
    });
  if (next.length === 1) r.front(s, move(next[0]));
  else if (next.length)
    r.choice(
      s,
      "Lure",
      "Choose a shortest route for " + card(en.code).name + ".",
      next.map((code) => ({
        id: code,
        label: card(code).name,
        effects: [move(code)],
      })),
    );
  return true;
}
export function fieldHandler(s: GameState, e: Effect, r: FieldRules) {
  const p = s.player;
  switch (e.source) {
    case "keenMind":
    case "keenFight":
      keenBoost(s, e.source === "keenMind" ? "intellect" : "combat");
      r.spend(s, 2);
      break;
    case "aid": {
      const targets = r.damageTargets(s);
      if (targets.length)
        r.choice(
          s,
          "Emergency Aid",
          "Heal 2 damage from an investigator or Ally here.",
          targets.map((t) => ({
            id: t.id,
            label: t.label + " · " + t.damage + " damage",
            effects: [fx("healDamage", { target: t.id, amount: 2 })],
          })),
        );
      break;
    }
    case "stand": {
      const partners = here(s).filter((q) => q.code !== p.code);
      if (partners.length)
        r.choice(
          s,
          "Stand Together",
          "Both investigators draw 2 cards and gain 2 resources.",
          partners.map((q) => ({
            id: q.code,
            label: card(q.code).name,
            effects: [
              fx("draw", { amount: 2 }),
              fx("draw", { actor: q.code, amount: 2 }),
              fx("gain", { amount: 2 }),
              fx("gain", { actor: q.code, amount: 2 }),
            ],
          })),
        );
      break;
    }
    case "slayer": {
      const options = r.eventFightTargets(s).map((en) => ({
        id: en.id,
        label: "Fight " + card(en.code).name,
        effects: [fx("eventFight", { source: F.slayer, target: en.id })],
      }));
      if (options.length)
        r.choice(
          s,
          "Monster Slayer",
          "A successful attack defeats a non-Elite enemy.",
          options,
        );
      break;
    }
    case "defeat": {
      const en = s.enemies.find((x) => x.id === e.id);
      if (en && !hasTrait(en.code, "Elite")) r.discardEnemy(s, en, true);
      break;
    }
    case "chance": {
      const choices = chanceTargets(s).map(({ owner, c }) => ({
        id: c.id,
        label: card(c.code).name + " · " + card(owner.code).name,
        effects: [
          fieldEffect("putAlly", {
            target: owner.code,
            id: c.id,
            code: F.chance,
          }),
        ],
      }));
      if (choices.length)
        r.choice(
          s,
          "A Chance Encounter",
          "Put an Ally into play under your control until the end of the round.",
          choices,
        );
      break;
    }
    case "flare":
      return flareChoice(s, e, r);
    case "searchAlly": {
      const owner = team(s).find((q) => q.code === e.target);
      if (!owner) return;
      const options = owner.deck
        .slice(0, 9)
        .filter((c) => eligibleAlly(s, c))
        .map((c) => ({
          id: c.id,
          label: card(c.code).name,
          effects: [
            fieldEffect("putAlly", {
              id: c.id,
              target: owner.code,
              code: F.flare,
            }),
          ],
        }));
      if (options.length)
        r.choice(
          s,
          "Flare",
          "Choose an Ally to put into play under your control.",
          options,
        );
      else r.log(s, "Flare found no eligible Ally in the top 9 cards.");
      break;
    }
    case "putAlly":
      return allyAction(s, e, r);
    case "shuffle": {
      const owner = r.party(s).find((q) => q.code === e.target);
      if (owner) r.shuffle(s, owner.deck);
      break;
    }
    case "bleeds":
      return offerBleeds(s, e, r);
    case "stroke":
      return strokeOfLuck(s, e, r);
    case "again":
      return tryAgain(s, e, r);
  }
}
