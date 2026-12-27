import type { GameState } from "./types";
import { CHAPTERS, chapterNumeral, scenarioFor } from "./scenario";

// Concise adaptations of the campaign guide, pp. 2–4. No later chapters.
// Source and artwork provenance: docs/story-and-card-backs.md.
export const INTRODUCTION = [
  {
    chapter: "Brethren of Ash · Campaign prologue",
    title: "A Glorious Rebirth",
    text: "Arkham rebuilds after the flood, but new money cannot wash away its disappearances and violence. You and others who have glimpsed the impossible suspect something darker beneath the city’s recovery.",
  },
  {
    chapter: "Scenario I · Spreading Flames",
    title: "Your friend is missing.",
    text: "Fires and suspicious accidents trouble Arkham. Your friend suspects the robed figures seen nearby. You arrange to meet at Miskatonic University, but find an empty room and an unnervingly silent dormitory.",
  },
] as const;

export const PURSUER_RESOLUTION = {
  chapter: "Resolution 1 · The masked pursuer falls",
  title: "A choice in the smoke",
  text: "The pursuer is defeated. Armitage urges you to follow the trail of your missing friend. Students battle the blaze nearby; helping them will cost precious time.",
};

/** Original short passages for chapters with only their cards in the archive. */
export function chapterIntroduction(
  game: GameState,
  page: "campaign" | "scenario",
) {
  const scenario = scenarioFor(game);
  if (
    scenario.code === "12105" ||
    (page === "campaign" && scenario.campaign === "Brethren of Ash")
  )
    return INTRODUCTION[page === "campaign" ? 0 : 1];
  const chapter = `Scenario ${chapterNumeral(game)} · ${scenario.name}`;
  if (scenario.introduction) return { chapter, ...scenario.introduction };
  if (scenario.code === "01120")
    return {
      chapter,
      title: "Before the clock strikes twelve",
      text: "The first mask lies on the flagstones outside the house. A pencilled address inside the rim points across town. A church bell sounds in the distance. There are more of them out there.",
    };
  if (scenario.code === "01142")
    return {
      chapter,
      title: "A path into the woods",
      text: "A trail of candle wax threads between the pines. Beyond the last streetlamp the ground starts to shake. You have one chance to cut the ceremony short.",
    };
  if (scenario.code === "12133")
    return {
      chapter,
      title: "Every witness has a price.",
      text: "Rain runs down the windows of the last streetcar. In the Merchant District, someone has pinned a list of names to the timetable. You recognize one from your friend’s notebook. By dawn, you need to know what connects them.",
    };
  if (scenario.code === "12168")
    return {
      chapter,
      title: "Under the streets of Arkham",
      text: "The storm drains carry a low chant. You follow it to a culvert, where warm air rises through the iron grille. Five tunnels disappear into the dark. Somewhere below, a fire is burning.",
    };
  return {
    chapter,
    title: "A noise beneath the floor",
    text: "You put down your book. Something is scratching its way up through the boards. You reach for the door of the study and find only wallpaper.",
  };
}
const outcomes: Record<string, string> = {
  ...Object.assign({}, ...CHAPTERS.map((sc) => sc.outcomes || {})),
  smokeR1: "The trail leads underground",
  queenR1: "Elokoss defeated",
  queenR2: "The ritual interrupted",
  queenR3: "The sewers flooded",
  queenLost: "Arkham falls",
  masksR1: "Six Cultists unmasked",
  masksR2: "Midnight in Arkham",
  masksNone: "The search ended",
  devourerR1: "The ritual is broken",
  devourerR2: "The Devourer defeated",
  devourerR3: "Lita’s sacrifice",
  devourerNone: "The Devourer rises",
  gatheringR1: "The house burned",
  gatheringR2: "The house still stands",
  gatheringR3: "Trapped in the house",
  gatheringNone: "The investigation cut short",
  gatheringEscaped: "Escape from the house",
};
export const outcomeLabel = (result: string) => outcomes[result] || result;

export function scenarioResolution(s: GameState) {
  if (s.status !== "resolution") return null;
  if (scenarioFor(s).code !== "12105") {
    const key = s.campaign.result || "";
    const number = Number(key.match(/R(\d+)$/)?.[1] || 0);
    const resolved = [...s.victory, ...(s.underAct || [])].length;
    const withdrawn = key === "resigned";
    const smoke = s.scenarioId === "12133";
    return {
      number,
      chapter: number ? `Resolution ${number}` : "No resolution reached",
      title:
        outcomes[key] ||
        (withdrawn ? "The party withdrew." : "The investigation ended."),
      text: smoke
        ? "You set the surviving scraps of evidence side by side. One line runs through them all, a route beneath the city."
        : key === "queenR1"
          ? "The last ember goes dark. For the first time tonight, you can hear the river above the cistern."
          : key === "queenR2"
            ? "You break the pattern of the chant. The heat recedes as the final voices fade."
            : key === "queenR3"
              ? "The valve turns. A wall of black water sweeps through the tunnels, carrying away flame and stone."
              : s.campaign.notes.at(-1) || "The party has left the scene.",
      reason: smoke
        ? `${resolved} Elite enemies resolved. ${s.underAct?.length || 0} suspects provided leads.`
        : s.campaign.killed?.length
          ? "The campaign log records the investigators who were killed."
          : number
            ? "The party reached a scenario objective."
            : "The party could not complete the objective.",
      bonusXp: 0,
      trauma: null,
      pursued: false,
    };
  }
  const saved = s.campaign.result === "saved";
  const pursued = saved || s.campaign.result === "pursuer";
  return {
    number: saved ? 2 : pursued ? 3 : 0,
    chapter: saved
      ? "Resolution 2"
      : pursued
        ? "Resolution 3"
        : "No resolution reached",
    title: saved ? "Miskatonic still stands." : "Miskatonic University burned.",
    text: saved
      ? "You join the firefighting effort, holding back the flames until help arrives. Burned and exhausted, you return to Armitage."
      : pursued
        ? "You leave with Armitage. Sirens accompany your retreat as the university burns behind you."
        : "At the campus edge, you watch the university succumb to fire. Armitage stands before the ruined library. Your friend’s disappearance and the attackers remain a mystery.",
    reason: saved
      ? "You defeated the masked pursuer and chose to fight the fire."
      : pursued
        ? "You defeated the masked pursuer and chose to leave."
        : s.campaign.result === "overrun"
          ? "The final agenda advanced before you completed the objective."
          : [s.player, ...s.companions].every((p) => p.status === "resigned")
            ? "Every investigator resigned."
            : "Every investigator was defeated or resigned.",
    bonusXp: saved ? 4 : pursued ? 3 : 2,
    trauma: saved ? "physical" : "mental",
    pursued,
  };
}
