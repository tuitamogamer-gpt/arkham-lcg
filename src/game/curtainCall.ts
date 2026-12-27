import type {
  GameState,
  Effect,
  Enemy,
  Investigator,
  Location,
  Test,
  Skill,
  Instance,
} from "./types";
import type { SpaceRules } from "./lostSpace";
import type { TrainAction } from "./dunwichTrain";
import { card } from "./data";
import {
  CURTAIN as T,
  atCurtain,
  lobbyDoors,
  backstageDoors,
  strangers,
} from "./carcosaStage";
import { isHidden } from "./carcosaEncounters";

export type StageRules = SpaceRules & {
  move(
    s: GameState,
    target: string,
    paid?: boolean,
    pathsChecked?: boolean,
    barriersChecked?: boolean,
    encounterMove?: boolean,
    actionMove?: boolean,
  ): void;
  distance(s: GameState, from: string, to: string): number;
  availableConnections(s: GameState, from: string): string[];
  effectiveShroud(l: Location): number;
  discardEnemy(
    s: GameState,
    e: Enemy,
    defeated?: boolean,
    credit?: boolean,
  ): void;
  removeHand(s: GameState, id: string, discard?: boolean): Instance | undefined;
  clearDoom(s: GameState): void;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
    bonus?: number,
  ): Test;
};
export const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const curtainEffect = (source: string, extra: Partial<Effect> = {}) =>
  effect("curtain", { source, ...extra });
export const site = (s: GameState, c = s.player.location) =>
  s.locations.find((l) => l.code === c)!;
export const party = (s: GameState) =>
  s.partyOrder.map((id) =>
    [s.player, ...s.companions].find((p) => p.code === id)!,
  );
export const active = (s: GameState) =>
  party(s).filter((p) => p.status === "active");
const mask = (s: GameState) => s.enemies.find((en) => en.code === T.mask);
const hazards = ["spreading flames", "advancing ooze", "flooding water"];
const symbols = ["cultist", "tablet", "elder_thing"];
const hazard = (s: GameState) =>
  s.act === 3 ? Number(s.flags.game_strangerVariant) : -1;

