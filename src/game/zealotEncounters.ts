import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Skill,
  Test,
} from "./types";

/** The original Core encounter sets shared across Night of the Zealot.
 * Scenario-specific enemies remain with their respective chapter. */
export const Z = {
  rats: "01159",
  minion: "01160",
  ravenous: "01161",
  hands: "01162",
  remains: "01163",
  frozen: "01164",
  voices: "01165",
  evils: "01166",
  chill: "01167",
  fog: "01168",
  acolyte: "01169",
  wizard: "01170",
  chanting: "01171",
  nightgaunt: "01172",
  wings: "01173",
  door: "01174",
  byakhee: "01175",
  sign: "01176",
  observer: "01177",
  offer: "01178",
  darkYoung: "01179",
  goat: "01180",
  deepOne: "01181",
  dreams: "01182",
};
export const lastingZealotEncounter = (code: string) =>
  [Z.frozen, Z.voices, Z.fog, Z.door, Z.dreams].includes(code);

export const dreams = (p: Investigator) =>
  p.threats.filter((c) => c === Z.dreams).length;

/** Voices forbids playing cards. It never prevents a commitment. */
export const voices = (p: Investigator | undefined) =>
  !!p?.threats.includes(Z.voices);

/** Each copy taxes the first qualifying action. A Fast ability, an attack
 * granted by a reaction and a move caused by an effect are not actions. */
export function frozenCost(p: Investigator, kind: string, event?: string) {
  if (p.flags.frozenPaid) return 0;
  if (event) {
    const def = card(event);
    if (
      def.type_code !== "event" ||
      !/<b>[^<]*\b(?:Move|Fight|Evade)\b/.test(def.text || "")
    )
      return 0;
  } else if (
    ![
      "move",
      "parisRail",
      "fight",
      "evade",
      "sledgehammer",
      "winchester",
    ].includes(kind)
  )
    return 0;
  return p.threats.filter((c) => c === Z.frozen || c === "03226").length;
}
export function payFrozen(p: Investigator, kind: string, event?: string) {
  const tax = frozenCost(p, kind, event);
  if (tax) p.flags.frozenPaid = true;
  return tax;
}

/** Prey breaks a tie between otherwise eligible investigators. It never
 * changes the path length for Hunter movement. */
export function zealotPrey(
  s: GameState,
  en: Enemy,
  targets: Investigator[],
  rules: {
    health(s: GameState, p: Investigator): number;
    sanity(s: GameState, p: Investigator): number;
    stats(s: GameState, skill: Skill, kind: string, p: Investigator): number;
  },
) {
  if (targets.length < 2) return targets;
  let score: (p: Investigator) => number;
  switch (en.code) {
    case "01116":
      score = (p) => -rules.stats(s, "combat", "", p);
      break;
    case Z.ravenous:
      score = (p) => rules.health(s, p) - p.damage;
      break;
    case Z.byakhee:
      score = (p) => rules.sanity(s, p) - p.horror;
      break;
    case Z.observer:
      score = (p) => p.hand.length;
      break;
    case Z.darkYoung:
      score = (p) => rules.stats(s, "agility", "", p);
      break;
    case Z.deepOne:
      score = (p) => rules.stats(s, "combat", "", p);
      break;
    default:
      return targets;
  }
  const best = Math.min(...targets.map(score));
  return targets.filter((p) => score(p) === best);
}

export function evadeModifier(
  s: GameState,
  t: Test | null | undefined,
  modifier: number,
) {
  return modifier < 0 &&
    t?.kind === "evade" &&
    s.enemies.some(
      (en) => en.id === t.target && !en.blanked && en.code === Z.nightgaunt,
    )
    ? 2 * modifier
    : modifier;
}

export function byakheeBonus(
  s: GameState,
  en: Enemy,
  sanity: (s: GameState, p: Investigator) => number,
) {
  if (en.blanked || en.code !== Z.byakhee || !en.engaged) return 0;
  const engaged = [s.player, ...s.companions].find(
    (p) => p.code === (en.engagedWith || s.player.code),
  );
  return engaged && sanity(s, engaged) - engaged.horror <= 4 ? 1 : 0;
}

/** Only the already revealed board and the resolving physical encounter
 * are inspected here. Hidden searches are marked separately for undo. */
interface Runtime {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  spawn(s: GameState, code: string, at: string): void;
  distance(s: GameState, from: string, to: string): number;
  placeDoom(s: GameState, target: { doom?: number }, amount?: number): boolean;
  shuffle<T>(s: GameState, cards: T[]): T[];
  receiveDraw(s: GameState, cards: Instance[]): void;
  log(s: GameState, text: string, tone?: "neutral" | "bad" | "good"): void;
}

export const sharedEffect = (
  code: string,
  fields: Omit<Effect, "kind" | "code"> = {},
): Effect => ({ kind: "zealot", code, ...fields });
export const sharedTest = (
  code: string,
  skill: Skill,
  difficulty: number,
  target?: string,
): Effect => ({
  kind: "test",
  title: card(code).name,
  skill,
  difficulty,
  source: code,
  target,
  code,
});
const tests: Record<string, [Skill, number]> = {
  [Z.hands]: ["agility", 3],
  [Z.remains]: ["willpower", 3],
  [Z.chill]: ["willpower", 4],
  [Z.wings]: ["agility", 4],
  [Z.sign]: ["willpower", 4],
};

