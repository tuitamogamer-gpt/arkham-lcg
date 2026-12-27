import type {
  Asset,
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Test,
} from "./types";
import { card } from "./data";
import { hasTrait, isFirearm } from "./cards";
import type { ScholarRuntime } from "./dunwichScholar";

export const GU = {
  colt: "03020",
  grit: "03021",
  handle: "03022",
  vigilant: "03023",
  rescue: "03106",
  knife: "03147",
  ambush: "03148",
  hell: "03189",
  automatic: "03190",
  inspire: "03228",
  mano: "03229",
  aid: "03230",
  hunt: "03263",
  plan: "03264",
  lead: "03304",
  armor: "03305",
};
export const guard = (source: string, opts: Partial<Effect> = {}): Effect => ({
  kind: "guardian",
  source,
  ...opts,
});

export const hasPlan = (p: Investigator) =>
  p.assets.find((a) => a.code === GU.plan);
export const pendingPlan = (p: Investigator) =>
  !!hasPlan(p) && p.planned === undefined && !p.mulliganDone;
export const validPlanCard = (code: string) =>
  card(code)?.type_code === "event" &&
  (hasTrait(code, "Tactic") || hasTrait(code, "Supply"));
export const planOptions = (p: Investigator) =>
  [
    ...new Map(
      p.deck.filter((c) => validPlanCard(c.code)).map((c) => [c.code, c]),
    ).values(),
  ].sort((a, b) => card(a.code).name.localeCompare(card(b.code).name));
export function attachPlan(p: Investigator, ids: string[]) {
  const seen = new Set<string>();
  const selected: Instance[] = [];
  for (const id of ids) {
    const c = p.deck.find((x) => x.id === id);
    if (!c || !validPlanCard(c.code) || seen.has(card(c.code).name)) continue;
    seen.add(card(c.code).name);
    selected.push(c);
    if (selected.length === 3) break;
  }
  p.deck = p.deck.filter((c) => !selected.includes(c));
  p.planned = selected;
}
export const playablePlan = (p: Investigator) =>
  p.planned?.length &&
  !hasPlan(p)?.exhausted &&
  hasPlan(p) &&
  !p.threats.includes("12012")
    ? p.planned
    : [];
export function takePlanCard(p: Investigator, id: string) {
  const which = playablePlan(p).findIndex((x) => x.id === id);
  if (which < 0) return;
  hasPlan(p)!.exhausted = true;
  return p.planned!.splice(which, 1)[0];
}

type Runtime = ScholarRuntime & {
  mayParticipate(s: GameState, code: string): boolean;
  canPayWindow(s: GameState, p: Investigator, c: string, base: number): boolean;
  playableEvents(p: Investigator): Instance[];
  reducedLegal(s: GameState, c: Instance, discount: number): boolean;
  payCost(s: GameState, code: string, reduction: number): unknown;
  playCost(code: string, s?: GameState): number;
  equip(s: GameState, id: string): void;
  engaged(s: GameState): Enemy[];
  immune(code: string): boolean;
  discardEnemy(s: GameState, en: Enemy, defeated: boolean): void;
  canReady(p: Investigator): boolean;
};
const alive = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const nearby = (s: GameState) =>
  alive(s).filter((p) => p.location === s.player.location);
const allies = (p: Investigator) =>
  p.assets.filter((a) => hasTrait(a.code, "Ally"));
const combatTargets = (s: GameState, r: Runtime) =>
  r.engaged(s).filter((en) => !r.immune(en.code));
const purchases = (s: GameState, r: Runtime) =>
  s.player.hand.filter(
    (c) => card(c.code).type_code === "asset" && r.reducedLegal(s, c, 1),
  );
const offer = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const payEvent = (p: Investigator, c: Instance): Effect => ({
  kind: "payEvent",
  actor: p.code,
  id: c.id,
  amount: card(c.code).cost || 0,
});
const discard = (p: Investigator, c: Instance): Effect => ({
  kind: "finishLimbo",
  actor: p.code,
  data: { ids: [c.id] },
});
const reaction = (s: GameState, p: Investigator, code: string, r: Runtime) =>
  r.mayParticipate(s, p.code) &&
  r.canPayWindow(s, p, code, card(code).cost || 0)
    ? r.playableEvents(p).find((c) => c.code === code)
    : undefined;

