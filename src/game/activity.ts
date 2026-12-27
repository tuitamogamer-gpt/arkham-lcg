import { CAMPUS as M, centres, wings } from "./activityBoard";
import type { GameState, Investigator, Skill, Effect } from "./types";
import { card } from "./data";
import { hasTrait } from "./cards";
import { allyBlanked } from "./dunwichEncounters";
import {
  awardStory,
  type ScholarRuntime,
  type ScholarControl,
} from "./dunwichScholar";

const site = (s: GameState, at = s.player.location) =>
  s.locations.find((l) => l.code === at)!;
const activate = (s: GameState, c: string) => {
  site(s, c).active = true;
};
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const effect = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "activity",
  source,
  ...extra,
});
function possession(s: GameState, code: string, r: ScholarRuntime) {
  s.player.assets.push({
    ...r.instance(s, code),
    uses: 0,
    exhausted: false,
    damage: 0,
    horror: 0,
  });
  r.log(
    s,
    `${card(s.player.code).name} takes control of ${card(code).name}.`,
    "good",
  );
}

export function setupActivity(s: GameState) {
  const omit = s.campaign.dunwich?.houseCompleted ? M.offices : M.late;
  s.locations = s.locations.filter((l) => l.code !== omit);
  for (const l of s.locations) l.active = centres.includes(l.code);
}

export function campusLocked(s: GameState, at: string) {
  return (
    wings.includes(at) &&
    !site(s, at)?.revealed &&
    !s.player.assets.some(
      (a) => a.code === M.jazz && !allyBlanked(s.player, a.code),
    )
  );
}
export function revealCampus(s: GameState, c: string, r: ScholarRuntime) {
  if (c === M.union) activate(s, M.dorm);
  if (c === M.science) activate(s, M.lab);
  if (c === M.admin)
    activate(
      s,
      s.locations.some((l) => l.code === M.offices) ? M.offices : M.late,
    );
  if (c !== M.offices) return;
  const humanoids = [
    ...new Set(
      [...s.encounterDeck, ...s.encounterDiscard].filter(
        (code) =>
          card(code).type_code === "enemy" && hasTrait(code, "Humanoid"),
      ),
    ),
  ];
  if (!humanoids.length) {
    r.shuffle(s, s.encounterDeck);
    r.log(s, "The Faculty Offices search finds no Humanoid enemy.");
    return;
  }
  r.choice(
    s,
    "Faculty Offices",
    "Choose a Humanoid from the encounter deck or discard pile to spawn here.",
    humanoids.map((code) => ({
      id: code,
      label: card(code).name,
      effects: [effect("officeSpawn", { code })],
    })),
  );
}

