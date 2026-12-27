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
  clues_fixed?: boolean;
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
  /** Ownership survives Flare and A Chance Encounter changing control. */
  borrowedFrom?: string;
  /** A Chance Encounter discards its Ally at the end of the round. */
  temporaryAlly?: boolean;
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
  chosenSkills?: Skill[];
  /**
   * An event that stays in play attached to another card: the id of the asset
   * (Custom Grip, Iron Sights) or enemy (Restrained) it is attached to. It is
   * discarded when that card leaves play.
   */
  attachedTo?: string;
}
export interface Enemy extends Instance {
  /** Resources on Hunting Horror's Shadow-spawned attachment. */
  shadow?: number;
  location: string;
  damage: number;
  exhausted: boolean;
  engaged: boolean;
  engagedWith?: string;
  skipReady?: boolean;
  owner?: string;
  /** Printed Aloof, or the temporary effect of Pay Your Dues. */
  aloof?: boolean;
  /** Granted by Hiding Spot, for as long as this enemy remains there. */
  hidingSpot?: boolean;
  /** Mind Wipe suppresses printed enemy text until this phase ends. */
  blanked?: boolean;
  /** Altered Beast attachments remain until the enemy leaves play. */
  alteredBeasts?: number;
  /** Towering Beasts attached to this physical Brood. */
  towering?: number;
  /** Cleared when the agenda advances or this enemy leaves play. */
  doom?: number;
  /** Tokens spent on Elokoss while her Faint Embers side is face up. */
  clues?: number;
}
export interface Location {
  pit?: boolean;
  abbeyShroud?: number;
  archiveReduction?: number;
  /** Turn-limited shroud reduction and location-specific Item discount. */
  arcaneInsight?: number;
  rossDiscount?: number;
  /** Encounter attachments and modifier from the Carcosa sets. */
  torments?: number;
  spires?: number;
  ooze?: number;
  /** Horror counters on locations during Curtain Call. */
  horror?: number;
  /** Doom placed on a Tear Through Space or Endless Bridge. */
  doom?: number;
  /** Helpless Passengers in the train car who have yet to be rescued. */
  passengers?: number;
  /** Set-aside cards waiting at locations in Extracurricular Activity. */
  jazz?: boolean;
  concoction?: boolean;
  code: string;
  barriers?: number;
  sordid?: number;
  revealed: boolean;
  active: boolean;
  clues: number;
  fire: boolean;
  /** Copies of Fire! attached beyond the first. Act 1 attaches a set-aside
   * copy to Your Friend's Room even when the room is already burning. */
  extraFire?: number;
  /** Encounter attachments stay out of the discard pile while in play. */
  arcaneLock?: boolean;
  /** Night of the Zealot treacheries, limited to one copy per location. */
  fog?: boolean;
  lockedDoor?: boolean;
  flashFloods?: number;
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
  /** Printed cost of the cards discarded for an elder thing at Miskatonic. */
  activityPenalty?: number;
  kind: string;
  /** Pending move and locations of any other Arcane Barriers to resolve. */
  barrierMove?: { target: string; remaining: string[] };
  /** Random location choice paused for Cold Spring Glen. */
  glenChoice?: Effect;
  unseenTablet?: boolean;
  skill: Skill;
  difficulty: number;
  base: number;
  bonus: number;
  title: string;
  target?: string;
  source?: string;
  committed: string[];
  minhWild?: string[];
  addedSkill?: Skill;
  /** The physical event whose success can return it at the end of the turn. */
  eventId?: string;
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
  /** The Clover Club's optional token changes have been offered. */
  houseHandled?: boolean;
  commitClosed?: boolean;
  dwSign?: boolean;
  rexDraw?: boolean;
  rexRedrawn?: boolean;
  axeBoosts?: number;
  /** Blood Pact can put doom on its own card only once per test. */
  bloodPact?: boolean;
  /** Card-specific variant of a test, such as a weapon's follow-up attack. */
  variant?: string;
  /** Winifred Habbamock's draw was used on this test. */
  winifred?: boolean;
  /** Jacqueline Fine and Dark Prophecy: offered, and the tokens kept. */
  jacAsked?: boolean;
  prophecyAsked?: boolean;
  statueAsked?: boolean;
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
  /** Automatic success still permits commitments, with no token draw. */
  autoSuccess?: boolean;
  stellaSign?: boolean;
  /** Granny Orne: the test fails by this much less (+1) or more (-1). */
  marginShift?: number;
  /** Retests start with the printed difficulty before Quick Learner. */
  originalDifficulty?: number;
  /** Scrape By changes a failure to a success by exactly zero. */
  scrapedBy?: boolean;
  /** Prescient: the owner and the named kind of token. */
  prescient?: { owner: string; kind: string }[];
  /** Becky was exhausted for this attack: it ignores aloof and retaliate. */
  ignoreRetaliate?: boolean;
  extraAmmo?: number;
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
  chords?: number[];
  code: string;
  /** The campaign deck this investigator brought, when it is not the
   * starter deck (experience spent on upgrade cards). */
  deckList?: string[];
  /** Physical cards removed for the rest of this game, by instance. */
  exiled?: Instance[];
  /** Removed for this scenario only, with no change to the campaign deck. */
  removed?: Instance[];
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
  beneath?: Instance[];
  /** Stick to the Plan events set aside before drawing the opening hand. */
  planned?: Instance[];
  role?: string;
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
  /** A completed chapter owns its purchases. The next chapter inherits only
   * unspent experience and research for the investigators who continue. */
  upgrades?: import("./progression").CampaignDecks;
  carry?: Record<string, { xp: number; notes: string[] }>;
  catacombs?: {
    grid: Record<string, [number, number]>;
    deck: string[];
    seen: string[];
    route?: "gate" | "passage";
  };
  /** One in-flight Time Warp checkpoint. A checkpoint never has a parent. */
  rewind?: { before: GameState; actor: string; offered?: boolean };
  oath?: {
    monsters: string[];
    beneath: string[];
    version: 1 | 2;
    plans: string[];
  };
  rise?: {
    mode: "vortex" | "flood";
    a: number;
    c: number;
    tide: number;
    ritual: number;
    guide?: boolean;
    key?: boolean;
  };
  dim?: {
    version: 1 | 2 | 3;
    spent: string[];
    secret?: string;
    paid?: boolean;
    tried?: string[];
    killing?: string;
  };
  echoes?: { passage?: string };
  king?: {
    guests: { code: string; at: string; clues: number }[];
    crowd: number;
    actClues: number;
  };
  /** Suspended resolutions during immediate actions from Quick Thinking. */
  quick?: {
    actor: string;
    turn: string;
    phase: GameState["phase"];
    queue: Effect[];
    depth: number;
    actions: number;
    taken: number;
    started: boolean;
    ended: boolean;
    spent: number;
    used: boolean;
  }[];
  altar?: {
    under: Record<string, string>;
    potential: string[];
    sacrificed: string[];
    kidnapped: number;
    chamberFrom?: string;
    unlocked?: boolean;
  };
  museum?: {
    exhibits: string[];
    broken?: boolean;
    void?: boolean;
    shadow?: number;
    guide?: string;
  };
  /** Light of Aforgomon is discarded when its attached card advances. */
  lights?: { act?: number; agenda?: number };
  unseen?: { setAside: number; total: number };
  /** Absent on original Spreading Flames saves. */
  scenarioId?: string;
  /** Encounter identities here stay concealed until the act is used. */
  underLocations?: Record<string, string>;
  underAct?: string[];
  /** The Midnight Masks uses a separate, face-down unique Cultist deck. */
  cultistDeck?: string[];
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
    /** Distinguish events being played from events committed for icons. */
    played?: boolean;
    returnToDeck?: boolean;
    /** Committed by an effect (Daredevil); it cannot be taken back. */
    locked?: boolean;
    /** Copycat is controlled by the committer. The borrowed skill goes
     * under this investigator's deck when the test finishes. */
    bottomOf?: string;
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
    /** Chapter records and story awards carried through The Dunwich Legacy. */
    dunwich?: Record<string, boolean | number | string | string[]>;
    carcosa?: Record<string, boolean | number | string | string[]>;
    storyCards?: Record<string, string[]>;
    armitageBearer?: string;
    litaBearer?: string;
    houseBurned?: boolean;
    ghoulPriestAlive?: boolean;
    cultistsCaught?: string[];
    cultistsEscaped?: string[];
    pastMidnight?: boolean;
    marked?: string[];
    campusSaved?: boolean;
    pursuerDefeated?: boolean;
    servantDefeated?: boolean;
    stirredUpTrouble?: boolean;
    killed?: string[];
    leads?: string[];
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
  | {
      type: "mulligan";
      ids: string[];
      planned?: string[];
      beneath?: string[];
      role?: string;
    }
  | { type: "act"; kind: string; target?: string; source?: string }
  | { type: "play"; id: string }
  | { type: "commit"; id: string }
  | { type: "boost"; id: string; fromAsset?: boolean }
  | { type: "reveal" }
  | { type: "resolve" }
  | { type: "choose"; id: string }
  | { type: "endTurn" }
  | { type: "clearError" };
