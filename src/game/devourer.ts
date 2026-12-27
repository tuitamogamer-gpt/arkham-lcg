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
import type { Scenario } from "./scenario";

export const DEV = {
  scenario: "01142",
  woods: "01143",
  ritual: "01144",
  vengeance: "01145",
  trail: "01146",
  dark: "01147",
  disrupt: "01148",
  start: "01149",
  ground: "01150",
  paths: "01151",
  house: "01152",
  cliff: "01153",
  thicket: "01154",
  glade: "01155",
  site: "01156",
  boss: "01157",
  wrath: "01158",
};
const D = DEV;
export const WOODS = [D.ground, D.paths, D.house, D.cliff, D.thicket, D.glade];
export const WOODS_SKILL: Record<string, Skill> = {
  [D.house]: "willpower",
  [D.cliff]: "agility",
  [D.thicket]: "combat",
};
export const AGENTS = [
  ["01175", "01175", "01176", "01176"],
  ["01177", "01177", "01178", "01178"],
  ["01179", "01180", "01180", "01180"],
  ["01181", "01181", "01182", "01182"],
];
const map: Record<string, [number, number]> = {
  [D.start]: [50, 50],
  [D.site]: [50, 83],
  [WOODS[0]]: [16, 17],
  [WOODS[1]]: [84, 17],
  [WOODS[2]]: [16, 83],
  [WOODS[3]]: [84, 83],
};
export const DEVOURER: Scenario = {
  code: D.scenario,
  name: "The Devourer Below",
  campaign: "Night of the Zealot",
  reference: D.scenario,
  start: D.start,
  locations: [D.start, ...WOODS, D.site],
  connections: {
    [D.start]: [...WOODS, D.site],
    [D.site]: [D.start],
    ...Object.fromEntries(WOODS.map((c) => [c, [D.start]])),
  },
  map: { early: map, late: map, narrowEarly: map, narrowLate: map },
  agendas: [D.woods, D.ritual, D.vengeance, D.vengeance],
  agendaDoom: [4, 5, 5, 0],
  acts: [D.trail, D.dark, D.disrupt],
  actClueCost: {},
  actObjective: (act, size) =>
    [
      `Spend ${size * 3} group clues during an investigator’s turn to find the Ritual Site.`,
      "Enter the Ritual Site.",
      `Spend 1 clue and test willpower or agility (3). Place ${2 * size} clues on this act.`,
    ][act - 1],
  encounterDeck: [
    158, 158, 160, 160, 160, 161, 162, 162, 162, 163, 163, 163, 164, 164, 165,
    165, 166, 166, 166, 167, 167, 168, 168, 169, 169, 169, 170, 171, 171,
  ].map((n) => "01" + n),
  fireSetAside: 0,
  boss: D.boss,
};
export const devourerAwake = (s: GameState) =>
  s.scenarioId === D.scenario && s.agenda === 4;
export const ritualProgress = (s: GameState) =>
  Number(s.flags.game_ritualProgress || 0);
export const ritualBonus = (s: GameState) =>
  Number(s.scenarioId === D.scenario && s.agenda === 2);

interface Runtime {
  shuffle: <T>(s: GameState, items: T[]) => T[];
  spawn: (s: GameState, code: string, target: string, id?: string) => void;
  front: (s: GameState, ...effects: Effect[]) => void;
  log: (s: GameState, text: string, kind?: "story" | "bad" | "good") => void;
  finish: (s: GameState, result: string) => void;
  discardEnemy: (s: GameState, en: Enemy) => void;
  choice: (
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ) => void;
  name: (c: string) => string;
  enemy: (c: string) => boolean;
  monster: (c: string) => boolean;
  discardable: (s: GameState) => Instance[];
  survivors: (s: GameState) => Investigator[];
  instance: (s: GameState, c: string) => Instance;
  distance: (s: GameState, a: string, b: string) => number;
  placeDoom: (s: GameState, en: Enemy, n: number) => boolean;
  move: (s: GameState, to: string, paid: boolean, passed: boolean) => void;
}

