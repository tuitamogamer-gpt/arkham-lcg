import {
  Eye,
  Fire,
  MagnifyingGlass,
  Shield,
  Sparkle,
} from "@phosphor-icons/react";
import { card } from "../game/data";
import {
  CLASS_TEAMS,
  PLAYER_CLASSES,
  partyClass,
  type PlayerClass,
} from "../game/classTeam";

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);
const symbols = {
  guardian: Shield,
  seeker: MagnifyingGlass,
  mystic: Sparkle,
  rogue: Eye,
  survivor: Fire,
};
const listNames = (names: string[]) =>
  names.length < 3
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** Names the seats in the order they will sit, so a changed lead reads true. */
function describeTeam(playerClass: PlayerClass, party: readonly string[]) {
  const label = titleCase(playerClass);
  const seats = party.map((code, seat) => {
    const investigator = card(code);
    const guestLevel = CLASS_TEAMS[playerClass].find(
      (member) => member.code === code,
    )?.guestLevel;
    return `${investigator.name} (${titleCase(investigator.faction_code)}${
      guestLevel === undefined
        ? ""
        : `, ${label} cards up to level ${guestLevel}`
    }) ${seat ? "joins" : "leads"}`;
  });
  return `${label} team: ${seats.join("; ")}.`;
}

/**
 * One choice seats every playable investigator who uses a class's cards.
 * The pressed class is read from the party itself, so choosing investigators
 * by hand never leaves a stale class marked.
 */
export function ClassTeamPicker({
  party,
  onChoose,
}: {
  party: readonly string[];
  onChoose: (party: string[]) => void;
}) {
  const chosen = partyClass(party);
  return (
    <>
      <div className="difficulty-label" id="class-team-label">
        Or play a whole class
      </div>
      <div
        className="difficulty-options class-team-options"
        role="group"
        aria-labelledby="class-team-label"
      >
        {PLAYER_CLASSES.map((playerClass) => {
          const members = CLASS_TEAMS[playerClass];
          const Symbol = symbols[playerClass];
          const summary = `${titleCase(playerClass)} class team: ${listNames(
            members.map((member) => card(member.code).name),
          )}`;
          return (
            <button
              key={playerClass}
              data-faction={playerClass}
              className={chosen === playerClass ? "selected" : ""}
              aria-pressed={chosen === playerClass}
              aria-label={summary}
              title={summary}
              onClick={() => onChoose(members.map((member) => member.code))}
            >
              <Symbol size={17} aria-hidden="true" />
              {playerClass}
            </button>
          );
        })}
      </div>
      <p
        className="difficulty-description class-team-description"
        role="status"
      >
        {chosen
          ? describeTeam(chosen, party)
          : "A class fills all three seats with a suggested team."}
      </p>
    </>
  );
}
