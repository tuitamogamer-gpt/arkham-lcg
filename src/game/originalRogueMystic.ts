import { card } from "./data";
import { hasTrait, usesKind } from "./cards";
import type {
  Asset,
  Choice,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Test,
} from "./types";

/** Original Core cards that need their own choices, costs or timing.
 * All choices carry serializable effects so a save can resume mid-ability. */
export const RM = {
  skids: "01003",
  agnes: "01004",
  lam: "01010",
  debts: "01011",
  heirloom: "01012",
  memory: "01013",
  burglary: "01045",
  pockets: "01046",
  leo: "01048",
  elusive: "01050",
  backstab: "01051",
  sneak: "01052",
  opportunist: "01053",
  leo1: "01054",
  burglar: "01055",
  gamble: "01056",
  streak: "01057",
  knowledge: "01058",
  shrivelling: "01060",
  scry: "01061",
  initiate: "01063",
  flame: "01064",
  ward: "01065",
  light: "01066",
  fearless: "01067",
  wipe: "01068",
  light2: "01069",
  shadows: "01070",
  statue: "01071",
};
export const originalLight = (source?: string) =>
  source === RM.light || source === RM.light2;
export const originalLeo = (code: string) =>
  code === RM.leo || code === RM.leo1;
const activated: Record<string, string> = {
  catBurglar: RM.burglar,
  forbiddenKnowledge: RM.knowledge,
  scrying: RM.scry,
  bookShadows: RM.shadows,
};
export const RM_FAST = ["skids", "debts", "forbiddenKnowledge"];
export const RM_ACTIONS = ["skids", "debts", ...Object.keys(activated)];
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const rmEffect = (source: string, extra: Partial<Effect> = {}): Effect =>
  effect("rogueMystic", { source, ...extra });
const skip: Choice = { id: "skip", label: "Decline", effects: [] };
type Rules = {
  insightPlays(
    s: GameState,
    p: Investigator,
    code: string,
  ): { id: string; label: string; pay: Effect[]; finish: Effect }[];
  playableEvents(p: Investigator): { id: string; code: string }[];
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(s: GameState, text: string, tone?: "good" | "bad" | "neutral"): void;
  party(s: GameState): Investigator[];
  printedInvestigator(s: GameState, p?: Investigator): string;
  mayParticipate(s: GameState, actor: string): boolean;
  canPayWindow(
    s: GameState,
    p: Investigator,
    code: string,
    cost: number,
  ): boolean;
  ownTurn(s: GameState): boolean;
  immune(code: string): boolean;
  movementBlocked(
    s: GameState,
    target: string,
    reserved?: number,
  ): string | null;
  availableConnections(s: GameState): string[];
  useSupply(s: GameState, a: Asset): void;
  spend(s: GameState, n: number): void;
  testTokenModifier(
    s: GameState,
    token: string,
    p: Investigator,
    t?: Test,
  ): number;
};
function adjacentDebts(s: GameState) {
  return [s.player, ...s.companions].filter(
    (p) =>
      p.status === "active" &&
      p.location === s.player.location &&
      p.threats.includes(RM.debts),
  );
}
export function rogueMysticControls(s: GameState) {
  const controls: { kind: string; label: string; target?: string }[] = [];
  if (s.player.code === RM.skids)
    controls.push({
      kind: "skids",
      label: "Skids · buy 1 action for 2 resources · Fast",
    });
  for (const p of adjacentDebts(s))
    controls.push({
      kind: "debts",
      target: p.code,
      label: `Hospital Debts · ${card(p.code).name} · pay 1 resource (${p.flags.game_hospitalPaid || 0}/6) · Fast`,
    });
  const desc: Record<string, string> = {
    catBurglar: "disengage and move · 1 action",
    forbiddenKnowledge: "take 1 horror, gain 1 resource · Fast",
    scrying: "order the top 3 cards of a deck · 1 action",
    bookShadows: "add 1 charge to a Spell · 1 action",
  };
  for (const a of s.player.assets) {
    const kind = Object.keys(activated).find((k) => activated[k] === a.code);
    if (kind)
      controls.push({
        kind,
        target: a.id,
        label: `${card(a.code).name} · ${desc[kind]}`,
      });
  }
  return controls;
}
const spells = (s: GameState) =>
  s.player.assets.filter(
    (a) => hasTrait(a.code, "Spell") && usesKind(a.code) === "charges",
  );
const catDestinations = (s: GameState, r: Rules, reserved: number) =>
  r
    .availableConnections(s)
    .filter((code) => !r.movementBlocked(s, code, reserved));
