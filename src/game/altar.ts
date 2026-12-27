import { card } from "./data";
import { hasTrait } from "./cards";
import { resourceBlocked } from "./dunwichEncounters";
import { ALTAR as A, ALTAR_PAIRS } from "./altarBoard";
import {
  awardStory,
  type ScholarControl,
  type ScholarRuntime,
} from "./dunwichScholar";
import type { Effect, GameState, Test } from "./types";

const effect = (source: string, extra: Partial<Effect> = {}): Effect => ({
  kind: "altar",
  source,
  ...extra,
});
const team = (s: GameState) => [s.player, ...s.companions];
const active = (s: GameState) => team(s).filter((p) => p.status === "active");
const site = (s: GameState, code = s.player.location) =>
  s.locations.find((l) => l.code === code)!;
const story = [A.zebulon, A.earl, "02040", "02061", "02080"];

// Six facedown searches. The board stores actual codes, so a save never
// reshuffles a site or changes which location connects to the chamber.
export function setupAltar(s: GameState, r: ScholarRuntime) {
  const sites = ALTAR_PAIRS.map((pair) => pair[Math.floor(r.random(s) * 2)]);
  const hidden = r.shuffle(s, [
    A.key,
    A.chamber,
    ...s.encounterDeck.splice(0, 4),
  ]);
  s.locations = s.locations.filter(
    (l) => sites.includes(l.code) || [A.commons, A.chamber].includes(l.code),
  );
  for (const l of s.locations) l.active = l.code !== A.chamber;
  const d = s.campaign.dunwich || {};
  const safe = Object.values(s.campaign.storyCards || {}).flat();
  if (d.armitageFate === "safe") safe.push("02040");
  if (d.riceRescued) safe.push("02061");
  if (d.morganRescued) safe.push("02080");
  s.altar = {
    under: Object.fromEntries(sites.map((code, i) => [code, hidden[i]])),
    potential: story.filter((c) => !safe.includes(c)),
    sacrificed: [],
    kidnapped: 0,
  };
}

