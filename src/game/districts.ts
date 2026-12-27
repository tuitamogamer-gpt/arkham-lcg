import { hasTrait, usesKind } from "./cards";
import { card, code as C } from "./data";
import type { Choice, GameState, Investigator } from "./types";

/** Activated location abilities in Smoke and Mirrors. Merchant District
 * uses the regular Move control, including in a player window. */
export const DISTRICT_ACTIONS: Readonly<Record<string, string>> = {
  [C(147)]: "St. Mary’s Hospital · heal up to 2 damage",
  [C(148)]: "Magick Shoppe · search for a Spell or Ritual",
  [C(149)]: "Northside · spend 5 resources to discover a clue",
  [C(153)]: "Southside · share 3 draws · 2 actions",
  [C(154)]: "French Hill · discard a card for a charge or secret",
  [C(156)]: "Quiet Campus · play a discarded Tome or Spell for 2 less",
};

export const districtName = (code: string) =>
  card(code).subname || card(code).name;

export const arkhamClues = (s: GameState) =>
  s.locations.filter(
    (l) => l.active && l.revealed && l.clues > 0 && hasTrait(l.code, "Arkham"),
  );

export const frenchHillAssets = (p: Investigator) =>
  p.assets.filter((a) => {
    const uses = usesKind(a.code);
    return uses === "charges" || uses === "secrets";
  });

/** Waterfront charges an extra action for investigating the location,
 * even remotely. Playing Glassing only attaches it; the later reaction
 * is the investigation. */
export const investigationTax = (location: string, event?: string) =>
  (location === C(152) || location === "02050") &&
  (!event ||
    (event !== "60563" &&
      card(event).type_code === "event" &&
      card(event).text?.includes("<b>Investigate")))
    ? 1
    : 0;

/** Choose the whole allocation before resolving any of the draws, so a
 * weakness drawn by one investigator cannot change the division. */
export function southsideChoices(here: Investigator[]): Choice[] {
  const choices: Choice[] = [];
  function divide(amounts: number[], remaining: number) {
    if (amounts.length + 1 < here.length) {
      for (let n = remaining; n >= 0; n--)
        divide([...amounts, n], remaining - n);
      return;
    }
    amounts.push(remaining);
    const effects = here.flatMap((p, i) =>
      amounts[i] ? [{ kind: "draw", actor: p.code, amount: amounts[i] }] : [],
    );
    choices.push({
      id: amounts.join("-"),
      label: effects
        .map((e) => `${card(e.actor).name} · ${e.amount}`)
        .join(" / "),
      effects,
    });
  }
  if (here.length) divide([], 3);
  return choices;
}

export function hospitalChoices(
  targets: { id: string; label: string; damage: number }[],
): Choice[] {
  const choices: Choice[] = [];
  const heal = (target: string, amount: number) => ({
    kind: "healDamage",
    target,
    amount,
  });
  for (const [i, t] of targets.entries()) {
    for (let n = Math.min(2, t.damage); n >= 1; n--)
      choices.push({
        id: `${t.id}:${n}`,
        label: `${t.label} · heal ${n} damage`,
        effects: [heal(t.id, n)],
      });
    for (const other of targets.slice(i + 1))
      choices.push({
        id: `${t.id}:${other.id}`,
        label: `${t.label} and ${other.label} · heal 1 damage each`,
        effects: [heal(t.id, 1), heal(other.id, 1)],
      });
  }
  return choices;
}