function chooseTarget(
  s: GameState,
  rules: Runtime,
  code: string,
  description: string,
  choices: Choice[],
) {
  if (choices.length === 1) rules.front(s, ...choices[0].effects);
  else if (choices.length)
    rules.choice(s, card(code).name, description, choices);
}
const isCultist = (code: string) =>
  card(code).type_code === "enemy" && hasTrait(code, "Cultist");
function chanting(s: GameState, rules: Runtime) {
  const cultists = s.enemies.filter((en) => isCultist(en.code));
  if (cultists.length) {
    const distance = (en: Enemy) =>
      rules.distance(s, s.player.location, en.location);
    const nearest = Math.min(...cultists.map(distance));
    chooseTarget(
      s,
      rules,
      Z.chanting,
      "Place 2 doom on a nearest Cultist.",
      cultists
        .filter((en) => distance(en) === nearest)
        .map((en) => ({
          id: en.id,
          label: `${card(en.code).name} · ${card(en.location).name}`,
          detail: `${en.doom || 0} doom · ${en.damage} damage`,
          effects: [sharedEffect(Z.chanting, { id: en.id })],
        })),
    );
    return;
  }
  // Unlike Blasphemous Invocation, the encounter deck must be shuffled
  // even if the chosen enemy comes from the public discard pile.
  if (s.encounterDeck.length) s.flags.game_lastDeckLook = s.nextId;
  const cards = [s.encounterDeck, s.encounterDiscard].flatMap((pile, index) => {
    const source = index ? "discard" : "deck";
    return [...new Set(pile.filter(isCultist))].map((code) => ({
      id: source + ":" + code,
      label: `${card(code).name} · ${index ? "discard pile" : "encounter deck"}`,
      effects: [
        { kind: "drawCultist", code, source, data: { searched: true } },
      ],
    }));
  });
  if (!cards.length) {
    rules.shuffle(s, s.encounterDeck);
    rules.log(s, "Mysterious Chanting finds no Cultist enemy.");
  } else
    chooseTarget(
      s,
      rules,
      Z.chanting,
      "Search the encounter deck and discard pile. Draw a Cultist enemy.",
      cards,
    );
}

/** Handle revelation, including mandatory Spawn instructions. Ordinary
 * enemies fall through to the table's standard spawn and engagement flow. */
export function revealZealot(
  s: GameState,
  code: string,
  rules: Runtime,
): boolean {
  const check = tests[code];
  if (check) {
    rules.front(s, sharedTest(code, ...check));
    return true;
  }
  switch (code) {
    case Z.acolyte:
    case Z.wizard: {
      const occupied = [s.player, ...s.companions]
        .filter((p) => p.status === "active")
        .map((p) => p.location);
      const empty = s.locations.filter(
        (l) =>
          l.active &&
          !occupied.includes(l.code) &&
          !s.enemies.some((en) => en.location === l.code),
      );
      if (!empty.length) {
        s.encounterDiscard.push(code);
        rules.log(s, `No empty location. Discard ${card(code).name}.`);
      } else
        chooseTarget(
          s,
          rules,
          code,
          "Choose an empty location for this enemy.",
          empty.map((l) => ({
            id: l.code,
            label: card(l.code).name,
            effects: [sharedEffect(code, { target: l.code })],
          })),
        );
      return true;
    }
    case Z.frozen:
    case Z.voices:
    case Z.dreams:
      s.player.threats.push(code);
      if (code === Z.dreams) rules.front(s, { kind: "defeatCheck" });
      return true;
    case Z.evils:
      rules.front(s, { kind: "doom", amount: 1, code });
      return true;
    case Z.fog: {
      const here = s.locations.find((l) => l.code === s.player.location)!;
      if (here.fog) s.encounterDiscard.push(code);
      else here.fog = true;
      return true;
    }
    case Z.door: {
      const sites = s.locations.filter((l) => l.active && !l.lockedDoor);
      if (!sites.length) {
        s.encounterDiscard.push(code);
        return true;
      }
      const most = Math.max(...sites.map((l) => l.clues));
      chooseTarget(
        s,
        rules,
        code,
        "Attach to a location with the most clues and no Locked Door.",
        sites
          .filter((l) => l.clues === most)
          .map((l) => ({
            id: l.code,
            label: `${card(l.code).name} · ${l.clues} clues`,
            effects: [sharedEffect(code, { target: l.code, source: "attach" })],
          })),
      );
      return true;
    }
    case Z.chanting:
      chanting(s, rules);
      return true;
    case Z.offer:
      rules.choice(
        s,
        card(code).name,
        "Choose one. The doom can advance the agenda.",
        [
          {
            id: "draw",
            label: "Draw 2 cards and place 2 doom",
            effects: [
              { kind: "draw", amount: 2 },
              { kind: "doom", actor: "scenario", amount: 2, code },
            ],
          },
          {
            id: "horror",
            label: "Take 2 horror",
            effects: [{ kind: "damage", horror: 2, source: code }],
          },
        ],
      );
      return true;
    default:
      return false;
  }
}

