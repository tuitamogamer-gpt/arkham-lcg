import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
} from "./types";

export const CARCOSA_EVASION = {
  stealth: "03028",
  pockets: "03195",
  narrow: "03267",
  suggestion: "03268",
  cheat: "03310",
};
const C = CARCOSA_EVASION;
type Rules = {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(
    s: GameState,
    text: string,
    tone?: "good" | "bad" | "story" | "neutral",
  ): void;
  canPayWindow(
    s: GameState,
    p: Investigator,
    code: string,
    cost: number,
  ): boolean;
  mayParticipate(s: GameState, code: string): boolean;
  necronomicon(p: Investigator): boolean;
  roleLegal(p: Investigator, code: string): boolean;
  playableEvents(p: Investigator): Instance[];
  movementBlocked(s: GameState, target: string): string | null;
  instance(s: GameState, code: string): Instance;
  ownTurn(s: GameState): boolean;
};
const eff = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const covert = (source: string, extra: Partial<Effect> = {}) =>
  eff("carcosaRogue", { source, ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
export const stealthBlocks = (p: Investigator | undefined, en: Enemy) =>
  !!p?.flags["stealth_" + en.id];
export const exhaustToEvade = (code: string | undefined) =>
  code === C.stealth || code === C.suggestion;
export function evadeHint(code: string, charges: number) {
  if (code === C.stealth) return "Stealth · −2 evade, leave it ready";
  if (code === C.suggestion)
    return (
      "Suggestion · add willpower · " +
      charges +
      " charge" +
      (charges === 1 ? "" : "s")
    );
}
export function endCovertTurn(s: GameState) {
  let check = false;
  for (const key of Object.keys(s.player.flags))
    if (key.startsWith("stealth_")) {
      check = true;
      delete s.player.flags[key];
    }
  for (const p of [s.player, ...s.companions]) delete p.flags.narrowEscape;
  return check;
}
/** Merge both interrupts into the same response window as Dodge. An
 * exhausted Suggestion can still spend its remaining charges. */
export function covertDefenses(
  s: GameState,
  p: Investigator,
  en: Enemy,
  source: string | undefined,
  r: Rules,
) {
  const choices: Choice[] = [];
  if (!r.mayParticipate(s, p.code)) return choices;
  if (source === "opportunity" && r.canPayWindow(s, p, C.narrow, 0)) {
    const event = r.playableEvents(p).find((c) => c.code === C.narrow)!;
    choices.push(
      option(
        "narrow:" + p.code,
        "Narrow Escape · cancel this attack and get +2 on your next test this turn",
        eff("payEvent", { actor: p.code, id: event.id, amount: 0 }),
        covert("narrow", { actor: p.code }),
        eff("cancelAttack", {
          actor: "scenario",
          id: en.id,
          source,
          code: event.code,
        }),
        eff("finishLimbo", { actor: p.code, data: { ids: [event.id] } }),
      ),
    );
  }
  if (
    !hasTrait(en.code, "Elite") &&
    r.roleLegal(p, C.suggestion) &&
    !r.necronomicon(p)
  )
    for (const a of p.assets.filter(
      (a) => a.code === C.suggestion && a.uses > 0,
    ))
      choices.push(
        option(
          "suggestion:" + a.id,
          "Suggestion · cancel this attack · spend 1 of " + a.uses + " charges",
          covert("charge", { actor: p.code, id: a.id }),
          eff("cancelAttack", {
            actor: "scenario",
            id: en.id,
            source,
            code: a.code,
          }),
        ),
      );
  return choices;
}
export function offerCheatDeath(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  if (
    e.data?.cheatAsked ||
    p.flags.cheatingDeath ||
    p.status !== "active" ||
    !r.mayParticipate(s, p.code) ||
    !r.canPayWindow(s, p, C.cheat, 1)
  )
    return false;
  const c = r.playableEvents(p).find((c) => c.code === C.cheat)!;
  r.choice(
    s,
    "Cheat Death",
    "You would be defeated. Disengage, discard your threat cards, heal 2 damage and 2 horror, then move to a revealed location without enemies.",
    [
      option(
        "cheat",
        "Play Cheat Death · remove it from the game" +
          (r.ownTurn(s) ? " and end your turn" : ""),
        covert("reserve"),
        eff("payEvent", { id: c.id, amount: 1 }),
        covert("escape"),
        eff("finishLimbo", { data: { ids: [c.id] } }),
        covert("resume"),
        ...(r.ownTurn(s) ? [eff("forcedEndTurn")] : []),
      ),
      option("decline", "Do not play Cheat Death", {
        ...e,
        data: { ...e.data, cheatAsked: true },
      }),
    ],
  );
  return true;
}
function discardThreats(s: GameState, r: Rules) {
  const p = s.player,
    remaining: string[] = [];
  for (const code of p.threats) {
    if (code === "12098" || (code === "01009" && p.flags.game_bookHorror)) {
      remaining.push(code);
      continue;
    }
    if (card(code).subtype_code) p.discard.push(r.instance(s, code));
    else s.encounterDiscard.push(code);
    if (code === "01007") delete p.flags.game_coverUp;
    if (code === "12003") delete p.flags.game_harmsWay;
  }
  for (const key of Object.keys(p.flags))
    if (key.startsWith("game_smite_")) delete p.flags[key];
  p.threats = remaining;
}
function pickpocket(s: GameState, e: Effect, r: Rules) {
  const p = s.player,
    a = p.assets.find((a) => a.id === e.id && a.code === C.pockets);
  if (!a || a.exhausted || !r.roleLegal(p, a.code)) return;
  const exhaust = eff("exhaust", { id: a.id });
  const resource = eff("gain", { amount: 1 });
  const draw = eff("draw");
  const both = (e.amount || 0) >= 2;
  r.choice(
    s,
    "Pickpocketing (2)",
    both
      ? "You succeeded by at least 2. Exhaust to gain both benefits?"
      : "Exhaust Pickpocketing to choose one benefit.",
    [
      ...(both
        ? [
            option(
              "both",
              "Draw 1 card and gain 1 resource",
              exhaust,
              draw,
              resource,
            ),
          ]
        : [
            option("draw", "Draw 1 card", exhaust, draw),
            option("gain", "Gain 1 resource", exhaust, resource),
          ]),
      option("skip", "Decline"),
    ],
  );
}
export function resolveCovert(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  switch (e.source) {
    case "pockets":
      pickpocket(s, e, r);
      break;
    case "narrow":
      p.flags.narrowEscape = Number(p.flags.narrowEscape || 0) + 2;
      break;
    case "charge": {
      const a = p.assets.find((a) => a.id === e.id && a.code === C.suggestion);
      if (a && a.uses) {
        a.uses--;
        r.log(s, "Suggestion loses 1 charge.");
      }
      break;
    }
    case "reserve":
      p.flags.cheatingDeath = true;
      break;
    case "escape":
      for (const en of s.enemies)
        if (en.engaged && (!en.engagedWith || en.engagedWith === p.code)) {
          en.engaged = false;
          delete en.engagedWith;
        }
      discardThreats(s, r);
      r.log(s, card(p.code).name + " plays Cheat Death.", "good");
      r.front(s, eff("heal", { damage: 2, horror: 2 }), covert("move"));
      break;
    case "move": {
      const options = s.locations
        .filter(
          (l) =>
            l.active &&
            l.revealed &&
            l.code !== p.location &&
            !s.enemies.some((en) => en.location === l.code) &&
            !r.movementBlocked(s, l.code),
        )
        .map((l) =>
          option(l.code, card(l.code).name, eff("move", { target: l.code })),
        );
      if (options.length > 1)
        r.choice(
          s,
          "Cheat Death",
          "Move to a revealed location with no enemies.",
          options,
        );
      else if (options.length === 1) r.front(s, ...options[0].effects);
      else r.log(s, "There is no revealed destination without enemies.");
      break;
    }
    case "resume":
      delete p.flags.cheatingDeath;
      r.front(
        s,
        eff("defeatCheck", { actor: p.code }),
        eff("engagement", { actor: "scenario" }),
      );
      break;
  }
}