const elusiveDestinations = (s: GameState, r: Rules) =>
  s.locations
    .filter(
      (l) =>
        l.active &&
        l.revealed &&
        l.code !== s.player.location &&
        !s.enemies.some((en) => en.location === l.code) &&
        !r.movementBlocked(s, l.code),
    )
    .map((l) => l.code);
const targets = (s: GameState, r: Rules) =>
  s.enemies.filter(
    (en) => en.location === s.player.location && !r.immune(en.code),
  );
const exhaustedEnemies = (s: GameState, r: Rules) =>
  targets(s, r).filter((en) => en.exhausted);
function decks(s: GameState, r: Rules) {
  return [
    ...(s.encounterDeck.length
      ? [{ id: "encounter", label: "Encounter deck" }]
      : []),
    ...r
      .party(s)
      .filter((p) => p.status === "active" && p.deck.length)
      .map((p) => ({ id: p.code, label: `${card(p.code).name}’s deck` })),
  ];
}
export function rogueMysticBlocked(
  s: GameState,
  r: Rules,
  kind: string,
  target?: string,
): string | null {
  const p = s.player;
  if (kind === "skids") {
    if (r.printedInvestigator(s) !== RM.skids || (s.window && !r.ownTurn(s)))
      return "Use Skids’s ability only during your own turn.";
    if (p.flags.skids) return "Skids has already bought an action this turn.";
    if (p.resources < 2) return "You need 2 resources.";
  }
  if (kind === "debts") {
    if (!adjacentDebts(s).some((who) => who.code === target))
      return "Hospital Debts must be at your location.";
    if (Number(p.flags.hospitalPayments || 0) >= 2)
      return "You have paid Hospital Debts twice this round.";
    if (!p.resources) return "You need 1 resource.";
  }
  if (kind === RM.elusive && !elusiveDestinations(s, r).length)
    return "Choose a different revealed location with no enemies.";
  if (kind === RM.sneak && !exhaustedEnemies(s, r).length)
    return "You need an exhausted enemy here.";
  if (!activated[kind]) return null;
  const a = p.assets.find((x) => x.id === target && x.code === activated[kind]);
  if (!a) return "Choose the asset you control.";
  if (a.exhausted) return `${card(a.code).name} is exhausted.`;
  if (kind === "catBurglar" && !catDestinations(s, r, 1).length)
    return "No available connecting location.";
  if (kind === "scrying" && (!a.uses || !decks(s, r).length))
    return "Scrying needs a charge and a nonempty deck.";
  if (kind === "bookShadows" && !spells(s).length)
    return "You need a Spell asset that uses charges.";
  if (kind === "forbiddenKnowledge" && !a.uses) return "No secrets left.";
  return null;
}
/** Pay exhaust and charge costs before an attack of opportunity could discard the asset. */
export function payOriginalAsset(
  s: GameState,
  r: Rules,
  kind: string,
  id?: string,
) {
  const a = s.player.assets.find(
    (x) => x.id === id && x.code === activated[kind],
  );
  if (!a) return;
  a.exhausted = true;
  if (kind === "scrying" || kind === "forbiddenKnowledge") r.useSupply(s, a);
}
function prompt(
  s: GameState,
  r: Rules,
  title: string,
  description: string,
  choices: Choice[],
) {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, title, description, choices);
}
function escape(s: GameState, r: Rules, code: string, destinations: string[]) {
  prompt(
    s,
    r,
    card(code).name,
    "Disengage from all enemies and move to one location.",
    destinations.map((target) => ({
      id: target,
      label: card(target).name,
      effects: [effect("disengage"), effect("move", { target })],
    })),
  );
}
function targetChoices(enemies: Enemy[], amount: number): Choice[] {
  return enemies.map((en) => ({
    id: en.id,
    label: `${card(en.code).name} · deal ${amount} damage`,
    effects: [effect("enemyDamage", { id: en.id, amount })],
  }));
}
/** Scrying chooses positions rather than codes. Two copies of the same card
 * remain distinct and no cards are removed from their deck during the choice. */