export const activityFast = ["campusSearch", "saveStudents", "findRice"];
export const activityActions = [
  ...activityFast,
  "findJazz",
  "parleyJazz",
  "studentUnion",
  "alchemy",
  "concoction",
];
export function activityControls(s: GameState): ScholarControl[] {
  if (s.scenarioId !== M.scenario) return [];
  const controls: ScholarControl[] = [];
  const n = s.partyOrder.length;
  const here = site(s);
  if (s.act === 1)
    controls.push({
      kind: "campusSearch",
      label: `Search for the janitor · ${3 * n} group clues · Fast`,
      fast: true,
    });
  if (s.act === 2)
    controls.push({
      kind: "findJazz",
      label: `Look for Jazz · 1 clue · discard ${n === 1 ? 10 : 5} encounter cards · 1 action`,
    });
  if (here?.jazz)
    controls.push({
      kind: "parleyJazz",
      label: "Parley with Jazz · intellect (3) · 1 action",
    });
  if (here?.code === M.union)
    controls.push({
      kind: "studentUnion",
      label: "Student Union · heal 1 damage and 1 horror · 2 actions",
    });
  if (here?.code === M.offices)
    controls.push({
      kind: "findRice",
      label: `Rescue Rice · spend ${2 * n} group clues here · Fast`,
      fast: true,
    });
  if (here?.code === M.dorm)
    controls.push({
      kind: "saveStudents",
      label: `Evacuate the dorms · spend ${3 * n} group clues here · Fast`,
      fast: true,
    });
  if (here?.code === M.lab)
    controls.push({
      kind: "alchemy",
      label: "Investigate the Alchemy Labs · take the Concoction · 1 action",
    });
  if (s.player.assets.some((a) => a.code === M.concoction))
    for (const en of s.enemies.filter(
      (en) => en.location === here.code && (!en.aloof || en.engaged),
    ))
      controls.push({
        kind: "concoction",
        target: en.id,
        label: `Alchemical Concoction · fight ${card(en.code).name} with intellect · ${en.code === M.experiment ? 7 : 1} damage`,
      });
  return controls;
}
export function activityBlocked(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: ScholarRuntime,
) {
  if (!activityControls(s).some((c) => c.kind === kind && c.target === target))
    return "This campus ability is unavailable.";
  const n = s.partyOrder.length;
  const here = site(s);
  if (kind === "campusSearch" && r.groupClues(s) < 3 * n)
    return `Investigators need ${3 * n} clues together.`;
  if (kind === "findJazz" && !s.player.clues)
    return "Spend 1 of your own clues.";
  if (
    kind === "studentUnion" &&
    !s.player.horror &&
    (!s.player.damage || s.player.threats.includes("60453"))
  )
    return "You have nothing to heal.";
  if (kind === "alchemy" && here.lockedDoor)
    return "Locked Door prevents investigating here.";
  if (
    ["findRice", "saveStudents"].includes(kind) &&
    r.groupClues(s, here.code) < (kind === "findRice" ? 2 : 3) * n
  )
    return "The group needs more clues at this location.";
  return null;
}
export function performActivity(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: ScholarRuntime,
) {
  const n = s.partyOrder.length;
  const here = site(s);
  switch (kind) {
    case "campusSearch":
      r.front(s, { kind: "payGroup", amount: 3 * n }, { kind: "advanceAct" });
      break;
    case "findJazz": {
      const dealt = s.encounterDeck.splice(0, n === 1 ? 10 : 5);
      s.encounterDiscard.push(...dealt);
      r.log(
        s,
        `Discarded ${dealt.length} encounter cards while looking for Jazz.`,
      );
      break;
    }
    case "parleyJazz":
      r.testStart(
        s,
        "parley",
        "intellect",
        3,
        "Parley with Jazz",
        here.code,
        M.jazz,
      );
      break;
    case "studentUnion":
      r.front(s, { kind: "heal", damage: 1, horror: 1 });
      break;
    case "findRice":
    case "saveStudents":
      r.front(
        s,
        {
          kind: "payGroup",
          source: here.code,
          amount: n * (kind === "findRice" ? 2 : 3),
        },
        effect("finish", {
          target: kind === "findRice" ? "activityR1" : "activityR2",
        }),
      );
      break;
    case "alchemy":
      r.testStart(
        s,
        "investigate",
        "intellect",
        r.effectiveShroud(here),
        "Investigate the Alchemy Labs",
        here.code,
        M.concoction,
      );
      break;
    case "concoction": {
      const en = s.enemies.find((en) => en.id === target);
      if (!en) break;
      const t = r.testStart(
        s,
        "fight",
        "intellect",
        r.enemyFight(s, en),
        `Fight ${card(en.code).name}`,
        en.id,
        M.concoction,
      );
      if (en.code === M.experiment) t.extraDamage = 6;
      break;
    }
  }
}
export function advanceActivityAct(s: GameState, r: ScholarRuntime) {
  if (s.act === 1) {
    s.act = 2;
    s.encounterDeck = r.shuffle(s, [
      ...s.encounterDeck,
      ...s.encounterDiscard.splice(0),
      M.jazz,
    ]);
    r.log(
      s,
      "The encounter discard pile and Jazz Mulligan are shuffled into the encounter deck.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    activate(s, M.lab);
    site(s, M.lab).concoction = !!s.campaign.dunwich?.houseCompleted;
    if (s.agenda <= 2 && !s.enemies.some((en) => en.code === M.experiment))
      r.spawn(s, M.experiment, M.lab);
    r.log(
      s,
      "The Experiment is loose. Search for Rice, save the students or stop the beast.",
      "story",
    );
  } else r.finish(s, "activityR3");
}

function advanceExperiment(s: GameState, r: ScholarRuntime) {
  activate(s, M.dorm);
  const en = s.enemies.find((x) => x.code === M.experiment);
  if (!en) {
    r.spawn(s, M.experiment, M.science);
    return;
  }
  const path = [M.lab, M.science, M.quad, M.union, M.dorm];
  const i = path.indexOf(en.location);
  const target =
    i < 0 ? (wings.includes(en.location) ? M.admin : M.quad) : path[i + 1];
  if (target)
    r.front(s, { kind: "enemyMove", id: en.id, target, source: M.scenario });
  else if (en.location === M.dorm) r.front(s, effect("arrival"));
}

export function advanceActivityAgenda(s: GameState, r: ScholarRuntime) {
  if (s.agenda === 2) {
    const hits = active(s)
      .filter((p) => p.discard.length >= 5)
      .map((p) => ({
        kind: "damage",
        actor: p.code,
        horror: p.discard.length >= 10 ? 2 : 1,
        source: "02042",
      }));
    const delayed = !!s.campaign.dunwich?.houseCompleted;
    r.front(
      s,
      ...(hits.length
        ? [{ kind: "damageGroup", actor: "scenario", data: { effects: hits } }]
        : []),
      ...(delayed ? [effect("monster", { actor: "scenario" })] : []),
    );
    r.log(
      s,
      "The halls fall quiet. Each investigator checks the size of their own discard pile.",
      "story",
    );
  } else {
    s.agenda = 3;
    advanceExperiment(s, r);
  }
}

export function resolveActivity(s: GameState, e: Effect, r: ScholarRuntime) {
  switch (e.source) {
    case "monster":
      s.agenda = 3;
      advanceExperiment(s, r);
      break;
    case "arrival": {
      if (s.flags.game_activityDelayed) break;
      s.flags.game_activityDelayed = true;
      const effects = active(s).map((p) => ({
        kind: "damage",
        actor: p.code,
        horror: 3,
        source: "02044",
      }));
      r.front(
        s,
        { kind: "damageGroup", actor: "scenario", data: { effects } },
        effect("finish", { actor: "scenario", target: "activityR4" }),
      );
      break;
    }
    case "finish":
      if (e.target === "activityR3") s.act = 3;
      r.finish(s, e.target!);
      break;
    case "jazz":
      site(s).jazz = true;
      r.log(
        s,
        `Jazz Mulligan is at ${card(s.player.location).name}. Parley to enlist his help.`,
        "story",
      );
      break;
    case "takeJazz": {
      const l = site(s, e.target);
      if (!l?.jazz) break;
      delete l.jazz;
      possession(s, M.jazz, r);
      if (s.act === 2) advanceActivityAct(s, r);
      break;
    }
    case "takeConcoction":
      if (site(s, M.lab).concoction) {
        delete site(s, M.lab).concoction;
        possession(s, M.concoction, r);
      } else r.log(s, "The labs hold no Alchemical Concoction.");
      break;
    case "removeConcoction":
      s.player.assets = s.player.assets.filter((a) => a.code !== M.concoction);
      r.log(s, "Alchemical Concoction has been removed from the game.");
      break;
    case "officeSpawn": {
      const stack = s.encounterDiscard.includes(e.code!)
        ? s.encounterDiscard
        : s.encounterDeck;
      const index = stack.indexOf(e.code!);
      if (index >= 0) {
        stack.splice(index, 1);
        r.spawn(s, e.code!, M.offices);
      }
      r.shuffle(s, s.encounterDeck);
      break;
    }
    case "discard": {
      const cards = r.discardTop(s, s.player, e.amount || 0);
      r.log(
        s,
        `Discarded ${cards.length} card${cards.length === 1 ? "" : "s"} for ${card(e.code!).name}.`,
      );
      break;
    }
    case "armitage": {
      const a = s.player.assets.find((a) => a.id === e.id);
      const cards = s.player.hand.filter(
        (c) =>
          (e.data?.ids as string[]).includes(c.id) &&
          !card(c.code).subtype_code,
      );
      if (!a || a.exhausted || allyBlanked(s.player, a.code) || !cards.length)
        break;
      r.choice(
        s,
        card(M.armitage).name,
        "Discard a card you just drew and exhaust Dr. Armitage to gain 3 resources?",
        [
          ...cards.map((c) => ({
            id: c.id,
            label: `Discard ${card(c.code).name}`,
            effects: [
              { kind: "exhaust", id: a.id },
              { kind: "discard", id: c.id },
              { kind: "gain", amount: 3 },
            ],
          })),
          { id: "skip", label: "Decline", effects: [] },
        ],
      );
      break;
    }
    case "rice": {
      const a = s.player.assets.find((a) => a.id === e.id);
      if (!a || a.exhausted || allyBlanked(s.player, a.code)) break;
      r.choice(
        s,
        card(M.rice).name,
        "You discovered the last clue here. Exhaust Professor Rice to draw 1 card?",
        [
          {
            id: "draw",
            label: "Exhaust Rice and draw",
            effects: [
              { kind: "exhaust", id: a.id },
              { kind: "draw", amount: 1 },
            ],
          },
          { id: "skip", label: "Decline", effects: [] },
        ],
      );
      break;
    }
  }
}

export function finishActivity(s: GameState, result: string) {
  const d = (s.campaign.dunwich ??= {});
  if (s.flags.game_activityDelayed) result = s.campaign.result = "activityR4";
  d.activityCompleted = true;
  d.activityResult = result;
  d.activityDelayed = result === "activityR4";
  d.riceRescued = result === "activityR1";
  d.studentsRescued = result === "activityR2";
  d.experimentDefeated = result === "activityR3";
  if (d.riceRescued) awardStory(s, s.player.code, M.rice);
  s.campaign.notes.push(
    d.riceRescued
      ? "Professor Warren Rice was rescued and joined the investigators."
      : d.studentsRescued
        ? "The students escaped from the Dormitories."
        : d.experimentDefeated
          ? "The investigators destroyed The Experiment."
          : d.activityDelayed
            ? "The Experiment reached the Dormitories. The investigators were delayed."
            : "The investigators left campus without finding Professor Rice.",
  );
}

export const campusDiscardCount = (hard: boolean) => (hard ? 3 : 2);
const printedCost = (code: string) => Math.max(0, card(code).cost || 0);
export function campusPenalty(p: Investigator, hard: boolean) {
  return p.deck
    .slice(0, campusDiscardCount(hard))
    .reduce((n, c) => n + printedCost(c.code), 0);
}
// Public odds must not reveal the top of the investigator deck. Count all
// samples without replacement by printed cost, independent of deck order.
export function campusPassRate(
  p: Investigator,
  hard: boolean,
  passes: (mod: number) => number,
) {
  const n = Math.min(p.deck.length, campusDiscardCount(hard));
  const ways = Array.from({ length: n + 1 }, () => new Map<number, number>());
  ways[0].set(0, 1);
  for (const c of p.deck) {
    const cost = printedCost(c.code);
    for (let i = n; i > 0; i--)
      for (const [sub, amount] of ways[i - 1])
        ways[i].set(sub + cost, (ways[i].get(sub + cost) || 0) + amount);
  }
  let total = 0,
    hits = 0;
  for (const [cost, count] of ways[n]) {
    total += count;
    hits += count * passes(-cost);
  }
  return hits / total;
}
export function campusSymbol(
  s: GameState,
  token: string,
  p: Investigator,
  hard: boolean,
) {
  if (token === "skull") return hard ? -2 : -1;
  if (token === "cultist") return p.discard.length < 10 ? -1 : hard ? -5 : -3;
  if (token === "elder_thing")
    return s.test?.activityPenalty ? -s.test.activityPenalty : 0;
  return undefined;
}
export function campusFailure(s: GameState, skill: Skill) {
  return s.player.location === M.science && skill === "willpower";
}
