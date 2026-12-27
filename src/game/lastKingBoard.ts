import type { Scenario } from "./scenario";
export const K = {
  scenario: "03061",
  foyer: "03070",
  ballroom: "03071",
  living: "03072",
  gallery: "03073",
  courtyard: "03074",
  dining: "03075",
  constance: "03076a",
  jordan: "03077",
  haruko: "03078",
  sebastien: "03079",
  ashleigh: "03080",
  dianne: "03081",
  fine: "03082",
  crowd: "03083",
};
export const VIP = [K.constance, K.jordan, K.haruko, K.sebastien, K.ashleigh];
export const REALITY = ["03065", "03066", "03067", "03068", "03069"];
export const POSSESSED = REALITY.map((c) => c + "b");
export const TALES = VIP.map((c) => c.replace(/a$/, "") + "b");
export const rooms = [K.ballroom, K.living, K.gallery, K.courtyard, K.dining];
const graph: Record<string, string[]> = { [K.foyer]: rooms };
for (const [i, c] of rooms.entries())
  graph[c] = [K.foyer, rooms[(i + 4) % 5], rooms[(i + 1) % 5]];
const map: Record<string, [number, number]> = {
  [K.foyer]: [50, 50],
  [K.ballroom]: [50, 15],
  [K.living]: [83, 34],
  [K.gallery]: [72, 82],
  [K.courtyard]: [28, 82],
  [K.dining]: [17, 34],
};
export const LAST_KING: Scenario = {
  code: K.scenario,
  reference: K.scenario,
  name: "The Last King",
  campaign: "The Path to Carcosa",
  introduction: {
    title: "A reception in Arkham",
    text: "The guests can tell you more about the performance. Interview them in the rooms off the foyer and bring what you learn back to the exit. Watch the agenda as the evening progresses.",
  },
  outcomes: {
    kingR1: "The party is over",
    kingR2: "An uneasy departure",
    kingR3: "The terrifying truth",
  },
  start: K.foyer,
  locations: [K.foyer, ...rooms],
  connections: graph,
  map: { early: map, late: map, narrowEarly: map, narrowLate: map },
  acts: ["03064"],
  agendas: ["03062", "03063"],
  agendaDoom: [3, 3],
  actClueCost: {},
  actObjective: () =>
    "Interview guests and resign in the foyer. Each investigator who leaves places their clues on the act.",
  encounterDeck: [
    K.fine,
    K.fine,
    K.crowd,
    K.crowd,
    "03095",
    "03095",
    "03096",
    "03096",
    "03097",
    "03097",
    "03084a",
    "03084b",
    "03084c",
    "03084d",
    "03085",
    "03085",
    "03090",
    "03090",
    "03091",
    "03091",
    "03092",
    "03092",
    "01166",
    "01166",
    "01166",
  ],
  extraCards: [...REALITY, ...POSSESSED, ...VIP, ...TALES, K.dianne],
  boss: K.dianne,
  fireSetAside: 0,
  validBoard: (s) => {
    const a = s.king;
    return (
      !!a &&
      s.locations.length === 6 &&
      [K.foyer, ...rooms].every((c) =>
        s.locations.some((l) => l.code === c && l.active),
      ) &&
      Number.isInteger(a.actClues) &&
      a.actClues >= 0 &&
      Number.isInteger(a.crowd) &&
      a.crowd >= 0 &&
      a.crowd <= 2 &&
      Array.isArray(a.guests) &&
      a.guests.length <= 5 &&
      a.guests.every(
        (g) =>
          VIP.includes(g.code) &&
          rooms.includes(g.at) &&
          Number.isInteger(g.clues) &&
          g.clues >= 0,
      ) &&
      new Set(a.guests.map((g) => g.code)).size === a.guests.length &&
      new Set(a.guests.map((g) => g.at)).size === a.guests.length
    );
  },
};
