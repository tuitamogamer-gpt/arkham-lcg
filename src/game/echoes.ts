import { card } from "./data";
import { hasTrait } from "./cards";
import { allyBlanked } from "./dunwichEncounters";
import {
  awardStory,
  type ScholarRuntime,
  type ScholarControl,
} from "./dunwichScholar";
import { ECHO as E, ECHOES, PASSAGES, SOCIETY } from "./echoesBoard";
import { slain } from "./lastKing";
import type { GameState, Investigator, Effect, Test, Enemy } from "./types";
export interface GuestRuntime extends ScholarRuntime {
  makeRoom(s: GameState, code: string, continuation: Effect): boolean;
  readyEnemy(s: GameState, en: Enemy): void;
  distance(s: GameState, from: string, to: string): number;
  availableConnections(s: GameState, from?: string): string[];
  locationClues(code: string, n: number): number;
}
export const archive = (
  source: string,
  extra: Partial<Effect> = {},
): Effect => ({ kind: "archive", source, ...extra });
const active = (s: GameState) =>
  [s.player, ...s.companions].filter((p) => p.status === "active");
const site = (s: GameState, code = s.player.location) =>
  s.locations.find((l) => l.code === code)!;
const office = (s: GameState) =>
  active(s).find((p) => p.assets.some((a) => a.code === E.peabody));
const takers = (s: GameState) =>
  s.enemies.filter((en) => hasTrait(en.code, "Cultist"));
const name = (c: string) => card(c).subname || card(c).name;

export function setupEchoes(s: GameState) {
  s.echoes = {};
  site(s, E.hidden).active = false;
}
export function archiveConnections(s: GameState, from: string, moving?: Enemy) {
  const links = ECHOES.connections[from] || [];
  if (s.act !== 3) return links;
  const passages = [
    ...PASSAGES,
    ...(s.echoes?.passage ? [s.echoes.passage] : []),
    ...(moving ? [E.hidden] : []),
  ];
  if (!passages.includes(from)) return links;
  return [...new Set([...links, ...passages.filter((c) => c !== from)])];
}
export const recordBoost = (s: GameState, en: Enemy) =>
  Number(
    [E.records, E.records2].includes(en.location) &&
      site(s, en.location).revealed,
  );
export const museumCap = (t?: Test | null) =>
  t?.kind === "investigate" &&
  t.skill === "intellect" &&
  [E.museum, E.museum2].includes(t.target || "");
export const claspTax = (p: Investigator, code: string) =>
  code === E.clasp || !p.hand.some((c) => c.code === code)
    ? 0
    : p.hand.filter((c) => c.code === E.clasp).length;