export function zealotTestEffects(
  s: GameState,
  t: Test,
  success: boolean,
): Effect[] {
  const code = t.source || "";
  if (success) {
    if (t.kind === "investigate") {
      const location = s.locations.find(
        (l) => l.code === (t.target || s.player.location),
      );
      if (location?.fog)
        return [sharedEffect(Z.fog, { target: location.code })];
    }
    if (code === Z.door) return [sharedEffect(code, { target: t.target })];
    if (code === Z.frozen || code === Z.dreams)
      return [sharedEffect(code, { actor: t.target || s.player.code })];
    return [];
  }
  const amount = Math.abs(t.margin || 0);
  switch (code) {
    case Z.hands:
      return amount ? [{ kind: "damage", damage: amount, source: code }] : [];
    case Z.remains:
      return amount ? [{ kind: "damage", horror: amount, source: code }] : [];
    case Z.chill:
      return [{ kind: "discardAssetChoice", code }];
    case Z.wings:
      return [
        { kind: "damage", damage: 1, horror: 1, source: code },
        sharedEffect(code),
      ];
    case Z.sign:
      return [{ kind: "damage", horror: 2, source: code }, sharedEffect(code)];
    default:
      return [];
  }
}

export function resolveZealot(s: GameState, e: Effect, rules: Runtime) {
  const code = e.code!;
  switch (code) {
    case Z.acolyte:
    case Z.wizard:
    case Z.chanting: {
      if (e.target) {
        rules.spawn(s, code, e.target);
        return;
      }
      const enemy = s.enemies.find((en) => en.id === e.id);
      const amount = code === Z.chanting ? 2 : 1;
      if (enemy && rules.placeDoom(s, enemy, amount))
        rules.log(
          s,
          `${card(code).name} places ${amount} doom on ${card(enemy.code).name}.`,
          "bad",
        );
      return;
    }
    case Z.frozen:
    case Z.dreams:
    case Z.voices: {
      const index = s.player.threats.indexOf(code);
      if (index >= 0) {
        s.player.threats.splice(index, 1);
        s.encounterDiscard.push(code);
        rules.log(
          s,
          `Discard ${card(code).name} from ${card(s.player.code).name}’s threat area.`,
          "good",
        );
      }
      return;
    }
    case Z.door:
    case Z.fog: {
      const l = s.locations.find((l) => l.code === e.target);
      if (!l) return;
      const key = code === Z.fog ? "fog" : "lockedDoor";
      if (e.source === "attach") l[key] = true;
      else if (l[key]) {
        delete l[key];
        s.encounterDiscard.push(code);
        rules.log(
          s,
          `Discard ${card(code).name} from ${card(l.code).name}.`,
          "good",
        );
      }
      return;
    }
    case Z.wings: {
      for (const en of s.enemies) {
        if (
          !en.engaged ||
          (en.engagedWith && en.engagedWith !== s.player.code) ||
          hasTrait(en.code, "Nightgaunt")
        )
          continue;
        en.engaged = false;
        delete en.engagedWith;
      }
      const sites = s.locations.filter(
        (l) =>
          l.active &&
          hasTrait(l.code, "Central") &&
          l.code !== s.player.location,
      );
      if (sites.length)
        chooseTarget(
          s,
          rules,
          code,
          "Move to a Central location.",
          sites.map((l) => ({
            id: l.code,
            label: card(l.code).name,
            effects: [{ kind: "move", target: l.code }],
          })),
        );
      else rules.front(s, { kind: "engagement" });
      return;
    }
    case Z.sign: {
      const deck = s.player.deck;
      const madness = deck.filter(
        (c) => card(c.code).subtype_code && hasTrait(c.code, "Madness"),
      );
      if (e.id) {
        const selected = madness.find((c) => c.id === e.id);
        if (selected) deck.splice(deck.indexOf(selected), 1);
        rules.shuffle(s, deck);
        if (selected) rules.receiveDraw(s, [selected]);
        return;
      }
      if (deck.length) s.flags.game_lastDeckLook = s.nextId;
      if (!madness.length) {
        rules.shuffle(s, deck);
        rules.log(s, "The Yellow Sign finds no Madness weakness.");
      } else
        chooseTarget(
          s,
          rules,
          code,
          "Choose a Madness weakness to draw. Shuffle the rest of the deck.",
          madness.map((c) => ({
            id: c.id,
            label: card(c.code).name,
            effects: [sharedEffect(code, { id: c.id })],
          })),
        );
      return;
    }
    case Z.darkYoung: {
      const en = s.enemies.find((en) => en.id === e.id);
      if (en && en.damage > 0) {
        const healed = Math.min(2, en.damage);
        en.damage -= healed;
        rules.log(s, `${card(en.code).name} heals ${healed} damage.`, "bad");
      }
      return;
    }
  }
}
