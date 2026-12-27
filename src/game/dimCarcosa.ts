import { card } from "./data";
import { hasTrait } from "./cards";
import { DIM as D, city, stories, isHastur } from "./carcosaShores";
import type { CarcosaRules } from "./carcosaEncounters";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Skill,
  Test,
} from "./types";

type Rules = CarcosaRules & {
  clearDoom(s: GameState): void;
  discardable(s: GameState): Instance[];
  finish(s: GameState, result: string): void;
  groupClues(s: GameState, at?: string): number;
  locationClues(code: string, size: number): number;
  enemyFight(s: GameState, en: Enemy): number;
  enemyHealth(s: GameState, en: Enemy): number;
  survivors(s: GameState): Investigator[];
  elimination(s: GameState, status: "defeated"): void;
  permanent(code: string): boolean;
};
const eff = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const dim = (source: string, extra: Partial<Effect> = {}) =>
  eff("dim", { source, ...extra });
const world = (source: string, extra: Partial<Effect> = {}) =>
  dim(source, { actor: "scenario", ...extra });
const option = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const choose = (
  s: GameState,
  r: Rules,
  title: string,
  description: string,
  choices: Choice[],
) => {
  if (choices.length === 1) r.front(s, ...choices[0].effects);
  else if (choices.length) r.choice(s, title, description, choices);
};
const site = (s: GameState, code = s.player.location) =>
  s.locations.find((l) => l.code === code)!;
const part = (s: GameState, index: number) =>
  s.locations.find((l) => city[index].includes(l.code))!;
const king = (s: GameState) => s.enemies.find((en) => isHastur(en.code));
const mask = (s: GameState) => s.enemies.find((en) => en.code === D.mask);
const per = (s: GameState, n: number) => n * s.partyOrder.length;
const possessions = [D.traitor, D.torture, D.murder];
const noSanity = (s: GameState, p: Investigator, r: Rules) =>
  p.horror >= r.sanity(s, p);
const beyond = (s: GameState, p: Investigator, r: Rules) =>
  p.horror > 2 * r.sanity(s, p);
export const dimFastBlocked = (p: Investigator) =>
  D.depths.includes(p.location);
export const dimAllyBlocked = (p: Investigator, code: string) =>
  D.plains.includes(p.location) && hasTrait(code, "Ally");
