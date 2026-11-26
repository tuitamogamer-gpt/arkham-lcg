import { PLAYABLE_INVESTIGATORS, card } from "./data";
import type { Card } from "./types";

/** The five classes. Neutral cards belong to none (Grimoire, "Classes"). */
export const PLAYER_CLASSES = [
  "guardian",
  "seeker",
  "rogue",
  "mystic",
  "survivor",
] as const;
export type PlayerClass = (typeof PLAYER_CLASSES)[number];

export interface ClassTeamMember {
  code: string;
  /**
   * Set for an investigator of another class: the highest level of this
   * class's cards that their Deckbuilding Options allow.
   */
  guestLevel?: number;
}

/**
 * The highest level of a class's cards an investigator may take freely: an
 * option that names classes and a level range and nothing else. Options
 * limited by trait, card count or a choice made during deckbuilding do not
 * make an investigator part of a class.
 */
export function classAccessLevel(investigator: Card, playerClass: PlayerClass) {
  let highest: number | undefined;
  for (const option of investigator.deck_options || []) {
    if (!option || typeof option !== "object") continue;
    const {
      faction,
      level,
      ...restrictions
    }: { faction?: unknown; level?: { max?: unknown } } = option;
    const max = level?.max;
    if (
      !Object.keys(restrictions).length &&
      Array.isArray(faction) &&
      faction.includes(playerClass) &&
      typeof max === "number"
    )
      highest = Math.max(highest ?? 0, max);
  }
  return highest;
}

function team(playerClass: PlayerClass): ClassTeamMember[] {
  const own: ClassTeamMember[] = [];
  const guests: ClassTeamMember[] = [];
  for (const code of PLAYABLE_INVESTIGATORS) {
    const investigator = card(code);
    if (
      [
        investigator.faction_code,
        investigator.faction2_code,
        investigator.faction3_code,
      ].includes(playerClass)
    )
      own.push({ code });
    else {
      const guestLevel = classAccessLevel(investigator, playerClass);
      if (guestLevel !== undefined) guests.push({ code, guestLevel });
    }
  }
  // A party seats at most three investigators: the class's own come first,
  // then guests while seats remain.
  return [...own, ...guests].slice(0, 3);
}

/**
 * Every playable investigator who uses a class's cards: the investigators of
 * that class first, then those of another class whose Deckbuilding Options
 * reach into it. In the 2026 core set that is two investigators per class.
 */
export const CLASS_TEAMS: Readonly<
  Record<PlayerClass, readonly ClassTeamMember[]>
> = {
  guardian: team("guardian"),
  seeker: team("seeker"),
  rogue: team("rogue"),
  mystic: team("mystic"),
  survivor: team("survivor"),
};

/** The class whose whole team is exactly this party, whoever leads it. */
export const partyClass = (party: readonly string[]) =>
  PLAYER_CLASSES.find((playerClass) => {
    const members = CLASS_TEAMS[playerClass];
    return (
      members.length === party.length &&
      members.every((member) => party.includes(member.code))
    );
  });
