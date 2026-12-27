import type { StageRules } from "./curtainCall";
import { effect, active, party, site } from "./curtainCall";
import type {
  GameState,
  Investigator,
  Test,
  Enemy,
  Effect,
  Skill,
  Instance,
  Choice,
} from "./types";
import type { TrainAction } from "./dunwichTrain";
import { card } from "./data";
import { hasTrait } from "./cards";
import {
  OATH as O,
  monsters,
  patients,
  west,
  east,
  cells,
  locks,
  plans,
} from "./oathBoard";
import { holds } from "./carcosaEncounters";

export type OathRules = StageRules & {
  stats(s: GameState, skill: Skill, kind: string, p: Investigator): number;
  sanity(s: GameState, p: Investigator): number;
  instance(s: GameState, code: string): Instance;
};
export const oathEffect = (source: string, extra: Partial<Effect> = {}) =>
  effect("asylum", { source, ...extra });
const choice = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const intentions = [
  "Learn the guards’ patrols",
  "Set a fire in the Kitchen",
  "Incite a fight",
  "Release a patient",
  "Recall the way out",
  "Distract the guards",
];
const keyTests: Skill[] = ["combat", "agility", "intellect"];
const roomTests: Record<string, Skill> = {
  [O.dreary]: "intellect",
  [O.kitchen]: "willpower",
  [O.occupied]: "combat",
  [O.familiar]: "willpower",
  [O.garden]: "agility",
};
const planLabel = (c: string) => intentions[plans.indexOf(c)];
const difficulty = (c: string, p: Investigator) =>
  c === O.familiar ? p.horror : 2;
