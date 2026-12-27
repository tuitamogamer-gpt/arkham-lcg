import { card } from "./data";
import { hasTrait } from "./cards";
import {
  U,
  HILL_PAIRS,
  hillEffect as eff,
  hillPrompt as prompt,
  stepToward,
} from "./dunwichHills";
import type { HillAction, HillsRules } from "./dunwichHills";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Investigator,
  Test,
} from "./types";

const unseen = (source: string, extra: Partial<Effect> = {}) =>
  eff("unseen", { source, ...extra });
export const atUnseen = (s: GameState) => s.scenarioId === U.scenario;
export const broods = (s: GameState) =>
  s.enemies.filter((en) => en.code === U.brood);
export const hiddenBrood = (en?: Enemy) => en?.code === U.brood && !en.blanked;
export const ruins = (s: GameState) =>
  s.locations.find((l) => HILL_PAIRS[4].includes(l.code))?.code;
const locals = (s: GameState, at = s.player.location) =>
  [s.player, ...s.companions].filter(
    (p) => p.status === "active" && p.location === at,
  );
const localClues = (s: GameState, at?: string) =>
  locals(s, at).reduce((n, p) => n + p.clues, 0);
export const village = (code: string) => HILL_PAIRS[0].includes(code);
const abomination = (en: Enemy) => hasTrait(en.code, "Abomination");
export const horrorsUnleashed = (s: GameState, en: Enemy) =>
  Number(atUnseen(s) && s.agenda === 3 && abomination(en));
export const powderClues = (s: GameState) => {
  const survived = s.campaign.dunwich?.survived;
  return Array.isArray(survived) ? survived.length : 0;
};
export function setupUnseen(s: GameState, r: HillsRules) {
  const chosen = HILL_PAIRS.map((pair) => r.shuffle(s, [...pair])[0]);
  s.locations = s.locations.filter((l) => chosen.includes(l.code));
  for (const l of s.locations) {
    l.revealed = l.code === chosen[0];
    l.clues = l.revealed ? r.locationClues(l.code, s.partyOrder.length) : 0;
  }
  for (const p of r.party(s)) p.location = chosen[0];
  const sacrificed = s.campaign.dunwich?.sacrificed;
  const count = Array.isArray(sacrificed) ? sacrificed.length : 0;
  // A direct start uses three Brood. Losses in the prior chapter add up to
  // two more, within the five copies available in this set.
  const total = Math.min(5, 3 + count);
  s.unseen = { setAside: total - 1, total };
  r.spawn(s, U.brood, chosen[3]);
  r.log(
    s,
    `Tracks lead out of Dunwich Village. One Brood is at Blasted Heath and ${total - 1} remain set aside.`,
    "story",
  );
}
export function finishUnseen(s: GameState, result: string) {
  const log = (s.campaign.dunwich ??= {});
  const defeated = s.victory.filter((c) => c === U.brood).length;
  const escaped = (s.unseen?.setAside || 0) + broods(s).length;
  log.broodsDefeated = defeated;
  log.broodsEscaped = escaped;
  s.campaign.result = result === "unseenR2" ? "unseenR2" : "unseenR1";
  s.campaign.notes.push(
    `${defeated} Brood of Yog-Sothoth destroyed. ${escaped} escaped into the hills.`,
  );
}
export function checkBroods(s: GameState) {
  return (
    atUnseen(s) && s.act === 2 && s.unseen?.setAside === 0 && !broods(s).length
  );
}
export function unseenAct(s: GameState, r: HillsRules) {
  if (s.act !== 1) return;
  s.act = 2;
  for (const p of r.survivors(s)) {
    p.assets.push({
      ...r.instance(s, U.formula),
      damage: 0,
      horror: 0,
      uses: 0,
      exhausted: false,
    });
  }
  const sacrificed = s.campaign.dunwich?.sacrificed;
  if (Array.isArray(sacrificed) && sacrificed.includes("02040")) {
    r.placeDoom(s, s);
    r.log(
      s,
      "Without Dr. Armitage, translating the script costs 1 doom.",
      "bad",
    );
  }
  r.log(
    s,
    "Each investigator puts Esoteric Formula into play. The hunt begins.",
    "story",
  );
  if (checkBroods(s)) r.finish(s, "unseenR2");
}
export function unseenAgenda(s: GameState, r: HillsRules) {
  if (s.agenda > 3) {
    r.finish(s, "unseenR1");
    return;
  }
  s.encounterDeck = r.shuffle(s, [
    ...s.encounterDeck,
    ...s.encounterDiscard.splice(0),
  ]);
  if (!s.unseen?.setAside) return;
  if (s.agenda === 2) {
    r.front(s, unseen("random", { actor: s.leadInvestigator, code: U.one }));
    return;
  }
  const place = r.survivors(s)[0].location;
  const id = r.instance(s, U.brood).id;
  s.unseen.setAside--;
  r.front(
    s,
    ...locals(s, place).map((p) =>
      eff("test", {
        actor: p.code,
        skill: "agility",
        difficulty: 4,
        title: card(U.two).name,
        source: U.two,
        target: id,
      }),
    ),
  );
  r.spawn(s, U.brood, place, id);
}
/** Location abilities bearing a group limit share a key across players. */
const lure: Record<string, string> = {
  [U.hounds]: "Borrow hounds · place a clue on any Abomination",
  [U.trees]: "Dense trees · place up to 2 group clues",
  [U.rain]: "Rain · place 1 temporary clue from the bank",
  [U.bait]: "Set bait · each investigator may place a clue",
  [U.sand]: "Sand · place up to 2 group clues",
  [U.paint]: "Paint · one investigator places up to 3 clues",
  [U.fog]: "Fog · one investigator places up to 2 clues",
  [U.mud]: "Mud · each investigator may place a clue",
};
const lureTargets = (s: GameState, at: string) =>
  s.enemies.filter(
    (en) => abomination(en) && (at === U.hounds || en.location === at),
  );
