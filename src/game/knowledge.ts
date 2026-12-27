import { card, cards, printedCode } from "./data";
import { riseDeck, stories } from "./carcosaShores";
import { isHidden } from "./carcosaEncounters";
import { scenarioFor,actCode } from "./scenario";
import type { Card, GameState } from "./types";

// Player cards are public. Campaign rewards and weaknesses with an encounter
// set belong to the story, even when they have a player-card faction.
export const isPlayerCard = (c: Card) =>
  !c.encounter_code && c.faction_code !== "mythos";

export function campaignKnowledge(s: GameState | null) {
  const fronts = new Set<string>(s?.discoveries?.cards || []);
  const backs = new Set<string>(s?.discoveries?.storyBacks || []);
  if (!s) return { fronts, backs };
  const reveal = (code?: string) => {
    if (!code || !card(code)) return;
    // A location may be mentioned by a public effect before it is explored.
    if (
      card(code).type_code === "location" &&
      !s.locations.some((l) => l.code === code && l.revealed)
    )
      return;
    fronts.add(printedCode(code));
  };
  const scenario = scenarioFor(s);
  reveal(scenario.reference);
  if(s.rise){
    // Both piles begin as agendas. At stage 3 one of them can become the
    // act, changing its place in the tray without revealing the other back.
    for(const side of ["a","c"] as const)for(let i=1;i<=s.rise[side];i++){
      const code=riseDeck(s,side,i);
      reveal(code);
      if(i<s.rise[side])backs.add(code);
    }
  }else for (const [deck,stage] of [[scenario.acts,s.act],[scenario.agendas,s.agenda]] as const)
    deck.slice(0,stage).forEach((code,index)=>{
      if (deck===scenario.acts && ["03043","03159","03240","03316"].includes(s.scenarioId||""))code=actCode(s,index+1);
      reveal(code);
      if (index+1 < stage) backs.add(code);
    });
  s.underAct?.forEach(reveal);
  s.dim?.spent.forEach(code=>reveal(stories[code]));
  s.catacombs?.seen.forEach(c=>fronts.add(printedCode(c)));
  if(s.catacombs&&s.locations.some(l=>l.pit))reveal("03262");
  if (s.campaign.result === "smokeR1") backs.add("12136");
  if (s.campaign.result === "queenR1") backs.add(s.agenda === 3 ? "12171" : "12173");
  s.locations.filter((l) => l.revealed).forEach((l) => reveal(l.code));
  s.enemies.forEach((e) => reveal(e.code));
  [...s.encounterDiscard, ...s.victory].forEach(reveal);
  if (s.locations.some((l) => l.active && l.fire)) reveal("12129");
  if (s.locations.some((l) => l.active && l.arcaneLock)) reveal("12157");
  if (s.locations.some((l) => l.active && l.flashFloods)) reveal("12159");
  if (s.locations.some((l) => l.active && l.passengers)) reveal("02179");
  for (const p of [s.player, ...s.companions]) {
    p.hand.forEach(c=>{if(p===s.player||!isHidden(c.code))reveal(c.code);});
    [...p.assets, ...p.discard].forEach((c) => reveal(c.code));
    p.threats.forEach(reveal);
  }
  s.limbo?.forEach((c) => reveal(c.code));
  for (const e of [...s.eventHistory, ...(s.event ? [s.event] : [])]) {
    reveal(e.card);
    if (e.story) {
      reveal(e.story.previous);
      reveal(e.story.current);
      backs.add(e.story.previous);
    }
  }
  // Never inspect the encounter deck, queued effects, or set-aside cards.
  return { fronts, backs };
}

export function recordDiscoveries(s: GameState) {
  const { fronts, backs } = campaignKnowledge(s);
  s.discoveries = {
    cards: [...fronts].filter((code) => !isPlayerCard(card(code))&&
      (!isHidden(code)||s.encounterDiscard.includes(code)||s.discoveries?.cards.includes(code))).sort(),
    storyBacks: [...backs].sort(),
  };
}

export function availableCards(s: GameState | null) {
  const { fronts } = campaignKnowledge(s);
  return cards.filter((c) => isPlayerCard(c) || fronts.has(c.code));
}

export function canInspectCard(s: GameState | null, code: string) {
  const c = card(code);
  return !!c && (isPlayerCard(c) || campaignKnowledge(s).fronts.has(printedCode(code)));
}

export function canReadReverse(s: GameState | null, code: string) {
  const c = card(code);
  if (!c || !canInspectCard(s, code)) return false;
  if (c.type_code === "act" || c.type_code === "agenda")
    return campaignKnowledge(s).backs.has(code);
  return isPlayerCard(c) || c.type_code === "location" || c.type_code === "scenario";
}