export function aidOptions(s: GameState): Choice[] {
  const choices: Choice[] = [];
  for (const p of nearby(s)) {
    if (p.damage || p.horror)
      choices.push(
        offer(p.code, card(p.code).name, {
          kind: "heal",
          actor: p.code,
          damage: 1,
          horror: 1,
        }),
      );
    for (const a of allies(p))
      if (a.damage || a.horror)
        choices.push(
          offer(a.id, card(a.code).name + " · " + card(p.code).name, {
            kind: "healAsset",
            id: a.id,
            damage: 1,
            horror: 1,
          }),
        );
  }
  return choices;
}
function inspiration(s: GameState, r: Runtime) {
  const choices: Choice[] = [];
  for (const q of nearby(s))
    for (const a of allies(q)) {
      const harms = ["damage", "horror"] as const;
      const ready = a.exhausted && r.canReady(q);
      const name = card(a.code).name + " · " + card(q.code).name + " · ";
      const effects: Effect[] = ready
        ? [{ kind: "readyAsset", actor: q.code, id: a.id }]
        : [];
      for (const harm of harms)
        if (a[harm])
          choices.push(
            offer(
              a.id + harm,
              name + "heal 1 " + harm + (ready ? " and ready" : ""),
              ...effects,
              { kind: "healAsset", id: a.id, [harm]: 1 },
            ),
          );
      if (!a.damage && !a.horror && ready)
        choices.push(offer(a.id, name + "ready", ...effects));
    }
  return choices;
}
export function guardianBlocked(s: GameState, code: string, r: Runtime) {
  if (code === GU.mano) {
    if (s.player.actionsTaken) return "Play only as your first action.";
    if (!combatTargets(s, r).length)
      return "No enemy engaged with you can take this damage.";
  }
  if (code === GU.vigilant && !purchases(s, r).length)
    return "No affordable asset in hand.";
  return null;
}

