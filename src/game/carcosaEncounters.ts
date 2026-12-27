import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Skill,
  Test,
} from "./types";

export const CURTAIN_SHARED = {
  dismay: "03084a",
  dread: "03084b",
  anxiety: "03084c",
  doubt: "03084d",
  descent: "03085",
  swift: "03086",
  hunted: "03087",
  beast: "03088",
  spawn: "03089",
  stars: "03090",
  spires: "03091",
  twisted: "03092",
  geist: "03093",
  torment: "03094",
  seer: "03095",
  puppet: "03096",
  dance: "03097",
  fanatic: "03098",
  agent: "03099",
  edict: "03100",
  ooze: "03101",
  corrosion: "03102",
  roach: "03103",
  marked: "03104",
  pale: "03105",
  mask: "03059",
};
const K = CURTAIN_SHARED;
export const isHidden = (code: string) =>
  card(code)?.type_code === "treachery" &&
  !!card(code)?.text?.includes("Hidden.");
export const holds = (p: Investigator | undefined, code: string) =>
  !!p?.hand.some((c) => c.code === code);
export const hiddenHandSize = (p: Investigator) =>
  p.hand.length +
  (p.location === "03052"
    ? 2 * p.hand.filter((c) => isHidden(c.code)).length
    : 0);
export const lastingCarcosa = (code: string) =>
  isHidden(code) || [K.spires, K.torment, K.ooze].includes(code);
