export type Skill = "willpower" | "intellect" | "combat" | "agility";
export type Difficulty = "easy" | "standard" | "hard" | "expert";
export interface Card {
  code: string;
  name: string;
  subname?: string;
  type_code: string;
  faction_code: string;
  text?: string;
  back_text?: string;
  back_name?: string;
  flavor?: string;
  back_flavor?: string;
  traits?: string;
  position: number;
  quantity: number;
  cost?: number | null;
  xp?: number;
  slot?: string;
  health?: number;
  health_per_investigator?: boolean;
  clues_per_investigator?: boolean;
  sanity?: number;
  skill_willpower?: number;
  skill_intellect?: number;
  skill_combat?: number;
  skill_agility?: number;
  skill_wild?: number;
  enemy_damage?: number;
  enemy_horror?: number;
  enemy_fight?: number;
  enemy_evade?: number;
  shroud?: number;
  clues?: number | null;
  doom?: number;
  stage?: number;
  victory?: number;
  encounter_code?: string;
  subtype_code?: string;
  is_unique?: boolean;
  illustrator?: string;
  errata_date?: string;
  pack_code?: string;
  duplicate_of?: string;
  imagesrc?: string;
  backimagesrc?: string;
  url?: string;
  deck_limit?: number;
  deck_requirements?: string;
  deck_options?: unknown[];
  faction2_code?: string;
  faction3_code?: string;
  double_sided?: boolean;
  hidden?: boolean;
  permanent?: boolean;
  content_restriction?: string;
  miniature?: boolean;
}
export interface Instance {
  id: string;
  code: string;
}
export interface Asset extends Instance {
  exhausted: boolean;
  uses: number;
  damage: number;
  horror: number;
  /** Doom on this card; omitted by saves made before player-card doom support. */
  doom?: number;
  /** Put into play by Mirror Form: shuffled into its owner's deck when the
   * round ends. Leaves with the card. */
  mirrored?: boolean;
  /** A chaos token sealed on the card (Premonition). */
  sealed?: string;
  /**
   * An event that stays in play attached to another card: the id of the asset
   * (Custom Grip, Iron Sights) or enemy (Restrained) it is attached to. It is
   * discarded when that card leaves play.
   */
  attachedTo?: string;
}
export interface Enemy extends Instance {
  location: string;
  damage: number;
  exhausted: boolean;
  engaged: boolean;
  engagedWith?: string;
  skipReady?: boolean;
  owner?: string;
  /** Pay Your Dues: aloof until the end of the round. */
  aloof?: boolean;
}
export interface Location {
  code: string;
  revealed: boolean;
  active: boolean;
  clues: number;
  fire: boolean;
  /** Copies of Fire! attached beyond the first. Act 1 attaches a set-aside
   * copy to Your Friend's Room even when the room is already burning. */
  extraFire?: number;
  reduction: number;
  /** Player events attached to this location (Miguel de la Cruz's Traps and
   * Hidden Shelter). Each stays its owner's card. */
  attached?: Attachment[];
}
export interface Attachment {
  id: string;
  code: string;
  owner: string;
  exhausted: boolean;
}
// Effects are serializable commands so pending windows survive save/reload.
export interface Effect {
  kind: string;
  actor?: string;
  code?: string;
  id?: string;
  target?: string;
  amount?: number;
  damage?: number;
  horror?: number;
  direct?: boolean;
  skill?: Skill;
  difficulty?: number;
  title?: string;
  source?: string;
  data?: Record<string, unknown>;
}
export interface Choice {
  id: string;
  label: string;
  detail?: string;
  effects: Effect[];
}
export interface Decision {
  title: string;
  description: string;
  choices: Choice[];
}
export interface Test {
  kind: string;
  skill: Skill;
  difficulty: number;
  base: number;
  bonus: number;
  title: string;
  target?: string;
  source?: string;
  committed: string[];
  addedSkill?: Skill;
  stage: "commit" | "revealed";
  tokens: string[];
  modifier: number;
  success?: boolean;
  margin?: number;
  extraDamage?: number;
  /** Additional clues discovered if the investigation succeeds. */
  extraClues?: number;
  /** Contingency has been offered for this reveal. */
  contingencyAsked?: boolean;
  commitClosed?: boolean;
  /** Card-specific variant of a test, such as a weapon's follow-up attack. */
  variant?: string;
  /** Winifred Habbamock's draw was used on this test. */
  winifred?: boolean;
  /** Jacqueline Fine and Dark Prophecy: offered, and the tokens kept. */
  jacAsked?: boolean;
  prophecyAsked?: boolean;
  kept?: string[];
  /** Tokens set aside by those effects (out of the bag for this test). */
  drawn?: string[];
  /** Tokens revealed early by Scrying Mirror. */
  early?: boolean;
  /** Ritual Candles already added. */
  candled?: boolean;
  /** Crystal Pendulum guesses: the owner and the number named. */
  pendulum?: { owner: string; n: number }[];
  /** Defiance: the symbol whose effects are ignored. */
  defiance?: string;
  /** Stella Clark's elder sign: she chose to fail automatically. */
  autoFail?: boolean;
  stellaSign?: boolean;
  /** Granny Orne: the test fails by this much less (+1) or more (-1). */
  marginShift?: number;
  /** Prescient: the owner and the named kind of token. */
  prescient?: { owner: string; kind: string }[];
  /** Becky was exhausted for this attack: it ignores aloof and retaliate. */
  ignoreRetaliate?: boolean;
  /** The printed and paid bonus the test started with, for "attempt that
   * skill test again". */
  initial?: number;
  /** Resources spent on "Watch this!" or charges spent on Torrent of Power,
   * by committed card id. */
  wagers?: Record<string, number>;
  /** The chaos token is revealed but its consequences are not yet resolved
   * (Sacrificial Doll may still cancel it). */
  pending?: boolean;
  /** Sacrificial Doll was used on this test. */
  dolled?: boolean;
}
export interface PlayerWindow {
  timing: "phase" | "turn" | "beforeCommit" | "beforeToken";
  title: string;
  actor: string;
  test?: Test;
}
export interface TimingGroup {
  label: string;
  priority: number;
  effects: Effect[];
}
export interface Investigator {
  code: string;
  /** The campaign deck this investigator brought, when it is not the
   * starter deck (experience spent on upgrade cards). */
  deckList?: string[];
  location: string;
  resources: number;
  clues: number;
  damage: number;
  horror: number;
  /** Doom on the investigator card, counted with the agenda's doom. */
  doom?: number;
  hand: Instance[];
  deck: Instance[];
  discard: Instance[];
  assets: Asset[];
  threats: string[];
  actions: number;
  actionsTaken: number;
  turnEnded: boolean;
  turnStarted: boolean;
  mulliganDone: boolean;
  status: "active" | "defeated" | "resigned";
  flags: Record<string, boolean | number>;
  xp: number;
  physicalTrauma: number;
  mentalTrauma: number;
}
export interface LogEntry {
  id: number;
  round: number;
  text: string;
  tone: "neutral" | "good" | "bad" | "story";
}
export interface EventChange {
  label: string;
  before: string;
  after: string;
}
export interface VisibleEvent {
  id: number;
  round: number;
  phase: GameState["phase"];
  actor: string;
  title: string;
  description: string;
  card?: string;
  tone: "neutral" | "good" | "bad" | "story";
  changes: EventChange[];
  continueLabel: string;
  motion?: { kind: string; source?: string; target?: string };
  story?: { kind: "act" | "agenda"; previous: string; current?: string };
  encounter?: {
    stage: "revealed" | "resolving" | "resolved";
    destination: string;
  };
}
export interface GameState {
  dailyDate?: string;
  version: 3;
  id: string;
  seed: number;
  nextId: number;
  difficulty: Difficulty;
  // Missing on older saves, which resume at their existing point in play.
  introduction?: "campaign" | "scenario" | "complete";
  status: "mulligan" | "playing" | "resolution";
  phase: "investigation" | "enemy" | "upkeep" | "mythos" | "roundEnd";
  round: number;
  act: number;
  agenda: number;
  doom: number;
  player: Investigator;
  companions: Investigator[];
  partyOrder: string[];
  leadInvestigator: string;
  turnInvestigator: string;
  locations: Location[];
  enemies: Enemy[];
  encounterDeck: string[];
  encounterDiscard: string[];
  fireSetAside: number;
  flags: Record<string, boolean | number>;
  bag: string[];
  queue: Effect[];
  // Optional for compatibility with saves made before the July-rules audit.
  limbo?: (Instance & {
    owner: string;
    returnToDeck?: boolean;
    /** Committed by an effect (Daredevil); it cannot be taken back. */
    locked?: boolean;
  })[];
  peril?: string;
  testInProgress?: boolean;
  queuedTests?: { actor: string; test: Test }[];
  window?: PlayerWindow;
  resolutionDepth?: number;
  event: VisibleEvent | null;
  eventHistory: VisibleEvent[];
  eventSerial: number;
  decision: Decision | null;
  test: Test | null;
  log: LogEntry[];
  error: string | null;
  victory: string[];
  // Public discoveries persist even when the bounded event history rolls over.
  discoveries?: { cards: string[]; storyBacks: string[] };
  campaign: {
    armitageBearer?: string;
    notes: string[];
    xp: number;
    physicalTrauma: number;
    mentalTrauma: number;
    result: string | null;
  };
}
export type Action =
  | { type: "continueIntroduction"; page: "campaign" | "scenario" }
  | { type: "openWindow" }
  | { type: "passWindow" }
  | { type: "fast"; id: string }
  | { type: "continue"; eventId: number }
  | { type: "switchInvestigator"; code: string }
  | { type: "mulligan"; ids: string[] }
  | { type: "act"; kind: string; target?: string; source?: string }
  | { type: "play"; id: string }
  | { type: "commit"; id: string }
  | { type: "boost"; id: string }
  | { type: "reveal" }
  | { type: "resolve" }
  | { type: "choose"; id: string }
  | { type: "endTurn" }
  | { type: "clearError" };