export function sweepEchoes(s: GameState, r: GuestRuntime) {
  const state = s.echoes!;
  for (const en of s.enemies)
    if (en.clues) {
      r.placeDoom(s, en, en.clues);
      r.log(
        s,
        card(en.code).name + " flips " + en.clues + " clue tokens to doom.",
        "bad",
      );
      delete en.clues;
    }
  const controller = office(s);
  if (!controller?.assets.some((a) => a.code === E.peabody && a.exhausted))
    delete state.passage;
  for (const l of s.locations) {
    const reduction =
      Number(state.passage === l.code) +
      (l.code === E.office && l.revealed && controller?.location === E.office
        ? 2
        : 0);
    if (reduction) l.archiveReduction = reduction;
    else delete l.archiveReduction;
  }
}
export const echoActions = [
  "echoAdvance",
  "echoAlly",
  "echoHalls",
  "echoReading",
  "echoPeabody",
];
const cost = (s: GameState) => s.partyOrder.length * (s.act === 3 ? 3 : 2);
export function echoControls(s: GameState): ScholarControl[] {
  if (!s.echoes) return [];
  const p = s.player;
  const list: ScholarControl[] = [
    {
      kind: "echoAdvance",
      label:
        "Advance the act · spend " +
        cost(s) +
        " clues" +
        (s.act === 3 ? " in the Hidden Library" : "") +
        " · Fast",
      fast: true,
    },
  ];
  if (p.location === E.meeting)
    for (const a of p.assets.filter((a) => hasTrait(a.code, "Ally")))
      list.push({
        kind: "echoAlly",
        target: a.id,
        label: "Exhaust " + card(a.code).name + " · Discover 1 clue",
      });
  if ([E.second, E.third].includes(p.location))
    list.push({
      kind: "echoHalls",
      label: "Place " + s.partyOrder.length + " clues on Quiet Halls",
    });
  if (p.location === E.reading)
    list.push({
      kind: "echoReading",
      label: "Investigate · convert 1 enemy doom to a clue",
    });
  if (p.assets.some((a) => a.code === E.peabody))
    list.push({
      kind: "echoPeabody",
      label: "Mr. Peabody · create a passage and reduce shroud",
    });
  return list;
}
export function echoBlocked(
  s: GameState,
  kind: string,
  target: string | undefined,
  r: GuestRuntime,
) {
  if (!echoControls(s).some((c) => c.kind === kind && c.target === target))
    return "That archive action is unavailable.";
  const p = s.player;
  if (kind === "echoAdvance") {
    if (r.groupClues(s, s.act === 3 ? E.hidden : undefined) < cost(s))
      return s.act === 3
        ? "Only investigators inside the Hidden Library may contribute."
        : "You need more clues.";
  }
  if (kind === "echoAlly") {
    if (p.flags.echoAlly) return "You already used this ability this round.";
    if (!site(s).clues) return "There are no clues here.";
    if (p.assets.some((a) => a.id === target && a.exhausted))
      return "That Ally is exhausted.";
  }
  if (
    kind === "echoHalls" &&
    s.locations.some((l) => l.active && (!l.revealed || l.clues))
  )
    return "Reveal and clear all locations in play first.";
  if (kind === "echoReading") {
    if (s.flags.echoReading) return "The group used this ability this round.";
    if (!s.enemies.some((e) => e.doom)) return "No enemy has doom on it.";
    if (site(s).lockedDoor) return "Locked Door prevents investigating.";
  }
  if (kind === "echoPeabody") {
    if (p.assets.some((a) => a.code === E.peabody && a.exhausted))
      return "Mr. Peabody is exhausted.";
    if (allyBlanked(p, E.peabody) || p.threats.includes("12012"))
      return "Mr. Peabody cannot use his ability.";
  }
  return null;
}
export function performEchoes(s: GameState, kind: string, r: GuestRuntime) {
  switch (kind) {
    case "echoAdvance":
      r.front(
        s,
        {
          kind: "payGroup",
          amount: cost(s),
          source: s.act === 3 ? E.hidden : undefined,
        },
        { kind: "advanceAct", actor: "scenario" },
      );
      break;
    case "echoAlly":
      s.player.flags.echoAlly = true;
      r.front(s, { kind: "discover", amount: 1 });
      break;
    case "echoHalls":
      site(s).clues += s.partyOrder.length;
      break;
    case "echoReading":
      s.flags.echoReading = true;
      r.testStart(
        s,
        "investigate",
        "intellect",
        r.effectiveShroud(site(s)),
        "Reading Room",
        E.reading,
        E.reading,
      );
      break;
    case "echoPeabody":
      r.choice(
        s,
        "Mr. Peabody",
        "Choose a location to gain Passageway and −1 shroud until Mr. Peabody readies.",
        s.locations
          .filter((l) => l.active)
          .map((l) => ({
            id: l.code,
            label: name(l.code),
            effects: [archive("passage", { target: l.code })],
          })),
      );
      break;
  }
}
export function advanceEchoAct(s: GameState, r: GuestRuntime) {
  if (s.act === 3) {
    r.choice(
      s,
      "The Oath",
      "Do you take the discovery from the Historical Society?",
      [
        {
          id: "take",
          label: "Take the discovery",
          effects: [{ kind: "finish", source: "echoesR1", actor: "scenario" }],
        },
        {
          id: "leave",
          label: "Leave it behind",
          effects: [{ kind: "finish", source: "echoesR2", actor: "scenario" }],
        },
      ],
    );
    return;
  }
  s.act++;
  const n = s.partyOrder.length;
  for (const l of s.locations)
    if (l.revealed && SOCIETY.includes(l.code))
      l.clues = Math.max(
        l.clues,
        Math.min(l.clues + n, r.locationClues(l.code, n)),
      );
  if (s.act === 3) {
    site(s, E.hidden).active = true;
    r.choice(
      s,
      "Mr. Peabody",
      "Choose an investigator to take control of the curator.",
      active(s).map((p) => ({
        id: p.code,
        label: card(p.code).name,
        effects: [archive("peabody", { actor: p.code })],
      })),
    );
  }
}
export function advanceEchoAgenda(s: GameState, r: GuestRuntime) {
  switch (s.agenda) {
    case 2:
      s.encounterDeck = r.shuffle(s, [
        ...s.encounterDeck,
        ...s.encounterDiscard.splice(0),
      ]);
      break;
    case 3:
      r.spawn(s, E.oath, E.entry);
      if (!slain(s, "03068b")) r.spawn(s, "03068b", E.entry);
      break;
    default:
      s.agenda = 3;
      r.finish(s, "echoesR4");
  }
}
export function echoesEncounter(s: GameState, code: string, r: GuestRuntime) {
  switch (code) {
    case E.seeker: {
      const targets = s.locations.filter(
        (l) =>
          SOCIETY.includes(l.code) &&
          !s.enemies.some((en) => en.location === l.code) &&
          !active(s).some((p) => p.location === l.code),
      );
      if (!targets.length) s.encounterDiscard.push(code);
      else
        r.choice(
          s,
          card(code).name,
          "Choose an empty Historical Society location.",
          targets.map((l) => ({
            id: l.code,
            label: name(l.code),
            effects: [archive("spawn", { target: l.code })],
          })),
        );
      return true;
    }
    case E.astray:
      r.choice(
        s,
        card(code).name,
        "Give a Cultist a clue or place 1 doom on the agenda.",
        [
          ...(s.player.clues
            ? takers(s).map((en) => ({
                id: en.id,
                label: card(en.code).name + " · give 1 clue",
                effects: [archive("give", { id: en.id })],
              }))
            : []),
          {
            id: "doom",
            label: "Place 1 doom on the agenda",
            effects: [{ kind: "doom", amount: 1, source: code }],
          },
        ],
      );
      return true;
    case E.search: {
      let n = 0;
      for (const en of takers(s)) {
        n += en.doom || 0;
        delete en.doom;
      }
      if (n) r.front(s, { kind: "doom", amount: n, source: code });
      else {
        const candidates = [
          ...new Set(
            [...s.encounterDeck, ...s.encounterDiscard].filter(
              (c) => card(c)?.type_code === "enemy" && hasTrait(c, "Cultist"),
            ),
          ),
        ];
        if (!candidates.length) r.shuffle(s, s.encounterDeck);
        else
          r.choice(
            s,
            card(code).name,
            "Draw a Cultist from the deck or discard pile.",
            candidates.map((c) => ({
              id: c,
              label: card(c).name,
              effects: [archive("find", { code: c })],
            })),
          );
      }
      return true;
    }
  }
  return false;
}
export function echoMythos(s: GameState, r: GuestRuntime) {
  for (const en of s.enemies)
    if (en.code === E.seeker && !en.blanked) {
      const l = site(s, en.location);
      if (l.clues) l.clues--;
      r.placeDoom(s, en);
      r.log(s, "Seeker of Carcosa adds 1 doom at " + name(l.code) + ".", "bad");
    }
}
export function echoTokens(
  s: GameState,
  t: Test,
  hard: boolean,
  fail = false,
): Effect[] {
  const effects: Effect[] = [];
  if (hard === fail) return effects;
  for (const token of t.tokens)
    if (token !== t.defiance) {
      if (token === "cultist") effects.push(archive("nearest"));
      if (token === "tablet")
        effects.push({ kind: "discardRandom", source: E.scenario });
      if (
        token === "elder_thing" &&
        s.enemies.some((en) => en.location === s.player.location)
      )
        effects.push({ kind: "damage", horror: 1, source: E.scenario });
    }
  return effects;
}
export function echoSymbol(s: GameState, token: string, hard: boolean) {
  if (token === "skull") {
    const doom = s.enemies.map((e) => e.doom || 0);
    return (
      -(hard ? doom.reduce((a, b) => a + b, 0) : Math.max(0, ...doom)) || 0
    );
  }
  if (["cultist", "tablet", "elder_thing"].includes(token))
    return hard ? -4 : -2;
}
export function echoInvestigation(s: GameState, t: Test) {
  if (
    !s.echoes ||
    ![E.library, E.library2].includes(t.target || "") ||
    s.player.flags["library_" + t.target]
  )
    return;
  return archive("library", { target: t.target });
}
export function resolveEchoes(s: GameState, e: Effect, r: GuestRuntime) {
  const p = s.player,
    en = s.enemies.find((en) => en.id === e.id);
  switch (e.source) {
    case "passage":
      if (office(s)) s.echoes!.passage = e.target;
      break;
    case "peabody":
      if (!r.makeRoom(s, E.peabody, e))
        p.assets.push({
          ...r.instance(s, E.peabody),
          damage: 0,
          horror: 0,
          uses: 0,
          exhausted: false,
        });
      break;
    case "library": {
      const l = site(s, e.target);
      if (!l.clues || p.flags["library_" + e.target]) break;
      r.choice(
        s,
        "Historical Library",
        "Take 2 horror to discover another clue here?",
        [
          {
            id: "use",
            label: "Take 2 horror",
            effects: [
              archive("used", { target: e.target }),
              { kind: "damage", horror: 2, source: e.target },
              { kind: "discover", amount: 1, target: e.target },
            ],
          },
          { id: "skip", label: "Decline", effects: [] },
        ],
      );
      break;
    }
    case "used":
      p.flags["library_" + e.target] = true;
      break;
    case "reading": {
      const enemies = s.enemies.filter((e) => e.doom);
      if (enemies.length)
        r.choice(
          s,
          "Reading Room",
          "Take 1 doom from an enemy as a clue.",
          enemies.map((en) => ({
            id: en.id,
            label: card(en.code).name + " · " + en.doom + " doom",
            effects: [archive("convert", { id: en.id })],
          })),
        );
      break;
    }
    case "convert":
      if (en?.doom) {
        en.doom--;
        p.clues++;
      }
      break;
    case "spawn":
      r.spawn(s, E.seeker, e.target);
      break;
    case "give":
      if (en && p.clues) {
        p.clues--;
        r.placeDoom(s, en);
      }
      break;
    case "find": {
      const pile = s.encounterDiscard.includes(e.code!)
        ? s.encounterDiscard
        : s.encounterDeck;
      const i = pile.indexOf(e.code!);
      if (i < 0) break;
      pile.splice(i, 1);
      r.shuffle(s, s.encounterDeck);
      r.front(s, { kind: "revelation", code: e.code });
      break;
    }
    case "nearest": {
      const distances = s.enemies.map((en) => ({
        en,
        n: r.distance(s, p.location, en.location),
      }));
      const n = Math.min(...distances.map((x) => x.n));
      const targets = distances.filter((x) => x.n === n);
      if (targets.length === 1) r.placeDoom(s, targets[0].en);
      else if (targets.length)
        r.choice(
          s,
          "Echoes of the Past",
          "Place 1 doom on a nearest enemy.",
          targets.map(({ en }) => ({
            id: en.id,
            label: card(en.code).name,
            effects: [archive("doom", { id: en.id })],
          })),
        );
      break;
    }
    case "doom":
      if (en) r.placeDoom(s, en);
      break;
    case "oath":
      if (!en || en.blanked) break;
      if (!en.exhausted) r.placeDoom(s, en);
      else
        r.choice(
          s,
          card(E.oath).name,
          "Ready this enemy or place 1 doom on it.",
          [
            {
              id: "ready",
              label: "Ready the Oathspeaker",
              effects: [archive("ready", { id: en.id, actor: "scenario" })],
            },
            {
              id: "doom",
              label: "Place 1 doom",
              effects: [archive("doom", { id: en.id, actor: "scenario" })],
            },
          ],
        );
      break;
    case "ready":
      if (en) {
        r.readyEnemy(s, en);
        if (!en.exhausted && !en.engaged)
          r.front(s, { kind: "hunt", id: en.id, actor: "scenario" });
      }
      break;
  }
}
export function finishEchoes(s: GameState, result: string) {
  const d = (s.campaign.carcosa ??= {});
  d.echoesResult = result;
  if (result === "echoesR1") {
    awardStory(s, s.leadInvestigator, E.clasp);
    d.conviction = Number(d.conviction || 0) + 1;
  } else if (result === "echoesR2") d.doubt = Number(d.doubt || 0) + 1;
  else if (result === "echoesR3") {
    // The supplied cards ask for this record in Paris without a campaign guide.
    // Fighting the Oathspeaker is the browser route through the secret meeting.
    d.intruded = true;
    awardStory(s, s.leadInvestigator, E.cloak);
  }
  const fate =
    result === "echoesR1"
      ? "The investigators took the Clasp of Black Onyx."
      : result === "echoesR2"
        ? "The discovery was left in the library."
        : result === "echoesR3"
          ? "The investigators intruded on a secret meeting, defeated the Oathspeaker and recovered the Tattered Cloak."
          : "The cultists kept their secrets.";
  s.campaign.notes.push(fate);
}