// The catalog supplies individual location fronts and backs, without an
// illustrated layout or setup guide. Use four seeded Woods on a central path,
// one Agents set and a one-doom head start for the cult after midnight.
export function setupDevourer(s: GameState, shuffle: Runtime["shuffle"]) {
  const selected = shuffle(s, [...WOODS]).slice(0, 4);
  s.locations = [D.start, ...selected, D.site].map((c) =>
    s.locations.find((l) => l.code === c)!,
  );
  s.locations.at(-1)!.active = false;
  s.encounterDeck = shuffle(s, [
    ...s.encounterDeck,
    ...shuffle(s, [...AGENTS])[0],
    ...(s.campaign.ghoulPriestAlive ? ["01116"] : []),
  ]);
  if (s.campaign.pastMidnight) s.doom++;
}

function findEnemies(
  s: GameState,
  r: Runtime,
  at: string,
  count: number,
  monsterOnly = false,
) {
  s.encounterDeck = r.shuffle(s, [...s.encounterDeck, ...s.encounterDiscard]);
  s.encounterDiscard = [];
  while (count && s.encounterDeck.length) {
    const c = s.encounterDeck.shift()!;
    if (!(monsterOnly ? r.monster(c) : r.enemy(c))) {
      s.encounterDiscard.push(c);
      continue;
    }
    count--;
    const id = r.instance(s, c).id;
    r.spawn(s, c, at, id);
    const en = s.enemies.find((e) => e.id === id);
    if (en && monsterOnly) r.placeDoom(s, en, 1);
  }
}
export function advanceDevourerAct(s: GameState, r: Runtime) {
  if (devourerAwake(s)) return;
  if (s.act === 1) {
    s.act = 2;
    s.locations.find((l) => l.code === D.site)!.active = true;
    r.log(
      s,
      "The path to the Ritual Site is open. Escaped Cultists gather on the Main Path.",
      "story",
    );
    for (const c of s.campaign.cultistsEscaped || []) r.spawn(s, c, D.start);
  } else if (s.act === 2) {
    s.act = 3;
    r.log(
      s,
      "The ceremony is under way. Use your clues to disrupt it.",
      "story",
    );
    findEnemies(s, r, D.site, s.partyOrder.length >= 3 ? 2 : 1);
  } else if (ritualProgress(s) >= 2 * s.partyOrder.length)
    r.finish(s, "devourerR1");
}
export function advanceDevourerAgenda(s: GameState, r: Runtime) {
  if (s.agenda === 2) {
    r.log(s, "The ritual begins. Enemies gain +1 fight and +1 evade.", "bad");
    findEnemies(s, r, D.start, 1, true);
  } else if (s.agenda === 3) {
    r.front(
      s,
      ...r.survivors(s).map((p) => ({
        kind: "test",
        actor: p.code,
        skill: "willpower" as const,
        difficulty: 6,
        source: D.ritual,
        title: r.name(D.ritual),
      })),
    );
  } else {
    s.locations.find((l) => l.code === D.site)!.active = true;
    if (s.act > 1)
      for (const en of [...s.enemies])
        if (en.location === D.site) r.discardEnemy(s, en);
    r.log(
      s,
      "Umôrdhoth rises at the Ritual Site. The act and agenda are replaced.",
      "bad",
    );
    r.spawn(s, D.boss, D.site);
  }
}

const effect = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "devourer",
  source,
  ...extra,
});
export function devourerTestEffects(t: Test, success: boolean): Effect[] {
  if (success) {
    if (t.source === D.paths && t.target)
      return [effect("leave", { target: t.target })];
    if (t.source === D.disrupt) return [effect("progress")];
  } else {
    if (t.source === D.ground)
      return [{ kind: "damage", source: D.ground, damage: 1, horror: 1 }];
    if (t.source === D.ritual) return [effect("madness")];
    if (t.source === D.wrath)
      return [effect("wrath", { amount: Math.abs(t.margin || 0) })];
  }
  return [];
}