export function offerHandle(s: GameState, e: Effect, r: Runtime) {
  if (
    !e.code ||
    e.data?.handleAsked ||
    card(e.code).subtype_code ||
    card(e.code).text?.includes("Peril")
  )
    return false;
  const choices: Choice[] = [];
  for (const q of s.companions) {
    if (q.status !== "active") continue;
    const c = reaction(s, q, GU.handle, r);
    if (!c) continue;
    choices.push(
      offer(
        q.code,
        card(q.code).name + " draws it instead · +2 to each skill",
        payEvent(q, c),
        {
          ...e,
          actor: q.code,
          data: { ...e.data, handleAsked: true, handled: true },
        },
        discard(q, c),
      ),
    );
  }
  if (!choices.length) return false;
  r.choice(
    s,
    card(GU.handle).name,
    "Another investigator may take " +
      card(e.code).name +
      " instead of " +
      card(s.player.code).name +
      ".",
    [
      ...choices,
      offer("skip", "Keep the encounter", {
        ...e,
        data: { ...e.data, handleAsked: true },
      }),
    ],
  );
  return true;
}
export function offerRescue(s: GameState, e: Effect, en: Enemy, r: Runtime) {
  if (
    e.data?.rescueAsked ||
    hasTrait(en.code, "Elite") ||
    en.location !== s.player.location ||
    r.immune(en.code)
  )
    return false;
  const options: Choice[] = [];
  for (const q of nearby(s)) {
    if (q === s.player) continue;
    const c = reaction(s, q, GU.rescue, r);
    if (!c) continue;
    options.push(
      offer(
        q.code,
        card(q.code).name + " engages and takes the attack",
        payEvent(q, c),
        guard("engage", { actor: q.code, id: en.id }),
        {
          ...e,
          actor: q.code,
          data: { ...e.data, rescueAsked: true, rescued: true },
        },
        discard(q, c),
      ),
    );
  }
  if (!options.length) return false;
  r.choice(
    s,
    card(GU.rescue).name,
    "Intercept the attack from " +
      card(en.code).name +
      " and deal 1 damage afterward?",
    [
      ...options,
      offer("skip", "Decline", {
        ...e,
        data: { ...e.data, rescueAsked: true },
      }),
    ],
  );
  return true;
}
export function offerHunt(s: GameState, e: Effect, r: Runtime) {
  if (s.phase !== "mythos" || e.data?.huntAsked || !s.encounterDeck.length)
    return false;
  const p = s.player,
    c = reaction(s, p, GU.hunt, r);
  if (!c) return false;
  r.choice(
    s,
    card(GU.hunt).name,
    "Search the top 9 encounter cards for an enemy instead of drawing?",
    [
      offer(
        "hunt",
        "Play On the Hunt · 1 resource",
        payEvent(p, c),
        guard("search", { data: e.data }),
        discard(p, c),
      ),
      offer("skip", "Draw normally", {
        ...e,
        data: { ...e.data, huntAsked: true },
      }),
    ],
  );
  return true;
}
export function offerLead(s: GameState, e: Effect, a: Asset, r: Runtime) {
  if (!isFirearm(a.code) || a.uses < 2 || e.data?.leadAsked) return false;
  const p = s.player,
    c = reaction(s, p, GU.lead, r);
  if (!c) return false;
  const next = { ...e, data: { ...e.data, leadAsked: true } };
  r.choice(
    s,
    card(c.code).name,
    "Spend extra ammo on " +
      card(a.code).name +
      " and choose one token to resolve.",
    [
      ...Array.from({ length: a.uses - 1 }, (_, i) =>
        offer(
          String(i + 1),
          "Spend " + (i + 1) + " extra ammo · reveal " + (i + 2) + " tokens",
          payEvent(p, c),
          guard("ammo", { id: a.id, amount: i + 1 }),
          discard(p, c),
          next,
        ),
      ),
      offer("skip", "Attack normally", next),
    ],
  );
  return true;
}
// The preview assumes the investigator keeps the token with the best chance of
// passing. Equal outcomes are counted together. Tokens ignored by Eat lead!
// remain outside the bag while resolving a symbol that draws another token.
export function leadChance(
  bag: string[],
  count: number,
  sealed: string | undefined,
  redraw: (token: string) => boolean,
  outcome: (token: string, chain: number) => number,
  empty: (chain: number) => number,
  limit: number,
) {
  const chainCount = bag.filter(redraw).length;
  const groups = new Map<string, { prob: number[]; count: number }>();
  for (const token of bag) {
    const prob = redraw(token)
      ? []
      : Array.from({ length: Math.min(limit, chainCount + 2) }, (_, i) =>
          outcome(token, i),
        );
    const key = prob.join(",");
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { prob, count: 1 });
  }
  const pile = [...groups.values()];
  const combinations = (n: number, k: number) => {
    let combinations = 1;
    for (let i = 0; i < k; i++) combinations *= (n - i) / (i + 1);
    return combinations;
  };
  const redrawOdds = (length: number): number => {
    if (length >= limit) return empty(length);
    let total = 0,
      n = 0;
    for (const group of pile) {
      n += group.count;
      if (!group.count) continue;
      if (group.prob.length) total += group.count * group.prob[length];
      else {
        group.count--;
        const next = redrawOdds(length + 1);
        group.count++;
        total += group.count * next;
      }
    }
    return n ? total / n : empty(length);
  };
  const evaluate = (
    idx: number,
    left: number,
    best: number,
    canRedraw: boolean,
  ): number => {
    if (!left)
      return canRedraw && best < 1 ? Math.max(best, redrawOdds(1)) : best;
    const g = pile[idx];
    if (!g) return 0;
    let weighted = 0;
    const available = g.count;
    for (let k = 0; k <= Math.min(left, available); k++) {
      g.count = available - k;
      const chance = evaluate(
        idx + 1,
        left - k,
        k && g.prob.length ? Math.max(best, g.prob[0]) : best,
        canRedraw || !!(k && !g.prob.length),
      );
      weighted += combinations(available, k) * chance;
    }
    g.count = available;
    return weighted;
  };
  const draws = Math.min(bag.length, count - Number(!!sealed));
  const fixed = sealed && !redraw(sealed) ? outcome(sealed, 0) : 0;
  return Math.min(
    1,
    evaluate(0, draws, fixed, !!sealed && redraw(sealed)) /
      combinations(bag.length, draws),
  );
}

