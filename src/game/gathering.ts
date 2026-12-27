import type {
  Choice,
  Difficulty,
  Effect,
  Enemy,
  GameState,
  Investigator,
} from "./types";
import type { Scenario } from "./scenario";

// scenario.ts is imported by data.ts. Keep this module independent of
// the runtime card registry so chapter registration cannot form a cycle.
export const STUDY = "01111",
  HALLWAY = "01112",
  ATTIC = "01113",
  CELLAR = "01114",
  PARLOR = "01115",
  PRIEST = "01116",
  LITA = "01117";

export const GATHERING: Scenario = {
  code: "01104",
  name: "The Gathering",
  campaign: "Night of the Zealot",
  reference: "01104",
  start: STUDY,
  locations: [STUDY, HALLWAY, ATTIC, CELLAR, PARLOR],
  connections: {
    [STUDY]: [],
    [HALLWAY]: [ATTIC, CELLAR, PARLOR],
    [ATTIC]: [HALLWAY],
    [CELLAR]: [HALLWAY],
    [PARLOR]: [HALLWAY],
  } as Record<string, string[]>,
  map: {
    early: { [STUDY]: [50, 50] },
    late: {
      [HALLWAY]: [48, 50],
      [ATTIC]: [18, 25],
      [CELLAR]: [18, 75],
      [PARLOR]: [82, 50],
    },
    narrowEarly: { [STUDY]: [50, 50] },
    narrowLate: {
      [HALLWAY]: [50, 50],
      [ATTIC]: [17, 25],
      [CELLAR]: [17, 75],
      [PARLOR]: [83, 50],
    },
  } as Record<string, Record<string, [number, number]>>,
  agendas: ["01105", "01106", "01107"],
  agendaDoom: [3, 7, 10],
  acts: ["01108", "01109", "01110"],
  // Trapped can advance during the investigation phase. Only The Barrier
  // uses the end-of-round clue payment window.
  actClueCost: { 2: { perInvestigator: 3, at: HALLWAY } } as Record<
    number,
    { perInvestigator: number; at?: string }
  >,
  actObjective: (act: number, size: number) =>
    [
      `Spend ${2 * size} group clues to leave the Study during the investigation phase.`,
      `Spend ${3 * size} clues as a group in the Hallway at the end of the round.`,
      "Defeat the Ghoul Priest. You may persuade Lita to join you in the Parlor.",
    ][act - 1],
  // Flesh-Eater and Icy Ghoul plus Rats, Ghouls, Striking Fear,
  // Ancient Evils and Chilling Cold at the supplied print quantities.
  encounterDeck: [
    "01118",
    "01119",
    "01159",
    "01159",
    "01159",
    "01160",
    "01160",
    "01160",
    "01161",
    "01162",
    "01162",
    "01162",
    "01163",
    "01163",
    "01163",
    "01164",
    "01164",
    "01165",
    "01165",
    "01166",
    "01166",
    "01166",
    "01167",
    "01167",
    "01168",
    "01168",
  ],
  fireSetAside: 0,
  boss: PRIEST,
};

export function setupGathering(s: GameState) {
  for (const l of s.locations) {
    l.active = l.revealed = l.code === STUDY;
    l.clues = l.active ? 2 * s.partyOrder.length : 0;
  }
  s.bag = s.bag.filter((token) => token !== "elder_thing");
  if (!s.bag.includes("cultist")) s.bag.push("cultist");
}

export const gatheringDrawAgain = (difficulty: Difficulty, token: string) =>
  (difficulty === "hard" || difficulty === "expert") && token === "cultist";

export function gatheringModifier(
  token: string,
  hard: boolean,
  ghouls: number,
) {
  if (token === "skull") return hard ? -2 : -ghouls || 0;
  if (token === "cultist") return hard ? 0 : -1;
  if (token === "tablet") return hard ? -4 : -2;
}

export function litaController(s: GameState, at = s.player.location) {
  return [s.player, ...s.companions].find(
    (p) =>
      p.status === "active" &&
      p.location === at &&
      !p.threats.includes("02088") &&
      p.assets.some((a) => a.code === LITA),
  );
}
export function gatheringSpawn(code: string) {
  if (code === "01118") return ATTIC;
  if (code === "01119") return CELLAR;
}

export function gatheringAction(s: GameState, kind: string) {
  if (s.scenarioId !== GATHERING.code)
    return "This action is only available in The Gathering.";
  if (kind === "leaveStudy") {
    if (
      s.act !== 1 ||
      s.phase !== "investigation" ||
      s.player.location !== STUDY
    )
      return "The group can leave the Study during Act 1.";
    if (s.window?.test) return "Complete the current test before advancing.";
    const count = s.partyOrder.length * 2;
    const clues = [s.player, ...s.companions].reduce(
      (n, p) => n + (p.status === "active" ? p.clues : 0),
      0,
    );
    if (clues < count) return `You need ${count} group clues.`;
  } else if (s.player.location !== PARLOR || !s.flags.game_litaInParlor) {
    return "Lita Chantler must be in the Parlor with you.";
  }
  return null;
}

