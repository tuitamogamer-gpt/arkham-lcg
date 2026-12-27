import { card } from "./data";
import { hasTrait } from "./cards";
import {
  PALLID as P,
  extraCatacombs,
  catacombLinks,
  catacombPrinting,
  type Point,
} from "./catacombBoard";
import { active, site, effect, type StageRules } from "./curtainCall";
import type {
  GameState,
  Choice,
  Test,
  Investigator,
  Effect,
  Enemy,
  Instance,
  Location,
} from "./types";
import type { TrainAction } from "./dunwichTrain";
import { isHidden } from "./carcosaEncounters";

export type CatacombRules = StageRules & {
  groupClues(s: GameState, at?: string): number;
  enemyDamage(
    s: GameState,
    id: string,
    n: number,
    credit?: boolean,
    collect?: undefined,
    formula?: boolean,
    attackDamage?: boolean,
    code?: string,
  ): void;
  discardable(s: GameState): Instance[];
};
export const pallidEffect = (source: string, extra: Partial<Effect> = {}) =>
  effect("pallid", { source, ...extra });
const globalEffect = (source: string, extra: Partial<Effect> = {}) =>
  pallidEffect(source, { actor: "scenario", ...extra });
const opt = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const offsets: Record<string, Point> = {
  above: [0, -1],
  below: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const printedDirections: Record<string, string[]> = {
  [P.gate]: ["above", "below"],
  [P.arch]: ["right"],
  [P.crypt]: ["above", "right"],
  [P.bone]: ["below", "right"],
  [P.well]: ["above", "below", "right"],
  [P.tunnels]: ["left", "right"],
  [P.labyrinth]: ["above", "below", "right"],
  [P.shaft]: ["above", "right"],
  [P.pools]: ["below", "right"],
};
const livingDead = (code: string) =>
  card(code).type_code === "enemy" &&
  (hasTrait(code, "Ghoul") || hasTrait(code, "Geist"));
const roomName = (s: GameState, c: string) => {
  const grid = Object.keys(s.catacombs!.grid),
    number = grid.indexOf(c) + 1;
  return (site(s, c)?.revealed ? card(c).name : "Catacombs") + " · " + number;
};
const point = (s: GameState, c: string, dir: string): Point => {
  const [x, y] = s.catacombs!.grid[c],
    [dx, dy] = offsets[dir];
  return [x + dx, y + dy];
};
const empty = (s: GameState, p: Point) =>
  !Object.values(s.catacombs!.grid).some(([x, y]) => x === p[0] && y === p[1]);
function place(s: GameState, c: string, dir: string) {
  const data = s.catacombs!,
    p = point(s, c, dir);
  if (!empty(s, p) || !data.deck.length) return;
  const next = data.deck.shift()!;
  data.grid[next] = p;
  site(s, next).active = true;
}
export function setupPallid(s: GameState, r: CatacombRules) {
  for (const code of extraCatacombs)
    s.locations.push({
      code,
      active: false,
      revealed: false,
      clues: 0,
      fire: false,
      reduction: 0,
    });
  for (const l of s.locations) {
    l.active = l.revealed = l.code === P.gate;
    l.clues = l.revealed ? r.locationClues(l.code, s.partyOrder.length) : 0;
  }
  // Without the omitted map setup, open two fronts and put the two objectives
  // behind a shuffled set of junctions. Adjacency thereafter uses coordinates.
  const deck = [
    ...r.shuffle(s, [P.labyrinth, P.arch]),
    ...r.shuffle(s, [P.bone, P.crypt, "03253.2", "03248.2"]),
    ...r.shuffle(s, [P.tomb, P.passage]),
    ...r.shuffle(s, [P.well, P.shaft, P.pools, P.tunnels, "03252.2"]),
  ];
  s.catacombs = { grid: { [P.gate]: [0, 0] }, deck, seen: [] };
  for (const direction of printedDirections[P.gate])
    place(s, P.gate, direction);
}
export function pallidEntry(s: GameState, target: string) {
  if (!s.catacombs || !site(s, target)?.active || site(s, target).revealed)
    return 0;
  return catacombLinks(s, target).some(
    (c) => catacombPrinting(c) === P.arch && site(s, c).revealed,
  )
    ? 0
    : s.partyOrder.length;
}
export function pallidBeforeMove(
  s: GameState,
  target: string,
  r: CatacombRules,
) {
  if (s.player.location !== P.shaft || site(s, target)?.revealed) return false;
  r.testStart(s, "location", "agility", 3, card(P.shaft).name, target, P.shaft);
  return true;
}
export function pallidReveal(s: GameState, code: string, r: CatacombRules) {
  const data = s.catacombs!;
  const c = catacombPrinting(code);
  if (c === P.tomb && s.act === 1) r.front(s, globalEffect("openTomb"));
  if (c === P.passage && data.route !== "passage") {
    s.player.flags.blockedPassage = true;
    r.front(s, effect("damage", { damage: 2, source: c }));
  }
  const directions =
    printedDirections[c]?.filter((dir) => empty(s, point(s, code, dir))) || [];
  if (
    [P.well, P.shaft, P.pools].includes(c) &&
    directions.length > 1 &&
    data.deck.length
  )
    r.front(s, pallidEffect("direction", { code, data: { directions } }));
  else for (const d of directions) place(s, code, d);
}
export function pallidAgenda(s: GameState, r: CatacombRules) {
  if (s.agenda === 2) {
    r.spawn(s, P.specter, P.gate);
    r.front(s, effect("engagement", { actor: "scenario" }));
    return;
  }
  s.agenda = 2;
  for (const p of active(s)) {
    r.focus(s, p.code);
    p.physicalTrauma++;
    r.elimination(s, "defeated");
  }
}
export function pallidAct(s: GameState, r: CatacombRules, defeated = false) {
  const data = s.catacombs!;
  if (s.act === 1 && site(s, P.tomb).revealed) {
    s.act = 2;
    r.spawn(s, P.mask, P.tomb);
    const stranger = s.enemies.find((en) => en.code === P.mask);
    if (stranger) delete stranger.owner;
    const slain = s.campaign.carcosa?.vipSlain;
    if (!Array.isArray(slain) || !slain.includes(P.ishimaru))
      r.spawn(s, P.ishimaru, P.gate);
    r.front(s, effect("engagement", { actor: "scenario" }));
  } else if (s.act === 2) {
    const record = s.campaign.carcosa!,
      trait = defeated ? "conviction" : "doubt";
    record[trait] = Number(record[trait] || 0) + 2;
    data.route = defeated ? "gate" : "passage";
    const stranger = s.enemies.find((en) => en.code === P.mask);
    if (stranger) r.discardEnemy(s, stranger);
    s.act = 3;
    r.log(
      s,
      "The stranger vanishes. Mark 2 " +
        trait +
        " and reach " +
        card(defeated ? P.gate : P.passage).name +
        ".",
      "story",
    );
    r.front(s, globalEffect("check"));
  }
}
export function finishPallid(s: GameState, result: string) {
  const record = s.campaign.carcosa!;
  s.campaign.result = record.pallidResult =
    result === "pallidR1" || result === "pallidR2" ? result : "pallidNone";
  s.campaign.notes.push(
    result === "pallidR1"
      ? "The party escaped the collapse through the Gate to Hell."
      : result === "pallidR2"
        ? "The stranger led the investigators to a secret exit."
        : "The investigators were overcome in the Catacombs.",
  );
}
export function pallidCheck(s: GameState, r: CatacombRules) {
  if (s.act !== 3 || !s.catacombs?.route) return;
  const goal = s.catacombs.route === "gate" ? P.gate : P.passage;
  const investigators = active(s);
  if (investigators.length && investigators.every((p) => p.location === goal))
    r.finish(s, goal === P.gate ? "pallidR1" : "pallidR2");
}
export function pallidHint(s: GameState) {
  if (!s.catacombs) return;
  return (
    s.catacombs.deck.length +
    " chambers remain. " +
    (s.act === 3
      ? s.catacombs.route === "gate"
        ? "Reach the Gate to Hell before the Catacombs collapse."
        : "Everyone must reach Blocked Passage. Its trap is inactive."
      : "Spend clues together at your current location to explore. A revealed Stone Archways waives the cost on adjacent rooms.")
  );
}
export const pallidKinds = [
  "pallidSign",
  "pallidDocent",
  "pallidClues",
  "pallidBehind",
];
export function pallidActions(s: GameState): TrainAction[] {
  if (!s.catacombs) return [];
  const actions: TrainAction[] = [],
    p = s.player;
  const hidden = s.locations.some((l) => l.active && !l.revealed);
  if (s.act === 2) {
    const needed = 2 * s.partyOrder.length;
    actions.push({
      kind: "pallidClues",
      label:
        "Follow the stranger · spend " + needed + " clues at Tomb of Shadows",
      fast: true,
      blocked:
        active(s)
          .filter((q) => q.location === P.tomb)
          .reduce((n, q) => n + q.clues, 0) < needed
          ? "Gather " + needed + " clues in the Tomb."
          : undefined,
    });
  }
  if (
    catacombPrinting(p.location) === P.tunnels &&
    !s.flags["game_sign_" + p.location] &&
    hidden
  )
    actions.push({
      kind: "pallidSign",
      label: "Read the sign · intellect 3 to inspect a chamber",
    });
  if (!s.flags.game_docent && hidden)
    for (const en of s.enemies.filter(
      (en) => en.location === p.location && en.code === P.docent && !en.blanked,
    ))
      actions.push({
        kind: "pallidDocent",
        target: en.id,
        label:
          "Parley with Catacombs Docent · intellect 4 to inspect a chamber",
      });
  if (p.threats.includes(P.behind) && !p.flags.lookedBehind)
    actions.push({ kind: "pallidBehind", label: "Look behind you" });
  return actions;
}
export function pallidEncounter(s: GameState, c: string, r: CatacombRules) {
  const p = s.player,
    here = site(s);
  switch (c) {
    case P.docent: {
      const hidden = s.locations.filter((l) => l.active && !l.revealed);
      const range = (l: Location) => r.distance(s, p.location, l.code);
      const nearest = Math.min(...hidden.map(range));
      const list = hidden
        .filter((l) => range(l) === nearest)
        .map((l) =>
          opt(
            l.code,
            roomName(s, l.code),
            pallidEffect("docent", { target: l.code }),
          ),
        );
      if (!list.length) s.encounterDiscard.push(c);
      else if (list.length === 1) r.front(s, ...list[0].effects);
      else
        r.choice(s, card(c).name, "Choose a nearest unrevealed chamber.", list);
      break;
    }
    case P.dweller: {
      const candidates = s.enemies.filter((en) =>
        hasTrait(en.code, "Humanoid"),
      );
      const list = candidates.map((en) =>
        opt(
          en.id,
          card(en.code).name + " · " + roomName(s, en.location),
          pallidEffect("dweller", { id: en.id }),
        ),
      );
      if (!list.length) {
        s.encounterDiscard.push(c);
        r.front(s, effect("surge"));
      } else if (list.length === 1) r.front(s, ...list[0].effects);
      else
        r.choice(
          s,
          card(c).name,
          "Discard a Humanoid enemy. Corpse Dweller spawns there.",
          list,
        );
      break;
    }
    case P.eyes:
      r.testStart(s, "treachery", "willpower", 3, card(c).name, undefined, c);
      break;
    case P.behind:
      if (!p.threats.includes(c)) p.threats.push(c);
      else s.encounterDiscard.push(c);
      break;
    case P.pit:
      if (here.pit) {
        s.encounterDiscard.push(c);
        r.front(s, effect("surge"));
      } else here.pit = true;
      break;
    default:
      return false;
  }
  return true;
}
export function pallidModifier(
  s: GameState,
  p: Investigator,
  token: string,
  r: CatacombRules,
) {
  if (token === "skull")
    return (
      -Math.min(r.hard(s) ? Infinity : 5, r.distance(s, p.location, P.gate)) ||
      0
    );
  if (token === "cultist" || token === "tablet") return r.hard(s) ? -3 : -2;
  if (token === "elder_thing") return r.hard(s) ? -4 : -3;
}
export function pallidTest(s: GameState, t: Test, success: boolean) {
  const effects: Effect[] = [];
  if (
    !success &&
    t.defiance !== "elder_thing" &&
    t.tokens.includes("elder_thing")
  )
    effects.push(pallidEffect("search"));
  if (
    !success &&
    t.kind === "evade" &&
    s.enemies.some(
      (en) => en.id === t.target && en.code === P.specter && !en.blanked,
    )
  )
    effects.push(effect("attack", { id: t.target, source: P.specter }));
  if (!success && t.source === P.eyes)
    effects.push(
      effect("damage", { horror: Math.abs(t.margin || 0), source: P.eyes }),
    );
  if (t.source === P.shaft)
    effects.push(
      success
        ? pallidEffect("shaft", { target: t.target })
        : effect("damage", { damage: 1, source: P.shaft }),
    );
  if (success && [P.docent, P.tunnels].includes(t.source || ""))
    effects.push(pallidEffect("peek"));
  return effects;
}
export function pallidEndTurn(s: GameState) {
  const p = s.player,
    effects: Effect[] = [];
  if ([P.well, P.pools].includes(p.location))
    effects.push(pallidEffect("end", { code: p.location }));
  if (p.threats.includes(P.behind) && !p.flags.lookedBehind)
    effects.push(pallidEffect("behind"));
  delete p.flags.lookedBehind;
  return effects;
}
function cleanupSite(s: GameState, l: Location, r: CatacombRules) {
  if (l.pit) {
    s.encounterDiscard.push(P.pit);
    delete l.pit;
  }
  if (l.torments) {
    s.encounterDiscard.push(...Array<string>(l.torments).fill("03094"));
    delete l.torments;
  }
  if (l.fog) {
    s.encounterDiscard.push("01168");
    delete l.fog;
  }
  for (const a of [...(l.attached || [])]) r.discardAttachment(s, a.id);
  l.active = false;
  l.clues = 0;
  l.reduction = 0;
  l.revealed = false;
  delete s.catacombs!.grid[l.code];
}
function collapse(
  s: GameState,
  code: string,
  target: string,
  r: CatacombRules,
) {
  const original = s.player.code;
  const players = active(s).filter((p) => p.location === code);
  const enemies = s.enemies.filter((en) => en.location === code);
  const name = roomName(s, code);
  cleanupSite(s, site(s, code), r);
  // The room is no longer in play. Nobody can stay there, even if a
  // movement restriction or an additional entry cost would normally apply.
  for (const p of players) {
    r.focus(s, p.code);
    r.move(s, target, true, true, true, true);
  }
  r.focus(s, original);
  for (const en of enemies)
    if (en.location === code) {
      en.location = target;
      r.enemyEntered(s, target, en.id);
    }
  r.log(
    s,
    name +
      " collapses. Its occupants move to " +
      roomName(s, target) +
      " and take 2 damage.",
    "bad",
  );
  r.front(
    s,
    ...players.map((p) =>
      effect("damage", { actor: p.code, source: P.way, damage: 2 }),
    ),
    ...enemies.map((en) => globalEffect("crush", { id: en.id })),
    effect("engagement", { actor: "scenario" }),
    globalEffect("check"),
  );
}
export function pallidHandler(s: GameState, e: Effect, r: CatacombRules) {
  const data = s.catacombs;
  if (!data) return;
  const p = s.player;
  switch (e.source) {
    case "openTomb":
      if (s.act === 1) pallidAct(s, r);
      break;
    case "pallidClues":
      r.front(
        s,
        effect("payGroup", { source: P.tomb, amount: 2 * s.partyOrder.length }),
        globalEffect("spend"),
      );
      break;
    case "spend":
      if (s.act === 2) pallidAct(s, r);
      break;
    case "defeated":
      if (s.act === 2) pallidAct(s, r, true);
      break;
    case "check":
      pallidCheck(s, r);
      break;
    case "direction": {
      const directions = e.data!.directions as string[];
      r.choice(
        s,
        card(e.code!).name,
        "Choose a free space for the next Catacombs.",
        directions.map((dir) =>
          opt(
            dir,
            "Place " + dir,
            pallidEffect("place", { target: dir, code: e.code }),
          ),
        ),
      );
      break;
    }
    case "place":
      place(s, e.code!, e.target!);
      break;
    case "shaft":
      r.move(s, e.target!, true, true, true);
      break;
    case "docent":
      r.spawn(s, P.docent, e.target);
      break;
    case "dweller": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (!en) return;
      const loc = en.location;
      r.discardEnemy(s, en);
      r.spawn(s, P.dweller, loc);
      r.front(s, effect("engagement", { actor: "scenario" }));
      break;
    }
    case "pallidSign":
      s.flags["game_sign_" + p.location] = true;
      r.testStart(
        s,
        "location",
        "intellect",
        3,
        "Read the sign",
        p.location,
        P.tunnels,
      );
      break;
    case "pallidDocent":
      s.flags.game_docent = true;
      r.testStart(
        s,
        "parley",
        "intellect",
        4,
        card(P.docent).name,
        e.target,
        P.docent,
      );
      break;
    case "peek": {
      const list = s.locations
        .filter((l) => l.active && !l.revealed)
        .map((l) =>
          opt(
            l.code,
            roomName(s, l.code),
            pallidEffect("show", { code: l.code }),
          ),
        );
      if (list.length)
        r.choice(
          s,
          "Catacombs",
          "Look at the revealed face of a chamber without entering it.",
          list,
        );
      break;
    }
    case "show": {
      if (!data.seen.includes(e.code!)) data.seen.push(e.code!);
      const c = card(e.code!);
      r.choice(
        s,
        roomName(s, e.code!) + " · " + c.name,
        "Shroud " +
          c.shroud +
          " · " +
          r.locationClues(c.code, s.partyOrder.length) +
          " clues. " +
          (c.text || "").replace(/<[^>]*>/g, ""),
        [opt("done", "Continue")],
      );
      break;
    }
    case "tablet": {
      const choices = s.enemies
        .filter(
          (en) =>
            en.location === p.location &&
            livingDead(en.code) &&
            (r.hard(s) || !en.exhausted),
        )
        .map((en) =>
          opt(en.id, card(en.code).name, pallidEffect("awaken", { id: en.id })),
        );
      if (choices.length === 1) r.front(s, ...choices[0].effects);
      else if (choices.length)
        r.choice(
          s,
          "Tablet",
          "Choose a Ghoul or Geist to attack you.",
          choices,
        );
      break;
    }
    case "awaken": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (!en) return;
      if (r.hard(s)) r.readyEnemy(s, en);
      r.front(s, effect("attack", { id: en.id, source: P.scenario }));
      break;
    }
    case "search": {
      const choices: Choice[] = [];
      for (const zone of ["encounterDeck", "encounterDiscard"] as const)
        for (const code of new Set(s[zone].filter(livingDead)))
          choices.push(
            opt(
              zone + "-" + code,
              card(code).name +
                (zone === "encounterDeck" ? " · deck" : " · discard"),
              pallidEffect("draw", { code, target: zone }),
            ),
          );
      if (!choices.length) r.shuffle(s, s.encounterDeck);
      else
        r.choice(s, "Elder thing", "Find and draw a Ghoul or Geist.", choices);
      break;
    }
    case "draw": {
      const pile =
        e.target === "encounterDeck" ? s.encounterDeck : s.encounterDiscard;
      const i = pile.indexOf(e.code!);
      if (i < 0) return;
      const [c] = pile.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      s.encounterDeck.unshift(c);
      r.front(s, effect("encounter"));
      break;
    }
    case "end": {
      const well = e.code === P.well;
      const harm = effect("damage", {
        source: e.code,
        direct: true,
        damage: Number(!well),
        horror: Number(well),
      });
      const lose = well ? r.discardable(s).length >= 2 : p.resources >= 5;
      if (!lose) {
        r.front(s, harm);
        break;
      }
      r.choice(s, card(e.code!).name, "Choose a consequence.", [
        opt(
          "take",
          well ? "Take 1 direct horror" : "Take 1 direct damage",
          harm,
        ),
        opt(
          "lose",
          well ? "Discard 2 random cards" : "Lose 5 resources",
          well ? pallidEffect("well") : effect("gain", { amount: -5 }),
        ),
      ]);
      break;
    }
    case "well":
      for (const c of r.shuffle(s, r.discardable(s).slice()).slice(0, 2))
        r.removeHand(s, c.id);
      break;
    case "pallidBehind":
      p.flags.lookedBehind = true;
      break;
    case "behind": {
      const resources = opt(
        "resources",
        "Discard all resources",
        pallidEffect("loseBehind", { target: "resources" }),
      );
      const hand = opt(
        "hand",
        "Discard your hand",
        pallidEffect("loseBehind", { target: "hand" }),
      );
      const cards = p.hand.some((c) => !isHidden(c.code));
      if (cards && p.resources > 0)
        r.choice(s, card(P.behind).name, "You did not look behind you.", [
          resources,
          hand,
        ]);
      else r.front(s, ...(cards ? hand : resources).effects);
      break;
    }
    case "loseBehind":
      if (e.target === "resources") p.resources = 0;
      else
        for (const c of [...p.hand])
          if (!isHidden(c.code)) r.removeHand(s, c.id);
      p.threats = p.threats.filter((c) => c !== P.behind);
      s.encounterDiscard.push(P.behind);
      break;
    case "pit": {
      const l = site(s, e.code);
      if (!l?.pit) return;
      delete l.pit;
      s.encounterDiscard.push(P.pit);
      r.front(
        s,
        ...active(s)
          .filter((q) => q.location === l.code)
          .map((q) =>
            effect("damage", { actor: q.code, source: P.pit, damage: 3 }),
          ),
      );
      break;
    }
    case "collapse": {
      const rooms = Object.keys(data.grid).filter((c) => c !== P.gate);
      const distances = rooms.map((c) => r.distance(s, P.gate, c));
      const far = rooms.filter(
        (_, i) => distances[i] === Math.max(...distances),
      );
      if (far.length === 1)
        r.front(s, globalEffect("crumble", { code: far[0] }));
      else if (far.length > 1)
        r.choice(
          s,
          "The Way Out",
          "Choose one of the farthest chambers to collapse.",
          far.map((c) =>
            opt(c, roomName(s, c), globalEffect("crumble", { code: c })),
          ),
        );
      break;
    }
    case "crumble": {
      const dest = catacombLinks(s, e.code!);
      if (!dest.length) break;
      const occupied =
        active(s).some((q) => q.location === e.code) ||
        s.enemies.some((en) => en.location === e.code);
      if (dest.length === 1 || !occupied) collapse(s, e.code!, dest[0], r);
      else
        r.choice(
          s,
          "Collapse",
          "Choose a connecting chamber for the occupants.",
          dest.map((c) =>
            opt(
              c,
              roomName(s, c),
              globalEffect("escape", { code: e.code, target: c }),
            ),
          ),
        );
      break;
    }
    case "escape":
      collapse(s, e.code!, e.target!, r);
      break;
    case "crush":
      r.enemyDamage(s, e.id!, 2, false, undefined, false, false, P.way);
      break;
  }
}
