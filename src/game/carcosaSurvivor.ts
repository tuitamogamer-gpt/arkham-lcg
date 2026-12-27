import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Skill,
  Test,
} from "./types";
import type { TrainAction } from "./dunwichTrain";
import { hasTrait } from "./cards";
import { card } from "./data";
import { allyBlanked } from "./dunwichEncounters";
import {
  chanceTargets,
  fieldEffect,
  type FieldRules,
} from "./dunwichFieldwork";

export const CARCOSA_SURVIVOR = {
  lantern: "03036",
  shovel: "03037",
  spot: "03038",
  resourceful: "03039",
  keepsake: "03114",
  flight: "03155",
  will: "03156",
  luck: "03157",
  labranche: "03198",
  snare: "03199",
  waylay: "03237",
  chance: "03238",
  fight: "03272",
  true: "03273",
  paper: "03313",
  infighting: "03314",
};
const V = CARCOSA_SURVIVOR;
export type CarcosaSurvivorRules = FieldRules & {
  enemyEvade(s: GameState, en: Enemy): number;
  immune(code: string): boolean;
  discardAttachment(s: GameState, id: string): void;
  discardAsset(s: GameState, id: string): void;
  printedAloof(code: string): boolean;
  houseAloof(s: GameState, code: string): boolean;
  sameOldThings(s: GameState): { id: string; uses: number }[];
  playCost(code: string, s?: GameState, x?: number): number;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
};
export const survivorKinds = [
  "lanternHit",
  "shovelClue",
  "madameDraw",
  "madameResource",
];
export const survivorFast = ["madameDraw", "madameResource"];
const eff = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const survivorPlay = (source: string, extra: Partial<Effect> = {}) =>
  eff("carcosaSurvivor", { source, ...extra });
const opt = (id: string, label: string, ...effects: Effect[]): Choice => ({
  id,
  label,
  effects,
});
const elite = (en: Enemy) => hasTrait(en.code, "Elite");
const site = (s: GameState, at = s.player.location) =>
  s.locations.find((l) => l.code === at);
const canHide = (s: GameState, en: Enemy) =>
  !elite(en) && site(s, en.location)?.attached?.some((a) => a.code === V.spot);
const innate = (c: Instance) =>
  card(c.code).type_code === "skill" && hasTrait(c.code, "Innate");
const skillName = (code: string) =>
  card(code).name + (card(code).xp ? " (" + card(code).xp + ")" : "");
export function survivorControls(s: GameState): TrainAction[] {
  const actions: TrainAction[] = [];
  const p = s.player;
  if (p.assets.some((a) => a.code === V.lantern))
    for (const en of s.enemies.filter((en) => en.location === p.location)) {
      const label = "Discard Lantern · 1 damage to " + card(en.code).name;
      actions.push({
        kind: "lanternHit",
        target: en.id,
        label,
        blocked: card(en.code).text?.includes("immune to player card effects")
          ? "This enemy is immune to card effects."
          : undefined,
      });
    }
  for (const a of p.assets) {
    if (a.code === V.shovel)
      actions.push({
        kind: "shovelClue",
        target: a.id,
        label: "Discard Gravedigger’s Shovel · discover 1 clue",
        blocked: site(s)?.clues ? undefined : "No clues here.",
      });
    if (a.code === V.labranche && !a.exhausted && !allyBlanked(p, a.code)) {
      if (!p.hand.length)
        actions.push({
          kind: "madameDraw",
          target: a.id,
          label: "Madame Labranche · draw 1 card",
          fast: true,
        });
      if (!p.resources)
        actions.push({
          kind: "madameResource",
          target: a.id,
          label: "Madame Labranche · gain 1 resource",
          fast: true,
        });
    }
  }
  return actions;
}
const waylayTargets = (s: GameState, r: CarcosaSurvivorRules) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      en.exhausted &&
      !elite(en) &&
      !r.immune(en.code),
  );