export function restoreStranger(s: GameState, reference: string) {
  const record = s.campaign.carcosa!;
  const symbol = String(record.curtainSymbol);
  if (symbols.includes(symbol) && reference.includes("[" + symbol + "]"))
    s.bag.push(symbol, symbol);
  if (!atCurtain(s)) {
    const story = s.campaign.storyCards!;
    if (!Object.values(story).some((cards) => cards.includes(T.mask)))
      (story[s.leadInvestigator] ??= []).push(T.mask);
  }
}
export function setupCurtain(s: GameState, r: StageRules) {
  const front = s.locations.filter(
    (l) => !lobbyDoors.includes(l.code) && !backstageDoors.includes(l.code),
  );
  const doors = (codes: string[]) =>
    r.shuffle(
      s,
      codes.map((c) => site(s, c)),
    );
  s.locations = [...front, ...doors(lobbyDoors), ...doors(backstageDoors)];
  for (const l of s.locations) l.active = front.includes(l);
}
export function curtainReveal(s: GameState, code: string, r: StageRules) {
  const doors =
    code === T.lobby
      ? lobbyDoors
      : code === T.backstage
        ? backstageDoors
        : undefined;
  if (doors)
    for (const l of s.locations
      .filter((l) => !l.active && doors.includes(l.code))
      .slice(0, 2))
      l.active = true;
  if (code === T.trap) {
    let searched = false;
    for (let i = 0; i < (s.partyOrder.length >= 3 ? 2 : 1); i++) {
      const pile = s.encounterDiscard.includes(T.rats)
        ? s.encounterDiscard
        : s.encounterDeck;
      if (pile === s.encounterDeck) searched = true;
      const index = pile.indexOf(T.rats);
      if (index < 0) break;
      pile.splice(index, 1);
      r.spawn(s, T.rats, code, undefined, true);
    }
    if (searched) r.shuffle(s, s.encounterDeck);
  }
}
export function curtainAct(s: GameState, r: StageRules) {
  if (s.act !== 1) return;
  const loc = r.shuffle(
    s,
    s.locations.filter((l) => !l.active),
  )[0];
  if (!loc) return;
  loc.active = true;
  s.act = 2;
  s.flags.game_strangerVariant = r.shuffle(s, [0, 1, 2])[0];
  r.spawn(s, T.mask, loc.code);
  const en = mask(s);
  if (en) delete en.owner;
  r.log(
    s,
    "The stranger has appeared. Investigate him at his location or engage him to fight.",
    "story",
  );
}
export function curtainAgenda(s: GameState, r: StageRules) {
  if (s.agenda === 2) {
    s.victory = s.victory.filter((code) => code !== T.emissary);
    r.spawn(s, T.emissary, T.theatre);
    return;
  }
  s.agenda = 2;
  for (const p of active(s)) {
    r.focus(s, p.code);
    p.horror += 100;
    p.mentalTrauma++;
    r.elimination(s, "defeated");
  }
}
export function curtainEmissary(s: GameState, r: StageRules) {
  if (!atCurtain(s) || s.agenda !== 2) return;
  r.clearDoom(s);
  s.agenda = 1;
  s.doom = 3;
  r.log(
    s,
    "Encore · The Royal Emissary falls. All doom is removed and The Third Act restarts with 3 doom.",
    "story",
  );
}
export function curtainExit(s: GameState) {
  return (
    atCurtain(s) && s.act === 3 && !mask(s) && s.player.location === T.lobby
  );
}
export function chooseCurtainEnding(s: GameState, r: StageRules) {
  r.choice(
    s,
    "Curtain Call",
    "Everyone who survived has resigned. What do you do next?",
    [
      {
        id: "police",
        label: "Warn the police",
        effects: [effect("finish", { actor: "scenario", source: "curtainR1" })],
      },
      {
        id: "alone",
        label: "Solve the mystery on our own",
        effects: [effect("finish", { actor: "scenario", source: "curtainR2" })],
      },
    ],
  );
}
export function finishCurtain(s: GameState, result: string) {
  const c = s.campaign.carcosa!,
    story = s.campaign.storyCards!;
  const ending =
    result === "curtainR1" || result === "curtainR2" ? result : "curtainNone";
  s.campaign.result = ending;
  c.curtainResult = ending;
  if (!Object.values(story).some((list) => list.includes(T.mask)))
    (story[s.leadInvestigator] ??= []).push(T.mask);
  if (ending === "curtainR1") c.doubt = Number(c.doubt || 0) + 1;
  if (ending === "curtainR2") c.conviction = Number(c.conviction || 0) + 1;
  s.campaign.notes.push(
    (ending === "curtainR1"
      ? "The investigators alerted the police. +1 doubt."
      : ending === "curtainR2"
        ? "The investigators kept their own counsel. +1 conviction."
        : "The company failed to escape the theatre.") +
      " The Man in the Pallid Mask follows " +
      card(s.leadInvestigator).name +
      ".",
  );
}
/** Replacement in act 2 keeps the very same enemy in play. */
export function strangerLeaves(
  s: GameState,
  en: Enemy,
  defeated: boolean,
  r: StageRules,
) {
  const record = s.campaign.carcosa;
  if (defeated && record) record.stranger = Number(record.stranger || 0) + 1;
  if (!atCurtain(s) || s.act !== 2) return false;
  const origin = en.location;
  s.act = 3;
  en.location = T.lobby;
  en.damage = 0;
  en.engaged = false;
  delete en.engagedWith;
  en.exhausted = false;
  en.aloof = true;
  const version = hazard(s);
  const symbol = symbols[version];
  s.bag.push(symbol, symbol);
  s.campaign.carcosa!.curtainSymbol = symbol;
  for (const l of s.locations)
    if (
      l.active &&
      (version === 2
        ? [...lobbyDoors, ...backstageDoors].includes(l.code)
        : l.code === (version === 0 ? T.theatre : origin))
    )
      l.horror = (l.horror || 0) + 1;
  r.enemyEntered(s, T.lobby, en.id);
  r.log(
    s,
    "The stranger reappears in the Lobby. Location horror now represents " +
      hazards[version] +
      ". Two " +
      symbol +
      " tokens enter the bag.",
    "story",
  );
  return true;
}
export function curtainModifier(token: string, p: Investigator, hard: boolean) {
  if (token === "skull")
    return hard ? -Math.max(1, p.horror) : p.horror >= 3 ? -3 : -1;
  if (symbols.includes(token)) return hard ? -5 : -4;
}
export const lightingCost = (p: Investigator, code: string) =>
  p.location === T.lighting && p.hand.some((c) => c.code === code) ? 2 : 0;
