import { card } from "./data";
import { CI, roleLegal } from "./carcosaInvestigators";
import { ROLES } from "./carcosaDecks";
import { usesKind, hasTrait } from "./cards";
import type {
  Choice,
  Effect,
  GameState,
  Instance,
  Investigator,
  Test,
  Enemy,
} from "./types";
type Rules = typeof import("./engine").peopleRules;
const effect = (kind: string, args: Partial<Effect> = {}): Effect => ({
  kind,
  ...args,
});
export const person = (source: string, args: Partial<Effect> = {}): Effect =>
  effect("carcosaPerson", { source, ...args });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const skip = option("skip", "Decline");
const charged = (p: Investigator) =>
  p.assets.filter((a) => usesKind(a.code) === "charges");
export const ghoulsLock = (s: GameState, p = s.player) =>
  s.enemies.some(
    (en) => en.code === CI.ghouls && !en.blanked && en.engagedWith === p.code,
  );
export const PEOPLE_FAST = [
  "switchRole",
  "spiritSpeaker",
  "angerSpirits",
  "sophie",
];
export function peopleActions(s: GameState) {
  const p = s.player;
  const list: { kind: string; label: string; target?: string }[] = [];
  if (p.code === CI.lola)
    list.push({
      kind: "switchRole",
      label: "Switch role · " + (p.role || "neutral"),
    });
  if (p.code === CI.sefina)
    for (const c of p.beneath || [])
      list.push({
        kind: "artistDraw",
        target: c.id,
        label: "Draw stored " + card(c.code).name,
      });
  if (p.assets.some((a) => a.code === CI.speaker))
    list.push({
      kind: "spiritSpeaker",
      label: "Spirit-Speaker · convert charges or retrieve",
    });
  if (p.threats.includes(CI.spirits))
    for (const a of p.assets.filter(
      (a) => hasTrait(a.code, "Spell") && usesKind(a.code) === "charges",
    ))
      list.push({
        kind: "angerSpirits",
        label:
          "Move a charge from " +
          card(a.code).name +
          " · " +
          Number(p.flags.game_spirits || 0) +
          "/4",
        target: a.id,
      });
  if (p.code === CI.mark && s.window?.actor === p.code && s.window.test)
    list.push({
      kind: "sophie",
      label: "Sophie · take 1 direct damage for +2",
    });
  return list;
}
export function checkPerson(s: GameState, kind: string, target?: string) {
  const p = s.player;
  if (kind === "switchRole")
    return p.code === CI.lola && !p.flags.lola
      ? null
      : "Switch once per round.";
  if (kind === "artistDraw")
    return p.code === CI.sefina && p.beneath?.some((c) => c.id === target)
      ? null
      : "Choose a stored event.";
  if (kind === "sophie")
    return p.code === CI.mark &&
      s.window?.actor === p.code &&
      s.window.test &&
      p.assets.some((a) => a.code === CI.sophie)
      ? null
      : "Use Sophie during your test.";
  if (kind === "spiritSpeaker")
    return p.assets.some((a) => a.code === CI.speaker && !a.exhausted) &&
      charged(p).length
      ? null
      : "Ready Spirit-Speaker and choose an asset using charges.";
  if (kind === "angerSpirits")
    return p.threats.includes(CI.spirits) &&
      charged(p).some(
        (a) =>
          a.id === target &&
          !a.exhausted &&
          a.uses &&
          hasTrait(a.code, "Spell"),
      )
      ? null
      : "Exhaust a Spell with charges.";
}
export function drawCarcosaWeakness(s: GameState, c: Instance, r: Rules) {
  const p = s.player;
  switch (c.code) {
    case CI.shock:
      r.removeHand(s, c.id);
      if (p.damage >= 2)
        r.front(
          s,
          effect("damage", {
            horror: Math.floor(p.damage / 2),
            source: c.code,
          }),
        );
      return true;
    case CI.sign:
    case CI.king:
    case CI.spirits:
      r.removeHand(s, c.id, false);
      p.threats.push(c.code);
      return true;
    case CI.stars: {
      r.removeHand(s, c.id, false);
      if (p.beneath?.length) {
        const [lost] = p.beneath.splice(
          Math.floor(r.random(s) * p.beneath.length),
          1,
        );
        (p.removed ??= []).push(lost);
        r.log(s, card(lost.code).name + " is removed from the game.", "bad");
      } else
        r.front(s, effect("damage", { source: c.code, damage: 1, horror: 1 }));
      if (p.deck.length >= 5) {
        p.deck.push(c);
        r.shuffle(s, p.deck);
      } else p.discard.push(c);
      return true;
    }
    case CI.crisis: {
      r.removeHand(s, c.id);
      for (const a of [...p.assets])
        if (card(a.code).faction_code === p.role) r.discardAsset(s, a.id);
      const top = p.deck.shift();
      if (top) p.discard.push(top);
      const role =
        top && !card(top.code).subtype_code
          ? card(top.code).faction_code
          : "neutral";
      p.role = ROLES.includes(role) ? role : "neutral";
      r.log(s, "Crisis of Identity · switch to " + p.role + ".", "bad");
      return true;
    }
    case CI.zealous:
      r.removeHand(s, c.id);
      r.front(s, effect("encounter"), effect("encounter"));
      return true;
    case CI.ghouls:
      r.removeHand(s, c.id, false);
      r.spawn(s, c.code, p.location, c.id, true);
      return true;
    case CI.thing: {
      r.removeHand(s, c.id, false);
      const sites = s.locations
        .filter((l) => l.active)
        .map((l) => ({ l, n: r.distance(s, p.location, l.code) }))
        .filter((x) => Number.isFinite(x.n));
      const max = Math.max(...sites.map((x) => x.n));
      const options = sites
        .filter((x) => x.n === max)
        .map(({ l }) =>
          option(
            l.code,
            card(l.code).name,
            person("thing", { target: l.code, id: c.id }),
          ),
        );
      if (options.length > 1)
        r.choice(s, card(c.code).name, "Choose a farthest location.", options);
      else r.spawn(s, c.code, options[0]?.id || p.location, c.id, true);
      return true;
    }
  }
  return false;
}
export function peopleEffects(s: GameState, e: Effect, r: Rules) {
  const p = s.player;
  const key = e.source;
  const a = p.assets.find((a) => a.id === e.id);
  const title = (c: string) => card(c).name;
  const choose = (
    c: string,
    note: string,
    options: Choice[],
    optional = true,
  ) => {
    if (options.length)
      r.choice(s, title(c), note, optional ? [...options, skip] : options);
  };
  switch (key) {
    case "thing":
      r.spawn(s, CI.thing, e.target, e.id, true);
      break;
    case "switchRole":
    case "improv":
    case "roleSign":
      choose(
        CI.lola,
        "Choose a different role.",
        ROLES.filter((t) => t !== p.role).map((t) =>
          option(t, t, person("role", { target: t, title: key })),
        ),
        key === "roleSign",
      );
      break;
    case "role":
      p.role = e.target;
      if (e.title === "switchRole") p.flags.lola = true;
      if (e.title === "improv") {
        p.flags.improv = true;
        r.front(s, effect("draw"));
      }
      r.log(s, "Lola switched to " + p.role + ".");
      break;
    case "artistSign":
      choose(
        CI.sefina,
        "Draw a stored event?",
        (p.beneath || []).map((c) =>
          option(c.id, title(c.code), person("artistDraw", { target: c.id })),
        ),
      );
      break;
    case "artistDraw": {
      const i = p.beneath?.findIndex((c) => c.id === e.target) ?? -1;
      if (i >= 0) r.receiveDraw(s, p.beneath!.splice(i, 1), false);
      break;
    }
    case "spiritSpeaker":
      choose(
        CI.speaker,
        "Exhaust Spirit-Speaker and choose an effect.",
        charged(p).flatMap((c) => [
          option(
            "return" + c.id,
            "Return " + title(c.code) + " to hand",
            person("retrieve", { id: c.id }),
          ),
          option(
            "convert" + c.id,
            "Discard " + title(c.code) + " for " + c.uses + " resources",
            person("convert", { id: c.id }),
          ),
        ]),
      );
      break;
    case "retrieve":
    case "convert": {
      const speaker = p.assets.find(
        (a) => a.code === CI.speaker && !a.exhausted,
      );
      if (!speaker || !a) break;
      speaker.exhausted = true;
      if (key === "convert") {
        r.gainResources(s, p, a.uses);
        r.discardAsset(s, a.id);
      } else {
        for (const attachment of p.assets.filter((c) => c.attachedTo === a.id))
          r.discardAsset(s, attachment.id);
        p.assets = p.assets.filter((x) => x.id !== a.id);
        p.hand.push({ id: a.id, code: a.code });
      }
      break;
    }
    case "angerSpirits": {
      const spell = p.assets.find((a) => a.id === e.target);
      if (!spell || spell.exhausted || !spell.uses) break;
      spell.exhausted = true;
      spell.uses--;
      p.flags.game_spirits = Number(p.flags.game_spirits || 0) + 1;
      break;
    }
    case "charge": {
      const opts = charged(p).map((c) =>
        option(c.id, title(c.code), person("addCharge", { id: c.id })),
      );
      if (opts.length === 1) r.front(s, ...opts[0].effects);
      else choose(CI.akachi, "Add one charge.", opts, false);
      break;
    }
    case "addCharge":
      if (a) a.uses++;
      break;
    case "yorick": {
      if (p.flags.yorick || ghoulsLock(s)) break;
      const options = p.discard
        .filter(
          (c) =>
            card(c.code).type_code === "asset" && r.fromDiscardAllowed(s, c),
        )
        .map((c) =>
          option(
            c.id,
            title(c.code) + " · " + r.playCost(c.code, s) + " resources",
            person("playDiscard", { id: c.id }),
          ),
        );
      choose(CI.yorick, "Play an asset from your discard pile?", options);
      break;
    }
    case "playDiscard": {
      if (p.flags.yorick || ghoulsLock(s)) break;
      const i = p.discard.findIndex((c) => c.id === e.id);
      if (i < 0 || !r.fromDiscardAllowed(s, p.discard[i])) break;
      const [c] = p.discard.splice(i, 1);
      p.hand.push(c);
      p.flags.yorick = true;
      r.payCost(s, c.code);
      r.equip(s, c.id);
      break;
    }
    case "yorickSign":
      if (!ghoulsLock(s))
        choose(
          CI.yorick,
          "Return a discarded card to your hand.",
          p.discard.map((c) =>
            option(c.id, title(c.code), person("reclaim", { id: c.id })),
          ),
          false,
        );
      break;
    case "reclaim": {
      const i = p.discard.findIndex((c) => c.id === e.id);
      if (i >= 0 && !ghoulsLock(s)) p.hand.push(...p.discard.splice(i, 1));
      break;
    }
    case "bury":
      if (
        p.hand.some((c) => c.id === e.id) &&
        e.code &&
        (s.encounterDiscard.includes(e.code) || s.victory.includes(e.code))
      )
        choose(
          CI.bury,
          "Add " +
            title(e.code) +
            " and Bury Them Deep to the victory display?",
          [
            option(
              "bury",
              "Bury the enemy",
              person("buried", { code: e.code, id: e.id }),
            ),
          ],
        );
      break;
    case "buried": {
      if (!e.code || !e.id || !r.removeHand(s, e.id, false)) break;
      const i = s.encounterDiscard.lastIndexOf(e.code);
      if (i >= 0) s.victory.push(...s.encounterDiscard.splice(i, 1));
      s.victory.push(CI.bury);
      break;
    }
    case "front": {
      const en = s.enemies.find((x) => x.id === e.id);
      if (p.damage > 0 && en && !r.immune(en.code)) {
        p.damage--;
        r.enemyDamage(s, en.id, 1);
      }
      break;
    }
    case "mindDraw":
      if (a && !a.exhausted)
        choose(CI.mind, "Exhaust Analytical Mind and draw a card?", [
          option("draw", "Draw one card", person("mindExhaust", { id: a.id })),
        ]);
      break;
    case "mindExhaust":
      if (a && !a.exhausted) {
        a.exhausted = true;
        r.front(s, effect("draw"));
      }
      break;
    case "minhBoost":
      if (!p.flags["minh_" + e.target])
        choose(
          CI.minh,
          "Add a wild icon to one of " + title(e.target!) + "’s commitments?",
          (e.data!.cards as Instance[]).map((c) =>
            option(
              c.id,
              title(c.code),
              person("addWild", { id: c.id, target: e.target }),
            ),
          ),
        );
      break;
    case "addWild": {
      const t = s.queue.find(
        (x) => x.kind === "carcosaPerson" && x.source === "reopen",
      )?.data?.test as Test | undefined;
      if (t && e.id) {
        (t.minhWild ??= []).push(e.id);
        p.flags["minh_" + e.target] = true;
      }
      break;
    }
    case "reopen": {
      const test = e.data!.test as Test;
      r.openWindow(s, {
        timing: "beforeToken",
        title: "Before revealing the chaos token",
        actor: p.code,
        test,
      });
      break;
    }
    case "returnSkill":
      choose(
        CI.minh,
        "Return a committed skill to its owner after this test?",
        (e.data!.cards as Instance[]).map((c) =>
          option(c.id, title(c.code), person("saveSkill", { id: c.id })),
        ),
      );
      break;
    case "saveSkill":
      if (e.id) r.leaveLimbo(s, [e.id], false);
      break;
    case "discardKing":
      if (p.threats.includes(CI.king))
        choose(CI.king, "You committed at least six matching icons.", [
          option(
            "discard",
            "Discard The King in Yellow",
            effect("removeThreat", { code: CI.king }),
          ),
        ]);
      break;
  }
}