export function chooseLead(s: GameState, t: Test, r: Runtime) {
  if (!t.extraAmmo || t.kept || t.early) return false;
  const tokens = r.drawTokens(s, t.extraAmmo + 1);
  if (!tokens.length) return false;
  t.drawn = tokens;
  s.test = null;
  r.front(s, guard("tokens", { data: { tokens } }), {
    kind: "resumeTest",
    data: { test: t, reveal: true },
  });
  return true;
}
export function guardianEffect(s: GameState, e: Effect, r: Runtime) {
  const p = s.player;
  const a = p.assets.find((a) => a.id === e.id);
  const en = s.enemies.find((x) => x.id === e.id);
  switch (e.source) {
    case GU.vigilant: {
      const count = e.amount ?? 3;
      const cards = purchases(s, r);
      if (count && cards.length)
        r.choice(
          s,
          card(GU.vigilant).name,
          "Play up to " + count + " more assets, one at a time.",
          [
            ...cards.map((c) =>
              offer(
                c.id,
                card(c.code).name +
                  " · " +
                  Math.max(0, r.playCost(c.code, s) - 1) +
                  " resources",
                guard("equip", { id: c.id }),
                guard(GU.vigilant, { amount: count - 1 }),
              ),
            ),
            offer("skip", "Finish playing assets"),
          ],
        );
      break;
    }
    case "equip": {
      const c = purchases(s, r).find((x) => x.id === e.id);
      if (c) {
        r.payCost(s, c.code, 1);
        r.equip(s, c.id);
      }
      break;
    }
    case "engage":
      if (en && en.location === p.location) r.engageEnemy(s, en, p.code);
      break;
    case GU.hell: {
      const list = combatTargets(s, r).filter(
        (en) => !hasTrait(en.code, "Elite"),
      );
      r.front(s, ...list.map((en) => guard("defeat", { id: en.id })), {
        kind: "defeat",
        source: "physical",
      });
      break;
    }
    case "defeat":
      if (en) r.discardEnemy(s, en, true);
      break;
    case GU.mano: {
      const list = combatTargets(s, r);
      const hit = (en: Enemy): Effect => ({
        kind: "enemyDamage",
        id: en.id,
        amount: 1,
        source: GU.mano,
      });
      if (list.length > 1)
        r.choice(
          s,
          card(GU.mano).name,
          "Choose an enemy engaged with you.",
          list.map((en) => offer(en.id, card(en.code).name, hit(en))),
        );
      else if (list.length) r.front(s, hit(list[0]));
      break;
    }
    case GU.aid: {
      const list = aidOptions(s);
      if (list.length)
        r.choice(
          s,
          card(GU.aid).name,
          "Heal 1 damage and 1 horror from one investigator or Ally here.",
          list,
        );
      break;
    }
    case GU.inspire: {
      const list = inspiration(s, r);
      if (list.length)
        r.choice(
          s,
          card(GU.inspire).name,
          "Choose an Ally to ready and heal.",
          list,
        );
      break;
    }
    case "search": {
      const list = s.encounterDeck
        .slice(0, 9)
        .filter((code) => card(code).type_code === "enemy");
      if (list.length)
        r.choice(
          s,
          card(GU.hunt).name,
          "Spawn an enemy here engaged with you.",
          [...new Set(list)].map((code) =>
            offer(code, card(code).name, guard("spawn", { code })),
          ),
        );
      else {
        r.shuffle(s, s.encounterDeck);
        r.log(s, "On the Hunt finds no enemy. Draw normally.");
        r.front(s, { kind: "encounter", data: { ...e.data, huntAsked: true } });
      }
      break;
    }
    case "spawn": {
      const i = s.encounterDeck.indexOf(e.code!);
      if (i < 0 || i >= 9) break;
      const [code] = s.encounterDeck.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      const spawn = r.instance(s, code);
      r.spawn(s, code, p.location, spawn.id);
      const enemy = s.enemies.find((x) => x.id === spawn.id);
      if (enemy) r.engageEnemy(s, enemy, p.code);
      break;
    }
    case "ammo":
      if (a && e.amount && a.uses > e.amount) {
        a.uses -= e.amount;
        p.flags["lead_" + a.id] = e.amount;
      }
      break;
    case "tokens": {
      const tokens = e.data!.tokens as string[];
      r.choice(
        s,
        card(GU.lead).name,
        "Resolve one chaos token and ignore the others.",
        tokens.map((token, i) =>
          offer(String(i), token.replaceAll("_", " "), {
            kind: "jacKeep",
            data: { kept: [token], canceled: tokens.filter((_, j) => i !== j) },
          }),
        ),
      );
      break;
    }
    case GU.armor:
      if (a && !a.exhausted)
        r.choice(
          s,
          card(a.code).name,
          "Exhaust to cancel 1 damage assigned to this armor?",
          [
            offer(
              "cancel",
              "Exhaust and cancel 1 damage",
              guard("protect", { id: a.id }),
            ),
            offer("skip", "Take the damage"),
          ],
        );
      break;
    case "protect": {
      const pending = s.queue.find(
        (q) => q.kind === "applyDamage" && q.data?.whenHandled,
      );
      const allocations = pending?.data?.allocations as
        Record<string, { damage: number }> | undefined;
      if (a && !a.exhausted && allocations?.[a.id]?.damage) {
        a.exhausted = true;
        allocations[a.id].damage--;
      }
      break;
    }
  }
}
