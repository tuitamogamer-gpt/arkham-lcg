import { card } from "./data";
import { hasTrait, usesKind } from "./cards";
import { actCode, agendaCode } from "./scenario";
import { allyBlanked } from "./dunwichEncounters";
import type {
  GameState,
  Effect,
  Choice,
  Investigator,
  Test,
  Skill,
  Enemy,
} from "./types";

export const DRM = {
  bind: "02031",
  contraband: "02109",
  delve: "02111",
  song: "02112",
  exit: "02151",
  blade: "02152",
  gaze: "02153",
  shrivel3: "02154",
  wolf: "02188",
  street: "02189",
  defiance: "02190",
  pact: "02191",
  quick: "02229",
  dice: "02230",
  opportunist: "02231",
  alyssa: "02232",
  rite: "02233",
  joey: "02265",
  ace: "02266",
  ritual: "02267",
  fearless: "02268",
  jewel: "02269",
  typewriter: "02304",
  watch: "02305",
  shrivel5: "02306",
  ward: "02307",
};
const M = DRM;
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
    tone?: "neutral" | "good" | "bad" | "story",
  ): void;
  spend(s: GameState, n: number): void;
  spendActions(s: GameState, n: number): void;
  payCost(s: GameState, code: string): boolean;
  playCost(code: string, s?: GameState): number;
  placeDoom(s: GameState, target: { doom?: number }, n?: number): boolean;
  mayParticipate(s: GameState, actor: string): boolean;
  survivors(s: GameState): Investigator[];
  necronomicon(p: Investigator): boolean;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
  discardAsset(s: GameState, id: string): void;
  resetEncounter(s: GameState): void;
  itemBlocked(s: GameState, id: string): string | null;
  heirloom(s: GameState, code: string, p?: Investigator): void;
};
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const drmEffect = (source: string, extra: Partial<Effect> = {}) =>
  effect("dunwichRM", { source, ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const skip = option("skip", "Decline");
const offer = (
  s: GameState,
  r: Rules,
  title: string,
  description: string,
  options: Choice[],
) => {
  if (options.length === 1) r.front(s, ...options[0].effects);
  else if (options.length) r.choice(s, title, description, options);
};
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const solo = (s: GameState) =>
  !s.companions.some(
    (p) => p.status === "active" && p.location === s.player.location,
  );
const cardAt = (p: Investigator, id?: string) =>
  p.assets.find((a) => a.id === id);
const find = (s: GameState, id?: string) =>
  active(s)
    .flatMap((p) => p.assets)
    .find((a) => a.id === id);
const contrabandTargets = (s: GameState) =>
  active(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) =>
      p.assets
        .filter(
          (a) =>
            a.uses > 0 && ["ammo", "supplies"].includes(usesKind(a.code) || ""),
        )
        .map((a) => ({ p, a })),
    );
const ritualTargets = (s: GameState) => s.player.assets.filter((a) => a.doom);
export const canResignAnywhere = (s: GameState) =>
  [
    actCode(s),
    agendaCode(s),
    ...s.locations.filter((l) => l.active && l.revealed).map((l) => l.code),
    ...s.enemies.map((en) => en.code),
  ].some((c) => card(c)?.text?.includes("<b>Resign"));
export function dunwichPlayBlocked(s: GameState, code: string) {
  if (code === M.wolf && s.player.assets.some((a) => a.code === code))
    return "Limit 1 Lone Wolf per investigator.";
  if (code === M.exit && !canResignAnywhere(s))
    return "There is no scenario card in play with a Resign ability.";
  if (code === M.contraband && !contrabandTargets(s).length)
    return "No asset here has ammo or supplies.";
  if (code === M.ritual && !ritualTargets(s).length)
    return "No card you control has doom.";
  return null;
}
export function dunwichEvent(s: GameState, code: string, id: string, r: Rules) {
  const title = card(code).name;
  if (code === M.contraband)
    offer(
      s,
      r,
      title,
      "Double the ammo or supplies on an asset here.",
      contrabandTargets(s).map(({ p, a }) =>
        option(
          a.id,
          `${card(p.code).name} · ${card(a.code).name} · ${a.uses} to ${a.uses * 2} ${usesKind(a.code)}`,
          drmEffect("double", { id: a.id }),
        ),
      ),
    );
  else if (code === M.ritual)
    offer(
      s,
      r,
      title,
      "Remove all doom from a card you control.",
      ritualTargets(s).map((a) =>
        option(
          a.id,
          `${card(a.code).name} · ${a.doom} doom`,
          drmEffect("ritual", { id: a.id }),
        ),
      ),
    );
  else if (code === M.ace) {
    s.player.actions += 3;
    r.log(s, "Ace in the Hole grants 3 more actions this turn.", "good");
  } else if (code === M.delve) {
    const players = r.survivors(s);
    const leader = players.findIndex((p) => p.code === s.leadInvestigator);
    if (leader > 0) players.push(...players.splice(0, leader));
    r.front(
      s,
      ...players.map((p) => effect("encounter", { actor: p.code })),
      drmEffect("victory", { actor: "scenario", id, code }),
    );
  }
}
export const DRM_FAST = ["alyssa", "joey"];
export function dunwichControls(s: GameState) {
  return s.player.assets.flatMap((a) =>
    a.code === M.alyssa && !a.exhausted
      ? [
          {
            kind: "alyssa",
            target: a.id,
            label: "Alyssa Graham · look at the top of a deck",
          },
        ]
      : a.code === M.joey
        ? [
            {
              kind: "joey",
              target: a.id,
              label: "Joey Vigil · spend 1 resource to play an Item",
            },
          ]
        : [],
  );
}
const joeyItems = (s: GameState, r: Rules) =>
  s.player.hand.filter(
    (c) =>
      card(c.code).type_code === "asset" &&
      hasTrait(c.code, "Item") &&
      r.playCost(c.code, s) < s.player.resources &&
      !r.itemBlocked(s, c.id),
  );
export function dunwichAbilityBlocked(
  s: GameState,
  kind: string,
  id: string | undefined,
  r: Rules,
) {
  const a = cardAt(s.player, id);
  if (!a || a.code !== (kind === "joey" ? M.joey : M.alyssa))
    return "Choose the Ally with this ability.";
  if (r.necronomicon(s.player) || allyBlanked(s.player, a.code))
    return "Ally abilities are unavailable.";
  if (kind === "joey")
    return joeyItems(s, r).length
      ? null
      : "You must be able to pay 1 resource and play an Item from hand.";
  return a.exhausted
    ? "Alyssa Graham is exhausted."
    : !s.encounterDeck.length &&
        !s.encounterDiscard.length &&
        !active(s).some((p) => p.deck.length)
      ? "All decks are empty."
      : null;
}
export function wolfAvailable(s: GameState) {
  return solo(s) && s.player.assets.some((a) => a.code === M.wolf);
}
export function jewelEffects(s: GameState, r: Rules) {
  return active(s)
    .filter(
      (p) =>
        p.location === s.player.location &&
        !r.necronomicon(p) &&
        r.mayParticipate(s, p.code),
    )
    .flatMap((p) =>
      p.assets
        .filter((a) => a.code === M.jewel && !a.exhausted)
        .map((a) => drmEffect("jewel", { actor: p.code, id: a.id })),
    );
}
export function triggerBind(
  s: GameState,
  en: Enemy,
  r: Rules,
  ignore: string[] = [],
) {
  if (!en.exhausted) return false;
  for (const p of active(s)) {
    const a = p.assets.find(
      (a) =>
        a.code === M.bind && a.attachedTo === en.id && !ignore.includes(a.id),
    );
    if (!a || r.necronomicon(p) || !r.mayParticipate(s, p.code)) continue;
    r.front(
      s,
      drmEffect("bind", {
        actor: p.code,
        id: a.id,
        target: en.id,
        data: { ignore },
      }),
    );
    return true;
  }
  return false;
}
/** Suspend the previous effect queue until the granted action has completely
 * resolved. The stack also handles a second copy committed on that action. */
export function finishQuick(s: GameState) {
  const frame = s.quick?.pop();
  if (!frame) return;
  if (!s.quick?.length) delete s.quick;
  const p = active(s).find((q) => q.code === frame.actor);
  if (p) {
    p.actions = frame.actions + Math.max(0, p.actions - (frame.used ? 0 : 1));
    p.actionsTaken = frame.taken;
    p.turnStarted = frame.started;
    p.turnEnded = frame.ended;
    p.flags.spent = frame.spent;
  }
  s.phase = frame.phase;
  s.turnInvestigator = frame.turn;
  s.queue = frame.queue;
  s.resolutionDepth = frame.depth;
}
type PlayPhase = Exclude<GameState["phase"], "roundEnd">;
const phaseStarts: Record<PlayPhase, string> = {
  mythos: "startMythos",
  investigation: "investigation",
  enemy: "enemyPhase",
  upkeep: "upkeep",
};
const phaseEnds: Record<PlayPhase, string> = {
  mythos: "investigation",
  investigation: "enemyPhase",
  enemy: "upkeep",
  upkeep: "roundEnd",
};
/** Separate the window after one phase from the window before the next.
 * Declining the repeat must still allow a skip at the following boundary. */
export function watchBoundary(
  s: GameState,
  e: Effect,
  r: Rules,
  phase: PlayPhase,
  repeat = false,
) {
  if (repeat ? e.data?.watchPrevious || s.phase !== phase : e.data?.watchNext)
    return false;
  const choices = active(s)
    .filter((p) => r.mayParticipate(s, p.code) && !r.necronomicon(p))
    .flatMap((p) =>
      p.assets
        .filter((a) => a.code === M.watch)
        .map((a) =>
          option(
            a.id,
            `${card(p.code).name} · ${repeat ? "repeat" : "skip"} ${phase}`,
            drmEffect("watch", {
              actor: "scenario",
              target: p.code,
              id: a.id,
              title: phase,
              data: { repeat },
            }),
          ),
        ),
    );
  if (!choices.length) return false;
  r.choice(
    s,
    card(M.watch).name,
    `Remove the watch from the game to ${repeat ? "repeat" : "skip"} the ${phase} phase?`,
    [
      ...choices,
      option("skip", "Keep the watch", {
        ...e,
        data: { ...e.data, [repeat ? "watchPrevious" : "watchNext"]: true },
      }),
    ],
  );
  return true;
}
export function resolveDunwichRM(s: GameState, e: Effect, r: Rules) {
  const p = s.player,
    a = cardAt(p, e.id);
  switch (e.source) {
    case "quick":
      r.choice(
        s,
        card(M.quick).name,
        `${card(p.code).name} may take one action immediately.`,
        [
          option(
            "take",
            "Take an action",
            drmEffect("quickStart", { actor: p.code }),
          ),
          skip,
        ],
      );
      break;
    case "quickStart":
      (s.quick ??= []).push({
        actor: p.code,
        turn: s.turnInvestigator,
        phase: s.phase,
        queue: s.queue.splice(0),
        depth: s.resolutionDepth || 0,
        actions: p.actions,
        taken: p.actionsTaken,
        started: p.turnStarted,
        ended: p.turnEnded,
        spent: Number(p.flags.spent || 0),
        used: false,
      });
      s.resolutionDepth = 0;
      s.phase = "investigation";
      s.turnInvestigator = p.code;
      p.turnStarted = true;
      p.turnEnded = false;
      p.actions = 1;
      r.log(
        s,
        `Quick Thinking grants ${card(p.code).name} an immediate action.`,
        "good",
      );
      break;
    case "watch": {
      const owner = active(s).find((q) => q.code === e.target),
        watch = owner && cardAt(owner, e.id);
      if (!watch || !owner || watch.code !== M.watch) break;
      owner.assets = owner.assets.filter((a) => a.id !== watch.id);
      const phase = e.title as PlayPhase;
      const repeat = e.data?.repeat;
      if (repeat) {
        for (const q of active(s)) {
          for (const key of Object.keys(q.flags))
            if (key.endsWith("_" + phase)) delete q.flags[key];
          if (phase === "investigation") {
            q.actions = 3;
            q.actionsTaken = 0;
            q.turnStarted = false;
            q.turnEnded = false;
            for (const key of [
              "extraEvade",
              "extraEvent",
              "fanAction",
              "spent",
              "daisyTome",
              "leo",
            ])
              delete q.flags[key];
          }
        }
      }
      r.log(
        s,
        `The Gold Pocket Watch leaves the game. ${repeat ? "Repeat" : "Skip"} the ${phase} phase.`,
        "story",
      );
      const next = repeat ? phaseStarts[phase] : phaseEnds[phase];
      r.front(
        s,
        effect(next, {
          actor: "scenario",
          data: { watchPrevious: true, wizardsResolved: true },
        }),
      );
      break;
    }
    case "double": {
      const asset = find(s, e.id);
      if (asset) asset.uses *= 2;
      break;
    }
    case "ritual":
      if (a) delete a.doom;
      break;
    case "victory":
      if (s.limbo?.some((c) => c.id === e.id)) {
        s.limbo = s.limbo.filter((c) => c.id !== e.id);
        s.victory.push(M.delve);
        r.log(s, "Delve Too Deep enters the victory display.", "good");
      }
      break;
    case "typewriter": {
      if (!a || !s.enemies.some((en) => en.id === e.target)) break;
      if (e.amount === undefined && p.actions > 0) {
        r.choice(
          s,
          card(a.code).name,
          "Spend additional actions on this shot?",
          Array.from({ length: p.actions + 1 }, (_, n) =>
            option(
              String(n),
              `${n ? n + " additional" : "No additional"} actions · +${2 * (n + 1)} combat`,
              { ...e, amount: n },
            ),
          ),
        );
      } else {
        const n = Math.min(e.amount || 0, p.actions);
        if (n) {
          r.spendActions(s, n);
          p.flags["typewriter_" + a.id] = 2 * n;
        }
        r.front(
          s,
          effect("perform", {
            title: "fight",
            target: e.target,
            source: e.id,
            data: { typewriterPaid: true },
          }),
        );
      }
      break;
    }
    case "wolf":
      if (wolfAvailable(s) && !r.necronomicon(p))
        r.choice(s, card(M.wolf).name, "You are alone at your location.", [
          option(
            "gain",
            "Gain 1 resource",
            effect("gain", { amount: 1, code: M.wolf }),
          ),
          skip,
        ]);
      break;
    case "jewel": {
      if (a && !a.exhausted)
        r.choice(
          s,
          card(a.code).name,
          "A symbol was revealed here. Exhaust the Jewel?",
          [
            option(
              "draw",
              "Draw 1 card",
              effect("exhaust", { id: a.id }),
              effect("draw"),
            ),
            option(
              "gain",
              "Gain 2 resources",
              effect("exhaust", { id: a.id }),
              effect("gain", { amount: 2, code: a.code }),
            ),
            skip,
          ],
        );
      break;
    }
    case "joey":
      if (!a) break;
      r.choice(
        s,
        card(a.code).name,
        "Spend 1 resource to play an Item at its normal cost.",
        [
          ...joeyItems(s, r).map((c) =>
            option(
              c.id,
              `${card(c.code).name} · ${r.playCost(c.code, s) + 1} resources total`,
              drmEffect("item", { id: c.id }),
            ),
          ),
          skip,
        ],
      );
      break;
    case "item": {
      const item = joeyItems(s, r).find((c) => c.id === e.id);
      if (!item) break;
      r.spend(s, 1);
      r.payCost(s, item.code);
      r.front(s, effect("perform", { title: "play", target: item.id }));
      break;
    }
    case "alyssa": {
      if (!a || a.exhausted) break;
      const decks = active(s)
        .filter((q) => q.deck.length)
        .map((q) =>
          option(
            q.code,
            card(q.code).name,
            drmEffect("look", { id: a.id, target: q.code }),
          ),
        );
      if (s.encounterDeck.length || s.encounterDiscard.length)
        decks.unshift(
          option(
            "encounter",
            "Encounter deck",
            drmEffect("look", { id: a.id }),
          ),
        );
      r.choice(
        s,
        card(a.code).name,
        "Exhaust Alyssa and choose a deck to inspect.",
        [...decks, skip],
      );
      break;
    }
    case "look": {
      if (!a || a.exhausted) break;
      if (!e.target) r.resetEncounter(s);
      const code = e.target
        ? active(s).find((q) => q.code === e.target)?.deck[0]?.code
        : s.encounterDeck[0];
      if (!code) break;
      a.exhausted = true;
      s.flags.game_lastDeckLook = s.nextId++;
      r.choice(
        s,
        card(M.alyssa).name,
        `${card(code).name} is on top. Leave it there or place 1 doom on Alyssa to move it to the bottom.`,
        [
          option("keep", "Leave it on top"),
          option(
            "bottom",
            "Add 1 doom and put it on the bottom",
            drmEffect("bottom", { id: a.id, code, target: e.target }),
          ),
        ],
      );
      break;
    }
    case "bottom": {
      if (!a || !r.placeDoom(s, a)) break;
      if (e.target) {
        const q = active(s).find((q) => q.code === e.target);
        if (q && q.deck[0]?.code === e.code) q.deck.push(q.deck.shift()!);
      } else if (s.encounterDeck[0] === e.code)
        s.encounterDeck.push(s.encounterDeck.shift()!);
      break;
    }
    case "attach": {
      const enemy = s.enemies.find((en) => en.id === e.target);
      if (
        !enemy ||
        hasTrait(enemy.code, "Elite") ||
        !s.limbo?.some((c) => c.id === e.id)
      )
        break;
      s.limbo = s.limbo.filter((c) => c.id !== e.id);
      p.assets.push({
        id: e.id!,
        code: M.bind,
        attachedTo: enemy.id,
        damage: 0,
        horror: 0,
        uses: 0,
        exhausted: false,
      });
      r.heirloom(s, M.bind, p);
      r.log(s, `Bind Monster attaches to ${card(enemy.code).name}.`, "good");
      break;
    }
    case "bind": {
      const enemy = s.enemies.find((en) => en.id === e.target);
      if (!enemy?.exhausted) break;
      const next = drmEffect("ready", {
        actor: "scenario",
        target: e.target,
        data: { ignore: [...((e.data?.ignore as string[]) || []), e.id] },
      });
      if (!a) {
        r.front(s, next);
        break;
      }
      r.choice(
        s,
        card(M.bind).name,
        `${card(enemy.code).name} would ready. Test willpower (3) to keep it exhausted?`,
        [
          option(
            "test",
            "Test willpower (3)",
            drmEffect("bindTest", { target: e.target, id: a.id }),
          ),
          option("skip", "Allow it to ready", next),
        ],
      );
      break;
    }
    case "bindTest":
      r.testStart(
        s,
        "bindMonster",
        "willpower",
        3,
        card(M.bind).name,
        e.target,
        e.id,
      );
      break;
    case "ready": {
      if (e.id) r.discardAsset(s, e.id);
      const enemy = s.enemies.find((en) => en.id === e.target);
      if (
        enemy &&
        !triggerBind(s, enemy, r, e.data?.ignore as string[] | undefined)
      )
        enemy.exhausted = false;
      break;
    }
  }
}
