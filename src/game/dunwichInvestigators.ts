import { card } from "./data";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Test,
} from "./types";
export const DW = {
  zoey: "02001",
  rex: "02002",
  jenny: "02003",
  jim: "02004",
  pete: "02005",
  cross: "02006",
  smite: "02007",
  truth: "02008",
  curse: "02009",
  twins: "02010",
  izzie: "02011",
  trumpet: "02012",
  rhapsody: "02013",
  duke: "02014",
  nightmares: "02015",
  debt: "02037",
  injury: "02038",
  chrono: "02039",
};
export const canReady = (p: Investigator) => !p.threats.includes(DW.nightmares);
export const dwEffect = (
  source: string,
  options: Partial<Effect> = {},
): Effect => ({ kind: "dunwichPlayer", source, ...options });
export function setupDunwichPlayer(s: GameState, p: Investigator) {
  if (p.assets.some((a) => a.code === DW.debt))
    p.resources = Math.max(0, p.resources - 2);
  if (p.code !== DW.pete) return;
  const i = p.deck.findIndex((c) => c.code === DW.duke);
  if (i >= 0)
    p.assets.push({
      ...p.deck.splice(i, 1)[0],
      uses: 0,
      exhausted: false,
      damage: 0,
      horror: 0,
    });
}
export function dunwichTrauma(s: GameState, p: Investigator) {
  if (
    p.threats.includes(DW.smite) &&
    s.enemies.some((en) => p.flags["game_smite_" + en.id])
  )
    p.mentalTrauma++;
  if (p.threats.includes(DW.izzie)) p.mentalTrauma++;
}
interface Rules {
  front: (s: GameState, ...e: Effect[]) => void;
  choice: (
    s: GameState,
    title: string,
    text: string,
    choices: Choice[],
  ) => void;
  log: (s: GameState, text: string, tone?: "good" | "bad" | "story") => void;
  survivors: (s: GameState) => Investigator[];
  discardable: (s: GameState) => Instance[];
  discardEnemy: (s: GameState, en: Enemy) => void;
  distance: (s: GameState, a: string, b: string) => number;
  spend: (s: GameState, n: number) => void;
  equip: (s: GameState, id: string, extra?: number) => void;
  shuffle: <T>(s: GameState, deck: T[]) => T[];
  removeHand: (
    s: GameState,
    id: string,
    discard?: boolean,
  ) => Instance | undefined;
  instance: (s: GameState, c: string) => Instance;
  spawn: (s: GameState, c: string, to: string, id?: string) => void;
  printedInvestigator: (s: GameState, p?: Investigator) => string;
  gainResources: (s: GameState, p: Investigator, n: number) => boolean;
  immune: (code: string) => boolean;
  testTokenModifier: (
    s: GameState,
    token: string,
    p: Investigator,
    t?: Test | null,
  ) => number;
  finishReveal: (s: GameState, gambled?: boolean) => void;
}
const skip: Choice = { id: "pass", label: "Pass", effects: [] };

export function drawDunwichWeakness(s: GameState, c: Instance, r: Rules) {
  const p = s.player;
  switch (c.code) {
    case DW.rhapsody: {
      r.removeHand(s, c.id);
      const tokens = r.shuffle(s, [...s.bag]).slice(0, 5);
      const n = tokens.filter((t) => t === "skull" || t === "auto_fail").length;
      r.log(s, `Final Rhapsody · ${tokens.join(", ")}.`);
      if (n)
        r.front(s, { kind: "damage", damage: n, horror: n, source: c.code });
      return true;
    }
    case DW.smite:
    case DW.izzie: {
      let enemy: string | undefined;
      if (c.code === DW.smite) {
        while (s.encounterDeck.length) {
          const code = s.encounterDeck.shift()!;
          if (card(code).type_code === "enemy") {
            enemy = code;
            break;
          }
          s.encounterDiscard.push(code);
        }
        if (!enemy) {
          r.removeHand(s, c.id);
          return true;
        }
      }
      r.removeHand(s, c.id, false);
      p.threats.push(c.code);
      const sites = s.locations
        .filter((l) => l.active)
        .map((l) => ({ l, n: r.distance(s, p.location, l.code) }));
      const farthest = Math.max(
        ...sites.filter((x) => Number.isFinite(x.n)).map((x) => x.n),
      );
      const choices = sites
        .filter((x) => x.n === farthest)
        .map(({ l }, i) => ({
          id: l.code,
          label: `${card(l.code).name} · ${i + 1}`,
          effects: [dwEffect("farthest", { code: enemy, target: l.code })],
        }));
      if (choices.length > 1)
        r.choice(s, card(c.code).name, "Choose a farthest location.", choices);
      else if (choices.length) r.front(s, ...choices[0].effects);
      return true;
    }
    case DW.curse:
    case DW.nightmares:
    case DW.chrono:
    case DW.injury:
      r.removeHand(s, c.id, false);
      p.threats.push(c.code);
      if (c.code === DW.nightmares)
        for (const a of p.assets) a.exhausted = true;
      return true;
    default:
      return false;
  }
}

