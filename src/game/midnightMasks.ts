import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Instance,
} from "./types";
import type { Scenario } from "./scenario";

export const MASK = {
  scenario: "01120",
  agenda: "01121a",
  hunter: "01121b",
  midnight: "01122",
  act: "01123",
  house: "01124",
  river: "01125",
  southDraw: "01126",
  southAlly: "01127",
  hospital: "01128",
  university: "01129",
  downtownGain: "01130",
  downtownHeal: "01131",
  east: "01132",
  graveyard: "01133",
  north: "01134",
  shadow: "01135",
  lead: "01136",
  drew: "01137",
  herman: "01138",
  peter: "01139",
  victoria: "01140",
  ruth: "01141",
};
const M = MASK;
export const MASKS_CULTISTS = [M.drew, M.herman, M.peter, M.victoria, M.ruth];
export const MASKS_UNIQUE = [...MASKS_CULTISTS, M.hunter];
const south = [M.southDraw, M.southAlly];
const downtown = [M.downtownGain, M.downtownHeal];

// Browser adaptation. The local card records have the district names,
// Central trait and named spawn instructions, without a city map or guide.
// Choose one printing per district and use this bidirectional street grid.
const streets: Record<string, string[]> = {
  [M.north]: [M.university, ...downtown],
  [M.downtownGain]: [M.north, M.river, M.east],
  [M.downtownHeal]: [M.north, M.river, M.east],
  [M.east]: [...downtown, M.river, M.graveyard],
  [M.university]: [M.north, M.hospital, M.river, ...south],
  [M.river]: [
    M.university,
    ...downtown,
    M.east,
    M.graveyard,
    ...south,
    M.house,
  ],
  [M.graveyard]: [M.east, M.river],
  [M.hospital]: [M.university, ...south],
  [M.southDraw]: [M.hospital, M.river, M.university, M.house],
  [M.southAlly]: [M.hospital, M.river, M.university, M.house],
  [M.house]: [...south, M.river],
};
const positions: Record<string, [number, number]> = {
  [M.north]: [16, 17],
  [M.downtownGain]: [50, 17],
  [M.downtownHeal]: [50, 17],
  [M.east]: [84, 17],
  [M.university]: [16, 50],
  [M.river]: [50, 50],
  [M.graveyard]: [84, 50],
  [M.hospital]: [16, 83],
  [M.southDraw]: [50, 83],
  [M.southAlly]: [50, 83],
  [M.house]: [84, 83],
};
export const MIDNIGHT_MASKS: Scenario = {
  code: M.scenario,
  name: "The Midnight Masks",
  campaign: "Night of the Zealot",
  reference: M.scenario,
  start: M.house,
  locations: Object.keys(streets),
  connections: streets,
  map: {
    early: positions,
    late: positions,
    narrowEarly: positions,
    narrowLate: positions,
  },
  agendas: [M.agenda, M.midnight],
  agendaDoom: [6, 8],
  acts: [M.act],
  actClueCost: {},
  actObjective: (_, size) =>
    `Spend ${2 * size} group clues to draw a Cultist. Add six unique Cultists to the victory display before midnight.`,
  // Arkham, Dark Cult, Nightgaunts, Locked Doors and Chilling Cold at the
  // supplied print quantities. The five named Cultists have their own deck.
  encounterDeck: [
    M.shadow,
    M.shadow,
    M.shadow,
    M.lead,
    M.lead,
    "01169",
    "01169",
    "01169",
    "01170",
    "01171",
    "01171",
    "01172",
    "01172",
    "01173",
    "01173",
    "01174",
    "01174",
    "01167",
    "01167",
    "01168",
    "01168",
  ],
  fireSetAside: 0,
  boss: M.hunter,
};