function scry(s: GameState, r: Rules, e: Effect) {
  const who =
    e.target === "encounter"
      ? undefined
      : r.party(s).find((p) => p.code === e.target);
  const deck = who ? who.deck : s.encounterDeck;
  const top = deck.slice(0, 3);
  const order = (e.data?.order as number[]) || [];
  const name = (index: number) => {
    const c = top[index];
    const d = card(typeof c === "string" ? c : c.code);
    return d.name + (d.xp ? ` (${d.xp})` : "");
  };
  if (!top.length) return;
  if (order.length === top.length) {
    if (
      e.code === "03236" &&
      top.some((c) =>
        /\b(Terror|Omen)\./.test(
          card(typeof c === "string" ? c : c.code).traits || "",
        ),
      )
    )
      r.front(s, effect("damage", { horror: 1, source: e.code }));
    if (who) who.deck.splice(0, order.length, ...order.map((i) => who.deck[i]));
    else
      s.encounterDeck.splice(
        0,
        order.length,
        ...order.map((i) => s.encounterDeck[i]),
      );
    r.log(
      s,
      `Scrying returns ${order.length} card(s) to the top of ${who ? card(who.code).name + "’s deck" : "the encounter deck"}.`,
    );
    return;
  }
  s.flags.game_lastDeckLook = s.nextId;
  const prompt = order.length
    ? `From the top: ${order.map(name).join(" → ")}. Choose the next card.`
    : "Choose the card to place on top.";
  r.choice(
    s,
    "Scrying",
    prompt,
    top.flatMap((_, i) =>
      order.includes(i)
        ? []
        : [
            {
              id: String(i),
              label: name(i),
              effects: [
                rmEffect("orderDeck", {
                  target: e.target,
                  code: e.code,
                  data: { order: [...order, i] },
                }),
              ],
            },
          ],
    ),
  );
}
export function offerGamble(s: GameState, r: Rules, t: Test) {
  if (!r.insightPlays(s, s.player, RM.gamble).length) return false;
  const negatives = t.tokens.flatMap((token, i) => {
    if (token === "auto_fail" || token === t.defiance) return [];
    const n = r.testTokenModifier(s, token, s.player, t);
    return n < 0 ? [{ token, i, n }] : [];
  });
  if (!negatives.length) return false;
  s.test = null;
  r.front(
    s,
    rmEffect("gamble", { data: { negatives } }),
    effect("resumeTest", { data: { test: t, gambled: true } }),
  );
  return true;
}
function gamble(s: GameState, r: Rules, e: Effect) {
  const plays = r.insightPlays(s, s.player, RM.gamble);
  if (!plays.length) return;
  const negatives = e.data!.negatives as {
    i: number;
    token: string;
    n: number;
  }[];
  r.choice(
    s,
    card(RM.gamble).name,
    "Play Sure Gamble for 2 resources to make a negative modifier positive.",
    [
      ...plays.flatMap((c) =>
        negatives.map(({ i, token, n }) => ({
          id: c.id === "play" ? String(i) : c.id + ":" + i,
          label: `${c.id === "play" ? "" : c.label + " · "}${token.replaceAll("_", " ")} · ${n} → +${-n}`,
          effects: [
            ...c.pay,
            rmEffect("flipSign", { amount: -2 * n }),
            c.finish,
            ...(negatives.length > 1
              ? [
                  rmEffect("gamble", {
                    data: { negatives: negatives.filter((x) => x.i !== i) },
                  }),
                ]
              : []),
          ],
        })),
      ),
      skip,
    ],
  );
}
export function agnesAvailable(s: GameState, p: Investigator, r: Rules) {
  return (
    r.printedInvestigator(s, p) === RM.agnes &&
    !p.flags[`agnes_${s.phase}`] &&
    r.mayParticipate(s, p.code) &&
    s.enemies.some((en) => en.location === p.location && !r.immune(en.code))
  );
}
export const lamProtects = (p: Investigator, en: Enemy) =>
  !!p.flags.onTheLam && !hasTrait(en.code, "Elite");
const wipeTargets = (s: GameState, p: Investigator, r: Rules) =>
  s.enemies.filter(
    (en) =>
      en.location === p.location &&
      !en.blanked &&
      !hasTrait(en.code, "Elite") &&
      !r.immune(en.code),
  );
export const canWipe = (s: GameState, p: Investigator, r: Rules) =>
  r.canPayWindow(s, p, RM.wipe, 1) &&
  r.mayParticipate(s, p.code) &&
  wipeTargets(s, p, r).length > 0;