export function dunwichPlayerEffect(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  switch (e.source) {
    case "farthest": {
      if (!e.code) p.flags["game_izzie_" + e.target] = true;
      else {
        const id = r.instance(s, e.code).id;
        p.flags["game_smite_" + id] = true;
        r.spawn(s, e.code, e.target!, id);
      }
      break;
    }
    case "zoey": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (!en) break;
      const cross = p.assets.find(
        (a) => a.code === DW.cross && !a.exhausted && !r.immune(en.code),
      );
      const choices: Choice[] = [];
      if (r.printedInvestigator(s) === DW.zoey) {
        const gain = dwEffect("resource");
        choices.push({ id: "gain", label: "Gain 1 resource", effects: [gain] });
        if (cross)
          choices.push({
            id: "both",
            label:
              "Gain 1 resource, then spend 1 and exhaust Zoey’s Cross to deal 1 damage",
            effects: [gain, dwEffect("cross", { id: en.id })],
          });
      }
      if (cross && p.resources)
        choices.push({
          id: "cross",
          label: "Spend 1 resource and exhaust Zoey’s Cross to deal 1 damage",
          effects: [dwEffect("cross", { id: en.id })],
        });
      if (choices.length)
        r.choice(
          s,
          "Zoey Samaras",
          `You are engaged with ${card(en.code).name}.`,
          [...choices, skip],
        );
      break;
    }
    case "resource":
      r.gainResources(s, p, 1);
      break;
    case "cross": {
      const cross = p.assets.find((a) => a.code === DW.cross && !a.exhausted);
      if (!cross || !p.resources) break;
      cross.exhausted = true;
      r.spend(s, 1);
      r.front(s, {
        kind: "enemyDamage",
        amount: 1,
        id: e.id,
        source: DW.cross,
      });
      break;
    }
    case "twins": {
      const n = e.amount ?? 0;
      if (n > p.resources) break;
      r.spend(s, n);
      r.equip(s, e.id!, n);
      break;
    }
    case "pete": {
      const a = p.assets.find((a) => a.id === e.id && a.exhausted);
      if (!a || !canReady(p) || p.flags.pete) break;
      r.choice(
        s,
        "Ashcan Pete",
        `Discard a card to ready ${card(a.code).name}.`,
        [
          ...r
            .discardable(s)
            .map((c) => ({
              id: c.id,
              label: card(c.code).name,
              effects: [dwEffect("ready", { id: a.id, target: c.id })],
            })),
          skip,
        ],
      );
      break;
    }
    case "ready": {
      const a = p.assets.find((a) => a.id === e.id && a.exhausted);
      if (a && canReady(p) && r.removeHand(s, e.target!)) {
        a.exhausted = false;
        p.flags.pete = true;
      }
      break;
    }
    case "rex": {
      const site = s.locations.find((l) => l.code === (e.target || p.location));
      if (site?.clues)
        r.choice(s, "Rex Murphy", "Discover a clue at your location?", [
          {
            id: "discover",
            label: "Discover 1 clue",
            effects: [{ kind: "discover", amount: 1, target: site.code }],
          },
          skip,
        ]);
      break;
    }
    case "trumpet": {
      const trumpet = p.assets.find(
        (a) => a.code === DW.trumpet && !a.exhausted,
      );
      const targets = r
        .survivors(s)
        .filter(
          (q) => q.horror > 0 && r.distance(s, p.location, q.location) <= 1,
        );
      if (trumpet && targets.length)
        r.choice(s, "Jim’s Trumpet", "Exhaust to heal 1 horror.", [
          ...targets.map((q) => ({
            id: q.code,
            label: card(q.code).name,
            effects: [
              dwEffect("playTrumpet", { id: trumpet.id, target: q.code }),
            ],
          })),
          skip,
        ]);
      break;
    }
    case "playTrumpet": {
      const a = p.assets.find((a) => a.id === e.id && !a.exhausted);
      if (a) {
        a.exhausted = true;
        r.front(s, { kind: "heal", actor: e.target, horror: 1 });
      }
      break;
    }
    case "sign": {
      const t = e.data!.test as Test;
      if (e.target === "skull") {
        const i = t.tokens.indexOf("elder_sign");
        if (i !== -1) {
          t.tokens[i] = "skull";
          t.modifier -= r.testTokenModifier(s, "elder_sign", p, t);
        }
      }
      if (e.target === "fail") {
        t.autoFail = true;
        t.rexDraw = true;
      }
      s.test = t;
      r.finishReveal(s, true);
      break;
    }
  }
}

export function dunwichSign(s: GameState, t: Test, r: Rules) {
  if (t.dwSign || !t.tokens.includes("elder_sign")) return false;
  const code = r.printedInvestigator(s);
  const jim = code === DW.jim;
  if (!jim && code !== DW.rex) return false;
  t.dwSign = true;
  s.test = null;
  const keep = dwEffect("sign", { data: { test: t } });
  r.choice(s, card(code).name, "Choose how to resolve the elder sign.", [
    { id: "keep", label: jim ? "Keep +1" : "Keep +2", effects: [keep] },
    {
      id: "replace",
      label: jim ? "Treat as a skull" : "Automatically fail and draw 3 cards",
      effects: [{ ...keep, target: jim ? "skull" : "fail" }],
    },
  ]);
  return true;
}