const whispers = [K.dismay, K.dread, K.anxiety, K.doubt];
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const ccEffect = (source: string, extra: Partial<Effect> = {}) =>
  effect("carcosaEncounter", { source, ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const loc = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
export type CarcosaRules = {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(
    s: GameState,
    text: string,
    tone?: "good" | "bad" | "story" | "neutral",
  ): void;
  instance(s: GameState, code: string): Instance;
  shuffle<T>(s: GameState, items: T[]): T[];
  distance(s: GameState, from: string, to: string): number;
  availableConnections(s: GameState, from: string): string[];
  spawn(
    s: GameState,
    code: string,
    location?: string,
    id?: string,
    drawn?: boolean,
  ): void;
  engageEnemy(s: GameState, en: Enemy, p: string, source?: string): void;
  readyEnemy(s: GameState, en: Enemy): void;
  sanity(s: GameState, p: Investigator): number;
  totalDoom(s: GameState): number;
  placeDoom(s: GameState, target: { doom?: number }, n?: number): boolean;
  effectiveShroud(l: Location): number;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
  discardAsset(s: GameState, id: string): void;
  removeHand(s: GameState, id: string, discard?: boolean): Instance | undefined;
  barricaded(s: GameState, en: Enemy, at?: string): boolean;
};
const choose = (
  s: GameState,
  r: CarcosaRules,
  title: string,
  description: string,
  choices: Choice[],
) => {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, title, description, choices);
};
const cultist = (en: Enemy) => hasTrait(en.code, "Cultist");
const possessed = (en: Enemy) => hasTrait(en.code, "Possessed");
const hasMask = (s: GameState) => s.enemies.find((en) => en.code === K.mask);

export function sharedCarcosaPrey(
  s: GameState,
  en: Enemy,
  targets: Investigator[],
  sanity: CarcosaRules["sanity"],
) {
  if (
    en.blanked ||
    targets.length < 2 ||
    ![K.swift, K.spawn, K.agent].includes(en.code)
  )
    return targets;
  const score = (p: Investigator) =>
    en.code === K.swift
      ? p.horror - sanity(s, p)
      : en.code === K.spawn
        ? p.horror
        : p.clues;
  const n = Math.max(...targets.map(score));
  return targets.filter((p) => score(p) === n);
}
export function sharedCarcosaFight(
  s: GameState,
  en: Enemy,
  shroud: (l: Location) => number,
) {
  const printed =
    en.code === K.roach && !en.blanked
      ? shroud(s.locations.find((l) => l.code === en.location)!)
      : Math.max(0, card(en.code).enemy_fight || 0);
  const edicts = Number(s.flags.yellowEdict || 0);
  return (
    printed +
    Number(s.flags["puppet_" + en.id] || 0) +
    (edicts && cultist(en) ? edicts * ((en.clues || 0) + (en.doom || 0)) : 0)
  );
}
export function poltergeistBlocked(en: Enemy | undefined, code?: string) {
  if (!en || en.code !== K.geist || en.blanked) return false;
  return (
    !code ||
    !card(code) ||
    (!hasTrait(code, "Spell") &&
      !hasTrait(code, "Relic") &&
      !card(code)?.encounter_code)
  );
}
function takeClue(s: GameState, en: Enemy) {
  const l = s.locations.find((l) => l.code === en.location);
  if (l?.clues) {
    l.clues--;
    en.clues = (en.clues || 0) + 1;
    return true;
  }
  return false;
}
export function fanaticEntered(s: GameState, en: Enemy) {
  if (en.code === K.fanatic && !en.blanked) takeClue(s, en);
}
export function sharedCarcosaEngagement(en: Enemy, actor: string) {
  if (en.blanked) return [];
  if (en.code === K.seer)
    return [
      effect("damage", { damage: 1, actor, source: en.code }),
      effect("enemyDamage", {
        id: en.id,
        amount: 1,
        actor: "scenario",
        code: en.code,
      }),
    ];
  if (en.code === K.puppet)
    return [ccEffect("puppet", { actor, id: en.id, code: en.code })];
  return [];
}
export function sweepSpires(s: GameState) {
  for (const l of s.locations)
    if (l.spires && !l.doom) {
      s.encounterDiscard.push(...Array<string>(l.spires).fill(K.spires));
      delete l.spires;
      delete l.doom;
    }
}
export function endCarcosaRound(s: GameState) {
  const copies = Number(s.flags.ooze || 0);
  if (copies) {
    s.encounterDiscard.push(...Array<string>(copies).fill(K.ooze));
    delete s.flags.ooze;
    for (const l of s.locations) delete l.ooze;
  }
  delete s.flags.yellowEdict;
}
export function clearPuppets(s: GameState) {
  for (const key of Object.keys(s.flags))
    if (key.startsWith("puppet_")) delete s.flags[key];
}
export const ccActions = [
  "discardWhisper",
  "banishGeist",
  "clearTorment",
  "clearSpires",
];
type Control = {
  kind: string;
  target: string;
  label: string;
  blocked?: string;
};
export function sharedCarcosaControls(s: GameState): Control[] {
  const l = loc(s);
  if (!l) return [];
  const actions: Control[] = s.player.hand
    .filter((c) => whispers.includes(c.code))
    .map((c) => ({
      kind: "discardWhisper",
      target: c.id,
      label: `Discard Whispers · ${card(c.code).subname} · 2 actions`,
    }));
  if (l.spires && l.doom)
    actions.push({
      kind: "clearSpires",
      target: l.code,
      label: "Spires · investigate to remove 1 doom",
      blocked: l.lockedDoor ? "Locked Door prevents investigation." : undefined,
    });
  if (l.torments)
    actions.push({
      kind: "clearTorment",
      target: l.code,
      label: "Discard Spirit’s Torment · leave 1 clue",
      blocked: s.player.clues ? undefined : "Requires 1 clue.",
    });
  for (const en of s.enemies)
    if (!en.blanked && en.code === K.geist && en.location === l.code)
      actions.push({
        kind: "banishGeist",
        target: en.id,
        label: "Parley · banish Poltergeist · intellect 3",
      });
  return actions;
}
export function sharedCarcosaAction(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: CarcosaRules,
) {
  const l = loc(s);
  if (kind === "discardWhisper") {
    const c = r.removeHand(s, target!, false);
    if (c) s.encounterDiscard.push(c.code);
  } else if (kind === "clearTorment" && l.torments) {
    l.torments--;
    s.encounterDiscard.push(K.torment);
    if (!l.torments) delete l.torments;
  } else if (kind === "clearSpires") {
    r.testStart(
      s,
      "investigate",
      "intellect",
      r.effectiveShroud(l),
      card(K.spires).name,
      l.code,
      K.spires,
    );
  } else if (kind === "banishGeist") {
    r.testStart(
      s,
      "parley",
      "intellect",
      3,
      "Banish Poltergeist",
      target,
      K.geist,
    );
  }
}
export function leaveTorments(s: GameState, from: string) {
  const n = s.locations.find((l) => l.code === from)?.torments || 0;
  return Array.from({ length: n }, () =>
    ccEffect("torment", { actor: s.player.code, code: K.torment }),
  );
}
export function revealCarcosa(s: GameState, code: string, r: CarcosaRules) {
  const p = s.player,
    l = loc(s);
  if (isHidden(code)) {
    p.hand.push(r.instance(s, code));
    r.log(s, `${card(p.code).name} receives a Hidden card.`, "bad");
    return true;
  }
  const test = (skill: Skill, difficulty: number) =>
    r.testStart(
      s,
      "treachery",
      skill,
      difficulty,
      card(code).name,
      undefined,
      code,
    );
  switch (code) {
    case K.descent:
      if (p.horror >= 3) p.actions = Math.max(0, p.actions - 1);
      break;
    case K.hunted:
      test("agility", 6);
      break;
    case K.stars:
      test("intellect", 4);
      break;
    case K.spires:
      l.spires = (l.spires || 0) + 1;
      r.placeDoom(s, l, 2);
      break;
    case K.twisted:
      if (!r.totalDoom(s)) r.front(s, effect("surge"));
      else test("willpower", r.totalDoom(s));
      break;
    case K.torment:
      l.torments = (l.torments || 0) + 1;
      break;
    case K.dance:
      if (s.enemies.some(possessed)) test("willpower", 3);
      else r.front(s, effect("surge"));
      break;
    case K.fanatic: {
      const revealed = s.locations.filter((l) => l.active && l.revealed);
      const max = Math.max(...revealed.map((l) => l.clues));
      choose(
        s,
        r,
        card(code).name,
        "Choose a revealed location with the most clues.",
        revealed
          .filter((l) => l.clues === max)
          .map((l) =>
            option(
              l.code,
              card(l.code).name,
              ccEffect("fanatic", { target: l.code, code }),
            ),
          ),
      );
      break;
    }
    case K.edict: {
      s.flags.yellowEdict = Number(s.flags.yellowEdict || 0) + 1;
      const moved = s.enemies.filter(cultist).map((en) => takeClue(s, en));
      if (!moved.includes(true)) r.front(s, effect("surge"));
      break;
    }
    case K.ooze:
      s.flags.ooze = Number(s.flags.ooze || 0) + 1;
      for (const at of s.locations) at.ooze = Number(s.flags.ooze);
      break;
    case K.corrosion:
      r.front(s, ccEffect("corrode", { amount: r.effectiveShroud(l) }));
      break;
    case K.marked:
      test("willpower", hasMask(s) ? 4 : 2);
      break;
    case K.pale: {
      const mask = hasMask(s);
      if (mask)
        r.front(
          s,
          ...s.partyOrder
            .filter((code) => active(s).some((p) => p.code === code))
            .map((actor) =>
              effect("attack", { actor, id: mask.id, source: code }),
            ),
        );
      else
        r.front(
          s,
          effect("curtain", {
            actor: "scenario",
            source: "findMask",
            code: K.mask,
          }),
        );
      break;
    }
    default:
      return false;
  }
  return true;
}
export function carcosaTestEffects(
  s: GameState,
  t: Test,
  success: boolean,
): Effect[] {
  const source = t.source;
  if (success) {
    if (source === K.geist)
      return [effect("enemyDamage", { id: t.target, amount: 1, code: source })];
    if (
      t.kind === "evade" &&
      (t.margin || 0) <= 2 &&
      s.enemies.some(
        (en) => en.id === t.target && !en.blanked && en.code === K.spawn,
      )
    )
      return [effect("damage", { horror: 1, source: K.spawn })];
    return [];
  }
  const amount = Math.max(0, -(t.margin || 0));
  if (source === K.stars) return [ccEffect("stars", { amount, code: source })];
  if (source === K.hunted)
    return [ccEffect("huntCards", { amount, code: source })];
  if (source === K.twisted)
    return [effect("discardRandom"), effect("discardRandom")];
  if (source === K.marked)
    return [effect("damage", { source, horror: 2, direct: !!hasMask(s) })];
  if (source === K.dance) return [ccEffect("dance", { code: source })];
  return [];
}
function approach(s: GameState, e: Effect, r: CarcosaRules) {
  const en = s.enemies.find((en) => en.id === e.id);
  const victim = active(s).find((p) => p.code === e.target);
  if (!en || !victim || en.exhausted) return;
  const n = r.distance(s, en.location, victim.location);
  if (!n) {
    if (e.source === "danceMove") {
      if (en.engagedWith !== victim.code) r.engageEnemy(s, en, victim.code);
      r.front(
        s,
        effect("attack", { actor: victim.code, id: en.id, source: K.dance }),
      );
    }
    return;
  }
  if (!Number.isFinite(n) || (e.amount || 0) >= s.locations.length) return;
  const steps = r
    .availableConnections(s, en.location)
    .filter(
      (c) =>
        !r.barricaded(s, en, c) && r.distance(s, c, victim.location) === n - 1,
    );
  choose(
    s,
    r,
    card(en.code).name,
    `Choose the next step toward ${card(victim.code).name}.`,
    steps.map((c) =>
      option(
        c,
        card(c).name,
        effect("enemyMove", {
          id: en.id,
          target: c,
          source: e.code,
          actor: "scenario",
        }),
        { ...e, amount: (e.amount || 0) + 1 },
      ),
    ),
  );
}
export function swiftHunter(
  s: GameState,
  en: Enemy,
  targets: Investigator[],
  r: CarcosaRules,
) {
  choose(
    s,
    r,
    card(en.code).name,
    "Choose the prey to pursue.",
    targets.map((p) =>
      option(
        p.code,
        card(p.code).name,
        ccEffect("swift", {
          actor: "scenario",
          target: p.code,
          code: K.swift,
          id: en.id,
        }),
      ),
    ),
  );
}
export function resolveCarcosa(s: GameState, e: Effect, r: CarcosaRules) {
  const p = s.player,
    en = s.enemies.find((x) => x.id === e.id);
  switch (e.source) {
    case "fanatic":
      r.spawn(s, K.fanatic, e.target);
      break;
    case "spires": {
      const l = s.locations.find((l) => l.code === e.target);
      if (l?.doom) l.doom--;
      break;
    }
    case "puppet":
      if (en && !en.blanked)
        r.choice(
          s,
          card(en.code).name,
          "Choose a consequence of engaging the Puppet.",
          [
            option(
              "horror",
              "Take 1 horror",
              effect("damage", { horror: 1, source: en.code }),
            ),
            option(
              "fight",
              "Give this enemy +3 fight until the investigation phase ends",
              ccEffect("strength", { id: en.id }),
            ),
          ],
        );
      break;
    case "strength":
      if (en)
        s.flags["puppet_" + en.id] =
          Number(s.flags["puppet_" + en.id] || 0) + 3;
      break;
    case "torment":
      choose(s, r, card(K.torment).name, "You left the haunted location.", [
        option(
          "horror",
          "Take 1 horror",
          effect("damage", { source: K.torment, horror: 1 }),
        ),
        ...(p.actions
          ? [option("lose", "Lose 1 action", ccEffect("lose"))]
          : []),
      ]);
      break;
    case "lose":
      p.actions = Math.max(0, p.actions - 1);
      break;
    case "stars":
      r.choice(s, card(K.stars).name, "This doom can advance the agenda.", [
        option(
          "doom",
          "Place 1 doom on the agenda",
          effect("doom", { amount: 1 }),
        ),
        option(
          "horror",
          `Take ${e.amount} horror`,
          effect("damage", { horror: e.amount, source: K.stars }),
        ),
      ]);
      break;
    case "agent":
      if (en && p.clues) {
        p.clues--;
        en.clues = (en.clues || 0) + 1;
      }
      break;
    case "swift":
    case "danceMove":
      approach(s, e, r);
      break;
    case "dance": {
      const all = s.enemies.filter(possessed);
      const n = Math.min(
        ...all.map((en) => r.distance(s, en.location, p.location)),
      );
      if (!Number.isFinite(n)) break;
      choose(
        s,
        r,
        card(K.dance).name,
        "Choose a nearest Possessed enemy.",
        all
          .filter((en) => r.distance(s, en.location, p.location) === n)
          .map((en) =>
            option(
              en.id,
              card(en.code).name,
              ccEffect("danceReady", { target: p.code, id: en.id }),
            ),
          ),
      );
      break;
    }
    case "danceReady":
      if (en) {
        r.front(
          s,
          ccEffect("danceMove", { id: en.id, code: K.dance, target: e.target }),
        );
        r.readyEnemy(s, en);
      }
      break;
    case "huntCards": {
      const revealed = s.encounterDeck.slice(0, e.amount);
      const omen = revealed.some(
        (c) => card(c).type_code === "treachery" && hasTrait(c, "Omen"),
      );
      const byakhee = [
        ...new Set(
          revealed.filter(
            (c) => card(c).type_code === "enemy" && hasTrait(c, "Byakhee"),
          ),
        ),
      ];
      r.log(
        s,
        `Hunted by Byakhee reveals ${revealed.map((c) => card(c).name).join(", ") || "no cards"}.`,
      );
      if (omen) r.front(s, effect("damage", { source: K.hunted, horror: 1 }));
      if (!byakhee.length) r.shuffle(s, s.encounterDeck);
      else
        choose(
          s,
          r,
          card(K.hunted).name,
          "Choose a Byakhee to draw.",
          byakhee.map((c) =>
            option(c, card(c).name, ccEffect("drawByakhee", { code: c })),
          ),
        );
      break;
    }
    case "drawByakhee": {
      const i = s.encounterDeck.indexOf(e.code!);
      if (i < 0) break;
      s.encounterDeck.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      r.front(s, effect("revelation", { code: e.code }));
      break;
    }
    case "corrode": {
      const cost = (c: Instance) => Math.max(0, card(c.code).cost || 0);
      const choices = [...p.hand, ...p.assets].filter(
        (c) =>
          card(c.code).type_code === "asset" &&
          hasTrait(c.code, "Item") &&
          !card(c.code).permanent,
      );
      if (!e.amount || !choices.length) {
        if (!e.data?.discarded) r.front(s, effect("surge"));
        break;
      }
      choose(
        s,
        r,
        card(K.corrosion).name,
        `Discard Items with at least ${e.amount} more printed cost.`,
        choices.map((c) =>
          option(
            c.id,
            `${card(c.code).name} · ${cost(c)} · ${p.hand.includes(c) ? "in hand" : "in play"}`,
            p.hand.includes(c)
              ? effect("discard", { id: c.id })
              : effect("discardAsset", { id: c.id }),
            ccEffect("corrode", {
              amount: Math.max(0, (e.amount || 0) - cost(c)),
              data: { discarded: true },
            }),
          ),
        ),
      );
      break;
    }
  }
}
/** A Beast attack assigns both tracks to the selected card up to its
 * remaining capacity. Follow-on choices only cover unassigned points. */
export function beastAssignment(s: GameState, e: Effect, r: CarcosaRules) {
  if (
    e.source !== K.beast ||
    e.direct ||
    !e.data?.enemyAttack ||
    s.enemies.find((en) => en.id === e.data?.attacker)?.blanked
  )
    return false;
  const damage = e.damage || 0,
    horror = e.horror || 0;
  if (!damage && !horror) return false;
  const assignments = (e.data?.allocations || {}) as Record<
    string,
    { damage: number; horror: number }
  >;
  const options: Choice[] = [];
  const target = (id: string, code: string, d: number, h: number) => {
    if (!d && !h) return;
    const next = { ...assignments, [id]: { damage: d, horror: h } };
    options.push(
      option(id, `${card(code).name} · ${d} damage · ${h} horror`, {
        ...e,
        damage: damage - d,
        horror: horror - h,
        data: { ...e.data, allocations: next },
      }),
    );
  };
  target(s.player.code, s.player.code, damage, horror);
  for (const owner of active(s).filter(
    (p) => p.location === s.player.location,
  )) {
    for (const a of owner.assets) {
      if (assignments[a.id]) continue;
      const other = owner !== s.player;
      const d =
        !other || ["12016", "12027", "60157", "60177", "02106"].includes(a.code)
          ? Math.min(damage, Math.max(0, (card(a.code).health || 0) - a.damage))
          : 0;
      const h =
        !other || ["60157", "60177", "02106"].includes(a.code)
          ? Math.min(horror, Math.max(0, (card(a.code).sanity || 0) - a.horror))
          : 0;
      target(a.id, a.code, d, h);
    }
  }
  choose(
    s,
    r,
    card(K.beast).name,
    "Assign as much damage and horror as possible to a single card.",
    options,
  );
  return true;
}