export const oathKinds = [
  "oathAdvance",
  "oathPlan",
  "oathHeal",
  "oathEvade",
  "oathPass",
  "oathHusk",
  "oathJacket",
  "oathGift",
];
export const oathFast = ["oathAdvance", "oathPass"];
export function setupOath(s: GameState, r: OathRules) {
  const hasOnyx =
    Object.values(s.campaign.storyCards || {})
      .flat()
      .includes(O.onyx) || s.campaign.carcosa?.echoesResult === "echoesR1";
  s.oath = {
    version: hasOnyx ? 2 : 1,
    monsters: r.shuffle(s, monsters.slice()),
    beneath: [],
    plans: [],
  };
  const unused = [r.shuffle(s, west.slice())[0], r.shuffle(s, east.slice())[0]];
  const sites = s.locations.filter(
    (l) => !unused.includes(l.code) && !cells.includes(l.code),
  );
  for (const loc of sites) loc.active = true;
  const hidden = r.shuffle(
    s,
    cells.map((c) => site(s, c)),
  );
  for (const l of hidden) l.active = false;
  s.locations = [...sites, ...hidden];
}
export function oathHint(s: GameState) {
  if (!s.oath) return;
  const remaining = plans.filter((c) => !s.oath!.plans.includes(c));
  const text =
    s.act < 4
      ? " · " +
        s.oath.plans.length +
        "/4 plans. Remaining: " +
        remaining.map(planLabel).join(", ") +
        "."
      : "";
  return (
    s.oath.beneath.length +
    " enemies beneath the act · " +
    s.oath.monsters.length +
    " set aside" +
    text
  );
}
export function oathExit(s: GameState) {
  return (
    !!s.oath &&
    s.act === 4 &&
    s.player.location === O.garden &&
    !holds(s.player, O.misery) &&
    !s.enemies.some((en) => en.location === O.garden && !en.exhausted)
  );
}
export function oathEntry(s: GameState, target: string) {
  return s.oath && cells.includes(target) && !site(s, target)?.revealed ? 1 : 0;
}
export function oathBlocked(s: GameState, target: string) {
  if (
    s.oath &&
    s.act === 1 &&
    locks.includes(target) &&
    !site(s, target)?.revealed
  )
    return "Obtain the keys before entering this location.";
  if (oathEntry(s, target) > s.player.clues)
    return "Spend 1 of your own clues to open a cell.";
}
export function oathReveal(s: GameState, code: string, r: OathRules) {
  if (code === O.basement) for (const c of cells) site(s, c).active = true;
  if (code === O.danielCell && s.act === 2)
    r.front(s, oathEffect("daniel", { actor: "scenario" }));
}
export function oathActions(s: GameState): TrainAction[] {
  const data = s.oath;
  if (!data) return [];
  const actions: TrainAction[] = [],
    p = s.player,
    here = p.location;
  const blocked = holds(p, O.misery)
    ? "Gift of Madness (Misery) prevents location actions."
    : undefined;
  if (s.act === 1) {
    const cost = 3 * s.partyOrder.length;
    actions.push({
      kind: "oathAdvance",
      fast: true,
      label: "Obtain the keys · " + cost + " group clues",
      blocked:
        active(s).reduce((n, q) => n + q.clues, 0) < cost
          ? "Collect " + cost + " clues."
          : undefined,
    });
  }
  if (plans.includes(here) && !data.plans.includes(here)) {
    const test = roomTests[here];
    const needClues =
      [O.kitchen, O.yard, O.garden].includes(here) && site(s).clues > 0;
    actions.push({
      kind: "oathPlan",
      label:
        planLabel(here) +
        " · " +
        (test ? test + " " + difficulty(here, p) : "take 1 damage"),
      blocked:
        blocked || (needClues ? "Discover all clues here first." : undefined),
    });
  }
  if (here === O.infirmary && !p.flags.oathHeal)
    for (const target of ["damage", "horror"] as const) {
      if (!p[target] || (target === "damage" && p.threats.includes("60453")))
        continue;
      actions.push({
        kind: "oathHeal",
        target,
        label:
          "Heal 1 " +
          target +
          " · take 1 direct " +
          (target === "damage" ? "horror" : "damage"),
        blocked,
      });
    }
  if (here === O.lobbyEvade)
    for (const en of s.enemies)
      if (
        en.location === here &&
        hasTrait(en.code, "Possessed") &&
        (!en.exhausted || en.engaged)
      )
        actions.push({
          kind: "oathEvade",
          target: en.id,
          label: "Take 1 horror to evade " + card(en.code).name,
          blocked,
        });
  if (p.assets.some((a) => a.code === O.daniel && !a.exhausted))
    for (const q of active(s))
      if (q.location === here && q !== p)
        actions.push({
          kind: "oathPass",
          target: q.code,
          label: "Give Daniel to " + card(q.code).name,
          fast: true,
        });
  const husk = s.enemies.find(
    (en) => en.code === O.husk && en.location === here,
  );
  if (husk)
    actions.push({
      kind: "oathHusk",
      target: husk.id,
      label: "Parley · show Daniel the Clasp of Black Onyx",
      blocked: p.assets.some((a) => a.code === O.onyx)
        ? undefined
        : "Control Clasp of Black Onyx.",
    });
  if (p.threats.includes(O.jacket))
    actions.push({
      kind: "oathJacket",
      label: "Discard Straitjacket · 2 actions",
    });
  for (const c of p.hand)
    if ([O.pity, O.misery].includes(c.code))
      actions.push({
        kind: "oathGift",
        target: c.id,
        label:
          "Discard Gift of Madness (" +
          card(c.code).subname +
          ") · place a monster",
        blocked: !data.monsters.length
          ? "No Monster remains set aside."
          : undefined,
      });
  return actions;
}
export const forbidsAttack = (p: Investigator, en?: Enemy) =>
  !!en && holds(p, O.pity) && hasTrait(en.code, "Possessed");