const chanceCost = (c: Instance) => Math.max(0, card(c.code).cost || 0);
function chanceChoices(
  s: GameState,
  r: CarcosaSurvivorRules,
  reduction?: number,
) {
  const available =
    s.player.resources + r.sameOldThings(s).reduce((n, a) => n + a.uses, 0);
  return chanceTargets(s).flatMap(({ owner, c }) => {
    if (typeof card(c.code).cost !== "number") return [];
    // Some saved games have already paid fixed surcharges at this prompt.
    const cost =
      reduction === undefined
        ? chanceCost(c)
        : Math.max(0, r.playCost(V.chance, s, chanceCost(c)) - reduction);
    return cost <= available ? [{ owner, c, cost }] : [];
  });
}
/** Choose X while initiating the event so reductions apply to the entire
 * cost. The Ally stays out of play during any attack of opportunity. */
export function chooseAllyCost(
  s: GameState,
  eventId: string,
  r: CarcosaSurvivorRules,
  mode: "normal" | "lore" | "granted" | "legacy" = "normal",
) {
  const reduction = mode === "legacy" ? undefined : mode === "lore" ? 2 : 0;
  const choices = chanceChoices(s, r, reduction).map(({ owner, c, cost }) =>
    opt(
      c.id,
      card(c.code).name +
        " · " +
        card(owner.code).name +
        " · " +
        cost +
        " resources",
      mode === "legacy"
        ? survivorPlay("payChance", { target: owner.code, id: c.id })
        : eff("playChance", {
            id: eventId,
            target: owner.code,
            source: c.id,
            title: mode,
            amount: chanceCost(c),
          }),
    ),
  );
  if (choices.length)
    r.choice(
      s,
      "A Chance Encounter (2)",
      "Choose an Ally. Its printed cost determines X.",
      choices,
    );
}
export function survivorBlocked(
  s: GameState,
  code: string,
  r: CarcosaSurvivorRules,
) {
  if (code === V.true && !s.player.discard.some(innate))
    return "No Innate skills in your discard pile.";
  if (code === V.waylay && !waylayTargets(s, r).length)
    return "Choose an exhausted non-Elite enemy here.";
  if (code === V.chance && !chanceChoices(s, r, 0).length)
    return "No affordable Ally asset in a discard pile.";
}
export function survivorPayment(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: CarcosaSurvivorRules,
) {
  if (kind === "lanternHit") {
    const lantern = s.player.assets.find((a) => a.code === V.lantern);
    if (lantern) r.discardAsset(s, lantern.id);
  }
  if (kind === "shovelClue" && target) r.discardAsset(s, target);
  if (survivorFast.includes(kind)) {
    const a = s.player.assets.find((a) => a.id === target);
    if (a) a.exhausted = true;
  }
}
/** Hiding Spot only supplies the aloof state while an enemy is at its location.
 * Remember which enemies were granted aloof here, preserving printed and
 * temporary sources that did not originate from the location. */
