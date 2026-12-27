import { card } from "./data";
import {
  EXPRESS as X,
  passengers,
  coaches,
  engines,
  type TrainRules,
  type TrainAction,
} from "./dunwichTrain";
import type { GameState, Effect, Skill, Test } from "./types";
const team = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
export const atExpress = (s: GameState) => s.scenarioId === X.scenario;
const fx = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const expressEffect = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => fx("express", { source, ...extra });
const adjacent = (s: GameState, offset: number, code = s.player.location) => {
  const i = s.locations.findIndex((l) => l.code === code);
  const l = s.locations[i + offset];
  return l?.active ? l : undefined;
};
export function expressActions(s: GameState): TrainAction[] {
  if (!atExpress(s)) return [];
  const actions: TrainAction[] = [];
  const here = s.locations.find((l) => l.code === s.player.location)!;
  if (here.passengers)
    actions.push({
      kind: "expressParley",
      label: "Parley · take control of a Helpless Passenger",
    });
  if (here.code === X.sleeping && !s.campaign.dunwich?.luggageStolenBy)
    actions.push({
      kind: "expressLuggage",
      label: "Steal a passenger’s luggage · gain 3 resources",
    });
  if (here.code === X.parlor && here.clues)
    actions.push({
      kind: "expressParlor",
      label: "Spend 3 resources to discover 1 clue",
      blocked: s.player.resources < 3 ? "You need 3 resources." : undefined,
    });
  return actions;
}
export function expressHint(s: GameState) {
  if (!atExpress(s)) return;
  const current = s.locations.findIndex((l) => l.code === s.player.location);
  const next = s.locations.findIndex((l) => l.active);
  const danger =
    s.agenda >= 5
      ? "The next agenda defeats everyone."
      : s.agenda <= 2
        ? "Car " + (next + 1) + " disappears at the next agenda."
        : "Cars " +
          (next + 1) +
          " and " +
          (next + 2) +
          " disappear at the next agenda.";
  return "Car " + (current + 1) + " of 7. " + danger;
}

/** With no campaign booklet in the supplied data, reserve a Passenger Car
 * as the starting car. Starting there does not count as entering it. */
