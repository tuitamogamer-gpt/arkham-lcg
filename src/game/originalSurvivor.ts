import { card } from "./data";
import { hasTrait } from "./cards";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  PlayerWindow,
  Test,
} from "./types";

export const SURVIVOR = {
  wendy: "01005",
  amulet: "01014",
  abandoned: "01015",
  coat: "01072",
  scavenging: "01073",
  bat: "01074",
  rabbit: "01075",
  cat: "01076",
  dig: "01077",
  distraction: "01078",
  found: "01079",
  lucky: "01080",
  instinct: "01081",
  aquinnah: "01082",
  close: "01083",
  lucky2: "01084",
  survive: "01085",
  eucatastrophe: "01692",
};
const W = SURVIVOR;
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const survivorEffect = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => effect("survivor", { source, ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const skip = option("skip", "Decline");
type Rules = {
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(s: GameState, text: string, tone?: "good" | "bad"): void;
  discardable(s: GameState): Instance[];
  spend(s: GameState, amount: number): void;
  necronomicon(p: Investigator): boolean;
  cannotCancel(p: Investigator, token: string): boolean;
  reducesToZero(s: GameState, t: Test, token: string): boolean;
  windowCost(s: GameState, p: Investigator, code: string, base: number): number;
  takeSealedToken(s: GameState): string | undefined;
  random(s: GameState): number;
  shuffle(s: GameState, deck: string[]): string[];
  revealAgain(s: GameState, token: string, t: Test): boolean;
  testTokenModifier(
    s: GameState,
    token: string,
    p: Investigator,
    t: Test,
  ): number;
  printedInvestigator(s: GameState, p?: Investigator): string | undefined;
  pendingFailure(s: GameState): { actor: string; t: Test } | undefined;
  playableEvents(p: Investigator): Instance[];
  canPayWindow(
    s: GameState,
    p: Investigator,
    code: string,
    base: number,
  ): boolean;
  moveDestinations(s: GameState): string[];
  engaged(s: GameState): Enemy[];
  immune(code: string): boolean;
};
export const luckyCard = (code: string) =>
  code === W.lucky || code === W.lucky2;
export const discardItems = (p: Investigator) =>
  p.discard.filter((c) => hasTrait(c.code, "Item"));
export const closeTarget = (en: Enemy) =>
  !en.owner && !card(en.code).subtype_code && !hasTrait(en.code, "Elite");
export function wendySign(
  s: GameState,
  p: Investigator,
  r: Pick<Rules, "printedInvestigator">,
) {
  return (
    r.printedInvestigator(s, p) === W.wendy &&
    p.assets.some((a) => a.code === W.amulet)
  );
}

/** Store the remaining bag, not a future random draw. A player who keeps
 * a symbol should still be able to cancel a later token in the chain. */
function luckyDice(s: GameState, r: Rules) {
  return s.player.resources >= 2 && !r.necronomicon(s.player)
    ? s.player.assets.find((a) => a.code === "02230")
    : undefined;
}
function wendyCanDiscard(s: GameState, r: Rules) {
  return r.printedInvestigator(s) === W.wendy && r.discardable(s).length > 0;
}
function eucatastrophe(s: GameState, r: Rules) {
  const c = r.playableEvents(s.player).find((c) => c.code === W.eucatastrophe);
  return c && r.canPayWindow(s, s.player, c.code, 2) ? c : undefined;
}
/** Contingency and Sacrificial Doll have already suspended the test. Reuse
 * its pending token choice without starting another test or spending Wendy's
 * reaction a second time. Only the performing investigator may play it. */
export function eucatastropheRedraw(
  s: GameState,
  r: Rules,
  pool: string[],
  kept: string[] = [],
) {
  if (!eucatastrophe(s, r)) return;
  return survivorEffect("token", {
    actor: s.player.code,
    code: W.eucatastrophe,
    data: { pool, kept, spent: true },
  });
}
/** Wendy, Lucky Dice and Eucatastrophe react to individual tokens. Use the
 * same pending draw so a replaced symbol never starts a second chain. */
export function startWendy(s: GameState, t: Test, r: Rules, mirror = false) {
  if (!wendyCanDiscard(s, r) && !luckyDice(s, r) && !eucatastrophe(s, r))
    return false;
  const pool = [...s.bag];
  for (const revealed of t.drawn || []) {
    const index = pool.indexOf(revealed);
    if (index >= 0) pool.splice(index, 1);
  }
  const kept = t.kept ? [...t.kept] : [];
  if (!t.kept) {
    const sealed = r.takeSealedToken(s);
    if (sealed) kept.push(sealed);
  }
  t.tokens = [];
  t.modifier = 0;
  if (!mirror) {
    t.pending = true;
    s.test = null;
    r.front(
      s,
      effect("resumeTest", { data: { test: t, afterToken: !t.kept } }),
    );
  }
  r.front(
    s,
    survivorEffect("token", {
      actor: s.player.code,
      code: W.wendy,
      data: { pool, kept, mirror },
    }),
  );
  return true;
}

export function wendyAbility(s: GameState, e: Effect, r: Rules) {
  if (
    e.data?.wendyToken !== undefined ||
    (!wendyCanDiscard(s, r) && !luckyDice(s, r))
  )
    return false;
  const pool = [...s.bag];
  const sealed = r.takeSealedToken(s);
  r.front(
    s,
    survivorEffect("token", {
      code: W.wendy,
      data: { pool, kept: sealed ? [sealed] : [], ability: e },
    }),
  );
  return true;
}

function wendyToken(s: GameState, e: Effect, r: Rules) {
  const data = e.data!;
  const ability = data.ability as Effect | undefined;
  const mirror = data.mirror;
  const t = (
    mirror
      ? (
          s.queue.find((q) => q.kind === "resumeWindow")?.data?.window as
            PlayerWindow | undefined
        )?.test
      : s.queue.find((q) => q.kind === "resumeTest")?.data?.test
  ) as Test | undefined;
  if (!ability && !t) return;
  const pool = data.pool as string[];
  const kept = data.kept as string[];
  if (data.cancel) {
    pool.push(data.cancel as string);
    r.log(
      s,
      `Wendy Adams cancels ${String(data.cancel).replaceAll("_", " ")} and returns it to the bag.`,
    );
  }
  const take = () =>
    pool.length
      ? pool.splice(Math.floor(r.random(s) * pool.length), 1)[0]
      : undefined;
  let token =
    (data.keep as string | undefined) ||
    (data.cancel || data.chain || data.dice ? take() : kept.shift() || take());
  if (!token) return;
  if (data.replaced && t) {
    const original = String(data.replaced);
    // Prescient and Nihilism still see the canceled reveal. Only the
    // replacement contributes a modifier, scenario effect or chained draw.
    (t.drawn ||= []).push(original);
    r.log(
      s,
      `Eucatastrophe cancels ${original.replaceAll("_", " ")} and resolves the elder sign instead.`,
      "good",
    );
  }
  if (!ability && token === "elder_sign" && s.player.threats.includes("01009"))
    token = "auto_fail";
  if (data.dice && token === "auto_fail") {
    // Removed from the game, not discarded or exiled from the campaign deck.
    s.player.assets = s.player.assets.filter((a) => a.id !== data.dice);
    r.log(
      s,
      "Lucky Dice revealed the automatic failure and leaves the game.",
      "bad",
    );
  }
  const dice =
    token !== "auto_fail" && pool.length ? luckyDice(s, r) : undefined;
  const wendy = !data.spent && wendyCanDiscard(s, r);
  const event = !data.keep && !ability && t ? eucatastrophe(s, r) : undefined;
  const replace = event && r.reducesToZero(s, t!, token) ? event : undefined;
  if (
    !data.keep &&
    (wendy || dice || replace) &&
    !r.cannotCancel(s.player, token)
  ) {
    const follow = { pool, kept, mirror, ability };
    const shown = token.replaceAll("_", " ");
    r.choice(
      s,
      wendy ? "Wendy Adams" : dice ? "Lucky Dice" : "Eucatastrophe",
      `Revealed ${shown}. ${replace ? "This would reduce your skill to 0. Eucatastrophe can turn it into your elder sign." : dice ? "Spend 2 resources to ignore it and reveal another token. Drawing the automatic failure removes Lucky Dice." : "Discard a card to cancel it and reveal a new token?"}`,
      [
        option(
          "keep",
          `Keep ${shown}`,
          survivorEffect("token", {
            code: W.wendy,
            data: { ...follow, keep: token, spent: data.spent },
          }),
        ),
        ...(replace
          ? [
              option(
                "play",
                `Eucatastrophe · pay ${r.windowCost(s, s.player, replace.code, 2)} to resolve the elder sign`,
                effect("payEvent", {
                  actor: s.player.code,
                  id: replace.id,
                  amount: 2,
                }),
                effect("finishLimbo", {
                  actor: s.player.code,
                  data: { ids: [replace.id] },
                }),
                survivorEffect("token", {
                  code: W.eucatastrophe,
                  data: {
                    ...follow,
                    spent: data.spent,
                    keep: "elder_sign",
                    replaced: token,
                  },
                }),
              ),
            ]
          : []),
        ...(dice
          ? [
              option(
                "dice",
                "Lucky Dice · spend 2 resources and reveal again",
                survivorEffect("roll", {
                  id: dice.id,
                  data: { ...follow, spent: data.spent, dice: dice.id },
                }),
              ),
            ]
          : []),
        ...(wendy ? r.discardable(s) : []).map((c) =>
          option(
            c.id,
            `Discard ${card(c.code).name} · redraw`,
            effect("discard", { id: c.id }),
            survivorEffect("token", {
              code: W.wendy,
              data: { ...follow, spent: true, cancel: token },
            }),
          ),
        ),
      ],
    );
    return;
  }
  if (ability) {
    r.front(s, { ...ability, data: { ...ability.data, wendyToken: token } });
    return;
  }
  t!.tokens.push(token);
  if (token !== t!.defiance && token !== "auto_fail")
    t!.modifier += r.testTokenModifier(s, token, s.player, t!);
  const chain = pool.length > 0 && r.revealAgain(s, token, t!);
  if (t!.tokens.length < 20 && (chain || kept.length)) {
    r.front(
      s,
      survivorEffect("token", {
        code: W.wendy,
        data: { pool, kept, mirror, spent: data.spent, chain },
      }),
    );
  } else if (mirror) {
    r.log(
      s,
      `Scrying Mirror reveals ${t!.tokens.join(", ").replaceAll("_", " ")} before cards are committed.`,
    );
  }
}

export function offerAquinnah(s: GameState, e: Effect, enemy: Enemy, r: Rules) {
  if (e.data?.aquinnahAsked || e.data?.redirect || r.immune(enemy.code))
    return false;
  const ally = s.player.assets.find(
    (a) =>
      (a.code === W.aquinnah || a.code === "02308") &&
      !a.exhausted &&
      a.horror < (card(a.code).sanity || 0),
  );
  if (
    !ally ||
    (!card(enemy.code).enemy_damage &&
      (enemy.blanked || enemy.code !== "01177" || s.player.hand.length))
  )
    return false;
  const others = s.enemies.filter(
    (x) =>
      (ally.code === "02308" || x.id !== enemy.id) &&
      x.location === s.player.location &&
      !r.immune(x.code),
  );
  if (!others.length) return false;
  const repeat = (target?: string) => ({
    ...e,
    data: { ...e.data, aquinnahAsked: true, aquinnahTarget: target },
  });
  r.choice(
    s,
    "Aquinnah",
    "Exhaust Aquinnah and deal 1 horror to her to redirect the attack’s damage to " +
      (ally.code === "02308" ? "any enemy here." : "another enemy.") +
      " You still take its horror.",
    [
      ...others.map((x) =>
        option(
          x.id,
          `Deal damage to ${card(x.code).name}`,
          effect("exhaust", { id: ally.id }),
          effect("applyDamage", {
            code: ally.code,
            data: { allocations: { [ally.id]: { damage: 0, horror: 1 } } },
          }),
          repeat(x.id),
        ),
      ),
      option("skip", "Decline", repeat()),
    ],
  );
  return true;
}
export function resolveSurvivor(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  switch (e.source) {
    case "roll":
      r.spend(s, 2);
      r.front(s, survivorEffect("token", { data: e.data }));
      break;
    case "token":
      return wendyToken(s, e, r);
    case "scavenging": {
      const a = p.assets.find((a) => a.id === e.id && !a.exhausted);
      const items = discardItems(p);
      if (!a || !items.length) return;
      r.choice(
        s,
        "Scavenging",
        "Exhaust Scavenging to return an Item from your discard pile to your hand.",
        [
          ...items.map((c) =>
            option(
              c.id,
              card(c.code).name,
              effect("exhaust", { id: a.id }),
              effect("recover", { id: c.id }),
            ),
          ),
          skip,
        ],
      );
      break;
    }
    case "instinct": {
      const upgraded = e.code === "02235";
      const other = r
        .engaged(s)
        .filter(
          (en) =>
            en.id !== e.target && en.code !== "02323" && !r.immune(en.code),
        );
      const engaged = upgraded
        ? other.length > 0
        : r.engaged(s).some((en) => en.engaged);
      const release = upgraded
        ? other.map((en) => effect("evadeEnemy", { id: en.id }))
        : [effect("disengage")];
      const verb = upgraded ? "Evade" : "Disengage";
      const destinations = r.moveDestinations(s);
      const afterRelease = r.moveDestinations({
        ...s,
        enemies: s.enemies.filter((en) => !other.includes(en)),
      });
      if (!destinations.length && !engaged) return;
      const move = (target: string) => effect("move", { target });
      r.choice(
        s,
        "Survival Instinct",
        upgraded
          ? "You may evade every other enemy engaged with you and may move to a connecting location."
          : "You may disengage from your other enemies and may move to a connecting location.",
        [
          ...(engaged
            ? afterRelease.map((at) =>
                option(
                  "leave:" + at,
                  `${verb} and move to ${card(at).name}`,
                  ...release,
                  move(at),
                ),
              )
            : []),
          ...destinations.map((at) =>
            option(
              at,
              `Move to ${card(at).name}${engaged ? " with your enemies" : ""}`,
              move(at),
            ),
          ),
          ...(engaged
            ? [
                option(
                  "release",
                  verb + " and stay here",
                  ...release,
                  effect("engagement"),
                ),
              ]
            : []),
          option("stay", "Stay here"),
        ],
      );
      break;
    }
    case "lucky": {
      if (r.pendingFailure(s)?.actor !== p.code) return;
      const cards = r
        .playableEvents(p)
        .filter((c) => luckyCard(c.code) && r.canPayWindow(s, p, c.code, 1));
      if (!cards.length) return;
      r.choice(
        s,
        "Lucky!",
        "Spend 1 resource to get +2 skill value for this test?",
        [
          ...cards.map((c) =>
            option(
              cards.length === 1 ? "play" : c.id,
              `+2 skill${c.code === W.lucky2 ? " and draw 1 card" : ""}${p.discard.includes(c) ? " · from discard" : ""}`,
              effect("payEvent", { id: c.id, amount: 1 }),
              effect("luckyBoost", { amount: 2 }),
              ...(c.code === W.lucky2 ? [effect("draw")] : []),
              effect("finishLimbo", { data: { ids: [c.id] } }),
              survivorEffect("lucky", { code: c.code }),
            ),
          ),
          skip,
        ],
      );
      break;
    }
    case "close": {
      const en = s.enemies.find((en) => en.id === e.id);
      const cardInPlay = r.playableEvents(p).find((c) => c.code === W.close);
      if (
        !en ||
        !closeTarget(en) ||
        !cardInPlay ||
        !r.canPayWindow(s, p, W.close, 2)
      )
        return;
      r.choice(
        s,
        "Close Call",
        `Spend 2 resources to shuffle ${card(en.code).name} into the encounter deck?`,
        [
          option(
            "play",
            "Shuffle into the encounter deck",
            effect("payEvent", { id: cardInPlay.id, amount: 2 }),
            survivorEffect("shuffle", { id: en.id, code: W.close }),
            effect("finishLimbo", { data: { ids: [cardInPlay.id] } }),
          ),
          skip,
        ],
      );
      break;
    }
    case "shuffle": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (!en) return;
      s.enemies = s.enemies.filter((x) => x !== en);
      s.encounterDeck.push(en.code);
      r.shuffle(s, s.encounterDeck);
      r.log(
        s,
        `Close Call shuffles ${card(en.code).name} into the encounter deck.`,
        "good",
      );
      break;
    }
  }
}