export function setupMasks(
  s: GameState,
  shuffle: (s: GameState, deck: string[]) => string[],
  spawn: (s: GameState, code: string, location: string) => void,
) {
  const start = s.campaign.houseBurned ? M.river : M.house;
  const [southside, omitSouth] = shuffle(s, [...south]);
  const [center, omitCenter] = shuffle(s, [...downtown]);
  s.locations = s.locations.filter(
    (l) =>
      l.code !== omitSouth &&
      l.code !== omitCenter &&
      !(l.code === M.house && s.campaign.houseBurned),
  );
  for (const l of s.locations) {
    l.active = true;
    l.revealed = l.code === start;
    l.clues = l.revealed ? s.partyOrder.length : 0;
  }
  for (const p of [s.player, ...s.companions]) p.location = start;
  s.cultistDeck = shuffle(s, [...MASKS_CULTISTS]);
  s.bag = s.bag.filter((t) => t !== "elder_thing");
  if (!s.bag.includes("cultist")) s.bag.push("cultist");
  // One starting Acolyte per seat. The surviving Priest is a campaign
  // addition. Its House replacement applies only when Your House exists.
  for (const at of [southside, center, M.north].slice(0, s.partyOrder.length)) {
    const i = s.encounterDeck.indexOf("01169");
    if (i >= 0) {
      s.encounterDeck.splice(i, 1);
      spawn(s, "01169", at);
    }
  }
  if (s.campaign.ghoulPriestAlive) {
    s.encounterDeck.push("01116");
    shuffle(s, s.encounterDeck);
  }
}
export const masksHunterLocked = (s: GameState, p = s.player) =>
  s.enemies.some(
    (en) =>
      en.code === M.hunter &&
      en.engaged &&
      (en.engagedWith === p.code ||
        (!en.engagedWith && s.player.code === p.code)),
  );

export const caughtCultists = (s: GameState) =>
  MASKS_UNIQUE.filter((c) => s.victory.includes(c));

export function finishMasks(
  s: GameState,
  result: string,
  earned: number,
  penalty: (p: Investigator) => number,
) {
  const c = s.campaign;
  c.result =
    result === "masksR1" || result === "masksR2" ? result : "masksNone";
  c.pastMidnight = c.result === "masksR2";
  c.cultistsCaught = caughtCultists(s);
  c.cultistsEscaped = MASKS_UNIQUE.filter(
    (code) => !c.cultistsCaught!.includes(code),
  );
  if (s.victory.includes("01116")) c.ghoulPriestAlive = false;
  c.notes.push(`${c.cultistsCaught.length} of 6 unique Cultists were caught.`);
  if (c.pastMidnight) c.notes.push("It is past midnight.");
  for (const p of [s.player, ...s.companions]) {
    if (p.threats.includes("12003")) p.physicalTrauma++;
    p.xp = Math.max(0, earned - Number(p.flags.game_xpPenalty ?? penalty(p)));
  }
  c.xp = s.player.xp;
  c.physicalTrauma = s.player.physicalTrauma;
  c.mentalTrauma = s.player.mentalTrauma;
}

export const MASKS_ACTIONS: Record<string, string> = {
  [M.house]: "Your House · draw 1 card and gain 1 resource",
  [M.southDraw]: "Southside · draw 3 cards",
  [M.southAlly]: "Southside · search your deck for an Ally",
  [M.hospital]: "St. Mary’s Hospital · heal 3 damage",
  [M.university]:
    "Miskatonic University · search the top 6 for a Tome or Spell",
  [M.downtownGain]: "Downtown · gain 3 resources",
  [M.downtownHeal]: "Downtown · heal 3 horror",
  [M.north]: "Northside · spend 5 resources to gain 2 clues",
};
const masksFlag = (at: string) =>
  at === M.house ? "masksHouse" : "game_masks_" + at;