export function devourerEffect(s: GameState, e: Effect, r: Runtime) {
  const p = s.player;
  switch (e.source) {
    case "leave":
      r.move(s, e.target!, true, true);
      break;
    case "progress":
      if (devourerAwake(s) || s.act !== 3) break;
      s.flags.game_ritualProgress = ritualProgress(s) + 1;
      r.log(
        s,
        `Disrupting the Ritual · ${ritualProgress(s)} of ${2 * s.partyOrder.length} clues.`,
        "good",
      );
      advanceDevourerAct(s, r);
      break;
    case "victory":
      r.finish(s, "devourerR2");
      break;
    case "madness": {
      const taken = new Set(
        [p, ...s.companions].flatMap((q) => [
          ...q.threats,
          ...[...q.deck, ...q.hand, ...q.discard].map((c) => c.code),
        ]),
      );
      const pool = ["01096", "01097", "01099", "01100"].filter(
        (c) => !taken.has(c),
      );
      if (!pool.length) break;
      const weakness = r.instance(s, r.shuffle(s, pool)[0]);
      p.hand.push(weakness);
      r.log(s, `${r.name(p.code)} draws ${r.name(weakness.code)}.`, "bad");
      r.front(s, { kind: "drawnCard", ...weakness });
      break;
    }
    case "wrath": {
      const n = e.amount || 0;
      if (!n) break;
      const next = n > 1 ? [effect("wrath", { amount: n - 1 })] : [];
      const hurt: Effect = {
        kind: "damage",
        source: D.wrath,
        damage: 1,
        horror: 1,
      };
      const cards = r.discardable(s);
      if (!cards.length) r.front(s, hurt, ...next);
      else
        r.choice(
          s,
          r.name(D.wrath),
          `${n} remaining. Choose a card to discard or suffer both consequences.`,
          [
            ...cards.map((c) => ({
              id: c.id,
              label: `Discard ${r.name(c.code)}`,
              effects: [{ kind: "discard", id: c.id }, ...next],
            })),
            {
              id: "hurt",
              label: "Take 1 damage and 1 horror",
              effects: [hurt, ...next],
            },
          ],
        );
      break;
    }
    case "doom": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (en) r.placeDoom(s, en, e.amount || 1);
      break;
    }
    case "cultist": {
      const targets = s.enemies.map((en) => ({
        en,
        distance: r.distance(s, p.location, en.location),
      }));
      const nearest = Math.min(...targets.map((t) => t.distance));
      const choices = targets
        .filter((t) => t.distance === nearest)
        .map(({ en }) => ({
          id: en.id,
          label: `${r.name(en.code)} · ${r.name(en.location)}`,
          effects: [effect("doom", { amount: e.amount, id: en.id })],
        }));
      if (choices.length === 1) r.front(s, ...choices[0].effects);
      else if (choices.length)
        r.choice(
          s,
          "The Devourer Below",
          `Place ${e.amount} doom on a nearest enemy.`,
          choices,
        );
      break;
    }
    case "monster": {
      const pool = [
        ...new Set(
          [...s.encounterDeck, ...s.encounterDiscard].filter(r.monster),
        ),
      ];
      if (!pool.length) {
        r.shuffle(s, s.encounterDeck);
        break;
      }
      const choices = pool.map((c) => ({
        id: c,
        label: r.name(c),
        effects: [effect("draw", { code: c })],
      }));
      if (choices.length === 1) r.front(s, ...choices[0].effects);
      else
        r.choice(
          s,
          "The Devourer Below",
          "Draw a Monster from the encounter deck or discard pile.",
          choices,
        );
      break;
    }
    case "draw": {
      const pile = s.encounterDiscard.includes(e.code!)
        ? s.encounterDiscard
        : s.encounterDeck;
      const i = pile.indexOf(e.code!);
      if (i < 0) break;
      pile.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      r.front(s, { kind: "revelation", code: e.code });
      break;
    }
  }
}

export function finishDevourer(
  s: GameState,
  result: string,
  earned: number,
  penalty: (p: Investigator) => number,
) {
  const c = s.campaign;
  const endings: Record<string, string> = {
    devourerR1:
      "The investigators broke the ritual before the Devourer could cross over.",
    devourerR2: "The investigators defeated Umôrdhoth in the woods.",
    devourerR3:
      "The investigators gave Lita to Umôrdhoth. The woods fell silent.",
    devourerNone: "The ritual consumed the last of Arkham’s defenders.",
  };
  c.result = Object.hasOwn(endings, result) ? result : "devourerNone";
  c.notes.push(endings[c.result]);
  if (s.victory.includes("01116")) c.ghoulPriestAlive = false;
  for (const p of [s.player, ...s.companions]) {
    if (p.threats.includes("12003")) p.physicalTrauma++;
    p.xp = Math.max(0, earned - Number(p.flags.game_xpPenalty ?? penalty(p)));
  }
  c.xp = s.player.xp;
  c.physicalTrauma = s.player.physicalTrauma;
  c.mentalTrauma = s.player.mentalTrauma;
}
