import { isTool, isWeapon, TOOLS, WEAPONS } from "./cards";
import { card } from "./data";
import { lamProtects } from "./originalRogueMystic";
import { atUnseen, broods, ruins } from "./undimensioned";
import {
  MASK,
  MASKS_ACTIONS,
  MASKS_UNIQUE,
  caughtCultists,
  masksHunterLocked,
} from "./midnightMasks";
import {
  availableConnections,
  effectiveShroud,
  movementExtras,
  canAct,
  canPlay,
  canSwitch,
  engaged,
  eliteProgress,
  enemyHealth,
  enemyEvade,
  protectedByFire,
  groupClues,
  location,
  party,
  partySize,
  quadMoveAvailable,
  stats,
} from "./engine";
import {
  SPREADING_FLAMES as scenario,
  scenarioFor,
  ritualAwake,
  chapterObjective,
} from "./scenario";
import type { GameState } from "./types";

export interface TurnHint {
  control: string;
  title: string;
  reason: string;
}

const clues = (n: number) => `${n} clue${n === 1 ? "" : "s"}`;

// Search active map links only. On an unexplored card the name and links
// are visible, but the shroud, clue count and location text are not.
export function campusRoute(s: GameState, destination: string) {
  const paths = [[s.player.location]];
  const seen = new Set(paths[0]);
  for (const path of paths) {
    const at = path.at(-1)!;
    if (at === destination) return path.slice(1);
    for (const next of availableConnections(s, at)) {
      if (seen.has(next)) continue;
      seen.add(next);
      paths.push([...path, next]);
    }
  }
  return [];
}

/** The guide points at existing controls. It never dispatches or simulates
 * actions, reads deck order, or examines a pending choice. */
