import type { Scenario } from "./scenario";
export const CAMPUS = {
  scenario: "02041",
  armitage: "02040",
  quad: "02048",
  humanities: "02049",
  library: "02050",
  union: "02051",
  dorm: "02052",
  admin: "02053",
  offices: "02054",
  late: "02055",
  science: "02056",
  lab: "02057",
  experiment: "02058",
  concoction: "02059",
  jazz: "02060",
  rice: "02061",
};
const M = CAMPUS;
export const wings = [M.dorm, M.offices, M.late, M.lab];
export const centres = [
  M.quad,
  M.union,
  M.library,
  M.humanities,
  M.admin,
  M.science,
];
const layout: Record<string, [number, number]> = {
  [M.offices]: [16, 17],
  [M.late]: [16, 17],
  [M.library]: [50, 17],
  [M.dorm]: [84, 17],
  [M.admin]: [16, 50],
  [M.quad]: [50, 50],
  [M.union]: [84, 50],
  [M.lab]: [16, 83],
  [M.science]: [50, 83],
  [M.humanities]: [84, 83],
};
const copies = (code: string, n: number) => Array<string>(n).fill(code);
export const ACTIVITY: Scenario = {
  code: M.scenario,
  reference: M.scenario,
  campaign: "The Dunwich Legacy",
  name: "Extracurricular Activity",
  introduction: {
    title: "After Hours",
    text: "Professor Rice has missed an appointment with Dr. Armitage. Search the buildings around Miskatonic Quad. The janitor knows the campus and can unlock doors.",
  },
  outcomes: {
    activityR1: "Professor Rice is safe",
    activityR2: "The students escape",
    activityR3: "The Experiment is destroyed",
    activityR4: "The Experiment reaches the Dormitories",
  },
  start: M.quad,
  locations: [...centres, ...wings],
  connections: {
    [M.quad]: [M.admin, M.library, M.union, M.humanities, M.science],
    [M.admin]: [M.quad, M.offices, M.late],
    [M.offices]: [M.admin],
    [M.late]: [M.admin],
    [M.library]: [M.quad],
    [M.humanities]: [M.quad],
    [M.union]: [M.quad, M.dorm],
    [M.dorm]: [M.union],
    [M.science]: [M.quad, M.lab],
    [M.lab]: [M.science],
  },
  map: { early: layout, late: layout, narrowEarly: layout, narrowLate: layout },
  agendas: ["02042", "02043", "02044"],
  agendaDoom: [7, 3, 2],
  acts: ["02045", "02046", "02047"],
  actClueCost: { 1: { perInvestigator: 3 } },
  actObjective: (act, size) =>
    act === 1
      ? `Spend ${3 * size} group clues to search for the head janitor.`
      : act === 2
        ? `Find “Jazz” Mulligan. Spend 1 clue to discard ${size === 1 ? 10 : 5} encounter cards or parley with him where he appears.`
        : "Complete an objective in the Faculty Offices or the Dormitories, or defeat The Experiment.",
  // The supplied data contains card text, but no scenario setup guide.
  // Combine the campus encounters with Sorcery, Bishop's Thralls,
  // Whippoorwills, The Beyond and Ancient Evils for this browser campaign.
  encounterDeck: [
    ...copies("02083", 3),
    ...copies("02084", 3),
    ...copies("02085", 2),
    ...copies("02086", 3),
    "02087",
    ...copies("02090", 3),
    ...copies("02091", 2),
    ...copies("02100", 2),
    ...copies("02101", 2),
    ...copies("02102", 2),
    ...copies("01166", 3),
  ],
  extraCards: [M.armitage, M.jazz, M.concoction, M.rice, M.experiment],
  boss: M.experiment,
  fireSetAside: 0,
  validBoard: (s) =>
    s.locations.length === 9 &&
    centres.every((c) => s.locations.some((l) => l.code === c && l.active)) &&
    s.locations.filter((l) => [M.offices, M.late].includes(l.code)).length ===
      1 &&
    s.locations.every(
      (l) =>
        (l.jazz === undefined || typeof l.jazz === "boolean") &&
        (l.concoction === undefined || typeof l.concoction === "boolean"),
    ) &&
    s.locations.filter((l) => l.jazz).length <= 1 &&
    s.locations.every((l) => !l.concoction || l.code === M.lab),
};
