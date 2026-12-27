import { card } from "./data";
import { ROLES } from "./carcosaDecks";
import type { Action, GameState, Investigator } from "./types";
export const CI = {
  mark: "03001",
  minh: "03002",
  sefina: "03003",
  akachi: "03004",
  yorick: "03005",
  lola: "03006",
  home: "03007",
  shock: "03008",
  sophie: "03009",
  ruin: "03009b",
  mind: "03010",
  king: "03011",
  painted: "03012",
  stars: "03013",
  speaker: "03014",
  spirits: "03015",
  bury: "03016",
  ghouls: "03017",
  improv: "03018",
  crisis: "03019",
  zealous: "03040",
  sign: "03041",
  thing: "03042",
};
export function canStore(code: string) {
  return code !== CI.painted && card(code)?.type_code === "event";
}
export function roleLegal(p: Investigator, code?: string) {
  if (!code || p.code !== CI.lola) return true;
  const f = card(code)?.faction_code;
  return !f || f === "mythos" || f === "neutral" || f === p.role;
}
export function setupCarcosaPlayer(p: Investigator) {
  if (p.code === CI.mark) {
    const s = p.deck.findIndex((c) => c.code === CI.sophie);
    if (s !== -1)
      p.assets.push({
        ...p.deck.splice(s, 1)[0],
        exhausted: false,
        uses: 0,
        damage: 0,
        horror: 0,
      });
    updateSophie(p);
  }
  if (p.code === CI.sefina) p.beneath = [];
}
export function updateSophie(p: Investigator) {
  if (p.code !== CI.mark) return;
  const a = p.assets.find((c) => c.code === CI.sophie || c.code === CI.ruin);
  if (a) a.code = p.damage >= 5 ? CI.ruin : CI.sophie;
}
export function openingRole(
  p: Investigator,
  action: Extract<Action, { type: "mulligan" }>,
) {
  if (p.code === CI.lola)
    p.role =
      action.role && ROLES.includes(action.role) ? action.role : "neutral";
  if (p.code !== CI.sefina) return false;
  const ids = [...new Set(action.ids)]
    .filter((id) => p.hand.some((c) => c.id === id))
    .slice(0, 5);
  // Headless actions use the first legal events, then the last cards in
  // display order. UI actions select exactly the five cards not being kept.
  for (const c of [
    ...p.hand.filter((c) => canStore(c.code)),
    ...p.hand.slice().reverse(),
  ])
    if (ids.length < 5 && !ids.includes(c.id)) ids.push(c.id);
  for (const c of p.hand.filter((c) => ids.includes(c.id))) {
    if (canStore(c.code) && (!action.beneath || action.beneath.includes(c.id)))
      p.beneath!.push(c);
    else p.discard.push(c);
  }
  p.hand = p.hand.filter((c) => !ids.includes(c.id));
  return true;
}
export function carcosaEnd(s: GameState, p: Investigator) {
  if (p.threats.includes(CI.spirits) && Number(p.flags.game_spirits || 0) < 4) {
    p.physicalTrauma++;
    s.campaign.notes.push(
      card(p.code).name + " suffered 1 physical trauma from Angered Spirits.",
    );
  }
}