export function turnGuide(
  s: GameState,
  target = s.player.location,
  source?: string,
) {
  const p = s.player;
  if (
    s.status !== "playing" ||
    s.phase !== "investigation" ||
    p.status !== "active" ||
    p.turnEnded ||
    s.event ||
    s.test ||
    s.decision ||
    s.window ||
    s.queue.length
  )
    return null;

  const here = location(s);
  const team = party(s).filter((member) => member.status === "active");
  const size = partySize(s);
  const total = groupClues(s);
  const chapter = scenarioFor(s);
  const cost = chapter.actClueCost[s.act];
  const needed = (cost?.perInvestigator || 0) * size;
  const eligible = groupClues(s, cost?.at);
  const boss = s.enemies.find(
    (e) => e.code === chapter.boss || e.code === "12179b",
  );
  const hints: TurnHint[] = [];
  const warnings: string[] = [];
  const add = (control: string, title: string, reason: string) =>
    hints.push({ control, title, reason });

  let progress: string;
  let destination: string | undefined;
  if (atUnseen(s)) {
    const at = ruins(s);
    progress =
      s.act === 1
        ? `${groupClues(s, at)}/${2 * size} clues at Whateley Ruins`
        : `${broods(s).length} Brood in play · ${s.unseen?.setAside || 0} set aside · ${s.victory.filter((c) => c === "02255").length} destroyed`;
    if (s.act === 1 && total >= 2 * size) destination = at;
    else if (s.act === 2) destination = boss?.location;
  } else if (s.scenarioId === "01142") {
    progress =
      s.act === 1 && s.agenda < 4
        ? `${total} / ${3 * size} group clues to find the Ritual Site`
        : chapterObjective(s);
    if (!canAct(s, "followTrail"))
      add(
        "followTrail",
        "Find the Ritual Site",
        "Spend your clues as a group. This is Fast.",
      );
    if (!canAct(s, "disruptRitual", "willpower") && !engaged(s).length)
      add(
        "disruptRitual",
        "Disrupt the ritual",
        "Spend a clue and test willpower or agility.",
      );
    if (boss) destination = boss.location;
    else if (s.act === 2 || (s.act === 3 && !s.player.clues))
      destination = "01156";
  } else if (s.scenarioId === MASK.scenario) {
    progress = `${caughtCultists(s).length}/6 unique Cultists caught · ${total} available group clues`;
    if (!canAct(s, "masksDraw") && !engaged(s).length)
      add(
        "masksDraw",
        "Draw a Cultist",
        `Spend ${clues(size * 2)} as a group to reveal another Cultist.`,
      );
    if (masksHunterLocked(s))
      warnings.push(
        "The Masked Hunter prevents you from discovering or spending clues while engaged.",
      );
    if (!canAct(s, "masksLocation", here.code) && !engaged(s).length)
      add(
        "masksLocation",
        MASKS_ACTIONS[here.code],
        "Use this location’s ability for one action.",
      );
    destination = s.enemies
      .filter((e) => MASKS_UNIQUE.includes(e.code))
      .sort(
        (a, b) =>
          campusRoute(s, a.location).length - campusRoute(s, b.location).length,
      )[0]?.location;
  } else if (s.scenarioId === "12133") {
    progress = `${eliteProgress(s)}/6 Elite enemies resolved · ${total} group clues`;
    if (!canAct(s, "uncover"))
      add(
        "uncover",
        "Uncover a suspect",
        `Spend ${clues(size * 2)} as a group. Draw the facedown card here.`,
      );
    else if (total >= size * 2)
      destination = Object.keys(s.underLocations || {}).sort(
        (a, b) => campusRoute(s, a).length - campusRoute(s, b).length,
      )[0];
  } else if (s.scenarioId === "12168") {
    progress = boss
      ? `Elokoss · ${Math.max(0, enemyHealth(s, boss) - boss.damage)} health left${ritualAwake(s) ? "" : ` · ${boss.clues || 0}/5 clues`}`
      : `${total} of ${size * 3} group clues for the cistern`;
    if (total >= size * 3 || boss) destination = "12174";
    if (boss && !canAct(s, "elokossClue", boss.id))
      add(
        `elokossClue-${boss.id}`,
        "Place a clue on Elokoss",
        `Spend ${clues(size)} of your own. The fifth clue stops the ritual.`,
      );
    if (!canAct(s, "containFire"))
      add(
        "containFire",
        "Clear the fire",
        `Spend ${clues(size)} as a group. This is Fast.`,
      );
  } else if (chapter !== scenario) {
    progress = chapterObjective(s);
    if (cost?.at && total >= needed) destination = cost.at;
    if (boss) destination = boss.location;
  } else if (s.act === 2) {
    const there = team.filter((m) => m.location === scenario.quad);
    progress = `${there.length} of ${team.length} at Miskatonic Quad`;
    destination = scenario.quad;
  } else if (s.act === 4) {
    progress = boss
      ? `${card(boss.code).name} · ${Math.max(0, enemyHealth(s, boss) - boss.damage)} health left`
      : `${clues(total)} held by the group`;
    destination = boss?.location;
    if (boss && !canAct(s, "clueDamage", boss.id))
      add(
        `clueDamage-${boss.id}`,
        "Spend clues on the Servant",
        `${clues(size)} for ${size} damage. No action or test needed.`,
      );
  } else if (eligible >= needed) {
    progress = `Ready to advance · spend ${clues(needed)} at round end`;
  } else if (cost.at) {
    const carriers = team.filter((m) => m.clues && m.location !== cost.at);
    progress = `${eligible} of ${needed} clues at ${card(cost.at).name}`;
    if (carriers.length)
      progress +=
        " · " +
        carriers
          .map((m) => `${card(m.code).name} carries ${m.clues}`)
          .join(", ");
    if (total >= needed && p.clues) destination = cost.at;
  } else {
    progress = `${total} of ${needed} group clues · ${needed - total} to go`;
  }

  const attackers = engaged(s).filter(
    (e) =>
      !e.exhausted && !lamProtects(p, e) && !p.flags[`elokossEvaded_${e.id}`],
  );
  const protectedFirst =
    p.actionsTaken === 0 && p.assets.some((a) => a.code === "12115");
  const provokes = attackers.some((e) => e.code !== "12179") && !protectedFirst;
  if (attackers.length) {
    const enemies = attackers.map((e) => card(e.code).name).join(", ");
    warnings.push(
      protectedFirst
        ? `${enemies} engaged. Dr. Armitage protects your first action from attacks of opportunity.`
        : p.actions && provokes
          ? `${enemies} engaged. Investigate, Draw, Resource and paid moves each provoke an attack of opportunity.`
          : `${enemies} engaged. Ready enemies still engaged in the enemy phase will attack.`,
    );
  }
  if (here.fire)
    warnings.push(
      `Fire here deals ${1 + (here.extraFire || 0)} direct damage at the end of this phase.`,
    );

  const enemy =
    attackers[0] ??
    (s.act === 4 && boss?.location === here.code ? boss : undefined);
  if (enemy) {
    const name = card(enemy.code).name;
    if (!canAct(s, "parley", enemy.id))
      add(
        `parley-${enemy.id}`,
        `Parley with ${name}`,
        enemy.code === "12123"
          ? "Test intellect against 2. Success discards the Bystander without adding doom."
          : "Use the enemy’s Parley ability without provoking an attack of opportunity.",
      );
    if (!canAct(s, "evade", enemy.id))
      add(
        `evade-${enemy.id}`,
        `Evade ${name}`,
        `${p.code === "12007" && !p.flags.extraEvade ? "Use your extra evade action. " : ""}Agility ${stats(s, "agility", "evade")} vs ${enemyEvade(s, enemy)}. ${enemy.code === "12179b" ? "On success, Elokoss readies but cannot attack you this round." : "Success exhausts and disengages this enemy."}`,
      );
    if (
      enemy.code !== "12123" &&
      !protectedByFire(s, enemy) &&
      !canAct(s, "fight", enemy.id)
    ) {
      const weapon = p.assets.find(
        (a) => isWeapon(a.code) && !canAct(s, "fight", enemy.id, a.id),
      );
      const risk =
        enemy.engagedWith && enemy.engagedWith !== p.code
          ? "A miss can hit your teammate."
          : !enemy.exhausted &&
              !enemy.blanked &&
              !lamProtects(p, enemy) &&
              card(enemy.code).text?.includes("Retaliate") &&
              !(weapon && WEAPONS[weapon.code].ignoreRetaliate)
            ? "Beware of retaliation on a miss."
            : "Fighting avoids attacks of opportunity.";
      add(
        `fight-${enemy.id}-${weapon?.id || ""}`,
        `Fight ${name}`,
        `${weapon ? card(weapon.code).name : "Bare hands"} · ${enemyHealth(s, enemy) - enemy.damage} health left. ${risk}`,
      );
    }
  }
  if (!provokes && !canAct(s, "unlock", "combat")) {
    const skill =
      stats(s, "combat") >= stats(s, "agility") ? "combat" : "agility";
    add(
      `unlock-${skill}`,
      "Remove Locked Door",
      `Test ${skill} against 4 to allow investigations here.`,
    );
  }
  if (!provokes && !canAct(s, "unlock", "willpower")) {
    const skill =
      stats(s, "willpower") >= stats(s, "intellect")
        ? "willpower"
        : "intellect";
    add(
      `unlock-${skill}`,
      "Remove Arcane Lock",
      `Test ${skill} against 4. The lock costs everyone an extra action to enter or leave.`,
    );
  }
  if (!provokes && !canAct(s, "extinguish"))
    add(
      "extinguish",
      "Extinguish fire",
      "Test agility against 3 to remove one copy of Fire! for everyone here.",
    );

  const lookingForClues =
    chapter !== scenario
      ? !destination || total < needed
      : cost
        ? total < needed
        : s.act === 4 && total < size;
  if (lookingForClues && !provokes && !masksHunterLocked(s)) {
    const site = s.locations.find((l) => l.code === target);
    if (
      site?.revealed &&
      site.clues &&
      !canAct(s, "investigate", target, source)
    ) {
      const tool = p.assets.find((a) => a.id === source);
      add(
        "investigate",
        `Investigate ${card(site.code).name}`,
        `${clues(site.clues)} ${site === here ? "here" : "there"}. ${
          tool
            ? `Use ${card(tool.code).name}.`
            : `Intellect ${stats(s, "intellect", "investigate")} vs shroud ${effectiveShroud(site)}.`
        }`,
      );
    } else if (source && here.clues && !canAct(s, "investigate"))
      add(
        "tool",
        "Switch to basic investigation",
        `${clues(here.clues)} here. Your selected tool needs a different setup.`,
      );
    else if (!destination && !here.clues) {
      const sites = s.locations
        .filter((l) => l.active && (!l.revealed || l.clues))
        .map((l) => ({ ...l, distance: campusRoute(s, l.code).length }))
        .sort(
          (a, b) =>
            Number(b.revealed) - Number(a.revealed) || a.distance - b.distance,
        );
      destination = sites[0]?.code;
    }
  }
  if (destination && (!provokes || quadMoveAvailable(s))) {
    const [next, ...rest] = campusRoute(s, destination);
    if (next && !canAct(s, "move", next)) {
      const to = s.locations.find((l) => l.code === next)!;
      const why = rest.length
        ? `Toward ${card(destination).name}.`
        : chapter === scenario &&
            s.act === 3 &&
            next === cost?.at &&
            total >= needed
          ? `Bring ${clues(p.clues)} to the Library.`
          : !to.revealed
            ? "Explore this location."
            : to.clues
              ? `${clues(to.clues)} there.`
              : "Follow the current objective.";
      const danger = [
        to.fire && "Fire",
        s.enemies.some((e) => e.location === next) && "Enemy",
      ]
        .filter(Boolean)
        .join(" · ");
      add(
        `move-${next}`,
        `Move to ${card(next).name}`,
        `${[quadMoveAvailable(s) ? "Fast move" : "1 action", movementExtras(s, next)].filter(Boolean).join(" · ")}. ${why}${danger && ` ${danger} ahead.`}`,
      );
    }
  }
  // A seat change is available only before starting this turn. A player
  // already at the goal may hand off to someone who can finish the act.
  if (
    chapter === scenario &&
    !hints.length &&
    !provokes &&
    (s.act === 2 || s.act === 3)
  ) {
    const next = team.find(
      (m) =>
        m.code !== p.code &&
        canSwitch(s, m.code) &&
        (s.act === 2
          ? m.location !== scenario.quad
          : total >= needed &&
            eligible < needed &&
            m.clues &&
            m.location !== cost.at),
    );
    if (next)
      add(
        `seat-${next.code}`,
        `Switch to ${card(next.code).name}`,
        s.act === 2
          ? "This investigator still needs to reach the Quad."
          : `Bring their ${clues(next.clues)} to the Library.`,
      );
  }
  if (!provokes) {
    if (!canAct(s, "rest"))
      add(
        "rest",
        "Rest in the Dormitories",
        "Heal 1 damage and 1 horror. You can rest here once per game.",
      );
    const gear = p.hand.find(
      (c) =>
        (isWeapon(c.code) || isTool(c.code)) &&
        (!TOOLS[c.code]?.remote ||
          availableConnections(s).some((code) =>
            s.locations.some(
              (site) => site.code === code && site.revealed && site.clues,
            ),
          )) &&
        !canPlay(s, c.id),
    );
    if (gear)
      add(
        `play-${gear.id}`,
        `Equip ${card(gear.code).name}`,
        isTool(gear.code)
          ? "Adds an investigation option to the tool selector."
          : "Adds an attack option under Threats nearby.",
      );
    if (!hints.length && !canAct(s, "resource"))
      add(
        "resource",
        "Take a resource",
        "Save up to play a card or pay for a skill boost.",
      );
  }
  if (!hints.length)
    add(
      "end",
      "End turn",
      team.some((m) => m !== p && !m.turnEnded)
        ? "Pass to the next ready investigator."
        : "Finish the investigation phase. Fire resolves before enemy attacks.",
    );
  return { progress, warnings, hints: hints.slice(0, 3) };
}