export function masksLocationBlocked(s: GameState, at?: string) {
  const p = s.player;
  if (
    s.scenarioId !== M.scenario ||
    !at ||
    !MASKS_ACTIONS[at] ||
    p.location !== at
  )
    return "Choose an ability at your location.";
  if (at === M.north && s.flags.game_masksNorth)
    return "The group has already used Northside.";
  if (at === M.north && p.resources < 5) return "Northside costs 5 resources.";
  if (p.flags[masksFlag(at)])
    return at === M.house
      ? "Already used this turn."
      : "Already used this game.";
  if (at === M.hospital && (!p.damage || p.threats.includes("60453")))
    return "You have no damage you can heal.";
  if (at === M.downtownHeal && !p.horror) return "You have no horror to heal.";
  if ((at === M.university || at === M.southAlly) && !p.deck.length)
    return "Your deck is empty.";
  return null;
}

export const MASKS_PARLEY: Record<
  string,
  { cost: number; label: string; difficulty?: number }
> = {
  [M.herman]: { cost: 0, label: "Parley · discard 4 cards" },
  [M.peter]: { cost: 0, label: "Parley · spend 2 clues" },
  [M.victoria]: { cost: 5, label: "Parley · spend 5 resources" },
};
export function masksSpawn(s: GameState, code: string) {
  if (s.scenarioId !== M.scenario) return;
  if (
    code === "01116" &&
    s.locations.some((l) => l.code === M.house && l.active)
  )
    return M.house;
  if (code === M.drew)
    return s.locations.find((l) => downtown.includes(l.code))?.code;
  if (code === M.herman) return M.graveyard;
  if (code === M.peter) return M.university;
  if (code === M.victoria) return M.north;
  if (code === M.ruth) return M.hospital;
}

interface Runtime {
  front(s: GameState, ...effects: Effect[]): void;
  log(s: GameState, text: string, tone?: "story" | "bad" | "good"): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  name: (code: string) => string;
  shuffle(s: GameState, deck: Instance[]): Instance[];
  matches: (code: string, kind: "ally" | "tome" | "cultist") => boolean;
  distance(s: GameState, a: string, b: string): number;
  placeDoom(s: GameState, target: Enemy): boolean;
  finish(s: GameState, result: string): void;
  placeHunter(s: GameState, p: Investigator): void;
}
const command = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "masks",
  source,
  ...extra,
});
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});

export function masksLocation(s: GameState, at: string, r: Runtime) {
  const p = s.player;
  if (at !== M.university && at !== M.north) p.flags[masksFlag(at)] = true;
  switch (at) {
    case M.house:
      r.front(s, { kind: "draw" }, { kind: "gain", amount: 1 });
      break;
    case M.southDraw:
      r.front(s, { kind: "draw", amount: 3 });
      break;
    case M.hospital:
      r.front(s, { kind: "heal", damage: 3 });
      break;
    case M.downtownGain:
      r.front(s, { kind: "gain", amount: 3 });
      break;
    case M.downtownHeal:
      r.front(s, { kind: "heal", horror: 3 });
      break;
    case M.north:
      s.flags.game_masksNorth = true;
      // Gaining clues from the pool is distinct from discovering clues.
      p.clues += 2;
      r.log(s, "Northside provides 2 clues from the token pool.", "good");
      break;
    case M.university:
    case M.southAlly: {
      const ally = at === M.southAlly;
      const top = ally ? p.deck : p.deck.slice(0, 6);
      if (top.length) s.flags.game_lastDeckLook = s.nextId;
      const dead = top.find((c) => c.code === "12006");
      if (dead) {
        r.log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
        r.front(s, { kind: "searchDraw", id: dead.id });
        return;
      }
      const found = top.filter((c) =>
        r.matches(c.code, ally ? "ally" : "tome"),
      );
      if (!found.length) {
        r.shuffle(s, p.deck);
        r.log(s, "The search found no matching cards. Shuffle your deck.");
        return;
      }
      r.choice(
        s,
        r.name(at),
        ally
          ? "Add an Ally asset to your hand and shuffle."
          : "Add a Tome or Spell from the top 6 cards to your hand and shuffle.",
        [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
          option(c.id, r.name(c.code), {
            kind: "takeSearch",
            id: c.id,
            code: at,
          }),
        ),
      );
      break;
    }
  }
}