// Shared engine operations remain responsible for engagement, damage,
// reactions, slot replacement and a reproducible shuffle on reload.
interface GatheringRules {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(s: GameState, message: string, tone?: "good" | "bad" | "story"): void;
  finish(s: GameState, result: string): void;
  shuffle(s: GameState, codes: string[]): string[];
  discardEnemy(s: GameState, en: Enemy): void;
  spawn(s: GameState, code: string, target: string): void;
  revealLocation(s: GameState, code: string): void;
  makeRoom(s: GameState, code: string, resume: Effect): boolean;
  isGhoul(code: string): boolean;
  name(code: string): string;
}

export function advanceGatheringAct(s: GameState, r: GatheringRules) {
  if (s.act === 1) {
    s.act = 2;
    for (const en of [...s.enemies])
      if (en.location === STUDY) r.discardEnemy(s, en);
    for (const l of s.locations) {
      l.active = l.code !== STUDY;
      if (l.code === STUDY) {
        l.clues = 0;
        if (l.fog) {
          s.encounterDiscard.push("01168");
          delete l.fog;
        }
        for (const attachment of l.attached || []) {
          const owner = [s.player, ...s.companions].find(
            (p) => p.code === attachment.owner,
          );
          owner?.discard.push({ id: attachment.id, code: attachment.code });
        }
        delete l.attached;
      }
    }
    for (const p of [s.player, ...s.companions])
      if (p.status === "active") p.location = HALLWAY;
    r.revealLocation(s, HALLWAY);
    r.log(
      s,
      "The Study disappears. Everyone enters the Hallway, where a barrier blocks the Parlor.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    r.revealLocation(s, PARLOR);
    s.flags.game_litaInParlor = true;
    r.spawn(s, PRIEST, HALLWAY);
    r.log(
      s,
      "The barrier falls. Lita Chantler is in the Parlor. The Ghoul Priest appears in the Hallway.",
      "story",
    );
  }
}

export function advanceGatheringAgenda(s: GameState, r: GatheringRules) {
  const actor = s.leadInvestigator;
  if (s.agenda === 2) {
    r.front(s, {
      kind: "gathering",
      source: "discardChoice",
      code: "01105",
      actor,
    });
    return;
  }
  if (s.agenda === 3) {
    s.encounterDeck.push(...s.encounterDiscard.splice(0));
    r.shuffle(s, s.encounterDeck);
    while (s.encounterDeck.length) {
      const code = s.encounterDeck.shift()!;
      if (r.isGhoul(code)) {
        r.log(
          s,
          "Rise of the Ghouls · the lead investigator draws " +
            r.name(code) +
            ".",
          "bad",
        );
        r.front(s, { kind: "revelation", actor, code });
        return;
      }
      s.encounterDiscard.push(code);
    }
    r.log(s, "Rise of the Ghouls found no Ghoul enemy.");
    return;
  }
  r.finish(s, s.act === 3 ? "gatheringEscaped" : "gatheringR3");
}

export function gatheringEffect(s: GameState, e: Effect, r: GatheringRules) {
  if (s.scenarioId !== GATHERING.code && e.source !== "litaAttack") return;
  const team = [s.player, ...s.companions].filter((p) => p.status === "active");
  switch (e.source) {
    case "discardChoice":
      r.choice(
        s,
        "What’s Going On?!",
        "The lead investigator chooses how the group responds.",
        [
          {
            id: "discard",
            label: "Each investigator discards 1 random card",
            effects: team.map((p) => ({
              kind: "discardRandom",
              actor: p.code,
            })),
          },
          {
            id: "horror",
            label: "The lead investigator takes 2 horror",
            effects: [
              {
                kind: "damage",
                horror: 2,
                actor: s.leadInvestigator,
                source: "01105",
              },
            ],
          },
        ],
      );
      break;
    case "ghoulSearch": {
      const options: Choice[] = [];
      for (const [source, pile] of [
        ["deck", s.encounterDeck],
        ["discard", s.encounterDiscard],
      ] as const)
        for (const code of new Set(pile.filter(r.isGhoul)))
          options.push({
            id: `${source}-${code}`,
            label: `${r.name(code)} · ${source === "deck" ? "encounter deck" : "discard pile"}`,
            effects: [
              { kind: "gathering", source: "drawGhoul", target: source, code },
            ],
          });
      if (s.encounterDeck.length) s.flags.game_lastDeckLook = s.nextId;
      if (options.length === 1) r.front(s, ...options[0].effects);
      else if (options.length)
        r.choice(
          s,
          "The Gathering",
          "The skull makes you draw a Ghoul enemy. Choose one and shuffle the encounter deck.",
          options,
        );
      else {
        r.shuffle(s, s.encounterDeck);
        r.log(s, "No Ghoul enemy was found.");
      }
      break;
    }
    case "drawGhoul": {
      const pile = e.target === "deck" ? s.encounterDeck : s.encounterDiscard;
      const index = pile.indexOf(e.code!);
      if (index < 0) break;
      const [code] = pile.splice(index, 1);
      r.shuffle(s, s.encounterDeck);
      r.front(s, { kind: "revelation", code });
      break;
    }
    case "moveGhoul": {
      const en = s.enemies.find((x) => x.id === e.id);
      if (!en || en.engaged || en.location === PARLOR || en.location === STUDY)
        break;
      r.front(s, {
        kind: "enemyMove",
        id: en.id,
        target: en.location === HALLWAY ? PARLOR : HALLWAY,
        actor: "scenario",
      });
      break;
    }
    case "ghoulDoom": {
      const count = s.enemies.filter(
        (en) =>
          r.isGhoul(en.code) &&
          (en.location === HALLWAY || en.location === PARLOR),
      ).length;
      if (count) {
        s.doom += count;
        r.log(
          s,
          `The Ghouls in the Hallway and Parlor add ${count} doom.`,
          "bad",
        );
      }
      break;
    }
    case "takeLita":
      if (!s.flags.game_litaInParlor || r.makeRoom(s, LITA, e)) break;
      delete s.flags.game_litaInParlor;
      s.player.assets.push({
        id: `i${s.nextId++}`,
        code: LITA,
        exhausted: false,
        damage: 0,
        horror: 0,
        uses: 0,
      });
      r.log(
        s,
        `${r.name(s.player.code)} takes control of Lita Chantler.`,
        "good",
      );
      break;
    case "litaAttack": {
      const hit = e.data?.hit as Effect;
      const attacking = team.find((p) => p.code === hit.actor);
      if (!attacking || !litaController(s, attacking.location)) {
        r.front(s, hit);
        break;
      }
      r.choice(
        s,
        "Lita Chantler",
        `${r.name(attacking.code)} hit a Monster at Lita’s location. Increase the damage from this attack?`,
        [
          {
            id: "damage",
            label: "Deal 1 additional damage",
            effects: [{ ...hit, amount: hit.amount! + 1 }],
          },
          { id: "skip", label: "Decline", effects: [hit] },
        ],
      );
      break;
    }
    case "house":
      r.choice(
        s,
        "What Have You Done?",
        "The Ghoul Priest is defeated. The lead investigator decides the fate of the house.",
        [
          {
            id: "burn",
            label: "Burn down the house · R1",
            effects: [
              { kind: "finish", source: "gatheringR1", actor: "scenario" },
            ],
          },
          {
            id: "keep",
            label: "Keep the house · R2",
            effects: [
              { kind: "finish", source: "gatheringR2", actor: "scenario" },
            ],
          },
        ],
      );
      break;
  }
}

/** The supplied catalog has the card objectives and numbered outcomes but
 * no campaign guide. The browser records the visible choices and victory
 * points. Only the last agenda explicitly gives physical trauma. */
export function finishGathering(
  s: GameState,
  result: string,
  earned: number,
  penalty: (p: Investigator) => number,
) {
  const team = [s.player, ...s.companions];
  const c = s.campaign;
  const ending =
    result === "defeat" || result === "resigned" ? "gatheringNone" : result;
  c.result = ending;
  c.houseBurned = ending === "gatheringR1";
  c.ghoulPriestAlive = !s.victory.includes(PRIEST);
  if (
    c.houseBurned ||
    ending === "gatheringNone" ||
    ending === "gatheringEscaped"
  ) {
    c.litaBearer =
      team.find((p) => p.assets.some((a) => a.code === LITA))?.code ||
      s.leadInvestigator;
    c.notes.push("Lita Chantler joined the investigation.");
  }
  c.notes.push(
    c.ghoulPriestAlive
      ? "The Ghoul Priest survived."
      : "The investigators defeated the Ghoul Priest.",
  );
  c.notes.push(
    c.houseBurned
      ? "The investigators burned down the house."
      : ending === "gatheringR2"
        ? "The investigators kept the house."
        : ending === "gatheringR3"
          ? "The ghouls trapped the investigators in the house."
          : ending === "gatheringEscaped"
            ? "The investigators escaped as the ghouls overran the house."
            : "The investigation at the house ended before the Ghoul Priest was defeated.",
  );
  for (const p of team) {
    if (
      (ending === "gatheringR3" || ending === "gatheringEscaped") &&
      p.status === "active"
    ) {
      p.status = "defeated";
      p.turnEnded = true;
      if (ending === "gatheringEscaped") p.physicalTrauma++;
    }
    if (p.threats.includes("12003")) p.physicalTrauma++;
    p.xp = Math.max(0, earned - Number(p.flags.game_xpPenalty ?? penalty(p)));
  }
  c.xp = s.player.xp;
  c.physicalTrauma = s.player.physicalTrauma;
  c.mentalTrauma = s.player.mentalTrauma;
}
