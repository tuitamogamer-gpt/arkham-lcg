import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
} from "./types";
import { card } from "./data";
import { hasTrait } from "./cards";
import { allyBlanked } from "./dunwichEncounters";
import { GLYPHS_NOTE } from "./progression";
import { P } from "./phantomBoard";
import type { ScholarRuntime } from "./dunwichScholar";

export const CS = {
  field: "03024",
  glyphs: "03025",
  stone: "03026",
  know: "03027",
  diagrams: "03108",
  ross: "03149",
  forewarned: "03150",
  reasoning: "03191",
  guiding: "03192",
  prophecy: "03193",
  eureka: "03231",
  shortcut: "03232",
  guidance: "03265",
  insight: "03266",
  memory: "03306",
  stone5: "03307",
};
export const cs = (source: string, values: Partial<Effect> = {}): Effect => ({
  kind: "scholar",
  source,
  ...values,
});
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((q) => q.status === "active");
const local = (s: GameState) =>
  active(s).filter((q) => q.location === s.player.location);
const here = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
const item = (code: string) =>
  card(code)?.type_code === "asset" && hasTrait(code, "Item");
const playersTurn = (s: GameState) =>
  s.phase === "investigation" &&
  active(s).some(
    (q) =>
      q.code === s.turnInvestigator &&
      !q.turnEnded &&
      (q.turnStarted || !s.window),
  );
const candidates = (s: GameState) =>
  local(s).filter(
    (q) => q.code !== s.player.code && !q.turnStarted && !q.turnEnded,
  );
const insights = (s: GameState) =>
  s.player.hand.filter(
    (c) =>
      !card(c.code).subtype_code &&
      (card(c.code).skill_intellect || 0) + (card(c.code).skill_wild || 0) > 0,
  );
const diagrams = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !hasTrait(en.code, "Elite") &&
      !card(en.code).text?.includes("immune to player card effects"),
  );
const diagramKey = (en: Enemy) => "diagrams_" + en.id;
export const diagramPenalty = (s: GameState, en: Enemy) =>
  Number(s.flags[diagramKey(en)] || 0);

export function scholarTurnEnd(s: GameState) {
  for (const l of s.locations) delete l.arcaneInsight;
  for (const k of Object.keys(s.flags))
    if (k.startsWith("diagrams_") || k.startsWith("insight_"))
      delete s.flags[k];
}
export const rossDiscount = (s: GameState, code: string) =>
  item(code) ? Number(here(s)?.rossDiscount || 0) : 0;
export const sponsors = (s: GameState, code: string) =>
  item(code)
    ? local(s).filter(
        (q) =>
          q !== s.player &&
          q.resources > 0 &&
          q.assets.some((a) => a.code === CS.ross) &&
          !allyBlanked(q, CS.ross) &&
          !q.threats.includes("12012"),
      )
    : [];
export const rossFunds = (s: GameState, code: string) =>
  sponsors(s, code).reduce((n, q) => n + q.resources, 0);
export function payRoss(s: GameState, code: string, cost: number) {
  if (!item(code)) return cost;
  const l = here(s);
  if (l?.rossDiscount) delete l.rossDiscount;
  // Free and discounted plays can still use the patron's resources.
  for (const q of sponsors(s, code)) {
    const contribution = Math.min(
      q.resources,
      Math.max(
        0,
        cost - s.player.resources,
        Number(s.player.flags.rossShare || 0),
      ),
    );
    q.resources -= contribution;
    cost -= contribution;
    delete s.player.flags.rossShare;
  }
  return Math.max(0, cost);
}
export const memoryCandidates = (s: GameState) =>
  [s.player, ...s.companions].flatMap((p) =>
    p.discard
      .filter(
        (c) =>
          card(c.code).type_code === "event" && hasTrait(c.code, "Insight"),
      )
      .map((c) => ({ owner: p, c })),
  );
export function recall(s: GameState, memory: Instance, id: string) {
  const from = memoryCandidates(s).find((x) => x.c.id === id);
  if (!from) return false;
  from.owner.discard = from.owner.discard.filter((c) => c.id !== id);
  (from.owner.removed ??= []).push(from.c);
  memory.code = from.c.code;
  s.player.flags["game_memory_" + memory.id] = true;
  return true;
}