export function setupDim(s: GameState, r: Rules) {
  const ledger = s.campaign.carcosa || {},
    doubt = Number(ledger.doubt || 0),
    conviction = Number(ledger.conviction || 0);
  s.dim = {
    version: doubt === conviction ? 1 : doubt > conviction ? 2 : 3,
    spent: [],
  };
  for (const p of [s.player, ...s.companions]) {
    // His weakness copy is set aside until act 1 calls for him.
    const stranger = p.deck.find((c) => c.code === D.mask);
    if (stranger) {
      p.deck = p.deck.filter((c) => c !== stranger);
      (p.removed ??= []).push(stranger);
    }
  }
  s.locations = s.locations.filter((l) =>
    city.some((group) => group[0] === l.code),
  );
  for (const l of s.locations) {
    l.active = l.revealed = true;
    l.clues = r.locationClues(l.code, s.partyOrder.length);
  }
  r.log(
    s,
    "All seven locations are in play. Horror may now exceed sanity.",
    "story",
  );
}
export function finishDim(s: GameState, result: string) {
  const ledger = (s.campaign.carcosa ??= {});
  if (!/^dimR[1-5]$/.test(result))
    result =
      Number(ledger.doubt || 0) > Number(ledger.conviction || 0)
        ? "dimR5"
        : "dimR4";
  s.campaign.result = result;
  ledger.hastur = result;
  ledger.secret = s.dim?.secret || false;
  s.campaign.notes.push(
    (
      {
        dimR1: "The Tattered King falls. The mask is silent at last.",
        dimR2: "The stories of the city undo the King in Yellow.",
        dimR3: "The Lord of Carcosa falls in battle.",
        dimR4: "The final curtain never falls. The city belongs to the King.",
        dimR5: "The city fades and leaves a question that no one can answer.",
      } as Record<string, string>
    )[result],
  );
}
export function dimSymbol(
  s: GameState,
  token: string,
  hard: boolean,
  p: Investigator,
  r: Rules,
) {
  if (token === "skull")
    return hard ? -p.horror || 0 : noSanity(s, p, r) ? -4 : -2;
  if (token === "cultist") return 0;
  if (token === "tablet" || token === "elder_thing") return hard ? -5 : -3;
}
export function dimFailure(
  s: GameState,
  token: string,
  p: Investigator,
  r: Rules,
  t = s.test,
) {
  if (
    !t ||
    !["fight", "evade"].includes(t.kind) ||
    !["elder_sign", "+1", "0", "-1"].includes(token)
  )
    return false;
  const en = king(s);
  return (
    en &&
    en.id === t.target &&
    en.code !== D.yellow &&
    !en.blanked &&
    noSanity(s, p, r)
  );
}
export function dimPrey(s: GameState, targets: Investigator[], r: Rules) {
  const remaining = (p: Investigator) => Math.max(0, r.sanity(s, p) - p.horror);
  const max = Math.max(...targets.map(remaining));
  return targets.filter((p) => remaining(p) === max);
}
export function dimEnemyPhase(s: GameState, r: Rules) {
  const en = king(s);
  if (en?.code === D.yellow && !en.exhausted && !en.blanked)
    r.front(
      s,
      ...r
        .survivors(s)
        .map((p) =>
          eff("attack", { actor: p.code, id: en.id, source: D.yellow }),
        ),
    );
}
export function dimLastClue(s: GameState, l: Location, r: Rules) {
  if (l.clues) return;
  if (D.ruins.includes(l.code))
    r.front(s, eff("damage", { damage: 1, source: l.code }));
  if (D.streets.includes(l.code)) r.front(s, dim("lose"));
}
/** An agenda's damage condition is independent of the mythos doom check.
 * Keep Hastur in play even on lethal damage until the Palace is read. */