export function resolveRogueMystic(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  switch (e.source) {
    case "skids":
      r.spend(s, 2);
      p.flags.skids = true;
      p.actions++;
      r.log(s, "Skids spends 2 resources for an extra action.", "good");
      break;
    case "debts": {
      const owner = adjacentDebts(s).find((who) => who.code === e.target);
      if (!owner || !p.resources) break;
      p.resources--;
      owner.flags.game_hospitalPaid =
        Number(owner.flags.game_hospitalPaid || 0) + 1;
      p.flags.hospitalPayments = Number(p.flags.hospitalPayments || 0) + 1;
      r.log(
        s,
        `Hospital Debts now has ${owner.flags.game_hospitalPaid} of 6 resources.`,
      );
      break;
    }
    case "catBurglar":
      escape(s, r, RM.burglar, catDestinations(s, r, 0));
      break;
    case RM.elusive:
      escape(s, r, RM.elusive, elusiveDestinations(s, r));
      break;
    case RM.sneak:
      prompt(
        s,
        r,
        "Sneak Attack",
        "Choose an exhausted enemy at your location.",
        targetChoices(exhaustedEnemies(s, r), 2),
      );
      break;
    case "forbiddenKnowledge":
      r.front(
        s,
        effect("damage", { horror: 1, source: RM.knowledge }),
        rmEffect("secretToResource"),
      );
      break;
    case "secretToResource":
      // Moving a secret is not a gain from the token pool.
      p.resources++;
      break;
    case "bookShadows":
      prompt(
        s,
        r,
        "Book of Shadows",
        "Add 1 charge to a Spell asset you control.",
        spells(s).map((a) => ({
          id: a.id,
          label: `${card(a.code).name} · ${a.uses} → ${a.uses + 1}`,
          effects: [effect("addCharges", { id: a.id, amount: 1 })],
        })),
      );
      break;
    case "scrying":
      prompt(
        s,
        r,
        "Scrying",
        "Look at the top 3 cards of one deck.",
        decks(s, r).map((d) => ({
          ...d,
          effects: [rmEffect("orderDeck", { target: d.id, code: e.code })],
        })),
      );
      break;
    case "orderDeck":
      scry(s, r, e);
      break;
    case "agnes":
      if (agnesAvailable(s, p, r))
        r.choice(
          s,
          "Agnes Baker",
          "Horror was placed on Agnes. Deal 1 damage to an enemy here?",
          [
            ...targetChoices(targets(s, r), 1).map((o) => ({
              ...o,
              effects: [
                effect("flag", { source: `agnes_${s.phase}` }),
                ...o.effects,
              ],
            })),
            skip,
          ],
        );
      break;
    case "onTheLam": {
      const c = r.playableEvents(p).find((c) => c.code === RM.lam);
      if (c && r.canPayWindow(s, p, c.code, 1))
        r.choice(
          s,
          card(c.code).name,
          "Your turn has begun. Non-Elite enemies cannot attack you for the rest of this round if you play On the Lam.",
          [
            {
              id: "play",
              label: "Play On the Lam · 1 resource",
              effects: [
                effect("payEvent", { id: c.id, amount: 1 }),
                effect("flag", { source: "onTheLam" }),
                effect("finishLimbo", { data: { ids: [c.id] } }),
              ],
            },
            skip,
          ],
        );
      break;
    }
    case "blinded":
      p.actions = Math.max(0, p.actions - 1);
      r.log(s, "Blinding Light costs 1 action this turn.", "bad");
      if (e.code === RM.light2)
        r.front(s, effect("damage", { horror: 1, source: e.code }));
      break;
    case "gamble":
      gamble(s, r, e);
      break;
    case "flipSign": {
      const t = s.queue.find(
        (next) => next.kind === "resumeTest" && next.data?.gambled,
      )?.data?.test as Test | undefined;
      if (t) t.modifier += e.amount || 0;
      break;
    }
    case "wipe": {
      const c = p.hand.find((c) => c.code === RM.wipe);
      if (!c || !canWipe(s, p, r)) break;
      r.choice(
        s,
        "Mind Wipe",
        `The ${s.phase} phase begins. Blank a non-Elite enemy here until the end of this phase for 1 resource.`,
        [
          ...wipeTargets(s, p, r).map((en) => ({
            id: en.id,
            label: card(en.code).name,
            effects: [
              effect("payEvent", { id: c.id, amount: 1 }),
              rmEffect("blank", { id: en.id }),
              effect("finishLimbo", { data: { ids: [c.id] } }),
            ],
          })),
          skip,
        ],
      );
      break;
    }
    case "blank": {
      const en = wipeTargets(s, p, r).find((en) => en.id === e.id);
      if (!en) break;
      en.blanked = true;
      if (en.aloof && card(en.code).text?.startsWith("Aloof.")) delete en.aloof;
      r.front(s, effect("engagement"));
      r.log(
        s,
        `Mind Wipe blanks ${card(en.code).name} for the ${s.phase} phase.`,
        "good",
      );
      if (canWipe(s, p, r)) r.front(s, rmEffect("wipe"));
      break;
    }
  }
}
