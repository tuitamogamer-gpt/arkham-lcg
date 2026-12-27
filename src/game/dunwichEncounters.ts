import { hasTrait } from "./cards";
import { card } from "./data";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Skill,
  Test,
  TimingGroup,
} from "./types";

/** The Dunwich Legacy shared encounter sets. Chapters own their maps, acts
 * and agendas. Drawing and resolving these cards uses the same code in each. */
export const DE = {
  visions: "02083",
  veil: "02084",
  light: "02085",
  thrall: "02086",
  wizard: "02087",
  country: "02088",
  sordid: "02089",
  whip: "02090",
  eager: "02091",
  luck: "02092",
  twist: "02093",
  avian: "02094",
  lupine: "02095",
  altered: "02096",
  thug: "02097",
  mobster: "02098",
  hunted: "02099",
  pushed: "02100",
  terror: "02101",
  barrier: "02102",
  spheres: "02103",
  servant: "02104",
};
export const lastingDunwichEncounter = (code: string) =>
  [
    DE.veil,
    DE.light,
    DE.country,
    DE.sordid,
    DE.luck,
    DE.altered,
    DE.barrier,
  ].includes(code);
export const allyBlanked = (p: Investigator, code: string) =>
  p.threats.includes(DE.country) &&
  hasTrait(code, "Ally") &&
  card(code).type_code === "asset";
export const resourceBlocked = (s: GameState, p = s.player) =>
  s.enemies.some(
    (en) =>
      en.code === DE.thug &&
      !en.blanked &&
      en.engaged &&
      en.engagedWith === p.code,
  );
export const avianReduction = (en: Enemy, code?: string) =>
  !en.blanked &&
  en.code === DE.avian &&
  code &&
  card(code)?.type_code === "asset" &&
  ["Ranged", "Firearm", "Spell"].some((t) => hasTrait(code, t))
    ? 3
    : 0;
export const cursedLuck = (p: Investigator) =>
  p.threats.filter((t) => t === DE.luck).length;
type Runtime = {
  front(s: GameState, ...e: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(s: GameState, text: string, tone?: "bad" | "good" | "neutral"): void;
  survivors(s: GameState): Investigator[];
  spawn(s: GameState, code: string, target: string): void;
  distance(s: GameState, a: string, b: string): number;
  availableConnections(s: GameState, from: string): string[];
  ordered(
    s: GameState,
    title: string,
    groups: TimingGroup[],
    actor?: string,
  ): void;
  shuffle<T>(s: GameState, x: T[]): T[];
  mysticDraw(s: GameState, e: Effect): string[] | undefined;
  discardTop(s: GameState, p: Investigator, n: number): Instance[];
  discardAsset(s: GameState, id: string): void;
  permanent(code: string): boolean;
  move(
    s: GameState,
    target: string,
    paid: boolean,
    pathsChecked: boolean,
    barriersChecked: boolean,
  ): void;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
};
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const deEffect = (code: string, extra: Partial<Effect> = {}) =>
  effect("dunwichEncounter", { code, ...extra });
function prompt(
  s: GameState,
  r: Runtime,
  code: string,
  description: string,
  choices: Choice[],
) {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, card(code).name, description, choices);
}
function discardThreat(s: GameState, p: Investigator, code: string) {
  const index = p.threats.indexOf(code);
  if (index < 0) return false;
  p.threats.splice(index, 1);
  s.encounterDiscard.push(code);
  return true;
}
export function dunwichPrey(
  s: GameState,
  en: Enemy,
  candidates: Investigator[],
  stats: (s: GameState, skill: Skill, kind: string, p: Investigator) => number,
) {
  if (candidates.length < 2 || en.blanked) return candidates;
  const skill: Record<string, Skill> = {
    [DE.avian]: "intellect",
    [DE.lupine]: "agility",
    [DE.spheres]: "willpower",
    [DE.servant]: "agility",
  };
  if (en.code !== DE.wizard && !skill[en.code]) return candidates;
  const score = (p: Investigator) =>
    en.code === DE.wizard ? p.hand.length : stats(s, skill[en.code], "", p);
  const low = Math.min(...candidates.map(score));
  return candidates.filter((p) => score(p) === low);
}
/** Act/agenda attachments leave at the change of card, before the next
 * queued revelation. Advance either stack without affecting the other. */
