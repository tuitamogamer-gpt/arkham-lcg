import { card } from "./data";
import { hasTrait, usesKind } from "./cards";
import { roleLegal, CI } from "./carcosaInvestigators";
import { ghoulsLock } from "./carcosaPeople";
import type {
  Effect,
  GameState,
  Instance,
  Asset,
  Choice,
  Investigator,
  Test,
} from "./types";
type Rules = typeof import("./engine").gearRules;
export const CG = {
  sleight: "03029",
  lock: "03031",
  alchemy: "03032",
  uncage: "03033",
  athame: "03035",
  renfield: "03112",
  dario: "03151",
  sneak: "03152",
  storm: "03153",
  book: "03154",
  favors: "03158",
  flux: "03196",
  derringer: "03234",
  scry: "03236",
  cache: "03239",
  initiate: "03271",
  lupara: "03309",
  seal: "03312",
  warp: "03311",
  key: "03315",
  ward: "03270",
};
const effect = (kind: string, args: Partial<Effect> = {}): Effect => ({
  kind,
  ...args,
});
export const gear = (source: string, args: Partial<Effect> = {}): Effect =>
  effect("carcosaGear", { source, ...args });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const owned = (p: Investigator, c: Asset) => p.assets.includes(c);
const chargeTargets = (p: Investigator) =>
  p.assets.filter(
    (a) => hasTrait(a.code, "Spell") && usesKind(a.code) === "charges",
  );
const supplyTargets = (s: GameState) =>
  [s.player, ...s.companions]
    .filter((p) => p.status === "active" && p.location === s.player.location)
    .flatMap((p) =>
      p.assets
        .filter((a) => usesKind(a.code) === "supplies")
        .map((a) => ({ p, a })),
    );
const controls: Record<string, [string, string, boolean]> = {
  [CG.alchemy]: ["transmute", "Test willpower (1) for resources", false],
  [CG.athame]: ["athame", "Spirit Athame · +2 on a Spell test", true],
  [CG.renfield]: ["renfield", "David Renfield · gain resources", true],
  [CG.dario]: ["dario", "Dario El-Amin · gain 2 resources", false],
  [CG.book]: ["bookOne", "Book of Shadows · add a charge", false],
  [CG.scry]: ["scryThree", "Scrying · reorder the top 3 cards", true],
};
export const GEAR_ACTIONS = Object.values(controls).map((x) => x[0]);
export const GEAR_FAST = Object.values(controls)
  .filter((x) => x[2])
  .map((x) => x[0]);
export function gearControls(s: GameState) {
  return s.player.assets.flatMap((a) => {
    const x = controls[a.code];
    if (!x || (x[0] === "athame" && !s.window?.test)) return [];
    return [{ kind: x[0], label: x[1], target: a.id }];
  });
}
export function gearBlock(s: GameState, kind: string, id?: string) {
  if (!GEAR_ACTIONS.includes(kind)) return;
  const p = s.player,
    a = p.assets.find((c) => c.id === id);
  if (!a || controls[a.code]?.[0] !== kind) return "Choose the relevant asset.";
  if (a.exhausted) return card(a.code).name + " is exhausted.";
  if (!roleLegal(p, a.code)) return "This ability requires a matching role.";
  if (kind === "dario" && s.enemies.some((en) => en.location === p.location))
    return "Clear this location of enemies first.";
  if (kind === "bookOne" && (!p.resources || !chargeTargets(p).length))
    return "Spend one resource to recharge a Spell.";
  if (["transmute", "scryThree"].includes(kind) && !a.uses)
    return "No charges remain.";
  if (kind === "athame") {
    const t = s.window?.test;
    const source = p.assets.find((c) => c.id === t?.source)?.code || t?.source;
    if (
      !t ||
      !source ||
      !card(source) ||
      !hasTrait(source, "Spell") ||
      s.window?.actor !== p.code
    )
      return "Use this on a Spell test.";
  }
  return null;
}
export function castable(s: GameState, c: Instance, r: Rules) {
  return (
    (hasTrait(c.code, "Spell") || hasTrait(c.code, "Ritual")) &&
    c.code !== CI.painted &&
    ["event", "asset"].includes(card(c.code).type_code) &&
    r.reducedLegal(s, c, 3)
  );
}
const allies = (p: Investigator) =>
  p.assets.filter(
    (a) =>
      hasTrait(a.code, "Ally") &&
      !a.borrowedFrom &&
      !card(a.code).encounter_code,
  );
const items = (p: Investigator) =>
  p.hand.filter(
    (c) =>
      card(c.code).type_code === "asset" &&
      hasTrait(c.code, "Item") &&
      !card(c.code).subtype_code,
  );