export function updateSpots(s: GameState, r: CarcosaSurvivorRules) {
  for (const en of s.enemies) {
    if (!en.aloof && !r.immune(en.code) && canHide(s, en)) {
      en.aloof = true;
      en.hidingSpot = true;
    } else if (en.hidingSpot && !canHide(s, en)) {
      delete en.hidingSpot;
      if (!r.printedAloof(en.code) && !r.houseAloof(s, en.code))
        delete en.aloof;
    }
  }
}
export function snareEntered(s: GameState, en: Enemy, r: CarcosaSurvivorRules) {
  if (elite(en) || r.immune(en.code)) return;
  const l = site(s, en.location),
    trap = l?.attached?.find((a) => a.code === V.snare);
  if (!l || !trap) return;
  const owner = r.party(s).find((p) => p.code === trap.owner);
  if (!owner) return;
  en.exhausted = true;
  en.engaged = false;
  delete en.engagedWith;
  l.attached = l.attached!.filter((a) => a.id !== trap.id);
  if (!l.attached.length) delete l.attached;
  owner.assets.push({
    code: trap.code,
    id: trap.id,
    uses: 0,
    damage: 0,
    horror: 0,
    exhausted: false,
    attachedTo: en.id,
  });
  r.log(
    s,
    "Snare Trap exhausts " +
      card(en.code).name +
      " and prevents its next ready.",
    "good",
  );
}
export function snareReady(s: GameState, en: Enemy, r: CarcosaSurvivorRules) {
  if (!en.exhausted) return false;
  const trap = r
    .party(s)
    .flatMap((p) => p.assets)
    .find((a) => a.code === V.snare && a.attachedTo === en.id);
  if (!trap) return false;
  r.discardAsset(s, trap.id);
  return true;
}
export function offerDevilsLuck(
  s: GameState,
  e: Effect,
  r: CarcosaSurvivorRules,
) {
  const p = s.player;
  if (e.data?.devilsLuck || !r.mayParticipate(s, p.code)) return false;
  const c = r.playableEvents(p).find((c) => c.code === V.luck);
  if (!c || !r.canPayWindow(s, p, c.code, 1)) return false;
  const damage = e.damage || 0,
    horror = e.horror || 0,
    choices: Choice[] = [];
  for (let n = Math.min(10, damage + horror); n > 0; n--)
    for (let d = Math.min(damage, n); d >= 0; d--) {
      const h = n - d;
      if (h > horror) continue;
      choices.push(
        opt(
          d + "-" + h,
          "Cancel " +
            [d && d + " damage", h && h + " horror"]
              .filter(Boolean)
              .join(" and "),
          eff("payEvent", { id: c.id, amount: 1 }),
          eff("exileEvent", { id: c.id }),
          { ...e, damage: damage - d, horror: horror - h },
        ),
      );
    }
  choices.push(
    opt("skip", "Decline", { ...e, data: { ...e.data, devilsLuck: true } }),
  );
  r.choice(
    s,
    card(c.code).name,
    "Pay 1 resource and exile this event to cancel up to 10 damage and horror.",
    choices,
  );
  return true;
}
export function infightingOffers(s: GameState, r: CarcosaSurvivorRules) {
  const list: Effect[] = [];
  for (const p of r.party(s)) {
    delete p.flags.infighting;
    if (
      p.status === "active" &&
      r.mayParticipate(s, p.code) &&
      r.canPayWindow(s, p, V.infighting, 1)
    )
      list.push(survivorPlay("infighting", { actor: p.code }));
  }
  return list;
}
export function survivorHandler(
  s: GameState,
  e: Effect,
  r: CarcosaSurvivorRules,
) {
  const p = s.player;
  switch (e.source) {
    case "lanternHit":
      r.front(
        s,
        eff("enemyDamage", { id: e.target, amount: 1, source: V.lantern }),
      );
      break;
    case "shovelClue":
      r.front(s, eff("discover", { amount: 1 }));
      break;
    case "madameResource":
      r.front(s, eff("gain", { amount: 1 }));
      break;
    case "madameDraw":
      r.front(s, eff("draw"));
      break;
    case "infighting": {
      const c = r.playableEvents(p).find((x) => x.code === V.infighting);
      if (!c || !r.canPayWindow(s, p, c.code, 1)) return;
      r.choice(
        s,
        card(c.code).name,
        "Pay 1 resource to cancel all non-Elite enemy attacks against " +
          card(p.code).name +
          " this enemy phase.",
        [
          opt(
            "play",
            "Play Infighting",
            eff("payEvent", { id: c.id, amount: 1 }),
            eff("flag", { source: "infighting" }),
            eff("finishLimbo", { data: { ids: [c.id] } }),
          ),
          opt("skip", "Decline"),
        ],
      );
      break;
    }
    case "endSpots": {
      let removed = false;
      for (const loc of s.locations)
        if (
          loc.attached?.some((a) => a.code === V.spot) &&
          s.enemies.some((en) => en.location === loc.code && !en.exhausted)
        ) {
          for (const a of [...loc.attached])
            if (a.code === V.spot) r.discardAttachment(s, a.id);
          removed = true;
        }
      if (removed) {
        updateSpots(s, r);
        r.front(s, eff("engagement", { actor: "scenario" }));
      }
      break;
    }
    case V.spot: {
      const options = s.locations
        .filter((l) => l.active)
        .map((l, i) =>
          opt(
            l.code,
            (l.revealed
              ? card(l.code).name
              : card(l.code).back_name || card(l.code).name) +
              " · " +
              (i + 1),
            survivorPlay("hide", { id: e.id, target: l.code }),
          ),
        );
      if (options.length)
        r.choice(
          s,
          "Hiding Spot",
          "Attach to any location. Non-Elite enemies there gain aloof.",
          options,
        );
      break;
    }
    case "hide": {
      const loc = site(s, e.target);
      const c = s.limbo?.find((c) => c.id === e.id);
      if (!c || !loc) return;
      s.limbo = s.limbo!.filter((x) => x.id !== c.id);
      (loc.attached ??= []).push({
        id: c.id,
        code: c.code,
        owner: p.code,
        exhausted: false,
      });
      updateSpots(s, r);
      break;
    }
    case V.resourceful: {
      const choices = p.discard
        .filter(
          (c) =>
            card(c.code).faction_code === "survivor" &&
            card(c.code).name !== card(V.resourceful).name,
        )
        .map((c) => opt(c.id, skillName(c.code), eff("recover", { id: c.id })));
      if (choices.length)
        r.choice(
          s,
          "Resourceful",
          "Return a Survivor card from your discard pile to your hand.",
          choices,
        );
      break;
    }
    case V.true: {
      const list = p.discard.filter(innate),
        remaining = e.amount ?? 3;
      if (list.length <= remaining)
        r.front(s, ...list.map((c) => eff("recover", { id: c.id })));
      else if (remaining > 0)
        r.choice(
          s,
          "True Survivor",
          "Choose " +
            remaining +
            " more Innate skill" +
            (remaining === 1 ? "" : "s") +
            " to recover.",
          list.map((c) =>
            opt(
              c.id,
              skillName(c.code),
              eff("recover", { id: c.id }),
              ...(remaining > 1
                ? [survivorPlay(V.true, { amount: remaining - 1 })]
                : []),
            ),
          ),
        );
      break;
    }
    case V.flight:
      p.flags.fightOrFlight = Number(p.flags.fightOrFlight || 0) + 1;
      break;
    case V.waylay: {
      const choices = waylayTargets(s, r).map((en) =>
        opt(
          en.id,
          card(en.code).name + " · agility " + r.enemyEvade(s, en),
          survivorPlay("waylay", { id: en.id }),
        ),
      );
      if (choices.length)
        r.choice(
          s,
          "Waylay",
          "Choose an exhausted non-Elite enemy here.",
          choices,
        );
      break;
    }
    case "waylay": {
      const en = waylayTargets(s, r).find((en) => en.id === e.id);
      if (en)
        r.testStart(
          s,
          "event",
          "agility",
          r.enemyEvade(s, en),
          "Waylay",
          en.id,
          V.waylay,
        );
      break;
    }
    case V.chance: {
      chooseAllyCost(s, e.id!, r, "legacy");
      break;
    }
    case "payChance": {
      const pair = chanceChoices(s, r).find(
        ({ c, owner }) => c.id === e.id && owner.code === e.target,
      );
      if (!pair) return;
      let left = chanceCost(pair.c);
      for (const a of r.sameOldThings(s)) {
        const paid = Math.min(a.uses, left);
        if (!paid) continue;
        a.uses -= paid;
        left -= paid;
        if (a.uses === 0) r.discardAsset(s, a.id);
      }
      r.spend(s, left);
      r.front(
        s,
        fieldEffect("putAlly", { code: V.chance, id: e.id, target: e.target }),
      );
      break;
    }
  }
}
