import { card } from "./data";
import { hasTrait } from "./cards";
import type { Effect, Enemy, GameState, Investigator, Test } from "./types";
import type { TrainRules, TrainAction } from "./dunwichTrain";
import {
  HOUSE as H,
  THE_HOUSE_ALWAYS_WINS,
  doors,
  abominations,
  fear,
} from "./dunwichTrain";
const team = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const effect = (kind: string, extra: Partial<Effect> = {}): Effect => ({
  kind,
  ...extra,
});
export const houseEffect = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => effect("house", { source, ...extra });
export const atHouse = (s: GameState) => s.scenarioId === H.scenario;
export const houseAloof = (s: GameState, code: string) =>
  atHouse(s) && s.agenda === 1 && hasTrait(code, "Criminal");
export const houseExit = (s: GameState) =>
  atHouse(s) && [H.luna, H.alley].includes(s.player.location);
const activity = (s: GameState) => !!s.campaign.dunwich?.activityCompleted;
export const houseHost = (s: GameState) => (activity(s) ? H.peter : H.morgan);
const hostLocation = (s: GameState) => (activity(s) ? H.bar : H.vip);
const openHost = (s: GameState) =>
  atHouse(s) && s.act === 3 && s.flags.game_houseHost === true;
export function setupHouse(s: GameState, r: TrainRules) {
  s.campaign.dunwich ||= {};
  s.flags.game_houseAbominations = 3;
  for (const l of s.locations) l.active = ![H.hall, ...doors].includes(l.code);
  const back = r.shuffle(s, [...doors]);
  for (const l of s.locations.filter((l) => doors.includes(l.code)))
    l.code = back.shift()!;
  r.spawn(s, H.boss, H.lounge);
  r.log(
    s,
    "The Pit Boss waits in the lounge. Criminals are aloof during The Clover Club.",
    "story",
  );
}
export function houseActions(s: GameState): TrainAction[] {
  if (!atHouse(s)) return [];
  const a: TrainAction[] = [];
  const p = s.player;
  const add = (
    kind: string,
    label: string,
    target?: string,
    fast = false,
    condition?: string,
  ) => a.push({ kind, label, target, fast, blocked: condition });
  if (s.act === 1) {
    if (p.location === H.lounge) {
      const allies = p.hand.filter(
        (c) =>
          card(c.code).type_code === "asset" &&
          hasTrait(c.code, "Ally") &&
          !card(c.code).subtype_code,
      );
      if (!allies.length)
        add(
          "houseAlly",
          "Discard an Ally for 2 clues",
          undefined,
          false,
          "No Ally asset available in hand.",
        );
      for (const ally of allies)
        add(
          "houseAlly",
          `Discard ${card(ally.code).name} for 2 clues`,
          ally.id,
          false,
          p.flags.game_houseAlly ? "Already used this game." : undefined,
        );
    }
    if (p.location === H.bar)
      add(
        "houseDrink",
        "Spend 2 resources · gain 2 clues and draw 2 cards",
        undefined,
        false,
        p.flags.game_houseDrink
          ? "Already had a drink."
          : p.resources < 2
            ? "You need 2 resources."
            : undefined,
      );
    if (p.location === H.room)
      add(
        "houseGamble",
        "Spend 2 resources · play a round at the card table",
        undefined,
        false,
        p.resources < 2 ? "You need 2 resources." : undefined,
      );
  }
  if (s.act === 2 && p.location === H.vip) {
    const n = 2 * s.partyOrder.length;
    const held = team(s)
      .filter((q) => q.location === H.vip)
      .reduce((sum, q) => sum + q.clues, 0);
    add(
      "houseVIP",
      `Spend ${n} group clues here · advance`,
      undefined,
      true,
      held < n ? "Gather enough clues in the VIP Area." : undefined,
    );
  }
  if (openHost(s) && p.location === hostLocation(s))
    add(
      "houseParley",
      `Parley · ${card(houseHost(s)).name} · willpower 3 · ${s.flags.game_houseClues || 0}/${s.partyOrder.length} clues`,
    );
  if (p.assets.some((x) => x.code === H.peter && !x.exhausted))
    for (const en of s.enemies)
      if (
        en.location === p.location &&
        hasTrait(en.code, "Criminal") &&
        !card(en.code).text?.includes("immune to player card effects")
      )
        add(
          "housePeter",
          `Peter Clover · exhaust to evade ${card(en.code).name}`,
          en.id,
          true,
        );
  return a;
}
export function houseHint(s: GameState) {
  if (!atHouse(s)) return;
  if (s.act === 1)
    return `Beginner’s Luck · ${s.flags.houseCheat ? "already used this round" : "you may change one token this round"}${s.player.flags.game_houseDrink ? " · had a drink" : ""}`;
  if (openHost(s))
    return `${card(houseHost(s)).name} · ${card(hostLocation(s)).name} · ${s.flags.game_houseClues || 0}/${s.partyOrder.length} clues${activity(s) ? ` · ${s.flags.game_houseDamage || 0}/3 damage` : ""}`;
}
export function houseClues(s: GameState, r: TrainRules) {
  if (!atHouse(s)) return;
  const boss = s.enemies.find(
    (x) => x.code === H.boss && !x.blanked && x.location === s.player.location,
  );
  if (
    s.act === 1 &&
    team(s).reduce((n, p) => n + p.clues, 0) >= 4 * s.partyOrder.length
  )
    r.front(s, houseEffect("advance", { code: H.beginner, actor: "scenario" }));
  if (boss)
    r.front(s, houseEffect("bossAttack", { id: boss.id, code: H.boss }));
}
function spawnAbomination(s: GameState, site: string, r: TrainRules) {
  if (Number(s.flags.game_houseAbominations) > 0) {
    const deck = r.shuffle(s, [...abominations]);
    const prior = Number(s.flags.game_houseFirst || 0);
    if (prior) deck.splice(deck.indexOf(String(prior).padStart(5, "0")), 1);
    const c = deck.shift()!;
    s.flags.game_houseFirst = Number(c);
    s.flags.game_houseAbominations = deck.length;
    r.spawn(s, c, site);
    return deck;
  }
  const index = s.encounterDeck.findIndex((c) => hasTrait(c, "Abomination"));
  if (index >= 0) {
    const [found] = s.encounterDeck.splice(index, 1);
    r.shuffle(s, s.encounterDeck);
    r.spawn(s, found, site);
  }
  return [];
}
export function houseAgenda(s: GameState, r: TrainRules) {
  // advanceAgenda clears doom and increments the stage before calling us.
  if (s.agenda === 2) {
    for (const en of s.enemies)
      if (hasTrait(en.code, "Criminal")) delete en.aloof;
    s.encounterDeck.push(...s.encounterDiscard.splice(0));
    r.shuffle(s, s.encounterDeck);
    r.log(s, "The criminals are no longer aloof.", "bad");
    if (activity(s)) s.agenda = 3;
  }
  if (s.agenda === 3) {
    const luna = s.locations.find((l) => l.code === H.luna)!;
    const here = team(s).filter((p) => p.location === H.luna);
    // Movement effects carry engaged enemies and use normal entry triggers.
    for (const en of s.enemies.filter(
      (en) => en.location === H.luna && !en.engaged,
    ))
      en.location = H.lounge;
    r.front(
      s,
      ...here.map((p) => effect("move", { actor: p.code, target: H.lounge })),
      houseEffect("removeLuna", { actor: "scenario", code: H.luna }),
    );
    const rest = spawnAbomination(s, H.lounge, r);
    s.encounterDeck.push(...rest, ...fear, ...s.encounterDiscard.splice(0));
    r.shuffle(s, s.encounterDeck);
    delete s.flags.game_houseAbominations;
    if (!here.length) luna.active = false;
    r.log(
      s,
      "Abominations break into the Clover Club. La Bella Luna closes.",
      "bad",
    );
  }
  if (s.agenda > 3) {
    r.finish(s, "houseR4");
    return;
  }
  r.front(s, effect("engagement", { actor: s.leadInvestigator }));
}
export function houseAct(s: GameState, r: TrainRules) {
  if (s.act === 1) {
    s.act = 2;
    s.locations.find((l) => l.code === H.hall)!.active = true;
    if (s.agenda === 1) {
      while (s.encounterDeck.length) {
        const c = s.encounterDeck.shift()!;
        if (card(c).type_code === "enemy" && hasTrait(c, "Criminal")) {
          r.spawn(s, c, H.hall);
          break;
        }
        s.encounterDiscard.push(c);
      }
    }
    r.log(
      s,
      "The Darkened Hall opens. Search the back rooms for the VIP Area.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    s.flags.game_houseHost = true;
    if (activity(s)) spawnAbomination(s, H.bar, r);
    r.log(
      s,
      `Find ${card(houseHost(s)).name} in ${card(hostLocation(s)).name} and use Parley to take control.`,
      "story",
    );
  }
}
export function revealHall(s: GameState, code: string) {
  if (code === H.hall)
    for (const l of s.locations.filter((l) => doors.includes(l.code)))
      l.active = true;
}
export function houseEnemyPhase(s: GameState, r: TrainRules) {
  if (!atHouse(s)) return;
  if (s.agenda === 3) {
    for (const en of [...s.enemies])
      if (
        hasTrait(en.code, "Criminal") &&
        s.enemies.some(
          (other) =>
            other.location === en.location &&
            hasTrait(other.code, "Abomination"),
        )
      )
        r.discardEnemy(s, en);
  }
  if (openHost(s) && activity(s)) {
    const total = Number(s.flags.game_houseDamage || 0) + 1;
    s.flags.game_houseDamage = total;
    r.log(s, `Peter Clover takes 1 damage (${total}/3).`, "bad");
    if (total >= 3) delete s.flags.game_houseHost;
  }
}
const cheating = (s: GameState) =>
  atHouse(s) && s.act === 1 && !s.flags.houseCheat;
export function houseTokens(s: GameState, t: Test, r: TrainRules) {
  if (!atHouse(s) || t.houseHandled || !t.tokens.length) return false;
  t.houseHandled = true;
  const cost = r.hard(s) ? 3 : 2;
  if (
    !cheating(s) &&
    !(
      t.tokens.includes("skull") &&
      t.defiance !== "skull" &&
      s.player.resources >= cost
    )
  )
    return false;
  s.test = null;
  t.pending = true;
  r.front(
    s,
    houseEffect("cheat", { code: H.beginner }),
    houseEffect("skull", { code: H.scenario, amount: 0 }),
    effect("resumeTest", { data: { test: t } }),
  );
  return true;
}
function changeToken(
  s: GameState,
  t: Test,
  i: number,
  token: string,
  r: TrainRules,
) {
  t.tokens[i] = token;
  t.modifier = t.tokens.reduce(
    (n, x) =>
      n +
      (x === t.defiance || x === "auto_fail"
        ? 0
        : r.testTokenModifier(s, x, s.player, t)),
    0,
  );
}
const pending = (s: GameState) =>
  s.queue.find((q) => q.kind === "resumeTest")?.data?.test as Test | undefined;
export function houseEncounter(s: GameState, code: string, r: TrainRules) {
  if (code === H.drinks) {
    for (const p of team(s))
      if (p.flags.game_houseDrink) p.actions = Math.max(0, p.actions - 1);
    r.log(s, "Each investigator who had a drink loses one action.", "bad");
  } else if (code === H.suspicions) {
    let placed = false;
    for (const en of s.enemies)
      if (en.location === s.player.location && hasTrait(en.code, "Criminal"))
        placed = r.placeDoom(s, en) || placed;
    if (!placed) r.front(s, effect("gain", { amount: -2, code }));
  } else return false;
  return true;
}
export function houseEffectHandler(s: GameState, e: Effect, r: TrainRules) {
  const p = s.player;
  const n = s.partyOrder.length;
  switch (e.source) {
    case "advance":
      if (s.act === 1 && team(s).reduce((n, p) => n + p.clues, 0) >= 4 * n)
        r.front(s, effect("payGroup", { amount: 4 * n }), effect("advanceAct"));
      break;
    case "bossAttack": {
      const boss = s.enemies.find((x) => x.id === e.id);
      if (boss && boss.location === p.location && !boss.blanked) {
        r.readyEnemy(s, boss);
        if (!boss.exhausted) {
          r.front(s, effect("attack", { id: boss.id, source: H.boss }));
          r.engageEnemy(s, boss, p.code);
        }
      }
      break;
    }
    case "removeLuna": {
      const l = s.locations.find((l) => l.code === H.luna)!;
      l.active = false;
      l.clues = 0;
      for (const en of s.enemies)
        if (en.location === H.luna) en.location = H.lounge;
      break;
    }
    case "houseAlly":
      p.flags.game_houseAlly = true;
      p.clues += 2;
      houseClues(s, r);
      break;
    case "houseDrink": {
      p.flags.game_houseDrink = true;
      p.clues += 2;
      const record = s.campaign.dunwich!;
      record.houseDrinkers = [
        ...((record.houseDrinkers as string[]) || []),
        p.code,
      ];
      r.front(s, effect("draw", { amount: 2 }));
      houseClues(s, r);
      break;
    }
    case "houseGamble":
      r.front(
        s,
        effect("houseReveal", {
          code: H.room,
          data: { next: houseEffect("gamble", { code: H.room }) },
        }),
      );
      break;
    case "gamble": {
      const token = String(e.data?.token);
      r.log(s, `Clover Club Cardroom reveals ${token.replaceAll("_", " ")}.`);
      if (
        token === "elder_sign" ||
        (Number.isFinite(Number(token)) && Number(token) % 2 === 0)
      ) {
        p.clues += 2;
        if (token === "elder_sign") r.front(s, effect("gain", { amount: 2 }));
        houseClues(s, r);
      }
      break;
    }
    case "houseVIP":
      r.front(
        s,
        effect("payGroup", { source: H.vip, amount: 2 * n }),
        effect("advanceAct"),
      );
      break;
    case "houseParley":
      r.testStart(
        s,
        "parley",
        "willpower",
        3,
        `Parley with ${card(houseHost(s)).name}`,
        undefined,
        houseHost(s),
      );
      break;
    case "housePeter": {
      const peter = p.assets.find((a) => a.code === H.peter && !a.exhausted);
      if (peter) {
        peter.exhausted = true;
        r.front(s, effect("testEvade", { id: e.target }));
      }
      break;
    }
    case "parley":
      if (openHost(s)) {
        s.flags.game_houseClues = Number(s.flags.game_houseClues || 0) + 1;
        if (s.flags.game_houseClues >= n)
          r.front(s, houseEffect("takeHost", { code: houseHost(s) }));
      }
      break;
    case "takeHost": {
      const code = houseHost(s);
      if (!openHost(s) || r.makeRoom(s, code, e)) break;
      delete s.flags.game_houseHost;
      p.assets.push({
        id: "i" + s.nextId++,
        code,
        exhausted: false,
        damage: Number(s.flags.game_houseDamage || 0),
        horror: 0,
        uses: 0,
      });
      r.log(
        s,
        `${card(p.code).name} takes control of ${card(code).name}.`,
        "good",
      );
      break;
    }
    case "cheat": {
      const ability = e.data?.next as Effect | undefined;
      const t = pending(s);
      const tokens = ability ? [String(e.data?.token)] : t?.tokens || [];
      const options = cheating(s)
        ? tokens.flatMap((current, i) =>
            [...new Set(s.bag)]
              .filter((x) => x !== current)
              .map((x) => ({
                id: tokens.length === 1 ? x : `${i}:${x}`,
                label: `Treat ${current.replaceAll("_", " ")} as ${x.replaceAll("_", " ")}`,
                effects: [
                  houseEffect("replace", {
                    code: H.beginner,
                    amount: i,
                    target: x,
                    data: { next: ability },
                  }),
                ],
              })),
          )
        : [];
      const resume = ability
        ? [{ ...ability, data: { ...ability.data, token: tokens[0] } }]
        : [];
      if (options.length)
        r.choice(
          s,
          "Beginner’s Luck",
          "Treat a revealed token as another token in the bag? The group will be recorded as having cheated.",
          [
            { id: "keep", label: "Keep the revealed token", effects: resume },
            ...options,
          ],
        );
      else r.front(s, ...resume);
      break;
    }
    case "replace": {
      if (!cheating(s)) break;
      const next = e.data?.next as Effect | undefined;
      const t = pending(s);
      s.flags.houseCheat = true;
      s.campaign.dunwich!.houseCheated = true;
      if (next)
        r.front(s, { ...next, data: { ...next.data, token: e.target } });
      else if (t) changeToken(s, t, e.amount || 0, e.target!, r);
      r.log(s, "The investigators cheated at the Clover Club.", "story");
      break;
    }
    case "skull": {
      const t = pending(s);
      const i = t?.tokens.indexOf("skull", e.amount || 0) ?? -1;
      const cost = r.hard(s) ? 3 : 2;
      if (!t || i < 0 || t.defiance === "skull" || p.resources < cost) break;
      const again = houseEffect("skull", { amount: i + 1, code: H.scenario });
      r.choice(
        s,
        "The House Always Wins",
        `Spend ${cost} resources to treat this skull as a 0?`,
        [
          {
            id: "pay",
            label: `Spend ${cost} resources`,
            effects: [
              houseEffect("zero", { amount: i, code: H.scenario }),
              again,
            ],
          },
          { id: "keep", label: `Keep the −${cost} modifier`, effects: [again] },
        ],
      );
      break;
    }
    case "zero": {
      const t = pending(s);
      if (t) {
        p.resources -= r.hard(s) ? 3 : 2;
        changeToken(s, t, e.amount || 0, "0", r);
      }
      break;
    }
  }
}
export function finishHouse(s: GameState, result: string) {
  const record = s.campaign.dunwich!;
  const rescued = [s.player, ...s.companions].find(
    (p) => p.flags.game_houseRescue,
  );
  const escaped = [s.player, ...s.companions].some(
    (p) => p.status === "resigned",
  );
  const ending =
    result === "houseR4"
      ? result
      : !escaped
        ? "houseNone"
        : rescued
          ? activity(s)
            ? "houseR3"
            : "houseR2"
          : "houseR1";
  s.campaign.result = ending;
  record.houseResult = ending;
  record.houseCompleted = true;
  record.morganRescued = ending === "houseR2";
  record.cloverRescued = ending === "houseR3";
  if (rescued && record.morganRescued) {
    const cards = (s.campaign.storyCards ||= {});
    (cards[rescued.code] ||= []).push(H.morgan);
  }
  if (record.houseCheated)
    s.campaign.notes.push("The investigators cheated at the Clover Club.");
  s.campaign.notes.push(THE_HOUSE_ALWAYS_WINS.outcomes![ending] + ".");
}