function reasonOptions(s: GameState): Choice[] {
  const choices: Choice[] = [];
  for (const q of local(s)) {
    const name = card(q.code).name;
    if (q.horror)
      choices.push({
        id: q.code,
        label: name + " · heal 2 horror",
        effects: [{ kind: "healTarget", target: q.code, amount: 2 }],
      });
    for (const c of new Set(q.threats)) {
      if (!hasTrait(c, "Terror")) continue;
      const copies = c === P.chords && q.chords?.length ? q.chords : [0];
      copies.forEach((n, i) =>
        choices.push({
          id: q.code + c + (i ? "-" + i : ""),
          label:
            name +
            " · discard " +
            card(c).name +
            (n ? " · " + n + " remaining" : ""),
          effects: [cs("terror", { actor: q.code, code: c, amount: i })],
        }),
      );
    }
  }
  return choices;
}
interface Runtime extends ScholarRuntime {
  removeHand(s: GameState, id: string): unknown;
  moveDestinations(s: GameState): string[];
  sanity(s: GameState): number;
  engaged(s: GameState): Enemy[];
  immune(code: string): boolean;
}
export function scholarBlocked(s: GameState, code: string, r: Runtime) {
  switch (code) {
    case CS.diagrams:
      if (!playersTurn(s)) return "Play only during an investigator’s turn.";
      if (r.sanity(s) - s.player.horror < 5) return "Need 5 remaining sanity.";
      if (!diagrams(s).length) return "Choose a non-Elite enemy here.";
      break;
    case CS.stone:
    case CS.stone5:
      if (!local(s).some((q) => q.deck.length))
        return "No investigator here can search their deck.";
      break;
    case CS.guidance:
      if (!candidates(s).length)
        return "Another investigator here must still have their turn.";
      break;
    case CS.reasoning:
      if (!s.player.clues) return "You need at least 1 clue.";
      if (!reasonOptions(s).length) return "No horror or Terror here.";
  }
  return null;
}
export function scholarActivation(
  s: GameState,
  kind: string,
  id: string,
  r: Runtime,
) {
  const a = s.player.assets.find((a) => a.id === id);
  switch (kind) {
    case "shortcutMove": {
      const shortcut = here(s).attached?.find(
        (a) => a.code === CS.shortcut && a.id === id,
      );
      if (!shortcut || shortcut.exhausted)
        return "Choose a ready Shortcut here.";
      if (!r.moveDestinations(s).length)
        return "No accessible connecting location.";
      break;
    }
    case "translate":
      if (!insights(s).length) return "Discard a card with an intellect icon.";
      break;
    case "arcaneInsight":
      if (!playersTurn(s)) return "Only during an investigator’s turn.";
      if (!a?.uses || s.flags["insight_" + id])
        return "Spend 1 charge once per turn.";
      break;
    case "charlesRoss":
      if (!a || a.exhausted || allyBlanked(s.player, a.code))
        return "Charles Ross must be ready and active.";
      break;
  }
  return null;
}
export function scholarEffect(s: GameState, e: Effect, r: Runtime) {
  const p = s.player,
    l = here(s),
    a = p.assets.find((a) => a.id === e.id);
  switch (e.source) {
    case "translate":
      if (a && insights(s).length)
        r.choice(
          s,
          card(a.code).name,
          "Discard one intellect or wild icon card to place a secret.",
          insights(s).map((c) => ({
            id: c.id,
            label: card(c.code).name,
            effects: [cs("secret", { id: a.id, target: c.id })],
          })),
        );
      break;
    case "secret":
      if (!a || !e.target || !r.removeHand(s, e.target)) break;
      if (++a.uses >= 3) {
        r.discardAsset(s, a.id);
        if (!s.campaign.notes.includes(GLYPHS_NOTE))
          s.campaign.notes.push(GLYPHS_NOTE);
        r.log(s, GLYPHS_NOTE, "story");
        r.front(s, { kind: "gain", amount: 5 });
      }
      break;
    case "charlesRoss":
      if (a && !a.exhausted) {
        a.exhausted = true;
        l.rossDiscount = (l.rossDiscount || 0) + 1;
        r.log(s, "Charles Ross reduces the next Item here by 1 resource.");
      }
      break;
    case "arcaneInsight":
      if (a?.uses) {
        a.uses--;
        s.flags["insight_" + a.id] = true;
        const old = r.effectiveShroud(l);
        l.arcaneInsight = (l.arcaneInsight || 0) + 2;
        const t = s.queue.find((x) => x.kind === "resumeWindow")?.data
          ?.window as GameState["window"];
        if (t?.test?.kind === "investigate" && t.test.target === l.code)
          t.test.difficulty = Math.max(
            0,
            t.test.difficulty - old + r.effectiveShroud(l),
          );
        r.log(s, "Arcane Insight lowers shroud for this turn.");
      }
      break;
    case "shortcutMove": {
      const shortcut = l.attached?.find(
        (a) => a.code === CS.shortcut && a.id === e.id,
      );
      const to = r.moveDestinations(s);
      if (shortcut && to.length) {
        shortcut.exhausted = true;
        r.choice(
          s,
          card(shortcut.code).name,
          "Move to a connecting location.",
          to.map((target) => ({
            id: target,
            label: card(target).name,
            effects: [{ kind: "move", target }],
          })),
        );
      }
      break;
    }
    case "work":
      if (a && !a.exhausted && l.clues)
        r.choice(
          s,
          card(a.code).name,
          "Gain +2 skill value on your next test this phase?",
          [
            {
              id: "yes",
              label: "Exhaust Fieldwork",
              effects: [cs("boost", { id: a.id })],
            },
            { id: "skip", label: "Decline", effects: [] },
          ],
        );
      break;
    case "boost":
      if (a) {
        a.exhausted = true;
        const key = "fieldwork_" + s.phase;
        p.flags[key] = Number(p.flags[key] || 0) + 2;
      }
      break;
    case CS.diagrams: {
      const list = diagrams(s);
      if (list.length)
        r.choice(
          s,
          card(e.source).name,
          "Reduce fight and evade by 2 for the rest of this turn.",
          list.map((en) => ({
            id: en.id,
            label: card(en.code).name,
            effects: [cs("diagram", { id: en.id })],
          })),
        );
      break;
    }
    case "diagram": {
      const en = diagrams(s).find((en) => en.id === e.id);
      if (en) {
        s.flags[diagramKey(en)] = diagramPenalty(s, en) + 2;
        const pending = s.queue.find((q) => q.kind === "resumeWindow")?.data
          ?.window as GameState["window"];
        const t = pending?.test;
        if (t && t.target === en.id && ["fight", "evade"].includes(t.kind))
          t.difficulty = Math.max(0, t.difficulty - 2);
      }
      break;
    }
    case CS.guidance: {
      const list = candidates(s);
      if (list.length)
        r.choice(
          s,
          card(e.source).name,
          "Give another investigator one extra action this round.",
          list.map((q) => ({
            id: q.code,
            label: card(q.code).name,
            effects: [cs("action", { actor: q.code })],
          })),
        );
      break;
    }
    case "action":
      p.actions++;
      break;
    case CS.reasoning: {
      const list = reasonOptions(s);
      if (list.length)
        r.choice(
          s,
          card(e.source).name,
          "Choose an investigator and a benefit.",
          list,
        );
      break;
    }
    case "terror": {
      const i = p.threats.indexOf(e.code!);
      if (i >= 0) {
        p.threats.splice(i, 1);
        if (e.code === P.chords) p.chords?.splice(e.amount || 0, 1);
        if (card(e.code!).subtype_code) p.discard.push(r.instance(s, e.code!));
        else s.encounterDiscard.push(e.code!);
        r.log(s, card(p.code).name + " discards " + card(e.code!).name + ".");
      }
      break;
    }
    case CS.stone:
    case CS.stone5: {
      const list = local(s).filter((q) => q.deck.length);
      if (list.length)
        r.choice(
          s,
          card(e.source).name,
          "Choose an investigator to search their deck.",
          list.map((q) => ({
            id: q.code,
            label: card(q.code).name,
            effects: [
              cs("search", {
                actor: q.code,
                code: e.source,
                amount: e.source === CS.stone5 ? q.deck.length : 6,
              }),
            ],
          })),
        );
      break;
    }
    case "search": {
      const top = p.deck.slice(0, e.amount);
      if (top.length)
        r.choice(
          s,
          card(e.code!).name,
          card(p.code).name +
            " · draw one of " +
            top.length +
            " cards and shuffle the rest.",
          [...new Map(top.map((c) => [c.code, c])).values()].map((c) => ({
            id: c.id,
            label: card(c.code).name,
            detail: card(c.code).subname,
            effects: [{ kind: "searchDraw", id: c.id }],
          })),
        );
      break;
    }
    case CS.prophecy: {
      const list = r.engaged(s).filter((en) => !r.immune(en.code));
      if (list.length)
        r.choice(
          s,
          card(e.source).subname!,
          "Automatically evade an engaged enemy?",
          [
            ...list.map((en) => ({
              id: en.id,
              label: card(en.code).name,
              effects: [{ kind: "evadeEnemy", id: en.id }],
            })),
            { id: "skip", label: "Decline", effects: [] },
          ],
        );
      break;
    }
    case CS.forewarned:
      if (p.clues) {
        p.clues--;
        l.clues++;
        s.encounterDiscard.push(e.code!);
        r.log(s, "Forewarned cancels " + card(e.code!).name + ".", "good");
      }
      break;
  }
}