export function dimSweep(s: GameState, r: Rules) {
  const x = s.dim;
  if (!x || s.status !== "playing" || s.test || s.decision || s.window) return;
  const victim = r
    .survivors(s)
    .find(
      (p) =>
        p.hand.some((c) => possessions.includes(c.code)) && beyond(s, p, r),
    );
  if (victim && !x.killing) {
    x.killing = victim.code;
    r.front(s, dim("kill", { actor: victim.code }));
    return;
  }
  if (s.act === 1 && !x.paid && r.groupClues(s) >= per(s, 2)) {
    x.paid = true;
    r.front(
      s,
      eff("payGroup", { actor: s.leadInvestigator, amount: per(s, 2) }),
      world("stranger"),
    );
    return;
  }
  const boss = king(s);
  if (s.act === 3 && boss && !x.tried) {
    if (s.agenda < 3 && boss.damage >= per(s, s.agenda === 1 ? 3 : 5)) {
      advanceDim(s, r);
      return;
    }
    if (s.agenda === 3 && x.secret && boss.damage >= r.enemyHealth(s, boss)) {
      s.enemies = s.enemies.filter((en) => en !== boss);
      r.finish(s, "dimR" + x.version);
    }
  }
}
export function advanceDim(s: GameState, r: Rules) {
  const x = s.dim!;
  if (x.tried) return;
  r.clearDoom(s);
  if (s.agenda === 1) {
    x.tried = [];
    r.front(s, dim("chooseMadness", { actor: s.leadInvestigator }));
    return;
  }
  if (s.agenda === 2) {
    s.agenda = 3;
    r.spawn(s, D.beast, D.palace);
    s.encounterDeck.push(...s.encounterDiscard.splice(0));
    r.shuffle(s, s.encounterDeck);
    r.log(
      s,
      "The Beast appears at the Palace. The encounter discard is shuffled back.",
      "bad",
    );
    return;
  }
  r.finish(s, "dimDefeat");
}
function madnessChoice(s: GameState, r: Rules) {
  const choices: Choice[] = [];
  for (const skill of ["willpower", "intellect"])
    if (!s.dim!.tried?.includes(skill))
      for (const p of r.survivors(s))
        choices.push(
          option(
            skill + "-" + p.code,
            card(p.code).name + " · " + skill + " (4)",
            dim("madness", { actor: p.code, target: skill }),
          ),
        );
  choices.push(
    option(
      "horror",
      "Each investigator takes 2 horror",
      ...r
        .survivors(s)
        .map((p) =>
          eff("damage", { actor: p.code, source: D.coils, horror: 2 }),
        ),
      world("drowns"),
    ),
  );
  choices.push(
    option(
      "doom",
      "Place 1 doom on the next agenda",
      world("drowns", { amount: 1 }),
    ),
  );
  r.choice(
    s,
    card(D.coils).name,
    "How will you break the cycle? A failed test rules out that option.",
    choices,
  );
}
function revealKing(s: GameState, r: Rules) {
  const stranger = mask(s),
    x = s.dim!;
  if (s.act !== 2 || !stranger) return;
  const at = stranger.location;
  s.enemies = s.enemies.filter((en) => en !== stranger);
  s.act = 3;
  if (x.version === 1) {
    const lead =
      r.survivors(s).find((p) => p.code === s.leadInvestigator) || s.player;
    lead.assets.push({
      ...r.instance(s, D.pallid),
      damage: 0,
      horror: 0,
      uses: 0,
      exhausted: false,
    });
    r.spawn(s, D.tattered, D.palace);
  } else if (x.version === 2) {
    // The act-deck code is an off-map anchor, never a location.
    s.enemies.push({
      ...r.instance(s, D.yellow),
      location: D.king,
      damage: 0,
      exhausted: false,
      engaged: false,
    });
    r.log(
      s,
      "Hastur is beside the act deck. Only stories can harm him.",
      "story",
    );
  } else r.spawn(s, D.lord, at);
}
export function dimEncounter(s: GameState, c: string, r: Rules) {
  const p = s.player;
  if (c === D.creature || c === D.winged)
    r.spawn(s, c, part(s, c === D.creature ? 4 : 1).code);
  else if (c === D.curse)
    r.testStart(
      s,
      "treachery",
      "willpower",
      noSanity(s, p, r) ? 5 : 3,
      card(c).name,
      undefined,
      c,
    );
  else if (c === D.realm) r.front(s, dim("realm", { amount: p.horror }));
  else if (c === D.final) {
    if (noSanity(s, p, r)) r.front(s, eff("doom", { amount: 2 }));
  } else return false;
  return true;
}
export const dimActions = [
  "dimStranger",
  "dimFlip",
  "dimExhaust",
  "dimTorture",
  "dimMurder",
];
type Action = {
  kind: string;
  label: string;
  target?: string;
  blocked?: string;
};
export function dimControls(s: GameState): Action[] {
  const x = s.dim;
  if (!x) return [];
  const actions: Action[] = [],
    p = s.player,
    at = p.location,
    boss = king(s);
  if (
    s.act === 2 &&
    x.version === 1 &&
    p.code === s.leadInvestigator &&
    mask(s)?.location === at
  )
    actions.push({
      kind: "dimStranger",
      label: "Face the stranger · 3 actions",
    });
  if (s.act === 3 && !x.spent.includes(at)) {
    const blocked = site(s).clues
      ? "Clear this location first."
      : at === D.palace && (boss?.damage || 0) < per(s, 5)
        ? "Hastur needs " + per(s, 5) + " damage."
        : undefined;
    actions.push({
      kind: "dimFlip",
      target: at,
      label: "Flip " + card(at).name + " · remove all investigators’ clues",
      blocked,
    });
  }
  if (boss?.code === D.yellow && !boss.exhausted)
    actions.push({
      kind: "dimExhaust",
      label: "Exhaust Hastur · willpower against fight",
    });
  if (p.hand.some((c) => c.code === D.torture))
    actions.push({
      kind: "dimTorture",
      label: "Discard Possession · spend 5 resources",
      blocked: p.resources < 5 ? "You need 5 resources." : undefined,
    });
  if (p.hand.some((c) => c.code === D.murder))
    for (const q of [p, ...s.companions].filter(
      (q) => q.status === "active" && q.location === at,
    ))
      actions.push({
        kind: "dimMurder",
        target: q.code,
        label: "Discard Possession · deal 2 damage to " + card(q.code).name,
      });
  return actions;
}
export function dimAction(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: Rules,
) {
  const p = s.player,
    boss = king(s);
  if (kind === "dimStranger") revealKing(s, r);
  else if (kind === "dimExhaust" && boss)
    r.testStart(
      s,
      "ability",
      "willpower",
      r.enemyFight(s, boss),
      "Exhaust Hastur",
      boss.id,
      D.yellow,
    );
  else if (kind === "dimFlip" && target === p.location) {
    for (const q of r.survivors(s)) q.clues = 0;
    const story = stories[target];
    const attacks = s.enemies
      .filter(
        (en) =>
          en.code === D.creature &&
          !en.exhausted &&
          !en.blanked &&
          (en.location === target ||
            r.availableConnections(s, en.location).includes(target)),
      )
      .flatMap((en) =>
        r
          .survivors(s)
          .filter((q) => q.location === target)
          .map((q) =>
            eff("attack", { id: en.id, actor: q.code, source: D.creature }),
          ),
      );
    r.front(
      s,
      ...attacks,
      dim("story", { code: story, target }),
      world("wings", { target }),
    );
  } else if (kind === "dimTorture" || kind === "dimMurder") {
    const code = kind === "dimMurder" ? D.murder : D.torture;
    const copy = p.hand.find((c) => c.code === code);
    if (!copy) return;
    if (code === D.torture) p.resources -= 5;
    r.front(
      s,
      ...(code === D.murder
        ? [eff("damage", { actor: target, damage: 2, source: code })]
        : []),
      dim("discard", { actor: p.code, id: copy.id }),
    );
  }
}
const harm = (s: GameState, n: number, code: string) =>
  world("hit", { amount: per(s, n), code });
