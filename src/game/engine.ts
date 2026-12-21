import { PHARAOHS_NOTE, permanent, validCampaignDeck } from "./progression";
import {
  BAGS,
  CONNECTIONS,
  STARTER_DECKS,
  card,
  cards as nativeCards,
  code,
} from "./data";
import {
  ANY_WINDOW_EVENTS,
  BOOSTS,
  DAMAGE_SKILLS,
  DISCARD_WHEN_EMPTY,
  FIREARM_UPGRADES,
  HAND_SIZE_BONUS,
  REACTION_EVENTS,
  REMOVABLE_THREATS,
  SKILL_DRAW_ON_SUCCESS,
  STATIC_BONUSES,
  TOOLS,
  WEAPONS,
  boostAmount as registryBoost,
  hasTrait,
  isFirearm,
  printedUses,
  usesKind,
} from "./cards";
import { SPREADING_FLAMES as SCENARIO, agendaDoomLimit } from "./scenario";
import {
  visibleSnapshot,
  presentEffect,
  presentAction,
  setTempo,
  type Tempo,
} from "./presentation";
import { recordDiscoveries } from "./knowledge";
import type {
  Action,
  Asset,
  Choice,
  Decision,
  Difficulty,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Skill,
  Test,
  PlayerWindow,
  TimingGroup,
} from "./types";
const SKILLS: Skill[] = ["willpower", "intellect", "combat", "agility"];
const C = code;
const nativeCardCodes = new Set(nativeCards.map((c) => c.code));
const eff = (kind: string, extra: Omit<Effect, "kind"> = {}): Effect => ({
  kind,
  ...extra,
});
const option = (
  id: string,
  label: string,
  effects: Effect[],
  detail?: string,
): Choice => ({ id, label, effects, detail });
function random(s: GameState) {
  let x = s.seed;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  s.seed = x >>> 0;
  return s.seed / 4294967296;
}
function shuffle<T>(s: GameState, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function instance(s: GameState, c: string): Instance {
  return { id: `i${s.nextId++}`, code: c };
}
function log(
  s: GameState,
  text: string,
  tone: "neutral" | "good" | "bad" | "story" = "neutral",
) {
  s.log.push({ id: s.nextId++, round: s.round, text, tone });
  if (s.log.length > 250) s.log.shift();
}
function front(s: GameState, ...effects: Effect[]) {
  s.queue.unshift(
    ...effects.map((e) => ({ ...e, actor: e.actor || s.player.code })),
  );
}
function choice(
  s: GameState,
  title: string,
  description: string,
  choices: Choice[],
) {
  s.decision = { title, description, choices };
}
const skip = option("skip", "Continue", []);
export const party = (s: GameState): Investigator[] =>
  [s.player, ...s.companions].sort(
    (a, b) => s.partyOrder.indexOf(a.code) - s.partyOrder.indexOf(b.code),
  );
const survivors = (s: GameState) => {
  const ps = party(s).filter((p) => p.status === "active");
  const lead = ps.findIndex((p) => p.code === s.leadInvestigator);
  return lead > 0 ? [...ps.slice(lead), ...ps.slice(0, lead)] : ps;
};
export const partySize = (s: GameState) => s.partyOrder.length;
export const totalDoom = (s: GameState) =>
  s.doom +
  survivors(s).reduce(
    (n, p) =>
      n + (p.doom || 0) + p.assets.reduce((sum, a) => sum + (a.doom || 0), 0),
    0,
  );
/** The Black Fan: "While you have 10+ resources, you get +1 health and +1
 * sanity." */
const fan = (p: Investigator, resources: number) =>
  p.resources >= resources && p.assets.some((a) => a.code === "60379");
export const health = (s: GameState, p = s.player) =>
  (card(p.code).health || 7) + (fan(p, 10) ? 1 : 0);
export const sanity = (s: GameState, p = s.player) =>
  (card(p.code).sanity || 7) + (fan(p, 10) ? 1 : 0);
export const enemyHealth = (s: GameState, e: Enemy) =>
  (card(e.code).health || 1) *
  (card(e.code).health_per_investigator ? partySize(s) : 1);
function focus(s: GameState, c: string) {
  if (s.player.code === c) return;
  const index = s.companions.findIndex((p) => p.code === c);
  if (index < 0) return;
  [s.player, s.companions[index]] = [s.companions[index], s.player];
}
function enqueue(s: GameState, ...effects: Effect[]) {
  s.queue.push(
    ...effects.map((e) => ({ ...e, actor: e.actor || s.player.code })),
  );
}
const ownTurn = (s: GameState) =>
  s.phase === "investigation" &&
  s.turnInvestigator === s.player.code &&
  s.player.turnStarted &&
  !s.player.turnEnded;
type FastOption = { id: string; actor: string; label: string; action: Action };
export function fastOptions(s: GameState): FastOption[] {
  if (!s.window || s.status !== "playing") return [];
  const options: FastOption[] = [];
  const performer = party(s).find((p) => p.code === s.window!.actor);
  for (const p of survivors(s)) {
    if (!mayParticipate(s, p.code)) continue;
    const view = {
      ...s,
      player: p,
      companions: party(s).filter((x) => x.code !== p.code),
      event: null,
    };
    const add = (id: string, label: string, action: Action) =>
      options.push({ id: `${p.code}:${id}`, actor: p.code, label, action });
    for (const c of p.hand)
      if (!canPlay(view, c.id))
        add(
          c.id,
          `Play ${card(c.code).name} · ${playCost(c.code, view)} resource${playCost(c.code, view) === 1 ? "" : "s"}`,
          { type: "play", id: c.id },
        );
    for (const en of s.enemies)
      for (const kind of ["wrench", "clueDamage"])
        if (!canAct(view, kind, en.id))
          add(
            `${kind}:${en.id}`,
            `${kind === "wrench" ? "Daniela’s Wrench" : "Blaze of Glory"} · ${card(en.code).name}`,
            { type: "act", kind, target: en.id },
          );
    for (const target of availableConnections(view))
      for (const kind of ["olivier", "move"])
        if (!canAct(view, kind, target))
          add(
            `${kind}:${target}`,
            `${kind === "olivier" ? "Olivier Bishop" : "Miskatonic Quad"} · move to ${card(target).name}`,
            { type: "act", kind, target },
          );
    if (!canAct(view, "jumpsuit"))
      add("jumpsuit", "Jumpsuit · recover a Tool or Weapon", {
        type: "act",
        kind: "jumpsuit",
      });
    for (const type of ["damage", "horror"])
      if (!canAct(view, "charm", type))
        add(`charm:${type}`, `Lucky Charm · move 1 ${type} · 1 charge`, {
          type: "act",
          kind: "charm",
          target: type,
        });
    const t = s.window.test;
    for (const a of p.assets)
      if (!canAct(view, "occultRecords", a.id))
        add(`occult:${a.id}`, "Occult Records · heal 2 horror · 1 secret", {
          type: "act",
          kind: "occultRecords",
          target: a.id,
        });
    for (const a of p.assets)
      for (const [kind, label] of [
        [
          "grandmere",
          "Grand-Mère’s Charm · 1 direct damage, replenish 1 charge",
        ],
        ["initiate", "Arcane Initiate · search the top 3 cards for a Spell"],
        ["bowl", "Offering Bowl · take 1 damage, gain 2 resources"],
        ["loner", "Loner · move to an empty connecting location"],
        ["magnify", "Magnifying Glass · return it to your hand"],
        ["wellReady", "Well Connected · ready it · 2 resources"],
        ["rations", "Extra Rations · heal 1 damage · 1 supply"],
        ["canteen", "Canteen · heal 2 horror · 1 supply"],
        ["relentless", "Relentless · discard it for its damage in resources"],
        ["lonnie", "Lonnie Ritter · heal 1 damage from an Item · 1 resource"],
        ["raven", "Mysterious Raven · 1 horror, discover 1 clue"],
      ])
        if (!canAct(view, kind, a.id))
          add(`${kind}:${a.id}`, label, { type: "act", kind, target: a.id });
    for (const a of p.assets)
      if (!canAct(view, "customGrip", a.id))
        add(
          `grip:${a.id}`,
          `Custom Grip · return ${card(p.assets.find((x) => x.id === a.attachedTo)?.code || a.code).name} to your hand`,
          { type: "act", kind: "customGrip", target: a.id },
        );
    // Center Stage: "During a skill test, spend 1 renown and exhaust Center
    // Stage: You get +1 skill value for each action you have spent this round."
    if (t && s.window.actor === p.code)
      for (const a of p.assets)
        if (
          a.code === "60357" &&
          !a.exhausted &&
          a.uses > 0 &&
          Number(p.flags.spent || 0) > 0
        )
          add(
            `stage:${a.id}`,
            `Center Stage · +${Number(p.flags.spent)} skill value · 1 renown`,
            { type: "act", kind: "centerStage", target: a.id },
          );
    // Well Connected: "Exhaust Well Connected: You get +1 skill value for
    // this skill test for every 4 resources you have."
    if (t && s.window.actor === p.code)
      for (const a of p.assets)
        if (a.code === "60381" && !a.exhausted && p.resources >= 4)
          add(
            `well:${a.id}`,
            `Well Connected · +${Math.floor(p.resources / 4)} skill value`,
            { type: "act", kind: "wellConnected", target: a.id },
          );
    // Police Dog: "During an attack or investigation at your location,
    // exhaust Police Dog: The performing investigator gets +1 skill value."
    if (t && ["fight", "investigate"].includes(t.kind))
      for (const a of p.assets)
        if (
          ["60156", "60170"].includes(a.code) &&
          !a.exhausted &&
          performer?.location === p.location
        )
          add(
            `dog:${a.id}`,
            `${card(a.code).name} · +${a.code === "60170" ? 2 : 1} skill value for ${card(s.window.actor).name}`,
            { type: "act", kind: "policeDog", target: a.id },
          );
    if (t && s.window.actor === p.code && p.code === C(13) && !p.flags.isabelle)
      for (const c of p.discard)
        if (
          card(c.code).type_code === "skill" &&
          (card(c.code)[`skill_${t.skill}`] || 0) +
            (card(c.code).skill_wild || 0) >
            0 &&
          !(
            card(c.code).text?.includes("Max 1 committed") &&
            t.committed.some(
              (id) =>
                card(committedCard(s, id)?.code || "")?.name ===
                card(c.code).name,
            )
          )
        )
          add(
            `isabelle:${c.id}`,
            `Isabelle · commit ${card(c.code).name} from the discard pile · 1 horror`,
            { type: "act", kind: "isabelle", target: c.id },
          );
    // Scrying Mirror and Crystal Pendulum: "After a skill test at your
    // location begins".
    if (
      t &&
      s.window.timing === "beforeCommit" &&
      p.location === performer?.location
    )
      for (const a of p.assets) {
        if (
          a.code === "60406" &&
          !a.exhausted &&
          a.uses > 0 &&
          !t.early &&
          !performer.flags.willToSurvive
        )
          add(
            `mirror:${a.id}`,
            "Scrying Mirror · reveal the token before committing · 1 secret",
            {
              type: "act",
              kind: "scryingMirror",
              target: a.id,
            },
          );
        if (a.code === "60411" && !a.exhausted)
          add(`pendulum:${a.id}`, "Crystal Pendulum · name a number", {
            type: "act",
            kind: "pendulum",
            target: a.id,
          });
      }
    // Winifred Habbamock: "If 2 different non-weakness cards you control are
    // committed to this skill test: Draw 1 card. (Limit once per test.)"
    if (
      t &&
      p.code === "60301" &&
      !t.winifred &&
      new Set(
        t.committed
          .filter((id) => commitOwner(s, id)?.code === p.code)
          .map((id) => committedCard(s, id)?.code)
          .filter((c) => c && !card(c).subtype_code),
      ).size >= 2
    )
      add("winifred", "Winifred Habbamock · draw 1 card", {
        type: "act",
        kind: "winifred",
      });
    if (t && s.window.actor === p.code && p.resources > 0)
      for (const a of p.assets)
        if (boostAmount(view, a, t))
          add(
            `boost:${a.id}`,
            `${card(a.code).name} · +${boostAmount(view, a, t)} ${t.skill} · ${boostCost(a.code)} resource${boostCost(a.code) === 1 ? "" : "s"}`,
            { type: "boost", id: a.id },
          );
  }
  return options;
}
/** Streetwise costs 2 resources; every other boost asset costs 1. */
const boostCost = (code: string) => (code === "60311" ? 2 : 1);
function boostAmount(s: GameState, a: Asset, t: Test): number {
  if (necronomicon(s.player)) return 0;
  if (s.player.resources < boostCost(a.code)) return 0;
  // Streetwise: "Spend 2 resources: You get +2 [intellect] (or [agility])
  // for this skill test."
  if (a.code === "60311")
    return ["intellect", "agility"].includes(t.skill) ||
      ["intellect", "agility"].includes(t.addedSkill || "")
      ? 2
      : 0;
  // Levelheaded: "+1 [willpower] or [agility] (+2 instead if this test is on
  // a scenario card)."
  if (a.code === "60579")
    return ["willpower", "agility"].includes(t.skill)
      ? scenarioTest(s, t)
        ? 2
        : 1
      : 0;
  // Higher Education: with 5 or more cards in hand, 1 resource for +1
  // willpower or +1 intellect.
  if (a.code === "60211")
    return s.player.hand.length >= 5 &&
      ["willpower", "intellect"].includes(t.skill)
      ? 1
      : 0;
  // The boosted card is the asset (or event) that started the test, if any.
  const sourceCode =
    asset(s, t.source)?.code ||
    (t.source && card(t.source) ? t.source : undefined);
  return registryBoost(a, t, sourceCode);
}
/** The same payable benefit for the commitment panel and its action. */
export function skillBoost(s: GameState, a: Asset) {
  if (
    s.test?.stage !== "commit" ||
    !mayParticipate(s, s.player.code) ||
    !s.player.assets.some((x) => x.id === a.id && x.code === a.code)
  )
    return;
  const bonus = boostAmount(s, a, s.test);
  if (bonus) return { cost: boostCost(a.code), bonus };
}
function openWindow(s: GameState, window: PlayerWindow) {
  focus(s, window.actor);
  s.window = window;
  if (
    (window.test &&
      party(s).find((p) => p.code === window.actor)?.status !== "active") ||
    !fastOptions(s).length
  )
    closeWindow(s);
}
function closeWindow(s: GameState) {
  const w = s.window;
  if (!w) return;
  delete s.window;
  focus(s, w.actor);
  if (w.test) {
    if (s.player.status !== "active") {
      front(
        s,
        eff("endTest", { actor: "scenario", data: { ids: w.test.committed } }),
      );
      return;
    }
    s.test = w.test;
    s.test.base = stats(s, s.test.skill, s.test.kind);
    if (w.timing === "beforeToken") reveal(s);
  }
}
function ordered(
  s: GameState,
  title: string,
  groups: TimingGroup[],
  actor = s.player.code,
) {
  front(
    s,
    eff("orderEffects", {
      actor: "scenario",
      title,
      target: actor,
      data: {
        groups: groups.map((g) => ({
          ...g,
          effects: g.effects.map((e) => ({
            ...e,
            actor: e.actor || s.player.code,
          })),
        })),
      },
    }),
  );
}
const group = (
  label: string,
  effects: Effect[],
  priority = 2,
): TimingGroup => ({ label, effects, priority });
function timingEligible(s: GameState, g: TimingGroup) {
  const e = g.effects[0];
  if (!e) return false;
  const p = party(s).find((p) => p.code === e.actor) || s.player;
  if (
    REACTIONS.has(e.kind) &&
    (p.status !== "active" || !mayParticipate(s, p.code))
  )
    return false;
  const a = p.assets.find((a) => a.id === e.id);
  const at = s.locations.find((l) => l.code === p.location)!;
  if (ASSET_REACTIONS.has(e.kind) && necronomicon(p)) return false;
  switch (e.kind) {
    case "dexter":
      return p.code === C(10) && !p.flags.dexter;
    case "jim":
    case "cloak":
      return !!a && !a.exhausted;
    case "twin45": {
      return (
        !!a &&
        !a.exhausted &&
        a.uses > 0 &&
        s.enemies.some((en) => en.location === p.location)
      );
    }
    case "lessonLearned":
      return (
        p.hand.some((c) => c.code === C(22)) && p.resources >= 1 && at.clues > 0
      );
    case "daniela":
      return (
        p.code === C(1) &&
        !p.flags.daniela &&
        !!activeEnemy(s, e.id) &&
        !immune(activeEnemy(s, e.id)!.code)
      );
    case "joe":
      return p.code === C(4) && !p.flags.joe;
    case "dorothy":
    case "assetReward":
    case "covert":
    case "logan":
      return !!a && !a.exhausted;
    case "bandage":
      return (
        !!a &&
        a.uses > 0 &&
        !!(
          party(s).find(
            (p) =>
              p.code === e.target &&
              p.status === "active" &&
              p.damage > 0 &&
              canHealDamage(p),
          ) ||
          party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === e.target && a.damage > 0)
        )
      );
    case "bodyguard":
      return s.enemies.some((en) => en.location === p.location);
    case "lookFound":
      return (
        p.hand.some((c) => [C(78), "60517"].includes(c.code)) &&
        p.resources >= 2 &&
        at.clues > 0
      );
    case "gatherIntel":
      return p.hand.some((c) => c.code === C(36)) && p.resources >= 1;
    case "hunt": {
      const en = activeEnemy(s, e.id);
      return !!en && !en.exhausted && !en.engaged;
    }
    case "serviceRevolver":
      // "This attack targets that enemy", wherever it is now (Grimoire FAQ).
      return (
        !!a &&
        a.uses > 0 &&
        !!activeEnemy(s, e.target) &&
        !immune(activeEnemy(s, e.target)!.code)
      );
    case "restrained": {
      const en = activeEnemy(s, e.id);
      return (
        p.hand.some((c) => c.code === "60165") &&
        p.resources >= 1 &&
        !!en &&
        !card(en.code).traits?.includes("Elite") &&
        !immune(en.code)
      );
    }
    case "bounty":
      return p.hand.some((c) => c.code === "60161");
    case "rookieCop":
      return at.clues > 0;
    case "carolyn":
      return p.code === "60251" && !p.flags.carolyn && at.clues > 0;
    case "privatePractice":
    case "psychBoost":
      return !!a && !a.exhausted;
    case "andre":
      return p.code === "60351" && !p.flags.andre;
    case "marie":
      return p.code === "60451" && !p.flags[`marie_${s.phase}`];
    case "trapOffer": {
      const trap = attachmentAt(s, e.id)?.a;
      return !!trap && !trap.exhausted && !!activeEnemy(s, e.target);
    }
    case "hound": {
      const en = activeEnemy(s, e.target);
      return !!a && !a.exhausted && !!en && en.location !== p.location;
    }
    case "retest":
    case "rabbit":
    case "defeatReward":
    case "safeguard":
    case "relentless":
      return !!a && !a.exhausted;
    case "glory":
      return p.hand.some((c) => c.code === "60115") && p.resources >= 1;
    case "harvey":
      return p.code === "60201" && !p.flags.harvey;
    case "cigarette":
    case "sherman":
      return !!a && !a.exhausted;
    case "stella":
      return p.code === "60501" && !p.flags.stella && !p.turnEnded;
    case "grimm":
      return (
        !!a &&
        !a.exhausted &&
        a.uses > 0 &&
        !!survivors(s).find((x) => x.code === e.target && x.horror > 0)
      );
    case "grit":
      return p.hand.some((c) => c.code === "60515") && p.resources >= 1;
    case "dumbLuck":
      return (
        p.hand.some((c) => c.code === "60514") &&
        p.resources >= 2 &&
        !!activeEnemy(s, e.id)
      );
    case "oops":
      return (
        p.hand.some((c) => c.code === "60518") &&
        p.resources >= 2 &&
        s.enemies.some(
          (en) =>
            en.id !== e.id && en.location === p.location && !immune(en.code),
        )
      );
    case "vault":
    case "whitton":
      return !!a && !a.exhausted;
    case "disc":
      return !!a && !!activeEnemy(s, e.target);
    case "counterpunch": {
      const en = activeEnemy(s, e.target);
      return (
        p.hand.some((c) => c.code === "60112") &&
        !!en &&
        en.location === p.location &&
        !immune(en.code)
      );
    }
    case "fieldDressing":
      return (
        p.hand.some((c) => c.code === "60571") &&
        p.resources >= 2 &&
        survivors(s).some(
          (x) =>
            x.location === p.location &&
            ((x.damage > 0 && !x.threats.includes("60453")) ||
              x.assets.some((a) => a.damage > 0 && hasTrait(a.code, "Ally"))),
        )
      );
    case "ropeOffer": {
      const trap = attachmentAt(s, e.id)?.a;
      const en = activeEnemy(s, e.target);
      return !!trap && !trap.exhausted && !!en && !immune(en.code);
    }
    case "bombOffer":
      return !!attachmentAt(s, e.id);
    case "noses":
      return (
        p.hand.some((c) => ["60368", "60382"].includes(c.code)) &&
        p.resources >= 2
      );
    default:
      return true;
  }
}
function resetEncounter(s: GameState) {
  if (!s.encounterDeck.length && s.encounterDiscard.length) {
    s.encounterDeck = shuffle(s, s.encounterDiscard.splice(0));
    log(
      s,
      "The encounter deck is empty. Reshuffle the encounter discard pile.",
    );
  }
}
export function canSwitch(s: GameState, c: string): boolean {
  return (
    s.status === "playing" &&
    s.phase === "investigation" &&
    !s.test &&
    !s.decision &&
    !s.event &&
    !s.window &&
    !s.queue.length &&
    (!s.player.turnStarted ||
      s.player.turnEnded ||
      s.player.status !== "active") &&
    survivors(s).some((p) => p.code === c && !p.turnEnded)
  );
}
export const groupClues = (s: GameState, at?: string) =>
  survivors(s)
    .filter((p) => !at || p.location === at)
    .reduce((n, p) => n + p.clues, 0);
function spendGroupClues(s: GameState, n: number, at?: string) {
  // The controller explicitly chooses contributors when more than one can pay.
  const eligible = survivors(s).filter(
    (p) => (!at || p.location === at) && p.clues > 0,
  );
  if (n <= 0) return;
  if (eligible.length === 1) {
    eligible[0].clues -= n;
    return;
  }
  choice(
    s,
    "Spend group clues",
    `${n} clue${n === 1 ? "" : "s"} still required. Choose an investigator to contribute one.`,
    eligible.map((p) =>
      option(p.code, `${card(p.code).name} · ${p.clues} clues`, [
        eff("contributeClue", { target: p.code, amount: n, source: at }),
      ]),
    ),
  );
}
function elimination(s: GameState, status: "defeated" | "resigned") {
  const p = s.player;
  if (p.status !== "active") return;
  p.status = status;
  p.turnEnded = true;
  p.actions = 0;
  p.flags.game_xpPenalty = xpPenalty(p);
  if (p.threats.includes(C(3))) p.physicalTrauma++;
  location(s).clues += p.clues;
  p.clues = 0;
  p.resources = 0;
  p.doom = 0;
  p.assets.forEach((a) => releaseSealed(s, a));
  p.assets = [];
  // Cards the investigator attached to locations leave the game with them.
  for (const l of s.locations)
    if (l.attached?.some((a) => a.owner === p.code)) {
      l.attached = l.attached.filter((a) => a.owner !== p.code);
      if (!l.attached.length) delete l.attached;
    }
  p.threats.forEach((c) => {
    if (!card(c).subtype_code) s.encounterDiscard.push(c);
  });
  p.threats = [];
  for (const en of s.enemies)
    if (en.engaged && (!en.engagedWith || en.engagedWith === p.code)) {
      en.engaged = false;
      delete en.engagedWith;
    }
  log(
    s,
    `${card(p.code).name} ${status === "resigned" ? "resigns" : "is defeated"}.`,
    "bad",
  );
  s.enemies = s.enemies.filter((en) => en.owner !== p.code);
  const remaining = survivors(s);
  if (!remaining.length) {
    finish(s, status === "resigned" ? "resigned" : "defeat");
    return;
  }
  const replaceLead = s.leadInvestigator === p.code;
  if (replaceLead && remaining.length === 1)
    s.leadInvestigator = remaining[0].code;
  const suspended = s.queue.find(
    (e) => e.kind === "resumeTest" && e.actor === p.code,
  );
  if (suspended) s.queue = s.queue.filter((e) => e !== suspended);
  const follow = [
    ...(suspended
      ? [
          eff("endTest", {
            actor: p.code,
            data: { ids: (suspended.data!.test as unknown as Test).committed },
          }),
        ]
      : []),
    ...(replaceLead && remaining.length > 1
      ? [eff("chooseLead", { actor: "scenario" })]
      : []),
    eff("engagement", { actor: remaining[0].code }),
    eff("act2check", { actor: remaining[0].code }),
  ];
  // Everyone hit by simultaneous damage must check defeat before engagement or
  // replacement-lead choices can offer an investigator who is already dying.
  let after = 0;
  while (s.queue[after]?.kind === "defeatCheck") after++;
  s.queue.splice(after, 0, ...follow);
  if (s.phase === "investigation" && s.turnInvestigator === p.code)
    enqueue(s, eff("nextTurn", { actor: "scenario" }));
}
export const location = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
export const engaged = (s: GameState) =>
  s.enemies.filter(
    (e) => e.engaged && (!e.engagedWith || e.engagedWith === s.player.code),
  );
export const availableConnections = (s: GameState, from = s.player.location) =>
  (CONNECTIONS[from] || []).filter((c) =>
    s.locations.some((l) => l.code === c && l.active),
  );
const has = (s: GameState, c: string) =>
  s.player.assets.find((a) => a.code === c);
const activeEnemy = (s: GameState, id?: string) =>
  s.enemies.find((e) => e.id === id);
const handCard = (s: GameState, id?: string) =>
  s.player.hand.find((c) => c.id === id);
function asset(s: GameState, id?: string) {
  return s.player.assets.find((a) => a.id === id);
}
/** Typewriter: "Secrets on Typewriter may be spent as if they were on Tome
 * assets you control." */
const typewriter = (s: GameState) =>
  s.player.assets.find((a) => a.code === "60272" && a.uses > 0);
/** Uses an asset can spend: its own, and for a Tome the Typewriter's secrets. */
export function tomeSecrets(s: GameState, a: Asset) {
  const extra =
    usesKind(a.code) === "secrets" && hasTrait(a.code, "Tome")
      ? s.player.assets
          .filter((x) => x.code === "60272")
          .reduce((n, x) => n + Math.max(0, x.uses), 0)
      : 0;
  return a.uses + extra;
}
/** Spend uses from an asset. A Tome spends its own secrets first, then the
 * Typewriter's; "If there are no secrets on Typewriter, discard it." */
function spendSecret(s: GameState, a: Asset, n = 1) {
  for (let i = 0; i < n; i++) {
    if (a.uses > 0) {
      a.uses--;
      continue;
    }
    const tw = hasTrait(a.code, "Tome") ? typewriter(s) : undefined;
    if (!tw) break;
    tw.uses--;
    log(s, `Typewriter: 1 secret is spent for ${card(a.code).name}.`);
    if (tw.uses <= 0) {
      log(s, "There are no secrets on Typewriter.");
      discardAsset(s, tw.id);
    }
  }
}
/** Extra Rations: your investigator or an Ally you control, with damage. */
const rationTargets = (s: GameState) => [
  ...(s.player.damage > 0 && !s.player.threats.includes("60453")
    ? [
        {
          id: s.player.code,
          label: card(s.player.code).name,
          damage: s.player.damage,
        },
      ]
    : []),
  ...s.player.assets
    .filter((a) => a.damage > 0 && hasTrait(a.code, "Ally"))
    .map((a) => ({ id: a.id, label: card(a.code).name, damage: a.damage })),
];
/** Hypnotize: "Choose a non-Elite enemy at your location." */
const hypnoTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !card(en.code).traits?.includes("Elite") &&
      !immune(en.code),
  );
/** Investigators and Ally assets at the active investigator's location with
 * damage that can be healed. Called to Guinée: "You cannot heal damage." */
function damageTargets(s: GameState) {
  return survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => [
      ...(p.damage > 0 && !p.threats.includes("60453")
        ? [{ id: p.code, label: card(p.code).name, damage: p.damage }]
        : []),
      ...p.assets
        .filter(
          (a) =>
            a.damage > 0 && card(a.code).health && hasTrait(a.code, "Ally"),
        )
        .map((a) => ({
          id: a.id,
          label: `${card(a.code).name} (${card(p.code).name})`,
          damage: a.damage,
        })),
    ]);
}
/** Called to Guinée: "You cannot heal damage." */
const canHealDamage = (p: Investigator) => !p.threats.includes("60453");
/** Heal damage from an investigator or asset. */
function healDamage(s: GameState, target: string, amount: number) {
  const investigator = party(s).find((p) => p.code === target);
  const owner = party(s).find((p) => p.assets.some((a) => a.id === target));
  const ref = investigator || owner?.assets.find((a) => a.id === target);
  if (!ref || amount <= 0) return 0;
  if (investigator?.threats.includes("60453")) {
    log(
      s,
      `Called to Guinée: ${card(investigator.code).name} cannot heal damage.`,
    );
    return 0;
  }
  const healed = Math.min(ref.damage, amount);
  ref.damage -= healed;
  // Sacrificial Doll takes a hand slot again above 3 remaining health.
  if (healed && investigator?.assets.some((a) => a.code === "60458"))
    handSlotCheck(s, investigator);
  return healed;
}
/** Charge-bearing assets at the active investigator's location below their
 * printed uses. */
const chargedAssets = (s: GameState) =>
  survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => p.assets)
    .filter(
      (a) => usesKind(a.code) === "charges" && a.uses < printedUses(a.code),
    );
/** Miguel de la Cruz's Traps and the other events that attach to a location. */
const TRAPS = new Set(["60562", "60563", "60566", "60578", "60581"]);
const ATTACH_EVENTS = new Set([...TRAPS, "60565"]);
/** "Prey (X only)": the enemy engages and hunts only that investigator. */
const PREY_ONLY: Record<string, string> = {
  [C(9)]: C(7),
  "60553": "60551",
  "60103": "60101",
};
/** Feline Hybrid: "immune to player card effects". */
const immune = (code: string) =>
  !!card(code)?.text?.includes("immune to player card effects");
const elusive = (code: string) => !!card(code)?.text?.startsWith("Elusive.");
function attachmentAt(s: GameState, id?: string) {
  for (const l of s.locations) {
    const a = l.attached?.find((x) => x.id === id);
    if (a) return { l, a };
  }
  return undefined;
}
function discardAttachment(s: GameState, id?: string) {
  const found = attachmentAt(s, id);
  if (!found) return;
  const { l, a } = found;
  l.attached = l.attached!.filter((x) => x.id !== a.id);
  if (!l.attached.length) delete l.attached;
  party(s)
    .find((p) => p.code === a.owner)
    ?.discard.push({ id: a.id, code: a.code });
  log(s, `${card(a.code).name} is discarded from ${card(l.code).name}.`);
}
/** "Limit 1 Trap per location" and Hidden Shelter's "Limit 1 per location". */
const attachBlocked = (s: GameState, at: string, code: string) =>
  !!s.locations
    .find((l) => l.code === at)
    ?.attached?.some((a) =>
      TRAPS.has(code) ? TRAPS.has(a.code) : a.code === code,
    );
/** Same Old Thing: supplies spent as resources for events at its location. */
const sameOldThings = (s: GameState, at = s.player.location) =>
  survivors(s)
    .filter((p) => p.location === at)
    .flatMap((p) => p.assets)
    .filter((a) => a.code === "60561" && a.uses > 0);
const eventSupplies = (s: GameState, code: string) =>
  card(code).type_code === "event"
    ? sameOldThings(s).reduce((n, a) => n + a.uses, 0)
    : 0;
/** Pay a card's printed cost, events first from Same Old Thing supplies. */
/** Robes of Endless Night: "When you play a Spell card, exhaust Robes of
 * Endless Night: Reduce the cost of that card by 1." */
const robesFor = (s: GameState, code: string) =>
  hasTrait(code, "Spell") && playCost(code, s) > 0
    ? s.player.assets.find((a) => a.code === "60412" && !a.exhausted)
    : undefined;
/** Ceremonial Robes (1): "Reduce the cost of the first Spell or Ritual card
 * you play each round by 1." */
const ceremonial = (s: GameState, code: string, who = s.player) =>
  (hasTrait(code, "Spell") || hasTrait(code, "Ritual")) &&
  !who.flags.ceremonial &&
  who.assets.some((a) => a.code === "60470");
/** The cost of an event played from a reaction window, after Ceremonial
 * Robes. */
const windowCost = (
  s: GameState,
  who: Investigator,
  code: string,
  base: number,
) => Math.max(0, base - (base > 0 && ceremonial(s, code, who) ? 1 : 0));
/** Whether an investigator can pay for a reaction-window event in hand. */
const canPayWindow = (
  s: GameState,
  who: Investigator,
  code: string,
  base: number,
) =>
  who.hand.some((c) => c.code === code) &&
  who.resources >= windowCost(s, who, code, base);
/** Ritual Dagger: "After you play a Spell event, take 1 damage and exhaust
 * Ritual Dagger: Shuffle that event into your deck instead of discarding
 * it." */
function daggerOffer(s: GameState, id: string, who = s.player): Effect[] {
  const c =
    (s.limbo || []).find((x) => x.id === id) ||
    who.hand.find((x) => x.id === id);
  const code = c?.code || "";
  if (card(code)?.type_code !== "event" || !hasTrait(code, "Spell")) return [];
  const dagger = who.assets.find((a) => a.code === "60475" && !a.exhausted);
  return dagger
    ? [eff("daggerOffer", { actor: who.code, id, target: dagger.id })]
    : [];
}
function payCost(s: GameState, code: string) {
  let cost = playCost(code, s);
  if (ceremonial(s, code)) {
    s.player.flags.ceremonial = true;
    if (cost > 0) {
      cost--;
      log(s, `Ceremonial Robes: ${card(code).name} costs 1 less.`);
    }
  }
  const robes = robesFor(s, code);
  if (robes) {
    robes.exhausted = true;
    cost--;
    log(s, `Robes of Endless Night: ${card(code).name} costs 1 less.`);
  }
  if (card(code).type_code === "event")
    for (const a of sameOldThings(s)) {
      const n = Math.min(cost, a.uses);
      if (!n) continue;
      a.uses -= n;
      cost -= n;
      log(s, `Same Old Thing pays ${n} for ${card(code).name}.`);
      if (a.uses <= 0) discardAsset(s, a.id);
    }
  spend(s, cost);
}
/** Miguel de la Cruz: "You may take an additional action during your turn,
 * which may only be used to play an event." */
export const bonusEvent = (s: GameState, cardCode?: string) =>
  s.player.code === "60551" &&
  !s.player.flags.extraEvent &&
  (!cardCode ||
    (card(cardCode).type_code === "event" &&
      !card(cardCode).text?.startsWith("Fast.")));
/** Enemies a fight event may target: not immune to player card effects. */
const eventFightTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      (!en.aloof || en.engaged) &&
      !immune(en.code),
  );
/** Guerrilla Tactics: an enemy here, or at a connecting location as if
 * engaged with you. */
const guerrillaTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      !immune(en.code) &&
      (availableConnections(s).includes(en.location) ||
        (en.location === s.player.location &&
          (!en.aloof || en.engaged || en.engagedWith === s.player.code))),
  );
/** "Attempt that skill test again": the target must still be a legal one. */
function retestLegal(s: GameState, t: Test) {
  if (!["fight", "evade", "investigate"].includes(t.kind)) return true;
  if (t.kind === "investigate")
    return t.target === s.player.location || !!attachmentAt(s, t.source);
  const en = activeEnemy(s, t.target);
  if (!en) return false;
  if (attachmentAt(s, t.source) || ["60564", "60576"].includes(t.source || ""))
    return true;
  if (en.location !== s.player.location) return false;
  if (t.kind === "evade")
    return en.engaged && (!en.engagedWith || en.engagedWith === s.player.code);
  return (
    !en.aloof ||
    en.engaged ||
    WEAPONS[asset(s, t.source)?.code || ""]?.ability === "longbow"
  );
}
/** Lonnie Ritter: damaged Item assets at your location. */
const lonnieItems = (s: GameState) =>
  survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => p.assets)
    .filter((a) => hasTrait(a.code, "Item"));
/** Loner: "Move to an empty connecting location." */
const emptyConnections = (s: GameState) =>
  availableConnections(s).filter(
    (c) =>
      !survivors(s).some((p) => p.location === c) &&
      !s.enemies.some((en) => en.location === c),
  );
/** Traps react to an enemy entering their location; Hidden Shelter leaves. */
/** Makeshift Bomb: "After an enemy or investigator enters attached location,
 * discard Makeshift Bomb: Deal 3 damage to each enemy and investigator at that
 * location." */
function bombGroups(s: GameState, l: GameState["locations"][number]) {
  return (l.attached || [])
    .filter((a) => a.code === "60581")
    .map((a) =>
      group(`Makeshift Bomb · ${card(l.code).name}`, [
        eff("bombOffer", { actor: a.owner, id: a.id }),
      ]),
    );
}
function trapsEntered(s: GameState, at: string, enemyId: string, bombs = true) {
  const l = s.locations.find((x) => x.code === at);
  if (!l?.attached) return;
  for (const a of [...l.attached])
    if (a.code === "60565") {
      // Hidden Shelter: "Forced - After an enemy enters this location:
      // Discard Hidden Shelter."
      discardAttachment(s, a.id);
    }
  const en = activeEnemy(s, enemyId);
  if (!en) return;
  ordered(
    s,
    "Choose trap reaction order",
    (l.attached || [])
      // Glassing only investigates; Decoy Trap and Lie in Wait affect the
      // enemy, so they ignore one immune to player card effects.
      .filter(
        (a) =>
          TRAPS.has(a.code) &&
          a.code !== "60581" &&
          !a.exhausted &&
          (a.code === "60563" || !immune(en.code)),
      )
      .map((a) =>
        group(`${card(a.code).name} · ${card(en.code).name}`, [
          eff(a.code === "60578" ? "ropeOffer" : "trapOffer", {
            actor: a.owner,
            id: a.id,
            target: en.id,
          }),
        ]),
      )
      .concat(bombs ? bombGroups(s, l) : []),
    s.leadInvestigator,
  );
}
/** Spiritual Charm: non-Elite enemies at your location or a connecting one. */
const spiritualTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      !hasTrait(en.code, "Elite") &&
      !immune(en.code) &&
      (en.location === s.player.location ||
        availableConnections(s).includes(en.location)),
  );
/** Spell or Ritual assets Favor of Baalshandor can play at 3 less. */
const favorAssets = (s: GameState, except?: string) =>
  s.player.hand.filter(
    (c) =>
      c.id !== except &&
      (hasTrait(c.code, "Spell") || hasTrait(c.code, "Ritual")) &&
      assetPlayable(s, c, 3),
  );
/** Spell or Charm assets Mirror Form can put into play. */
const mirrorAssets = (s: GameState) =>
  s.player.hand.filter(
    (c) =>
      (hasTrait(c.code, "Spell") || hasTrait(c.code, "Charm")) &&
      assetPlayable(s, c, 99),
  );
const CHAOS_SYMBOLS = new Set([
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "elder_sign",
  "auto_fail",
]);
const CHAIN_LIMIT = 20;
/** Shared by the real draw and the public, pre-reaction odds. */
function tokenModifier(s: GameState, token: string, p: Investigator) {
  const hard = hardDifficulty(s);
  switch (token) {
    case "elder_sign":
      return elderValue(p.code);
    case "skull":
      return -(s.act + (hard ? 1 : 0));
    case "elder_thing":
      return hard ? -4 : -3;
    case "tablet":
      return hard ? -2 : -1;
    default:
      return Number(token) || 0;
  }
}
const candleSymbol = (token: string, ignored?: string) =>
  token !== ignored &&
  ["skull", "cultist", "tablet", "elder_thing"].includes(token);
const candleBonus = (p: Investigator) =>
  p.assets.filter((a) => a.code === "60405").length;
/** Draw chaos tokens as the scenario resolves them, from a first token or from
 * the given pool. Returns the total modifier. */
function drawChain(s: GameState, t: Test, remaining: string[], first?: string) {
  let mod = 0;
  for (let i = 0; i < CHAIN_LIMIT; i++) {
    let token: string;
    if (i === 0 && first !== undefined) token = first;
    else {
      if (!remaining.length) break;
      const index = Math.floor(random(s) * remaining.length);
      [token] = remaining.splice(index, 1);
    }
    t.tokens.push(token);
    // Defiance: "Ignore the effects of the chosen symbol during this test
    // (including its modifier)."
    if (token === t.defiance || token === "auto_fail") break;
    mod += tokenModifier(s, token, s.player);
    if (token !== "tablet") break;
  }
  return mod;
}
/** The elder sign's printed modifier for each investigator. */
const elderValue = (code: string) =>
  code === C(7) || code === "60451" ? 0 : code === "60351" ? 2 : 1;
/** "Get over here!": a non-Elite enemy here or at a connecting location. */
const overHereTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      !hasTrait(en.code, "Elite") &&
      !immune(en.code) &&
      (en.location === s.player.location ||
        availableConnections(s).includes(en.location)),
  );
/** A play cost; X costs (printed as -2) are paid when the card resolves. */
export const playCost = (code: string, s?: GameState) =>
  // Extensive Research: "Reduce the cost to play Extensive Research by 1 for
  // each other card in your hand."
  code === "60216" && s
    ? Math.max(0, (card(code).cost || 0) - (s.player.hand.length - 1))
    : Math.max(0, card(code).cost || 0);
/** "A skill test on a scenario card": a location, an encounter card, an
 * enemy from the encounter deck, an act or an agenda (Grimoire, "Card
 * Types"). Player weaknesses are player cards. */
function scenarioTest(s: GameState, t: Test) {
  const target = activeEnemy(s, t.target);
  if (target) return !!card(target.code).encounter_code;
  if (t.target && card(t.target)?.type_code === "location") return true;
  if (t.source === "agenda1" || t.source === "agenda2") return true;
  return !!(t.source && card(t.source)?.encounter_code);
}
/** Pay Your Dues: non-Elite enemies here whose remaining health is payable. */
const duesTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !card(en.code).traits?.includes("Elite") &&
      !immune(en.code) &&
      enemyHealth(s, en) - en.damage <= s.player.resources,
  );
/** Each location of the shortest path from here to another location. */
function pathTo(s: GameState, to: string) {
  const steps: string[] = [];
  let at = s.player.location;
  for (let n = 0; at !== to && n < 10; n++) {
    const left = distance(s, at, to);
    const next = availableConnections(s, at).find(
      (c) => distance(s, c, to) === left - 1,
    );
    if (!next) break;
    steps.push(next);
    at = next;
  }
  return steps;
}
/** Restrained: "Attached enemy cannot ready." */
const restrained = (s: GameState, enemyId: string) =>
  survivors(s).some((p) =>
    p.assets.some((a) => a.code === "60165" && a.attachedTo === enemyId),
  );
function readyEnemy(s: GameState, en: Enemy) {
  if (!restrained(s, en.id)) en.exhausted = false;
}
/** Investigators and Ally assets at the active investigator's location. */
function horrorTargets(s: GameState, hurtOnly = true) {
  return survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => [
      { id: p.code, label: card(p.code).name, horror: p.horror },
      ...p.assets
        .filter((a) => card(a.code).sanity && hasTrait(a.code, "Ally"))
        .map((a) => ({
          id: a.id,
          label: `${card(a.code).name} (${card(p.code).name})`,
          horror: a.horror,
        })),
    ])
    .filter((t) => !hurtOnly || t.horror > 0);
}
/** Offer a choice of horror targets; a single eligible target needs no question. */
function chooseHorrorTarget(
  s: GameState,
  title: string,
  description: string,
  effects: (target: string) => Effect[],
  optional = false,
  hurtOnly = true,
) {
  const targets = horrorTargets(s, hurtOnly);
  if (!targets.length) return;
  if (targets.length === 1 && !optional) {
    front(s, ...effects(targets[0].id));
    return;
  }
  choice(s, title, description, [
    ...targets.map((t) =>
      option(t.id, `${t.label} · ${t.horror} horror`, effects(t.id)),
    ),
    ...(optional ? [option("skip", "Decline", [])] : []),
  ]);
}
/**
 * Heal horror from an investigator or asset. The healer's "after you heal
 * horror" reactions answer: Carolyn Fern, Private Practice and Experimental
 * Psychology. Healing nothing triggers nothing (Grimoire, "Heal").
 */
function healHorror(
  s: GameState,
  target: string,
  amount: number,
  healer = s.player.code,
) {
  const investigator = party(s).find((p) => p.code === target);
  const ally = party(s)
    .flatMap((p) => p.assets)
    .find((a) => a.id === target);
  const ref = investigator || ally;
  if (!ref || amount <= 0) return 0;
  const healed = Math.min(ref.horror, amount);
  if (!healed) return 0;
  ref.horror -= healed;
  log(
    s,
    `${card(healer).name} heals ${healed} horror from ${card(ref.code).name}.`,
    "good",
  );
  const h = party(s).find((p) => p.code === healer);
  if (!h || h.status !== "active") return healed;
  const groups: TimingGroup[] = [];
  // Carolyn: "After you heal 1 or more horror from an investigator or Ally
  // asset: Discover 1 clue at your location. (Limit once per round.)"
  if (
    h.code === "60251" &&
    (investigator || (ally && hasTrait(ally.code, "Ally")))
  )
    groups.push(
      group("Carolyn Fern · discover 1 clue", [
        eff("carolyn", { actor: h.code }),
      ]),
    );
  for (const a of h.assets) {
    if (a.code === "60257")
      groups.push(
        group("Private Practice · gain 1 resource", [
          eff("privatePractice", { actor: h.code, id: a.id }),
        ]),
      );
    if (a.code === "60252" && investigator)
      groups.push(
        group(
          `Experimental Psychology · +2 for ${card(investigator.code).name}`,
          [
            eff("psychBoost", {
              actor: h.code,
              id: a.id,
              target: investigator.code,
            }),
          ],
        ),
      );
  }
  ordered(s, "Choose healing reaction order", groups, h.code);
  return healed;
}
/** An attachment is discarded when the card it is attached to leaves play. */
function sweepAttachments(s: GameState) {
  const inPlay = new Set([
    ...party(s).flatMap((p) => p.assets.map((a) => a.id)),
    ...s.enemies.map((en) => en.id),
  ]);
  for (const p of party(s)) {
    for (const a of [...p.assets])
      if (a.attachedTo && !inPlay.has(a.attachedTo)) {
        p.assets = p.assets.filter((x) => x.id !== a.id);
        p.discard.push({ id: a.id, code: a.code });
        log(
          s,
          `${card(a.code).name} is discarded: the card it was attached to left play.`,
        );
      }
    // Iron Sights promised its bonus to the attached asset. A Firearm that
    // left play and returns is a new card in play and has no such promise.
    for (const flag of Object.keys(p.flags))
      if (flag.startsWith("sights_") && !inPlay.has(flag.slice(7)))
        delete p.flags[flag];
  }
}
function removeHand(s: GameState, id: string, discard = true) {
  const i = s.player.hand.findIndex((c) => c.id === id);
  if (i < 0) return;
  const [c] = s.player.hand.splice(i, 1);
  if (discard) s.player.discard.push(c);
  return c;
}
function enterLimbo(s: GameState, id: string, owner = s.player) {
  const i = owner.hand.findIndex((c) => c.id === id);
  if (i < 0) return;
  const [c] = owner.hand.splice(i, 1);
  (s.limbo ||= []).push({ ...c, owner: owner.code });
}
function leaveLimbo(s: GameState, ids: string[], discard = true) {
  for (const c of s.limbo || []) {
    if (!ids.includes(c.id)) continue;
    const owner = party(s).find((p) => p.code === c.owner)!;
    if (c.returnToDeck && discard) {
      // Isabelle's recovered skill card goes back into her deck, not the discard.
      owner.deck.push({ id: c.id, code: c.code });
      shuffle(s, owner.deck);
      log(
        s,
        `${card(c.code).name} is shuffled back into ${card(owner.code).name}’s deck.`,
      );
    } else
      (discard ? owner.discard : owner.hand).push({ id: c.id, code: c.code });
  }
  s.limbo = (s.limbo || []).filter((c) => !ids.includes(c.id));
}
const necronomicon = (p: Investigator) => p.threats.includes(C(12));
type CardRef = {
  id: string;
  name: string;
  owner: string;
  ref: Investigator | Asset | Enemy;
};
function cardsAt(s: GameState, at: string): CardRef[] {
  return [
    ...survivors(s)
      .filter((p) => p.location === at)
      .flatMap((p) => [
        { id: p.code, name: card(p.code).name, owner: p.code, ref: p },
        ...p.assets
          .filter((a) => card(a.code).health || card(a.code).sanity)
          .map((a) => ({
            id: a.id,
            name: `${card(a.code).name} (${card(p.code).name})`,
            owner: p.code,
            ref: a,
          })),
      ]),
    ...s.enemies
      .filter((en) => en.location === at)
      .map((en) => ({
        id: en.id,
        name: card(en.code).name,
        owner: en.owner || "scenario",
        ref: en,
      })),
  ];
}
function findCard(s: GameState, id: string): CardRef | undefined {
  for (const p of party(s)) {
    if (p.code === id)
      return { id, name: card(p.code).name, owner: p.code, ref: p };
    const a = p.assets.find((a) => a.id === id);
    if (a) return { id, name: card(a.code).name, owner: p.code, ref: a };
  }
  const en = activeEnemy(s, id);
  if (en)
    return {
      id: en.id,
      name: card(en.code).name,
      owner: en.owner || "scenario",
      ref: en,
    };
  return undefined;
}
const charmSources = (s: GameState, type?: string) =>
  cardsAt(s, s.player.location).filter((c) =>
    type === "damage"
      ? c.ref.damage > 0
      : type === "horror" && "horror" in c.ref && c.ref.horror > 0,
  );
const charmDestinations = (s: GameState, type: string, exclude: string) =>
  cardsAt(s, s.player.location).filter(
    (c) =>
      c.owner === s.player.code &&
      c.id !== exclude &&
      ("status" in c.ref ||
        ("horror" in c.ref &&
          (type === "damage"
            ? (card(c.ref.code).health || 0) > c.ref.damage
            : (card(c.ref.code).sanity || 0) > c.ref.horror))),
  );
function enemyEntered(s: GameState, at: string, enemyId?: string) {
  if (enemyId) trapsEntered(s, at, enemyId);
  for (const p of survivors(s))
    if (p.location === at && p.threats.includes(C(102)))
      front(s, eff("damage", { horror: 1, source: C(102), actor: p.code }));
}
function assetPlayable(s: GameState, c: Instance, discount = 0) {
  const def = card(c.code);
  return (
    def.type_code === "asset" &&
    !necronomicon(s.player) &&
    s.player.resources >= Math.max(0, (def.cost || 0) - discount) &&
    !(
      def.is_unique &&
      survivors(s).some((p) =>
        p.assets.some((a) => card(a.code).name === def.name),
      )
    ) &&
    !(def.text?.includes("Limit 1 per investigator") && has(s, c.code))
  );
}
/** A card leaving play returns its sealed chaos token to the bag. */
function releaseSealed(s: GameState, a: { code: string; sealed?: string }) {
  if (!a.sealed) return;
  s.bag.push(a.sealed);
  log(
    s,
    `${card(a.code).name} leaves play; the sealed ${a.sealed.replaceAll("_", " ")} token returns to the chaos bag.`,
  );
  delete a.sealed;
}
function sealedPremonition(s: GameState) {
  for (const p of party(s)) {
    const a = p.assets.find((a) => a.code === C(64) && a.sealed);
    if (a) return { owner: p, asset: a };
  }
  return undefined;
}
/** Premonition replaces the next reveal, including a reveal outside a test.
 * Callers take a snapshot of the pool first to prevent drawing it twice. */
function takeSealedToken(s: GameState) {
  const premonition = sealedPremonition(s);
  if (!premonition) return;
  const { owner, asset } = premonition;
  const token = asset.sealed!;
  owner.assets = owner.assets.filter((a) => a.id !== asset.id);
  owner.discard.push({ id: asset.id, code: asset.code });
  s.bag.push(token);
  log(
    s,
    `Premonition: the sealed ${token.replaceAll("_", " ")} token is revealed instead of a draw, then returned to the bag.`,
  );
  return token;
}
/** A peek does not necessarily change either deck or the RNG seed. Record
 * the disclosure separately so undo can still correct later ordering steps. */
function inspectEncounters(s: GameState, count: number) {
  const top = s.encounterDeck.slice(0, count);
  if (top.length) s.flags.game_lastDeckLook = s.nextId;
  return top;
}
const mayParticipate = (s: GameState, actor: string) =>
  !s.peril || s.peril === actor;
const ASSET_REACTIONS = new Set([
  "dorothy",
  "autopsy",
  "assetReward",
  "covert",
  "logan",
  "bandage",
  "bodyguard",
  "hunterInstinct",
  "cleaverHeal",
  "jim",
  "cloak",
  "twin45",
  "serviceRevolver",
  "privatePractice",
  "psychBoost",
]);
const REACTIONS = new Set([
  "daniela",
  "fieldDressing",
  "ropeOffer",
  "bombOffer",
  "autopsy",
  "dexter",
  "jim",
  "cloak",
  "twin45",
  "bandage",
  "bodyguard",
  "gatherIntel",
  "hunterInstinct",
  "assetReward",
  "lessonLearned",
  "logan",
  "covert",
  "aleks",
  "dorothy",
  "joe",
  "lookFound",
  "cleaverHeal",
  "serviceRevolver",
  "restrained",
  "bounty",
  "rookieCop",
  "vestSearch",
  "carolyn",
  "privatePractice",
  "psychBoost",
  "studentHeal",
  "archivistSearch",
  "andre",
  "noses",
  "marie",
  "trapOffer",
  "hound",
  "retest",
  "rabbit",
  "defeatReward",
  "safeguard",
  "relentless",
  "glory",
  "counterpunch",
  "harvey",
  "cigarette",
  "sherman",
  "stella",
  "grimm",
  "grit",
  "dumbLuck",
  "oops",
  "vault",
  "whitton",
  "disc",
]);
function discardable(s: GameState) {
  return s.player.hand.filter((c) => !card(c.code).subtype_code);
}
export function stats(s: GameState, skill: Skill, kind = "", p = s.player) {
  let n = card(p.code)[`skill_${skill}`] || 0;
  for (const a of p.assets) {
    const bonus = STATIC_BONUSES[a.code];
    if (!bonus || (bonus.onlyWhile && bonus.onlyWhile !== kind)) continue;
    n += bonus[skill] || 0;
  }
  const inHand = p.hand.length;
  for (const a of p.assets) {
    // Celaeno Fragments: 5 or more cards in hand +1 intellect, 10 or more +1
    // willpower, 15 or more another +1 intellect.
    if (a.code === "60206") {
      if (skill === "intellect")
        n += (inHand >= 5 ? 1 : 0) + (inHand >= 15 ? 1 : 0);
      if (skill === "willpower" && inHand >= 10) n += 1;
    }
    // Whitton Greene: "While you control a Tome or Relic asset, you get +1
    // [intellect]."
    if (
      a.code === "60213" &&
      skill === "intellect" &&
      p.assets.some(
        (x) => hasTrait(x.code, "Tome") || hasTrait(x.code, "Relic"),
      )
    )
      n += 1;
  }
  // Grit Your Teeth: "+1 to each of your skills for the remainder of the
  // round."
  n += Number(p.flags.grit || 0);
  // The Black Fan: "While you have 20+ resources, you get +1 to each of your
  // skills."
  if (fan(p, 20)) n += 1;
  // Encyclopedia: "+2 to a skill of your choice until the end of the phase."
  n += Number(p.flags[`ency_${skill}_${s.phase}`] || 0);
  return n;
}
export function createGame(
  difficulty: Difficulty = "standard",
  seed = Date.now() >>> 0 || 1,
  investigatorCodes: string[] = [C(4)],
  decks: Record<string, string[]> = {},
): GameState {
  for (const [code, deck] of Object.entries(decks))
    if (!validCampaignDeck(code, deck))
      throw new Error(
        `The campaign deck for ${card(code)?.name || code} is not legal.`,
      );
  if (
    investigatorCodes.length < 1 ||
    investigatorCodes.length > 3 ||
    new Set(investigatorCodes).size !== investigatorCodes.length ||
    investigatorCodes.some((c) => !STARTER_DECKS[c])
  )
    throw new Error("Choose 1–3 different supported investigators.");
  const s: GameState = {
    version: 3,
    id: `case-${seed}`,
    seed: seed || 1,
    nextId: 1,
    difficulty,
    introduction: "campaign",
    status: "mulligan",
    phase: "investigation",
    round: 1,
    act: 1,
    agenda: 1,
    doom: 0,
    player: {
      code: investigatorCodes[0],
      actions: 3,
      actionsTaken: 0,
      turnEnded: false,
      turnStarted: false,
      mulliganDone: false,
      status: "active",
      flags: {},
      xp: 0,
      physicalTrauma: 0,
      mentalTrauma: 0,
      location: SCENARIO.start,
      resources: 5,
      clues: 0,
      damage: 0,
      horror: 0,
      hand: [],
      deck: [],
      discard: [],
      assets: [],
      threats: [],
    },
    companions: [],
    partyOrder: [...investigatorCodes],
    leadInvestigator: investigatorCodes[0],
    turnInvestigator: investigatorCodes[0],
    locations: SCENARIO.locations.map((code) => ({
      code,
      revealed: code === SCENARIO.start,
      active: code === SCENARIO.start,
      clues:
        code === SCENARIO.start
          ? (card(code).clues || 0) * investigatorCodes.length
          : 0,
      fire: false,
      reduction: 0,
    })),
    enemies: [],
    encounterDeck: [],
    encounterDiscard: [],
    fireSetAside: SCENARIO.fireSetAside,
    flags: {},
    bag: [...BAGS[difficulty]],
    queue: [],
    event: null,
    eventHistory: [],
    eventSerial: 0,
    decision: null,
    test: null,
    log: [],
    error: null,
    victory: [],
    campaign: {
      notes: [],
      xp: 0,
      physicalTrauma: 0,
      mentalTrauma: 0,
      result: null,
    },
  };
  s.companions = investigatorCodes
    .slice(1)
    .map((c) => ({ ...structuredClone(s.player), code: c }));
  for (const p of party(s)) {
    const list = decks[p.code];
    if (list) p.deckList = [...list];
    p.deck = shuffle(
      s,
      (list || STARTER_DECKS[p.code]).map((c) => instance(s, c)),
    );
    // "Permanent" cards begin the game in play, outside the deck.
    for (const c of p.deck.filter((x) => permanent(x.code)))
      p.assets.push({
        ...c,
        exhausted: false,
        uses: printedUses(c.code),
        damage: 0,
        horror: 0,
      });
    p.deck = p.deck.filter((x) => !permanent(x.code));
    // Endurance: "Starting. (You may begin the game with 1 copy of a
    // starting card in your opening hand.)"
    const starting = p.deck.findIndex((c) =>
      card(c.code).text?.startsWith("Starting."),
    );
    if (starting >= 0) p.hand.push(...p.deck.splice(starting, 1));
    const setAside: Instance[] = [];
    while (p.hand.length < 5) {
      const c = p.deck.shift()!;
      if (card(c.code).subtype_code) setAside.push(c);
      else p.hand.push(c);
    }
    p.deck = shuffle(s, [...p.deck, ...setAside]);
  }
  s.encounterDeck = shuffle(s, [...SCENARIO.encounterDeck]);
  log(
    s,
    "You arrive at Miskatonic University. Your friend is missing. The room is in disarray.",
    "story",
  );
  recordDiscoveries(s);
  return s;
}
/** Dead Ends in hand and Unbroken Web in play each cost 2 experience. */
const xpPenalty = (p: Investigator) =>
  (p.hand.some((c) => c.code === C(6)) ? 2 : 0) +
  (p.threats.includes("60253") ? 2 : 0);
function checkDefeat(s: GameState) {
  if (s.player.status !== "active") return;
  if (s.player.damage >= health(s) || s.player.horror >= sanity(s)) {
    if (s.player.damage >= health(s) && s.player.horror >= sanity(s)) {
      choice(
        s,
        "Choose trauma",
        "Damage and horror defeated you simultaneously. Choose one type of trauma.",
        [
          option("physical", "Suffer 1 physical trauma", [
            eff("defeat", { source: "physical" }),
          ]),
          option("mental", "Suffer 1 mental trauma", [
            eff("defeat", { source: "mental" }),
          ]),
        ],
      );
      return;
    }
    if (s.player.damage >= health(s)) s.player.physicalTrauma++;
    if (s.player.horror >= sanity(s)) s.player.mentalTrauma++;
    elimination(s, "defeated");
  }
}
function victoryXP(s: GameState) {
  return (
    s.victory.reduce((a, c) => a + (card(c).victory || 0), 0) +
    s.locations
      .filter((l) => l.active && l.revealed && l.clues === 0)
      .reduce((a, l) => a + (card(l.code).victory || 0), 0)
  );
}
function finish(s: GameState, result: string) {
  delete s.window;
  s.resolutionDepth = 0;
  leaveLimbo(
    s,
    (s.limbo || []).map((c) => c.id),
  );
  delete s.peril;
  s.queuedTests = [];
  s.testInProgress = false;
  s.status = "resolution";
  s.test = null;
  s.decision = null;
  s.queue = [];
  s.campaign.result = result;
  const success = result === "saved" || result === "pursuer";
  const earned =
    victoryXP(s) + (success ? 3 : 2) + (result === "saved" ? 1 : 0);
  const bearer =
    party(s).find((p) => p.code === s.campaign.armitageBearer) ||
    party(s).find((p) => p.assets.some((a) => a.code === C(115))) ||
    s.player;
  for (const p of party(s)) {
    const penalty = p.flags.game_xpPenalty ?? xpPenalty(p);
    p.xp = Math.max(0, earned - Number(penalty));
    // In Harm's Way: "When the game ends: Suffer 1 physical trauma." An
    // investigator eliminated earlier already resolved it and has an empty
    // threat area; the final agenda defeats investigators without that step.
    if (p.threats.includes(C(3))) p.physicalTrauma++;
    if (result === "saved") p.physicalTrauma++;
    else p.mentalTrauma++;
  }
  s.campaign.xp = s.player.xp;
  s.campaign.physicalTrauma = s.player.physicalTrauma;
  s.campaign.mentalTrauma = s.player.mentalTrauma;
  if (success)
    s.campaign.notes.push(
      "The investigators defeated their masked pursuer.",
      `${card(bearer.code).name} is the bearer of Dr. Henry Armitage.`,
    );
  s.campaign.notes.push(
    result === "saved"
      ? "The investigators saved Miskatonic University."
      : "Miskatonic University burned.",
  );
  log(
    s,
    result === "saved"
      ? "The university is saved. The investigation will continue."
      : "Smoke rises over Miskatonic. This night will stay with you.",
    "story",
  );
}
function discardEnemy(
  s: GameState,
  e: Enemy,
  defeated = false,
  credit = true,
  collect?: TimingGroup[],
) {
  s.enemies = s.enemies.filter((x) => x.id !== e.id);
  if (defeated && card(e.code).victory) {
    if (!s.victory.includes(e.code)) s.victory.push(e.code);
  } else if (e.owner)
    party(s)
      .find((p) => p.code === e.owner)
      ?.discard.push({ id: e.id, code: e.code });
  else s.encounterDiscard.push(e.code);
  if (!defeated) return;
  log(s, `${card(e.code).name} is defeated.`, "good");
  const follow: TimingGroup[] = [];
  if (e.code === C(123))
    follow.push(
      group(
        "Bystander · Doomed",
        [eff("doom", { amount: 1, actor: s.leadInvestigator })],
        0,
      ),
    );
  if (e.code === C(132))
    follow.push(
      group(
        "Mutated Experiment · horror",
        [
          eff("damageGroup", {
            actor: "scenario",
            data: {
              effects: survivors(s)
                .filter((p) => p.location === e.location)
                .map((p) => eff("damage", { horror: 1, actor: p.code })),
            },
          }),
        ],
        0,
      ),
    );
  if (e.code === C(114) && s.act === 4)
    follow.push(group("The Experiment · objective", [eff("victory")], 0));
  const logan = has(s, C(18));
  if (credit && logan && !logan.exhausted)
    follow.push(
      group("Logan Hastings", [
        eff("logan", { id: logan.id, actor: s.player.code }),
      ]),
    );
  if (credit) {
    // Boxing Gloves and Grete Wagner: "After you defeat an enemy".
    for (const a of s.player.assets)
      if (["60105", "60107"].includes(a.code) && !a.exhausted)
        follow.push(
          group(card(a.code).name, [
            eff("defeatReward", { actor: s.player.code, id: a.id }),
          ]),
        );
    // Glory: "Play after you defeat an enemy."
    follow.push(
      group("Glory · draw 2 cards", [eff("glory", { actor: s.player.code })]),
    );
  }
  // Autopsy Report: "After an enemy at your location is defeated, exhaust
  // Autopsy Report: Investigate. You get +X [intellect] for this
  // investigation, where X is the defeated enemy's printed health (to a
  // maximum of +5)."
  for (const p of survivors(s))
    if (p.location === e.location)
      for (const a of p.assets)
        if (a.code === "60276" && !a.exhausted)
          follow.push(
            group(`Autopsy Report · ${card(p.code).name}`, [
              eff("autopsy", {
                actor: p.code,
                id: a.id,
                amount: Math.min(5, card(e.code).health || 0),
              }),
            ]),
          );
  // Field Dressing: "Play after a Creature or Monster enemy at your location
  // is defeated."
  if (hasTrait(e.code, "Creature") || hasTrait(e.code, "Monster"))
    for (const p of survivors(s))
      if (p.location === e.location && p.hand.some((c) => c.code === "60571"))
        follow.push(
          group(`Field Dressing · ${card(p.code).name}`, [
            eff("fieldDressing", { actor: p.code }),
          ]),
        );
  // Bounty: "Play after an enemy at your location is defeated."
  for (const p of survivors(s))
    if (p.location === e.location && p.hand.some((c) => c.code === "60161"))
      follow.push(
        group(`Bounty · ${card(p.code).name}`, [
          eff("bounty", { actor: p.code, code: e.code }),
        ]),
      );
  if (collect) collect.push(...follow);
  else ordered(s, "Choose defeat effect order", follow, s.leadInvestigator);
}
function enemyDamage(s: GameState, id: string, n: number, credit = true) {
  const e = activeEnemy(s, id);
  if (!e) return;
  // Tommy Malloy: "When Tommy Malloy would take any amount of damage: Reduce
  // that amount to 1."
  if (e.code === "60103" && n > 1) {
    n = 1;
    log(s, "Tommy Malloy takes only 1 damage.", "bad");
  }
  const left = enemyHealth(s, e) - e.damage;
  e.damage += n;
  const triggers: TimingGroup[] = [];
  // Self-Destructive: "Forced - When you deal 1 or more damage to an enemy:
  // Take 1 damage."
  if (credit && n > 0 && s.player.threats.includes("60104"))
    triggers.push(
      group(
        "Self-Destructive · take 1 damage",
        [eff("damage", { damage: 1, actor: s.player.code, source: "60104" })],
        1,
      ),
    );
  // Relentless: "When you deal excess damage to an enemy, exhaust
  // Relentless: Place that excess damage on Relentless."
  // The excess is placed on one Relentless only.
  const relentless = s.player.assets.find(
    (x) => x.code === "60109" && !x.exhausted,
  );
  if (credit && n > left && relentless)
    triggers.push(
      group("Relentless · keep the excess damage", [
        eff("relentless", {
          actor: s.player.code,
          id: relentless.id,
          amount: n - left,
        }),
      ]),
    );
  if (credit && n > 0 && s.player.threats.includes(C(3))) {
    s.player.flags.game_harmsWay =
      Number(s.player.flags.game_harmsWay || 0) + 1;
    if (Number(s.player.flags.game_harmsWay) >= 3) {
      s.player.threats = s.player.threats.filter((c) => c !== C(3));
      s.player.discard.push(instance(s, C(3)));
      // The discarded card keeps no damage. If the deck is reshuffled and the
      // weakness is drawn again, it must start from zero, not discard itself
      // after the first hit.
      delete s.player.flags.game_harmsWay;
    }
    triggers.push(
      group(
        "In Harm’s Way",
        [eff("damage", { damage: 1, actor: s.player.code, source: C(3) })],
        1,
      ),
    );
  }
  if (e.damage >= enemyHealth(s, e)) discardEnemy(s, e, true, credit, triggers);
  ordered(s, "Choose damage effect order", triggers, s.leadInvestigator);
}
function discardAsset(
  s: GameState,
  id: string,
  defeated = false,
  collect?: TimingGroup[],
) {
  const owner = party(s).find((p) => p.assets.some((a) => a.id === id));
  const a = owner?.assets.find((a) => a.id === id);
  if (!a) return;
  owner!.assets = owner!.assets.filter((x) => x.id !== id);
  if (card(a.code).encounter_code) {
    // A story asset belongs to the scenario, not to the investigator who
    // controls it. It never enters a player's discard pile, where a reshuffle
    // would deal it back as an ordinary card. It is set aside, out of play;
    // the resolution still chooses its campaign bearer.
    log(
      s,
      `${card(a.code).name} ${defeated ? "is defeated" : "is discarded"} and set aside, out of play.`,
    );
  } else {
    owner!.discard.push({ id: a.id, code: a.code });
    log(
      s,
      `${card(a.code).name} ${defeated ? "is defeated" : "is discarded"}.`,
    );
  }
  releaseSealed(s, a);
  // University Archivist and Arcane Enlightenment give a Tome hand slot.
  if (["60260", "60205", "60181"].includes(a.code)) handSlotCheck(s, owner!);
  // Familiar Spirit leaving play: its Spell slot is gone.
  if (a.code === "60410") {
    const held = owner!.assets.find(
      (x) => card(x.code).slot?.replace(/ x\d+$/, "") === "Arcane",
    );
    if (held)
      front(s, eff("checkSlots", { actor: owner!.code, code: held.code }));
  }
  if (
    defeated &&
    a.code === C(16) &&
    s.enemies.some((e) => e.location === owner!.location)
  ) {
    const g = group(`Bodyguard · ${card(owner!.code).name}`, [
      eff("bodyguard", { actor: owner!.code }),
    ]);
    if (collect) collect.push(g);
    else ordered(s, "Choose reaction order", [g]);
  }
  if (defeated && a.code === "60157") {
    const g = group(`Rookie Cop · ${card(owner!.code).name}`, [
      eff("rookieCop", { actor: owner!.code }),
    ]);
    if (collect) collect.push(g);
    else ordered(s, "Choose reaction order", [g]);
  }
}
function testStart(
  s: GameState,
  kind: string,
  skill: Skill,
  difficulty: number,
  title: string,
  target?: string,
  source?: string,
  bonus = 0,
) {
  // Called by the Mists: "Forced - After you initiate a skill test with a
  // difficulty of 4 or higher: Take 1 damage."
  const mists = difficulty >= 4 && s.player.threats.includes("60503");
  // On the Beat: "Until the end of your turn, you get +3 skill value while
  // investigating or parleying."
  if (["investigate", "parley"].includes(kind) && s.player.flags.onTheBeat)
    bonus += 3 * Number(s.player.flags.onTheBeat);
  // The Red Clock: "you get +4 skill value for your next skill test." Like
  // Experimental Psychology it is not part of the test's initial bonus, so a
  // retest does not get it again.
  const clock = Number(s.player.flags.game_redClock || 0);
  if (clock) {
    delete s.player.flags.game_redClock;
    log(s, `The Red Clock: +${clock} skill value for this test.`);
  }
  // Experimental Psychology: "That investigator gets +2 skill value to their
  // next skill test this round."
  const boosted = Number(s.player.flags.psych || 0);
  if (boosted) {
    delete s.player.flags.psych;
    log(s, `Experimental Psychology: +${boosted} skill value for this test.`);
  }
  const test: Test = {
    kind,
    skill,
    difficulty: Math.max(0, difficulty),
    title,
    target,
    source,
    base: stats(s, skill, kind),
    bonus: bonus + boosted + clock,
    initial: bonus,
    committed: [] as string[],
    stage: "commit",
    tokens: [],
    modifier: 0,
  };
  if (s.testInProgress) {
    (s.queuedTests ||= []).push({ actor: s.player.code, test });
    if (mists) front(s, eff("damage", { damage: 1, source: "60503" }));
  } else if (mists) {
    // Called by the Mists: the damage comes as the test begins, before cards
    // are committed. The test opens right after it.
    s.testInProgress = true;
    (s.queuedTests ||= []).unshift({ actor: s.player.code, test });
    front(
      s,
      eff("damage", { damage: 1, source: "60503" }),
      eff("queuedTest", { actor: "scenario" }),
    );
  } else {
    s.testInProgress = true;
    forceArrogance(s, test);
    openWindow(s, {
      timing: "beforeCommit",
      title: "Before committing cards",
      actor: s.player.code,
      test,
    });
  }
  return test;
}
/** "A [skull], [cultist], [tablet], [elder_thing], or [auto_fail] symbol". */
const BAD_SYMBOLS = new Set([
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "auto_fail",
]);
/** Dark Future: "You cannot cancel or ignore [elder_sign], [skull],
 * [cultist], [tablet], [elder_thing], and [auto_fail] tokens." */
const cannotCancel = (p: Investigator | undefined, token: string) =>
  !!p?.threats.includes("60403") && CHAOS_SYMBOLS.has(token);
/** Nihilism: "Forced - After you reveal, cancel, or ignore an [auto_fail]
 * token: Take 1 damage and 1 horror." */
function nihilism(s: GameState, who: Investigator, tokens: string[]) {
  if (who.threats.includes("60404") && tokens.includes("auto_fail"))
    front(
      s,
      eff("damage", { actor: who.code, damage: 1, horror: 1, source: "60404" }),
    );
}
/** Draw tokens without replacement, reserving any sealed first token. */
function drawTokens(s: GameState, n: number) {
  const pool = [...s.bag];
  const first = takeSealedToken(s);
  const out = first ? [first] : [];
  while (out.length < n && pool.length)
    out.push(...pool.splice(Math.floor(random(s) * pool.length), 1));
  return out;
}
/** Jacqueline Fine at the performer's location, able to use her reaction. */
function jacquelineFor(s: GameState) {
  const j = survivors(s).find(
    (p) => p.code === "60401" && p.location === s.player.location,
  );
  if (!j || !mayParticipate(s, j.code)) return undefined;
  const arbiter = j.assets.find((a) => a.code === "60402" && !a.exhausted);
  return !j.flags.jacqueline || arbiter ? j : undefined;
}
/** Arrogance: "You must commit Arrogance to each eligible skill test you
 * perform." Committed when the test opens. */
function forceArrogance(s: GameState, test: Test) {
  const arrogance = s.player.hand.find((c) => c.code === "60303");
  if (!arrogance) return;
  enterLimbo(s, arrogance.id);
  test.committed.push(arrogance.id);
  log(s, `${card(s.player.code).name} must commit Arrogance.`, "bad");
}
function draw(s: GameState, n = 1) {
  front(s, eff("drawOne", { amount: n }));
}
function receiveDraw(s: GameState, cards: Instance[]) {
  s.player.hand.push(...cards);
  for (const c of cards) log(s, `Drew ${card(c.code).name}.`);
  // Harvey Walters: "After an investigator at your location draws 1 or more
  // cards from their deck during the investigation phase: That investigator
  // draws 1 card. (Limit once per round.)"
  const harvey = survivors(s).find(
    (p) =>
      p.code === "60201" && p.location === s.player.location && !p.flags.harvey,
  );
  if (cards.length && harvey && s.phase === "investigation")
    ordered(s, "Choose draw reaction order", [
      group("Harvey Walters · draw 1 more card", [
        eff("harvey", { actor: harvey.code, target: s.player.code }),
      ]),
    ]);
  front(s, ...cards.map((c) => eff("drawnCard", { id: c.id, code: c.code })));
}
function discover(
  s: GameState,
  n: number,
  target = s.player.location,
  web = true,
) {
  const l = s.locations.find((x) => x.code === target)!;
  const found = Math.min(l.clues, n);
  if (!found) return;
  // Unbroken Web: "[reaction] When you would discover any number of clues:
  // Place that much horror on Unbroken Web, instead. Then, discard this card
  // if there is 4 or more horror on it."
  if (web && s.player.threats.includes("60253")) {
    choice(
      s,
      "Unbroken Web",
      `You would discover ${found} clue${found === 1 ? "" : "s"} at ${card(target).name}. You may place that much horror on Unbroken Web instead; it is discarded at 4 horror. While it stays in play you earn 2 fewer experience.`,
      [
        option(
          "web",
          `Place ${found} horror on Unbroken Web`,
          [eff("webHorror", { amount: found })],
          `${Number(s.player.flags.game_web || 0)} of 4 horror on it now · the clues stay`,
        ),
        option("discover", `Discover ${found} clue${found === 1 ? "" : "s"}`, [
          eff("discover", { amount: n, target, data: { web: false } }),
        ]),
      ],
    );
    return;
  }
  l.clues -= found;
  s.player.clues += found;
  log(
    s,
    `Discovered ${found} clue${found === 1 ? "" : "s"} at ${card(target).name}.`,
    "good",
  );
  const triggers: TimingGroup[] = [];
  if (s.player.threats.includes(C(125)))
    triggers.push(
      group(
        "Unspeakable Truths · take 1 horror",
        [eff("damage", { horror: 1, source: C(125) })],
        0,
      ),
    );
  if (target === C(118))
    triggers.push(
      group(
        "Science Hall · discard a card",
        [eff("discardChoice", { title: "Science Hall", amount: 1 })],
        0,
      ),
    );
  if (target === C(119) && !s.player.flags.observatory) {
    triggers.push(
      group("Warren Observatory", [
        eff("optionalDraw", {
          title: "Warren Observatory",
          amount: 1,
          source: "observatory",
        }),
      ]),
    );
  }
  ordered(s, "Choose discovery effect order", triggers, s.leadInvestigator);
}
function revealLocation(s: GameState, c: string) {
  const l = s.locations.find((l) => l.code === c)!;
  if (!l.revealed) {
    l.revealed = true;
    l.clues =
      (card(c).clues || 0) *
      (card(c).clues_per_investigator === false ? 1 : partySize(s));
    log(s, `Discovered ${card(c).name}.`, "story");
    // Whitton Greene: "After you reveal a location ..., exhaust Whitton
    // Greene: Search the top 6 cards of your deck for a Tome or Relic asset
    // and draw it."
    const whitton = s.player.assets.find(
      (a) => a.code === "60213" && !a.exhausted,
    );
    if (whitton)
      ordered(s, "Choose reveal reaction order", [
        group("Whitton Greene · search for a Tome or Relic", [
          eff("whitton", { id: whitton.id }),
        ]),
      ]);
  }
}
function move(s: GameState, target: string) {
  const from = s.player.location;
  // Safeguard: "After another investigator moves from your location to a
  // connecting location, exhaust Safeguard: Move to that location."
  if (from !== target && availableConnections(s, from).includes(target))
    ordered(
      s,
      "Choose Safeguard order",
      survivors(s)
        .filter((p) => p.code !== s.player.code && p.location === from)
        .flatMap((p) =>
          p.assets
            .filter((a) => a.code === "60110" && !a.exhausted)
            .map((a) =>
              group(`Safeguard · ${card(p.code).name}`, [
                eff("safeguard", { actor: p.code, id: a.id, target }),
              ]),
            ),
        ),
      s.leadInvestigator,
    );
  s.player.location = target;
  revealLocation(s, target);
  s.enemies
    .filter(
      (e) => e.engaged && (!e.engagedWith || e.engagedWith === s.player.code),
    )
    .forEach((e) => {
      const enters = e.location !== target;
      e.location = target;
      e.engagedWith = s.player.code;
      // One Makeshift Bomb offer for the whole move, below.
      if (enters) trapsEntered(s, target, e.id, false);
    });
  // Makeshift Bomb also answers an investigator entering.
  const bombs = bombGroups(
    s,
    s.locations.find((l) => l.code === target)!,
  );
  if (bombs.length)
    ordered(s, "Choose trap reaction order", bombs, s.leadInvestigator);
  if (s.player.threats.includes(C(104)) && !s.player.flags.woundedMove) {
    s.player.flags.woundedMove = true;
    front(s, eff("damage", { damage: 1, source: C(104) }));
  }
  log(s, `Moved to ${card(target).name}.`);
  front(s, eff("engagement"), eff("act2check"));
}
function distance(s: GameState, a: string, b: string) {
  const q: [[string, number]] = [[a, 0]];
  const seen = new Set<string>();
  while (q.length) {
    const [c, n] = q.shift()!;
    if (c === b) return n;
    seen.add(c);
    for (const next of availableConnections(s, c))
      if (!seen.has(next)) q.push([next, n + 1]);
  }
  return Infinity;
}
function spawn(s: GameState, c: string, target = s.player.location) {
  const e: Enemy = {
    ...instance(s, c),
    location: target,
    damage: 0,
    exhausted: false,
    engaged: false,
    owner: card(c).subtype_code ? s.player.code : undefined,
  };
  s.enemies.push(e);
  log(s, `${card(c).name} appears at ${card(target).name}.`, "bad");
  enemyEntered(s, target, e.id);
  // Disc of Itzamna: "When a non-Elite enemy spawns at your location,
  // discard Disc of Itzamna: Automatically evade that enemy or deal it 2
  // damage."
  if (!hasTrait(c, "Elite") && !immune(c))
    ordered(
      s,
      "Choose Disc of Itzamna order",
      survivors(s)
        .filter((p) => p.location === target)
        .flatMap((p) =>
          p.assets
            .filter((a) => a.code === "60207")
            .slice(0, 1)
            .map((a) =>
              group(`Disc of Itzamna · ${card(p.code).name}`, [
                eff("disc", { actor: p.code, id: a.id, target: e.id }),
              ]),
            ),
        ),
      s.leadInvestigator,
    );
  // Hunting Dog: "When an enemy enters play, exhaust Hunting Dog: Move once
  // toward that enemy's location."
  ordered(
    s,
    "Choose Hunting Dog order",
    survivors(s)
      .filter((p) => p.location !== target)
      .flatMap((p) =>
        p.assets
          .filter((a) => a.code === "60556" && !a.exhausted)
          .map((a) =>
            group(`Hunting Dog · ${card(p.code).name}`, [
              eff("hound", { actor: p.code, id: a.id, target: e.id }),
            ]),
          ),
      ),
    s.leadInvestigator,
  );
  ordered(
    s,
    "Choose arrival reaction order",
    survivors(s)
      .filter((p) => p.location === target)
      .map((p) =>
        group(`Gather Intel · ${card(p.code).name}`, [
          eff("gatherIntel", { actor: p.code }),
        ]),
      ),
    s.leadInvestigator,
  );
  front(s, eff("engagement"));
}
/** Copies of Fire! attached to a location. */
export const fireCopies = (l: { fire: boolean; extraFire?: number }) =>
  l.fire ? 1 + (l.extraFire || 0) : 0;
function fire(s: GameState) {
  const eligible = s.locations.filter((l) => l.active && !l.fire);
  if (!eligible.length) {
    s.encounterDiscard.push(C(129));
    return;
  }
  const min = Math.min(
    ...eligible.map((l) => distance(s, s.player.location, l.code)),
  );
  const nearest = eligible.filter(
    (l) => distance(s, s.player.location, l.code) === min,
  );
  if (nearest.length === 1) {
    nearest[0].fire = true;
    log(s, `Fire spreads to ${card(nearest[0].code).name}.`, "bad");
  } else
    choice(
      s,
      "The fire spreads",
      "Choose an equally near location for Fire! to attach to.",
      nearest.map((l) =>
        option(l.code, card(l.code).name, [
          eff("attachFire", { target: l.code }),
        ]),
      ),
    );
}
function advanceAgenda(s: GameState) {
  const limit = agendaDoomLimit(s.agenda);
  if (totalDoom(s) < limit) return;
  s.doom = 0;
  for (const p of party(s)) {
    p.doom = 0;
    for (const a of p.assets) a.doom = 0;
  }
  s.agenda++;
  log(
    s,
    `The agenda advances. ${s.agenda <= 3 ? card(C(105 + s.agenda)).name : "The campus is consumed."}`,
    "bad",
  );
  if (s.agenda === 2)
    front(
      s,
      ...survivors(s).map((p) =>
        eff("test", {
          actor: p.code,
          skill: "willpower",
          difficulty: 3,
          title: "Past Curfew",
          source: "agenda1",
        }),
      ),
    );
  if (s.agenda === 3) {
    if (s.fireSetAside > 1) {
      s.encounterDiscard.push(...Array(s.fireSetAside - 1).fill(C(129)));
      s.fireSetAside = 1;
    }
    front(
      s,
      ...survivors(s).map((p) =>
        eff("test", {
          actor: p.code,
          skill: "agility",
          difficulty: 3,
          title: "Lit Up",
          source: "agenda2",
        }),
      ),
    );
  }
  if (s.agenda === 4) {
    for (const p of survivors(s)) {
      p.physicalTrauma++;
      p.status = "defeated";
      p.turnEnded = true;
    }
    finish(s, "overrun");
  }
}
function advanceAct(s: GameState) {
  if (s.act === 1) {
    // Clues were paid as a group before advancing.
    s.act = 2;
    for (const en of [...s.enemies]) discardEnemy(s, en);
    for (const c of [C(117), C(116)])
      s.locations.find((l) => l.code === c)!.active = true;
    // "Attach 1 set-aside copy of Fire! to Your Friend's Room." A room that
    // is already burning keeps both copies; neither card leaves the game.
    const room = s.locations.find((l) => l.code === C(113))!;
    if (s.fireSetAside > 0) {
      if (room.fire) room.extraFire = (room.extraFire || 0) + 1;
      else room.fire = true;
      s.fireSetAside--;
    }
    s.encounterDiscard.push(...Array(s.fireSetAside).fill(C(129)));
    s.fireSetAside = 0;
    spawn(s, C(114), C(117));
    log(
      s,
      "Flames engulf the room. A masked figure waits in the dormitories. Reach Miskatonic Quad.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    for (const en of [...s.enemies])
      if (en.code !== C(114)) discardEnemy(s, en);
    s.enemies = [];
    s.victory = s.victory.filter((c) => c !== C(114));
    const room = s.locations.find((l) => l.code === C(113))!;
    if (room.fire)
      s.encounterDiscard.push(...Array(fireCopies(room)).fill(C(129)));
    room.fire = false;
    delete room.extraFire;
    room.clues = 0;
    room.active = false;
    for (const l of s.locations) if (l.code !== C(113)) l.active = true;
    log(
      s,
      `You escape the dorms. Search the campus and bring ${3 * partySize(s)} group clues to Orne Library.`,
      "story",
    );
  } else if (s.act === 3) {
    // Clues were paid by investigators at Orne Library.
    s.act = 4;
    const armitage: Asset = {
      ...instance(s, C(115)),
      exhausted: false,
      uses: 0,
      damage: 0,
      horror: 0,
    };
    s.player.assets.push(armitage);
    front(s, eff("chooseArmitage"));
    spawn(s, C(114), C(116));
    s.locations.find((l) => l.code === C(116))!.clues += 3 * partySize(s);
    for (let i = 0; i < partySize(s); i++) {
      const d = s.encounterDeck.indexOf(C(129)),
        x = s.encounterDiscard.indexOf(C(129));
      if (d >= 0) {
        s.encounterDeck.splice(d, 1);
        shuffle(s, s.encounterDeck);
      } else if (x >= 0) s.encounterDiscard.splice(x, 1);
      else break;
      front(s, eff("fire", { actor: s.leadInvestigator }));
    }
    log(
      s,
      "Dr. Armitage joins you. Defeat the Servant of Flame. Clues can now deal damage.",
      "story",
    );
  }
}
function encounter(s: GameState, c: string) {
  log(s, `Encounter: ${card(c).name}.`, "bad");
  if (card(c).type_code === "enemy") {
    spawn(s, c);
    return;
  }
  switch (c) {
    case "12124":
      choice(
        s,
        "Cosmic Evils",
        "Choose the doom, or endure the pain and draw another encounter.",
        [
          option("doom", "Place 1 doom", [eff("doom", { amount: 1 })]),
          option("pain", "Take 1 damage and 1 horror · Surge", [
            eff("damage", { damage: 1, horror: 1, direct: true }),
            eff("surge"),
          ]),
        ],
      );
      break;
    case "12125":
      if (!s.player.threats.includes(c)) s.player.threats.push(c);
      else s.encounterDiscard.push(c);
      break;
    case "12126":
      if (s.player.clues === 0) front(s, eff("surge"));
      else
        testStart(
          s,
          "treachery",
          "intellect",
          3,
          "Forbidden Secrets",
          undefined,
          c,
        );
      break;
    case "12127":
      choice(
        s,
        "Extraplanar Visions",
        "Choose a skill. Difficulty equals the number of cards in your hand.",
        (["willpower", "intellect"] as Skill[]).map((k) =>
          option(k, `${k} (${stats(s, k)})`, [
            eff("test", {
              skill: k,
              difficulty: s.player.hand.length,
              title: card(c).name,
              source: c,
            }),
          ]),
        ),
      );
      break;
    case "12128":
      testStart(
        s,
        "treachery",
        "willpower",
        3,
        "Wild Compulsion",
        undefined,
        c,
      );
      break;
    case "12129":
      fire(s);
      break;
    case "12130":
      choice(
        s,
        "Noxious Smoke",
        "Choose a skill to escape the smoke.",
        (["willpower", "agility"] as Skill[]).map((k) =>
          option(k, `${k} (${stats(s, k)})`, [
            eff("test", {
              skill: k,
              difficulty: 3,
              title: card(c).name,
              source: c,
            }),
          ]),
        ),
      );
      break;
    case "12131":
      testStart(
        s,
        "treachery",
        "willpower",
        s.enemies.some((e) => e.location === s.player.location) ? 4 : 2,
        "Mutated!",
        undefined,
        c,
      );
      break;
  }
}
type Allocation = Record<string, { damage: number; horror: number }>;
function damageWindow(s: GameState, e: Effect) {
  const dmg = e.damage || 0,
    hor = e.horror || 0;
  const allocations = structuredClone(
    (e.data?.allocations || {}) as Allocation,
  );
  if (!dmg && !hor) {
    const remaining = (e.data?.remaining || []) as Effect[];
    if (remaining.length) {
      const [next, ...rest] = remaining;
      front(s, { ...next, data: { allocations, remaining: rest } });
    } else
      front(
        s,
        eff("applyDamage", {
          source: e.source,
          data: { ...e.data, allocations },
        }),
      );
    return;
  }
  const type = dmg > 0 ? "damage" : "horror";
  const eligible = e.direct
    ? []
    : survivors(s)
        .filter((p) => p.location === s.player.location)
        .flatMap((p) =>
          p.assets.filter(
            (a) =>
              p.code === s.player.code ||
              (type === "damage" && a.code === C(16)) ||
              // Rookie Cop and Detective Sherman take damage and horror dealt
              // to other investigators.
              a.code === "60157" ||
              a.code === "60177",
          ),
        )
        .filter(
          (a) =>
            (card(a.code)[type === "damage" ? "health" : "sanity"] || 0) >
            a[type] + (allocations[a.id]?.[type] || 0),
        );
  if (!eligible.length) {
    const self = allocations[s.player.code] || { damage: 0, horror: 0 };
    self[type] += type === "damage" ? dmg : hor;
    allocations[s.player.code] = self;
    front(
      s,
      eff("damage", {
        damage: type === "damage" ? 0 : dmg,
        horror: type === "horror" ? 0 : hor,
        direct: e.direct,
        source: e.source,
        data: { ...e.data, allocations },
      }),
    );
    return;
  }
  const assign = (id: string): Effect[] => {
    const next = structuredClone(allocations);
    next[id] ||= { damage: 0, horror: 0 };
    next[id][type]++;
    return [
      eff("damage", {
        damage: dmg - (type === "damage" ? 1 : 0),
        horror: hor - (type === "horror" ? 1 : 0),
        direct: e.direct,
        source: e.source,
        data: { ...e.data, allocations: next },
      }),
    ];
  };
  choice(
    s,
    `Assign ${dmg ? `${dmg} damage` : ""}${dmg && hor ? " and " : ""}${hor ? `${hor} horror` : ""}`,
    "Choose where each point goes. All assigned damage and horror are applied together.",
    [
      option(
        "self",
        `${card(s.player.code).name} · take 1 ${type}`,
        assign(s.player.code),
      ),
      ...eligible.map((a) =>
        option(
          a.id,
          `${card(a.code).name} (${card(party(s).find((p) => p.assets.some((x) => x.id === a.id))!.code).name}) · take 1 ${type}`,
          assign(a.id),
          `${a[type] + (allocations[a.id]?.[type] || 0)} of ${card(a.code)[type === "damage" ? "health" : "sanity"]} ${type} assigned`,
        ),
      ),
    ],
  );
}
/** "You may disengage from each enemy and move." An initiated effect resolves
 * as much as it can: with nowhere to move, the investigator may still
 * disengage. With neither a destination nor an engaged enemy nothing can
 * change, so no empty question is asked. */
function disengageAndMove(
  s: GameState,
  title: string,
  description: string,
  destinations: string[],
) {
  const moves = destinations.map((c) =>
    option(c, `Move to ${card(c).name}`, [
      eff("disengage"),
      eff("move", { target: c }),
    ]),
  );
  if (moves.length) {
    choice(s, title, description, [...moves, option("stay", "Stay here", [])]);
    return;
  }
  if (!engaged(s).length) return;
  choice(
    s,
    title,
    "There is no location to move to. You may still disengage from every enemy engaged with you.",
    [
      // A ready enemy left at this location engages again at once; only
      // exhausted enemies stay disengaged.
      option("disengage", "Disengage from each enemy", [
        eff("disengage"),
        eff("engagement"),
      ]),
      option("stay", "Stay engaged", []),
    ],
  );
}
function drain(s: GameState) {
  let iterations = 0;
  sweepAttachments(s);
  while (
    s.queue.length &&
    !s.event &&
    !s.decision &&
    !s.test &&
    !s.window &&
    s.status === "playing"
  ) {
    if (++iterations > 500) throw new Error("Effect loop exceeded safe bound");
    const e = s.queue.shift()!;
    if (e.actor && e.actor !== "scenario") focus(s, e.actor);
    if (
      e.actor !== "scenario" &&
      s.player.status !== "active" &&
      ![
        "nextTurn",
        "investigationEnd",
        "enemyPhase",
        "enemyAttacks",
        "upkeep",
        "roundEnd",
        "newRound",
        "investigation",
        "finish",
        "act2check",
        "engagement",
        "advanceAct",
        "doom",
        "endEncounter",
        // A canceled encounter card still goes to the discard pile when the
        // investigator who canceled it is defeated by the price of doing so.
        "discardCanceled",
        "finishLimbo",
        "endTest",
        "exhaustEnemy",
        "queuedTest",
        "endResolution",
        "resumeWindow",
      ].includes(e.kind)
    )
      continue;
    if (REACTIONS.has(e.kind) && !mayParticipate(s, s.player.code)) continue;
    const before = visibleSnapshot(s);
    if (
      [
        "perform",
        "encounter",
        "revelation",
        "draw",
        "advanceAct",
        "doom",
      ].includes(e.kind)
    ) {
      if (!s.resolutionDepth) resetEncounter(s);
      s.resolutionDepth = (s.resolutionDepth || 0) + 1;
      front(s, eff("endResolution", { actor: "scenario" }));
    }
    switch (e.kind) {
      case "endResolution":
        s.resolutionDepth = Math.max(0, (s.resolutionDepth || 0) - 1);
        if (!s.resolutionDepth) resetEncounter(s);
        break;
      case "playerWindow":
        openWindow(s, {
          timing: "phase",
          title: e.title!,
          actor: s.player.code,
        });
        break;
      case "resumeWindow":
        openWindow(s, e.data!.window as unknown as PlayerWindow);
        break;
      case "orderEffects": {
        const groups = e.data!.groups as TimingGroup[];
        const available = groups
          .map((g, i) => ({ g, i }))
          .filter(({ g }) => timingEligible(s, g));
        if (!available.length) break;
        const priority = Math.min(...available.map(({ g }) => g.priority));
        const eligible = available.filter(({ g }) => g.priority === priority);
        const next = (i: number) => [
          ...groups[i].effects,
          { ...e, data: { groups: groups.filter((_, n) => n !== i) } },
        ];
        if (eligible.length === 1) front(s, ...next(eligible[0].i));
        else {
          focus(
            s,
            party(s).find((p) => p.code === e.target && p.status === "active")
              ?.code || s.leadInvestigator,
          );
          choice(
            s,
            e.title || "Choose effect order",
            `${card(s.player.code).name} chooses the next effect. Resolve it completely before choosing another.`,
            eligible.map(({ g, i }) => option(String(i), g.label, next(i))),
          );
        }
        break;
      }
      case "chooseLead":
        if (survivors(s).length === 1)
          s.leadInvestigator = survivors(s)[0].code;
        else
          choice(
            s,
            "Choose lead investigator",
            "The lead investigator has left the scenario. Choose a remaining investigator to lead the group.",
            survivors(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("setLead", { target: p.code, actor: "scenario" }),
              ]),
            ),
          );
        break;
      case "setLead":
        s.leadInvestigator = e.target!;
        log(
          s,
          `${card(e.target!).name} is now the lead investigator.`,
          "story",
        );
        break;
      case "finishLimbo":
        leaveLimbo(s, e.data!.ids as string[]);
        break;
      case "endTest":
        leaveLimbo(s, e.data!.ids as string[]);
        s.testInProgress = false;
        if (s.queuedTests?.length) {
          // Finish the action/event containing this test before starting a
          // queued test. Queued tests are FIFO, not nested effect-stack entries.
          let after = 0;
          while (
            [
              "finishLimbo",
              "freeMove",
              "endResolution",
              "endEncounter",
            ].includes(s.queue[after]?.kind)
          )
            after++;
          s.queue.splice(after, 0, eff("queuedTest", { actor: "scenario" }));
        }
        break;
      case "queuedTest": {
        const next = s.queuedTests?.shift();
        if (!next) {
          // Called by the Mists reserves the test before dealing its damage.
          // If it defeated the last queued performer, release that reservation.
          s.testInProgress = false;
          break;
        }
        focus(s, next.actor);
        if (s.player.status !== "active") {
          front(s, eff("queuedTest", { actor: "scenario" }));
          break;
        }
        s.testInProgress = true;
        forceArrogance(s, next.test);
        openWindow(s, {
          timing: "beforeCommit",
          title: "Before committing cards",
          actor: next.actor,
          test: next.test,
        });
        break;
      }
      case "defeatCheck":
        checkDefeat(s);
        break;
      case "defeat":
        if (e.source === "physical") s.player.physicalTrauma++;
        else s.player.mentalTrauma++;
        elimination(s, "defeated");
        break;
      case "resumeTest":
        s.test = e.data!.test as unknown as Test;
        s.testInProgress = true;
        if (s.test.pending) {
          if (!offerContingency(s)) finishReveal(s);
        } else if (e.data?.reveal) reveal(s);
        else if (s.test.stage === "revealed") {
          refreshTest(s);
          logTestResult(s);
        }
        break;
      case "restoreTurn":
        break;
      case "daniela": {
        const en = activeEnemy(s, e.id);
        if (!en || s.player.code !== C(1) || s.player.flags.daniela) break;
        const weapons = s.player.assets.filter(
          (a) =>
            [C(2), C(19), C(20), C(45), C(77), C(86)].includes(a.code) &&
            (![C(19), C(45)].includes(a.code) || a.uses > 0),
        );
        choice(
          s,
          "Daniela strikes back",
          `Daniela’s reaction: after the enemy attack resolves, fight ${card(en.code).name} without spending an action (once per round). This is a counterattack, not a defense: it does not prevent the damage or horror. A firearm still spends 1 ammo.`,
          [
            option("basic", "Fight · bare hands", [
              eff("flag", { source: "daniela" }),
              eff("perform", { title: "fight", target: en.id }),
            ]),
            ...weapons.map((a) =>
              option(a.id, `Fight · ${card(a.code).name}`, [
                eff("flag", { source: "daniela" }),
                eff("perform", { title: "fight", target: en.id, source: a.id }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "elderDamage":
        if (s.enemies.some((en) => en.location === s.player.location))
          choice(
            s,
            "Daniela’s elder sign",
            "Deal 1 damage to an enemy at your location.",
            s.enemies
              .filter((en) => en.location === s.player.location)
              .map((en) =>
                option(en.id, card(en.code).name, [
                  eff("enemyDamage", { id: en.id, amount: 1 }),
                ]),
              ),
          );
        break;
      case "covert": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Covert Ops",
            "Exhaust Covert Ops after evading to draw a card or move.",
            [
              option("draw", "Draw 1 card", [
                eff("exhaust", { id: a.id }),
                eff("draw"),
              ]),
              ...availableConnections(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("exhaust", { id: a.id }),
                  eff("move", { target: c }),
                ]),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "assetReward": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            card(a.code).name,
            `Exhaust this asset to ${e.source === "gain" ? "gain a resource" : "draw a card"}.`,
            [
              option("use", "Use ability", [
                eff("exhaust", { id: a.id }),
                eff(e.source!, { amount: e.amount }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "operativeAttack": {
        const en = activeEnemy(s, e.id);
        if (en) {
          readyEnemy(s, en);
          en.engaged = true;
          en.engagedWith = s.player.code;
          front(s, eff("attack", { id: en.id }));
        }
        break;
      }
      case "autoEvade":
        choice(
          s,
          "Breaking and Entering",
          "You succeeded by at least 2. You may automatically evade an enemy here.",
          [
            ...s.enemies
              .filter(
                (en) => en.location === s.player.location && !immune(en.code),
              )
              .map((en) =>
                option(en.id, `Evade ${card(en.code).name}`, [
                  eff("evadeEnemy", { id: en.id }),
                ]),
              ),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "evadeEnemy":
        evadeEnemy(s, e.id!);
        break;
      case "freeMove":
        disengageAndMove(
          s,
          "Slip into the shadows",
          "You may disengage from every enemy and move to a connecting location.",
          availableConnections(s),
        );
        break;
      case "aleks": {
        const a = asset(s, e.id);
        if (!a) break;
        choice(
          s,
          "Aleksey Saburov",
          "At the beginning of your turn, heal 1 damage or horror from Aleksey.",
          [
            ...(a.damage
              ? [
                  option("damage", "Heal 1 damage", [
                    eff("healAsset", { id: a.id, damage: 1 }),
                  ]),
                ]
              : []),
            ...(a.horror
              ? [
                  option("horror", "Heal 1 horror", [
                    eff("healAsset", { id: a.id, horror: 1 }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "healAsset": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((a) => a.id === e.id);
        if (a) {
          a.damage = Math.max(0, a.damage - (e.damage || 0));
          a.horror = Math.max(0, a.horror - (e.horror || 0));
        }
        break;
      }
      case "bandage": {
        const a = asset(s, e.id),
          target =
            party(s).find((p) => p.code === e.target) ||
            party(s)
              .flatMap((p) => p.assets)
              .find((a) => a.id === e.target);
        if (
          a &&
          a.uses > 0 &&
          target &&
          target.damage > 0 &&
          (!("status" in target) ||
            (target.status === "active" && canHealDamage(target)))
        )
          choice(
            s,
            "Bandages",
            `Spend 1 supply to heal 1 damage from ${card(target.code).name}.`,
            [
              option("heal", "Use Bandages", [
                eff("supply", { id: a.id }),
                eff("healCard", { target: e.target }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "healCard": {
        const target =
          party(s).find((p) => p.code === e.target) ||
          party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === e.target);
        if (target)
          healDamage(s, "status" in target ? target.code : target.id, 1);
        break;
      }
      case "supply": {
        const a = asset(s, e.id);
        if (a) useSupply(s, a);
        break;
      }
      case "hunterInstinct": {
        // Hunter's Instinct (2): "Add a level 0-2 event in your discard pile
        // to your hand."
        const a = s.player.assets.find(
          (x) =>
            [C(74), "60574"].includes(x.code) && !x.exhausted && x.uses > 0,
        );
        const top = a?.code === "60574" ? 2 : 0;
        const eligible = s.player.discard.filter(
          (c) =>
            card(c.code).type_code === "event" &&
            (card(c.code).xp || 0) <= top &&
            !card(c.code).subtype_code,
        );
        if (a && a.uses > 0 && !a.exhausted && eligible.length)
          choice(
            s,
            "Hunter’s Instinct",
            `After engaging an enemy, exhaust this asset and spend 1 supply to recover a level ${top ? "0-2" : "0"} event.`,
            [
              ...eligible.map((c) =>
                option(c.id, card(c.code).name, [
                  eff("exhaust", { id: a.id }),
                  eff("supply", { id: a.id }),
                  eff("recover", { id: c.id }),
                ]),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "recover": {
        const i = s.player.discard.findIndex((c) => c.id === e.id);
        if (i >= 0) s.player.hand.push(...s.player.discard.splice(i, 1));
        break;
      }
      case "lookFound": {
        const c = s.player.hand.find((c) => [C(78), "60517"].includes(c.code));
        if (c && s.player.resources >= 2 && location(s).clues)
          choice(
            s,
            "Look what I found!",
            "After failing an investigation by 2 or less, pay 2 resources to discover 2 clues.",
            [
              option("play", "Play · discover 2 clues", [
                eff("payEvent", { id: c.id, amount: 2 }),
                eff("discover", { amount: 2 }),
                eff("finishLimbo", { data: { ids: [c.id] } }),
                // A second copy may answer the same failed test.
                eff("lookFound"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "cleaverBonus":
        choice(
          s,
          "Meat Cleaver",
          "Take 1 horror to deal 1 additional damage with this attack?",
          [
            option("horror", "Take 1 horror · +1 damage", [
              eff("damage", { horror: 1 }),
              eff("weaponTest", { target: e.target, id: e.id, amount: 1 }),
            ]),
            option("skip", "Attack normally", [
              eff("weaponTest", { target: e.target, id: e.id }),
            ]),
          ],
        );
        break;
      case "weaponTest": {
        const en = activeEnemy(s, e.target),
          a = asset(s, e.id);
        if (!en || !a) break;
        const bonus = sanity(s) - s.player.horror <= 3 ? 2 : 1;
        const test = testStart(
          s,
          "fight",
          "combat",
          card(en.code).enemy_fight || 0,
          `Fight ${card(en.code).name}`,
          en.id,
          a.id,
          bonus,
        );
        test.extraDamage = e.amount || 0;
        break;
      }
      case "cleaverHeal":
        if (!activeEnemy(s, e.id) && s.player.horror > 0)
          choice(
            s,
            "Meat Cleaver",
            "After defeating an enemy, you may heal 1 horror.",
            [
              option("heal", "Heal 1 horror", [eff("heal", { horror: 1 })]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "chooseKitSkill":
        choice(
          s,
          "Thieves’ Kit",
          "Choose the skill for this investigation.",
          (["intellect", "agility"] as Skill[]).map((skill) =>
            option(skill, `${skill} (${stats(s, skill, "investigate")})`, [
              eff("kitTest", { id: e.id, target: e.target, skill }),
            ]),
          ),
        );
        break;
      case "kitTest":
        testStart(
          s,
          "investigate",
          e.skill!,
          Math.max(
            0,
            (card(e.target!).shroud || 0) -
              s.locations.find((l) => l.code === e.target)!.reduction,
          ),
          `Investigate ${card(e.target!).name}`,
          e.target,
          e.id,
        );
        break;
      case "paintTown": {
        const top = s.encounterDeck
          .slice(0, 9)
          .filter(
            (c) =>
              card(c).type_code === "enemy" &&
              !card(c).traits?.includes("Elite"),
          );
        if (top.length)
          choice(
            s,
            "Paint the Town Red",
            "Draw one of these non-Elite enemies and gain resources equal to its printed health.",
            [...new Set(top)].map((c) =>
              option(c, `${card(c).name} · ${card(c).health} resources`, [
                eff("drawSearchedEnemy", { code: c }),
              ]),
            ),
          );
        else {
          shuffle(s, s.encounterDeck);
          log(s, "No non-Elite enemy found. Shuffle the encounter deck.");
        }
        break;
      }
      case "drawSearchedEnemy": {
        const i = s.encounterDeck.indexOf(e.code!);
        if (i >= 0) s.encounterDeck.splice(i, 1);
        shuffle(s, s.encounterDeck);
        s.player.resources += card(e.code!).health || 0;
        log(s, `Encounter revealed: ${card(e.code!).name}.`, "bad");
        front(s, eff("revelation", { code: e.code }));
        break;
      }
      case "prestidigitation": {
        const eligible = s.player.hand.filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            card(c.code).traits?.includes("Item") &&
            Math.max(0, (card(c.code).cost || 0) - 2) <= s.player.resources &&
            (!card(c.code).is_unique ||
              !survivors(s).some((p) =>
                p.assets.some((a) => a.code === c.code),
              )),
        );
        if (eligible.length)
          choice(
            s,
            "Prestidigitation",
            "Play an Item with a 2-resource discount. Return an Item you control to your hand at the end of this turn.",
            eligible.map((c) =>
              option(
                c.id,
                `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 2)} resources`,
                [eff("discountEquip", { id: c.id })],
              ),
            ),
          );
        break;
      }
      case "discountEquip": {
        const c = handCard(s, e.id);
        if (c) {
          front(s, eff("equip", { id: c.id }));
          spend(s, Math.max(0, (card(c.code).cost || 0) - 2));
          s.player.flags.prestidigitation = true;
        }
        break;
      }
      case "returnItem": {
        const items = s.player.assets.filter(
          (a) =>
            card(a.code).type_code === "asset" &&
            card(a.code).traits?.includes("Item"),
        );
        if (items.length)
          choice(
            s,
            "Prestidigitation · curtain call",
            "Return an Item asset you control to your hand.",
            items.map((a) =>
              option(a.id, card(a.code).name, [
                eff("returnAsset", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "returnAsset": {
        const owner = party(s).find((p) => p.assets.some((a) => a.id === e.id));
        const a = owner?.assets.find((a) => a.id === e.id);
        if (owner && a) {
          owner.assets = owner.assets.filter((x) => x.id !== a.id);
          owner.hand.push({ id: a.id, code: a.code });
          if (["60260", "60205"].includes(a.code)) handSlotCheck(s, owner);
          log(
            s,
            `${card(a.code).name} returns to ${card(owner.code).name}’s hand.`,
          );
        }
        break;
      }
      case "returnShove": {
        const c = s.player.discard.find((c) => c.code === C(79));
        if (c) front(s, eff("recover", { id: c.id }));
        break;
      }
      case "chooseArmitage": {
        const current = party(s).find((p) =>
          p.assets.some((a) => a.code === C(115)),
        );
        if (current && survivors(s).length > 1)
          choice(
            s,
            "Dr. Henry Armitage",
            "Choose the investigator who will take control of Dr. Armitage.",
            survivors(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("giveArmitage", { target: p.code }),
              ]),
            ),
          );
        break;
      }
      case "giveArmitage": {
        const from = party(s).find((p) =>
            p.assets.some((a) => a.code === C(115)),
          ),
          to = party(s).find((p) => p.code === e.target);
        if (from && to && from !== to) {
          const a = from.assets.find((a) => a.code === C(115))!;
          from.assets = from.assets.filter((x) => x.id !== a.id);
          to.assets.push(a);
        }
        break;
      }
      case "drawOne": {
        const cards: Instance[] = [];
        let horror = 0,
          empty = false;
        for (let i = 0; i < (e.amount || 1); i++) {
          if (!s.player.deck.length) {
            if (!s.player.discard.length) {
              empty = true;
              break;
            }
            s.player.deck = shuffle(s, s.player.discard.splice(0));
            horror++;
            e.title = "Deck reshuffled";
            log(
              s,
              `${card(s.player.code).name} has an empty deck. Reshuffle the discard pile; the replacement draw and 1 horror resolve together.`,
            );
          }
          cards.push(s.player.deck.shift()!);
        }
        front(
          s,
          eff("drawBatch", { data: { cards }, horror }),
          ...(empty
            ? [eff("defeat", { source: "mental", title: "Deck exhausted" })]
            : []),
        );
        break;
      }
      case "drawBatch": {
        const cards = e.data!.cards as Instance[];
        if (e.horror)
          front(
            s,
            eff("damage", { horror: e.horror, data: { drawCards: cards } }),
          );
        else {
          receiveDraw(s, cards);
          if (cards.length === 1) e.code = cards[0].code;
          if (cards.length > 1) e.title = `${cards.length} cards drawn`;
        }
        break;
      }
      case "drawnCard": {
        const c = handCard(s, e.id);
        if (!c) break;
        if (
          [
            C(3),
            C(103),
            C(104),
            C(12),
            C(102),
            "60154",
            "60253",
            "60355",
            "60356",
            "60453",
            "60454",
            "60104",
            "60204",
            "60403",
            "60404",
            "60503",
            "60504",
          ].includes(c.code)
        ) {
          removeHand(s, c.id, false);
          s.player.threats.push(c.code);
          log(s, `Revelation: ${card(c.code).name}.`, "bad");
          if (card(c.code).slot) front(s, eff("checkSlots", { code: c.code }));
        } else if (c.code === "60203") {
          // Thrice-Damned Curiosity: "For every 3 cards in your hand: Take 1
          // damage."
          removeHand(s, c.id);
          const n = Math.floor(s.player.hand.length / 3);
          log(s, `Revelation: Thrice-Damned Curiosity · ${n} damage.`, "bad");
          if (n) front(s, eff("damage", { damage: n, source: "60203" }));
        } else if (c.code === "60215" && ownTurn(s)) {
          // Cryptic Writings: "After you draw Cryptic Writings during your
          // turn: Play it."
          front(s, eff("crypticOffer", { id: c.id }));
        } else if (c.code === C(101)) {
          removeHand(s, c.id);
          log(
            s,
            `Paranoia: ${card(s.player.code).name} loses all ${s.player.resources} resources.`,
            "bad",
          );
          s.player.resources = 0;
        } else if (c.code === C(15)) {
          removeHand(s, c.id);
          log(
            s,
            "Breaking Point: 1 direct damage, then 1 more at 6 or fewer remaining sanity, then 1 more at 3 or fewer.",
            "bad",
          );
          front(
            s,
            eff("damage", { damage: 1, direct: true, source: C(15) }),
            eff("breakingPoint", { amount: 6 }),
          );
        } else if ([C(9), "60553", "60554", "60103"].includes(c.code)) {
          removeHand(s, c.id, false);
          spawn(s, c.code);
        } else if (c.code === "60254") {
          removeHand(s, c.id);
          log(
            s,
            "Revelation: Lethal Curiosity. Test willpower (4); for each point you fail by, take 1 damage or place 1 of your clues on your location.",
            "bad",
          );
          testStart(
            s,
            "treachery",
            "willpower",
            4,
            "Lethal Curiosity",
            undefined,
            "60254",
          );
        } else if (c.code === "60153") {
          removeHand(s, c.id);
          log(
            s,
            "Revelation: Loose Cannon. Discard each Firearm asset you control, or lose 5 resources.",
            "bad",
          );
          front(s, eff("looseCannon"));
        } else if (c.code === C(100)) {
          enterLimbo(s, c.id);
          log(
            s,
            "Overzealous: draw an encounter and give it surge. Repeated instances of surge do not stack.",
            "bad",
          );
          front(
            s,
            eff("encounter", { data: { surge: true } }),
            eff("finishLimbo", { data: { ids: [c.id] } }),
          );
        } else {
          if (
            c.code === C(5) &&
            s.phase === "investigation" &&
            s.player.turnStarted &&
            !s.player.turnEnded &&
            s.turnInvestigator === s.player.code
          )
            front(
              s,
              eff("optionalDraw", {
                title: "Detective's Intuition",
                amount: 2,
              }),
            );
        }
        break;
      }
      case "draw":
        draw(s, e.amount);
        break;
      case "optionalDraw":
        choice(
          s,
          e.title || "Draw cards",
          `You may draw ${e.amount || 1} card${e.amount === 1 ? "" : "s"}.`,
          [
            option("draw", "Draw cards", [
              ...(e.source ? [eff("flag", { source: e.source })] : []),
              eff("draw", { amount: e.amount }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "gain":
        // A loss takes what is there and never goes below 0.
        s.player.resources = Math.max(0, s.player.resources + (e.amount || 0));
        break;
      case "heal":
        healDamage(s, s.player.code, e.damage || 0);
        healHorror(s, s.player.code, e.horror || 0);
        break;
      case "healDamage":
        healDamage(s, e.target!, e.amount || 0);
        break;
      case "healTarget":
        healHorror(s, e.target!, e.amount || 0);
        // The rest of the card's effect comes before "after you heal"
        // reactions (Grimoire, "Effects").
        if (e.data?.then) front(s, ...(e.data.then as Effect[]));
        break;
      case "discover":
        discover(s, e.amount || 1, e.target, e.data?.web !== false);
        break;
      case "damage":
        damageWindow(s, e);
        break;
      case "damageGroup": {
        const [first, ...remaining] = e.data!.effects as Effect[];
        if (first) front(s, { ...first, data: { remaining } });
        break;
      }
      case "applyDamage": {
        const allocations = e.data!.allocations as Allocation;
        if (!e.data!.whenHandled) {
          const when: TimingGroup[] = [];
          for (const p of survivors(s))
            for (const a of p.assets)
              if (
                a.code === C(58) &&
                !a.exhausted &&
                (allocations[a.id]?.horror || 0) > 0
              )
                when.push(
                  group("Cloak of Resonance · strike back", [
                    eff("cloak", { actor: p.code, id: a.id }),
                  ]),
                );
          if (when.length) {
            front(s, { ...e, data: { ...e.data, whenHandled: true } });
            ordered(
              s,
              "Choose damage interrupt order",
              when,
              s.leadInvestigator,
            );
            break;
          }
        }
        const defeated: string[] = [];
        const hurt: string[] = [];
        const damaged: Investigator[] = [];
        const shermanGroups: TimingGroup[] = [];
        const reactions: Effect[] = [];
        for (const [id, n] of Object.entries(allocations)) {
          const p =
            id === "self" ? s.player : party(s).find((p) => p.code === id);
          const a = party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === id);
          const en = activeEnemy(s, id);
          if (p) {
            p.damage += n.damage;
            if (n.damage > 0) damaged.push(p);
            p.horror += n.horror;
            hurt.push(p.code);
            log(
              s,
              `${card(p.code).name} took ${n.damage ? n.damage + " damage" : ""}${n.damage && n.horror ? " and " : ""}${n.horror ? n.horror + " horror" : ""}.`,
              "bad",
            );
          } else if (a) {
            a.damage += n.damage;
            a.horror += n.horror;
            // Detective Sherman: "After damage is placed on Detective
            // Sherman, exhaust him: Discover 1 clue at your location."
            const sherman = party(s).find((x) => x.assets.includes(a));
            if (a.code === "60177" && n.damage > 0 && !a.exhausted && sherman)
              shermanGroups.push(
                group("Detective Sherman · discover 1 clue", [
                  eff("sherman", { actor: sherman.code, id: a.id }),
                ]),
              );
            if (
              a.damage >= (card(a.code).health || Infinity) ||
              a.horror >= (card(a.code).sanity || Infinity)
            )
              defeated.push(id);
          } else if (en) {
            en.damage += n.damage;
          }
          if (
            p &&
            (n.damage > 0 || n.horror > 0) &&
            mayParticipate(s, p.code)
          ) {
            const jim = p.assets.find(
              (x) => [C(60), "60479"].includes(x.code) && !x.exhausted,
            );
            if (jim)
              reactions.push(
                eff("jim", { actor: p.code, id: jim.id, target: p.code }),
              );
          }
          if (
            n.damage > 0 &&
            (p || (a && card(a.code).traits?.includes("Ally")))
          ) {
            const at =
              p?.location ||
              party(s).find((p) => p.assets.some((x) => x.id === id))!.location;
            reactions.push(
              ...survivors(s)
                .filter((p) => p.location === at && mayParticipate(s, p.code))
                .flatMap((p) =>
                  p.assets
                    .filter((a) => a.code === C(73) && a.uses > 0)
                    .map((a) =>
                      eff("bandage", {
                        actor: p.code,
                        id: a.id,
                        target: id === "self" ? s.player.code : id,
                      }),
                    ),
                ),
            );
          }
        }
        const triggers = reactions.map((r) =>
          group(
            r.kind === "jim"
              ? `Jim Culver · ${card(r.actor || s.player.code).name} draws a card`
              : r.kind === "cloak"
                ? "Cloak of Resonance · strike back"
                : `Bandages · ${
                    card(
                      party(s).find((p) => p.code === r.target)?.code ||
                        party(s)
                          .flatMap((p) => p.assets)
                          .find((a) => a.id === r.target)?.code ||
                        C(73),
                    ).name
                  }`,
            [r],
          ),
        );
        triggers.push(...shermanGroups);
        for (const p of damaged) {
          // Marie Lambeau: "After damage is placed on Marie Lambeau: Draw 2
          // cards and discard 1 of them. (Limit once per phase.)"
          if (p.code === "60451" && !p.flags[`marie_${s.phase}`])
            triggers.push(
              group("Marie Lambeau · draw 2, discard 1", [
                eff("marie", { actor: p.code }),
              ]),
            );
          // Hemophobia: "Forced - The first time each round an investigator
          // at your location takes damage: Take 1 horror."
          for (const h of survivors(s))
            if (
              h.threats.includes("60454") &&
              h.location === p.location &&
              !h.flags.hemophobia
            ) {
              h.flags.hemophobia = true;
              triggers.push(
                group(
                  `Hemophobia · ${card(h.code).name} takes 1 horror`,
                  [
                    eff("damage", {
                      actor: h.code,
                      horror: 1,
                      source: "60454",
                    }),
                  ],
                  1,
                ),
              );
            }
        }
        for (const id of defeated) discardAsset(s, id, true, triggers);
        for (const en of [...s.enemies])
          if (allocations[en.id] && en.damage >= enemyHealth(s, en))
            discardEnemy(s, en, true, false, triggers);
        front(s, eff("restoreTurn", { actor: s.player.code }));
        ordered(s, "Choose damage effect order", triggers, s.leadInvestigator);
        if (e.data?.drawCards) receiveDraw(s, e.data.drawCards as Instance[]);
        front(s, ...hurt.map((actor) => eff("defeatCheck", { actor })));
        break;
      }
      case "attack": {
        const enemy = activeEnemy(s, e.id);
        if (
          !enemy ||
          ((e.source === "enemy" || e.source === "opportunity") &&
            (enemy.exhausted ||
              !enemy.engaged ||
              (enemy.engagedWith && enemy.engagedWith !== s.player.code))) ||
          (e.source === "retaliate" && enemy.exhausted)
        )
          break;
        if (s.player.flags[`bend_${enemy.id}`]) {
          log(
            s,
            `${card(enemy.code).name} cannot attack ${card(s.player.code).name} this round (Bend Blood).`,
            "good",
          );
          break;
        }
        // Dodge: "Play when an enemy attacks an investigator at your
        // location. Cancel that attack."
        const dodgers = survivors(s).filter(
          (p) =>
            p.location === s.player.location &&
            mayParticipate(s, p.code) &&
            ((p.resources >= 1 && p.hand.some((c) => c.code === "60113")) ||
              (p.resources >= 3 && p.hand.some((c) => c.code === "60414")) ||
              // Blood Ward: "Play when a non-Elite enemy attacks an
              // investigator at your location."
              (canPayWindow(s, p, "60472", 1) &&
                !card(enemy.code).traits?.includes("Elite")) ||
              // Retribution: "Play when an enemy attacks an investigator at
              // your location."
              canPayWindow(s, p, "60473", 2) ||
              canPayWindow(s, p, "60414", 3)),
        );
        if (dodgers.length && !e.data?.dodgeAsked) {
          front(
            s,
            eff("dodgeOffer", {
              actor: "scenario",
              target: enemy.id,
              source: e.source,
              data: {
                dodgers: dodgers.map((p) => p.code),
                victim: s.player.code,
              },
            }),
            { ...e, data: { ...e.data, dodgeAsked: true } },
          );
          break;
        }
        log(
          s,
          `${card(enemy.code).name} attacks ${card(s.player.code).name}.`,
          "bad",
        );
        s.player.flags[`attacked_${enemy.id}`] = true;
        s.flags[`attackedAt_${s.player.location}`] = true;
        const daniela = survivors(s).find(
          (p) =>
            p.code === C(1) &&
            p.location === s.player.location &&
            !p.flags.daniela,
        );
        const reactions = [
          group("Lesson Learned", [
            eff("lessonLearned", { actor: s.player.code }),
          ]),
        ];
        if (daniela)
          reactions.push(
            group("Daniela Reyes · counterattack", [
              eff("daniela", { actor: daniela.code, id: enemy.id }),
            ]),
          );
        // "After an enemy attacks you": each Service Revolver may return fire
        // once, and Restrained may be played against a non-Elite enemy.
        for (const a of s.player.assets)
          if (a.code === "60158")
            reactions.push(
              group("Service Revolver · return fire", [
                eff("serviceRevolver", {
                  actor: s.player.code,
                  id: a.id,
                  target: enemy.id,
                }),
              ]),
            );
        reactions.push(
          group("Restrained", [
            eff("restrained", { actor: s.player.code, id: enemy.id }),
          ]),
        );
        // Counterpunch: "Play after an enemy attacks you. Fight. This attack
        // targets the attacking enemy."
        reactions.push(
          group("Counterpunch", [
            eff("counterpunch", { actor: s.player.code, target: enemy.id }),
          ]),
        );
        // Flesh Ward: "When you are dealt damage and/or horror from an enemy
        // attack, exhaust Flesh Ward and spend 1 charge: Cancel 1 damage or
        // horror just dealt from that attack."
        const ward = s.player.assets.find(
          (a) => a.code === "60106" && !a.exhausted && a.uses > 0,
        );
        // Retribution: "You take all damage and horror from this attack."
        const redirect = e.data?.redirect as string | undefined;
        if (redirect)
          log(
            s,
            `Retribution: ${card(redirect).name} takes the damage and horror of this attack.`,
          );
        front(
          s,
          ...(ward &&
          !redirect &&
          (card(enemy.code).enemy_damage || card(enemy.code).enemy_horror)
            ? [eff("fleshWard", { id: ward.id, source: enemy.code })]
            : []),
          eff("damage", {
            ...(redirect ? { actor: redirect } : {}),
            source: enemy.code,
            damage: card(enemy.code).enemy_damage || 0,
            horror: card(enemy.code).enemy_horror || 0,
          }),
          ...(redirect
            ? [
                eff("retribution", {
                  actor: redirect,
                  amount:
                    (card(enemy.code).enemy_damage || 0) +
                    (card(enemy.code).enemy_horror || 0),
                }),
              ]
            : []),
          ...(enemy.code === C(122) && s.phase === "enemy"
            ? [eff("discardAssetChoice")]
            : []),
          // Blood Drinker: "Forced - After Blood Drinker attacks: Heal 1
          // damage from it." Elusive: "After this enemy attacks ... while it
          // is ready, it moves to a connecting location with no
          // investigators and exhausts."
          ...(enemy.code === "60554"
            ? [eff("drinkerHeal", { id: enemy.id, actor: "scenario" })]
            : []),
          ...(elusive(enemy.code) && !enemy.exhausted
            ? [eff("elusive", { id: enemy.id, actor: "scenario" })]
            : []),
          eff("orderEffects", {
            actor: "scenario",
            title: "Choose attack reaction order",
            target: s.player.code,
            data: { groups: reactions },
          }),
          eff("restoreTurn", { actor: s.player.code }),
          ...(e.source === "enemy"
            ? [eff("exhaustEnemy", { id: enemy.id, actor: "scenario" })]
            : []),
        );
        break;
      }
      case "exhaustEnemy": {
        const en = activeEnemy(s, e.id);
        if (en) en.exhausted = true;
        break;
      }
      case "lessonLearned": {
        const c = s.player.hand.find((c) => c.code === C(22));
        if (c && s.player.resources >= 1 && location(s).clues > 0)
          choice(
            s,
            "Lesson Learned",
            "After being attacked, you may pay 1 resource to discover a clue.",
            [
              option("play", "Play Lesson Learned", [
                eff("payEvent", { id: c.id, amount: 1 }),
                eff("discover"),
                eff("finishLimbo", { data: { ids: [c.id] } }),
                // A second copy may answer the same attack.
                eff("lessonLearned"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "gatherIntel": {
        const c = s.player.hand.find((c) => c.code === C(36));
        if (c && s.player.resources >= 1)
          choice(
            s,
            "Gather Intel",
            "An enemy entered your location. Pay 1 resource to draw 2 cards.",
            [
              option("play", "Play Gather Intel", [
                eff("payEvent", { id: c.id, amount: 1 }),
                eff("draw", { amount: 2 }),
                eff("finishLimbo", { data: { ids: [c.id] } }),
                // A second copy may answer the same arrival.
                eff("gatherIntel"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "payEvent": {
        const code = handCard(s, e.id)?.code;
        enterLimbo(s, e.id!);
        // Same Old Thing's supplies pay for events first.
        let cost = e.amount || 0;
        // Ceremonial Robes (1): the first Spell or Ritual each round.
        if (code && ceremonial(s, code)) {
          s.player.flags.ceremonial = true;
          if (cost > 0) {
            cost--;
            log(s, `Ceremonial Robes: ${card(code).name} costs 1 less.`);
          }
        }
        for (const a of sameOldThings(s)) {
          const n = Math.min(cost, a.uses);
          if (!n || !code) continue;
          a.uses -= n;
          cost -= n;
          log(s, `Same Old Thing pays ${n} for ${card(code).name}.`);
          if (a.uses <= 0) discardAsset(s, a.id);
        }
        spend(s, cost);
        break;
      }
      case "engagement":
        for (const en of s.enemies) {
          if (en.exhausted || en.engaged || en.aloof) continue;
          let targets = survivors(s).filter((p) => p.location === en.location);
          if (PREY_ONLY[en.code])
            targets = targets.filter((p) => p.code === PREY_ONLY[en.code]);
          if (en.code === C(114) && targets.length) {
            const min = Math.min(
              ...targets.map((p) => stats(s, "agility", "", p)),
            );
            targets = targets.filter((p) => stats(s, "agility", "", p) === min);
          }
          if (targets.length === 1) {
            en.engaged = true;
            en.engagedWith = targets[0].code;
            front(s, eff("hunterInstinct", { actor: targets[0].code }));
          } else if (targets.length > 1) {
            choice(
              s,
              "Choose engagement",
              `${card(en.code).name} must engage an investigator here.`,
              targets.map((p) =>
                option(p.code, card(p.code).name, [
                  eff("assignEngagement", { id: en.id, target: p.code }),
                  eff("engagement"),
                ]),
              ),
            );
            break;
          }
        }
        break;
      case "assignEngagement": {
        const en = activeEnemy(s, e.id);
        if (en) {
          en.engaged = true;
          en.engagedWith = e.target;
          front(s, eff("hunterInstinct", { actor: e.target }));
        }
        break;
      }
      case "move":
        move(s, e.target!);
        break;
      case "act2check":
        if (s.act === 2 && survivors(s).every((p) => p.location === C(116)))
          advanceAct(s);
        break;
      case "fire":
        fire(s);
        break;
      case "attachFire":
        s.locations.find((l) => l.code === e.target)!.fire = true;
        log(s, `Fire spreads to ${card(e.target!).name}.`, "bad");
        break;
      case "doom":
        s.doom += e.amount || 1;
        log(
          s,
          `Place ${e.amount || 1} doom. There is ${totalDoom(s)} of ${agendaDoomLimit(s.agenda)} doom in play.`,
          "bad",
        );
        if (s.agenda === 3 && e.source !== "player") {
          const i = s.encounterDiscard.lastIndexOf(C(129));
          if (i >= 0) {
            s.encounterDiscard.splice(i, 1);
            front(s, eff("fire", { actor: s.leadInvestigator }));
          }
        }
        advanceAgenda(s);
        break;
      case "encounter":
        resetEncounter(s);
        if (s.encounterDeck.length) {
          e.code = s.encounterDeck.shift()!;
          log(s, `Encounter revealed: ${card(e.code).name}.`, "bad");
          front(s, eff("revelation", { code: e.code, data: e.data }));
        }
        break;
      case "revelation": {
        // A Test of Will: "Play when an investigator at your location draws a
        // non-weakness treachery card."
        // Not while another test is resolving (its test would wait), and
        // only the drawer may answer a Peril card.
        const willers = survivors(s).filter(
          (p) =>
            !s.testInProgress &&
            (p.code === s.player.code ||
              !card(e.code!).text?.includes("Peril")) &&
            p.location === s.player.location &&
            p.resources >= 1 &&
            mayParticipate(s, p.code) &&
            p.hand.some((c) => c.code === "60513"),
        );
        if (
          willers.length &&
          !e.data?.willAsked &&
          card(e.code!).type_code === "treachery" &&
          !card(e.code!).subtype_code
        ) {
          choice(
            s,
            "A Test of Will",
            `${card(e.code!).name} is drawn. Play A Test of Will (1 resource): test willpower (3) to cancel its revelation?`,
            [
              ...willers.map((p) => {
                const c = p.hand.find((x) => x.code === "60513")!;
                return option(
                  p.code,
                  `${card(p.code).name} plays A Test of Will`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                    eff("testOfWill", { actor: p.code, code: e.code }),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                    { ...e, data: { ...e.data, willAsked: true } },
                  ],
                );
              }),
              option("skip", "Let it resolve", [
                { ...e, data: { ...e.data, willAsked: true } },
              ]),
            ],
          );
          break;
        }
        // The card remains outside the discard until all revelation effects,
        // nested tests, and reactions complete. Surge begins after this boundary.
        front(
          s,
          eff("endEncounter", {
            code: e.code,
            target: s.peril,
            data: { surge: !!e.data?.surge },
          }),
        );
        if (card(e.code!).text?.includes("Peril")) s.peril = s.player.code;
        // A Test of Will succeeded: the revelation is cancelled.
        if (s.flags[`willCanceled_${e.code}`]) {
          delete s.flags[`willCanceled_${e.code}`];
          log(s, `A Test of Will cancels ${card(e.code!).name}.`, "good");
          if ([C(125), C(129)].includes(e.code!))
            front(s, eff("discardCanceled", { code: e.code }));
          break;
        }
        const ward = s.player.hand.find((c) => c.code === C(65));
        if (
          ward &&
          card(e.code!).type_code === "treachery" &&
          !card(e.code!).subtype_code &&
          s.player.resources >= 1 &&
          s.player.status === "active"
        ) {
          choice(
            s,
            "Ward of Protection",
            `${card(e.code!).name} is revealed. Play Ward of Protection to cancel its revelation effect and take 1 horror?`,
            [
              option("ward", "Play Ward of Protection · 1 resource, 1 horror", [
                eff("payEvent", { id: ward.id, amount: 1 }),
                eff("damage", { horror: 1, source: C(65) }),
                eff("finishLimbo", { data: { ids: [ward.id] } }),
                ...([C(125), C(129)].includes(e.code!)
                  ? [eff("discardCanceled", { code: e.code })]
                  : []),
              ]),
              option("resolve", "Let it resolve", [
                eff("revealEncounter", { code: e.code }),
              ]),
            ],
          );
          break;
        }
        encounter(s, e.code!);
        break;
      }
      case "revealEncounter":
        encounter(s, e.code!);
        break;
      case "discardCanceled":
        s.encounterDiscard.push(e.code!);
        break;
      case "endEncounter":
        if (
          card(e.code!).type_code === "treachery" &&
          ![C(125), C(129)].includes(e.code!)
        )
          s.encounterDiscard.push(e.code!);
        s.peril = e.target;
        if (e.data?.surge) front(s, eff("encounter"));
        break;
      case "surge": {
        const end = s.queue.findIndex((x) => x.kind === "endEncounter");
        if (end >= 0) s.queue[end].data = { ...s.queue[end].data, surge: true };
        else front(s, eff("encounter"));
        break;
      }
      case "test":
        testStart(
          s,
          "treachery",
          e.skill!,
          e.difficulty!,
          e.title!,
          e.target,
          e.source,
        );
        break;
      case "discardChoice": {
        const list = discardable(s);
        if (!list.length) break;
        choice(
          s,
          e.title || "Discard a card",
          "Choose a non-weakness card from your hand.",
          list.map((c) =>
            option(c.id, card(c.code).name, [
              eff("discard", { id: c.id }),
              ...(e.amount && e.amount > 1
                ? [
                    eff("discardChoice", {
                      amount: e.amount - 1,
                      title: e.title,
                    }),
                  ]
                : []),
            ]),
          ),
        );
        break;
      }
      case "discard":
        removeHand(s, e.id!);
        break;
      case "discardRandom": {
        const list = s.player.hand;
        if (list.length)
          removeHand(s, list[Math.floor(random(s) * list.length)].id);
        break;
      }
      case "discardAssetChoice": {
        // Premonition waits in play as an event, not an asset.
        // Permanent cards cannot leave play.
        const assets = s.player.assets.filter(
          (a) => card(a.code).type_code === "asset" && !permanent(a.code),
        );
        if (assets.length)
          choice(
            s,
            "Hellhound",
            "Choose an asset to discard.",
            assets.map((a) =>
              option(a.id, card(a.code).name, [
                eff("discardAsset", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "discardAsset":
        discardAsset(s, e.id!);
        break;
      case "bodyguard":
        choice(
          s,
          "Bodyguard",
          "Your defeated Bodyguard can deal 1 damage to an enemy here.",
          [
            ...s.enemies
              .filter((en) => en.location === s.player.location)
              .map((en) =>
                option(en.id, card(en.code).name, [
                  eff("enemyDamage", { id: en.id, amount: 1 }),
                ]),
              ),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "fightResult": {
        const a = asset(s, e.source);
        const damage = e.amount!;
        // Weapons' optional extra damage does not affect an enemy immune to
        // player card effects.
        if (immune(activeEnemy(s, e.id)?.code || "")) {
          front(s, eff("enemyDamage", { id: e.id, amount: damage }));
          break;
        }
        if (
          a?.code === C(20) &&
          !a.exhausted &&
          engaged(s).length === 1 &&
          engaged(s)[0].id === e.id
        ) {
          choice(s, "Machete", "Exhaust Machete to deal 1 additional damage.", [
            option("exhaust", `Exhaust · deal ${damage + 1} damage`, [
              eff("exhaust", { id: a.id }),
              eff("enemyDamage", { id: e.id, amount: damage + 1 }),
            ]),
            option("keep", `Keep ready · deal ${damage} damage`, [
              eff("enemyDamage", { id: e.id, amount: damage }),
            ]),
          ]);
        } else if (
          a &&
          WEAPONS[a.code]?.ability === "cosmicFlame" &&
          a.uses > 0
        )
          choice(
            s,
            "Cosmic Flame",
            "Spend 1 charge to deal 1 additional damage with this attack?",
            [
              option("spend", `Spend 1 charge · deal ${damage + 1} damage`, [
                eff("supply", { id: a.id }),
                eff("enemyDamage", { id: e.id, amount: damage + 1 }),
              ]),
              option("keep", `Keep the charge · deal ${damage} damage`, [
                eff("enemyDamage", { id: e.id, amount: damage }),
              ]),
            ],
          );
        else if (a?.code === C(86))
          choice(
            s,
            "Broken Bottle",
            "Discard Broken Bottle to deal 1 additional damage?",
            [
              option("discard", `Discard · deal ${damage + 1} damage`, [
                eff("discardAsset", { id: a.id }),
                eff("enemyDamage", { id: e.id, amount: damage + 1 }),
              ]),
              option("keep", `Keep · deal ${damage} damage`, [
                eff("enemyDamage", { id: e.id, amount: damage }),
              ]),
            ],
          );
        else front(s, eff("enemyDamage", { id: e.id, amount: damage }));
        break;
      }
      case "testEvade":
        evadeEnemy(s, e.id!, !!e.data?.slippery);
        break;
      case "testParley": {
        const en = activeEnemy(s, e.id);
        if (en) discardEnemy(s, en);
        break;
      }
      case "testExtinguish": {
        const l = s.locations.find((l) => l.code === e.target);
        if (l?.fire) {
          // The action discards one copy of Fire!, not every copy here.
          if (l.extraFire) {
            if (--l.extraFire <= 0) delete l.extraFire;
            log(
              s,
              "One copy of Fire! is discarded. The location is still burning.",
              "good",
            );
          } else {
            l.fire = false;
            log(s, "The fire is extinguished.", "good");
          }
          s.encounterDiscard.push(C(129));
        }
        break;
      }
      case "tokenFire": {
        const i = s.encounterDiscard.lastIndexOf(C(129));
        if (i >= 0) {
          s.encounterDiscard.splice(i, 1);
          front(s, eff("fire"));
        }
        break;
      }
      case "enemyDamage":
        enemyDamage(s, e.id!, e.amount || 1);
        break;
      case "logan":
        choice(
          s,
          "Logan Hastings",
          "Exhaust Logan Hastings to gain 1 resource.",
          [
            option("gain", "Gain 1 resource", [
              eff("exhaust", { id: e.id }),
              eff("gain", { amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "exhaust": {
        const a = asset(s, e.id);
        if (a) a.exhausted = true;
        break;
      }
      case "dorothy": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Dorothy Simmons",
            "You succeeded by exactly 1 or 3. Exhaust Dorothy to gain 1 resource.",
            [
              option("gain", "Gain 1 resource", [
                eff("exhaust", { id: e.id }),
                eff("gain", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "joe":
        if (s.player.code === C(4) && !s.player.flags.joe) {
          choice(
            s,
            "A detective’s intuition",
            "Joe Diamond: after a successful investigation, draw 1 card (once per round).",
            [
              option("draw", "Draw 1 card", [
                eff("flag", { source: "joe" }),
                eff("draw"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        }
        break;
      case "flag":
        s.player.flags[e.source!] = true;
        break;
      case "dexter": {
        const played = asset(s, e.id);
        const others = s.player.assets.filter(
          (a) =>
            a.id !== e.id &&
            a.code !== C(115) &&
            card(a.code).type_code === "asset",
        );
        const playable = s.player.hand.filter(
          (c) => c.id !== e.id && assetPlayable(s, c),
        );
        if (
          !played ||
          s.player.flags.dexter ||
          (!others.length && !playable.length)
        )
          break;
        choice(
          s,
          "Dexter Drake · a magician’s trick",
          "After playing an asset (once per round): return another asset you control to your hand, or play a different asset from your hand, paying its cost.",
          [
            ...others.map((a) =>
              option(`return:${a.id}`, `Return ${card(a.code).name} to hand`, [
                eff("flag", { source: "dexter" }),
                eff("returnAsset", { id: a.id }),
              ]),
            ),
            ...playable.map((c) =>
              option(
                `play:${c.id}`,
                `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                [
                  eff("flag", { source: "dexter" }),
                  eff("payAndEquip", { id: c.id }),
                ],
              ),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "payAndEquip": {
        const c = handCard(s, e.id);
        if (c) {
          spend(s, card(c.code).cost || 0);
          equip(s, c.id);
        }
        break;
      }
      case "dexterSign": {
        const candidates = survivors(s)
          .filter((p) => p.location === s.player.location)
          .flatMap((p) =>
            p.assets
              .filter(
                (a) => a.code !== C(115) && card(a.code).type_code === "asset",
              )
              .map((a) => ({ p, a })),
          );
        if (!candidates.length) break;
        choice(
          s,
          "Dexter’s elder sign",
          "You may return a non-story asset at your location to its owner’s hand.",
          [
            ...candidates.map(({ p, a }) =>
              option(a.id, `${card(a.code).name} (${card(p.code).name})`, [
                eff("returnAsset", { id: a.id }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "nextTrick": {
        const deck = s.player.deck;
        const dead = deck.find((c) => c.code === C(6));
        if (dead) {
          s.player.deck = deck.filter((c) => c.id !== dead.id);
          s.player.hand.push(dead);
          shuffle(s, s.player.deck);
          log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
          break;
        }
        const eligible = deck.filter(
          (c) =>
            /Spell|Item/.test(card(c.code).traits || "") &&
            assetPlayable(s, c, 2),
        );
        if (!eligible.length) {
          shuffle(s, deck);
          log(s, "No playable Spell or Item asset found. Shuffle the deck.");
          break;
        }
        choice(
          s,
          "For my next trick…",
          "Choose a Spell or Item asset from your deck to play with a 2-resource discount. Your deck is then shuffled.",
          [...new Map(eligible.map((c) => [c.code, c])).values()].map((c) =>
            option(
              c.id,
              `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 2)} resources`,
              [eff("trickPlay", { id: c.id })],
            ),
          ),
        );
        break;
      }
      case "trickPlay": {
        const i = s.player.deck.findIndex((c) => c.id === e.id);
        if (i >= 0) {
          const [c] = s.player.deck.splice(i, 1);
          s.player.hand.push(c);
          spend(s, Math.max(0, (card(c.code).cost || 0) - 2));
          equip(s, c.id);
        }
        shuffle(s, s.player.deck);
        break;
      }
      case "twin45": {
        const a = asset(s, e.id);
        const enemies = s.enemies.filter(
          (en) => en.location === s.player.location,
        );
        if (!a || a.exhausted || a.uses <= 0 || !enemies.length) break;
        choice(
          s,
          "Isabelle’s Twin .45s",
          "After the first shot: spend 1 ammo and exhaust the pistols to fire again, testing agility (+1) for +1 damage.",
          [
            ...enemies.map((en) =>
              option(
                enemies.length === 1 ? "fire" : `fire:${en.id}`,
                `Fire at ${card(en.code).name} · ${a.uses} ammo left`,
                [
                  eff("exhaust", { id: a.id }),
                  eff("twinShot", { id: a.id, target: en.id }),
                ],
              ),
            ),
            option("skip", "Holster", []),
          ],
        );
        break;
      }
      case "twinShot": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || a.uses <= 0 || !en || en.location !== s.player.location)
          break;
        a.uses--;
        const test = testStart(
          s,
          "fight",
          "agility",
          card(en.code).enemy_fight || 0,
          `Fight ${card(en.code).name} · second shot`,
          en.id,
          a.id,
          1,
        );
        test.variant = "twin45";
        break;
      }
      case "flameSkull": {
        e.code = C(59);
        const a = asset(s, e.id);
        if (!a) break;
        if (a.uses > 0) {
          a.uses--;
          log(s, "The skull drains 1 charge from Cosmic Flame.", "bad");
        } else {
          log(
            s,
            "Cosmic Flame has no charge to lose: 1 damage, and the spell is discarded.",
            "bad",
          );
          discardAsset(s, a.id);
          front(s, eff("damage", { damage: 1, source: C(59) }));
        }
        break;
      }
      case "sightCultist": {
        e.code = C(62);
        const a = asset(s, e.id);
        if (!a) break;
        if (a.uses > 0) {
          a.uses--;
          log(s, "The cultist drains 1 charge from Second Sight.", "bad");
        } else {
          log(
            s,
            "Second Sight has no charge to lose: 1 horror, and the spell is discarded.",
            "bad",
          );
          discardAsset(s, a.id);
          front(s, eff("damage", { horror: 1, source: C(62) }));
        }
        break;
      }
      case "cloak": {
        const a = asset(s, e.id);
        const enemies = s.enemies.filter(
          (en) => en.location === s.player.location,
        );
        if (!a || a.exhausted || !enemies.length) break;
        choice(
          s,
          "Cloak of Resonance",
          "Horror was placed on the cloak. Exhaust it to deal 1 damage to an enemy here.",
          [
            ...enemies.map((en) =>
              option(en.id, card(en.code).name, [
                eff("exhaust", { id: a.id }),
                eff("enemyDamage", { id: en.id, amount: 1 }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "jim": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Jim Culver",
          a.code === "60479"
            ? "After taking damage or horror, exhaust Jim Culver to draw 1 card and gain 1 resource."
            : "After taking damage or horror, exhaust Jim Culver to draw 1 card.",
          [
            option(
              "draw",
              a.code === "60479"
                ? "Exhaust · draw 1 card, gain 1 resource"
                : "Exhaust · draw 1 card",
              [
                eff("exhaust", { id: a.id }),
                eff("draw"),
                ...(a.code === "60479" ? [eff("gain", { amount: 1 })] : []),
              ],
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "charmSource": {
        const type = e.source as "damage" | "horror";
        const sources = charmSources(s, type);
        if (!sources.length) break;
        choice(
          s,
          "Lucky Charm",
          `Move 1 ${type} from a card at your location.`,
          sources.map((c) =>
            option(
              c.id,
              `${c.name} · ${type === "damage" ? c.ref.damage : "horror" in c.ref ? c.ref.horror : 0} ${type}`,
              [eff("charmDest", { source: type, target: c.id })],
            ),
          ),
        );
        break;
      }
      case "charmDest": {
        const type = e.source as "damage" | "horror";
        const destinations = charmDestinations(s, type, e.target!);
        if (!destinations.length) break;
        choice(
          s,
          "Lucky Charm",
          `Move the ${type} to a card you control.`,
          destinations.map((c) =>
            option(c.id, c.name, [
              eff("charmMove", { source: type, id: e.target, target: c.id }),
            ]),
          ),
        );
        break;
      }
      case "charmMove": {
        const type = e.source as "damage" | "horror";
        const from = findCard(s, e.id!),
          to = findCard(s, e.target!);
        if (!from || !to || !("horror" in to.ref)) break;
        if (type === "damage") {
          if (from.ref.damage <= 0) break;
          from.ref.damage--;
          to.ref.damage++;
        } else {
          if (!("horror" in from.ref) || from.ref.horror <= 0) break;
          from.ref.horror--;
          to.ref.horror++;
        }
        log(s, `Lucky Charm moves 1 ${type} from ${from.name} to ${to.name}.`);
        // Sacrificial Doll takes a hand slot again above 3 remaining health.
        const relieved = party(s).find(
          (p) => p.code === ("status" in from.ref ? from.ref.code : ""),
        );
        if (
          type === "damage" &&
          relieved?.assets.some((a) => a.code === "60458")
        )
          handSlotCheck(s, relieved);
        if ("status" in to.ref)
          front(s, eff("defeatCheck", { actor: to.ref.code }));
        else if (
          to.ref.damage >= (card(to.ref.code).health || Infinity) ||
          to.ref.horror >= (card(to.ref.code).sanity || Infinity)
        )
          discardAsset(s, to.ref.id, true);
        break;
      }
      case "breakingPoint": {
        const hit = sanity(s) - s.player.horror <= (e.amount || 0);
        front(
          s,
          ...(hit
            ? [eff("damage", { damage: 1, direct: true, source: C(15) })]
            : []),
          ...(e.amount === 6 ? [eff("breakingPoint", { amount: 3 })] : []),
        );
        break;
      }
      case "cosmosClue": {
        const others = s.locations.filter(
          (l) =>
            l.active &&
            l.revealed &&
            l.code !== s.player.location &&
            l.clues > 0,
        );
        if (!others.length) {
          log(s, "No other revealed location holds a clue.");
          break;
        }
        choice(
          s,
          "Will of the Cosmos",
          "Discover 1 clue at another revealed location.",
          others.map((l) =>
            option(l.code, `${card(l.code).name} · ${l.clues} clues`, [
              eff("discover", { amount: 1, target: l.code }),
            ]),
          ),
        );
        break;
      }
      case "cosmosDoom":
        choice(
          s,
          "Will of the Cosmos · place doom",
          "Choose a player card you control. Doom on it counts toward the next agenda check; placing it does not advance the agenda now.",
          [
            option(s.player.code, card(s.player.code).name, [
              eff("playerDoom", { target: s.player.code }),
            ]),
            ...s.player.assets
              .filter((a) => !card(a.code).encounter_code)
              .map((a) =>
                option(a.id, card(a.code).name, [
                  eff("playerDoom", { target: a.id }),
                ]),
              ),
          ],
        );
        break;
      case "playerDoom": {
        const target =
          e.target === s.player.code ? s.player : asset(s, e.target);
        if (target) {
          target.doom = (target.doom || 0) + 1;
          log(
            s,
            `Will of the Cosmos places 1 doom on ${card(target.code).name}.`,
            "bad",
          );
        }
        break;
      }
      case "threatToDeck": {
        s.player.threats = s.player.threats.filter((c) => c !== e.code);
        s.player.deck.push(instance(s, e.code!));
        shuffle(s, s.player.deck);
        log(
          s,
          `${card(e.code!).name} is shuffled into ${card(s.player.code).name}’s deck.`,
          "bad",
        );
        break;
      }
      case "secondSight": {
        const a = asset(s, e.id);
        if (a?.code === "60481" && a.uses > 0) {
          // Second Sight (5): "spend 1 charge to discover 1 additional clue
          // at your location or 1 clue at a connecting location."
          const spots = [
            ...((s.locations.find((l) => l.code === e.target)?.clues || 0) > 0
              ? [e.target!]
              : []),
            ...availableConnections(s).filter((c) => {
              const l = s.locations.find((x) => x.code === c);
              return l?.revealed && l.clues > 0;
            }),
          ];
          if (spots.length)
            choice(
              s,
              "Second Sight",
              "Spend 1 charge to discover 1 additional clue here or 1 clue at a connecting location?",
              [
                ...spots.map((at) =>
                  option(at, `Spend 1 charge · 1 clue at ${card(at).name}`, [
                    eff("supply", { id: a.id }),
                    eff("discover", { amount: 1, target: at }),
                  ]),
                ),
                option("keep", "Keep the charge", []),
              ],
            );
          break;
        }
        if (
          a &&
          a.uses > 0 &&
          (s.locations.find((l) => l.code === e.target)?.clues || 0) > 0
        )
          choice(
            s,
            "Second Sight",
            "Spend 1 charge to discover 1 additional clue at your location?",
            [
              option("spend", "Spend 1 charge · discover 1 more clue", [
                eff("supply", { id: a.id }),
                eff("discover", { amount: 1, target: e.target }),
              ]),
              option("keep", "Keep the charge", []),
            ],
          );
        break;
      }
      case "flashlight": {
        const a = asset(s, e.id);
        if (a)
          choice(
            s,
            "Hand-Crank Flashlight",
            "Discard the flashlight to reduce this location’s shroud by 1 until the end of the round.",
            [
              option("use", "Discard & reduce shroud", [
                eff("discardAsset", { id: a.id }),
                eff("reduceShroud", { target: e.target }),
              ]),
              option("keep", "Keep flashlight", []),
            ],
          );
        break;
      }
      case "reduceShroud":
        s.locations.find((l) => l.code === e.target)!.reduction++;
        break;
      case "localMapMove": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Local Map",
            "Exhaust Local Map to move to the investigated location.",
            [
              option("move", `Move to ${card(e.target!).name}`, [
                eff("exhaust", { id: a.id }),
                eff("move", { target: e.target }),
              ]),
              option("stay", "Stay here", []),
            ],
          );
        break;
      }
      case "cracksMove":
        disengageAndMove(
          s,
          e.title || "Through the Cracks",
          "You may disengage from every enemy and move to a revealed connecting location.",
          availableConnections(s).filter(
            (c) => s.locations.find((l) => l.code === c)?.revealed,
          ),
        );
        break;
      case "disengage":
        s.enemies
          .filter(
            (e) =>
              e.engaged && (!e.engagedWith || e.engagedWith === s.player.code),
          )
          .forEach((e) => {
            e.engaged = false;
            delete e.engagedWith;
          });
        break;
      case "forbidden":
        if ((e.amount || 0) > 0)
          choice(
            s,
            "Forbidden Secrets",
            `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
            [
              ...(s.player.clues > 0
                ? [
                    option("clue", "Place 1 clue on your location", [
                      eff("dropClue"),
                      eff("forbidden", { amount: e.amount! - 1 }),
                    ]),
                  ]
                : []),
              option("horror", "Take 1 horror", [
                eff("damage", { horror: 1 }),
                eff("forbidden", { amount: e.amount! - 1 }),
              ]),
            ],
          );
        break;
      case "dropClue":
        s.player.clues--;
        location(s).clues++;
        break;
      case "compulsion":
        if ((e.amount || 0) > 0) {
          const opts: Choice[] = [];
          if (s.player.resources > 0)
            opts.push(
              option("resource", "Lose 1 resource", [
                eff("gain", { amount: -1 }),
                eff("compulsion", { amount: e.amount! - 1 }),
              ]),
            );
          if (s.player.hand.length)
            opts.push(
              option("card", "Discard 1 random card", [
                eff("discardRandom"),
                eff("compulsion", { amount: e.amount! - 1 }),
              ]),
            );
          if (opts.length)
            choice(
              s,
              "Wild Compulsion",
              `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
              opts,
            );
        }
        break;
      case "mutated":
        choice(s, "Mutated!", "Choose the consequence of your failed test.", [
          option("damage", "Take 2 damage", [eff("damage", { damage: 2 })]),
          option("horror", "Each investigator here takes 1 horror", [
            eff("damageGroup", {
              source: C(131),
              data: {
                effects: survivors(s)
                  .filter((p) => p.location === s.player.location)
                  .map((p) =>
                    eff("damage", { actor: p.code, horror: 1, source: C(131) }),
                  ),
              },
            }),
          ]),
        ]);
        break;
      case "removeThreat":
        s.player.threats = s.player.threats.filter((c) => c !== e.code);
        if (card(e.code!).subtype_code)
          s.player.discard.push(instance(s, e.code!));
        else s.encounterDiscard.push(e.code!);
        break;
      case "nextTurn": {
        const next = survivors(s).find((p) => !p.turnEnded);
        if (next) {
          focus(s, next.code);
          s.turnInvestigator = next.code;
          log(s, `${card(next.code).name} takes the next turn.`, "story");
        } else front(s, eff("investigationEnd", { actor: "scenario" }));
        break;
      }
      case "investigationEnd": {
        // Ultimate Sacrifice: "At the end of that phase, you are defeated and
        // suffer 1 physical trauma."
        const due = survivors(s).find((p) => p.flags.game_sacrificeDue);
        if (due && !e.data?.sacrificed) {
          front(s, eff("sacrificeEnd", { actor: due.code }), {
            ...e,
            data: { ...e.data, sacrificed: true },
          });
          break;
        }
        // Ultimate Sacrifice: "Play when the investigation phase ends."
        const sacrificers = survivors(s).filter(
          (p) =>
            !p.flags.game_ultimate &&
            mayParticipate(s, p.code) &&
            p.hand.some((c) => c.code === "60480"),
        );
        if (sacrificers.length && !e.data?.ultimateAsked) {
          front(
            s,
            eff("ultimateOffer", {
              actor: "scenario",
              data: { who: sacrificers.map((p) => p.code) },
            }),
            { ...e, data: { ...e.data, ultimateAsked: true } },
          );
          break;
        }
        log(
          s,
          "The investigation phase ends. Resolve fire before the enemy phase.",
        );
        front(s, eff("enemyPhase", { actor: "scenario" }));
        ordered(
          s,
          "Choose Fire order",
          // Each attached copy of Fire! has its own Forced ability.
          s.locations
            .filter((l) => l.active && l.fire)
            .flatMap((l) =>
              Array.from({ length: fireCopies(l) }, (_, copy) =>
                group(
                  `Fire! · ${card(l.code).name}${copy ? " · second copy" : ""}`,
                  [eff("fireLocation", { target: l.code, actor: "scenario" })],
                  0,
                ),
              ),
            ),
          s.leadInvestigator,
        );
        break;
      }
      case "fireLocation": {
        e.code = C(129);
        log(
          s,
          `Fire at ${card(e.target!).name} deals 1 direct damage simultaneously to each non-Elite card with health here, including ${
            survivors(s)
              .filter((p) => p.location === e.target)
              .map((p) => card(p.code).name)
              .join(", ") || "the enemies"
          }.`,
          "bad",
        );
        const allocations: Allocation = {};
        for (const p of survivors(s).filter((p) => p.location === e.target)) {
          allocations[p.code] = { damage: 1, horror: 0 };
          for (const a of p.assets)
            if (card(a.code).health && !card(a.code).traits?.includes("Elite"))
              allocations[a.id] = { damage: 1, horror: 0 };
        }
        for (const en of s.enemies.filter(
          (en) =>
            en.location === e.target &&
            !card(en.code).traits?.includes("Elite"),
        ))
          allocations[en.id] = { damage: 1, horror: 0 };
        if (Object.keys(allocations).length)
          front(
            s,
            eff("applyDamage", {
              actor: "scenario",
              source: C(129),
              data: { allocations },
            }),
          );
        break;
      }
      case "fireDamage":
        e.code = C(129);
        log(
          s,
          `Fire at ${card(s.player.location).name} burns ${card(s.player.code).name} and each of their assets with health for 1 damage.`,
          "bad",
        );
        front(
          s,
          eff("applyDamage", {
            source: C(129),
            data: {
              allocations: Object.fromEntries([
                [s.player.code, { damage: 1, horror: 0 }],
                ...s.player.assets
                  .filter((a) => card(a.code).health)
                  .map((a) => [a.id, { damage: 1, horror: 0 }]),
              ]),
            },
          }),
        );
        break;
      case "fireEnemies":
        for (const en of [...s.enemies])
          if (
            s.locations.find((l) => l.code === en.location)?.fire &&
            !card(en.code).traits?.includes("Elite")
          )
            enemyDamage(s, en.id, 1, false);
        break;
      case "enemyPhase":
        focus(s, s.leadInvestigator);
        s.phase = "enemy";
        log(s, "Enemy phase. Hunters close in.");
        front(s, eff("engagement"), eff("enemyAttacks", { actor: "scenario" }));
        ordered(
          s,
          "Choose Hunter order",
          s.enemies
            .filter(
              (en) =>
                !en.exhausted &&
                !en.engaged &&
                card(en.code).text?.includes("Hunter"),
            )
            .map((en) =>
              group(card(en.code).name, [eff("hunt", { id: en.id })], 0),
            ),
          s.leadInvestigator,
        );
        break;
      case "hunt": {
        const en = activeEnemy(s, e.id);
        if (!en || en.exhausted || en.engaged) break;
        let targets = survivors(s).filter(
          (p) => !PREY_ONLY[en.code] || p.code === PREY_ONLY[en.code],
        );
        const min = Math.min(
          ...targets.map((p) => distance(s, en.location, p.location)),
        );
        targets = targets.filter(
          (p) => distance(s, en.location, p.location) === min,
        );
        if (en.code === C(114) && targets.length) {
          const agi = Math.min(
            ...targets.map((p) => stats(s, "agility", "", p)),
          );
          targets = targets.filter((p) => stats(s, "agility", "", p) === agi);
        }
        if (!targets.length || min === 0 || !Number.isFinite(min)) break;
        const steps = availableConnections(s, en.location).filter((c) =>
          targets.some((p) => distance(s, c, p.location) === min - 1),
        );
        if (steps.length === 1)
          front(s, eff("enemyMove", { id: en.id, target: steps[0] }));
        else if (steps.length > 1)
          choice(
            s,
            "Hunter movement",
            `${card(en.code).name} has equally short routes. Choose its destination.`,
            steps.map((c) =>
              option(c, card(c).name, [
                eff("enemyMove", { id: en.id, target: c }),
              ]),
            ),
          );
        break;
      }
      case "enemyMove": {
        const en = activeEnemy(s, e.id);
        if (en) {
          en.location = e.target!;
          enemyEntered(s, en.location, en.id);
          ordered(
            s,
            "Choose arrival reaction order",
            survivors(s)
              .filter((p) => p.location === en.location)
              .map((p) =>
                group(`Gather Intel · ${card(p.code).name}`, [
                  eff("gatherIntel", { actor: p.code }),
                ]),
              ),
            s.leadInvestigator,
          );
          front(s, eff("engagement"));
        }
        break;
      }
      case "enemyAttacks":
        front(
          s,
          ...survivors(s).flatMap((p) => [
            eff("playerWindow", {
              actor: "scenario",
              title: `Before ${card(p.code).name} resolves enemy attacks`,
            }),
            eff("investigatorAttacks", {
              actor: p.code,
            }),
          ]),
          eff("playerWindow", {
            actor: "scenario",
            title: "After all enemy attacks",
          }),
          eff("upkeep", { actor: "scenario" }),
        );
        break;
      case "investigatorAttacks":
        front(
          s,
          eff("orderAttacks", {
            source: "enemy",
            data: {
              ids: engaged(s)
                .filter((en) => !en.exhausted)
                .map((en) => en.id),
            },
          }),
        );
        break;
      case "orderAttacks": {
        const ids = (e.data!.ids as string[]).filter((id) => {
          const en = activeEnemy(s, id);
          return (
            en &&
            en.engaged &&
            !en.exhausted &&
            (!en.engagedWith || en.engagedWith === s.player.code)
          );
        });
        const next = (id: string) => [
          eff("attack", { id, source: e.source }),
          eff("orderAttacks", {
            source: e.source,
            data: { ids: ids.filter((x) => x !== id) },
          }),
        ];
        if (ids.length === 1) front(s, ...next(ids[0]));
        else if (ids.length > 1)
          choice(
            s,
            "Choose attack order",
            "Choose the next enemy to attack this investigator. Its attack and reactions finish before the next attack.",
            ids.map((id) =>
              option(id, card(activeEnemy(s, id)!.code).name, next(id)),
            ),
          );
        break;
      }
      case "upkeep":
        s.phase = "upkeep";
        log(s, "Upkeep phase begins. A player window precedes readying cards.");
        front(
          s,
          eff("playerWindow", {
            actor: "scenario",
            title: "Before readying cards",
          }),
          eff("readyCards", { actor: "scenario" }),
        );
        break;
      case "readyCards":
        for (const en of s.enemies) {
          if (en.skipReady) en.skipReady = false;
          else readyEnemy(s, en);
        }
        for (const p of survivors(s))
          p.assets.forEach((a) => (a.exhausted = false));
        for (const l of s.locations)
          l.attached?.forEach((a) => (a.exhausted = false));
        log(
          s,
          "Upkeep: each investigator readies cards, draws a card, and gains a resource.",
        );
        front(
          s,
          eff("engagement"),
          ...survivors(s).map((p) => eff("draw", { actor: p.code })),
          ...survivors(s).map((p) =>
            eff("gain", {
              // Marcus Sengstacke: "You gain 1 additional resource during the
              // upkeep phase."
              amount:
                1 +
                p.assets.filter((a) => ["60362", "60375"].includes(a.code))
                  .length,
              actor: p.code,
            }),
          ),
          ...survivors(s).map((p) => eff("handLimit", { actor: p.code })),
          eff("roundEnd", { actor: "scenario" }),
        );
        break;
      case "handLimit": {
        const limit =
          8 +
          s.player.assets.reduce(
            (n, a) => n + (HAND_SIZE_BONUS[a.code] || 0),
            0,
          );
        if (s.player.hand.length > limit && discardable(s).length)
          front(
            s,
            eff("discardChoice", {
              title: `Hand limit · keep ${limit} cards`,
              amount: s.player.hand.length - limit,
            }),
          );
        break;
      }
      case "roundEnd": {
        s.phase = "roundEnd";
        // Hidden Shelter: "When the round ends, each investigator at this
        // location may choose one of the following." The choices resolve
        // first; the round end then continues.
        const sheltered = e.data?.sheltered
          ? []
          : s.locations
              .filter((l) => l.attached?.some((a) => a.code === "60565"))
              .flatMap((l) =>
                survivors(s)
                  .filter((p) => p.location === l.code)
                  .map((p) =>
                    eff("shelterChoice", { actor: p.code, target: l.code }),
                  ),
              );
        if (sheltered.length) {
          front(s, ...sheltered, {
            ...e,
            data: { ...e.data, sheltered: true },
          });
          break;
        }
        // Mirror Form: "When the round ends, shuffle that asset into your deck
        // if it is still in play."
        for (const p of survivors(s))
          for (const a of p.assets.filter((x) => x.mirrored)) {
            p.assets = p.assets.filter((x) => x.id !== a.id);
            p.deck.push({ id: a.id, code: a.code });
            shuffle(s, p.deck);
            log(
              s,
              `Mirror Form: ${card(a.code).name} is shuffled into ${card(p.code).name}’s deck.`,
            );
          }
        // Restrained: "Forced - When the round ends, if attached enemy is not
        // a Humanoid: Discard Restrained."
        for (const p of survivors(s))
          for (const a of [...p.assets]) {
            const held = a.code === "60165" && activeEnemy(s, a.attachedTo);
            if (held && !hasTrait(held.code, "Humanoid")) {
              p.assets = p.assets.filter((x) => x.id !== a.id);
              p.discard.push({ id: a.id, code: a.code });
              log(
                s,
                `The round ends: ${card(held.code).name} is not a Humanoid and breaks free. Restrained is discarded.`,
              );
            }
          }
        focus(s, s.leadInvestigator);
        const rule = SCENARIO.actClueCost[s.act];
        const at = rule?.at;
        const cost = (rule?.perInvestigator || 0) * partySize(s);
        if (rule && groupClues(s, at) >= cost)
          choice(
            s,
            "Advance the act?",
            `Spend ${cost} clues as a group${at ? " at Orne Library" : ""} to continue the story.`,
            [
              option("advance", "Spend clues & advance", [
                eff("payGroup", { amount: cost, source: at }),
                eff("advanceAct"),
                eff("newRound", { actor: "scenario" }),
              ]),
              option("wait", "Wait until next round", [
                eff("newRound", { actor: "scenario" }),
              ]),
            ],
          );
        else front(s, eff("newRound", { actor: "scenario" }));
        break;
      }
      case "payGroup":
        spendGroupClues(s, e.amount!, e.source);
        break;
      case "contributeClue": {
        const p = party(s).find((p) => p.code === e.target)!;
        if (p.clues > 0) {
          p.clues--;
          front(
            s,
            eff("payGroup", { amount: e.amount! - 1, source: e.source }),
          );
        }
        break;
      }
      case "advanceAct":
        advanceAct(s);
        break;
      case "newRound":
        s.round++;
        s.flags = Object.fromEntries(
          Object.entries(s.flags).filter(([k]) => k.startsWith("game_")),
        );
        for (const p of survivors(s)) {
          p.flags = Object.fromEntries(
            Object.entries(p.flags).filter(([k]) => k.startsWith("game_")),
          );
          p.actions = 3;
          p.actionsTaken = 0;
          p.turnEnded = false;
          p.turnStarted = false;
        }
        // Pay Your Dues: aloof "until the end of the round". An enemy that
        // stops being aloof beside an investigator engages at once.
        const wasAloof = s.enemies.some((en) => en.aloof);
        for (const en of s.enemies) delete en.aloof;
        if (wasAloof) front(s, eff("engagement"));
        s.locations.forEach((l) => (l.reduction = 0));
        s.phase = "mythos";
        focus(s, s.leadInvestigator);
        log(s, `Round ${s.round}. The mythos stirs.`, "story");
        front(
          s,
          eff("doom", { amount: 1, actor: s.leadInvestigator }),
          ...survivors(s).map((p) => eff("encounter", { actor: p.code })),
          eff("playerWindow", {
            actor: "scenario",
            title: "After mythos encounters",
          }),
          eff("investigation", { actor: "scenario" }),
        );
        break;
      case "investigation":
        s.phase = "investigation";
        focus(s, s.leadInvestigator);
        s.turnInvestigator = s.player.code;
        log(
          s,
          "Investigation phase. Choose which investigator takes the first turn.",
          "story",
        );
        front(
          s,
          eff("playerWindow", {
            actor: "scenario",
            title: "Before choosing the first investigator",
          }),
        );
        break;
      case "perform":
        perform(s, e);
        break;
      case "equip":
        equip(s, e.id!, e.amount || 0);
        break;
      case "checkSlots":
        makeRoom(s, e.code!, e, false);
        break;
      case "search": {
        const top = s.player.deck.slice(0, 9);
        const dead = top.find((c) => c.code === C(6));
        if (dead) {
          s.player.deck = s.player.deck.filter((c) => c.id !== dead.id);
          s.player.hand.push(dead);
          shuffle(s, s.player.deck);
          log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
          break;
        }
        const found = top.filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            /Tool|Weapon/.test(card(c.code).traits || ""),
        );
        if (found.length)
          choice(
            s,
            "Right Tool for the Job",
            "Choose a Tool or Weapon from the top 9 cards. Your deck will be shuffled.",
            found.map((c) =>
              option(c.id, card(c.code).name, [
                eff("takeSearch", { id: c.id }),
              ]),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(s, "No eligible Tool or Weapon in the top 9 cards.");
        }
        break;
      }
      case "takeSearch": {
        const c = s.player.deck.find((c) => c.id === e.id);
        if (c) {
          s.player.deck = s.player.deck.filter((c) => c.id !== e.id);
          s.player.hand.push(c);
        }
        shuffle(s, s.player.deck);
        break;
      }
      case "intuitionHeal": {
        const damage = s.player.damage > 0 && canHealDamage(s.player);
        if (damage || s.player.horror)
          choice(
            s,
            "Detective's Intuition",
            "Gain 2 resources and choose a kind of healing.",
            [
              ...(damage
                ? [
                    option("damage", "Heal 1 damage", [
                      eff("heal", { damage: 1 }),
                    ]),
                  ]
                : []),
              ...(s.player.horror
                ? [
                    option("horror", "Heal 1 horror", [
                      eff("heal", { horror: 1 }),
                    ]),
                  ]
                : []),
            ],
          );
        break;
      }
      case "victory":
        if (party(s).length > 1)
          choice(
            s,
            "Choose Armitage’s bearer",
            "Choose any investigator to add Dr. Henry Armitage to their campaign deck. This can differ from who controlled him during the scenario.",
            party(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("armitageBearer", { target: p.code }),
                eff("victoryChoice"),
              ]),
            ),
          );
        else
          front(
            s,
            eff("armitageBearer", { target: s.player.code }),
            eff("victoryChoice"),
          );
        break;
      case "armitageBearer":
        s.campaign.armitageBearer = e.target;
        log(
          s,
          `${card(e.target!).name} will be the bearer of Dr. Henry Armitage.`,
          "story",
        );
        break;
      case "victoryChoice":
        choice(
          s,
          "The masked pursuer falls",
          "Dr. Armitage needs your help. Will you stay to fight the flames, or leave with him?",
          [
            option(
              "save",
              "Stay and save the university",
              [eff("finish", { source: "saved" })],
              "+1 additional XP · 1 physical trauma",
            ),
            option(
              "leave",
              "Leave with Dr. Armitage",
              [eff("finish", { source: "pursuer" })],
              "The university burns · 1 mental trauma",
            ),
          ],
        );
        break;
      // ——— André Patel's deck ———
      case "andre":
        if (s.player.code === "60351" && !s.player.flags.andre)
          choice(
            s,
            "André Patel",
            "You succeeded by 2 or more during your turn. You may take an additional action this turn (once per round).",
            [
              option("action", "Take an additional action", [
                eff("flag", { source: "andre" }),
                eff("extraAction"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "extraAction":
        s.player.actions++;
        log(
          s,
          `${card(s.player.code).name} may take an additional action.`,
          "good",
        );
        break;
      case "ringOffer": {
        const ring = asset(s, e.id);
        if (ring && !ring.exhausted && ring.uses > 0)
          choice(
            s,
            "Extravagant Ring",
            "You would succeed. Spend 1 renown and exhaust Extravagant Ring to get +2 skill value for this test.",
            [
              option("boost", "Spend 1 renown · +2 skill value", [
                eff("ringBoost", { id: ring.id }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "marie": {
        // Marie Lambeau: "Draw 2 cards and discard 1 of them."
        e.code = "60451";
        if (s.player.code !== "60451" || s.player.flags[`marie_${s.phase}`])
          break;
        choice(
          s,
          "Marie Lambeau",
          "Damage was placed on Marie Lambeau. Draw 2 cards and discard 1 of them? (Limit once per phase.)",
          [
            option("draw", "Draw 2 cards, discard 1", [eff("marieDraw")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "marieDraw": {
        e.code = "60451";
        if (s.player.flags[`marie_${s.phase}`]) break;
        s.player.flags[`marie_${s.phase}`] = true;
        front(
          s,
          eff("drawOne", { amount: 2 }),
          eff("marieDiscard", {
            data: { before: s.player.hand.map((c) => c.id) },
          }),
        );
        break;
      }
      case "marieDiscard": {
        e.code = "60451";
        const before = (e.data?.before as string[]) || [];
        const drawn = s.player.hand.filter(
          (c) => !before.includes(c.id) && !card(c.code).subtype_code,
        );
        if (drawn.length === 1) removeHand(s, drawn[0].id);
        else if (drawn.length > 1)
          choice(
            s,
            "Marie Lambeau",
            "Discard 1 of the 2 cards you drew.",
            drawn.map((c) =>
              option(c.id, `Discard ${card(c.code).name}`, [
                eff("discard", { id: c.id }),
              ]),
            ),
          );
        break;
      }
      case "dollOffer": {
        const doll = asset(s, e.id);
        const t = s.queue.find((q) => q.kind === "resumeTest")?.data?.test as
          Test | undefined;
        if (doll && !doll.exhausted && t)
          choice(
            s,
            "Sacrificial Doll",
            `Revealed ${t.tokens.map((x) => x.replaceAll("_", " ")).join(", ")}: the test would ${t.success ? "succeed" : "fail"}. Take 1 damage and exhaust Sacrificial Doll to cancel that token and reveal tokens until a symbol token is revealed?`,
            [
              option("use", "Take 1 damage · cancel and reveal again", [
                eff("dollUse", { id: doll.id }),
              ]),
              option("skip", "Keep this token", []),
            ],
          );
        break;
      }
      case "dollUse": {
        // "Cancel that token and reveal tokens from the chaos bag until a
        // symbol token is revealed. Resolve that token and ignore the rest."
        e.code = "60458";
        const doll = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!doll || !suspended) break;
        const t = suspended.data!.test as Test;
        doll.exhausted = true;
        const pool = [...s.bag];
        for (const token of t.tokens) {
          const i = pool.indexOf(token);
          if (i >= 0) pool.splice(i, 1);
        }
        const canceled = t.tokens;
        const ignored: string[] = [];
        let symbol: string | undefined;
        while (pool.length && !symbol) {
          const [token] = pool.splice(Math.floor(random(s) * pool.length), 1);
          if (CHAOS_SYMBOLS.has(token)) symbol = token;
          else ignored.push(token);
        }
        t.tokens = [];
        t.dolled = true;
        t.modifier = symbol ? drawChain(s, t, pool, symbol) : 0;
        log(
          s,
          `Sacrificial Doll cancels ${canceled.join(", ").replaceAll("_", " ")}${ignored.length ? `; ignored ${ignored.join(", ")}` : ""}; ${symbol ? `resolves ${t.tokens.join(", ").replaceAll("_", " ")}` : "no symbol token remains"}.`,
        );
        front(s, eff("damage", { damage: 1, source: "60458" }));
        break;
      }
      case "meldTablet": {
        // Shadowmeld: "remove 1 charge from Shadowmeld (if you cannot, lose 1
        // action and discard this card)."
        e.code = asset(s, e.id)?.code || "60461";
        const a = asset(s, e.id);
        if (!a) break;
        if (a.uses > 0) {
          a.uses--;
          log(s, "Shadowmeld loses 1 charge.", "bad");
        } else {
          s.player.actions = Math.max(0, s.player.actions - 1);
          log(
            s,
            "Shadowmeld has no charge: lose 1 action and discard it.",
            "bad",
          );
          discardAsset(s, a.id);
        }
        break;
      }
      case "meldMove": {
        // "If you succeed, you may spend 1 charge to move to a connecting
        // location."
        const a = asset(s, e.id);
        // Shadowmeld (5): "move to a location up to 2 connections away."
        const reach =
          a?.code === "60482"
            ? s.locations
                .filter(
                  (l) =>
                    l.active &&
                    l.code !== s.player.location &&
                    distance(s, s.player.location, l.code) <= 2,
                )
                .map((l) => l.code)
            : availableConnections(s);
        if (a && a.uses > 0 && reach.length)
          choice(
            s,
            "Shadowmeld",
            a.code === "60482"
              ? "Spend 1 charge to move to a location up to 2 connections away?"
              : "Spend 1 charge to move to a connecting location?",
            [
              ...reach.map((c) =>
                option(c, `Spend 1 charge · move to ${card(c).name}`, [
                  eff("supply", { id: a.id }),
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Keep the charge", []),
            ],
          );
        break;
      }
      case "grandmereTarget": {
        // Grand-Mère's Charm: "Replenish 1 charge on an asset at your location."
        e.code = "60452";
        const charged = chargedAssets(s);
        const fill = (id: string) => [eff("replenishCharge", { id })];
        if (charged.length === 1) front(s, ...fill(charged[0].id));
        else if (charged.length > 1)
          choice(
            s,
            "Grand-Mère’s Charm",
            "Replenish 1 charge on an asset at your location.",
            charged.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} of ${printedUses(a.code)}`,
                fill(a.id),
              ),
            ),
          );
        break;
      }
      case "replenishCharge": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((x) => x.id === e.id);
        if (a && a.uses < printedUses(a.code)) {
          a.uses++;
          log(s, `${card(a.code).name} gains 1 charge.`, "good");
        }
        break;
      }
      case "torrentSpend": {
        // Torrent of Power: "spend up to 3 charges from among assets you
        // control."
        e.code = "60469";
        const n = e.amount || 0;
        const charged = s.player.assets.filter(
          (a) => usesKind(a.code) === "charges" && a.uses > 0,
        );
        if (n <= 0 || !charged.length) break;
        const pay = (id: string) => [
          eff("supply", { id }),
          ...(n > 1 ? [eff("torrentSpend", { amount: n - 1 })] : []),
        ];
        if (charged.length === 1) front(s, ...pay(charged[0].id));
        else
          choice(
            s,
            "Torrent of Power",
            `Spend a charge (${n} left to spend).`,
            charged.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} charges`,
                pay(a.id),
              ),
            ),
          );
        break;
      }
      case "mirrorPut": {
        // Mirror Form: "put it into play under your control. When the round
        // ends, shuffle that asset into your deck if it is still in play."
        e.code = "60465";
        const c = handCard(s, e.id);
        if (!c) break;
        s.player.flags[`mirror_${c.id}`] = true;
        equip(s, c.id);
        break;
      }
      case "favorChoose": {
        e.code = "60463";
        const fits = favorAssets(s);
        if (!fits.length) {
          log(
            s,
            "Favor of Baalshandor: no Spell or Ritual asset can be played.",
          );
          break;
        }
        choice(
          s,
          "Favor of Baalshandor",
          "Play a Spell or Ritual asset from your hand, reducing its cost by 3.",
          fits.map((c) =>
            option(
              c.id,
              `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 3)} resources`,
              [eff("favorPlay", { id: c.id })],
            ),
          ),
        );
        break;
      }
      case "favorPlay": {
        e.code = "60463";
        const c = handCard(s, e.id);
        if (!c) break;
        const cost = Math.max(0, (card(c.code).cost || 0) - 3);
        if (s.player.resources < cost) break;
        spend(s, cost);
        equip(s, c.id);
        break;
      }
      case "infuse": {
        // Infuse Life: "Heal 3 damage from among investigators and/or Ally
        // assets at your location."
        e.code = "60464";
        const targets = damageTargets(s);
        const left = e.amount || 0;
        if (!targets.length || left <= 0) break;
        const heal = (id: string) => [
          eff("healDamage", { target: id, amount: 1 }),
          eff("infuse", { amount: left - 1 }),
        ];
        if (targets.length === 1) front(s, ...heal(targets[0].id));
        else
          choice(
            s,
            "Infuse Life",
            `Heal 1 damage (${left} left).`,
            targets.map((x) =>
              option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
            ),
          );
        break;
      }
      case "lifeHeal": {
        // Consume Life: "If this attack defeats an enemy, heal 1 damage from
        // an investigator or Ally asset at your location."
        e.code = "60462";
        if (activeEnemy(s, e.id)) break;
        const targets = damageTargets(s);
        const heal = (id: string) => [
          eff("healDamage", { target: id, amount: 1 }),
        ];
        if (targets.length === 1) front(s, ...heal(targets[0].id));
        else if (targets.length > 1)
          choice(
            s,
            "Consume Life",
            "Heal 1 damage from an investigator or Ally asset at your location.",
            targets.map((x) =>
              option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
            ),
          );
        break;
      }
      case "spiritualCharm": {
        // Spiritual Charm: "Move that enemy to your location, engage it, and
        // gain resources equal to its combined damage/horror values."
        e.code = "60466";
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const gain =
          (card(en.code).enemy_damage || 0) + (card(en.code).enemy_horror || 0);
        front(
          s,
          eff("perform", { title: "engage", target: en.id }),
          eff("gain", { amount: gain }),
        );
        break;
      }
      case "trapOffer": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || found.a.exhausted || !en) break;
        const { a, l } = found;
        const skills: Skill[] =
          a.code === "60566" ? ["combat", "agility"] : ["intellect", "agility"];
        const what =
          a.code === "60562"
            ? `evade ${card(en.code).name}`
            : a.code === "60566"
              ? `fight ${card(en.code).name}`
              : `investigate ${card(l.code).name}`;
        choice(
          s,
          card(a.code).name,
          `${card(en.code).name} entered ${card(l.code).name}. Exhaust ${card(a.code).name} to ${what} with +1 skill value?`,
          [
            ...skills.map((skill) =>
              option(skill, `Test ${skill} (${stats(s, skill)})`, [
                eff("trapUse", { id: a.id, target: en.id, skill }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "trapUse": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || !en) break;
        const { a, l } = found;
        e.code = a.code;
        a.exhausted = true;
        if (a.code === "60562")
          testStart(
            s,
            "evade",
            e.skill!,
            card(en.code).enemy_evade || 0,
            `Decoy Trap · evade ${card(en.code).name}`,
            en.id,
            a.id,
            1,
          );
        else if (a.code === "60566")
          testStart(
            s,
            "fight",
            e.skill!,
            card(en.code).enemy_fight || 0,
            `Lie in Wait · fight ${card(en.code).name}`,
            en.id,
            a.id,
            1,
          );
        else
          testStart(
            s,
            "investigate",
            e.skill!,
            (card(l.code).shroud || 0) - l.reduction,
            `Glassing · investigate ${card(l.code).name}`,
            l.code,
            a.id,
            1,
          );
        break;
      }
      case "decoyMove": {
        // Decoy Trap: "If this test succeeds, you may discard Decoy Trap to
        // move to this location."
        const found = attachmentAt(s, e.id);
        if (!found || found.l.code === s.player.location) break;
        choice(s, "Decoy Trap", "Discard Decoy Trap to move to its location?", [
          option("move", `Discard · move to ${card(found.l.code).name}`, [
            eff("discardAttachment", { id: found.a.id }),
            eff("move", { target: found.l.code }),
          ]),
          option("stay", "Keep Decoy Trap", []),
        ]);
        break;
      }
      case "waitDamage": {
        // Lie in Wait: "If you succeed, you may discard Lie in Wait for this
        // attack to deal +1 damage."
        const amount = e.amount || 1;
        const hit = (n: number) =>
          eff("fightResult", { id: e.target, source: e.id, amount: n });
        if (!attachmentAt(s, e.id)) front(s, hit(amount));
        else
          choice(s, "Lie in Wait", "Discard Lie in Wait to deal +1 damage?", [
            option("discard", `Discard · deal ${amount + 1} damage`, [
              eff("discardAttachment", { id: e.id }),
              hit(amount + 1),
            ]),
            option("keep", `Keep it · deal ${amount} damage`, [hit(amount)]),
          ]);
        break;
      }
      case "glassClue": {
        // Glassing: "If you succeed, you may discard Glassing to discover 1
        // additional clue at this location."
        const find = (n: number) =>
          eff("discover", { amount: n, target: e.target });
        if (!attachmentAt(s, e.id)) front(s, find(e.amount || 1));
        else
          choice(
            s,
            "Glassing",
            "Discard Glassing to discover 1 additional clue?",
            [
              option("discard", "Discard · discover 1 more clue", [
                eff("discardAttachment", { id: e.id }),
                find((e.amount || 1) + 1),
              ]),
              option("keep", "Keep Glassing", [find(e.amount || 1)]),
            ],
          );
        break;
      }
      case "discardAttachment":
        discardAttachment(s, e.id);
        break;
      case "shelterChoice": {
        // Hidden Shelter: "each investigator at this location may choose one
        // of the following: Draw 1 card, gain 1 resource, heal 1 damage, or
        // heal 1 horror."
        e.code = "60565";
        if (
          s.player.location !== e.target ||
          !s.locations
            .find((l) => l.code === e.target)
            ?.attached?.some((a) => a.code === "60565")
        )
          break;
        choice(
          s,
          "Hidden Shelter",
          `${card(s.player.code).name} may choose one.`,
          [
            option("draw", "Draw 1 card", [eff("draw")]),
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
            ...(s.player.damage > 0 && canHealDamage(s.player)
              ? [
                  option("damage", "Heal 1 damage", [
                    eff("heal", { damage: 1 }),
                  ]),
                ]
              : []),
            ...(s.player.horror > 0
              ? [
                  option("horror", "Heal 1 horror", [
                    eff("heal", { horror: 1 }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "elusive": {
        // Elusive: "it moves to a connecting location with no investigators
        // and exhausts."
        const en = activeEnemy(s, e.id);
        if (!en || en.exhausted) break;
        const away = availableConnections(s, en.location).filter(
          (c) => !survivors(s).some((p) => p.location === c),
        );
        const go = (to: string) => [
          eff("elusiveMove", { id: en.id, target: to, actor: "scenario" }),
        ];
        en.exhausted = true;
        if (away.length === 1) front(s, ...go(away[0]));
        else if (away.length > 1)
          choice(
            s,
            `${card(en.code).name} is elusive`,
            "Choose the connecting location with no investigators it moves to.",
            away.map((c) => option(c, card(c).name, go(c))),
          );
        else
          log(
            s,
            `${card(en.code).name} is elusive but has nowhere to go; it exhausts.`,
          );
        break;
      }
      case "elusiveMove": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        en.engaged = false;
        delete en.engagedWith;
        en.exhausted = true;
        en.location = e.target!;
        log(
          s,
          `${card(en.code).name} slips away to ${card(en.location).name} and exhausts.`,
        );
        enemyEntered(s, en.location, en.id);
        break;
      }
      case "drinkerHeal": {
        const en = activeEnemy(s, e.id);
        if (en && en.damage > 0) {
          en.damage--;
          log(s, "Blood Drinker heals 1 damage.", "bad");
        }
        break;
      }
      case "hound": {
        const dog = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!dog || dog.exhausted || !en || en.location === s.player.location)
          break;
        const step = pathTo(s, en.location)[0];
        if (!step) break;
        choice(
          s,
          "Hunting Dog",
          `${card(en.code).name} entered play at ${card(en.location).name}. Exhaust Hunting Dog to move once toward it?`,
          [
            option("move", `Exhaust · move to ${card(step).name}`, [
              eff("exhaust", { id: dog.id }),
              eff("move", { target: step }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "retest": {
        // Daniel Jameson: "After you fail an attack or evasion, exhaust Daniel
        // Jameson: Attempt that skill test again, with +1 skill value."
        // Old Compass: "If you fail, you may exhaust Old Compass to attempt
        // this skill test again."
        const a = asset(s, e.id);
        const t = e.data?.test as Test | undefined;
        if (!a || a.exhausted || !t || !retestLegal(s, t)) break;
        const extra = a.code === "60555" ? 1 : 0;
        choice(
          s,
          card(a.code).name,
          `You failed. Exhaust ${card(a.code).name} to attempt that skill test again${extra ? " with +1 skill value" : ""}?`,
          [
            option("again", "Exhaust · test again", [
              eff("exhaust", { id: a.id }),
              eff("retestStart", { amount: extra, data: { test: t } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "retestStart": {
        const t = e.data!.test as Test;
        if (!retestLegal(s, t)) break;
        const test = testStart(
          s,
          t.kind,
          t.skill,
          t.difficulty,
          t.title,
          t.target,
          t.source,
          (t.initial ?? 0) + (e.amount || 0),
        );
        test.initial = t.initial ?? 0;
        if (t.addedSkill) test.addedSkill = t.addedSkill;
        if (t.ignoreRetaliate) test.ignoreRetaliate = true;
        if (t.extraDamage) test.extraDamage = t.extraDamage;
        break;
      }
      case "rabbit": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Rabbit’s Foot",
            "You failed. Exhaust Rabbit’s Foot to draw 1 card?",
            [
              option("draw", "Exhaust · draw 1 card", [
                eff("exhaust", { id: a.id }),
                eff("draw"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "knifeGain": {
        // Pocketknife: "If this attack defeats an enemy, you may exhaust
        // Pocketknife to gain 1 resource."
        const a = asset(s, e.id);
        if (!a || a.exhausted || activeEnemy(s, e.target)) break;
        choice(s, "Pocketknife", "Exhaust Pocketknife to gain 1 resource?", [
          option("gain", "Exhaust · gain 1 resource", [
            eff("exhaust", { id: a.id }),
            eff("gain", { amount: 1 }),
          ]),
          option("skip", "Decline", []),
        ]);
        break;
      }
      case "returnFromDiscard": {
        // Miguel's elder sign (a Trick or Trap card) and Do-or-Die (a
        // Survivor asset or event).
        const fits = s.player.discard.filter((c) =>
          e.source === "60568"
            ? card(c.code).faction_code === "survivor" &&
              ["asset", "event"].includes(card(c.code).type_code)
            : e.source === "60101"
              ? card(c.code).type_code === "event"
              : e.source === "60419"
                ? hasTrait(c.code, "Spell")
                : hasTrait(c.code, "Trick") || hasTrait(c.code, "Trap"),
        );
        if (!fits.length) break;
        choice(
          s,
          e.source === "60568"
            ? "Do-or-Die"
            : e.source === "60101"
              ? "Nathaniel’s elder sign"
              : e.source === "60419"
                ? "Prescient"
                : "Miguel’s elder sign",
          e.source === "60568"
            ? "Choose a Survivor asset or event in your discard pile and add it to your hand."
            : e.source === "60101"
              ? "Return an event from your discard pile to your hand."
              : "You may add a Trick or Trap card in your discard pile to your hand.",
          [
            ...[...new Map(fits.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [eff("recover", { id: c.id })]),
            ),
            ...(["60551", "60419"].includes(e.source || "")
              ? [option("skip", "Decline", [])]
              : []),
          ],
        );
        break;
      }
      case "brink":
        // On the Brink: "If this test fails, return each other card committed
        // to this test to its owner's hand."
        leaveLimbo(s, (e.data?.ids as string[]) || [], false);
        log(
          s,
          "On the Brink returns the other committed cards to their owners’ hands.",
        );
        break;
      case "stalkSearch": {
        // Stalk Prey: "Search the top 9 cards of the encounter deck for an
        // enemy, draw it, and shuffle the encounter deck."
        e.code = "60567";
        const enemies = [
          ...new Set(
            s.encounterDeck
              .slice(0, 9)
              .filter((c) => card(c).type_code === "enemy"),
          ),
        ];
        const after = [eff("draw"), eff("discover", { amount: 1 })];
        if (!enemies.length) {
          shuffle(s, s.encounterDeck);
          log(
            s,
            "Stalk Prey finds no enemy in the top 9 cards. Shuffle the encounter deck.",
          );
          front(s, ...after);
        } else
          choice(
            s,
            "Stalk Prey",
            "Choose an enemy among the top 9 cards of the encounter deck to draw.",
            enemies.map((c) =>
              option(c, card(c).name, [eff("stalkDraw", { code: c })]),
            ),
          );
        break;
      }
      case "stalkDraw": {
        const i = s.encounterDeck.slice(0, 9).indexOf(e.code!);
        if (i < 0) break;
        s.encounterDeck.splice(i, 1);
        shuffle(s, s.encounterDeck);
        s.encounterDeck.unshift(e.code!);
        const before = s.enemies.map((x) => x.id);
        front(
          s,
          eff("encounter"),
          eff("draw"),
          eff("discover", { amount: 1 }),
          eff("stalkMove", { code: "60567", data: { before } }),
        );
        break;
      }
      case "stalkMove": {
        // "If that enemy is not at your location, you may move once toward
        // its location."
        const before = (e.data?.before as string[]) || [];
        const en = s.enemies.find((x) => !before.includes(x.id));
        if (!en || en.location === s.player.location) break;
        const step = pathTo(s, en.location)[0];
        if (step)
          choice(s, "Stalk Prey", `Move once toward ${card(en.code).name}?`, [
            option("move", `Move to ${card(step).name}`, [
              eff("move", { target: step }),
            ]),
            option("stay", "Stay here", []),
          ]);
        break;
      }
      case "lonerMove": {
        const dest = emptyConnections(s);
        choice(
          s,
          "Loner",
          "Move to an empty connecting location.",
          dest.map((c) =>
            option(c, card(c).name, [eff("move", { target: c })]),
          ),
        );
        break;
      }
      case "dodgeOffer": {
        const en = activeEnemy(s, e.target);
        const dodgers = ((e.data?.dodgers as string[]) || [])
          .map((code) => party(s).find((p) => p.code === code))
          .filter(
            (p): p is Investigator =>
              !!p &&
              ((p.resources >= 1 && p.hand.some((c) => c.code === "60113")) ||
                (p.resources >= 3 && p.hand.some((c) => c.code === "60414")) ||
                canPayWindow(s, p, "60472", 1) ||
                canPayWindow(s, p, "60473", 2) ||
                canPayWindow(s, p, "60414", 3)),
          );
        if (!en || !dodgers.length) break;
        const victim = String(e.data?.victim || "");
        const elite = !!card(en.code).traits?.includes("Elite");
        choice(
          s,
          "Dodge",
          `${card(en.code).name} attacks. Play Dodge (1 resource) to cancel that attack?`,
          [
            // Hypnotic Gaze: "Cancel that attack. Then, reveal a random token."
            ...dodgers
              .filter((p) => canPayWindow(s, p, "60414", 3))
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60414")!;
                return option(
                  `gaze:${p.code}`,
                  `${card(p.code).name} plays Hypnotic Gaze`,
                  [
                    eff("payEvent", {
                      actor: p.code,
                      id: c.id,
                      amount: 3,
                    }),
                    eff("cancelAttack", {
                      actor: "scenario",
                      id: en.id,
                      source: e.source,
                    }),
                    eff("gazeToken", { actor: p.code, id: en.id }),
                    ...daggerOffer(s, c.id, p),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                  ],
                );
              }),
            ...dodgers
              .filter(
                (p) =>
                  p.resources >= 1 && p.hand.some((x) => x.code === "60113"),
              )
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60113")!;
                return option(p.code, `${card(p.code).name} plays Dodge`, [
                  eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                  eff("cancelAttack", {
                    actor: "scenario",
                    id: en.id,
                    source: e.source,
                  }),
                  eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
                ]);
              }),
            // Blood Ward: "Cancel that attack and heal 2 damage from the
            // targeted investigator."
            ...dodgers
              .filter((p) => !elite && canPayWindow(s, p, "60472", 1))
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60472")!;
                return option(
                  `ward:${p.code}`,
                  `${card(p.code).name} plays Blood Ward`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                    eff("cancelAttack", {
                      actor: "scenario",
                      id: en.id,
                      source: e.source,
                    }),
                    eff("healDamage", {
                      actor: p.code,
                      target: victim,
                      amount: 2,
                    }),
                    ...daggerOffer(s, c.id, p),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                  ],
                );
              }),
            // Retribution: "You take all damage and horror from this attack.
            // For each point of damage/horror taken, deal 1 damage to an
            // enemy at your location."
            ...dodgers
              .filter((p) => canPayWindow(s, p, "60473", 2))
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60473")!;
                const dmg = card(en.code).enemy_damage || 0;
                const hor = card(en.code).enemy_horror || 0;
                return option(
                  `retribution:${p.code}`,
                  `${card(p.code).name} plays Retribution`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 2 }),
                    // The attack still happens; Marie takes its damage and
                    // horror instead of the attacked investigator.
                    eff("redirectAttack", {
                      actor: "scenario",
                      id: en.id,
                      target: p.code,
                      amount: dmg + hor,
                    }),
                    ...daggerOffer(s, c.id, p),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                  ],
                );
              }),
            option("skip", "Let the attack happen", []),
          ],
        );
        break;
      }
      case "cancelAttack": {
        const i = s.queue.findIndex(
          (q) => q.kind === "attack" && q.id === e.id,
        );
        if (i < 0) break;
        const [canceled] = s.queue.splice(i, 1);
        log(s, "Dodge cancels the attack.", "good");
        // Counterpunch: "Play after an enemy attacks you, even if that attack
        // was canceled."
        if (canceled.actor && canceled.actor !== "scenario")
          front(
            s,
            eff("orderEffects", {
              actor: "scenario",
              title: "Choose attack reaction order",
              data: {
                groups: [
                  group("Counterpunch", [
                    eff("counterpunch", {
                      actor: canceled.actor,
                      target: e.id,
                    }),
                  ]),
                ],
              },
            }),
          );
        // An enemy attacking during the enemy phase still exhausts.
        if (e.source === "enemy")
          front(s, eff("exhaustEnemy", { id: e.id, actor: "scenario" }));
        break;
      }
      case "counterpunch": {
        const c = s.player.hand.find((x) => x.code === "60112");
        const en = activeEnemy(s, e.target);
        if (!c || !en) break;
        choice(
          s,
          "Counterpunch",
          `Play Counterpunch to attack ${card(en.code).name}?`,
          [
            option("play", "Play Counterpunch · fight", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("eventFight", {
                target: en.id,
                source: "60112",
                skill: "combat",
              }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same attack.
              eff("counterpunch", { target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "fleshWard": {
        const ward = asset(s, e.id);
        const pending = s.queue.find(
          (q) => q.kind === "damage" && q.source === e.source,
        );
        if (!ward || ward.exhausted || ward.uses <= 0 || !pending) break;
        choice(
          s,
          "Flesh Ward",
          "Exhaust Flesh Ward and spend 1 charge to cancel 1 damage or horror from this attack?",
          [
            ...((pending.damage || 0) > 0
              ? [
                  option("damage", "Cancel 1 damage", [
                    eff("fleshCancel", {
                      id: ward.id,
                      source: e.source,
                      title: "damage",
                    }),
                  ]),
                ]
              : []),
            ...((pending.horror || 0) > 0
              ? [
                  option("horror", "Cancel 1 horror", [
                    eff("fleshCancel", {
                      id: ward.id,
                      source: e.source,
                      title: "horror",
                    }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "fleshCancel": {
        const ward = asset(s, e.id);
        const pending = s.queue.find(
          (q) => q.kind === "damage" && q.source === e.source,
        );
        if (!ward || !pending) break;
        ward.exhausted = true;
        ward.uses--;
        if (e.title === "damage")
          pending.damage = Math.max(0, (pending.damage || 0) - 1);
        else pending.horror = Math.max(0, (pending.horror || 0) - 1);
        log(s, `Flesh Ward cancels 1 ${e.title}.`, "good");
        break;
      }
      case "defeatReward": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        if (a.code === "60105")
          choice(
            s,
            "Boxing Gloves",
            "Exhaust Boxing Gloves to search the top 6 cards of your deck for a Spirit event?",
            [
              option("search", "Exhaust · search for a Spirit event", [
                eff("exhaust", { id: a.id }),
                eff("searchFind", {
                  code: "60105",
                  data: { trait: "Spirit", type: "event" },
                }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        else
          choice(
            s,
            "Grete Wagner",
            "Exhaust Grete Wagner and deal 1 damage to her to discover 1 clue at your location?",
            [
              option("clue", "Exhaust · 1 damage to Grete · discover 1 clue", [
                eff("exhaust", { id: a.id }),
                eff("discover", { amount: 1 }),
                eff("applyDamage", {
                  source: "60107",
                  data: { allocations: { [a.id]: { damage: 1, horror: 0 } } },
                }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "glory": {
        const c = s.player.hand.find((x) => x.code === "60115");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Glory",
          "You defeated an enemy. Play Glory (1 resource) to draw 2 cards?",
          [
            option("play", "Play Glory · draw 2", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("drawOne", { amount: 2 }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same defeat.
              eff("glory"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "relentless": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Relentless",
          `Exhaust Relentless to place the ${e.amount} excess damage on it?`,
          [
            option("keep", `Exhaust · place ${e.amount} damage`, [
              eff("relentlessKeep", { id: a.id, amount: e.amount }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "relentlessKeep": {
        const a = asset(s, e.id);
        if (!a) break;
        a.exhausted = true;
        a.damage += e.amount || 0;
        log(s, `Relentless holds ${a.damage} damage.`);
        break;
      }
      case "safeguard": {
        const a = asset(s, e.id);
        if (!a || a.exhausted || s.player.location === e.target) break;
        choice(
          s,
          "Safeguard",
          `Exhaust Safeguard to follow to ${card(e.target!).name}?`,
          [
            option("move", `Exhaust · move to ${card(e.target!).name}`, [
              eff("exhaust", { id: a.id }),
              eff("move", { target: e.target }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "randall": {
        // Randall Cho: "Heal 3 damage or search your deck and discard pile
        // for a Weapon asset, play it (paying its cost), and shuffle your
        // deck."
        e.code = "60102";
        const weapons = [...s.player.deck, ...s.player.discard].filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            hasTrait(c.code, "Weapon") &&
            assetPlayable(s, c),
        );
        choice(
          s,
          "Randall Cho",
          "Heal 3 damage, or search your deck and discard pile for a Weapon asset and play it.",
          [
            ...(s.player.damage > 0 && canHealDamage(s.player)
              ? [option("heal", "Heal 3 damage", [eff("heal", { damage: 3 })])]
              : []),
            ...[...new Map(weapons.map((c) => [c.code, c])).values()].map((c) =>
              option(
                c.id,
                `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                [eff("randallPlay", { id: c.id })],
              ),
            ),
            option("skip", "Do neither", [eff("randallShuffle")]),
          ],
        );
        break;
      }
      case "randallPlay": {
        const fromDeck = s.player.deck.find((c) => c.id === e.id);
        const fromDiscard = s.player.discard.find((c) => c.id === e.id);
        const c = fromDeck || fromDiscard;
        if (!c) break;
        s.player.deck = s.player.deck.filter((x) => x.id !== c.id);
        s.player.discard = s.player.discard.filter((x) => x.id !== c.id);
        shuffle(s, s.player.deck);
        s.player.hand.push(c);
        spend(s, card(c.code).cost || 0);
        equip(s, c.id);
        break;
      }
      case "randallShuffle":
        shuffle(s, s.player.deck);
        break;
      case "oneTwo": {
        // One-Two Punch: "If you succeed, you may fight that enemy again. You
        // get +2 [combat] and deal +1 damage for that attack."
        const en = activeEnemy(s, e.target);
        if (!en || en.location !== s.player.location) break;
        choice(
          s,
          "One-Two Punch",
          `Fight ${card(en.code).name} again with +2 combat and +1 damage?`,
          [
            option("again", "Fight again", [
              eff("eventFight", {
                target: en.id,
                source: "60117",
                skill: "combat",
                amount: 2,
                data: { extra: 1, second: true },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "harvey": {
        const who = survivors(s).find((p) => p.code === e.target);
        if (s.player.flags.harvey || !who) break;
        choice(
          s,
          "Harvey Walters",
          `${card(who.code).name} drew. Let them draw 1 more card? (Limit once per round.)`,
          [
            option("draw", "Draw 1 more card", [
              eff("flag", { source: "harvey" }),
              eff("drawOne", { actor: who.code, amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "vault": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        const here = survivors(s).filter(
          (p) => p.location === s.player.location,
        );
        choice(
          s,
          "Vault of Knowledge",
          "Exhaust Vault of Knowledge: an investigator at your location draws 1 card.",
          [
            ...here.map((p) =>
              option(p.code, `${card(p.code).name} draws 1 card`, [
                eff("exhaust", { id: a.id }),
                eff("drawOne", { actor: p.code, amount: 1 }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "whitton": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Whitton Greene",
          "Exhaust Whitton Greene to search the top 6 cards of your deck for a Tome or Relic asset?",
          [
            option("search", "Exhaust · search", [
              eff("exhaust", { id: a.id }),
              eff("searchFind", {
                code: "60213",
                data: { trait: "Tome|Relic", type: "asset", draw: true },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "disc": {
        const a = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!a || !en) break;
        choice(
          s,
          "Disc of Itzamna",
          `${card(en.code).name} spawns at your location. Discard Disc of Itzamna to evade it or deal it 2 damage?`,
          [
            option("evade", "Discard · evade it", [
              eff("discardAsset", { id: a.id }),
              eff("evadeEnemy", { id: en.id }),
            ]),
            option("damage", "Discard · deal it 2 damage", [
              eff("discardAsset", { id: a.id }),
              eff("enemyDamage", { id: en.id, amount: 2 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "obsessive": {
        e.code = "60204";
        const list = discardable(s);
        if (!list.length) break;
        const c = list[Math.floor(random(s) * list.length)];
        log(
          s,
          `Obsessive: ${card(s.player.code).name} discards ${card(c.code).name} at random.`,
          "bad",
        );
        removeHand(s, c.id);
        break;
      }
      case "crypticOffer": {
        const c = handCard(s, e.id);
        if (!c) break;
        choice(
          s,
          "Cryptic Writings",
          "You drew Cryptic Writings during your turn. Play it for free to gain 2 resources?",
          [
            option("play", "Play it · gain 2 resources", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("gain", { amount: 2 }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Keep it in hand", []),
          ],
        );
        break;
      }
      case "encyTarget": {
        // Encyclopedia: "Choose an investigator at your location. That
        // investigator gets +2 to a skill of your choice until the end of
        // the phase."
        const here = survivors(s).filter(
          (p) => p.location === s.player.location,
        );
        choice(
          s,
          "Encyclopedia",
          "Choose an investigator and a skill: +2 until the end of the phase.",
          here.flatMap((p) =>
            (["willpower", "intellect", "combat", "agility"] as Skill[]).map(
              (skill) =>
                option(
                  `${p.code}:${skill}`,
                  `${card(p.code).name} · +2 ${skill}`,
                  [eff("encyBoost", { target: p.code, title: skill })],
                ),
            ),
          ),
        );
        break;
      }
      case "encyBoost": {
        const p = party(s).find((x) => x.code === e.target);
        if (!p) break;
        const key = `ency_${e.title}_${s.phase}`;
        p.flags[key] = Number(p.flags[key] || 0) + 2;
        log(
          s,
          `Encyclopedia: ${card(p.code).name} gets +2 ${e.title} until the end of the phase.`,
          "good",
        );
        break;
      }
      case "campaignNote":
        if (e.title && !s.campaign.notes.includes(e.title))
          s.campaign.notes.push(e.title);
        break;
      case "tomeTranslate": {
        // Forbidden Tome: "if you have 10 or more cards in your hand and
        // there are no secrets on Forbidden Tome, you may discard it to
        // record in your Campaign Log that 'you have translated the tome.'"
        const a = asset(s, e.id);
        if (!a || a.uses > 0 || s.player.hand.length < 10) break;
        choice(
          s,
          "Forbidden Tome",
          "Discard Forbidden Tome to record that you have translated the tome?",
          [
            option("record", "Discard · translate the tome", [
              eff("discardAsset", { id: a.id }),
              eff("flag", { source: "game_translatedTome" }),
              eff("campaignNote", { title: "You have translated the tome." }),
            ]),
            option("skip", "Keep it", []),
          ],
        );
        break;
      }
      case "cigarette": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Lucky Cigarette Case",
          "You succeeded by 2 or more. Exhaust Lucky Cigarette Case to draw 1 card?",
          [
            option("draw", "Exhaust · draw 1 card", [
              eff("exhaust", { id: a.id }),
              eff("draw"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "mauserChoice": {
        const a = asset(s, e.id);
        if (!a) break;
        choice(
          s,
          "Mauser C96",
          "You succeeded by 2 or more: ready Mauser C96 or gain 1 resource.",
          [
            option("ready", "Ready Mauser C96", [
              eff("readyAsset", { id: a.id }),
            ]),
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
          ],
        );
        break;
      }
      case "readyAsset": {
        const a = asset(s, e.id);
        if (a) a.exhausted = false;
        break;
      }
      case "nimble": {
        const left = e.amount || 0;
        if (left <= 0 || !availableConnections(s).length) break;
        choice(
          s,
          "Nimble",
          `You may move to a connecting location (${left} left).`,
          [
            ...availableConnections(s).map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("nimble", { amount: left - 1 }),
              ]),
            ),
            option("stay", "Stay here", []),
          ],
        );
        break;
      }
      case "returnCommitted":
        leaveLimbo(s, (e.data?.ids as string[]) || [], false);
        break;
      case "winifredSign": {
        const ids = ((e.data?.ids as string[]) || []).filter((id) =>
          s.limbo?.some((c) => c.id === id),
        );
        const left = e.amount || 0;
        if (left <= 0 || !ids.length) break;
        choice(
          s,
          "Winifred’s elder sign",
          `Return a committed card to your hand (${left} left).`,
          [
            ...ids.map((id) =>
              option(id, card(s.limbo!.find((c) => c.id === id)!.code).name, [
                eff("returnCommitted", { data: { ids: [id] } }),
                eff("winifredSign", {
                  amount: left - 1,
                  data: { ids: ids.filter((x) => x !== id) },
                }),
              ]),
            ),
            option("skip", "Stop", []),
          ],
        );
        break;
      }
      case "daringOffer": {
        const c = s.player.hand.find((x) => x.code === "60313");
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!c || !suspended) break;
        choice(
          s,
          "Daring Maneuver",
          "You would succeed. Play Daring Maneuver for +2 skill value?",
          [
            option("play", "Play Daring Maneuver · +2", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("daringBoost"),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may be played on the same test.
              eff("daringOffer"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "daringBoost": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        (suspended.data!.test as Test).bonus += 2;
        log(s, "Daring Maneuver: +2 skill value for this test.");
        break;
      }
      case "reckless": {
        e.code = "60304";
        const c = s.player.hand.find((x) => x.code === "60304");
        if (!c) break;
        log(
          s,
          `Reckless is revealed: ${card(s.player.code).name} loses 2 resources.`,
          "bad",
        );
        front(s, eff("gain", { amount: -2 }));
        break;
      }
      case "jacOffer": {
        const who = party(s).find((p) => p.code === e.target);
        choice(
          s,
          "Jacqueline Fine",
          `${card(e.target!).name} would reveal a chaos token. Reveal 2 additional tokens and cancel 2 of them (or 1 auto-fail)?`,
          [
            option("use", "Reveal 3, cancel 2", [
              eff("jacDraw", { target: who?.code }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "jacDraw": {
        // "Reveal 2 additional tokens. Of the revealed tokens, choose and
        // cancel 2 non-[auto_fail] tokens, or 1 [auto_fail] token. (Limit
        // once per round.)" Arbiter of Fates: "This use of her ability does
        // not count towards its limit."
        e.code = "60401";
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        if (s.player.flags.jacqueline) {
          const arbiter = s.player.assets.find(
            (a) => a.code === "60402" && !a.exhausted,
          );
          if (!arbiter) break;
          arbiter.exhausted = true;
          log(
            s,
            "Arbiter of Fates: this use does not count towards Jacqueline's limit.",
          );
        } else s.player.flags.jacqueline = true;
        const drawn = drawTokens(s, 3);
        t.drawn = drawn;
        const holder = party(s).find((p) => p.code === e.target);
        const can = (x: string) => !cannotCancel(s.player, x);
        const opts: ReturnType<typeof option>[] = [];
        drawn.forEach((keep, i) => {
          const others = drawn.filter((_, j) => j !== i);
          if (others.every((x) => x !== "auto_fail" && can(x)))
            opts.push(
              option(
                `keep:${i}`,
                `Keep ${keep.replaceAll("_", " ")}, cancel ${others.join(" and ").replaceAll("_", " ")}`,
                [eff("jacKeep", { data: { kept: [keep], canceled: others } })],
              ),
            );
        });
        const fail = drawn.indexOf("auto_fail");
        if (fail >= 0 && can("auto_fail")) {
          const rest = drawn.filter((_, j) => j !== fail);
          opts.push(
            option(
              "fail",
              `Cancel the auto-fail, keep ${rest.join(" and ").replaceAll("_", " ")}`,
              [
                eff("jacKeep", {
                  data: { kept: rest, canceled: ["auto_fail"] },
                }),
              ],
            ),
          );
        }
        if (!opts.length)
          opts.push(
            option("all", "Nothing can be canceled: resolve all three", [
              eff("jacKeep", { data: { kept: drawn, canceled: [] } }),
            ]),
          );
        choice(
          s,
          "Jacqueline Fine",
          `Revealed ${drawn.join(", ").replaceAll("_", " ")} for ${card(holder?.code || s.player.code).name}.`,
          opts,
        );
        break;
      }
      case "jacKeep": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        t.kept = e.data!.kept as string[];
        const canceled = (e.data!.canceled as string[]) || [];
        // Jacqueline's elder sign: "If this effect is canceled or ignored,
        // draw 1 card."
        const performer = party(s).find((p) => p.code === suspended.actor);
        if (canceled.includes("elder_sign") && performer?.code === "60401")
          front(s, eff("drawOne", { actor: performer.code, amount: 1 }));
        // Whoever cancelled or ignored an auto-fail answers to Nihilism (the
        // performer's own case is counted when the test's tokens resolve).
        if (s.player.code !== performer?.code) nihilism(s, s.player, canceled);
        break;
      }
      case "prophecyOffer": {
        const c = s.player.hand.find((x) => x.code === "60417");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Dark Prophecy",
          "Play Dark Prophecy (1 resource): reveal 5 tokens and choose one to resolve?",
          [
            option("play", "Play Dark Prophecy", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("prophecyDraw"),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "prophecyDraw": {
        // Dark Prophecy: "Reveal 5 chaos tokens instead of 1. Choose one of
        // those tokens with a [skull], [cultist], [tablet], [elder_thing], or
        // [auto_fail] symbol to resolve, and ignore the rest."
        e.code = "60417";
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        const drawn = drawTokens(s, 5);
        t.drawn = drawn;
        t.jacAsked = true;
        const bad = drawn.filter((x) => BAD_SYMBOLS.has(x));
        const pickFrom = [...new Set(bad.length ? bad : drawn)];
        choice(
          s,
          "Dark Prophecy",
          `Revealed ${drawn.join(", ").replaceAll("_", " ")}. Choose the token to resolve.`,
          pickFrom.map((x) => {
            // Dark Future: symbol tokens cannot be ignored.
            // Dark Future: symbol tokens cannot be ignored (each copy counts).
            const rest = [...drawn];
            rest.splice(rest.indexOf(x), 1);
            const forced = rest.filter((y) => cannotCancel(s.player, y));
            const ignored = [...rest];
            for (const y of forced) ignored.splice(ignored.indexOf(y), 1);
            return option(x, `Resolve ${x.replaceAll("_", " ")}`, [
              eff("jacKeep", {
                data: { kept: [x, ...forced], canceled: ignored },
              }),
            ]);
          }),
        );
        break;
      }
      case "darkFuture": {
        // Dark Future: "Forced - At the end of your turn: Reveal 5 random
        // tokens from the chaos bag. If an [elder_sign] symbol is revealed,
        // discard Dark Future."
        e.code = "60403";
        const drawn = drawTokens(s, 5);
        log(
          s,
          `Dark Future reveals ${drawn.join(", ").replaceAll("_", " ")}.`,
          "bad",
        );
        nihilism(s, s.player, drawn);
        if (drawn.includes("elder_sign"))
          front(s, eff("removeThreat", { code: "60403" }));
        break;
      }
      case "pendulumName":
        choice(
          s,
          "Crystal Pendulum",
          "Name a number. If this test succeeds or fails by exactly that much, draw 1 card.",
          [0, 1, 2, 3, 4, 5].map((n) =>
            option(String(n), String(n), [
              eff("pendulumSet", { amount: n, target: e.target }),
            ]),
          ),
        );
        break;
      case "pendulumSet": {
        // The test waits in its player window until the choice is made.
        const t = s.queue.find((q) => q.kind === "resumeWindow")?.data
          ?.window as PlayerWindow | undefined;
        if (t?.test)
          (t.test.pendulum ||= []).push({ owner: e.target!, n: e.amount || 0 });
        break;
      }
      case "astralToken": {
        // Astral Travel: "If you reveal a [skull], [cultist], [tablet],
        // [elder_thing], or [auto_fail] symbol, you must discard an Item or
        // Ally asset you control (if you cannot, take 1 damage)."
        const [token] = drawTokens(s, 1);
        nihilism(s, s.player, token ? [token] : []);
        log(s, `Astral Travel reveals ${token?.replaceAll("_", " ")}.`);
        if (!token || !BAD_SYMBOLS.has(token)) break;
        const lose = s.player.assets.filter(
          (a) => hasTrait(a.code, "Item") || hasTrait(a.code, "Ally"),
        );
        if (!lose.length)
          front(s, eff("damage", { damage: 1, source: "60413" }));
        else
          choice(
            s,
            "Astral Travel",
            "Discard an Item or Ally asset you control.",
            lose.map((a) =>
              option(a.id, card(a.code).name, [
                eff("discardAsset", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "gazeToken": {
        // Hypnotic Gaze: "If it has a [skull], [cultist], [tablet],
        // [elder_thing], or [auto_fail] symbol, deal the attacking enemy's
        // damage to itself."
        const en = activeEnemy(s, e.id);
        const [token] = drawTokens(s, 1);
        nihilism(s, s.player, token ? [token] : []);
        log(s, `Hypnotic Gaze reveals ${token?.replaceAll("_", " ")}.`);
        if (en && token && BAD_SYMBOLS.has(token) && !immune(en.code))
          front(
            s,
            eff("enemyDamage", {
              id: en.id,
              amount: card(en.code).enemy_damage || 0,
            }),
          );
        break;
      }
      case "fatesToken": {
        // Parallel Fates: reorder the top four unless the symbol forces a shuffle.
        const top = inspectEncounters(s, 4);
        const [token] = drawTokens(s, 1);
        log(
          s,
          `Parallel Fates looks at ${top.map((c) => card(c).name).join(", ")} and reveals ${token?.replaceAll("_", " ")}.`,
        );
        if (token && BAD_SYMBOLS.has(token)) {
          shuffle(s, s.encounterDeck);
          log(s, "Parallel Fates shuffles the encounter deck.");
        } else if (new Set(top).size > 1)
          front(
            s,
            eff("orderEncounters", {
              title: "Parallel Fates",
              data: { rest: top, placed: [] },
            }),
          );
        nihilism(s, s.player, token ? [token] : []);
        break;
      }
      case "raTokens": {
        // Voice of Ra: "Reveal 3 random tokens. For each [skull], [cultist],
        // [tablet], [elder_thing], or [auto_fail] symbol revealed, gain an
        // additional 2 resources."
        const drawn = drawTokens(s, 3);
        const bad = drawn.filter((x) => BAD_SYMBOLS.has(x)).length;
        nihilism(s, s.player, drawn);
        log(s, `Voice of Ra reveals ${drawn.join(", ").replaceAll("_", " ")}.`);
        if (bad) front(s, eff("gain", { amount: 2 * bad }));
        break;
      }
      case "stellaSign": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        choice(
          s,
          "Stella’s elder sign",
          "Keep +1, or fail this test automatically to heal 1 damage and 1 horror?",
          [
            option("keep", "Keep +1", []),
            option("fail", "Fail automatically · heal 1 damage and 1 horror", [
              eff("stellaFail"),
            ]),
          ],
        );
        break;
      }
      case "stellaFail": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (suspended) {
          const t = suspended.data!.test as Test;
          t.autoFail = true;
          t.stellaSign = true;
        }
        break;
      }
      case "stella":
        if (s.player.flags.stella) break;
        choice(
          s,
          "Stella Clark",
          "You failed. Take an additional action during your turn this round?",
          [
            option("yes", "Take an additional action", [eff("stellaAction")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "stellaAction":
        s.player.flags.stella = true;
        if (ownTurn(s)) s.player.actions++;
        else s.player.flags.stellaLater = true;
        log(
          s,
          "Stella Clark may take an additional action this round.",
          "good",
        );
        break;
      case "granny": {
        const a = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!a || a.exhausted || !suspended) break;
        choice(
          s,
          "Granny Orne",
          "The test would fail. Exhaust Granny Orne to make it fail by 1 less or 1 more?",
          [
            option("less", "Fail by 1 less", [
              eff("grannyShift", { id: a.id, amount: 1 }),
            ]),
            option("more", "Fail by 1 more", [
              eff("grannyShift", { id: a.id, amount: -1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "grannyShift": {
        const a = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!a || !suspended) break;
        a.exhausted = true;
        const t = suspended.data!.test as Test;
        // The test still fails; only the amount changes.
        t.marginShift = (t.marginShift || 0) + (e.amount || 0);
        break;
      }
      case "grimm": {
        const a = asset(s, e.id);
        const who = survivors(s).find((p) => p.code === e.target);
        if (!a || a.exhausted || a.uses <= 0 || !who) break;
        choice(
          s,
          "Grimm's Fairy Tales",
          `Exhaust and spend 1 secret to heal 1 horror from ${card(who.code).name}?`,
          [
            option("heal", "Heal 1 horror", [
              eff("exhaust", { id: a.id }),
              eff("supply", { id: a.id }),
              eff("heal", { actor: who.code, horror: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "grit": {
        const c = s.player.hand.find((x) => x.code === "60515");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Grit Your Teeth",
          "Play Grit Your Teeth (1 resource) for +1 to each skill for the rest of the round?",
          [
            option("play", "Play Grit Your Teeth", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("gritAdd"),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same failure.
              eff("grit"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "dumbLuck": {
        const c = s.player.hand.find((x) => x.code === "60514");
        const en = activeEnemy(s, e.id);
        if (!c || !en || s.player.resources < 2) break;
        choice(
          s,
          "Dumb Luck",
          `Play Dumb Luck (2 resources) to put ${card(en.code).name} on top of the encounter deck?`,
          [
            option("play", "Play Dumb Luck", [
              eff("payEvent", { id: c.id, amount: 2 }),
              eff("toEncounterTop", { id: en.id }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "gritAdd":
        s.player.flags.grit = Number(s.player.flags.grit || 0) + 1;
        break;
      case "toEncounterTop": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        s.enemies = s.enemies.filter((x) => x.id !== en.id);
        s.encounterDeck.unshift(en.code);
        log(
          s,
          `${card(en.code).name} is placed on top of the encounter deck.`,
          "good",
        );
        break;
      }
      case "oops": {
        const c = s.player.hand.find((x) => x.code === "60518");
        const others = s.enemies.filter(
          (en) =>
            en.id !== e.id &&
            en.location === s.player.location &&
            !immune(en.code),
        );
        if (!c || !others.length || s.player.resources < 2) break;
        choice(
          s,
          "Oops!",
          `Play Oops! (2 resources) to deal ${e.amount} damage to a different enemy here?`,
          [
            ...others.map((en) =>
              option(en.id, `${card(en.code).name}`, [
                eff("payEvent", { id: c.id, amount: 2 }),
                eff("enemyDamage", { id: en.id, amount: e.amount || 1 }),
                eff("finishLimbo", { data: { ids: [c.id] } }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "liveLearn": {
        const c = s.player.hand.find((x) => x.code === "60516");
        const t = e.data?.test as Test | undefined;
        if (!c || !t || !retestLegal(s, t)) break;
        choice(
          s,
          "Live and Learn",
          "You failed. Play Live and Learn to attempt that test again with +2?",
          [
            option("play", "Play Live and Learn", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("retestStart", { amount: 2, data: { test: t } }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "testOfWill": {
        // A Test of Will: "Test [willpower] (3). If you succeed, cancel that
        // card's revelation effect."
        testStart(
          s,
          "treachery",
          "willpower",
          3,
          "A Test of Will",
          e.code,
          "60513",
        );
        break;
      }
      case "derringerAmmo": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          log(s, ".18 Derringer gets 1 ammo back.");
        }
        break;
      }
      case "reload": {
        // Stock Ammo Reload: "Place 5 ammo, divided as you choose, among
        // Firearm assets you control."
        e.code = "60175";
        const guns = s.player.assets.filter((a) => isFirearm(a.code));
        const left = e.amount || 0;
        if (!guns.length || left <= 0) break;
        if (guns.length === 1) {
          guns[0].uses += left;
          log(
            s,
            `Stock Ammo Reload: ${card(guns[0].code).name} gains ${left} ammo.`,
            "good",
          );
          break;
        }
        choice(
          s,
          "Stock Ammo Reload",
          `Place 1 ammo (${left} left).`,
          guns.map((g) =>
            option(g.id, `${card(g.code).name} · ${g.uses} ammo`, [
              eff("addAmmoTo", { id: g.id }),
              eff("reload", { amount: left - 1 }),
            ]),
          ),
        );
        break;
      }
      case "addAmmoTo": {
        const a = asset(s, e.id);
        if (a) a.uses++;
        break;
      }
      case "thompson": {
        const gun = asset(s, e.id);
        const targets = s.enemies.filter(
          (en) =>
            en.location === s.player.location && (!en.aloof || en.engaged),
        );
        if (!gun || gun.uses <= 0 || !targets.length) break;
        choice(
          s,
          "Thompson Submachine Gun",
          "Spend 1 ammo to fight again, +1 damage?",
          [
            ...targets.map((en) =>
              option(
                en.id,
                `Fire at ${card(en.code).name} · ${gun.uses} ammo`,
                [eff("thompsonShot", { id: gun.id, target: en.id })],
              ),
            ),
            option("skip", "Hold fire", []),
          ],
        );
        break;
      }
      case "thompsonShot": {
        const gun = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!gun || gun.uses <= 0 || !en) break;
        gun.uses--;
        const test = testStart(
          s,
          "fight",
          "combat",
          card(en.code).enemy_fight || 0,
          `Fight ${card(en.code).name} · again`,
          en.id,
          gun.id,
          0,
        );
        test.variant = "thompson2";
        break;
      }
      case "sherman": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Detective Sherman",
          "Exhaust Detective Sherman to discover 1 clue at your location?",
          [
            option("clue", "Exhaust · discover 1 clue", [
              eff("exhaust", { id: a.id }),
              eff("discover", { amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "ringBoost": {
        e.code = "60360";
        const ring = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!ring || !suspended) break;
        ring.uses--;
        ring.exhausted = true;
        (suspended.data!.test as Test).bonus += 2;
        log(s, "Extravagant Ring: +2 skill value for this test.");
        break;
      }
      case "unaware": {
        e.code = "60356";
        s.player.flags.unaware = true;
        resetEncounter(s);
        const top = s.encounterDeck[0];
        if (!top) break;
        front(
          s,
          eff("encounter"),
          ...(card(top).type_code === "enemy"
            ? [eff("removeThreat", { code: "60356" })]
            : []),
        );
        break;
      }
      case "marcus":
        e.code = asset(s, e.id)?.code || "60362";
        if (asset(s, e.id))
          front(
            s,
            eff("applyDamage", {
              source: e.code,
              data: { allocations: { [e.id!]: { damage: 0, horror: 1 } } },
            }),
          );
        break;
      case "caneEvade": {
        const cane = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (
          cane &&
          !cane.exhausted &&
          en &&
          !immune(en.code) &&
          !card(en.code).traits?.includes("Elite")
        )
          choice(
            s,
            "Polished Cane",
            `You succeeded by 2 or more. Exhaust Polished Cane to automatically evade ${card(en.code).name}?`,
            [
              option("evade", "Exhaust · evade", [
                eff("exhaust", { id: cane.id }),
                eff("evadeEnemy", { id: en.id }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "sweepMove":
        if ((e.amount || 0) > 0 && location(s).clues === 0)
          choice(
            s,
            "Clean Sweep",
            "You discovered the last clue at your location. You may move to a connecting location.",
            [
              ...availableConnections(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Stay here", []),
            ],
          );
        break;
      case "noses": {
        // Right Under Their Noses: "Discover 1 clue at your location (if you
        // succeeded by 2 or more, you may discover 1 clue at a connecting
        // location, instead)." The level 3 copy discovers it "as well".
        if (s.player.resources < 2) break;
        const c = s.player.hand.find((c) => c.code === "60368");
        const c3 = s.player.hand.find((c) => c.code === "60382");
        if (!c && !c3) break;
        const here = location(s).clues > 0;
        const nearby =
          (e.amount || 0) >= 2
            ? availableConnections(s).filter((l) => {
                const at = s.locations.find((x) => x.code === l)!;
                return at.revealed && at.clues > 0;
              })
            : [];
        const play = (id: string, targets: string[]) => [
          eff("payEvent", { id, amount: 2 }),
          ...targets.map((target) => eff("discover", { amount: 1, target })),
          eff("finishLimbo", { data: { ids: [id] } }),
          eff("noses", { amount: e.amount }),
        ];
        const options = [
          ...(c && here
            ? [
                option(
                  "here",
                  "Play · discover 1 clue here",
                  play(c.id, [s.player.location]),
                ),
              ]
            : []),
          ...(c
            ? nearby.map((l) =>
                option(
                  l,
                  `Play · discover 1 clue at ${card(l).name}`,
                  play(c.id, [l]),
                ),
              )
            : []),
          ...(c3 && here
            ? [
                option(
                  "x-here",
                  "Play (3) · discover 1 clue here",
                  play(c3.id, [s.player.location]),
                ),
              ]
            : []),
          ...(c3
            ? nearby.map((l) =>
                option(
                  `x-${l}`,
                  `Play (3) · discover 1 clue ${here ? "here and " : ""}at ${card(l).name}`,
                  play(c3.id, [s.player.location, l]),
                ),
              )
            : []),
        ];
        if (!options.length) break;
        choice(
          s,
          "Right Under Their Noses",
          "You evaded an enemy. Pay 2 resources to discover 1 clue at your location; if you succeeded by 2 or more, at a connecting location instead (level 0) or as well (level 3).",
          [...options, option("skip", "Decline", [])],
        );
        break;
      }
      case "dues": {
        e.code = "60365";
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const x = enemyHealth(s, en) - en.damage;
        spend(s, x);
        en.engaged = false;
        delete en.engagedWith;
        en.aloof = true;
        log(
          s,
          `Pay Your Dues: ${x} resource${x === 1 ? "" : "s"}. ${card(en.code).name} disengages and is aloof until the end of the round.`,
        );
        front(s, eff("discover", { amount: 1 }));
        break;
      }
      case "grapevineMove": {
        const en = activeEnemy(s, e.target);
        if (!en) break;
        front(
          s,
          ...pathTo(s, en.location).map((c) => eff("move", { target: c })),
          eff("engageEnemy", { id: en.id }),
        );
        break;
      }
      case "engageEnemy": {
        const en = activeEnemy(s, e.id);
        if (en && en.location === s.player.location) {
          en.engaged = true;
          en.engagedWith = s.player.code;
          log(s, `Engaged ${card(en.code).name}.`);
          front(s, eff("hunterInstinct"));
        }
        break;
      }
      // ——— Carolyn Fern's deck ———
      case "carolyn":
        if (s.player.code === "60251" && !s.player.flags.carolyn)
          choice(
            s,
            "Carolyn Fern",
            "After you heal horror from an investigator or Ally asset, you may discover 1 clue at your location (once per round).",
            [
              option("discover", "Discover 1 clue", [
                eff("flag", { source: "carolyn" }),
                eff("discover", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "carolynSign": {
        e.code = "60251";
        // "Heal 1 horror from an investigator at your location."
        const hurt = survivors(s).filter(
          (p) => p.location === s.player.location && p.horror > 0,
        );
        if (hurt.length === 1)
          front(s, eff("healTarget", { target: hurt[0].code, amount: 1 }));
        else if (hurt.length > 1)
          choice(
            s,
            "Carolyn’s elder sign",
            "Heal 1 horror from an investigator at your location.",
            hurt.map((p) =>
              option(p.code, `${card(p.code).name} · ${p.horror} horror`, [
                eff("healTarget", { target: p.code, amount: 1 }),
              ]),
            ),
          );
        break;
      }
      case "privatePractice": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Private Practice",
            "After you heal horror, exhaust Private Practice to gain 1 resource.",
            [
              option("gain", "Exhaust · gain 1 resource", [
                eff("exhaust", { id: a.id }),
                eff("gain", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "psychBoost": {
        const a = asset(s, e.id),
          who = party(s).find((p) => p.code === e.target);
        if (a && !a.exhausted && who && who.status === "active")
          choice(
            s,
            "Experimental Psychology",
            `Exhaust Experimental Psychology: ${card(who.code).name} gets +2 skill value to their next skill test this round.`,
            [
              option("boost", `Exhaust · +2 for ${card(who.code).name}`, [
                eff("exhaust", { id: a.id }),
                eff("psychFlag", { target: who.code }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "psychFlag": {
        const who = party(s).find((p) => p.code === e.target);
        if (who) who.flags.psych = Number(who.flags.psych || 0) + 2;
        break;
      }
      case "psychHeal":
        e.code = "60252";
        chooseHorrorTarget(
          s,
          "Experimental Psychology",
          "Heal 1 horror from an investigator or Ally asset at your location.",
          (target) => [eff("healTarget", { target, amount: 1 })],
        );
        break;
      case "webHorror": {
        e.code = "60253";
        const total = Number(s.player.flags.game_web || 0) + (e.amount || 0);
        log(
          s,
          `${e.amount} horror is placed on Unbroken Web (${Math.min(total, 4)} of 4). The clues stay where they are.`,
        );
        if (total >= 4) {
          delete s.player.flags.game_web;
          log(s, "Unbroken Web has 4 horror on it and is discarded.", "good");
          front(s, eff("removeThreat", { code: "60253" }));
        } else s.player.flags.game_web = total;
        break;
      }
      case "curiosity":
        if ((e.amount || 0) > 0)
          choice(
            s,
            "Lethal Curiosity",
            `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
            [
              option("damage", "Take 1 damage", [
                eff("damage", { damage: 1, source: "60254" }),
                eff("curiosity", { amount: e.amount! - 1 }),
              ]),
              ...(s.player.clues > 0
                ? [
                    option("clue", "Place 1 of your clues on your location", [
                      eff("dropClue"),
                      eff("curiosity", { amount: e.amount! - 1 }),
                    ]),
                  ]
                : []),
            ],
          );
        break;
      case "chronicleClue":
        if ((s.locations.find((l) => l.code === e.target)?.clues || 0) > 0)
          choice(
            s,
            "Dreamer’s Chronicle",
            "You succeeded. You may take 1 horror to discover 1 additional clue at your location.",
            [
              option("horror", "Take 1 horror · discover 1 more clue", [
                eff("damage", { horror: 1, source: "60255" }),
                eff("discover", { amount: 1, target: e.target }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "occultTarget": {
        const hurt = survivors(s).filter(
          (p) => p.location === s.player.location && p.horror > 0,
        );
        const heal = (code: string) => [
          eff("healTarget", {
            target: code,
            amount: 2,
            data: { then: [eff("occultTest", { actor: s.player.code })] },
          }),
        ];
        if (hurt.length === 1) front(s, ...heal(hurt[0].code));
        else if (hurt.length > 1)
          choice(
            s,
            "Occult Records",
            "Heal 2 horror from an investigator at your location. Then test willpower (2); if you fail, discard 1 card at random from your hand.",
            hurt.map((p) =>
              option(
                p.code,
                `${card(p.code).name} · ${p.horror} horror`,
                heal(p.code),
              ),
            ),
          );
        break;
      }
      case "occultTest":
        testStart(
          s,
          "ability",
          "willpower",
          2,
          "Occult Records",
          undefined,
          "60256",
        );
        break;
      case "studentHeal":
        e.code = "60258";
        chooseHorrorTarget(
          s,
          "Psychology Student",
          "After you play Psychology Student, you may heal 2 horror from an investigator or Ally asset at your location.",
          (target) => [eff("healTarget", { target, amount: 2 })],
          true,
        );
        break;
      case "scrollTarget": {
        const targets = horrorTargets(s, false);
        const end = eff("scrollEnd", { id: e.id });
        const deal = (target: string) => [eff("scrollHorror", { target }), end];
        if (targets.length === 1) front(s, ...deal(targets[0].id));
        else
          choice(
            s,
            "Scroll of the Pharaohs",
            "Deal 1 horror to an investigator or Ally asset at your location.",
            targets.map((t) =>
              option(t.id, `${t.label} · ${t.horror} horror`, deal(t.id)),
            ),
          );
        break;
      }
      case "scrollHorror":
        e.code = "60259";
        if (party(s).some((p) => p.code === e.target))
          front(
            s,
            eff("damage", { actor: e.target, horror: 1, source: "60259" }),
          );
        else
          front(
            s,
            eff("applyDamage", {
              source: "60259",
              data: { allocations: { [e.target!]: { damage: 0, horror: 1 } } },
            }),
          );
        break;
      case "scrollEnd": {
        e.code = "60259";
        const a = asset(s, e.id);
        if (a && a.uses <= 0) {
          discardAsset(s, a.id);
          const note = PHARAOHS_NOTE;
          if (!s.campaign.notes.includes(note)) s.campaign.notes.push(note);
          log(s, `The last secret is spent. ${note}`, "story");
          draw(s, 3);
        }
        break;
      }
      case "archivistSearch":
        e.code = "60260";
        choice(
          s,
          "University Archivist",
          "After University Archivist enters play, you may search the top 6 cards of your deck for a Tome asset and add it to your hand. Your deck is then shuffled.",
          [
            option("search", "Search the top 6 cards", [
              eff("searchFind", {
                code: "60260",
                data: { trait: "Tome", type: "asset" },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "searchFind": {
        const trait = String(e.data?.trait),
          traits = trait.split("|"),
          type = e.data?.type as string | undefined,
          drawn = !!e.data?.draw;
        const top = Number(e.data?.top || 6);
        const found = s.player.deck
          .slice(0, top)
          .filter(
            (c) =>
              traits.some((x) => hasTrait(c.code, x)) &&
              (!type || card(c.code).type_code === type),
          );
        const label = `${traits.join(" or ")} ${type || "card"}`;
        if (found.length)
          choice(
            s,
            card(e.code!).name,
            `Choose a ${label} from the top ${top} cards of your deck. Your deck is then shuffled.`,
            [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [
                eff(drawn ? "searchDraw" : "takeSearch", { id: c.id }),
              ]),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(s, `No ${label} in the top ${top} cards. Shuffle the deck.`);
        }
        break;
      }
      case "searchDraw": {
        const c = s.player.deck.find((c) => c.id === e.id);
        s.player.deck = s.player.deck.filter((c) => c.id !== e.id);
        shuffle(s, s.player.deck);
        if (c) receiveDraw(s, [c]);
        break;
      }
      case "replenishTome": {
        const tomes = survivors(s)
          .filter((p) => p.location === s.player.location)
          .flatMap((p) => p.assets)
          .filter(
            (a) => hasTrait(a.code, "Tome") && a.uses < printedUses(a.code),
          );
        const fill = (id: string) => [eff("replenish", { id })];
        if (tomes.length === 1) front(s, ...fill(tomes[0].id));
        else if (tomes.length > 1)
          choice(
            s,
            "Literary Analysis",
            "Replenish 1 secret on a Tome asset at your location.",
            tomes.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} of ${printedUses(a.code)}`,
                fill(a.id),
              ),
            ),
          );
        break;
      }
      case "replenish": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((a) => a.id === e.id);
        if (a && a.uses < printedUses(a.code)) {
          a.uses++;
          log(
            s,
            `Literary Analysis replenishes 1 secret on ${card(a.code).name}.`,
          );
        }
        break;
      }
      case "eventFight": {
        const en = activeEnemy(s, e.target);
        // Guerrilla Tactics may target an enemy at a connecting location.
        if (
          !en ||
          (en.location !== s.player.location &&
            !(
              ["60564", "60576"].includes(e.source || "") &&
              availableConnections(s).includes(en.location)
            ))
        )
          break;
        const test = testStart(
          s,
          "fight",
          e.skill || "combat",
          card(en.code).enemy_fight || 0,
          `Fight ${card(en.code).name}`,
          en.id,
          e.source,
          e.amount || 0,
        );
        test.extraDamage = Number(e.data?.extra || 0);
        // Cheap Shot: "Add your [agility] value to your skill value."
        if (e.data?.added) test.addedSkill = e.data.added as Skill;
        if (e.data?.second) test.variant = "second";
        break;
      }
      case "chooseFightTarget": {
        const here = eventFightTargets(s);
        const fight = (id: string) => [
          eff("eventFight", {
            target: id,
            source: e.source,
            skill: e.skill,
            amount: e.amount,
            data: e.data,
          }),
        ];
        if (here.length === 1) front(s, ...fight(here[0].id));
        else if (here.length > 1)
          choice(
            s,
            card(e.source!).name,
            "Choose an enemy at your location to attack.",
            here.map((en) => option(en.id, card(en.code).name, fight(en.id))),
          );
        break;
      }
      case "truthsCost": {
        e.code = "60266";
        const paid = (e.data?.ids as string[]) || [];
        const fight = eff("chooseFightTarget", {
          source: "60266",
          skill: "combat",
          amount: 2 * paid.length,
          data: { extra: paid.length },
        });
        const cards = discardable(s);
        if (paid.length >= 2 || !cards.length) {
          front(s, fight);
          break;
        }
        choice(
          s,
          "Insidious Truths",
          `As an additional cost you may discard up to 2 cards from your hand. ${paid.length} discarded: +${2 * paid.length} combat and +${paid.length} damage.`,
          [
            ...cards.map((c) =>
              option(c.id, `Discard ${card(c.code).name}`, [
                eff("discard", { id: c.id }),
                eff("truthsCost", { data: { ids: [...paid, c.id] } }),
              ]),
            ),
            option(
              "done",
              paid.length
                ? `Attack with +${2 * paid.length} combat`
                : "Attack without discarding",
              [fight],
            ),
          ],
        );
        break;
      }
      case "deEscalate": {
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const amount = card(en.code).enemy_horror || 0;
        if (amount)
          front(s, eff("healTarget", { target: s.player.code, amount }));
        else
          log(s, `${card(en.code).name} has no horror value: nothing to heal.`);
        break;
      }
      case "psychoReveal": {
        const who = s.player;
        const top = who.deck.slice(0, 3);
        log(
          s,
          top.length
            ? `Psychoanalysis reveals the top of ${card(who.code).name}’s deck: ${top.map((c) => card(c.code).name).join(", ")}.`
            : `${card(who.code).name}’s deck is empty: nothing is revealed.`,
        );
        const ids = top.map((c) => c.id);
        choice(
          s,
          "Psychoanalysis",
          `${card(who.code).name} chooses: draw 1 revealed card and shuffle the rest into the deck, or heal 2 horror and return the revealed cards to the top of the deck in any order.`,
          [
            ...[...new Map(top.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, `Draw ${card(c.code).name} · shuffle the rest`, [
                eff("searchDraw", { id: c.id }),
              ]),
            ),
            option(
              "heal",
              "Heal 2 horror · return the cards in any order",
              [
                eff("healTarget", {
                  actor: String(e.source),
                  target: who.code,
                  amount: 2,
                  data: {
                    then: [
                      eff("psychoOrder", {
                        actor: who.code,
                        data: { ids, placed: [] },
                      }),
                    ],
                  },
                }),
              ],
              `${who.horror} horror now`,
            ),
          ],
        );
        break;
      }
      case "psychoOrder": {
        const ids = (e.data?.ids as string[]).filter((id) =>
          s.player.deck.some((c) => c.id === id),
        );
        const placed = (e.data?.placed as string[]) || [];
        const left = ids.filter((id) => !placed.includes(id));
        if (left.length <= 1) {
          const order = [...placed, ...left];
          const moved = order.map((id) =>
            s.player.deck.find((c) => c.id === id)!,
          );
          s.player.deck = [
            ...moved,
            ...s.player.deck.filter((c) => !order.includes(c.id)),
          ];
          if (order.length)
            log(s, "The revealed cards return to the top of the deck.");
          break;
        }
        choice(
          s,
          "Psychoanalysis",
          `Choose the card to place ${placed.length ? "next" : "on top of the deck"}.`,
          left.map((id) => {
            const c = s.player.deck.find((c) => c.id === id)!;
            return option(id, card(c.code).name, [
              eff("psychoOrder", { data: { ids, placed: [...placed, id] } }),
            ]);
          }),
        );
        break;
      }
      // ——— Tommy Muldoon's deck ———
      case "looseCannon": {
        e.code = "60153";
        const firearms = s.player.assets.filter((a) => isFirearm(a.code));
        const lost = Math.min(5, s.player.resources);
        const choices: Choice[] = [];
        if (firearms.length)
          choices.push(
            option(
              "firearms",
              `Discard ${firearms.map((a) => card(a.code).name).join(" and ")}`,
              firearms.map((a) => eff("discardAsset", { id: a.id })),
              "Each Firearm asset you control",
            ),
          );
        if (lost > 0)
          choices.push(
            option(
              "resources",
              `Lose ${lost} resource${lost === 1 ? "" : "s"}`,
              [eff("gain", { amount: -lost })],
              lost < 5 ? "You have fewer than 5: lose them all" : undefined,
            ),
          );
        if (choices.length)
          choice(
            s,
            "Loose Cannon",
            "You must either discard each Firearm asset you control or lose 5 resources.",
            choices,
          );
        else
          log(
            s,
            "Loose Cannon: there is no Firearm asset to discard and no resource to lose.",
          );
        break;
      }
      case "tommyBegin": {
        // The chosen cost is paid, then the action is spent: attacks of
        // opportunity come before the Firearm enters play.
        const c = handCard(s, e.id);
        const byResource = e.source === "resource";
        const paid = byResource ? undefined : asset(s, e.source);
        if (
          !c ||
          !isFirearm(c.code) ||
          s.player.actions < 1 ||
          (!byResource && !isFirearm(paid?.code || "")) ||
          s.player.resources < (card(c.code).cost || 0) + (byResource ? 1 : 0)
        )
          break;
        if (paid) discardAsset(s, paid.id);
        else spend(s, 1);
        actionCost(s, 1, false);
        enqueue(s, eff("perform", { title: "tommy", target: c.id }));
        break;
      }
      case "tommySign": {
        e.code = "60151";
        const loaded = s.player.assets.filter(
          (a) => usesKind(a.code) === "ammo",
        );
        if (loaded.length === 1) front(s, eff("addAmmo", { id: loaded[0].id }));
        else if (loaded.length > 1)
          choice(
            s,
            "Tommy’s elder sign",
            "Place 1 ammo on an asset you control with uses (ammo).",
            loaded.map((a) =>
              option(a.id, `${card(a.code).name} · ${a.uses} ammo`, [
                eff("addAmmo", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "addAmmo": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          log(s, `Tommy’s elder sign places 1 ammo on ${card(a.code).name}.`);
        }
        break;
      }
      case "beckyAim": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || !en) break;
        choice(
          s,
          "Becky",
          `As you fire, you may exhaust Becky: this attack ignores the aloof and retaliate keywords. ${card(en.code).name} has retaliate and attacks you if this attack fails.`,
          [
            option("exhaust", "Exhaust Becky · ignore retaliate", [
              eff("exhaust", { id: a.id }),
              eff("weaponAttack", {
                id: a.id,
                target: en.id,
                data: { ignoreRetaliate: true },
              }),
            ]),
            option("keep", "Keep Becky ready", [
              eff("weaponAttack", { id: a.id, target: en.id }),
            ]),
          ],
        );
        break;
      }
      case "weaponAttack": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (a && en) startFight(s, en, a, !!e.data?.ignoreRetaliate);
        break;
      }
      case "serviceRevolver": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || a.uses <= 0 || !en) break;
        choice(
          s,
          "Service Revolver",
          `${card(en.code).name} attacked you. Spend 1 ammo to fight it with +1 combat and +1 damage. This returns fire after the attack; it does not prevent the attack’s damage or horror.`,
          [
            option(
              "fire",
              `Spend 1 ammo · fight ${card(en.code).name}`,
              [eff("perform", { title: "fight", target: en.id, source: a.id })],
              `${a.uses} ammo left`,
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "restrained": {
        const c = s.player.hand.find((c) => c.code === "60165"),
          en = activeEnemy(s, e.id);
        if (
          !c ||
          s.player.resources < 1 ||
          !en ||
          card(en.code).traits?.includes("Elite")
        )
          break;
        choice(
          s,
          "Restrained",
          `${card(en.code).name} attacked you. Pay 1 resource to automatically evade it and attach Restrained: it cannot ready${hasTrait(en.code, "Humanoid") ? "" : " until Restrained is discarded at the end of the round, because it is not a Humanoid"}.`,
          [
            option("play", "Play Restrained · 1 resource", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("restrain", { id: c.id, target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "restrain": {
        e.code = "60165";
        const held = (s.limbo || []).find((c) => c.id === e.id),
          en = activeEnemy(s, e.target);
        if (!held) break;
        s.limbo = (s.limbo || []).filter((c) => c.id !== held.id);
        if (!en) {
          s.player.discard.push({ id: held.id, code: held.code });
          break;
        }
        evadeEnemy(s, en.id);
        s.player.assets.push({
          id: held.id,
          code: held.code,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          attachedTo: en.id,
        });
        log(
          s,
          `Restrained is attached to ${card(en.code).name}. It cannot ready.`,
          "good",
        );
        break;
      }
      case "bounty": {
        const c = s.player.hand.find((c) => c.code === "60161");
        if (!c) break;
        const defeated = card(e.code!);
        const x = Math.min(
          6,
          (defeated.health || 0) *
            (defeated.health_per_investigator ? partySize(s) : 1),
        );
        choice(
          s,
          "Bounty",
          `${defeated.name} was defeated at your location. Play Bounty: the investigators here gain ${x} resource${x === 1 ? "" : "s"} in total, divided as you wish.`,
          [
            option("play", `Play Bounty · ${x} resource${x === 1 ? "" : "s"}`, [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("bountyShare", { amount: x }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // A second copy may answer the same defeat.
              eff("bounty", { code: e.code }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "bountyShare": {
        e.code = "60161";
        const n = e.amount || 0;
        if (n <= 0) break;
        const here = survivors(s).filter(
          (p) => p.location === s.player.location,
        );
        if (here.length <= 1) {
          s.player.resources += n;
          log(
            s,
            `Bounty: ${card(s.player.code).name} gains ${n} resource${n === 1 ? "" : "s"}.`,
            "good",
          );
          break;
        }
        choice(
          s,
          "Bounty",
          `${n} resource${n === 1 ? "" : "s"} left to hand out among the investigators at your location.`,
          here.flatMap((p) => [
            option(`one:${p.code}`, `Give 1 to ${card(p.code).name}`, [
              eff("gain", { actor: p.code, amount: 1 }),
              eff("bountyShare", { amount: n - 1 }),
            ]),
            ...(n > 1
              ? [
                  option(
                    `all:${p.code}`,
                    `Give all ${n} to ${card(p.code).name}`,
                    [eff("gain", { actor: p.code, amount: n })],
                  ),
                ]
              : []),
          ]),
        );
        break;
      }
      case "rookieCop":
        if (location(s).clues > 0)
          choice(
            s,
            "Rookie Cop",
            "Your Rookie Cop is defeated. You may discover 1 clue at your location.",
            [
              option("discover", "Discover 1 clue", [
                eff("discover", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "vestSearch":
        e.code = "60159";
        choice(
          s,
          "Protective Vest",
          "After you play Protective Vest, you may search the top 6 cards of your deck for a Firearm or Upgrade card and add it to your hand. Your deck is then shuffled.",
          [
            option("search", "Search the top 6 cards", [eff("vestFind")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "vestFind": {
        e.code = "60159";
        const found = s.player.deck
          .slice(0, 6)
          .filter(
            (c) => hasTrait(c.code, "Firearm") || hasTrait(c.code, "Upgrade"),
          );
        if (found.length)
          choice(
            s,
            "Protective Vest",
            "Choose a Firearm or Upgrade card from the top 6 cards of your deck. Your deck is then shuffled.",
            // Copies of one card are interchangeable.
            [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [
                eff("takeSearch", { id: c.id }),
              ]),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(
            s,
            "No Firearm or Upgrade card in the top 6 cards. Shuffle the deck.",
          );
        }
        break;
      }
      case "attach": {
        const c = handCard(s, e.id),
          host = asset(s, e.target);
        if (!c) break;
        removeHand(s, c.id, !host);
        if (!host) {
          log(s, `${card(c.code).name} has nothing to attach to. Discard it.`);
          break;
        }
        s.player.assets.push({
          id: c.id,
          code: c.code,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          attachedTo: host.id,
        });
        log(
          s,
          `${card(c.code).name} is attached to ${card(host.code).name}.`,
          "good",
        );
        break;
      }
      case "gripPlay": {
        const firearms = s.player.hand.filter(
          (c) => isFirearm(c.code) && assetPlayable(s, c),
        );
        if (firearms.length)
          choice(
            s,
            "Custom Grip",
            "You may play a Firearm asset from your hand, paying its cost.",
            [
              ...firearms.map((c) =>
                option(
                  c.id,
                  `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                  [eff("payAndEquip", { id: c.id })],
                ),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "fitnessMove": {
        e.code = "60164";
        const exits = availableConnections(s);
        if (exits.length === 1)
          front(
            s,
            eff("move", { target: exits[0] }),
            eff("heal", { damage: e.amount || 2 }),
          );
        else if (exits.length > 1)
          choice(
            s,
            "Physical Fitness",
            `Move to a connecting location. After this move, heal ${e.amount || 2} damage.`,
            exits.map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("heal", { damage: e.amount || 2 }),
              ]),
            ),
          );
        break;
      }
      case "ropeOffer": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || found.a.exhausted || !en || immune(en.code)) break;
        choice(
          s,
          "Rope Trap",
          `${card(en.code).name} entered ${card(found.l.code).name}. Exhaust Rope Trap to deal 1 damage to it? Then a token is revealed: a skull or auto-fail discards Rope Trap.`,
          [
            option("use", "Exhaust · 1 damage", [
              eff("ropeUse", { id: found.a.id, target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "ropeUse": {
        // Rope Trap: "Deal 1 damage to that enemy. Reveal a random token from
        // the chaos bag. If a [skull] or [auto_fail] token is revealed,
        // discard Rope Trap."
        const found = attachmentAt(s, e.id);
        if (!found) break;
        found.a.exhausted = true;
        const [token] = drawTokens(s, 1);
        log(s, `Rope Trap reveals ${token?.replaceAll("_", " ")}.`);
        if (token === "skull" || token === "auto_fail")
          discardAttachment(s, found.a.id);
        front(s, eff("enemyDamage", { id: e.target, amount: 1 }));
        break;
      }
      case "bombOffer": {
        const found = attachmentAt(s, e.id);
        if (!found) break;
        const at = found.l.code;
        choice(
          s,
          "Makeshift Bomb",
          `Something entered ${card(at).name}. Discard Makeshift Bomb to deal 3 damage to each enemy and investigator there?`,
          [
            option("use", "Discard · 3 damage to each enemy and investigator", [
              eff("bombUse", { id: found.a.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "bombUse": {
        const found = attachmentAt(s, e.id);
        if (!found) break;
        const at = found.l.code;
        discardAttachment(s, found.a.id);
        // The 3 damage is dealt to everything at once; "after defeated"
        // reactions wait until all of it is dealt.
        const follow: TimingGroup[] = [];
        for (const en of s.enemies.filter(
          (x) => x.location === at && !immune(x.code),
        )) {
          // Tommy Malloy takes only 1 damage at a time.
          const n = en.code === "60103" ? 1 : 3;
          en.damage += n;
          log(s, `Makeshift Bomb deals ${n} damage to ${card(en.code).name}.`);
          if (en.damage >= enemyHealth(s, en))
            discardEnemy(s, en, true, true, follow);
        }
        front(
          s,
          ...survivors(s)
            .filter((p) => p.location === at)
            .map((p) =>
              eff("damage", { actor: p.code, damage: 3, source: "60581" }),
            ),
          ...(follow.length
            ? [
                eff("orderEffects", {
                  actor: "scenario",
                  title: "Choose defeat effect order",
                  data: { groups: follow },
                }),
              ]
            : []),
        );
        break;
      }
      case "fieldDressing": {
        const c = s.player.hand.find((x) => x.code === "60571");
        if (!c || s.player.resources < 2) break;
        if (!damageTargets(s).length) break;
        choice(
          s,
          "Field Dressing",
          "A Creature or Monster enemy at your location was defeated. Play Field Dressing (2 resources) to heal up to 3 damage from among investigators and Ally assets here?",
          [
            option("play", "Play · heal up to 3 damage", [
              eff("payEvent", { id: c.id, amount: 2 }),
              // Miguel's Knapsack: "When you play an event, exhaust Miguel's
              // Knapsack: ... draw 1 card."
              ...s.player.assets
                .filter((a) => a.code === "60552" && !a.exhausted)
                .slice(0, 1)
                .map((a) => eff("knapsackDraw", { id: a.id })),
              eff("dressHeal", { amount: 3 }),
              ...daggerOffer(s, c.id),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "knapsackDraw": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Miguel’s Knapsack",
          "You play an event. Exhaust Miguel’s Knapsack to draw 1 card?",
          [
            option("draw", "Draw 1 card", [
              eff("exhaust", { id: a.id }),
              eff("draw"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "dressHeal": {
        const left = e.amount || 0;
        const targets = damageTargets(s);
        if (!left || !targets.length) break;
        choice(s, "Field Dressing", `Heal 1 damage (up to ${left} more).`, [
          ...targets.map((x) =>
            option(x.id, `${x.label} · ${x.damage} damage`, [
              eff("healDamage", { target: x.id, amount: 1 }),
              eff("dressHeal", { amount: left - 1 }),
            ]),
          ),
          option("stop", "Heal no more", []),
        ]);
        break;
      }
      case "respite": {
        const left = e.amount || 0;
        const picked = (e.data?.picked as string[]) || [];
        const fits = s.player.discard.filter(
          (c) =>
            ["event", "skill"].includes(card(c.code).type_code) &&
            !card(c.code).xp &&
            !card(c.code).subtype_code &&
            !picked.includes(c.id),
        );
        const done = eff("respiteEnd", { data: { picked } });
        if (!left || !fits.length) {
          front(s, done);
          break;
        }
        choice(
          s,
          "Respite",
          `Choose up to ${left} more level 0 event or skill card${left === 1 ? "" : "s"} in your discard pile to shuffle into your deck.`,
          [
            ...[...new Map(fits.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [
                eff("respite", {
                  amount: left - 1,
                  data: { picked: [...picked, c.id] },
                }),
              ]),
            ),
            option("done", "Shuffle the chosen cards and draw 1", [done]),
          ],
        );
        break;
      }
      case "respiteEnd": {
        const picked = (e.data?.picked as string[]) || [];
        const back = s.player.discard.filter((c) => picked.includes(c.id));
        s.player.discard = s.player.discard.filter(
          (c) => !picked.includes(c.id),
        );
        s.player.deck.push(...back);
        shuffle(s, s.player.deck);
        if (back.length)
          log(
            s,
            `Respite shuffles ${back.map((c) => card(c.code).name).join(", ")} into the deck.`,
          );
        draw(s);
        break;
      }
      case "daggerOffer": {
        const dagger = asset(s, e.target);
        const c = (s.limbo || []).find((x) => x.id === e.id);
        if (!dagger || dagger.exhausted || !c) break;
        choice(
          s,
          "Ritual Dagger",
          `After you play ${card(c.code).name}, take 1 damage and exhaust Ritual Dagger to shuffle it into your deck instead of discarding it?`,
          [
            option("shuffle", "Take 1 damage · shuffle it into your deck", [
              eff("daggerUse", { id: e.id, target: dagger.id }),
              eff("damage", { damage: 1, source: "60475" }),
            ]),
            option("skip", "Discard it as usual", []),
          ],
        );
        break;
      }
      case "daggerUse": {
        const dagger = asset(s, e.target);
        const c = (s.limbo || []).find((x) => x.id === e.id);
        if (!dagger || !c) break;
        dagger.exhausted = true;
        c.returnToDeck = true;
        log(
          s,
          `Ritual Dagger: ${card(c.code).name} will be shuffled into the deck.`,
        );
        break;
      }
      case "redirectAttack": {
        const q = s.queue.find((x) => x.kind === "attack" && x.id === e.id);
        if (q) q.data = { ...q.data, redirect: e.target };
        break;
      }
      case "retribution": {
        const n = e.amount || 0;
        const here = s.enemies.filter(
          (en) => en.location === s.player.location && !immune(en.code),
        );
        if (!n || !here.length || s.player.status !== "active") break;
        if (here.length === 1) {
          // "For each point ... deal 1 damage": n separate damages.
          front(
            s,
            ...Array.from({ length: n }, () =>
              eff("enemyDamage", { id: here[0].id, amount: 1 }),
            ),
          );
          break;
        }
        choice(
          s,
          "Retribution",
          `Deal 1 damage to an enemy at your location (${n} left).`,
          here.map((en) =>
            option(en.id, card(en.code).name, [
              eff("enemyDamage", { id: en.id, amount: 1 }),
              eff("retribution", { amount: n - 1 }),
            ]),
          ),
        );
        break;
      }
      case "bendBlood": {
        const others = s.enemies.filter(
          (en) =>
            en.location === s.player.location &&
            en.id !== e.target &&
            !immune(en.code),
        );
        // Every enemy Bend Blood damaged cannot attack this investigator for
        // the rest of the round.
        const target = activeEnemy(s, e.target);
        if (target && !immune(target.code))
          s.player.flags[`bend_${target.id}`] = true;
        for (const en of others) s.player.flags[`bend_${en.id}`] = true;
        if (others.length)
          front(
            s,
            ...others.map((en) => eff("enemyDamage", { id: en.id, amount: 1 })),
          );
        break;
      }
      case "curseDefeat": {
        const a = asset(s, e.id);
        if (a && a.doom && !activeEnemy(s, e.target)) {
          a.doom--;
          log(
            s,
            "Dread Curse of Azathoth: the attack defeats the enemy; remove 1 doom.",
            "good",
          );
        }
        break;
      }
      case "curseClear": {
        const a = asset(s, e.id);
        if (a && a.doom) {
          log(s, `Dread Curse of Azathoth: remove all ${a.doom} doom.`, "good");
          a.doom = 0;
        }
        break;
      }
      case "curse3": {
        // Blood Curse (3): "deal 1 damage to a card with health at your
        // location."
        const at = s.player.location;
        const targets = [
          ...s.enemies
            .filter((en) => en.location === at && !immune(en.code))
            .map((en) => ({
              id: en.id,
              label: card(en.code).name,
              hit: eff("enemyDamage", { id: en.id, amount: 1 }),
            })),
          ...survivors(s)
            .filter((p) => p.location === at)
            .flatMap((p) => [
              {
                id: p.code,
                label: card(p.code).name,
                hit: eff("damage", {
                  actor: p.code,
                  damage: 1,
                  direct: true,
                  source: "60477",
                }),
              },
              ...p.assets
                .filter((a) => card(a.code).health)
                .map((a) => ({
                  id: a.id,
                  label: card(a.code).name,
                  hit: eff("applyDamage", {
                    source: "60477",
                    data: { allocations: { [a.id]: { damage: 1, horror: 0 } } },
                  }),
                })),
            ]),
        ];
        if (!targets.length) break;
        choice(
          s,
          "Blood Curse",
          "Deal 1 damage to a card with health at your location.",
          targets.map((x) => option(x.id, x.label, [x.hit])),
        );
        break;
      }
      case "whispers": {
        // Eldritch Whispers: "place up to 2 charges or 2 secrets among assets
        // you control." One kind for both.
        const n = e.amount || 0;
        const kind = e.data?.kind as string | undefined;
        const fits = s.player.assets.filter((a) => {
          const k = usesKind(a.code);
          return (k === "charges" || k === "secrets") && (!kind || k === kind);
        });
        if (!n || !fits.length) break;
        choice(
          s,
          "Eldritch Whispers",
          `Place ${n} more ${kind || "charge or secret"}${n === 1 ? "" : "s"} among assets you control.`,
          [
            ...fits.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} ${usesKind(a.code)}`,
                [
                  eff("whisperPlace", { id: a.id }),
                  eff("whispers", {
                    amount: n - 1,
                    data: { kind: usesKind(a.code) },
                  }),
                ],
              ),
            ),
            option("done", "Place no more", []),
          ],
        );
        break;
      }
      case "whisperPlace": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          log(
            s,
            `Eldritch Whispers places 1 ${usesKind(a.code)} on ${card(a.code).name}.`,
          );
        }
        break;
      }
      case "ultimateOffer": {
        const who = ((e.data?.who as string[]) || [])
          .map((code) => party(s).find((p) => p.code === code))
          .filter(
            (p): p is Investigator =>
              !!p && p.hand.some((c) => c.code === "60480"),
          );
        if (!who.length) break;
        choice(
          s,
          "Ultimate Sacrifice",
          "The investigation phase ends. Play Ultimate Sacrifice to repeat the investigation phase? At the end of that phase you are defeated and suffer 1 physical trauma.",
          [
            ...who.map((p) => {
              const c = p.hand.find((x) => x.code === "60480")!;
              return option(
                p.code,
                `${card(p.code).name} plays Ultimate Sacrifice`,
                [
                  eff("payEvent", { actor: p.code, id: c.id, amount: 0 }),
                  eff("ultimate", { actor: p.code }),
                  ...daggerOffer(s, c.id, p),
                  eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
                ],
              );
            }),
            option("skip", "Let the phase end", []),
          ],
        );
        break;
      }
      case "ultimate": {
        // "Repeat the investigation phase."
        s.player.flags.game_ultimate = true;
        s.player.flags.game_sacrificeDue = true;
        s.queue = s.queue.filter((q) => q.kind !== "investigationEnd");
        for (const p of survivors(s)) {
          p.actions = 3;
          p.actionsTaken = 0;
          p.turnEnded = false;
          p.turnStarted = false;
          // A new phase and new turns: phase and turn limits start over.
          for (const flag of Object.keys(p.flags))
            if (
              flag.endsWith("_investigation") ||
              ["extraEvade", "extraEvent", "fanAction", "spent"].includes(flag)
            )
              delete p.flags[flag];
        }
        log(
          s,
          `Ultimate Sacrifice: ${card(s.player.code).name} repeats the investigation phase.`,
          "story",
        );
        front(s, eff("investigation", { actor: "scenario" }));
        break;
      }
      case "sacrificeEnd": {
        delete s.player.flags.game_sacrificeDue;
        if (s.player.status !== "active") break;
        s.player.physicalTrauma++;
        log(
          s,
          `Ultimate Sacrifice: ${card(s.player.code).name} is defeated and suffers 1 physical trauma.`,
          "bad",
        );
        elimination(s, "defeated");
        break;
      }
      case "contingencyOffer": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        const t = suspended?.data?.test as Test | undefined;
        if (!t || s.player.resources < 3) break;
        choice(
          s,
          "Contingency",
          `Revealed ${t.tokens.map((x) => x.replaceAll("_", " ")).join(", ")}. Spend 3 resources to cancel it, return it to the chaos bag and reveal a new one?`,
          [
            option("cancel", "Spend 3 resources · reveal a new token", [
              eff("contingencyUse", { data: e.data }),
            ]),
            option("keep", "Keep this token", []),
          ],
        );
        break;
      }
      case "contingencyUse": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended || s.player.resources < 3) break;
        const t = suspended.data!.test as Test;
        const payer = s.player.code;
        spend(s, 3);
        const canceled = t.tokens;
        // The canceled tokens return to the bag; the new token is the
        // performer's (their elder sign).
        const performer = String(e.data?.performer || payer);
        focus(s, performer);
        t.tokens = [];
        t.modifier = drawChain(s, t, [...s.bag]);
        s.test = t;
        t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
        t.success = t.margin >= 0;
        s.test = null;
        nihilism(s, s.player, canceled);
        focus(s, payer);
        // The investigator who cancels also answers for Nihilism.
        if (payer !== performer) nihilism(s, s.player, canceled);
        log(
          s,
          `Contingency: 3 resources cancel ${canceled.join(", ").replaceAll("_", " ")}; ${t.tokens.join(", ").replaceAll("_", " ")} is revealed.`,
        );
        const again = contingencyOwnerFor(s, t, payer, performer);
        if (again)
          front(
            s,
            eff("contingencyOffer", { actor: payer, data: { performer } }),
          );
        break;
      }
      case "sweep2Move":
        if (s.player.status === "active" && availableConnections(s).length)
          choice(
            s,
            "Clean Sweep",
            "After this test resolves, you may move to a connecting location.",
            [
              ...availableConnections(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Stay here", []),
            ],
          );
        break;
      case "redClock": {
        // The Red Clock: "You may take all charges here, as resources.
        // Place 1 charge here."
        const a = asset(s, e.id);
        if (!a || s.player.status !== "active") break;
        const place = eff("clockCharge", { id: a.id });
        if (a.uses > 0)
          choice(
            s,
            "The Red Clock",
            `After your turn begins you may take all ${a.uses} charge${a.uses === 1 ? "" : "s"} on The Red Clock as resources. Then 1 charge is placed on it.`,
            [
              option(
                "take",
                `Take ${a.uses} resource${a.uses === 1 ? "" : "s"}`,
                [eff("clockTake", { id: a.id }), place],
              ),
              option("keep", "Keep the charges", [place]),
            ],
          );
        else front(s, place);
        break;
      }
      case "clockTake": {
        const a = asset(s, e.id);
        if (!a) break;
        s.player.resources += a.uses;
        log(s, `The Red Clock: take ${a.uses} charges as resources.`, "good");
        a.uses = 0;
        break;
      }
      case "clockCharge": {
        const a = asset(s, e.id);
        if (!a) break;
        a.uses++;
        // "If it has exactly..."
        if (a.uses === 1) {
          s.player.flags.game_redClock =
            Number(s.player.flags.game_redClock || 0) + 4;
          log(s, "The Red Clock: +4 skill value for your next skill test.");
        } else if (a.uses === 2) {
          log(s, "The Red Clock: you may move up to 3 times.");
          front(s, eff("clockMove", { amount: 3 }));
        } else if (a.uses === 3 && !s.player.turnEnded) {
          s.player.actions += 2;
          log(s, "The Red Clock: 2 additional actions this turn.", "good");
        } else log(s, `The Red Clock holds ${a.uses} charges.`);
        break;
      }
      case "clockMove": {
        const n = e.amount || 0;
        if (!n || s.player.status !== "active") break;
        const to = availableConnections(s);
        if (!to.length) break;
        choice(
          s,
          "The Red Clock",
          `You may move up to ${n} more time${n === 1 ? "" : "s"}.`,
          [
            ...to.map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("clockMove", { amount: n - 1 }),
              ]),
            ),
            option("stop", "Stop moving", []),
          ],
        );
        break;
      }
      case "pharaohSecrets": {
        // Scroll of the Pharaohs (Researched): "Take 1 horror and spend 1 or
        // 2 secrets". Both are costs, paid before the effect.
        const a = asset(s, e.id);
        if (!a) break;
        const pay = (n: number) => [
          eff("pharaohPay", {
            id: a.id,
            target: e.target,
            title: e.title,
            amount: n,
          }),
        ];
        const name =
          card(a.code).name +
          (card(a.code).subname ? ` (${card(a.code).subname})` : "");
        if (tomeSecrets(s, a) < 2) front(s, ...pay(1));
        else
          choice(s, name, "Take 1 horror and spend 1 or 2 secrets.", [
            option("one", "Spend 1 secret", pay(1)),
            option("two", "Spend 2 secrets", pay(2)),
          ]);
        break;
      }
      case "pharaohPay": {
        const a = asset(s, e.id);
        if (!a) break;
        const n = e.amount || 1;
        spendSecret(s, a, n);
        log(
          s,
          `${card(a.code).subname || card(a.code).name}: take 1 horror and spend ${n} secret${n === 1 ? "" : "s"}.`,
        );
        front(
          s,
          eff("damage", { horror: 1, source: a.code }),
          eff("pharaohGo", {
            id: a.id,
            target: e.target,
            title: e.title,
            amount: n,
          }),
        );
        break;
      }
      case "pharaohGo": {
        if (s.player.status !== "active") break;
        const n = e.amount || 1;
        const a = asset(s, e.id);
        if (e.title === "set") {
          const l = s.locations.find((x) => x.code === e.target);
          if (!l || l.code !== s.player.location) break;
          const test = testStart(
            s,
            "investigate",
            "intellect",
            Math.max(0, (card(l.code).shroud || 0) - l.reduction),
            `Words of Set · investigate ${card(l.code).name}`,
            l.code,
            e.id,
            3,
          );
          test.extraClues = n;
        } else if (e.title === "ra") {
          const en = activeEnemy(s, e.target);
          if (!en || en.location !== s.player.location || !a) break;
          const test = startFight(s, en, a);
          // "If you succeed, this attack deals +1 damage for each secret you
          // spent as part of this ability's cost."
          test.extraDamage = (test.extraDamage || 0) + n;
        } else {
          // Words of Bast: "For each secret you spent, reveal 3 cards from
          // the top of the encounter deck. Choose and discard 1 non-peril,
          // non-Elite card among them, then return the rest to the top of
          // the encounter deck in any order."
          const top = inspectEncounters(s, 3 * n);
          if (!top.length) {
            log(s, "The encounter deck is empty: nothing is revealed.");
            break;
          }
          log(
            s,
            `Words of Bast reveals ${top.map((c) => card(c).name).join(", ")}.`,
          );
          const fits = [
            ...new Set(
              top.filter(
                (c) =>
                  !/\bPeril\./.test(card(c).text || "") &&
                  !card(c).traits?.includes("Elite"),
              ),
            ),
          ];
          const keep = (i: number) => {
            const rest = [...top];
            if (i >= 0) rest.splice(i, 1);
            return rest;
          };
          const order = (gone: number) => [
            eff("orderEncounters", {
              title: "Words of Bast",
              data: { rest: keep(gone), placed: [] },
            }),
          ];
          if (!fits.length) {
            log(s, "No non-peril, non-Elite card is revealed.");
            front(s, ...order(-1));
          } else
            choice(
              s,
              "Words of Bast",
              "Choose and discard 1 non-peril, non-Elite card among them.",
              fits.map((c) =>
                option(c, `Discard ${card(c).name}`, [
                  eff("bastDiscard", { code: c }),
                  ...order(top.indexOf(c)),
                ]),
              ),
            );
        }
        break;
      }
      case "bastDiscard": {
        const i = s.encounterDeck.indexOf(e.code!);
        if (i >= 0) {
          s.encounterDeck.splice(i, 1);
          s.encounterDiscard.push(e.code!);
          log(s, `Words of Bast discards ${card(e.code!).name}.`, "good");
        }
        break;
      }
      case "bastOrder": // Pending choices in older saves.
      case "orderEncounters": {
        // The revealed cards are taken off the top and put back one by one;
        // the first chosen ends on top.
        const rest = [...(e.data!.rest as string[])];
        const placed = [...(e.data!.placed as string[])];
        if (new Set(rest).size <= 1) {
          // The cards are still on top: replace them in the chosen order.
          const back = [...placed, ...rest];
          s.encounterDeck.splice(0, back.length, ...back);
          break;
        }
        const title = e.title || "Words of Bast";
        const place = (next: string[], left: string[]) => [
          eff("orderEncounters", {
            title,
            data: { rest: left, placed: [...placed, ...next] },
          }),
        ];
        choice(
          s,
          title,
          // The position is part of the question, so that two steps with
          // the same cards left never read alike. The ids are not bare card
          // codes: the cards were already revealed, so a step can be undone.
          `Return the cards to the encounter deck. Please choose card ${placed.length + 1} of ${placed.length + rest.length} from the top.${placed.length ? ` Already placed — ${placed.map((c) => card(c).name).join(", ")}.` : ""}`,
          [
            ...[...new Set(rest)].map((c) => {
              const left = [...rest];
              left.splice(left.indexOf(c), 1);
              const copies = rest.filter((x) => x === c).length;
              return option(
                `place-${c}`,
                `${card(c).name}${copies > 1 ? ` ×${copies}` : ""}`,
                place([c], left),
              );
            }),
            option(
              "keep-order",
              placed.length ? "Keep the remaining order" : "Keep this order",
              place(rest, []),
              rest.map((c) => card(c).name).join(" → "),
            ),
          ],
        );
        break;
      }
      case "unflappableHeal": {
        // Unflappable (1): "heal 2 horror from among cards you control."
        const amount = e.amount || 0;
        const cards = [
          ...(s.player.horror > 0
            ? [
                {
                  id: s.player.code,
                  code: s.player.code,
                  horror: s.player.horror,
                },
              ]
            : []),
          ...s.player.assets
            .filter((a) => a.horror > 0)
            .map((a) => ({ id: a.id, code: a.code, horror: a.horror })),
        ];
        if (!amount || !cards.length) break;
        const heal = (id: string, n: number) => [
          eff("healTarget", {
            target: id,
            amount: n,
            data: {
              then:
                amount - n > 0
                  ? [eff("unflappableHeal", { amount: amount - n })]
                  : [],
            },
          }),
        ];
        if (cards.length === 1)
          front(s, ...heal(cards[0].id, Math.min(amount, cards[0].horror)));
        else
          choice(
            s,
            "Unflappable",
            `Heal ${amount} horror from among cards you control, one at a time.`,
            cards.map((x) =>
              option(
                x.id,
                `${card(x.code).name} · ${x.horror} horror`,
                heal(x.id, 1),
              ),
            ),
          );
        break;
      }
      case "hypnoTest": {
        const en = activeEnemy(s, e.target);
        if (en && en.location === s.player.location)
          testStart(
            s,
            "parley",
            "intellect",
            enemyHealth(s, en) - en.damage,
            `Hypnotize · ${card(en.code).name}`,
            en.id,
            "60274",
            2,
          );
        break;
      }
      case "hypnotize": {
        // Hypnotize: "If you succeed, shuffle that enemy into the encounter
        // deck." A weakness enemy goes back to its owner's deck.
        const en = activeEnemy(s, e.id);
        if (!en) break;
        s.enemies = s.enemies.filter((x) => x.id !== en.id);
        const owner = en.owner && party(s).find((p) => p.code === en.owner);
        if (owner) {
          owner.deck.push({ id: en.id, code: en.code });
          shuffle(s, owner.deck);
          log(
            s,
            `${card(en.code).name} is shuffled into ${card(owner.code).name}’s deck.`,
            "good",
          );
        } else {
          s.encounterDeck.push(en.code);
          shuffle(s, s.encounterDeck);
          log(
            s,
            `${card(en.code).name} is shuffled into the encounter deck.`,
            "good",
          );
        }
        break;
      }
      case "psycho3": {
        // Psychoanalysis (3): "each investigator at your location reveals the
        // top 3 cards of their deck, draws 1 of those cards, shuffles the
        // remaining cards into their deck, and heals 2 horror."
        const who = s.player;
        const top = who.deck.slice(0, 3);
        const heal = eff("healTarget", {
          actor: String(e.source),
          target: who.code,
          amount: 2,
        });
        if (!top.length) {
          log(
            s,
            `${card(who.code).name}’s deck is empty: nothing is revealed.`,
          );
          front(s, heal);
          break;
        }
        log(
          s,
          `Psychoanalysis reveals the top of ${card(who.code).name}’s deck: ${top.map((c) => card(c.code).name).join(", ")}.`,
        );
        choice(
          s,
          "Psychoanalysis",
          `${card(who.code).name} draws 1 revealed card, shuffles the rest into the deck and heals 2 horror.`,
          [...new Map(top.map((c) => [c.code, c])).values()].map((c) =>
            option(c.id, `Draw ${card(c.code).name}`, [
              eff("searchDraw", { actor: who.code, id: c.id }),
              heal,
            ]),
          ),
        );
        break;
      }
      case "communeTest": {
        if (s.player.status !== "active") break;
        testStart(
          s,
          "investigate",
          "intellect",
          Math.max(
            0,
            (card(s.player.location).shroud || 0) - location(s).reduction,
          ),
          "Commune with the Cosmos",
          s.player.location,
          "60282",
          2,
        );
        break;
      }
      case "autopsy": {
        const a = asset(s, e.id);
        if (!a || a.exhausted || s.player.status !== "active") break;
        choice(
          s,
          "Autopsy Report",
          `After an enemy at your location is defeated, you may exhaust Autopsy Report to investigate your location with +${e.amount || 0} intellect.`,
          [
            option("investigate", `Investigate · +${e.amount || 0} intellect`, [
              eff("autopsyTest", { id: a.id, amount: e.amount }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "autopsyTest": {
        const a = asset(s, e.id);
        if (!a) break;
        a.exhausted = true;
        testStart(
          s,
          "investigate",
          "intellect",
          Math.max(
            0,
            (card(s.player.location).shroud || 0) - location(s).reduction,
          ),
          `Autopsy Report · investigate ${card(s.player.location).name}`,
          s.player.location,
          a.id,
          e.amount || 0,
        );
        break;
      }
      case "singTest": {
        const en = activeEnemy(s, e.target);
        if (en && en.location === s.player.location)
          testStart(
            s,
            "parley",
            "combat",
            enemyHealth(s, en) - en.damage,
            `“Make ’em sing” · ${card(en.code).name}`,
            en.id,
            "60160",
          );
        break;
      }
      case "finish":
        finish(s, e.source!);
        break;
    }
    sweepAttachments(s);
    blackFan(s);
    presentEffect(s, before, e);
  }
  if (
    !s.queue.length &&
    !s.event &&
    !s.test &&
    !s.decision &&
    !s.window &&
    s.status === "playing" &&
    s.phase === "investigation" &&
    survivors(s).some((p) => p.code === s.turnInvestigator && !p.turnEnded)
  )
    focus(s, s.turnInvestigator);
}
/** University Archivist left play: its extra hand slot may be over-full. */
function handSlotCheck(s: GameState, owner: Investigator) {
  const held = owner.assets.find(
    (a) => card(a.code).slot?.replace(/ x\d+$/, "") === "Hand",
  );
  if (!held) return;
  const check = eff("checkSlots", { actor: owner.code, code: held.code });
  // Discarded to make room for an incoming card: that card enters first, so
  // a second Archivist keeps the third Tome in play (Grimoire, "Slots").
  if (s.queue[0]?.kind === "equip") s.queue.splice(1, 0, check);
  else front(s, check);
}
function makeRoom(
  s: GameState,
  code: string,
  continuation: Effect,
  incoming = true,
) {
  const def = card(code);
  const slot = def.slot?.replace(/ x\d+$/, "");
  if (!slot) return false;
  const occupied = (code: string) =>
    Number(/ x(\d+)$/.exec(card(code).slot || "")?.[1] || 1);
  // Sacrificial Doll: "While you have 3 or fewer remaining health, Sacrificial
  // Doll does not take up a hand slot."
  const dollFree = health(s) - s.player.damage <= 3;
  if (code === "60458" && dollFree) return false;
  const conflicts = slot
    ? s.player.assets.filter(
        (a) =>
          card(a.code).slot?.replace(/ x\d+$/, "") === slot &&
          a.code !== C(115) &&
          !(a.code === "60458" && dollFree),
      )
    : [];
  // University Archivist: "You have 1 additional hand slot, which can only be
  // used to hold a Tome asset."
  const tomes = [...conflicts.map((a) => a.code), ...(incoming ? [code] : [])]
    .filter((c) => hasTrait(c, "Tome"))
    .reduce((n, c) => n + occupied(c), 0);
  // Arcane Enlightenment gives the same extra Tome hand slot.
  const archivists = s.player.assets.filter((a) =>
    ["60260", "60205"].includes(a.code),
  ).length;
  // Familiar Spirit: "You have 1 additional arcane slot, which can only be
  // used to hold a Spell asset."
  const spells = [...conflicts.map((a) => a.code), ...(incoming ? [code] : [])]
    .filter((c) => hasTrait(c, "Spell"))
    .reduce((n, c) => n + occupied(c), 0);
  const spirits = s.player.assets.filter((a) => a.code === "60410").length;
  // Protective Vest (4): "You have 1 additional hand slot, which may only be
  // used to hold a Firearm asset."
  const firearms = [
    ...conflicts.map((a) => a.code),
    ...(incoming ? [code] : []),
  ]
    .filter((c) => isFirearm(c))
    .reduce((n, c) => n + occupied(c), 0);
  const vests = s.player.assets.filter((a) => a.code === "60181").length;
  const cap =
    slot === "Hand"
      ? 2 + Math.min(archivists, tomes) + Math.min(vests, firearms)
      : slot === "Arcane"
        ? 2 +
          Math.min(spirits, spells) +
          // Arcane Experience: "You have 1 additional arcane slot."
          s.player.assets.filter((a) => a.code === "60478").length
        : 1;
  const threatSlots = s.player.threats
    .filter((c) => card(c).slot?.replace(/ x\d+$/, "") === slot)
    .reduce((n, c) => n + occupied(c), 0);
  if (
    conflicts.length &&
    conflicts.reduce((n, a) => n + occupied(a.code), 0) +
      threatSlots +
      (incoming ? occupied(code) : 0) >
      cap
  ) {
    choice(
      s,
      `Make room for ${def.name}`,
      `${def.name} needs ${occupied(code)} ${slot.toLowerCase()} slot${occupied(code) === 1 ? "" : "s"}. Discard an asset to make room.`,
      conflicts.map((a) =>
        option(a.id, `Replace ${card(a.code).name}`, [
          eff("discardAsset", { id: a.id }),
          continuation,
        ]),
      ),
    );
    return true;
  }
  return false;
}
function equip(s: GameState, id: string, extraUses = 0) {
  const c = handCard(s, id);
  if (!c) return;
  const def = card(c.code);
  if (makeRoom(s, c.code, eff("equip", { id, amount: extraUses }))) return;
  removeHand(s, id, false);
  const uses = printedUses(c.code) + extraUses;
  s.player.assets.push({ ...c, exhausted: false, uses, damage: 0, horror: 0 });
  log(
    s,
    extraUses
      ? `Played ${def.name} with ${extraUses} additional ${usesKind(c.code) || "uses"}.`
      : `Played ${def.name}.`,
    "good",
  );
  if (c.code === C(32) || c.code === "60212")
    front(s, eff("optionalDraw", { title: "Laboratory Assistant", amount: 2 }));
  if (c.code === "60159") front(s, eff("vestSearch"));
  // Protective Vest (4): "Search the top 9 cards of your deck for a Firearm
  // or Upgrade card and add it to your hand."
  if (c.code === "60181")
    front(
      s,
      eff("searchFind", {
        code: "60181",
        data: { trait: "Firearm|Upgrade", top: 9 },
      }),
    );
  if (c.code === "60258") front(s, eff("studentHeal"));
  if (c.code === "60260") front(s, eff("archivistSearch"));
  // Mirror Form marks the card it put into play; the mark leaves with it.
  if (s.player.flags[`mirror_${c.id}`]) {
    delete s.player.flags[`mirror_${c.id}`];
    s.player.assets.at(-1)!.mirrored = true;
  }
  // Randall Cho: "After Randall Cho enters play".
  if (c.code === "60102") front(s, eff("randall"));
  // Arcane Initiate: "Forced - After Arcane Initiate enters play: Place 1
  // doom on it."
  if (c.code === "60455") {
    s.player.assets.at(-1)!.doom = 1;
    log(s, "Arcane Initiate enters play with 1 doom on it.", "bad");
  }
  if (s.player.code === C(10) && !s.player.flags.dexter)
    ordered(s, "Choose reaction order", [
      group("Dexter Drake · a magician’s trick", [eff("dexter", { id: c.id })]),
    ]);
}
/** Begin an attack whose costs are paid, with the weapon's printed bonus. */
function startFight(
  s: GameState,
  en: Enemy,
  a?: Asset,
  ignoreRetaliate = false,
  skill?: Skill,
) {
  const weapon = a && WEAPONS[a.code];
  let bonus = weapon?.bonus || 0;
  // Extended Barrel: "You get +1 skill value while attacking with attached
  // asset."
  if (a)
    bonus += s.player.assets.filter(
      (x) => x.code === "60172" && x.attachedTo === a.id,
    ).length;
  // Iron Sights: "+3 skill value the next time you fight using attached
  // asset this turn." Two copies on one Firearm each add their own +3.
  const aimed = a ? Number(s.player.flags[`sights_${a.id}`] || 0) : 0;
  if (a && aimed) {
    delete s.player.flags[`sights_${a.id}`];
    bonus += aimed;
    log(
      s,
      `Iron Sights: +${aimed} skill value for this attack with ${card(a.code).name}.`,
    );
  }
  const test = testStart(
    s,
    "fight",
    skill || weapon?.skill || "combat",
    card(en.code).enemy_fight || 0,
    `Fight ${card(en.code).name}`,
    en.id,
    a?.id,
    bonus,
  );
  if (ignoreRetaliate || weapon?.ignoreRetaliate) test.ignoreRetaliate = true;
  // Polished Cane: "Add your agility to your combat for this attack."
  if (weapon?.ability === "cane") test.addedSkill = "agility";
  // Ritual Dagger: "Add your [willpower] to your [combat] for this attack."
  if (weapon?.ability === "dagger") test.addedSkill = "willpower";
  return test;
}
function perform(s: GameState, e: Effect) {
  const target = e.target,
    source = e.source;
  switch (e.title) {
    case "resource":
      s.player.resources++;
      log(s, "Gained 1 resource.");
      break;
    case "draw":
      draw(s);
      break;
    case "move":
      move(s, target!);
      break;
    case "investigate": {
      const l = s.locations.find(
        (l) => l.code === (target || s.player.location),
      )!;
      const a = asset(s, source);
      const tool = a && TOOLS[a.code];
      if (a && tool?.skill === "choice") {
        if (tool.spendOnUse) a.uses--;
        front(s, eff("chooseKitSkill", { id: a.id, target: l.code }));
        break;
      }
      if (a && tool?.ability === "set") {
        front(
          s,
          eff("pharaohSecrets", { id: a.id, target: l.code, title: "set" }),
        );
        break;
      }
      if (a && tool) {
        if (tool.spendOnUse) spendSecret(s, a);
        if (tool.exhausts) a.exhausted = true;
      }
      const test = testStart(
        s,
        "investigate",
        tool && tool.skill !== "choice" ? tool.skill : "intellect",
        // Old Compass: "Your location gets -1 shroud for this investigation."
        (card(l.code).shroud || 0) -
          l.reduction -
          (tool?.ability === "compass" ? 1 : 0) -
          // Old Keyring: "Your location gets -2 shroud."
          (tool?.ability === "keyring" ? 2 : 0),
        `Investigate ${card(l.code).name}`,
        l.code,
        source,
        tool?.bonus || 0,
      );
      // Lockpicks: "Add your agility to your intellect for this test."
      if (tool?.ability === "lockpicks") test.addedSkill = "agility";
      break;
    }
    case "fight": {
      const en = activeEnemy(s, target);
      if (!en) break;
      const a = asset(s, source);
      const weapon = a && WEAPONS[a.code];
      // Dread Curse of Azathoth: "Place 1 doom on Dread Curse of Azathoth".
      if (a && weapon?.ability === "azathoth") {
        a.doom = (a.doom || 0) + 1;
        log(s, "Dread Curse of Azathoth: 1 doom is placed on it.", "bad");
      }
      if (a && weapon?.ability === "ra") {
        front(
          s,
          eff("pharaohSecrets", { id: a.id, target: en.id, title: "ra" }),
        );
        break;
      }
      if (a && (weapon?.uses === "ammo" || weapon?.spendOnUse)) a.uses--;
      if (a && weapon?.exhausts) a.exhausted = true;
      if (a && weapon?.ability === "cleaver") {
        front(s, eff("cleaverBonus", { id: a.id, target: en.id }));
        break;
      }
      // Pocketknife: "Fight (combat or agility)."
      if (a && weapon?.ability === "pocketknife") {
        const skill = e.data?.skill as Skill | undefined;
        if (skill) startFight(s, en, a, false, skill);
        else
          choice(
            s,
            "Pocketknife",
            "Choose the skill for this attack.",
            (["combat", "agility"] as Skill[]).map((x) =>
              option(x, `${x} (${stats(s, x, "fight")})`, [
                eff("perform", {
                  title: "fight",
                  target: en.id,
                  source: a.id,
                  data: { skill: x },
                }),
              ]),
            ),
          );
        break;
      }
      // Becky: "When you trigger the above ability, exhaust Becky: This attack
      // ignores the aloof and retaliate keywords." Against an unengaged aloof
      // enemy (Pay Your Dues) it must be used; otherwise it is asked only when
      // the target is ready and has retaliate.
      if (
        a &&
        weapon?.ability === "becky" &&
        !a.exhausted &&
        en.aloof &&
        !en.engaged
      ) {
        a.exhausted = true;
        log(s, "Becky is exhausted: this attack ignores the aloof keyword.");
        startFight(s, en, a, true);
        break;
      }
      if (
        a &&
        weapon?.ability === "becky" &&
        !a.exhausted &&
        !en.exhausted &&
        card(en.code).text?.includes("Retaliate")
      ) {
        front(s, eff("beckyAim", { id: a.id, target: en.id }));
        break;
      }
      startFight(s, en, a);
      break;
    }
    case "evade": {
      const en = activeEnemy(s, target);
      // Ineffable Truth: "Spend 1 charge: Evade."
      const truth = asset(s, source);
      if (en && truth?.code === "60409") truth.uses--;
      const evasion =
        en &&
        testStart(
          s,
          "evade",
          // Shadowmeld: "Evade (willpower)."
          ["60461", "60482", "60409"].includes(asset(s, source)?.code || "")
            ? "willpower"
            : "agility",
          card(en.code).enemy_evade || 0,
          `Evade ${card(en.code).name}`,
          en.id,
          source,
          source === "cracks"
            ? Math.min(3, s.player.clues)
            : source === "60271"
              ? 3
              : asset(s, source)?.code === "60482"
                ? 2
                : source === "60262" || source === "60366"
                  ? 2
                  : source === "60564"
                    ? 1
                    : source === "60576"
                      ? 2
                      : 0,
        );
      // Slip Away: "Add your [intellect] to your skill value for this
      // evasion attempt."
      if (evasion && source === "60314") evasion.addedSkill = "intellect";
      // Quick Exit (2): "Add your [willpower] to your [agility] for this
      // test."
      if (evasion && source === "60377") evasion.addedSkill = "willpower";
      break;
    }
    case "engage": {
      const en = activeEnemy(s, target);
      if (en) {
        const enters = en.location !== s.player.location;
        en.engaged = true;
        en.engagedWith = s.player.code;
        en.location = s.player.location;
        if (enters) {
          front(s, eff("gatherIntel"));
          enemyEntered(s, s.player.location, en.id);
        }
        log(s, `Engaged ${card(en.code).name}.`);
        front(s, eff("hunterInstinct"));
      }
      break;
    }
    case "parley":
      testStart(s, "parley", "intellect", 2, "Calm the Bystander", target);
      break;
    case "extinguish":
      testStart(
        s,
        "extinguish",
        "agility",
        3,
        "Extinguish Fire!",
        s.player.location,
      );
      break;
    case "rest":
      s.player.flags.game_dormRest = true;
      log(s, "Rested in the dormitories: heal 1 damage and 1 horror.", "good");
      front(s, eff("heal", { damage: 1, horror: 1 }));
      break;
    case "library":
      s.player.flags.game_library = true;
      draw(s, 3);
      break;
    case "removeThreat":
      front(
        s,
        eff("removeThreat", { code: target, actor: source || s.player.code }),
      );
      break;
    case "resign":
      elimination(s, "resigned");
      break;
    case "clueDamage":
      front(
        s,
        eff("payGroup", { amount: partySize(s) }),
        eff("enemyDamage", { id: target, amount: partySize(s) }),
      );
      break;
    case "olivier":
      has(s, C(46))!.exhausted = true;
      move(s, target!);
      break;
    case "wrench": {
      has(s, C(2))!.exhausted = true;
      const en = activeEnemy(s, target)!;
      en.engaged = true;
      en.engagedWith = s.player.code;
      front(s, eff("hunterInstinct"), eff("attack", { id: en.id }));
      break;
    }
    case "charm": {
      const charm = has(s, C(61))!;
      charm.exhausted = true;
      charm.uses--;
      front(s, eff("charmSource", { source: target }));
      break;
    }
    case "necronomicon":
      testStart(
        s,
        "necronomicon",
        "willpower",
        5,
        "The Necronomicon",
        C(12),
        C(12),
      );
      break;
    case "jumpsuit": {
      discardAsset(s, has(s, C(75))!.id);
      const eligible = s.player.discard.filter(
        (c) =>
          card(c.code).type_code === "asset" &&
          /Tool|Weapon/.test(card(c.code).traits || ""),
      );
      choice(
        s,
        "Jumpsuit",
        "Recover a Tool or Weapon from your discard pile.",
        eligible.map((c) =>
          option(c.id, card(c.code).name, [eff("recover", { id: c.id })]),
        ),
      );
      break;
    }
    case "fame": {
      // Fame: "Spend 1 renown: Parley. Gain 2 resources."
      const a = asset(s, target);
      if (!a) break;
      s.player.resources += 2;
      log(s, "Fame: gain 2 resources.", "good");
      useSupply(s, a);
      break;
    }
    case "grapevine": {
      // The Grapevine: "Spend 1 rumor and exhaust: Parley. Choose an enemy at a
      // revealed location up to 2 connections away. Move (one location at a
      // time) along the shortest path to that enemy's location and engage it."
      const a = asset(s, target);
      if (!a) break;
      const code = a.code;
      a.exhausted = true;
      useSupply(s, a);
      // The Grapevine (2): "... and engage it. Draw 1 card."
      front(
        s,
        eff("grapevineMove", { target: source }),
        ...(code === "60374" ? [eff("draw")] : []),
      );
      break;
    }
    case "psychology": {
      // Experimental Psychology: "[action]: Test intellect (2). If you
      // succeed, heal 1 horror from an investigator or Ally asset."
      const a = asset(s, target);
      if (a)
        testStart(
          s,
          "ability",
          "intellect",
          2,
          "Experimental Psychology",
          undefined,
          a.id,
        );
      break;
    }
    case "scroll": {
      const a = asset(s, target);
      if (!a) break;
      spendSecret(s, a);
      a.exhausted = true;
      front(s, eff("scrollTarget", { id: a.id }));
      break;
    }
    case "rations": {
      const a = asset(s, target);
      if (!a) break;
      const heal = (id: string) => [
        eff("exhaust", { id: a.id }),
        eff("supply", { id: a.id }),
        eff("healDamage", { target: id, amount: 1 }),
      ];
      const fits = rationTargets(s);
      if (fits.length === 1) front(s, ...heal(fits[0].id));
      else
        choice(
          s,
          "Extra Rations",
          "Heal 1 damage from your investigator or an Ally asset you control.",
          fits.map((x) =>
            option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
          ),
        );
      break;
    }
    case "canteen": {
      // Canteen: "Spend 1 supply and exhaust Canteen: Heal 2 horror."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      a.uses--;
      front(s, eff("healTarget", { target: s.player.code, amount: 2 }));
      break;
    }
    case "longbow": {
      // Longbow: "[action]: Replenish 1 arrow on Longbow."
      const a = asset(s, target);
      if (!a) break;
      a.uses = Math.min(printedUses(a.code), a.uses + 1);
      log(s, "Longbow: 1 arrow is replenished.");
      break;
    }
    case "winchester": {
      const a = asset(s, source);
      const en = activeEnemy(s, target);
      if (!a || !en) break;
      discardAsset(s, a.id);
      testStart(
        s,
        "fight",
        "combat",
        card(en.code).enemy_fight || 0,
        `Winchester Model 52 · fight ${card(en.code).name}`,
        en.id,
        "winchester",
        3,
      );
      break;
    }
    case "wellReady": {
      // Well Connected: "Spend 2 resources: Ready Well Connected. (Limit
      // once per round.)"
      const a = asset(s, target);
      if (!a) break;
      spend(s, 2);
      a.exhausted = false;
      s.player.flags.wellReady = true;
      log(s, "Well Connected is readied for 2 resources.");
      break;
    }
    case "magnify": {
      // Magnifying Glass (1): "If there are no clues on your location:
      // Return Magnifying Glass to your hand."
      const a = asset(s, target);
      if (!a) break;
      s.player.assets = s.player.assets.filter((x) => x.id !== a.id);
      s.player.hand.push({ id: a.id, code: a.code });
      log(s, "Magnifying Glass returns to your hand.");
      break;
    }
    case "bast": {
      const a = asset(s, target);
      if (a) front(s, eff("pharaohSecrets", { id: a.id, title: "bast" }));
      break;
    }
    case "occultRecords": {
      const a = asset(s, target);
      if (!a) break;
      spendSecret(s, a);
      a.exhausted = true;
      front(s, eff("occultTarget"));
      break;
    }
    case "grandmere": {
      // Grand-Mère's Charm: "Take 1 direct damage and exhaust Grand-Mère's
      // Charm: Replenish 1 charge on an asset at your location."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(
        s,
        eff("damage", { damage: 1, direct: true, source: "60452" }),
        eff("grandmereTarget"),
      );
      break;
    }
    case "initiate": {
      // Arcane Initiate: "Search the top 3 cards of your deck for a Spell card
      // and draw it. Shuffle your deck."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(
        s,
        eff("searchFind", {
          code: "60455",
          data: { trait: "Spell", draw: true, top: 3 },
        }),
      );
      break;
    }
    case "bowl": {
      // Offering Bowl: "Spend 1 offering and exhaust Offering Bowl: Take 1
      // damage and gain 2 resources."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      useSupply(s, a);
      front(
        s,
        eff("damage", { damage: 1, source: "60456" }),
        eff("gain", { amount: 2 }),
      );
      break;
    }
    case "raven": {
      // Mysterious Raven: "Discard Mysterious Raven and take 1 horror:
      // Discover 1 clue at your location."
      const a = asset(s, target);
      if (!a) break;
      discardAsset(s, a.id);
      front(
        s,
        eff("damage", { horror: 1, source: "60509" }),
        eff("discover", { amount: 1 }),
      );
      break;
    }
    case "lonnie": {
      // Lonnie Ritter: "Exhaust Lonnie Ritter and spend 1 resource: Choose an
      // Item asset controlled by an investigator at your location. Heal 1
      // damage from that asset and 1 horror from Lonnie Ritter."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      spend(s, 1);
      const items = lonnieItems(s);
      const fix = (id: string) => [
        eff("healAsset", { id, damage: 1 }),
        eff("healAsset", { id: a.id, horror: 1 }),
      ];
      if (items.length === 1) front(s, ...fix(items[0].id));
      else
        choice(
          s,
          "Lonnie Ritter",
          "Heal 1 damage from an Item asset at your location.",
          items.map((x) =>
            option(
              x.id,
              `${card(x.code).name} · ${x.damage} damage`,
              fix(x.id),
            ),
          ),
        );
      break;
    }
    case "encyclopedia":
    case "feedMind":
    case "forbiddenTome": {
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      useSupply(s, a);
      if (e.title === "encyclopedia") front(s, eff("encyTarget"));
      else if (e.title === "feedMind")
        testStart(
          s,
          "ability",
          "intellect",
          1,
          "Feed the Mind",
          undefined,
          a.id,
        );
      else
        front(
          s,
          eff("drawOne", { amount: 1 }),
          eff("tomeTranslate", { id: a.id }),
        );
      break;
    }
    case "relentless": {
      // Relentless: "Discard Relentless: Gain resources equal to the amount
      // of damage on it."
      const a = asset(s, target);
      if (!a) break;
      const gain = a.damage;
      discardAsset(s, a.id);
      front(s, eff("gain", { amount: gain }));
      break;
    }
    case "loner": {
      // Loner: "During your turn, exhaust Loner: Move to an empty connecting
      // location."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(s, eff("lonerMove"));
      break;
    }
    case "guinee":
      // Called to Guinée: "Choose and discard 3 cards from your hand: Discard
      // Called to Guinée."
      front(
        s,
        eff("discardChoice", { amount: 3, title: "Called to Guinée" }),
        eff("removeThreat", { code: "60453" }),
      );
      break;
    case "tommy": {
      // Tommy Muldoon: "Play a Firearm asset from your hand, paying its cost.
      // It enters play with 2 additional ammo on it."
      const c = handCard(s, target);
      if (!c) break;
      if (s.player.resources < (card(c.code).cost || 0)) {
        log(
          s,
          `${card(s.player.code).name} can no longer pay for ${card(c.code).name}. It stays in hand.`,
          "bad",
        );
        break;
      }
      spend(s, card(c.code).cost || 0);
      equip(s, c.id, 2);
      break;
    }
    case "ironSights": {
      const sights = asset(s, target);
      const host = asset(s, sights?.attachedTo);
      if (!sights || !host) break;
      sights.exhausted = true;
      s.player.flags[`sights_${host.id}`] =
        Number(s.player.flags[`sights_${host.id}`] || 0) + 3;
      log(
        s,
        `Iron Sights: +3 skill value the next time you fight using ${card(host.code).name} this turn.`,
      );
      break;
    }
    case "customGrip": {
      const grip = asset(s, target);
      const host = asset(s, grip?.attachedTo);
      if (!grip) break;
      discardAsset(s, grip.id);
      if (host) front(s, eff("returnAsset", { id: host.id }), eff("gripPlay"));
      break;
    }
    case "play": {
      const c = handCard(s, target);
      if (!c) break;
      const def = card(c.code);
      if (def.type_code === "asset") {
        equip(s, c.id);
        break;
      }
      if (FIREARM_UPGRADES.has(c.code)) {
        // Custom Grip and Iron Sights stay in play, attached to a Firearm.
        const hosts = s.player.assets.filter((a) => isFirearm(a.code));
        if (hosts.length > 1)
          choice(
            s,
            def.name,
            "Attach to a Firearm asset you control.",
            hosts.map((a) =>
              option(a.id, `${card(a.code).name} · ${a.uses} ammo`, [
                eff("attach", { id: c.id, target: a.id }),
              ]),
            ),
          );
        else front(s, eff("attach", { id: c.id, target: hosts[0]?.id }));
        break;
      }
      if (c.code === C(64)) {
        // Premonition stays in play with a random token sealed on it.
        removeHand(s, c.id, false);
        const index = Math.floor(random(s) * s.bag.length);
        const [token] = s.bag.splice(index, 1);
        s.player.assets.push({
          ...c,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          sealed: token,
        });
        log(
          s,
          `Premonition seals the ${token.replaceAll("_", " ")} token. It is revealed instead of the next chaos token.`,
        );
        break;
      }
      // Miguel's Knapsack: "When you play an event, exhaust Miguel's
      // Knapsack: Either play that event at a connecting location as if you
      // were at that location, or draw 1 card."
      const knapsack = s.player.assets.find(
        (a) => a.code === "60552" && !a.exhausted,
      );
      if (knapsack && !e.data?.knapsack) {
        const again = (at?: string) =>
          eff("perform", {
            title: "play",
            target: c.id,
            source: at,
            data: { knapsack: true },
          });
        const exhaust = eff("exhaust", { id: knapsack.id });
        choice(
          s,
          "Miguel’s Knapsack",
          `You play ${def.name}. Exhaust Miguel’s Knapsack to play it at a connecting location or to draw 1 card?`,
          [
            ...(ATTACH_EVENTS.has(c.code)
              ? availableConnections(s)
                  .filter((at) => !attachBlocked(s, at, c.code))
                  .map((at) =>
                    option(at, `Play it at ${card(at).name}`, [
                      exhaust,
                      again(at),
                    ]),
                  )
              : []),
            // When this location already holds one, only a connecting
            // location can take it.
            ...(ATTACH_EVENTS.has(c.code) &&
            attachBlocked(s, s.player.location, c.code)
              ? []
              : [
                  option("draw", "Draw 1 card", [
                    exhaust,
                    eff("draw"),
                    again(),
                  ]),
                  option("skip", "Decline", [again()]),
                ]),
          ],
        );
        break;
      }
      if (ATTACH_EVENTS.has(c.code)) {
        // "Attach to your location."
        const at = source || s.player.location;
        const l = s.locations.find((x) => x.code === at)!;
        removeHand(s, c.id, false);
        (l.attached ||= []).push({
          id: c.id,
          code: c.code,
          owner: s.player.code,
          exhausted: false,
        });
        log(s, `${def.name} is attached to ${card(at).name}.`);
        break;
      }
      enterLimbo(s, c.id);
      front(
        s,
        ...daggerOffer(s, c.id),
        eff("finishLimbo", { data: { ids: [c.id] } }),
      );
      log(s, `Played ${def.name}.`);
      switch (c.code) {
        case "12011":
          front(s, eff("nextTrick"));
          break;
        case "12066":
          front(
            s,
            eff("cosmosDoom"),
            eff("discover", { amount: 1 }),
            eff("cosmosClue"),
          );
          break;
        case "12089":
          s.player.resources += 3;
          break;
        case "12005":
          s.player.resources += 2;
          front(s, eff("intuitionHeal"));
          break;
        case "12038":
          discover(s, 1);
          break;
        case "12024":
          discover(
            s,
            s.enemies.some((e) => e.location === s.player.location) ? 2 : 1,
          );
          break;
        case "12023":
          front(s, eff("search"));
          break;
        case "12037": {
          const ens = engaged(s);
          if (ens.length === 1)
            front(
              s,
              eff("perform", {
                title: "evade",
                target: ens[0].id,
                source: "cracks",
              }),
            );
          else
            choice(
              s,
              "Through the Cracks",
              "Choose an engaged enemy to evade.",
              ens.map((en) =>
                option(en.id, card(en.code).name, [
                  eff("perform", {
                    title: "evade",
                    target: en.id,
                    source: "cracks",
                  }),
                ]),
              ),
            );
          break;
        }
        case "12050": {
          const test = testStart(
            s,
            "investigate",
            "intellect",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Breaking and Entering",
            s.player.location,
            "breaking",
          );
          test.addedSkill = "agility";
          break;
        }
        case "12051":
          front(s, eff("paintTown"));
          break;
        case "12052":
          front(s, eff("prestidigitation"));
          break;
        case "12079":
          choice(
            s,
            "Shove off!",
            "Choose an engaged enemy to evade.",
            engaged(s).map((en) =>
              option(en.id, card(en.code).name, [
                eff("perform", {
                  title: "evade",
                  target: en.id,
                  source: "shove",
                }),
              ]),
            ),
          );
          break;
        case "12006":
          break;
        case "60160": {
          const here = s.enemies.filter(
            (en) => en.location === s.player.location && !immune(en.code),
          );
          if (here.length === 1)
            front(s, eff("singTest", { target: here[0].id }));
          else if (here.length > 1)
            choice(
              s,
              "“Make ’em sing”",
              "Choose an enemy at your location. Test combat against its remaining health.",
              here.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · combat (${enemyHealth(s, en) - en.damage})`,
                  [eff("singTest", { target: en.id })],
                ),
              ),
            );
          break;
        }
        case "60164":
          front(s, eff("fitnessMove"));
          break;
        case "60174":
          // Physical Fitness (2): "After this move, heal 3 damage."
          front(s, eff("fitnessMove", { amount: 3 }));
          break;
        case "60173":
          s.player.flags.onTheBeat = Number(s.player.flags.onTheBeat || 0) + 1;
          log(
            s,
            "On the Beat: +3 skill value while investigating or parleying this turn.",
            "good",
          );
          break;
        case "60175":
          front(s, eff("reload", { amount: 5 }));
          break;
        case "60179":
          testStart(
            s,
            "investigate",
            "intellect",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Stakeout",
            s.player.location,
            "60179",
            3,
          );
          break;
        case "60261":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60261",
              skill: "intellect",
              amount: 1,
            }),
          );
          break;
        case "60262": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60262" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Unflappable",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60263":
          draw(s, 3);
          break;
        case "60273":
          // Caustic Reaction (2): "You get +2 [intellect] and deal +1 damage
          // for this attack."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60273",
              skill: "intellect",
              amount: 2,
              data: { extra: 1 },
            }),
          );
          break;
        case "60271": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60271" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Unflappable",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60274": {
          const fits = hypnoTargets(s);
          const test = (id: string) => [eff("hypnoTest", { target: id })];
          if (fits.length === 1) front(s, ...test(fits[0].id));
          else
            choice(
              s,
              "Hypnotize",
              "Choose a non-Elite enemy at your location. The difficulty is its remaining health.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · intellect (${enemyHealth(s, en) - en.damage})`,
                  test(en.id),
                ),
              ),
            );
          break;
        }
        case "60278":
          // One at a time, starting with the investigator who plays it.
          front(
            s,
            ...survivors(s)
              .filter((p) => p.location === s.player.location)
              .sort(
                (a, b) =>
                  Number(b.code === s.player.code) -
                  Number(a.code === s.player.code),
              )
              .map((p) =>
                eff("psycho3", { actor: p.code, source: s.player.code }),
              ),
          );
          break;
        case "60282":
          // Commune with the Cosmos: "When you play Commune with the Cosmos,
          // you may take up to 3 horror."
          choice(
            s,
            "Commune with the Cosmos",
            "You may take up to 3 horror. If you succeed, discover 1 additional clue for each horror on you (to a maximum of 4).",
            [0, 1, 2, 3].map((n) =>
              option(
                String(n),
                n ? `Take ${n} horror` : "Take no horror",
                [
                  ...(n ? [eff("damage", { horror: n, source: "60282" })] : []),
                  eff("communeTest"),
                ],
                `${s.player.horror + n} horror on you`,
              ),
            ),
          );
          break;
        case "60264": {
          const here = survivors(s).filter(
            (p) => p.location === s.player.location,
          );
          const reveal = (code: string) => [
            eff("psychoReveal", { actor: code, source: s.player.code }),
          ];
          if (here.length === 1) front(s, ...reveal(here[0].code));
          else
            choice(
              s,
              "Psychoanalysis",
              "Choose an investigator at your location. Reveal the top 3 cards of their deck.",
              here.map((p) =>
                option(p.code, card(p.code).name, reveal(p.code)),
              ),
            );
          break;
        }
        case "60265": {
          const here = s.enemies.filter(
            (en) => en.location === s.player.location,
          );
          const calm = (id: string) => [eff("deEscalate", { target: id })];
          if (here.length === 1) front(s, ...calm(here[0].id));
          else
            choice(
              s,
              "De-Escalate",
              "Choose an enemy at your location. Heal horror equal to its horror value.",
              here.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.code).enemy_horror || 0} horror`,
                  calm(en.id),
                ),
              ),
            );
          break;
        }
        case "60266":
          front(s, eff("truthsCost", { data: { ids: [] } }));
          break;
        case "60364":
          testStart(
            s,
            "investigate",
            "intellect",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Clean Sweep",
            s.player.location,
            "60364",
            2,
          );
          break;
        case "60365": {
          const fits = duesTargets(s);
          const pay = (id: string) => [eff("dues", { target: id })];
          if (fits.length === 1) front(s, ...pay(fits[0].id));
          else
            choice(
              s,
              "Pay Your Dues",
              "Choose a non-Elite enemy at your location. X is its remaining health.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · X = ${enemyHealth(s, en) - en.damage}`,
                  pay(en.id),
                ),
              ),
            );
          break;
        }
        case "60366": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60366" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Quick Exit",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60367":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60367",
              skill: "combat",
              amount: 2,
            }),
          );
          break;
        case "60483":
          // Bend Blood: "Fight ([willpower]). You get +3 [willpower] and deal
          // +1 damage for this attack."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60483",
              skill: "willpower",
              amount: 3,
              data: { extra: 1 },
            }),
          );
          break;
        case "60378":
          // A Sudden Fall (2): "Fight ([agility]). Add your [combat] to your
          // [agility] for this test."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60378",
              skill: "agility",
              amount: 0,
              data: { added: "combat" },
            }),
          );
          break;
        case "60377": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60377" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Quick Exit",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60376": {
          // Clean Sweep (2): "Investigate ([agility]). Add your [intellect]
          // to your [agility] for this test."
          const test = testStart(
            s,
            "investigate",
            "agility",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Clean Sweep",
            s.player.location,
            "60376",
          );
          test.addedSkill = "intellect";
          break;
        }
        case "60512":
          s.player.flags.willToSurvive = true;
          log(
            s,
            "Will to Survive: no chaos token for the next test this turn.",
            "good",
          );
          break;
        case "60413": {
          // Astral Travel: "Move to any revealed location and reveal a random
          // token from the chaos bag."
          const places = s.locations.filter(
            (l) => l.active && l.revealed && l.code !== s.player.location,
          );
          choice(
            s,
            "Astral Travel",
            "Move to any revealed location.",
            places.map((l) =>
              option(l.code, card(l.code).name, [
                eff("move", { target: l.code }),
                eff("astralToken"),
              ]),
            ),
          );
          break;
        }
        case "60415":
          front(s, eff("fatesToken"));
          break;
        case "60416":
          s.player.resources += 1;
          log(s, "Voice of Ra: gain 1 resource.", "good");
          front(s, eff("raTokens"));
          break;
        case "60312":
          // Cheap Shot: "Fight. Add your [agility] value to your skill value
          // for this attack."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60312",
              skill: "combat",
              amount: 0,
              data: { added: "agility" },
            }),
          );
          break;
        case "60314":
        case "60316": {
          // Slip Away and Sneak By: Evade. Sneak By gains 2 resources first.
          if (c.code === "60316") {
            s.player.resources += 2;
            log(s, "Sneak By: gain 2 resources.", "good");
          }
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: c.code }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              def.name,
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60315":
          // Pilfer: "This investigation uses [agility] instead of [intellect]."
          testStart(
            s,
            "investigate",
            "agility",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Pilfer",
            s.player.location,
            "60315",
          );
          break;
        case "60214":
          // Burning the Midnight Oil: "Investigate. When this action begins,
          // gain 2 resources."
          s.player.resources += 2;
          log(s, "Burning the Midnight Oil: gain 2 resources.", "good");
          testStart(
            s,
            "investigate",
            "intellect",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Burning the Midnight Oil",
            s.player.location,
            "60214",
          );
          break;
        case "60215":
          s.player.resources += 2;
          log(s, "Cryptic Writings: gain 2 resources.", "good");
          break;
        case "60216":
          discover(s, 2);
          break;
        case "60217": {
          // Occult Invocation: "As an additional cost to play Occult
          // Invocation, discard up to 2 cards from your hand."
          const most = Math.min(2, discardable(s).length);
          const fight = (n: number) => [
            ...(n
              ? [
                  eff("discardChoice", {
                    amount: n,
                    title: "Occult Invocation",
                  }),
                ]
              : []),
            eff("chooseFightTarget", {
              source: "60217",
              skill: "intellect",
              amount: n,
              data: { extra: n },
            }),
          ];
          if (!most) front(s, ...fight(0));
          else
            choice(
              s,
              "Occult Invocation",
              "Discard up to 2 cards: +1 intellect and +1 damage for each.",
              Array.from({ length: most + 1 }, (_, n) =>
                option(
                  String(n),
                  n ? `Discard ${n}` : "Discard none",
                  fight(n),
                ),
              ),
            );
          break;
        }
        case "60218":
          draw(s, 3);
          break;
        case "60111":
          // Clean Them Out: "Fight. When this action begins, gain 2
          // resources."
          s.player.resources += 2;
          log(s, "Clean Them Out: gain 2 resources.", "good");
          front(
            s,
            eff("chooseFightTarget", {
              source: "60111",
              skill: "combat",
              amount: 0,
            }),
          );
          break;
        case "60114": {
          // "Get over here!": "Move that enemy to your location, engage it,
          // and attack it."
          const pull = (id: string) => [
            eff("perform", { title: "engage", target: id }),
            eff("eventFight", { target: id, source: "60114", skill: "combat" }),
          ];
          const fits = overHereTargets(s);
          if (fits.length === 1) front(s, ...pull(fits[0].id));
          else
            choice(
              s,
              "“Get over here!”",
              "Choose a non-Elite enemy at your location or a connecting location.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.location).name}`,
                  pull(en.id),
                ),
              ),
            );
          break;
        }
        case "60116":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60116",
              skill: "combat",
              amount: 0,
              data: { extra: 1 },
            }),
          );
          break;
        case "60117":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60117",
              skill: "combat",
              amount: 1,
            }),
          );
          break;
        case "60118": {
          // Stand Together: "Both you and that investigator gain 2 resources."
          const others = survivors(s).filter(
            (p) => p.code !== s.player.code && p.location === s.player.location,
          );
          const both = (code: string) => [
            eff("gain", { amount: 2 }),
            eff("gain", { actor: code, amount: 2 }),
          ];
          if (others.length === 1) front(s, ...both(others[0].code));
          else
            choice(
              s,
              "Stand Together",
              "Choose another investigator at your location.",
              others.map((p) =>
                option(p.code, card(p.code).name, both(p.code)),
              ),
            );
          break;
        }
        case "60564": {
          // Guerrilla Tactics: "Fight (combat) or Evade (agility). You get +1
          // skill value for this test and you may target an enemy at a
          // connecting location as if you were engaged with that enemy."
          const targets = guerrillaTargets(s);
          const here = (en: Enemy) =>
            en.location === s.player.location
              ? ""
              : ` at ${card(en.location).name}`;
          choice(
            s,
            "Guerrilla Tactics",
            "Fight with combat or evade with agility, +1 skill value.",
            targets.flatMap((en) => [
              option(
                `fight:${en.id}`,
                `Fight ${card(en.code).name}${here(en)}`,
                [
                  eff("eventFight", {
                    target: en.id,
                    source: "60564",
                    skill: "combat",
                    amount: 1,
                  }),
                ],
              ),
              ...(en.location !== s.player.location ||
              (en.engaged && en.engagedWith === s.player.code)
                ? [
                    option(
                      `evade:${en.id}`,
                      `Evade ${card(en.code).name}${here(en)}`,
                      [
                        eff("perform", {
                          title: "evade",
                          target: en.id,
                          source: "60564",
                        }),
                      ],
                    ),
                  ]
                : []),
            ]),
          );
          break;
        }
        case "60576": {
          // Guerrilla Tactics (2): "+2 skill value ... If you succeed, deal 1
          // damage to that enemy (in addition to its standard damage)."
          const targets = guerrillaTargets(s);
          const here = (en: Enemy) =>
            en.location === s.player.location
              ? ""
              : ` at ${card(en.location).name}`;
          choice(
            s,
            "Guerrilla Tactics",
            "Fight with combat or evade with agility, +2 skill value. On success, 1 more damage to that enemy.",
            targets.flatMap((en) => [
              option(
                `fight:${en.id}`,
                `Fight ${card(en.code).name}${here(en)}`,
                [
                  eff("eventFight", {
                    target: en.id,
                    source: "60576",
                    skill: "combat",
                    amount: 2,
                    data: { extra: 1 },
                  }),
                ],
              ),
              ...(en.location !== s.player.location ||
              (en.engaged && en.engagedWith === s.player.code)
                ? [
                    option(
                      `evade:${en.id}`,
                      `Evade ${card(en.code).name}${here(en)}`,
                      [
                        eff("perform", {
                          title: "evade",
                          target: en.id,
                          source: "60576",
                        }),
                      ],
                    ),
                  ]
                : []),
            ]),
          );
          break;
        }
        case "60577":
          // Respite: "Choose up to 3 level 0 event and/or skill cards in your
          // discard pile and shuffle them into your deck. Draw 1 card."
          front(s, eff("respite", { amount: 3, data: { picked: [] } }));
          break;
        case "60567":
          front(s, eff("stalkSearch"));
          break;
        case "60462":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60462",
              skill: "willpower",
              amount: 0,
            }),
          );
          break;
        case "60463":
          // "As an additional cost to play Favor of Baalshandor, take 1 damage."
          front(
            s,
            eff("damage", { damage: 1, source: "60463" }),
            eff("favorChoose"),
          );
          break;
        case "60464":
          front(s, eff("infuse", { amount: 3 }));
          break;
        case "60465": {
          const fits = mirrorAssets(s);
          choice(
            s,
            "Mirror Form",
            "Choose a Spell or Charm asset in your hand to put into play. It is shuffled into your deck when the round ends.",
            fits.map((x) =>
              option(x.id, card(x.code).name, [eff("mirrorPut", { id: x.id })]),
            ),
          );
          break;
        }
        case "60466": {
          const fits = spiritualTargets(s);
          const charm = (id: string) => [eff("spiritualCharm", { target: id })];
          if (fits.length === 1) front(s, ...charm(fits[0].id));
          else
            choice(
              s,
              "Spiritual Charm",
              "Choose a non-Elite enemy at your location or a connecting location. It moves to you and engages you.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.location).name} · gain ${(card(en.code).enemy_damage || 0) + (card(en.code).enemy_horror || 0)}`,
                  charm(en.id),
                ),
              ),
            );
          break;
        }
        case "60166":
          testStart(
            s,
            "investigate",
            "intellect",
            Math.max(
              0,
              (card(s.player.location).shroud || 0) - location(s).reduction,
            ),
            "Stakeout",
            s.player.location,
            "60166",
            2,
          );
          break;
      }
      break;
    }
  }
}
/** Miskatonic Quad's free move: "if there are exactly 1 or 2 investigators in
 * the game" (group limit once per round). An eliminated investigator is no
 * longer in the game, so a party of three that has lost one qualifies. */
export const quadMoveAvailable = (s: GameState) =>
  survivors(s).length <= 2 && s.player.location === C(116) && !s.flags.quad;
/** Every way Tommy Muldoon can pay for a Firearm in his hand: 1 resource, or
 * a Firearm asset he controls, then the card's own cost. Copies of one card
 * are interchangeable. */
function tommyPlays(s: GameState) {
  const inHand = [
    ...new Map(
      s.player.hand.filter((c) => isFirearm(c.code)).map((c) => [c.code, c]),
    ).values(),
  ];
  const inPlay = s.player.assets.filter((a) => isFirearm(a.code));
  return inHand.flatMap((c) => {
    const cost = card(c.code).cost || 0;
    return [
      ...(s.player.resources >= cost + 1
        ? [{ card: c, source: "resource", cost }]
        : []),
      ...(s.player.resources >= cost
        ? inPlay.map((a) => ({ card: c, source: a.id, cost }))
        : []),
    ];
  });
}
export function canAct(
  s: GameState,
  kind: string,
  target?: string,
  source?: string,
): string | null {
  const inWindow = !!s.window;
  if (
    s.status !== "playing" ||
    s.player.status !== "active" ||
    (!inWindow && (s.player.turnEnded || s.phase !== "investigation")) ||
    s.event ||
    s.test ||
    s.decision ||
    (!inWindow && s.queue.length) ||
    !mayParticipate(s, s.player.code)
  )
    return "Finish the current resolution first.";
  const fast =
    [
      "clueDamage",
      "olivier",
      "jumpsuit",
      "wrench",
      "charm",
      "customGrip",
      "occultRecords",
      "grandmere",
      "initiate",
      "bowl",
      "loner",
      "relentless",
      "lonnie",
      "raven",
      "magnify",
      "wellReady",
      "rations",
      "canteen",
    ].includes(kind) ||
    (kind === "move" && quadMoveAvailable(s));
  if (inWindow && !fast) return "Only Fast abilities are legal in this window.";
  if (
    necronomicon(s.player) &&
    ([
      "olivier",
      "jumpsuit",
      "wrench",
      "charm",
      "grandmere",
      "initiate",
      "bowl",
    ].includes(kind) ||
      (["investigate", "fight", "evade"].includes(kind) && source))
  )
    return "The Necronomicon forbids abilities on your other assets.";
  if (kind === "charm") {
    const charm = has(s, C(61));
    if (!charm || charm.exhausted || charm.uses <= 0)
      return "Lucky Charm must be ready and have a charge.";
    if (!charmSources(s, target).length)
      return `Nothing at this location has ${target} to move.`;
    // The charge is paid before the choices; refuse when no card you control
    // could receive the token, so the ability never resolves to nothing.
    if (
      !charmSources(s, target).some(
        (c) => charmDestinations(s, target!, c.id).length,
      )
    )
      return `None of your cards can take that ${target}.`;
  }
  if (kind === "necronomicon" && !s.player.threats.includes(C(12)))
    return "The Necronomicon is not in your threat area.";
  if (
    inWindow &&
    [
      "olivier",
      "jumpsuit",
      "move",
      "customGrip",
      "occultRecords",
      "loner",
    ].includes(kind) &&
    !ownTurn(s)
  )
    return "This ability is only available during your turn.";
  if (kind === "customGrip") {
    if (asset(s, target)?.code !== "60162")
      return "Custom Grip is not attached to a Firearm you control.";
    // "During your turn, except during an action."
    if (s.window?.test) return "Custom Grip cannot be used during an action.";
  }
  if (["grandmere", "initiate", "bowl"].includes(kind)) {
    const a = asset(s, target);
    const code = { grandmere: "60452", initiate: "60455", bowl: "60456" }[kind];
    if (!a || a.code !== code) return "Choose the card you control.";
    if (a.exhausted) return `${card(a.code).name} is exhausted.`;
    if (kind === "grandmere" && !chargedAssets(s).length)
      return "No asset at your location is missing a charge.";
    if (kind === "initiate" && !s.player.deck.length)
      return "Your deck is empty.";
    if (kind === "bowl" && a.uses <= 0)
      return "Offering Bowl has no offerings.";
  }
  if (["encyclopedia", "feedMind", "forbiddenTome"].includes(kind)) {
    const a = asset(s, target);
    const code = {
      encyclopedia: "60208",
      feedMind: "60209",
      forbiddenTome: "60210",
    }[kind];
    if (!a || a.code !== code) return "Choose the card you control.";
    if (a.exhausted) return `${card(a.code).name} is exhausted.`;
    if (a.uses <= 0) return `${card(a.code).name} has no secrets left.`;
  }
  if (kind === "raven") {
    const a = asset(s, target);
    if (!a || a.code !== "60509") return "Choose your Mysterious Raven.";
    if (!location(s).clues) return "No clue on your location.";
  }
  if (kind === "lonnie") {
    const a = asset(s, target);
    if (!a || a.code !== "60309") return "Choose your Lonnie Ritter.";
    if (a.exhausted) return "Lonnie Ritter is exhausted.";
    if (s.player.resources < 1) return "Lonnie Ritter needs 1 resource.";
    if (!lonnieItems(s).length) return "No Item asset at your location.";
  }
  if (kind === "relentless") {
    const a = asset(s, target);
    if (!a || a.code !== "60109") return "Choose your Relentless.";
    if (!a.damage) return "Relentless holds no damage.";
  }
  if (kind === "rations") {
    // Extra Rations: "Heal 1 damage from your investigator or an Ally asset
    // you control."
    const a = asset(s, target);
    if (!a || a.code !== "60570") return "Choose your Extra Rations.";
    if (a.exhausted) return "Extra Rations is exhausted.";
    if (a.uses <= 0) return "Extra Rations has no supplies left.";
    if (!rationTargets(s).length) return "Nothing you control has damage.";
  }
  if (kind === "canteen") {
    const a = asset(s, target);
    if (!a || a.code !== "60573") return "Choose your Canteen.";
    if (a.exhausted) return "Canteen is exhausted.";
    if (a.uses <= 0) return "Canteen has no supplies left.";
    if (s.player.horror <= 0) return "You have no horror.";
  }
  if (kind === "longbow") {
    const a = asset(s, target);
    if (!a || a.code !== "60580") return "Choose your Longbow.";
    if (a.uses >= printedUses(a.code)) return "Longbow already has its arrow.";
  }
  if (kind === "winchester") {
    // Winchester Model 52: "Discard Winchester Model 52: Fight."
    const a = asset(s, source);
    if (!a || a.code !== "60575") return "Choose your Winchester Model 52.";
    const base = canAct(s, "fight", target);
    if (base) return base;
  }
  if (kind === "wellReady") {
    const a = asset(s, target);
    if (!a || a.code !== "60381") return "Choose your Well Connected.";
    if (!a.exhausted) return "Well Connected is ready.";
    if (s.player.resources < 2) return "Not enough resources.";
    if (s.player.flags.wellReady) return "Limit once per round.";
  }
  if (kind === "magnify") {
    const a = asset(s, target);
    if (!a || a.code !== "60270") return "Choose your Magnifying Glass (1).";
    if (location(s).clues > 0) return "There are clues on your location.";
  }
  if (kind === "bast") {
    const a = asset(s, target);
    if (!a || a.code !== "60279") return "Choose your Words of Bast.";
    if (tomeSecrets(s, a) <= 0) return "Words of Bast has no secrets left.";
  }
  if (kind === "loner") {
    const a = asset(s, target);
    if (!a || a.code !== "60557") return "Choose your Loner.";
    if (a.exhausted) return "Loner is exhausted.";
    if (!emptyConnections(s).length) return "No empty connecting location.";
  }
  if (kind === "guinee") {
    if (!s.player.threats.includes("60453"))
      return "Called to Guinée is not in your threat area.";
    if (discardable(s).length < 3)
      return "Discard 3 cards from your hand to discard Called to Guinée.";
  }
  if (
    kind === "evade" &&
    source &&
    !["60461", "60482", "60409"].includes(asset(s, source)?.code || "")
  )
    return "Only Shadowmeld or Ineffable Truth can evade with an asset.";
  if (
    kind === "evade" &&
    asset(s, source)?.code === "60409" &&
    asset(s, source)!.uses <= 0
  )
    return "Ineffable Truth has no charges.";
  if (kind === "fame") {
    const a = asset(s, target);
    if (!a || a.code !== "60358") return "Choose your Fame.";
    if (a.uses <= 0) return "Fame has no renown left.";
    if (!s.enemies.some((en) => en.location === s.player.location))
      return "Fame needs an enemy at your location.";
  }
  if (kind === "grapevine") {
    const a = asset(s, target);
    if (!a || !["60359", "60374"].includes(a.code))
      return "Choose your Grapevine.";
    if (a.exhausted) return "The Grapevine is exhausted.";
    if (a.uses <= 0) return "The Grapevine has no rumors left.";
    const en = activeEnemy(s, source);
    if (!en) return "Choose an enemy.";
    if (!s.locations.find((l) => l.code === en.location)?.revealed)
      return "That enemy is not at a revealed location.";
    const reach = a.code === "60374" ? 3 : 2;
    if (distance(s, s.player.location, en.location) > reach)
      return `That enemy is more than ${reach} connections away.`;
  }
  if (["psychology", "scroll", "occultRecords"].includes(kind)) {
    const a = asset(s, target);
    const code = {
      psychology: "60252",
      scroll: "60259",
      occultRecords: "60256",
    }[kind];
    if (!a || a.code !== code) return "Choose the card you control.";
    if (kind !== "psychology" && a.exhausted)
      return `${card(a.code).name} is exhausted.`;
    if (kind !== "psychology" && tomeSecrets(s, a) <= 0)
      return `${card(a.code).name} has no secrets left.`;
    if (
      kind === "occultRecords" &&
      !survivors(s).some(
        (p) => p.location === s.player.location && p.horror > 0,
      )
    )
      return "Nobody at your location has horror to heal.";
  }
  if (kind === "ironSights") {
    const sights = asset(s, target);
    if (sights?.code !== "60163")
      return "Iron Sights is not attached to a Firearm you control.";
    if (sights.exhausted) return "Iron Sights is exhausted.";
  }
  if (kind === "tommy") {
    if (s.player.code !== "60151")
      return "Only Tommy Muldoon has this ability.";
    if (!target) {
      // The interface asks which Firearm and which cost afterwards.
      if (!s.player.hand.some((c) => isFirearm(c.code)))
        return "No Firearm asset in your hand.";
      if (!tommyPlays(s).length)
        return "Not enough resources for a Firearm in your hand.";
    } else {
      const c = handCard(s, target);
      if (!c || !isFirearm(c.code))
        return "Choose a Firearm asset in your hand.";
      const byResource = source === "resource";
      if (!byResource && !isFirearm(asset(s, source)?.code || ""))
        return "Spend 1 resource or discard a Firearm asset you control.";
      if (s.player.resources < (card(c.code).cost || 0) + (byResource ? 1 : 0))
        return "Not enough resources.";
    }
  }
  const cost =
    kind === "library" || kind === "removeThreat"
      ? 2
      : fast ||
          (kind === "evade" &&
            s.player.code === C(7) &&
            !s.player.flags.extraEvade)
        ? 0
        : 1;
  if (s.player.actions < cost)
    return `You need ${cost} action${cost === 1 ? "" : "s"}.`;
  if (kind === "investigate") {
    const l = s.locations.find((l) => l.code === (target || s.player.location));
    if (!l?.active || !l.revealed) return "Choose a revealed location.";
    if (l.code !== s.player.location) {
      const a = asset(s, source);
      if (
        !(a && TOOLS[a.code]?.remote) ||
        !availableConnections(s).includes(l.code)
      )
        return "Investigate your location or use Local Map.";
    }
    if (source) {
      const a = asset(s, source);
      const tool = a && TOOLS[a.code];
      if (!a || !tool) return "This asset cannot investigate.";
      if (tool.remote && !availableConnections(s).includes(l.code))
        return `${card(a.code).name} requires a revealed connecting location.`;
      if (tool.exhausts && a.exhausted)
        return `${card(a.code).name} is exhausted.`;
      if (tool.spendOnUse && tomeSecrets(s, a) <= 0)
        return "This asset has no uses left.";
      if (tool.ability === "set" && tomeSecrets(s, a) <= 0)
        return `${card(a.code).name} has no secrets left.`;
    }
  }
  if (["fight", "evade", "engage", "parley", "clueDamage"].includes(kind)) {
    const en = activeEnemy(s, target);
    if (!en) return "Choose an enemy.";
    if (
      en.location !== s.player.location &&
      !(
        kind === "engage" &&
        s.player.location === C(113) &&
        availableConnections(s).includes(en.location)
      )
    )
      return "That enemy is at another location.";
    // Aloof: "An investigator cannot attack an aloof enemy while that enemy
    // is not engaged."
    // Becky's reaction lets her attack ignore the aloof keyword.
    const becky = asset(s, source);
    if (
      kind === "fight" &&
      en.aloof &&
      !en.engaged &&
      !(
        becky &&
        WEAPONS[becky.code]?.ability === "becky" &&
        !becky.exhausted
      ) &&
      // Longbow: "This attack ignores the aloof keyword."
      !(becky && WEAPONS[becky.code]?.ability === "longbow")
    )
      return "This enemy is aloof: it cannot be attacked unless it is engaged.";
    if (
      kind === "evade" &&
      (!en.engaged || (en.engagedWith && en.engagedWith !== s.player.code))
    )
      return "You can only evade an enemy engaged with you.";
    if (
      kind === "engage" &&
      en.engaged &&
      (!en.engagedWith || en.engagedWith === s.player.code)
    )
      return "That enemy is already engaged with you.";
    if (kind === "parley" && en.code !== C(123))
      return "Only Bystanders can be parleyed with here.";
    if (kind === "clueDamage" && (s.act !== 4 || groupClues(s) < partySize(s)))
      return `Blaze of Glory requires ${partySize(s)} group clues.`;
    if (kind === "fight" && source) {
      const a = asset(s, source);
      if (!a || !WEAPONS[a.code]) return "Choose a weapon.";
      if (WEAPONS[a.code].reactionOnly)
        return `${card(a.code).name} only fires after an enemy attacks you.`;
      if (WEAPONS[a.code].exhausts && a.exhausted)
        return `${card(a.code).name} is exhausted.`;
      if (
        (WEAPONS[a.code].uses === "ammo" || WEAPONS[a.code].spendOnUse) &&
        a.uses <= 0
      )
        return `${card(a.code).name} is out of ammunition.`;
      if (WEAPONS[a.code].ability === "ra" && tomeSecrets(s, a) <= 0)
        return `${card(a.code).name} has no secrets left.`;
    }
  }
  if (kind === "move" && !availableConnections(s).includes(target || ""))
    return "That location is not connected.";
  if (kind === "extinguish" && !location(s).fire)
    return "There is no fire here.";
  if (
    kind === "rest" &&
    (s.player.location !== C(117) || s.player.flags.game_dormRest)
  )
    return "Rest is only available once per game in the Dormitories.";
  if (kind === "rest" && !s.player.damage && !s.player.horror)
    return "There is no damage or horror to heal.";
  if (
    kind === "library" &&
    (s.player.location !== C(120) || s.player.flags.game_library)
  )
    return "The library action is only available once per game.";
  if (
    kind === "removeThreat" &&
    (!survivors(s).some(
      (p) =>
        p.code === (source || s.player.code) &&
        p.location === s.player.location &&
        p.threats.includes(target || ""),
    ) ||
      !REMOVABLE_THREATS.has(target || ""))
  )
    return "This threat is not in play.";
  if (kind === "resign" && s.act !== 4)
    return "Resigning becomes available during Act 4.";
  if (
    kind === "olivier" &&
    (!has(s, C(46)) ||
      has(s, C(46))!.exhausted ||
      !availableConnections(s).includes(target || ""))
  )
    return "Choose a connecting location and a ready Olivier Bishop.";
  if (
    kind === "jumpsuit" &&
    (!has(s, C(75)) ||
      !s.player.discard.some(
        (c) =>
          card(c.code).type_code === "asset" &&
          /Tool|Weapon/.test(card(c.code).traits || ""),
      ))
  )
    return "Jumpsuit needs a Tool or Weapon in your discard pile.";
  if (
    kind === "wrench" &&
    (!has(s, C(2)) ||
      has(s, C(2))!.exhausted ||
      activeEnemy(s, target)?.location !== s.player.location ||
      immune(activeEnemy(s, target)!.code))
  )
    return "Choose a ready Wrench and an enemy here.";
  return null;
}
/** Events whose play is an Evade action. */
const EVADE_EVENTS = new Set([
  C(37),
  C(79),
  "60262",
  "60377",
  "60271",
  "60366",
  "60314",
  "60316",
]);
/** Trish's additional action "can only be used to evade": the basic action or
 * a card with the bold Evade designator. It is spent on the first such action
 * of her turn. */
export const bonusEvade = (s: GameState, cardCode?: string) =>
  s.player.code === C(7) &&
  !s.player.flags.extraEvade &&
  (!cardCode || EVADE_EVENTS.has(cardCode));
export function canPlay(s: GameState, id: string): string | null {
  const c = handCard(s, id);
  if (!c) return "Card is not in your hand.";
  if (!nativeCardCodes.has(c.code))
    return "This card requires the companion rules engine. It has no script at this table.";
  const def = card(c.code);
  const inWindow = !!s.window;
  if (
    s.status !== "playing" ||
    s.player.status !== "active" ||
    (!inWindow && (s.player.turnEnded || s.phase !== "investigation")) ||
    s.event ||
    s.test ||
    s.decision ||
    (!inWindow && s.queue.length) ||
    !mayParticipate(s, s.player.code)
  )
    return "Finish the current resolution first.";
  if (def.type_code === "skill")
    return "Commit this card during a matching skill test.";
  if (def.type_code === "asset" && necronomicon(s.player))
    return "The Necronomicon forbids playing assets.";
  if (REACTION_EVENTS.has(c.code))
    return "This event will be offered automatically at its reaction window.";
  if (!["asset", "event"].includes(def.type_code))
    return "This card cannot be played.";
  if (
    s.player.resources +
      eventSupplies(s, c.code) +
      (robesFor(s, c.code) ? 1 : 0) +
      (ceremonial(s, c.code) && playCost(c.code, s) > 0 ? 1 : 0) <
    playCost(c.code, s)
  )
    return "Not enough resources.";
  const fast = def.text?.startsWith("Fast.");
  if (inWindow && (!fast || (!ownTurn(s) && !ANY_WINDOW_EVENTS.has(c.code))))
    return "This Fast card may only be played during your turn.";
  if (
    !fast &&
    !bonusEvade(s, c.code) &&
    !bonusEvent(s, c.code) &&
    s.player.actions < 1
  )
    return "No actions remaining.";
  if (c.code === C(24) && s.player.actionsTaken > 0)
    return "Play only as your first action.";
  if ([C(24), C(38)].includes(c.code) && location(s).clues === 0)
    return "No clues at this location.";
  if ([C(37), C(79)].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (
    c.code === "60160" &&
    !s.enemies.some(
      (en) => en.location === s.player.location && !immune(en.code),
    )
  )
    return "No enemy at your location.";
  if (
    FIREARM_UPGRADES.has(c.code) &&
    !s.player.assets.some((a) => isFirearm(a.code))
  )
    return "Attach to a Firearm asset you control.";
  if (c.code === "60173" && s.player.actionsTaken > 0)
    return "Play On the Beat when your turn begins.";
  if (c.code === "60175" && !s.player.assets.some((a) => isFirearm(a.code)))
    return "No Firearm asset to reload.";
  if (c.code === "60174" && !availableConnections(s).length)
    return "No connecting location to move to.";
  if (c.code === "60164" && !availableConnections(s).length)
    return "No connecting location to move to.";
  if (
    def.is_unique &&
    survivors(s).some((p) =>
      p.assets.some((a) => card(a.code).name === def.name),
    )
  )
    return "A unique copy is already in play.";
  if (def.text?.includes("Limit 1 per investigator") && has(s, c.code))
    return "Limit 1 per investigator.";
  if (
    ["60261", "60273", "60265", "60266"].includes(c.code) &&
    !s.enemies.some((en) => en.location === s.player.location)
  )
    return "No enemy at your location.";
  if (["60262", "60271"].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (c.code === "60274" && !hypnoTargets(s).length)
    return "No non-Elite enemy at your location.";
  if (c.code === "60263" && location(s).clues === 0)
    return "No clue on your location.";
  if (c.code === "60365" && !duesTargets(s).length)
    return "No non-Elite enemy here whose remaining health you can pay.";
  if (["60366", "60377"].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (c.code === "60462" && !eventFightTargets(s).length)
    return "No enemy at your location to attack.";
  if (
    ATTACH_EVENTS.has(c.code) &&
    attachBlocked(s, s.player.location, c.code) &&
    !(
      s.player.assets.some((a) => a.code === "60552" && !a.exhausted) &&
      availableConnections(s).some((at) => !attachBlocked(s, at, c.code))
    )
  )
    return TRAPS.has(c.code)
      ? "Limit 1 Trap per location."
      : "Limit 1 Hidden Shelter per location.";
  if (
    c.code === "60413" &&
    !s.locations.some(
      (l) => l.active && l.revealed && l.code !== s.player.location,
    )
  )
    return "No other revealed location to travel to.";
  if (["60314", "60316"].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (c.code === "60312" && !eventFightTargets(s).length)
    return "No enemy at your location to attack.";
  if (c.code === "60315" && location(s).clues === 0)
    return "No clue on your location.";
  if (c.code === "60218" && location(s).clues === 0)
    return "Play only if there is a clue on your location.";
  if (c.code === "60216" && location(s).clues === 0)
    return "No clue on your location.";
  if (
    ["60111", "60116", "60117", "60217"].includes(c.code) &&
    !eventFightTargets(s).length
  )
    return "No enemy at your location to attack.";
  if (c.code === "60114" && !overHereTargets(s).length)
    return "No non-Elite enemy here or at a connecting location.";
  if (
    c.code === "60118" &&
    !survivors(s).some(
      (p) => p.code !== s.player.code && p.location === s.player.location,
    )
  )
    return "No other investigator at your location.";
  if (
    c.code === "60577" &&
    s.enemies.some((en) => en.location === s.player.location)
  )
    return "Play only if there are no enemies at your location.";
  if (["60564", "60576"].includes(c.code) && !guerrillaTargets(s).length)
    return "No enemy here or at a connecting location to fight or evade.";
  if (c.code === "60463" && !favorAssets(s, c.id).length)
    return "No Spell or Ritual asset in your hand you can play at 3 less.";
  if (c.code === "60464" && !damageTargets(s).length)
    return "Nobody at your location has damage to heal.";
  if (c.code === "60465" && !mirrorAssets(s).length)
    return "No Spell or Charm asset in your hand to put into play.";
  if (c.code === "60466" && !spiritualTargets(s).length)
    return "No non-Elite enemy at your location or a connecting location.";
  if (
    ["60367", "60378", "60483", "60261", "60273", "60266"].includes(c.code) &&
    !eventFightTargets(s).length
  )
    return "No enemy at your location to attack.";
  if (
    c.code === C(52) &&
    !s.player.hand.some(
      (x) =>
        x.id !== id &&
        card(x.code).type_code === "asset" &&
        card(x.code).traits?.includes("Item") &&
        Math.max(0, (card(x.code).cost || 0) - 2) <= s.player.resources - 1 &&
        (!card(x.code).is_unique ||
          !survivors(s).some((p) => p.assets.some((a) => a.code === x.code))),
    )
  )
    return "No affordable Item in your hand.";
  return null;
}
function canAssist(s: GameState, p: Investigator) {
  return (
    p.status === "active" &&
    p.location === s.player.location &&
    (s.peril !== s.player.code || p.code === s.peril)
  );
}
export function commitValue(s: GameState, id: string) {
  const owner = commitOwner(s, id),
    c = committedCard(s, id);
  // Arrogance: "This skill's icons subtract from your skill value instead of
  // adding to it." It is a weakness, committed by force.
  if (c?.code === "60303")
    return s.test?.committed.includes(id) ? -(card(c.code).skill_wild || 0) : 0;
  if (
    !c ||
    !nativeCardCodes.has(c.code) ||
    !owner ||
    !s.test ||
    (!s.test.committed.includes(id) && !canAssist(s, owner)) ||
    card(c.code).subtype_code
  )
    return 0;
  // Dreamer's Chronicle: "The first card you commit to this investigation
  // gains [wild]." Cards committed by teammates are not yours.
  const chronicle =
    TOOLS[asset(s, s.test.source)?.code || ""]?.ability === "chronicle" &&
    owner.code === s.player.code &&
    (() => {
      const own = s.test!.committed.filter(
        (x) => commitOwner(s, x)?.code === s.player.code,
      );
      return own.length ? own[0] === id : !s.test!.committed.includes(id);
    })();
  // Adapt and Overcome: "Commit only to a skill test during an attack or
  // evasion."
  if (c.code === "60167" && !["fight", "evade"].includes(s.test.kind)) return 0;
  // Armed to the Teeth gains two wild icons on a test that an Item asset of
  // its own investigator started.
  const source = s.test.source;
  const armed =
    c.code === "60168" &&
    owner.assets.some(
      (a) =>
        a.id === source &&
        card(a.code).type_code === "asset" &&
        hasTrait(a.code, "Item"),
    );
  // "Commit only to a skill test you are performing."
  if (
    ["60369", "60371", "60302", "60304", "60319", "60303"].includes(c.code) &&
    owner.code !== s.player.code
  )
    return 0;
  const kind = s.test.kind;
  // André Patel's Know the Exit, Know the Line and Know the Scene.
  const know =
    (c.code === "60352" && ["fight", "evade"].includes(kind)) ||
    (c.code === "60353" && scenarioTest(s, s.test)) ||
    (c.code === "60354" && ["investigate", "parley"].includes(kind))
      ? 2
      : 0;
  // Easy Street: "gains [wild] for every 3 resources you have (to a maximum
  // of [wild] [wild] [wild])."
  const street =
    c.code === "60369" ? Math.min(3, Math.floor(owner.resources / 3)) : 0;
  // Rough: "For every 2 damage on you (rounded up), Rough gains [wild]."
  const rough = c.code === "60572" ? Math.ceil(owner.damage / 2) : 0;
  // Indomitable: "If an enemy has attacked an investigator at this location
  // this round, Indomitable gains [wild] [wild] [wild]."
  const indomitable =
    c.code === "60180" && s.flags[`attackedAt_${s.player.location}`] ? 3 : 0;
  // Torrent of Power: "For each charge spent in this way, Torrent of Power
  // gains [willpower] [wild]."
  const torrent =
    c.code === "60469"
      ? (s.test.wagers?.[id] || 0) * (s.test.skill === "willpower" ? 2 : 1)
      : 0;
  return (
    (card(c.code)[`skill_${s.test.skill}`] || 0) +
    (card(c.code).skill_wild || 0) +
    (armed ? 2 : 0) +
    (chronicle ? 1 : 0) +
    know +
    street +
    rough +
    torrent +
    indomitable
  );
}
/** A paid cost or a mandatory commitment cannot be taken back by toggling it. */
export function canUncommit(s: GameState, id: string): boolean {
  return (
    s.test?.stage === "commit" &&
    !s.test.commitClosed &&
    s.test.committed.includes(id) &&
    !s.limbo?.some((c) => c.id === id && (c.returnToDeck || c.locked)) &&
    ![
      C(67),
      "60370",
      "60373",
      "60371",
      "60469",
      "60303",
      "60318",
      "60418",
      "60419",
    ].includes(committedCard(s, id)?.code || "")
  );
}
/** A string is an actionable conflict. Stale or ineligible clicks are ignored. */
function commitmentAllowed(s: GameState, id: string): boolean | string {
  const t = s.test;
  const owner = commitOwner(s, id);
  const c = owner?.hand.find((x) => x.id === id);
  if (!t || !owner || !c || t.committed.includes(id) || !canAssist(s, owner))
    return false;
  if (t.stage === "commit" && t.commitClosed) return false;
  if (
    t.stage === "revealed" &&
    (![C(81), "60582"].includes(c.code) || owner.code !== s.player.code)
  )
    return false;
  // Take Heart and Reckless may be committed without matching icons.
  if (
    c.code !== "60519" &&
    !(c.code === "60304" && owner.code === s.player.code) &&
    commitValue(s, id) <= 0
  )
    return false;
  if (
    owner.code !== s.player.code &&
    t.committed.some((x) => commitOwner(s, x)?.code === owner.code)
  )
    return "Each assisting investigator may commit at most one card.";
  if (
    card(c.code).text?.includes("Max 1 committed") &&
    t.committed.some(
      (x) => card(committedCard(s, x)?.code || "")?.name === card(c.code).name,
    )
  )
    return "Only one copy may be committed to this test.";
  if (
    t.committed.some((x) => committedCard(s, x)?.code === "60304") ||
    (c.code === "60304" &&
      t.committed.some((x) => committedCard(s, x)?.code !== "60303"))
  )
    return "Reckless must be the only card committed to this test.";
  return true;
}
export function canCommit(s: GameState, id: string): boolean {
  return commitmentAllowed(s, id) === true;
}
export function testValue(s: GameState) {
  const t = s.test;
  if (!t) return 0;
  return (
    stats(s, t.skill, t.kind) +
    (t.addedSkill ? stats(s, t.addedSkill) : 0) +
    t.bonus +
    t.committed.reduce((n, id) => n + commitValue(s, id), 0)
  );
}
/** The first token is replaced by Premonition even on an early draw. */
function drawSkillTokens(s: GameState, t: Test) {
  const remaining = [...s.bag];
  t.modifier = drawChain(s, t, remaining, takeSealedToken(s));
}
function reveal(s: GameState) {
  const t = s.test!;
  // Will to Survive: "Do not reveal chaos tokens for the next skill test you
  // perform this turn."
  if (s.player.flags.willToSurvive && !t.early && !t.kept) {
    delete s.player.flags.willToSurvive;
    t.tokens = [];
    t.modifier = 0;
    log(s, "Will to Survive: no chaos token is revealed for this test.");
    finishReveal(s);
    return;
  }
  // Scrying Mirror revealed the tokens before cards were committed.
  if (t.early) {
    finishReveal(s);
    return;
  }
  // Dark Prophecy: "Play when you would reveal a chaos token."
  if (
    !t.prophecyAsked &&
    !t.kept &&
    s.player.resources >= 1 &&
    s.player.hand.some((c) => c.code === "60417")
  ) {
    t.prophecyAsked = true;
    s.test = null;
    front(
      s,
      eff("prophecyOffer"),
      eff("resumeTest", { data: { test: t, reveal: true } }),
    );
    return;
  }
  // Jacqueline Fine: "When an investigator at your location would reveal
  // any number of chaos tokens: Reveal 2 additional tokens."
  const jac = !t.kept && !t.jacAsked ? jacquelineFor(s) : undefined;
  if (jac) {
    t.jacAsked = true;
    s.test = null;
    front(
      s,
      eff("jacOffer", { actor: jac.code, target: s.player.code }),
      eff("resumeTest", { data: { test: t, reveal: true } }),
    );
    return;
  }
  if (t.kept) {
    // The tokens Jacqueline or Dark Prophecy left to resolve.
    const pool = [...s.bag];
    for (const x of t.drawn || []) {
      const i = pool.indexOf(x);
      if (i >= 0) pool.splice(i, 1);
    }
    t.tokens = [];
    t.modifier = t.kept.reduce((n, x) => n + drawChain(s, t, pool, x), 0);
    finishReveal(s);
    return;
  }
  drawSkillTokens(s, t);
  // Sacrificial Doll: "After you reveal a non-[auto_fail] chaos token during a
  // skill test, take 1 damage and exhaust Sacrificial Doll: Cancel that token
  // and reveal tokens from the chaos bag until a symbol token is revealed."
  const doll = s.player.assets.find((a) => a.code === "60458" && !a.exhausted);
  if (doll && !t.tokens.includes("auto_fail") && !t.dolled) {
    t.pending = true;
    t.stage = "revealed";
    t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
    t.success = t.margin >= 0;
    s.test = null;
    front(
      s,
      eff("dollOffer", { id: doll.id }),
      eff("resumeTest", { data: { test: t } }),
    );
    return;
  }
  // Contingency: "While Contingency is committed to a skill test targeting
  // an enemy, after revealing chaos tokens, you may spend 3 resources to
  // cancel a revealed token, return it to the chaos bag, and reveal a new
  // one."
  if (offerContingency(s)) return;
  finishReveal(s);
}
/** Offer Contingency once the tokens are revealed (also after Sacrificial
 * Doll). Returns true when the test was suspended for the offer. */
function offerContingency(s: GameState) {
  const t = s.test!;
  if (t.contingencyAsked) return false;
  const contingent = contingencyOwner(s, t);
  if (!contingent) return false;
  t.contingencyAsked = true;
  t.pending = true;
  t.stage = "revealed";
  t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
  t.success = t.margin >= 0;
  const performer = s.player.code;
  s.test = null;
  front(
    s,
    eff("contingencyOffer", {
      actor: contingent.code,
      data: { performer },
    }),
    eff("resumeTest", { actor: performer, data: { test: t } }),
  );
  return true;
}
/** The investigator who committed Contingency and can pay for it. */
function contingencyOwner(s: GameState, t: Test) {
  if (!activeEnemy(s, t.target)) return undefined;
  if (t.tokens.some((x) => cannotCancel(s.player, x))) return undefined;
  for (const id of t.committed)
    if (committedCard(s, id)?.code === "60383") {
      const owner = commitOwner(s, id);
      if (
        owner &&
        owner.resources >= 3 &&
        !t.tokens.some((x) => cannotCancel(owner, x))
      )
        return owner;
    }
  return undefined;
}
/** After a Contingency redraw: may the same investigator pay again? */
function contingencyOwnerFor(
  s: GameState,
  t: Test,
  payer: string,
  performer: string,
) {
  const owner = party(s).find((p) => p.code === payer);
  if (!owner || owner.resources < 3 || !activeEnemy(s, t.target)) return false;
  const who = party(s).find((p) => p.code === performer);
  return !t.tokens.some((x) => cannotCancel(who, x) || cannotCancel(owner, x));
}
function finishReveal(s: GameState) {
  const t = s.test!;
  delete t.pending;
  // Ritual Candles: "After a [skull], [cultist], [tablet], or [elder_thing]
  // symbol is revealed during a test you are performing: You get +1 skill
  // value for this test."
  if (!t.candled && t.tokens.some((x) => candleSymbol(x, t.defiance))) {
    t.candled = true;
    const candles = candleBonus(s.player);
    if (candles) {
      t.bonus += candles;
      log(s, `Ritual Candles: +${candles} skill value for this test.`);
    }
  }
  t.margin =
    (t.tokens.includes("auto_fail")
      ? 0
      : Math.max(0, testValue(s) + t.modifier)) - t.difficulty;
  t.success = !t.tokens.includes("auto_fail") && t.margin >= 0;
  t.stage = "revealed";
  const tokenEffects: Effect[] = [];
  if (t.tokens.includes("elder_sign") && s.player.code === C(1))
    tokenEffects.push(eff("elderDamage"));
  if (t.tokens.includes("elder_sign") && s.player.code === "60151")
    tokenEffects.push(eff("tommySign"));
  if (t.tokens.includes("elder_sign") && s.player.code === "60251")
    tokenEffects.push(eff("carolynSign"));
  // André Patel: "+2. Gain 1 resource."
  if (t.tokens.includes("elder_sign") && s.player.code === "60351")
    tokenEffects.push(eff("gain", { amount: 1 }));
  // Extravagant Ring: "When you would succeed at a skill test, spend 1 renown
  // and exhaust Extravagant Ring: You get +2 skill value for this test."
  if (t.success) {
    const ring = s.player.assets.find(
      (a) => a.code === "60360" && !a.exhausted && a.uses > 0,
    );
    if (ring) tokenEffects.push(eff("ringOffer", { id: ring.id }));
    // Daring Maneuver: "Play when you would succeed at a skill test. You
    // get +2 skill value for this test."
    if (s.player.hand.some((c) => c.code === "60313"))
      tokenEffects.push(eff("daringOffer"));
  }
  const a = asset(s, t.source);
  if (
    a &&
    WEAPONS[a.code]?.ability === "cosmicFlame" &&
    t.tokens.includes("skull")
  )
    tokenEffects.push(eff("flameSkull", { id: a.id }));
  if (
    a &&
    TOOLS[a.code]?.ability === "secondSight" &&
    t.tokens.includes("cultist")
  )
    tokenEffects.push(eff("sightCultist", { id: a.id }));
  // Stella Clark's elder sign: "+1. You may instead choose to automatically
  // fail this skill test to heal 1 damage and 1 horror."
  if (t.tokens.includes("elder_sign") && s.player.code === "60501")
    tokenEffects.push(eff("stellaSign"));
  // Granny Orne: "When an investigator at your location would fail a skill
  // test, exhaust Granny Orne: That investigator fails by either 1 less or 1
  // more."
  if (!t.success)
    for (const p of survivors(s).filter(
      (x) => x.location === s.player.location,
    ))
      for (const a of p.assets.filter(
        (x) => x.code === "60508" && !x.exhausted,
      ))
        tokenEffects.push(eff("granny", { actor: p.code, id: a.id }));
  // Nihilism: "Forced - After you reveal, cancel, or ignore an [auto_fail]
  // token: Take 1 damage and 1 horror."
  if (
    s.player.threats.includes("60404") &&
    (t.tokens.includes("auto_fail") || (t.drawn || []).includes("auto_fail"))
  )
    tokenEffects.push(eff("damage", { damage: 1, horror: 1, source: "60404" }));
  // Azure Flame, Clairvoyance and Ineffable Truth: "If an [elder_sign], "+1,"
  // or "0" token is revealed": 1 damage, 1 horror or 1 resource.
  const spell = asset(s, t.source);
  if (
    spell &&
    ["60407", "60408", "60409"].includes(spell.code) &&
    t.tokens.some((x) => ["elder_sign", "+1", "0"].includes(x))
  )
    tokenEffects.push(
      spell.code === "60407"
        ? eff("damage", { damage: 1, source: "60407" })
        : spell.code === "60408"
          ? eff("damage", { horror: 1, source: "60408" })
          : eff("gain", { amount: -1 }),
    );
  // Shadowmeld: "If you reveal a [tablet] token during this test, remove 1
  // charge from Shadowmeld (if you cannot, lose 1 action and discard this card)."
  if (a && ["60461", "60482"].includes(a.code) && t.tokens.includes("tablet"))
    tokenEffects.push(eff("meldTablet", { id: a.id }));
  if (tokenEffects.length) {
    // Token consequences precede final skill values and test results. A test
    // requested by one of these effects queues behind the suspended test.
    s.test = null;
    front(s, ...tokenEffects, eff("resumeTest", { data: { test: t } }));
  } else logTestResult(s);
}
function logTestResult(s: GameState) {
  const t = s.test!;
  log(
    s,
    `${t.title}: ${t.success ? "success" : "failure"} (${t.tokens.join(", ")}).`,
    t.success ? "good" : "bad",
  );
}
function attackDamage(s: GameState, t: Test) {
  const weapon = asset(s, t.source);
  const rule = weapon && WEAPONS[weapon.code]?.damage;
  const bonus =
    rule === "always" ||
    (rule === "attackedThisTurn" && s.player.flags[`attacked_${t.target}`]) ||
    (rule === "targetExhausted" && activeEnemy(s, t.target)?.exhausted);
  // Caustic Reaction: "If you control 2 or more clues, this attack deals +1
  // damage."
  const caustic = t.source === "60261" && s.player.clues >= 2 ? 1 : 0;
  // Caustic Reaction (2): "If you succeed and you control 2 or more clues,
  // this attack deals +2 damage instead." (The +1 is its extra damage.)
  const caustic2 = t.source === "60273" && s.player.clues >= 2 ? 1 : 0;
  // A Sudden Fall: "If the targeted enemy is exhausted, this attack deals +1
  // damage."
  const fall =
    t.source === "60367" && activeEnemy(s, t.target)?.exhausted
      ? 1
      : // A Sudden Fall (2): "If the targeted enemy is exhausted, this
        // attack deals +2 damage."
        t.source === "60378" && activeEnemy(s, t.target)?.exhausted
        ? 2
        : 0;
  // Consume Life: "This attack deals +1 damage."
  const life =
    (t.source === "60462" ? 1 : 0) +
    // Longbow: "deal +2 damage for this attack."
    (weapon && WEAPONS[weapon.code]?.ability === "longbow" ? 2 : 0);
  // Switchblade: "If you succeed by 2 or more, this attack deals +1 damage."
  const blade =
    weapon &&
    WEAPONS[weapon.code]?.ability === "switchblade" &&
    (t.margin || 0) >= 2
      ? 1
      : 0;
  return (
    1 +
    (bonus ? 1 : 0) +
    caustic +
    caustic2 +
    fall +
    life +
    blade +
    (t.extraDamage || 0)
  );
}
function resolve(s: GameState) {
  const t = s.test!;
  s.testInProgress = true;
  const success = t.success!;
  const committed = t.committed
    .map((id) => committedCard(s, id)!)
    .filter(Boolean);
  // Normalize commitments from older saves, then discard only at ST.8.
  t.committed.forEach((id) => {
    const owner = commitOwner(s, id);
    if (owner) enterLimbo(s, id, owner);
  });
  s.test = null;
  const effects: Effect[] = [];
  const results: TimingGroup[] = [];
  const reactions: TimingGroup[] = [];
  /** Follow-ups that resolve after the attack's damage. */
  const after1: Effect[] = [];
  let retaliation: Effect | undefined;
  if (success) {
    switch (t.kind) {
      case "investigate": {
        const a = asset(s, t.source);
        const tool = a && TOOLS[a.code];
        const extra =
          committed.filter((c) => [C(39), "60267", "60219"].includes(c.code))
            .length +
          (tool?.ability === "fingerprint" ? 1 : 0) +
          // Clairvoyance: "discover 1 additional clue at this location."
          (tool?.ability === "clairvoyance" ? 1 : 0) +
          // Pilfer: "If you succeed, discover 2 additional clues."
          (t.source === "60315" ? 2 : 0) +
          // Deduction (2): "discover 1 additional clue at that location (2
          // additional clues instead if it succeeds by 2 or more)."
          committed.filter((c) => c.code === "60275").length *
            ((t.margin || 0) >= 2 ? 2 : 1) +
          // Words of Set: 1 additional clue for each secret spent.
          (t.extraClues || 0) +
          // Commune with the Cosmos: "discover X additional clues at your
          // location, where X is the amount of horror on you (to a maximum
          // of 4 additional clues)."
          (t.source === "60282" ? Math.min(4, s.player.horror) : 0);
        // Old Keyring: "If you succeed, remove 1 key from Old Keyring."
        if (tool?.ability === "keyring" && a)
          effects.push(eff("supply", { id: a.id }));
        // Glassing may discover 1 additional clue by discarding itself.
        if (attachmentAt(s, t.source)?.a.code === "60563")
          effects.push(
            eff("glassClue", {
              id: t.source,
              amount: 1 + extra,
              target: t.target,
            }),
          );
        else
          effects.push(
            eff("discover", { amount: 1 + extra, target: t.target }),
          );
        reactions.push(group("Joe Diamond · draw a card", [eff("joe")]));
        // Vault of Knowledge: "After you successfully investigate, exhaust
        // Vault of Knowledge and choose an investigator at your location:
        // That investigator draws 1 card."
        for (const v of s.player.assets.filter((x) => x.code === "60202"))
          reactions.push(
            group("Vault of Knowledge · a card", [eff("vault", { id: v.id })]),
          );
        const dorothy = has(s, C(30));
        if (dorothy && (t.margin === 1 || t.margin === 3))
          reactions.push(
            group("Dorothy Simmons", [eff("dorothy", { id: dorothy.id })]),
          );
        if (a && tool?.ability === "flashlight")
          effects.push(eff("flashlight", { id: a.id, target: t.target }));
        if (a && tool?.ability === "localMap")
          effects.push(eff("localMapMove", { id: a.id, target: t.target }));
        if (tool?.ability === "thievesKit")
          effects.push(eff("gain", { amount: 1 }));
        if (tool?.ability === "chronicle")
          effects.push(eff("chronicleClue", { target: t.target }));
        if (a && tool?.ability === "secondSight")
          effects.push(eff("secondSight", { id: a.id, target: t.target }));
        if (t.source === "breaking" && (t.margin || 0) >= 2)
          effects.push(eff("autoEvade"));
        // Stakeout: "If you succeed, heal 1 horror."
        if (t.source === "60166") effects.push(eff("heal", { horror: 1 }));
        // Stakeout (3): "discover 1 additional clue at your location and heal
        // 2 horror."
        if (t.source === "60179")
          effects.push(
            eff("discover", { amount: 1 }),
            eff("heal", { horror: 2 }),
          );
        // Clean Sweep: "If you discover the last clue at your location, you
        // may move to a connecting location."
        if (t.source === "60364")
          effects.push(
            eff("sweepMove", {
              amount: s.locations.find((l) => l.code === t.target)?.clues || 0,
            }),
          );
        break;
      }
      case "fight": {
        const a = asset(s, t.source);
        // An enemy immune to player card effects takes only the attack's 1
        // damage: a weapon's or a skill's extra damage does not affect it.
        // Nathaniel Cho: "When you deal damage to an enemy by an event or a
        // fight ability on an event: Deal 1 additional damage. (Limit once
        // per phase.)"
        // Used only when it adds damage: not against an enemy the attack
        // already defeats, nor against Tommy Malloy (1 damage at a time).
        const hit = activeEnemy(s, t.target);
        const base =
          attackDamage(s, t) +
          committed.filter((c) => DAMAGE_SKILLS.has(c.code)).length;
        const nathaniel =
          s.player.code === "60101" &&
          card(t.source || "")?.type_code === "event" &&
          !s.player.flags[`nathaniel_${s.phase}`] &&
          !!hit &&
          hit.code !== "60103" &&
          enemyHealth(s, hit) - hit.damage > base;
        if (nathaniel) s.player.flags[`nathaniel_${s.phase}`] = true;
        // Winchester Model 52: "If you succeed, automatically evade the
        // targeted enemy."
        if (
          t.source === "winchester" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          after1.push(eff("evadeEnemy", { id: t.target }));
        // Bend Blood: "If you succeed, deal 1 damage to each other enemy at
        // your location. Each enemy dealt damage by Bend Blood cannot attack
        // you for the remainder of the round."
        if (t.source === "60483")
          after1.push(eff("bendBlood", { target: t.target }));
        // Dread Curse of Azathoth: "If this attack defeats an enemy, remove 1
        // doom from Dread Curse of Azathoth."
        if (a?.code === "60474")
          after1.push(eff("curseDefeat", { id: a.id, target: t.target }));
        const damage = immune(activeEnemy(s, t.target)?.code || "")
          ? 1
          : attackDamage(s, t) +
            committed.filter((c) => DAMAGE_SKILLS.has(c.code)).length +
            // Vicious Blow (2): "+2 damage instead if it succeeds by 2 or more."
            ((t.margin || 0) >= 2
              ? committed.filter((c) => c.code === "60176").length
              : 0) +
            (nathaniel ? 1 : 0);
        // Cheap Shot: "If you succeed by 2 or more, automatically evade the
        // attacked enemy."
        if (t.source === "60312" && (t.margin || 0) >= 2)
          after1.push(eff("evadeEnemy", { id: t.target }));
        // Mauser C96: "If you succeed by 2 or more, either ready Mauser C96
        // or gain 1 resource."
        if (a && WEAPONS[a.code]?.ability === "mauser" && (t.margin || 0) >= 2)
          after1.push(eff("mauserChoice", { id: a.id }));
        if (t.source === "60117" && t.variant !== "second")
          after1.push(eff("oneTwo", { target: t.target }));
        if (attachmentAt(s, t.source)?.a.code === "60566")
          effects.push(
            eff("waitDamage", {
              id: t.source,
              target: t.target,
              amount: damage,
            }),
          );
        else
          effects.push(
            eff("fightResult", {
              id: t.target,
              source: t.source,
              amount: damage,
            }),
          );
        if (a && WEAPONS[a.code]?.ability === "pocketknife")
          effects.push(eff("knifeGain", { id: a.id, target: t.target }));
        if (a?.code === C(77))
          effects.push(eff("cleaverHeal", { id: t.target }));
        if (t.source === "60462")
          effects.push(eff("lifeHeal", { id: t.target }));
        // Polished Cane: "If this attack succeeds by 2 or more against a
        // non-Elite enemy, you may exhaust Polished Cane to automatically
        // evade that enemy."
        if (a && WEAPONS[a.code]?.ability === "cane" && (t.margin || 0) >= 2)
          effects.push(eff("caneEvade", { id: a.id, target: t.target }));
        break;
      }
      case "evade": {
        effects.push(
          eff("testEvade", {
            id: t.target,
            data: {
              slippery:
                committed.some((c) => c.code === C(80)) ||
                // Quick Exit: "If you succeed by 2 or more and the evaded
                // enemy is non-Elite, that enemy does not ready during the
                // next upkeep phase."
                (["60366", "60314"].includes(t.source || "") &&
                  (t.margin || 0) >= 2 &&
                  !immune(activeEnemy(s, t.target)?.code || "")) ||
                // Quick Exit (2): "If you succeed and the evaded enemy is
                // non-Elite, that enemy does not ready during the next
                // upkeep phase."
                (t.source === "60377" &&
                  !immune(activeEnemy(s, t.target)?.code || "")),
            },
          }),
        );
        if (t.source === "cracks") effects.push(eff("cracksMove"));
        if (
          t.source === "60576" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(eff("enemyDamage", { id: t.target, amount: 1 }));
        if (attachmentAt(s, t.source)?.a.code === "60562")
          effects.push(eff("decoyMove", { id: t.source }));
        const meld = asset(s, t.source);
        if (meld?.code === "60461" || meld?.code === "60482")
          effects.push(eff("meldMove", { id: meld.id }));
        // Ineffable Truth: "If you succeed, deal 1 damage to the evaded enemy."
        if (
          meld?.code === "60409" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(eff("enemyDamage", { id: t.target, amount: 1 }));
        // Right Under Their Noses: "Play after you successfully evade an enemy."
        reactions.push(
          group("Right Under Their Noses", [
            eff("noses", { amount: t.margin || 0 }),
          ]),
        );
        // Unflappable: "If you succeed and you control 2 or more clues, heal 1
        // horror."
        if (t.source === "60262" && s.player.clues >= 2)
          effects.push(eff("heal", { horror: 1 }));
        // Unflappable (1): "If you succeed, heal 2 horror from among cards
        // you control."
        if (t.source === "60271")
          effects.push(eff("unflappableHeal", { amount: 2 }));
        if (
          t.source === "shove" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(eff("enemyDamage", { id: t.target, amount: 1 }));
        break;
      }
      case "parley": {
        // “Make ’em sing”: "automatically evade that enemy and discover 1
        // clue at your location."
        // The evasion and the clue are one effect. An ability that triggers
        // after the evasion (Black Chamber Operative) waits for both, so the
        // clue is taken first.
        if (t.source === "60160")
          effects.push(
            eff("discover", { amount: 1 }),
            eff("evadeEnemy", { id: t.target }),
          );
        else if (t.source === "60274")
          effects.push(eff("hypnotize", { id: t.target }));
        else effects.push(eff("testParley", { id: t.target }));
        break;
      }
      case "extinguish":
        effects.push(eff("testExtinguish", { target: t.target }));
        break;
      case "necronomicon":
        effects.push(eff("removeThreat", { code: C(12) }));
        break;
      case "ability":
        if (asset(s, t.source)?.code === "60252")
          effects.push(eff("psychHeal"));
        // Feed the Mind: "For each point you succeed by (to a maximum of 3),
        // draw 1 card."
        if (asset(s, t.source)?.code === "60209" && (t.margin || 0) > 0)
          effects.push(eff("drawOne", { amount: Math.min(3, t.margin || 0) }));
        break;
    }
    // A Test of Will: its test names the treachery it may cancel.
    if (t.source === "60513" && t.target)
      s.flags[`willCanceled_${t.target}`] = true;
    // Establish Motive: "the performing investigator searches the top 6 cards
    // of their deck for an Insight event, draws it, and shuffles their deck."
    for (const c of committed)
      if (c.code === "60268")
        results.push(
          group("Establish Motive · search for an Insight event", [
            eff("searchFind", {
              actor: s.player.code,
              code: "60268",
              data: { trait: "Insight", type: "event", draw: true },
            }),
          ]),
        );
    // Literary Analysis: "replenish 1 secret on a Tome asset at your location."
    for (const c of committed)
      if (c.code === "60269")
        results.push(
          group("Literary Analysis · replenish 1 secret", [
            eff("replenishTome", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
            }),
          ]),
        );
    for (const c of committed) {
      // Blood Curse (3): "If this test is successful, deal 1 damage to a card
      // with health at your location."
      if (c.code === "60477")
        results.push(
          group("Blood Curse · deal 1 damage", [
            eff("curse3", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
            }),
          ]),
        );
      // Blood Curse: "If this skill test is successful, take 1 direct damage."
      if (c.code === "60467") {
        const owner = commitOwner(s, c.id)?.code || s.player.code;
        results.push(
          group(
            `Blood Curse · ${card(owner).name} takes 1 direct damage`,
            [
              eff("damage", {
                actor: owner,
                damage: 1,
                direct: true,
                source: "60467",
              }),
            ],
            1,
          ),
        );
      }
      // Cosmic Guidance: "heal 1 damage from the performing investigator."
      if (c.code === "60468")
        results.push(
          group(`Cosmic Guidance · heal 1 damage`, [
            eff("healDamage", { target: s.player.code, amount: 1 }),
          ]),
        );
    }
    // Do-or-Die: "If this skill test is successful, choose a [survivor]
    // asset or event in your discard pile and add it to your hand."
    for (const c of committed)
      if (c.code === "60568")
        results.push(
          group("Do-or-Die · return a Survivor card", [
            eff("returnFromDiscard", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
              source: "60568",
            }),
          ]),
        );
    // Marie Lambeau's elder sign: "+0. If you succeed, heal 1 damage."
    if (t.tokens.includes("elder_sign") && s.player.code === "60451")
      results.push(
        group("Marie’s elder sign · heal 1 damage", [
          eff("healDamage", { target: s.player.code, amount: 1 }),
        ]),
      );
    // "If this test is successful, the performing investigator draws 1
    // card." The reward goes to whoever takes the test, even when a teammate
    // committed the skill.
    for (const c of committed)
      if (SKILL_DRAW_ON_SUCCESS.has(c.code))
        results.push(
          group(
            `${card(c.code).name} · ${card(s.player.code).name} draws a card`,
            [eff("draw", { actor: s.player.code })],
          ),
        );
    if (t.tokens.includes("elder_sign") && s.player.code === C(4))
      results.push(
        group("Joe’s elder sign · draw a card and gain 1 resource", [
          eff("draw"),
          eff("gain", { amount: 1 }),
        ]),
      );
  } else {
    if (t.kind === "fight") {
      const en = activeEnemy(s, t.target);
      if (en?.engagedWith && en.engagedWith !== s.player.code) {
        const damage = attackDamage(s, t);
        effects.push(eff("damage", { actor: en.engagedWith, damage }));
      }
      // Becky's reaction and Adapt and Overcome ignore the keyword.
      const ignored =
        t.ignoreRetaliate || committed.some((c) => c.code === "60167");
      if (en && !en.exhausted && card(en.code).text?.includes("Retaliate")) {
        if (!ignored)
          retaliation = eff("attack", { id: en.id, source: "retaliate" });
        else
          log(
            s,
            `${card(en.code).name} does not retaliate: this attack ignores the keyword.`,
          );
      }
    }
    const margin = Math.abs(t.margin || 0);
    if (t.kind === "necronomicon")
      effects.push(
        eff("threatToDeck", { code: C(12) }),
        eff("damage", { horror: 1, source: C(12) }),
      );
    switch (t.source) {
      case "agenda1":
        effects.push(eff("damage", { horror: 1 }));
        break;
      case "agenda2":
        effects.push(eff("damage", { damage: 1 }));
        break;
      case "12126":
        effects.push(eff("forbidden", { amount: margin }));
        break;
      case "60254":
        effects.push(eff("curiosity", { amount: margin }));
        break;
      case "60256":
        effects.push(eff("discardRandom"));
        break;
      case "12127":
        effects.push(eff("damage", { damage: 1 }), eff("discardRandom"));
        break;
      case "12128":
        effects.push(eff("compulsion", { amount: margin }));
        break;
      case "12130":
        effects.push(eff("damage", { damage: margin }));
        break;
      case "12131":
        effects.push(eff("mutated"));
        break;
    }
    for (const token of t.tokens)
      if (token === "tablet" && t.defiance !== "tablet")
        results.push(
          group("Tablet · take 1 damage", [eff("damage", { damage: 1 })]),
        );
    if (
      t.tokens.includes("elder_thing") &&
      t.defiance !== "elder_thing" &&
      (hardDifficulty(s) || margin >= 2)
    ) {
      results.push(
        group("Elder thing · draw Fire! from the discard pile", [
          eff("tokenFire"),
        ]),
      );
    }
  }
  // Lucky Cigarette Case: "After you succeed at a skill test by 2 or more,
  // exhaust Lucky Cigarette Case: Draw 1 card."
  if (success && (t.margin || 0) >= 2)
    for (const a of s.player.assets.filter((x) => x.code === "60308"))
      reactions.push(
        group("Lucky Cigarette Case · draw 1 card", [
          eff("cigarette", { id: a.id }),
        ]),
      );
  const owned = (c: Instance) => commitOwner(s, c.id)?.code || s.player.code;
  for (const c of committed) {
    // Nimble: "For each point this skill test succeeds by, after it
    // resolves, you may immediately move to a connecting location (to a
    // maximum of 3 times)."
    if (c.code === "60317" && success && (t.margin || 0) > 0)
      results.push(
        group("Nimble · move", [
          eff("nimble", { amount: Math.min(3, t.margin || 0) }),
        ]),
      );
    // Opportunist: "If you succeed by 3 or more, return Opportunist to your
    // hand after this test instead of discarding it."
    // Arrogance: "If this test succeeds, return this skill to your hand."
    // Reckless: "If this test fails, return this skill to your hand."
    if (
      (c.code === "60319" && success && (t.margin || 0) >= 3) ||
      (c.code === "60303" && success) ||
      (c.code === "60304" && !success)
    )
      results.push(
        group(
          `${card(c.code).name} · back to hand`,
          [eff("returnCommitted", { actor: owned(c), data: { ids: [c.id] } })],
          1,
        ),
      );
  }
  // Crystal Pendulum: "If this test succeeds by that number or fails by that
  // number, draw 1 card."
  for (const guess of t.pendulum || [])
    if (Math.abs(t.margin || 0) === guess.n)
      results.push(
        group(`Crystal Pendulum · ${card(guess.owner).name} draws 1 card`, [
          eff("drawOne", { actor: guess.owner, amount: 1 }),
        ]),
      );
  // Prescient: "if a chaos token of the named type was revealed during this
  // test, you may return a Spell card from your discard pile to your hand."
  const seen = [...t.tokens, ...(t.drawn || [])];
  for (const named of t.prescient || [])
    if (
      seen.some((x) =>
        named.kind === "symbol"
          ? CHAOS_SYMBOLS.has(x)
          : !CHAOS_SYMBOLS.has(x) &&
            Math.abs(Number(x)) % 2 === (named.kind === "even" ? 0 : 1),
      )
    )
      results.push(
        group("Prescient · return a Spell", [
          eff("returnFromDiscard", { actor: named.owner, source: "60419" }),
        ]),
      );
  // Winifred Habbamock's elder sign: "+1. After this test ends, for every 2
  // points you succeeded by, return a card you committed to this test to
  // your hand."
  if (
    t.tokens.includes("elder_sign") &&
    s.player.code === "60301" &&
    success &&
    (t.margin || 0) >= 2
  )
    results.push(
      group("Winifred’s elder sign · return committed cards", [
        eff("winifredSign", {
          amount: Math.floor((t.margin || 0) / 2),
          data: {
            ids: t.committed.filter(
              (id) => commitOwner(s, id)?.code === s.player.code,
            ),
          },
        }),
      ]),
    );
  // Harvey Walters's elder sign: "+1. Draw 1 card."
  if (t.tokens.includes("elder_sign") && s.player.code === "60201")
    results.push(group("Harvey’s elder sign · draw 1 card", [eff("draw")]));
  // Nathaniel Cho's elder sign: "If this skill test is successful during an
  // attack, return an event from your discard pile to your hand."
  if (
    success &&
    t.kind === "fight" &&
    t.tokens.includes("elder_sign") &&
    s.player.code === "60101"
  )
    results.push(
      group("Nathaniel’s elder sign · return an event", [
        eff("returnFromDiscard", { source: "60101" }),
      ]),
    );
  // Miguel de la Cruz's elder sign: "You may add a Trick or Trap card in
  // your discard pile to your hand."
  if (t.tokens.includes("elder_sign") && s.player.code === "60551")
    results.push(
      group("Miguel’s elder sign · a Trick or Trap card", [
        eff("returnFromDiscard", { source: "60551" }),
      ]),
    );
  // Retests are offered after the attack has fully resolved (an elusive enemy
  // has moved by then).
  const retests: Effect[] = [];
  if (!success) {
    // On the Brink: "If this test fails, return each other card committed to
    // this test to its owner's hand."
    const brink = committed.find((c) => c.code === "60569");
    if (brink)
      results.push(
        group(
          "On the Brink · return the other committed cards",
          [
            eff("brink", {
              data: { ids: t.committed.filter((id) => id !== brink.id) },
            }),
          ],
          1,
        ),
      );
    // Daniel Jameson retries a failed attack or evasion; Old Compass a
    // failed investigation with it.
    const again = (a: Asset) =>
      group(`${card(a.code).name} · test again`, [
        eff("retest", {
          id: a.id,
          data: { test: { ...t, committed: [], tokens: [] } },
        }),
      ]);
    if (["fight", "evade"].includes(t.kind))
      for (const a of s.player.assets.filter((x) => x.code === "60555"))
        retests.push(again(a).effects[0]);
    const compass = asset(s, t.source);
    if (t.kind === "investigate" && compass?.code === "60558")
      retests.push(again(compass).effects[0]);
    // Rabbit's Foot: "After you fail a skill test, exhaust Rabbit's Foot:
    // Draw 1 card."
    for (const a of s.player.assets.filter((x) =>
      ["60560", "60510"].includes(x.code),
    ))
      reactions.push(
        group("Rabbit’s Foot · draw 1 card", [eff("rabbit", { id: a.id })]),
      );
  }
  if (t.tokens.includes("elder_sign") && s.player.code === C(10))
    results.push(
      group("Dexter’s elder sign · return an asset to hand", [
        eff("dexterSign"),
      ]),
    );
  if (success && t.tokens.includes("elder_sign") && s.player.code === C(13))
    results.push(
      group("Isabelle’s elder sign · heal 1 horror", [
        eff("heal", { horror: 1 }),
      ]),
    );
  if (!success && t.kind === "investigate" && Math.abs(t.margin || 0) <= 2)
    reactions.push(group("Look what I found!", [eff("lookFound")]));
  if (!success) {
    // Stella Clark: "After you fail a skill test: You may take an
    // additional action during your turn this round. (Limit once per
    // round.)"
    if (s.player.code === "60501" && !s.player.flags.stella)
      reactions.push(
        group("Stella Clark · an additional action", [eff("stella")]),
      );
    // Atychiphobia: "Forced - After you fail a skill test: Take 1 horror."
    if (s.player.threats.includes("60504"))
      results.push(
        group(
          "Atychiphobia · take 1 horror",
          [eff("damage", { horror: 1, source: "60504" })],
          1,
        ),
      );
    // Grimm's Fairy Tales: "After an investigator at your location fails a
    // skill test by 2 or more ... heal 1 horror from that investigator."
    if ((t.margin || 0) <= -2)
      for (const p of survivors(s).filter(
        (x) => x.location === s.player.location,
      ))
        for (const a of p.assets.filter((x) => x.code === "60506"))
          reactions.push(
            group(`Grimm's Fairy Tales · ${card(p.code).name}`, [
              eff("grimm", { actor: p.code, id: a.id, target: s.player.code }),
            ]),
          );
    // .18 Derringer: "If you fail, place 1 ammo on .18 Derringer."
    const derringer = asset(s, t.source);
    if (
      t.kind === "fight" &&
      derringer &&
      WEAPONS[derringer.code]?.ability === "derringer"
    )
      results.push(
        group(".18 Derringer · 1 ammo back", [
          eff("derringerAmmo", { id: derringer.id }),
        ]),
      );
    // Grit Your Teeth: "Play after you fail a skill test."
    reactions.push(group("Grit Your Teeth", [eff("grit")]));
    // Dumb Luck: "Play after you fail a skill test by 2 or less during an
    // evasion attempt against a non-Elite enemy."
    const dodged = activeEnemy(s, t.target);
    if (
      t.kind === "evade" &&
      Math.abs(t.margin || 0) <= 2 &&
      dodged &&
      !hasTrait(dodged.code, "Elite") &&
      !dodged.owner &&
      !immune(dodged.code)
    )
      reactions.push(group("Dumb Luck", [eff("dumbLuck", { id: dodged.id })]));
    // Oops!: "Play after you fail a skill test by 2 or less while attacking
    // an enemy engaged with you. Deal this attack's damage to a different
    // enemy at your location."
    if (
      t.kind === "fight" &&
      Math.abs(t.margin || 0) <= 2 &&
      dodged?.engagedWith === s.player.code
    )
      reactions.push(
        group("Oops!", [
          eff("oops", { id: dodged.id, amount: attackDamage(s, t) }),
        ]),
      );
    // Take Heart: "If this test fails, the performing investigator draws 2
    // cards and gains 2 resources."
    for (const c of committed)
      if (c.code === "60519")
        results.push(
          group("Take Heart · draw 2, gain 2", [
            eff("drawOne", { amount: 2 }),
            eff("gain", { amount: 2 }),
          ]),
        );
  }
  // Stella Clark chose to fail automatically: "heal 1 damage and 1 horror."
  if (t.stellaSign && s.player.code === "60501")
    results.push(
      group("Stella’s elder sign · heal", [
        eff("heal", { damage: 1, horror: 1 }),
      ]),
    );
  // André Patel: "After you succeed at a skill test by 2 or more during your
  // turn: You may take an additional action this turn. (Limit once per round.)"
  if (
    success &&
    (t.margin || 0) >= 2 &&
    s.player.code === "60351" &&
    ownTurn(s)
  )
    reactions.push(
      group("André Patel · take an additional action", [eff("andre")]),
    );
  for (const c of committed) {
    // "Watch this!": "If you succeed by 1 or more, gain twice that many
    // resources."
    const wager = t.wagers?.[c.id] || 0;
    if (c.code === "60371" && success && (t.margin || 0) >= 1 && wager)
      results.push(
        group(`“Watch this!” · gain ${2 * wager} resources`, [
          eff("gain", { amount: 2 * wager }),
        ]),
      );
    // Out the Door: "If this skill test fails, that investigator loses 2
    // resources."
    if (c.code === "60370" && !success)
      results.push(
        group("Out the Door · lose 2 resources", [eff("gain", { amount: -2 })]),
      );
    // Out the Door (1): "If this skill test fails, that investigator loses 4
    // resources."
    if (c.code === "60373" && !success)
      results.push(
        group("Out the Door · lose 4 resources", [eff("gain", { amount: -4 })]),
      );
  }
  // Eldritch Whispers: "If a symbol token is revealed during this test,
  // place up to 2 charges or 2 secrets among assets you control."
  if (t.tokens.some((x) => CHAOS_SYMBOLS.has(x)))
    for (const c of committed)
      if (c.code === "60471")
        results.push(
          group("Eldritch Whispers · place 2 charges or secrets", [
            eff("whispers", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
              amount: 2,
            }),
          ]),
        );
  // Dread Curse of Azathoth: "If a [skull] or [elder_thing] token is
  // revealed during this test, remove all doom from this card."
  const curse = asset(s, t.source);
  if (
    curse?.code === "60474" &&
    t.tokens.some((x) => x === "skull" || x === "elder_thing") &&
    curse.doom
  )
    results.push(
      group("Dread Curse of Azathoth · remove all doom", [
        eff("curseClear", { id: curse.id }),
      ]),
    );
  // Lockpicks: "If you do not succeed by at least 2, discard Lockpicks."
  const picks = asset(s, t.source);
  if (
    picks &&
    TOOLS[picks.code]?.ability === "lockpicks" &&
    !(success && (t.margin || 0) >= 2)
  )
    results.push(
      picks.code === "60372"
        ? group("Lockpicks · remove 1 supply", [
            eff("supply", { id: picks.id }),
          ])
        : group("Lockpicks · discarded", [
            eff("discardAsset", { id: picks.id }),
          ]),
    );
  if (!success) {
    // Weight of the World: "Forced - When you fail a skill test while Weight
    // of the World is in play, take 1 horror and shuffle it back into your
    // deck."
    if (s.player.threats.includes("60355"))
      results.push(
        group(
          "Weight of the World · take 1 horror",
          [
            eff("damage", { horror: 1, source: "60355" }),
            eff("threatToDeck", { code: "60355" }),
          ],
          1,
        ),
      );
    // Unaware: "Forced - The first time you fail a skill test during your
    // turn: Draw the top card of the encounter deck. If that card is an
    // enemy, discard Unaware."
    if (
      s.player.threats.includes("60356") &&
      ownTurn(s) &&
      !s.player.flags.unaware
    )
      results.push(
        group("Unaware · draw an encounter card", [eff("unaware")], 1),
      );
    // Marcus Sengstacke: "Forced - After you fail a skill test: Deal 1 horror
    // to Marcus Sengstacke."
    for (const m of s.player.assets.filter((a) =>
      ["60362", "60375"].includes(a.code),
    ))
      results.push(
        group("Marcus Sengstacke · 1 horror", [eff("marcus", { id: m.id })], 1),
      );
  }
  // Overconfident: "Forced - After you fail a skill test: Take 1 damage."
  if (!success && s.player.threats.includes("60154"))
    reactions.push(
      group(
        "Overconfident · take 1 damage",
        [eff("damage", { damage: 1, source: "60154" })],
        1,
      ),
    );
  if (!success && t.source === "shove") s.player.flags.shove = true;
  if (success && (t.margin || 0) >= 2) {
    const a = has(s, C(44));
    if (a && !a.exhausted)
      reactions.push(
        group(card(C(44)).name, [
          eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
        ]),
      );
    if (committed.some((c) => c.code === C(53)))
      results.push(
        group(`${card(C(53)).name} · disengage and move`, [
          eff("cracksMove", { title: card(C(53)).name }),
        ]),
      );
  }
  const after = [eff("endTest", { data: { ids: t.committed } })];
  // Elusive: after this enemy is attacked while it is ready.
  const attacked = t.kind === "fight" ? activeEnemy(s, t.target) : undefined;
  after.unshift(...retests);
  // Live and Learn: "Play after a skill test you failed ends. Attempt that
  // test again. You get +2 skill value for this test."
  if (!success)
    after.splice(
      after.length,
      0,
      eff("liveLearn", { data: { test: { ...t, committed: [], tokens: [] } } }),
    );
  if (attacked && elusive(attacked.code) && !attacked.exhausted)
    after.unshift(eff("elusive", { id: attacked.id, actor: "scenario" }));
  // Thompson Submachine Gun: "After you resolve the above ability, spend 1
  // ammo: Fight. This attack deals +1 damage."
  if (t.kind === "fight" && t.variant !== "thompson2") {
    const gun = asset(s, t.source);
    if (gun && WEAPONS[gun.code]?.ability === "thompson")
      after.push(eff("thompson", { id: gun.id }));
  }
  if (t.kind === "fight" && t.variant !== "twin45") {
    const a = asset(s, t.source);
    if (a && WEAPONS[a.code]?.ability === "twin45")
      after.push(eff("twin45", { id: a.id }));
  }
  if (t.tokens.includes("elder_sign") && s.player.code === C(7))
    after.push(eff("freeMove", { source: "disengage" }));
  // Clean Sweep (2): "After this test resolves, you may move to a connecting
  // location."
  if (t.source === "60376") after.push(eff("sweep2Move"));
  front(s, ...(retaliation ? [retaliation] : []), ...after);
  ordered(s, "Choose test reaction order", reactions);
  effects.push(...after1);
  // Neither Rain nor Snow: "If this skill test fails, cancel all effects of
  // the failed test."
  if (!success && committed.some((c) => c.code === "60502")) {
    effects.length = 0;
    retaliation = undefined;
    s.queue = s.queue.filter(
      (q) =>
        !(q.kind === "attack" && q.source === "retaliate" && q.id === t.target),
    );
    for (let i = results.length - 1; i >= 0; i--)
      if (/^(Tablet|Elder thing) ·/.test(results[i].label))
        results.splice(i, 1);
    log(
      s,
      "Neither Rain nor Snow cancels the effects of the failed test.",
      "good",
    );
  }
  if (effects.length) results.unshift(group(t.title, effects));
  ordered(s, "Choose skill test result order", results);
}
function hardDifficulty(s: GameState) {
  return s.difficulty === "hard" || s.difficulty === "expert";
}
/** Chance to pass with current commitments, before optional reactions.
 * Uses only the public bag and test state, never the seed. */
export function successChance(
  s: GameState,
  value: number,
  difficulty: number,
  p = s.player,
): number {
  const t = p.code === s.player.code ? s.test : undefined;
  const passes = (mod: number) => Number(Math.max(0, value + mod) >= difficulty);
  const ignored = t?.defiance;
  const candles = t?.candled ? 0 : candleBonus(p);
  if (t?.autoFail) return 0;
  if (t?.early || t?.stage === "revealed") {
    if (t.tokens.includes("auto_fail")) return 0;
    const lit = t.tokens.some((x) => candleSymbol(x, ignored));
    return passes(t.modifier + (lit ? candles : 0));
  }
  if (p.flags.willToSurvive) return passes(0);

  // A non-ignored tablet is the only token that extends a draw. The number
  // already revealed fully determines the penalty and the remaining pool.
  const redraw = (token: string) => token === "tablet" && token !== ignored;
  const tabletMod = tokenModifier(s, "tablet", p);
  const result = (token: string, tablets: number) => {
    if (token === "auto_fail") return 0;
    const mod = token === ignored ? 0 : tokenModifier(s, token, p);
    const lit = tablets > 0 || candleSymbol(token, ignored);
    return passes(tablets * tabletMod + mod + (lit ? candles : 0));
  };
  const sealed = sealedPremonition(s)?.asset.sealed;
  if (sealed && !redraw(sealed)) return result(sealed, 0);
  const others = s.bag.filter((token) => !redraw(token));
  const tablets = s.bag.length - others.length;
  const walk = (drawn: number): number => {
    // A sealed tablet was already outside the bag, but counts for the
    // chain's penalty and its upper bound just like an ordinary draw.
    const count = drawn + (sealed ? 1 : 0);
    const remaining = s.bag.length - drawn;
    if (!remaining || count >= CHAIN_LIMIT)
      return passes(count * tabletMod + (count ? candles : 0));
    let total = 0;
    for (const token of others) total += result(token, count);
    if (tablets > drawn) total += (tablets - drawn) * walk(drawn + 1);
    return total / remaining;
  };
  return walk(0);
}
/** Resolve "when your turn begins" effects (Obsessive) before the first
 * action is chosen and paid for. Returns true when the turn just began. */
function turnStartFirst(s: GameState) {
  if (
    s.player.turnStarted ||
    s.phase !== "investigation" ||
    s.status !== "playing" ||
    s.player.status !== "active" ||
    s.player.turnEnded ||
    s.window ||
    s.test ||
    s.decision ||
    s.queue.length ||
    (!s.player.threats.includes("60204") && !has(s, "60384"))
  )
    return false;
  beginTurn(s);
  drain(s);
  return true;
}
function beginTurn(s: GameState) {
  if (s.player.turnStarted) return;
  s.player.turnStarted = true;
  for (const p of party(s)) delete p.flags.woundedMove;
  s.turnInvestigator = s.player.code;
  // Stella Clark's additional action earned before her turn.
  if (s.player.flags.stellaLater) {
    delete s.player.flags.stellaLater;
    s.player.actions++;
  }
  // Obsessive: "Forced - When your turn begins: Discard 1 non-weakness card
  // at random from your hand."
  if (s.player.threats.includes("60204")) front(s, eff("obsessive"));
  // The Red Clock: "Forced - After your turn begins".
  for (const clock of s.player.assets.filter((a) => a.code === "60384"))
    enqueue(s, eff("redClock", { id: clock.id }));
  // Only the additional action here: a defeat check now would come in the
  // middle of paying for the first action.
  blackFan(s, false);
  const a = has(s, C(72));
  if (a && (a.damage || a.horror)) front(s, eff("aleks", { id: a.id }));
}
function spend(s: GameState, n: number) {
  s.player.resources -= n;
  if (n > 0 && s.player.threats.includes(C(103)))
    front(s, eff("damage", { damage: 1, source: C(103) }));
}
/** The Black Fan: "While you have 15+ resources, you may take an additional
 * action during your turn." The action is given once per turn, as soon as
 * the investigator has 15 resources on their turn. Losing resources lowers
 * health and sanity at once. */
function blackFan(s: GameState, defeat = true) {
  const p = s.player;
  if (p.status !== "active" || !p.assets.some((a) => a.code === "60379"))
    return;
  if (
    fan(p, 15) &&
    s.phase === "investigation" &&
    p.turnStarted &&
    !p.turnEnded &&
    s.turnInvestigator === p.code &&
    !p.flags.fanAction
  ) {
    p.flags.fanAction = true;
    p.actions++;
    log(s, "The Black Fan: an additional action this turn.", "good");
  }
  if (
    defeat &&
    !s.decision &&
    !s.test &&
    (p.damage >= health(s) || p.horror >= sanity(s))
  )
    checkDefeat(s);
}
function useSupply(s: GameState, a: Asset) {
  a.uses--;
  if (a.uses <= 0 && DISCARD_WHEN_EMPTY.has(a.code)) discardAsset(s, a.id);
}
export const commitOwner = (s: GameState, id: string) =>
  party(s).find(
    (p) =>
      p.hand.some((c) => c.id === id) ||
      (s.limbo || []).some((c) => c.id === id && c.owner === p.code),
  );
const committedCard = (s: GameState, id: string) =>
  commitOwner(s, id)?.hand.find((c) => c.id === id) ||
  s.limbo?.find((c) => c.id === id);
export const commitCards = (s: GameState, p: Investigator) => [
  ...p.hand,
  ...(s.limbo || []).filter(
    (c) => c.owner === p.code && s.test?.committed.includes(c.id),
  ),
];
function refreshTest(s: GameState) {
  const t = s.test!;
  const failed = t.tokens.includes("auto_fail") || t.autoFail;
  t.margin =
    (failed ? 0 : Math.max(0, testValue(s) + t.modifier)) - t.difficulty;
  t.success = !failed && t.margin >= 0;
  // Granny Orne: the test still fails, by 1 less or 1 more.
  if (!t.success && t.marginShift)
    t.margin = Math.min(0, t.margin + t.marginShift);
}
function evadeEnemy(s: GameState, id: string, slippery = false) {
  const en = activeEnemy(s, id);
  if (!en) return;
  en.engaged = false;
  delete en.engagedWith;
  en.exhausted = true;
  if (slippery && !card(en.code).traits?.includes("Elite")) en.skipReady = true;
  log(s, `${card(en.code).name} is evaded.`, "good");
  const follow: TimingGroup[] = [];
  if (en.code === C(9)) {
    follow.push(
      group(
        "Black Chamber Operative",
        [
          s.player.clues
            ? eff("dropClue")
            : eff("operativeAttack", { id: en.id }),
        ],
        0,
      ),
    );
  }
  const ops = has(s, C(8)),
    fingers = has(s, C(48));
  if (ops && !ops.exhausted)
    follow.push(group(card(C(8)).name, [eff("covert", { id: ops.id })]));
  if (fingers && !fingers.exhausted)
    follow.push(
      group("Sticky Fingers", [
        eff("assetReward", { id: fingers.id, amount: 1, source: "gain" }),
      ]),
    );
  ordered(s, "Choose evasion effect order", follow, s.leadInvestigator);
}
function actionCost(
  s: GameState,
  n: number,
  safe: boolean,
  isAction = n > 0,
  provokes = n > 0,
) {
  const first = s.player.actionsTaken === 0;
  beginTurn(s);
  if (s.player.status !== "active") return;
  s.player.actions -= n;
  if (n > 0) s.player.flags.spent = Number(s.player.flags.spent || 0) + n;
  if (isAction) s.player.actionsTaken++;
  if (provokes && !safe && !(has(s, C(115)) && first))
    enqueue(
      s,
      eff("orderAttacks", {
        source: "opportunity",
        data: {
          ids: engaged(s)
            .filter((en) => !en.exhausted)
            .map((en) => en.id),
        },
      }),
    );
}
export function reduceGame(
  state: GameState,
  action: Action,
  options: { tempo?: Tempo } = {},
): GameState {
  // Presentation pacing only: which recorded events wait for confirmation.
  setTempo(options.tempo || "detailed");
  if (state.introduction && state.introduction !== "complete") {
    if (
      action.type !== "continueIntroduction" ||
      action.page !== state.introduction
    )
      return state;
    const s = structuredClone(state);
    s.introduction = action.page === "campaign" ? "scenario" : "complete";
    return s;
  }
  if (action.type === "continueIntroduction") return state;
  if (action.type === "continue") {
    // An old click must never acknowledge a newer event.
    if (!state.event || action.eventId !== state.event.id) return state;
    const s = structuredClone(state);
    s.event = null;
    s.error = null;
    drain(s);
    return s;
  }
  if (state.event && action.type !== "clearError") return state;
  const before = visibleSnapshot(state);
  const result = reduceCore(state, action);
  if (result !== state)
    presentAction(result, before, action, state.eventSerial);
  return result;
}
function reduceCore(state: GameState, action: Action): GameState {
  const s = structuredClone(state);
  s.error = null;
  if (action.type === "clearError") return s;
  if (action.type === "openWindow") {
    if (
      s.window ||
      s.test ||
      s.decision ||
      s.queue.length ||
      s.phase !== "investigation" ||
      s.status !== "playing" ||
      s.player.status !== "active" ||
      s.player.turnEnded
    )
      return state;
    beginTurn(s);
    enqueue(
      s,
      eff("playerWindow", { title: "Between actions", actor: s.player.code }),
    );
    drain(s);
    return s;
  }
  if (action.type === "passWindow") {
    if (!s.window) return state;
    closeWindow(s);
    drain(s);
    return s;
  }
  if (action.type === "fast") {
    const selected = fastOptions(s).find((o) => o.id === action.id);
    if (!selected || !s.window) return state;
    const window = s.window;
    delete s.window;
    focus(s, selected.actor);
    front(s, eff("resumeWindow", { actor: "scenario", data: { window } }));
    const a = selected.action;
    if (a.type === "boost") {
      window.test!.bonus += boostAmount(s, asset(s, a.id)!, window.test!);
      spend(s, boostCost(asset(s, a.id)!.code));
    } else if (a.type === "play") {
      front(s, eff("perform", { title: "play", target: a.id }));
      payCost(s, handCard(s, a.id)!.code);
    } else if (a.type === "act" && a.kind === "isabelle") {
      const c = s.player.discard.find((x) => x.id === a.target);
      if (c && window.test) {
        s.player.discard = s.player.discard.filter((x) => x.id !== c.id);
        (s.limbo ||= []).push({
          ...c,
          owner: s.player.code,
          returnToDeck: true,
        });
        window.test.committed.push(c.id);
        s.player.flags.isabelle = true;
        log(
          s,
          `Isabelle Barnes takes 1 horror to commit ${card(c.code).name} from her discard pile.`,
        );
        front(
          s,
          eff("damage", { horror: 1, direct: true, source: C(13) }),
          ...(c.code === C(67)
            ? [eff("damage", { horror: 1, source: C(67) })]
            : []),
        );
      }
    } else if (a.type === "act" && a.kind === "wellConnected") {
      const well = asset(s, a.target);
      if (well && !well.exhausted && window.test) {
        const bonus = Math.floor(s.player.resources / 4);
        well.exhausted = true;
        window.test.bonus += bonus;
        log(s, `Well Connected: +${bonus} skill value for this test.`);
      }
    } else if (a.type === "act" && a.kind === "centerStage") {
      const stage = asset(s, a.target);
      if (stage && window.test) {
        const bonus = Number(s.player.flags.spent || 0);
        stage.exhausted = true;
        window.test.bonus += bonus;
        log(s, `Center Stage: +${bonus} skill value for this test.`);
        useSupply(s, stage);
      }
    } else if (a.type === "act" && a.kind === "scryingMirror") {
      // "Perform the 'reveal chaos token' step of the test now (before
      // committing cards), instead of after committing cards."
      const mirror = asset(s, a.target);
      const t = window.test;
      if (mirror && t) {
        mirror.exhausted = true;
        mirror.uses--;
        t.early = true;
        t.tokens = [];
        // The tokens belong to the performer's test (their elder sign).
        const owner = s.player.code;
        focus(s, window.actor);
        drawSkillTokens(s, t);
        focus(s, owner);
        log(
          s,
          `Scrying Mirror reveals ${t.tokens.join(", ").replaceAll("_", " ")} before cards are committed.`,
        );
      }
    } else if (a.type === "act" && a.kind === "pendulum") {
      const pendulum = asset(s, a.target);
      if (pendulum && window.test) {
        pendulum.exhausted = true;
        front(s, eff("pendulumName", { target: selected.actor }));
      }
    } else if (a.type === "act" && a.kind === "winifred") {
      if (window.test) {
        window.test.winifred = true;
        front(s, eff("drawOne", { amount: 1 }));
      }
    } else if (a.type === "act" && a.kind === "policeDog") {
      const dog = asset(s, a.target);
      if (dog && window.test) {
        dog.exhausted = true;
        // Police Dog (1): "+2 skill value for this test."
        window.test.bonus += dog.code === "60170" ? 2 : 1;
        log(
          s,
          `Police Dog: ${card(window.actor).name} gets +1 skill value for this test.`,
        );
      }
    } else if (a.type === "act") {
      if (a.kind === "move") s.flags.quad = true;
      front(
        s,
        eff("perform", { title: a.kind, target: a.target, source: a.source }),
      );
    }
    drain(s);
    return s;
  }
  if (s.window) return state;
  if (action.type === "switchInvestigator") {
    if (canSwitch(s, action.code)) {
      focus(s, action.code);
      s.turnInvestigator = action.code;
    } else
      s.error =
        "Finish this investigator’s turn and any pending choice before changing seats.";
    return s;
  }
  if (action.type === "mulligan") {
    if (s.status !== "mulligan") return state;
    const ids = [...new Set(action.ids)].filter((id) =>
      s.player.hand.some((c) => c.id === id),
    );
    const old = ids.map((id) => removeHand(s, id, false)!);
    const weak: Instance[] = [];
    while (s.player.hand.length < 5) {
      const c = s.player.deck.shift();
      if (!c) break;
      if (card(c.code).subtype_code) weak.push(c);
      else s.player.hand.push(c);
    }
    s.player.deck = shuffle(s, [...s.player.deck, ...old, ...weak]);
    s.player.mulliganDone = true;
    log(s, `${card(s.player.code).name} is ready.`, "story");
    const next = party(s).find((p) => !p.mulliganDone);
    if (next) focus(s, next.code);
    else {
      s.status = "playing";
      focus(s, s.leadInvestigator);
      log(s, "Opening hands ready. Begin your investigation.", "story");
      front(
        s,
        eff("playerWindow", {
          actor: "scenario",
          title: "Before choosing the first investigator",
        }),
      );
      drain(s);
    }
    return s;
  }
  if (action.type === "choose") {
    if (!s.decision) return state;
    const c = s.decision.choices.find((c) => c.id === action.id);
    if (!c) return state;
    s.decision = null;
    // Scenario bookkeeping (engagement, fire, ordering) may ask for a choice
    // while an eliminated investigator is still focused. Its consequences must
    // belong to an investigator who is still in play; otherwise they are
    // skipped and the same decision repeats forever.
    if (s.player.status !== "active" && survivors(s).length)
      focus(s, survivors(s)[0].code);
    front(s, ...c.effects);
    drain(s);
    const signature = (d: Decision | null) =>
      d &&
      JSON.stringify([
        d.title,
        d.description,
        d.choices.map((c) => [c.id, c.label]),
      ]);
    // Two identical triggers in a row are legitimate; a true loop also leaves
    // the pending queue exactly as it was.
    if (
      s.decision &&
      signature(s.decision) === signature(state.decision) &&
      JSON.stringify(visibleSnapshot(s)) ===
        JSON.stringify(visibleSnapshot(state)) &&
      // Compare the pending effects themselves. Two separate effects may ask
      // the same question in a row (a card and a committed skill that both
      // offer a move); the remaining ordered groups then differ.
      JSON.stringify(s.queue) === JSON.stringify(state.queue)
    )
      s.error =
        "This choice changed nothing and the same decision returned. Use Undo, or export the save and report the problem.";
    return s;
  }
  if (action.type === "commit") {
    if (!s.test) return state;
    const late = s.test.stage === "revealed";
    if (s.test.committed.includes(action.id)) {
      if (!canUncommit(s, action.id)) return state;
      s.test.committed = s.test.committed.filter((id) => id !== action.id);
      leaveLimbo(s, [action.id], false);
      return s;
    }
    const allowed = commitmentAllowed(s, action.id);
    if (!allowed) return state;
    if (typeof allowed === "string") {
      s.error = allowed;
      return s;
    }
    const c = committedCard(s, action.id)!;
    const owner = commitOwner(s, action.id)!;
    s.test.committed.push(action.id);
    enterLimbo(s, action.id, owner);
    if (c.code === C(67)) {
      log(
        s,
        `Soul Link: ${card(owner.code).name} takes 1 horror to commit it.`,
        "bad",
      );
      const test = s.test;
      s.test = null;
      front(
        s,
        eff("damage", { actor: owner.code, horror: 1, source: C(67) }),
        eff("resumeTest", { actor: s.player.code, data: { test } }),
      );
      drain(s);
    }
    // Out the Door: "After Out the Door is committed to a skill test, the
    // performing investigator gains 2 resources."
    if (c.code === "60370") {
      s.player.resources += 2;
      log(s, `Out the Door: ${card(s.player.code).name} gains 2 resources.`);
    }
    if (c.code === "60373") {
      s.player.resources += 4;
      log(s, `Out the Door: ${card(s.player.code).name} gains 4 resources.`);
    }
    // "Watch this!": "As an additional cost to commit "Watch this!" spend up
    // to 3 resources."
    if (c.code === "60371" && s.test && s.player.resources > 0) {
      const test = s.test;
      s.test = null;
      choice(
        s,
        "“Watch this!”",
        "Spend up to 3 resources. If you succeed by 1 or more, gain twice that many.",
        Array.from({ length: Math.min(3, s.player.resources) + 1 }, (_, n) =>
          option(String(n), n ? `Spend ${n}` : "Spend nothing", [
            eff("gain", { amount: -n }),
            eff("resumeTest", {
              data: {
                test: { ...test, wagers: { ...test.wagers, [c.id]: n } },
              },
            }),
          ]),
        ),
      );
    }
    // Daredevil: "After you commit Daredevil to a skill test, discard cards
    // from the top of your deck until you discard a [rogue] skill you can
    // commit to this test. Commit it. Shuffle each weakness that was
    // discarded by this effect back into your deck."
    if (c.code === "60318" && s.test) {
      const weaknesses: Instance[] = [];
      while (owner.deck.length) {
        const top = owner.deck.shift()!;
        const def = card(top.code);
        if (def.subtype_code) {
          weaknesses.push(top);
          continue;
        }
        const icons =
          (def[`skill_${s.test.skill}`] || 0) + (def.skill_wild || 0);
        const fits =
          def.type_code === "skill" &&
          def.faction_code === "rogue" &&
          icons > 0 &&
          !(
            def.text?.includes("Max 1 committed") &&
            s.test.committed.some(
              (id) => card(committedCard(s, id)?.code || "")?.name === def.name,
            )
          ) &&
          top.code !== "60304" &&
          // "Commit only to a skill test you are performing."
          !(
            def.text?.includes(
              "Commit only to a skill test you are performing",
            ) && owner.code !== s.player.code
          );
        if (fits) {
          (s.limbo ||= []).push({ ...top, owner: owner.code, locked: true });
          s.test.committed.push(top.id);
          log(s, `Daredevil commits ${def.name}.`);
          break;
        }
        owner.discard.push(top);
      }
      if (weaknesses.length) {
        owner.deck.push(...weaknesses);
        shuffle(s, owner.deck);
      }
    }
    // Defiance: "Before revealing chaos tokens for this test, choose one of
    // the following symbols." Prescient: "After you commit Prescient to a
    // skill test, name 'even,' 'odd,' or 'symbol.'"
    if (
      c.code === "60418" &&
      s.test &&
      (owner.threats.includes("60403") || s.test.early)
    )
      log(
        s,
        s.test.early
          ? "Defiance: the tokens are already revealed; no symbol can be chosen."
          : "Defiance: Dark Future forbids ignoring symbol tokens.",
      );
    else if ((c.code === "60418" || c.code === "60419") && s.test) {
      const test = s.test;
      s.test = null;
      const names =
        c.code === "60418"
          ? ["skull", "cultist", "tablet", "elder_thing"]
          : ["even", "odd", "symbol"];
      choice(
        s,
        card(c.code).name,
        c.code === "60418"
          ? "Choose a symbol: ignore its effects during this test, including its modifier."
          : "Name even, odd or symbol.",
        names.map((x) =>
          option(x, x.replaceAll("_", " "), [
            eff("resumeTest", {
              actor: s.player.code,
              data: {
                test:
                  c.code === "60418"
                    ? { ...test, defiance: x }
                    : {
                        ...test,
                        prescient: [
                          ...(test.prescient || []),
                          { owner: owner.code, kind: x },
                        ],
                      },
              },
            }),
          ]),
        ),
      );
    }
    // Torrent of Power: "As an additional cost to commit Torrent of Power to
    // a skill test, spend up to 3 charges from among assets you control."
    const charges = owner.assets
      .filter((a) => usesKind(a.code) === "charges")
      .reduce((n, a) => n + a.uses, 0);
    if (c.code === "60469" && s.test && charges > 0) {
      const test = s.test;
      s.test = null;
      choice(
        s,
        "Torrent of Power",
        "Spend up to 3 charges from among your assets. Each one adds a willpower and a wild icon.",
        Array.from({ length: Math.min(3, charges) + 1 }, (_, n) =>
          option(String(n), n ? `Spend ${n}` : "Spend nothing", [
            eff("torrentSpend", { actor: owner.code, amount: n }),
            eff("resumeTest", {
              actor: s.player.code,
              data: {
                test: { ...test, wagers: { ...test.wagers, [c.id]: n } },
              },
            }),
          ]),
        ),
      );
    }
    if (late) refreshTest(s);
    return s;
  }
  if (action.type === "boost") {
    const a = asset(s, action.id);
    const boost = a && skillBoost(s, a);
    if (!boost || !s.test) return state;
    s.test.commitClosed = true;
    s.test.bonus += boost.bonus;
    const obligations = s.player.threats.includes(C(103));
    if (obligations) {
      const paused = s.test;
      s.test = null;
      // Resume this test before any effects that were waiting for it to finish.
      front(s, eff("resumeTest", { data: { test: paused } }));
    }
    spend(s, boost.cost);
    if (obligations) drain(s);
    return s;
  }
  if (action.type === "reveal") {
    if (s.test?.stage === "commit") {
      const test = s.test;
      test.commitClosed = true;
      s.test = null;
      openWindow(s, {
        timing: "beforeToken",
        title: "Before revealing the chaos token",
        actor: s.player.code,
        test,
      });
    }
    drain(s);
    return s;
  }
  if (action.type === "resolve") {
    if (s.test?.stage === "revealed") {
      resolve(s);
      drain(s);
    }
    return s;
  }
  if (action.type === "play") {
    // Obsessive: "When your turn begins" comes before the card is paid for.
    if (
      turnStartFirst(s) &&
      (s.decision || s.queue.length || s.event || !handCard(s, action.id))
    )
      return s;
    const reason = canPlay(s, action.id);
    if (reason) {
      s.error = reason;
      return s;
    }
    const c = handCard(s, action.id)!;
    const d = card(c.code);
    const fast = !!d.text?.startsWith("Fast.");
    const free = !fast && bonusEvade(s, c.code);
    if (free) s.player.flags.extraEvade = true;
    const freeEvent = !fast && !free && bonusEvent(s, c.code);
    if (freeEvent) s.player.flags.extraEvent = true;
    payCost(s, c.code);
    actionCost(
      s,
      fast || free || freeEvent ? 0 : 1,
      fast ||
        [
          C(11),
          C(24),
          C(37),
          C(50),
          C(51),
          C(79),
          "60160",
          "60261",
          "60262",
          "60271",
          "60273",
          "60274",
          "60265",
          "60266",
          "60365",
          "60366",
          "60367",
          "60377",
          "60378",
          "60483",
          "60462",
          "60463",
          "60466",
          "60564",
          "60576",
          "60111",
          "60114",
          "60116",
          "60117",
          "60217",
          "60312",
          "60314",
          "60316",
        ].includes(c.code),
      !fast,
      // Miguel's additional action is still an action: it provokes.
      !fast && !free,
    );
    enqueue(s, eff("perform", { title: "play", target: action.id }));
    drain(s);
    return s;
  }
  if (action.type === "act") {
    // Turn-start effects resolve first; the player then chooses again.
    if (turnStartFirst(s) && (s.decision || s.queue.length || s.event))
      return s;
    if (
      ![
        "resource",
        "draw",
        "move",
        "investigate",
        "fight",
        "evade",
        "engage",
        "parley",
        "extinguish",
        "rest",
        "library",
        "removeThreat",
        "resign",
        "clueDamage",
        "olivier",
        "jumpsuit",
        "wrench",
        "charm",
        "necronomicon",
        "tommy",
        "ironSights",
        "customGrip",
        "psychology",
        "scroll",
        "occultRecords",
        "fame",
        "grapevine",
        "grandmere",
        "initiate",
        "bowl",
        "guinee",
        "loner",
        "relentless",
        "encyclopedia",
        "feedMind",
        "forbiddenTome",
        "lonnie",
        "raven",
        "magnify",
        "bast",
        "wellReady",
        "rations",
        "canteen",
        "longbow",
        "winchester",
      ].includes(action.kind)
    )
      return state;
    const reason = canAct(s, action.kind, action.target, action.source);
    if (reason) {
      s.error = reason;
      return s;
    }
    if (action.kind === "tommy" && !action.target) {
      // Nothing is spent until a Firearm and its cost are chosen.
      choice(
        s,
        "Tommy Muldoon",
        "Spend 1 resource, or discard a Firearm asset you control from play: play a Firearm asset from your hand, paying its cost. It enters play with 2 additional ammo. This action provokes attacks of opportunity.",
        [
          ...tommyPlays(s).map((play) =>
            option(
              `${play.card.id}:${play.source}`,
              `${card(play.card.code).name} · ${
                play.source === "resource"
                  ? "spend 1 resource"
                  : `discard ${card(asset(s, play.source)!.code).name}`
              }`,
              [eff("tommyBegin", { id: play.card.id, source: play.source })],
              `Then pay ${play.cost} resource${play.cost === 1 ? "" : "s"} · enters play with ${printedUses(play.card.code) + 2} ammo`,
            ),
          ),
          option("cancel", "Cancel", []),
        ],
      );
      return s;
    }
    const fast =
      [
        "clueDamage",
        "olivier",
        "jumpsuit",
        "wrench",
        "charm",
        "customGrip",
        "occultRecords",
        "grandmere",
        "initiate",
        "bowl",
        "loner",
        "relentless",
        "lonnie",
        "raven",
        "magnify",
        "wellReady",
        "rations",
        "canteen",
      ].includes(action.kind) ||
      (action.kind === "move" && quadMoveAvailable(s));
    if (action.kind === "move" && fast) s.flags.quad = true;
    // Iron Sights: "This action does not provoke attacks of opportunity."
    const safe =
      fast ||
      [
        "fight",
        "evade",
        "parley",
        "resign",
        "ironSights",
        "fame",
        "grapevine",
        "winchester",
      ].includes(action.kind) ||
      (action.kind === "engage" && s.player.location === C(113));
    // Tommy Muldoon's cost is paid before any attack of opportunity: 1
    // resource, or a Firearm asset he controls is discarded from play.
    if (action.kind === "tommy") {
      if (action.source === "resource") spend(s, 1);
      else discardAsset(s, action.source!);
    }
    const extraEvade =
      action.kind === "evade" &&
      s.player.code === C(7) &&
      !s.player.flags.extraEvade;
    if (extraEvade) s.player.flags.extraEvade = true;
    actionCost(
      s,
      fast || extraEvade
        ? 0
        : ["library", "removeThreat"].includes(action.kind)
          ? 2
          : 1,
      safe,
      !fast,
    );
    enqueue(
      s,
      eff("perform", {
        title: action.kind,
        target: action.target,
        source: action.source,
      }),
    );
    drain(s);
    return s;
  }
  if (action.type === "endTurn") {
    if (
      s.status !== "playing" ||
      s.player.status !== "active" ||
      s.player.turnEnded ||
      s.phase !== "investigation" ||
      s.test ||
      s.decision
    )
      return state;
    // The Red Clock and Obsessive resolve when the turn begins, before the
    // player may end it; the player then chooses again.
    if (turnStartFirst(s) && (s.decision || s.queue.length || s.event))
      return s;
    beginTurn(s);
    s.player.actions = 0;
    s.player.turnEnded = true;
    for (const flag of Object.keys(s.player.flags))
      if (flag.startsWith("sights_")) delete s.player.flags[flag];
    const returns: Effect[] = [];
    // Reckless: "Forced - If Reckless is in your hand at the end of your
    // turn: Reveal it and lose 2 resources."
    if (s.player.hand.some((c) => c.code === "60304"))
      returns.push(eff("reckless"));
    if (s.player.threats.includes("60403")) returns.push(eff("darkFuture"));
    delete s.player.flags.willToSurvive;
    delete s.player.flags.onTheBeat;
    if (s.player.flags.prestidigitation) returns.push(eff("returnItem"));
    if (s.player.flags.shove) returns.push(eff("returnShove"));
    enqueue(s, ...returns, eff("nextTurn", { actor: "scenario" }));
    drain(s);
    return s;
  }
  return s;
}
export function gameSummary(s: GameState) {
  return {
    status: s.status,
    introduction: s.introduction || "complete",
    round: s.round,
    phase: s.phase,
    actions: s.player.actions,
    activeInvestigator: s.player.code,
    party: party(s).map((p) => ({
      code: p.code,
      name: card(p.code).name,
      location: p.location,
      actions: p.actions,
      resources: p.resources,
      clues: p.clues,
      health: health(s, p) - p.damage,
      sanity: sanity(s, p) - p.horror,
      status: p.status,
      turnEnded: p.turnEnded,
    })),
    act: s.act,
    agenda: s.agenda,
    doom: totalDoom(s),
    player: {
      location: card(s.player.location).name,
      resources: s.player.resources,
      clues: s.player.clues,
      code: s.player.code,
      name: card(s.player.code).name,
      health: health(s) - s.player.damage,
      sanity: sanity(s) - s.player.horror,
      hand: s.player.hand.map((c) => ({
        id: c.id,
        name: card(c.code).name,
        playable: !canPlay(s, c.id),
      })),
      assets: s.player.assets.map((a) => ({ ...a, name: card(a.code).name })),
    },
    locations: s.locations
      .filter((l) => l.active)
      .map((l) =>
        l.revealed
          ? { ...l, name: card(l.code).name }
          : {
              code: l.code,
              name: card(l.code).name,
              active: true,
              revealed: false,
              fire: l.fire,
            },
      ),
    enemies: s.enemies.map((e) => ({ ...e, name: card(e.code).name })),
    test: s.test,
    window: s.window
      ? {
          ...s.window,
          options: fastOptions(s).map(({ id, label, actor }) => ({
            id,
            label,
            actor,
          })),
        }
      : null,
    decision: s.decision
      ? {
          title: s.decision.title,
          choices: s.decision.choices.map((c) => ({
            id: c.id,
            label: c.label,
          })),
        }
      : null,
    campaign: s.campaign,
    error: s.error,
    event: s.event,
    eventHistoryCount: s.eventHistory.length,
    paused:
      (!!s.introduction && s.introduction !== "complete") ||
      !!s.event ||
      !!s.test ||
      !!s.decision ||
      !!s.window,
    coordinateSystem:
      "DOM layout; map percentages measured from top-left, x right, y down",
  };
}
