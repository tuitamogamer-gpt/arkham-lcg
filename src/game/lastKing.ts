import { card, plain } from "./data";
import { hasTrait } from "./cards";
import { K, VIP, TALES, POSSESSED, REALITY, rooms } from "./lastKingBoard";
import type { ScholarControl, ScholarRuntime } from "./dunwichScholar";
import type { Effect, GameState, Investigator, Test } from "./types";

export const reception = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => ({ kind: "reception", source, ...extra });
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const site = (s: GameState, code = s.player.location) =>
  s.locations.find((l) => l.code === code)!;
const logEntry = (s: GameState, key: string) => {
  const d = (s.campaign.carcosa ??= {});
  if (!Array.isArray(d[key])) d[key] = [];
  return d[key] as string[];
};
export const slain = (s: GameState, code: string) =>
  Array.isArray(s.campaign.carcosa?.vipSlain) &&
  s.campaign.carcosa.vipSlain.includes(code);
export function recordVip(s: GameState, code: string) {
  const list = logEntry(s, "vipSlain");
  if (!list.includes(code)) list.push(code);
}
export function setupKing(s: GameState, r: ScholarRuntime) {
  const order = r.shuffle(s, [...VIP]);
  s.king = {
    guests: rooms.map((at, i) => ({
      at,
      code: order[i],
      clues: s.partyOrder.length,
    })),
    crowd: 0,
    actClues: 0,
  };
  logEntry(s, "interviewed");
  logEntry(s, "vipSlain");
}
export const kingBlocked = (s: GameState, p: Investigator = s.player) =>
  s.enemies.some(
    (e) => e.code === K.dianne && !e.blanked && e.location === p.location,
  );
export const kingActions = ["kingParley", "kingDinner"];
export const kingTax = (s: GameState, kind: string, target?: string) =>
  (kind === "kingParley" && target === K.ashleigh ? 1 : 0) +
  (["kingParley", "parley", "banishGeist"].includes(kind)
    ? s.king?.crowd || 0
    : 0);