export function curtainBeforeMove(
  s: GameState,
  target: string,
  actionMove: boolean,
  r: StageRules,
) {
  const from = site(s),
    key = "flooding_" + from.code;
  if (
    hazard(s) !== 2 ||
    target === from.code ||
    !from.horror ||
    s.player.flags[key]
  )
    return false;
  s.player.flags[key] = true;
  const t = r.testStart(
    s,
    "location",
    "agility",
    2,
    "Flooding water",
    target,
    strangers[2],
  );
  if (actionMove) t.variant = "actionMove";
  return true;
}
export function curtainEntered(
  s: GameState,
  from: string,
  target: string,
  actionMove: boolean,
  r: StageRules,
) {
  if (from === target) return;
  const effects: Effect[] = [];
  if (actionMove && from === T.balcony && target === T.theatre)
    effects.push(effect("damage", { damage: 2, source: from }));
  if (hazard(s) === 1 && site(s, from).horror)
    effects.push(curtainEffect("ooze", { code: from }));
  if (hazard(s) === 0 && site(s, target).horror)
    effects.push(curtainEffect("flames", { code: target }));
  r.front(s, ...effects);
}
export function curtainTest(t: Test, success: boolean): Effect[] {
  if (t.source === strangers[2] && success)
    return [
      curtainEffect("move", {
        target: t.target,
        data: { actionMove: t.variant === "actionMove" },
      }),
    ];
  if (!success && strangers.includes(t.source || ""))
    return [
      effect("damage", {
        damage: 1,
        horror: t.source === strangers[1] ? 1 : 0,
        source: t.source,
      }),
    ];
  if (
    t.kind === "investigate" &&
    success &&
    t.target === T.rehearsal &&
    (t.margin || 0) >= 2
  )
    return [effect("damage", { horror: 1, source: T.rehearsal })];
  return [];
}
export function curtainActions(s: GameState): TrainAction[] {
  const actions: TrainAction[] = [];
  const here = s.player.location;
  const blocked =
    s.dim && s.act === 2 && s.dim.version !== 2
      ? "This act prevents the stranger from being defeated by investigation."
      : here === "03257"
        ? "The stranger cannot be defeated by investigation in the Tomb of Shadows."
        : site(s)?.lockedDoor
          ? "Locked Door prevents investigating this location."
          : undefined;
  const en = mask(s);
  if (en && en.location === here && !en.blanked)
    actions.push({
      kind: "curtainMask",
      target: en.id,
      label: "Investigate the stranger · +2 shroud to defeat him",
      blocked,
    });
  if (!atCurtain(s)) return actions;
  if (s.act === 1) {
    const need = 3 * s.partyOrder.length;
    actions.push({
      kind: "curtainAdvance",
      fast: true,
      label: "Find the stranger · spend " + need + " group clues",
      blocked:
        active(s).reduce((n, p) => n + p.clues, 0) < need
          ? "Collect " + need + " clues."
          : undefined,
    });
  }
  if (here === T.lobby)
    actions.push({
      kind: "curtainDraw",
      label: "Lobby · 2 actions to draw 3 cards",
    });
  if (here === T.green)
    actions.push({
      kind: "curtainGreen",
      label: "Investigate · +3 intellect, then discard your hand",
      blocked,
    });
  if (here === T.dressing)
    actions.push({
      kind: "curtainHeal",
      label: "Dressing Room · 3 actions to heal 3 horror",
      blocked: !s.player.horror ? "You have no horror." : undefined,
    });
  if (here === T.office && !s.flags.game_boxOffice)
    actions.push({
      kind: "curtainOffice",
      label: "Steal from the Box Office · gain 5 resources",
    });
  return actions;
}
export function curtainHint(s: GameState) {
  if (!atCurtain(s)) return;
  if (s.act === 3)
    return (
      [
        "Enter or end your turn · agility 3, once per round.",
        "After leaving · agility 4 or take 1 damage and 1 horror.",
        "Before leaving · agility 2, once per round.",
      ][hazard(s)] + " Horror spreads at round end."
    );
  if (s.act === 2)
    return "Investigate at the stranger’s location with +2 shroud to defeat him without fighting.";
  return "Reveal the Lobby and Backstage to open two doorways at each location.";
}
export function curtainHandler(s: GameState, e: Effect, r: StageRules) {
  const p = s.player,
    here = site(s);
  switch (e.source) {
    case "findMask": {
      if (mask(s)) return;
      for (const actor of party(s)) {
        for (const pile of [
          actor.deck,
          actor.discard,
          ...(actor.status !== "active" ? [actor.hand] : []),
        ]) {
          const index = pile.findIndex((c) => c.code === T.mask);
          if (index < 0) continue;
          const [c] = pile.splice(index, 1);
          r.shuffle(s, actor.deck);
          r.front(
            s,
            curtainEffect("spawnMask", {
              actor: "scenario",
              target: actor.code,
              id: c.id,
              code: c.code,
            }),
          );
          return;
        }
      }
      // An eliminated bearer may already have lost an enemy weakness from play.
      const bearer = party(s).find(
        (q) =>
          q.status !== "active" &&
          s.campaign.storyCards?.[q.code]?.includes(T.mask),
      );
      if (bearer)
        r.front(
          s,
          curtainEffect("spawnMask", {
            actor: "scenario",
            target: bearer.code,
            code: T.mask,
          }),
        );
      break;
    }
    case "spawnMask": {
      if (mask(s)) return;
      const players = active(s);
      const locations = s.locations.filter((l) => l.active);
      const ranges = locations.map((l) =>
        Math.min(...players.map((q) => r.distance(s, q.location, l.code))),
      );
      const farthest = locations.filter(
        (_, i) => ranges[i] === Math.max(...ranges),
      );
      const place = (code: string) =>
        curtainEffect("placeMask", {
          actor: "scenario",
          code,
          target: e.target,
          id: e.id,
        });
      if (farthest.length === 1) r.front(s, place(farthest[0].code));
      else if (farthest.length > 1)
        r.choice(
          s,
          card(T.mask).name,
          "Choose a location farthest from all investigators.",
          farthest.map((l, i) => ({
            id: l.code,
            label: l.revealed
              ? card(l.code).name
              : (card(l.code).back_name || card(l.code).name) + " " + (i + 1),
            effects: [place(l.code)],
          })),
        );
      break;
    }
    case "placeMask": {
      if (mask(s)) return;
      r.spawn(s, T.mask, e.code, e.id);
      const en = mask(s);
      if (en) en.owner = e.target;
      break;
    }
    case "defeat": {
      const en = mask(s);
      if (en && en.location === p.location) r.discardEnemy(s, en, true);
      break;
    }
    case "token":
      if (here.horror)
        r.front(s, effect("damage", { horror: 1, source: T.scenario }));
      else here.horror = 1;
      break;
    case "spread": {
      const existing = s.locations.filter((l) => l.active && l.horror);
      const spread = new Set(
        existing.flatMap((l) => r.availableConnections(s, l.code)),
      );
      for (const l of s.locations)
        if (!l.horror && l.active && spread.has(l.code)) l.horror = 1;
      break;
    }
    case "flames": {
      const key = "flames_" + e.code;
      if (hazard(s) === 0 && site(s, e.code).horror && !p.flags[key]) {
        p.flags[key] = true;
        r.testStart(
          s,
          "location",
          "agility",
          3,
          "Spreading flames",
          e.code,
          strangers[0],
        );
      }
      break;
    }
    case "ooze":
      r.testStart(
        s,
        "location",
        "agility",
        4,
        "Advancing ooze",
        e.code,
        strangers[1],
      );
      break;
    case "move":
      r.move(s, e.target!, true, true, true, false, !!e.data?.actionMove);
      break;
    case "endEnemy": {
      const royal = s.enemies.find(
        (en) => en.code === T.emissary && !en.blanked,
      );
      if (!royal) return;
      const near = [
        royal.location,
        ...r.availableConnections(s, royal.location),
      ];
      r.front(
        s,
        ...active(s)
          .filter((q) => near.includes(q.location))
          .map((q) =>
            effect("damage", { actor: q.code, horror: 1, source: T.emissary }),
          ),
      );
      break;
    }
    case "discard":
      for (const c of [...p.hand]) if (!isHidden(c.code)) r.removeHand(s, c.id);
      break;
    case "curtainAdvance":
      r.front(
        s,
        effect("payGroup", { amount: 3 * s.partyOrder.length }),
        effect("advanceAct", { actor: "scenario" }),
      );
      break;
    case "curtainMask":
      if (mask(s)?.location === p.location)
        r.testStart(
          s,
          "investigate",
          "intellect",
          r.effectiveShroud(here) + 2,
          "The Man in the Pallid Mask",
          here.code,
          T.mask,
        );
      break;
    case "curtainGreen":
      r.testStart(
        s,
        "investigate",
        "intellect",
        r.effectiveShroud(here),
        "Green Room",
        here.code,
        T.green,
        3,
      );
      break;
    case "curtainDraw":
      r.front(s, effect("draw", { amount: 3 }));
      break;
    case "curtainHeal":
      p.horror = Math.max(0, p.horror - 3);
      break;
    case "curtainOffice":
      s.flags.game_boxOffice = true;
      s.campaign.carcosa!.boxOffice = p.code;
      r.front(s, effect("gain", { amount: 5 }));
      break;
  }
}