export function clearDunwichAttachments(s: GameState, agendaChanged: boolean) {
  for (const stack of ["act", "agenda"] as const) {
    if (s.lights?.[stack] === undefined || s.lights[stack] === s[stack])
      continue;
    delete s.lights[stack];
    s.encounterDiscard.push(DE.light);
  }
  if (s.lights && !Object.keys(s.lights).length) delete s.lights;
  for (const l of s.locations) {
    if (l.sordid && (agendaChanged || !l.active)) {
      s.encounterDiscard.push(...Array<string>(l.sordid).fill(DE.sordid));
      delete l.sordid;
    }
    if (l.barriers && !l.active) {
      s.encounterDiscard.push(...Array<string>(l.barriers).fill(DE.barrier));
      delete l.barriers;
    }
  }
}
export const lightActive = (s: GameState) =>
  s.lights?.act === s.act || s.lights?.agenda === s.agenda;
export function veilTrigger(s: GameState, p: Investigator): Effect[] {
  if (p.status !== "active" || p.deck.length || !discardThreat(s, p, DE.veil))
    return [];
  return [effect("damage", { actor: p.code, damage: 10, source: DE.veil })];
}
export function wizardAttacks(s: GameState, p: Investigator, code: string) {
  if (!hasTrait(code, "Hex") && !hasTrait(code, "Pact")) return [];
  const attacks = s.enemies
    .filter(
      (en) =>
        !en.blanked &&
        en.code === DE.wizard &&
        en.engaged &&
        en.engagedWith === p.code,
    )
    .map((en) =>
      effect("attack", { id: en.id, actor: p.code, source: en.code }),
    );
  if (p.location === "02284" && hasTrait(code, "Hex"))
    attacks.unshift(
      effect("damage", { actor: p.code, damage: 1, source: p.location }),
    );
  return attacks;
}
export function alteredHorror(s: GameState, en: Enemy, p: Investigator) {
  if (!en.alteredBeasts || p.location !== en.location || p.status !== "active")
    return [];
  return Array.from({ length: en.alteredBeasts }, () =>
    effect("damage", { horror: 1, actor: p.code, source: DE.altered }),
  );
}
export function sordidEnd(
  s: GameState,
  players: Investigator[],
): TimingGroup[] {
  return s.locations.flatMap((l) => {
    const here = players.filter((p) => p.location === l.code);
    if (!l.active || !l.sordid || !here.length) return [];
    return Array.from({ length: l.sordid }, () => ({
      label: `Sordid and Silent · ${card(l.code).name}`,
      priority: 0,
      effects: [
        effect("damageGroup", {
          actor: "scenario",
          data: {
            effects: here.map((p) =>
              effect("damage", { horror: 1, actor: p.code, source: DE.sordid }),
            ),
          },
        }),
      ],
    }));
  });
}
function destination(s: GameState, code: string, r: Runtime) {
  const choices = s.locations
    .filter((l) => l.active)
    .map((l) => ({
      code: l.code,
      score:
        code === DE.thrall ? l.clues : r.distance(s, s.player.location, l.code),
    }))
    .filter((l) => Number.isFinite(l.score));
  const best = Math.max(...choices.map((l) => l.score));
  const locations = choices.filter((l) => l.score === best);
  if (!locations.length) {
    s.encounterDiscard.push(code);
    return;
  }
  prompt(
    s,
    r,
    code,
    code === DE.thrall
      ? "Choose a location with the most clues."
      : "Choose a farthest location.",
    locations.map((l) => ({
      id: l.code,
      label: card(l.code).name,
      effects: [deEffect(code, { target: l.code })],
    })),
  );
}
export function revealDunwich(s: GameState, code: string, r: Runtime) {
  const p = s.player;
  const l = s.locations.find((l) => l.code === p.location)!;
  switch (code) {
    case DE.thrall:
    case DE.lupine:
      destination(s, code, r);
      break;
    case DE.visions:
    case DE.eager:
      r.front(
        s,
        effect("test", {
          title: card(code).name,
          source: code,
          skill: "willpower",
          difficulty: code === DE.visions ? 5 : 2 + p.damage,
        }),
      );
      break;
    case DE.veil:
      if (p.threats.includes(code)) s.encounterDiscard.push(code);
      else p.threats.push(code);
      break;
    case DE.light: {
      const stacks = (["act", "agenda"] as const).filter(
        (stack) => s.lights?.[stack] === undefined,
      );
      if (!stacks.length) s.encounterDiscard.push(code);
      else
        prompt(
          s,
          r,
          code,
          "Attach to the act or agenda. All damage and horror are direct.",
          stacks.map((stack) => ({
            id: stack,
            label: `Attach to the current ${stack}`,
            effects: [deEffect(code, { target: stack })],
          })),
        );
      break;
    }
    case DE.country:
    case DE.luck:
      p.threats.push(code);
      break;
    case DE.sordid:
      l.sordid = (l.sordid || 0) + 1;
      break;
    case DE.barrier:
      l.barriers = (l.barriers || 0) + 1;
      break;
    case DE.twist:
      r.front(
        s,
        s.scenarioId === "02062"
          ? effect("houseReveal", { data: { next: deEffect(code) } })
          : deEffect(code),
      );
      break;
    case DE.altered: {
      const monsters = s.enemies.filter((en) =>
        hasTrait(en.code, "Abomination"),
      );
      if (!monsters.length) {
        s.encounterDiscard.push(code);
        r.front(s, effect("surge"));
        break;
      }
      prompt(
        s,
        r,
        code,
        "Choose an Abomination to heal and attach Altered Beast to.",
        monsters.map((en) => ({
          id: en.id,
          label: `${card(en.code).name} · ${card(en.location).name}`,
          detail: `${en.damage} damage`,
          effects: [deEffect(code, { id: en.id })],
        })),
      );
      break;
    }
    case DE.hunted: {
      const enemies = s.enemies.filter(
        (en) => !en.engaged && hasTrait(en.code, "Criminal"),
      );
      if (!enemies.length) r.front(s, effect("surge"));
      else
        r.ordered(
          s,
          "Choose Criminal movement order",
          enemies.map((en) => ({
            label: `${card(en.code).name} · ${card(en.location).name}`,
            priority: 0,
            effects: [deEffect(code, { id: en.id })],
          })),
          p.code,
        );
      break;
    }
    case DE.pushed: {
      const assets = p.assets.filter(
        (a) =>
          !r.permanent(a.code) &&
          !card(a.code).encounter_code &&
          !Object.values(s.campaign.storyCards || {}).some((list) =>
            list.includes(a.code),
          ),
      );
      if (!assets.length) r.discardTop(s, p, 3);
      else
        prompt(
          s,
          r,
          code,
          "Shuffle one non-story asset into your deck, then discard the top 3 cards.",
          assets.map((a) => ({
            id: a.id,
            label: card(a.code).name,
            effects: [deEffect(code, { id: a.id })],
          })),
        );
      break;
    }
    case DE.terror: {
      const repeated = Number(s.flags[`terror_${s.phase}`] || 0) > 1;
      const types = ["asset", "event", "skill"];
      r.choice(
        s,
        card(code).name,
        repeated
          ? "Choose two card types for everyone to discard."
          : "Choose the card type everyone must discard.",
        types.map((type) => {
          const chosen = repeated ? types.filter((t) => t !== type) : [type];
          return {
            id: chosen.join("-"),
            label: chosen.map((t) => t + "s").join(" and "),
            effects: [deEffect(code, { data: { chosen } })],
          };
        }),
      );
      break;
    }
    default:
      return false;
  }
  return true;
}
/** Each copy is an additional cost. A failed test gives the mover a choice
 * even if the deck contains fewer than five cards. */