const unaware = (s: GameState, r: Rules) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      en.engagedWith !== s.player.code &&
      !r.immune(en.code),
  );
export function gearPlayBlock(s: GameState, code: string, r: Rules) {
  const p = s.player;
  if (code === CG.favors && !allies(p).length)
    return "You need an Ally to return to your hand.";
  if (code === CG.sleight && !items(p).length)
    return "Choose an Item asset from your hand.";
  if (code === CG.uncage && !p.hand.some((c) => castable(s, c, r)))
    return "No Spell or Ritual can be played with this discount.";
  if (code === CG.sneak && !unaware(s, r).length)
    return "Choose an enemy here that is not engaged with you.";
  if (code === CG.storm && !r.eventFightTargets(s).length)
    return "Choose an enemy to fight.";
  if (code === CG.flux && ghoulsLock(s))
    return "Graveyard Ghouls prevents cards leaving your discard pile.";
}
function returnItem(s: GameState, p: Investigator, a: Asset, r: Rules) {
  for (const t of p.assets.filter((t) => t.attachedTo === a.id))
    r.discardAsset(s, t.id);
  p.assets = p.assets.filter((c) => c.id !== a.id);
  p.hand.push({ id: a.id, code: a.code });
  if (a.code === CG.key) r.discardTop(s, p, 10);
}
export function endGearTurn(s: GameState, r: Rules) {
  const p = s.player;
  for (const a of [...p.assets]) {
    if (p.flags["sleight_" + a.id]) returnItem(s, p, a, r);
    delete p.flags["sleight_" + a.id];
    delete p.flags["lupara_" + a.id];
  }
  delete p.flags.derringerAction;
}
export function resolveGear(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  const a = p.assets.find((c) => c.id === e.id);
  const offer = (code: string, text: string, choices: Choice[]) => {
    if (choices.length === 1) r.front(s, ...choices[0].effects);
    else if (choices.length) r.choice(s, card(code).name, text, choices);
  };
  switch (e.source) {
    case "renfield":
      if (!a || a.exhausted) break;
      a.exhausted = true;
      r.choice(
        s,
        card(a.code).name,
        "Place a doom before counting David’s doom?",
        [
          option(
            "doom",
            "Place 1 doom and gain " + ((a.doom || 0) + 1) + " resources",
            gear("earn", { id: a.id, amount: 1 }),
          ),
          option(
            "keep",
            "Gain " + (a.doom || 0) + " resources",
            gear("earn", { id: a.id }),
          ),
        ],
      );
      break;
    case "earn":
      if (a) {
        if (e.amount) r.placeDoom(s, a);
        r.gainResources(s, p, a.doom || 0);
      }
      break;
    case "dario":
      if (a && !a.exhausted) {
        a.exhausted = true;
        r.gainResources(s, p, 2);
      }
      break;
    case "transmute":
      if (a && !a.exhausted && a.uses) {
        a.exhausted = true;
        a.uses--;
        r.testStart(
          s,
          "alchemy",
          "willpower",
          1,
          card(a.code).name,
          undefined,
          a.id,
        );
      }
      break;
    case "scryThree":
      if (a && !a.exhausted && a.uses) {
        a.exhausted = true;
        a.uses--;
        r.scry(s, a.code);
      }
      break;
    case "bookOne":
      if (a && !a.exhausted && p.resources && chargeTargets(p).length) {
        a.exhausted = true;
        r.spend(s, 1);
        offer(
          a.code,
          "Choose a Spell to recharge.",
          chargeTargets(p).map((t) =>
            option(
              t.id,
              card(t.code).name,
              effect("addCharges", { id: t.id, amount: 1 }),
            ),
          ),
        );
      }
      break;
    case "initiate":
      if (a)
        r.choice(
          s,
          card(a.code).name,
          "Choose what to place on Arcane Initiate.",
          [
            option("doom", "Place 1 doom", gear("initDoom", { id: a.id })),
            option(
              "horror",
              "Place 2 horror",
              gear("initHorror", { id: a.id }),
            ),
          ],
        );
      break;
    case "initDoom":
      if (a) r.placeDoom(s, a);
      break;
    case "initHorror":
      if (a) {
        a.horror += 2;
        if (a.horror >= (card(a.code).sanity || 0))
          r.discardAsset(s, a.id, true);
      }
      break;
    case CG.cache: {
      const n = e.amount ?? 4;
      if (n <= 0) break;
      const list = supplyTargets(s);
      offer(e.source, "Allocate " + n + " remaining tokens.", [
        option(
          "all",
          "Take " + n + " resources",
          gear("resources", { amount: n }),
        ),
        ...list.map(({ p: owner, a }) =>
          option(
            a.id,
            "Supply · " + card(a.code).name + " · " + card(owner.code).name,
            gear("supply", { id: a.id }),
            gear(CG.cache, { amount: n - 1 }),
          ),
        ),
      ]);
      break;
    }
    case "resources":
      r.gainResources(s, p, e.amount || 0);
      break;
    case "supply": {
      const q = supplyTargets(s).find((t) => t.a.id === e.id);
      if (q) q.a.uses++;
      break;
    }
    case CG.sleight:
      offer(
        e.source,
        "Put an Item from your hand into play.",
        items(p).map((c) =>
          option(c.id, card(c.code).name, gear("loan", { id: c.id })),
        ),
      );
      break;
    case "loan":
      if (e.id) {
        p.flags["sleight_" + e.id] = true;
        r.equip(s, e.id);
      }
      break;
    case CG.uncage:
      offer(
        e.source,
        "Play a Spell or Ritual for 3 fewer resources.",
        p.hand
          .filter((c) => castable(s, c, r))
          .map((c) =>
            option(c.id, card(c.code).name, gear("cast", { id: c.id })),
          ),
      );
      break;
    case "cast": {
      const c = p.hand.find((c) => c.id === e.id);
      if (c && castable(s, c, r)) {
        r.payCost(s, c.code, 3);
        r.front(s, effect("perform", { title: "play", target: c.id }));
      }
      break;
    }
    case CG.favors:
      offer(
        e.source,
        "Return an Ally to your hand.",
        allies(p).map((c) =>
          option(c.id, card(c.code).name, gear("lookAlly", { id: c.id })),
        ),
      );
      break;
    case "lookAlly": {
      if (!a) break;
      const discount = Math.max(0, card(a.code).cost || 0);
      returnItem(s, p, a, r);
      s.flags.game_lastDeckLook = s.nextId;
      const top = p.deck.slice(0, 9);
      const picks = top.filter(
        (c) =>
          hasTrait(c.code, "Ally") &&
          card(c.code).type_code === "asset" &&
          !card(c.code).subtype_code &&
          r.reducedLegal(s, c, discount),
      );
      r.choice(
        s,
        card(CG.favors).name,
        "Top cards · " + top.map((c) => card(c.code).name).join(", "),
        [
          ...picks.map((c) =>
            option(
              c.id,
              "Play " +
                card(c.code).name +
                " for " +
                Math.max(0, r.playCost(c.code, s) - discount),
              gear("chooseAlly", { id: c.id, amount: discount }),
            ),
          ),
          option("pass", "Shuffle without playing an Ally", gear("chooseAlly")),
        ],
      );
      break;
    }
    case "chooseAlly": {
      const i = p.deck.findIndex((c) => c.id === e.id);
      if (i >= 0) {
        const [c] = p.deck.splice(i, 1);
        p.hand.push(c);
        r.payCost(s, c.code, e.amount);
        r.front(s, effect("equip", { id: c.id }));
      }
      r.shuffle(s, p.deck);
      break;
    }
    case CG.flux: {
      const index = s.limbo?.findIndex((c) => c.id === e.id) ?? -1;
      if (index >= 0) {
        const [own] = s.limbo!.splice(index, 1);
        (p.removed ??= []).push({
          id: own.id,
          code: p.flags["game_painted_" + own.id] ? CI.painted : CG.flux,
        });
        delete p.flags["game_painted_" + own.id];
      }
      if (!ghoulsLock(s)) {
        p.deck.push(...p.discard.splice(0));
        r.shuffle(s, p.deck);
      }
      r.front(s, effect("draw"));
      break;
    }
    case CG.sneak:
      offer(
        e.source,
        "Deal two damage.",
        unaware(s, r).map((en) =>
          option(
            en.id,
            card(en.code).name,
            effect("enemyDamage", { id: en.id, amount: 2, source: e.source }),
          ),
        ),
      );
      break;
    case CG.storm:
      r.front(
        s,
        effect("chooseFightTarget", {
          source: e.source,
          skill: "willpower",
          data: { eventId: e.id, extra: 1 },
        }),
      );
      break;
    case "extraAction":
      if (!p.flags.derringerAction && !p.turnEnded)
        r.choice(
          s,
          card(CG.derringer).name,
          "Take an additional action this turn?",
          [
            option("yes", "Gain 1 action", gear("bonusAction")),
            option("no", "Decline"),
          ],
        );
      break;
    case "bonusAction":
      p.flags.derringerAction = true;
      p.actions++;
      break;
  }
}