export function setupExpress(s: GameState, r: TrainRules) {
  const first = r.shuffle(s, [...passengers])[0];
  const cars = [
    first,
    ...r
      .shuffle(
        s,
        coaches.filter((c) => c !== first),
      )
      .slice(0, 5),
    r.shuffle(s, [...engines])[0],
  ];
  s.campaign.dunwich ||= {};
  s.locations = cars.map((code, i) => ({
    code,
    active: true,
    revealed: i === 0,
    clues: i === 0 ? r.locationClues(code, s.partyOrder.length) : 0,
    fire: false,
    reduction: 0,
  }));
  for (const p of team(s)) p.location = first;
  r.log(
    s,
    "Six cars lead to the engine. Find all the clues in a car to open the next one.",
    "story",
  );
}
export function finishExpress(s: GameState, result: string) {
  const d = (s.campaign.dunwich ||= {});
  d.expressCompleted = true;
  d.expressResult = s.campaign.result =
    result === "expressR1"
      ? result
      : s.agenda > 5
        ? "expressR2"
        : "expressNone";
  const lost = [s.player, ...s.companions].filter(
    (p) => p.flags.game_lostWithTrain,
  );
  if (lost.length) {
    s.campaign.storyCards ||= {};
    for (const p of lost) {
      const list = (s.campaign.storyCards[p.code] ||= []);
      if (!list.includes(X.across)) list.push(X.across);
    }
    s.campaign.notes.push(
      lost.map((p) => card(p.code).name).join(", ") +
        " · add Across Space and Time to each deck.",
    );
  }
  s.campaign.notes.push(
    d.expressResult === "expressR1"
      ? "The engine catches and the train leaves the rift behind."
      : d.expressResult === "expressR2"
        ? "Time runs out. Each remaining investigator suffers 1 mental trauma."
        : "No one reaches safety before the train disappears.",
  );
}
export function expressBlocked(
  s: GameState,
  target: string,
  from: string,
): string | null {
  const p = s.player;
  if (!atExpress(s)) return null;
  if (p.flags.clawsOfSteam === Number(from))
    return "Claws of Steam prevents you from leaving this car this round.";
  if (
    s.enemies.some(
      (en) =>
        en.engaged &&
        (!en.engagedWith || en.engagedWith === p.code) &&
        en.code === X.horror &&
        !en.blanked,
    )
  )
    return "You cannot move while engaged with Grappling Horror.";
  const l = s.locations.find((l) => l.code === target);
  if (!l?.revealed && adjacent(s, -1, target)?.clues)
    return "Discover all the clues one car to the left before entering.";
  return null;
}
export function losePassenger(s: GameState, r: TrainRules, blank = false) {
  s.encounterDiscard.push(X.passenger);
  if (blank) return;
  const effects = team(s).map((p) =>
    fx("damage", { source: X.passenger, horror: 1, actor: p.code }),
  );
  if (effects.length)
    r.front(
      s,
      fx("damageGroup", {
        actor: "scenario",
        source: X.passenger,
        data: { effects },
      }),
    );
}
export function expressAgenda(s: GameState, r: TrainRules) {
  const last = s.agenda > 5;
  const lost = last
    ? []
    : s.locations.filter((l) => l.active).slice(0, s.agenda <= 3 ? 1 : 2);
  const removed = (code: string) => lost.some((l) => l.code === code);
  if (!last) {
    for (const p of team(s)) p.clues = 0;
    for (const l of lost) {
      l.active = false;
      if (card(l.code).victory && l.revealed && !l.clues)
        s.victory.push(l.code);
      for (const a of [...(l.attached || [])]) r.discardAttachment(s, a.id);
      for (const en of s.enemies.filter((en) => en.location === l.code))
        r.discardEnemy(s, en);
      r.log(
        s,
        "Car " + (s.locations.indexOf(l) + 1) + " disappears into the rift.",
        "bad",
      );
    }
  }
  const original = s.player.code;
  for (const p of team(s).filter((p) => last || removed(p.location))) {
    if (last) p.mentalTrauma++;
    p.flags.game_lostWithTrain = true;
    r.focus(s, p.code);
    r.elimination(s, "defeated");
  }
  if (s.status === "playing") r.focus(s, original);
  for (const l of lost) {
    const count = l.passengers || 0;
    delete l.passengers;
    for (let i = 0; i < count; i++) losePassenger(s, r);
  }
  if (s.status === "resolution") s.queue = [];
}
export function expressReveal(s: GameState, code: string, r: TrainRules) {
  if (code === X.dining || code === X.grappleEngine) {
    const stack = s.encounterDeck.includes(X.horror)
      ? s.encounterDeck
      : s.encounterDiscard;
    const i = stack.indexOf(X.horror);
    if (i >= 0) {
      stack.splice(i, 1);
      r.front(s, fx("revelation", { code: X.horror }));
    } else r.log(s, "Neither encounter pile contains a Grappling Horror.");
    r.shuffle(s, s.encounterDeck);
  } else if (code === X.encounterEngine)
    r.front(s, fx("encounter"), fx("encounter"), fx("encounter"));
}
export function expressEnter(s: GameState, code: string, r: TrainRules) {
  if (!atExpress(s)) return;
  if (passengers.includes(code)) r.front(s, expressEffect("icons", { code }));
  if (engines.includes(code) && s.act === 1) {
    s.act = 2;
    r.log(
      s,
      "You reach the engine. A creature of steam swoops down onto the roof.",
      "story",
    );
    r.front(s, expressEffect("roof", { code: X.run }), expressEffect("check"));
  }
}
export function expressEncounter(s: GameState, c: string, r: TrainRules) {
  if (!atExpress(s)) return false;
  switch (c) {
    case X.monstrosity:
      r.spawn(s, c, adjacent(s, 1)?.code || s.player.location);
      break;
    case X.passenger: {
      const l =
        adjacent(s, -1) ||
        s.locations.find((l) => l.code === s.player.location)!;
      l.passengers = (l.passengers || 0) + 1;
      r.log(
        s,
        "A Helpless Passenger waits for help in car " +
          (1 + s.locations.indexOf(l)) +
          ".",
        "bad",
      );
      break;
    }
    case X.steam:
      r.testStart(s, "treachery", "willpower", 3, card(c).name, undefined, c);
      break;
    case X.rails: {
      const here = team(s).filter((p) => p.location === s.player.location);
      for (const p of here) p.actions = Math.max(0, p.actions - 1);
      r.front(
        s,
        ...here
          .filter((p) => p.damage >= 4)
          .map((p) => fx("discardAssetChoice", { code: c, actor: p.code })),
      );
      r.log(s, "Broken Rails costs everyone in this car 1 action.", "bad");
      break;
    }
    default:
      return false;
  }
  return true;
}
function iconCost(s: GameState, e: Effect, r: TrainRules) {
  const index = passengers.indexOf(e.code!);
  const skill: Skill | "wild" = (
    ["agility", "combat", "willpower", "intellect", "wild"] as const
  )[index];
  const cost = e.amount ?? (index === 4 ? 1 : 2);
  if (!cost) return;
  const candidates = s.player.hand.flatMap((c) => {
    const def = card(c.code);
    const icons =
      ((def[("skill_" + skill) as keyof typeof def] as number) || 0) +
      (skill === "wild" ? 0 : def.skill_wild || 0);
    return !def.subtype_code && icons
      ? [{ id: c.id, name: def.name, icons }]
      : [];
  });
  const damage = index < 2 ? 2 : index === 4 ? 1 : 0,
    horror = index === 4 ? 1 : index >= 2 ? 2 : 0;
  const harm = fx("damage", { damage, horror, source: e.code });
  if (candidates.reduce((n, c) => n + c.icons, 0) < cost)
    return r.front(s, harm);
  r.choice(
    s,
    "Passenger Car",
    "Discard " +
      cost +
      " more " +
      skill +
      " icon" +
      (cost > 1 ? "s" : "") +
      " from your hand" +
      (skill === "wild" ? "." : " (wild icons count)."),
    [
      ...candidates.map((c) => ({
        id: c.id,
        label: "Discard " + c.name + " · " + c.icons + " " + skill,
        effects: [
          fx("discard", { id: c.id }),
          ...(c.icons < cost ? [{ ...e, amount: cost - c.icons }] : []),
        ],
      })),
      ...(e.amount === undefined
        ? [
            {
              id: "take",
              label:
                damage === 1
                  ? "Take 1 damage and 1 horror"
                  : damage
                    ? "Take 2 damage"
                    : "Take 2 horror",
              effects: [harm],
            },
          ]
        : []),
    ],
  );
}
export function expressModifier(s: GameState, token: string, hard: boolean) {
  switch (token) {
    case "skull":
      return -(s.agenda + Number(hard));
    case "cultist":
      return hard ? 0 : -1;
    case "tablet":
      return hard ? -4 : -2;
    case "elder_thing":
      return -3;
  }
}
export function expressAfter(
  s: GameState,
  t: Test,
  hard: boolean,
  turn: boolean,
) {
  const effects: Effect[] = [];
  if (t.source === X.run)
    effects.push(expressEffect("trauma", { skill: t.skill, code: X.run }));
  if (t.source === X.steam) {
    effects.push(
      expressEffect("steam", { target: s.player.location }),
      fx("damage", { damage: 2, source: X.steam }),
    );
  }
  for (const token of t.tokens)
    if (token !== t.defiance) {
      if (token === "cultist" && turn)
        effects.push(expressEffect("endTurn", { code: X.scenario }));
      if (token === "elder_thing") {
        const amount = hard ? Math.abs(t.margin || 0) : 1;
        if (amount)
          effects.push(
            fx("discardChoice", {
              amount,
              title: "Elder thing · discard from hand",
              code: X.scenario,
            }),
          );
      }
    }
  return effects;
}
export function expressHandler(s: GameState, e: Effect, r: TrainRules) {
  const here = s.locations.find((l) => l.code === s.player.location)!;
  const p = s.player;
  switch (e.source) {
    case "steam":
      p.flags.clawsOfSteam = Number(e.target);
      break;
    case "expressParley":
      if (here.passengers) {
        here.passengers--;
        if (!here.passengers) delete here.passengers;
        p.assets.push({
          id: "i" + s.nextId++,
          code: X.passenger,
          uses: 0,
          exhausted: false,
          damage: 0,
          horror: 0,
        });
        r.log(s, "You take control of a Helpless Passenger.", "good");
      }
      break;
    case "expressLuggage":
      (s.campaign.dunwich ||= {}).luggageStolenBy = p.code;
      s.campaign.notes.push(
        card(p.code).name + " stole a passenger’s luggage.",
      );
      r.front(s, fx("gain", { amount: 3, code: X.sleeping }));
      break;
    case "expressParlor":
      r.front(s, fx("discover", { target: X.parlor, amount: 1 }));
      break;
    case "icons":
      return iconCost(s, e, r);
    case "roof":
      r.choice(
        s,
        "Run!",
        "Climb across the roof to reach the engine. Choose how to face the steam.",
        (["agility", "combat"] as const).map((skill) => ({
          id: skill,
          label:
            skill === "agility" ? "Dodge · Agility (3)" : "Endure · Combat (3)",
          detail:
            skill === "agility"
              ? "Failure inflicts 1 mental trauma."
              : "Failure inflicts 1 physical trauma.",
          effects: [expressEffect("test", { skill, code: X.run })],
        })),
      );
      break;
    case "test":
      r.testStart(s, "act", e.skill!, 3, card(X.run).name, undefined, X.run);
      break;
    case "trauma":
      if (e.skill === "agility") p.mentalTrauma++;
      else p.physicalTrauma++;
      r.log(
        s,
        e.skill === "agility"
          ? "The fall leaves you with 1 mental trauma."
          : "The steam inflicts 1 physical trauma.",
        "bad",
      );
      break;
    case "endTurn":
      if (p.code === s.turnInvestigator && !p.turnEnded) {
        r.log(s, "The cultist token ends your turn.", "bad");
        r.endTurn(s);
      }
      break;
    case "check":
      if (
        s.act === 2 &&
        s.locations.some(
          (l) => l.active && l.revealed && !l.clues && engines.includes(l.code),
        )
      )
        r.finish(s, "expressR1");
      break;
  }
}