const conditions = [
  "Intellect (3)",
  "Intellect (2) · hold 10 resources",
  "Willpower (2) · hold 6 cards",
  "Willpower (3)",
  "Listen to the performance",
];
export function kingControls(s: GameState): ScholarControl[] {
  const list: ScholarControl[] = [];
  if (!s.king) return list;
  const at = s.player.location;
  const g = s.king.guests.find((g) => g.at === at);
  if (g) {
    const n = 1 + kingTax(s, "kingParley", g.code);
    list.push({
      kind: "kingParley",
      target: g.code,
      label:
        "Parley with " +
        card(g.code).name +
        " · " +
        conditions[VIP.indexOf(g.code)] +
        " · " +
        n +
        " action" +
        (n === 1 ? "" : "s"),
    });
  }
  if (at === K.dining)
    list.push({
      kind: "kingDinner",
      label: "Heal 1 horror and reveal a token · 1 action",
    });
  return list;
}
export function kingReason(s: GameState, kind: string, target?: string) {
  if (!kingControls(s).some((o) => o.kind === kind && o.target === target))
    return "Choose a guest or room at your location.";
  if (kind === "kingDinner")
    return s.player.horror ? null : "You have no horror to heal.";
  if (kingBlocked(s))
    return "Dianne Devine prevents taking control of clues here.";
  if (!s.king!.guests.find((g) => g.code === target)?.clues)
    return "This guest has no clues.";
  if (target === K.jordan && s.player.resources < 10)
    return "Jordan Perry requires at least 10 resources.";
  if (target === K.haruko && s.player.hand.length < 6)
    return "Haruko requires at least 6 cards in hand.";
  return null;
}
export function performKing(
  s: GameState,
  kind: string,
  code: string | undefined,
  r: ScholarRuntime,
) {
  if (kind === "kingDinner") {
    r.front(s, { kind: "heal", horror: 1 }, reception("dining"));
  } else if (code === K.ashleigh) {
    r.front(s, reception("take", { code }), reception("room"));
  } else if (code && VIP.includes(code)) {
    const skill = [K.haruko, K.sebastien].includes(code)
      ? "willpower"
      : "intellect";
    r.testStart(
      s,
      "parley",
      skill,
      [K.jordan, K.haruko].includes(code) ? 2 : 3,
      "Interview " + card(code).name,
      code,
      code,
    );
  }
}
export function kingResult(t: Test): Effect[] {
  if (t.source === K.gallery && !t.success) return [{ kind: "dropClue" }];
  if (t.kind !== "parley") return [];
  return [
    ...(t.success && VIP.includes(t.source || "")
      ? [reception("take", { code: t.source })]
      : []),
    reception("room"),
  ];
}
export function kingSymbol(
  s: GameState,
  token: string,
  p: Investigator,
  hard: boolean,
  r: ScholarRuntime,
) {
  if (token === "skull") return 0;
  if (token === "cultist") return hard ? -3 : -2;
  if (token === "tablet") return -4;
  if (token === "elder_thing") return -r.effectiveShroud(site(s, p.location));
}
export function kingTokens(t: Test, hard: boolean, failed = false): Effect[] {
  const effects: Effect[] = [];
  for (const token of t.tokens) {
    if (token === t.defiance) continue;
    if (failed && token === "skull")
      effects.push(reception("possessed", { amount: Number(hard) }));
    if (failed && hard && token === "elder_thing")
      effects.push({ kind: "damage", damage: 1, source: K.scenario });
    if (hard !== failed) {
      if (token === "cultist") effects.push({ kind: "dropClue" });
      if (token === "tablet")
        effects.push({ kind: "damage", horror: 1, source: K.scenario });
    }
  }
  return effects;
}
export function kingEncounter(s: GameState, c: string, r: ScholarRuntime) {
  const a = s.king!;
  switch (c) {
    case K.fine: {
      const hasClue = s.player.clues > 0;
      r.choice(
        s,
        card(c).name,
        "Place one of your clues on a bystander or take both damage and horror.",
        [
          ...(hasClue
            ? a.guests.map((g) => ({
                id: g.code,
                label: card(g.code).name + " · " + g.clues + " clues",
                effects: [reception("give", { code: g.code })],
              }))
            : []),
          {
            id: "damage",
            label: "Take 1 horror and 1 damage",
            effects: [{ kind: "damage", damage: 1, horror: 1, source: c }],
          },
        ],
      );
      return true;
    }
    case K.crowd:
      a.crowd++;
      r.log(
        s,
        "Tough Crowd increases the cost of parley actions until the end of the round.",
        "bad",
      );
      return true;
  }
  return false;
}
export function kingRoundEnd(s: GameState) {
  const a = s.king;
  if (!a?.crowd) return;
  s.encounterDiscard.push(...Array<string>(a.crowd).fill(K.crowd));
  a.crowd = 0;
}
export function advanceKingAgenda(s: GameState, r: ScholarRuntime) {
  const a = s.king!;
  if (s.agenda === 2) {
    s.encounterDeck = r.shuffle(s, [
      ...s.encounterDeck,
      ...s.encounterDiscard.splice(0),
    ]);
    r.front(s, reception("dianne", { actor: "scenario" }));
    return;
  }
  s.agenda = 2;
  if (!a.guests.length) {
    r.finish(s, "kingR3");
    return;
  }
  const [g] = a.guests.splice(Math.floor(r.random(s) * a.guests.length), 1);
  s.flags.game_lastDeckLook = s.nextId;
  const i = VIP.indexOf(g.code);
  const title = card(g.code).name;
  r.log(
    s,
    "Sickening Reality · " +
      title +
      " transforms in the " +
      card(g.at).name +
      ".",
    "bad",
  );
  r.front(
    s,
    ...active(s)
      .filter((p) => p.location === g.at)
      .map((p) => ({
        kind: "damage",
        horror: 1,
        actor: p.code,
        source: REALITY[i],
      })),
    reception("transform", {
      actor: "scenario",
      code: POSSESSED[i],
      target: g.at,
      amount: g.clues,
    }),
  );
}
export function kingEnemyPhase(s: GameState, r: ScholarRuntime) {
  for (const en of s.enemies)
    if (!en.blanked) {
      if (en.code === POSSESSED[1] && en.damage > 0) {
        en.damage--;
        r.log(s, "Jordan Perry heals 1 damage.");
      }
      if (en.code === K.dianne && s.king)
        r.front(s, reception("dianne", { id: en.id, actor: "scenario" }));
    }
}
export function resolveKing(s: GameState, e: Effect, r: ScholarRuntime) {
  const a = s.king!,
    p = s.player;
  const g = a.guests.find((g) => g.code === e.code);
  switch (e.source) {
    case "take": {
      if (!g?.clues || kingBlocked(s)) break;
      g.clues--;
      p.clues++;
      r.log(s, "Take 1 clue from " + card(g.code).name + ".", "good");
      if (!g.clues) {
        const tale = TALES[VIP.indexOf(g.code)],
          log = logEntry(s, "interviewed");
        if (!log.includes(g.code)) log.push(g.code);
        r.choice(s, card(tale).name, plain(card(tale).text || ""), [
          {
            id: "return",
            label: "Return to " + card(g.code).name,
            effects: [],
          },
        ]);
      }
      break;
    }
    case "give":
      if (g && p.clues) {
        p.clues--;
        g.clues++;
      }
      break;
    case "room": {
      const c = p.location,
        flag = "kingRoom_" + c + "_" + s.phase;
      if (![K.ballroom, K.living].includes(c) || s.flags[flag]) break;
      const label = c === K.ballroom ? "Gain 2 resources" : "Draw 1 card";
      r.choice(
        s,
        card(c).name,
        "Use the room's parley reaction once this phase?",
        [
          { id: "use", label, effects: [reception("roomUse", { code: c })] },
          { id: "skip", label: "Decline", effects: [] },
        ],
      );
      break;
    }
    case "roomUse":
      s.flags["kingRoom_" + e.code + "_" + s.phase] = true;
      r.front(
        s,
        e.code === K.ballroom
          ? { kind: "gain", amount: 2 }
          : { kind: "draw", amount: 1 },
      );
      break;
    case "courtyard": {
      if (!s.encounterDeck.length)
        s.encounterDeck = r.shuffle(s, s.encounterDiscard.splice(0));
      const c = s.encounterDeck.shift();
      if (c) {
        r.log(s, "Courtyard reveals " + card(c).name + ".");
        if (card(c).type_code === "enemy")
          r.front(s, { kind: "revelation", code: c });
        else s.encounterDiscard.push(c);
      }
      break;
    }
    case "dining": {
      const token = r.drawTokens(s, 1)[0];
      r.log(s, "Dining Room reveals " + token.replaceAll("_", " ") + ".");
      if (["skull", "auto_fail"].includes(token)) {
        const room = site(s, K.dining);
        room.doom = (room.doom || 0) + 1;
        r.front(s, { kind: "damage", horror: 1, source: K.dining });
      }
      break;
    }
    case "transform":
      site(s, e.target).clues += e.amount || 0;
      r.spawn(s, e.code!, e.target);
      break;
    case "dianne": {
      if (!a.guests.length) break;
      const fewest = Math.min(...a.guests.map((g) => g.clues));
      const targets = a.guests.filter((g) => g.clues === fewest);
      const action = (target: string) =>
        reception("placeDianne", { target, id: e.id, actor: "scenario" });
      if (targets.length === 1) r.front(s, action(targets[0].at));
      else
        r.choice(
          s,
          card(K.dianne).name,
          "Choose a bystander with the fewest clues.",
          targets.map((g) => ({
            id: g.code,
            label: card(g.code).name + " · " + card(g.at).name,
            effects: [action(g.at)],
          })),
        );
      break;
    }
    case "placeDianne": {
      if (!e.id) r.spawn(s, K.dianne, e.target);
      else if (
        s.enemies.some((en) => en.id === e.id && en.location !== e.target)
      )
        r.front(s, {
          kind: "enemyMove",
          source: K.dianne,
          target: e.target,
          id: e.id,
          actor: "scenario",
        });
      break;
    }
    case "possessed": {
      const targets = s.enemies.filter((en) => hasTrait(en.code, "Possessed"));
      const remaining = (en: (typeof targets)[number]) =>
        (card(en.code).health || 1) - en.damage;
      const max = Math.max(0, ...targets.map(remaining));
      const eligible = targets.filter(
        (en) => !e.amount || remaining(en) === max,
      );
      if (eligible.length === 1) r.placeDoom(s, eligible[0]);
      else if (eligible.length)
        r.choice(
          s,
          "Possessed",
          "Choose a Possessed enemy for 1 doom.",
          eligible.map((en) => ({
            id: en.id,
            label: card(en.code).name,
            effects: [reception("placeDoom", { id: en.id })],
          })),
        );
      break;
    }
    case "placeDoom": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (en) r.placeDoom(s, en);
      break;
    }
  }
}
export function finishKing(s: GameState, result: string) {
  const d = (s.campaign.carcosa ??= {}),
    a = s.king!;
  const interviewed = logEntry(s, "interviewed");
  const ending =
    result === "resigned" ? (interviewed.length ? "kingR1" : "kingR2") : result;
  d.kingClues = a.actClues;
  d.kingResult = s.campaign.result = ending;
  if (ending === "kingR1") d.conviction = Number(d.conviction || 0) + 1;
  else if (ending === "kingR2") d.doubt = Number(d.doubt || 0) + 1;
  const names = interviewed.map((c) => card(c).name).join(", ") || "none";
  s.campaign.notes.push(
    "The reception ended with " +
      a.actClues +
      " clues on the act. Guests interviewed — " +
      names +
      ".",
  );
}