export function masksEffect(s: GameState, e: Effect, r: Runtime) {
  const p = s.player;
  switch (e.source) {
    case "hunter": {
      const prey = [p, ...s.companions].filter((q) => q.status === "active");
      const richest = Math.max(...prey.map((q) => q.clues));
      const targets = prey.filter((q) => q.clues === richest);
      if (targets.length === 1) r.placeHunter(s, targets[0]);
      else if (targets.length)
        r.choice(
          s,
          "The Masked Hunter",
          "Choose an investigator tied for the most clues.",
          targets.map((q) =>
            option(
              q.code,
              r.name(q.code),
              command("hunterAt", { actor: q.code, code: M.hunter }),
            ),
          ),
        );
      break;
    }
    case "hunterAt":
      r.placeHunter(s, p);
      break;
    case "capture": {
      const en = s.enemies.find((x) => x.id === e.id);
      if (!en || !MASKS_UNIQUE.includes(en.code)) return;
      s.enemies = s.enemies.filter((x) => x.id !== en.id);
      if (!s.victory.includes(en.code)) s.victory.push(en.code);
      r.log(s, `${r.name(en.code)} enters the victory display.`, "good");
      r.front(s, command("check", { actor: "scenario", code: M.act }));
      break;
    }
    case "check":
      if (s.scenarioId === M.scenario && caughtCultists(s).length === 6)
        r.finish(s, "masksR1");
      break;
    case "graveyard":
      r.choice(
        s,
        "Graveyard",
        "You failed the willpower test. Choose a consequence.",
        [
          option("horror", "Take 2 horror", {
            kind: "damage",
            horror: 2,
            source: M.graveyard,
          }),
          option("river", "Move to Rivertown", {
            kind: "move",
            target: M.river,
          }),
        ],
      );
      break;
    case "shadow":
      r.choice(s, "Hunting Shadow", "Choose a consequence.", [
        ...(p.clues && !masksHunterLocked(s)
          ? [
              option(
                "clue",
                "Spend 1 clue",
                command("spend", { code: M.shadow }),
              ),
            ]
          : []),
        option("damage", "Take 2 damage", {
          kind: "damage",
          damage: 2,
          source: M.shadow,
        }),
      ]);
      break;
    case "spend":
      if (p.clues > 0 && !masksHunterLocked(s)) p.clues--;
      break;
    case "drop": {
      const amount = Math.min(p.clues, e.amount ?? p.clues);
      p.clues -= amount;
      s.locations.find((l) => l.code === p.location)!.clues += amount;
      break;
    }
    case "token": {
      const cultists = s.enemies.filter((en) => r.matches(en.code, "cultist"));
      if (!cultists.length) return;
      if (s.difficulty === "hard" || s.difficulty === "expert") {
        for (const en of cultists) r.placeDoom(s, en);
        break;
      }
      const here = (en: Enemy) => r.distance(s, p.location, en.location);
      const min = Math.min(...cultists.map(here));
      const nearest = cultists.filter((en) => here(en) === min);
      if (nearest.length === 1) r.placeDoom(s, nearest[0]);
      else
        r.choice(
          s,
          e.code === "02159" ? "Tablet token" : "Cultist token",
          "Place 1 doom on a nearest Cultist.",
          nearest.map((en) =>
            option(
              en.id,
              `${r.name(en.code)} · ${r.name(en.location)}`,
              command("doom", { id: en.id, code: e.code || M.scenario }),
            ),
          ),
        );
      break;
    }
    case "doom": {
      const en = s.enemies.find((x) => x.id === e.id);
      if (en) r.placeDoom(s, en);
      break;
    }
  }
}