export const altarFast = ["altarDraw", "altarKey"];
export const altarActions = [...altarFast, "altarShop", "altarChurch"];
export function altarControls(s: GameState): ScholarControl[] {
  if (!s.altar) return [];
  const p = s.player,
    at = p.location;
  const controls: ScholarControl[] = [];
  if (s.altar.under[at])
    controls.push({
      kind: "altarDraw",
      label: "Draw the hidden card · Fast",
      fast: true,
    });
  if (
    !s.altar.unlocked &&
    s.altar.chamberFrom &&
    p.assets.some((a) => a.code === A.key)
  )
    controls.push({
      kind: "altarKey",
      label: "Unlock the Hidden Chamber · Fast",
      fast: true,
    });
  if (at === A.shop)
    controls.push({
      kind: "altarShop",
      label: "Search the top 3 cards for an Item · 1 resource",
    });
  if (at === A.chapel)
    for (const c of p.hand)
      if (!card(c.code).subtype_code)
        controls.push({
          kind: "altarChurch",
          target: c.id,
          label: "Discard " + card(c.code).name + " · Gain 2 resources",
        });
  return controls;
}
export function altarBlocked(s: GameState, kind: string, target?: string) {
  const a = s.altar,
    p = s.player;
  if (
    !a ||
    !altarControls(s).some((c) => c.kind === kind && c.target === target)
  )
    return "This village ability is unavailable.";
  if (kind === "altarDraw" && site(s).clues > 0)
    return "Clear the clues here first.";
  if (kind === "altarKey" && a.chamberFrom !== p.location)
    return "Go to the location connected to the Hidden Chamber.";
  if (kind === "altarShop" && (!p.resources || !p.deck.length))
    return "You need 1 resource and a deck to search.";
  if (kind === "altarChurch" && resourceBlocked(s, p))
    return "You cannot gain resources here.";
  return null;
}
export function performAltar(s: GameState, kind: string, r: ScholarRuntime) {
  const a = s.altar!,
    p = s.player;
  switch (kind) {
    case "altarDraw": {
      const code = a.under[p.location];
      if (!code) return;
      delete a.under[p.location];
      s.flags.game_lastDeckLook = s.nextId;
      r.log(
        s,
        "The hidden card at " +
          card(p.location).name +
          " is " +
          card(code).name +
          ".",
        "story",
      );
      r.front(s, { kind: "revelation", code });
      break;
    }
    case "altarKey":
      p.assets = p.assets.filter((c) => c.code !== A.key);
      a.unlocked = true;
      r.log(
        s,
        "The key is attached to the Hidden Chamber. The door is unlocked.",
        "good",
      );
      break;
    case "altarShop":
      r.front(s, {
        kind: "searchFind",
        code: A.shop,
        data: { top: 3, trait: "Item" },
      });
      break;
    case "altarChurch":
      r.front(s, { kind: "gain", amount: 2 });
      break;
  }
}
function sacrifice(s: GameState, r: ScholarRuntime) {
  const a = s.altar!;
  if (!a.potential.length) return;
  const [taken] = a.potential.splice(
    Math.floor(r.random(s) * a.potential.length),
    1,
  );
  a.sacrificed.push(taken);
  r.log(
    s,
    "A potential sacrifice is placed facedown beneath the agenda deck.",
    "bad",
  );
}
export function advanceAltarAgenda(s: GameState, r: ScholarRuntime) {
  const a = s.altar!;
  for (let i = 0; i < a.kidnapped; i++) {
    sacrifice(s, r);
    s.encounterDiscard.push(A.kidnapped);
  }
  a.kidnapped = 0;
  if (s.agenda > 3) {
    s.agenda = 3;
    r.front(
      s,
      ...active(s).map((p) => ({
        kind: "perform",
        actor: p.code,
        title: "resign",
      })),
    );
  } else if (a.potential.length >= (s.agenda === 2 ? 3 : 2)) sacrifice(s, r);
}
export function advanceAltarAct(s: GameState, r: ScholarRuntime) {
  const chamber = site(s, A.chamber);
  if (s.act === 2) {
    if (!chamber.clues)
      r.finish(
        s,
        active(s).some((p) => p.assets.some((a) => a.code === "02140"))
          ? "altarR2"
          : "altarR3",
      );
    return;
  }
  if (!s.altar?.unlocked || !active(s).some((p) => p.location === A.chamber))
    return;
  s.act = 2;
  for (const l of s.locations)
    if (l.active && !l.revealed) r.revealLocation(s, l.code);
  // Resolve forced reveal effects before relocating clues and spawning Silas.
  r.front(s, effect("gather", { actor: "scenario" }));
}
export function sweepAltar(s: GameState, r: ScholarRuntime) {
  if (
    s.act !== 2 ||
    s.flags.game_altarCheck ||
    site(s, A.chamber).clues ||
    !s.enemies.some((e) => e.code === A.silas)
  )
    return;
  s.flags.game_altarCheck = true;
  r.front(s, { kind: "advanceAct", actor: "scenario" });
}
export function altarSymbol(s: GameState, token: string, hard: boolean) {
  if (token === "skull")
    return -Math.min(
      hard ? Infinity : 4,
      s.locations.filter((l) => l.active && !s.altar?.under[l.code]).length,
    );
  if (token === "cultist") return hard ? -4 : -2;
  if (token === "tablet") return hard ? -3 : -2;
  if (token === "elder_thing") return -3;
  return undefined;
}
export const altarTokens = (
  t: Test,
  hard: boolean,
  failed = false,
): Effect[] => {
  const result: Effect[] = [];
  for (const token of t.tokens) {
    if (token === t.defiance) continue;
    if (token === "cultist" && failed)
      result.push(effect("addClues", { amount: 1 }));
    if (token === "elder_thing" && hard !== failed) result.push(effect("doom"));
  }
  return result;
};
export function altarFailure(s: GameState, t: Test, hard: boolean): Effect[] {
  const effects = altarTokens(t, hard, true);
  if (t.kind === "investigate" && t.target === A.doomed)
    effects.push(effect("flip"));
  if (t.source === A.kidnapped) effects.push(effect("kidnap"));
  if (t.source === A.signs)
    effects.push(effect("addClues", { amount: team(s).length >= 3 ? 2 : 1 }));
  if (t.source === A.remains)
    effects.push({
      kind: "damage",
      horror: Math.abs(t.margin || 0),
      source: A.remains,
    });
  return effects;
}
export function encounterAltar(s: GameState, code: string, r: ScholarRuntime) {
  const a = s.altar!;
  switch (code) {
    case A.chamber:
      a.chamberFrom = s.player.location;
      site(s, A.chamber).active = true;
      r.log(
        s,
        "The Hidden Chamber is connected to " + card(a.chamberFrom).name + ".",
        "story",
      );
      break;
    case A.key:
      s.player.assets.push({
        ...r.instance(s, code),
        exhausted: false,
        damage: 0,
        horror: 0,
        uses: 0,
      });
      r.log(s, card(s.player.code).name + " takes control of the key.", "good");
      break;
    case A.kidnapped:
      r.choice(
        s,
        card(code).name,
        "Choose which skill to test.",
        (["willpower", "agility"] as const).map((skill) => ({
          id: skill,
          label: skill === "willpower" ? "Willpower (4)" : "Agility (4)",
          effects: [
            {
              kind: "test",
              source: code,
              skill,
              difficulty: 4,
              title: card(code).name,
            },
          ],
        })),
      );
      break;
    case A.song:
      r.choice(
        s,
        card(code).name,
        "Choose an investigator to take the Song. Their next damage is increased by 2.",
        active(s).map((p) => ({
          id: p.code,
          label: card(p.code).name,
          effects: [effect("song", { target: p.code })],
        })),
      );
      break;
    case A.signs:
    case A.remains:
      r.testStart(
        s,
        "treachery",
        code === A.signs ? "intellect" : "willpower",
        3,
        card(code).name,
        undefined,
        code,
      );
      break;
    case A.servant: {
      const empty = s.locations.filter(
        (l) =>
          l.active &&
          !active(s).some((p) => p.location === l.code) &&
          !s.enemies.some((e) => e.location === l.code),
      );
      if (!empty.length) s.encounterDiscard.push(code);
      else
        r.choice(
          s,
          card(code).name,
          "Choose an empty location.",
          empty.map((l) => ({
            id: l.code,
            label: card(l.code).name,
            effects: [effect("servant", { target: l.code })],
          })),
        );
      break;
    }
    default:
      return false;
  }
  return true;
}
export function resolveAltar(s: GameState, e: Effect, r: ScholarRuntime) {
  const a = s.altar!,
    p = s.player;
  switch (e.source) {
    case "gather": {
      let total = 0;
      for (const l of s.locations) {
        total += l.clues;
        l.clues = 0;
      }
      for (const owner of team(s)) {
        total += owner.clues;
        owner.clues = 0;
        if (owner.flags.game_coverUp) {
          total += Number(owner.flags.game_coverUp);
          owner.flags.game_coverUp = 0;
        }
        for (const asset of owner.assets)
          if (asset.code === A.powder) {
            total += asset.uses;
            asset.uses = 0;
          }
      }
      for (const en of s.enemies)
        if (en.clues) {
          total += en.clues;
          en.clues = 0;
        }
      site(s, A.chamber).clues = total;
      r.log(
        s,
        "All " + total + " clues in play move to the Hidden Chamber.",
        "story",
      );
      r.spawn(s, A.silas, A.chamber);
      break;
    }
    case "search": {
      const trait = e.code === A.church ? "Humanoid" : "Nightgaunt";
      const targets = [
        ...new Set(
          s.encounterDeck.filter(
            (c) => card(c).type_code === "enemy" && hasTrait(c, trait),
          ),
        ),
      ];
      if (!targets.length) {
        r.shuffle(s, s.encounterDeck);
        r.log(s, "There is no " + trait + " enemy in the encounter deck.");
      } else if (targets.length === 1)
        r.front(s, effect("spawn", { code: targets[0] }));
      else
        r.choice(
          s,
          card(e.code!).name,
          "Spawn a " + trait + " enemy at Village Commons.",
          targets.map((code) => ({
            id: code,
            label: card(code).name,
            effects: [effect("spawn", { code })],
          })),
        );
      break;
    }
    case "spawn": {
      const i = s.encounterDeck.indexOf(e.code!);
      if (i >= 0) {
        s.encounterDeck.splice(i, 1);
        r.spawn(s, e.code!, A.commons);
      }
      r.shuffle(s, s.encounterDeck);
      break;
    }
    case "servant":
      r.spawn(s, A.servant, e.target);
      break;
    case "findClue": {
      const sites = s.locations.filter(
        (l) => l.active && l.revealed && l.clues > 0 && l.code !== A.classroom,
      );
      if (sites.length)
        r.choice(s, card(A.servant).name, "Discover a clue at any location?", [
          ...sites.map((l) => ({
            id: l.code,
            label: card(l.code).name,
            effects: [{ kind: "discover", target: l.code, amount: 1 }],
          })),
          { id: "skip", label: "Decline", effects: [] },
        ]);
      break;
    }
    case "song":
      active(s)
        .find((x) => x.code === e.target)
        ?.threats.push(A.song);
      break;
    case "kidnap": {
      const allies = p.assets.filter((c) => hasTrait(c.code, "Ally"));
      if (!allies.length)
        r.front(s, { kind: "damage", source: A.kidnapped, damage: 2 });
      else
        r.choice(
          s,
          card(A.kidnapped).name,
          "Add one Ally to the potential sacrifices.",
          allies.map((c) => ({
            id: c.id,
            label: card(c.code).name,
            effects: [effect("takeAlly", { id: c.id })],
          })),
        );
      break;
    }
    case "takeAlly": {
      const ally = p.assets.find((c) => c.id === e.id);
      if (!ally) break;
      r.discardAsset(s, ally.id);
      p.discard = p.discard.filter((c) => c.id !== e.id);
      a.potential.push(ally.code);
      a.kidnapped++;
      const boundary = s.queue.find(
        (q) => q.kind === "endEncounter" && q.code === A.kidnapped,
      );
      if (boundary) boundary.data = { ...boundary.data, attached: true };
      r.log(
        s,
        card(ally.code).name +
          " is a potential sacrifice. Kidnapped! attaches to the agenda.",
        "bad",
      );
      break;
    }
    case "doom":
      r.placeDoom(s, s);
      r.log(s, "Place 1 doom on the current agenda.", "bad");
      break;
    case "flip":
      if (site(s, A.doomed).clues > 0) {
        site(s, A.doomed).clues--;
        const ruins = site(s, A.doomed);
        ruins.doom = (ruins.doom || 0) + 1;
        r.log(s, "A clue on the Burned Ruins flips to doom.", "bad");
      }
      break;
    case "addClues":
      site(s).clues += e.amount!;
      r.log(
        s,
        "Add " +
          e.amount +
          " clue" +
          (e.amount === 1 ? "" : "s") +
          " at " +
          card(p.location).name +
          ".",
        "bad",
      );
      break;
  }
}
export function finishAltar(s: GameState, result: string) {
  const a = s.altar!,
    d = (s.campaign.dunwich ??= {});
  const won = ["altarR1", "altarR2", "altarR3"].includes(result);
  d.altarResult = result;
  d.silasFate =
    result === "altarR1"
      ? "defeated"
      : result === "altarR2"
        ? "restored"
        : result === "altarR3"
          ? "banished"
          : "escaped";
  const sacrificed = won
    ? [...a.sacrificed]
    : [...a.sacrificed, ...a.potential];
  const survived = story.filter((c) => !sacrificed.includes(c));
  d.sacrificed = sacrificed;
  d.survived = survived;
  const cards = s.campaign.storyCards || {};
  for (const owner of Object.keys(cards))
    cards[owner] = cards[owner].filter((c) => !sacrificed.includes(c));
  if (won) {
    for (const c of survived) awardStory(s, s.leadInvestigator, c);
    awardStory(s, s.leadInvestigator, A.powder);
  }
  const names = sacrificed.length
    ? sacrificed.map((c) => card(c).name).join(", ")
    : "none";
  s.campaign.notes.push(
    "Silas Bishop was " +
      d.silasFate +
      ". Sacrificed to Yog-Sothoth — " +
      names +
      ".",
  );
}