const powders = (s: GameState) =>
  broods(s).filter((en) => en.location === s.player.location && en.exhausted);
export const unseenFast = ["obtainFormula", "trackBrood", "powder"];
export const unseenActions = [...unseenFast, "lureBrood", "steerBrood"];
export function unseenControls(s: GameState): HillAction[] {
  if (!atUnseen(s)) return [];
  const controls: HillAction[] = [];
  const at = s.player.location;
  const ruined = ruins(s)!;
  if (s.act === 1)
    controls.push({
      kind: "obtainFormula",
      label: `Whateley Ruins · obtain the Formula · ${localClues(s, ruined)}/${2 * s.partyOrder.length} clues · Fast`,
      blocked:
        s.phase !== "investigation" ||
        !!s.window?.test ||
        (!!s.window && !s.player.turnStarted)
          ? "Obtain the Formula during an investigator’s turn."
          : localClues(s, ruined) < 2 * s.partyOrder.length
            ? "Bring the group’s clues to Whateley Ruins."
            : undefined,
    });
  if (lure[at])
    controls.push({
      kind: "trackBrood",
      target: at,
      label: lure[at] + " · Fast",
      blocked: s.flags[`game_lure_${at}`]
        ? "Already used this game."
        : !lureTargets(s, at).length
          ? "No eligible Abomination."
          : at !== U.rain && !localClues(s)
            ? "Investigators here need a clue."
            : undefined,
    });
  if (at === U.village)
    controls.push({
      kind: "lureBrood",
      label: "Draw a Brood toward Dunwich Village · 1 action",
      blocked: broods(s).some((en) => en.location !== at)
        ? undefined
        : "No Brood can approach the village.",
    });
  if (at === U.ruins)
    controls.push({
      kind: "steerBrood",
      label: "Whateley Ruins · test intellect 4 to move a Brood · 1 action",
      blocked: broods(s).length ? undefined : "No Brood in play.",
    });
  for (const a of s.player.assets.filter((a) => a.code === U.powder))
    controls.push({
      kind: "powder",
      target: a.id,
      label: `Powder of Ibn Ghazi · move 1 clue · ${a.uses} left · Fast`,
      blocked: !a.uses
        ? "No clues on Powder of Ibn Ghazi."
        : !powders(s).length
          ? "You need an exhausted Brood here."
          : undefined,
    });
  return controls;
}
const enemyName = (s: GameState, en: Enemy) => {
  const copies = s.enemies.filter((other) => other.code === en.code);
  return (
    card(en.code).name +
    (copies.length > 1 ? ` #${copies.indexOf(en) + 1}` : "")
  );
};
function selectEnemy(
  s: GameState,
  r: HillsRules,
  title: string,
  targets: Enemy[],
  next: Effect,
) {
  prompt(
    s,
    r,
    title,
    "Choose an enemy.",
    targets.map((en) => ({
      id: en.id,
      label: `${enemyName(s, en)} · ${card(en.location).name}`,
      detail: `${en.clues || 0} clues · ${en.damage} damage`,
      effects: [{ ...next, id: en.id }],
    })),
  );
}
function moveOne(s: GameState, r: HillsRules, en: Enemy, toward?: string) {
  const destinations = toward
    ? stepToward(s, r, en, toward)
    : r.availableConnections(s, en.location);
  prompt(
    s,
    r,
    enemyName(s, en),
    toward
      ? `Move once toward ${card(toward).name}.`
      : "Move to a connecting location.",
    destinations.map((target) => ({
      id: target,
      label: card(target).name,
      effects: [eff("enemyMove", { id: en.id, target })],
    })),
  );
}
function contribute(s: GameState, r: HillsRules, en: Enemy, e: Effect) {
  const at = e.target!;
  const contributors = (e.data?.contributors as string[]) || [];
  if (e.source === "contribute") {
    const payer = locals(s, at).find((p) => p.code === e.title);
    if (!payer || !payer.clues) return;
    payer.clues--;
    en.clues = (en.clues || 0) + 1;
    contributors.push(payer.code);
    s.flags[`game_lure_${at}`] = true;
  }
  const limit =
    at === U.hounds
      ? 1
      : at === U.paint
        ? 3
        : at === U.bait || at === U.mud
          ? locals(s, at).length
          : 2;
  if (contributors.length >= limit) return;
  const eligible = locals(s, at).filter(
    (p) =>
      p.clues &&
      (!(at === U.bait || at === U.mud) || !contributors.includes(p.code)) &&
      (!(at === U.paint || at === U.fog) ||
        !contributors.length ||
        p.code === contributors[0]),
  );
  if (!eligible.length) return;
  prompt(
    s,
    r,
    card(at).name,
    `Place clues on ${enemyName(s, en)}. ${contributors.length} of ${limit} placed.`,
    [
      ...eligible.map((p) => ({
        id: p.code,
        label: `${card(p.code).name} · place 1 of ${p.clues} clues`,
        effects: [
          unseen("contribute", {
            id: en.id,
            target: at,
            title: p.code,
            data: { contributors },
          }),
        ],
      })),
      ...(contributors.length
        ? [{ id: "stop", label: "Finish placing clues", effects: [] }]
        : []),
    ],
  );
}
export function unseenAction(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: HillsRules,
) {
  switch (kind) {
    case "obtainFormula":
      r.front(
        s,
        eff("payGroup", { amount: 2 * s.partyOrder.length, source: ruins(s) }),
        eff("advanceAct"),
      );
      break;
    case "trackBrood":
      selectEnemy(
        s,
        r,
        card(target!).name,
        lureTargets(s, target!),
        unseen("track", { target }),
      );
      break;
    case "powder":
      selectEnemy(
        s,
        r,
        card(U.powder).name,
        powders(s),
        unseen("powder", { target }),
      );
      break;
    case "lureBrood":
      selectEnemy(
        s,
        r,
        card(U.village).name,
        broods(s).filter((en) => en.location !== s.player.location),
        unseen("move", { target: s.player.location }),
      );
      break;
    case "steerBrood":
      r.testStart(
        s,
        "location",
        "intellect",
        4,
        card(U.ruins).name,
        undefined,
        U.ruins,
      );
      break;
  }
}
export function unseenMovement(s: GameState, r: HillsRules, at?: string) {
  const groups = broods(s)
    .filter((en) => !at || en.location !== at)
    .map((en) => ({
      label: `${enemyName(s, en)} · ${card(en.location).name}`,
      priority: 0,
      effects: [
        at
          ? unseen("move", { id: en.id, target: at })
          : unseen("random", { id: en.id, actor: s.leadInvestigator }),
      ],
    }));
  if (groups.length)
    r.ordered(s, "Choose Brood movement order", groups, s.leadInvestigator);
}
function randomDestination(s: GameState, r: HillsRules, e: Effect) {
  const options = s.locations.filter((l) => l.active && l.code !== e.target);
  const target = r.shuffle(
    s,
    options.map((l) => l.code),
  )[0];
  if (!target) return;
  const next = unseen("randomChosen", {
    target,
    id: e.id,
    code: e.code,
    actor: s.leadInvestigator,
  });
  r.log(s, `Random location · ${card(target).name}.`);
  if (target === U.glen && locals(s, target).length) {
    r.choice(
      s,
      card(U.glen).name,
      "An investigator here may test agility 3 to choose a different random location.",
      [
        ...locals(s, target).map((p) => ({
          id: p.code,
          label: `${card(p.code).name} · test agility 3`,
          effects: [unseen("glen", { actor: p.code, data: { next } })],
        })),
        { id: "skip", label: "Keep this location", effects: [next] },
      ],
    );
  } else r.front(s, next);
}
export function revealUnseen(s: GameState, code: string, r: HillsRules) {
  if (code === U.tower) {
    if (broods(s).length)
      selectEnemy(s, r, card(code).name, broods(s), unseen("tower", { code }));
    else s.encounterDiscard.push(code);
  } else if (code === U.ruin) {
    const tests = r
      .survivors(s)
      .filter((p) => broods(s).some((en) => en.location === p.location))
      .map((p) =>
        eff("test", {
          actor: p.code,
          title: card(code).name,
          skill: "agility",
          difficulty: 3,
          source: code,
        }),
      );
    r.front(s, ...(tests.length ? tests : [eff("surge")]));
  } else if (code === U.attention) unseenMovement(s, r, s.player.location);
  else if (code === U.tracks) {
    prompt(s, r, card(code).name, "Choose how to respond to the tracks.", [
      {
        id: "horror",
        label: "Take 2 horror",
        effects: [eff("damage", { horror: 2, source: code })],
      },
      ...(s.unseen?.setAside
        ? [
            {
              id: "spawn",
              label: "Spawn a Brood at a random location",
              effects: [unseen("random", { code })],
            },
          ]
        : []),
    ]);
  } else return false;
  return true;
}
export function resolveUnseen(s: GameState, e: Effect, r: HillsRules) {
  const en = s.enemies.find((en) => en.id === e.id);
  switch (e.source) {
    case "tower":
      if (!en) {
        s.encounterDiscard.push(U.tower);
        break;
      }
      en.towering = (en.towering || 0) + 1;
      if (en.location === s.player.location)
        r.front(s, eff("damage", { damage: 1, source: U.tower }));
      break;
    case "track":
      if (!en) break;
      if (e.target === U.rain) {
        en.clues = (en.clues || 0) + 1;
        s.flags[`rain_${en.id}`] = true;
        s.flags[`game_lure_${U.rain}`] = true;
      } else contribute(s, r, en, e);
      break;
    case "contribute":
      if (en) contribute(s, r, en, e);
      break;
    case "powder": {
      const powder = s.player.assets.find(
        (a) => a.id === e.target && a.code === U.powder,
      );
      if (en && powder?.uses) {
        powder.uses--;
        en.clues = (en.clues || 0) + 1;
      }
      break;
    }
    case "steer":
      selectEnemy(s, r, card(U.ruins).name, broods(s), unseen("move"));
      break;
    case "move":
      if (en) moveOne(s, r, en, e.target);
      break;
    case "random":
      randomDestination(s, r, e);
      break;
    case "glen": {
      const t = r.testStart(
        s,
        "location",
        "agility",
        3,
        card(U.glen).name,
        undefined,
        U.glen,
      );
      t.glenChoice = e.data!.next as Effect;
      break;
    }
    case "randomChosen":
      if (e.id) {
        if (en) moveOne(s, r, en, e.target);
      } else if (s.unseen?.setAside) {
        s.unseen.setAside--;
        r.spawn(s, U.brood, e.target);
      }
      break;
    case "clearRain":
      if (en && en.clues) en.clues--;
      break;
    case "remove": {
      const t = s.queue.find((e) => e.kind === "resumeTest" && e.data?.unseen)
        ?.data?.test as Test | undefined;
      if (!t) break;
      if (en?.clues) en.clues = 0;
      else if (e.amount) t.modifier -= e.amount;
      else t.autoFail = true;
      break;
    }
  }
}
export function rainEnd(s: GameState) {
  return s.enemies
    .filter((en) => s.flags[`rain_${en.id}`] && en.clues)
    .map((en) => ({
      label: `Ten-Acre Meadow · remove 1 clue from ${enemyName(s, en)}`,
      priority: 0,
      effects: [unseen("clearRain", { actor: "scenario", id: en.id })],
    }));
}
export function unseenModifier(s: GameState, token: string, hard: boolean) {
  if (token === "skull") return -(hard ? 2 : 1) * broods(s).length || 0;
  if (token === "cultist") return 0;
  if (token === "tablet")
    return hard || broods(s).some((en) => en.clues) ? 0 : -4;
  if (token === "elder_thing") return hard ? -5 : -3;
}
/** The tablet's initial modifier assumes a clue payment is possible. That
 * payment is optional. Declining changes the modifier before result timing. */