const healAll = (s: GameState, r: Rules, n: number) =>
  r.survivors(s).map((p) => eff("heal", { horror: n, actor: p.code }));
function replaceLocation(s: GameState, old: string, r: Rules) {
  if (!s.dim!.spent.includes(old)) s.dim!.spent.push(old);
  const row = city.find((group) => group.includes(old))!;
  const code = row[row.indexOf(old) + 1];
  if (!code) return;
  const l = site(s, old);
  l.code = code;
  l.clues = Math.max(l.clues, r.locationClues(code, s.partyOrder.length));
  for (const entity of [s.player, ...s.companions, ...s.enemies])
    if (entity.location === old) entity.location = code;
  for (const e of s.queue)
    if (e.kind === "dim" && e.source === "wings" && e.target === old)
      e.target = code;
  r.log(
    s,
    card(code).name +
      " is replaced. Clues are restored and attachments stay on the location.",
    "story",
  );
}
const enemyOptions = (
  s: GameState,
  source: string,
  filter: (en: Enemy) => boolean = () => true,
) =>
  s.enemies
    .filter(filter)
    .map((en) =>
      option(
        en.id,
        card(en.code).name + " · " + card(en.location).name,
        world(source, { id: en.id }),
      ),
    );
function resolveStory(s: GameState, story: string, location: string, r: Rules) {
  r.log(s, card(location).name + " · " + card(story).name, "story");
  const end = world("replace", { target: location });
  const exhaust = world("rest", { id: king(s)?.id });
  switch (story) {
    case "03325b":
    case "03329d":
      r.front(s, harm(s, 1, story), exhaust, end);
      break;
    case "03326b":
      r.front(s, ...healAll(s, r, 3), dim("stars"), end);
      break;
    case "03326d":
      r.front(s, harm(s, 2, story), end);
      break;
    case "03327b":
      r.front(s, ...healAll(s, r, 3), end);
      break;
    case "03327d":
      r.front(s, end);
      r.choice(
        s,
        card(story).name,
        "Exhaust an enemy and disengage it, or heal yourself.",
        [
          ...enemyOptions(s, "rest"),
          option("heal", "Heal 5 horror", eff("heal", { horror: 5 })),
        ],
      );
      break;
    case "03327f":
      r.front(s, harm(s, 1, story), end);
      break;
    case "03328b":
    case "03328d":
    case "03328f": {
      const skill =
        story === "03328b"
          ? "intellect"
          : story === "03328d"
            ? "combat"
            : "willpower";
      r.testStart(
        s,
        "story",
        skill,
        skill === "intellect" ? 3 : skill === "combat" ? 2 : 1,
        card(story).name,
        location,
        story,
      );
      break;
    }
    case "03329b":
      r.front(s, ...healAll(s, r, 5), end);
      break;
    case "03330b":
      r.choice(s, card(story).name, "Make your choice.", [
        option("wait", "Step back. You can return later."),
        option(
          "push",
          "Take 2 horror and deal " + per(s, 2) + " damage to Hastur",
          eff("damage", { horror: 2, source: story }),
          harm(s, 2, story),
          end,
        ),
      ]);
      break;
    case "03331b":
      s.dim!.secret = s.player.code;
      r.log(
        s,
        card(s.player.code).name +
          " knows the secret. Hastur can now be defeated.",
        "good",
      );
      replaceLocation(s, location, r);
      break;
  }
}
export function dimTestEffects(
  s: GameState,
  t: Test,
  success: boolean,
  hard: boolean,
  r: Rules,
) {
  const effects: Effect[] = [];
  const p = s.player,
    source = t.source,
    actor = p.code;
  if (source === D.coils)
    effects.push(
      success
        ? world("drowns")
        : dim("chooseMadness", { actor: s.leadInvestigator }),
    );
  if (source === D.curse && !success)
    effects.push(
      eff("damage", { actor, source, damage: beyond(s, p, r) ? 4 : 2 }),
    );
  if (source === D.yellow && success)
    effects.push(world("rest", { id: king(s)?.id }));
  if (source === "03328b" || source === "03328d" || source === "03328f") {
    if (source === "03328b") {
      if (!success)
        effects.push(
          eff("damage", {
            actor,
            source,
            horror: Math.max(0, -(t.margin || 0)),
          }),
        );
      effects.push(harm(s, 1, source));
    } else if (source === "03328d" && success)
      effects.push(world("rest", { id: king(s)?.id }));
    else if (source === "03328f" && success && (t.margin || 0) > 0)
      effects.push(...healAll(s, r, t.margin!));
    effects.push(world("replace", { target: t.target }));
  }
  for (const token of t.tokens)
    if (token !== t.defiance) {
      if (!success && token === "cultist")
        effects.push(
          eff("damage", { actor, source: D.scenario, horror: hard ? 2 : 1 }),
        );
      if (!success && token === "tablet" && king(s)) site(s).clues++;
      if (
        token === "elder_thing" &&
        ["fight", "evade"].includes(t.kind) &&
        s.enemies.some(
          (en) =>
            en.id === t.target &&
            (hasTrait(en.code, "Monster") || hasTrait(en.code, "Ancient One")),
        )
      )
        effects.push(dim("lose", { actor }));
    }
  return effects;
}
function realm(s: GameState, r: Rules, left: number, started: boolean) {
  const available = [
    ...r.discardable(s),
    ...s.player.assets.filter(
      (a) =>
        !r.permanent(a.code) &&
        card(a.code).type_code === "asset" &&
        ![D.pallid, "03009", "03009b"].includes(a.code),
    ),
  ];
  const options = available.map((c) => {
    const cost = card(c.code).cost || 0;
    const zone = s.player.assets.some((a) => a.id === c.id) ? "play" : "hand";
    return option(
      c.id,
      card(c.code).name + " · " + zone + " · " + cost,
      dim("realmDiscard", {
        id: c.id,
        amount: Math.max(0, left - cost),
        target: zone,
      }),
    );
  });
  if (!left)
    options.push(
      option(
        "none",
        "Discard nothing and take 2 horror",
        eff("damage", { source: D.realm, horror: 2 }),
      ),
    );
  if (options.length)
    choose(
      s,
      r,
      card(D.realm).name,
      "Discard at least " + left + " more printed resource cost.",
      options,
    );
  else if (!started) r.front(s, eff("damage", { source: D.realm, horror: 2 }));
}
export function resolveDim(s: GameState, e: Effect, r: Rules) {
  const x = s.dim!;
  if (!x) return;
  const p = s.player;
  switch (e.source) {
    case "kill":
      delete x.killing;
      if (beyond(s, p, r) && p.hand.some((c) => possessions.includes(c.code))) {
        if (!(s.campaign.killed ??= []).includes(p.code))
          s.campaign.killed.push(p.code);
        r.log(s, "Possession kills " + card(p.code).name + ".", "bad");
        r.elimination(s, "defeated");
      }
      break;
    case "chooseMadness":
      madnessChoice(s, r);
      break;
    case "madness":
      x.tried!.push(e.target!);
      r.testStart(
        s,
        "agenda",
        e.target as Skill,
        4,
        card(D.coils).name,
        undefined,
        D.coils,
      );
      break;
    case "drowns":
      delete x.tried;
      s.agenda = 2;
      if (e.amount) r.placeDoom(s, s, e.amount);
      r.log(s, "Madness Drowns enters play. Hastur gets +1 fight.", "story");
      break;
    case "stranger": {
      if (s.act !== 1) break;
      s.act = 2;
      r.spawn(s, D.mask, D.palace);
      const en = mask(s);
      if (en) delete en.owner;
      r.log(
        s,
        card(D.search[x.version - 1]).name +
          " · investigators cannot discover clues during this act.",
        "story",
      );
      break;
    }
    case "king":
      if (x.version === 2 && mask(s)?.location === p.location) revealKing(s, r);
      break;
    case "kingDamage":
      if (x.version === 3) revealKing(s, r);
      break;
    case "discard": {
      const copy = r.removeHand(s, e.id!, false);
      if (copy) s.encounterDiscard.push(copy.code);
      break;
    }
    case "lose":
      p.actions = Math.max(0, p.actions - 1);
      break;
    case "story":
      resolveStory(s, e.code!, e.target!, r);
      break;
    case "replace":
      replaceLocation(s, e.target!, r);
      break;
    case "stars":
      choose(
        s,
        r,
        "Stars of Aldebaran",
        "Deal 4 damage to an enemy other than Hastur.",
        enemyOptions(s, "starsHit", (en) => !isHastur(en.code)),
      );
      break;
    case "starsHit":
      r.front(s, eff("enemyDamage", { id: e.id, amount: 4, code: "03326b" }));
      break;
    case "hit": {
      const boss = king(s);
      if (boss)
        r.front(
          s,
          eff("enemyDamage", { id: boss.id, amount: e.amount, code: e.code }),
        );
      break;
    }
    case "rest": {
      const en = s.enemies.find((en) => en.id === e.id);
      if (en) {
        en.exhausted = true;
        en.engaged = false;
        delete en.engagedWith;
      }
      break;
    }
    case "wings": {
      const en = s.enemies.find(
        (en) =>
          en.code === D.winged && !en.blanked && !en.engaged && !en.exhausted,
      );
      if (!en) break;
      const d = r.distance(s, en.location, e.target!);
      const steps = r
        .availableConnections(s, en.location)
        .filter(
          (c) =>
            !r.barricaded(s, en, c) && r.distance(s, c, e.target!) === d - 1,
        );
      choose(
        s,
        r,
        card(D.winged).name,
        "Move once toward the flipped location.",
        steps.map((c) =>
          option(
            c,
            card(c).name,
            eff("enemyMove", { id: en.id, target: c, source: D.winged }),
          ),
        ),
      );
      break;
    }
    case "realm":
      realm(s, r, e.amount || 0, !!e.data?.started);
      break;
    case "realmDiscard":
      if (e.amount)
        r.front(s, dim("realm", { amount: e.amount, data: { started: true } }));
      if (e.target === "hand") r.removeHand(s, e.id!);
      else r.discardAsset(s, e.id!);
      break;
  }
}
