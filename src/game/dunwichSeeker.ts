import { card } from "./data";
import { allyBlanked } from "./dunwichEncounters";
import type { ScholarRuntime } from "./dunwichScholar";
import type { Effect, GameState, Skill, Test } from "./types";

export const DWS = {
  plan: "02107",
  pathfinder: "02108",
  student: "02149",
  deduction: "02150",
  sketches: "02186",
  education: "02187",
  mind: "02227",
  expose: "02228",
  restorative: "02262",
  acid: "02263",
  freezing: "02264",
  maleson: "02302",
  reality: "02303",
};

const effect = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "dunwichSeeker",
  source,
  ...extra,
});
type Runtime = Pick<
  ScholarRuntime,
  | "front"
  | "log"
  | "choice"
  | "shuffle"
  | "testStart"
  | "enemyFight"
  | "effectiveShroud"
>;
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
const revealed = (s: GameState) =>
  s.locations.filter((l) => l.active && l.revealed);

export function solutionBase(code: string | undefined, skill: Skill) {
  if (
    (code === DWS.acid && skill === "combat") ||
    (code === DWS.freezing && skill === "agility")
  )
    return 6;
  return undefined;
}
export const restorativeTargets = (s: GameState) =>
  [s.player, ...s.companions].filter(
    (p) =>
      p.status === "active" &&
      p.location === s.player.location &&
      p.damage > 0 &&
      !p.threats.includes("60453"),
  );
export function useRestorative(s: GameState, r: Runtime) {
  const targets = restorativeTargets(s);
  if (targets.length)
    r.choice(
      s,
      "Restorative Concoction",
      "Heal 2 damage from an investigator here.",
      targets.map((p) => ({
        id: p.code,
        label: card(p.code).name + " · heal " + Math.min(2, p.damage),
        effects: [{ kind: "healDamage", target: p.code, amount: 2 }],
      })),
    );
}
export function resolveStudent(s: GameState, id: string, r: Runtime) {
  if (
    !s.player.assets.some((a) => a.id === id && a.code === DWS.student) ||
    !here(s).clues ||
    allyBlanked(s.player, DWS.student)
  )
    return;
  r.choice(
    s,
    "Art Student",
    "Discover 1 clue at " + card(here(s).code).name + "?",
    [
      {
        id: "use",
        label: "Discover a clue",
        effects: [{ kind: "discover", amount: 1 }],
      },
      { id: "skip", label: "Decline", effects: [] },
    ],
  );
}
export function beginReality(s: GameState, r: Runtime) {
  const shroud = Math.max(0, ...revealed(s).map((l) => r.effectiveShroud(l)));
  r.testStart(
    s,
    "investigate",
    "intellect",
    shroud,
    card(DWS.reality).name,
    s.player.location,
    DWS.reality,
  );
}
export function realityDiscoveries(
  s: GameState,
  at: string,
  extra: number,
): Effect[] {
  return revealed(s)
    .filter((l) => l.clues)
    .map((l) => ({
      kind: "discover",
      target: l.code,
      amount: 1 + (l.code === at ? extra : 0),
      data: { byInvestigation: true },
    }));
}

// The reduction follows the specific enemy until a single attack (including
// one by a teammate) or the end of this phase. It does not alter other tests
// that merely refer to an enemy's printed or modified fight value.
const exposeKey = (s: GameState, id: string) => "expose_" + s.phase + "_" + id;
export const exposed = (s: GameState, id: string) =>
  Number(s.flags[exposeKey(s, id)] || 0);
export function exposeTargets(s: GameState, immune: (c: string) => boolean) {
  return s.enemies.filter(
    (en) => en.location === s.player.location && !immune(en.code),
  );
}
export function playExpose(
  s: GameState,
  r: Runtime,
  immune: (code: string) => boolean,
) {
  const targets = exposeTargets(s, immune);
  if (targets.length)
    r.choice(
      s,
      card(DWS.expose).name,
      "Choose an enemy here. Test intellect against its fight value.",
      targets.map((en) => ({
        id: en.id,
        label: card(en.code).name + " · " + r.enemyFight(s, en),
        effects: [effect("expose", { target: en.id })],
      })),
    );
}
export function exposeResult(s: GameState, t: Test, r: Runtime) {
  if (
    !t.success ||
    !t.target ||
    !t.margin ||
    !s.enemies.some((en) => en.id === t.target)
  )
    return;
  s.flags[exposeKey(s, t.target)] = exposed(s, t.target) + t.margin;
  r.log(
    s,
    "Expose Weakness reduces the target’s fight by " +
      t.margin +
      " for the next attack this phase.",
    "good",
  );
}
export function consumeExpose(s: GameState, enemy: string) {
  const amount = exposed(s, enemy);
  if (amount) delete s.flags[exposeKey(s, enemy)];
  return amount;
}

// Offer cancellation at the actual deck draw, before Peril, Surge, the
// revelation and any discard handling. Drawing a card from under a location
// or finding an encounter by a search does not qualify.
export function offerMaleson(s: GameState, e: Effect, r: Runtime) {
  const p = s.player;
  if (!e.code || !p.clues || allyBlanked(p, DWS.maleson)) return false;
  const ally = p.assets.find((a) => a.code === DWS.maleson && !a.exhausted);
  if (!ally) return false;
  r.choice(
    s,
    card(DWS.maleson).name,
    "You drew " +
      card(e.code).name +
      ". Exhaust Dr. Maleson and place 1 clue here to cancel this draw?",
    [
      {
        id: "use",
        label: "Shuffle the card back and draw again",
        effects: [
          effect("maleson", { id: ally.id, code: e.code, data: e.data }),
        ],
      },
      {
        id: "skip",
        label: "Keep the encounter",
        effects: [{ kind: "revelation", code: e.code, data: e.data }],
      },
    ],
  );
  return true;
}
export function resolveDunwichSeeker(s: GameState, e: Effect, r: Runtime) {
  switch (e.source) {
    case "expose": {
      const en = s.enemies.find(
        (en) => en.id === e.target && en.location === s.player.location,
      );
      if (en)
        r.testStart(
          s,
          "ability",
          "intellect",
          r.enemyFight(s, en),
          card(DWS.expose).name,
          en.id,
          DWS.expose,
        );
      break;
    }
    case "maleson": {
      const ally = s.player.assets.find(
        (a) => a.id === e.id && a.code === DWS.maleson,
      );
      if (!ally || ally.exhausted || !s.player.clues) return;
      ally.exhausted = true;
      s.player.clues--;
      here(s).clues++;
      s.encounterDeck.push(e.code!);
      r.shuffle(s, s.encounterDeck);
      r.log(
        s,
        "Dr. William T. Maleson cancels the draw and shuffles " +
          card(e.code!).name +
          " back.",
        "good",
      );
      r.front(s, { kind: "encounter", data: e.data });
      break;
    }
    case "student":
      resolveStudent(s, e.id!, r);
      break;
  }
}