export function unseenTablet(
  s: GameState,
  t: Test,
  hard: boolean,
  r: HillsRules,
) {
  if (t.defiance === "tablet" || !t.tokens.includes("tablet")) return false;
  const options = broods(s).filter((en) => en.clues);
  if (!options.length) {
    if (hard) t.autoFail = true;
    return false;
  }
  s.test = null;
  r.front(s, eff("resumeTest", { data: { test: t, unseen: true } }));
  r.choice(
    s,
    "Undimensioned and Unseen · tablet",
    "Remove all clues from one Brood to resolve this token as 0.",
    [
      ...options.map((en) => ({
        id: en.id,
        label: `${card(en.location).name} · remove ${en.clues} clues`,
        effects: [unseen("remove", { id: en.id })],
      })),
      {
        id: "keep",
        label: hard
          ? "Keep the clues and automatically fail"
          : "Keep the clues and take −4",
        effects: [unseen("remove", { amount: hard ? 0 : 4 })],
      },
    ],
  );
  return true;
}
export function unseenTokenEffects(s: GameState, t: Test) {
  if (
    t.defiance === "elder_thing" ||
    !["fight", "evade"].includes(t.kind) ||
    !broods(s).some((en) => en.id === t.target)
  )
    return [];
  return t.tokens
    .filter((token) => token === "elder_thing")
    .map(() => eff("attack", { id: t.target, source: U.scenario }));
}
export function unseenTestEffects(t: Test, success: boolean, hard: boolean) {
  const effects: Effect[] = [];
  if (!success && t.defiance !== "cultist")
    for (const token of t.tokens)
      if (token === "cultist")
        effects.push(
          eff("damage", {
            source: U.scenario,
            horror: 1,
            damage: hard ? 1 : 0,
          }),
        );
  if (t.source === U.ruin && !success)
    effects.push(
      eff("damage", { damage: Math.abs(t.margin || 0), source: U.ruin }),
    );
  if (t.source === U.two && !success)
    effects.push(eff("attack", { id: t.target, source: U.two }));
  if (t.source === U.ruins && success) effects.push(unseen("steer"));
  if (t.source === U.glen && t.glenChoice)
    effects.push(
      success ? { ...t.glenChoice, source: "random" } : t.glenChoice,
    );
  return effects;
}