export function oathAttackBlocked(s: GameState, en: Enemy, source?: string) {
  return (
    en.code === O.gorger &&
    !en.blanked &&
    (source === "opportunity" ||
      (s.phase === "enemy" && s.flags["gorger_" + en.id]))
  );
}
export function oathHorror(en: Enemy) {
  return Number(
    en.location === O.lobbyHorror && hasTrait(en.code, "Possessed"),
  );
}
export function oathPrey(
  s: GameState,
  en: Enemy,
  candidates: Investigator[],
  r: OathRules,
) {
  if (
    en.blanked ||
    ![O.patient, O.husk].includes(en.code) ||
    candidates.length < 2
  )
    return candidates;
  const value = (p: Investigator) =>
    en.code === O.patient
      ? r.sanity(s, p) - p.horror
      : r.stats(s, "combat", "", p);
  const high = Math.max(...candidates.map(value));
  return candidates.filter((p) => value(p) === high);
}
export function jacketOccupancy(p: Investigator, slot?: string) {
  return p.threats.includes(O.jacket)
    ? slot === "Body"
      ? 1
      : slot === "Hand"
        ? 2
        : 0
    : 0;
}
export function jacketPrevents(p: Investigator, code: string) {
  if (!p.threats.includes(O.jacket)) return false;
  const slot = card(code).slot || "";
  if (slot === "Body") return true;
  if (!slot.startsWith("Hand")) return false;
  const isTome = hasTrait(code, "Tome"),
    isWeapon = hasTrait(code, "Weapon"),
    firearm = hasTrait(code, "Firearm");
  const bonus = p.assets.reduce(
    (n, a) =>
      n +
      (isTome && ["60205", "60260"].includes(a.code)
        ? 1
        : isTome && a.code === "01008"
          ? 2
          : isWeapon && a.code === "02147"
            ? 1
            : firearm && a.code === "60181"
              ? 1
              : 0),
    0,
  );
  return bonus < (slot.endsWith("x2") ? 2 : 1);
}
function addMonster(s: GameState, r: OathRules, encounter = false) {
  const data = s.oath!,
    code = data.monsters.shift();
  if (!code) return;
  if (encounter || s.agenda === 3) {
    s.encounterDeck.push(code);
    r.shuffle(s, s.encounterDeck);
    r.log(
      s,
      "A set-aside Monster was shuffled into the encounter deck.",
      "bad",
    );
  } else {
    data.beneath.push(code);
    r.log(s, "An unseen Monster was placed beneath the act.", "bad");
  }
}
function releaseMonsters(s: GameState, r: OathRules) {
  const deck = [...s.encounterDiscard.splice(0), ...s.oath!.beneath.splice(0)];
  s.encounterDeck = r.shuffle(s, [...s.encounterDeck, ...deck]);
  return deck.filter(
    (c) => card(c).type_code === "enemy" && hasTrait(c, "Monster"),
  ).length;
}
export function oathAgenda(s: GameState, r: OathRules) {
  if (s.agenda === 2) {
    s.encounterDeck = r.shuffle(s, [
      ...s.encounterDeck,
      ...s.encounterDiscard.splice(0),
      ...patients,
    ]);
    addMonster(s, r);
  } else if (s.agenda === 3) {
    addMonster(s, r, true);
    if (
      !s.campaign.carcosa?.vipSlain ||
      !Array.isArray(s.campaign.carcosa.vipSlain) ||
      !s.campaign.carcosa.vipSlain.includes(O.constance)
    )
      r.spawn(s, O.constance, O.garden);
  } else {
    s.agenda = 3;
    for (const p of active(s)) {
      r.focus(s, p.code);
      r.elimination(s, "defeated");
    }
  }
}
export function finishOath(s: GameState) {
  const record = s.campaign.carcosa!;
  const resigned = party(s).some((p) => p.status === "resigned");
  record.tookKeys = !!s.flags.game_forcedKeys;
  record.rescuedDaniel = party(s).some(
    (p) => p.flags.game_rescuedDaniel === true,
  );
  record.danielDefeated = s.victory.includes(O.husk);
  record.oathResult = s.campaign.result = resigned
    ? record.tookKeys
      ? "oathR2"
      : "oathR3"
    : "oathNone";
  s.campaign.notes.push(
    (resigned
      ? record.tookKeys
        ? "The guards spotted the escaping investigators."
        : "The investigators left through the Garden."
      : "Nobody escaped Arkham Asylum.") +
      (record.rescuedDaniel
        ? " Daniel Chesterfield escaped with the group."
        : record.danielDefeated
          ? " Daniel’s husk was put to rest."
          : ""),
  );
}
export function oathAct(s: GameState, r: OathRules) {
  const data = s.oath!;
  if (s.act === 1) {
    const choices: Choice[] = [];
    const intents = ["Intimidate", "Steal", "Persuade"];
    keyTests.forEach((skill, i) => {
      if (s.flags["game_tried_" + skill]) return;
      for (const p of active(s))
        choices.push(
          choice(
            skill + "-" + p.code,
            intents[i] + " · " + card(p.code).name + " · " + skill + " 4",
            oathEffect("testKeys", { actor: p.code, skill }),
          ),
        );
    });
    choices.push(
      choice(
        "force",
        "Take the keys by force",
        oathEffect("force", { actor: "scenario" }),
      ),
    );
    r.choice(
      s,
      "Key to the Basement",
      "Choose an investigator and an untried approach. If it fails, choose a different approach.",
      choices,
    );
  } else if (s.act === 2 && site(s, O.danielCell).revealed) {
    if (data.version === 1) {
      const candidates = active(s).filter((p) => p.location === O.danielCell);
      if (!candidates.length) return;
      const options = candidates.map((p) =>
        choice(
          p.code,
          "Give Daniel to " + card(p.code).name,
          oathEffect("claim", { actor: p.code }),
        ),
      );
      if (options.length === 1) r.front(s, ...options[0].effects);
      else
        r.choice(
          s,
          "Daniel Chesterfield",
          "Choose an investigator at Daniel’s Cell.",
          options,
        );
    } else {
      s.act = 3;
      r.spawn(s, O.husk, O.danielCell);
      r.front(
        s,
        effect("engagement"),
        oathEffect("planCheck", { actor: "scenario" }),
      );
    }
  } else if (s.act === 3 && data.plans.length >= 4) {
    s.act = 4;
    if (releaseMonsters(s, r) >= 3) {
      const living = active(s);
      const will = (p: Investigator) => r.stats(s, "willpower", "", p);
      const min = Math.min(...living.map(will));
      const options = living
        .filter((p) => will(p) === min)
        .map((p) =>
          choice(
            p.code,
            card(p.code).name,
            oathEffect("drawMonster", { actor: p.code }),
          ),
        );
      if (options.length === 1) r.front(s, ...options[0].effects);
      else if (options.length > 1)
        r.choice(
          s,
          "A Way Out",
          "Choose a tied investigator with the lowest willpower to draw a Monster.",
          options,
        );
    }
  }
}
export function oathEncounter(s: GameState, c: string, r: OathRules) {
  const p = s.player;
  switch (c) {
    case O.gorger:
      r.spawn(s, c, O.basement);
      break;
    case O.patient: {
      const halls = s.locations.filter((l) =>
        [...west, ...east].includes(l.code),
      );
      const range = (loc: string) => r.distance(s, p.location, loc);
      const min = Math.min(...halls.map((l) => range(l.code)));
      const options = halls
        .filter((l) => range(l.code) === min)
        .map((l) =>
          choice(
            l.code,
            card(l.code).subname!,
            oathEffect("patient", { target: l.code }),
          ),
        );
      if (options.length === 1) r.front(s, ...options[0].effects);
      else
        r.choice(
          s,
          "Haunted Patient",
          "Choose a nearest Asylum Halls.",
          options,
        );
      break;
    }
    case O.jacket:
      if (p.threats.includes(c)) s.encounterDiscard.push(c);
      else {
        p.threats.push(c);
        r.front(
          s,
          ...p.assets
            .filter((a) => /^(Body|Hand)/.test(card(a.code).slot || ""))
            .map((a) => effect("returnAsset", { id: a.id })),
        );
      }
      break;
    case O.walls:
      r.testStart(
        s,
        "treachery",
        "willpower",
        r.effectiveShroud(site(s)),
        card(c).name,
        undefined,
        c,
      );
      break;
    default:
      return false;
  }
  return true;
}
export function oathModifier(p: Investigator, token: string, hard: boolean) {
  if (token === "cultist") return -p.horror || 0;
  if (token === "tablet") return -(card(p.location).shroud || 0) || 0;
  if (token === "skull") return hard ? 0 : -1;
  if (token === "elder_thing") return 0;
}
export function oathTest(
  s: GameState,
  t: Test,
  success: boolean,
  hard: boolean,
) {
  const effects: Effect[] = [];
  const seen = (c: string) => t.defiance !== c && t.tokens.includes(c);
  if (!success) {
    if (seen("skull"))
      effects.push(oathEffect("monster", { actor: "scenario" }));
    if (hard)
      for (const c of ["cultist", "tablet"])
        if (seen(c))
          effects.push(effect("damage", { horror: 1, source: O.scenario }));
    if (t.source === O.walls)
      effects.push(oathEffect("walls", { amount: Math.abs(t.margin || 0) }));
  }
  if (t.source === O.keys)
    effects.push(oathEffect(success ? "open" : "keys", { actor: "scenario" }));
  if (t.source && plans.includes(t.source) && success)
    effects.push(oathEffect("prepare", { actor: "scenario", code: t.source }));
  if (t.kind === "investigate" && t.target === O.mess && success)
    effects.push(effect("discardChoice", { title: "Mess Hall", code: O.mess }));
  return effects;
}
export function oathHandler(s: GameState, e: Effect, r: OathRules) {
  const data = s.oath;
  if (!data) return;
  const p = s.player;
  switch (e.source) {
    case "oathAdvance":
      r.front(
        s,
        effect("payGroup", { amount: s.partyOrder.length * 3 }),
        oathEffect("keys", { actor: "scenario" }),
      );
      break;
    case "keys":
    case "daniel":
    case "planCheck":
      if (e.source !== "planCheck" || s.act === 3) oathAct(s, r);
      break;
    case "testKeys":
      s.flags["game_tried_" + e.skill] = true;
      r.testStart(s, "act", e.skill!, 4, "Obtain the keys", undefined, O.keys);
      break;
    case "force":
    case "open":
      if (e.source === "force") s.flags.game_forcedKeys = true;
      s.act = 2;
      r.log(
        s,
        "The keys unlock the Kitchen, Garden and Basement Hall.",
        "story",
      );
      break;
    case "claim":
      if (r.makeRoom(s, O.daniel, e)) return;
      p.assets.push({
        ...r.instance(s, O.daniel),
        damage: 0,
        horror: 0,
        exhausted: false,
        uses: 0,
      });
      releaseMonsters(s, r);
      s.act = 3;
      r.front(s, oathEffect("planCheck", { actor: "scenario" }));
      break;
    case "oathPass": {
      const a = p.assets.find((a) => a.code === O.daniel);
      if (!a) return;
      a.exhausted = true;
      r.front(s, oathEffect("transfer", { actor: e.target, id: a.id }));
      break;
    }
    case "transfer": {
      const owner = active(s).find((q) => q.assets.some((a) => a.id === e.id));
      if (!owner || owner === p || owner.location !== p.location) return;
      if (r.makeRoom(s, O.daniel, e)) return;
      const [a] = owner.assets.splice(
        owner.assets.findIndex((a) => a.id === e.id),
        1,
      );
      p.assets.push(a);
      break;
    }
    case "oathHusk": {
      const en = s.enemies.find(
        (en) => en.id === e.target && en.code === O.husk,
      );
      if (!en) return;
      s.enemies = s.enemies.filter((q) => q !== en);
      s.victory.push(O.husk);
      break;
    }
    case "oathPlan": {
      const here = p.location;
      if (here === O.yard)
        r.front(
          s,
          effect("damage", { damage: 1, source: here }),
          oathEffect("prepare", { actor: "scenario", code: here }),
        );
      else
        r.testStart(
          s,
          "location",
          roomTests[here],
          difficulty(here, p),
          planLabel(here),
          here,
          here,
        );
      break;
    }
    case "prepare":
      if (!data.plans.includes(e.code!)) {
        data.plans.push(e.code!);
        r.log(
          s,
          planLabel(e.code!) + " · " + data.plans.length + "/4 preparations.",
          "good",
        );
        if (s.act === 3 && data.plans.length >= 4)
          r.front(s, oathEffect("planCheck", { actor: "scenario" }));
      }
      break;
    case "drawMonster": {
      const i = s.encounterDeck.findIndex(
        (c) => hasTrait(c, "Monster") && card(c).type_code === "enemy",
      );
      if (i < 0) return;
      s.encounterDiscard.push(...s.encounterDeck.splice(0, i));
      r.front(s, effect("encounter"));
      break;
    }
    case "oathHeal": {
      p.flags.oathHeal = true;
      r.front(
        s,
        effect("heal", {
          damage: Number(e.target === "damage"),
          horror: Number(e.target === "horror"),
        }),
        effect("damage", {
          source: O.infirmary,
          damage: Number(e.target === "horror"),
          horror: Number(e.target === "damage"),
          direct: true,
        }),
      );
      break;
    }
    case "oathEvade":
      r.front(
        s,
        effect("damage", { horror: 1, source: O.lobbyEvade }),
        effect("evadeEnemy", { id: e.target }),
      );
      break;
    case "oathJacket":
      p.threats = p.threats.filter((c) => c !== O.jacket);
      s.encounterDiscard.push(O.jacket);
      break;
    case "oathGift": {
      const c = r.removeHand(s, e.target!, false);
      if (c) {
        addMonster(s, r);
        s.encounterDiscard.push(c.code);
      }
      break;
    }
    case "patient":
      r.spawn(s, O.patient, e.target);
      r.front(s, effect("engagement"));
      break;
    case "monster":
      addMonster(s, r);
      break;
    case "walls": {
      const horror = effect("damage", { source: O.walls, horror: e.amount });
      if (!data.monsters.length) r.front(s, horror);
      else
        r.choice(
          s,
          card(O.walls).name,
          "Choose how to resolve the failed test.",
          [
            choice("horror", "Take " + e.amount + " horror", horror),
            choice("monster", "Place a random Monster", oathEffect("monster")),
          ],
        );
      break;
    }
    case "elder":
      if (!data.monsters.length) r.front(s, oathEffect("fail"));
      else
        r.choice(
          s,
          "Elder thing",
          "Place a random set-aside Monster or automatically fail.",
          [
            choice("monster", "Place a Monster", oathEffect("monster")),
            choice("fail", "Automatically fail", oathEffect("fail")),
          ],
        );
      break;
    case "fail": {
      const test = s.queue.find((q) => q.kind === "resumeTest")?.data?.test as
        Test | undefined;
      if (test) test.autoFail = true;
      break;
    }
  }
}