export function barrierStart(s: GameState, target: string): Effect | undefined {
  if (target === s.player.location) return;
  const places = [s.player.location, target].flatMap((at) =>
    Array<string>(s.locations.find((l) => l.code === at)?.barriers || 0).fill(
      at,
    ),
  );
  if (places.length) return deEffect(DE.barrier, { target, data: { places } });
}
export function dunwichTestEffects(
  s: GameState,
  t: Test,
  success: boolean,
): Effect[] {
  const effects: Effect[] = [];
  if (success && (t.margin || 0) >= 1 && cursedLuck(s.player))
    effects.push(deEffect(DE.luck));
  if (t.source === DE.visions && !success)
    effects.push(deEffect(DE.visions, { amount: Math.abs(t.margin || 0) }));
  if (t.source === DE.eager && !success)
    effects.push(effect("damage", { source: DE.eager, horror: 2 }));
  if (t.source === DE.country && success) effects.push(deEffect(DE.country));
  if (t.source === DE.barrier && t.barrierMove)
    effects.push(
      deEffect(DE.barrier, {
        source: success ? "clear" : "failed",
        id: t.target,
        target: t.barrierMove.target,
        data: { places: t.barrierMove.remaining },
      }),
    );
  return effects;
}
function barrier(s: GameState, e: Effect, r: Runtime) {
  const places = e.data!.places as string[];
  const next = deEffect(DE.barrier, { target: e.target, data: { places } });
  if (e.source === "failed") {
    r.choice(
      s,
      "Arcane Barrier",
      "The test failed. Cancel the move or discard the top 5 cards of your deck.",
      [
        {
          id: "cancel",
          label: "Cancel the move",
          effects: [effect("engagement")],
        },
        {
          id: "discard",
          label: "Discard the top 5 cards and continue",
          effects: [deEffect(DE.visions, { amount: 5 }), next],
        },
      ],
    );
    return;
  }
  if (e.source === "clear") {
    const at = s.locations.find((l) => l.code === e.id);
    if (at?.barriers) {
      if (!--at.barriers) delete at.barriers;
      s.encounterDiscard.push(DE.barrier);
    }
  }
  if (!places.length) {
    r.move(s, e.target!, true, false, true);
    return;
  }
  if (!e.source && new Set(places).size > 1) {
    r.choice(
      s,
      "Arcane Barrier",
      "Choose the next barrier to test.",
      [...new Set(places)].map((at) => ({
        id: at,
        label: card(at).name,
        effects: [{ ...next, source: "start", id: at }],
      })),
    );
    return;
  }
  const at = e.source === "start" ? e.id! : places[0];
  const remaining = [...places];
  remaining.splice(remaining.indexOf(at), 1);
  const t = r.testStart(
    s,
    "treachery",
    "willpower",
    4,
    `Arcane Barrier · ${card(at).name}`,
    at,
    DE.barrier,
  );
  t.barrierMove = { target: e.target!, remaining };
}
export function resolveDunwich(s: GameState, e: Effect, r: Runtime) {
  const p = s.player;
  const en = s.enemies.find((en) => en.id === e.id);
  switch (e.code) {
    case DE.thrall:
    case DE.lupine:
      r.spawn(s, e.code, e.target!);
      break;
    case DE.visions:
      r.discardTop(s, p, e.amount || 0);
      break;
    case DE.light: {
      const stack = e.target === "act" ? "act" : "agenda";
      (s.lights ||= {})[stack] = s[stack];
      r.log(
        s,
        `Light of Aforgomon attaches to the ${stack}. All damage and horror are direct.`,
        "bad",
      );
      break;
    }
    case DE.country:
      discardThreat(s, p, e.code);
      break;
    case DE.luck:
      while (discardThreat(s, p, e.code))
        r.log(s, "Cursed Luck is discarded.", "good");
      break;
    case DE.twist: {
      const tokens = e.data?.token
        ? [String(e.data.token)]
        : r.mysticDraw(s, e);
      if (!tokens) break;
      for (const token of tokens) {
        r.log(s, `Twist of Fate reveals ${token.replaceAll("_", " ")}.`);
        if (token === "elder_sign" || Number(token) > 0) continue;
        r.front(
          s,
          effect("damage", {
            source: e.code,
            ...(Number.isFinite(Number(token)) ? { damage: 1 } : { horror: 2 }),
          }),
        );
      }
      break;
    }
    case DE.altered:
      if (en) {
        en.damage = 0;
        en.alteredBeasts = (en.alteredBeasts || 0) + 1;
      } else s.encounterDiscard.push(e.code);
      break;
    case DE.hunted: {
      if (!en) break;
      if (e.source === "attack") {
        if (en.engaged && en.engagedWith === p.code)
          r.front(s, effect("attack", { id: en.id, source: DE.hunted }));
        break;
      }
      if (en.engaged || en.location === p.location) break;
      const distance = r.distance(s, en.location, p.location);
      if (!Number.isFinite(distance)) break;
      const paths = r
        .availableConnections(s, en.location)
        .filter((at) => r.distance(s, at, p.location) === distance - 1);
      prompt(
        s,
        r,
        e.code,
        `Choose a shortest route for ${card(en.code).name}.`,
        paths.map((target) => ({
          id: target,
          label: card(target).name,
          effects: [
            effect("enemyMove", { id: en.id, target }),
            deEffect(DE.hunted, { id: en.id, source: "attack" }),
          ],
        })),
      );
      break;
    }
    case DE.pushed: {
      const asset = p.assets.find((a) => a.id === e.id);
      if (!asset) break;
      r.discardAsset(s, asset.id);
      const i = p.discard.findIndex((c) => c.id === asset.id);
      if (i >= 0) p.deck = r.shuffle(s, [...p.deck, ...p.discard.splice(i, 1)]);
      const discarded = r.discardTop(s, p, 3);
      if (discarded.some((c) => c.code === asset.code))
        r.front(s, effect("damage", { source: e.code, horror: 2 }));
      break;
    }
    case DE.terror: {
      const chosen = e.data!.chosen as string[];
      for (const who of r.survivors(s)) {
        const discard = who.hand.filter((c) =>
          chosen.includes(card(c.code).type_code),
        );
        who.hand = who.hand.filter((c) => !discard.includes(c));
        who.discard.push(...discard);
      }
      break;
    }
    case DE.barrier:
      barrier(s, e, r);
      break;
  }
}
