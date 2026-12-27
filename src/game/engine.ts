import {
  PHARAOHS_NOTE,
  TOME_NOTE,
  SOLUTION_NOTE,
  permanent,
  validCampaignDeck,
} from "./progression";
import {
  person,
  peopleEffects,
  peopleActions,
  drawCarcosaWeakness,
  checkPerson,
  PEOPLE_FAST,
  ghoulsLock,
} from "./carcosaPeople";
import {
  gear,
  gearBlock,
  gearPlayBlock,
  GEAR_FAST,
  GEAR_ACTIONS,
  CG,
  gearControls,
  endGearTurn,
  resolveGear,
} from "./carcosaGear";
import {
  CI,
  openingRole,
  setupCarcosaPlayer,
  updateSophie,
  roleLegal,
  carcosaEnd,
} from "./carcosaInvestigators";
import { ROLES } from "./carcosaDecks";
import {
  DW,
  canReady,
  dwEffect,
  dunwichTrauma,
  drawDunwichWeakness,
  dunwichPlayerEffect,
  setupDunwichPlayer,
  dunwichSign,
} from "./dunwichInvestigators";
import { COLLECTOR } from "./collector";
import {
  HOUSE as H,
  EXPRESS as X,
  engines,
  type TrainRules,
} from "./dunwichTrain";
import {
  atExpress,
  expressAfter,
  expressAgenda,
  expressBlocked,
  expressEffect,
  expressEncounter,
  expressEnter,
  expressHandler,
  expressModifier,
  expressReveal,
  finishExpress,
  losePassenger,
  setupExpress,
} from "./essexCounty";
import { trainActions, trainFast, trainKinds } from "./trainActions";
import {
  CARCOSA_SURVIVOR as V,
  survivorKinds,
  survivorPayment,
  survivorBlocked,
  survivorPlay,
  survivorHandler,
  chooseAllyCost,
  offerDevilsLuck,
  updateSpots,
  snareEntered,
  snareReady,
  infightingOffers,
  type CarcosaSurvivorRules,
} from "./carcosaSurvivor";
import { CURTAIN as T, atCurtain } from "./carcosaStage";
import { OATH as O, atOath } from "./oathBoard";
import { PALLID as PM, atPallid, catacombLinks } from "./catacombBoard";
import {
  setupPallid,
  finishPallid,
  pallidHandler,
  pallidEffect,
  pallidBeforeMove,
  pallidAct,
  pallidAgenda,
  pallidEntry,
  pallidReveal,
  pallidEncounter,
  pallidModifier,
  pallidTest,
  pallidEndTurn,
  type CatacombRules,
} from "./pallidMask";
import {
  setupOath,
  finishOath,
  oathAct,
  oathAgenda,
  oathAttackBlocked,
  oathBlocked,
  oathEffect,
  oathEncounter,
  oathEntry,
  oathExit,
  oathHandler,
  oathHorror,
  oathModifier,
  oathPrey,
  oathReveal,
  oathTest,
  forbidsAttack,
  jacketOccupancy,
  jacketPrevents,
  type OathRules,
} from "./unspeakableOath";
import {
  chooseCurtainEnding,
  curtainAct,
  curtainAgenda,
  curtainBeforeMove,
  curtainEffect,
  curtainEmissary,
  curtainEntered,
  curtainExit,
  curtainHandler,
  curtainModifier,
  curtainReveal,
  curtainTest,
  finishCurtain,
  lightingCost,
  restoreStranger,
  setupCurtain,
  strangerLeaves,
  type StageRules,
} from "./curtainCall";
import {
  FIELD as F,
  fieldBlock,
  fieldEffect,
  fieldHandler,
  keenActions,
  keenBoost,
  keenValue,
  lureMovement,
  offerWorse,
  type FieldRules,
} from "./dunwichFieldwork";
import {
  SPACE as S,
  atSpace,
  dimensionPrinting,
  spaceLinks,
} from "./lostBoard";
import {
  finishSpace,
  setupSpace,
  spaceAct,
  spaceAfter,
  spaceAgenda,
  spaceEffect,
  spaceEncounter,
  spaceEntered,
  spaceHandler,
  spaceLastClue,
  spaceModifier,
  spaceTest,
  travelerEntered,
  yogReaction,
  type SpaceRules,
} from "./lostSpace";
import { D, U } from "./dunwichHills";
import { B, DIM, island, isHastur, riseIsAct } from "./carcosaShores";
import {
  CARCOSA_EVASION as CR,
  covert,
  covertDefenses,
  endCovertTurn,
  exhaustToEvade,
  offerCheatDeath,
  resolveCovert,
  stealthBlocks,
} from "./carcosaRogue";
import {
  advanceDim,
  dim,
  dimAction,
  dimActions,
  dimAllyBlocked,
  dimControls,
  dimEncounter,
  dimEnemyPhase,
  dimFailure,
  dimFastBlocked,
  dimLastClue,
  dimPrey,
  dimSweep,
  dimSymbol,
  dimTestEffects,
  finishDim,
  resolveDim,
  setupDim,
} from "./dimCarcosa";
import {
  checkRiseAgenda,
  entrySource,
  finishRise,
  revealChurch,
  resolveRise,
  rise,
  riseAction,
  riseActions,
  riseControls,
  riseDiscoverBlocked,
  riseEncounter,
  riseFailure,
  riseMovementBlocked,
  riseObjectiveCheck,
  riseSymbol,
  riseTestEffects,
  setupRise,
} from "./blackStarsRise";
import {
  CURTAIN_SHARED as CC,
  beastAssignment,
  carcosaTestEffects,
  ccActions,
  ccEffect,
  clearPuppets,
  endCarcosaRound,
  fanaticEntered,
  hiddenHandSize,
  holds,
  isHidden,
  lastingCarcosa,
  leaveTorments,
  poltergeistBlocked,
  resolveCarcosa,
  revealCarcosa,
  sharedCarcosaAction,
  sharedCarcosaControls,
  sharedCarcosaEngagement,
  sharedCarcosaFight,
  sharedCarcosaPrey,
  sweepSpires,
  swiftHunter,
} from "./carcosaEncounters";
import {
  DRM,
  DRM_FAST,
  drmEffect,
  dunwichAbilityBlocked,
  dunwichControls,
  dunwichEvent,
  dunwichPlayBlocked,
  finishQuick,
  jewelEffects,
  resolveDunwichRM,
  triggerBind,
  watchBoundary,
  wolfAvailable,
} from "./dunwichRogueMystic";
import {
  atSentinel,
  cancelSkills,
  finishSentinel,
  resolveSentinel,
  sentinelAct,
  sentinelAction,
  sentinelActions,
  sentinelAgenda,
  sentinelControls,
  sentinelEncounter,
  sentinelObjective,
  sentinelReveal,
  sentinelSymbol,
  setupSentinel,
} from "./whereDoomAwaits";
import {
  atUnseen,
  checkBroods,
  finishUnseen,
  hiddenBrood,
  horrorsUnleashed,
  powderClues,
  rainEnd,
  resolveUnseen,
  revealUnseen,
  setupUnseen,
  unseenAct,
  unseenAction,
  unseenActions,
  unseenAgenda,
  unseenControls,
  unseenFast,
  unseenModifier,
  unseenMovement,
  unseenTablet,
  unseenTestEffects,
  unseenTokenEffects,
  village,
} from "./undimensioned";
import {
  atHouse,
  finishHouse,
  houseAgenda,
  houseAct,
  houseAloof,
  houseClues,
  houseEffect,
  houseEffectHandler,
  houseEncounter,
  houseEnemyPhase,
  houseExit,
  houseHost,
  houseTokens,
  revealHall,
  setupHouse,
} from "./houseAlwaysWins";
import { CAMPUS } from "./activityBoard";
import { MUSEUM } from "./museumBoard";
import { ALTAR } from "./altarBoard";
import { K, POSSESSED } from "./lastKingBoard";
import { ECHO, SOCIETY } from "./echoesBoard";
import { P, atParis, conviction } from "./phantomBoard";
import {
  advanceParisAct,
  advanceParisAgenda,
  againstOrganist,
  chordCost,
  discardAttacker,
  finishParis,
  organist,
  paris,
  parisActions,
  parisBlocked,
  parisControls,
  parisDoom,
  parisEncounter,
  parisFast,
  parisResult,
  parisSymbol,
  parisTokens,
  performParis,
  resolveParis,
  setupParis,
  shrine,
  useChords,
} from "./phantom";
import {
  advanceEchoAct,
  advanceEchoAgenda,
  archive,
  archiveConnections,
  claspTax,
  echoActions,
  echoBlocked,
  echoControls,
  echoInvestigation,
  echoMythos,
  echoSymbol,
  echoTokens,
  echoesEncounter,
  finishEchoes,
  museumCap,
  performEchoes,
  recordBoost,
  resolveEchoes,
  setupEchoes,
  sweepEchoes,
} from "./echoes";
import {
  advanceKingAgenda,
  finishKing,
  kingActions,
  kingBlocked,
  kingEncounter,
  kingEnemyPhase,
  kingReason,
  kingResult,
  kingRoundEnd,
  kingSymbol,
  kingTax,
  kingTokens,
  performKing,
  reception,
  recordVip,
  resolveKing,
  setupKing,
} from "./lastKing";
import {
  DWS,
  beginReality,
  consumeExpose,
  exposeResult,
  exposeTargets,
  offerMaleson,
  playExpose,
  realityDiscoveries,
  resolveDunwichSeeker,
  restorativeTargets,
  solutionBase,
  useRestorative,
} from "./dunwichSeeker";
import {
  CS,
  cs,
  diagramPenalty,
  scholarEffect,
  scholarActivation,
  scholarBlocked,
  scholarTurnEnd,
  rossDiscount,
  rossFunds,
  payRoss,
  memoryCandidates,
  recall,
} from "./carcosaScholar";
import {
  GU,
  guard,
  guardianEffect,
  guardianBlocked,
  aidOptions,
  offerHandle,
  offerRescue,
  offerHunt,
  offerLead,
  chooseLead,
  leadChance,
  attachPlan,
  pendingPlan,
  playablePlan,
  takePlanCard,
} from "./carcosaGuardian";
import {
  advanceAltarAct,
  advanceAltarAgenda,
  altarActions,
  altarBlocked,
  altarControls,
  altarFailure,
  altarFast,
  altarSymbol,
  altarTokens,
  encounterAltar,
  finishAltar,
  performAltar,
  resolveAltar,
  setupAltar,
  sweepAltar,
} from "./altar";
import {
  advanceMuseumAct,
  advanceMuseumAgenda,
  attachShadow,
  encounterMuseum,
  enteredMuseum,
  finishMuseum,
  horrorLeaves,
  museumActions,
  museumBlocked,
  museumControls,
  museumEnemyPhase,
  museumFailure,
  museumInvestigationBlocked,
  museumOfficeCost,
  museumSymbol,
  museumTokenEffects,
  performMuseum,
  resolveMuseum,
  setupMuseum,
  shadowBonus,
  sweepMuseum,
} from "./museum";
import {
  activityActions,
  activityBlocked,
  activityControls,
  activityFast,
  advanceActivityAct,
  advanceActivityAgenda,
  campusDiscardCount,
  campusFailure,
  campusLocked,
  campusPassRate,
  campusPenalty,
  campusSymbol,
  finishActivity,
  performActivity,
  resolveActivity,
  revealCampus,
  setupActivity,
} from "./activity";
import {
  SURVIVOR as W,
  closeTarget,
  discardItems,
  luckyCard,
  offerAquinnah,
  resolveSurvivor,
  startWendy,
  survivorEffect,
  wendyAbility,
  wendySign,
  eucatastropheRedraw,
} from "./originalSurvivor";
import {
  barricaded,
  coverClues,
  firearmTargets,
  originalAbility,
  originalActions,
  originalBlocked,
  originalCard,
  originalFast,
  originalReaction,
  resolveCoverUp,
  tomeAbility,
} from "./originalGuardianSeeker";
import { BAGS, CONNECTIONS, STARTER_DECKS, card, code } from "./data";
import {
  ANY_WINDOW_EVENTS,
  BOOSTS,
  DAMAGE_SKILLS,
  DISCARD_WHEN_EMPTY,
  FIREARM_UPGRADES,
  FINE_SPELLS,
  HAND_SIZE_BONUS,
  REACTION_EVENTS,
  REMOVABLE_THREATS,
  SKILL_DRAW_ON_SUCCESS,
  SKILL_DRAW_BY_MARGIN,
  STATIC_BONUSES,
  TOOLS,
  WEAPONS,
  boostAmount as registryBoost,
  hasTrait,
  isFirearm,
  isWillpowerEvade,
  printedUses,
  threatActionCost,
  usesKind,
} from "./cards";
import { totalDoom } from "./doom";
import {
  DEV,
  WOODS_SKILL,
  advanceDevourerAct,
  advanceDevourerAgenda,
  devourerAwake,
  devourerEffect,
  devourerTestEffects,
  finishDevourer,
  ritualBonus,
  setupDevourer,
} from "./devourer";
import { setupMasks, finishMasks } from "./midnightMasks";
import {
  Z,
  byakheeBonus,
  dreams,
  evadeModifier,
  frozenCost,
  lastingZealotEncounter,
  payFrozen,
  resolveZealot,
  revealZealot,
  sharedEffect,
  sharedTest,
  voices,
  zealotPrey,
  zealotTestEffects,
} from "./zealotEncounters";
import {
  GATHERING,
  STUDY,
  HALLWAY,
  ATTIC,
  CELLAR,
  PARLOR,
  PRIEST,
  LITA,
  setupGathering,
  finishGathering,
  advanceGatheringAgenda,
  advanceGatheringAct,
  gatheringDrawAgain,
  gatheringModifier,
  gatheringSpawn,
  gatheringAction,
  gatheringEffect,
  litaController,
} from "./gathering";
import {
  MASK,
  MASKS_PARLEY,
  MASKS_UNIQUE,
  masksEffect,
  masksHunterLocked,
  masksLocation,
  masksLocationBlocked,
  masksSpawn,
} from "./midnightMasks";
import {
  DISTRICT_ACTIONS,
  arkhamClues,
  districtName,
  frenchHillAssets,
  hospitalChoices,
  investigationTax,
  southsideChoices,
} from "./districts";
export { totalDoom } from "./doom";
import {
  CHAPTERS,
  SUSPECTS,
  TUNNELS,
  agendaDoomLimit,
  linkedOnBoard,
  nextScenario,
  continuingParty,
  ritualAwake,
  scenarioFor,
} from "./scenario";
import {
  visibleSnapshot,
  presentEffect,
  presentAction,
  setTempo,
  type Tempo,
} from "./presentation";
import { recordDiscoveries } from "./knowledge";
import {
  DE,
  allyBlanked,
  alteredHorror,
  avianReduction,
  barrierStart,
  clearDunwichAttachments,
  cursedLuck,
  deEffect,
  dunwichPrey,
  dunwichTestEffects,
  lastingDunwichEncounter,
  lightActive,
  resourceBlocked,
  resolveDunwich,
  revealDunwich,
  sordidEnd,
  veilTrigger,
  wizardAttacks,
} from "./dunwichEncounters";
import {
  RM,
  RM_FAST,
  RM_ACTIONS,
  agnesAvailable,
  canWipe,
  lamProtects,
  offerGamble,
  originalLeo,
  originalLight,
  payOriginalAsset,
  resolveRogueMystic,
  rmEffect,
  rogueMysticBlocked,
  rogueMysticControls,
} from "./originalRogueMystic";
import type {
  Action,
  Asset,
  Choice,
  Decision,
  Difficulty,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Skill,
  Test,
  PlayerWindow,
  TimingGroup,
} from "./types";
const SKILLS: Skill[] = ["willpower", "intellect", "combat", "agility"];
const C = code;
/** Stubborn Detective blanks printed investigator abilities while preserving
 * identity, base stats, ownership, traits and printed deckbuilding options. */
export const printedInvestigator = (s: GameState, p = s.player) =>
  s.enemies.some(
    (en) => !en.blanked && en.code === "01103" && en.location === p.location,
  )
    ? ""
    : p.code;
export const daisyAction = (
  s: GameState,
  kind: string,
  target?: string,
  source?: string,
) =>
  printedInvestigator(s) === "01002" &&
  s.turnInvestigator === s.player.code &&
  !s.player.flags.daisyTome &&
  tomeAbility(s.player, kind, kind === "removeThreat" ? target : source);
import { NATIVE_SCRIPT_CODES } from "./scriptSupport";
const nativeCardCodes = new Set(NATIVE_SCRIPT_CODES);
const eff = (kind: string, extra: Omit<Effect, "kind"> = {}): Effect => ({
  kind,
  ...extra,
});
const option = (
  id: string,
  label: string,
  effects: Effect[],
  detail?: string,
): Choice => ({ id, label, effects, detail });
function random(s: GameState) {
  let x = s.seed;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  s.seed = x >>> 0;
  return s.seed / 4294967296;
}
function shuffle<T>(s: GameState, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function instance(s: GameState, c: string): Instance {
  return { id: `i${s.nextId++}`, code: c };
}
function log(
  s: GameState,
  text: string,
  tone: "neutral" | "good" | "bad" | "story" = "neutral",
) {
  s.log.push({ id: s.nextId++, round: s.round, text, tone });
  if (s.log.length > 250) s.log.shift();
}
function front(s: GameState, ...effects: Effect[]) {
  s.queue.unshift(
    ...effects.map((e) => ({ ...e, actor: e.actor || s.player.code })),
  );
}
function choice(
  s: GameState,
  title: string,
  description: string,
  choices: Choice[],
) {
  // Reaction events are played directly from a timing choice. Their owner
  // can be a different investigator from the one resolving the encounter.
  const playable = choices.filter(
    (c) =>
      !c.effects.some((e) => {
        if (e.kind !== "payEvent") return false;
        const owner = e.actor
          ? party(s).find((p) => p.code === e.actor)
          : s.player;
        return (
          owner?.flags.languor_event ||
          holds(owner, CC.doubt) ||
          voices(owner) ||
          owner?.location === ALTAR.house ||
          (!!owner && dimFastBlocked(owner))
        );
      }),
  );
  if (playable.length < choices.length) {
    if (playable.length <= 1) {
      if (playable.length) front(s, ...playable[0].effects);
      return;
    }
    choices = playable;
  }
  for (const c of choices) {
    const destination = c.effects.find((e) => e.kind === "move")?.target;
    if (!destination) continue;
    const additional = movementExtras(s, destination);
    if (additional)
      c.detail = [c.detail, additional].filter(Boolean).join(" · ");
  }
  s.decision = { title, description, choices };
}
const skip = option("skip", "Continue", []);
export const party = (s: GameState): Investigator[] =>
  [s.player, ...s.companions].sort(
    (a, b) => s.partyOrder.indexOf(a.code) - s.partyOrder.indexOf(b.code),
  );
const survivors = (s: GameState) => {
  const ps = party(s).filter((p) => p.status === "active");
  const lead = ps.findIndex((p) => p.code === s.leadInvestigator);
  return lead > 0 ? [...ps.slice(lead), ...ps.slice(0, lead)] : ps;
};
export const partySize = (s: GameState) => s.partyOrder.length;
/** The Black Fan: "While you have 10+ resources, you get +1 health and +1
 * sanity." */
const fan = (p: Investigator, resources: number) =>
  p.resources >= resources && p.assets.some((a) => a.code === "60379");
export const health = (s: GameState, p = s.player) =>
  (card(p.code).health || 7) +
  (fan(p, 10) ? 1 : 0) -
  Number(p.threats.includes(C(98)));
export const sanity = (s: GameState, p = s.player) =>
  -2 * Number(p.assets.some((a) => a.code === DIM.pallid)) +
  (card(p.code).sanity || 7) +
  (fan(p, 10) ? 1 : 0) -
  Number(p.threats.includes(C(98))) -
  dreams(p) -
  Number(p.assets.some((a) => a.code === ECHO.cloak)) -
  2 * Number(p.assets.some((a) => a.code === "03269"));
export const enemyFight = (s: GameState, en: Enemy) =>
  Math.max(
    0,
    (s.dim && isHastur(en.code) ? s.agenda - 1 : 0) +
      recordBoost(s, en) -
      diagramPenalty(s, en) -
      shrine(s, en) -
      (en.code === P.stealth && en.exhausted && !en.blanked ? 3 : 0) +
      (en.code === POSSESSED[0] && en.exhausted && !en.blanked ? 3 : 0) +
      sharedCarcosaFight(s, en, effectiveShroud) +
      byakheeBonus(s, en, sanity) +
      ritualBonus(s) +
      shadowBonus(en) +
      Number(
        !!s.rise &&
          s.rise.c >= 2 &&
          !riseIsAct(s, "c") &&
          hasTrait(en.code, "Monster"),
      ) +
      (en.towering || 0) +
      horrorsUnleashed(s, en),
  );
export const enemyEvade = (s: GameState, en: Enemy) =>
  Math.max(
    0,
    shrine(s, en) -
      diagramPenalty(s, en) +
      recordBoost(s, en) +
      (card(en.code).enemy_evade || 0) +
      byakheeBonus(s, en, sanity) +
      ritualBonus(s) +
      shadowBonus(en) +
      Number(
        en.location === ALTAR.ruins &&
          s.locations.some((l) => l.code === ALTAR.ruins && l.revealed),
      ) +
      horrorsUnleashed(s, en) -
      Number(
        [U.trees, U.glen].includes(en.location) &&
          s.locations.some((l) => l.code === en.location && l.revealed),
      ),
  );
const elokoss = (code: string) => code === C(179) || code === C(179) + "b";
export const massive = (enemy: string | Enemy) =>
  typeof enemy === "string"
    ? !!card(enemy)?.text?.includes("Massive.")
    : !enemy.blanked &&
      (shadowBonus(enemy) >= 3 ||
        !!card(enemy.code)?.text?.includes("Massive."));
// Spawn instructions may precede a printed keyword on its own line.
export const printedAloof = (code: string) =>
  /^Aloof\./m.test(card(code)?.text || "");
export const enemyHealth = (s: GameState, e: Enemy) =>
  (e.code === PM.mask && e.location === PM.tomb ? partySize(s) : 0) +
  (card(e.code).health || 1) *
    (card(e.code).health_per_investigator ? partySize(s) : 1) +
  (e.code === CAMPUS.experiment ? 3 * partySize(s) : 0) +
  (hiddenBrood(e) ? partySize(s) : 0) +
  (e.towering || 0) +
  shadowBonus(e) +
  (elokoss(e.code) ? 5 * partySize(s) : 0) +
  (e.code === DEV.boss ? 4 * partySize(s) : 0) +
  (e.code === S.yog && !e.blanked ? 6 * partySize(s) : 0) +
  (e.code === MASK.hunter ? 2 * partySize(s) : 0);
function focus(s: GameState, c: string) {
  if (s.player.code === c) return;
  const index = s.companions.findIndex((p) => p.code === c);
  if (index < 0) return;
  [s.player, s.companions[index]] = [s.companions[index], s.player];
}
function enqueue(s: GameState, ...effects: Effect[]) {
  s.queue.push(
    ...effects.map((e) => ({ ...e, actor: e.actor || s.player.code })),
  );
}
const ownTurn = (s: GameState) =>
  s.phase === "investigation" &&
  s.turnInvestigator === s.player.code &&
  s.player.turnStarted &&
  !s.player.turnEnded;
type FastOption = { id: string; actor: string; label: string; action: Action };
export function fastOptions(s: GameState): FastOption[] {
  if (!s.window || s.status !== "playing") return [];
  const options: FastOption[] = [];
  const performer = party(s).find((p) => p.code === s.window!.actor);
  for (const p of survivors(s)) {
    if (!mayParticipate(s, p.code)) continue;
    const view = {
      ...s,
      player: p,
      companions: party(s).filter((x) => x.code !== p.code),
      event: null,
    };
    const add = (id: string, label: string, action: Action) =>
      options.push({ id: `${p.code}:${id}`, actor: p.code, label, action });
    for (const { kind, target, label } of [
      ...unseenControls(view),
      ...sentinelControls(view),
      ...riseControls(view),
      ...dimControls(view),
    ])
      if (
        (unseenFast.includes(kind) ||
          kind === "sentinelGate" ||
          kind === "risePush" ||
          kind === "dimFlip") &&
        !canAct(view, kind, target)
      )
        add(`${kind}:${target || ""}`, label, { type: "act", kind, target });
    for (const { kind, target, label, fast } of trainActions(view))
      if (fast && !canAct(view, kind, target))
        add(`${kind}:${target || ""}`, label, { type: "act", kind, target });
    for (const { kind, label, target } of [
      ...rogueMysticControls(view),
      ...dunwichControls(view),
    ])
      if (
        (RM_FAST.includes(kind) || DRM_FAST.includes(kind)) &&
        !canAct(view, kind, target)
      )
        add(`${kind}:${target || ""}`, label, { type: "act", kind, target });
    for (const c of playableCards(p))
      if (!canPlay(view, c.id))
        add(
          c.id,
          chuckFor(view, c.code)
            ? `Chuck Fergus · play ${card(c.code).name} Fast`
            : `Play ${card(c.code).name} · ${playCost(c.code, view)} resource${playCost(c.code, view) === 1 ? "" : "s"}`,
          { type: "play", id: c.id },
        );
    for (const a of location(view)?.attached || [])
      if (a.code === CS.shortcut && !canAct(view, "shortcutMove", a.id))
        add("shortcutMove" + a.id, "Shortcut · move to a connecting location", {
          type: "act",
          kind: "shortcutMove",
          target: a.id,
        });
    for (const { kind, target, label } of gearControls(view))
      if (GEAR_FAST.includes(kind) && !canAct(view, kind, target))
        add(kind + target, label, { type: "act", kind, target });
    for (const { kind, target, label } of peopleActions(view))
      if (PEOPLE_FAST.includes(kind) && !canAct(view, kind, target))
        add(kind + target, label, { type: "act", kind, target });
    for (const a of p.assets.filter((a) =>
      ["02116", "02117"].includes(a.code),
    )) {
      if (!canAct(view, "relief", a.id))
        add("relief" + a.id, card(a.code).name, {
          type: "act",
          kind: "relief",
          target: a.id,
        });
    }
    if (p.code === DW.pete)
      for (const a of p.assets)
        if (!canAct(view, "readyPete", a.id))
          add("readyPete" + a.id, `Discard to ready ${card(a.code).name}`, {
            type: "act",
            kind: "readyPete",
            target: a.id,
          });
    if (
      s.scenarioId === DEV.scenario &&
      ownTurn(view) &&
      !canAct(view, "followTrail")
    )
      add(
        "followTrail",
        `Find the Ritual Site · spend ${3 * partySize(s)} group clues`,
        { type: "act", kind: "followTrail" },
      );
    for (const { kind, label, target, fast } of parisControls(view))
      if (fast && !canAct(view, kind, target))
        add(kind + (target || ""), label, { type: "act", kind, target });
    for (const { kind, label, fast } of [
      ...activityControls(view),
      ...museumControls(view),
      ...altarControls(view),
      ...echoControls(view),
    ])
      if (fast && !canAct(view, kind)) add(kind, label, { type: "act", kind });
    if (
      s.scenarioId === GATHERING.code &&
      ownTurn(view) &&
      !canAct(view, "leaveStudy")
    )
      add(
        "leaveStudy",
        `Leave the Study · spend ${2 * partySize(s)} group clues`,
        { type: "act", kind: "leaveStudy" },
      );
    if (!canAct(view, "containFire"))
      add(
        "containFire",
        `Stop the Rite · spend ${partySize(s)} group clues to discard Fire!`,
        { type: "act", kind: "containFire" },
      );
    for (const en of s.enemies)
      for (const kind of ["wrench", "clueDamage", "elokossClue", "strayCat"])
        if (!canAct(view, kind, en.id))
          add(
            `${kind}:${en.id}`,
            kind === "strayCat"
              ? `Discard Stray Cat · evade ${card(en.code).name}`
              : kind === "elokossClue"
                ? `Elokoss · spend ${partySize(s)} clues to place 1 clue (${en.clues || 0}/5)`
                : `${kind === "wrench" ? "Daniela’s Wrench" : "Blaze of Glory"} · ${card(en.code).name}`,
            { type: "act", kind, target: en.id },
          );
    for (const target of availableConnections(view))
      for (const kind of ["olivier", "move"])
        if (!canAct(view, kind, target))
          add(
            `${kind}:${target}`,
            `${kind === "olivier" ? "Olivier Bishop" : card(p.location).name} · move to ${card(target).name}`,
            { type: "act", kind, target },
          );
    if (!canAct(view, "jumpsuit"))
      add("jumpsuit", "Jumpsuit · recover a Tool or Weapon", {
        type: "act",
        kind: "jumpsuit",
      });
    for (const type of ["damage", "horror"])
      if (!canAct(view, "charm", type))
        add(`charm:${type}`, `Lucky Charm · move 1 ${type} · 1 charge`, {
          type: "act",
          kind: "charm",
          target: type,
        });
    const t = s.window.test;
    for (const a of p.assets) {
      const original = originalAbility(a);
      if (original?.fast && !canAct(view, original.kind, a.id))
        add(`${original.kind}:${a.id}`, original.label, {
          type: "act",
          kind: original.kind,
          target: a.id,
        });
      if (["01040", "60270"].includes(a.code) && !canAct(view, "magnify", a.id))
        add(`magnify:${a.id}`, "Magnifying Glass · return it to your hand", {
          type: "act",
          kind: "magnify",
          target: a.id,
        });
      if (
        a.code === "60233" &&
        t &&
        s.window.actor === p.code &&
        !necronomicon(p) &&
        tomeSecrets(view, a) > 0
      )
        add(
          `petrusBoost:${a.id}`,
          "The Necronomicon · +2 skill value · 1 secret",
          { type: "act", kind: "petrusBoost", target: a.id },
        );
      for (const { kind, label } of seekerAbilities(view, a))
        if (SEEKER_FAST.includes(kind) && !canAct(view, kind, a.id))
          add(`${kind}:${a.id}`, label, { type: "act", kind, target: a.id });
    }
    for (const a of p.assets)
      if (!canAct(view, "occultRecords", a.id))
        add(`occult:${a.id}`, "Occult Records · heal 2 horror · 1 secret", {
          type: "act",
          kind: "occultRecords",
          target: a.id,
        });
    for (const a of p.assets)
      for (const [kind, label] of [
        [
          "grandmere",
          "Grand-Mère’s Charm · 1 direct damage, replenish 1 charge",
        ],
        ["initiate", "Arcane Initiate · search the top 3 cards for a Spell"],
        ["bowl", "Offering Bowl · take 1 damage, gain 2 resources"],
        ["loner", "Loner · move to an empty connecting location"],
        ["magnify", "Magnifying Glass · return it to your hand"],
        ["wellReady", "Well Connected · ready it · 2 resources"],
        ["rations", "Extra Rations · heal 1 damage · 1 supply"],
        ["canteen", "Canteen · heal 2 horror · 1 supply"],
        ["relentless", "Relentless · discard it for its damage in resources"],
        ["lonnie", "Lonnie Ritter · heal 1 damage from an Item · 1 resource"],
        ["raven", "Mysterious Raven · 1 horror, discover 1 clue"],
      ])
        if (!canAct(view, kind, a.id))
          add(`${kind}:${a.id}`, label, { type: "act", kind, target: a.id });
    for (const a of p.assets)
      if (!canAct(view, "customGrip", a.id))
        add(
          `grip:${a.id}`,
          `Custom Grip · return ${card(p.assets.find((x) => x.id === a.attachedTo)?.code || a.code).name} to your hand`,
          { type: "act", kind: "customGrip", target: a.id },
        );
    // Center Stage: "During a skill test, spend 1 renown and exhaust Center
    // Stage: You get +1 skill value for each action you have spent this round."
    if (t && s.window.actor === p.code)
      for (const a of p.assets)
        if (
          a.code === "60357" &&
          !a.exhausted &&
          a.uses > 0 &&
          Number(p.flags.spent || 0) > 0
        )
          add(
            `stage:${a.id}`,
            `Center Stage · +${Number(p.flags.spent)} skill value · 1 renown`,
            { type: "act", kind: "centerStage", target: a.id },
          );
    // Well Connected: "Exhaust Well Connected: You get +1 skill value for
    // this skill test for every 4 resources you have."
    if (t && s.window.actor === p.code)
      for (const a of p.assets)
        if (a.code === "60381" && !a.exhausted && p.resources >= 4)
          add(
            `well:${a.id}`,
            `Well Connected · +${Math.floor(p.resources / 4)} skill value`,
            { type: "act", kind: "wellConnected", target: a.id },
          );
    // Police Dog: "During an attack or investigation at your location,
    // exhaust Police Dog: The performing investigator gets +1 skill value."
    if (t && ["fight", "investigate"].includes(t.kind))
      for (const a of p.assets)
        if (
          ["60156", "60170"].includes(a.code) &&
          !allyBlanked(p, a.code) &&
          !a.exhausted &&
          performer?.location === p.location
        )
          add(
            `dog:${a.id}`,
            `${card(a.code).name} · +${a.code === "60170" ? 2 : 1} skill value for ${card(s.window.actor).name}`,
            { type: "act", kind: "policeDog", target: a.id },
          );
    if (
      t &&
      s.window.actor === p.code &&
      printedInvestigator(s, p) === C(13) &&
      !p.flags.isabelle &&
      !p.flags.languor_skill
    )
      for (const c of p.discard)
        if (
          card(c.code).type_code === "skill" &&
          (card(c.code)[`skill_${t.skill}`] || 0) +
            (card(c.code).skill_wild || 0) >
            0 &&
          !(
            card(c.code).text?.includes("Max 1 committed") &&
            t.committed.some(
              (id) =>
                card(committedCard(s, id)?.code || "")?.name ===
                card(c.code).name,
            )
          )
        )
          add(
            `isabelle:${c.id}`,
            `Isabelle · commit ${card(c.code).name} from the discard pile · 1 horror`,
            { type: "act", kind: "isabelle", target: c.id },
          );
    // Scrying Mirror and Crystal Pendulum: "After a skill test at your
    // location begins".
    if (
      t &&
      s.window.timing === "beforeCommit" &&
      p.location === performer?.location
    )
      for (const a of p.assets) {
        if (
          a.code === "60406" &&
          !a.exhausted &&
          a.uses > 0 &&
          !t.early &&
          !t.autoSuccess &&
          !performer.flags.willToSurvive &&
          !performer.flags.surviveTurn
        )
          add(
            `mirror:${a.id}`,
            "Scrying Mirror · reveal the token before committing · 1 secret",
            {
              type: "act",
              kind: "scryingMirror",
              target: a.id,
            },
          );
        if (a.code === "60411" && !a.exhausted)
          add(`pendulum:${a.id}`, "Crystal Pendulum · name a number", {
            type: "act",
            kind: "pendulum",
            target: a.id,
          });
      }
    // Winifred Habbamock: "If 2 different non-weakness cards you control are
    // committed to this skill test: Draw 1 card. (Limit once per test.)"
    if (
      t &&
      printedInvestigator(s, p) === "60301" &&
      !t.winifred &&
      new Set(
        t.committed
          .filter((id) => commitOwner(s, id)?.code === p.code)
          .map((id) => committedCard(s, id)?.code)
          .filter((c) => c && !card(c).subtype_code),
      ).size >= 2
    )
      add("winifred", "Winifred Habbamock · draw 1 card", {
        type: "act",
        kind: "winifred",
      });
    if (t && s.window.actor === p.code)
      for (const a of p.assets) {
        for (const fromAsset of [true, false]) {
          const bonus = boostAmount(view, a, t, fromAsset);
          if (!bonus) continue;
          const payment =
            a.code === DRM.pact
              ? "place 1 doom"
              : fromAsset
                ? "1 resource from this card"
                : `${boostCost(a.code)} resource${boostCost(a.code) === 1 ? "" : "s"} from your pool`;
          add(
            `boost:${a.id}${fromAsset ? ":asset" : ""}`,
            `${card(a.code).name} · +${bonus} ${t.skill} · ${payment}`,
            { type: "boost", id: a.id, fromAsset },
          );
        }
      }
  }
  return options;
}
/** Blood Pact places doom. Keen Eye and Streetwise cost two resources. */
const boostCost = (code: string) =>
  code === "02191" ? 0 : [F.eye, "02189", "60311"].includes(code) ? 2 : 1;
function boostAmount(
  s: GameState,
  a: Asset,
  t: Test,
  fromAsset = false,
): number {
  if (
    !roleLegal(s.player, a.code) ||
    necronomicon(s.player) ||
    holds(s.player, CC.anxiety)
  )
    return 0;
  if (fromAsset) {
    if (usesKind(a.code) !== "resources" || a.uses < boostCost(a.code))
      return 0;
  } else if (s.player.resources < boostCost(a.code)) return 0;
  if (a.code === "02032")
    return t.kind === "fight" && a.id === t.source && (t.axeBoosts || 0) < 3
      ? 2
      : 0;
  if (a.code === "02191")
    return !t.bloodPact &&
      ["willpower", "combat"].some((k) => k === t.skill || k === t.addedSkill)
      ? 3
      : 0;
  // Streetwise: "Spend 2 resources: You get +2 [intellect] (or [agility])
  // for this skill test."
  if (a.code === "60311" || a.code === "02189")
    return ["intellect", "agility"].includes(t.skill) ||
      ["intellect", "agility"].includes(t.addedSkill || "")
      ? a.code === "02189"
        ? 3
        : 2
      : 0;
  // Levelheaded: "+1 [willpower] or [agility] (+2 instead if this test is on
  // a scenario card)."
  if (a.code === "60579")
    return ["willpower", "agility"].includes(t.skill)
      ? scenarioTest(s, t)
        ? 2
        : 1
      : 0;
  // Higher Education: with 5 or more cards in hand, 1 resource for +1
  // willpower or +1 intellect.
  if (a.code === DWS.education) {
    if (s.player.hand.length < 5) return 0;
    if (
      [t.skill, t.addedSkill].some(
        (skill) => skill === "willpower" || skill === "intellect",
      )
    )
      return 2;
    return t.skill === "combat" || t.skill === "agility"
      ? 2 * Number(s.player.flags.mindOverMatter || 0)
      : 0;
  }
  if (a.code === "60211") {
    if (s.player.hand.length < 5) return 0;
    if (t.skill === "willpower" || t.skill === "intellect") return 1;
    return Number(s.player.flags.mindOverMatter || 0);
  }
  // The boosted card is the asset (or event) that started the test, if any.
  const sourceCode =
    asset(s, t.source)?.code ||
    (t.source && card(t.source) ? t.source : undefined);
  if (a.code === "03113" && (!sourceCode || !hasTrait(sourceCode, "Spell")))
    return 0;
  return registryBoost(a, t, sourceCode);
}
/** The same payable benefit for the commitment panel and its action. */
export function skillBoost(s: GameState, a: Asset, fromAsset = false) {
  const held = asset(s, a.id);
  if (
    s.test?.stage !== "commit" ||
    !mayParticipate(s, s.player.code) ||
    !held ||
    held.code !== a.code
  )
    return;
  const bonus = boostAmount(s, held, s.test, fromAsset);
  if (bonus) return { cost: boostCost(a.code), bonus };
}
function payBoost(s: GameState, a: Asset, fromAsset = false) {
  const active = s.test || s.window?.test;
  if (a.code === "02191" && active) {
    active.bloodPact = true;
    placeDoom(s, a);
    return;
  }
  if (a.code === "02032" && active)
    active.axeBoosts = (active.axeBoosts || 0) + 1;
  const cost = boostCost(a.code);
  if (fromAsset) {
    a.uses -= cost;
    // Syndicate Obligations triggers on spending resources from either source.
    if (s.player.threats.includes(C(103)))
      front(s, eff("damage", { damage: 1, source: C(103) }));
  } else spend(s, cost);
}
function openWindow(s: GameState, window: PlayerWindow) {
  focus(s, window.actor);
  s.window = window;
  if (
    (window.test &&
      party(s).find((p) => p.code === window.actor)?.status !== "active") ||
    !fastOptions(s).length
  )
    closeWindow(s);
}
function closeWindow(s: GameState) {
  const w = s.window;
  if (!w) return;
  delete s.window;
  focus(s, w.actor);
  if (w.test) {
    if (s.player.status !== "active") {
      front(
        s,
        eff("endTest", { actor: "scenario", data: { ids: w.test.committed } }),
      );
      return;
    }
    s.test = w.test;
    s.test.base = stats(
      s,
      s.test.skill,
      s.test.kind,
      investigatingAt(s, s.test.source, s.test.target),
      s.test.source,
    );
    if (w.timing === "beforeToken") reveal(s);
  }
}
function ordered(
  s: GameState,
  title: string,
  groups: TimingGroup[],
  actor = s.player.code,
) {
  front(
    s,
    eff("orderEffects", {
      actor: "scenario",
      title,
      target: actor,
      data: {
        groups: groups.map((g) => ({
          ...g,
          effects: g.effects.map((e) => ({
            ...e,
            actor: e.actor || s.player.code,
          })),
        })),
      },
    }),
  );
}
const group = (
  label: string,
  effects: Effect[],
  priority = 2,
): TimingGroup => ({ label, effects, priority });
function timingEligible(s: GameState, g: TimingGroup) {
  const e = g.effects[0];
  if (!e) return false;
  const p = party(s).find((p) => p.code === e.actor) || s.player;
  if (
    REACTIONS.has(e.kind) &&
    (p.status !== "active" || !mayParticipate(s, p.code))
  )
    return false;
  const a = p.assets.find((a) => a.id === e.id);
  const at = s.locations.find((l) => l.code === p.location)!;
  if (a && allyBlanked(p, a.code)) return false;
  if (ASSET_REACTIONS.has(e.kind) && necronomicon(p)) return false;
  switch (e.kind) {
    case "activityAlly":
      return (
        !!a &&
        !a.exhausted &&
        !allyBlanked(p, a.code) &&
        (e.source !== "armitage" ||
          p.hand.some((c) => (e.data!.ids as string[]).includes(c.id)))
      );
    case "originalReaction":
      if (e.code === "01001")
        return (
          printedInvestigator(s, p) === "01001" &&
          !p.flags.roland &&
          at.clues > 0 &&
          !masksHunterLocked(s, p)
        );
      if (!a || a.code !== e.code || necronomicon(p)) return false;
      return e.code === "01033" || !!activeEnemy(s, e.target);
    case "suspectReaction":
      return !!activeEnemy(s, e.target);
    case "dexter":
      return printedInvestigator(s, p) === C(10) && !p.flags.dexter;
    case "jim":
    case "cloak":
      return !!a && !a.exhausted;
    case "twin45": {
      return (
        !!a &&
        !a.exhausted &&
        a.uses > 0 &&
        s.enemies.some((en) => en.location === p.location)
      );
    }
    case "lessonLearned":
      return at.clues > 0 && insightPlays(s, p, C(22)).length > 0;
    case "daniela":
      return (
        printedInvestigator(s, p) === C(1) &&
        !p.flags.daniela &&
        !!activeEnemy(s, e.id) &&
        !immune(activeEnemy(s, e.id)!.code)
      );
    case "joe":
      return printedInvestigator(s, p) === C(4) && !p.flags.joe;
    case "dorothy":
    case "assetReward":
    case "covert":
    case "logan":
      return !!a && !a.exhausted;
    case "bandage":
      return (
        !!a &&
        a.uses > 0 &&
        !!(
          party(s).find(
            (p) =>
              p.code === e.target &&
              p.status === "active" &&
              p.damage > 0 &&
              canHealDamage(p),
          ) ||
          party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === e.target && a.damage > 0)
        )
      );
    case "bodyguard":
      return s.enemies.some(
        (en) => en.location === p.location && !immune(en.code),
      );
    case "lookFound":
      return foundCards(s, p, e.amount || 0).length > 0;
    case "gatherIntel":
      return insightPlays(s, p, C(36)).length > 0;
    case "lurkerDoom": {
      const en = activeEnemy(s, e.id);
      return !!en && !en.exhausted && !en.doom;
    }
    case "magicianDoom": {
      const en = activeEnemy(s, e.id);
      return !!en && magicianTargets(s, en).length > 0;
    }
    case "hunt": {
      const en = activeEnemy(s, e.id);
      return !!en && !en.blanked && !en.exhausted && !en.engaged;
    }
    case "serviceRevolver":
      // "This attack targets that enemy", wherever it is now (Grimoire FAQ).
      return (
        !!a &&
        a.uses > 0 &&
        !!activeEnemy(s, e.target) &&
        !immune(activeEnemy(s, e.target)!.code)
      );
    case "restrained": {
      const en = activeEnemy(s, e.id);
      return (
        canPayWindow(s, p, "60165", 1) &&
        p.resources >= 1 &&
        !!en &&
        !card(en.code).traits?.includes("Elite") &&
        !immune(en.code)
      );
    }
    case "bounty":
      return p.hand.some((c) => c.code === "60161");
    case "rookieCop":
      return at.clues > 0;
    case "carolyn":
      return (
        printedInvestigator(s, p) === "60251" &&
        !p.flags.carolyn &&
        at.clues > 0
      );
    case "privatePractice":
    case "psychBoost":
      return !!a && !a.exhausted;
    case "andre":
      return printedInvestigator(s, p) === "60351" && !p.flags.andre;
    case "marie":
      return (
        printedInvestigator(s, p) === "60451" && !p.flags[`marie_${s.phase}`]
      );
    case "trapOffer": {
      const trap = attachmentAt(s, e.id);
      return (
        !!trap &&
        !trap.a.exhausted &&
        !!activeEnemy(s, e.target) &&
        (trap.a.code !== "60563" ||
          (!trap.l.lockedDoor &&
            trap.l.code !== X.parlor &&
            !museumInvestigationBlocked(s, trap.l, p) &&
            p.actions >= investigationTax(trap.l.code)))
      );
    }
    case "autopsy":
      return (
        !!a &&
        !a.exhausted &&
        !at.lockedDoor &&
        at.code !== X.parlor &&
        !museumInvestigationBlocked(s, at, p) &&
        p.actions >= investigationTax(p.location)
      );
    case "hound": {
      const en = activeEnemy(s, e.target);
      return !!a && !a.exhausted && !!en && en.location !== p.location;
    }
    case "defeatReward":
      return (
        !!a &&
        !a.exhausted &&
        (!["60107", "60128"].includes(a.code) ||
          greteLocations(s, p, a.code).length > 0)
      );
    case "discoverEvent":
      return at.clues > 0 && insightPlays(s, p, e.code!).length > 0;
    case "retest":
    case "rabbit":
    case "safeguard":
    case "relentless":
      return !!a && !a.exhausted;
    case "glory":
      return p.hand.some((c) => c.code === "60115") && p.resources >= 1;
    case "harvey":
      return printedInvestigator(s, p) === "60201" && !p.flags.harvey;
    case "cigarette":
      return !!a && !a.exhausted && (a.code !== "60326" || !!p.deck.length);
    case "sherman":
      return !!a && !a.exhausted;
    case "stella":
      return (
        printedInvestigator(s, p) === "60501" && !p.flags.stella && !p.turnEnded
      );
    case "grimm":
      return (
        !!a &&
        !a.exhausted &&
        a.uses > 0 &&
        !!survivors(s).find((x) => x.code === e.target && x.horror > 0)
      );
    case "survivor":
      if (e.source === "scavenging")
        return !!a && !a.exhausted && discardItems(p).length > 0;
      if (e.source === "close")
        return !!activeEnemy(s, e.id) && canPayWindow(s, p, W.close, 2);
      return true;
    case "grit":
      return (
        playableEvents(p).some((c) => c.code === "60515") && p.resources >= 1
      );
    case "dumbLuck":
      return (
        playableEvents(p).some(
          (c) =>
            c.code === "60525" || (c.code === "60514" && (e.amount || 0) <= 2),
        ) &&
        p.resources >= 2 &&
        !!activeEnemy(s, e.id)
      );
    case "oops":
      return (
        playableEvents(p).some(
          (c) =>
            [F.oops, "60518"].includes(c.code) && canPayWindow(s, p, c.code, 2),
        ) &&
        s.enemies.some(
          (en) =>
            en.id !== e.id && en.location === p.location && !immune(en.code),
        )
      );
    case "vault":
    case "whitton":
      return !!a && !a.exhausted;
    case "disc":
      return !!a && !!activeEnemy(s, e.target);
    case "counterpunch": {
      const en = activeEnemy(s, e.target);
      return (
        canPayWindow(s, p, "60112", 0) &&
        !!en &&
        en.location === p.location &&
        !immune(en.code)
      );
    }
    case "fieldDressing":
      return (
        playableEvents(p).some((c) => c.code === "60571") &&
        p.resources >= 2 &&
        survivors(s).some(
          (x) =>
            x.location === p.location &&
            ((x.damage > 0 && !x.threats.includes("60453")) ||
              x.assets.some((a) => a.damage > 0 && hasTrait(a.code, "Ally"))),
        )
      );
    case "ropeOffer": {
      const trap = attachmentAt(s, e.id)?.a;
      const en = activeEnemy(s, e.target);
      return !!trap && !trap.exhausted && !!en && !immune(en.code);
    }
    case "bombOffer":
      return !!attachmentAt(s, e.id);
    case "noses":
      return (
        playableEvents(p).some((c) => ["60368", "60382"].includes(c.code)) &&
        p.resources >= 2
      );
    default:
      return true;
  }
}
function resetEncounter(s: GameState) {
  if (!s.encounterDeck.length && s.encounterDiscard.length) {
    s.encounterDeck = shuffle(s, s.encounterDiscard.splice(0));
    log(
      s,
      "The encounter deck is empty. Reshuffle the encounter discard pile.",
    );
  }
}
export function canSwitch(s: GameState, c: string): boolean {
  return (
    s.status === "playing" &&
    s.phase === "investigation" &&
    !s.test &&
    !s.decision &&
    !s.event &&
    !s.window &&
    !s.queue.length &&
    (!s.player.turnStarted ||
      s.player.turnEnded ||
      s.player.status !== "active") &&
    survivors(s).some((p) => p.code === c && !p.turnEnded)
  );
}
export const groupClues = (s: GameState, at?: string) =>
  survivors(s)
    .filter((p) => (!at || p.location === at) && !masksHunterLocked(s, p))
    .reduce((n, p) => n + p.clues, 0);
function spendGroupClues(s: GameState, n: number, at?: string) {
  // The controller explicitly chooses contributors when more than one can pay.
  const eligible = survivors(s).filter(
    (p) =>
      (!at || p.location === at) && p.clues > 0 && !masksHunterLocked(s, p),
  );
  if (n <= 0) return;
  if (eligible.length === 1) {
    eligible[0].clues -= n;
    return;
  }
  choice(
    s,
    "Spend group clues",
    `${n} clue${n === 1 ? "" : "s"} still required. Choose an investigator to contribute one.`,
    eligible.map((p) =>
      option(p.code, `${card(p.code).name} · ${p.clues} clues`, [
        eff("contributeClue", { target: p.code, amount: n, source: at }),
      ]),
    ),
  );
}
function elimination(s: GameState, status: "defeated" | "resigned") {
  const p = s.player;
  if (p.status !== "active") return;
  if (
    status === "resigned" &&
    s.oath &&
    p.assets.some((a) => a.code === O.daniel)
  )
    p.flags.game_rescuedDaniel = true;
  if (
    status === "resigned" &&
    atHouse(s) &&
    s.act === 3 &&
    p.assets.some((a) => a.code === houseHost(s))
  )
    p.flags.game_houseRescue = true;
  p.status = status;
  p.turnEnded = true;
  p.actions = 0;
  p.flags.game_xpPenalty = xpPenalty(p);
  resolveCoverUp(s, p);
  if (p.threats.includes(C(3))) p.physicalTrauma++;
  if (s.king) s.king.actClues += p.clues;
  else location(s).clues += p.clues;
  p.clues = 0;
  p.resources = 0;
  p.doom = 0;
  p.assets.forEach((a) => releaseSealed(s, a));
  for (const a of p.assets)
    if (a.borrowedFrom && a.borrowedFrom !== p.code) {
      const owner = survivors(s).find((q) => q.code === a.borrowedFrom);
      if (owner) discardFromPlay(owner, a);
    }
  for (const a of p.assets)
    if (a.code === X.passenger)
      losePassenger(s, trainRules, allyBlanked(p, a.code));
  p.assets = [];
  // Cards the investigator attached to locations leave the game with them.
  for (const l of s.locations)
    if (l.attached?.some((a) => a.owner === p.code)) {
      l.attached = l.attached.filter((a) => a.owner !== p.code);
      if (!l.attached.length) delete l.attached;
    }
  p.threats.forEach((c) => {
    if (!card(c).subtype_code) s.encounterDiscard.push(c);
  });
  p.threats = [];
  delete p.chords;
  for (const en of s.enemies)
    if (en.engaged && (!en.engagedWith || en.engagedWith === p.code)) {
      en.engaged = false;
      delete en.engagedWith;
    }
  log(
    s,
    `${card(p.code).name} ${status === "resigned" ? "resigns" : "is defeated"}.`,
    "bad",
  );
  s.enemies = s.enemies.filter((en) => en.owner !== p.code);
  const remaining = survivors(s);
  if (!remaining.length) {
    if (
      atCurtain(s) &&
      s.act === 3 &&
      party(s).some((q) => q.status === "resigned")
    ) {
      chooseCurtainEnding(s, stageRules);
      return;
    }
    finish(
      s,
      status === "resigned"
        ? "resigned"
        : ritualAwake(s)
          ? "queenLost"
          : "defeat",
    );
    return;
  }
  const replaceLead = s.leadInvestigator === p.code;
  if (replaceLead && remaining.length === 1)
    s.leadInvestigator = remaining[0].code;
  const suspended = s.queue.find(
    (e) => e.kind === "resumeTest" && e.actor === p.code,
  );
  if (suspended) s.queue = s.queue.filter((e) => e !== suspended);
  const follow = [
    ...(suspended
      ? [
          eff("endTest", {
            actor: p.code,
            data: { ids: (suspended.data!.test as unknown as Test).committed },
          }),
        ]
      : []),
    ...(replaceLead && remaining.length > 1
      ? [eff("chooseLead", { actor: "scenario" })]
      : []),
    eff("engagement", { actor: remaining[0].code }),
    eff("act2check", { actor: remaining[0].code }),
  ];
  // Everyone hit by simultaneous damage must check defeat before engagement or
  // replacement-lead choices can offer an investigator who is already dying.
  let after = 0;
  while (s.queue[after]?.kind === "defeatCheck") after++;
  s.queue.splice(after, 0, ...follow);
  if (
    s.phase === "investigation" &&
    s.turnInvestigator === p.code &&
    !s.quick?.length
  )
    enqueue(s, eff("nextTurn", { actor: "scenario" }));
}
export const location = (s: GameState) =>
  s.locations.find((l) => l.code === s.player.location)!;
export const effectiveShroud = (l: Location) =>
  Math.max(
    0,
    (card(l.code).shroud || 0) +
      Number(!!l.pit) +
      (l.abbeyShroud || 0) +
      (l.ooze || 0) +
      4 * (l.flashFloods || 0) +
      (l.fog ? 2 : 0) -
      l.reduction -
      (l.arcaneInsight || 0) -
      (l.archiveReduction || 0),
  );
/** Queen of Ash has an entry cost on the unrevealed side only. */
export function entryClues(s: GameState, target: string) {
  if (s.catacombs) return pallidEntry(s, target);
  if (
    s.rise &&
    target === B.church &&
    s.locations.some((l) => l.code === target && !l.revealed)
  )
    return 3 * partySize(s);
  if (
    atSentinel(s) &&
    target === D.peak &&
    s.locations.some((l) => l.code === target && !l.revealed)
  )
    return 2 * partySize(s);
  if (
    s.scenarioId !== C(168) ||
    !s.locations.some((l) => l.code === target && l.active && !l.revealed)
  )
    return 0;
  return (target === C(174) ? 3 : target === C(175) ? 1 : 0) * partySize(s);
}
/** One additional action for each locked end of the move. */
export function movementTax(
  s: GameState,
  target: string,
  from = s.player.location,
) {
  if (target === from) return 0;
  return s.locations.filter(
    (l) => l.arcaneLock && (l.code === target || l.code === from),
  ).length;
}
export function movementExtras(s: GameState, target: string) {
  if (oathEntry(s, target)) return "1 personal clue";
  const tax = movementTax(s, target);
  const clues = entryClues(s, target);
  return [
    tax && `+${tax} action${tax === 1 ? "" : "s"} · Arcane Lock`,
    clues && `${clues} group clue${clues === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
/** The action initiating a move may still be unpaid when checking legality.
 * Movement by a card effect also has to pay the destination's costs. */
export function movementBlocked(
  s: GameState,
  target: string,
  reservedActions = 0,
  from = s.player.location,
): string | null {
  if (!s.locations.some((l) => l.code === target && l.active))
    return "That location is not in play.";
  const cell = oathBlocked(s, target);
  if (cell) return cell;
  if (
    s.catacombs &&
    from === PM.passage &&
    s.player.flags.blockedPassage &&
    target !== from
  )
    return "You cannot leave Blocked Passage this round.";
  if (s.catacombs && pallidEntry(s, target) > groupClues(s, from))
    return "Gather the required clues at your current location.";
  if (s.player.flags.dreadMoved && holds(s.player, CC.dread) && target !== from)
    return "Whispers in Your Head prevents a second move this turn.";
  if (atSentinel(s) && [D.ascending, D.peak].includes(target) && s.act === 1)
    return "Find enough clues to reveal Ascending Path.";
  const expressReason = expressBlocked(s, target, from);
  const islandBlock = riseMovementBlocked(s, target, shoreRules);
  if (islandBlock) return islandBlock;
  if (expressReason) return expressReason;
  if (target === S.edge && s.player.clues < 2)
    return "You need at least 2 clues to reach the Edge of the Universe.";
  if (
    target !== from &&
    ((from === P.stay && s.player.flags.parisStuck) ||
      (from === P.cemetery && s.player.flags.parisCemetery))
  )
    return "You cannot leave this location until the end of the round.";
  if (target === ALTAR.chamber && !s.altar?.unlocked)
    return "Attach the key to the Hidden Chamber first.";
  if (
    target === ALTAR.privateBrook &&
    survivors(s).some((p) => p.location === target && p.code !== s.player.code)
  )
    return "Only one investigator can be at Bishop’s Brook.";
  if (target === MUSEUM.halls && s.act === 1)
    return "Alert the guard or break down the door first.";
  if (s.scenarioId === CAMPUS.scenario && campusLocked(s, target))
    return "This door is locked. The investigator controlling Jazz Mulligan may enter first.";
  if (target === PARLOR && s.scenarioId === GATHERING.code && s.act < 3)
    return "The barrier blocks the Parlor until Act 3.";
  const tax = movementTax(s, target, from);
  const clues = entryClues(s, target);
  if (
    tax &&
    (s.phase !== "investigation" ||
      s.turnInvestigator !== s.player.code ||
      s.player.turnEnded ||
      (s.window && !ownTurn(s)))
  )
    return "Arcane Lock requires actions during your own turn.";
  if (tax && s.player.actions < reservedActions + tax)
    return `Arcane Lock requires ${tax} additional action${tax === 1 ? "" : "s"}.`;
  if (clues && groupClues(s) < clues)
    return `Entering this location requires ${clues} group clue${clues === 1 ? "" : "s"}.`;
  return null;
}
const moveDestinations = (s: GameState, reservedActions = 0) =>
  availableConnections(s).filter(
    (to) => !movementBlocked(s, to, reservedActions),
  );
/** Massive enemies stay at their location. A ready one engages every
 * investigator there without entering anyone's threat area. */
export const engagedWith = (e: Enemy, p: Investigator) =>
  massive(e)
    ? !e.exhausted && e.location === p.location && !stealthBlocks(p, e)
    : e.engaged && (!e.engagedWith || e.engagedWith === p.code);
export const engaged = (s: GameState) =>
  s.enemies.filter((e) => engagedWith(e, s.player));
export const availableConnections = (
  s: GameState,
  from = s.player.location,
  moving?: Enemy,
): string[] =>
  atParis(s) &&
  moving &&
  hasTrait(moving.code, "Byakhee") &&
  from !== P.gardens &&
  survivors(s).some((p) => p.location === P.gardens)
    ? [...new Set([...availableConnections(s, from), P.gardens])]
    : atSpace(s)
      ? spaceLinks(s, from)
      : s.catacombs
        ? catacombLinks(s, from)
        : s.echoes
          ? archiveConnections(s, from, moving)
          : (CONNECTIONS[from] || []).filter(
              (c) =>
                linkedOnBoard(s, from, c) &&
                s.locations.some((l) => l.code === c && l.active),
            );
const has = (s: GameState, c: string) =>
  s.player.assets.find((a) => a.code === c && !allyBlanked(s.player, c));
const activeEnemy = (s: GameState, id?: string) =>
  s.enemies.find((e) => e.id === id);
const handCard = (s: GameState, id?: string) =>
  s.player.hand.find((c) => c.id === id);
/** Wendy's Amulet grants permission to play, never to commit or discard
 * from hand. A skill or asset above this event does not hide it. */
export function amuletEvent(p: Investigator) {
  if (!p.assets.some((a) => a.code === "01014")) return;
  for (let i = p.discard.length - 1; i >= 0; i--)
    if (card(p.discard[i].code).type_code === "event") return p.discard[i];
}
function playableCards(p: Investigator) {
  const event = amuletEvent(p);
  const available = playablePlan(p);
  return event || available.length
    ? [...p.hand, ...available, ...(event ? [event] : [])]
    : p.hand;
}
export const playableEvents = (p: Investigator) =>
  playableCards(p).filter((c) => card(c.code).type_code === "event");
const playCard = (s: GameState, id?: string) =>
  playableCards(s.player).find((c) => c.id === id);
function discardFromPlay(owner: Investigator, c: Instance) {
  if (owner.flags["game_memory_" + c.id]) {
    delete owner.flags["game_memory_" + c.id];
    (owner.removed ??= []).push({ id: c.id, code: CS.memory });
    return;
  }
  if (owner.flags["game_painted_" + c.id]) {
    delete owner.flags["game_painted_" + c.id];
    (owner.removed ??= []).push({ id: c.id, code: CI.painted });
    return;
  }
  const amulet =
    card(c.code).type_code === "event" &&
    owner.assets.some((a) => a.code === "01014");
  (amulet ? owner.deck : owner.discard).push({ id: c.id, code: c.code });
}
function asset(s: GameState, id?: string) {
  return s.player.assets.find((a) => a.id === id);
}
/** Typewriter: "Secrets on Typewriter may be spent as if they were on Tome
 * assets you control." */
const typewriter = (s: GameState) =>
  s.player.assets.find((a) => a.code === "60272" && a.uses > 0);
/** Uses an asset can spend: its own, and for a Tome the Typewriter's secrets. */
export function tomeSecrets(s: GameState, a: Asset) {
  const extra =
    usesKind(a.code) === "secrets" && hasTrait(a.code, "Tome")
      ? s.player.assets
          .filter((x) => x.code === "60272")
          .reduce((n, x) => n + Math.max(0, x.uses), 0)
      : 0;
  return a.uses + extra;
}
/** Spend uses from an asset. A Tome spends its own secrets first, then the
 * Typewriter's; "If there are no secrets on Typewriter, discard it." */
function spendSecret(s: GameState, a: Asset, n = 1) {
  for (let i = 0; i < n; i++) {
    if (a.uses > 0) {
      a.uses--;
      continue;
    }
    const tw = hasTrait(a.code, "Tome") ? typewriter(s) : undefined;
    if (!tw) break;
    tw.uses--;
    log(s, `Typewriter: 1 secret is spent for ${card(a.code).name}.`);
    if (tw.uses <= 0) {
      log(s, "There are no secrets on Typewriter.");
      discardAsset(s, tw.id);
    }
  }
}
/** Extra Rations: your investigator or an Ally you control, with damage. */
const rationTargets = (s: GameState) => [
  ...(s.player.damage > 0 && !s.player.threats.includes("60453")
    ? [
        {
          id: s.player.code,
          label: card(s.player.code).name,
          damage: s.player.damage,
        },
      ]
    : []),
  ...s.player.assets
    .filter((a) => a.damage > 0 && hasTrait(a.code, "Ally"))
    .map((a) => ({ id: a.id, label: card(a.code).name, damage: a.damage })),
];
/** Hypnotize: "Choose a non-Elite enemy at your location." */
const hypnoTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !card(en.code).traits?.includes("Elite") &&
      !immune(en.code),
  );
/** Investigators and Ally assets at the active investigator's location with
 * damage that can be healed. Called to Guinée: "You cannot heal damage." */
function damageTargets(s: GameState) {
  return survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => [
      ...(p.damage > 0 && !p.threats.includes("60453")
        ? [{ id: p.code, label: card(p.code).name, damage: p.damage }]
        : []),
      ...p.assets
        .filter(
          (a) =>
            a.damage > 0 && card(a.code).health && hasTrait(a.code, "Ally"),
        )
        .map((a) => ({
          id: a.id,
          label: `${card(a.code).name} (${card(p.code).name})`,
          damage: a.damage,
        })),
    ]);
}
/** Called to Guinée: "You cannot heal damage." */
const canHealDamage = (p: Investigator) => !p.threats.includes("60453");
/** Heal damage from an investigator or asset. */
function healDamage(s: GameState, target: string, amount: number) {
  const investigator = party(s).find((p) => p.code === target);
  const owner = party(s).find((p) => p.assets.some((a) => a.id === target));
  const ref = investigator || owner?.assets.find((a) => a.id === target);
  if (!ref || amount <= 0) return 0;
  if (investigator?.threats.includes("60453")) {
    log(
      s,
      `Called to Guinée: ${card(investigator.code).name} cannot heal damage.`,
    );
    return 0;
  }
  const healed = Math.min(ref.damage, amount);
  ref.damage -= healed;
  // Sacrificial Doll takes a hand slot again above 3 remaining health.
  if (healed && investigator?.assets.some((a) => a.code === "60458"))
    handSlotCheck(s, investigator);
  return healed;
}
/** Charge-bearing assets at the active investigator's location below their
 * printed uses. */
const chargedAssets = (s: GameState) =>
  survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => p.assets)
    .filter(
      (a) => usesKind(a.code) === "charges" && a.uses < printedUses(a.code),
    );
/** Miguel de la Cruz's Traps and the other events that attach to a location. */
const TRAPS = new Set(["60562", "60563", "60566", "60578", "60581", V.snare]);
const ATTACH_EVENTS = new Set([
  ...TRAPS,
  CS.shortcut,
  "03148",
  "60565",
  "01038",
  F.lure,
]);
/** "Prey (X only)": the enemy engages and hunts only that investigator. */
const PREY_ONLY: Record<string, string> = {
  [C(9)]: C(7),
  "60553": "60551",
  "60103": "60101",
};
const bearerEnemy = (code: string) =>
  ["01101", "01102", "01103"].includes(code);
const onlyPrey = (en: Enemy) =>
  en.blanked ? undefined : bearerEnemy(en.code) ? en.owner : PREY_ONLY[en.code];
/** Feline Hybrid: "immune to player card effects". */
const immune = (code: string) =>
  !!card(code)?.text?.includes("immune to player card effects");
const elusive = (code: string) => !!card(code)?.text?.startsWith("Elusive.");
function attachmentAt(s: GameState, id?: string) {
  for (const l of s.locations) {
    const a = l.attached?.find((x) => x.id === id);
    if (a) return { l, a };
  }
  return undefined;
}
function discardAttachment(s: GameState, id?: string) {
  const found = attachmentAt(s, id);
  if (!found) return;
  const { l, a } = found;
  l.attached = l.attached!.filter((x) => x.id !== a.id);
  if (!l.attached.length) delete l.attached;
  const owner = party(s).find((p) => p.code === a.owner);
  if (owner) discardFromPlay(owner, a);
  log(s, `${card(a.code).name} is discarded from ${card(l.code).name}.`);
}
/** "Limit 1 Trap per location" and Hidden Shelter's "Limit 1 per location". */
const attachBlocked = (s: GameState, at: string, code: string) =>
  code !== "01038" &&
  code !== CS.shortcut &&
  code !== "03148" &&
  code !== F.lure &&
  !!s.locations
    .find((l) => l.code === at)
    ?.attached?.some((a) =>
      TRAPS.has(code) ? TRAPS.has(a.code) : a.code === code,
    );
/** Same Old Thing: supplies spent as resources for events at its location. */
const sameOldThings = (s: GameState, at = s.player.location) =>
  survivors(s)
    .filter((p) => p.location === at)
    .flatMap((p) => p.assets)
    .filter((a) => a.code === "60561" && a.uses > 0);
const eventSupplies = (s: GameState, code: string) =>
  card(code).type_code === "event"
    ? sameOldThings(s).reduce((n, a) => n + a.uses, 0)
    : 0;
/** Pay a card's printed cost, events first from Same Old Thing supplies. */
/** Robes of Endless Night: "When you play a Spell card, exhaust Robes of
 * Endless Night: Reduce the cost of that card by 1." */
function robesFor(s: GameState, code: string, who = s.player) {
  if (!hasTrait(code, "Spell")) return;
  const safe = who.assets.find((a) => a.code === "60422" && !a.exhausted);
  if (playCost(code, s) > 0)
    return safe || who.assets.find((a) => a.code === "60412" && !a.exhausted);
  // Level 2 can still prevent attacks on a zero-cost Spell.
  if (
    safe &&
    !card(code).text?.startsWith("Fast.") &&
    who === s.player &&
    engaged(s).length
  )
    return safe;
}
/** Ceremonial Robes (1): "Reduce the cost of the first Spell or Ritual card
 * you play each round by 1." */
const ceremonial = (s: GameState, code: string, who = s.player) =>
  (hasTrait(code, "Spell") || hasTrait(code, "Ritual")) &&
  !who.flags.ceremonial &&
  who.assets.some((a) => a.code === "60470");
/** The cost of an event played from a reaction window, after Ceremonial
 * Robes. */
const windowCost = (
  s: GameState,
  who: Investigator,
  code: string,
  base: number,
) =>
  Math.max(
    0,
    base +
      lightingCost(who, code) +
      claspTax(who, code) +
      chordCost(who) -
      Number(ceremonial(s, code, who)) -
      Number(!!robesFor(s, code, who)),
  );
/** Whether an investigator can pay for a reaction-window event in hand. */
const canPayWindow = (
  s: GameState,
  who: Investigator,
  code: string,
  base: number,
  heldCode = code,
) =>
  roleLegal(who, code) &&
  !who.flags.languor_event &&
  !holds(who, CC.doubt) &&
  !dimFastBlocked(who) &&
  !voices(who) &&
  who.location !== ALTAR.house &&
  playableEvents(who).some((c) => c.code === heldCode) &&
  who.resources +
    sameOldThings(s, who.location).reduce((n, a) => n + a.uses, 0) >=
    windowCost(s, who, code, base);
/** Pure clue events must be able to discover a clue when they resolve.
 * The card itself will already be out of hand at the Abbey Tower. */
function clueEventBlock(s: GameState, p: Investigator, id: string) {
  if (s.dim && s.act === 2)
    return "Investigators cannot discover clues while searching for the stranger.";
  if (s.rise)
    return riseDiscoverBlocked({ ...s, player: p }, p.location, shoreRules, id);
}
// A copy pays the printed cost of the selected Insight and keeps its timing.
function insightPlays(s: GameState, p: Investigator, code: string) {
  const amount = card(code).cost || 0;
  const cards = playableEvents(p);
  const clueOnly = [C(22), "01022", "60120", "60124"].includes(code);
  const direct = cards.find(
    (c) => c.code === code && (!clueOnly || !clueEventBlock(s, p, c.id)),
  );
  const memory = cards.find(
    (c) => c.code === CS.memory && (!clueOnly || !clueEventBlock(s, p, c.id)),
  );
  const plays: { id: string; label: string; pay: Effect[]; finish: Effect }[] =
    [];
  const entry = (c: Instance, id: string, label: string, target?: string) => ({
    id,
    label,
    pay: [
      ...(target
        ? [
            eff("recall", {
              actor: p.code,
              id: c.id,
              target,
              data: { reaction: true },
            }),
          ]
        : []),
      eff("payEvent", { actor: p.code, id: c.id, amount }),
    ],
    finish: eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
  });
  if (direct && canPayWindow(s, p, code, amount))
    plays.push(entry(direct, "play", "Play " + card(code).name));
  if (memory && canPayWindow(s, p, code, amount, CS.memory)) {
    const options = memoryCandidates(s).filter((x) => x.c.code === code);
    for (const [i, { owner, c }] of options.entries())
      plays.push(
        entry(
          memory,
          i ? "copy:" + c.id : "copy",
          "Copy " +
            card(code).name +
            " · " +
            card(owner.code).name +
            "’s discard",
          c.id,
        ),
      );
  }
  return plays;
}
const dodgeFor = (s: GameState, p: Investigator) =>
  playableEvents(p).find(
    (c) => ["01023", "60113"].includes(c.code) && canPayWindow(s, p, c.code, 1),
  );
/** Ritual Dagger: "After you play a Spell event, take 1 damage and exhaust
 * Ritual Dagger: Shuffle that event into your deck instead of discarding
 * it." */
function daggerOffer(s: GameState, id: string, who = s.player): Effect[] {
  const c =
    (s.limbo || []).find((x) => x.id === id) ||
    who.hand.find((x) => x.id === id);
  const code = c?.code || "";
  if (card(code)?.type_code !== "event" || !hasTrait(code, "Spell")) return [];
  const dagger = who.assets.find((a) => a.code === "60475" && !a.exhausted);
  return dagger
    ? [eff("daggerOffer", { actor: who.code, id, target: dagger.id })]
    : [];
}
function payCost(s: GameState, code: string, reduction = 0, x = 0) {
  let cost = Math.max(0, playCost(code, s, x) - reduction);
  if (s.player.flags.improv && s.player.role === card(code).faction_code)
    delete s.player.flags.improv;
  if (ceremonial(s, code)) {
    s.player.flags.ceremonial = true;
    if (cost > 0) {
      cost--;
      log(s, `Ceremonial Robes: ${card(code).name} costs 1 less.`);
    }
  }
  const robes = robesFor(s, code);
  if (robes && (cost > 0 || robes.code === "60422")) {
    robes.exhausted = true;
    if (cost > 0) cost--;
    log(
      s,
      `Robes of Endless Night: play ${card(code).name} for ${cost}${robes.code === "60422" ? " without provoking attacks" : ""}.`,
    );
  }
  if (card(code).type_code === "event")
    for (const a of sameOldThings(s)) {
      const n = Math.min(cost, a.uses);
      if (!n) continue;
      a.uses -= n;
      cost -= n;
      log(s, `Same Old Thing pays ${n} for ${card(code).name}.`);
      if (a.uses <= 0) discardAsset(s, a.id);
    }
  spend(s, payRoss(s, code, cost));
  useChords(s);
  return robes?.code === "60422";
}
/** Miguel de la Cruz: "You may take an additional action during your turn,
 * which may only be used to play an event." */
export const bonusEvent = (s: GameState, cardCode?: string) =>
  printedInvestigator(s) === "60551" &&
  !s.player.flags.extraEvent &&
  (!cardCode ||
    (card(cardCode).type_code === "event" &&
      !card(cardCode).text?.startsWith("Fast.")));
/** Spend a fight-only action before an unrestricted one. An event with
 * another bold designator as well as Fight still qualifies. */
const bonusFight = (s: GameState, event?: string) =>
  Number(s.player.flags.galvanize || 0) > 0 &&
  (!event ||
    (card(event).type_code === "event" &&
      !card(event).text?.startsWith("Fast.") &&
      /<b>[^<]*\bFight\b/.test(card(event).text || "")));
function spendFight(s: GameState, count = 1) {
  const remaining = Number(s.player.flags.galvanize) - count;
  if (remaining > 0) s.player.flags.galvanize = remaining;
  else delete s.player.flags.galvanize;
}
const fightIcons = (kind: string) =>
  kind === "sledgehammer" ? 2 : ["fight", "winchester"].includes(kind) ? 1 : 0;
const fightDiscount = (s: GameState, kind: string) =>
  Math.min(fightIcons(kind), Number(s.player.flags.galvanize || 0));
/** Enemies a fight event may target: not immune to player card effects. */
const eventFightTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !forbidsAttack(s.player, en) &&
      !hiddenBrood(en) &&
      (!en.aloof || en.engaged) &&
      !immune(en.code),
  );
/** Guerrilla Tactics: an enemy here, or at a connecting location as if
 * engaged with you. */
const guerrillaTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      !forbidsAttack(s.player, en) &&
      !hiddenBrood(en) &&
      !immune(en.code) &&
      (availableConnections(s).includes(en.location) ||
        (en.location === s.player.location &&
          (!en.aloof || en.engaged || en.engagedWith === s.player.code))),
  );
/** "Attempt that skill test again": the target must still be a legal one. */
function retestLegal(s: GameState, t: Test) {
  if (!["fight", "evade", "investigate"].includes(t.kind)) return true;
  if (t.kind === "investigate")
    return (
      t.target !== X.parlor &&
      !s.locations.find((l) => l.code === t.target)?.lockedDoor &&
      (t.target === s.player.location || !!attachmentAt(s, t.source))
    );
  const en = activeEnemy(s, t.target);
  if (!en) return false;
  if (attachmentAt(s, t.source) || ["60564", "60576"].includes(t.source || ""))
    return true;
  if (en.location !== s.player.location) return false;
  if (t.kind === "evade") return engagedWith(en, s.player);
  return (
    !en.aloof ||
    en.engaged ||
    WEAPONS[asset(s, t.source)?.code || ""]?.ability === "longbow"
  );
}
/** Lonnie Ritter: damaged Item assets at your location. */
const lonnieItems = (s: GameState) =>
  survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => p.assets)
    .filter((a) => hasTrait(a.code, "Item"));
const courageTargets = (s: GameState) =>
  survivors(s).filter((p) => p.location === s.player.location && p.horror > 0);
/** Loner: "Move to an empty connecting location." */
const emptyConnections = (s: GameState) =>
  moveDestinations(s).filter(
    (c) =>
      !survivors(s).some((p) => p.location === c) &&
      !s.enemies.some((en) => en.location === c),
  );
/** Traps react to an enemy entering their location; Hidden Shelter leaves. */
/** Makeshift Bomb: "After an enemy or investigator enters attached location,
 * discard Makeshift Bomb: Deal 3 damage to each enemy and investigator at that
 * location." */
function bombGroups(s: GameState, l: GameState["locations"][number]) {
  return (l.attached || [])
    .filter((a) => a.code === "60581")
    .map((a) =>
      group(`Makeshift Bomb · ${card(l.code).name}`, [
        eff("bombOffer", { actor: a.owner, id: a.id }),
      ]),
    );
}
function trapsEntered(s: GameState, at: string, enemyId: string, bombs = true) {
  const l = s.locations.find((x) => x.code === at);
  if (!l?.attached) return;
  for (const a of [...l.attached])
    if (a.code === "60565") {
      // Hidden Shelter: "Forced - After an enemy enters this location:
      // Discard Hidden Shelter."
      discardAttachment(s, a.id);
    }
  const en = activeEnemy(s, enemyId);
  if (!en) return;
  snareEntered(s, en, cvRules);
  updateSpots(s, cvRules);
  ordered(
    s,
    "Choose trap reaction order",
    (l.attached || [])
      // Glassing only investigates; Decoy Trap and Lie in Wait affect the
      // enemy, so they ignore one immune to player card effects.
      .filter(
        (a) =>
          TRAPS.has(a.code) &&
          a.code !== V.snare &&
          a.code !== "60581" &&
          !a.exhausted &&
          (a.code === "60563" || !immune(en.code)),
      )
      .map((a) =>
        group(`${card(a.code).name} · ${card(en.code).name}`, [
          eff(a.code === "60578" ? "ropeOffer" : "trapOffer", {
            actor: a.owner,
            id: a.id,
            target: en.id,
          }),
        ]),
      )
      .concat(bombs ? bombGroups(s, l) : []),
    s.leadInvestigator,
  );
}
/** Spiritual Charm: non-Elite enemies at your location or a connecting one. */
const spiritualTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      !hasTrait(en.code, "Elite") &&
      !immune(en.code) &&
      (en.location === s.player.location ||
        availableConnections(s).includes(en.location)),
  );
/** Spell or Ritual assets Favor of Baalshandor can play at 3 less. */
const favorAssets = (s: GameState, except?: string) =>
  s.player.hand.filter(
    (c) =>
      c.id !== except &&
      (hasTrait(c.code, "Spell") || hasTrait(c.code, "Ritual")) &&
      assetPlayable(s, c, 3),
  );
/** Spell or Charm assets Mirror Form can put into play. */
const mirrorAssets = (s: GameState) =>
  s.player.hand.filter(
    (c) =>
      (hasTrait(c.code, "Spell") || hasTrait(c.code, "Charm")) &&
      assetPlayable(s, c, 99),
  );
const CHAOS_SYMBOLS = new Set([
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "elder_sign",
  "auto_fail",
]);
const CHAIN_LIMIT = 20;
export function eliteProgress(s: GameState) {
  return [...s.victory, ...(s.underAct || [])].filter(
    (c) => card(c)?.type_code === "enemy" && hasTrait(c, "Elite"),
  ).length;
}
function revealAgain(s: GameState, token: string, t?: Test | null) {
  if (s.museum || s.scenarioId === CAMPUS.scenario) return false;
  if (atHouse(s)) return false;
  if (token === t?.defiance) return false;
  if (s.oath) return token === "skull" && hardDifficulty(s);
  if (s.catacombs) return false;
  if (s.rise)
    return (
      token === "tablet" ||
      (token === "cultist" && !riseFailure(s, t, hardDifficulty(s)))
    );
  if (s.dim) return token === "cultist";
  if (s.king) return token === "skull";
  if (s.echoes || atParis(s)) return false;
  if (s.altar)
    return (
      token === "tablet" &&
      (hardDifficulty(s) || s.player.location === ALTAR.chamber)
    );
  if (atExpress(s)) return token === "cultist" && hardDifficulty(s);
  if (atSpace(s)) return token === "cultist";
  if (atCurtain(s)) return false;
  if (atUnseen(s) || atSentinel(s)) return token === "cultist";
  if (s.scenarioId === DEV.scenario)
    return (
      token === "elder_thing" &&
      s.enemies.some((en) => hasTrait(en.code, "Ancient One"))
    );
  if (s.scenarioId === GATHERING.code)
    return gatheringDrawAgain(s.difficulty, token);
  if (s.scenarioId === MASK.scenario)
    return (
      token === "cultist" &&
      hardDifficulty(s) &&
      !s.enemies.some((en) => cultistEnemy(en.code))
    );
  if (s.scenarioId !== C(133) && s.scenarioId !== C(168))
    return token === "tablet";
  const target = activeEnemy(s, t?.target);
  if (token !== "cultist" || !target) return false;
  return s.scenarioId === C(133)
    ? hasTrait(target.code, "Elite")
    : (t?.kind === "fight" || t?.kind === "evade") &&
        hasTrait(target.code, "Cultist");
}
function failsAutomatically(s: GameState, token: string, p: Investigator) {
  if (s.dim && dimFailure(s, token, p, dimRules)) return true;
  if (
    s.rise &&
    token === "cultist" &&
    riseFailure(s, s.test, hardDifficulty(s), p)
  )
    return true;
  if (
    atSentinel(s) &&
    token === "tablet" &&
    hardDifficulty(s) &&
    s.agenda === 2
  )
    return true;
  if (token === "elder_sign" && p.threats.includes("01009")) return true;
  return (
    token === "auto_fail" ||
    (s.scenarioId === C(168) &&
      token === "tablet" &&
      hardDifficulty(s) &&
      hasTrait(p.location, "Ritual Site"))
  );
}
function traitorous(s: GameState, t: Test) {
  return (
    !!s.dim &&
    t.committed.some((id) => committedCard(s, id)?.code === DIM.traitor)
  );
}
function testAutoFail(s: GameState, t: Test) {
  return (
    t.autoFail ||
    traitorous(s, t) ||
    t.tokens.some(
      (token) => token !== t.defiance && failsAutomatically(s, token, s.player),
    )
  );
}
/** Shared by the real draw and the public, pre-reaction odds. */
export function tokenModifier(s: GameState, token: string, p: Investigator) {
  if (token === "skull" && printedInvestigator(s, p) === DW.jim) return 0;
  if (s.dim) {
    const mod = dimSymbol(s, token, hardDifficulty(s), p, dimRules);
    if (mod !== undefined) return mod;
  }
  if (s.catacombs) {
    const mod = pallidModifier(s, p, token, catacombRules);
    if (mod !== undefined) return mod;
  }
  if (s.oath) {
    const mod = oathModifier(p, token, hardDifficulty(s));
    if (mod !== undefined) return mod;
  }
  if (s.rise) {
    const value = riseSymbol(s, token, hardDifficulty(s));
    if (value !== undefined) return value;
  }
  if (atCurtain(s)) {
    const mod = curtainModifier(token, p, hardDifficulty(s));
    if (mod !== undefined) return mod;
  }
  if (atSentinel(s)) {
    const value = sentinelSymbol(s, token, p, hardDifficulty(s));
    if (value !== undefined) return value;
  }
  if (atUnseen(s)) {
    const value = unseenModifier(s, token, hardDifficulty(s));
    if (value !== undefined) return value;
  }
  if (atHouse(s)) {
    if (token === "skull") return hardDifficulty(s) ? -3 : -2;
    if (token === "cultist") return -3;
    if (token === "tablet") return -2;
  }
  if (token === "elder_sign" && !printedInvestigator(s, p)) return 0;
  if (token === "elder_sign" && p.code === DW.jenny) return p.resources;
  if (token === "elder_sign" && (p.code === DW.rex || p.code === DW.pete))
    return 2;
  if (token === "elder_sign" && p.code === "01001")
    return s.locations.find((l) => l.code === p.location)?.clues || 0;
  if (token === "elder_sign" && p.code === "01002") return 0;
  const hard = hardDifficulty(s);
  if (atExpress(s)) {
    const mod = expressModifier(s, token, hard);
    if (mod !== undefined) return mod;
  }
  if (atSpace(s)) {
    const mod = spaceModifier(
      s,
      token,
      hard,
      effectiveShroud(s.locations.find((l) => l.code === p.location)!),
    );
    if (mod !== undefined) return mod;
  }
  if (atParis(s)) {
    const mod = parisSymbol(s, token, hard);
    if (mod !== undefined) return mod;
  }
  if (s.echoes) {
    const mod = echoSymbol(s, token, hard);
    if (mod !== undefined) return mod;
  }
  if (s.king) {
    const mod = kingSymbol(s, token, p, hard, scholarRules);
    if (mod !== undefined) return mod;
  }
  if (s.altar) {
    const mod = altarSymbol(s, token, hard);
    if (mod !== undefined) return mod;
  }
  if (s.museum) {
    const mod = museumSymbol(s, token, p, hard);
    if (mod !== undefined) return mod;
  }
  if (s.scenarioId === CAMPUS.scenario) {
    const mod = campusSymbol(s, token, p, hard);
    if (mod !== undefined) return mod;
  }
  if (s.scenarioId === DEV.scenario) {
    if (token === "skull")
      return hard
        ? -3
        : -s.enemies.filter((en) => hasTrait(en.code, "Monster")).length || 0;
    if (token === "cultist") return hard ? -4 : -2;
    if (token === "tablet") return hard ? -5 : -3;
    if (token === "elder_thing") return hard ? -7 : -5;
  }
  if (s.scenarioId === MASK.scenario) {
    if (token === "skull")
      return (
        -(hard
          ? totalDoom(s)
          : Math.max(
              0,
              ...s.enemies
                .filter((en) => cultistEnemy(en.code))
                .map((en) => en.doom || 0),
            )) || 0
      );
    if (token === "cultist") return -2;
    if (token === "tablet") return hard ? -4 : -3;
  }
  if (s.scenarioId === GATHERING.code) {
    const ghouls = s.enemies.filter(
      (en) => en.location === p.location && hasTrait(en.code, "Ghoul"),
    );
    const value = gatheringModifier(token, hard, ghouls.length);
    if (value !== undefined) return value;
  }
  if (s.scenarioId === C(133)) {
    if (token === "skull") return -(eliteProgress(s) + (hard ? 2 : 0)) || 0;
    if (token === "cultist") return hard ? -3 : -1;
    if (token === "tablet") return hard ? -4 : -3;
    if (token === "elder_thing") return -p.clues * (hard ? 2 : 1) || 0;
  } else if (s.scenarioId === C(168)) {
    if (token === "skull")
      return (
        -(hard ? 2 : 1) *
          s.locations.reduce((n, l) => n + (l.active ? fireCopies(l) : 0), 0) ||
        0
      );
    if (token === "cultist") return hard ? -3 : -2;
    if (token === "tablet")
      return hard || hasTrait(p.location, "Ritual Site") ? -4 : -2;
    if (token === "elder_thing") return hard ? -5 : -3;
  }
  switch (token) {
    case "elder_sign":
      if (p.code === CI.mark) return p.damage;
      if (p.code === CI.sefina) return 3;
      if ([CI.yorick, CI.lola].includes(p.code)) return 2;
      if (p.code === W.wendy) return 0;
      if (p.code === RM.skids) return 2;
      if (p.code === RM.agnes) return p.horror;
      return elderValue(p.code);
    case "skull":
      return -(s.act + (hard ? 1 : 0));
    case "elder_thing":
      return hard ? -4 : -3;
    case "tablet":
      return hard ? -2 : -1;
    default:
      return Number(token) || 0;
  }
}
/** Apply evasion modifiers separately to each token in a chain. */
export const testTokenModifier = (
  s: GameState,
  token: string,
  p: Investigator,
  t: Test | null | undefined = s.test,
) =>
  evadeModifier(
    s,
    t,
    tokenModifier(
      s,
      token,
      t?.kind === "investigate" && p.code === s.player.code
        ? investigatingAt(s, t.source, t.target)
        : p,
    ),
  );
const candleSymbol = (token: string, ignored?: string) =>
  token !== ignored &&
  ["skull", "cultist", "tablet", "elder_thing"].includes(token);
const candleBonus = (p: Investigator) =>
  p.assets.filter((a) => a.code === "60405" || a.code === "02029").length;
/** Draw chaos tokens as the scenario resolves them, from a first token or from
 * the given pool. Returns the total modifier. */
function drawChain(s: GameState, t: Test, remaining: string[], first?: string) {
  let mod = 0;
  for (let i = 0; i < CHAIN_LIMIT; i++) {
    let token: string;
    if (i === 0 && first !== undefined) token = first;
    else {
      if (!remaining.length) break;
      const index = Math.floor(random(s) * remaining.length);
      [token] = remaining.splice(index, 1);
    }
    if (token === "elder_sign" && s.player.threats.includes("01009"))
      token = "auto_fail";
    if (s.dim && dimFailure(s, token, s.player, dimRules, t))
      token = "auto_fail";
    t.tokens.push(token);
    // Defiance: "Ignore the effects of the chosen symbol during this test
    // (including its modifier)."
    if (token === t.defiance || token === "auto_fail") break;
    if (
      token === "elder_thing" &&
      (s.scenarioId === CAMPUS.scenario || atSentinel(s))
    ) {
      t.activityPenalty = campusPenalty(s.player, hardDifficulty(s));
      mod -= t.activityPenalty;
    } else mod += testTokenModifier(s, token, s.player, t);
    if (!revealAgain(s, token, t)) break;
  }
  return mod;
}
/** The elder sign's printed modifier for each investigator. */
const elderValue = (code: string) =>
  code === C(7) || code === "60451" ? 0 : code === "60351" ? 2 : 1;
/** "Get over here!" (2) can reach a second connection. */
const overHereTargets = (s: GameState, range = 1) =>
  s.enemies.filter(
    (en) =>
      !hasTrait(en.code, "Elite") &&
      !immune(en.code) &&
      distance(s, s.player.location, en.location) <= range,
  );
const tauntTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !immune(en.code) &&
      !massive(en) &&
      !engagedWith(en, s.player),
  );
const manoTargets = (s: GameState) =>
  engaged(s).filter((en) => !immune(en.code));
const blastTargets = (s: GameState) =>
  [s.player.location, ...availableConnections(s)].filter(
    (at) =>
      survivors(s).some((p) => p.location === at) ||
      s.enemies.some((en) => en.location === at && !immune(en.code)),
  );
const greteLocations = (s: GameState, p: Investigator, code: string) =>
  s.locations.filter(
    (l) =>
      l.active &&
      l.clues > 0 &&
      (l.code === p.location ||
        (code === "60128" &&
          availableConnections(s, p.location).includes(l.code))),
  );
const crypticGain = (code: string, other: number) =>
  code === "60224" ? (other >= 10 ? 4 : 3) : 2;
const TOME_ACTIONS = ["darkKnowledge", "secretsRevealed"];
const SEEKER_FAST = [
  "arcaneInsight",
  "charlesRoss",
  "shortcutMove",
  "pathfinder",
  "grimoire",
  "farsight",
  "petrusDraw",
  "petrusClue",
  "petrusDamage",
];
const tomeActions = (s: GameState) =>
  Math.max(1, 4 - Math.floor(s.player.hand.length / 4));
/** The same actions, costs and labels in the action panel and Fast windows. */
export function seekerAbilities(
  s: GameState,
  a: Asset,
): { kind: string; label: string }[] {
  switch (a.code) {
    case GU.aid:
      return [
        {
          kind: "fieldAid",
          label:
            "First Aid (3) · heal damage and horror · " +
            a.uses +
            " supplies · 1 action",
        },
      ];
    case CS.glyphs:
      return [
        {
          kind: "translate",
          label:
            "Archaic Glyphs · translate · " + a.uses + "/3 secrets · 1 action",
        },
      ];
    case CS.ross:
      return [
        {
          kind: "charlesRoss",
          label: "Charles Ross · next Item here costs 1 less · Fast",
        },
      ];
    case CS.insight:
      return [
        {
          kind: "arcaneInsight",
          label: "Arcane Insight · −2 shroud · " + a.uses + " charges · Fast",
        },
      ];
    case DWS.pathfinder:
      return [
        {
          kind: "pathfinder",
          label: "Pathfinder · move to a connecting location · Fast",
        },
      ];
    case DWS.restorative:
      return [
        {
          kind: "solutionHeal",
          label: `Restorative Concoction · heal 2 damage · ${a.uses} supplies · 1 action`,
        },
      ];
    case "12040":
      return [
        {
          kind: "grimoire",
          label: `Mysterious Grimoire · search top 3 or 6 · ${tomeSecrets(s, a)} secrets · Fast`,
        },
      ];
    case "60222":
      return [
        {
          kind: "esotericAtlas",
          label: `Esoteric Atlas · move up to 3 connections · ${tomeSecrets(s, a)} secrets · 1 action`,
        },
      ];
    case "60229":
    case "60230": {
      const cost = tomeActions(s);
      const dark = a.code === "60229";
      return [
        {
          kind: dark ? "darkKnowledge" : "secretsRevealed",
          label: `${card(a.code).subname} · ${dark ? "move 1 damage to an enemy" : "optional move, discover 1 clue"} · ${cost} action${cost === 1 ? "" : "s"}`,
        },
      ];
    }
    case "60231":
      return [{ kind: "farsight", label: "Farsight · play an event · Fast" }];
    case "60233":
      return [
        {
          kind: "petrusDraw",
          label: "The Necronomicon · draw 2 cards · 2 secrets · Fast",
        },
        {
          kind: "petrusClue",
          label:
            "The Necronomicon · discover 1 clue anywhere · 3 secrets · Fast",
        },
        {
          kind: "petrusDamage",
          label: "The Necronomicon · deal 3 damage · 4 secrets · Fast",
        },
      ];
    default:
      return [];
  }
}
const atlasLocations = (s: GameState, reservedActions = 0) =>
  s.locations.filter(
    (l) =>
      l.active &&
      l.revealed &&
      l.code !== s.player.location &&
      !movementBlocked(s, l.code, reservedActions) &&
      distance(s, s.player.location, l.code) <= 3,
  );
/** Moving damage does not heal it. This includes player cards with
 * counters even when they have no printed health, such as Relentless. */
const darkSources = (s: GameState) =>
  survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) => [
      { id: p.code, name: card(p.code).name, damage: p.damage },
      ...p.assets
        .filter((a) => !card(a.code).encounter_code)
        .map((a) => ({
          id: a.id,
          name: `${card(a.code).name} (${card(p.code).name})`,
          damage: a.damage,
        })),
    ])
    .filter((x) => x.damage > 0);
const darkTargets = (s: GameState) =>
  s.enemies.filter(
    (en) => en.location === s.player.location && !immune(en.code),
  );
const farsightEvents = (s: GameState) =>
  s.player.hand.filter(
    (c) => card(c.code).type_code === "event" && !canPlayCard(s, c.id, true),
  );
const petrusClues = (s: GameState) =>
  s.locations.filter((l) => l.active && l.clues > 0);
const petrusEnemies = (s: GameState) =>
  engaged(s).filter((en) => !immune(en.code));
/** For cards with a variable cost, supply the selected X before reductions. */
export const playCost = (code: string, s?: GameState, x = 0) =>
  // Extensive Research: "Reduce the cost to play Extensive Research by 1 for
  // each other card in your hand."
  code === "60216" && s
    ? Math.max(
        0,
        (card(code).cost || 0) +
          lightingCost(s.player, code) +
          claspTax(s.player, code) +
          chordCost(s.player) -
          (s.player.hand.length - 1),
      )
    : Math.max(
        0,
        Math.max(0, card(code).cost || 0) +
          x +
          (s
            ? lightingCost(s.player, code) +
              claspTax(s.player, code) +
              chordCost(s.player) -
              rossDiscount(s, code)
            : 0) -
          (s?.player.flags.improv && s.player.role === card(code).faction_code
            ? 3
            : 0) -
          (s?.player.location === MASK.east &&
          card(code).type_code === "asset" &&
          hasTrait(code, "Ally")
            ? 2
            : 0),
      );
/** "A skill test on a scenario card": a location, an encounter card, an
 * enemy from the encounter deck, an act or an agenda (Grimoire, "Card
 * Types"). Player weaknesses are player cards. */
function scenarioTest(s: GameState, t: Test) {
  const target = activeEnemy(s, t.target);
  if (target) return !!card(target.code).encounter_code;
  if (t.target && card(t.target)?.type_code === "location") return true;
  if (t.source === "agenda1" || t.source === "agenda2") return true;
  return !!(t.source && card(t.source)?.encounter_code);
}
/** Pay Your Dues: non-Elite enemies here whose remaining health is payable. */
const duesTargets = (s: GameState) =>
  s.enemies.filter(
    (en) =>
      en.location === s.player.location &&
      !card(en.code).traits?.includes("Elite") &&
      !immune(en.code) &&
      enemyHealth(s, en) - en.damage <= s.player.resources,
  );
/** The Grapevine moves one step at a time. Reserve all extra costs along
 * the path, including both entering and leaving a lock in the middle. */
function shortestSteps(
  s: GameState,
  to: string,
  reservedActions = 0,
  entirePath = false,
  from = s.player.location,
  reservedClues = 0,
): string[] {
  const left = distance(s, from, to);
  if (!Number.isFinite(left) || left === 0) return [];
  return availableConnections(s, from).filter((at) => {
    if (
      distance(s, at, to) !== left - 1 ||
      movementBlocked(s, at, reservedActions, from)
    )
      return false;
    const clues = reservedClues + entryClues(s, at);
    if (clues > groupClues(s)) return false;
    return (
      !entirePath ||
      at === to ||
      shortestSteps(
        s,
        to,
        reservedActions + movementTax(s, at, from),
        true,
        at,
        clues,
      ).length > 0
    );
  });
}
/** Restrained: "Attached enemy cannot ready." */
const restrained = (s: GameState, enemyId: string) =>
  survivors(s).some((p) =>
    p.assets.some((a) => a.code === "60165" && a.attachedTo === enemyId),
  );
function readyEnemy(s: GameState, en: Enemy) {
  if (
    !restrained(s, en.id) &&
    !triggerBind(s, en, drmRules) &&
    !snareReady(s, en, cvRules)
  )
    en.exhausted = false;
}
/** Investigators and Ally assets at the active investigator's location. */
function horrorTargets(s: GameState, hurtOnly = true, at = s.player.location) {
  return survivors(s)
    .filter((p) => p.location === at)
    .flatMap((p) => [
      { id: p.code, label: card(p.code).name, horror: p.horror },
      ...p.assets
        .filter((a) => card(a.code).sanity && hasTrait(a.code, "Ally"))
        .map((a) => ({
          id: a.id,
          label: `${card(a.code).name} (${card(p.code).name})`,
          horror: a.horror,
        })),
    ])
    .filter((t) => !hurtOnly || t.horror > 0);
}
/** Offer a choice of horror targets; a single eligible target needs no question. */
function chooseHorrorTarget(
  s: GameState,
  title: string,
  description: string,
  effects: (target: string) => Effect[],
  optional = false,
  hurtOnly = true,
) {
  const targets = horrorTargets(s, hurtOnly);
  if (!targets.length) return;
  if (targets.length === 1 && !optional) {
    front(s, ...effects(targets[0].id));
    return;
  }
  choice(s, title, description, [
    ...targets.map((t) =>
      option(t.id, `${t.label} · ${t.horror} horror`, effects(t.id)),
    ),
    ...(optional ? [option("skip", "Decline", [])] : []),
  ]);
}
/**
 * Heal horror from an investigator or asset. The healer's "after you heal
 * horror" reactions answer: Carolyn Fern, Private Practice and Experimental
 * Psychology. Healing nothing triggers nothing (Grimoire, "Heal").
 */
function healHorror(
  s: GameState,
  target: string,
  amount: number,
  healer = s.player.code,
) {
  const investigator = party(s).find((p) => p.code === target);
  const ally = party(s)
    .flatMap((p) => p.assets)
    .find((a) => a.id === target);
  const ref = investigator || ally;
  if (!ref || amount <= 0) return 0;
  const healed = Math.min(ref.horror, amount);
  if (!healed) return 0;
  ref.horror -= healed;
  log(
    s,
    `${card(healer).name} heals ${healed} horror from ${card(ref.code).name}.`,
    "good",
  );
  const h = party(s).find((p) => p.code === healer);
  if (!h || h.status !== "active") return healed;
  const groups: TimingGroup[] = [];
  // Carolyn: "After you heal 1 or more horror from an investigator or Ally
  // asset: Discover 1 clue at your location. (Limit once per round.)"
  if (
    printedInvestigator(s, h) === "60251" &&
    (investigator || (ally && hasTrait(ally.code, "Ally")))
  )
    groups.push(
      group("Carolyn Fern · discover 1 clue", [
        eff("carolyn", { actor: h.code }),
      ]),
    );
  for (const a of h.assets) {
    if (a.code === "60257")
      groups.push(
        group("Private Practice · gain 1 resource", [
          eff("privatePractice", { actor: h.code, id: a.id }),
        ]),
      );
    if (a.code === "60252" && investigator)
      groups.push(
        group(
          `Experimental Psychology · +2 for ${card(investigator.code).name}`,
          [
            eff("psychBoost", {
              actor: h.code,
              id: a.id,
              target: investigator.code,
            }),
          ],
        ),
      );
  }
  ordered(s, "Choose healing reaction order", groups, h.code);
  return healed;
}
/** An attachment is discarded when the card it is attached to leaves play. */
function sweepAttachments(s: GameState) {
  for (const l of s.locations)
    if (
      l.attached?.some((a) => a.code === GU.ambush) &&
      !survivors(s).some((p) => p.location === l.code)
    )
      for (const a of [...l.attached])
        if (a.code === GU.ambush) discardAttachment(s, a.id);
  updateSpots(s, cvRules);
  const inPlay = new Set([
    ...party(s).flatMap((p) => p.assets.map((a) => a.id)),
    ...s.enemies.map((en) => en.id),
  ]);
  for (const p of party(s)) {
    // Cheat Death and other effects can clear several threats at once.
    if (p.chords?.length && !p.threats.includes(P.chords)) delete p.chords;
    for (const a of [...p.assets])
      if (a.attachedTo && !inPlay.has(a.attachedTo)) {
        p.assets = p.assets.filter((x) => x.id !== a.id);
        discardFromPlay(p, a);
        log(
          s,
          `${card(a.code).name} is discarded: the card it was attached to left play.`,
        );
      }
    // Iron Sights promised its bonus to the attached asset. A Firearm that
    // left play and returns is a new card in play and has no such promise.
    for (const flag of Object.keys(p.flags))
      if (flag.startsWith("sights_") && !inPlay.has(flag.slice(7)))
        delete p.flags[flag];
  }
}
function removeHand(s: GameState, id: string, discard = true) {
  const i = s.player.hand.findIndex((c) => c.id === id);
  if (i < 0) return;
  if (discard && isHidden(s.player.hand[i].code)) return;
  const [c] = s.player.hand.splice(i, 1);
  if (discard) s.player.discard.push(c);
  return c;
}
function enterLimbo(
  s: GameState,
  id: string,
  owner = s.player,
  played = false,
) {
  const planned = played && takePlanCard(owner, id);
  if (planned) {
    (s.limbo ??= []).push({ ...planned, owner: owner.code, played: true });
    log(s, "Stick to the Plan plays " + card(planned.code).name + ".");
    return;
  }
  const fromDiscard = played && amuletEvent(owner)?.id === id;
  const source = fromDiscard ? owner.discard : owner.hand;
  const i = source.findIndex((c) => c.id === id);
  if (i < 0) return;
  const [c] = source.splice(i, 1);
  (s.limbo ||= []).push({
    ...c,
    owner: owner.code,
    ...(played ? { played: true } : {}),
  });
  if (fromDiscard)
    log(s, `Wendy’s Amulet plays ${card(c.code).name} from the discard pile.`);
}
function leaveLimbo(s: GameState, ids: string[], discard = true) {
  for (const c of s.limbo || []) {
    if (!ids.includes(c.id)) continue;
    if (discard && c.code === DIM.traitor) {
      s.encounterDiscard.push(c.code);
      continue;
    }
    if (c.bottomOf) {
      // A borrowed card is never returned to the committer's hand.
      if (discard) {
        const lender = party(s).find((p) => p.code === c.bottomOf)!;
        lender.deck.push({ id: c.id, code: c.code });
        log(
          s,
          `Copycat puts ${card(c.code).name} under ${card(lender.code).name}’s deck.`,
        );
      }
      continue;
    }
    const owner = party(s).find((p) => p.code === c.owner)!;
    if ((c.code === CG.seal || c.code === CR.cheat) && discard) {
      (owner.removed ??= []).push({ id: c.id, code: c.code });
      continue;
    }
    if (c.returnToDeck && discard) {
      // Ritual Dagger and Isabelle explicitly return the card to the deck.
      owner.deck.push({ id: c.id, code: c.code });
      shuffle(s, owner.deck);
      log(
        s,
        `${card(c.code).name} is shuffled back into ${card(owner.code).name}’s deck.`,
      );
    } else if (c.played && discard) {
      discardFromPlay(owner, c);
    } else
      (discard ? owner.discard : owner.hand).push({ id: c.id, code: c.code });
  }
  s.limbo = (s.limbo || []).filter(
    (c) => !ids.includes(c.id) || (!discard && c.bottomOf),
  );
}
const necronomicon = (p: Investigator) => p.threats.includes(C(12));
type CardRef = {
  id: string;
  name: string;
  owner: string;
  ref: Investigator | Asset | Enemy;
};
function cardsAt(s: GameState, at: string): CardRef[] {
  return [
    ...survivors(s)
      .filter((p) => p.location === at)
      .flatMap((p) => [
        { id: p.code, name: card(p.code).name, owner: p.code, ref: p },
        ...p.assets
          .filter((a) => card(a.code).health || card(a.code).sanity)
          .map((a) => ({
            id: a.id,
            name: `${card(a.code).name} (${card(p.code).name})`,
            owner: p.code,
            ref: a,
          })),
      ]),
    ...s.enemies
      .filter((en) => en.location === at)
      .map((en) => ({
        id: en.id,
        name: card(en.code).name,
        owner: en.owner || "scenario",
        ref: en,
      })),
  ];
}
function findCard(s: GameState, id: string): CardRef | undefined {
  for (const p of party(s)) {
    if (p.code === id)
      return { id, name: card(p.code).name, owner: p.code, ref: p };
    const a = p.assets.find((a) => a.id === id);
    if (a) return { id, name: card(a.code).name, owner: p.code, ref: a };
  }
  const en = activeEnemy(s, id);
  if (en)
    return {
      id: en.id,
      name: card(en.code).name,
      owner: en.owner || "scenario",
      ref: en,
    };
  return undefined;
}
const charmSources = (s: GameState, type?: string) =>
  cardsAt(s, s.player.location).filter((c) =>
    type === "damage"
      ? c.ref.damage > 0
      : type === "horror" && "horror" in c.ref && c.ref.horror > 0,
  );
const charmDestinations = (s: GameState, type: string, exclude: string) =>
  cardsAt(s, s.player.location).filter(
    (c) =>
      c.owner === s.player.code &&
      c.id !== exclude &&
      ("status" in c.ref ||
        ("horror" in c.ref &&
          (type === "damage"
            ? (card(c.ref.code).health || 0) > c.ref.damage
            : (card(c.ref.code).sanity || 0) > c.ref.horror))),
  );
function enemyEntered(s: GameState, at: string, enemyId?: string) {
  if (at === CAMPUS.dorm && activeEnemy(s, enemyId)?.code === CAMPUS.experiment)
    front(s, eff("activity", { actor: "scenario", source: "arrival" }));
  if (enemyId) trapsEntered(s, at, enemyId);
  const arrived = activeEnemy(s, enemyId);
  if (arrived?.code === S.traveler) travelerEntered(s, arrived, spaceRules);
  if (arrived?.alteredBeasts)
    front(s, ...survivors(s).flatMap((p) => alteredHorror(s, arrived, p)));
  for (const p of survivors(s))
    if (p.location === at && p.threats.includes(C(102)))
      front(s, eff("damage", { horror: 1, source: C(102), actor: p.code }));
}
function assetPlayable(s: GameState, c: Instance, discount = 0) {
  const def = card(c.code);
  return (
    !dimAllyBlocked(s.player, c.code) &&
    def.type_code === "asset" &&
    !allyBlanked(s.player, c.code) &&
    !necronomicon(s.player) &&
    !s.player.flags.languor_asset &&
    !voices(s.player) &&
    !accessoryBlocked(s.player, c.code) &&
    s.player.resources +
      rossFunds(s, c.code) +
      (ceremonial(s, c.code) ? 1 : 0) +
      (robesFor(s, c.code) ? 1 : 0) >=
      Math.max(0, playCost(c.code, s) - discount) &&
    !(
      def.is_unique &&
      survivors(s).some((p) =>
        p.assets.some((a) => card(a.code).name === def.name),
      )
    ) &&
    !(
      def.text?.includes("Limit 1 per investigator") &&
      s.player.assets.some((a) => card(a.code).name === def.name)
    )
  );
}
/** A card leaving play returns its sealed chaos token to the bag. */
function releaseSealed(s: GameState, a: { code: string; sealed?: string }) {
  if (!a.sealed) return;
  s.bag.push(a.sealed);
  log(
    s,
    `${card(a.code).name} leaves play; the sealed ${a.sealed.replaceAll("_", " ")} token returns to the chaos bag.`,
  );
  delete a.sealed;
}
function sealedPremonition(s: GameState) {
  for (const p of party(s)) {
    const a = p.assets.find((a) => a.code === C(64) && a.sealed);
    if (a) return { owner: p, asset: a };
  }
  return undefined;
}
/** Premonition replaces the next reveal, including a reveal outside a test.
 * Callers take a snapshot of the pool first to prevent drawing it twice. */
function takeSealedToken(s: GameState) {
  const premonition = sealedPremonition(s);
  if (!premonition) return;
  const { owner, asset } = premonition;
  const token = asset.sealed!;
  owner.assets = owner.assets.filter((a) => a.id !== asset.id);
  discardFromPlay(owner, asset);
  s.bag.push(token);
  log(
    s,
    `Premonition: the sealed ${token.replaceAll("_", " ")} token is revealed instead of a draw, then returned to the bag.`,
  );
  return token;
}
/** A peek does not necessarily change either deck or the RNG seed. Record
 * the disclosure separately so undo can still correct later ordering steps. */
function inspectEncounters(s: GameState, count: number) {
  const top = s.encounterDeck.slice(0, count);
  if (top.length) s.flags.game_lastDeckLook = s.nextId;
  return top;
}
const mayParticipate = (s: GameState, actor: string) =>
  !s.peril || s.peril === actor;
const ASSET_REACTIONS = new Set([
  "activityAlly",
  "defeatReward",
  "dorothy",
  "autopsy",
  "assetReward",
  "covert",
  "logan",
  "bandage",
  "bodyguard",
  "hunterInstinct",
  "cleaverHeal",
  "jim",
  "cloak",
  "twin45",
  "serviceRevolver",
  "privatePractice",
  "psychBoost",
]);
const REACTIONS = new Set([
  "activityAlly",
  "originalReaction",
  "suspectReaction",
  "districtReaction",
  "daniela",
  "fieldDressing",
  "ropeOffer",
  "bombOffer",
  "autopsy",
  "dexter",
  "jim",
  "cloak",
  "twin45",
  "bandage",
  "bodyguard",
  "gatherIntel",
  "hunterInstinct",
  "assetReward",
  "lessonLearned",
  "discoverEvent",
  "logan",
  "covert",
  "aleks",
  "dorothy",
  "joe",
  "lookFound",
  "cleaverHeal",
  "serviceRevolver",
  "restrained",
  "bounty",
  "rookieCop",
  "vestSearch",
  "carolyn",
  "privatePractice",
  "psychBoost",
  "studentHeal",
  "archivistSearch",
  "andre",
  "noses",
  "marie",
  "trapOffer",
  "hound",
  "retest",
  "rabbit",
  "defeatReward",
  "safeguard",
  "relentless",
  "glory",
  "counterpunch",
  "harvey",
  "cigarette",
  "sherman",
  "stella",
  "grimm",
  "grit",
  "dumbLuck",
  "oops",
  "vault",
  "whitton",
  "disc",
]);
function discardable(s: GameState) {
  return s.player.hand.filter(
    (c) => !card(c.code).subtype_code && !isHidden(c.code),
  );
}
export function stats(
  s: GameState,
  skill: Skill,
  kind = "",
  p = s.player,
  source?: string,
) {
  return Math.max(0, rawStats(s, skill, kind, p, source));
}
// Include all modifiers before applying the floor at zero to a skill test.
// A third Whippoorwill can offset a positive token or committed skill icon.
function rawStats(
  s: GameState,
  skill: Skill,
  kind = "",
  p = s.player,
  source?: string,
) {
  const item = source && p.assets.find((a) => a.id === source)?.code;
  let n = solutionBase(item, skill) ?? (card(p.code)[`skill_${skill}`] || 0);
  if (kind === "investigate" && p.location === P.base) n *= 2;
  // Let me handle this! applies only to the nearest unresolved revelation.
  // A nested or surging encounter has its own boundary and its own modifier.
  const encounterEnd = s.queue.find((e) => e.kind === "endEncounter");
  if (encounterEnd?.actor === p.code && encounterEnd.data?.handled) n += 2;
  if (
    p.assets.some(
      (a) =>
        a.code === "02310" &&
        !allyBlanked(p, a.code) &&
        a.chosenSkills?.includes(skill),
    )
  )
    n = Math.max(6, n);
  if (p.assets.some((a) => a.code === CI.ruin)) n--;
  for (const a of p.assets) {
    if (a.code === "03315") n += a.horror;
    if (a.code === "03269" && ["willpower", "intellect"].includes(skill)) n++;
    if (!allyBlanked(p, a.code)) {
      if (a.code === "03112" && a.doom && skill === "willpower") n++;
      if (
        a.code === "03151" &&
        p.resources >= 10 &&
        ["willpower", "intellect"].includes(skill)
      )
        n++;
    }
  }
  n += keenValue(s, p, skill);
  if (!p.resources && p.assets.some((a) => a.code === F.horse)) n++;
  if (skill === "combat" || skill === "agility")
    n += Number(p.flags.fightOrFlight || 0) * p.horror;
  if (skill === "intellect" && kind === "investigate" && !p.clues)
    n +=
      2 *
      p.assets.filter((a) => a.code === F.newspaper || a.code === V.paper)
        .length;
  if (skill === "willpower" && [U.paint, U.ruins].includes(p.location)) n--;
  if (skill === "agility" && p.location === MUSEUM.athabaskan) n += 2;
  if (
    skill !== "intellect" &&
    sanity(s, p) - p.horror <= 3 &&
    p.assets.some((a) => a.code === ECHO.cloak)
  )
    n++;
  if (
    skill === "intellect" &&
    kind === "investigate" &&
    hasTrait(p.location, "Miskatonic") &&
    p.assets.some((a) => a.code === MUSEUM.harold && !allyBlanked(p, a.code))
  )
    n += 2;
  if (p.threats.includes("01098")) n--;
  if (skill === "combat" && litaController(s, p.location)) n++;
  if (skill === "willpower") n -= dreams(p);
  // Whippoorwills affect everyone here, including while exhausted or engaged.
  n -= s.enemies.filter(
    (en) =>
      !en.blanked &&
      [C(166), DE.whip].includes(en.code) &&
      en.location === p.location,
  ).length;
  for (const a of p.assets) {
    if (allyBlanked(p, a.code)) continue;
    const bonus = STATIC_BONUSES[a.code];
    if (!bonus || (bonus.onlyWhile && bonus.onlyWhile !== kind)) continue;
    n += bonus[skill] || 0;
  }
  const inHand = p.hand.length;
  for (const a of p.assets) {
    if (allyBlanked(p, a.code)) continue;
    // Celaeno Fragments: 5 or more cards in hand +1 intellect, 10 or more +1
    // willpower, 15 or more another +1 intellect.
    if (a.code === "60206") {
      if (skill === "intellect")
        n += (inHand >= 5 ? 1 : 0) + (inHand >= 15 ? 1 : 0);
      if (skill === "willpower" && inHand >= 10) n += 1;
    }
    // Whitton Greene (2) also raises willpower.
    if (
      (a.code === "60213" || a.code === "60223") &&
      (skill === "intellect" ||
        (skill === "willpower" && a.code === "60223")) &&
      p.assets.some(
        (x) => hasTrait(x.code, "Tome") || hasTrait(x.code, "Relic"),
      )
    )
      n += 1;
  }
  // Grit Your Teeth: "+1 to each of your skills for the remainder of the
  // round."
  n += Number(p.flags.grit || 0);
  // The Black Fan: "While you have 20+ resources, you get +1 to each of your
  // skills."
  if (fan(p, 20)) n += 1;
  // Encyclopedia: "+2 to a skill of your choice until the end of the phase."
  n += Number(p.flags[`ency_${skill}_${s.phase}`] || 0);
  // Mind over Matter (2) uses the current intellect, even if the size of
  // the hand or the assets in play have changed since the event resolved.
  if (p.flags.mindOverMatter && (skill === "combat" || skill === "agility"))
    n += Number(p.flags.mindOverMatter) * stats(s, "intellect", kind, p);
  return n;
}
/** Each copy of Studious increases both the opening draw and the size
 * restored after a mulligan. It does not change the upkeep hand limit. */
const openingHandSize = (p: Investigator) =>
  p.code === CI.sefina
    ? 13
    : 5 + p.assets.filter((a) => a.code === C(42)).length;
function drawOpeningHand(s: GameState, p: Investigator) {
  const starting = p.deck.findIndex((c) =>
    card(c.code).text?.startsWith("Starting."),
  );
  if (starting >= 0) p.hand.push(...p.deck.splice(starting, 1));
  const setAside: Instance[] = [];
  while (p.hand.length < openingHandSize(p) && p.deck.length) {
    const c = p.deck.shift()!;
    if (card(c.code).subtype_code) setAside.push(c);
    else p.hand.push(c);
  }
  p.deck = shuffle(s, [...p.deck, ...setAside]);
}
/** Relic Hunter increases capacity before any threat slots are counted. */
export const accessorySlots = (p: Investigator) =>
  1 + p.assets.filter((a) => a.code === C(96) || a.code === "02157").length;
/** Unlike a held accessory, The Gold Bug cannot be discarded to make room. */
const accessoryBlocked = (p: Investigator, code: string) =>
  card(code).slot === "Accessory" &&
  p.threats.includes(C(98)) &&
  accessorySlots(p) === 1;
export function createGame(
  difficulty: Difficulty = "standard",
  seed = Date.now() >>> 0 || 1,
  investigatorCodes: string[] = [C(4)],
  decks: Record<string, string[]> = {},
  options: { scenarioId?: string; previous?: GameState } = {},
): GameState {
  const scenario = scenarioFor(options);
  if (options.scenarioId && scenario.code !== options.scenarioId)
    throw new Error("Unknown scenario.");
  const previous = options.previous;
  if (
    previous &&
    (previous.status !== "resolution" ||
      nextScenario(previous)?.code !== scenario.code ||
      continuingParty(previous).join() !== investigatorCodes.join() ||
      difficulty !== previous.difficulty)
  )
    throw new Error(
      "Choose the next chapter of the completed case with the same party and difficulty.",
    );
  for (const [code, deck] of Object.entries(decks))
    if (!validCampaignDeck(code, deck))
      throw new Error(
        `The campaign deck for ${card(code)?.name || code} is not legal.`,
      );
  if (
    investigatorCodes.length < 1 ||
    investigatorCodes.length > 3 ||
    new Set(investigatorCodes).size !== investigatorCodes.length ||
    investigatorCodes.some((c) => !STARTER_DECKS[c])
  )
    throw new Error("Choose 1–3 different supported investigators.");
  const s: GameState = {
    version: 3,
    id:
      scenario === CHAPTERS[0]
        ? `case-${seed}`
        : `case-${seed}-${scenario.code}`,
    scenarioId: scenario.code,
    seed: seed || 1,
    nextId: 1,
    difficulty,
    introduction: scenario === CHAPTERS[0] ? "campaign" : "scenario",
    status: "mulligan",
    phase: "investigation",
    round: 1,
    act: 1,
    agenda: 1,
    doom: 0,
    player: {
      code: investigatorCodes[0],
      actions: 3,
      actionsTaken: 0,
      turnEnded: false,
      turnStarted: false,
      mulliganDone: false,
      status: "active",
      flags: {},
      xp: 0,
      physicalTrauma: 0,
      mentalTrauma: 0,
      location: scenario.start,
      resources: 5,
      clues: 0,
      damage: 0,
      horror: 0,
      hand: [],
      deck: [],
      discard: [],
      assets: [],
      threats: [],
    },
    companions: [],
    partyOrder: [...investigatorCodes],
    leadInvestigator: investigatorCodes[0],
    turnInvestigator: investigatorCodes[0],
    locations: scenario.locations.map((code) => ({
      code,
      revealed: code === scenario.start,
      active:
        scenario === CHAPTERS[0] ? code === scenario.start : code !== C(175),
      clues:
        code === scenario.start
          ? locationClues(code, investigatorCodes.length)
          : 0,
      fire: false,
      reduction: 0,
    })),
    enemies: [],
    encounterDeck: [],
    encounterDiscard: [],
    fireSetAside: scenario.fireSetAside,
    flags: {},
    bag: [...BAGS[difficulty]],
    queue: [],
    event: null,
    eventHistory: [],
    eventSerial: 0,
    decision: null,
    test: null,
    log: [],
    error: null,
    victory: [],
    campaign: {
      notes: [],
      ...(previous ? structuredClone(previous.campaign) : {}),
      xp: 0,
      physicalTrauma: 0,
      mentalTrauma: 0,
      result: null,
    },
  };
  if (previous?.discoveries)
    s.discoveries = structuredClone(previous.discoveries);
  if (previous?.campaign.killed?.length) {
    const present = (id: string) => s.partyOrder.includes(id);
    const log = s.campaign;
    if (log.storyCards)
      for (const id of Object.keys(log.storyCards))
        if (!present(id)) delete log.storyCards[id];
    if (log.marked) log.marked = log.marked.filter(present);
    if (log.armitageBearer && !present(log.armitageBearer))
      delete log.armitageBearer;
    if (log.litaBearer && !present(log.litaBearer)) delete log.litaBearer;
  }
  if (scenario !== CHAPTERS[0]) s.bag.push("cultist");
  if (
    ["The Dunwich Legacy", "The Path to Carcosa"].includes(scenario.campaign)
  ) {
    const reference = card(scenario.reference).text || "";
    s.bag = s.bag.filter(
      (token) =>
        !["tablet", "cultist", "elder_thing", "skull"].includes(token) ||
        reference.includes("[" + token + "]"),
    );
  }
  if (scenario.campaign === "The Path to Carcosa") {
    s.campaign.carcosa ??= { doubt: 0, conviction: 0, stranger: 0 };
    s.campaign.storyCards ??= {};
    restoreStranger(s, card(scenario.reference).text || "");
  }
  if (scenario.campaign === "The Dunwich Legacy") {
    const chapter = (s.campaign.dunwich ??= {});
    const tablets = Number(chapter.museumTablets || 0);
    if (Number.isSafeInteger(tablets) && tablets > 0 && tablets <= 8)
      s.bag.push(...Array<string>(tablets).fill("tablet"));
    const rewards = (s.campaign.storyCards ??= {});
    // Browser interlude between the two opening investigations and the museum.
    // Local cards give Armitage's abilities but no campaign-guide instructions.
    if (
      scenario.code === "02118" &&
      previous?.scenarioId === "02062" &&
      !chapter.armitageFate
    ) {
      chapter.armitageFate = chapter.activityDelayed ? "taken" : "safe";
      if (chapter.armitageFate === "safe") {
        const list = (rewards[s.leadInvestigator] ??= []);
        if (!list.includes("02040")) list.push("02040");
        s.campaign.notes.push(
          "Dr. Henry Armitage joined the lead investigator.",
        );
      } else
        s.campaign.notes.push("Armitage was taken before the party returned.");
    }
  }
  s.companions = investigatorCodes
    .slice(1)
    .map((c) => ({ ...structuredClone(s.player), code: c }));
  for (const p of party(s)) {
    const old = previous && party(previous).find((old) => old.code === p.code);
    if (old) {
      p.physicalTrauma = p.damage = old.physicalTrauma;
      p.mentalTrauma = p.horror = old.mentalTrauma;
    }
    const list = decks[p.code];
    if (
      old &&
      !!old.deckList?.includes(COLLECTOR) !== !!list?.includes(COLLECTOR)
    )
      throw new Error(
        "Collector is permanent and may only be added at deck creation.",
      );
    if (list) p.deckList = [...list];
    // Story cards are in addition to the validated deck and its size limit.
    const campaignCards = [
      ...(s.campaign.storyCards?.[p.code] || []).filter(
        (c) => !atPallid(s) || c !== PM.mask,
      ),
      ...(s.campaign.armitageBearer === p.code ? [C(115)] : []),
      ...(s.campaign.litaBearer === p.code ? ["01117"] : []),
      ...(s.campaign.marked?.includes(p.code) ? [C(137)] : []),
    ];
    p.deck = shuffle(
      s,
      [...(list || STARTER_DECKS[p.code]), ...campaignCards].map((c) =>
        instance(s, c),
      ),
    );
    // "Permanent" cards begin the game in play, outside the deck.
    for (const c of p.deck.filter((x) => permanent(x.code)))
      p.assets.push({
        ...c,
        exhausted: false,
        uses: printedUses(c.code),
        damage: 0,
        horror: 0,
      });
    p.deck = p.deck.filter((x) => !permanent(x.code));
    setupDunwichPlayer(s, p);
    setupCarcosaPlayer(p);
    // Another Day, Another Dollar is cumulative and only affects setup.
    p.resources += 2 * p.assets.filter((a) => a.code === C(56)).length;
    // A player choosing Stick to the Plan searches before any cards are visible.
    if (!pendingPlan(p)) drawOpeningHand(s, p);
  }
  s.encounterDeck = shuffle(s, [...scenario.encounterDeck]);
  if (atHouse(s)) setupHouse(s, trainRules);
  if (atExpress(s)) setupExpress(s, trainRules);
  if (atSpace(s)) setupSpace(s, spaceRules);
  if (atCurtain(s)) setupCurtain(s, stageRules);
  if (atOath(s)) setupOath(s, oathRules);
  if (atPallid(s)) setupPallid(s, catacombRules);
  if (s.scenarioId === CAMPUS.scenario) setupActivity(s);
  if (s.scenarioId === MUSEUM.scenario) setupMuseum(s, scholarRules);
  if (s.scenarioId === ALTAR.scenario) setupAltar(s, scholarRules);
  if (s.scenarioId === K.scenario) setupKing(s, scholarRules);
  if (s.scenarioId === ECHO.scenario) setupEchoes(s);
  if (atParis(s)) setupParis(s, parisRules);
  if (atUnseen(s)) setupUnseen(s, hillRules);
  else if (atSentinel(s)) setupSentinel(s, hillRules);
  else if (s.scenarioId === B.scenario) setupRise(s, shoreRules);
  else if (s.scenarioId === DIM.scenario) setupDim(s, dimRules);
  else if (s.scenarioId === "01104") {
    setupGathering(s);
    log(
      s,
      "A locked room and the sound of scratching beneath the boards. Search the Study.",
      "story",
    );
  } else if (s.scenarioId === DEV.scenario) {
    setupDevourer(s, shuffle);
    log(
      s,
      "Find the path to the ritual before the creature stirs beneath Arkham.",
      "story",
    );
  } else if (s.scenarioId === "01120") {
    setupMasks(s, shuffle, spawn);
    log(
      s,
      "The city clock is running. Gather clues to track down the masked conspiracy.",
      "story",
    );
  } else if (s.scenarioId === C(133)) {
    const omit = [
      random(s) < 0.5 ? C(145) : C(146),
      random(s) < 0.5 ? C(147) : C(148),
      s.campaign.campusSaved ? C(155) : C(156),
    ];
    s.locations = s.locations.filter((l) => !omit.includes(l.code));
    s.underAct = [];
    const sites = shuffle(
      s,
      s.locations.filter((l) => l.code !== scenario.start).map((l) => l.code),
    );
    const hidden = shuffle(s, [
      ...SUSPECTS,
      ...(s.campaign.pursuerDefeated ? [] : [C(138)]),
    ]);
    s.underLocations = Object.fromEntries(
      hidden.map((code, i) => [sites[i], code]),
    );
    log(
      s,
      "The trail leads into Arkham. Search the districts for clues and question the suspects.",
      "story",
    );
  } else if (s.scenarioId === C(168)) {
    const tunnels = shuffle(
      s,
      s.locations.filter((l) => TUNNELS.includes(l.code)),
    );
    s.locations.splice(1, tunnels.length, ...tunnels);
    if (s.campaign.stirredUpTrouble) {
      const cultists = shuffle(
        s,
        s.encounterDeck.filter(
          (c) => hasTrait(c, "Cultist") && card(c).type_code === "enemy",
        ),
      );
      for (const [i, c] of cultists.slice(0, partySize(s)).entries()) {
        s.encounterDeck.splice(s.encounterDeck.indexOf(c), 1);
        spawn(s, c, tunnels[i].code);
      }
    }
    log(
      s,
      "The last trail vanishes into a sewer culvert. Find a route to the Underground Cistern.",
      "story",
    );
  } else {
    log(
      s,
      scenario.introduction?.text ||
        "You arrive at Miskatonic University. Your friend is missing. The room is in disarray.",
      "story",
    );
  }
  recordDiscoveries(s);
  return s;
}
/** Campaign decks can be upgraded between chapters without losing a
 * member's trauma, earned story cards, discoveries or campaign records. */
export function continueCampaign(
  previous: GameState,
  decks: Record<string, string[]> = {},
  seed = Date.now() >>> 0 || 1,
) {
  const next = nextScenario(previous);
  if (!next) throw new Error("This was the final chapter.");
  const survivors = continuingParty(previous);
  const lists = Object.fromEntries(
    party(previous)
      .filter((p) => survivors.includes(p.code))
      .map((p) => [
        p.code,
        decks[p.code] || p.deckList || STARTER_DECKS[p.code],
      ]),
  );
  return createGame(previous.difficulty, seed, survivors, lists, {
    scenarioId: next.code,
    previous,
  });
}
/** Dead Ends in hand and Unbroken Web in play each cost 2 experience. */
const xpPenalty = (p: Investigator) =>
  (p.threats.includes(RM.debts) && Number(p.flags.game_hospitalPaid || 0) < 6
    ? 2
    : 0) +
  (p.hand.some((c) => c.code === C(6)) ? 2 : 0) +
  (p.threats.includes("60253") ? 2 : 0);
const defeatedByHorror = (s: GameState, p = s.player) =>
  !s.dim && p.horror >= sanity(s, p);
function checkDefeat(s: GameState) {
  if (s.player.status !== "active") return;
  if (s.player.damage >= health(s) || defeatedByHorror(s)) {
    if (s.player.damage >= health(s) && defeatedByHorror(s)) {
      choice(
        s,
        "Choose trauma",
        "Damage and horror defeated you simultaneously. Choose one type of trauma.",
        [
          option("physical", "Suffer 1 physical trauma", [
            eff("defeat", { source: "physical" }),
          ]),
          option("mental", "Suffer 1 mental trauma", [
            eff("defeat", { source: "mental" }),
          ]),
        ],
      );
      return;
    }
    if (s.player.damage >= health(s)) s.player.physicalTrauma++;
    if (defeatedByHorror(s)) s.player.mentalTrauma++;
    elimination(s, "defeated");
  }
}
function victoryXP(s: GameState) {
  return (
    s.victory.reduce((a, c) => a + (card(c).victory || 0), 0) +
    s.locations
      .filter((l) => l.active && l.revealed && l.clues === 0)
      .reduce((a, l) => a + (card(l.code).victory || 0), 0)
  );
}
/** Complete a Dunwich chapter after recording its own ending and awards. */
function resolveDunwichCard(s: GameState, e: Effect) {
  const p = s.player;
  const here = survivors(s).filter((q) => q.location === p.location);
  const repeat = (source: string, options: Partial<Effect> = {}) =>
    eff("legacyCard", { source, ...options });
  switch (e.source) {
    case "feet": {
      const en = activeEnemy(s, e.id),
        event = playableEvents(p).find((c) => c.code === "02025");
      const sites = moveDestinations(s);
      if (
        !event ||
        en?.location !== p.location ||
        !sites.length ||
        !canPayWindow(s, p, event.code, 1)
      )
        break;
      choice(
        s,
        card(event.code).name,
        `${card(en.code).name} will spawn here. Pay 1 to move first.`,
        [
          ...sites.map((c) =>
            option(c, `Move to ${card(c).name}`, [
              eff("payEvent", { id: event.id, amount: 1 }),
              eff("move", { target: c }),
              eff("finishLimbo", { data: { ids: [event.id] } }),
            ]),
          ),
          option("stay", "Stay here", []),
        ],
      );
      break;
    }
    case "spawnEngage": {
      const en = activeEnemy(s, e.id);
      if (en && en.location === p.location) engageEnemy(s, en, p.code);
      break;
    }
    case "gloved": {
      const a = asset(s, e.id);
      if (!a) break;
      const skills: Skill[] = ["willpower", "intellect", "combat", "agility"];
      if (e.skill) {
        a.chosenSkills = [e.skill, e.target as Skill];
        break;
      }
      choice(s, card(a.code).name, "Choose two base skills to raise to 6.", [
        ...skills.flatMap((one, i) =>
          skills
            .slice(i + 1)
            .map((two) =>
              option(one + "-" + two, one + " and " + two, [
                repeat("gloved", { id: a.id, skill: one, target: two }),
              ]),
            ),
        ),
        option("skip", "Decline", []),
      ]);
      break;
    }
    case "extraSwing":
      if (p.actions > 0) spendActions(s, 1);
      break;
    case "duke": {
      const duke = asset(s, e.id);
      if (!duke || duke.exhausted) break;
      duke.exhausted = true;
      const test = repeat("dukeTest", { id: duke.id });
      const places = moveDestinations(s).filter(
        (c) =>
          c !== X.parlor && !s.locations.find((l) => l.code === c)?.lockedDoor,
      );
      if (!places.length) front(s, test);
      else
        choice(s, "Duke", "Choose where to investigate.", [
          ...(!location(s).lockedDoor && s.player.location !== X.parlor
            ? [option("here", "Investigate here", [test])]
            : []),
          ...places.map((c) =>
            option(c, `Move to ${card(c).name} and investigate`, [
              eff("move", { target: c }),
              test,
            ]),
          ),
        ]);
      break;
    }
    case "dukeTest":
      if (!location(s).lockedDoor && s.player.location !== X.parlor)
        testStart(
          s,
          "investigate",
          "intellect",
          effectiveShroud(location(s)),
          "Investigate with Duke",
          p.location,
          e.id,
        );
      break;
    case "teamwork": {
      const choices = here.flatMap((q) =>
        here
          .filter((to) => to !== q)
          .flatMap((to) => {
            const link = `${card(q.code).name} → ${card(to.code).name}`;
            const give = (id?: string) =>
              repeat("give", {
                id,
                actor: to.code,
                target: to.code,
                code: q.code,
                data: { host: p.code },
              });
            return [
              ...(q.resources
                ? [
                    option(q.code + "-" + to.code, `${link} · 1 resource`, [
                      give(),
                    ]),
                  ]
                : []),
              ...q.assets
                .filter(
                  (a) =>
                    (hasTrait(a.code, "Ally") || hasTrait(a.code, "Item")) &&
                    !a.attachedTo &&
                    !q.assets.some((o) => o.attachedTo === a.id) &&
                    !accessoryBlocked(to, a.code),
                )
                .map((a) =>
                  option(
                    a.id + "-" + to.code,
                    `${link} · ${card(a.code).name}`,
                    [give(a.id)],
                  ),
                ),
            ];
          }),
      );
      if (choices.length)
        choice(
          s,
          "Teamwork",
          "Pass resources or trade an Ally or Item. Keep its counters and exhaustion.",
          [...choices, option("done", "Finish trading", [])],
        );
      break;
    }
    case "give": {
      const from = here.find((q) => q.code === e.code),
        to = here.find((q) => q.code === e.target);
      if (!from || !to) break;
      if (!e.id) {
        if (from.resources > 0) {
          from.resources--;
          to.resources++;
        }
      } else {
        const index = from.assets.findIndex((a) => a.id === e.id);
        if (index < 0) break;
        const a = from.assets[index];
        if (makeRoom(s, a.code, e)) break;
        from.assets.splice(index, 1);
        to.assets.push(a);
      }
      front(s, repeat("teamwork", { actor: String(e.data?.host) }));
      break;
    }
    case "shortcut": {
      const choices = here.flatMap((q) =>
        moveDestinations({
          ...s,
          player: q,
          companions: party(s).filter((o) => o !== q),
        }).map((to) =>
          option(q.code + "-" + to, `${card(q.code).name} → ${card(to).name}`, [
            eff("move", { actor: q.code, target: to }),
          ]),
        ),
      );
      if (choices.length)
        choice(
          s,
          "Shortcut",
          "Move one investigator to a connecting location.",
          choices,
        );
      break;
    }
    case "answers": {
      const targets = availableConnections(s).filter(
        (c) => s.locations.find((l) => l.code === c)?.clues,
      );
      if (targets.length)
        choice(
          s,
          "Seeking Answers",
          "Discover a clue at a connecting location.",
          targets.map((c) =>
            option(c, card(c).name, [
              eff("discover", { target: c, amount: e.amount }),
            ]),
          ),
        );
      break;
    }
    case "heal": {
      const a = asset(s, e.id);
      if (!a || a.uses <= 0) break;
      const targets = here.filter((q) => q.horror);
      if (!targets.length) break;
      a.uses--;
      choice(
        s,
        card(a.code).name,
        "Choose an investigator at your location.",
        targets.map((q) =>
          option(q.code, card(q.code).name, [
            eff("heal", { actor: q.code, horror: 1 }),
            ...(a.code === "02024"
              ? [
                  eff("test", {
                    actor: q.code,
                    title: "Liquid Courage",
                    source: a.code,
                    skill: "willpower",
                    difficulty: 2,
                  }),
                ]
              : []),
          ]),
        ),
      );
      break;
    }
    case "hired": {
      const a = asset(s, e.id);
      if (!a) break;
      const discard = eff("discardAsset", { id: a.id });
      if (!p.resources) front(s, discard);
      else
        choice(s, "Hired Muscle", "Pay 1 resource to keep the ally in play.", [
          option("keep", "Spend 1 resource", [repeat("pay")]),
          option("discard", "Discard Hired Muscle", [discard]),
        ]);
      break;
    }
    case "pay":
      spend(s, 1);
      break;
    case "bait": {
      const en = activeEnemy(s, e.id);
      if (!en || hasTrait(en.code, "Elite") || immune(en.code)) break;
      const links = availableConnections(s, en.location);
      if (links.length)
        choice(
          s,
          "Bait and Switch",
          "Move the evaded enemy.",
          links.map((c) =>
            option(c, card(c).name, [repeat("push", { id: en.id, target: c })]),
          ),
        );
      break;
    }
    case "push": {
      const en = activeEnemy(s, e.id);
      if (!en || barricaded(s, en, e.target!)) break;
      en.location = e.target!;
      enemyEntered(s, e.target!, en.id);
      break;
    }
  }
}
function finishChapter(s: GameState) {
  const earned = victoryXP(s);
  for (const p of party(s)) {
    if (p.threats.includes("12003")) p.physicalTrauma++;
    p.xp = Math.max(0, earned - Number(p.flags.game_xpPenalty ?? xpPenalty(p)));
  }
  s.campaign.xp = s.player.xp;
  s.campaign.physicalTrauma = s.player.physicalTrauma;
  s.campaign.mentalTrauma = s.player.mentalTrauma;
  log(s, s.campaign.notes.at(-1) || "The investigation is over.", "story");
}
function finish(s: GameState, result: string) {
  finishScenario(s, result);
  delete s.rewind;
  for (const p of party(s))
    if (p.assets.some((a) => a.code === "03308")) {
      if (p.status === "defeated") {
        if (!(s.campaign.killed ??= []).includes(p.code))
          s.campaign.killed.push(p.code);
        s.campaign.notes.push(
          card(p.code).name + " was killed by Charon’s Obol.",
        );
      } else if (!s.campaign.killed?.includes(p.code)) {
        p.xp += 2;
        s.campaign.notes.push(
          card(p.code).name + " earned 2 additional XP from Charon’s Obol.",
        );
      }
    }
  s.campaign.xp = s.player.xp;
}
function finishScenario(s: GameState, result: string) {
  delete s.quick;
  delete s.window;
  s.resolutionDepth = 0;
  leaveLimbo(
    s,
    (s.limbo || []).map((c) => c.id),
  );
  delete s.peril;
  s.queuedTests = [];
  s.testInProgress = false;
  s.status = "resolution";
  s.test = null;
  s.decision = null;
  s.queue = [];
  s.campaign.result = result;
  for (const p of party(s)) carcosaEnd(s, p);
  if (atHouse(s)) {
    for (const p of party(s)) {
      resolveCoverUp(s, p);
      dunwichTrauma(s, p);
    }
    finishHouse(s, result);
    return finishChapter(s);
  }
  for (const p of party(s)) {
    resolveCoverUp(s, p);
    dunwichTrauma(s, p);
  }
  if (atExpress(s)) {
    finishExpress(s, result);
    return finishChapter(s);
  }
  if (atSpace(s)) {
    finishSpace(s, result);
    return finishChapter(s);
  }
  if (atCurtain(s)) {
    finishCurtain(s, result);
    return finishChapter(s);
  }
  if (s.oath) {
    finishOath(s);
    return finishChapter(s);
  }
  if (s.catacombs) {
    finishPallid(s, result);
    return finishChapter(s);
  }
  if (atParis(s)) {
    finishParis(s, result);
    return finishChapter(s);
  }
  if (s.echoes) {
    finishEchoes(s, result);
    return finishChapter(s);
  }
  if (s.king) {
    finishKing(s, result);
    return finishChapter(s);
  }
  if (s.altar) {
    finishAltar(s, result);
    return finishChapter(s);
  }
  if (s.museum) {
    finishMuseum(s, result, scholarRules);
    return finishChapter(s);
  }
  if (s.dim) {
    finishDim(s, result);
    return finishChapter(s);
  }
  if (s.rise) {
    finishRise(s, result);
    return finishChapter(s);
  }
  if (atSentinel(s)) {
    finishSentinel(s, result);
    return finishChapter(s);
  }
  if (atUnseen(s)) {
    finishUnseen(s, result);
    return finishChapter(s);
  }
  if (s.scenarioId === CAMPUS.scenario) {
    finishActivity(s, result);
    return finishChapter(s);
  }
  if (s.scenarioId === DEV.scenario) {
    finishDevourer(s, result, victoryXP(s), xpPenalty);
    log(s, s.campaign.notes.at(-1)!, "story");
    return;
  }
  if (s.scenarioId === "01120") {
    finishMasks(s, result, victoryXP(s), xpPenalty);
    log(s, s.campaign.notes.at(-1)!, "story");
    return;
  }
  if (s.scenarioId === "01104") {
    finishGathering(s, result, victoryXP(s), xpPenalty);
    log(s, s.campaign.notes.at(-1)!, "story");
    return;
  }
  if (s.scenarioId === C(133) || s.scenarioId === C(168)) {
    const smoke = s.scenarioId === C(133);
    // The supplied card files specify the objectives but omit the campaign
    // guide resolutions. These outcomes are the browser campaign adaptation.
    const leads = s.underAct || [];
    if (smoke) {
      s.campaign.leads = [...leads];
      s.campaign.stirredUpTrouble = s.victory.some((c) => SUSPECTS.includes(c));
      s.campaign.notes.push(
        `The investigators followed ${leads.length} leads in Arkham.`,
      );
      if (s.campaign.stirredUpTrouble)
        s.campaign.notes.push("The investigators stirred up trouble.");
      if (result === "smokeR1")
        s.campaign.notes.push(
          "The investigators traced the ritual to the sewers.",
        );
    } else {
      if (result === "queenLost" || result === "queenR3") {
        const killed = party(s).filter(
          (p) => result === "queenLost" || p.status !== "resigned",
        );
        s.campaign.killed = killed.map((p) => p.code);
        for (const p of killed) {
          p.status = "defeated";
          p.turnEnded = true;
          s.campaign.notes.push(`${card(p.code).name} was killed.`);
        }
      }
      s.campaign.notes.push(
        result === "queenR1"
          ? "Elokoss was defeated."
          : result === "queenR2"
            ? "The investigators interrupted the ritual."
            : result === "queenR3"
              ? "The investigators flooded the sewers."
              : "The ritual was completed.",
      );
    }
    const earned =
      victoryXP(s) + leads.reduce((n, c) => n + (card(c).victory || 0), 0);
    for (const p of party(s)) {
      p.xp = Math.max(
        0,
        earned - Number(p.flags.game_xpPenalty ?? xpPenalty(p)),
      );
      if (p.threats.includes(C(3))) p.physicalTrauma++;
    }
    s.campaign.xp = s.player.xp;
    s.campaign.physicalTrauma = s.player.physicalTrauma;
    s.campaign.mentalTrauma = s.player.mentalTrauma;
    log(s, s.campaign.notes.at(-1)!, "story");
    return;
  }
  const success = result === "saved" || result === "pursuer";
  s.campaign.pursuerDefeated = success;
  s.campaign.campusSaved = result === "saved";
  if (!success) delete s.campaign.armitageBearer;
  const earned =
    victoryXP(s) + (success ? 3 : 2) + (result === "saved" ? 1 : 0);
  const bearer =
    party(s).find((p) => p.code === s.campaign.armitageBearer) ||
    party(s).find((p) => p.assets.some((a) => a.code === C(115))) ||
    s.player;
  for (const p of party(s)) {
    const penalty = p.flags.game_xpPenalty ?? xpPenalty(p);
    p.xp = Math.max(0, earned - Number(penalty));
    // In Harm's Way: "When the game ends: Suffer 1 physical trauma." An
    // investigator eliminated earlier already resolved it and has an empty
    // threat area; the final agenda defeats investigators without that step.
    if (p.threats.includes(C(3))) p.physicalTrauma++;
    if (result === "saved") p.physicalTrauma++;
    else p.mentalTrauma++;
  }
  s.campaign.xp = s.player.xp;
  s.campaign.physicalTrauma = s.player.physicalTrauma;
  s.campaign.mentalTrauma = s.player.mentalTrauma;
  if (success) {
    s.campaign.armitageBearer = bearer.code;
    s.campaign.notes.push(
      "The investigators defeated their masked pursuer.",
      `${card(bearer.code).name} is the bearer of Dr. Henry Armitage.`,
    );
  }
  s.campaign.notes.push(
    result === "saved"
      ? "The investigators saved Miskatonic University."
      : "Miskatonic University burned.",
  );
  log(
    s,
    result === "saved"
      ? "The university is saved. The investigation will continue."
      : "Smoke rises over Miskatonic. This night will stay with you.",
    "story",
  );
}
function discardEnemy(
  s: GameState,
  e: Enemy,
  defeated = false,
  credit = true,
  collect?: TimingGroup[],
) {
  if (s.dim && (e.code === T.mask || isHastur(e.code))) return;
  const keptMask =
    e.code === T.mask && strangerLeaves(s, e, defeated, stageRules);
  if (!keptMask) s.enemies = s.enemies.filter((x) => x.id !== e.id);
  if (
    defeated &&
    credit &&
    !e.blanked &&
    [CC.agent, CC.fanatic].includes(e.code) &&
    e.clues
  )
    s.player.clues += e.clues;
  for (const p of party(s))
    if (p.flags["game_smite_" + e.id]) {
      delete p.flags["game_smite_" + e.id];
      p.threats = p.threats.filter((c) => c !== DW.smite);
      p.discard.push(instance(s, DW.smite));
    }
  if (e.alteredBeasts)
    s.encounterDiscard.push(...Array<string>(e.alteredBeasts).fill(DE.altered));
  if (e.towering)
    s.encounterDiscard.push(...Array<string>(e.towering).fill(U.tower));
  if (defeated && e.code === CI.thing && !e.blanked && e.owner) {
    const owner = party(s).find((p) => p.code === e.owner)!;
    owner.deck.push({ id: e.id, code: e.code });
    shuffle(s, owner.deck);
    log(s, "The Thing That Follows returns to its bearer’s deck.");
    return;
  }
  if (defeated && POSSESSED.includes(e.code)) recordVip(s, e.code);
  if (e.code === T.mask && (keptMask || !e.owner)) {
    /* set aside instead of discarding a scenario copy */
  } else if (defeated && (card(e.code).victory || POSSESSED.includes(e.code))) {
    if (e.code === U.brood || !s.victory.includes(e.code))
      s.victory.push(e.code);
    if (e.code === T.emissary) curtainEmissary(s, stageRules);
  } else if (e.owner)
    party(s)
      .find((p) => p.code === e.owner)
      ?.discard.push({ id: e.id, code: e.code });
  else if (!horrorLeaves(s, e, scholarRules)) s.encounterDiscard.push(e.code);
  if (!defeated) return;
  log(s, `${card(e.code).name} is defeated.`, "good");
  const follow: TimingGroup[] = [];
  if (s.catacombs && s.act === 2 && e.code === PM.mask)
    follow.push(
      group(
        "The Path is Barred · the stranger is defeated",
        [pallidEffect("defeated", { actor: "scenario" })],
        0,
      ),
    );
  if (
    credit &&
    e.location === O.lobbyDraw &&
    s.player.location === e.location &&
    hasTrait(e.code, "Possessed")
  )
    follow.push(
      group("Western Patient Wing · draw 1 card", [
        eff("optionalDraw", { title: "Asylum Halls" }),
      ]),
    );
  if (credit && printedInvestigator(s) === CI.yorick && !s.player.flags.yorick)
    follow.push(
      group("William Yorick · play an asset", [
        person("yorick", { actor: s.player.code }),
      ]),
    );
  if (!e.owner && !hasTrait(e.code, "Elite"))
    for (const p of survivors(s).filter(
      (p) => p.location === e.location && !voices(p),
    ))
      for (const c of p.hand.filter((c) => c.code === CI.bury))
        follow.push(
          group("Bury Them Deep", [
            person("bury", { actor: p.code, id: c.id, code: e.code }),
          ]),
        );
  if (e.code === S.yog && s.agenda === 4)
    follow.push(
      group(
        "The End of All Things · Yog-Sothoth defeated",
        [eff("finish", { actor: "scenario", source: "lostR3" })],
        0,
      ),
    );
  if (e.code === U.brood && checkBroods(s))
    follow.push(
      group(
        "They Must Be Destroyed! · all Brood defeated",
        [eff("finish", { actor: "scenario", source: "unseenR2" })],
        0,
      ),
    );
  if (e.code === ECHO.oath)
    follow.push(
      group(
        "Possessed Oathspeaker · defeated",
        [eff("finish", { actor: "scenario", source: "echoesR3" })],
        0,
      ),
    );
  if (e.code === ALTAR.silas && s.act === 2)
    follow.push(
      group(
        "Silas Bishop · the creature falls",
        [eff("finish", { actor: "scenario", source: "altarR1" })],
        0,
      ),
    );
  if (e.code === ALTAR.servant && !e.blanked && credit)
    follow.push(
      group("Servant of Many Mouths · discover a clue", [
        eff("altar", { source: "findClue", actor: s.player.code }),
      ]),
    );
  if (e.code === CAMPUS.experiment && defeated)
    follow.push(
      group(
        "The Experiment · the beast's death",
        [
          eff("activity", {
            source: "finish",
            actor: "scenario",
            target: "activityR3",
          }),
        ],
        0,
      ),
    );
  if (devourerAwake(s) && e.code === DEV.boss)
    follow.push(
      group(
        "The Devourer Below · objective",
        [
          eff("devourer", {
            source: "victory",
            actor: "scenario",
            code: DEV.boss,
          }),
        ],
        0,
      ),
    );
  if (s.scenarioId === MASK.scenario && MASKS_UNIQUE.includes(e.code))
    follow.push(
      group(
        "Uncovering the Conspiracy · check the objective",
        [eff("masks", { actor: "scenario", source: "check", code: MASK.act })],
        0,
      ),
    );
  if (s.scenarioId === GATHERING.code && e.code === PRIEST && s.act === 3)
    follow.push(
      group(
        "What Have You Done? · decide the fate of the house",
        [
          eff("gathering", {
            source: "house",
            actor: s.leadInvestigator,
            code: "01110",
          }),
        ],
        0,
      ),
    );
  // Servant of Flame checks the objective after its forced Codex entry.
  if (s.scenarioId === C(133) && e.code !== C(138) && hasTrait(e.code, "Elite"))
    follow.push(
      group(
        "Augurs of Flame · check the objective",
        [eff("checkAugurs", { actor: "scenario" })],
        0,
      ),
    );
  if (elokoss(e.code))
    follow.push(
      group(
        "Elokoss · objective",
        [eff("finish", { actor: "scenario", source: "queenR1" })],
        0,
      ),
    );
  if (e.code === C(138) || e.code === C(180))
    follow.push(
      group(
        "Servant of Flame · Codex Φ",
        [eff("servantCodex", { actor: "scenario", code: e.code })],
        0,
      ),
    );
  if (!e.blanked && e.code === C(123))
    follow.push(
      group(
        "Bystander · Doomed",
        [eff("doom", { amount: 1, actor: s.leadInvestigator })],
        0,
      ),
    );
  if (!e.blanked && (e.code === C(132) || e.code === Z.goat))
    follow.push(
      group(
        `${card(e.code).name} · horror`,
        [
          eff("damageGroup", {
            actor: "scenario",
            data: {
              effects: survivors(s)
                .filter((p) => p.location === e.location)
                .map((p) => eff("damage", { horror: 1, actor: p.code })),
            },
          }),
        ],
        0,
      ),
    );
  if (e.code === C(114) && s.act === 4)
    follow.push(group("The Experiment · objective", [eff("victory")], 0));
  const logan = has(s, C(18));
  if (credit && logan && !logan.exhausted)
    follow.push(
      group("Logan Hastings", [
        eff("logan", { id: logan.id, actor: s.player.code }),
      ]),
    );
  if (credit) {
    if (
      hasTrait(e.code, "Monster") &&
      card(e.code).enemy_horror &&
      canPayWindow(s, s.player, F.bleeds, 1) &&
      survivors(s).some((q) => q.location === s.player.location && q.horror > 0)
    )
      follow.push(
        group("If it bleeds… · heal horror", [
          fieldEffect("bleeds", {
            code: F.bleeds,
            actor: s.player.code,
            amount: card(e.code).enemy_horror!,
          }),
        ]),
      );
    for (const a of s.player.assets.filter(
      (a) =>
        a.code === H.morgan && !a.exhausted && !allyBlanked(s.player, a.code),
    ))
      follow.push(
        group("Dr. Francis Morgan · draw 1 card", [
          eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
        ]),
      );
    if (printedInvestigator(s) === "01001")
      follow.push(
        group("Roland Banks · discover 1 clue", [
          eff("originalReaction", { code: "01001", actor: s.player.code }),
        ]),
      );
    if (insightPlays(s, s.player, "01022").length)
      follow.push(
        group("Evidence! · discover 1 clue", [
          eff("discoverEvent", { code: "01022", actor: s.player.code }),
        ]),
      );
    // Evidence! (1) counts printed health, including enemies already wounded
    // when defeated. The turn may belong to a different investigator.
    if (s.phase === "investigation")
      s.player.flags.evidenceHealth =
        Number(s.player.flags.evidenceHealth || 0) + enemyHealth(s, e);
    // Boxing Gloves and Grete Wagner: "After you defeat an enemy".
    for (const a of s.player.assets)
      if (
        !allyBlanked(s.player, a.code) &&
        ["60105", "60107", "60127", "60128"].includes(a.code) &&
        !a.exhausted
      )
        follow.push(
          group(card(a.code).name, [
            eff("defeatReward", { actor: s.player.code, id: a.id }),
          ]),
        );
    // Glory: "Play after you defeat an enemy."
    follow.push(
      group("Glory · draw 2 cards", [eff("glory", { actor: s.player.code })]),
      group("Evidence! · discover clues", [
        eff("discoverEvent", { actor: s.player.code, code: "60120" }),
      ]),
    );
  }
  // Autopsy Report: "After an enemy at your location is defeated, exhaust
  // Autopsy Report: Investigate. You get +X [intellect] for this
  // investigation, where X is the defeated enemy's printed health (to a
  // maximum of +5)."
  for (const p of survivors(s))
    if (p.location === e.location)
      for (const a of p.assets)
        if (a.code === "60276" && !a.exhausted)
          follow.push(
            group(`Autopsy Report · ${card(p.code).name}`, [
              eff("autopsy", {
                actor: p.code,
                id: a.id,
                amount: Math.min(5, card(e.code).health || 0),
              }),
            ]),
          );
  // Field Dressing: "Play after a Creature or Monster enemy at your location
  // is defeated."
  if (hasTrait(e.code, "Creature") || hasTrait(e.code, "Monster"))
    for (const p of survivors(s))
      if (
        p.location === e.location &&
        playableEvents(p).some((c) => c.code === "60571")
      )
        follow.push(
          group(`Field Dressing · ${card(p.code).name}`, [
            eff("fieldDressing", { actor: p.code }),
          ]),
        );
  // Bounty: "Play after an enemy at your location is defeated."
  for (const p of survivors(s))
    if (p.location === e.location && p.hand.some((c) => c.code === "60161"))
      follow.push(
        group(`Bounty · ${card(p.code).name}`, [
          eff("bounty", { actor: p.code, code: e.code }),
        ]),
      );
  if (collect) collect.push(...follow);
  else ordered(s, "Choose defeat effect order", follow, s.leadInvestigator);
}
/** Cho's once-per-phase bonus applies to both event fights and direct
 * damage events. Do not spend it on Tommy Malloy or a lethal hit. */
export const protectedByFire = (s: GameState, en: Enemy) =>
  s.scenarioId === C(168) &&
  s.agenda < 3 &&
  !!s.locations.find((l) => l.code === en.location)?.fire;
function canAddChoDamage(s: GameState, en: Enemy, damage: number) {
  return (
    printedInvestigator(s) === "60101" &&
    !s.player.flags[`nathaniel_${s.phase}`] &&
    (en.blanked || en.code !== "60103") &&
    !protectedByFire(s, en) &&
    !immune(en.code) &&
    enemyHealth(s, en) - en.damage > damage
  );
}
function enemyDamage(
  s: GameState,
  id: string,
  n: number,
  credit = true,
  collect?: TimingGroup[],
  formula = false,
  attackDamage = false,
  damageCode?: string,
) {
  const e = activeEnemy(s, id);
  if (!e || n <= 0) return;
  if (
    s.dim &&
    e.code === DIM.yellow &&
    card(damageCode || "")?.type_code !== "story"
  ) {
    log(s, "Only a story can deal damage to the King in Yellow.");
    return;
  }
  if (
    attackDamage &&
    e.code === PM.specter &&
    e.exhausted &&
    !e.blanked &&
    --n <= 0
  )
    return;
  if (poltergeistBlocked(e, damageCode)) {
    log(
      s,
      "Poltergeist resists damage except from a Spell, Relic or encounter card.",
    );
    return;
  }
  if (e.code === ECHO.oath && !e.blanked && s.act < 3) return;
  if (againstOrganist(e)) return;
  if (hiddenBrood(e) && !formula) {
    log(s, "The Brood can only be damaged using Esoteric Formula.");
    return;
  }
  if (protectedByFire(s, e)) {
    log(s, `Fire! prevents damage to ${card(e.code).name}.`);
    return;
  }
  // Tommy Malloy: "When Tommy Malloy would take any amount of damage: Reduce
  // that amount to 1."
  if (!e.blanked && e.code === "60103" && n > 1) {
    n = 1;
    log(s, "Tommy Malloy takes only 1 damage.", "bad");
  }
  const left = enemyHealth(s, e) - e.damage;
  e.damage += n;
  const triggers: TimingGroup[] = [];
  if (credit && !attackDamage && !e.blanked && e.code === POSSESSED[2])
    triggers.push(
      group(
        "Ishimaru Haruko · draw an encounter",
        [eff("encounter", { actor: s.player.code })],
        1,
      ),
    );
  if (credit && houseAloof(s, e.code))
    triggers.push(
      group(
        "The Clover Club · immediately advance the agenda",
        [houseEffect("alarm", { code: H.club, actor: "scenario" })],
        0,
      ),
    );
  // Apply once per hit, even if this hit defeats the Knight. The resulting
  // point is scenario damage subject to the same prevention as any other hit.
  if (!e.blanked && e.code === C(177)) {
    const queen = s.enemies.find((en) => elokoss(en.code));
    if (queen) {
      log(s, "Queen's Knight deals 1 damage to Elokoss.");
      enemyDamage(s, queen.id, 1, false, triggers);
    }
  }
  // Self-Destructive: "Forced - When you deal 1 or more damage to an enemy:
  // Take 1 damage."
  if (credit && n > 0 && s.player.threats.includes("60104"))
    triggers.push(
      group(
        "Self-Destructive · take 1 damage",
        [eff("damage", { damage: 1, actor: s.player.code, source: "60104" })],
        1,
      ),
    );
  // Relentless: "When you deal excess damage to an enemy, exhaust
  // Relentless: Place that excess damage on Relentless."
  // The excess is placed on one Relentless only.
  const relentless = s.player.assets.find(
    (x) => x.code === "60109" && !x.exhausted,
  );
  if (credit && n > left && relentless)
    triggers.push(
      group("Relentless · keep the excess damage", [
        eff("relentless", {
          actor: s.player.code,
          id: relentless.id,
          amount: n - left,
        }),
      ]),
    );
  if (credit && n > 0 && s.player.threats.includes(C(3))) {
    s.player.flags.game_harmsWay =
      Number(s.player.flags.game_harmsWay || 0) + 1;
    if (Number(s.player.flags.game_harmsWay) >= 3) {
      s.player.threats = s.player.threats.filter((c) => c !== C(3));
      s.player.discard.push(instance(s, C(3)));
      // The discarded card keeps no damage. If the deck is reshuffled and the
      // weakness is drawn again, it must start from zero, not discard itself
      // after the first hit.
      delete s.player.flags.game_harmsWay;
    }
    triggers.push(
      group(
        "In Harm’s Way",
        [eff("damage", { damage: 1, actor: s.player.code, source: C(3) })],
        1,
      ),
    );
  }
  if (
    s.dim &&
    e.code === T.mask &&
    s.dim.version === 3 &&
    e.damage >= enemyHealth(s, e)
  )
    front(s, dim("kingDamage", { actor: "scenario" }));
  else if (e.damage >= enemyHealth(s, e))
    discardEnemy(s, e, true, credit, triggers);
  if (collect) collect.push(...triggers);
  else ordered(s, "Choose damage effect order", triggers, s.leadInvestigator);
}
function exile(s: GameState, p: Investigator, c: Instance) {
  (p.exiled ||= []).push({ id: c.id, code: c.code });
  log(s, `${card(p.code).name} exiles ${card(c.code).name}.`, "bad");
}
function discardAsset(
  s: GameState,
  id: string,
  defeated = false,
  collect?: TimingGroup[],
) {
  const owner = party(s).find((p) => p.assets.some((a) => a.id === id));
  const a = owner?.assets.find((a) => a.id === id);
  if (
    !a ||
    permanent(a.code) ||
    [CI.sophie, CI.ruin, DIM.pallid].includes(a.code)
  )
    return;
  owner!.assets = owner!.assets.filter((x) => x.id !== id);
  if (a.code === "03315") discardTop(s, owner!, 10);
  if (
    defeated &&
    ((a.code === "60520" && a.horror >= card(a.code).sanity!) ||
      (a.code === "60521" && a.damage >= card(a.code).health!))
  ) {
    exile(s, owner!, a);
  } else if (a.code === X.passenger) {
    losePassenger(s, trainRules, allyBlanked(owner!, a.code));
  } else if (card(a.code).encounter_code) {
    // A story asset belongs to the scenario, not to the investigator who
    // controls it. It never enters a player's discard pile, where a reshuffle
    // would deal it back as an ordinary card. It is set aside, out of play;
    // the resolution still chooses its campaign bearer.
    log(
      s,
      `${card(a.code).name} ${defeated ? "is defeated" : "is discarded"} and set aside, out of play.`,
    );
  } else {
    discardFromPlay(
      party(s).find((q) => q.code === a.borrowedFrom) || owner!,
      a,
    );
    log(
      s,
      `${card(a.code).name} ${defeated ? "is defeated" : "is discarded"}.`,
    );
  }
  releaseSealed(s, a);
  // University Archivist and Arcane Enlightenment give a Tome hand slot.
  if (["60260", "60205", "60181", "01008", F.bandolier].includes(a.code))
    handSlotCheck(s, owner!);
  // Familiar Spirit leaving play: its Spell slot is gone.
  if (a.code === "60410" || a.code === RM.shadows) {
    const held = owner!.assets.find(
      (x) => card(x.code).slot?.replace(/ x\d+$/, "") === "Arcane",
    );
    if (held)
      front(s, eff("checkSlots", { actor: owner!.code, code: held.code }));
  }
  if (
    defeated &&
    [C(16), C(27), F.xavier].includes(a.code) &&
    !allyBlanked(owner!, a.code) &&
    s.enemies.some((e) => e.location === owner!.location && !immune(e.code))
  ) {
    const g = group(`${card(a.code).name} · ${card(owner!.code).name}`, [
      eff("bodyguard", { actor: owner!.code, code: a.code }),
    ]);
    if (collect) collect.push(g);
    else ordered(s, "Choose reaction order", [g]);
  }
  if (defeated && a.code === "60157" && !allyBlanked(owner!, a.code)) {
    const g = group(`Rookie Cop · ${card(owner!.code).name}`, [
      eff("rookieCop", { actor: owner!.code }),
    ]);
    if (collect) collect.push(g);
    else ordered(s, "Choose reaction order", [g]);
  }
}
function testStart(
  s: GameState,
  kind: string,
  skill: Skill,
  difficulty: number,
  title: string,
  target?: string,
  source?: string,
  bonus = 0,
  autoSuccess = false,
) {
  // Called by the Mists: "Forced - After you initiate a skill test with a
  // difficulty of 4 or higher: Take 1 damage."
  if (kind === "investigate")
    skill = WOODS_SKILL[target || s.player.location] || skill;
  if (kind === "investigate" && (target || s.player.location) === O.yard)
    difficulty += s.player.horror;
  if (kind === "investigate" && (target || s.player.location) === PM.crypt)
    skill = "willpower";
  if (kind === "fight" && target)
    difficulty = Math.max(0, difficulty - consumeExpose(s, target));
  if (kind === "parley" && has(s, "02272"))
    difficulty = Math.max(0, difficulty - 2);
  if (
    s.rise &&
    s.player.location === B.northEasier &&
    s.rise.tide > s.rise.ritual
  )
    difficulty = Math.max(0, difficulty - 1);
  const originalDifficulty = difficulty;
  if (ownTurn(s) && !autoSuccess) {
    const learners = s.player.assets.filter((a) => a.code === "60530").length;
    if (s.player.actionsTaken === 0 || s.player.flags.firstActionUnderway)
      difficulty += learners;
    else if (s.player.actionsTaken >= 3) difficulty -= learners;
  }
  const mists =
    !autoSuccess && difficulty >= 4 && s.player.threats.includes("60503");
  const patient = kind === "fight" && activeEnemy(s, target);
  const startEffects: Effect[] = [];
  if (kind === "investigate" && (target || s.player.location) === PM.bone) {
    s.player.flags.boneSlot = true;
    const held = s.player.assets.find((a) =>
      card(a.code).slot?.startsWith("Hand"),
    );
    if (held) startEffects.push(eff("checkSlots", { code: held.code }));
  }
  if (mists) startEffects.push(eff("damage", { damage: 1, source: "60503" }));
  if (patient && patient.code === O.patient && !patient.blanked)
    startEffects.push(eff("damage", { horror: 1, source: O.patient }));
  // On the Beat: "Until the end of your turn, you get +3 skill value while
  // investigating or parleying."
  if (["investigate", "parley"].includes(kind) && s.player.flags.onTheBeat)
    bonus += 3 * Number(s.player.flags.onTheBeat);
  // The Red Clock: "you get +4 skill value for your next skill test." Like
  // Experimental Psychology it is not part of the test's initial bonus, so a
  // retest does not get it again.
  const clock = Number(s.player.flags.game_redClock || 0);
  if (clock) {
    delete s.player.flags.game_redClock;
    log(s, `The Red Clock: +${clock} skill value for this test.`);
  }
  // Experimental Psychology: "That investigator gets +2 skill value to their
  // next skill test this round."
  const boosted = Number(s.player.flags.psych || 0);
  const narrowEscape = Number(s.player.flags.narrowEscape || 0);
  if (narrowEscape) delete s.player.flags.narrowEscape;
  const fieldwork = Number(s.player.flags["fieldwork_" + s.phase] || 0);
  if (fieldwork) delete s.player.flags["fieldwork_" + s.phase];
  if (boosted) {
    delete s.player.flags.psych;
    log(s, `Experimental Psychology: +${boosted} skill value for this test.`);
  }
  const test: Test = {
    kind,
    skill,
    difficulty: autoSuccess ? 0 : Math.max(0, difficulty),
    ...(originalDifficulty !== difficulty ? { originalDifficulty } : {}),
    ...(autoSuccess ? { autoSuccess: true } : {}),
    title,
    target,
    source,
    base: stats(s, skill, kind, investigatingAt(s, source, target), source),
    bonus: bonus + boosted + clock + fieldwork + narrowEscape,
    initial: bonus,
    committed: [] as string[],
    stage: "commit",
    tokens: [],
    modifier: 0,
  };
  if (patient && forbidsAttack(s.player, patient)) {
    log(s, "Gift of Madness (Pity) prevents attacking Possessed enemies.");
    return test;
  }
  if (
    kind === "fight" &&
    hiddenBrood(activeEnemy(s, target)) &&
    asset(s, source)?.code !== U.formula
  ) {
    log(s, "Only Esoteric Formula can attack the Brood.");
    return test;
  }
  if (s.testInProgress) {
    (s.queuedTests ||= []).push({ actor: s.player.code, test });
    if (startEffects.length) front(s, ...startEffects);
  } else if (startEffects.length) {
    // Called by the Mists: the damage comes as the test begins, before cards
    // are committed. The test opens right after it.
    s.testInProgress = true;
    (s.queuedTests ||= []).unshift({ actor: s.player.code, test });
    front(s, ...startEffects, eff("queuedTest", { actor: "scenario" }));
  } else {
    s.testInProgress = true;
    beginCommit(s, test);
  }
  return test;
}
function beginCommit(s: GameState, test: Test, selected?: Skill) {
  if (
    !selected &&
    s.player.flags.useIntellect &&
    ["combat", "agility"].includes(test.skill)
  ) {
    const choiceOf = (skill: Skill) =>
      option(skill, `Test ${skill} (${stats(s, skill, test.kind)})`, [
        eff("chooseMind", { skill, data: { test } }),
      ]);
    choice(
      s,
      "Mind over Matter",
      `${test.title} · choose which skill to test.`,
      [choiceOf("intellect"), choiceOf(test.skill)],
    );
    return;
  }
  if (selected) {
    test.skill = selected;
    test.base = stats(s, selected, test.kind, s.player, test.source);
  }
  forceArrogance(s, test);
  openWindow(s, {
    timing: "beforeCommit",
    title: "Before committing cards",
    actor: s.player.code,
    test,
  });
}
/** "A [skull], [cultist], [tablet], [elder_thing], or [auto_fail] symbol". */
const BAD_SYMBOLS = new Set([
  "skull",
  "cultist",
  "tablet",
  "elder_thing",
  "auto_fail",
]);
/** Dark Future: "You cannot cancel or ignore [elder_sign], [skull],
 * [cultist], [tablet], [elder_thing], and [auto_fail] tokens." */
const cannotCancel = (p: Investigator | undefined, token: string) =>
  !!p?.threats.includes("60403") && CHAOS_SYMBOLS.has(token);
/** Nihilism: "Forced - After you reveal, cancel, or ignore an [auto_fail]
 * token: Take 1 damage and 1 horror." */
function nihilism(s: GameState, who: Investigator, tokens: string[]) {
  if (who.threats.includes("60404") && tokens.includes("auto_fail"))
    front(
      s,
      eff("damage", { actor: who.code, damage: 1, horror: 1, source: "60404" }),
    );
}
/** Draw tokens without replacement, reserving any sealed first token. */
function drawTokens(s: GameState, n: number) {
  const pool = [...s.bag];
  const first = takeSealedToken(s);
  const out = first ? [first] : [];
  while (out.length < n && pool.length)
    out.push(...pool.splice(Math.floor(random(s) * pool.length), 1));
  return out;
}
/** Jacqueline Fine at the performer's location, able to use her reaction. */
function jacquelineFor(s: GameState) {
  const j = survivors(s).find(
    (p) =>
      printedInvestigator(s, p) === "60401" && p.location === s.player.location,
  );
  if (!j || !mayParticipate(s, j.code)) return undefined;
  const arbiter = j.assets.find((a) => a.code === "60402" && !a.exhausted);
  return !j.flags.jacqueline || arbiter ? j : undefined;
}

function rechargeTargets(s: GameState) {
  return survivors(s)
    .filter((p) => p.location === s.player.location)
    .flatMap((p) =>
      p.assets
        .filter(
          (a) =>
            (hasTrait(a.code, "Spell") || hasTrait(a.code, "Relic")) &&
            (!usesKind(a.code) || usesKind(a.code) === "charges"),
        )
        .map((a) => ({ p, a })),
    );
}
/** Keep the actual triggered effect in the queue so that canceling it never
 * cancels the parent spell, its test, or an attack already canceled by Gaze. */
function mysticTrigger(s: GameState, code: string, effect: Effect) {
  return s.player.hand.some((c) => c.code === "60420")
    ? eff("inspiration", { code, data: { effect } })
    : effect;
}
function readyStatues(s: GameState) {
  return s.player.assets.filter(
    (a) => [C(68), "60421", RM.statue].includes(a.code) && a.uses > 0,
  );
}
/** Single draws outside tests resume the original effect with selected tokens.
 * The bag is sampled only after the player has decided to spend the charge. */
function mysticDraw(s: GameState, e: Effect): string[] | undefined {
  if (e.data?.tokens) return e.data.tokens as string[];
  if (e.data?.wendyToken) return [String(e.data.wendyToken)];
  if (e.kind !== "houseReveal" && wendyAbility(s, e, survivorRules)) return;
  if (!e.data?.statueAsked && readyStatues(s).length) {
    front(s, eff("statueOffer", { data: { next: e } }));
    return;
  }
  const drawn = drawTokens(s, 1);
  nihilism(s, s.player, drawn);
  return drawn;
}
/** Arrogance: "You must commit Arrogance to each eligible skill test you
 * perform." Committed when the test opens. */
function forceArrogance(s: GameState, test: Test) {
  const arrogance = s.player.hand.find((c) => c.code === "60303");
  if (!arrogance || s.player.flags.languor_skill) return;
  enterLimbo(s, arrogance.id);
  test.committed.push(arrogance.id);
  log(s, `${card(s.player.code).name} must commit Arrogance.`, "bad");
}
/** Discard only cards still in the deck. A discard never starts a reshuffle. */
export function discardTop(
  s: GameState,
  p: Investigator,
  n: number,
): Instance[] {
  const cards = p.deck.splice(0, Math.max(0, n));
  p.discard.push(...cards);
  if (cards.length) {
    s.flags.game_lastDeckLook = s.nextId;
    log(
      s,
      `${card(p.code).name} discards ${cards.map((c) => card(c.code).name).join(", ")} from the deck.`,
      "bad",
    );
  }
  front(s, ...veilTrigger(s, p));
  return cards;
}
export function gainResources(s: GameState, p: Investigator, amount: number) {
  if (amount > 0 && p.location === ALTAR.store) {
    log(s, "Investigators at Osborn’s General Store cannot gain resources.");
    return false;
  }
  if (amount > 0 && p.location === MUSEUM.entrance) {
    log(s, "Investigators at the Museum Entrance cannot gain resources.");
    return false;
  }
  if (amount > 0 && s.phase === "upkeep" && p.location === H.vip) return false;
  if (amount > 0 && resourceBlocked(s, p)) {
    log(
      s,
      `O’Bannion’s Thug prevents ${card(p.code).name} from gaining resources.`,
      "bad",
    );
    return false;
  }
  p.resources = Math.max(0, p.resources + amount);
  return true;
}
function draw(s: GameState, n = 1) {
  if (
    s.phase === "upkeep" &&
    s.enemies.some(
      (en) =>
        en.code === POSSESSED[4] &&
        !en.blanked &&
        en.location === s.player.location,
    )
  )
    return;
  if (s.phase === "upkeep" && s.player.location === S.edge) return;
  if (s.phase === "upkeep" && s.player.location === H.vip) return;
  front(s, eff("drawOne", { amount: n }));
}
function receiveDraw(s: GameState, cards: Instance[], fromDeck = true) {
  s.player.hand.push(...cards);
  for (const c of cards) log(s, `Drew ${card(c.code).name}.`);
  // Harvey Walters: "After an investigator at your location draws 1 or more
  // cards from their deck during the investigation phase: That investigator
  // draws 1 card. (Limit once per round.)"
  const harvey = survivors(s).find(
    (p) =>
      printedInvestigator(s, p) === "60201" &&
      p.location === s.player.location &&
      !p.flags.harvey,
  );
  const reactions: TimingGroup[] = [];
  const armitage = has(s, CAMPUS.armitage);
  const ids = cards.filter((c) => !card(c.code).subtype_code).map((c) => c.id);
  if (armitage && !armitage.exhausted && ids.length)
    reactions.push(
      group("Dr. Henry Armitage · discard a card for 3 resources", [
        eff("activityAlly", {
          source: "armitage",
          id: armitage.id,
          data: { ids },
          actor: s.player.code,
        }),
      ]),
    );
  if (fromDeck && cards.length && harvey && s.phase === "investigation")
    reactions.push(
      group("Harvey Walters · draw 1 more card", [
        eff("harvey", { actor: harvey.code, target: s.player.code }),
      ]),
    );
  if (reactions.length) ordered(s, "Choose draw reaction order", reactions);
  front(
    s,
    ...cards.flatMap((c) => [
      ...wizardAttacks(s, s.player, c.code),
      eff("drawnCard", { id: c.id, code: c.code }),
    ]),
  );
}
function foundLocations(s: GameState, who: Investigator) {
  const eligible = [who.location, ...availableConnections(s, who.location)];
  return s.locations.filter(
    (l) => l.active && l.revealed && l.clues > 0 && eligible.includes(l.code),
  );
}
function foundCards(s: GameState, who: Investigator, margin: number) {
  if (
    who.resources +
      sameOldThings(s, who.location).reduce((n, a) => n + a.uses, 0) <
      2 ||
    masksHunterLocked(s, who)
  )
    return [];
  const places = foundLocations(s, who);
  return playableEvents(who).filter(
    (c) =>
      (c.code === "60524" && margin <= 3 && places.length > 0) ||
      (["01079", C(78), "60517"].includes(c.code) &&
        margin <= 2 &&
        places.some((l) => l.code === who.location)),
  );
}
/** Include the level and translation when choosing between printings. */
function deckCardLabel(c: Instance) {
  const def = card(c.code);
  return (
    def.name +
    (def.xp ? ` (${def.xp})` : "") +
    (def.subname ? ` · ${def.subname}` : "")
  );
}
/** A Mysterious Grimoire search draws all weaknesses, even if one
 * of them is the card selected. Dead Ends instead cancels the search. */
function searchGrimoire(s: GameState, id: string, secrets: number) {
  const a = asset(s, id);
  if (!a || a.code !== C(40) || a.exhausted || tomeSecrets(s, a) < secrets)
    return;
  a.exhausted = true;
  spendSecret(s, a, secrets);
  const top = s.player.deck.slice(0, secrets * 3);
  if (!top.length) return;
  s.flags.game_lastDeckLook = s.nextId;
  const dead = top.find((c) => c.code === C(6));
  if (dead) {
    log(
      s,
      "Dead Ends cancels the Grimoire search. Draw it and shuffle.",
      "bad",
    );
    front(s, eff("searchDraw", { id: dead.id }));
    return;
  }
  const weak = top.filter((c) => card(c.code).subtype_code);
  const take = (c: Instance) =>
    eff("grimoireDraw", { data: { ids: [c.id, ...weak.map((x) => x.id)] } });
  if (top.length === 1 || weak.length === top.length) {
    front(s, take(top[0]));
    return;
  }
  choice(
    s,
    "Mysterious Grimoire",
    `Choose a card from the top ${top.length}. ${
      weak.length
        ? `You also draw every weakness shown here (${weak.length}).`
        : "No weaknesses found."
    } Then shuffle your deck.`,
    top.map((c) =>
      option(
        c.id,
        deckCardLabel(c),
        [take(c)],
        card(c.code).subtype_code
          ? "Weakness · drawn automatically"
          : undefined,
      ),
    ),
  );
}
/** Unbridled Knowledge reveals rather than searches. The revealed cards
 * stay identifiable in the deck until each choice is final. A player may
 * undo an ordering step, but cannot undo the disclosure itself. */
function unbridledKnowledge(s: GameState, e: Effect) {
  const revealed = s.player.deck.slice(0, e.amount);
  if (!revealed.length) return;
  const picked = (e.data?.picked || []) as string[];
  const rest = revealed.filter((c) => !picked.includes(c.id));
  if (!picked.length) {
    s.flags.game_lastDeckLook = s.nextId;
    log(
      s,
      `Unbridled Knowledge reveals ${revealed.map(deckCardLabel).join(", ")}.`,
    );
  }
  if (revealed.length > 3 && picked.length < 3) {
    choice(
      s,
      "Unbridled Knowledge",
      `Choose card ${picked.length + 1} of 3 to draw from the ${revealed.length} revealed cards.`,
      rest.map((c) =>
        option(
          `draw-${c.id}`,
          deckCardLabel(c),
          [{ ...e, data: { picked: [...picked, c.id] } }],
          card(c.code).subtype_code ? "Weakness" : undefined,
        ),
      ),
    );
    return;
  }
  const drawn =
    revealed.length <= 3
      ? revealed
      : picked.map((id) => revealed.find((c) => c.id === id)!).filter(Boolean);
  s.player.deck = s.player.deck.filter((c) => !drawn.includes(c));
  receiveDraw(s, drawn);
  // Complete the ordering before any draw reactions can change the deck.
  if (revealed.length > 3)
    front(
      s,
      eff("knowledgeOrder", {
        amount: rest.length,
        data: { top: [], bottom: [] },
      }),
    );
}
function orderKnowledge(s: GameState, e: Effect) {
  const cards = s.player.deck.slice(0, e.amount);
  const { top, bottom } = e.data as { top: string[]; bottom: string[] };
  const pending = cards.filter(
    (c) => !top.includes(c.id) && !bottom.includes(c.id),
  );
  const selected = (ids: string[]) =>
    ids.map((id) => cards.find((c) => c.id === id)!);
  if (!pending.length) {
    s.player.deck = [
      ...selected(top),
      ...s.player.deck.slice(e.amount),
      ...selected(bottom),
    ];
    log(
      s,
      `Unbridled Knowledge returns ${top.length} to the top and ${bottom.length} to the bottom.`,
    );
    return;
  }
  const push = (ids: string[], end: "top" | "bottom") => ({
    ...e,
    data: {
      top: end === "top" ? [...top, ...ids] : top,
      bottom: end === "bottom" ? [...bottom, ...ids] : bottom,
    },
  });
  const placed = (ids: string[]) =>
    selected(ids).map(deckCardLabel).join(" → ") || "none";
  choice(
    s,
    "Unbridled Knowledge",
    `Place ${pending.length} remaining card${pending.length === 1 ? "" : "s"} in draw order. Top · ${placed(top)}. Bottom · ${placed(bottom)}.`,
    [
      ...pending.flatMap((c) => [
        option(`top-${c.id}`, `Top · ${deckCardLabel(c)}`, [
          push([c.id], "top"),
        ]),
        option(`bottom-${c.id}`, `Bottom · ${deckCardLabel(c)}`, [
          push([c.id], "bottom"),
        ]),
      ]),
      ...(pending.length > 1
        ? [
            option(
              "keep-order",
              "Put the rest on top in this order",
              [
                push(
                  pending.map((c) => c.id),
                  "top",
                ),
              ],
              pending.map(deckCardLabel).join(" → "),
            ),
          ]
        : []),
    ],
  );
}
// In the Know treats the investigator as being at the chosen location
// through test results and reactions. Physical movement never occurs.
function testSite(s: GameState) {
  const end = s.queue.find(
    (q) => q.kind === "endTest" && q.actor === s.player.code,
  );
  return end?.source === CS.know && end.target ? end.target : s.player.location;
}
function discover(
  s: GameState,
  n: number,
  target = s.player.location,
  web = true,
  allowCover = true,
  byInvestigation = false,
  allowPaper = true,
) {
  if (s.dim && s.act === 2) {
    log(
      s,
      "Investigators cannot discover clues while searching for the stranger.",
    );
    return;
  }
  const pathBlock = riseDiscoverBlocked(s, target, shoreRules);
  if (pathBlock) {
    log(s, pathBlock, "bad");
    return;
  }
  if (masksHunterLocked(s)) {
    log(s, "The Masked Hunter prevents you from discovering clues.", "bad");
    return;
  }
  const at = testSite(s);
  if (
    kingBlocked(
      s,
      at === s.player.location ? s.player : { ...s.player, location: at },
    )
  ) {
    log(s, "Dianne Devine prevents discovering clues at this location.", "bad");
    return;
  }
  if (target === ALTAR.classroom && !byInvestigation) {
    log(
      s,
      "Clues in the Schoolhouse can only be discovered by investigating.",
      "bad",
    );
    return;
  }
  const l = s.locations.find((x) => x.code === target)!;
  const found = Math.min(l.clues, n);
  if (!found) return;
  if (
    allowPaper &&
    web &&
    allowCover &&
    target === at &&
    !s.player.clues &&
    l.clues > n &&
    !necronomicon(s.player) &&
    roleLegal(s.player, V.paper)
  ) {
    const count = Math.min(
      l.clues - n,
      s.player.assets.filter((a) => a.code === V.paper).length,
    );
    if (count > 0) {
      choice(
        s,
        "Newspaper (2)",
        "You have no clues. Discover an additional clue here for each Newspaper you use.",
        Array.from({ length: count + 1 }, (_, i) => {
          const extra = count - i;
          return option(
            String(extra),
            extra ? "Discover " + (n + extra) + " clues" : "Decline",
            [
              eff("discover", {
                amount: n + extra,
                target,
                data: { web, allowCover, byInvestigation, paper: false },
              }),
            ],
          );
        }),
      );
      return;
    }
  }
  // A local investigator may trigger Cover Up in another investigator's
  // threat area. Replace the entire discovery, leaving the location intact.
  const covers =
    allowCover && target === at
      ? survivors(s).filter(
          (p) =>
            (p === s.player || p.location === target) &&
            coverClues(p) > 0 &&
            mayParticipate(s, p.code),
        )
      : [];
  if (covers.length) {
    choice(
      s,
      "Cover Up",
      `You would discover ${found} clue${found === 1 ? "" : "s"} here. Leave them on the location and remove clues from Cover Up instead?`,
      [
        ...covers.map((p) =>
          option(
            p.code,
            `Remove ${Math.min(found, coverClues(p))} from ${card(p.code).name}'s Cover Up`,
            [
              eff("originalCard", {
                source: "cover",
                actor: p.code,
                amount: found,
              }),
            ],
            `${coverClues(p)} remaining`,
          ),
        ),
        option("discover", `Discover ${found} clue${found === 1 ? "" : "s"}`, [
          eff("discover", {
            amount: n,
            target,
            data: { web, allowCover: false, byInvestigation },
          }),
        ]),
      ],
    );
    return;
  }
  // Unbroken Web: "[reaction] When you would discover any number of clues:
  // Place that much horror on Unbroken Web, instead. Then, discard this card
  // if there is 4 or more horror on it."
  if (web && s.player.threats.includes("60253")) {
    choice(
      s,
      "Unbroken Web",
      `You would discover ${found} clue${found === 1 ? "" : "s"} at ${card(target).name}. You may place that much horror on Unbroken Web instead; it is discarded at 4 horror. While it stays in play you earn 2 fewer experience.`,
      [
        option(
          "web",
          `Place ${found} horror on Unbroken Web`,
          [eff("webHorror", { amount: found })],
          `${Number(s.player.flags.game_web || 0)} of 4 horror on it now · the clues stay`,
        ),
        option("discover", `Discover ${found} clue${found === 1 ? "" : "s"}`, [
          eff("discover", {
            amount: n,
            target,
            data: { web: false, allowCover: false, byInvestigation },
          }),
        ]),
      ],
    );
    return;
  }
  l.clues -= found;
  s.player.clues += found;
  if (s.dim) dimLastClue(s, l, dimRules);
  houseClues(s, trainRules);
  if (engines.includes(target) && !l.clues)
    front(s, expressEffect("check", { actor: "scenario" }));
  if (atSpace(s)) spaceLastClue(s, l, spaceRules);
  log(
    s,
    `Discovered ${found} clue${found === 1 ? "" : "s"} at ${card(target).name}.`,
    "good",
  );
  const triggers: TimingGroup[] = [];
  const rice = has(s, CAMPUS.rice);
  if (rice && !rice.exhausted && target === at && l.clues === 0)
    triggers.push(
      group("Professor Warren Rice · draw 1 card", [
        eff("activityAlly", {
          source: "rice",
          actor: s.player.code,
          id: rice.id,
        }),
      ]),
    );
  if (s.player.threats.includes(C(125)))
    triggers.push(
      group(
        "Unspeakable Truths · take 1 horror",
        [eff("damage", { horror: 1, source: C(125) })],
        0,
      ),
    );
  if (target === C(118))
    triggers.push(
      group(
        "Science Hall · discard a card",
        [eff("discardChoice", { title: "Science Hall", amount: 1 })],
        0,
      ),
    );
  if (target === C(119) && !s.player.flags.observatory) {
    triggers.push(
      group("Warren Observatory", [
        eff("optionalDraw", {
          title: "Warren Observatory",
          amount: 1,
          source: "observatory",
        }),
      ]),
    );
  }
  if (
    target === C(145) ||
    (target === C(146) && horrorTargets(s, true, target).length > 0) ||
    (target === C(150) &&
      !l.clues &&
      !s.player.flags.game_easttown &&
      s.player.deck.length)
  )
    triggers.push(
      group(districtName(target), [eff("districtReaction", { code: target })]),
    );
  ordered(s, "Choose discovery effect order", triggers, s.leadInvestigator);
}
/** Seeking Answers (2) replaces the basic clue only. Deduction still
 * discovers additional clues at the investigated location. Group clues
 * discovered together so local reactions only fire once per location. */
function seekingAnswers(s: GameState, here: string, extra: number) {
  const near = new Set([here, ...availableConnections(s, here)]);
  const places = s.locations.filter(
    (l) => near.has(l.code) && l.active && l.revealed && l.clues > 0,
  );
  if (!places.length) return;
  const choices: Choice[] = [];
  for (const [i, a] of places.entries())
    for (const b of places.slice(i)) {
      if (a === b && a.clues < 2 && places.length > 1) continue;
      const counts = new Map<string, number>();
      for (const at of [a, b])
        counts.set(at.code, Math.min(at.clues, (counts.get(at.code) || 0) + 1));
      if (extra) {
        const clues = places.find((l) => l.code === here)?.clues || 0;
        if (clues)
          counts.set(here, Math.min(clues, (counts.get(here) || 0) + extra));
      }
      choices.push(
        option(
          `${a.code}:${b.code}`,
          [...counts].map(([c, n]) => `${n} at ${card(c).name}`).join(" · "),
          [...counts].map(([target, amount]) =>
            eff("discover", {
              target,
              amount,
              data: { byInvestigation: true },
            }),
          ),
        ),
      );
    }
  if (choices.length === 1) front(s, ...choices[0].effects);
  else
    choice(
      s,
      "Seeking Answers",
      "Discover 2 clues among your location and connecting locations. Discover any extra clues at the location you investigated.",
      choices,
    );
}
export function locationClues(code: string, size: number) {
  const def = card(code);
  return (
    (def.clues || 0) *
    (def.clues_fixed || def.clues_per_investigator === false ? 1 : size)
  );
}
function revealLocation(s: GameState, c: string) {
  const l = s.locations.find((l) => l.code === c)!;
  if (!l.revealed) {
    revealHall(s, c);
    l.revealed = true;
    l.clues = locationClues(c, partySize(s));
    log(s, `Discovered ${card(c).name}.`, "story");
    if (s.scenarioId === CAMPUS.scenario) revealCampus(s, c, scholarRules);
    if (c === ALTAR.church || c === ALTAR.reeds)
      front(s, eff("altar", { actor: "scenario", source: "search", code: c }));
    if (c === P.theatre) front(s, paris("theatre"));
    if (atExpress(s)) expressReveal(s, c, trainRules);
    if (atCurtain(s)) curtainReveal(s, c, stageRules);
    if (s.oath) oathReveal(s, c, oathRules);
    if (s.catacombs) pallidReveal(s, c, catacombRules);
    if (atSentinel(s)) sentinelReveal(s, c, hillRules);
    if (s.rise && c === B.church) revealChurch(s, shoreRules);
    // Whitton Greene: "After you reveal a location ..., exhaust Whitton
    // Greene: Search the top 6 cards of your deck for a Tome or Relic asset
    // and draw it."
    const whitton = s.player.assets.find(
      (a) =>
        ["60213", "60223"].includes(a.code) &&
        !a.exhausted &&
        !allyBlanked(s.player, a.code),
    );
    if (whitton)
      ordered(s, "Choose reveal reaction order", [
        group("Whitton Greene · search for a Tome or Relic", [
          eff("whitton", { id: whitton.id }),
        ]),
      ]);
  }
}
/** Prompt before a move action commits any payment or provokes an attack.
 * Other movement effects show the cost when the destination is chosen. */
function confirmEntry(
  s: GameState,
  kind: string,
  target: string,
  fast: boolean,
) {
  choice(
    s,
    "Enter " + (s.catacombs ? "Catacombs" : card(target).name),
    `Spend ${movementExtras(s, target)} to enter this unrevealed location?`,
    [
      option("pay", "Spend clues and enter", [
        eff("beginEntry", { target, title: kind, data: { fast } }),
      ]),
      option("cancel", "Stay here", []),
    ],
  );
}
function move(
  s: GameState,
  target: string,
  paid = false,
  pathsChecked = false,
  barriersChecked = false,
  encounterMove = false,
  actionMove = false,
) {
  const from = s.player.location;
  if (!paid) {
    const blocked = movementBlocked(s, target);
    if (blocked) {
      log(s, blocked, "bad");
      return;
    }
    const tax = movementTax(s, target);
    if (tax) spendActions(s, tax);
    s.player.clues -= oathEntry(s, target);
    const clues = entryClues(s, target);
    if (clues) {
      front(
        s,
        eff("payGroup", {
          amount: clues,
          source: s.catacombs ? from : entrySource(s, target),
        }),
        eff("enterPaid", { target }),
      );
      return;
    }
  }
  const barrier = !barriersChecked && !pathsChecked && barrierStart(s, target);
  if (barrier) {
    front(s, barrier);
    return;
  }
  if (atCurtain(s) && curtainBeforeMove(s, target, actionMove, stageRules))
    return;
  if (
    s.catacombs &&
    !pathsChecked &&
    pallidBeforeMove(s, target, catacombRules)
  )
    return;
  if (from === DEV.paths && from !== target && !pathsChecked) {
    testStart(s, "location", "intellect", 3, "Twisting Paths", target, from);
    return;
  }
  if (from === S.steps && from !== target && !pathsChecked) {
    const t = testStart(
      s,
      "location",
      "willpower",
      2,
      card(S.steps).name,
      target,
      from,
    );
    if (encounterMove) t.variant = "encounterMove";
    return;
  }
  // Safeguard: "After another investigator moves from your location to a
  // connecting location, exhaust Safeguard: Move to that location."
  if (from !== target && availableConnections(s, from).includes(target))
    ordered(
      s,
      "Choose Safeguard order",
      survivors(s)
        .filter((p) => p.code !== s.player.code && p.location === from)
        .flatMap((p) =>
          p.assets
            .filter((a) => a.code === "60110" && !a.exhausted)
            .map((a) =>
              group(`Safeguard · ${card(p.code).name}`, [
                eff("safeguard", { actor: p.code, id: a.id, target }),
              ]),
            ),
        ),
      s.leadInvestigator,
    );
  if (from !== target)
    for (const a of [...(location(s).attached || [])])
      if (a.code === "01038") discardAttachment(s, a.id);
  s.player.location = target;
  if (from !== target) {
    if (s.phase === "investigation") s.player.flags.dreadMoved = true;
    front(s, ...leaveTorments(s, from));
  }
  revealLocation(s, target);
  if (atSentinel(s) && s.act === 2 && target === D.peak && from !== target)
    sentinelAct(s, hillRules);
  if (from !== target)
    front(s, ...s.enemies.flatMap((en) => alteredHorror(s, en, s.player)));
  s.enemies
    .filter(
      (e) => e.engaged && (!e.engagedWith || e.engagedWith === s.player.code),
    )
    .forEach((e) => {
      const enters = e.location !== target;
      if (barricaded(s, e, target)) {
        e.engaged = false;
        delete e.engagedWith;
        log(
          s,
          `Barricade keeps ${card(e.code).name} at ${card(e.location).name}.`,
        );
        return;
      }
      e.location = target;
      e.engagedWith = s.player.code;
      // One Makeshift Bomb offer for the whole move, below.
      if (enters) trapsEntered(s, target, e.id, false);
      if (enters && e.code === S.traveler) travelerEntered(s, e, spaceRules);
      if (enters && e.alteredBeasts)
        front(
          s,
          ...survivors(s)
            .filter((p) => p.code !== s.player.code)
            .flatMap((p) => alteredHorror(s, e, p)),
        );
    });
  // Makeshift Bomb also answers an investigator entering.
  const bombs = bombGroups(
    s,
    s.locations.find((l) => l.code === target)!,
  );
  if (bombs.length)
    ordered(s, "Choose trap reaction order", bombs, s.leadInvestigator);
  if (s.player.threats.includes(C(104)) && !s.player.flags.woundedMove) {
    s.player.flags.woundedMove = true;
    front(s, eff("damage", { damage: 1, source: C(104) }));
  }
  log(s, `Moved to ${card(target).name}.`);
  if (from !== target && location(s).clues && !necronomicon(s.player))
    for (const a of s.player.assets.filter(
      (a) => a.code === CS.field && !a.exhausted && roleLegal(s.player, a.code),
    ))
      front(s, cs("work", { id: a.id }));
  if (from !== target) expressEnter(s, target, trainRules);
  if (s.rise && from !== target && island[4].includes(target))
    front(s, rise("steps", { actor: s.player.code, code: target }));
  if (atSpace(s)) spaceEntered(s, from, target, encounterMove, spaceRules);
  if (atCurtain(s)) curtainEntered(s, from, target, actionMove, stageRules);
  if (target === MASK.graveyard && target !== from)
    front(s, eff("graveyardTest", { code: target }));
  front(s, eff("engagement"), eff("act2check"));
  if (s.museum && target !== from) enteredMuseum(s, target, scholarRules);
  if (target === ALTAR.chamber && s.act === 1)
    front(s, eff("advanceAct", { actor: "scenario" }));
  if (target === K.courtyard && from !== target)
    front(s, reception("courtyard"));
  if (target === P.stay && from !== target) s.player.flags.parisStuck = true;
  if (target === DEV.ground && from !== target)
    front(
      s,
      eff("test", {
        source: target,
        title: "Unhallowed Ground",
        difficulty: 4,
        skill: "willpower",
      }),
    );
  if (
    target === DEV.site &&
    from !== target &&
    s.act === 2 &&
    !devourerAwake(s)
  )
    front(s, eff("advanceAct", { actor: "scenario" }));
  if (from !== target && (target === ATTIC || target === CELLAR))
    front(
      s,
      eff("damage", {
        source: target,
        damage: target === CELLAR ? 1 : 0,
        horror: target === ATTIC ? 1 : 0,
      }),
    );
  if (target === C(174) && s.act === 1 && !ritualAwake(s))
    front(s, eff("enterCistern", { code: C(172) }));
  if (target === C(183)) front(s, eff("infestedPipes", { code: C(183) }));
  if (target === C(184)) {
    s.player.actions = Math.max(0, s.player.actions - 1);
    log(s, "Overgrown Tunnels · lose 1 action.", "bad");
  }
}
function distance(s: GameState, a: string, b: string, moving?: Enemy) {
  const q: [[string, number]] = [[a, 0]];
  const seen = new Set<string>();
  while (q.length) {
    const [c, n] = q.shift()!;
    if (c === b) return n;
    seen.add(c);
    for (const next of availableConnections(s, c, moving))
      if (!seen.has(next)) q.push([next, n + 1]);
  }
  return Infinity;
}
/** An empty location has neither enemies nor investigators. Unrevealed
 * locations already on the map are legal spawn points. */
function lurkerLocations(s: GameState) {
  const occupied = new Set(
    [...survivors(s), ...s.enemies].map((entity) => entity.location),
  );
  const candidates = s.locations
    .filter((l) => l.active && !occupied.has(l.code))
    .map((l) => ({
      code: l.code,
      steps: distance(s, s.player.location, l.code),
    }))
    .filter((l) => Number.isFinite(l.steps));
  const farthest = Math.max(...candidates.map((l) => l.steps));
  return candidates.filter((l) => l.steps === farthest).map((l) => l.code);
}
/** Prey breaks ties only among the nearest eligible investigators. */
function applyPrey(s: GameState, en: Enemy, targets: Investigator[]) {
  if (en.blanked) return targets;
  if (s.dim && isHastur(en.code)) return dimPrey(s, targets, dimRules);
  if (s.oath) targets = oathPrey(s, en, targets, oathRules);
  if (targets.length > 1 && en.code === T.emissary) {
    const min = Math.min(...targets.map((p) => stats(s, "willpower", "", p)));
    return targets.filter((p) => stats(s, "willpower", "", p) === min);
  }
  if (targets.length > 1 && en.code === H.boss) {
    const max = Math.max(...targets.map((p) => stats(s, "intellect", "", p)));
    return targets.filter((p) => stats(s, "intellect", "", p) === max);
  }
  targets = dunwichPrey(s, en, targets, stats);
  targets = sharedCarcosaPrey(s, en, targets, sanity);
  if (targets.length > 1 && en.code === MASK.hunter) {
    const max = Math.max(...targets.map((p) => p.clues));
    return targets.filter((p) => p.clues === max);
  }
  if (targets.length > 1 && en.code === C(114)) {
    const min = Math.min(...targets.map((p) => stats(s, "agility", "", p)));
    return targets.filter((p) => stats(s, "agility", "", p) === min);
  }
  if (targets.length > 1 && en.code === C(164)) {
    const most = Math.max(...targets.map((p) => p.resources));
    return targets.filter((p) => p.resources === most);
  }
  return zealotPrey(s, en, targets, { health, sanity, stats });
}
function engageEnemy(s: GameState, en: Enemy, actor: string, source?: string) {
  if (
    stealthBlocks(
      party(s).find((p) => p.code === actor),
      en,
    )
  )
    return;
  if (massive(en) || (en.engaged && en.engagedWith === actor)) return;
  en.engaged = true;
  en.engagedWith = actor;
  front(
    s,
    ...(!en.blanked && en.code === C(164)
      ? [eff("gangster", { id: en.id, actor })]
      : []),
    ...sharedCarcosaEngagement(en, actor),
    ...(!en.blanked && en.code === Z.deepOne
      ? [eff("damage", { horror: 1, actor, source: en.code })]
      : []),
    ...(source === C(163) ? [eff("attack", { id: en.id, actor, source })] : []),
    ...(actor === DW.zoey ? [dwEffect("zoey", { actor, id: en.id })] : []),
    eff("hunterInstinct", { actor }),
  );
}
function spawn(
  s: GameState,
  c: string,
  target = s.player.location,
  id?: string,
  drawn = false,
) {
  if (s.echoes && SOCIETY.includes(target)) revealLocation(s, target);
  const e: Enemy = {
    ...(id ? { id, code: c } : instance(s, c)),
    location: target,
    damage: 0,
    exhausted: false,
    engaged: false,
    owner: card(c).subtype_code ? s.player.code : undefined,
  };
  if (printedAloof(c) || houseAloof(s, c)) e.aloof = true;
  if (c === X.monstrosity) e.exhausted = true;
  s.enemies.push(e);
  fanaticEntered(s, e);
  if (c === MUSEUM.horror) attachShadow(s, e, scholarRules);
  log(s, `${card(c).name} appears at ${card(target).name}.`, "bad");
  if (s.status === "mulligan") {
    // No player windows during setup. The Zealot enters play with its doom
    // before the first turn and never waits for a second entry trigger.
    if (c === C(188) || c === Z.acolyte) placeDoom(s, e);
    return;
  }
  enemyEntered(s, target, e.id);
  // Disc of Itzamna: "When a non-Elite enemy spawns at your location,
  // discard Disc of Itzamna: Automatically evade that enemy or deal it 2
  // damage."
  if (!hasTrait(c, "Elite") && !immune(c))
    ordered(
      s,
      "Choose Disc of Itzamna order",
      survivors(s)
        .filter((p) => p.location === target)
        .flatMap((p) =>
          p.assets
            .filter((a) => a.code === "60207" || a.code === "01041")
            .map((a) =>
              group(`Disc of Itzamna · ${card(p.code).name}`, [
                eff(a.code === "01041" ? "originalReaction" : "disc", {
                  actor: p.code,
                  id: a.id,
                  target: e.id,
                  code: a.code,
                }),
              ]),
            ),
        ),
      s.leadInvestigator,
    );
  // Hunting Dog: "When an enemy enters play, exhaust Hunting Dog: Move once
  // toward that enemy's location."
  ordered(
    s,
    "Choose Hunting Dog order",
    survivors(s)
      .filter((p) => p.location !== target)
      .flatMap((p) =>
        p.assets
          .filter(
            (a) =>
              a.code === "60556" && !a.exhausted && !allyBlanked(p, a.code),
          )
          .map((a) =>
            group(`Hunting Dog · ${card(p.code).name}`, [
              eff("hound", { actor: p.code, id: a.id, target: e.id }),
            ]),
          ),
      ),
    s.leadInvestigator,
  );
  ordered(
    s,
    "Choose arrival reaction order",
    survivors(s)
      .filter((p) => p.location === target)
      .map((p) =>
        group(`Gather Intel · ${card(p.code).name}`, [
          eff("gatherIntel", { actor: p.code }),
        ]),
      ),
    s.leadInvestigator,
  );
  front(s, eff("engagement"));
  // Drawing an enemy with no Spawn instruction puts it in the drawing
  // investigator’s threat area. Prey only breaks ties on later encounters.
  const avoiders = survivors(s).filter(
    (q) =>
      q.location === target &&
      canPayWindow(s, q, "02025", 1) &&
      mayParticipate(s, q.code),
  );
  if (
    drawn &&
    !e.exhausted &&
    !e.aloof &&
    !card(c).text?.includes("<b>Spawn</b>")
  ) {
    if (avoiders.length)
      front(s, eff("legacyCard", { source: "spawnEngage", id: e.id }));
    else engageEnemy(s, e, s.player.code);
  }
  if (c === C(188))
    front(s, eff("cultistDoom", { actor: "scenario", id: e.id, code: c }));
  if (c === Z.acolyte)
    front(s, sharedEffect(c, { actor: "scenario", id: e.id }));
  front(
    s,
    ...avoiders.map((q) =>
      eff("legacyCard", { source: "feet", actor: q.code, id: e.id }),
    ),
  );
  const ambushes =
    s.locations
      .find((l) => l.code === target)
      ?.attached?.filter((a) => a.code === GU.ambush) || [];
  for (const a of ambushes) {
    discardAttachment(s, a.id);
    if (!immune(c))
      front(
        s,
        eff("enemyDamage", {
          actor: a.owner,
          id: e.id,
          amount: 2,
          source: GU.ambush,
        }),
      );
  }
}
/** Copies of Fire! attached to a location. */
export const fireCopies = (l: { fire: boolean; extraFire?: number }) =>
  l.fire ? 1 + (l.extraFire || 0) : 0;
function fire(s: GameState) {
  const eligible = s.locations.filter((l) => l.active && !l.fire);
  if (!eligible.length) {
    s.encounterDiscard.push(C(129));
    return;
  }
  const min = Math.min(
    ...eligible.map((l) => distance(s, s.player.location, l.code)),
  );
  const nearest = eligible.filter(
    (l) => distance(s, s.player.location, l.code) === min,
  );
  if (nearest.length === 1) {
    nearest[0].fire = true;
    log(s, `Fire spreads to ${card(nearest[0].code).name}.`, "bad");
  } else
    choice(
      s,
      "The fire spreads",
      "Choose an equally near location for Fire! to attach to.",
      nearest.map((l) =>
        option(l.code, card(l.code).name, [
          eff("attachFire", { target: l.code }),
        ]),
      ),
    );
}
/** Apply the final agenda's replacement before mutating any doom counter.
 * Callers such as Blasphemous Invocation need the actual placement result. */
function placeDoom(
  s: GameState,
  target: { doom?: number },
  amount = 1,
): boolean {
  if (amount <= 0) return false;
  if (s.rise && target === s) {
    front(s, rise("choose", { amount }));
    return true;
  }
  if (s.scenarioId === C(168) && s.agenda === 3) {
    log(
      s,
      "Brethren of Ash replaces doom with 1 direct damage to each investigator.",
      "bad",
    );
    front(
      s,
      ...survivors(s).map((p) =>
        eff("damage", {
          actor: p.code,
          damage: 1,
          direct: true,
          source: C(171),
        }),
      ),
    );
    return false;
  }
  target.doom = (target.doom || 0) + amount;
  return true;
}
const ghoulEnemy = (code: string) =>
  card(code)?.type_code === "enemy" && hasTrait(code, "Ghoul");
const trainRules: TrainRules = {
  front,
  choice,
  log,
  shuffle,
  spawn,
  engageEnemy,
  readyEnemy,
  makeRoom,
  discardEnemy,
  discardAttachment,
  locationClues,
  focus,
  elimination,
  endTurn: completeTurn,
  testStart,
  testTokenModifier,
  placeDoom,
  finish,
  hard: hardDifficulty,
};
const spaceRules: SpaceRules = {
  ...trainRules,
  move,
  discardTop,
  receiveDraw,
  enemyEntered,
  placeDoom,
};
const stageRules: StageRules = {
  ...spaceRules,
  move,
  distance,
  availableConnections,
  effectiveShroud,
  discardEnemy,
  removeHand,
  clearDoom,
  testStart,
};
const oathRules: OathRules = { ...stageRules, stats, sanity, instance };
const catacombRules: CatacombRules = {
  ...stageRules,
  groupClues,
  enemyDamage,
  discardable,
};
const fieldRules: FieldRules = {
  front,
  choice,
  log,
  party,
  eventFightTargets,
  playableEvents,
  canPayWindow,
  shuffle,
  makeRoom,
  equip,
  damageTargets,
  discardEnemy,
  engaged,
  exile,
  mayParticipate,
  spend,
  distance,
  availableConnections,
  barricaded,
};
const cvRules: CarcosaSurvivorRules = {
  ...fieldRules,
  enemyEvade,
  immune,
  discardAttachment,
  discardAsset,
  printedAloof,
  houseAloof,
  sameOldThings,
  playCost,
  testStart,
};
const survivorRules = {
  front,
  choice,
  log,
  spend,
  necronomicon,
  discardable,
  cannotCancel,
  takeSealedToken,
  random,
  shuffle,
  revealAgain,
  windowCost,
  reducesToZero(s: GameState, t: Test, token: string): boolean {
    if (token === t.defiance || token === "elder_sign") return false;
    // The active draw is suspended in the effect queue. Restore the test
    // for icon, conditional skill and enemy-specific modifier calculations.
    const view = { ...s, test: t };
    const before = testValue(view) + t.modifier;
    if (before <= 0) return false;
    if (failsAutomatically(view, token, view.player)) return true;
    const mod =
      token === "elder_thing" &&
      (s.scenarioId === CAMPUS.scenario || atSentinel(s))
        ? -campusPenalty(s.player, hardDifficulty(s))
        : testTokenModifier(view, token, s.player, t);
    return before + mod <= 0;
  },
  testTokenModifier: (
    s: GameState,
    token: string,
    p: Investigator,
    t: Test,
  ) => {
    if (
      token === "elder_thing" &&
      (s.scenarioId === CAMPUS.scenario || atSentinel(s))
    ) {
      t.activityPenalty = campusPenalty(p, hardDifficulty(s));
      return -t.activityPenalty;
    }
    return testTokenModifier(s, token, p, t);
  },
  printedInvestigator,
  pendingFailure,
  playableEvents,
  canPayWindow,
  moveDestinations,
  engaged,
  immune,
};
const rogueMysticRules = {
  insightPlays,
  playableEvents,
  front,
  choice,
  log,
  party,
  printedInvestigator,
  mayParticipate,
  canPayWindow,
  ownTurn,
  immune,
  movementBlocked,
  availableConnections,
  useSupply,
  spend,
  testTokenModifier,
};
function heirloom(s: GameState, code: string, owner = s.player) {
  if (
    !hasTrait(code, "Spell") ||
    necronomicon(owner) ||
    !mayParticipate(s, owner.code)
  )
    return;
  for (const a of owner.assets)
    if (a.code === RM.heirloom)
      front(
        s,
        eff("optionalDraw", {
          title: card(a.code).name,
          amount: 1,
          actor: owner.code,
        }),
      );
}
function beginPhaseCards(s: GameState) {
  for (const en of s.enemies) {
    if (!en.blanked) continue;
    delete en.blanked;
    if (massive(en)) {
      en.engaged = false;
      delete en.engagedWith;
    }
    if (printedAloof(en.code) || houseAloof(s, en.code)) en.aloof = true;
  }
  if (s.phase === "roundEnd") return;
  const wipes = survivors(s).filter((p) => canWipe(s, p, rogueMysticRules));
  if (wipes.length)
    ordered(
      s,
      "Choose Mind Wipe order",
      wipes.map((p) =>
        group(`${card(p.code).name} · Mind Wipe`, [
          rmEffect("wipe", { actor: p.code }),
        ]),
      ),
      s.leadInvestigator,
    );
}
const covertRules = {
  front,
  choice,
  log,
  canPayWindow,
  mayParticipate,
  necronomicon,
  roleLegal,
  playableEvents,
  movementBlocked,
  instance,
  ownTurn,
};
const drmRules = {
  front,
  choice,
  log,
  spend,
  spendActions,
  payCost,
  playCost,
  placeDoom,
  mayParticipate,
  survivors,
  necronomicon,
  testStart,
  discardAsset,
  resetEncounter,
  heirloom,
  itemBlocked: (s: GameState, id: string) => canPlayCard(s, id, true, true),
};
export const gearRules = {
  front,
  choice,
  log,
  spend,
  playCost,
  payCost,
  equip,
  discardAsset,
  discardTop,
  testStart,
  placeDoom,
  gainResources,
  shuffle,
  immune,
  eventFightTargets,
  scry: (s: GameState, code: string) =>
    resolveRogueMystic(s, rmEffect("scrying", { code }), rogueMysticRules),
  reducedLegal(s: GameState, c: Instance, discount: number) {
    const view = {
      ...s,
      queue: [],
      event: null,
      decision: null,
      window: undefined,
      test: null,
      player: {
        ...s.player,
        resources: s.player.resources + discount,
        hand: s.player.hand.includes(c) ? s.player.hand : [...s.player.hand, c],
      },
    };
    return !canPlayCard(view, c.id, true, true);
  },
};
export const peopleRules = {
  front,
  choice,
  log,
  openWindow,
  receiveDraw,
  removeHand,
  leaveLimbo,
  payCost,
  equip,
  gainResources,
  discardAsset,
  shuffle,
  instance,
  spawn,
  random,
  distance,
  immune,
  enemyDamage,
  playCost,
  fromDiscardAllowed(s: GameState, c: Instance) {
    const view = {
      ...s,
      event: null,
      decision: null,
      queue: [],
      window: undefined,
      test: null,
      phase: "investigation" as const,
      player: { ...s.player, hand: [...s.player.hand, c], turnEnded: false },
    };
    return !canPlayCard(view, c.id, true, true);
  },
};
const dunwichPlayerRules = {
  front,
  choice,
  log,
  survivors,
  discardable,
  discardEnemy,
  distance,
  spend,
  equip,
  shuffle,
  removeHand,
  instance,
  spawn,
  printedInvestigator,
  gainResources,
  immune,
  testTokenModifier,
  finishReveal,
};
const devourerRules = {
  front,
  shuffle,
  spawn,
  log,
  finish,
  discardEnemy,
  choice,
  discardable,
  survivors,
  instance,
  distance,
  placeDoom,
  move,
  name: (c: string) => card(c).name,
  enemy: (c: string) => card(c).type_code === "enemy",
  monster: (c: string) =>
    card(c).type_code === "enemy" && hasTrait(c, "Monster"),
};
const scholarRules = {
  front,
  choice,
  log,
  finish,
  shuffle,
  instance,
  spawn,
  testStart,
  discardTop,
  groupClues,
  effectiveShroud,
  enemyFight,
  random,
  drawTokens,
  revealLocation,
  placeDoom,
  engageEnemy,
  discardAsset,
};
const guestRules = {
  ...scholarRules,
  readyEnemy,
  makeRoom,
  distance,
  availableConnections,
  locationClues,
};
const parisRules = {
  ...guestRules,
  stats,
  assetPlayable,
  payCost,
  playCost,
  movementBlocked,
  removeHand,
};
const libraryRules = {
  ...scholarRules,
  sanity,
  immune,
  engaged,
  removeHand,
  moveDestinations,
};
const guardianRules = {
  ...libraryRules,
  mayParticipate,
  canPayWindow,
  canReady,
  playableEvents,
  payCost,
  playCost,
  equip,
  discardEnemy,
  reducedLegal: gearRules.reducedLegal,
};
const gatheringRules = {
  front,
  choice,
  log,
  finish,
  shuffle,
  discardEnemy,
  spawn,
  revealLocation,
  makeRoom,
  isGhoul: ghoulEnemy,
  name: (code: string) => card(code).name,
};
const hillRules = {
  front,
  choice,
  log,
  party,
  survivors,
  instance,
  shuffle,
  spawn,
  discardEnemy,
  ordered,
  distance,
  availableConnections,
  testStart,
  placeDoom,
  effectiveShroud,
  locationClues,
  revealLocation,
  discardTop,
  finish,
};
const masksRules = {
  front,
  choice,
  shuffle,
  log,
  distance,
  placeDoom,
  finish,
  name: (code: string) => card(code).name,
  matches: (code: string, kind: "ally" | "tome" | "cultist") =>
    kind === "ally"
      ? card(code).type_code === "asset" && hasTrait(code, "Ally")
      : kind === "tome"
        ? hasTrait(code, "Tome") || hasTrait(code, "Spell")
        : cultistEnemy(code),
  placeHunter: (s: GameState, p: Investigator) => {
    const id = instance(s, MASK.hunter).id;
    spawn(s, MASK.hunter, p.location, id);
    const hunter = activeEnemy(s, id);
    if (hunter) engageEnemy(s, hunter, p.code);
  },
};
function clearDoom(s: GameState) {
  s.doom = 0;
  for (const en of s.enemies) delete en.doom;
  for (const l of s.locations) delete l.doom;
  for (const p of party(s)) {
    p.doom = 0;
    for (const a of p.assets) a.doom = 0;
  }
}
function advanceAgenda(s: GameState, forced = false) {
  if (s.rise) return checkRiseAgenda(s, shoreRules, forced);
  const limit = agendaDoomLimit(s.agenda, s.scenarioId);
  if (!limit || (!forced && parisDoom(s) < limit)) return;
  if (s.dim) return advanceDim(s, dimRules);
  clearDoom(s);
  s.agenda++;
  if (atCurtain(s)) return curtainAgenda(s, stageRules);
  if (s.oath) return oathAgenda(s, oathRules);
  if (s.catacombs) return pallidAgenda(s, catacombRules);
  if (atHouse(s)) return houseAgenda(s, trainRules);
  if (atUnseen(s)) return unseenAgenda(s, hillRules);
  if (atSentinel(s)) return sentinelAgenda(s, hillRules);
  if (atExpress(s)) return expressAgenda(s, trainRules);
  if (atSpace(s)) return spaceAgenda(s, spaceRules);
  if (s.scenarioId === CAMPUS.scenario)
    return advanceActivityAgenda(s, scholarRules);
  if (s.museum) return advanceMuseumAgenda(s, scholarRules);
  if (s.altar) return advanceAltarAgenda(s, scholarRules);
  if (s.king) return advanceKingAgenda(s, scholarRules);
  if (s.echoes) return advanceEchoAgenda(s, guestRules);
  if (atParis(s)) return advanceParisAgenda(s, parisRules);
  if (s.scenarioId === DEV.scenario)
    return advanceDevourerAgenda(s, devourerRules);
  if (s.scenarioId === GATHERING.code)
    return advanceGatheringAgenda(s, gatheringRules);
  if (s.scenarioId === MASK.scenario) {
    if (s.agenda === 2)
      front(
        s,
        eff("masks", {
          source: "hunter",
          code: MASK.hunter,
          actor: s.leadInvestigator,
        }),
      );
    else finish(s, "masksR2");
    return;
  }
  if (s.scenarioId === C(133)) {
    if (s.agenda === 2) {
      log(
        s,
        "Emergent Evils. Each investigator must draw Mark of Elokoss.",
        "bad",
      );
      front(
        s,
        ...survivors(s).map((p) =>
          eff("markBearer", { actor: p.code, code: C(137) }),
        ),
      );
    } else {
      log(
        s,
        "The streets empty. Each remaining investigator resigns.",
        "story",
      );
      for (const p of survivors(s)) {
        focus(s, p.code);
        elimination(s, "resigned");
      }
    }
    return;
  }
  if (s.scenarioId === C(168)) {
    if (s.agenda === 2) {
      log(
        s,
        "A Ritual. Test willpower (4). Each failure deals 1 direct horror.",
        "bad",
      );
      front(
        s,
        ...survivors(s).map((p) =>
          eff("test", {
            actor: p.code,
            skill: "willpower",
            difficulty: 4,
            title: "A Gathering",
            source: C(169),
          }),
        ),
      );
      if (
        !s.campaign.servantDefeated &&
        !s.enemies.some((en) => en.code === C(180)) &&
        !s.victory.includes(C(180))
      )
        spawn(s, C(180), C(174));
    } else {
      const queen = s.enemies.find((en) => en.code === C(179));
      if (queen) queen.code = "12179b";
      else {
        revealLocation(s, C(174));
        spawn(s, "12179b", C(174));
      }
      log(
        s,
        "Elokoss awakens. Brethren of Ash replaces both the act and agenda. Doom now deals direct damage.",
        "bad",
      );
      front(s, eff("engagement", { actor: "scenario" }));
    }
    return;
  }
  log(
    s,
    `The agenda advances. ${s.agenda <= 3 ? card(C(105 + s.agenda)).name : "The campus is consumed."}`,
    "bad",
  );
  if (s.agenda === 2)
    front(
      s,
      ...survivors(s).map((p) =>
        eff("test", {
          actor: p.code,
          skill: "willpower",
          difficulty: 3,
          title: "Past Curfew",
          source: "agenda1",
        }),
      ),
    );
  if (s.agenda === 3) {
    if (s.fireSetAside > 1) {
      s.encounterDiscard.push(...Array(s.fireSetAside - 1).fill(C(129)));
      s.fireSetAside = 1;
    }
    front(
      s,
      ...survivors(s).map((p) =>
        eff("test", {
          actor: p.code,
          skill: "agility",
          difficulty: 3,
          title: "Lit Up",
          source: "agenda2",
        }),
      ),
    );
  }
  if (s.agenda === 4) {
    for (const p of survivors(s)) {
      p.physicalTrauma++;
      p.status = "defeated";
      p.turnEnded = true;
    }
    finish(s, "overrun");
  }
}
function advanceAct(s: GameState) {
  if (s.rise) return riseObjectiveCheck(s, shoreRules);
  if (s.dim) return dimSweep(s, dimRules);
  if (atCurtain(s)) return curtainAct(s, stageRules);
  if (s.oath) return oathAct(s, oathRules);
  if (s.catacombs) return pallidAct(s, catacombRules);
  if (atHouse(s)) return houseAct(s, trainRules);
  if (atSpace(s)) return spaceAct(s, spaceRules);
  if (atUnseen(s)) return unseenAct(s, hillRules);
  if (atSentinel(s)) return sentinelAct(s, hillRules);
  if (s.scenarioId === CAMPUS.scenario)
    return advanceActivityAct(s, scholarRules);
  if (s.museum) return advanceMuseumAct(s, scholarRules);
  if (s.altar) return advanceAltarAct(s, scholarRules);
  if (s.echoes) return advanceEchoAct(s, guestRules);
  if (atParis(s)) return advanceParisAct(s, parisRules);
  if (s.scenarioId === DEV.scenario)
    return advanceDevourerAct(s, devourerRules);
  if (s.scenarioId === GATHERING.code)
    return advanceGatheringAct(s, gatheringRules);
  if (s.act === 1) {
    // Clues were paid as a group before advancing.
    s.act = 2;
    for (const en of [...s.enemies]) discardEnemy(s, en);
    for (const c of [C(117), C(116)])
      s.locations.find((l) => l.code === c)!.active = true;
    // "Attach 1 set-aside copy of Fire! to Your Friend's Room." A room that
    // is already burning keeps both copies; neither card leaves the game.
    const room = s.locations.find((l) => l.code === C(113))!;
    if (s.fireSetAside > 0) {
      if (room.fire) room.extraFire = (room.extraFire || 0) + 1;
      else room.fire = true;
      s.fireSetAside--;
    }
    s.encounterDiscard.push(...Array(s.fireSetAside).fill(C(129)));
    s.fireSetAside = 0;
    spawn(s, C(114), C(117));
    log(
      s,
      "Flames engulf the room. A masked figure waits in the dormitories. Reach Miskatonic Quad.",
      "story",
    );
  } else if (s.act === 2) {
    s.act = 3;
    for (const en of [...s.enemies])
      if (en.code !== C(114)) discardEnemy(s, en);
    s.enemies = [];
    s.victory = s.victory.filter((c) => c !== C(114));
    const room = s.locations.find((l) => l.code === C(113))!;
    if (room.fire)
      s.encounterDiscard.push(...Array(fireCopies(room)).fill(C(129)));
    room.fire = false;
    delete room.extraFire;
    room.clues = 0;
    room.active = false;
    for (const l of s.locations) if (l.code !== C(113)) l.active = true;
    log(
      s,
      `You escape the dorms. Search the campus and bring ${3 * partySize(s)} group clues to Orne Library.`,
      "story",
    );
  } else if (s.act === 3) {
    // Clues were paid by investigators at Orne Library.
    s.act = 4;
    const armitage: Asset = {
      ...instance(s, C(115)),
      exhausted: false,
      uses: 0,
      damage: 0,
      horror: 0,
    };
    s.player.assets.push(armitage);
    front(s, eff("chooseArmitage"));
    spawn(s, C(114), C(116));
    s.locations.find((l) => l.code === C(116))!.clues += 3 * partySize(s);
    for (let i = 0; i < partySize(s); i++) {
      const d = s.encounterDeck.indexOf(C(129)),
        x = s.encounterDiscard.indexOf(C(129));
      if (d >= 0) {
        s.encounterDeck.splice(d, 1);
        shuffle(s, s.encounterDeck);
      } else if (x >= 0) s.encounterDiscard.splice(x, 1);
      else break;
      front(s, eff("fire", { actor: s.leadInvestigator }));
    }
    log(
      s,
      "Dr. Armitage joins you. Defeat the Servant of Flame. Clues can now deal damage.",
      "story",
    );
  }
}
/** Only these encounters can remain in play after their revelation. */
const lastingEncounter = (code: string) =>
  code === PM.behind ||
  code === PM.pit ||
  code === O.jacket ||
  lastingCarcosa(code) ||
  code === U.tower ||
  code === ALTAR.song ||
  code === K.crowd ||
  code === P.frozen ||
  [C(125), C(129), C(157), C(159), C(193)].includes(code) ||
  lastingZealotEncounter(code) ||
  lastingDunwichEncounter(code);
const deRuntime = {
  front,
  choice,
  log,
  survivors,
  spawn,
  distance,
  availableConnections,
  ordered,
  shuffle,
  mysticDraw,
  discardTop,
  discardAsset,
  permanent,
  move,
  testStart,
};
const zealotRuntime = {
  front,
  choice,
  spawn,
  distance,
  placeDoom,
  shuffle,
  receiveDraw,
  log,
};
const originalRuntime = {
  front,
  choice,
  log,
  testStart,
  immune,
  tomeSecrets,
  spendSecret,
  lorePlays,
};
const ccRules = {
  front,
  choice,
  log,
  instance,
  shuffle,
  distance,
  availableConnections,
  spawn,
  engageEnemy,
  readyEnemy,
  sanity,
  totalDoom,
  placeDoom,
  effectiveShroud,
  testStart,
  discardAsset,
  removeHand,
  barricaded,
};
const shoreRules = {
  ...ccRules,
  clearDoom,
  discardEnemy,
  discardable,
  finish,
  groupClues,
};
const dimRules = {
  ...shoreRules,
  locationClues,
  enemyFight,
  enemyHealth,
  survivors,
  elimination,
  permanent,
};

const cultistEnemy = (code: string) =>
  card(code).type_code === "enemy" && hasTrait(code, "Cultist");
/** Distance includes zero. A Magician with no doom is a legal recipient. */
function magicianTargets(s: GameState, magician: Enemy) {
  const candidates = s.enemies
    .filter((en) => !en.doom)
    .map((en) => ({ en, steps: distance(s, magician.location, en.location) }))
    .filter((x) => Number.isFinite(x.steps));
  const nearest = Math.min(...candidates.map((x) => x.steps));
  return candidates.filter((x) => x.steps === nearest).map((x) => x.en);
}
function doomRecipient(
  s: GameState,
  code: string,
  candidates: Enemy[],
  next: Effect,
) {
  if (!candidates.length) return;
  if (candidates.length === 1) {
    front(s, { ...next, id: candidates[0].id });
    return;
  }
  choice(
    s,
    card(code).name,
    code === C(189)
      ? "Choose a nearest enemy with no doom. Place 1 doom on it."
      : `Choose a Cultist without doom. Place 1 doom on it (${next.amount} remaining).`,
    candidates.map((en) =>
      option(
        en.id,
        `${card(en.code).name} · ${card(en.location).name}`,
        [{ ...next, id: en.id }],
        `${en.damage} damage · ${en.exhausted ? "exhausted" : "ready"}`,
      ),
    ),
  );
}

/** Both treacheries choose the nearest eligible enemy before resolving
 * anything. A tie between enemies is separate from a tie between routes. */
function nearestEncounterEnemy(s: GameState, code: string) {
  const suspicion = code === C(160);
  const eligible = s.enemies
    .filter((en) => (suspicion ? !en.doom : !hasTrait(en.code, "Elite")))
    .map((en) => ({ en, steps: distance(s, en.location, s.player.location) }))
    .filter(({ steps }) => Number.isFinite(steps));
  const min = Math.min(...eligible.map(({ steps }) => steps));
  const nearest = eligible.filter(({ steps }) => steps === min);
  const effect = (en: Enemy) =>
    eff(suspicion ? "raiseSuspicions" : "pursuit", { code, id: en.id });
  if (!nearest.length) {
    if (suspicion) front(s, eff("surge"));
  } else if (nearest.length === 1) front(s, effect(nearest[0].en));
  else
    choice(
      s,
      card(code).name,
      suspicion
        ? "Choose a nearest enemy without doom to receive 1 doom."
        : "Choose a nearest non-Elite enemy to move once toward you.",
      nearest.map(({ en }) =>
        option(
          en.id,
          `${card(en.code).name} · ${card(en.location).name}`,
          [effect(en)],
          `${en.damage} damage · ${en.exhausted ? "exhausted" : "ready"}`,
        ),
      ),
    );
}
function encounter(s: GameState, c: string) {
  if (s.oath && oathEncounter(s, c, oathRules)) return;
  if (s.catacombs && pallidEncounter(s, c, catacombRules)) return;
  if (s.rise && riseEncounter(s, c, shoreRules)) return;
  if (s.dim && dimEncounter(s, c, dimRules)) return;
  if (revealCarcosa(s, c, ccRules)) return;
  if (atUnseen(s) && revealUnseen(s, c, hillRules)) return;
  if (atSentinel(s) && sentinelEncounter(s, c, hillRules)) return;
  if (s.museum && encounterMuseum(s, c, scholarRules)) return;
  if (s.altar && encounterAltar(s, c, scholarRules)) return;
  if (s.king && kingEncounter(s, c, scholarRules)) return;
  if (s.echoes && echoesEncounter(s, c, guestRules)) return;
  if (atParis(s) && parisEncounter(s, c, parisRules)) return;
  if (houseEncounter(s, c, trainRules)) return;
  if (expressEncounter(s, c, trainRules)) return;
  if (spaceEncounter(s, c, spaceRules)) return;
  if (c === CAMPUS.jazz)
    return resolveActivity(
      s,
      eff("activity", { source: "jazz" }),
      scholarRules,
    );
  log(s, `Encounter: ${card(c).name}.`, "bad");
  const site = gatheringSpawn(c) || masksSpawn(s, c);
  if (site) {
    if (s.locations.some((l) => l.active && l.code === site)) spawn(s, c, site);
    else {
      s.encounterDiscard.push(c);
      log(
        s,
        `${card(c).name} is discarded because ${card(site).name} is not in play.`,
      );
    }
    return;
  }
  if (revealZealot(s, c, zealotRuntime)) return;
  if (revealDunwich(s, c, deRuntime)) {
    if (c === DE.country) {
      handSlotCheck(s, s.player);
      const spell = s.player.assets.find((a) =>
        card(a.code).slot?.startsWith("Arcane"),
      );
      if (spell) front(s, eff("checkSlots", { code: spell.code }));
    }
    return;
  }
  if (card(c).type_code === "enemy") {
    spawn(
      s,
      c,
      s.player.location,
      undefined,
      c === MUSEUM.horror ||
        (c >= "01159" && c <= "01182") ||
        (c >= DE.visions && c <= DE.servant) ||
        (c >= CC.swift && c <= CC.roach),
    );
    return;
  }
  switch (c) {
    case DEV.wrath:
      testStart(s, "treachery", "willpower", 5, card(c).name, undefined, c);
      break;
    case MASK.shadow:
      front(s, eff("masks", { source: "shadow", code: c }));
      break;
    case MASK.lead:
      if (!s.player.clues) front(s, eff("surge"));
      else
        testStart(s, "treachery", "intellect", 4, card(c).name, undefined, c);
      break;
    case "12124":
      choice(
        s,
        "Cosmic Evils",
        "Choose the doom, or endure the pain and draw another encounter.",
        [
          option("doom", "Place 1 doom", [eff("doom", { amount: 1 })]),
          option("pain", "Take 1 damage and 1 horror · Surge", [
            eff("damage", { damage: 1, horror: 1, direct: true }),
            eff("surge"),
          ]),
        ],
      );
      break;
    case "12193":
    case "12125":
      if (!s.player.threats.includes(c)) s.player.threats.push(c);
      else s.encounterDiscard.push(c);
      break;
    case "12176":
    case "12190":
    case "12191":
    case "12192":
    case "12194":
    case "12195":
      testStart(
        s,
        "treachery",
        c === C(192) ? "agility" : "willpower",
        c === C(176) || c === C(191) ? 4 : 3,
        card(c).name,
        undefined,
        c,
      );
      break;
    case "12126":
      if (s.player.clues === 0) front(s, eff("surge"));
      else
        testStart(
          s,
          "treachery",
          "intellect",
          3,
          "Forbidden Secrets",
          undefined,
          c,
        );
      break;
    case "12127":
      choice(
        s,
        "Extraplanar Visions",
        "Choose a skill. Difficulty equals the number of cards in your hand.",
        (["willpower", "intellect"] as Skill[]).map((k) =>
          option(k, `${k} (${stats(s, k)})`, [
            eff("test", {
              skill: k,
              difficulty: s.player.hand.length,
              title: card(c).name,
              source: c,
            }),
          ]),
        ),
      );
      break;
    case "12128":
      testStart(
        s,
        "treachery",
        "willpower",
        3,
        "Wild Compulsion",
        undefined,
        c,
      );
      break;
    case "12129":
      fire(s);
      break;
    case "12130":
      choice(
        s,
        "Noxious Smoke",
        "Choose a skill to escape the smoke.",
        (["willpower", "agility"] as Skill[]).map((k) =>
          option(k, `${k} (${stats(s, k)})`, [
            eff("test", {
              skill: k,
              difficulty: 3,
              title: card(c).name,
              source: c,
            }),
          ]),
        ),
      );
      break;
    case "12131":
      testStart(
        s,
        "treachery",
        "willpower",
        s.enemies.some((e) => e.location === s.player.location) ? 4 : 2,
        "Mutated!",
        undefined,
        c,
      );
      break;
    case "12157":
      if (location(s).arcaneLock) {
        s.encounterDiscard.push(c);
        log(
          s,
          "Arcane Lock is already attached here. Discard the second copy.",
        );
      } else location(s).arcaneLock = true;
      break;
    case "12158":
    case "12165":
      testStart(s, "treachery", "agility", 3, card(c).name, undefined, c);
      break;
    case "12159":
      location(s).flashFloods = (location(s).flashFloods || 0) + 1;
      break;
    case "12160":
    case "12163":
      nearestEncounterEnemy(s, c);
      break;
    case "12161":
      testStart(
        s,
        "treachery",
        "intellect",
        s.player.clues >= 2 ? 4 : 2,
        card(c).name,
        undefined,
        c,
      );
      break;
    case "12167":
      testStart(
        s,
        "treachery",
        "willpower",
        2 + s.player.damage,
        card(c).name,
        undefined,
        c,
      );
      break;
  }
}
type Allocation = Record<string, { damage: number; horror: number }>;
function damageWindow(s: GameState, e: Effect) {
  if (e.damage && e.damage > 0 && s.player.threats.includes(ALTAR.song)) {
    const songs = s.player.threats.filter((c) => c === ALTAR.song);
    s.player.threats = s.player.threats.filter((c) => c !== ALTAR.song);
    s.encounterDiscard.push(...songs);
    e.damage += songs.length * 2;
    log(
      s,
      "Psychopomp’s Song increases damage by " + songs.length * 2 + ".",
      "bad",
    );
  }
  if (lightActive(s)) e.direct = true;
  if ((e.damage || e.horror) && offerDevilsLuck(s, e, cvRules)) return;
  if ((e.damage || e.horror) && offerWorse(s, e, fieldRules)) return;
  if (beastAssignment(s, e, ccRules)) return;
  const dmg = e.damage || 0,
    hor = e.horror || 0;
  const allocations = structuredClone(
    (e.data?.allocations || {}) as Allocation,
  );
  if (!dmg && !hor) {
    const remaining = (e.data?.remaining || []) as Effect[];
    if (remaining.length) {
      const [next, ...rest] = remaining;
      front(s, { ...next, data: { allocations, remaining: rest } });
    } else
      front(
        s,
        eff("applyDamage", {
          source: e.source,
          data: { ...e.data, allocations },
        }),
      );
    return;
  }
  const type = dmg > 0 ? "damage" : "horror";
  // The Key redirects the first point assigned to the investigator. It can
  // also take normal non-direct horror as an asset.
  const ys =
    type === "horror" &&
    s.player.assets.find(
      (a) =>
        a.code === "03315" &&
        a.horror + (allocations[a.id]?.horror || 0) <
          (card(a.code).sanity || 0),
    );
  // Miskatonic Archaeology Funding limits the current assignment, not the
  // damage or horror already on an asset from an earlier source.
  const fundedPoint =
    has(s, "60232") &&
    s.player.assets.some(
      (a) => hasTrait(a.code, "Miskatonic") && allocations[a.id]?.[type] > 0,
    );
  const eligible = e.direct
    ? []
    : survivors(s)
        .filter((p) => p.location === s.player.location)
        .flatMap((p) =>
          p.assets.filter(
            (a) =>
              p.code === s.player.code ||
              (!allyBlanked(p, a.code) &&
                ((type === "damage" &&
                  [C(16), C(27), GU.grit].includes(a.code)) ||
                  // Rookie Cop and Detective Sherman take damage and horror dealt
                  // to other investigators.
                  a.code === F.xavier ||
                  a.code === "60157" ||
                  a.code === "60177")),
          ),
        )
        .filter(
          (a) =>
            !(fundedPoint && hasTrait(a.code, "Miskatonic")) &&
            (card(a.code)[type === "damage" ? "health" : "sanity"] || 0) >
              a[type] + (allocations[a.id]?.[type] || 0),
        );
  if (!eligible.length) {
    const self = allocations[s.player.code] || { damage: 0, horror: 0 };
    if (ys && !e.data?.keyMoved) {
      (allocations[ys.id] ??= { damage: 0, horror: 0 }).horror++;
      self.horror += hor - 1;
    } else self[type] += type === "damage" ? dmg : hor;
    allocations[s.player.code] = self;
    front(
      s,
      eff("damage", {
        damage: type === "damage" ? 0 : dmg,
        horror: type === "horror" ? 0 : hor,
        direct: e.direct,
        source: e.source,
        data: { ...e.data, allocations },
      }),
    );
    return;
  }
  const assign = (id: string): Effect[] => {
    const next = structuredClone(allocations);
    next[id] ||= { damage: 0, horror: 0 };
    const redirect = ys && id === s.player.code && !e.data?.keyMoved;
    if (redirect) (next[ys.id] ??= { damage: 0, horror: 0 }).horror++;
    else next[id][type]++;
    return [
      eff("damage", {
        damage: dmg - (type === "damage" ? 1 : 0),
        horror: hor - (type === "horror" ? 1 : 0),
        direct: e.direct,
        source: e.source,
        data: {
          ...e.data,
          allocations: next,
          ...(redirect ? { keyMoved: true } : {}),
        },
      }),
    ];
  };
  const steamAssets =
    e.source === X.steam && type === "damage"
      ? eligible.filter((a) => s.player.assets.includes(a))
      : [];
  const even = e.source === PM.eyes && type === "horror";
  const assigned = (id: string) => allocations[id]?.horror || 0;
  const minimum = even
    ? Math.min(assigned(s.player.code), ...eligible.map((a) => assigned(a.id)))
    : 0;
  const assets = even
    ? eligible.filter((a) => assigned(a.id) === minimum)
    : eligible;
  choice(
    s,
    `Assign ${dmg ? `${dmg} damage` : ""}${dmg && hor ? " and " : ""}${hor ? `${hor} horror` : ""}`,
    "Choose where each point goes. All assigned damage and horror are applied together.",
    [
      ...(steamAssets.length ||
      (even && assigned(s.player.code) > minimum) ||
      (type === "horror" && assets.some((a) => hasTrait(a.code, "Composure")))
        ? []
        : [
            option(
              "self",
              `${card(s.player.code).name} · take 1 ${type}`,
              assign(s.player.code),
            ),
          ]),
      ...(steamAssets.length ? steamAssets : assets).map((a) =>
        option(
          a.id,
          `${card(a.code).name} (${card(party(s).find((p) => p.assets.some((x) => x.id === a.id))!.code).name}) · take 1 ${type}`,
          assign(a.id),
          `${a[type] + (allocations[a.id]?.[type] || 0)} of ${card(a.code)[type === "damage" ? "health" : "sanity"]} ${type} assigned`,
        ),
      ),
    ],
  );
}
/** "You may disengage from each enemy and move." An initiated effect resolves
 * as much as it can: with nowhere to move, the investigator may still
 * disengage. With neither a destination nor an engaged enemy nothing can
 * change, so no empty question is asked. */
function disengageAndMove(
  s: GameState,
  title: string,
  description: string,
  destinations: string[],
) {
  const moves = destinations
    .filter((c) => !movementBlocked(s, c))
    .map((c) =>
      option(c, `Move to ${card(c).name}`, [
        eff("disengage"),
        eff("move", { target: c }),
      ]),
    );
  if (moves.length) {
    choice(s, title, description, [...moves, option("stay", "Stay here", [])]);
    return;
  }
  if (!engaged(s).length) return;
  choice(
    s,
    title,
    "There is no location to move to. You may still disengage from every enemy engaged with you.",
    [
      // A ready enemy left at this location engages again at once; only
      // exhausted enemies stay disengaged.
      option("disengage", "Disengage from each enemy", [
        eff("disengage"),
        eff("engagement"),
      ]),
      option("stay", "Stay engaged", []),
    ],
  );
}
function drain(s: GameState) {
  let iterations = 0;
  sweepAttachments(s);
  while (
    s.queue.length &&
    !s.event &&
    !s.decision &&
    !s.test &&
    !s.window &&
    s.status === "playing"
  ) {
    if (++iterations > 500) throw new Error("Effect loop exceeded safe bound");
    const e = s.queue.shift()!;
    if (e.actor && e.actor !== "scenario") focus(s, e.actor);
    if (
      e.actor !== "scenario" &&
      s.player.status !== "active" &&
      ![
        "nextTurn",
        "investigationEnd",
        "enemyPhase",
        "enemyAttacks",
        "upkeep",
        "roundEnd",
        "newRound",
        "investigation",
        "finish",
        "act2check",
        "engagement",
        "advanceAct",
        "doom",
        "endEncounter",
        // A canceled encounter card still goes to the discard pile when the
        // investigator who canceled it is defeated by the price of doing so.
        "discardCanceled",
        "finishLimbo",
        "endTest",
        "exhaustEnemy",
        "queuedTest",
        "endResolution",
        "resumeWindow",
      ].includes(e.kind)
    )
      continue;
    if (REACTIONS.has(e.kind) && !mayParticipate(s, s.player.code)) continue;
    const before = visibleSnapshot(s);
    const agendaBefore = s.agenda;
    if (
      [
        "perform",
        "encounter",
        "revelation",
        "draw",
        "advanceAct",
        "doom",
      ].includes(e.kind)
    ) {
      if (!s.resolutionDepth) resetEncounter(s);
      s.resolutionDepth = (s.resolutionDepth || 0) + 1;
      front(s, eff("endResolution", { actor: "scenario" }));
    }
    switch (e.kind) {
      case "endResolution":
        s.resolutionDepth = Math.max(0, (s.resolutionDepth || 0) - 1);
        if (!s.resolutionDepth) resetEncounter(s);
        break;
      case "playerWindow":
        openWindow(s, {
          timing: "phase",
          title: e.title!,
          actor: s.player.code,
        });
        break;
      case "resumeWindow":
        openWindow(s, e.data!.window as unknown as PlayerWindow);
        break;
      case "orderEffects": {
        const groups = e.data!.groups as TimingGroup[];
        const available = groups
          .map((g, i) => ({ g, i }))
          .filter(({ g }) => timingEligible(s, g));
        if (!available.length) break;
        const priority = Math.min(...available.map(({ g }) => g.priority));
        const eligible = available.filter(({ g }) => g.priority === priority);
        const next = (i: number) => [
          ...groups[i].effects,
          { ...e, data: { groups: groups.filter((_, n) => n !== i) } },
        ];
        if (eligible.length === 1) front(s, ...next(eligible[0].i));
        else {
          focus(
            s,
            party(s).find((p) => p.code === e.target && p.status === "active")
              ?.code || s.leadInvestigator,
          );
          choice(
            s,
            e.title || "Choose effect order",
            `${card(s.player.code).name} chooses the next effect. Resolve it completely before choosing another.`,
            eligible.map(({ g, i }) => option(String(i), g.label, next(i))),
          );
        }
        break;
      }
      case "chooseLead":
        if (survivors(s).length === 1)
          s.leadInvestigator = survivors(s)[0].code;
        else
          choice(
            s,
            "Choose lead investigator",
            "The lead investigator has left the scenario. Choose a remaining investigator to lead the group.",
            survivors(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("setLead", { target: p.code, actor: "scenario" }),
              ]),
            ),
          );
        break;
      case "setLead":
        s.leadInvestigator = e.target!;
        log(
          s,
          `${card(e.target!).name} is now the lead investigator.`,
          "story",
        );
        break;
      case "finishLimbo":
        for (const id of e.data!.ids as string[]) {
          const c = s.limbo?.find((x) => x.id === id);
          if (c && card(c.code).type_code === "event")
            heirloom(
              s,
              c.code,
              party(s).find((p) => p.code === c.owner),
            );
        }
        leaveLimbo(s, e.data!.ids as string[]);
        break;
      case "endTest":
        delete s.player.flags.boneSlot;
        leaveLimbo(s, e.data!.ids as string[]);
        s.testInProgress = false;
        if (s.queuedTests?.length) {
          // Finish the action/event containing this test before starting a
          // queued test. Queued tests are FIFO, not nested effect-stack entries.
          let after = 0;
          while (
            [
              "finishLimbo",
              "freeMove",
              "endResolution",
              "endEncounter",
            ].includes(s.queue[after]?.kind)
          )
            after++;
          s.queue.splice(after, 0, eff("queuedTest", { actor: "scenario" }));
        }
        break;
      case "queuedTest": {
        const next = s.queuedTests?.shift();
        if (!next) {
          // Called by the Mists reserves the test before dealing its damage.
          // If it defeated the last queued performer, release that reservation.
          s.testInProgress = false;
          break;
        }
        focus(s, next.actor);
        if (s.player.status !== "active") {
          front(s, eff("queuedTest", { actor: "scenario" }));
          break;
        }
        s.testInProgress = true;
        beginCommit(s, next.test);
        break;
      }
      case "chooseMind":
        beginCommit(s, e.data!.test as Test, e.skill);
        break;
      case "guardian":
        guardianEffect(s, e, guardianRules);
        break;
      case "scholar":
        scholarEffect(s, e, libraryRules);
        break;
      case "dunwichSeeker":
        resolveDunwichSeeker(s, e, scholarRules);
        break;
      case "paris":
        resolveParis(s, e, parisRules);
        break;
      case "archive":
        resolveEchoes(s, e, guestRules);
        break;
      case "archiveThreshold":
        advanceAgenda(s);
        break;
      case "reception":
        resolveKing(s, e, scholarRules);
        break;
      case "altar":
        resolveAltar(s, e, scholarRules);
        break;
      case "museum":
        resolveMuseum(s, e, scholarRules);
        break;
      case "activity":
      case "activityAlly":
        resolveActivity(s, e, scholarRules);
        break;
      case "originalCard":
        originalCard(s, e, originalRuntime);
        break;
      case "originalReaction":
        if (timingEligible(s, group(e.kind, [e])))
          originalReaction(s, e, originalRuntime);
        break;
      case "hubertKey": {
        const key = asset(s, e.id);
        if (key?.code === "03269") {
          discardAsset(s, key.id);
          s.player.horror = Math.max(0, s.player.horror - 2);
          log(s, "St. Hubert’s Key was discarded to heal 2 horror.", "good");
        }
        break;
      }
      case "defeatCheck":
        if (s.player.flags.cheatingDeath) break;
        if (!e.data?.hubertAsked && defeatedByHorror(s)) {
          const key = has(s, "03269");
          if (key && roleLegal(s.player, key.code)) {
            const resume = { ...e, data: { ...e.data, hubertAsked: true } };
            choice(
              s,
              card(key.code).name,
              "Discard the Key to heal 2 horror before checking defeat?",
              [
                option("heal", "Discard and heal 2 horror", [
                  eff("hubertKey", { id: key.id }),
                  resume,
                ]),
                option("keep", "Keep the Key", [resume]),
              ],
            );
            break;
          }
        }
        if (
          (s.player.damage >= health(s) || defeatedByHorror(s)) &&
          offerCheatDeath(s, e, covertRules)
        )
          break;
        if (
          e.source === D.shoggoth &&
          (s.player.damage >= health(s) || defeatedByHorror(s))
        ) {
          (s.campaign.killed ??= []).push(s.player.code);
          log(s, `Crazed Shoggoth kills ${card(s.player.code).name}.`, "bad");
          elimination(s, "defeated");
          break;
        }
        checkDefeat(s);
        break;
      case "defeat":
        if (e.source === "physical") s.player.physicalTrauma++;
        else s.player.mentalTrauma++;
        elimination(s, "defeated");
        break;
      case "resumeTest":
        s.test = e.data!.test as unknown as Test;
        s.testInProgress = true;
        if (e.data?.gambled) finishReveal(s, true);
        else if (e.data?.unseen) finishReveal(s);
        else if (e.data?.afterToken) postTokenChoices(s, s.test);
        else if (s.test.pending) {
          if (!offerContingency(s)) finishReveal(s);
        } else if (e.data?.reveal) reveal(s);
        else if (s.test.stage === "revealed") {
          refreshTest(s);
          logTestResult(s);
        }
        break;
      case "restoreTurn":
        break;
      case "daniela": {
        const en = activeEnemy(s, e.id);
        if (!en || printedInvestigator(s) !== C(1) || s.player.flags.daniela)
          break;
        const weapons = s.player.assets.filter(
          (a) =>
            [C(2), C(19), C(20), C(28), C(29), C(45), C(77), C(86)].includes(
              a.code,
            ) &&
            (WEAPONS[a.code].uses !== "ammo" || a.uses > 0),
        );
        choice(
          s,
          "Daniela strikes back",
          `Daniela’s reaction: after the enemy attack resolves, fight ${card(en.code).name} without spending an action (once per round). This is a counterattack, not a defense: it does not prevent the damage or horror. A firearm still spends 1 ammo.`,
          [
            option("basic", "Fight · bare hands", [
              eff("flag", { source: "daniela" }),
              eff("perform", { title: "fight", target: en.id }),
            ]),
            ...weapons.map((a) =>
              option(a.id, `Fight · ${card(a.code).name}`, [
                eff("flag", { source: "daniela" }),
                eff("perform", { title: "fight", target: en.id, source: a.id }),
              ]),
            ),
            // The reaction supplies one fight. A second action icon must
            // still be paid on Daniela's turn.
            ...weapons
              .filter(
                (a) => a.code === C(28) && ownTurn(s) && s.player.actions > 0,
              )
              .map((a) =>
                option(
                  `heavy:${a.id}`,
                  "Sledgehammer · +3 combat · spend 1 additional action",
                  [
                    eff("flag", { source: "daniela" }),
                    eff("perform", {
                      title: "sledgehammer",
                      target: en.id,
                      source: a.id,
                      data: { reaction: true },
                    }),
                  ],
                ),
              ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "elderDamage":
        if (s.enemies.some((en) => en.location === s.player.location))
          choice(
            s,
            "Daniela’s elder sign",
            "Deal 1 damage to an enemy at your location.",
            s.enemies
              .filter((en) => en.location === s.player.location)
              .map((en) =>
                option(en.id, card(en.code).name, [
                  eff("enemyDamage", { id: en.id, amount: 1 }),
                ]),
              ),
          );
        break;
      case "covert": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Covert Ops",
            "Exhaust Covert Ops after evading to draw a card or move.",
            [
              option("draw", "Draw 1 card", [
                eff("exhaust", { id: a.id }),
                eff("draw"),
              ]),
              ...moveDestinations(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("exhaust", { id: a.id }),
                  eff("move", { target: c }),
                ]),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "assetReward": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            a.code === C(54) ? "Sticky Fingers (2)" : card(a.code).name,
            `Exhaust this asset to ${e.source === "gain" ? "gain a resource" : "draw a card"}.`,
            [
              option("use", "Use ability", [
                eff("exhaust", { id: a.id }),
                eff(e.source!, { amount: e.amount }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "operativeAttack": {
        const en = activeEnemy(s, e.id);
        if (en) {
          readyEnemy(s, en);
          front(s, eff("attack", { id: en.id }));
          engageEnemy(s, en, s.player.code);
        }
        break;
      }
      case "autoEvade":
        choice(
          s,
          "Breaking and Entering",
          "You succeeded by at least 2. You may automatically evade an enemy here.",
          [
            ...s.enemies
              .filter(
                (en) =>
                  en.location === s.player.location &&
                  !immune(en.code) &&
                  (en.code !== S.yog || !!en.blanked),
              )
              .map((en) =>
                option(en.id, `Evade ${card(en.code).name}`, [
                  eff("evadeEnemy", { id: en.id }),
                ]),
              ),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "evadeEnemy":
        evadeEnemy(s, e.id!);
        break;
      case "freeMove":
        disengageAndMove(
          s,
          "Slip into the shadows",
          "You may disengage from every enemy and move to a connecting location.",
          availableConnections(s),
        );
        break;
      case "aleks": {
        const a = asset(s, e.id);
        if (!a) break;
        choice(
          s,
          "Aleksey Saburov",
          "At the beginning of your turn, heal 1 damage or horror from Aleksey.",
          [
            ...(a.damage
              ? [
                  option("damage", "Heal 1 damage", [
                    eff("healAsset", { id: a.id, damage: 1 }),
                  ]),
                ]
              : []),
            ...(a.horror
              ? [
                  option("horror", "Heal 1 horror", [
                    eff("healAsset", { id: a.id, horror: 1 }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "healAsset": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((a) => a.id === e.id);
        if (a) {
          a.damage = Math.max(0, a.damage - (e.damage || 0));
          a.horror = Math.max(0, a.horror - (e.horror || 0));
        }
        break;
      }
      case "bandage": {
        const a = asset(s, e.id),
          target =
            party(s).find((p) => p.code === e.target) ||
            party(s)
              .flatMap((p) => p.assets)
              .find((a) => a.id === e.target);
        if (
          a &&
          a.uses > 0 &&
          target &&
          target.damage > 0 &&
          (!("status" in target) ||
            (target.status === "active" && canHealDamage(target)))
        )
          choice(
            s,
            "Bandages",
            `Spend 1 supply to heal 1 damage from ${card(target.code).name}.`,
            [
              option("heal", "Use Bandages", [
                eff("supply", { id: a.id }),
                eff("healCard", { target: e.target }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "healCard": {
        const target =
          party(s).find((p) => p.code === e.target) ||
          party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === e.target);
        if (target)
          healDamage(s, "status" in target ? target.code : target.id, 1);
        break;
      }
      case "supply": {
        const a = asset(s, e.id);
        if (a) useSupply(s, a);
        break;
      }
      case "hunterInstinct": {
        // Hunter's Instinct (2): "Add a level 0-2 event in your discard pile
        // to your hand."
        const a = s.player.assets.find(
          (x) =>
            [C(74), "60574"].includes(x.code) && !x.exhausted && x.uses > 0,
        );
        const top = a?.code === "60574" ? 2 : 0;
        const eligible = s.player.discard.filter(
          (c) =>
            card(c.code).type_code === "event" &&
            (card(c.code).xp || 0) <= top &&
            !card(c.code).subtype_code,
        );
        if (a && a.uses > 0 && !a.exhausted && eligible.length)
          choice(
            s,
            "Hunter’s Instinct",
            `After engaging an enemy, exhaust this asset and spend 1 supply to recover a level ${top ? "0-2" : "0"} event.`,
            [
              ...eligible.map((c) =>
                option(c.id, card(c.code).name, [
                  eff("exhaust", { id: a.id }),
                  eff("supply", { id: a.id }),
                  eff("recover", { id: c.id }),
                ]),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "recover": {
        const i = s.player.discard.findIndex((c) => c.id === e.id);
        if (i >= 0) s.player.hand.push(...s.player.discard.splice(i, 1));
        break;
      }
      case "lookFound": {
        const eligible = foundCards(s, s.player, e.amount || 0);
        if (eligible.length)
          choice(
            s,
            "Look what I found!",
            "Pay 2 resources to discover up to 2 clues after failing an investigation.",
            [
              ...eligible
                .filter(
                  (c, i) => eligible.findIndex((x) => x.code === c.code) === i,
                )
                .map((c) =>
                  option(
                    c.code === "60524" ? "nearby" : "play",
                    c.code === "60524"
                      ? "Level 2 · choose clues here or nearby"
                      : "Play · discover 2 clues here",
                    [
                      eff("payEvent", { id: c.id, amount: 2 }),
                      eff(c.code === "60524" ? "nearbyClues" : "discover", {
                        amount: 2,
                      }),
                      eff("finishLimbo", { data: { ids: [c.id] } }),
                      // A second copy may answer the same failed test.
                      eff("lookFound", { amount: e.amount }),
                    ],
                  ),
                ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "nearbyClues": {
        // Discover the two together when both come from a single location.
        const places = foundLocations(s, s.player);
        const options = places.flatMap((l, i) => {
          const name = card(l.code).name;
          const choices = places
            .slice(i + 1)
            .map((other) =>
              option(
                `${l.code}:${other.code}`,
                `1 at ${name} and 1 at ${card(other.code).name}`,
                [
                  eff("discover", { target: l.code }),
                  eff("discover", { target: other.code }),
                ],
              ),
            );
          if (l.clues >= 2 || places.length === 1) {
            const amount = Math.min(2, l.clues);
            choices.push(
              option(l.code, `${amount} at ${name}`, [
                eff("discover", { target: l.code, amount }),
              ]),
            );
          }
          return choices;
        });
        if (options.length === 1) front(s, ...options[0].effects);
        else if (options.length)
          choice(
            s,
            "Look what I found!",
            "Choose where to discover the clues.",
            options,
          );
        break;
      }
      case "cleaverBonus":
        choice(
          s,
          "Meat Cleaver",
          "Take 1 horror to deal 1 additional damage with this attack?",
          [
            option("horror", "Take 1 horror · +1 damage", [
              eff("damage", { horror: 1 }),
              eff("weaponTest", { target: e.target, id: e.id, amount: 1 }),
            ]),
            option("skip", "Attack normally", [
              eff("weaponTest", { target: e.target, id: e.id }),
            ]),
          ],
        );
        break;
      case "weaponTest": {
        const en = activeEnemy(s, e.target),
          a = asset(s, e.id);
        if (!en || !a) break;
        const bonus =
          (a.code === C(85) ? 2 : 1) +
          (sanity(s) - s.player.horror <= 3 ? 1 : 0);
        const test = testStart(
          s,
          "fight",
          "combat",
          enemyFight(s, en),
          `Fight ${card(en.code).name}`,
          en.id,
          a.id,
          bonus,
        );
        test.extraDamage = e.amount || 0;
        break;
      }
      case "cleaverHeal":
        if (!activeEnemy(s, e.id) && s.player.horror > 0)
          choice(
            s,
            "Meat Cleaver",
            "After defeating an enemy, you may heal 1 horror.",
            [
              option("heal", "Heal 1 horror", [eff("heal", { horror: 1 })]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "chooseKitSkill":
        choice(
          s,
          "Thieves’ Kit",
          "Choose the skill for this investigation.",
          (["intellect", "agility"] as Skill[]).map((skill) =>
            option(skill, `${skill} (${stats(s, skill, "investigate")})`, [
              eff("kitTest", { id: e.id, target: e.target, skill }),
            ]),
          ),
        );
        break;
      case "kitTest":
        testStart(
          s,
          "investigate",
          e.skill!,
          effectiveShroud(s.locations.find((l) => l.code === e.target)!),
          `Investigate ${card(e.target!).name}`,
          e.target,
          e.id,
        );
        break;
      case "paintTown": {
        const top = s.encounterDeck
          .slice(0, 9)
          .filter(
            (c) =>
              card(c).type_code === "enemy" &&
              !card(c).traits?.includes("Elite"),
          );
        if (top.length)
          choice(
            s,
            "Paint the Town Red",
            "Draw one of these non-Elite enemies and gain resources equal to its printed health.",
            [...new Set(top)].map((c) =>
              option(c, `${card(c).name} · ${card(c).health} resources`, [
                eff("drawSearchedEnemy", { code: c }),
              ]),
            ),
          );
        else {
          shuffle(s, s.encounterDeck);
          log(s, "No non-Elite enemy found. Shuffle the encounter deck.");
        }
        break;
      }
      case "drawSearchedEnemy": {
        const i = s.encounterDeck.indexOf(e.code!);
        if (i >= 0) s.encounterDeck.splice(i, 1);
        shuffle(s, s.encounterDeck);
        gainResources(s, s.player, card(e.code!).health || 0);
        log(s, `Encounter revealed: ${card(e.code!).name}.`, "bad");
        front(s, eff("revelation", { code: e.code }));
        break;
      }
      case "prestidigitation": {
        if (s.player.flags.languor_asset || voices(s.player)) break;
        const eligible = s.player.hand.filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            card(c.code).traits?.includes("Item") &&
            Math.max(0, (card(c.code).cost || 0) - 2) <= s.player.resources &&
            (!card(c.code).is_unique ||
              !survivors(s).some((p) =>
                p.assets.some((a) => a.code === c.code),
              )),
        );
        if (eligible.length)
          choice(
            s,
            "Prestidigitation",
            "Play an Item with a 2-resource discount. Return an Item you control to your hand at the end of this turn.",
            eligible.map((c) =>
              option(
                c.id,
                `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 2)} resources`,
                [eff("discountEquip", { id: c.id })],
              ),
            ),
          );
        break;
      }
      case "discountEquip": {
        const c = handCard(s, e.id);
        if (c) {
          front(s, eff("equip", { id: c.id }));
          spend(s, Math.max(0, (card(c.code).cost || 0) - 2));
          s.player.flags.prestidigitation = true;
        }
        break;
      }
      case "returnItem": {
        const items = s.player.assets.filter(
          (a) =>
            card(a.code).type_code === "asset" &&
            card(a.code).traits?.includes("Item"),
        );
        if (items.length)
          choice(
            s,
            "Prestidigitation · curtain call",
            "Return an Item asset you control to your hand.",
            items.map((a) =>
              option(a.id, card(a.code).name, [
                eff("returnAsset", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "returnAsset": {
        const owner = party(s).find((p) => p.assets.some((a) => a.id === e.id));
        const a = owner?.assets.find((a) => a.id === e.id);
        if (owner && a && !permanent(a.code) && a.code !== DIM.pallid) {
          owner.assets = owner.assets.filter((x) => x.id !== a.id);
          releaseSealed(s, a);
          if (a.code === O.daniel) break;
          const recipient =
            party(s).find((q) => q.code === a.borrowedFrom) || owner;
          recipient.hand.push({ id: a.id, code: a.code });
          if (["60260", "60205", "01008", F.bandolier].includes(a.code))
            handSlotCheck(s, owner);
          log(
            s,
            `${card(a.code).name} returns to ${card(recipient.code).name}’s hand.`,
          );
        }
        break;
      }
      case "returnShove": {
        const c = s.player.discard.find((c) => c.code === C(79));
        if (c) front(s, eff("recover", { id: c.id }));
        break;
      }
      case "chooseArmitage": {
        const current = party(s).find((p) =>
          p.assets.some((a) => a.code === C(115)),
        );
        if (current && survivors(s).length > 1)
          choice(
            s,
            "Dr. Henry Armitage",
            "Choose the investigator who will take control of Dr. Armitage.",
            survivors(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("giveArmitage", { target: p.code }),
              ]),
            ),
          );
        break;
      }
      case "giveArmitage": {
        const from = party(s).find((p) =>
            p.assets.some((a) => a.code === C(115)),
          ),
          to = party(s).find((p) => p.code === e.target);
        if (from && to && from !== to) {
          const a = from.assets.find((a) => a.code === C(115))!;
          from.assets = from.assets.filter((x) => x.id !== a.id);
          to.assets.push(a);
        }
        break;
      }
      case "drawOne": {
        const cards: Instance[] = [];
        const emptyDeckEffects: Effect[] = [];
        let horror = 0,
          empty = false;
        for (let i = 0; i < (e.amount || 1); i++) {
          if (!s.player.deck.length) {
            if (!s.player.discard.length) {
              empty = true;
              break;
            }
            // Delayed recoveries lose track of an event once it changes zones.
            for (const c of s.player.discard)
              delete s.player.flags[`returnEvent_${c.id}`];
            s.player.deck = shuffle(s, s.player.discard.splice(0));
            horror++;
            e.title = "Deck reshuffled";
            log(
              s,
              `${card(s.player.code).name} has an empty deck. Reshuffle the discard pile; the replacement draw and 1 horror resolve together.`,
            );
          }
          cards.push(s.player.deck.shift()!);
          emptyDeckEffects.push(...veilTrigger(s, s.player));
        }
        front(
          s,
          eff("drawBatch", { data: { cards }, horror }),
          ...emptyDeckEffects,
          ...(empty
            ? [eff("defeat", { source: "mental", title: "Deck exhausted" })]
            : []),
        );
        break;
      }
      case "drawBatch": {
        const cards = e.data!.cards as Instance[];
        if (e.horror)
          front(
            s,
            eff("damage", { horror: e.horror, data: { drawCards: cards } }),
          );
        else {
          receiveDraw(s, cards);
          if (cards.length === 1) e.code = cards[0].code;
          if (cards.length > 1) e.title = `${cards.length} cards drawn`;
        }
        break;
      }
      case "amnesia": {
        // This effect asks the player to choose discards. A weakness in
        // hand cannot be chosen, so it takes up the one retained card.
        for (const c of discardable(s)) if (c.id !== e.id) removeHand(s, c.id);
        break;
      }
      case "lurkerSpawn": {
        const c = handCard(s, e.id);
        if (c?.code !== C(99)) break;
        removeHand(s, c.id, false);
        spawn(s, c.code, e.target, c.id);
        break;
      }
      case "drawnCard": {
        const c = handCard(s, e.id);
        if (!c) break;
        if (drawCarcosaWeakness(s, c, peopleRules)) break;
        if (drawDunwichWeakness(s, c, dunwichPlayerRules)) break;
        if (c.code === T.mask) {
          removeHand(s, c.id, false);
          front(
            s,
            curtainEffect("spawnMask", {
              actor: "scenario",
              target: s.player.code,
              id: c.id,
              code: c.code,
            }),
          );
          break;
        }
        if (c.code === X.across) {
          enterLimbo(s, c.id);
          discardTop(s, s.player, 3);
          front(s, eff("finishLimbo", { data: { ids: [c.id] } }));
          break;
        }
        if (c.code === "01015") {
          // The resolving weakness is outside the discard pile until its
          // revelation finishes. Removed cards return next scenario.
          enterLimbo(s, c.id);
          front(
            s,
            eff("damage", { source: c.code, horror: 2, direct: true }),
            eff("abandoned", { code: c.code }),
            eff("finishLimbo", { data: { ids: [c.id] } }),
          );
          break;
        }
        if (c.code === C(97) || c.code === "01096") {
          removeHand(s, c.id);
          const choices = discardable(s);
          if (s.player.hand.length <= 1 || !choices.length) break;
          if (choices.length !== s.player.hand.length)
            front(s, eff("amnesia", { code: c.code }));
          else
            choice(
              s,
              "Amnesia",
              "Choose the one card to keep. Discard the rest of your hand.",
              choices.map((x) => {
                const def = card(x.code);
                return option(
                  x.id,
                  `Keep ${def.name}${def.xp ? ` (${def.xp})` : ""}`,
                  [eff("amnesia", { code: c.code, id: x.id })],
                );
              }),
            );
          break;
        }
        if (c.code === C(99)) {
          const locations = lurkerLocations(s);
          if (!locations.length || s.enemies.some((en) => en.code === c.code)) {
            removeHand(s, c.id);
            log(s, "The Nameless Lurker cannot spawn and is discarded.");
            break;
          }
          const place = (target: string) =>
            eff("lurkerSpawn", { id: c.id, code: c.code, target });
          if (locations.length === 1) front(s, place(locations[0]));
          else
            choice(
              s,
              "The Nameless Lurker",
              "Choose one of the farthest empty locations.",
              locations.map((at) => option(at, card(at).name, [place(at)])),
            );
          break;
        }
        if (
          [
            C(3),
            C(98),
            C(103),
            C(137),
            "01007",
            "01009",
            "01098",
            "01099",
            "01100",
            RM.debts,
            C(104),
            C(12),
            C(102),
            "60154",
            "60253",
            "60355",
            "60356",
            "60453",
            "60454",
            "60104",
            "60204",
            "60403",
            "60404",
            "60503",
            "60504",
          ].includes(c.code)
        ) {
          removeHand(s, c.id, false);
          s.player.threats.push(c.code);
          if (c.code === "01007") s.player.flags.game_coverUp = 3;
          if (c.code === "01009") s.player.flags.game_bookHorror = 3;
          log(s, `Revelation: ${card(c.code).name}.`, "bad");
          if (card(c.code).slot) front(s, eff("checkSlots", { code: c.code }));
          if (c.code === C(98)) front(s, eff("defeatCheck"));
        } else if (c.code === "60203") {
          // Thrice-Damned Curiosity: "For every 3 cards in your hand: Take 1
          // damage."
          removeHand(s, c.id);
          const n = Math.floor(s.player.hand.length / 3);
          log(s, `Revelation: Thrice-Damned Curiosity · ${n} damage.`, "bad");
          if (n) front(s, eff("damage", { damage: n, source: "60203" }));
        } else if (["60215", "60224"].includes(c.code) && ownTurn(s)) {
          // Cryptic Writings: "After you draw Cryptic Writings during your
          // turn: Play it."
          front(s, eff("crypticOffer", { id: c.id }));
        } else if (c.code === C(101) || c.code === "01097") {
          removeHand(s, c.id);
          log(
            s,
            `Paranoia: ${card(s.player.code).name} loses all ${s.player.resources} resources.`,
            "bad",
          );
          s.player.resources = 0;
        } else if (c.code === C(15)) {
          removeHand(s, c.id);
          log(
            s,
            "Breaking Point: 1 direct damage, then 1 more at 6 or fewer remaining sanity, then 1 more at 3 or fewer.",
            "bad",
          );
          front(
            s,
            eff("damage", { damage: 1, direct: true, source: C(15) }),
            eff("breakingPoint", { amount: 6 }),
          );
        } else if (
          bearerEnemy(c.code) ||
          [C(9), "60553", "60554", "60103"].includes(c.code)
        ) {
          removeHand(s, c.id, false);
          spawn(s, c.code, s.player.location, c.id);
        } else if (c.code === "60254") {
          removeHand(s, c.id);
          log(
            s,
            "Revelation: Lethal Curiosity. Test willpower (4); for each point you fail by, take 1 damage or place 1 of your clues on your location.",
            "bad",
          );
          testStart(
            s,
            "treachery",
            "willpower",
            4,
            "Lethal Curiosity",
            undefined,
            "60254",
          );
        } else if (c.code === "60153") {
          removeHand(s, c.id);
          log(
            s,
            "Revelation: Loose Cannon. Discard each Firearm asset you control, or lose 5 resources.",
            "bad",
          );
          front(s, eff("looseCannon"));
        } else if (c.code === C(100)) {
          enterLimbo(s, c.id);
          log(
            s,
            "Overzealous: draw an encounter and give it surge. Repeated instances of surge do not stack.",
            "bad",
          );
          front(
            s,
            eff("encounter", { data: { surge: true } }),
            eff("finishLimbo", { data: { ids: [c.id] } }),
          );
        } else {
          if (
            c.code === C(5) &&
            s.phase === "investigation" &&
            s.player.turnStarted &&
            !s.player.turnEnded &&
            s.turnInvestigator === s.player.code
          )
            front(
              s,
              eff("optionalDraw", {
                title: "Detective's Intuition",
                amount: 2,
              }),
            );
        }
        break;
      }
      case "draw":
        draw(s, e.amount);
        break;
      case "optionalDraw":
        choice(
          s,
          e.title || "Draw cards",
          `You may draw ${e.amount || 1} card${e.amount === 1 ? "" : "s"}.`,
          [
            option("draw", "Draw cards", [
              ...(e.source ? [eff("flag", { source: e.source })] : []),
              eff("draw", { amount: e.amount }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "gain":
        if (
          s.phase === "upkeep" &&
          (e.amount || 0) > 0 &&
          !e.data?.horse &&
          has(s, F.horse)
        ) {
          choice(
            s,
            "Dark Horse",
            "You may decline this resource gain during upkeep.",
            [
              option("gain", "Gain " + e.amount + " resources", [
                { ...e, data: { ...e.data, horse: true } },
              ]),
              option("skip", "Do not gain resources", []),
            ],
          );
          break;
        }
        // A loss takes what is there and never goes below 0.
        gainResources(s, s.player, e.amount || 0);
        break;
      case "heal":
        healDamage(s, s.player.code, e.damage || 0);
        healHorror(s, s.player.code, e.horror || 0);
        break;
      case "healDamage":
        healDamage(s, e.target!, e.amount || 0);
        break;
      case "healTarget":
        healHorror(s, e.target!, e.amount || 0);
        // The rest of the card's effect comes before "after you heal"
        // reactions (Grimoire, "Effects").
        if (e.data?.then) front(s, ...(e.data.then as Effect[]));
        break;
      case "districtReaction": {
        const code = e.code!;
        let options: Choice[] = [];
        let description = "";
        if (code === C(145)) {
          description =
            "You discovered clues at the bank. You may gain 1 resource.";
          options = [
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
          ];
        } else if (code === C(146)) {
          description =
            "Heal 1 horror from an investigator or Ally at the sanatorium.";
          options = horrorTargets(s, true, code).map((t) =>
            option(t.id, `${t.label} · ${t.horror} horror`, [
              eff("healTarget", { target: t.id, amount: 1 }),
            ]),
          );
        } else if (
          code === C(150) &&
          !s.player.flags.game_easttown &&
          s.player.deck.length
        ) {
          description =
            "You discovered the last clue at Easttown. Once per game, you may search your deck for an Ally and play it, paying its cost.";
          options = [
            option("search", "Search for an Ally", [
              eff("districtSearch", { code }),
            ]),
          ];
        }
        if (options.length)
          choice(s, districtName(code), description, [
            ...options,
            option("skip", "Decline", []),
          ]);
        break;
      }
      case "districtSearch":
        districtSearch(s, e.code!);
        break;
      case "districtPlay": {
        const easttown = e.code === C(150);
        const pile = easttown ? s.player.deck : s.player.discard;
        const index = pile.findIndex((c) => c.id === e.id);
        if (index < 0 || !assetPlayable(s, pile[index], easttown ? 0 : 2))
          break;
        const [c] = pile.splice(index, 1);
        s.player.hand.push(c);
        if (easttown) shuffle(s, pile);
        front(s, eff("equip", { id: c.id }));
        payCost(s, c.code, easttown ? 0 : 2);
        break;
      }
      case "frenchHillPay": {
        if (
          s.player.actions < 1 ||
          districtBlocked(s, C(154)) ||
          !discardable(s).some((c) => c.id === e.id)
        )
          break;
        removeHand(s, e.id!);
        s.player.flags.frenchHill = true;
        actionCost(s, 1, false);
        enqueue(s, eff("perform", { title: "district", target: C(154) }));
        break;
      }
      case "districtReplenish": {
        const a = frenchHillAssets(s.player).find((x) => x.id === e.id);
        if (a) {
          a.uses++;
          log(
            s,
            `French Hill adds 1 ${usesKind(a.code) === "charges" ? "charge" : "secret"} to ${card(a.code).name}.`,
          );
        }
        break;
      }
      case "discover":
        discover(
          s,
          e.amount || 1,
          e.target,
          e.data?.web !== false,
          e.data?.allowCover !== false,
          !!e.data?.byInvestigation,
          e.data?.paper !== false,
        );
        break;
      case "damage":
        damageWindow(s, e);
        break;
      case "damageGroup": {
        const [first, ...remaining] = e.data!.effects as Effect[];
        if (first) front(s, { ...first, data: { remaining } });
        break;
      }
      case "applyDamage": {
        const allocations = e.data!.allocations as Allocation;
        if (!e.data!.whenHandled) {
          const when: TimingGroup[] = [];
          for (const p of survivors(s))
            for (const a of p.assets)
              if (
                a.code === GU.armor &&
                !a.exhausted &&
                allocations[a.id]?.damage > 0 &&
                roleLegal(p, a.code) &&
                !necronomicon(p)
              )
                when.push(
                  group("Armor of Ardennes · cancel 1 damage", [
                    guard(GU.armor, { actor: p.code, id: a.id }),
                  ]),
                );
          const attacker = e.data?.enemyAttack
            ? activeEnemy(s, e.data?.attacker as string)
            : undefined;
          if (attacker && !immune(attacker.code))
            for (const p of survivors(s))
              for (const a of p.assets)
                if (
                  a.code === "01021" &&
                  !allyBlanked(p, a.code) &&
                  allocations[a.id]?.damage > 0
                )
                  when.push(
                    group("Guard Dog · deal 1 damage to the attacker", [
                      eff("originalReaction", {
                        code: a.code,
                        target: attacker.id,
                        id: a.id,
                        actor: p.code,
                      }),
                    ]),
                  );
          for (const p of survivors(s))
            for (const a of p.assets)
              if (
                a.code === C(58) &&
                !a.exhausted &&
                (allocations[a.id]?.horror || 0) > 0
              )
                when.push(
                  group("Cloak of Resonance · strike back", [
                    eff("cloak", { actor: p.code, id: a.id }),
                  ]),
                );
          if (when.length) {
            front(s, { ...e, data: { ...e.data, whenHandled: true } });
            ordered(
              s,
              "Choose damage interrupt order",
              when,
              s.leadInvestigator,
            );
            break;
          }
        }
        const defeated: string[] = [];
        const hurt: string[] = [];
        const damaged: Investigator[] = [];
        const shermanGroups: TimingGroup[] = [];
        const daniel = s.player.assets.find(
          (a) => a.code === O.daniel && !allyBlanked(s.player, a.code),
        );
        if (
          daniel &&
          Object.entries(allocations).some(
            ([id, n]) => id !== daniel.id && n.horror > 0,
          )
        )
          shermanGroups.push(
            group(
              "Daniel Chesterfield · take 1 damage",
              [eff("damage", { damage: 1, source: O.daniel })],
              0,
            ),
          );
        const reactions: Effect[] = [];
        for (const [id, n] of Object.entries(allocations)) {
          const p =
            id === "self" ? s.player : party(s).find((p) => p.code === id);
          const a = party(s)
            .flatMap((p) => p.assets)
            .find((a) => a.id === id);
          if (p) {
            p.damage += n.damage;
            if (n.damage > 0) damaged.push(p);
            p.horror += n.horror;
            if (n.damage && p.threats.includes("01100"))
              shermanGroups.push(
                group(
                  "Hypochondria · take 1 direct horror",
                  [
                    eff("damage", {
                      actor: p.code,
                      horror: 1,
                      direct: true,
                      source: "01100",
                    }),
                  ],
                  0,
                ),
              );
            if (n.horror && p.threats.includes("01099"))
              shermanGroups.push(
                group(
                  "Psychosis · take 1 direct damage",
                  [
                    eff("damage", {
                      actor: p.code,
                      damage: 1,
                      direct: true,
                      source: "01099",
                    }),
                  ],
                  0,
                ),
              );
            hurt.push(p.code);
            log(
              s,
              `${card(p.code).name} took ${n.damage ? n.damage + " damage" : ""}${n.damage && n.horror ? " and " : ""}${n.horror ? n.horror + " horror" : ""}.`,
              "bad",
            );
          } else if (a) {
            a.damage += n.damage;
            a.horror += n.horror;
            // Detective Sherman: "After damage is placed on Detective
            // Sherman, exhaust him: Discover 1 clue at your location."
            const sherman = party(s).find((x) => x.assets.includes(a));
            if (
              a.code === "60177" &&
              n.damage > 0 &&
              !a.exhausted &&
              sherman &&
              !allyBlanked(sherman, a.code)
            )
              shermanGroups.push(
                group("Detective Sherman · discover 1 clue", [
                  eff("sherman", { actor: sherman.code, id: a.id }),
                ]),
              );
            if (
              a.damage >= (card(a.code).health || Infinity) ||
              a.horror >= (card(a.code).sanity || Infinity)
            )
              defeated.push(id);
          }
          if (
            p &&
            (n.damage > 0 || n.horror > 0) &&
            mayParticipate(s, p.code)
          ) {
            const jim = p.assets.find(
              (x) =>
                [C(60), "60479"].includes(x.code) &&
                !x.exhausted &&
                !allyBlanked(p, x.code),
            );
            if (jim)
              reactions.push(
                eff("jim", { actor: p.code, id: jim.id, target: p.code }),
              );
          }
          if (
            n.damage > 0 &&
            (p || (a && card(a.code).traits?.includes("Ally")))
          ) {
            const at =
              p?.location ||
              party(s).find((p) => p.assets.some((x) => x.id === id))!.location;
            reactions.push(
              ...survivors(s)
                .filter((p) => p.location === at && mayParticipate(s, p.code))
                .flatMap((p) =>
                  p.assets
                    .filter((a) => a.code === C(73) && a.uses > 0)
                    .map((a) =>
                      eff("bandage", {
                        actor: p.code,
                        id: a.id,
                        target: id === "self" ? s.player.code : id,
                      }),
                    ),
                ),
            );
          }
        }
        const triggers = reactions.map((r) =>
          group(
            r.kind === "jim"
              ? `Jim Culver · ${card(r.actor || s.player.code).name} draws a card`
              : r.kind === "cloak"
                ? "Cloak of Resonance · strike back"
                : `Bandages · ${
                    card(
                      party(s).find((p) => p.code === r.target)?.code ||
                        party(s)
                          .flatMap((p) => p.assets)
                          .find((a) => a.id === r.target)?.code ||
                        C(73),
                    ).name
                  }`,
            [r],
          ),
        );
        triggers.push(...shermanGroups);
        for (const p of survivors(s)) {
          const horror =
            allocations[p.code]?.horror ||
            (p === s.player && allocations.self?.horror);
          if (
            s.dim &&
            horror &&
            e.data?.enemyAttack &&
            isHastur(e.source || "") &&
            p.horror > sanity(s, p)
          )
            triggers.push(
              group(
                "Hastur · excess horror deals 1 damage",
                [eff("damage", { actor: p.code, damage: 1, source: e.source })],
                0,
              ),
            );
          if (horror && agnesAvailable(s, p, rogueMysticRules))
            triggers.push(
              group("Agnes Baker · deal 1 damage", [
                rmEffect("agnes", { actor: p.code }),
              ]),
            );
        }
        for (const p of damaged) {
          // Lesson Learned (2) requires damage placed on the investigator.
          // Damage canceled or entirely assigned to assets does not qualify.
          if (e.data?.enemyAttack)
            triggers.push(
              group("Lesson Learned (2) · discover 2 clues", [
                eff("discoverEvent", { actor: p.code, code: "60124" }),
              ]),
            );
          // Marie Lambeau: "After damage is placed on Marie Lambeau: Draw 2
          // cards and discard 1 of them. (Limit once per phase.)"
          if (
            printedInvestigator(s, p) === "60451" &&
            !p.flags[`marie_${s.phase}`]
          )
            triggers.push(
              group("Marie Lambeau · draw 2, discard 1", [
                eff("marie", { actor: p.code }),
              ]),
            );
          // Hemophobia: "Forced - The first time each round an investigator
          // at your location takes damage: Take 1 horror."
          for (const h of survivors(s))
            if (
              h.threats.includes("60454") &&
              h.location === p.location &&
              !h.flags.hemophobia
            ) {
              h.flags.hemophobia = true;
              triggers.push(
                group(
                  `Hemophobia · ${card(h.code).name} takes 1 horror`,
                  [
                    eff("damage", {
                      actor: h.code,
                      horror: 1,
                      source: "60454",
                    }),
                  ],
                  1,
                ),
              );
            }
        }
        for (const mark of survivors(s))
          if (
            printedInvestigator(s, mark) === CI.mark &&
            !mark.flags["mark_" + s.phase] &&
            (damaged.includes(mark) ||
              mark.assets.some((a) => allocations[a.id]?.damage > 0))
          )
            triggers.push(
              group("Mark Harrigan · draw a card", [
                eff("optionalDraw", {
                  actor: mark.code,
                  source: "mark_" + s.phase,
                  title: "Mark Harrigan",
                }),
              ]),
            );
        for (const id of defeated) discardAsset(s, id, true, triggers);
        for (const en of [...s.enemies])
          if (allocations[en.id]?.damage)
            enemyDamage(s, en.id, allocations[en.id].damage, false, triggers);
        front(s, eff("restoreTurn", { actor: s.player.code }));
        ordered(s, "Choose damage effect order", triggers, s.leadInvestigator);
        if (e.data?.drawCards) receiveDraw(s, e.data.drawCards as Instance[]);
        const lethal =
          e.data?.enemyAttack &&
          e.source === D.shoggoth &&
          !activeEnemy(s, e.data?.attacker as string)?.blanked;
        front(
          s,
          ...hurt.map((actor) =>
            eff("defeatCheck", {
              actor,
              source: lethal ? D.shoggoth : undefined,
            }),
          ),
        );
        break;
      }
      case "attack": {
        const enemy = activeEnemy(s, e.id) || discardAttacker(s, e);
        if (enemy && s.phase === "enemy" && s.flags["swiftPass_" + enemy.id])
          break;
        if (
          enemy &&
          s.phase === "enemy" &&
          s.player.flags.infighting &&
          !hasTrait(enemy.code, "Elite")
        )
          break;
        if (enemy && oathAttackBlocked(s, enemy, e.source)) break;
        if (
          !enemy ||
          lamProtects(s.player, enemy) ||
          (enemy.code === P.hunter &&
            s.phase === "enemy" &&
            s.flags.parisDouble) ||
          ((enemy.code === C(179) ||
            (enemy.code === ALTAR.silas && !enemy.blanked)) &&
            e.source === "opportunity") ||
          (enemy.code === S.yog &&
            !enemy.blanked &&
            e.source === "opportunity") ||
          s.player.flags[`elokossEvaded_${enemy.id}`] ||
          ((e.source === "enemy" || e.source === "opportunity") &&
            (enemy.exhausted || !engagedWith(enemy, s.player))) ||
          ((e.source === "retaliate" || e.source === "alert") &&
            enemy.exhausted)
        )
          break;
        if (s.player.flags[`bend_${enemy.id}`]) {
          log(
            s,
            `${card(enemy.code).name} cannot attack ${card(s.player.code).name} this round (Bend Blood).`,
            "good",
          );
          break;
        }
        if (e.source !== P.fate && offerRescue(s, e, enemy, guardianRules))
          break;
        // Counterpunch (2) interrupts the attack. Re-check the attacker
        // afterwards: if it was defeated, no attack remains to dodge or take.
        const counter = playableEvents(s.player).find(
          (c) => c.code === "60122" && canPayWindow(s, s.player, c.code, 0),
        );
        if (
          counter &&
          e.source !== P.fate &&
          !s.player.flags.languor_event &&
          !voices(s.player) &&
          s.player.location !== ALTAR.house &&
          !e.data?.counterAsked &&
          enemy.location === s.player.location &&
          !immune(enemy.code) &&
          mayParticipate(s, s.player.code)
        ) {
          // Retaliate can be reached while the failed test still has cards
          // committed. Complete that test before offering a new fight.
          if (s.testInProgress) {
            const end = s.queue.findIndex((q) =>
              ["endTest", "resumeTest", "resumeWindow"].includes(q.kind),
            );
            if (end >= 0) {
              s.queue.splice(end + 1, 0, e);
              break;
            }
          }
          choice(
            s,
            "Counterpunch (2)",
            `Fight ${card(enemy.code).name} before its attack resolves? You get +2 combat and deal +1 damage.`,
            [
              option("play", "Play Counterpunch · fight", [
                eff("payEvent", { id: counter.id, amount: 0 }),
                eff("eventFight", {
                  target: enemy.id,
                  source: counter.code,
                  skill: "combat",
                  amount: 2,
                  data: { extra: 1 },
                }),
                eff("finishLimbo", { data: { ids: [counter.id] } }),
                e,
              ]),
              option("skip", "Decline", [
                { ...e, data: { ...e.data, counterAsked: true } },
              ]),
            ],
          );
          break;
        }
        // Dodge: "Play when an enemy attacks an investigator at your
        // location. Cancel that attack."
        const dodgers = survivors(s).filter(
          (p) =>
            p.location === s.player.location &&
            mayParticipate(s, p.code) &&
            ((p === s.player &&
              !!covertDefenses(s, p, enemy, e.source, covertRules).length) ||
              !!dodgeFor(s, p) ||
              canPayWindow(s, p, C(26), 1) ||
              canPayWindow(s, p, "60423", 2) ||
              // Blood Ward: "Play when a non-Elite enemy attacks an
              // investigator at your location."
              (canPayWindow(s, p, "60472", 1) &&
                !card(enemy.code).traits?.includes("Elite")) ||
              // Retribution: "Play when an enemy attacks an investigator at
              // your location."
              canPayWindow(s, p, "60473", 2) ||
              canPayWindow(s, p, "02153", 3) ||
              canPayWindow(s, p, "60414", 3)),
        );
        if (
          (enemy.blanked || enemy.code !== POSSESSED[3]) &&
          dodgers.length &&
          !e.data?.dodgeAsked
        ) {
          front(
            s,
            eff("dodgeOffer", {
              actor: "scenario",
              target: enemy.id,
              source: e.source,
              ...(e.source === P.fate ? { code: enemy.code } : {}),
              data: {
                dodgers: dodgers.map((p) => p.code),
                victim: s.player.code,
              },
            }),
            { ...e, data: { ...e.data, dodgeAsked: true } },
          );
          break;
        }
        if (
          !allyBlanked(s.player, W.aquinnah) &&
          offerAquinnah(s, e, enemy, survivorRules)
        )
          break;
        if (
          !enemy.blanked &&
          enemy.code === S.yog &&
          yogReaction(s, e, spaceRules)
        )
          break;
        if (
          !enemy.blanked &&
          enemy.code === S.seeker &&
          s.player.discard.length > 10
        )
          placeDoom(s, enemy);
        log(
          s,
          `${card(enemy.code).name} attacks ${card(s.player.code).name}.`,
          "bad",
        );
        s.player.flags[`attacked_${enemy.id}`] = true;
        if (e.source === "enemy" && massive(enemy))
          s.flags[`massiveAttack_${enemy.id}`] = true;
        s.flags[`attackedAt_${s.player.location}`] = true;
        const daniela = survivors(s).find(
          (p) =>
            printedInvestigator(s, p) === C(1) &&
            p.location === s.player.location &&
            !p.flags.daniela,
        );
        const reactions = [
          group("Lesson Learned", [
            eff("lessonLearned", { actor: s.player.code }),
          ]),
        ];
        if (daniela)
          reactions.push(
            group("Daniela Reyes · counterattack", [
              eff("daniela", { actor: daniela.code, id: enemy.id }),
            ]),
          );
        // "After an enemy attacks you": each Service Revolver may return fire
        // once, and Restrained may be played against a non-Elite enemy.
        for (const a of s.player.assets)
          if (a.code === "60158")
            reactions.push(
              group("Service Revolver · return fire", [
                eff("serviceRevolver", {
                  actor: s.player.code,
                  id: a.id,
                  target: enemy.id,
                }),
              ]),
            );
        reactions.push(
          group("Restrained", [
            eff("restrained", { actor: s.player.code, id: enemy.id }),
          ]),
        );
        // Counterpunch: "Play after an enemy attacks you. Fight. This attack
        // targets the attacking enemy."
        reactions.push(
          group("Counterpunch", [
            eff("counterpunch", { actor: s.player.code, target: enemy.id }),
          ]),
        );
        // Flesh Ward: "When you are dealt damage and/or horror from an enemy
        // attack, exhaust Flesh Ward and spend 1 charge: Cancel 1 damage or
        // horror just dealt from that attack."
        const ward = s.player.assets.find(
          (a) => a.code === "60106" && !a.exhausted && a.uses > 0,
        );
        // Retribution: "You take all damage and horror from this attack."
        const redirect = e.data?.redirect as string | undefined;
        const aquinnahTarget = e.data?.aquinnahTarget as string | undefined;
        if (!enemy.blanked && enemy.code === MASK.drew && enemy.damage) {
          enemy.damage--;
          log(s, '"Wolf-Man" Drew heals 1 damage as he attacks.', "bad");
        }
        const observer = !enemy.blanked && enemy.code === Z.observer;
        const increase = observer && !s.player.hand.length ? 1 : 0;
        const attackDamage = (card(enemy.code).enemy_damage || 0) + increase;
        const attackHorror = Math.max(
          0,
          (card(enemy.code).enemy_horror || 0) +
            increase +
            oathHorror(enemy) +
            Number(
              enemy.location === ALTAR.brook &&
                s.locations.some((l) => l.code === ALTAR.brook && l.revealed),
            ) -
            Number(e.data?.substitute || 0),
        );
        if (increase)
          log(
            s,
            "Yithian Observer deals 1 extra damage and horror to an empty hand.",
            "bad",
          );
        if (redirect)
          log(
            s,
            `Retribution: ${card(redirect).name} takes the damage and horror of this attack.`,
          );
        front(
          s,
          ...(observer && !increase
            ? [eff("discardRandom", { code: Z.observer })]
            : []),
          ...(!enemy.blanked && enemy.code === DE.servant
            ? [deEffect(DE.visions, { amount: 2 })]
            : []),
          ...(ward &&
          !redirect &&
          ((!aquinnahTarget && attackDamage) || attackHorror)
            ? [eff("fleshWard", { id: ward.id, source: enemy.code })]
            : []),
          ...(aquinnahTarget
            ? [
                eff("enemyDamage", {
                  id: aquinnahTarget,
                  amount: attackDamage,
                  code: W.aquinnah,
                }),
              ]
            : []),
          eff("damage", {
            ...(redirect ? { actor: redirect } : {}),
            source: enemy.code,
            damage: aquinnahTarget ? 0 : attackDamage,
            horror: attackHorror,
            data: { enemyAttack: true, attacker: enemy.id },
          }),
          ...(e.data?.rescued
            ? [
                eff("enemyDamage", {
                  id: enemy.id,
                  source: GU.rescue,
                  amount: 1,
                }),
              ]
            : []),
          ...(redirect
            ? [
                eff("retribution", {
                  actor: redirect,
                  amount: attackDamage + attackHorror,
                }),
              ]
            : []),
          ...(!enemy.blanked && enemy.code === C(122) && s.phase === "enemy"
            ? [eff("discardAssetChoice")]
            : []),
          // Blood Drinker: "Forced - After Blood Drinker attacks: Heal 1
          // damage from it." Elusive: "After this enemy attacks ... while it
          // is ready, it moves to a connecting location with no
          // investigators and exhausts."
          ...(!enemy.blanked && enemy.code === DE.mobster
            ? [eff("gain", { amount: -1, source: DE.mobster })]
            : []),
          ...(!enemy.blanked && enemy.code === CC.agent
            ? [ccEffect("agent", { id: enemy.id })]
            : []),
          ...(!enemy.blanked && enemy.code === B.rift
            ? [rise("rift", { actor: s.player.code, id: enemy.id })]
            : []),
          ...(!enemy.blanked && enemy.code === "60554"
            ? [eff("drinkerHeal", { id: enemy.id, actor: "scenario" })]
            : []),
          ...(!enemy.blanked && enemy.code === "01102"
            ? [eff("acolyteAttack", { actor: "scenario", code: enemy.code })]
            : []),
          ...(!enemy.blanked && enemy.code === C(178)
            ? [eff("heraldHeal", { id: enemy.id, actor: "scenario" })]
            : []),
          ...(!enemy.blanked && elusive(enemy.code) && !enemy.exhausted
            ? [eff("elusive", { id: enemy.id, actor: "scenario" })]
            : []),
          eff("orderEffects", {
            actor: "scenario",
            title: "Choose attack reaction order",
            target: s.player.code,
            data: { groups: reactions },
          }),
          eff("restoreTurn", { actor: s.player.code }),
          ...(e.source === "enemy" && !massive(enemy)
            ? [eff("exhaustEnemy", { id: enemy.id, actor: "scenario" })]
            : []),
        );
        break;
      }
      case "exhaustEnemy": {
        const en = activeEnemy(s, e.id);
        if (en) en.exhausted = true;
        break;
      }
      case "lessonLearned":
      case "gatherIntel": {
        const lesson = e.kind === "lessonLearned",
          code = lesson ? C(22) : C(36);
        const choices = insightPlays(s, s.player, code);
        if (choices.length && (!lesson || location(s).clues))
          choice(
            s,
            card(code).name,
            lesson
              ? "After being attacked, you may pay 1 resource to discover a clue."
              : "An enemy entered your location. Pay 1 resource to draw 2 cards.",
            [
              ...choices.map((c) =>
                option(c.id, c.label, [
                  ...c.pay,
                  lesson ? eff("discover") : eff("draw", { amount: 2 }),
                  c.finish,
                  eff(e.kind),
                ]),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "abandoned": {
        const lost = s.player.discard.splice(0);
        (s.player.removed ||= []).push(...lost);
        log(
          s,
          `Abandoned and Alone removes ${lost.length} discarded cards from the game.`,
          "bad",
        );
        break;
      }
      case "payEvent": {
        const code = playCard(s, e.id)?.code;
        const lighting =
          (handCard(s, e.id) ||
            playablePlan(s.player).some((c) => c.id === e.id)) &&
          code
            ? lightingCost(s.player, code) +
              claspTax(s.player, code) +
              chordCost(s.player)
            : 0;
        enterLimbo(s, e.id!, s.player, true);
        // Same Old Thing's supplies pay for events first.
        let cost = (e.amount || 0) + lighting;
        if (code) useChords(s);
        // Ceremonial Robes (1): the first Spell or Ritual each round.
        if (code && ceremonial(s, code)) {
          s.player.flags.ceremonial = true;
          if (cost > 0) {
            cost--;
            log(s, `Ceremonial Robes: ${card(code).name} costs 1 less.`);
          }
        }
        const robes = code && cost > 0 && robesFor(s, code);
        if (robes) {
          robes.exhausted = true;
          cost--;
          log(s, `Robes of Endless Night: ${card(code!).name} costs 1 less.`);
        }
        for (const a of sameOldThings(s)) {
          const n = Math.min(cost, a.uses);
          if (!n || !code) continue;
          a.uses -= n;
          cost -= n;
          log(s, `Same Old Thing pays ${n} for ${card(code).name}.`);
          if (a.uses <= 0) discardAsset(s, a.id);
        }
        spend(s, cost);
        break;
      }
      case "raiseSuspicions": {
        const en = activeEnemy(s, e.id);
        // Doom on enemies counts toward the next agenda check. It does not
        // immediately advance the agenda.
        if (en && !en.doom && placeDoom(s, en))
          log(
            s,
            `Raising Suspicions places 1 doom on ${card(en.code).name}.`,
            "bad",
          );
        else front(s, eff("surge"));
        break;
      }
      case "pursuit": {
        const en = activeEnemy(s, e.id);
        if (!en || en.location === s.player.location) break;
        const remaining = distance(s, en.location, s.player.location);
        const steps = availableConnections(s, en.location).filter(
          (at) => distance(s, at, s.player.location) === remaining - 1,
        );
        const moveEnemy = (target: string) =>
          eff("enemyMove", { id: en.id, target, source: C(163) });
        if (steps.length === 1) front(s, moveEnemy(steps[0]));
        else if (steps.length > 1)
          choice(
            s,
            "Aerial Pursuit",
            `Choose a shortest route for ${card(en.code).name}.`,
            steps.map((at) => option(at, card(at).name, [moveEnemy(at)])),
          );
        break;
      }
      case "gangster": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        if (s.player.resources > 0) {
          s.player.resources--;
          log(s, "Rogue Gangster takes 1 resource.", "bad");
        } else {
          log(s, "You have no resources. Rogue Gangster attacks.", "bad");
          front(s, eff("attack", { id: en.id, source: en.code }));
        }
        break;
      }
      case "engagement":
        for (const en of s.enemies) {
          if (en.exhausted || en.engaged || en.aloof || massive(en)) continue;
          let targets = survivors(s).filter(
            (p) => p.location === en.location && !stealthBlocks(p, en),
          );
          if (onlyPrey(en))
            targets = targets.filter((p) => p.code === onlyPrey(en));
          targets = applyPrey(s, en, targets);
          const source = e.id === en.id ? e.source : undefined;
          if (targets.length === 1) {
            engageEnemy(s, en, targets[0].code, source);
          } else if (targets.length > 1) {
            choice(
              s,
              "Choose engagement",
              `${card(en.code).name} must engage an investigator here.`,
              targets.map((p) =>
                option(p.code, card(p.code).name, [
                  eff("assignEngagement", {
                    id: en.id,
                    target: p.code,
                    source,
                  }),
                  e,
                ]),
              ),
            );
            break;
          }
        }
        break;
      case "assignEngagement": {
        const en = activeEnemy(s, e.id);
        if (en) engageEnemy(s, en, e.target!, e.source);
        break;
      }
      case "beginEntry": {
        const fast = !!e.data?.fast;
        if (movementBlocked(s, e.target!, fast ? 0 : 1)) break;
        if (e.title === "move" && fast) useLocationMove(s);
        if (e.title === "olivier") has(s, C(46))!.exhausted = true;
        const actions = (fast ? 0 : 1) + movementTax(s, e.target!);
        if (fast) spendActions(s, actions);
        else actionCost(s, actions, false);
        const enter = eff("enterPaid", { target: e.target });
        if (fast) front(s, enter);
        else enqueue(s, enter);
        front(
          s,
          eff("payGroup", {
            amount: entryClues(s, e.target!),
            source: s.catacombs ? s.player.location : entrySource(s, e.target),
          }),
        );
        break;
      }
      case "enterPaid":
        move(s, e.target!, true);
        break;
      case "move":
        move(s, e.target!);
        break;
      case "act2check":
        if (s.catacombs && s.act === 3)
          front(s, pallidEffect("check", { actor: "scenario" }));
        if (s.act === 2 && survivors(s).every((p) => p.location === C(116)))
          advanceAct(s);
        break;
      case "markBearer": {
        const marked = (s.campaign.marked ??= []);
        if (marked.includes(s.player.code)) break;
        marked.push(s.player.code);
        const mark = instance(s, C(137));
        s.player.hand.push(mark);
        s.campaign.notes.push(
          `${card(s.player.code).name} bears the Mark of Elokoss.`,
        );
        log(s, `${card(s.player.code).name} draws Mark of Elokoss.`, "bad");
        front(s, eff("drawnCard", mark));
        break;
      }
      case "markDamage": {
        if (!s.player.threats.includes(C(137))) break;
        const assets = s.player.assets.filter(
          (a) => (card(a.code).health || 0) > a.damage,
        );
        const hit = (id: string) =>
          eff("applyDamage", {
            source: C(137),
            data: { allocations: { [id]: { damage: 1, horror: 0 } } },
          });
        if (!assets.length)
          front(s, eff("damage", { damage: 1, source: C(137) }));
        else if (assets.length === 1) front(s, hit(assets[0].id));
        else
          choice(
            s,
            "Mark of Elokoss",
            "Assign 1 damage to an asset you control.",
            assets.map((a) => option(a.id, card(a.code).name, [hit(a.id)])),
          );
        break;
      }
      case "uncover": {
        const site = s.player.location;
        const code = s.underLocations?.[site];
        if (!code) break;
        delete s.underLocations![site];
        e.code = code;
        log(
          s,
          `Beneath ${card(site).name} you find ${card(code).name}.`,
          "story",
        );
        front(s, eff("revelation", { code }));
        break;
      }
      case "playChance": {
        const c = playCard(s, e.id);
        if (c?.code !== V.chance) break;
        payCost(s, c.code, e.title === "lore" ? 2 : 0, e.amount);
        enterLimbo(s, c.id, s.player, true);
        const play = eff("perform", {
          title: "play",
          target: c.id,
          data: { chanceAlly: e.source, chanceOwner: e.target },
        });
        if (e.title === "normal") {
          const free = bonusEvent(s, c.code);
          if (free) s.player.flags.extraEvent = true;
          actionCost(
            s,
            (free ? 0 : 1) +
              investigationTax(s.player.location, c.code) +
              payFrozen(s.player, "play", c.code),
            false,
            true,
            true,
          );
          enqueue(s, play);
        } else front(s, play);
        break;
      }
      case "carcosaSurvivor":
        survivorHandler(s, e, cvRules);
        break;
      case "field":
        fieldHandler(s, e, fieldRules);
        break;
      case "legacyCard":
        resolveDunwichCard(s, e);
        break;
      case "skipWarp":
        delete s.rewind;
        break;
      case "restoreWarp": {
        const w = s.rewind;
        if (!w) break;
        const performer = w.actor,
          caster = s.player.code;
        const serial = s.eventSerial;
        // Return even optional keys added during the action to their old values.
        for (const key of Object.keys(s)) Reflect.deleteProperty(s, key);
        Object.assign(s, w.before);
        s.eventSerial = serial;
        focus(s, caster);
        if (handCard(s, e.id)?.code === "03311") {
          payCost(s, "03311");
          removeHand(s, e.id!);
          log(s, "Time Warp restored the previous action.", "story");
        }
        focus(s, performer);
        break;
      }
      case "recall": {
        const c = playCard(s, e.id);
        if (!c || c.code !== CS.memory || !e.target || !recall(s, c, e.target))
          break;
        if (e.data?.reaction) break;
        if (e.data?.fast) {
          payCost(s, c.code);
          front(s, eff("perform", { title: "play", target: c.id }));
        } else Object.assign(s, reduceCore(s, { type: "play", id: c.id }));
        break;
      }
      case "rossPayment": {
        const c = playCard(s, e.id);
        if (!c) break;
        s.player.flags.rossShare = e.amount || 0;
        if (e.data?.fast) {
          payCost(s, c.code);
          front(s, eff("perform", { title: "play", target: c.id }));
        } else Object.assign(s, reduceCore(s, { type: "play", id: c.id }));
        delete s.player.flags.rossShare;
        break;
      }
      case "paintEvent": {
        const c = handCard(s, e.id);
        if (
          c?.code !== CI.painted ||
          !paintOptions(s, c.id, !!e.data?.fast).some((o) => o.id === e.target)
        )
          break;
        const copy = s.player.beneath?.find((x) => x.id === e.target);
        if (!copy) break;
        c.code = copy.code;
        s.player.flags["game_painted_" + c.id] = true;
        if (e.data?.fast) {
          payCost(s, c.code);
          front(s, eff("perform", { title: "play", target: c.id }));
        } else Object.assign(s, reduceCore(s, { type: "play", id: c.id }));
        break;
      }
      case "carcosaGear":
        resolveGear(s, e, gearRules);
        break;
      case "carcosaPerson":
        peopleEffects(s, e, peopleRules);
        break;
      case "dunwichPlayer":
        dunwichPlayerEffect(s, e, dunwichPlayerRules);
        break;
      case "devourer":
        devourerEffect(s, e, devourerRules);
        break;
      case "gathering":
        gatheringEffect(s, e, gatheringRules);
        break;
      case "houseReveal": {
        if (wendyAbility(s, e, survivorRules)) break;
        const tokens = e.data?.wendyToken
          ? [String(e.data.wendyToken)]
          : mysticDraw(s, e);
        if (tokens?.length)
          front(
            s,
            houseEffect("cheat", {
              code: H.beginner,
              data: { next: e.data?.next, token: tokens[0] },
            }),
          );
        break;
      }
      case "house":
        if (e.source === "alarm") {
          if (s.agenda === 1) advanceAgenda(s, true);
        } else houseEffectHandler(s, e, trainRules);
        break;
      case "express":
        expressHandler(s, e, trainRules);
        break;
      case "space":
        spaceHandler(s, e, spaceRules);
        break;
      case "curtain":
        curtainHandler(s, e, stageRules);
        break;
      case "asylum":
        oathHandler(s, e, oathRules);
        break;
      case "pallid":
        pallidHandler(s, e, catacombRules);
        break;
      case "survivor":
        resolveSurvivor(s, e, survivorRules);
        break;
      case "masks":
        masksEffect(s, e, masksRules);
        break;
      case "graveyardTest":
        testStart(
          s,
          "location",
          "willpower",
          3,
          "Graveyard",
          MASK.graveyard,
          MASK.graveyard,
        );
        break;
      case "suspectCodex": {
        const en = activeEnemy(s, e.target);
        if (!en || !SUSPECTS.includes(en.code) || s.scenarioId !== C(133))
          break;
        s.enemies = s.enemies.filter((other) => other.id !== en.id);
        (s.underAct ??= []).push(en.code);
        log(
          s,
          `${card(en.code).name} gives you a lead. Place this suspect under the act. ${eliteProgress(s)}/6 resolved.`,
          "story",
        );
        front(s, eff("checkAugurs", { actor: "scenario" }));
        break;
      }
      case "servantCodex":
        s.campaign.servantDefeated = true;
        s.campaign.notes.push(
          "The investigators defeated the Servant of Flame.",
        );
        log(
          s,
          "The Servant of Flame falls. Record the defeat in the campaign log.",
          "story",
        );
        if (s.scenarioId === C(133))
          front(s, eff("checkAugurs", { actor: "scenario" }));
        break;
      case "checkAugurs":
        if (s.scenarioId === C(133) && eliteProgress(s) >= 6)
          finish(s, "smokeR1");
        break;
      case "infestedPipes": {
        resetEncounter(s);
        const index = s.encounterDeck.findIndex(
          (c) => card(c).type_code === "enemy",
        );
        if (index < 0) {
          s.encounterDiscard.push(...s.encounterDeck.splice(0));
          log(s, "Infested Pipes · the encounter deck contained no enemy.");
          resetEncounter(s);
          break;
        }
        s.encounterDiscard.push(...s.encounterDeck.splice(0, index));
        log(
          s,
          `Infested Pipes · discard ${index} cards, then draw the first enemy.`,
          "bad",
        );
        front(s, eff("encounter"));
        break;
      }
      case "enterCistern": {
        if (s.act !== 1 || ritualAwake(s)) break;
        s.act = 2;
        s.locations.find((l) => l.code === C(175))!.active = true;
        const fires = Math.max(0, s.fireSetAside - 1);
        s.encounterDeck = shuffle(s, [
          ...s.encounterDeck,
          ...Array<string>(fires).fill(C(129)),
          C(177),
          C(178),
        ]);
        if (s.fireSetAside) front(s, eff("revelation", { code: C(129) }));
        s.fireSetAside = 0;
        spawn(s, C(179), C(174));
        log(
          s,
          "Stop the Rite. Elokoss stirs. Sluice Control is now accessible from Underground Cistern.",
          "story",
        );
        break;
      }
      case "cacheOffer":
        choice(
          s,
          "Smuggler’s Cache",
          "When your turn ends, you may gain 1 resource.",
          [
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
            option("skip", "Skip", []),
          ],
        );
        break;
      case "gatherCultists": {
        if (ritualAwake(s) || s.act !== 2) break;
        ordered(
          s,
          "Choose Cultist movement order",
          s.enemies
            .filter(
              (en) => hasTrait(en.code, "Cultist") && en.location !== C(174),
            )
            .map((en) =>
              group(
                `${card(en.code).name} · ${card(en.location).name}`,
                [
                  eff("towardCistern", {
                    id: en.id,
                    actor: s.leadInvestigator,
                  }),
                ],
                0,
              ),
            ),
          s.leadInvestigator,
        );
        break;
      }
      case "towardCistern": {
        const en = activeEnemy(s, e.id);
        if (!en || en.location === C(174)) break;
        const steps = availableConnections(s, en.location).filter(
          (c) => distance(s, c, C(174)) < distance(s, en.location, C(174)),
        );
        const step = (target: string) =>
          eff("enemyMove", { id: en.id, target, source: C(173) });
        if (steps.length === 1) front(s, step(steps[0]));
        else if (steps.length)
          choice(
            s,
            card(en.code).name,
            "Choose a step toward Underground Cistern.",
            steps.map((c) =>
              option(
                c,
                card(c).subname &&
                  s.locations.some((l) => l.code === c && l.revealed)
                  ? card(c).subname!
                  : `${card(c).name} · ${s.locations.findIndex((l) => l.code === c)}`,
                [step(c)],
              ),
            ),
          );
        break;
      }
      case "cisternRitual": {
        for (const en of [...s.enemies].filter(
          (en) =>
            en.location === C(174) &&
            !en.exhausted &&
            hasTrait(en.code, "Cultist") &&
            !hasTrait(en.code, "Elite"),
        )) {
          discardEnemy(s, en);
          log(
            s,
            `Underground Cistern · discard ${card(en.code).name} to advance the ritual.`,
            "bad",
          );
          placeDoom(s, s);
        }
        break;
      }
      case "floodSewers":
        // Defeat all enemies together. This outcome takes precedence over
        // the normal Elokoss objective and leaves no intervening windows.
        for (const en of [...s.enemies]) discardEnemy(s, en, true, false);
        finish(s, "queenR3");
        break;
      case "fire":
        fire(s);
        break;
      case "attachFire":
        s.locations.find((l) => l.code === e.target)!.fire = true;
        log(s, `Fire spreads to ${card(e.target!).name}.`, "bad");
        break;
      case "doom":
        if (s.rise) {
          front(s, rise("choose", { amount: e.amount, data: { check: true } }));
          break;
        }
        if (!placeDoom(s, s, e.amount ?? 1)) break;
        log(
          s,
          devourerAwake(s)
            ? "The final agenda has no doom threshold."
            : `Place ${e.amount || 1} doom. There is ${totalDoom(s)} of ${agendaDoomLimit(s.agenda, s.scenarioId)} doom in play.`,
          "bad",
        );
        if (
          scenarioFor(s) === CHAPTERS[0] &&
          s.agenda === 3 &&
          e.source !== "player"
        ) {
          const i = s.encounterDiscard.lastIndexOf(C(129));
          if (i >= 0) {
            s.encounterDiscard.splice(i, 1);
            front(s, eff("fire", { actor: s.leadInvestigator }));
          }
        }
        advanceAgenda(s);
        break;
      case "encounter":
        resetEncounter(s);
        if (offerHunt(s, e, guardianRules)) break;
        if (s.encounterDeck.length) {
          e.code = s.encounterDeck.shift()!;
          log(
            s,
            isHidden(e.code)
              ? "A Hidden encounter is drawn."
              : `Encounter revealed: ${card(e.code).name}.`,
            "bad",
          );
          if (
            !necronomicon(s.player) &&
            mayParticipate(s, s.player.code) &&
            offerMaleson(s, e, scholarRules)
          )
            break;
          front(s, eff("revelation", { code: e.code, data: e.data }));
        }
        break;
      case "revelation": {
        if (offerHandle(s, e, guardianRules)) break;
        if (!e.data?.dunwichDrawn && e.code) {
          e.data = { ...e.data, dunwichDrawn: true };
          if (e.code === DE.terror) {
            const key = `terror_${s.phase}`;
            s.flags[key] = Number(s.flags[key] || 0) + 1;
          }
          if (e.code === DE.veil) e.data.surge = true;
          const wizard = wizardAttacks(s, s.player, e.code);
          if (wizard.length) {
            front(s, ...wizard, e);
            break;
          }
        }
        // The level 5 Ward cancels the entire card, including Surge and enemies.
        if (
          !e.data?.wardFive &&
          e.code &&
          !card(e.code).subtype_code &&
          canPayWindow(s, s.player, DRM.ward, 1)
        ) {
          const ward = playableEvents(s.player).find(
            (c) => c.code === DRM.ward,
          )!;
          choice(
            s,
            "Ward of Protection (5)",
            `Cancel all effects of ${card(e.code).name} and discard it?`,
            [
              option("ward", "Play Ward of Protection and take 1 horror", [
                eff("payEvent", { id: ward.id, amount: 1 }),
                eff("discardCanceled", { code: e.code }),
                eff("damage", { horror: 1, source: ward.code }),
                eff("finishLimbo", { data: { ids: [ward.id] } }),
              ]),
              option("resolve", "Let it resolve", [
                { ...e, data: { ...e.data, wardFive: true } },
              ]),
            ],
          );
          break;
        }
        if (e.code === CC.descent || e.code === DIM.final)
          e.data = { ...e.data, surge: true };
        if (s.rise && e.code === Z.evils && s.rise.a > 1 && !riseIsAct(s, "a"))
          e.data = { ...e.data, surge: true };
        // Aerial Pursuit has printed Surge, even if its revelation is cancelled.
        if (
          e.code === C(163) ||
          e.code === ALTAR.song ||
          e.code === H.drinks ||
          e.code === X.passenger ||
          e.code === S.tear ||
          e.code === U.attention
        )
          e.data = { ...e.data, surge: true };
        if (
          !e.data?.forewarned &&
          e.code &&
          card(e.code).type_code === "treachery" &&
          !card(e.code).subtype_code &&
          s.player.clues
        ) {
          const p = s.player;
          const plays = insightPlays(s, p, CS.forewarned);
          if (plays.length) {
            choice(
              s,
              card(CS.forewarned).name,
              "Place 1 of your clues here to cancel " + card(e.code).name + "?",
              [
                ...plays.map((c) =>
                  option(c.id === "play" ? "yes" : c.id, c.label, [
                    ...c.pay,
                    cs(CS.forewarned, { code: e.code }),
                    c.finish,
                    ...(e.data?.surge ? [eff("encounter")] : []),
                  ]),
                ),
                option("skip", "Let it resolve", [
                  { ...e, data: { ...e.data, forewarned: true } },
                ]),
              ],
            );
            break;
          }
        }
        // A Test of Will: "Play when an investigator at your location draws a
        // non-weakness treachery card."
        // The level 2 version cancels first. Its test may safely queue behind
        // another test, since only exiling the played card depends on it.
        const willers = survivors(s).flatMap((p) => {
          if (
            p.location !== s.player.location ||
            p.flags.languor_event ||
            voices(p) ||
            p.location === ALTAR.house ||
            !mayParticipate(s, p.code) ||
            (p.code !== s.player.code && card(e.code!).text?.includes("Peril"))
          )
            return [];
          return playableEvents(p)
            .filter(
              (c, i, hand) =>
                (c.code === "60523" ||
                  (c.code === V.will && canPayWindow(s, p, c.code, 1)) ||
                  (!s.testInProgress &&
                    c.code === "60513" &&
                    p.resources >= 1)) &&
                hand.findIndex((x) => x.code === c.code) === i,
            )
            .map((c) => ({ p, c }));
        });
        if (
          willers.length &&
          !e.data?.willAsked &&
          card(e.code!).type_code === "treachery" &&
          !card(e.code!).subtype_code
        ) {
          choice(
            s,
            "A Test of Will",
            `${card(e.code!).name} is drawn. Choose how to respond to its revelation.`,
            [
              ...willers.map(({ p, c }) => {
                if (c.code === V.will)
                  return option(
                    p.code + ":1",
                    card(p.code).name +
                      " pays 1 to cancel and exile A Test of Will (1)",
                    [
                      eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                      eff("willCancelNow", { actor: "scenario", code: e.code }),
                      eff("exileEvent", { actor: p.code, id: c.id }),
                      ...(e.data?.surge
                        ? [eff("encounter", { actor: s.player.code })]
                        : []),
                    ],
                  );
                if (c.code === "60523")
                  return option(
                    `${p.code}:2`,
                    `${card(p.code).name} cancels it now · test willpower (3) or exile A Test of Will (2)`,
                    [
                      eff("payEvent", { actor: p.code, id: c.id, amount: 0 }),
                      eff("willCancelNow", { actor: "scenario", code: e.code }),
                      eff("testOfWill", {
                        actor: p.code,
                        code: e.code,
                        id: c.id,
                        source: c.code,
                      }),
                      eff("finishLimbo", {
                        actor: p.code,
                        data: { ids: [c.id] },
                      }),
                      ...(e.data?.surge
                        ? [eff("encounter", { actor: s.player.code })]
                        : []),
                    ],
                  );
                return option(
                  p.code,
                  `${card(p.code).name} pays 1 resource · test willpower (3) to cancel`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                    eff("testOfWill", { actor: p.code, code: e.code }),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                    { ...e, data: { ...e.data, willAsked: true } },
                  ],
                );
              }),
              option("skip", "Let it resolve", [
                { ...e, data: { ...e.data, willAsked: true } },
              ]),
            ],
          );
          break;
        }
        // The card remains outside the discard until all revelation effects,
        // nested tests, and reactions complete. Surge begins after this boundary.
        front(
          s,
          eff("endEncounter", {
            code: e.code,
            target: s.peril,
            data: { surge: !!e.data?.surge, handled: !!e.data?.handled },
          }),
        );
        if (card(e.code!).text?.includes("Peril")) s.peril = s.player.code;
        // A Test of Will succeeded: the revelation is cancelled.
        if (s.flags[`willCanceled_${e.code}`]) {
          delete s.flags[`willCanceled_${e.code}`];
          log(s, `A Test of Will cancels ${card(e.code!).name}.`, "good");
          if (lastingEncounter(e.code!))
            front(s, eff("discardCanceled", { code: e.code }));
          break;
        }
        const remoteWard = survivors(s).find(
          (p) => mayParticipate(s, p.code) && canPayWindow(s, p, CG.ward, 1),
        );
        const caster = remoteWard || s.player;
        const ward = remoteWard
          ? playableEvents(remoteWard).find((c) => c.code === CG.ward)
          : s.player.hand.find((c) => c.code === C(65) || c.code === RM.ward);
        if (
          ward &&
          !caster.flags.languor_event &&
          !voices(caster) &&
          caster.location !== ALTAR.house &&
          card(e.code!).type_code === "treachery" &&
          !card(e.code!).subtype_code &&
          canPayWindow(s, caster, ward.code, 1) &&
          s.player.status === "active"
        ) {
          choice(
            s,
            "Ward of Protection",
            `${card(e.code!).name} is revealed. Play Ward of Protection to cancel its revelation effect and take 1 horror?`,
            [
              option("ward", "Play Ward of Protection · 1 resource, 1 horror", [
                eff("payEvent", { id: ward.id, amount: 1, actor: caster.code }),
                eff("damage", {
                  horror: 1,
                  source: ward.code,
                  actor: caster.code,
                }),
                eff("finishLimbo", {
                  data: { ids: [ward.id] },
                  actor: caster.code,
                }),
                ...(lastingEncounter(e.code!)
                  ? [eff("discardCanceled", { code: e.code })]
                  : []),
              ]),
              option("resolve", "Let it resolve", [
                eff("revealEncounter", { code: e.code }),
              ]),
            ],
          );
          break;
        }
        encounter(s, e.code!);
        break;
      }
      case "revealEncounter":
        encounter(s, e.code!);
        break;
      case "discardCanceled":
        s.encounterDiscard.push(e.code!);
        break;
      case "endEncounter":
        if (
          card(e.code!).type_code === "treachery" &&
          !lastingEncounter(e.code!) &&
          !e.data?.attached
        )
          s.encounterDiscard.push(e.code!);
        s.peril = e.target;
        if (e.data?.surge) front(s, eff("encounter"));
        break;
      case "surge": {
        const end = s.queue.findIndex((x) => x.kind === "endEncounter");
        if (end >= 0) s.queue[end].data = { ...s.queue[end].data, surge: true };
        else front(s, eff("encounter"));
        break;
      }
      case "test":
        testStart(
          s,
          e.source === "02034" ? "evade" : "treachery",
          e.skill!,
          e.difficulty!,
          e.title!,
          e.target,
          e.source,
        );
        break;
      case "carcosaRogue":
        resolveCovert(s, e, covertRules);
        break;
      case "dim":
        resolveDim(s, e, dimRules);
        break;
      case "rise":
        resolveRise(s, e, shoreRules);
        break;
      case "carcosaEncounter":
        resolveCarcosa(s, e, ccRules);
        break;
      case "dunwichRM":
        resolveDunwichRM(s, e, drmRules);
        break;
      case "rogueMystic":
        resolveRogueMystic(s, e, rogueMysticRules);
        break;
      case "sentinel":
        resolveSentinel(s, e, hillRules);
        break;
      case "unseen":
        if (e.source === "endEnemy") unseenMovement(s, hillRules);
        else resolveUnseen(s, e, hillRules);
        break;
      case "dunwichEncounter":
        resolveDunwich(s, e, deRuntime);
        break;
      case "zealot":
        resolveZealot(s, e, zealotRuntime);
        break;
      case "ashenRebirth": {
        const { damage, horror } = s.player;
        const hit = eff("damage", { damage: 2, direct: true, source: C(176) });
        const fright = eff("damage", {
          horror: 2,
          direct: true,
          source: C(176),
        });
        if (damage !== horror) front(s, damage > horror ? hit : fright);
        else
          choice(
            s,
            "Ashen Rebirth",
            "You have equal damage and horror. Choose one.",
            [
              option("damage", "Take 2 direct damage", [hit]),
              option("horror", "Take 2 direct horror", [fright]),
            ],
          );
        break;
      }
      case "magicianDoom": {
        const magician = activeEnemy(s, e.id);
        if (magician)
          doomRecipient(
            s,
            magician.code,
            magicianTargets(s, magician),
            eff("cultistDoom", { actor: "scenario", code: magician.code }),
          );
        break;
      }
      case "cultistDoom": {
        const target = activeEnemy(s, e.id);
        if (!target || (e.code !== C(188) && target.doom)) break;
        // An agenda replacement can prevent every placement. Resume after
        // each point resolves, preserving whether any doom actually landed.
        const progress = { placed: !!e.data?.placed };
        if (e.code === C(190))
          front(
            s,
            eff("invocation", {
              code: C(190),
              amount: (e.amount || 1) - 1,
              data: progress,
            }),
          );
        if (placeDoom(s, target)) {
          progress.placed = true;
          log(
            s,
            `${card(e.code!).name} places 1 doom on ${card(target.code).name}.`,
            "bad",
          );
        }
        break;
      }
      case "invocation": {
        const targets = s.enemies.filter(
          (en) => !en.doom && cultistEnemy(en.code),
        );
        if (e.amount && targets.length) {
          doomRecipient(
            s,
            C(190),
            targets,
            eff("cultistDoom", {
              code: C(190),
              amount: e.amount,
              data: e.data,
            }),
          );
          break;
        }
        if (e.data?.placed) break;
        // The discard pile is public. A match there can be drawn without
        // inspecting or disturbing the hidden deck.
        const discard = [...new Set(s.encounterDiscard.filter(cultistEnemy))];
        const searched = !!e.data?.searchDeck || !discard.length;
        const deck = searched
          ? [
              ...new Set(
                inspectEncounters(s, s.encounterDeck.length).filter(
                  cultistEnemy,
                ),
              ),
            ]
          : [];
        const options = [
          ...discard.map((code) =>
            option(`discard:${code}`, `${card(code).name} · discard pile`, [
              eff("drawCultist", {
                code,
                source: "discard",
                data: { searched },
              }),
            ]),
          ),
          ...deck.map((code) =>
            option(`deck:${code}`, `${card(code).name} · encounter deck`, [
              eff("drawCultist", { code, source: "deck", data: { searched } }),
            ]),
          ),
        ];
        if (!searched && s.encounterDeck.length)
          options.push(
            option("search", "Search the encounter deck as well", [
              eff("invocation", { code: C(190), data: { searchDeck: true } }),
            ]),
          );
        if (options.length)
          choice(
            s,
            "Blasphemous Invocation",
            "No doom was placed. Draw a Cultist enemy.",
            options,
          );
        else {
          if (searched) shuffle(s, s.encounterDeck);
          log(s, "Blasphemous Invocation finds no Cultist enemy.");
        }
        break;
      }
      case "drawCultist": {
        const cards =
          e.source === "deck" ? s.encounterDeck : s.encounterDiscard;
        const i = cards.indexOf(e.code!);
        if (i < 0 || !cultistEnemy(e.code!)) break;
        cards.splice(i, 1);
        if (e.data?.searched) shuffle(s, s.encounterDeck);
        log(s, `Encounter revealed: ${card(e.code!).name}.`, "bad");
        front(s, eff("revelation", { code: e.code }));
        break;
      }
      case "unnaturalDecay": {
        const assets = s.player.assets.filter(
          (a) => card(a.code).type_code === "asset",
        );
        const hit = eff("damage", { damage: 2, source: C(191) });
        if (!assets.length) front(s, hit);
        else
          choice(
            s,
            "Unnatural Decay",
            "Place 1 doom on an asset you control or take 2 damage.",
            [
              ...assets.map((a) =>
                option(
                  a.id,
                  `Place 1 doom on ${card(a.code).name}`,
                  [eff("decayDoom", { id: a.id, code: C(191) })],
                  `${a.doom || 0} doom · ${a.uses} uses`,
                ),
              ),
              option("damage", "Take 2 damage", [hit]),
            ],
          );
        break;
      }
      case "decayDoom": {
        const a = asset(s, e.id);
        if (a && placeDoom(s, a))
          log(
            s,
            `Unnatural Decay places 1 doom on ${card(a.code).name}.`,
            "bad",
          );
        break;
      }
      case "languor": {
        const c = s.player.deck.shift();
        if (!c) break;
        const def = card(c.code);
        log(s, `Languor discards ${def.name} from the top of the deck.`, "bad");
        // Draw from the discard pile, not from the deck. Resolve the weakness
        // normally, without any restriction on that card type.
        if (def.subtype_code) receiveDraw(s, [c], false);
        else {
          s.player.discard.push(c);
          s.player.flags[`languor_${def.type_code}`] = true;
          log(
            s,
            `${card(s.player.code).name} cannot play or commit ${def.type_code} cards this round.`,
            "bad",
          );
        }
        break;
      }
      case "nameCardType": {
        const torment = e.code === C(195);
        if (!torment) s.player.actions = Math.max(0, s.player.actions - 1);
        choice(
          s,
          card(e.code!).name,
          torment
            ? "Each investigator discards 1 card of the type you name."
            : "Lose 1 action and discard all non-weakness cards of the chosen type.",
          ["asset", "event", "skill"].map((type) =>
            option(
              type,
              `${type[0].toUpperCase()}${type.slice(1)}`,
              torment
                ? survivors(s).map((p) =>
                    eff("discardChoice", {
                      actor: p.code,
                      code: C(195),
                      target: type,
                      title: `Torment · ${card(p.code).name}`,
                    }),
                  )
                : discardable(s)
                    .filter((c) => card(c.code).type_code === type)
                    .map((c) => eff("discard", { id: c.id })),
              `${discardable(s).filter((c) => card(c.code).type_code === type).length} in your hand`,
            ),
          ),
        );
        break;
      }
      case "discardChoice": {
        const list = discardable(s).filter(
          (c) => e.code !== C(195) || card(c.code).type_code === e.target,
        );
        if (!list.length) break;
        choice(
          s,
          e.title || "Discard a card",
          e.code === C(195)
            ? `Discard 1 non-weakness ${e.target} from your hand.`
            : "Choose a non-weakness card from your hand.",
          list.map((c) =>
            option(c.id, card(c.code).name, [
              eff("discard", { id: c.id }),
              ...(e.amount && e.amount > 1
                ? [
                    eff("discardChoice", {
                      amount: e.amount - 1,
                      title: e.title,
                    }),
                  ]
                : []),
            ]),
          ),
        );
        break;
      }
      case "discard":
        removeHand(s, e.id!);
        break;
      case "discardRandom": {
        const list = s.player.hand.filter((c) => !isHidden(c.code));
        if (list.length)
          removeHand(s, list[Math.floor(random(s) * list.length)].id);
        break;
      }
      case "discardAssetChoice": {
        // Premonition waits in play as an event, not an asset.
        // Permanent cards cannot leave play.
        const assets = s.player.assets.filter(
          (a) =>
            card(a.code).type_code === "asset" &&
            !permanent(a.code) &&
            a.code !== DIM.pallid &&
            !(e.code === C(192) && card(a.code).encounter_code),
        );
        if (assets.length)
          choice(
            s,
            e.code ? card(e.code).name : "Hellhound",
            e.code === C(192)
              ? "Discard a non-story asset you control."
              : "Choose an asset to discard.",
            assets.map((a) =>
              option(a.id, card(a.code).name, [
                eff("discardAsset", { id: a.id }),
              ]),
            ),
          );
        else if (e.code === Z.chill)
          front(s, eff("damage", { damage: 2, source: Z.chill }));
        break;
      }
      case "discardAsset":
        discardAsset(s, e.id!);
        break;
      case "bodyguard": {
        const amount = e.code === C(27) || e.code === F.xavier ? 2 : 1;
        choice(
          s,
          e.code === F.xavier
            ? "Brother Xavier"
            : amount === 2
              ? "Bodyguard (2)"
              : "Bodyguard",
          `Your defeated ${card(e.code!).name} can deal ${amount} damage to an enemy here.`,
          [
            ...s.enemies
              .filter(
                (en) => en.location === s.player.location && !immune(en.code),
              )
              .map((en) =>
                option(en.id, card(en.code).name, [
                  eff("enemyDamage", { id: en.id, amount }),
                ]),
              ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "fightResult": {
        const a = asset(s, e.source);
        const attackHit = (amount: number) =>
          eff("enemyDamage", {
            id: e.id,
            amount,
            data: { attackDamage: true, damageCode: a?.code || e.source },
          });
        const damage = e.amount!;
        if (a?.code === "02036" && !e.data?.swing && s.player.actions > 0) {
          const hit = { ...e, data: { ...e.data, swing: true } };
          choice(s, "Kukri", "Spend one extra action to add 1 damage?", [
            option("swing", "Spend 1 action for +1 damage", [
              eff("legacyCard", { source: "extraSwing" }),
              { ...hit, amount: damage + 1 },
            ]),
            option("normal", "Deal normal damage", [hit]),
          ]);
          break;
        }
        if (a?.code === U.formula) {
          enemyDamage(s, e.id!, damage, true, undefined, true, true, U.formula);
          break;
        }
        if (a?.code === C(71)) {
          // Cosmic Flame (5) can hit another enemy with a separate point.
          front(s, eff("cosmicTarget", { id: a.id }), attackHit(damage));
          break;
        }
        if (e.source === C(55)) {
          // Only the event's own hit can earn Decisive Strike's reward.
          const en = activeEnemy(s, e.id);
          if (!en) break;
          enemyDamage(s, en.id, damage, true, undefined, false, true);
          if (!activeEnemy(s, en.id)) {
            if (gainResources(s, s.player, 5))
              log(
                s,
                "Decisive Strike defeated the enemy. Gain 5 resources.",
                "good",
              );
          }
          break;
        }
        // Beretta: the additional damage is part of this single hit.
        // Immunity prevents the damage bonus but not readying the gun.
        if (a?.code === "60331" && (e.data?.margin as number) >= 2) {
          const ready = eff("readyAsset", { id: a.id });
          const hit = (amount: number) => attackHit(amount);
          if (immune(activeEnemy(s, e.id)?.code || ""))
            front(s, ready, hit(damage));
          else if ((e.data?.margin as number) >= 4)
            front(s, ready, hit(damage + 1));
          else
            choice(
              s,
              "Beretta M1918",
              "Ready Beretta M1918 or deal 1 additional damage.",
              [
                option("ready", `Ready · deal ${damage} damage`, [
                  ready,
                  hit(damage),
                ]),
                option("damage", `Deal ${damage + 1} damage`, [
                  hit(damage + 1),
                ]),
              ],
            );
          break;
        }
        // Weapons' optional extra damage does not affect an enemy immune to
        // player card effects.
        if (immune(activeEnemy(s, e.id)?.code || "")) {
          front(s, attackHit(damage));
          break;
        }
        if (a?.code === C(28) && e.data?.heavy && !a.exhausted) {
          choice(
            s,
            "Sledgehammer",
            "Exhaust Sledgehammer for 2 additional damage?",
            [
              option("exhaust", `Exhaust · deal ${damage + 2} damage`, [
                eff("exhaust", { id: a.id }),
                attackHit(damage + 2),
              ]),
              option("keep", `Keep ready · deal ${damage} damage`, [
                attackHit(damage),
              ]),
            ],
          );
        } else if (
          a?.code === C(20) &&
          !a.exhausted &&
          engaged(s).length === 1 &&
          engaged(s)[0].id === e.id
        ) {
          choice(s, "Machete", "Exhaust Machete to deal 1 additional damage.", [
            option("exhaust", `Exhaust · deal ${damage + 1} damage`, [
              eff("exhaust", { id: a.id }),
              attackHit(damage + 1),
            ]),
            option("keep", `Keep ready · deal ${damage} damage`, [
              attackHit(damage),
            ]),
          ]);
        } else if (
          a &&
          WEAPONS[a.code]?.ability === "cosmicFlame" &&
          a.uses > 0
        )
          choice(
            s,
            "Cosmic Flame",
            "Spend 1 charge to deal 1 additional damage with this attack?",
            [
              option("spend", `Spend 1 charge · deal ${damage + 1} damage`, [
                eff("supply", { id: a.id }),
                attackHit(damage + 1),
              ]),
              option("keep", `Keep the charge · deal ${damage} damage`, [
                attackHit(damage),
              ]),
            ],
          );
        else if (a?.code === C(86))
          choice(
            s,
            "Broken Bottle",
            "Discard Broken Bottle to deal 1 additional damage?",
            [
              option("discard", `Discard · deal ${damage + 1} damage`, [
                eff("discardAsset", { id: a.id }),
                attackHit(damage + 1),
              ]),
              option("keep", `Keep · deal ${damage} damage`, [
                attackHit(damage),
              ]),
            ],
          );
        else front(s, attackHit(damage));
        break;
      }
      case "testEvade":
        evadeEnemy(s, e.id!, !!e.data?.slippery, !!e.data?.stealth, e.amount);
        break;
      case "suspectReaction": {
        const en = activeEnemy(s, e.target);
        if (!en || en.code !== e.code) break;
        const cornelia = en.code === C(140);
        const entry = Number(en.code) - Number(C(138));
        choice(
          s,
          card(en.code).name,
          cornelia
            ? "You successfully evaded Cornelia Akely. You may ready her and resolve her codex entry."
            : en.code === C(139)
              ? "You successfully investigated David Renfield’s location. You may resolve his codex entry."
              : "You succeeded by 2 or more at Margaret Liu’s location. You may resolve her codex entry.",
          [
            option(
              "codex",
              `${cornelia ? "Ready her and resolve" : "Resolve"} Codex ${entry}`,
              [
                ...(cornelia ? [eff("readySuspect", { target: en.id })] : []),
                suspectCodex(s, en),
                ...(cornelia ? [eff("engagement", { actor: "scenario" })] : []),
              ],
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "readySuspect": {
        const en = activeEnemy(s, e.target);
        if (en) readyEnemy(s, en);
        break;
      }
      case "suspectParley": {
        const en = activeEnemy(s, e.target);
        if (!en) break;
        if (en.code === C(143)) {
          const l = s.locations.find((x) => x.code === en.location)!;
          l.clues++;
          log(s, `Abigail Foreman places 1 clue on ${card(l.code).name}.`);
        }
        front(s, suspectCodex(s, en));
        break;
      }
      case "testParley": {
        const en = activeEnemy(s, e.id);
        if (en) discardEnemy(s, en);
        break;
      }
      case "unlock": {
        const l = s.locations.find((l) => l.code === e.target);
        if (l?.arcaneLock) {
          delete l.arcaneLock;
          s.encounterDiscard.push(C(157));
          log(s, `Arcane Lock is discarded from ${card(l.code).name}.`, "good");
        }
        break;
      }
      case "testExtinguish": {
        const l = s.locations.find((l) => l.code === e.target);
        if (l?.fire) {
          // The action discards one copy of Fire!, not every copy here.
          if (l.extraFire) {
            if (--l.extraFire <= 0) delete l.extraFire;
            log(
              s,
              "One copy of Fire! is discarded. The location is still burning.",
              "good",
            );
          } else {
            l.fire = false;
            log(s, "The fire is extinguished.", "good");
          }
          s.encounterDiscard.push(C(129));
        }
        break;
      }
      case "tokenFire": {
        const i = s.encounterDiscard.lastIndexOf(C(129));
        if (i >= 0) {
          s.encounterDiscard.splice(i, 1);
          front(s, eff("fire"));
        }
        break;
      }
      case "enemyDamage":
        enemyDamage(
          s,
          e.id!,
          e.amount ?? 1,
          true,
          undefined,
          false,
          !!e.data?.attackDamage,
          (e.data?.damageCode as string | undefined) || e.code || e.source,
        );
        break;
      case "logan":
        choice(
          s,
          "Logan Hastings",
          "Exhaust Logan Hastings to gain 1 resource.",
          [
            option("gain", "Gain 1 resource", [
              eff("exhaust", { id: e.id }),
              eff("gain", { amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "exhaust": {
        const a = asset(s, e.id);
        if (a) a.exhausted = true;
        break;
      }
      case "dorothy": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Dorothy Simmons",
            "You succeeded by exactly 1 or 3. Exhaust Dorothy to gain 1 resource.",
            [
              option("gain", "Gain 1 resource", [
                eff("exhaust", { id: e.id }),
                eff("gain", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "joe":
        if (printedInvestigator(s) === C(4) && !s.player.flags.joe) {
          choice(
            s,
            "A detective’s intuition",
            "Joe Diamond: after a successful investigation, draw 1 card (once per round).",
            [
              option("draw", "Draw 1 card", [
                eff("flag", { source: "joe" }),
                eff("draw"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        }
        break;
      case "flag":
        s.player.flags[e.source!] = true;
        break;
      case "dexter": {
        const played = asset(s, e.id);
        const others = s.player.assets.filter(
          (a) =>
            a.id !== e.id &&
            a.code !== C(115) &&
            !permanent(a.code) &&
            a.code !== DIM.pallid &&
            card(a.code).type_code === "asset",
        );
        const playable = s.player.hand.filter(
          (c) => c.id !== e.id && assetPlayable(s, c),
        );
        if (
          !played ||
          s.player.flags.dexter ||
          (!others.length && !playable.length)
        )
          break;
        choice(
          s,
          "Dexter Drake · a magician’s trick",
          "After playing an asset (once per round): return another asset you control to your hand, or play a different asset from your hand, paying its cost.",
          [
            ...others.map((a) =>
              option(`return:${a.id}`, `Return ${card(a.code).name} to hand`, [
                eff("flag", { source: "dexter" }),
                eff("returnAsset", { id: a.id }),
              ]),
            ),
            ...playable.map((c) =>
              option(
                `play:${c.id}`,
                `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                [
                  eff("flag", { source: "dexter" }),
                  eff("payAndEquip", { id: c.id }),
                ],
              ),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "payAndEquip": {
        const c = handCard(s, e.id);
        if (c) {
          spend(s, card(c.code).cost || 0);
          equip(s, c.id);
        }
        break;
      }
      case "dexterSign": {
        const candidates = survivors(s)
          .filter((p) => p.location === s.player.location)
          .flatMap((p) =>
            p.assets
              .filter(
                (a) =>
                  a.code !== C(115) &&
                  !permanent(a.code) &&
                  a.code !== DIM.pallid &&
                  card(a.code).type_code === "asset",
              )
              .map((a) => ({ p, a })),
          );
        if (!candidates.length) break;
        choice(
          s,
          "Dexter’s elder sign",
          "You may return a non-story asset at your location to its owner’s hand.",
          [
            ...candidates.map(({ p, a }) =>
              option(a.id, `${card(a.code).name} (${card(p.code).name})`, [
                eff("returnAsset", { id: a.id }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "nextTrick": {
        const deck = s.player.deck;
        const dead = deck.find((c) => c.code === C(6));
        if (dead) {
          s.player.deck = deck.filter((c) => c.id !== dead.id);
          s.player.hand.push(dead);
          shuffle(s, s.player.deck);
          log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
          break;
        }
        const eligible = deck.filter(
          (c) =>
            /Spell|Item/.test(card(c.code).traits || "") &&
            assetPlayable(s, c, 2),
        );
        if (!eligible.length) {
          shuffle(s, deck);
          log(s, "No playable Spell or Item asset found. Shuffle the deck.");
          break;
        }
        choice(
          s,
          "For my next trick…",
          "Choose a Spell or Item asset from your deck to play with a 2-resource discount. Your deck is then shuffled.",
          [...new Map(eligible.map((c) => [c.code, c])).values()].map((c) =>
            option(
              c.id,
              `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 2)} resources`,
              [eff("trickPlay", { id: c.id })],
            ),
          ),
        );
        break;
      }
      case "trickPlay": {
        const i = s.player.deck.findIndex((c) => c.id === e.id);
        if (i >= 0) {
          const [c] = s.player.deck.splice(i, 1);
          s.player.hand.push(c);
          spend(s, Math.max(0, (card(c.code).cost || 0) - 2));
          equip(s, c.id);
        }
        shuffle(s, s.player.deck);
        break;
      }
      case "twin45": {
        const a = asset(s, e.id);
        const enemies = s.enemies.filter(
          (en) => en.location === s.player.location,
        );
        if (!a || a.exhausted || a.uses <= 0 || !enemies.length) break;
        choice(
          s,
          "Isabelle’s Twin .45s",
          "After the first shot: spend 1 ammo and exhaust the pistols to fire again, testing agility (+1) for +1 damage.",
          [
            ...enemies.map((en) =>
              option(
                enemies.length === 1 ? "fire" : `fire:${en.id}`,
                `Fire at ${card(en.code).name} · ${a.uses} ammo left`,
                [
                  eff("exhaust", { id: a.id }),
                  eff("twinShot", { id: a.id, target: en.id }),
                ],
              ),
            ),
            option("skip", "Holster", []),
          ],
        );
        break;
      }
      case "twinShot": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || a.uses <= 0 || !en || en.location !== s.player.location)
          break;
        a.uses--;
        const test = testStart(
          s,
          "fight",
          "agility",
          enemyFight(s, en),
          `Fight ${card(en.code).name} · second shot`,
          en.id,
          a.id,
          1,
        );
        test.variant = "twin45";
        break;
      }
      case "cosmicTarget": {
        const a = asset(s, e.id);
        const targets = s.enemies.filter(
          (x) => x.location === s.player.location && !immune(x.code),
        );
        if (!a || !a.uses || !targets.length) break;
        choice(
          s,
          "Cosmic Flame (5)",
          "Spend 1 charge to deal 1 damage to an enemy here?",
          [
            ...targets.map((x) =>
              option(x.id, card(x.code).name, [
                eff("supply", { id: a.id }),
                eff("enemyDamage", { id: x.id, amount: 1 }),
              ]),
            ),
            option("skip", "Keep the charge", []),
          ],
        );
        break;
      }
      case "augurHex": {
        const targets = survivors(s).flatMap((p) =>
          p.threats
            .filter(
              (c) =>
                card(c).type_code === "treachery" &&
                (hasTrait(c, "Hex") || hasTrait(c, "Terror")),
            )
            .map((c) =>
              option(
                `${p.code}:${c}`,
                `${card(c).name} · ${card(p.code).name}`,
                [eff("removeThreat", { actor: p.code, code: c })],
              ),
            ),
        );
        if (targets.length)
          choice(
            s,
            "Augur of Elokoss",
            "Discard a Terror or Hex treachery from any threat area?",
            [...targets, option("skip", "Leave in play", [])],
          );
        break;
      }
      case "flameSkull": {
        const a = asset(s, e.id);
        if (!a) break;
        e.code = a.code;
        if (a.uses > 0) {
          a.uses--;
          log(s, "The skull drains 1 charge from Cosmic Flame.", "bad");
        } else {
          log(
            s,
            "Cosmic Flame has no charge to lose: 1 damage, and the spell is discarded.",
            "bad",
          );
          discardAsset(s, a.id);
          front(s, eff("damage", { damage: 1, source: a.code }));
        }
        break;
      }
      case "sightCultist": {
        e.code = C(62);
        const a = asset(s, e.id);
        if (!a) break;
        if (a.uses > 0) {
          a.uses--;
          log(s, "The cultist drains 1 charge from Second Sight.", "bad");
        } else {
          log(
            s,
            "Second Sight has no charge to lose: 1 horror, and the spell is discarded.",
            "bad",
          );
          discardAsset(s, a.id);
          front(s, eff("damage", { horror: 1, source: C(62) }));
        }
        break;
      }
      case "cloak": {
        const a = asset(s, e.id);
        const enemies = s.enemies.filter(
          (en) => en.location === s.player.location,
        );
        if (!a || a.exhausted || !enemies.length) break;
        choice(
          s,
          "Cloak of Resonance",
          "Horror was placed on the cloak. Exhaust it to deal 1 damage to an enemy here.",
          [
            ...enemies.map((en) =>
              option(en.id, card(en.code).name, [
                eff("exhaust", { id: a.id }),
                eff("enemyDamage", { id: en.id, amount: 1 }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "jim": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Jim Culver",
          a.code === "60479"
            ? "After taking damage or horror, exhaust Jim Culver to draw 1 card and gain 1 resource."
            : "After taking damage or horror, exhaust Jim Culver to draw 1 card.",
          [
            option(
              "draw",
              a.code === "60479"
                ? "Exhaust · draw 1 card, gain 1 resource"
                : "Exhaust · draw 1 card",
              [
                eff("exhaust", { id: a.id }),
                eff("draw"),
                ...(a.code === "60479" ? [eff("gain", { amount: 1 })] : []),
              ],
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "charmSource": {
        const type = e.source as "damage" | "horror";
        const sources = charmSources(s, type);
        if (!sources.length) break;
        choice(
          s,
          "Lucky Charm",
          `Move 1 ${type} from a card at your location.`,
          sources.map((c) =>
            option(
              c.id,
              `${c.name} · ${type === "damage" ? c.ref.damage : "horror" in c.ref ? c.ref.horror : 0} ${type}`,
              [eff("charmDest", { source: type, target: c.id })],
            ),
          ),
        );
        break;
      }
      case "charmDest": {
        const type = e.source as "damage" | "horror";
        const destinations = charmDestinations(s, type, e.target!);
        if (!destinations.length) break;
        choice(
          s,
          "Lucky Charm",
          `Move the ${type} to a card you control.`,
          destinations.map((c) =>
            option(c.id, c.name, [
              eff("charmMove", { source: type, id: e.target, target: c.id }),
            ]),
          ),
        );
        break;
      }
      case "charmMove": {
        const type = e.source as "damage" | "horror";
        const from = findCard(s, e.id!),
          to = findCard(s, e.target!);
        if (!from || !to || !("horror" in to.ref)) break;
        if (type === "damage") {
          if (from.ref.damage <= 0) break;
          from.ref.damage--;
          to.ref.damage++;
        } else {
          if (!("horror" in from.ref) || from.ref.horror <= 0) break;
          from.ref.horror--;
          to.ref.horror++;
        }
        log(s, `Lucky Charm moves 1 ${type} from ${from.name} to ${to.name}.`);
        // Sacrificial Doll takes a hand slot again above 3 remaining health.
        const relieved = party(s).find(
          (p) => p.code === ("status" in from.ref ? from.ref.code : ""),
        );
        if (
          type === "damage" &&
          relieved?.assets.some((a) => a.code === "60458")
        )
          handSlotCheck(s, relieved);
        if ("status" in to.ref)
          front(s, eff("defeatCheck", { actor: to.ref.code }));
        else if (
          to.ref.damage >= (card(to.ref.code).health || Infinity) ||
          to.ref.horror >= (card(to.ref.code).sanity || Infinity)
        )
          discardAsset(s, to.ref.id, true);
        break;
      }
      case "breakingPoint": {
        const hit = sanity(s) - s.player.horror <= (e.amount || 0);
        front(
          s,
          ...(hit
            ? [eff("damage", { damage: 1, direct: true, source: C(15) })]
            : []),
          ...(e.amount === 6 ? [eff("breakingPoint", { amount: 3 })] : []),
        );
        break;
      }
      case "cosmosClue": {
        const others = s.locations.filter(
          (l) =>
            l.active &&
            l.revealed &&
            l.code !== s.player.location &&
            l.clues > 0,
        );
        if (!others.length) {
          log(s, "No other revealed location holds a clue.");
          break;
        }
        choice(
          s,
          "Will of the Cosmos",
          "Discover 1 clue at another revealed location.",
          others.map((l) =>
            option(l.code, `${card(l.code).name} · ${l.clues} clues`, [
              eff("discover", { amount: 1, target: l.code }),
            ]),
          ),
        );
        break;
      }
      case "cosmosDoom":
        choice(
          s,
          "Will of the Cosmos · place doom",
          "Choose a player card you control. Doom on it counts toward the next agenda check; placing it does not advance the agenda now.",
          [
            option(s.player.code, card(s.player.code).name, [
              eff("playerDoom", { target: s.player.code }),
            ]),
            ...s.player.assets
              .filter((a) => !card(a.code).encounter_code)
              .map((a) =>
                option(a.id, card(a.code).name, [
                  eff("playerDoom", { target: a.id }),
                ]),
              ),
          ],
        );
        break;
      case "playerDoom": {
        const target =
          e.target === s.player.code ? s.player : asset(s, e.target);
        if (target && placeDoom(s, target)) {
          log(
            s,
            `Will of the Cosmos places 1 doom on ${card(target.code).name}.`,
            "bad",
          );
        }
        break;
      }
      case "threatToDeck": {
        s.player.threats = s.player.threats.filter((c) => c !== e.code);
        s.player.deck.push(instance(s, e.code!));
        shuffle(s, s.player.deck);
        log(
          s,
          `${card(e.code!).name} is shuffled into ${card(s.player.code).name}’s deck.`,
          "bad",
        );
        break;
      }
      case "secondSight": {
        const a = asset(s, e.id);
        if (a?.code === "60481" && a.uses > 0) {
          // Second Sight (5): "spend 1 charge to discover 1 additional clue
          // at your location or 1 clue at a connecting location."
          const spots = [
            ...((s.locations.find((l) => l.code === e.target)?.clues || 0) > 0
              ? [e.target!]
              : []),
            ...availableConnections(s).filter((c) => {
              const l = s.locations.find((x) => x.code === c);
              return l?.revealed && l.clues > 0;
            }),
          ];
          if (spots.length)
            choice(
              s,
              "Second Sight",
              "Spend 1 charge to discover 1 additional clue here or 1 clue at a connecting location?",
              [
                ...spots.map((at) =>
                  option(at, `Spend 1 charge · 1 clue at ${card(at).name}`, [
                    eff("supply", { id: a.id }),
                    eff("discover", { amount: 1, target: at }),
                  ]),
                ),
                option("keep", "Keep the charge", []),
              ],
            );
          break;
        }
        if (
          a &&
          a.uses > 0 &&
          (s.locations.find((l) => l.code === e.target)?.clues || 0) > 0
        )
          choice(
            s,
            "Second Sight",
            "Spend 1 charge to discover 1 additional clue at your location?",
            [
              option("spend", "Spend 1 charge · discover 1 more clue", [
                eff("supply", { id: a.id }),
                eff("discover", { amount: 1, target: e.target }),
              ]),
              option("keep", "Keep the charge", []),
            ],
          );
        break;
      }
      case "flashlight": {
        const a = asset(s, e.id);
        if (a)
          choice(
            s,
            "Hand-Crank Flashlight",
            "Discard the flashlight to reduce this location’s shroud by 1 until the end of the round.",
            [
              option("use", "Discard & reduce shroud", [
                eff("discardAsset", { id: a.id }),
                eff("reduceShroud", { target: e.target }),
              ]),
              option("keep", "Keep flashlight", []),
            ],
          );
        break;
      }
      case "reduceShroud":
        s.locations.find((l) => l.code === e.target)!.reduction++;
        break;
      case "localMapMove": {
        const a = asset(s, e.id);
        if (a && !a.exhausted && !movementBlocked(s, e.target!))
          choice(
            s,
            "Local Map",
            "Exhaust Local Map to move to the investigated location.",
            [
              option("move", `Move to ${card(e.target!).name}`, [
                eff("exhaust", { id: a.id }),
                eff("move", { target: e.target }),
              ]),
              option("stay", "Stay here", []),
            ],
          );
        break;
      }
      case "outOfSight":
        disengageAndMove(
          s,
          "Out of Sight (3)",
          "You may disengage from every enemy and move to a revealed location up to two connections away.",
          s.locations
            .filter(
              (l) =>
                l.active &&
                l.revealed &&
                l.code !== s.player.location &&
                distance(s, s.player.location, l.code) <= 2,
            )
            .map((l) => l.code),
        );
        break;
      case "cracksMove":
        disengageAndMove(
          s,
          e.title || "Through the Cracks",
          "You may disengage from every enemy and move to a revealed connecting location.",
          availableConnections(s).filter(
            (c) => s.locations.find((l) => l.code === c)?.revealed,
          ),
        );
        break;
      case "disengage":
        s.enemies
          .filter(
            (e) =>
              e.engaged && (!e.engagedWith || e.engagedWith === s.player.code),
          )
          .forEach((e) => {
            e.engaged = false;
            delete e.engagedWith;
          });
        break;
      case "downpour": {
        const remaining = e.amount || 0;
        if (!remaining) break;
        const options = [];
        const next = eff("downpour", { amount: remaining - 1, code: C(158) });
        if (s.player.actions > 0 && !s.player.turnEnded)
          options.push(
            option("action", "Lose 1 action", [
              eff("downpourLoss", { code: C(158) }),
              next,
            ]),
          );
        if (s.player.clues > 0)
          options.push(
            option("clue", "Place 1 of your clues on this location", [
              eff("dropClue", { code: C(158) }),
              next,
            ]),
          );
        if (options.length === 1) front(s, ...options[0].effects);
        else if (options.length)
          choice(
            s,
            "Downpour",
            `Resolve each point of failure separately. ${remaining} remaining.`,
            options,
          );
        break;
      }
      case "downpourLoss":
        s.player.actions = Math.max(0, s.player.actions - 1);
        break;
      case "forbidden":
        if ((e.amount || 0) > 0)
          choice(
            s,
            "Forbidden Secrets",
            `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
            [
              ...(s.player.clues > 0
                ? [
                    option("clue", "Place 1 clue on your location", [
                      eff("dropClue"),
                      eff("forbidden", { amount: e.amount! - 1 }),
                    ]),
                  ]
                : []),
              option("horror", "Take 1 horror", [
                eff("damage", { horror: 1 }),
                eff("forbidden", { amount: e.amount! - 1 }),
              ]),
            ],
          );
        break;
      case "dropClue":
        if (!s.player.clues) break;
        s.player.clues--;
        s.locations.find((l) => l.code === testSite(s))!.clues++;
        break;
      case "compulsion":
        if ((e.amount || 0) > 0) {
          const opts: Choice[] = [];
          if (s.player.resources > 0)
            opts.push(
              option("resource", "Lose 1 resource", [
                eff("gain", { amount: -1 }),
                eff("compulsion", { amount: e.amount! - 1 }),
              ]),
            );
          if (s.player.hand.length)
            opts.push(
              option("card", "Discard 1 random card", [
                eff("discardRandom"),
                eff("compulsion", { amount: e.amount! - 1 }),
              ]),
            );
          if (opts.length)
            choice(
              s,
              "Wild Compulsion",
              `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
              opts,
            );
        }
        break;
      case "mutated":
        choice(s, "Mutated!", "Choose the consequence of your failed test.", [
          option("damage", "Take 2 damage", [eff("damage", { damage: 2 })]),
          option("horror", "Each investigator here takes 1 horror", [
            eff("damageGroup", {
              source: C(131),
              data: {
                effects: survivors(s)
                  .filter((p) => p.location === s.player.location)
                  .map((p) =>
                    eff("damage", { actor: p.code, horror: 1, source: C(131) }),
                  ),
              },
            }),
          ]),
        ]);
        break;
      case "removeThreat":
        if (e.code === "01009" && s.player.flags.game_bookHorror) break;
        s.player.threats = s.player.threats.filter((c) => c !== e.code);
        if (card(e.code!).subtype_code)
          s.player.discard.push(instance(s, e.code!));
        else s.encounterDiscard.push(e.code!);
        break;
      case "forcedEndTurn":
        if (
          s.phase === "investigation" &&
          s.player.status === "active" &&
          !s.player.turnEnded
        ) {
          s.player.actions = 0;
          if (s.turnInvestigator === s.player.code) completeTurn(s);
        }
        break;
      case "nextTurn": {
        scholarTurnEnd(s);
        for (const en of s.enemies) if (en.code === DEV.boss) readyEnemy(s, en);
        for (const p of party(s)) delete p.flags.quietGlade;
        for (const p of party(s)) delete p.flags.evidenceHealth;
        const next = survivors(s).find((p) => !p.turnEnded);
        if (next) {
          focus(s, next.code);
          s.turnInvestigator = next.code;
          log(s, `${card(next.code).name} takes the next turn.`, "story");
        } else front(s, eff("investigationEnd", { actor: "scenario" }));
        break;
      }
      case "investigationEnd": {
        if (!e.data?.announced) {
          log(s, "The investigation phase ends.");
          e.data = { ...e.data, announced: true };
        }
        // Resolve simultaneous "when the investigation phase ends" Forced
        // effects before reactions can repeat or leave this phase.
        if (!e.data?.forcedDone) {
          const lurking = s.enemies.filter(
            (en) =>
              !en.blanked && en.code === C(99) && !en.exhausted && !en.doom,
          );
          const forced = s.locations
            .filter((l) => l.active && l.fire)
            .flatMap((l) =>
              Array.from({ length: fireCopies(l) }, (_, copy) =>
                group(
                  `Fire! · ${card(l.code).name}${copy ? " · second copy" : ""}`,
                  [eff("fireLocation", { target: l.code, actor: "scenario" })],
                  0,
                ),
              ),
            );
          if (
            s.locations.some(
              (l) => l.code === C(155) && l.active && l.revealed,
            ) &&
            survivors(s).some((p) => p.location === C(155))
          )
            forced.push(
              group(
                "Miskatonic University · In Flames",
                [eff("campusFire", { target: C(155), actor: "scenario" })],
                0,
              ),
            );
          if (
            s.locations.some((l) => l.code === C(174) && l.revealed) &&
            s.enemies.some(
              (en) =>
                en.location === C(174) &&
                !en.exhausted &&
                hasTrait(en.code, "Cultist") &&
                !hasTrait(en.code, "Elite"),
            )
          )
            forced.push(
              group(
                "Underground Cistern · complete the sacrifice",
                [eff("cisternRitual", { code: C(174), actor: "scenario" })],
                0,
              ),
            );
          for (const en of lurking)
            forced.push(
              group(
                `The Nameless Lurker · ${card(en.location).name}`,
                [
                  eff("lurkerDoom", {
                    id: en.id,
                    code: en.code,
                    actor: "scenario",
                  }),
                ],
                0,
              ),
            );
          if (forced.length) {
            front(s, { ...e, data: { ...e.data, forcedDone: true } });
            ordered(
              s,
              lurking.length || s.scenarioId === C(168)
                ? "Choose phase-end order"
                : "Choose Fire order",
              forced,
              s.leadInvestigator,
            );
            break;
          }
        }
        // Ultimate Sacrifice: "At the end of that phase, you are defeated and
        // suffer 1 physical trauma."
        const due = survivors(s).find((p) => p.flags.game_sacrificeDue);
        if (due && !e.data?.sacrificed) {
          front(s, eff("sacrificeEnd", { actor: due.code }), {
            ...e,
            data: { ...e.data, sacrificed: true },
          });
          break;
        }
        // Ultimate Sacrifice: "Play when the investigation phase ends."
        const sacrificers = survivors(s).filter(
          (p) =>
            !p.flags.game_ultimate &&
            mayParticipate(s, p.code) &&
            p.hand.some((c) => c.code === "60480"),
        );
        if (sacrificers.length && !e.data?.ultimateAsked) {
          front(
            s,
            eff("ultimateOffer", {
              actor: "scenario",
              data: { who: sacrificers.map((p) => p.code) },
            }),
            { ...e, data: { ...e.data, ultimateAsked: true } },
          );
          break;
        }
        front(s, eff("enemyPhase", { actor: "scenario" }));
        break;
      }
      case "lurkerDoom": {
        const en = activeEnemy(s, e.id);
        if (en?.code !== C(99) || en.blanked || en.exhausted || en.doom) break;
        // No immediate agenda check. This ability does not say that it
        // can advance the agenda.
        if (placeDoom(s, en))
          log(s, "The Nameless Lurker gains 1 doom.", "bad");
        break;
      }
      case "campusFire":
      case "fireLocation": {
        const campus = e.kind === "campusFire";
        e.code = campus ? C(155) : C(129);
        log(
          s,
          campus
            ? "In Flames deals 1 direct damage to each player card with health at Miskatonic University."
            : `Fire at ${card(e.target!).name} deals 1 direct damage simultaneously to each non-Elite card with health here, including ${
                survivors(s)
                  .filter((p) => p.location === e.target)
                  .map((p) => card(p.code).name)
                  .join(", ") || "the enemies"
              }.`,
          "bad",
        );
        const allocations: Allocation = {};
        for (const p of survivors(s).filter((p) => p.location === e.target)) {
          allocations[p.code] = { damage: 1, horror: 0 };
          for (const a of p.assets)
            if (
              card(a.code).health &&
              (campus || !card(a.code).traits?.includes("Elite"))
            )
              allocations[a.id] = { damage: 1, horror: 0 };
        }
        for (const en of s.enemies.filter(
          (en) =>
            !campus &&
            en.location === e.target &&
            !protectedByFire(s, en) &&
            !card(en.code).traits?.includes("Elite"),
        ))
          allocations[en.id] = { damage: 1, horror: 0 };
        if (Object.keys(allocations).length)
          front(
            s,
            eff("applyDamage", {
              actor: "scenario",
              source: e.code,
              data: { allocations },
            }),
          );
        break;
      }
      case "fireDamage":
        e.code = C(129);
        log(
          s,
          `Fire at ${card(s.player.location).name} burns ${card(s.player.code).name} and each of their assets with health for 1 damage.`,
          "bad",
        );
        front(
          s,
          eff("applyDamage", {
            source: C(129),
            data: {
              allocations: Object.fromEntries([
                [s.player.code, { damage: 1, horror: 0 }],
                ...s.player.assets
                  .filter((a) => card(a.code).health)
                  .map((a) => [a.id, { damage: 1, horror: 0 }]),
              ]),
            },
          }),
        );
        break;
      case "fireEnemies":
        for (const en of [...s.enemies])
          if (
            s.locations.find((l) => l.code === en.location)?.fire &&
            !card(en.code).traits?.includes("Elite")
          )
            enemyDamage(s, en.id, 1, false);
        break;
      case "enemyPhase":
        if (
          watchBoundary(s, e, drmRules, "investigation", true) ||
          watchBoundary(s, e, drmRules, "enemy")
        )
          break;
        clearPuppets(s);
        for (const key of Object.keys(s.flags))
          if (key.startsWith("swiftPass_")) delete s.flags[key];
        for (const key of Object.keys(s.flags))
          if (key.startsWith("gorger_")) delete s.flags[key];
        focus(s, s.leadInvestigator);
        s.phase = "enemy";
        if (s.museum) museumEnemyPhase(s, scholarRules);
        houseEnemyPhase(s, trainRules);
        for (const en of s.enemies)
          if (en.code === CAMPUS.experiment && !en.blanked)
            en.exhausted = false;
        log(s, "Enemy phase. Hunters close in.");
        front(s, eff("engagement"), eff("enemyAttacks", { actor: "scenario" }));
        ordered(
          s,
          "Choose Hunter order",
          s.enemies
            .filter(
              (en) =>
                !en.exhausted &&
                !en.engaged &&
                card(en.code).text?.includes("Hunter"),
            )
            .map((en) =>
              group(card(en.code).name, [eff("hunt", { id: en.id })], 0),
            ),
          s.leadInvestigator,
        );
        beginPhaseCards(s);
        kingEnemyPhase(s, scholarRules);
        if (s.dim) dimEnemyPhase(s, dimRules);
        if (s.echoes)
          for (const en of s.enemies)
            if (en.code === ECHO.oath && !en.blanked)
              front(s, archive("oath", { id: en.id, actor: "scenario" }));
        front(s, ...infightingOffers(s, cvRules));
        break;
      case "hunt": {
        const en = activeEnemy(s, e.id);
        if (!en || en.blanked || en.exhausted || en.engaged) break;
        if (lureMovement(s, en, e, fieldRules)) break;
        let targets = survivors(s).filter(
          (p) => !onlyPrey(en) || p.code === onlyPrey(en),
        );
        const min = Math.min(
          ...targets.map((p) => distance(s, en.location, p.location, en)),
        );
        targets = targets.filter(
          (p) => distance(s, en.location, p.location, en) === min,
        );
        targets = applyPrey(s, en, targets);
        if (!targets.length || min === 0 || !Number.isFinite(min)) break;
        if (
          en.code === CC.swift &&
          !(atParis(s) && survivors(s).some((p) => p.location === P.gardens))
        ) {
          swiftHunter(s, en, targets, ccRules);
          break;
        }
        const steps = availableConnections(s, en.location, en).filter(
          (c) =>
            !barricaded(s, en, c) &&
            targets.some((p) => distance(s, c, p.location, en) === min - 1),
        );
        if (steps.length && en.code === P.hunter && !s.flags.parisDouble)
          front(s, paris("second", { actor: "scenario", id: en.id }));
        if (steps.length === 1)
          front(s, eff("enemyMove", { id: en.id, target: steps[0] }));
        else if (steps.length > 1)
          choice(
            s,
            "Hunter movement",
            `${card(en.code).name} has equally short routes. Choose its destination.`,
            steps.map((c) =>
              option(c, card(c).name, [
                eff("enemyMove", { id: en.id, target: c }),
              ]),
            ),
          );
        break;
      }
      case "enemyMove": {
        const en = activeEnemy(s, e.id);
        if (en && lureMovement(s, en, e, fieldRules)) break;
        if (en && barricaded(s, en, e.target)) {
          log(s, `Barricade prevents ${card(en.code).name} from moving.`);
          break;
        }
        if (en && en.code !== C(179)) {
          if (en.code === O.gorger && !e.source && s.phase === "enemy")
            s.flags["gorger_" + en.id] = true;
          // Aerial Pursuit can move an enemy away from another investigator.
          if (e.source === CC.swift) {
            const key = "swiftPass_" + en.id;
            s.flags[key] = Number(s.flags[key] ?? -1) + 1;
          }
          if (
            e.source === C(163) ||
            e.source === C(173) ||
            e.source === D.devotee ||
            e.source === K.dianne ||
            e.source === CC.dance
          ) {
            en.engaged = false;
            delete en.engagedWith;
          }
          en.location = e.target!;
          enemyEntered(s, en.location, en.id);
          ordered(
            s,
            "Choose arrival reaction order",
            survivors(s)
              .filter((p) => p.location === en.location)
              .map((p) =>
                group(`Gather Intel · ${card(p.code).name}`, [
                  eff("gatherIntel", { actor: p.code }),
                ]),
              ),
            s.leadInvestigator,
          );
          if (e.source !== CC.dance)
            front(s, eff("engagement", { id: en.id, source: e.source }));
        }
        break;
      }
      case "enemyAttacks":
        front(
          s,
          ...survivors(s).flatMap((p) => [
            eff("playerWindow", {
              actor: "scenario",
              title: `Before ${card(p.code).name} resolves enemy attacks`,
            }),
            eff("investigatorAttacks", {
              actor: p.code,
            }),
          ]),
          ...(s.enemies.some((en) => massive(en))
            ? [eff("exhaustMassive", { actor: "scenario" })]
            : []),
          eff("playerWindow", {
            actor: "scenario",
            title: "After all enemy attacks",
          }),
          ...(s.scenarioId === GATHERING.code && s.agenda === 3
            ? [eff("gatheringMove", { actor: "scenario", code: "01107" })]
            : []),
          ...(atUnseen(s)
            ? [eff("unseen", { source: "endEnemy", actor: "scenario" })]
            : []),
          ...(atCurtain(s)
            ? [curtainEffect("endEnemy", { actor: "scenario" })]
            : []),
          ...(atSentinel(s)
            ? [eff("sentinel", { source: "endEnemy", actor: "scenario" })]
            : []),
          survivorPlay("endSpots", { actor: "scenario" }),
          eff("upkeep", { actor: "scenario" }),
        );
        break;
      case "gatheringMove":
        ordered(
          s,
          "Choose Ghoul movement order",
          s.enemies
            .filter(
              (en) =>
                ghoulEnemy(en.code) &&
                !en.engaged &&
                en.location !== STUDY &&
                en.location !== PARLOR,
            )
            .map((en) =>
              group(
                `${card(en.code).name} · ${card(en.location).name}`,
                [
                  eff("gathering", {
                    source: "moveGhoul",
                    actor: "scenario",
                    id: en.id,
                    code: "01107",
                  }),
                ],
                0,
              ),
            ),
          s.leadInvestigator,
        );
        break;
      case "exhaustMassive":
        for (const en of s.enemies)
          if (massive(en) && s.flags[`massiveAttack_${en.id}`]) {
            en.exhausted = true;
            delete s.flags[`massiveAttack_${en.id}`];
          }
        break;
      case "investigatorAttacks":
        front(
          s,
          eff("orderAttacks", {
            source: "enemy",
            data: {
              ids: engaged(s)
                .filter((en) => !en.exhausted)
                .map((en) => en.id),
            },
          }),
        );
        break;
      case "orderAttacks": {
        const ids = (e.data!.ids as string[]).filter((id) => {
          const en = activeEnemy(s, id);
          return (
            en &&
            !en.exhausted &&
            engagedWith(en, s.player) &&
            !lamProtects(s.player, en) &&
            !(
              s.phase === "enemy" &&
              s.player.flags.infighting &&
              !hasTrait(en.code, "Elite")
            ) &&
            !(
              e.source === "opportunity" &&
              (en.code === C(179) || (en.code === ALTAR.silas && !en.blanked))
            ) &&
            !(e.source === "opportunity" && en.code === S.yog && !en.blanked) &&
            !oathAttackBlocked(s, en, e.source) &&
            !s.player.flags[`elokossEvaded_${en.id}`]
          );
        });
        const next = (id: string) => [
          eff("attack", { id, source: e.source }),
          eff("orderAttacks", {
            source: e.source,
            data: { ids: ids.filter((x) => x !== id) },
          }),
        ];
        if (ids.length === 1) front(s, ...next(ids[0]));
        else if (ids.length > 1)
          choice(
            s,
            "Choose attack order",
            "Choose the next enemy to attack this investigator. Its attack and reactions finish before the next attack.",
            ids.map((id) =>
              option(id, card(activeEnemy(s, id)!.code).name, next(id)),
            ),
          );
        break;
      }
      case "upkeep":
        if (atParis(s) && !e.data?.organistEnd) {
          const en = organist(s);
          if (en?.code === P.aloof && !en.blanked) {
            front(s, paris("flee", { id: en.id, actor: "scenario" }), {
              ...e,
              data: { ...e.data, organistEnd: true },
            });
            break;
          }
        }
        if (
          watchBoundary(s, e, drmRules, "enemy", true) ||
          watchBoundary(s, e, drmRules, "upkeep")
        )
          break;
        s.phase = "upkeep";
        log(s, "Upkeep phase begins. A player window precedes readying cards.");
        front(
          s,
          eff("playerWindow", {
            actor: "scenario",
            title: "Before readying cards",
          }),
          eff("readyCards", { actor: "scenario" }),
        );
        beginPhaseCards(s);
        break;
      case "readyCards":
        for (const p of survivors(s))
          if (canReady(p)) p.assets.forEach((a) => (a.exhausted = false));
        for (const l of s.locations)
          l.attached?.forEach((a) => (a.exhausted = false));
        log(
          s,
          "Upkeep: each investigator readies cards, draws a card, and gains a resource.",
        );
        front(
          s,
          eff("engagement"),
          ...survivors(s).map((p) => eff("draw", { actor: p.code })),
          ...survivors(s).map((p) =>
            eff("gain", {
              // Marcus Sengstacke: "You gain 1 additional resource during the
              // upkeep phase."
              amount:
                1 +
                Number(printedInvestigator(s, p) === DW.jenny) +
                p.assets.filter(
                  (a) =>
                    ["60362", "60375"].includes(a.code) &&
                    !allyBlanked(p, a.code),
                ).length,
              actor: p.code,
            }),
          ),
          ...survivors(s).map((p) => eff("handLimit", { actor: p.code })),
          ...survivors(s).flatMap((p) =>
            p.assets
              .filter((a) => a.code === "02027" && !allyBlanked(p, a.code))
              .map((a) =>
                eff("legacyCard", { source: "hired", actor: p.code, id: a.id }),
              ),
          ),
          eff("roundEnd", { actor: "scenario" }),
        );
        for (const en of s.enemies) {
          if (en.skipReady) en.skipReady = false;
          else readyEnemy(s, en);
        }
        break;
      case "handLimit": {
        const limit =
          -5 * Number(s.player.threats.includes(CI.sign)) +
          (s.scenarioId === CAMPUS.scenario &&
          s.agenda === 2 &&
          s.phase === "upkeep"
            ? 5
            : 8) +
          s.player.assets.reduce(
            (n, a) =>
              n +
              (allyBlanked(s.player, a.code)
                ? 0
                : HAND_SIZE_BONUS[a.code] || 0),
            0,
          );
        if (hiddenHandSize(s.player) > limit && discardable(s).length)
          front(
            s,
            eff("discardChoice", {
              title: `Hand limit · keep ${limit} cards`,
              amount: hiddenHandSize(s.player) - limit,
            }),
          );
        break;
      }
      case "roundEnd": {
        if (watchBoundary(s, e, drmRules, "upkeep", true)) break;
        endCarcosaRound(s);
        s.phase = "roundEnd";
        if (s.king) kingRoundEnd(s);
        beginPhaseCards(s);
        if (!e.data?.endForcedResolved) {
          const ritualSite = s.locations.find(
            (l) => l.active && l.revealed && l.code === DEV.site,
          );
          if (ritualSite)
            ritualSite.clues = Math.max(ritualSite.clues, 2 * partySize(s));
          const forced = s.enemies
            .filter((en) => en.code === C(189))
            .map((en) =>
              group(
                `Dark Magician · ${card(en.location).name}`,
                [
                  eff("magicianDoom", {
                    actor: "scenario",
                    id: en.id,
                    code: en.code,
                  }),
                ],
                0,
              ),
            );
          forced.push(...sordidEnd(s, survivors(s)));
          for (const l of s.locations)
            for (const a of l.attached || [])
              if (a.code === F.lure)
                forced.push(
                  group(
                    "Lure · discard",
                    [eff("discardAttachment", { actor: a.owner, id: a.id })],
                    0,
                  ),
                );
          for (const p of survivors(s))
            for (const a of p.assets)
              if (a.temporaryAlly)
                forced.push(
                  group(
                    "A Chance Encounter · discard " + card(a.code).name,
                    [eff("discardAsset", { actor: p.code, id: a.id })],
                    0,
                  ),
                );
          if (atSpace(s))
            for (const l of s.locations)
              if (l.active && dimensionPrinting(l.code) === S.tear)
                forced.push(
                  group(
                    "Tear Through Space " +
                      (l.code.split(".")[1] || "1") +
                      " · add doom or discard",
                    [
                      spaceEffect("keep", {
                        target: l.code,
                        actor: s.leadInvestigator,
                      }),
                    ],
                    0,
                  ),
                );
          if (atUnseen(s)) forced.push(...rainEnd(s));
          if (atCurtain(s) && s.act === 3)
            forced.push(
              group(
                "Curtain Call · spread horror",
                [curtainEffect("spread", { actor: "scenario" })],
                0,
              ),
            );
          if (s.catacombs) {
            for (const l of s.locations)
              if (l.pit)
                forced.push(
                  group(
                    "The Pit Below · " + card(l.code).name,
                    [pallidEffect("pit", { actor: "scenario", code: l.code })],
                    0,
                  ),
                );
            if (s.catacombs.route === "gate")
              forced.push(
                group(
                  "The Way Out · collapse",
                  [pallidEffect("collapse", { actor: "scenario" })],
                  0,
                ),
              );
          }
          if (s.scenarioId === GATHERING.code && s.agenda === 3)
            forced.push(
              group(
                "They’re Getting Out! · add doom for Ghouls",
                [
                  eff("gathering", {
                    actor: "scenario",
                    source: "ghoulDoom",
                    code: "01107",
                  }),
                ],
                0,
              ),
            );
          if (s.scenarioId === C(168) && s.act === 2 && s.agenda < 3)
            forced.push(
              group(
                "Stop the Rite · move Cultists",
                [eff("gatherCultists", { actor: "scenario" })],
                0,
              ),
            );
          for (const en of s.enemies)
            if (en.code === Z.darkYoung && en.damage > 0)
              forced.push(
                group(
                  "Relentless Dark Young · heal",
                  [sharedEffect(en.code, { actor: "scenario", id: en.id })],
                  0,
                ),
              );
          for (const p of survivors(s))
            for (const code of p.threats.filter((c) => c === Z.voices))
              forced.push(
                group(
                  `Dissonant Voices · ${card(p.code).name}`,
                  [sharedEffect(code, { actor: p.code })],
                  0,
                ),
              );
          if (forced.length) {
            front(s, { ...e, data: { ...e.data, endForcedResolved: true } });
            ordered(
              s,
              "Choose round-end effect order",
              forced,
              s.leadInvestigator,
            );
            break;
          }
        }
        for (const l of s.locations) {
          if (!l.flashFloods) continue;
          s.encounterDiscard.push(...Array(l.flashFloods).fill(C(159)));
          delete l.flashFloods;
          log(s, `Flash Flood ends at ${card(l.code).name}.`);
        }
        // Hidden Shelter: "When the round ends, each investigator at this
        // location may choose one of the following." The choices resolve
        // first; the round end then continues.
        const sheltered = e.data?.sheltered
          ? []
          : s.locations
              .filter((l) => l.attached?.some((a) => a.code === "60565"))
              .flatMap((l) =>
                survivors(s)
                  .filter((p) => p.location === l.code)
                  .map((p) =>
                    eff("shelterChoice", { actor: p.code, target: l.code }),
                  ),
              );
        if (sheltered.length) {
          front(s, ...sheltered, {
            ...e,
            data: { ...e.data, sheltered: true },
          });
          break;
        }
        // Mirror Form: "When the round ends, shuffle that asset into your deck
        // if it is still in play."
        for (const p of survivors(s))
          for (const a of p.assets.filter((x) => x.mirrored)) {
            p.assets = p.assets.filter((x) => x.id !== a.id);
            p.deck.push({ id: a.id, code: a.code });
            shuffle(s, p.deck);
            log(
              s,
              `Mirror Form: ${card(a.code).name} is shuffled into ${card(p.code).name}’s deck.`,
            );
          }
        // Restrained: "Forced - When the round ends, if attached enemy is not
        // a Humanoid: Discard Restrained."
        for (const p of survivors(s))
          for (const a of [...p.assets]) {
            const held = a.code === "60165" && activeEnemy(s, a.attachedTo);
            if (held && !hasTrait(held.code, "Humanoid")) {
              p.assets = p.assets.filter((x) => x.id !== a.id);
              p.discard.push({ id: a.id, code: a.code });
              log(
                s,
                `The round ends: ${card(held.code).name} is not a Humanoid and breaks free. Restrained is discarded.`,
              );
            }
          }
        focus(s, s.leadInvestigator);
        if (atParis(s) && s.act === 1 && totalDoom(s) >= 3) {
          front(
            s,
            paris("timeout", { actor: "scenario" }),
            eff("newRound", { actor: "scenario" }),
          );
          break;
        }
        const rule = scenarioFor(s).actClueCost[s.act];
        const at = rule?.at;
        const cost = rule?.fixed ?? (rule?.perInvestigator || 0) * partySize(s);
        if (rule && groupClues(s, at) >= cost)
          choice(
            s,
            "Advance the act?",
            `Spend ${cost} clues as a group${at ? " at " + card(at).name : ""} to continue the story.`,
            [
              option("advance", "Spend clues & advance", [
                eff("payGroup", { amount: cost, source: at }),
                eff("advanceAct"),
                eff("newRound", { actor: "scenario" }),
              ]),
              option("wait", "Wait until next round", [
                eff("newRound", { actor: "scenario" }),
              ]),
            ],
          );
        else front(s, eff("newRound", { actor: "scenario" }));
        break;
      }
      case "payGroup":
        spendGroupClues(s, e.amount!, e.source);
        break;
      case "contributeClue": {
        const p = party(s).find((p) => p.code === e.target)!;
        if (p.clues > 0 && !masksHunterLocked(s, p)) {
          p.clues--;
          front(
            s,
            eff("payGroup", { amount: e.amount! - 1, source: e.source }),
          );
        }
        break;
      }
      case "advanceAct":
        advanceAct(s);
        break;
      case "newRound":
        s.round++;
        s.flags = Object.fromEntries(
          Object.entries(s.flags).filter(([k]) => k.startsWith("game_")),
        );
        for (const p of survivors(s)) {
          for (const a of p.assets)
            if (usesKind(a.code) === "resources")
              a.uses = Math.max(a.uses, printedUses(a.code));
          p.flags = Object.fromEntries(
            Object.entries(p.flags).filter(([k]) => k.startsWith("game_")),
          );
          p.actions = 3;
          p.actionsTaken = 0;
          p.turnEnded = false;
          p.turnStarted = false;
        }
        // Pay Your Dues: aloof "until the end of the round". An enemy that
        // stops being aloof beside an investigator engages at once.
        const wasAloof = s.enemies.some(
          (en) => en.aloof && !printedAloof(en.code) && !houseAloof(s, en.code),
        );
        for (const en of s.enemies)
          if (!printedAloof(en.code) && !houseAloof(s, en.code))
            delete en.aloof;
        if (wasAloof) front(s, eff("engagement"));
        s.locations.forEach((l) => (l.reduction = 0));
        front(s, eff("startMythos", { actor: "scenario" }));
        break;
      case "startMythos":
        if (watchBoundary(s, e, drmRules, "mythos")) break;
        s.phase = "mythos";
        focus(s, s.leadInvestigator);
        log(s, `Round ${s.round}. The mythos stirs.`, "story");
        front(
          s,
          s.echoes
            ? eff("archiveThreshold", { actor: "scenario" })
            : eff("doom", { amount: 1, actor: s.leadInvestigator }),
          ...survivors(s).map((p) => eff("encounter", { actor: p.code })),
          eff("playerWindow", {
            actor: "scenario",
            title: "After mythos encounters",
          }),
          eff("investigation", { actor: "scenario" }),
        );
        beginPhaseCards(s);
        break;
      case "investigation":
        if (s.phase === "mythos" && !e.data?.wizardsResolved) {
          const wizards = s.enemies.filter(
            (en) => !en.blanked && en.code === Z.wizard,
          );
          if (wizards.length) {
            front(s, { ...e, data: { ...e.data, wizardsResolved: true } });
            ordered(
              s,
              "Choose Wizard order",
              wizards.map((en) =>
                group(
                  `Wizard of the Order · ${card(en.location).name}`,
                  [sharedEffect(en.code, { actor: "scenario", id: en.id })],
                  0,
                ),
              ),
              s.leadInvestigator,
            );
            break;
          }
        }
        if (s.phase === "mythos" && !e.data?.watchPrevious)
          for (const p of survivors(s))
            for (const a of p.assets.filter(
              (a) => a.code === "02310" && !allyBlanked(p, a.code),
            ))
              discardAsset(s, a.id);
        if (
          watchBoundary(s, e, drmRules, "mythos", true) ||
          watchBoundary(s, e, drmRules, "investigation")
        )
          break;
        if (s.echoes && s.phase === "mythos") echoMythos(s, guestRules);
        s.phase = "investigation";
        focus(s, s.leadInvestigator);
        s.turnInvestigator = s.player.code;
        log(
          s,
          "Investigation phase. Choose which investigator takes the first turn.",
          "story",
        );
        front(
          s,
          eff("playerWindow", {
            actor: "scenario",
            title: "Before choosing the first investigator",
          }),
        );
        beginPhaseCards(s);
        break;
      case "perform":
        perform(s, e);
        break;
      case "equip":
        equip(s, e.id!, e.amount || 0);
        break;
      case "checkSlots":
        makeRoom(s, e.code!, e, false);
        break;
      case "search": {
        const top = s.player.deck.slice(0, 9);
        const dead = top.find((c) => c.code === C(6));
        if (dead) {
          s.player.deck = s.player.deck.filter((c) => c.id !== dead.id);
          s.player.hand.push(dead);
          shuffle(s, s.player.deck);
          log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
          break;
        }
        const found = top.filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            /Tool|Weapon/.test(card(c.code).traits || ""),
        );
        if (found.length)
          choice(
            s,
            "Right Tool for the Job",
            "Choose a Tool or Weapon from the top 9 cards. Your deck will be shuffled.",
            found.map((c) =>
              option(c.id, card(c.code).name, [
                eff("takeSearch", { id: c.id }),
              ]),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(s, "No eligible Tool or Weapon in the top 9 cards.");
        }
        break;
      }
      case "takeSearch": {
        const c = s.player.deck.find((c) => c.id === e.id);
        if (c) {
          s.player.deck = s.player.deck.filter((c) => c.id !== e.id);
          s.player.hand.push(c);
          // A weakness entering your hand resolves Revelation, even when
          // Research Librarian added the card without a draw.
          if (card(c.code).subtype_code)
            front(s, eff("drawnCard", { id: c.id, code: c.code }));
        }
        shuffle(s, s.player.deck);
        break;
      }
      case "intuitionHeal": {
        const damage = s.player.damage > 0 && canHealDamage(s.player);
        if (damage || s.player.horror)
          choice(
            s,
            "Detective's Intuition",
            "Gain 2 resources and choose a kind of healing.",
            [
              ...(damage
                ? [
                    option("damage", "Heal 1 damage", [
                      eff("heal", { damage: 1 }),
                    ]),
                  ]
                : []),
              ...(s.player.horror
                ? [
                    option("horror", "Heal 1 horror", [
                      eff("heal", { horror: 1 }),
                    ]),
                  ]
                : []),
            ],
          );
        break;
      }
      case "victory":
        if (party(s).length > 1)
          choice(
            s,
            "Choose Armitage’s bearer",
            "Choose any investigator to add Dr. Henry Armitage to their campaign deck. This can differ from who controlled him during the scenario.",
            party(s).map((p) =>
              option(p.code, card(p.code).name, [
                eff("armitageBearer", { target: p.code }),
                eff("victoryChoice"),
              ]),
            ),
          );
        else
          front(
            s,
            eff("armitageBearer", { target: s.player.code }),
            eff("victoryChoice"),
          );
        break;
      case "armitageBearer":
        s.campaign.armitageBearer = e.target;
        log(
          s,
          `${card(e.target!).name} will be the bearer of Dr. Henry Armitage.`,
          "story",
        );
        break;
      case "victoryChoice":
        choice(
          s,
          "The masked pursuer falls",
          "Dr. Armitage needs your help. Will you stay to fight the flames, or leave with him?",
          [
            option(
              "save",
              "Stay and save the university",
              [eff("finish", { source: "saved" })],
              "+1 additional XP · 1 physical trauma",
            ),
            option(
              "leave",
              "Leave with Dr. Armitage",
              [eff("finish", { source: "pursuer" })],
              "The university burns · 1 mental trauma",
            ),
          ],
        );
        break;
      // ——— André Patel's deck ———
      case "andre":
        if (printedInvestigator(s) === "60351" && !s.player.flags.andre)
          choice(
            s,
            "André Patel",
            "You succeeded by 2 or more during your turn. You may take an additional action this turn (once per round).",
            [
              option("action", "Take an additional action", [
                eff("flag", { source: "andre" }),
                eff("extraAction"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "extraAction":
        s.player.actions++;
        log(
          s,
          `${card(s.player.code).name} may take an additional action.`,
          "good",
        );
        break;
      case "ringOffer": {
        const ring = asset(s, e.id);
        if (ring && !ring.exhausted && ring.uses > 0)
          choice(
            s,
            "Extravagant Ring",
            "You would succeed. Spend 1 renown and exhaust Extravagant Ring to get +2 skill value for this test.",
            [
              option("boost", "Spend 1 renown · +2 skill value", [
                eff("ringBoost", { id: ring.id }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "marie": {
        // Marie Lambeau: "Draw 2 cards and discard 1 of them."
        e.code = "60451";
        if (
          printedInvestigator(s) !== "60451" ||
          s.player.flags[`marie_${s.phase}`]
        )
          break;
        choice(
          s,
          "Marie Lambeau",
          "Damage was placed on Marie Lambeau. Draw 2 cards and discard 1 of them? (Limit once per phase.)",
          [
            option("draw", "Draw 2 cards, discard 1", [eff("marieDraw")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "marieDraw": {
        e.code = "60451";
        if (s.player.flags[`marie_${s.phase}`]) break;
        s.player.flags[`marie_${s.phase}`] = true;
        front(
          s,
          eff("drawOne", { amount: 2 }),
          eff("marieDiscard", {
            data: { before: s.player.hand.map((c) => c.id) },
          }),
        );
        break;
      }
      case "marieDiscard": {
        e.code = "60451";
        const before = (e.data?.before as string[]) || [];
        const drawn = s.player.hand.filter(
          (c) => !before.includes(c.id) && !card(c.code).subtype_code,
        );
        if (drawn.length === 1) removeHand(s, drawn[0].id);
        else if (drawn.length > 1)
          choice(
            s,
            "Marie Lambeau",
            "Discard 1 of the 2 cards you drew.",
            drawn.map((c) =>
              option(c.id, `Discard ${card(c.code).name}`, [
                eff("discard", { id: c.id }),
              ]),
            ),
          );
        break;
      }
      case "dollOffer": {
        const doll = asset(s, e.id);
        const t = s.queue.find((q) => q.kind === "resumeTest")?.data?.test as
          Test | undefined;
        if (doll && !doll.exhausted && t)
          choice(
            s,
            "Sacrificial Doll",
            `Revealed ${t.tokens.map((x) => x.replaceAll("_", " ")).join(", ")}: the test would ${t.success ? "succeed" : "fail"}. Take 1 damage and exhaust Sacrificial Doll to cancel that token and reveal tokens until a symbol token is revealed?`,
            [
              option("use", "Take 1 damage · cancel and reveal again", [
                eff("dollUse", { id: doll.id }),
              ]),
              option("skip", "Keep this token", []),
            ],
          );
        break;
      }
      case "dollUse": {
        // "Cancel that token and reveal tokens from the chaos bag until a
        // symbol token is revealed. Resolve that token and ignore the rest."
        e.code = "60458";
        const doll = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!doll || !suspended) break;
        const t = suspended.data!.test as Test;
        doll.exhausted = true;
        const pool = [...s.bag];
        for (const token of t.tokens) {
          const i = pool.indexOf(token);
          if (i >= 0) pool.splice(i, 1);
        }
        const canceled = t.tokens;
        const ignored: string[] = [];
        let symbol: string | undefined;
        while (pool.length && !symbol) {
          const [token] = pool.splice(Math.floor(random(s) * pool.length), 1);
          if (CHAOS_SYMBOLS.has(token)) symbol = token;
          else ignored.push(token);
        }
        t.tokens = [];
        t.dolled = true;
        const redraw =
          symbol && eucatastropheRedraw(s, survivorRules, pool, [symbol]);
        if (redraw) {
          t.modifier = 0;
          log(
            s,
            `Sacrificial Doll cancels ${canceled.join(", ").replaceAll("_", " ")} and reveals ${symbol!.replaceAll("_", " ")}.`,
          );
          front(s, eff("damage", { damage: 1, source: "60458" }), redraw);
          break;
        }
        t.modifier = symbol ? drawChain(s, t, pool, symbol) : 0;
        log(
          s,
          `Sacrificial Doll cancels ${canceled.join(", ").replaceAll("_", " ")}${ignored.length ? `; ignored ${ignored.join(", ")}` : ""}; ${symbol ? `resolves ${t.tokens.join(", ").replaceAll("_", " ")}` : "no symbol token remains"}.`,
        );
        front(s, eff("damage", { damage: 1, source: "60458" }));
        break;
      }
      case "meldTablet": {
        // Shadowmeld: "remove 1 charge from Shadowmeld (if you cannot, lose 1
        // action and discard this card)."
        e.code = asset(s, e.id)?.code || "60461";
        const a = asset(s, e.id);
        if (!a) break;
        if (a.uses > 0) {
          a.uses--;
          log(s, "Shadowmeld loses 1 charge.", "bad");
        } else {
          s.player.actions = Math.max(0, s.player.actions - 1);
          log(
            s,
            "Shadowmeld has no charge: lose 1 action and discard it.",
            "bad",
          );
          discardAsset(s, a.id);
        }
        break;
      }
      case "meldMove": {
        // "If you succeed, you may spend 1 charge to move to a connecting
        // location."
        const a = asset(s, e.id);
        // Shadowmeld (5): "move to a location up to 2 connections away."
        const reach =
          a?.code === "60482"
            ? s.locations
                .filter(
                  (l) =>
                    l.active &&
                    l.code !== s.player.location &&
                    !movementBlocked(s, l.code) &&
                    distance(s, s.player.location, l.code) <= 2,
                )
                .map((l) => l.code)
            : moveDestinations(s);
        if (a && a.uses > 0 && reach.length)
          choice(
            s,
            "Shadowmeld",
            a.code === "60482"
              ? "Spend 1 charge to move to a location up to 2 connections away?"
              : "Spend 1 charge to move to a connecting location?",
            [
              ...reach.map((c) =>
                option(c, `Spend 1 charge · move to ${card(c).name}`, [
                  eff("supply", { id: a.id }),
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Keep the charge", []),
            ],
          );
        break;
      }
      case "grandmereTarget": {
        // Grand-Mère's Charm: "Replenish 1 charge on an asset at your location."
        e.code = "60452";
        const charged = chargedAssets(s);
        const fill = (id: string) => [eff("replenishCharge", { id })];
        if (charged.length === 1) front(s, ...fill(charged[0].id));
        else if (charged.length > 1)
          choice(
            s,
            "Grand-Mère’s Charm",
            "Replenish 1 charge on an asset at your location.",
            charged.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} of ${printedUses(a.code)}`,
                fill(a.id),
              ),
            ),
          );
        break;
      }
      case "replenishCharge": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((x) => x.id === e.id);
        if (a && a.uses < printedUses(a.code)) {
          a.uses++;
          log(s, `${card(a.code).name} gains 1 charge.`, "good");
        }
        break;
      }
      case "torrentSpend": {
        // Torrent of Power: "spend up to 3 charges from among assets you
        // control."
        e.code = "60469";
        const n = e.amount || 0;
        const charged = s.player.assets.filter(
          (a) => usesKind(a.code) === "charges" && a.uses > 0,
        );
        if (n <= 0 || !charged.length) break;
        const pay = (id: string) => [
          eff("supply", { id }),
          ...(n > 1 ? [eff("torrentSpend", { amount: n - 1 })] : []),
        ];
        if (charged.length === 1) front(s, ...pay(charged[0].id));
        else
          choice(
            s,
            "Torrent of Power",
            `Spend a charge (${n} left to spend).`,
            charged.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} charges`,
                pay(a.id),
              ),
            ),
          );
        break;
      }
      case "mirrorPut": {
        // Mirror Form: "put it into play under your control. When the round
        // ends, shuffle that asset into your deck if it is still in play."
        e.code = "60465";
        const c = handCard(s, e.id);
        if (!c) break;
        s.player.flags[`mirror_${c.id}`] = true;
        equip(s, c.id);
        break;
      }
      case "favorChoose": {
        e.code = "60463";
        const fits = favorAssets(s);
        if (!fits.length) {
          log(
            s,
            "Favor of Baalshandor: no Spell or Ritual asset can be played.",
          );
          break;
        }
        choice(
          s,
          "Favor of Baalshandor",
          "Play a Spell or Ritual asset from your hand, reducing its cost by 3.",
          fits.map((c) =>
            option(
              c.id,
              `${card(c.code).name} · ${Math.max(0, (card(c.code).cost || 0) - 3)} resources`,
              [eff("favorPlay", { id: c.id })],
            ),
          ),
        );
        break;
      }
      case "favorPlay": {
        e.code = "60463";
        const c = handCard(s, e.id);
        if (!c) break;
        const cost = Math.max(0, (card(c.code).cost || 0) - 3);
        if (s.player.resources < cost) break;
        spend(s, cost);
        equip(s, c.id);
        break;
      }
      case "infuse": {
        // Infuse Life: "Heal 3 damage from among investigators and/or Ally
        // assets at your location."
        e.code = "60464";
        const targets = damageTargets(s);
        const left = e.amount || 0;
        if (!targets.length || left <= 0) break;
        const heal = (id: string) => [
          eff("healDamage", { target: id, amount: 1 }),
          eff("infuse", { amount: left - 1 }),
        ];
        if (targets.length === 1) front(s, ...heal(targets[0].id));
        else
          choice(
            s,
            "Infuse Life",
            `Heal 1 damage (${left} left).`,
            targets.map((x) =>
              option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
            ),
          );
        break;
      }
      case "lifeHeal": {
        // Consume Life: "If this attack defeats an enemy, heal 1 damage from
        // an investigator or Ally asset at your location."
        e.code = "60462";
        if (activeEnemy(s, e.id)) break;
        const targets = damageTargets(s);
        const heal = (id: string) => [
          eff("healDamage", { target: id, amount: 1 }),
        ];
        if (targets.length === 1) front(s, ...heal(targets[0].id));
        else if (targets.length > 1)
          choice(
            s,
            "Consume Life",
            "Heal 1 damage from an investigator or Ally asset at your location.",
            targets.map((x) =>
              option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
            ),
          );
        break;
      }
      case "spiritualCharm": {
        // Spiritual Charm: "Move that enemy to your location, engage it, and
        // gain resources equal to its combined damage/horror values."
        e.code = "60466";
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const gain =
          (card(en.code).enemy_damage || 0) + (card(en.code).enemy_horror || 0);
        front(
          s,
          eff("perform", { title: "engage", target: en.id }),
          eff("gain", { amount: gain }),
        );
        break;
      }
      case "trapOffer": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || found.a.exhausted || !en) break;
        const { a, l } = found;
        const skills: Skill[] =
          a.code === "60566" ? ["combat", "agility"] : ["intellect", "agility"];
        const what =
          a.code === "60562"
            ? `evade ${card(en.code).name}`
            : a.code === "60566"
              ? `fight ${card(en.code).name}`
              : `investigate ${card(l.code).name}${investigationTax(l.code) ? " (spend 1 action)" : ""}`;
        choice(
          s,
          card(a.code).name,
          `${card(en.code).name} entered ${card(l.code).name}. Exhaust ${card(a.code).name} to ${what} with +1 skill value?`,
          [
            ...skills.map((skill) =>
              option(skill, `Test ${skill} (${stats(s, skill)})`, [
                eff("trapUse", { id: a.id, target: en.id, skill }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "trapUse": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || !en) break;
        const { a, l } = found;
        e.code = a.code;
        if (a.code === "60563") spendActions(s, investigationTax(l.code));
        a.exhausted = true;
        if (a.code === "60562")
          testStart(
            s,
            "evade",
            e.skill!,
            enemyEvade(s, en),
            `Decoy Trap · evade ${card(en.code).name}`,
            en.id,
            a.id,
            1,
          );
        else if (a.code === "60566")
          testStart(
            s,
            "fight",
            e.skill!,
            enemyFight(s, en),
            `Lie in Wait · fight ${card(en.code).name}`,
            en.id,
            a.id,
            1,
          );
        else
          testStart(
            s,
            "investigate",
            e.skill!,
            effectiveShroud(l),
            `Glassing · investigate ${card(l.code).name}`,
            l.code,
            a.id,
            1,
          );
        break;
      }
      case "decoyMove": {
        // Decoy Trap: "If this test succeeds, you may discard Decoy Trap to
        // move to this location."
        const found = attachmentAt(s, e.id);
        if (
          !found ||
          found.l.code === s.player.location ||
          movementBlocked(s, found.l.code)
        )
          break;
        choice(s, "Decoy Trap", "Discard Decoy Trap to move to its location?", [
          option("move", `Discard · move to ${card(found.l.code).name}`, [
            eff("discardAttachment", { id: found.a.id }),
            eff("move", { target: found.l.code }),
          ]),
          option("stay", "Keep Decoy Trap", []),
        ]);
        break;
      }
      case "waitDamage": {
        // Lie in Wait: "If you succeed, you may discard Lie in Wait for this
        // attack to deal +1 damage."
        const amount = e.amount || 1;
        const hit = (n: number) =>
          eff("fightResult", { id: e.target, source: e.id, amount: n });
        if (!attachmentAt(s, e.id)) front(s, hit(amount));
        else
          choice(s, "Lie in Wait", "Discard Lie in Wait to deal +1 damage?", [
            option("discard", `Discard · deal ${amount + 1} damage`, [
              eff("discardAttachment", { id: e.id }),
              hit(amount + 1),
            ]),
            option("keep", `Keep it · deal ${amount} damage`, [hit(amount)]),
          ]);
        break;
      }
      case "glassClue": {
        // Glassing: "If you succeed, you may discard Glassing to discover 1
        // additional clue at this location."
        const find = (n: number) =>
          eff("discover", {
            amount: n,
            target: e.target,
            data: { byInvestigation: true },
          });
        if (!attachmentAt(s, e.id)) front(s, find(e.amount || 1));
        else
          choice(
            s,
            "Glassing",
            "Discard Glassing to discover 1 additional clue?",
            [
              option("discard", "Discard · discover 1 more clue", [
                eff("discardAttachment", { id: e.id }),
                find((e.amount || 1) + 1),
              ]),
              option("keep", "Keep Glassing", [find(e.amount || 1)]),
            ],
          );
        break;
      }
      case "discardAttachment":
        discardAttachment(s, e.id);
        break;
      case "shelterChoice": {
        // Hidden Shelter: "each investigator at this location may choose one
        // of the following: Draw 1 card, gain 1 resource, heal 1 damage, or
        // heal 1 horror."
        e.code = "60565";
        if (
          s.player.location !== e.target ||
          !s.locations
            .find((l) => l.code === e.target)
            ?.attached?.some((a) => a.code === "60565")
        )
          break;
        choice(
          s,
          "Hidden Shelter",
          `${card(s.player.code).name} may choose one.`,
          [
            option("draw", "Draw 1 card", [eff("draw")]),
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
            ...(s.player.damage > 0 && canHealDamage(s.player)
              ? [
                  option("damage", "Heal 1 damage", [
                    eff("heal", { damage: 1 }),
                  ]),
                ]
              : []),
            ...(s.player.horror > 0
              ? [
                  option("horror", "Heal 1 horror", [
                    eff("heal", { horror: 1 }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "elusive": {
        // Elusive: "it moves to a connecting location with no investigators
        // and exhausts."
        const en = activeEnemy(s, e.id);
        if (!en || en.exhausted) break;
        const away = availableConnections(s, en.location).filter(
          (c) => !survivors(s).some((p) => p.location === c),
        );
        const go = (to: string) => [
          eff("elusiveMove", { id: en.id, target: to, actor: "scenario" }),
        ];
        en.exhausted = true;
        if (away.length === 1) front(s, ...go(away[0]));
        else if (away.length > 1)
          choice(
            s,
            `${card(en.code).name} is elusive`,
            "Choose the connecting location with no investigators it moves to.",
            away.map((c) => option(c, card(c).name, go(c))),
          );
        else
          log(
            s,
            `${card(en.code).name} is elusive but has nowhere to go; it exhausts.`,
          );
        break;
      }
      case "elusiveMove": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        en.engaged = false;
        delete en.engagedWith;
        en.exhausted = true;
        if (barricaded(s, en, e.target)) break;
        en.location = e.target!;
        log(
          s,
          `${card(en.code).name} slips away to ${card(en.location).name} and exhausts.`,
        );
        enemyEntered(s, en.location, en.id);
        break;
      }
      case "acolyteAttack":
        if (placeDoom(s, s))
          log(s, "Silver Twilight Acolyte places 1 doom on the agenda.", "bad");
        break;
      case "knifeFight": {
        const en = activeEnemy(s, e.target),
          knife = asset(s, e.id);
        if (!en || knife?.code !== "01086") break;
        if (e.source === "throw") {
          discardAsset(s, knife.id);
          const t = testStart(
            s,
            "fight",
            "combat",
            enemyFight(s, en),
            `Throw Knife at ${card(en.code).name}`,
            en.id,
            knife.code,
            2,
          );
          t.extraDamage = 1;
        } else startFight(s, en, knife);
        break;
      }
      case "heraldHeal": {
        const herald = activeEnemy(s, e.id);
        if (!herald) break;
        for (const en of s.enemies)
          if (en.location === herald.location && en.damage > 0) {
            en.damage--;
            log(
              s,
              `Herald of Flame heals 1 damage from ${card(en.code).name}.`,
              "bad",
            );
          }
        break;
      }
      case "drinkerHeal": {
        const en = activeEnemy(s, e.id);
        if (en && en.damage > 0) {
          en.damage--;
          log(s, "Blood Drinker heals 1 damage.", "bad");
        }
        break;
      }
      case "hound": {
        const dog = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!dog || dog.exhausted || !en || en.location === s.player.location)
          break;
        const step = shortestSteps(s, en.location)[0];
        if (!step) break;
        choice(
          s,
          "Hunting Dog",
          `${card(en.code).name} entered play at ${card(en.location).name}. Exhaust Hunting Dog to move once toward it?`,
          [
            option("move", `Exhaust · move to ${card(step).name}`, [
              eff("exhaust", { id: dog.id }),
              eff("move", { target: step }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "retest": {
        // Daniel Jameson: "After you fail an attack or evasion, exhaust Daniel
        // Jameson: Attempt that skill test again, with +1 skill value."
        // Old Compass: "If you fail, you may exhaust Old Compass to attempt
        // this skill test again."
        const a = asset(s, e.id);
        const t = e.data?.test as Test | undefined;
        if (!a || a.exhausted || !t || !retestLegal(s, t)) break;
        const extra = a.code === "60555" ? 1 : 0;
        choice(
          s,
          card(a.code).name,
          `You failed. Exhaust ${card(a.code).name} to attempt that skill test again${extra ? " with +1 skill value" : ""}?`,
          [
            option("again", "Exhaust · test again", [
              eff("exhaust", { id: a.id }),
              eff("retestStart", {
                amount: extra,
                data: { test: t, betterCompass: a.code === C(83) },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "retestStart": {
        const t = e.data!.test as Test;
        if (!retestLegal(s, t)) break;
        const test = testStart(
          s,
          t.kind,
          t.skill,
          (t.originalDifficulty ?? t.difficulty) -
            (e.data?.betterCompass ? 1 : 0),
          t.title,
          t.target,
          t.source,
          (t.initial ?? 0) + (e.amount || 0),
        );
        test.initial = t.initial ?? 0;
        if (t.eventId) test.eventId = t.eventId;
        if (t.addedSkill) test.addedSkill = t.addedSkill;
        if (t.ignoreRetaliate) test.ignoreRetaliate = true;
        if (t.extraDamage) test.extraDamage = t.extraDamage;
        break;
      }
      case "rabbit": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Rabbit’s Foot",
            "You failed. Exhaust Rabbit’s Foot to draw 1 card?",
            [
              option("draw", "Exhaust · draw 1 card", [
                eff("exhaust", { id: a.id }),
                eff("draw"),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "knifeGain": {
        // Pocketknife: "If this attack defeats an enemy, you may exhaust
        // Pocketknife to gain 1 resource."
        const a = asset(s, e.id);
        if (!a || a.exhausted || activeEnemy(s, e.target)) break;
        choice(s, "Pocketknife", "Exhaust Pocketknife to gain 1 resource?", [
          option("gain", "Exhaust · gain 1 resource", [
            eff("exhaust", { id: a.id }),
            eff("gain", { amount: 1 }),
          ]),
          option("skip", "Decline", []),
        ]);
        break;
      }
      case "returnFromDiscard": {
        // Miguel's elder sign (a Trick or Trap card) and Do-or-Die (a
        // Survivor asset or event).
        const fits = s.player.discard.filter((c) =>
          e.source === "60568"
            ? card(c.code).faction_code === "survivor" &&
              ["asset", "event"].includes(card(c.code).type_code)
            : e.source === "60101"
              ? card(c.code).type_code === "event"
              : e.source === "60419"
                ? hasTrait(c.code, "Spell")
                : hasTrait(c.code, "Trick") || hasTrait(c.code, "Trap"),
        );
        if (!fits.length) break;
        choice(
          s,
          e.source === "60568"
            ? "Do-or-Die"
            : e.source === "60101"
              ? "Nathaniel’s elder sign"
              : e.source === "60419"
                ? "Prescient"
                : "Miguel’s elder sign",
          e.source === "60568"
            ? "Choose a Survivor asset or event in your discard pile and add it to your hand."
            : e.source === "60101"
              ? "Return an event from your discard pile to your hand."
              : "You may add a Trick or Trap card in your discard pile to your hand.",
          [
            ...[...new Map(fits.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [eff("recover", { id: c.id })]),
            ),
            ...(["60551", "60419"].includes(e.source || "")
              ? [option("skip", "Decline", [])]
              : []),
          ],
        );
        break;
      }
      case "brink":
        // On the Brink: "If this test fails, return each other card committed
        // to this test to its owner's hand."
        leaveLimbo(s, (e.data?.ids as string[]) || [], false);
        log(
          s,
          "On the Brink returns the other committed cards to their owners’ hands.",
        );
        break;
      case "stalkSearch": {
        // Stalk Prey: "Search the top 9 cards of the encounter deck for an
        // enemy, draw it, and shuffle the encounter deck."
        e.code = "60567";
        const enemies = [
          ...new Set(
            s.encounterDeck
              .slice(0, 9)
              .filter((c) => card(c).type_code === "enemy"),
          ),
        ];
        const after = [eff("draw"), eff("discover", { amount: 1 })];
        if (!enemies.length) {
          shuffle(s, s.encounterDeck);
          log(
            s,
            "Stalk Prey finds no enemy in the top 9 cards. Shuffle the encounter deck.",
          );
          front(s, ...after);
        } else
          choice(
            s,
            "Stalk Prey",
            "Choose an enemy among the top 9 cards of the encounter deck to draw.",
            enemies.map((c) =>
              option(c, card(c).name, [eff("stalkDraw", { code: c })]),
            ),
          );
        break;
      }
      case "stalkDraw": {
        const i = s.encounterDeck.slice(0, 9).indexOf(e.code!);
        if (i < 0) break;
        s.encounterDeck.splice(i, 1);
        shuffle(s, s.encounterDeck);
        s.encounterDeck.unshift(e.code!);
        const before = s.enemies.map((x) => x.id);
        front(
          s,
          eff("encounter"),
          eff("draw"),
          eff("discover", { amount: 1 }),
          eff("stalkMove", { code: "60567", data: { before } }),
        );
        break;
      }
      case "stalkMove": {
        // "If that enemy is not at your location, you may move once toward
        // its location."
        const before = (e.data?.before as string[]) || [];
        const en = s.enemies.find((x) => !before.includes(x.id));
        if (!en || en.location === s.player.location) break;
        const step = shortestSteps(s, en.location)[0];
        if (step)
          choice(s, "Stalk Prey", `Move once toward ${card(en.code).name}?`, [
            option("move", `Move to ${card(step).name}`, [
              eff("move", { target: step }),
            ]),
            option("stay", "Stay here", []),
          ]);
        break;
      }
      case "lonerMove": {
        const dest = emptyConnections(s);
        if (!dest.length) break;
        choice(
          s,
          "Loner",
          "Move to an empty connecting location.",
          dest.map((c) =>
            option(c, card(c).name, [eff("move", { target: c })]),
          ),
        );
        break;
      }
      case "dodgeOffer": {
        const en = activeEnemy(s, e.target) || discardAttacker(s, e);
        const dodgers = ((e.data?.dodgers as string[]) || [])
          .map((code) => party(s).find((p) => p.code === code))
          .filter(
            (p): p is Investigator =>
              !!p &&
              ((en &&
                p.code === e.data?.victim &&
                !!covertDefenses(s, p, en, e.source, covertRules).length) ||
                !!dodgeFor(s, p) ||
                canPayWindow(s, p, C(26), 1) ||
                canPayWindow(s, p, "60423", 2) ||
                canPayWindow(s, p, "60472", 1) ||
                canPayWindow(s, p, "60473", 2) ||
                canPayWindow(s, p, "02153", 3) ||
                canPayWindow(s, p, "60414", 3)),
          );
        if (!en || !dodgers.length) break;
        const victim = String(e.data?.victim || "");
        const elite = !!card(en.code).traits?.includes("Elite");
        const counters = dodgers.filter((p) => canPayWindow(s, p, C(26), 1));
        choice(
          s,
          counters.length ? "Counterattack" : "Dodge",
          `${card(en.code).name} attacks. Choose a response or let the attack resolve.`,
          [
            ...dodgers
              .filter((p) => p.code === victim)
              .flatMap((p) => covertDefenses(s, p, en, e.source, covertRules)),
            ...counters.map((p) => {
              const c = playableEvents(p).find((x) => x.code === C(26))!;
              return option(
                `counter:${p.code}`,
                `${card(p.code).name} plays Counterattack · 1 resource`,
                [
                  eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                  eff("cancelAttack", {
                    actor: "scenario",
                    id: en.id,
                    source: e.source,
                    code: c.code,
                    target: p.code,
                  }),
                  eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
                ],
              );
            }),
            // Hypnotic Gaze: "Cancel that attack. Then, reveal a random token."
            ...dodgers.flatMap((p) =>
              ["60423", "60414", "02153"]
                .filter((code) => canPayWindow(s, p, code, card(code).cost!))
                .map((code) => {
                  const c = playableEvents(p).find((x) => x.code === code)!;
                  return option(
                    `gaze:${p.code}${code === "60423" ? ":2" : code === "02153" ? ":original" : ""}`,
                    `${card(p.code).name} plays Hypnotic Gaze${code === "60423" ? " (2)" : ""} · ${windowCost(s, p, code, card(code).cost!)} resources`,
                    [
                      eff("payEvent", {
                        actor: p.code,
                        id: c.id,
                        amount: card(code).cost!,
                      }),
                      eff("cancelAttack", {
                        actor: "scenario",
                        id: en.id,
                        source: e.source,
                      }),
                      eff("gazeToken", { actor: p.code, id: en.id, code }),
                      ...daggerOffer(s, c.id, p),
                      eff("finishLimbo", {
                        actor: p.code,
                        data: { ids: [c.id] },
                      }),
                    ],
                  );
                }),
            ),
            ...dodgers
              .filter((p) => !!dodgeFor(s, p))
              .map((p) => {
                const c = dodgeFor(s, p)!;
                return option(p.code, `${card(p.code).name} plays Dodge`, [
                  eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                  eff("cancelAttack", {
                    actor: "scenario",
                    id: en.id,
                    source: e.source,
                  }),
                  eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
                ]);
              }),
            // Blood Ward: "Cancel that attack and heal 2 damage from the
            // targeted investigator."
            ...dodgers
              .filter((p) => !elite && canPayWindow(s, p, "60472", 1))
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60472")!;
                return option(
                  `ward:${p.code}`,
                  `${card(p.code).name} plays Blood Ward`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 1 }),
                    eff("cancelAttack", {
                      actor: "scenario",
                      id: en.id,
                      source: e.source,
                    }),
                    eff("healDamage", {
                      actor: p.code,
                      target: victim,
                      amount: 2,
                    }),
                    ...daggerOffer(s, c.id, p),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                  ],
                );
              }),
            // Retribution: "You take all damage and horror from this attack.
            // For each point of damage/horror taken, deal 1 damage to an
            // enemy at your location."
            ...dodgers
              .filter((p) => canPayWindow(s, p, "60473", 2))
              .map((p) => {
                const c = p.hand.find((x) => x.code === "60473")!;
                const dmg = card(en.code).enemy_damage || 0;
                const hor = card(en.code).enemy_horror || 0;
                return option(
                  `retribution:${p.code}`,
                  `${card(p.code).name} plays Retribution`,
                  [
                    eff("payEvent", { actor: p.code, id: c.id, amount: 2 }),
                    // The attack still happens; Marie takes its damage and
                    // horror instead of the attacked investigator.
                    eff("redirectAttack", {
                      actor: "scenario",
                      id: en.id,
                      target: p.code,
                      amount: dmg + hor,
                    }),
                    ...daggerOffer(s, c.id, p),
                    eff("finishLimbo", {
                      actor: p.code,
                      data: { ids: [c.id] },
                    }),
                  ],
                );
              }),
            option("skip", "Let the attack happen", []),
          ],
        );
        break;
      }
      case "cancelAttack": {
        const i = s.queue.findIndex(
          (q) => q.kind === "attack" && q.id === e.id,
        );
        if (i < 0) break;
        const [canceled] = s.queue.splice(i, 1);
        log(
          s,
          `${e.code ? card(e.code).name : "Dodge"} cancels the attack.`,
          "good",
        );
        // Counterpunch: "Play after an enemy attacks you, even if that attack
        // was canceled."
        if (canceled.actor && canceled.actor !== "scenario")
          front(
            s,
            eff("orderEffects", {
              actor: "scenario",
              title: "Choose attack reaction order",
              data: {
                groups: [
                  group("Counterpunch", [
                    eff("counterpunch", {
                      actor: canceled.actor,
                      target: e.id,
                    }),
                  ]),
                ],
              },
            }),
          );
        // An enemy attacking during the enemy phase still exhausts.
        if (e.source === "enemy") {
          const en = activeEnemy(s, e.id);
          if (en && massive(en)) s.flags[`massiveAttack_${en.id}`] = true;
          else front(s, eff("exhaustEnemy", { id: e.id, actor: "scenario" }));
        }
        // The damage is part of Counterattack itself and precedes reactions
        // to the canceled attack. The event's player gets the defeat credit.
        if (e.code === C(26) && !immune(activeEnemy(s, e.id)?.code || ""))
          front(
            s,
            eff("enemyDamage", { id: e.id, amount: 1, actor: e.target }),
          );
        break;
      }
      case "counterpunch": {
        const c = playableEvents(s.player).find(
          (x) => x.code === "60112" && canPayWindow(s, s.player, x.code, 0),
        );
        const en = activeEnemy(s, e.target);
        if (!c || !en) break;
        choice(
          s,
          "Counterpunch",
          `Play Counterpunch to attack ${card(en.code).name}?`,
          [
            option("play", "Play Counterpunch · fight", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("eventFight", {
                target: en.id,
                source: "60112",
                skill: "combat",
              }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same attack.
              eff("counterpunch", { target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "fleshWard": {
        const ward = asset(s, e.id);
        const pending = s.queue.find(
          (q) => q.kind === "damage" && q.source === e.source,
        );
        if (!ward || ward.exhausted || ward.uses <= 0 || !pending) break;
        choice(
          s,
          "Flesh Ward",
          "Exhaust Flesh Ward and spend 1 charge to cancel 1 damage or horror from this attack?",
          [
            ...((pending.damage || 0) > 0
              ? [
                  option("damage", "Cancel 1 damage", [
                    eff("fleshCancel", {
                      id: ward.id,
                      source: e.source,
                      title: "damage",
                    }),
                  ]),
                ]
              : []),
            ...((pending.horror || 0) > 0
              ? [
                  option("horror", "Cancel 1 horror", [
                    eff("fleshCancel", {
                      id: ward.id,
                      source: e.source,
                      title: "horror",
                    }),
                  ]),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "fleshCancel": {
        const ward = asset(s, e.id);
        const pending = s.queue.find(
          (q) => q.kind === "damage" && q.source === e.source,
        );
        if (!ward || !pending) break;
        ward.exhausted = true;
        ward.uses--;
        if (e.title === "damage")
          pending.damage = Math.max(0, (pending.damage || 0) - 1);
        else pending.horror = Math.max(0, (pending.horror || 0) - 1);
        log(s, `Flesh Ward cancels 1 ${e.title}.`, "good");
        break;
      }
      case "defeatReward": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        if (["60105", "60127"].includes(a.code)) {
          const top = a.code === "60127" ? 9 : 6;
          choice(
            s,
            a.code === "60127" ? "Boxing Gloves (3)" : "Boxing Gloves",
            `Exhaust Boxing Gloves to search the top ${top} cards of your deck for a Spirit event?`,
            [
              option("search", "Exhaust · search for a Spirit event", [
                eff("exhaust", { id: a.id }),
                eff("searchFind", {
                  code: a.code,
                  data: { trait: "Spirit", type: "event", top },
                }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        } else {
          const targets = greteLocations(s, s.player, a.code);
          if (!targets.length) break;
          choice(
            s,
            a.code === "60128" ? "Grete Wagner (3)" : "Grete Wagner",
            "Exhaust Grete Wagner and deal 1 damage to her to discover 1 clue?",
            [
              ...targets.map((l) =>
                option(
                  l.code === s.player.location ? "clue" : l.code,
                  `Discover 1 clue at ${card(l.code).name}`,
                  [
                    eff("exhaust", { id: a.id }),
                    eff("applyDamage", {
                      source: a.code,
                      data: {
                        allocations: { [a.id]: { damage: 1, horror: 0 } },
                      },
                    }),
                    eff("discover", { amount: 1, target: l.code }),
                  ],
                ),
              ),
              option("skip", "Decline", []),
            ],
          );
        }
        break;
      }
      case "discoverEvent": {
        const code = e.code!;
        const plays = insightPlays(s, s.player, code);
        if (!plays.length || !location(s).clues) break;
        const evidence = code === "60120" || code === "01022";
        const n =
          !evidence ||
          (code === "60120" && Number(s.player.flags.evidenceHealth || 0) >= 4)
            ? 2
            : 1;
        const trigger = evidence
          ? "You defeated an enemy."
          : "You took damage from an enemy attack.";
        choice(
          s,
          code === "01022"
            ? "Evidence!"
            : evidence
              ? "Evidence! (1)"
              : "Lesson Learned (2)",
          `${trigger} Spend 1 resource to discover ${n} clue${n === 1 ? "" : "s"} here?`,
          [
            ...plays.map((c) =>
              option(c.id, c.label + " · 1 resource", [
                ...c.pay,
                eff("discover", { amount: n }),
                c.finish,
                eff("discoverEvent", { code }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "glory": {
        const c = s.player.hand.find((x) => x.code === "60115");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Glory",
          "You defeated an enemy. Play Glory (1 resource) to draw 2 cards?",
          [
            option("play", "Play Glory · draw 2", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("drawOne", { amount: 2 }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same defeat.
              eff("glory"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "relentless": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Relentless",
          `Exhaust Relentless to place the ${e.amount} excess damage on it?`,
          [
            option("keep", `Exhaust · place ${e.amount} damage`, [
              eff("relentlessKeep", { id: a.id, amount: e.amount }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "relentlessKeep": {
        const a = asset(s, e.id);
        if (!a) break;
        a.exhausted = true;
        a.damage += e.amount || 0;
        log(s, `Relentless holds ${a.damage} damage.`);
        break;
      }
      case "safeguard": {
        const a = asset(s, e.id);
        if (
          !a ||
          a.exhausted ||
          s.player.location === e.target ||
          movementBlocked(s, e.target!)
        )
          break;
        choice(
          s,
          "Safeguard",
          `Exhaust Safeguard to follow to ${card(e.target!).name}?`,
          [
            option("move", `Exhaust · move to ${card(e.target!).name}`, [
              eff("exhaust", { id: a.id }),
              eff("move", { target: e.target }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "randall": {
        // Randall Cho: "Heal 3 damage or search your deck and discard pile
        // for a Weapon asset, play it (paying its cost), and shuffle your
        // deck."
        e.code = "60102";
        const weapons = [...s.player.deck, ...s.player.discard].filter(
          (c) =>
            card(c.code).type_code === "asset" &&
            hasTrait(c.code, "Weapon") &&
            assetPlayable(s, c),
        );
        choice(
          s,
          "Randall Cho",
          "Heal 3 damage, or search your deck and discard pile for a Weapon asset and play it.",
          [
            ...(s.player.damage > 0 && canHealDamage(s.player)
              ? [option("heal", "Heal 3 damage", [eff("heal", { damage: 3 })])]
              : []),
            ...[...new Map(weapons.map((c) => [c.code, c])).values()].map((c) =>
              option(
                c.id,
                `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                [eff("randallPlay", { id: c.id })],
              ),
            ),
            option("skip", "Do neither", [eff("randallShuffle")]),
          ],
        );
        break;
      }
      case "randallPlay": {
        const fromDeck = s.player.deck.find((c) => c.id === e.id);
        const fromDiscard = s.player.discard.find((c) => c.id === e.id);
        const c = fromDeck || fromDiscard;
        if (!c) break;
        s.player.deck = s.player.deck.filter((x) => x.id !== c.id);
        s.player.discard = s.player.discard.filter((x) => x.id !== c.id);
        shuffle(s, s.player.deck);
        s.player.hand.push(c);
        spend(s, card(c.code).cost || 0);
        equip(s, c.id);
        break;
      }
      case "randallShuffle":
        shuffle(s, s.player.deck);
        break;
      case "taunt": {
        const ids = (e.data?.ids || []) as string[];
        const eligible = tauntTargets(s).filter((en) => !ids.includes(en.id));
        const finish = [
          ...ids.map((id) => eff("perform", { title: "engage", target: id })),
          ...(e.code === "02017"
            ? []
            : e.code === "02019"
              ? ids.map(() => eff("draw"))
              : [
                  eff("eventDamage", {
                    source: "60130",
                    amount: 1,
                    data: { ids },
                  }),
                ]),
        ];
        if (!eligible.length) {
          if (ids.length) front(s, ...finish);
          break;
        }
        choice(
          s,
          e.code ? "Taunt" : "Taunt (3)",
          e.code === "02017"
            ? "Choose enemies to engage."
            : e.code === "02019"
              ? "Choose enemies to engage. Draw one card for each."
              : "Choose enemies to engage. Deal 1 damage and draw 1 card for each.",
          [
            ...eligible.map((en) =>
              option(
                en.id,
                `Engage ${card(en.code).name}`,
                [
                  eff("taunt", {
                    code: e.code,
                    data: { ids: [...ids, en.id] },
                  }),
                ],
                en.engagedWith
                  ? `Engaged with ${card(en.engagedWith).name}`
                  : "Unengaged",
              ),
            ),
            ...(ids.length
              ? [option("done", `Engage the ${ids.length} selected`, finish)]
              : []),
          ],
        );
        break;
      }
      case "eventDamage": {
        // Mano a Mano, Taunt and Dynamite Blast. Let the player allocate
        // Cho's single bonus when it can affect more than one enemy.
        const ids = e.data!.ids as string[];
        const hits = s.enemies.filter(
          (en) => ids.includes(en.id) && !immune(en.code),
        );
        const amount = e.amount!;
        const eligible = hits.filter((en) => canAddChoDamage(s, en, amount));
        if (eligible.length > 1 && !e.id) {
          choice(
            s,
            "Nathaniel Cho",
            "Which enemy takes 1 additional damage this phase?",
            [
              ...eligible.map((en) =>
                option(
                  en.id,
                  card(en.code).name,
                  [{ ...e, id: en.id }],
                  `${enemyHealth(s, en) - en.damage} health remaining`,
                ),
              ),
              option("skip", "Save the bonus", [{ ...e, id: "skip" }]),
            ],
          );
          break;
        }
        const bonus = eligible.find((en) => !e.id || en.id === e.id);
        if (bonus) s.player.flags[`nathaniel_${s.phase}`] = true;
        // Damage and defeat reactions wait for every target of the event.
        const follow: TimingGroup[] = [];
        for (const en of hits) {
          const n = amount + (en === bonus ? 1 : 0);
          enemyDamage(s, en.id, n, true, follow);
        }
        if (follow.length)
          ordered(s, "Choose damage effect order", follow, s.leadInvestigator);
        if (e.source === "60130" && ids.length)
          front(s, eff("draw", { amount: ids.length }));
        if (e.source === "60129" || e.source === "01024") {
          const victims = survivors(s).filter((p) => p.location === e.target);
          if (victims.length)
            front(
              s,
              eff("damageGroup", {
                actor: "scenario",
                data: {
                  effects: victims.map((p) =>
                    eff("damage", {
                      actor: p.code,
                      damage: amount,
                      source: e.source,
                    }),
                  ),
                },
              }),
            );
        }
        break;
      }
      case "oneTwo5": {
        // Unlike the starter, the upgraded event may attack a different foe.
        const foes = eventFightTargets(s);
        if (!foes.length) break;
        choice(
          s,
          "One-Two Punch (5)",
          "Fight again with +3 combat and +2 damage?",
          [
            ...foes.map((en) =>
              option(
                foes.length === 1 ? "again" : en.id,
                `Fight ${card(en.code).name}`,
                [
                  eff("eventFight", {
                    target: en.id,
                    source: "60132",
                    skill: "combat",
                    amount: 3,
                    data: { extra: 2, second: true },
                  }),
                ],
              ),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "oneTwo": {
        // One-Two Punch: "If you succeed, you may fight that enemy again. You
        // get +2 [combat] and deal +1 damage for that attack."
        const en = activeEnemy(s, e.target);
        if (!en || en.location !== s.player.location) break;
        choice(
          s,
          "One-Two Punch",
          `Fight ${card(en.code).name} again with +2 combat and +1 damage?`,
          [
            option("again", "Fight again", [
              eff("eventFight", {
                target: en.id,
                source: "60117",
                skill: "combat",
                amount: 2,
                data: { extra: 1, second: true },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "harvey": {
        const who = survivors(s).find((p) => p.code === e.target);
        if (s.player.flags.harvey || !who) break;
        choice(
          s,
          "Harvey Walters",
          `${card(who.code).name} drew. Let them draw 1 more card? (Limit once per round.)`,
          [
            option("draw", "Draw 1 more card", [
              eff("flag", { source: "harvey" }),
              eff("drawOne", { actor: who.code, amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "vault": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        const here = survivors(s).filter(
          (p) => p === s.player || p.location === testSite(s),
        );
        choice(
          s,
          "Vault of Knowledge",
          "Exhaust Vault of Knowledge: an investigator at your location draws 1 card.",
          [
            ...here.map((p) =>
              option(p.code, `${card(p.code).name} draws 1 card`, [
                eff("exhaust", { id: a.id }),
                eff("drawOne", { actor: p.code, amount: 1 }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "whitton": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        const top = a.code === "60223" ? 9 : 6;
        choice(
          s,
          top === 9 ? "Whitton Greene (2)" : "Whitton Greene",
          `Exhaust Whitton Greene to search the top ${top} cards of your deck for a Tome or Relic asset?`,
          [
            option("search", "Exhaust · search", [
              eff("exhaust", { id: a.id }),
              eff("searchFind", {
                code: a.code,
                data: { trait: "Tome|Relic", type: "asset", draw: true, top },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "disc": {
        const a = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!a || !en) break;
        choice(
          s,
          "Disc of Itzamna",
          `${card(en.code).name} spawns at your location. Discard Disc of Itzamna to evade it or deal it 2 damage?`,
          [
            option("evade", "Discard · evade it", [
              eff("discardAsset", { id: a.id }),
              eff("evadeEnemy", { id: en.id }),
            ]),
            option("damage", "Discard · deal it 2 damage", [
              eff("discardAsset", { id: a.id }),
              eff("enemyDamage", { id: en.id, amount: 2 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "obsessive": {
        e.code = "60204";
        const list = discardable(s);
        if (!list.length) break;
        const c = list[Math.floor(random(s) * list.length)];
        log(
          s,
          `Obsessive: ${card(s.player.code).name} discards ${card(c.code).name} at random.`,
          "bad",
        );
        removeHand(s, c.id);
        break;
      }
      case "grimoireSearch":
        searchGrimoire(s, e.id!, e.amount || 1);
        break;
      case "grimoireDraw": {
        const ids = new Set(e.data!.ids as string[]);
        const drawn = s.player.deck.filter((c) => ids.has(c.id));
        s.player.deck = shuffle(
          s,
          s.player.deck.filter((c) => !ids.has(c.id)),
        );
        receiveDraw(s, drawn);
        break;
      }
      case "knowledgePick":
        unbridledKnowledge(s, e);
        break;
      case "knowledgeOrder":
        orderKnowledge(s, e);
        break;
      case "docent": {
        if (!asset(s, e.id) || necronomicon(s.player)) break;
        const tomes = s.player.assets.filter((a) => hasTrait(a.code, "Tome"));
        const plays = s.player.hand.filter(
          (c) => hasTrait(c.code, "Tome") && assetPlayable(s, c, 2),
        );
        const title = (code: string) => {
          const def = card(code);
          return def.subname ? `${def.name} · ${def.subname}` : def.name;
        };
        const swaps = tomes.flatMap((a) =>
          plays
            .filter((c) => card(c.code).name !== card(a.code).name)
            .map((c) =>
              option(
                `${a.id}:${c.id}`,
                `Play ${title(c.code)} · ${Math.max(0, playCost(c.code) - 2)} resources`,
                [
                  eff("returnAsset", { id: a.id }),
                  eff("docentPlay", { id: c.id }),
                ],
                `Return ${title(a.code)}${usesKind(a.code) ? ` · ${a.uses} secrets` : ""}`,
              ),
            ),
        );
        if (swaps.length)
          choice(
            s,
            "Library Docent",
            "Return a Tome to your hand to play a different title at a discount of 2.",
            [...swaps, option("skip", "Decline", [])],
          );
        break;
      }
      case "docentPlay": {
        const c = handCard(s, e.id);
        if (!c || !assetPlayable(s, c, 2)) break;
        front(s, eff("equip", { id: c.id }));
        payCost(s, c.code, 2);
        break;
      }
      case "glimpse": {
        const selected = (e.data?.ids || []) as string[];
        const cards = discardable(s).filter((c) => !selected.includes(c.id));
        const finish = eff("glimpseShuffle", { data: { ids: selected } });
        if (!cards.length) {
          if (selected.length) front(s, finish);
          break;
        }
        choice(
          s,
          "Glimpse the Unthinkable",
          `Choose non-weakness cards to shuffle into your deck. Draw that many cards afterwards. Selected ${selected.length}.`,
          [
            ...cards.map((c) =>
              option(c.id, card(c.code).name, [
                eff("glimpse", { data: { ids: [...selected, c.id] } }),
              ]),
            ),
            option(
              "done",
              selected.length
                ? `Shuffle and draw ${selected.length}`
                : "Keep all cards",
              selected.length ? [finish] : [],
            ),
          ],
        );
        break;
      }
      case "glimpseShuffle": {
        const ids = new Set(e.data!.ids as string[]);
        const chosen = discardable(s).filter((c) => ids.has(c.id));
        if (!chosen.length) break;
        for (const c of chosen) removeHand(s, c.id, false);
        s.player.deck.push(...chosen);
        shuffle(s, s.player.deck);
        log(
          s,
          `Glimpse the Unthinkable shuffles ${chosen.length} back into your deck.`,
        );
        draw(s, chosen.length);
        break;
      }
      case "seekingAnswers":
        seekingAnswers(s, e.target || s.player.location, e.amount || 0);
        break;
      case "darkTransfer": {
        const from = findCard(s, e.id!);
        const to = darkTargets(s).find((en) => en.id === e.target);
        if (!from || !to || !darkSources(s).some((c) => c.id === e.id)) break;
        from.ref.damage--;
        to.damage++;
        log(
          s,
          `Dark Knowledge moves 1 damage from ${from.name} to ${card(to.code).name}.`,
        );
        // As with Lucky Charm, moving a token is neither healing nor dealing
        // damage, but both the slot check and defeat can still follow.
        if (
          "status" in from.ref &&
          from.ref.assets.some((a) => a.code === "60458")
        )
          handSlotCheck(s, from.ref);
        if (to.damage >= enemyHealth(s, to)) discardEnemy(s, to, true);
        break;
      }
      case "lorePlay": {
        const c = handCard(s, e.id);
        if (!c) break;
        if (c.code === CS.memory) {
          if (!e.target || !recall(s, c, e.target)) break;
        } else if (c.code === CI.painted) {
          const original = s.player.beneath?.find((x) => x.id === e.target);
          if (!original) break;
          c.code = original.code;
          s.player.flags["game_painted_" + c.id] = true;
        }
        spendActions(s, investigationTax(s.player.location, c.code));
        if (c.code === V.chance) {
          chooseAllyCost(s, c.id, cvRules, "lore");
          break;
        }
        payCost(s, c.code, 2);
        front(s, eff("perform", { title: "play", target: c.id }));
        break;
      }
      case "farsightPlay": {
        const a = asset(s, e.id);
        const c = farsightEvents(s).find((x) => x.id === e.target);
        if (!a || a.exhausted || !c) break;
        a.exhausted = true;
        spendActions(s, investigationTax(s.player.location, c.code));
        if (c.code === V.chance) {
          chooseAllyCost(s, c.id, cvRules, "granted");
          break;
        }
        front(s, eff("perform", { title: "play", target: c.id }));
        payCost(s, c.code);
        break;
      }
      case "crypticOffer": {
        const c = handCard(s, e.id);
        if (!c) break;
        const gain = crypticGain(c.code, s.player.hand.length - 1);
        choice(
          s,
          c.code === "60224" ? "Cryptic Writings (2)" : "Cryptic Writings",
          `You drew Cryptic Writings during your turn. Play it for free to gain ${gain} resources?`,
          [
            option("play", `Play it · gain ${gain} resources`, [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("gain", { amount: gain }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Keep it in hand", []),
          ],
        );
        break;
      }
      case "encyTarget": {
        // Encyclopedia: "Choose an investigator at your location. That
        // investigator gets +2 to a skill of your choice until the end of
        // the phase."
        const here = survivors(s).filter(
          (p) => p.location === s.player.location,
        );
        choice(
          s,
          "Encyclopedia",
          "Choose an investigator and a skill: +2 until the end of the phase.",
          here.flatMap((p) =>
            (["willpower", "intellect", "combat", "agility"] as Skill[]).map(
              (skill) =>
                option(
                  `${p.code}:${skill}`,
                  `${card(p.code).name} · +2 ${skill}`,
                  [eff("encyBoost", { target: p.code, title: skill })],
                ),
            ),
          ),
        );
        break;
      }
      case "encyBoost": {
        const p = party(s).find((x) => x.code === e.target);
        if (!p) break;
        const key = `ency_${e.title}_${s.phase}`;
        p.flags[key] = Number(p.flags[key] || 0) + 2;
        log(
          s,
          `Encyclopedia: ${card(p.code).name} gets +2 ${e.title} until the end of the phase.`,
          "good",
        );
        break;
      }
      case "campaignNote":
        if (e.title && !s.campaign.notes.includes(e.title))
          s.campaign.notes.push(e.title);
        break;
      case "tomeTranslate": {
        // Forbidden Tome: "if you have 10 or more cards in your hand and
        // there are no secrets on Forbidden Tome, you may discard it to
        // record in your Campaign Log that 'you have translated the tome.'"
        const a = asset(s, e.id);
        if (!a || a.uses > 0 || s.player.hand.length < 10) break;
        choice(
          s,
          "Forbidden Tome",
          "Discard Forbidden Tome to record that you have translated the tome?",
          [
            option("record", "Discard · translate the tome", [
              eff("discardAsset", { id: a.id }),
              eff("flag", { source: "game_translatedTome" }),
              eff("campaignNote", { title: TOME_NOTE }),
            ]),
            option("skip", "Keep it", []),
          ],
        );
        break;
      }
      case "copycatCommit": {
        s.test = e.data!.test as Test;
        const owner = survivors(s).find((p) => p.code === e.source);
        const lender = survivors(s).find((p) => p.code === e.target);
        const c = lender?.discard.find((x) => x.id === e.id);
        if (!owner || !lender || !c || !canCommitFromEffect(s, owner, c)) break;
        lender.discard = lender.discard.filter((x) => x.id !== c.id);
        (s.limbo ||= []).push({
          ...c,
          owner: owner.code,
          bottomOf: lender.code,
          locked: true,
        });
        s.test.committed.push(c.id);
        log(
          s,
          `Copycat commits ${card(c.code).name} from ${card(lender.code).name}’s discard pile.`,
        );
        afterCommit(s, c, owner);
        break;
      }
      case "chuckPlay": {
        const event = playCard(s, e.id);
        if (!event) break;
        const fast = !!e.data?.fast;
        const discount = e.data?.discount ? 2 : 0;
        const chuck = e.source && asset(s, e.source);
        if (e.source && (!chuck || chuck.exhausted)) break;
        if (chuck) {
          chuck.exhausted = true;
          log(s, `Chuck Fergus modifies ${card(event.code).name}.`);
        }
        payCost(s, event.code, discount);
        if (amuletEvent(s.player)?.id === event.id)
          enterLimbo(s, event.id, s.player, true);
        spendActions(s, investigationTax(s.player.location, event.code));
        const play = eff("perform", {
          title: "play",
          target: event.id,
          amount: e.amount,
        });
        if (fast) {
          // Resolve the event before resuming the interrupted Fast window.
          beginTurn(s);
          front(s, play);
        } else {
          const safe = /<b>(Fight|Evade|Parley)\./.test(
            card(event.code).text || "",
          );
          actionCost(s, 1 + payFrozen(s.player, "play", event.code), safe);
          enqueue(s, play);
        }
        break;
      }
      case "courageTest":
        testStart(
          s,
          "ability",
          "willpower",
          2,
          "Liquid Courage",
          undefined,
          "60320",
        );
        break;
      case "sharpshooter": {
        const en = activeEnemy(s, e.target);
        const gun = asset(s, e.source);
        if (en && gun) startFight(s, en, gun, false, e.skill, !!e.data?.evade);
        break;
      }
      case "cigarette": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        if (a.code === "60326") {
          const n = Math.min(e.amount || 0, s.player.deck.length);
          if (!n) break;
          choice(
            s,
            "Lucky Cigarette Case (3)",
            `You succeeded by ${e.amount}. Exhaust to search the top ${n} and draw a card?`,
            [
              option("search", `Exhaust · search top ${n}`, [
                eff("exhaust", { id: a.id }),
                eff("cigaretteSearch", { amount: n }),
              ]),
              option("skip", "Decline", []),
            ],
          );
          break;
        }
        choice(
          s,
          "Lucky Cigarette Case",
          "You succeeded by 2 or more. Exhaust Lucky Cigarette Case to draw 1 card?",
          [
            option("draw", "Exhaust · draw 1 card", [
              eff("exhaust", { id: a.id }),
              eff("draw"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "cigaretteSearch": {
        const top = s.player.deck.slice(0, e.amount);
        if (top.length)
          choice(
            s,
            "Lucky Cigarette Case (3)",
            "Choose a card to draw. Shuffle the remaining cards into your deck.",
            top.map((c) => {
              const def = card(c.code);
              return option(c.id, def.name + (def.xp ? ` (${def.xp})` : ""), [
                eff("searchDraw", { id: c.id }),
              ]);
            }),
          );
        break;
      }
      case "mauserChoice": {
        const a = asset(s, e.id);
        if (!a) break;
        if (a.code === "60321" && (e.amount || 0) >= 4) {
          front(s, eff("readyAsset", { id: a.id }), eff("gain", { amount: 1 }));
          break;
        }
        choice(
          s,
          a.code === "60321" ? "Mauser C96 (2)" : "Mauser C96",
          "You succeeded by 2 or more: ready Mauser C96 or gain 1 resource.",
          [
            option("ready", "Ready Mauser C96", [
              eff("readyAsset", { id: a.id }),
            ]),
            option("gain", "Gain 1 resource", [eff("gain", { amount: 1 })]),
          ],
        );
        break;
      }
      case "readyAsset": {
        const a = asset(s, e.id);
        if (a && canReady(s.player)) a.exhausted = false;
        break;
      }
      case "nimble": {
        const left = e.amount || 0;
        if (left <= 0 || !moveDestinations(s).length) break;
        choice(
          s,
          "Nimble",
          `You may move to a connecting location (${left} left).`,
          [
            ...moveDestinations(s).map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("nimble", { amount: left - 1 }),
              ]),
            ),
            option("stay", "Stay here", []),
          ],
        );
        break;
      }
      case "returnCommitted":
        leaveLimbo(s, (e.data?.ids as string[]) || [], false);
        break;
      case "winifredSign": {
        const ids = ((e.data?.ids as string[]) || []).filter((id) =>
          s.limbo?.some((c) => c.id === id && !c.bottomOf),
        );
        const left = e.amount || 0;
        if (left <= 0 || !ids.length) break;
        choice(
          s,
          "Winifred’s elder sign",
          `Return a committed card to your hand (${left} left).`,
          [
            ...ids.map((id) =>
              option(id, card(s.limbo!.find((c) => c.id === id)!.code).name, [
                eff("returnCommitted", { data: { ids: [id] } }),
                eff("winifredSign", {
                  amount: left - 1,
                  data: { ids: ids.filter((x) => x !== id) },
                }),
              ]),
            ),
            option("skip", "Stop", []),
          ],
        );
        break;
      }
      case "daringOffer": {
        const c = playableEvents(s.player).find((x) =>
          ["60313", "03030"].includes(x.code),
        );
        const upgraded = playableEvents(s.player).find(
          (x) => x.code === "60322",
        );
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if ((!c && !upgraded) || !suspended) break;
        const play = (card: Instance, amount: number) => [
          eff("payEvent", { id: card.id, amount: 0 }),
          eff("daringBoost", { amount, code: card.code }),
          ...(amount === 3 ? [eff("draw")] : []),
          eff("finishLimbo", { data: { ids: [card.id] } }),
          eff("daringOffer"),
        ];
        choice(
          s,
          upgraded ? "Daring Maneuver (2)" : "Daring Maneuver",
          "You would succeed. Play Daring Maneuver to increase your skill value?",
          [
            ...(upgraded
              ? [
                  option(
                    "play",
                    "Play Daring Maneuver (2) · +3 and draw 1 card",
                    play(upgraded, 3),
                  ),
                ]
              : []),
            ...(c
              ? [
                  option(
                    upgraded ? "base" : "play",
                    "Play Daring Maneuver · +2",
                    play(c, 2),
                  ),
                ]
              : []),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "daringBoost": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const amount = e.amount || 2;
        (suspended.data!.test as Test).bonus += amount;
        log(s, `Daring Maneuver: +${amount} skill value for this test.`);
        break;
      }
      case "reckless": {
        e.code = "60304";
        const c = s.player.hand.find((x) => x.code === "60304");
        if (!c) break;
        log(
          s,
          `Reckless is revealed: ${card(s.player.code).name} loses 2 resources.`,
          "bad",
        );
        front(s, eff("gain", { amount: -2 }));
        break;
      }
      case "jacOffer": {
        const who = party(s).find((p) => p.code === e.target);
        choice(
          s,
          "Jacqueline Fine",
          `${card(e.target!).name} would reveal a chaos token. Reveal 2 additional tokens and cancel 2 of them (or 1 auto-fail)?`,
          [
            option("use", "Reveal 3, cancel 2", [
              eff("jacDraw", { target: who?.code }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "jacDraw": {
        // "Reveal 2 additional tokens. Of the revealed tokens, choose and
        // cancel 2 non-[auto_fail] tokens, or 1 [auto_fail] token. (Limit
        // once per round.)" Arbiter of Fates: "This use of her ability does
        // not count towards its limit."
        e.code = "60401";
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        if (s.player.flags.jacqueline) {
          const arbiter = s.player.assets.find(
            (a) => a.code === "60402" && !a.exhausted,
          );
          if (!arbiter) break;
          arbiter.exhausted = true;
          log(
            s,
            "Arbiter of Fates: this use does not count towards Jacqueline's limit.",
          );
        } else s.player.flags.jacqueline = true;
        const drawn = drawTokens(s, 3);
        t.drawn = drawn;
        const holder = party(s).find((p) => p.code === e.target);
        const can = (x: string) => !cannotCancel(s.player, x);
        const opts: ReturnType<typeof option>[] = [];
        drawn.forEach((keep, i) => {
          const others = drawn.filter((_, j) => j !== i);
          if (others.every((x) => x !== "auto_fail" && can(x)))
            opts.push(
              option(
                `keep:${i}`,
                `Keep ${keep.replaceAll("_", " ")}, cancel ${others.join(" and ").replaceAll("_", " ")}`,
                [eff("jacKeep", { data: { kept: [keep], canceled: others } })],
              ),
            );
        });
        const fail = drawn.indexOf("auto_fail");
        if (fail >= 0 && can("auto_fail")) {
          const rest = drawn.filter((_, j) => j !== fail);
          opts.push(
            option(
              "fail",
              `Cancel the auto-fail, keep ${rest.join(" and ").replaceAll("_", " ")}`,
              [
                eff("jacKeep", {
                  data: { kept: rest, canceled: ["auto_fail"] },
                }),
              ],
            ),
          );
        }
        if (!opts.length)
          opts.push(
            option("all", "Nothing can be canceled: resolve all three", [
              eff("jacKeep", { data: { kept: drawn, canceled: [] } }),
            ]),
          );
        choice(
          s,
          "Jacqueline Fine",
          `Revealed ${drawn.join(", ").replaceAll("_", " ")} for ${card(holder?.code || s.player.code).name}.`,
          opts,
        );
        break;
      }
      case "jacKeep": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        t.kept = e.data!.kept as string[];
        const canceled = (e.data!.canceled as string[]) || [];
        // Jacqueline's elder sign: "If this effect is canceled or ignored,
        // draw 1 card."
        const performer = party(s).find((p) => p.code === suspended.actor);
        if (
          canceled.includes("elder_sign") &&
          performer &&
          printedInvestigator(s, performer) === "60401"
        )
          front(s, eff("drawOne", { actor: performer.code, amount: 1 }));
        // Whoever cancelled or ignored an auto-fail answers to Nihilism (the
        // performer's own case is counted when the test's tokens resolve).
        if (s.player.code !== performer?.code) nihilism(s, s.player, canceled);
        break;
      }
      case "prophecyOffer": {
        const c = s.player.hand.find((x) => x.code === "60417");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Dark Prophecy",
          "Play Dark Prophecy (1 resource): reveal 5 tokens and choose one to resolve?",
          [
            option("play", "Play Dark Prophecy", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("prophecyDraw"),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "prophecyDraw": {
        // Dark Prophecy: "Reveal 5 chaos tokens instead of 1. Choose one of
        // those tokens with a [skull], [cultist], [tablet], [elder_thing], or
        // [auto_fail] symbol to resolve, and ignore the rest."
        e.code = "60417";
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        const t = suspended.data!.test as Test;
        const drawn = drawTokens(s, 5);
        t.drawn = drawn;
        t.jacAsked = true;
        const bad = drawn.filter((x) => BAD_SYMBOLS.has(x));
        const pickFrom = [...new Set(bad.length ? bad : drawn)];
        choice(
          s,
          "Dark Prophecy",
          `Revealed ${drawn.join(", ").replaceAll("_", " ")}. Choose the token to resolve.`,
          pickFrom.map((x) => {
            // Dark Future: symbol tokens cannot be ignored.
            // Dark Future: symbol tokens cannot be ignored (each copy counts).
            const rest = [...drawn];
            rest.splice(rest.indexOf(x), 1);
            const forced = rest.filter((y) => cannotCancel(s.player, y));
            const ignored = [...rest];
            for (const y of forced) ignored.splice(ignored.indexOf(y), 1);
            return option(x, `Resolve ${x.replaceAll("_", " ")}`, [
              eff("jacKeep", {
                data: { kept: [x, ...forced], canceled: ignored },
              }),
            ]);
          }),
        );
        break;
      }
      case "darkFuture": {
        // Dark Future: "Forced - At the end of your turn: Reveal 5 random
        // tokens from the chaos bag. If an [elder_sign] symbol is revealed,
        // discard Dark Future."
        e.code = "60403";
        const drawn = drawTokens(s, 5);
        log(
          s,
          `Dark Future reveals ${drawn.join(", ").replaceAll("_", " ")}.`,
          "bad",
        );
        nihilism(s, s.player, drawn);
        if (drawn.includes("elder_sign"))
          front(s, eff("removeThreat", { code: "60403" }));
        break;
      }
      case "pendulumName":
        choice(
          s,
          "Crystal Pendulum",
          "Name a number. If this test succeeds or fails by exactly that much, draw 1 card.",
          [0, 1, 2, 3, 4, 5].map((n) =>
            option(String(n), String(n), [
              eff("pendulumSet", { amount: n, target: e.target }),
            ]),
          ),
        );
        break;
      case "pendulumSet": {
        // The test waits in its player window until the choice is made.
        const t = s.queue.find((q) => q.kind === "resumeWindow")?.data
          ?.window as PlayerWindow | undefined;
        if (t?.test)
          (t.test.pendulum ||= []).push({ owner: e.target!, n: e.amount || 0 });
        break;
      }
      case "inspiration": {
        const trigger = e.data!.effect as Effect;
        const c = s.player.hand.find((x) => x.code === "60420");
        if (!c || !mayParticipate(s, s.player.code)) {
          front(s, trigger);
          break;
        }
        const pay = eff("payEvent", { id: c.id, amount: 0 });
        const finish = eff("finishLimbo", { data: { ids: [c.id] } });
        choice(
          s,
          "Eldritch Inspiration",
          `A token triggered an effect on ${card(e.code!).name}.`,
          [
            option("cancel", "Cancel this effect", [pay, finish]),
            option("repeat", "Resolve the effect twice", [
              pay,
              trigger,
              structuredClone(trigger),
              finish,
            ]),
            option("skip", "Resolve it once without playing a card", [trigger]),
          ],
        );
        break;
      }
      case "statueOffer": {
        const next = e.data?.next as Effect | undefined;
        const decline = next
          ? [{ ...next, data: { ...next.data, statueAsked: true } }]
          : [];
        const statues = readyStatues(s);
        if (!statues.length) {
          front(s, ...decline);
          break;
        }
        choice(
          s,
          card(statues[0].code).name,
          "Spend a charge to reveal two tokens and ignore one?",
          [
            ...statues.map((a) =>
              option(
                a.id,
                `Use ${card(a.code).name} · ${a.uses} charges left`,
                [
                  eff("statueSpend", {
                    id: a.id,
                    data: { ...e.data, source: a.code },
                  }),
                ],
              ),
            ),
            option("skip", "Decline", decline),
          ],
        );
        break;
      }
      case "statueSpend": {
        const a = readyStatues(s).find((x) => x.id === e.id);
        if (!a) break;
        useSupply(s, a);
        const jac = jacquelineFor(s);
        const normal = eff("statueReveal", { data: e.data });
        if (jac)
          choice(
            s,
            "Jacqueline Fine",
            `Reveal two additional tokens before choosing with ${card(a.code).name}?`,
            [
              option("use", "Reveal 4 and cancel tokens", [
                eff("statueReveal", { data: { ...e.data, jac: jac.code } }),
              ]),
              option("skip", "Reveal 2", [normal]),
            ],
          );
        else front(s, normal);
        break;
      }
      case "statueReveal": {
        const jac = e.data?.jac ? jacquelineFor(s) : undefined;
        if (jac) {
          const arbiter = jac.assets.find(
            (a) => a.code === "60402" && !a.exhausted,
          );
          if (jac.flags.jacqueline && arbiter) arbiter.exhausted = true;
          else jac.flags.jacqueline = true;
        }
        const drawn = drawTokens(s, jac ? 4 : 2);
        const select = (indices: number[]) =>
          eff("statueSelect", {
            data: {
              ...e.data,
              drawn,
              remaining: drawn.filter((_, i) => !indices.includes(i)),
            },
          });
        const options: Choice[] = [];
        if (jac) {
          for (let i = 0; i < drawn.length; i++) {
            if (cannotCancel(jac, drawn[i])) continue;
            if (drawn[i] === "auto_fail") {
              if (drawn.length > 1)
                options.push(
                  option("fail", "Cancel the auto-fail", [select([i])]),
                );
            } else if (drawn.length > 2) {
              for (let j = i + 1; j < drawn.length; j++) {
                if (drawn[j] === "auto_fail" || cannotCancel(jac, drawn[j]))
                  continue;
                options.push(
                  option(
                    `cancel:${i}:${j}`,
                    `Cancel ${drawn[i]} and ${drawn[j]}`.replaceAll("_", " "),
                    [select([i, j])],
                  ),
                );
              }
            }
          }
        }
        if (options.length)
          choice(
            s,
            "Jacqueline Fine",
            `Revealed ${drawn.join(", ").replaceAll("_", " ")}.`,
            options,
          );
        else front(s, select([]));
        break;
      }
      case "statueSelect": {
        const drawn = e.data!.drawn as string[];
        const remaining = e.data!.remaining as string[];
        const resolved = (kept: string[]) =>
          eff("statueKeep", { data: { ...e.data, kept } });
        const choices = remaining.flatMap((token, index) => {
          if (cannotCancel(s.player, token) || remaining.length < 2) return [];
          const kept = remaining.filter((_, i) => i !== index);
          return [
            option(
              `ignore:${index}`,
              `Resolve ${kept.join(" and ")}, ignore ${token}`.replaceAll(
                "_",
                " ",
              ),
              [resolved(kept)],
            ),
          ];
        });
        if (choices.length)
          choice(
            s,
            card(String(e.data!.source)).name,
            `Revealed ${drawn.join(", ").replaceAll("_", " ")}.`,
            choices,
          );
        else front(s, resolved(remaining));
        break;
      }
      case "statueKeep": {
        const drawn = e.data!.drawn as string[];
        const kept = e.data!.kept as string[];
        const ignored = [...drawn];
        for (const token of kept) ignored.splice(ignored.indexOf(token), 1);
        const next = e.data!.next as Effect | undefined;
        if (next) {
          front(s, { ...next, data: { ...next.data, tokens: kept } });
          nihilism(s, s.player, drawn);
        } else {
          const t = s.queue.find((q) => q.kind === "resumeTest")?.data
            ?.test as Test;
          if (t) {
            t.drawn = drawn;
            t.kept = kept;
          }
        }
        if (e.data?.source === C(68) && kept.some((x) => CHAOS_SYMBOLS.has(x)))
          front(s, eff("damage", { horror: 1, source: C(68) }));
        if (
          ignored.includes("elder_sign") &&
          printedInvestigator(s) === "60401"
        )
          front(s, eff("draw", { amount: 1 }));
        break;
      }
      case "recharge": {
        const targets = rechargeTargets(s);
        if (!targets.length) break;
        choice(
          s,
          "Recharge",
          "Choose a Spell or Relic at your location.",
          targets.map(({ p, a }) =>
            option(
              a.id,
              `${card(a.code).name} · ${card(p.code).name} · ${a.uses} charges`,
              [
                eff("rechargeToken", {
                  id: a.id,
                  target: p.code,
                  code: e.code,
                }),
              ],
            ),
          ),
        );
        break;
      }
      case "rechargeToken": {
        const tokens = mysticDraw(s, e);
        if (!tokens) break;
        const bad = tokens.some((x) => BAD_SYMBOLS.has(x));
        const amount = e.code === "03197" ? 3 : bad ? 1 : 4;
        log(s, `Recharge reveals ${tokens.join(", ").replaceAll("_", " ")}.`);
        if (e.code === "03197" && bad) discardAsset(s, e.id!);
        else
          front(
            s,
            mysticTrigger(
              s,
              e.code || "60429",
              eff("addCharges", { id: e.id, amount, actor: e.target }),
            ),
          );
        break;
      }
      case "addCharges": {
        const a = asset(s, e.id);
        if (a) {
          a.uses += e.amount!;
          log(s, `Recharge adds ${e.amount} to ${card(a.code).name}.`, "good");
        }
        break;
      }
      case "astralToken": {
        // Astral Travel: "If you reveal a [skull], [cultist], [tablet],
        // [elder_thing], or [auto_fail] symbol, you must discard an Item or
        // Ally asset you control (if you cannot, take 1 damage)."
        const tokens = mysticDraw(s, e);
        if (!tokens) break;
        log(
          s,
          `Astral Travel reveals ${tokens.join(", ").replaceAll("_", " ")}.`,
        );
        if (tokens.some((x) => BAD_SYMBOLS.has(x)))
          front(s, mysticTrigger(s, "60413", eff("astralLoss")));
        break;
      }
      case "astralLoss": {
        const lose = s.player.assets.filter(
          (a) => hasTrait(a.code, "Item") || hasTrait(a.code, "Ally"),
        );
        if (!lose.length)
          front(s, eff("damage", { damage: 1, source: "60413" }));
        else
          choice(
            s,
            "Astral Travel",
            "Discard an Item or Ally asset you control.",
            lose.map((a) =>
              option(a.id, card(a.code).name, [
                eff("discardAsset", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "gazeToken": {
        // Hypnotic Gaze: "If it has a [skull], [cultist], [tablet],
        // [elder_thing], or [auto_fail] symbol, deal the attacking enemy's
        // damage to itself."
        const en = activeEnemy(s, e.id);
        if (!e.data?.token) {
          front(s, eff("houseReveal", { data: { next: e } }));
          break;
        }
        const tokens = [String(e.data.token)];
        log(
          s,
          `Hypnotic Gaze reveals ${tokens.join(", ").replaceAll("_", " ")}.`,
        );
        if (en && tokens.some((x) => BAD_SYMBOLS.has(x)) && !immune(en.code))
          front(
            s,
            mysticTrigger(
              s,
              e.code || "60414",
              eff("gazeDamage", { id: en.id, code: e.code }),
            ),
          );
        break;
      }
      case "gazeDamage": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        const damage = card(en.code).enemy_damage || 0;
        const horror = card(en.code).enemy_horror || 0;
        const hit = (amount: number) =>
          eff("enemyDamage", { id: en.id, amount, code: e.code });
        if (e.code === "60423" && damage !== horror)
          choice(
            s,
            "Hypnotic Gaze",
            "Use the enemy’s printed damage or horror.",
            [
              option("damage", `Deal ${damage} damage`, [hit(damage)]),
              option("horror", `Deal ${horror} damage`, [hit(horror)]),
            ],
          );
        else front(s, hit(damage));
        break;
      }
      case "fatesToken": {
        // Parallel Fates: reorder the top four unless the symbol forces a shuffle.
        const top = inspectEncounters(s, 4);
        const tokens = mysticDraw(s, e);
        if (!tokens) break;
        log(
          s,
          `Parallel Fates looks at ${top.map((c) => card(c).name).join(", ")} and reveals ${tokens.join(", ").replaceAll("_", " ")}.`,
        );
        if (tokens.some((x) => BAD_SYMBOLS.has(x))) {
          front(s, mysticTrigger(s, "60415", eff("fatesShuffle")));
        } else if (new Set(top).size > 1)
          front(
            s,
            eff("orderEncounters", {
              title: "Parallel Fates",
              data: { rest: top, placed: [] },
            }),
          );
        break;
      }
      case "fatesShuffle":
        shuffle(s, s.encounterDeck);
        log(s, "Parallel Fates shuffles the encounter deck.");
        break;
      case "raTokens": {
        // Voice of Ra: "Reveal 3 random tokens. For each [skull], [cultist],
        // [tablet], [elder_thing], or [auto_fail] symbol revealed, gain an
        // additional 2 resources."
        const drawn = drawTokens(s, 3);
        const bad = drawn.filter((x) => BAD_SYMBOLS.has(x)).length;
        nihilism(s, s.player, drawn);
        log(s, `Voice of Ra reveals ${drawn.join(", ").replaceAll("_", " ")}.`);
        if (bad)
          front(s, mysticTrigger(s, "60416", eff("gain", { amount: 2 * bad })));
        break;
      }
      case "stellaSign": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended) break;
        choice(
          s,
          "Stella’s elder sign",
          "Keep +1, or fail this test automatically to heal 1 damage and 1 horror?",
          [
            option("keep", "Keep +1", []),
            option("fail", "Fail automatically · heal 1 damage and 1 horror", [
              eff("stellaFail"),
            ]),
          ],
        );
        break;
      }
      case "stellaFail": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (suspended) {
          const t = suspended.data!.test as Test;
          t.autoFail = true;
          t.stellaSign = true;
        }
        break;
      }
      case "stella":
        if (s.player.flags.stella) break;
        choice(
          s,
          "Stella Clark",
          "You failed. Take an additional action during your turn this round?",
          [
            option("yes", "Take an additional action", [eff("stellaAction")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "stellaAction":
        s.player.flags.stella = true;
        if (ownTurn(s)) s.player.actions++;
        else s.player.flags.stellaLater = true;
        log(
          s,
          "Stella Clark may take an additional action this round.",
          "good",
        );
        break;
      case "lucky3": {
        const c = playableEvents(s.player).find((x) => x.code === "60528");
        const pending = pendingFailure(s);
        if (!c || !pending || !mayParticipate(s, s.player.code)) break;
        choice(
          s,
          "Lucky!",
          `${card(pending.actor).name} would fail. Play Lucky! (3) for +3 and a card draw?`,
          [
            option("play", "Give +3 and draw a card", [
              eff("payEvent", { id: c.id }),
              eff("luckyBoost", { amount: 3 }),
              eff("draw", { actor: pending.actor }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              eff("lucky3"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "luckyBoost": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (suspended) (suspended.data!.test as Test).bonus += e.amount!;
        break;
      }
      case "scrapeBy": {
        const c = playableEvents(s.player).find((x) => x.code === C(82));
        const pending = pendingFailure(s);
        if (
          !c ||
          !pending ||
          s.player.resources < 1 ||
          !pending.t.tokens.some((x) => x !== "auto_fail")
        )
          break;
        const symbol = pending.t.tokens.some((x) => CHAOS_SYMBOLS.has(x));
        choice(
          s,
          "Scrape By",
          `Spend 1 resource to succeed by 0${symbol ? " and take 1 horror" : ""}?`,
          [
            option("play", "Succeed by 0", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("scrapeSuccess"),
              ...(symbol ? [eff("damage", { horror: 1, source: C(82) })] : []),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "scrapeSuccess": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (suspended) (suspended.data!.test as Test).scrapedBy = true;
        break;
      }
      case "granny": {
        const a = asset(s, e.id);
        if (
          !a ||
          a.exhausted ||
          !pendingFailure(s) ||
          !mayParticipate(s, s.player.code)
        )
          break;
        const upgraded = a.code === "60527";
        choice(
          s,
          upgraded ? "Granny Orne (3)" : "Granny Orne",
          upgraded
            ? "Exhaust Granny Orne to change the investigator’s skill value?"
            : "The test would fail. Exhaust Granny Orne to make it fail by 1 less or 1 more?",
          [
            option("less", upgraded ? "+1 skill value" : "Fail by 1 less", [
              eff("grannyShift", { id: a.id, amount: 1 }),
            ]),
            option("more", upgraded ? "−1 skill value" : "Fail by 1 more", [
              eff("grannyShift", { id: a.id, amount: -1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "grannyShift": {
        const a = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!a || !suspended) break;
        a.exhausted = true;
        const t = suspended.data!.test as Test;
        if (a.code === "60527") t.bonus += e.amount || 0;
        else t.marginShift = (t.marginShift || 0) + (e.amount || 0);
        break;
      }
      case "grimm": {
        const a = asset(s, e.id);
        const who = survivors(s).find((p) => p.code === e.target);
        if (!a || a.exhausted || a.uses <= 0 || !who) break;
        choice(
          s,
          "Grimm's Fairy Tales",
          `Exhaust and spend 1 secret to heal 1 horror from ${card(who.code).name}?`,
          [
            option("heal", "Heal 1 horror", [
              eff("exhaust", { id: a.id }),
              eff("supply", { id: a.id }),
              eff("heal", { actor: who.code, horror: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "grit": {
        const c = playableEvents(s.player).find((x) => x.code === "60515");
        if (!c || s.player.resources < 1) break;
        choice(
          s,
          "Grit Your Teeth",
          "Play Grit Your Teeth (1 resource) for +1 to each skill for the rest of the round?",
          [
            option("play", "Play Grit Your Teeth", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("gritAdd"),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // Another copy may answer the same failure.
              eff("grit"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "dumbLuck": {
        const cards = playableEvents(s.player).filter(
          (c, i, hand) =>
            (c.code === "60525" ||
              (c.code === "60514" && (e.amount || 0) <= 2)) &&
            hand.findIndex((x) => x.code === c.code) === i,
        );
        const en = activeEnemy(s, e.id);
        if (
          !cards.length ||
          !en ||
          en.owner ||
          hasTrait(en.code, "Elite") ||
          s.player.resources < 2
        )
          break;
        choice(
          s,
          "Dumb Luck",
          `Pay 2 resources to put ${card(en.code).name} back in the encounter deck?`,
          [
            ...cards.map((c) =>
              option(
                c.code === "60525" ? "bottom" : "play",
                c.code === "60525"
                  ? "Dumb Luck (2) · put on bottom"
                  : "Dumb Luck · put on top",
                [
                  eff("payEvent", { id: c.id, amount: 2 }),
                  eff("toEncounterTop", {
                    id: en.id,
                    data: { bottom: c.code === "60525" },
                  }),
                  eff("finishLimbo", { data: { ids: [c.id] } }),
                ],
              ),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "gritAdd":
        s.player.flags.grit = Number(s.player.flags.grit || 0) + 1;
        break;
      case "toEncounterTop": {
        const en = activeEnemy(s, e.id);
        if (!en) break;
        s.enemies = s.enemies.filter((x) => x.id !== en.id);
        if (e.data?.bottom) s.encounterDeck.push(en.code);
        else s.encounterDeck.unshift(en.code);
        log(
          s,
          `${card(en.code).name} is placed ${e.data?.bottom ? "at the bottom" : "on top"} of the encounter deck.`,
          "good",
        );
        break;
      }
      case "oops": {
        const c = playableEvents(s.player).find(
          (x) =>
            [F.oops, "60518"].includes(x.code) &&
            canPayWindow(s, s.player, x.code, 2),
        );
        const others = s.enemies.filter(
          (en) =>
            en.id !== e.id &&
            en.location === s.player.location &&
            !immune(en.code),
        );
        if (!c || !others.length) break;
        choice(
          s,
          "Oops!",
          `Play Oops! (2 resources) to deal ${e.amount} damage to a different enemy here?`,
          [
            ...others.map((en) =>
              option(en.id, `${card(en.code).name}`, [
                eff("payEvent", { id: c.id, amount: 2 }),
                eff("enemyDamage", { id: en.id, amount: e.amount || 1 }),
                eff("finishLimbo", { data: { ids: [c.id] } }),
              ]),
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "liveLearn": {
        const c = playableEvents(s.player).find((x) => x.code === "60516");
        const t = e.data?.test as Test | undefined;
        if (!c || !t || !retestLegal(s, t)) break;
        choice(
          s,
          "Live and Learn",
          "You failed. Play Live and Learn to attempt that test again with +2?",
          [
            option("play", "Play Live and Learn", [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("retestStart", { amount: 2, data: { test: t } }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "willCancelNow":
        s.encounterDiscard.push(e.code!);
        log(s, `A Test of Will cancels ${card(e.code!).name}.`, "good");
        break;
      case "exileEvent": {
        const c =
          s.limbo?.find(
            (item) => item.id === e.id && item.owner === s.player.code,
          ) || s.player.discard.find((item) => item.id === e.id);
        if (!c || !["60523", F.flare, V.luck, V.will].includes(c.code)) break;
        s.limbo = s.limbo?.filter((item) => item.id !== c.id);
        s.player.discard = s.player.discard.filter((item) => item.id !== c.id);
        exile(s, s.player, c);
        break;
      }
      case "testOfWill": {
        // A Test of Will: "Test [willpower] (3). If you succeed, cancel that
        // card's revelation effect."
        const will = testStart(
          s,
          "treachery",
          "willpower",
          3,
          "A Test of Will",
          e.code,
          e.source || "60513",
        );
        if (e.id) will.eventId = e.id;
        break;
      }
      case "chainsawFail": {
        const a = asset(s, e.id);
        const foe = activeEnemy(s, e.target);
        const choices = [
          ...(a
            ? [
                option("supply", "Place 1 supply on Chainsaw", [
                  eff("chainsawSupply", { id: a.id }),
                ]),
              ]
            : []),
          ...(foe && !immune(foe.code)
            ? [
                option("damage", `Deal 1 damage to ${card(foe.code).name}`, [
                  eff("enemyDamage", { id: foe.id }),
                ]),
              ]
            : []),
        ];
        if (choices.length === 1) front(s, ...choices[0].effects);
        else if (choices.length)
          choice(s, "Chainsaw", "The attack failed. Choose a result.", choices);
        break;
      }
      case "chainsawSupply": {
        const a = asset(s, e.id);
        if (a?.code === "60529") a.uses++;
        break;
      }
      case "derringerAmmo": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          if (a.code === "60522") s.player.flags[`derringer_${a.id}`] = true;
          log(s, ".18 Derringer gets 1 ammo back.");
        }
        break;
      }
      case "reload": {
        // Stock Ammo Reload: "Place 5 ammo, divided as you choose, among
        // Firearm assets you control."
        e.code = "60175";
        const guns = s.player.assets.filter((a) => isFirearm(a.code));
        const left = e.amount || 0;
        if (!guns.length || left <= 0) break;
        if (guns.length === 1) {
          guns[0].uses += left;
          log(
            s,
            `Stock Ammo Reload: ${card(guns[0].code).name} gains ${left} ammo.`,
            "good",
          );
          break;
        }
        choice(
          s,
          "Stock Ammo Reload",
          `Place 1 ammo (${left} left).`,
          guns.map((g) =>
            option(g.id, `${card(g.code).name} · ${g.uses} ammo`, [
              eff("addAmmoTo", { id: g.id }),
              eff("reload", { amount: left - 1 }),
            ]),
          ),
        );
        break;
      }
      case "addAmmoTo": {
        const a = asset(s, e.id);
        if (a) a.uses++;
        break;
      }
      case "thompson": {
        const gun = asset(s, e.id);
        const targets = s.enemies.filter(
          (en) =>
            en.location === s.player.location && (!en.aloof || en.engaged),
        );
        if (!gun || gun.uses <= 0 || !targets.length) break;
        choice(
          s,
          "Thompson Submachine Gun",
          "Spend 1 ammo to fight again, +1 damage?",
          [
            ...targets.map((en) =>
              option(
                en.id,
                `Fire at ${card(en.code).name} · ${gun.uses} ammo`,
                [eff("thompsonShot", { id: gun.id, target: en.id })],
              ),
            ),
            option("skip", "Hold fire", []),
          ],
        );
        break;
      }
      case "thompsonShot": {
        const gun = asset(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!gun || gun.uses <= 0 || !en) break;
        gun.uses--;
        const test = testStart(
          s,
          "fight",
          "combat",
          enemyFight(s, en),
          `Fight ${card(en.code).name} · again`,
          en.id,
          gun.id,
          0,
        );
        test.variant = "thompson2";
        break;
      }
      case "sherman": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Detective Sherman",
          "Exhaust Detective Sherman to discover 1 clue at your location?",
          [
            option("clue", "Exhaust · discover 1 clue", [
              eff("exhaust", { id: a.id }),
              eff("discover", { amount: 1 }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "ringBoost": {
        e.code = "60360";
        const ring = asset(s, e.id);
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!ring || !suspended) break;
        ring.uses--;
        ring.exhausted = true;
        (suspended.data!.test as Test).bonus += 2;
        log(s, "Extravagant Ring: +2 skill value for this test.");
        break;
      }
      case "unaware": {
        e.code = "60356";
        s.player.flags.unaware = true;
        resetEncounter(s);
        const top = s.encounterDeck[0];
        if (!top) break;
        front(
          s,
          eff("encounter"),
          ...(card(top).type_code === "enemy"
            ? [eff("removeThreat", { code: "60356" })]
            : []),
        );
        break;
      }
      case "marcus":
        e.code = asset(s, e.id)?.code || "60362";
        if (asset(s, e.id))
          front(
            s,
            eff("applyDamage", {
              source: e.code,
              data: { allocations: { [e.id!]: { damage: 0, horror: 1 } } },
            }),
          );
        break;
      case "caneEvade": {
        const cane = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (
          cane &&
          !cane.exhausted &&
          en &&
          !immune(en.code) &&
          !card(en.code).traits?.includes("Elite")
        )
          choice(
            s,
            "Polished Cane",
            `You succeeded by 2 or more. Exhaust Polished Cane to automatically evade ${card(en.code).name}?`,
            [
              option("evade", "Exhaust · evade", [
                eff("exhaust", { id: cane.id }),
                eff("evadeEnemy", { id: en.id }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "sweepMove":
        if ((e.amount || 0) > 0 && location(s).clues === 0)
          choice(
            s,
            "Clean Sweep",
            "You discovered the last clue at your location. You may move to a connecting location.",
            [
              ...moveDestinations(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Stay here", []),
            ],
          );
        break;
      case "noses": {
        // Right Under Their Noses: "Discover 1 clue at your location (if you
        // succeeded by 2 or more, you may discover 1 clue at a connecting
        // location, instead)." The level 3 copy discovers it "as well".
        if (s.player.resources < 2) break;
        const c = playableEvents(s.player).find((c) => c.code === "60368");
        const c3 = playableEvents(s.player).find((c) => c.code === "60382");
        if (!c && !c3) break;
        const here = location(s).clues > 0;
        const nearby =
          (e.amount || 0) >= 2
            ? availableConnections(s).filter((l) => {
                const at = s.locations.find((x) => x.code === l)!;
                return at.revealed && at.clues > 0;
              })
            : [];
        const play = (id: string, targets: string[]) => [
          eff("payEvent", { id, amount: 2 }),
          ...targets.map((target) => eff("discover", { amount: 1, target })),
          eff("finishLimbo", { data: { ids: [id] } }),
          eff("noses", { amount: e.amount }),
        ];
        const options = [
          ...(c && here
            ? [
                option(
                  "here",
                  "Play · discover 1 clue here",
                  play(c.id, [s.player.location]),
                ),
              ]
            : []),
          ...(c
            ? nearby.map((l) =>
                option(
                  l,
                  `Play · discover 1 clue at ${card(l).name}`,
                  play(c.id, [l]),
                ),
              )
            : []),
          ...(c3 && here
            ? [
                option(
                  "x-here",
                  "Play (3) · discover 1 clue here",
                  play(c3.id, [s.player.location]),
                ),
              ]
            : []),
          ...(c3
            ? nearby.map((l) =>
                option(
                  `x-${l}`,
                  `Play (3) · discover 1 clue ${here ? "here and " : ""}at ${card(l).name}`,
                  play(c3.id, [s.player.location, l]),
                ),
              )
            : []),
        ];
        if (!options.length) break;
        choice(
          s,
          "Right Under Their Noses",
          "You evaded an enemy. Pay 2 resources to discover 1 clue at your location; if you succeeded by 2 or more, at a connecting location instead (level 0) or as well (level 3).",
          [...options, option("skip", "Decline", [])],
        );
        break;
      }
      case "dues": {
        e.code = "60365";
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const x = enemyHealth(s, en) - en.damage;
        spend(s, x);
        en.engaged = false;
        delete en.engagedWith;
        en.aloof = true;
        delete en.hidingSpot;
        log(
          s,
          `Pay Your Dues: ${x} resource${x === 1 ? "" : "s"}. ${card(en.code).name} disengages and is aloof until the end of the round.`,
        );
        front(s, eff("discover", { amount: 1 }));
        break;
      }
      case "grapevineMove": {
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const destination = e.source || en.location;
        if (s.player.location === destination) {
          front(s, eff("engageEnemy", { id: en.id }));
          break;
        }
        const steps = shortestSteps(s, destination, 0, true);
        const next = (target: string) => [
          eff("move", { target }),
          eff("grapevineMove", { target: e.target, source: destination }),
        ];
        if (steps.length === 1) front(s, ...next(steps[0]));
        else if (steps.length)
          choice(
            s,
            "The Grapevine",
            "Choose a shortest path toward the enemy.",
            steps.map((to) => option(to, card(to).name, next(to))),
          );
        break;
      }
      case "engageEnemy": {
        const en = activeEnemy(s, e.id);
        if (en && en.location === s.player.location) {
          engageEnemy(s, en, s.player.code);
          log(s, `Engaged ${card(en.code).name}.`);
        }
        break;
      }
      // ——— Carolyn Fern's deck ———
      case "carolyn":
        if (printedInvestigator(s) === "60251" && !s.player.flags.carolyn)
          choice(
            s,
            "Carolyn Fern",
            "After you heal horror from an investigator or Ally asset, you may discover 1 clue at your location (once per round).",
            [
              option("discover", "Discover 1 clue", [
                eff("flag", { source: "carolyn" }),
                eff("discover", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "carolynSign": {
        e.code = "60251";
        // "Heal 1 horror from an investigator at your location."
        const hurt = survivors(s).filter(
          (p) => p.location === s.player.location && p.horror > 0,
        );
        if (hurt.length === 1)
          front(s, eff("healTarget", { target: hurt[0].code, amount: 1 }));
        else if (hurt.length > 1)
          choice(
            s,
            "Carolyn’s elder sign",
            "Heal 1 horror from an investigator at your location.",
            hurt.map((p) =>
              option(p.code, `${card(p.code).name} · ${p.horror} horror`, [
                eff("healTarget", { target: p.code, amount: 1 }),
              ]),
            ),
          );
        break;
      }
      case "privatePractice": {
        const a = asset(s, e.id);
        if (a && !a.exhausted)
          choice(
            s,
            "Private Practice",
            "After you heal horror, exhaust Private Practice to gain 1 resource.",
            [
              option("gain", "Exhaust · gain 1 resource", [
                eff("exhaust", { id: a.id }),
                eff("gain", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "psychBoost": {
        const a = asset(s, e.id),
          who = party(s).find((p) => p.code === e.target);
        if (a && !a.exhausted && who && who.status === "active")
          choice(
            s,
            "Experimental Psychology",
            `Exhaust Experimental Psychology: ${card(who.code).name} gets +2 skill value to their next skill test this round.`,
            [
              option("boost", `Exhaust · +2 for ${card(who.code).name}`, [
                eff("exhaust", { id: a.id }),
                eff("psychFlag", { target: who.code }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "psychFlag": {
        const who = party(s).find((p) => p.code === e.target);
        if (who) who.flags.psych = Number(who.flags.psych || 0) + 2;
        break;
      }
      case "psychHeal":
        e.code = "60252";
        chooseHorrorTarget(
          s,
          "Experimental Psychology",
          "Heal 1 horror from an investigator or Ally asset at your location.",
          (target) => [eff("healTarget", { target, amount: 1 })],
        );
        break;
      case "webHorror": {
        e.code = "60253";
        const total = Number(s.player.flags.game_web || 0) + (e.amount || 0);
        log(
          s,
          `${e.amount} horror is placed on Unbroken Web (${Math.min(total, 4)} of 4). The clues stay where they are.`,
        );
        if (total >= 4) {
          delete s.player.flags.game_web;
          log(s, "Unbroken Web has 4 horror on it and is discarded.", "good");
          front(s, eff("removeThreat", { code: "60253" }));
        } else s.player.flags.game_web = total;
        break;
      }
      case "curiosity":
        if ((e.amount || 0) > 0)
          choice(
            s,
            "Lethal Curiosity",
            `${e.amount} point${e.amount === 1 ? "" : "s"} failed. Choose for each point.`,
            [
              option("damage", "Take 1 damage", [
                eff("damage", { damage: 1, source: "60254" }),
                eff("curiosity", { amount: e.amount! - 1 }),
              ]),
              ...(s.player.clues > 0
                ? [
                    option("clue", "Place 1 of your clues on your location", [
                      eff("dropClue"),
                      eff("curiosity", { amount: e.amount! - 1 }),
                    ]),
                  ]
                : []),
            ],
          );
        break;
      case "chronicleClue":
        if ((s.locations.find((l) => l.code === e.target)?.clues || 0) > 0)
          choice(
            s,
            "Dreamer’s Chronicle",
            "You succeeded. You may take 1 horror to discover 1 additional clue at your location.",
            [
              option("horror", "Take 1 horror · discover 1 more clue", [
                eff("damage", { horror: 1, source: "60255" }),
                eff("discover", { amount: 1, target: e.target }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "occultTarget": {
        const hurt = survivors(s).filter(
          (p) => p.location === s.player.location && p.horror > 0,
        );
        const heal = (code: string) => [
          eff("healTarget", {
            target: code,
            amount: 2,
            data: { then: [eff("occultTest", { actor: s.player.code })] },
          }),
        ];
        if (hurt.length === 1) front(s, ...heal(hurt[0].code));
        else if (hurt.length > 1)
          choice(
            s,
            "Occult Records",
            "Heal 2 horror from an investigator at your location. Then test willpower (2); if you fail, discard 1 card at random from your hand.",
            hurt.map((p) =>
              option(
                p.code,
                `${card(p.code).name} · ${p.horror} horror`,
                heal(p.code),
              ),
            ),
          );
        break;
      }
      case "occultTest":
        testStart(
          s,
          "ability",
          "willpower",
          2,
          "Occult Records",
          undefined,
          "60256",
        );
        break;
      case "studentHeal":
        e.code = "60258";
        chooseHorrorTarget(
          s,
          "Psychology Student",
          "After you play Psychology Student, you may heal 2 horror from an investigator or Ally asset at your location.",
          (target) => [eff("healTarget", { target, amount: 2 })],
          true,
        );
        break;
      case "scrollTarget": {
        const targets = horrorTargets(s, false);
        const end = eff("scrollEnd", { id: e.id });
        const deal = (target: string) => [eff("scrollHorror", { target }), end];
        if (targets.length === 1) front(s, ...deal(targets[0].id));
        else
          choice(
            s,
            "Scroll of the Pharaohs",
            "Deal 1 horror to an investigator or Ally asset at your location.",
            targets.map((t) =>
              option(t.id, `${t.label} · ${t.horror} horror`, deal(t.id)),
            ),
          );
        break;
      }
      case "scrollHorror":
        e.code = "60259";
        if (party(s).some((p) => p.code === e.target))
          front(
            s,
            eff("damage", { actor: e.target, horror: 1, source: "60259" }),
          );
        else
          front(
            s,
            eff("applyDamage", {
              source: "60259",
              data: { allocations: { [e.target!]: { damage: 0, horror: 1 } } },
            }),
          );
        break;
      case "scrollEnd": {
        e.code = "60259";
        const a = asset(s, e.id);
        if (a && a.uses <= 0) {
          discardAsset(s, a.id);
          const note = PHARAOHS_NOTE;
          if (!s.campaign.notes.includes(note)) s.campaign.notes.push(note);
          log(s, `The last secret is spent. ${note}`, "story");
          draw(s, 3);
        }
        break;
      }
      case "archivistSearch":
        e.code = "60260";
        choice(
          s,
          "University Archivist",
          "After University Archivist enters play, you may search the top 6 cards of your deck for a Tome asset and add it to your hand. Your deck is then shuffled.",
          [
            option("search", "Search the top 6 cards", [
              eff("searchFind", {
                code: "60260",
                data: { trait: "Tome", type: "asset" },
              }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "searchFind": {
        const trait = String(e.data?.trait),
          traits = trait.split("|"),
          type = e.data?.type as string | undefined,
          drawn = !!e.data?.draw;
        const top = Number(e.data?.top || 6);
        const found = s.player.deck
          .slice(0, top)
          .filter(
            (c) =>
              traits.some((x) => hasTrait(c.code, x)) &&
              (!type || card(c.code).type_code === type),
          );
        const label = `${traits.join(" or ")} ${type || "card"}`;
        if (found.length)
          choice(
            s,
            e.code === "60127"
              ? "Boxing Gloves (3)"
              : e.code === "60223"
                ? "Whitton Greene (2)"
                : card(e.code!).name,
            `Choose a ${label} from the top ${top} cards of your deck. Your deck is then shuffled.`,
            [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
              option(
                c.id,
                card(c.code).name,
                [eff(drawn ? "searchDraw" : "takeSearch", { id: c.id })],
                card(c.code).subname,
              ),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(s, `No ${label} in the top ${top} cards. Shuffle the deck.`);
        }
        break;
      }
      case "searchDraw": {
        const c = s.player.deck.find((c) => c.id === e.id);
        s.player.deck = s.player.deck.filter((c) => c.id !== e.id);
        shuffle(s, s.player.deck);
        if (c) receiveDraw(s, [c]);
        break;
      }
      case "replenishTome": {
        const tomes = survivors(s)
          .filter((p) => p.location === s.player.location)
          .flatMap((p) => p.assets)
          .filter(
            (a) => hasTrait(a.code, "Tome") && a.uses < printedUses(a.code),
          );
        const fill = (id: string) => [eff("replenish", { id })];
        if (tomes.length === 1) front(s, ...fill(tomes[0].id));
        else if (tomes.length > 1)
          choice(
            s,
            "Literary Analysis",
            "Replenish 1 secret on a Tome asset at your location.",
            tomes.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} of ${printedUses(a.code)}`,
                fill(a.id),
              ),
            ),
          );
        break;
      }
      case "replenish": {
        const a = party(s)
          .flatMap((p) => p.assets)
          .find((a) => a.id === e.id);
        if (a && a.uses < printedUses(a.code)) {
          a.uses++;
          log(
            s,
            `Literary Analysis replenishes 1 secret on ${card(a.code).name}.`,
          );
        }
        break;
      }
      case "eventFight": {
        const en = activeEnemy(s, e.target);
        // Guerrilla Tactics may target an enemy at a connecting location.
        if (
          !en ||
          (en.location !== s.player.location &&
            !(
              ["60564", "60576"].includes(e.source || "") &&
              availableConnections(s).includes(en.location)
            ))
        )
          break;
        const test = testStart(
          s,
          "fight",
          e.skill || "combat",
          enemyFight(s, en),
          `Fight ${card(en.code).name}`,
          en.id,
          e.source,
          e.amount || 0,
          !!e.data?.autoSuccess,
        );
        test.extraDamage = Number(e.data?.extra || 0);
        // Cheap Shot: "Add your [agility] value to your skill value."
        if (e.data?.added) test.addedSkill = e.data.added as Skill;
        if (e.data?.eventId) test.eventId = e.data.eventId as string;
        if (e.data?.second) test.variant = "second";
        break;
      }
      case "chooseFightTarget": {
        const here = eventFightTargets(s);
        const fight = (id: string) => [
          eff("eventFight", {
            target: id,
            source: e.source,
            skill: e.skill,
            amount: e.amount,
            data: e.data,
          }),
        ];
        if (here.length === 1) front(s, ...fight(here[0].id));
        else if (here.length > 1)
          choice(
            s,
            e.source === "60132" ? "One-Two Punch (5)" : card(e.source!).name,
            "Choose an enemy at your location to attack.",
            here.map((en) => option(en.id, card(en.code).name, fight(en.id))),
          );
        break;
      }
      case "truthsCost": {
        e.code = "60266";
        const paid = (e.data?.ids as string[]) || [];
        const fight = eff("chooseFightTarget", {
          source: "60266",
          skill: "combat",
          amount: 2 * paid.length,
          data: { extra: paid.length },
        });
        const cards = discardable(s);
        if (paid.length >= 2 || !cards.length) {
          front(s, fight);
          break;
        }
        choice(
          s,
          "Insidious Truths",
          `As an additional cost you may discard up to 2 cards from your hand. ${paid.length} discarded: +${2 * paid.length} combat and +${paid.length} damage.`,
          [
            ...cards.map((c) =>
              option(c.id, `Discard ${card(c.code).name}`, [
                eff("discard", { id: c.id }),
                eff("truthsCost", { data: { ids: [...paid, c.id] } }),
              ]),
            ),
            option(
              "done",
              paid.length
                ? `Attack with +${2 * paid.length} combat`
                : "Attack without discarding",
              [fight],
            ),
          ],
        );
        break;
      }
      case "deEscalate": {
        const en = activeEnemy(s, e.target);
        if (!en) break;
        const amount = card(en.code).enemy_horror || 0;
        if (amount)
          front(s, eff("healTarget", { target: s.player.code, amount }));
        else
          log(s, `${card(en.code).name} has no horror value: nothing to heal.`);
        break;
      }
      case "psychoReveal": {
        const who = s.player;
        const top = who.deck.slice(0, 3);
        log(
          s,
          top.length
            ? `Psychoanalysis reveals the top of ${card(who.code).name}’s deck: ${top.map((c) => card(c.code).name).join(", ")}.`
            : `${card(who.code).name}’s deck is empty: nothing is revealed.`,
        );
        const ids = top.map((c) => c.id);
        choice(
          s,
          "Psychoanalysis",
          `${card(who.code).name} chooses: draw 1 revealed card and shuffle the rest into the deck, or heal 2 horror and return the revealed cards to the top of the deck in any order.`,
          [
            ...[...new Map(top.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, `Draw ${card(c.code).name} · shuffle the rest`, [
                eff("searchDraw", { id: c.id }),
              ]),
            ),
            option(
              "heal",
              "Heal 2 horror · return the cards in any order",
              [
                eff("healTarget", {
                  actor: String(e.source),
                  target: who.code,
                  amount: 2,
                  data: {
                    then: [
                      eff("psychoOrder", {
                        actor: who.code,
                        data: { ids, placed: [] },
                      }),
                    ],
                  },
                }),
              ],
              `${who.horror} horror now`,
            ),
          ],
        );
        break;
      }
      case "psychoOrder": {
        const ids = (e.data?.ids as string[]).filter((id) =>
          s.player.deck.some((c) => c.id === id),
        );
        const placed = (e.data?.placed as string[]) || [];
        const left = ids.filter((id) => !placed.includes(id));
        if (left.length <= 1) {
          const order = [...placed, ...left];
          const moved = order.map((id) =>
            s.player.deck.find((c) => c.id === id)!,
          );
          s.player.deck = [
            ...moved,
            ...s.player.deck.filter((c) => !order.includes(c.id)),
          ];
          if (order.length)
            log(s, "The revealed cards return to the top of the deck.");
          break;
        }
        choice(
          s,
          "Psychoanalysis",
          `Choose the card to place ${placed.length ? "next" : "on top of the deck"}.`,
          left.map((id) => {
            const c = s.player.deck.find((c) => c.id === id)!;
            return option(id, card(c.code).name, [
              eff("psychoOrder", { data: { ids, placed: [...placed, id] } }),
            ]);
          }),
        );
        break;
      }
      // ——— Tommy Muldoon's deck ———
      case "looseCannon": {
        e.code = "60153";
        const firearms = s.player.assets.filter((a) => isFirearm(a.code));
        const lost = Math.min(5, s.player.resources);
        const choices: Choice[] = [];
        if (firearms.length)
          choices.push(
            option(
              "firearms",
              `Discard ${firearms.map((a) => card(a.code).name).join(" and ")}`,
              firearms.map((a) => eff("discardAsset", { id: a.id })),
              "Each Firearm asset you control",
            ),
          );
        if (lost > 0)
          choices.push(
            option(
              "resources",
              `Lose ${lost} resource${lost === 1 ? "" : "s"}`,
              [eff("gain", { amount: -lost })],
              lost < 5 ? "You have fewer than 5: lose them all" : undefined,
            ),
          );
        if (choices.length)
          choice(
            s,
            "Loose Cannon",
            "You must either discard each Firearm asset you control or lose 5 resources.",
            choices,
          );
        else
          log(
            s,
            "Loose Cannon: there is no Firearm asset to discard and no resource to lose.",
          );
        break;
      }
      case "tommyBegin": {
        // The chosen cost is paid, then the action is spent: attacks of
        // opportunity come before the Firearm enters play.
        const c = handCard(s, e.id);
        const byResource = e.source === "resource";
        const paid = byResource ? undefined : asset(s, e.source);
        if (
          !c ||
          !isFirearm(c.code) ||
          s.player.actions < 1 ||
          (!byResource && !isFirearm(paid?.code || "")) ||
          s.player.resources < (card(c.code).cost || 0) + (byResource ? 1 : 0)
        )
          break;
        if (paid) discardAsset(s, paid.id);
        else spend(s, 1);
        actionCost(s, 1, false);
        enqueue(s, eff("perform", { title: "tommy", target: c.id }));
        break;
      }
      case "tommySign": {
        e.code = "60151";
        const loaded = s.player.assets.filter(
          (a) => usesKind(a.code) === "ammo",
        );
        if (loaded.length === 1) front(s, eff("addAmmo", { id: loaded[0].id }));
        else if (loaded.length > 1)
          choice(
            s,
            "Tommy’s elder sign",
            "Place 1 ammo on an asset you control with uses (ammo).",
            loaded.map((a) =>
              option(a.id, `${card(a.code).name} · ${a.uses} ammo`, [
                eff("addAmmo", { id: a.id }),
              ]),
            ),
          );
        break;
      }
      case "addAmmo": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          log(s, `Tommy’s elder sign places 1 ammo on ${card(a.code).name}.`);
        }
        break;
      }
      case "beckyAim": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || !en) break;
        choice(
          s,
          "Becky",
          `As you fire, you may exhaust Becky: this attack ignores the aloof and retaliate keywords. ${card(en.code).name} has retaliate and attacks you if this attack fails.`,
          [
            option("exhaust", "Exhaust Becky · ignore retaliate", [
              eff("exhaust", { id: a.id }),
              eff("weaponAttack", {
                id: a.id,
                target: en.id,
                data: { ignoreRetaliate: true },
              }),
            ]),
            option("keep", "Keep Becky ready", [
              eff("weaponAttack", { id: a.id, target: en.id }),
            ]),
          ],
        );
        break;
      }
      case "weaponAttack": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (a && en) startFight(s, en, a, !!e.data?.ignoreRetaliate);
        break;
      }
      case "serviceRevolver": {
        const a = asset(s, e.id),
          en = activeEnemy(s, e.target);
        if (!a || a.uses <= 0 || !en) break;
        choice(
          s,
          "Service Revolver",
          `${card(en.code).name} attacked you. Spend 1 ammo to fight it with +1 combat and +1 damage. This returns fire after the attack; it does not prevent the attack’s damage or horror.`,
          [
            option(
              "fire",
              `Spend 1 ammo · fight ${card(en.code).name}`,
              [eff("perform", { title: "fight", target: en.id, source: a.id })],
              `${a.uses} ammo left`,
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "restrained": {
        const c = playableEvents(s.player).find(
            (c) => c.code === "60165" && canPayWindow(s, s.player, c.code, 1),
          ),
          en = activeEnemy(s, e.id);
        if (
          !c ||
          s.player.resources < 1 ||
          !en ||
          card(en.code).traits?.includes("Elite")
        )
          break;
        choice(
          s,
          "Restrained",
          `${card(en.code).name} attacked you. Pay 1 resource to automatically evade it and attach Restrained: it cannot ready${hasTrait(en.code, "Humanoid") ? "" : " until Restrained is discarded at the end of the round, because it is not a Humanoid"}.`,
          [
            option("play", "Play Restrained · 1 resource", [
              eff("payEvent", { id: c.id, amount: 1 }),
              eff("restrain", { id: c.id, target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "restrain": {
        e.code = "60165";
        const held = (s.limbo || []).find((c) => c.id === e.id),
          en = activeEnemy(s, e.target);
        if (!held) break;
        s.limbo = (s.limbo || []).filter((c) => c.id !== held.id);
        if (!en) {
          s.player.discard.push({ id: held.id, code: held.code });
          break;
        }
        evadeEnemy(s, en.id);
        s.player.assets.push({
          id: held.id,
          code: held.code,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          attachedTo: en.id,
        });
        log(
          s,
          `Restrained is attached to ${card(en.code).name}. It cannot ready.`,
          "good",
        );
        break;
      }
      case "bounty": {
        const c = s.player.hand.find((c) => c.code === "60161");
        if (!c) break;
        const defeated = card(e.code!);
        const x = Math.min(
          6,
          (defeated.health || 0) *
            (defeated.health_per_investigator ? partySize(s) : 1),
        );
        choice(
          s,
          "Bounty",
          `${defeated.name} was defeated at your location. Play Bounty: the investigators here gain ${x} resource${x === 1 ? "" : "s"} in total, divided as you wish.`,
          [
            option("play", `Play Bounty · ${x} resource${x === 1 ? "" : "s"}`, [
              eff("payEvent", { id: c.id, amount: 0 }),
              eff("bountyShare", { amount: x }),
              eff("finishLimbo", { data: { ids: [c.id] } }),
              // A second copy may answer the same defeat.
              eff("bounty", { code: e.code }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "bountyShare": {
        e.code = "60161";
        const n = e.amount || 0;
        if (n <= 0) break;
        const here = survivors(s).filter(
          (p) => p.location === s.player.location,
        );
        if (here.length <= 1) {
          if (!gainResources(s, s.player, n)) break;
          log(
            s,
            `Bounty: ${card(s.player.code).name} gains ${n} resource${n === 1 ? "" : "s"}.`,
            "good",
          );
          break;
        }
        choice(
          s,
          "Bounty",
          `${n} resource${n === 1 ? "" : "s"} left to hand out among the investigators at your location.`,
          here.flatMap((p) => [
            option(`one:${p.code}`, `Give 1 to ${card(p.code).name}`, [
              eff("gain", { actor: p.code, amount: 1 }),
              eff("bountyShare", { amount: n - 1 }),
            ]),
            ...(n > 1
              ? [
                  option(
                    `all:${p.code}`,
                    `Give all ${n} to ${card(p.code).name}`,
                    [eff("gain", { actor: p.code, amount: n })],
                  ),
                ]
              : []),
          ]),
        );
        break;
      }
      case "rookieCop":
        if (location(s).clues > 0)
          choice(
            s,
            "Rookie Cop",
            "Your Rookie Cop is defeated. You may discover 1 clue at your location.",
            [
              option("discover", "Discover 1 clue", [
                eff("discover", { amount: 1 }),
              ]),
              option("skip", "Decline", []),
            ],
          );
        break;
      case "vestSearch":
        e.code = "60159";
        choice(
          s,
          "Protective Vest",
          "After you play Protective Vest, you may search the top 6 cards of your deck for a Firearm or Upgrade card and add it to your hand. Your deck is then shuffled.",
          [
            option("search", "Search the top 6 cards", [eff("vestFind")]),
            option("skip", "Decline", []),
          ],
        );
        break;
      case "vestFind": {
        e.code = "60159";
        const found = s.player.deck
          .slice(0, 6)
          .filter(
            (c) => hasTrait(c.code, "Firearm") || hasTrait(c.code, "Upgrade"),
          );
        if (found.length)
          choice(
            s,
            "Protective Vest",
            "Choose a Firearm or Upgrade card from the top 6 cards of your deck. Your deck is then shuffled.",
            // Copies of one card are interchangeable.
            [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [
                eff("takeSearch", { id: c.id }),
              ]),
            ),
          );
        else {
          shuffle(s, s.player.deck);
          log(
            s,
            "No Firearm or Upgrade card in the top 6 cards. Shuffle the deck.",
          );
        }
        break;
      }
      case "attach": {
        const c = handCard(s, e.id),
          host = asset(s, e.target);
        if (!c) break;
        removeHand(s, c.id, !host);
        if (!host) {
          log(s, `${card(c.code).name} has nothing to attach to. Discard it.`);
          break;
        }
        s.player.assets.push({
          id: c.id,
          code: c.code,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          attachedTo: host.id,
        });
        log(
          s,
          `${card(c.code).name} is attached to ${card(host.code).name}.`,
          "good",
        );
        break;
      }
      case "gripPlay": {
        const firearms = s.player.hand.filter(
          (c) => isFirearm(c.code) && assetPlayable(s, c),
        );
        if (firearms.length)
          choice(
            s,
            "Custom Grip",
            "You may play a Firearm asset from your hand, paying its cost.",
            [
              ...firearms.map((c) =>
                option(
                  c.id,
                  `Play ${card(c.code).name} · ${card(c.code).cost || 0} resources`,
                  [eff("payAndEquip", { id: c.id })],
                ),
              ),
              option("skip", "Decline", []),
            ],
          );
        break;
      }
      case "fitnessMove": {
        e.code = "60164";
        const exits = moveDestinations(s);
        if (exits.length === 1)
          front(
            s,
            eff("move", { target: exits[0] }),
            eff("heal", { damage: e.amount || 2 }),
          );
        else if (exits.length > 1)
          choice(
            s,
            "Physical Fitness",
            `Move to a connecting location. After this move, heal ${e.amount || 2} damage.`,
            exits.map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("heal", { damage: e.amount || 2 }),
              ]),
            ),
          );
        break;
      }
      case "ropeOffer": {
        const found = attachmentAt(s, e.id);
        const en = activeEnemy(s, e.target);
        if (!found || found.a.exhausted || !en || immune(en.code)) break;
        choice(
          s,
          "Rope Trap",
          `${card(en.code).name} entered ${card(found.l.code).name}. Exhaust Rope Trap to deal 1 damage to it? Then a token is revealed: a skull or auto-fail discards Rope Trap.`,
          [
            option("use", "Exhaust · 1 damage", [
              eff("ropeUse", { id: found.a.id, target: en.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "ropeUse": {
        // Rope Trap: "Deal 1 damage to that enemy. Reveal a random token from
        // the chaos bag. If a [skull] or [auto_fail] token is revealed,
        // discard Rope Trap."
        const found = attachmentAt(s, e.id);
        if (!found) break;
        found.a.exhausted = true;
        if (wendyAbility(s, e, survivorRules)) break;
        const token = (e.data?.wendyToken as string) || drawTokens(s, 1)[0];
        log(s, `Rope Trap reveals ${token?.replaceAll("_", " ")}.`);
        if (token === "skull" || token === "auto_fail")
          discardAttachment(s, found.a.id);
        front(s, eff("enemyDamage", { id: e.target, amount: 1 }));
        break;
      }
      case "bombOffer": {
        const found = attachmentAt(s, e.id);
        if (!found) break;
        const at = found.l.code;
        choice(
          s,
          "Makeshift Bomb",
          `Something entered ${card(at).name}. Discard Makeshift Bomb to deal 3 damage to each enemy and investigator there?`,
          [
            option("use", "Discard · 3 damage to each enemy and investigator", [
              eff("bombUse", { id: found.a.id }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "bombUse": {
        const found = attachmentAt(s, e.id);
        if (!found) break;
        const at = found.l.code;
        discardAttachment(s, found.a.id);
        // The 3 damage is dealt to everything at once; "after defeated"
        // reactions wait until all of it is dealt.
        const follow: TimingGroup[] = [];
        for (const en of s.enemies.filter(
          (x) => x.location === at && !immune(x.code),
        )) {
          // Tommy Malloy takes only 1 damage at a time.
          const n = !en.blanked && en.code === "60103" ? 1 : 3;
          log(s, `Makeshift Bomb deals ${n} damage to ${card(en.code).name}.`);
          enemyDamage(s, en.id, n, true, follow);
        }
        front(
          s,
          ...survivors(s)
            .filter((p) => p.location === at)
            .map((p) =>
              eff("damage", { actor: p.code, damage: 3, source: "60581" }),
            ),
          ...(follow.length
            ? [
                eff("orderEffects", {
                  actor: "scenario",
                  title: "Choose defeat effect order",
                  data: { groups: follow },
                }),
              ]
            : []),
        );
        break;
      }
      case "fieldDressing": {
        const c = playableEvents(s.player).find((x) => x.code === "60571");
        if (!c || s.player.resources < 2) break;
        if (!damageTargets(s).length) break;
        choice(
          s,
          "Field Dressing",
          "A Creature or Monster enemy at your location was defeated. Play Field Dressing (2 resources) to heal up to 3 damage from among investigators and Ally assets here?",
          [
            option("play", "Play · heal up to 3 damage", [
              eff("payEvent", { id: c.id, amount: 2 }),
              // Miguel's Knapsack: "When you play an event, exhaust Miguel's
              // Knapsack: ... draw 1 card."
              ...s.player.assets
                .filter((a) => a.code === "60552" && !a.exhausted)
                .slice(0, 1)
                .map((a) => eff("knapsackDraw", { id: a.id })),
              eff("dressHeal", { amount: 3 }),
              ...daggerOffer(s, c.id),
              eff("finishLimbo", { data: { ids: [c.id] } }),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "knapsackDraw": {
        const a = asset(s, e.id);
        if (!a || a.exhausted) break;
        choice(
          s,
          "Miguel’s Knapsack",
          "You play an event. Exhaust Miguel’s Knapsack to draw 1 card?",
          [
            option("draw", "Draw 1 card", [
              eff("exhaust", { id: a.id }),
              eff("draw"),
            ]),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "dressHeal": {
        const left = e.amount || 0;
        const targets = damageTargets(s);
        if (!left || !targets.length) break;
        choice(s, "Field Dressing", `Heal 1 damage (up to ${left} more).`, [
          ...targets.map((x) =>
            option(x.id, `${x.label} · ${x.damage} damage`, [
              eff("healDamage", { target: x.id, amount: 1 }),
              eff("dressHeal", { amount: left - 1 }),
            ]),
          ),
          option("stop", "Heal no more", []),
        ]);
        break;
      }
      case "respite": {
        const left = e.amount || 0;
        const picked = (e.data?.picked as string[]) || [];
        const fits = s.player.discard.filter(
          (c) =>
            ["event", "skill"].includes(card(c.code).type_code) &&
            !card(c.code).xp &&
            !card(c.code).subtype_code &&
            !picked.includes(c.id),
        );
        const done = eff("respiteEnd", { data: { picked } });
        if (!left || !fits.length) {
          front(s, done);
          break;
        }
        choice(
          s,
          "Respite",
          `Choose up to ${left} more level 0 event or skill card${left === 1 ? "" : "s"} in your discard pile to shuffle into your deck.`,
          [
            ...[...new Map(fits.map((c) => [c.code, c])).values()].map((c) =>
              option(c.id, card(c.code).name, [
                eff("respite", {
                  amount: left - 1,
                  data: { picked: [...picked, c.id] },
                }),
              ]),
            ),
            option("done", "Shuffle the chosen cards and draw 1", [done]),
          ],
        );
        break;
      }
      case "respiteEnd": {
        const picked = (e.data?.picked as string[]) || [];
        const back = s.player.discard.filter((c) => picked.includes(c.id));
        s.player.discard = s.player.discard.filter(
          (c) => !picked.includes(c.id),
        );
        s.player.deck.push(...back);
        shuffle(s, s.player.deck);
        if (back.length)
          log(
            s,
            `Respite shuffles ${back.map((c) => card(c.code).name).join(", ")} into the deck.`,
          );
        draw(s);
        break;
      }
      case "daggerOffer": {
        const dagger = asset(s, e.target);
        const c = (s.limbo || []).find((x) => x.id === e.id);
        if (!dagger || dagger.exhausted || !c) break;
        choice(
          s,
          "Ritual Dagger",
          `After you play ${card(c.code).name}, take 1 damage and exhaust Ritual Dagger to shuffle it into your deck instead of discarding it?`,
          [
            option("shuffle", "Take 1 damage · shuffle it into your deck", [
              eff("daggerUse", { id: e.id, target: dagger.id }),
              eff("damage", { damage: 1, source: "60475" }),
            ]),
            option("skip", "Discard it as usual", []),
          ],
        );
        break;
      }
      case "daggerUse": {
        const dagger = asset(s, e.target);
        const c = (s.limbo || []).find((x) => x.id === e.id);
        if (!dagger || !c) break;
        dagger.exhausted = true;
        c.returnToDeck = true;
        log(
          s,
          `Ritual Dagger: ${card(c.code).name} will be shuffled into the deck.`,
        );
        break;
      }
      case "redirectAttack": {
        const q = s.queue.find((x) => x.kind === "attack" && x.id === e.id);
        if (q) q.data = { ...q.data, redirect: e.target };
        break;
      }
      case "retribution": {
        const n = e.amount || 0;
        const here = s.enemies.filter(
          (en) => en.location === s.player.location && !immune(en.code),
        );
        if (!n || !here.length || s.player.status !== "active") break;
        if (here.length === 1) {
          // "For each point ... deal 1 damage": n separate damages.
          front(
            s,
            ...Array.from({ length: n }, () =>
              eff("enemyDamage", { id: here[0].id, amount: 1 }),
            ),
          );
          break;
        }
        choice(
          s,
          "Retribution",
          `Deal 1 damage to an enemy at your location (${n} left).`,
          here.map((en) =>
            option(en.id, card(en.code).name, [
              eff("enemyDamage", { id: en.id, amount: 1 }),
              eff("retribution", { amount: n - 1 }),
            ]),
          ),
        );
        break;
      }
      case "bendBlood": {
        const others = s.enemies.filter(
          (en) =>
            en.location === s.player.location &&
            en.id !== e.target &&
            !immune(en.code),
        );
        // Every enemy Bend Blood damaged cannot attack this investigator for
        // the rest of the round.
        const target = activeEnemy(s, e.target);
        if (target && !immune(target.code))
          s.player.flags[`bend_${target.id}`] = true;
        for (const en of others) s.player.flags[`bend_${en.id}`] = true;
        if (others.length)
          front(
            s,
            ...others.map((en) => eff("enemyDamage", { id: en.id, amount: 1 })),
          );
        break;
      }
      case "curseDefeat": {
        const a = asset(s, e.id);
        if (a && a.doom && !activeEnemy(s, e.target)) {
          a.doom--;
          log(
            s,
            "Dread Curse of Azathoth: the attack defeats the enemy; remove 1 doom.",
            "good",
          );
        }
        break;
      }
      case "curseClear": {
        const a = asset(s, e.id);
        if (a && a.doom) {
          log(s, `Dread Curse of Azathoth: remove all ${a.doom} doom.`, "good");
          a.doom = 0;
        }
        break;
      }
      case "curse3": {
        // Blood Curse (3): "deal 1 damage to a card with health at your
        // location."
        const at = s.player.location;
        const targets = [
          ...s.enemies
            .filter((en) => en.location === at && !immune(en.code))
            .map((en) => ({
              id: en.id,
              label: card(en.code).name,
              hit: eff("enemyDamage", { id: en.id, amount: 1 }),
            })),
          ...survivors(s)
            .filter((p) => p.location === at)
            .flatMap((p) => [
              {
                id: p.code,
                label: card(p.code).name,
                hit: eff("damage", {
                  actor: p.code,
                  damage: 1,
                  direct: true,
                  source: "60477",
                }),
              },
              ...p.assets
                .filter((a) => card(a.code).health)
                .map((a) => ({
                  id: a.id,
                  label: card(a.code).name,
                  hit: eff("applyDamage", {
                    source: "60477",
                    data: { allocations: { [a.id]: { damage: 1, horror: 0 } } },
                  }),
                })),
            ]),
        ];
        if (!targets.length) break;
        choice(
          s,
          "Blood Curse",
          "Deal 1 damage to a card with health at your location.",
          targets.map((x) => option(x.id, x.label, [x.hit])),
        );
        break;
      }
      case "whispers": {
        // Eldritch Whispers: "place up to 2 charges or 2 secrets among assets
        // you control." One kind for both.
        const n = e.amount || 0;
        const kind = e.data?.kind as string | undefined;
        const fits = s.player.assets.filter((a) => {
          const k = usesKind(a.code);
          return (k === "charges" || k === "secrets") && (!kind || k === kind);
        });
        if (!n || !fits.length) break;
        choice(
          s,
          "Eldritch Whispers",
          `Place ${n} more ${kind || "charge or secret"}${n === 1 ? "" : "s"} among assets you control.`,
          [
            ...fits.map((a) =>
              option(
                a.id,
                `${card(a.code).name} · ${a.uses} ${usesKind(a.code)}`,
                [
                  eff("whisperPlace", { id: a.id }),
                  eff("whispers", {
                    amount: n - 1,
                    data: { kind: usesKind(a.code) },
                  }),
                ],
              ),
            ),
            option("done", "Place no more", []),
          ],
        );
        break;
      }
      case "whisperPlace": {
        const a = asset(s, e.id);
        if (a) {
          a.uses++;
          log(
            s,
            `Eldritch Whispers places 1 ${usesKind(a.code)} on ${card(a.code).name}.`,
          );
        }
        break;
      }
      case "ultimateOffer": {
        const who = ((e.data?.who as string[]) || [])
          .map((code) => party(s).find((p) => p.code === code))
          .filter(
            (p): p is Investigator =>
              !!p && p.hand.some((c) => c.code === "60480"),
          );
        if (!who.length) break;
        choice(
          s,
          "Ultimate Sacrifice",
          "The investigation phase ends. Play Ultimate Sacrifice to repeat the investigation phase? At the end of that phase you are defeated and suffer 1 physical trauma.",
          [
            ...who.map((p) => {
              const c = p.hand.find((x) => x.code === "60480")!;
              return option(
                p.code,
                `${card(p.code).name} plays Ultimate Sacrifice`,
                [
                  eff("payEvent", { actor: p.code, id: c.id, amount: 0 }),
                  eff("ultimate", { actor: p.code }),
                  ...daggerOffer(s, c.id, p),
                  eff("finishLimbo", { actor: p.code, data: { ids: [c.id] } }),
                ],
              );
            }),
            option("skip", "Let the phase end", []),
          ],
        );
        break;
      }
      case "ultimate": {
        // "Repeat the investigation phase."
        s.player.flags.game_ultimate = true;
        s.player.flags.game_sacrificeDue = true;
        s.queue = s.queue.filter((q) => q.kind !== "investigationEnd");
        for (const p of survivors(s)) {
          p.actions = 3;
          p.actionsTaken = 0;
          p.turnEnded = false;
          p.turnStarted = false;
          // A new phase and new turns: phase and turn limits start over.
          for (const flag of Object.keys(p.flags))
            if (
              flag.endsWith("_investigation") ||
              [
                "extraEvade",
                "extraEvent",
                "fanAction",
                "spent",
                "daisyTome",
              ].includes(flag)
            )
              delete p.flags[flag];
        }
        log(
          s,
          `Ultimate Sacrifice: ${card(s.player.code).name} repeats the investigation phase.`,
          "story",
        );
        front(s, eff("investigation", { actor: "scenario" }));
        break;
      }
      case "sacrificeEnd": {
        delete s.player.flags.game_sacrificeDue;
        if (s.player.status !== "active") break;
        s.player.physicalTrauma++;
        log(
          s,
          `Ultimate Sacrifice: ${card(s.player.code).name} is defeated and suffers 1 physical trauma.`,
          "bad",
        );
        elimination(s, "defeated");
        break;
      }
      case "contingencyOffer": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        const t = suspended?.data?.test as Test | undefined;
        if (!t || s.player.resources < 3) break;
        if (
          e.data?.redrawn &&
          !contingencyOwnerFor(s, t, s.player.code, String(e.data.performer))
        )
          break;
        choice(
          s,
          "Contingency",
          `Revealed ${t.tokens.map((x) => x.replaceAll("_", " ")).join(", ")}. Spend 3 resources to cancel it, return it to the chaos bag and reveal a new one?`,
          [
            option("cancel", "Spend 3 resources · reveal a new token", [
              eff("contingencyUse", { data: e.data }),
            ]),
            option("keep", "Keep this token", []),
          ],
        );
        break;
      }
      case "contingencyUse": {
        const suspended = s.queue.find((q) => q.kind === "resumeTest");
        if (!suspended || s.player.resources < 3) break;
        const t = suspended.data!.test as Test;
        const payer = s.player.code;
        spend(s, 3);
        const canceled = t.tokens;
        // The canceled tokens return to the bag; the new token is the
        // performer's (their elder sign).
        const performer = String(e.data?.performer || payer);
        focus(s, performer);
        t.tokens = [];
        const redraw = eucatastropheRedraw(s, survivorRules, [...s.bag]);
        if (redraw) {
          t.modifier = 0;
          nihilism(s, s.player, canceled);
          focus(s, payer);
          if (payer !== performer) nihilism(s, s.player, canceled);
          log(
            s,
            `Contingency: 3 resources cancel ${canceled.join(", ").replaceAll("_", " ")} and reveal a new token.`,
          );
          front(
            s,
            redraw,
            eff("contingencyOffer", {
              actor: payer,
              data: { performer, redrawn: true },
            }),
          );
          break;
        }
        t.modifier = drawChain(s, t, [...s.bag]);
        s.test = t;
        t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
        t.success = t.margin >= 0;
        s.test = null;
        nihilism(s, s.player, canceled);
        focus(s, payer);
        // The investigator who cancels also answers for Nihilism.
        if (payer !== performer) nihilism(s, s.player, canceled);
        log(
          s,
          `Contingency: 3 resources cancel ${canceled.join(", ").replaceAll("_", " ")}; ${t.tokens.join(", ").replaceAll("_", " ")} is revealed.`,
        );
        const again = contingencyOwnerFor(s, t, payer, performer);
        if (again)
          front(
            s,
            eff("contingencyOffer", { actor: payer, data: { performer } }),
          );
        break;
      }
      case "sweep2Move":
        if (s.player.status === "active" && moveDestinations(s).length)
          choice(
            s,
            "Clean Sweep",
            "After this test resolves, you may move to a connecting location.",
            [
              ...moveDestinations(s).map((c) =>
                option(c, `Move to ${card(c).name}`, [
                  eff("move", { target: c }),
                ]),
              ),
              option("stay", "Stay here", []),
            ],
          );
        break;
      case "redClock": {
        // The Red Clock: "You may take all charges here, as resources.
        // Place 1 charge here."
        const a = asset(s, e.id);
        if (!a || s.player.status !== "active") break;
        const place = eff("clockCharge", { id: a.id });
        if (a.uses > 0)
          choice(
            s,
            "The Red Clock",
            `After your turn begins you may take all ${a.uses} charge${a.uses === 1 ? "" : "s"} on The Red Clock as resources. Then 1 charge is placed on it.`,
            [
              option(
                "take",
                `Take ${a.uses} resource${a.uses === 1 ? "" : "s"}`,
                [eff("clockTake", { id: a.id }), place],
              ),
              option("keep", "Keep the charges", [place]),
            ],
          );
        else front(s, place);
        break;
      }
      case "clockTake": {
        const a = asset(s, e.id);
        if (!a) break;
        s.player.resources += a.uses;
        log(s, `The Red Clock: take ${a.uses} charges as resources.`, "good");
        a.uses = 0;
        break;
      }
      case "clockCharge": {
        const a = asset(s, e.id);
        if (!a) break;
        a.uses++;
        // "If it has exactly..."
        if (a.uses === 1) {
          s.player.flags.game_redClock =
            Number(s.player.flags.game_redClock || 0) + 4;
          log(s, "The Red Clock: +4 skill value for your next skill test.");
        } else if (a.uses === 2) {
          log(s, "The Red Clock: you may move up to 3 times.");
          front(s, eff("clockMove", { amount: 3 }));
        } else if (a.uses === 3 && !s.player.turnEnded) {
          s.player.actions += 2;
          log(s, "The Red Clock: 2 additional actions this turn.", "good");
        } else log(s, `The Red Clock holds ${a.uses} charges.`);
        break;
      }
      case "clockMove": {
        const n = e.amount || 0;
        if (!n || s.player.status !== "active") break;
        const to = moveDestinations(s);
        if (!to.length) break;
        choice(
          s,
          "The Red Clock",
          `You may move up to ${n} more time${n === 1 ? "" : "s"}.`,
          [
            ...to.map((c) =>
              option(c, `Move to ${card(c).name}`, [
                eff("move", { target: c }),
                eff("clockMove", { amount: n - 1 }),
              ]),
            ),
            option("stop", "Stop moving", []),
          ],
        );
        break;
      }
      case "pharaohSecrets": {
        // Scroll of the Pharaohs (Researched): "Take 1 horror and spend 1 or
        // 2 secrets". Both are costs, paid before the effect.
        const a = asset(s, e.id);
        if (!a) break;
        const pay = (n: number) => [
          eff("pharaohPay", {
            id: a.id,
            target: e.target,
            title: e.title,
            amount: n,
          }),
        ];
        const name =
          card(a.code).name +
          (card(a.code).subname ? ` (${card(a.code).subname})` : "");
        if (tomeSecrets(s, a) < 2) front(s, ...pay(1));
        else
          choice(s, name, "Take 1 horror and spend 1 or 2 secrets.", [
            option("one", "Spend 1 secret", pay(1)),
            option("two", "Spend 2 secrets", pay(2)),
          ]);
        break;
      }
      case "pharaohPay": {
        const a = asset(s, e.id);
        if (!a) break;
        const n = e.amount || 1;
        spendSecret(s, a, n);
        log(
          s,
          `${card(a.code).subname || card(a.code).name}: take 1 horror and spend ${n} secret${n === 1 ? "" : "s"}.`,
        );
        front(
          s,
          eff("damage", { horror: 1, source: a.code }),
          eff("pharaohGo", {
            id: a.id,
            target: e.target,
            title: e.title,
            amount: n,
          }),
        );
        break;
      }
      case "pharaohGo": {
        if (s.player.status !== "active") break;
        const n = e.amount || 1;
        const a = asset(s, e.id);
        if (e.title === "set") {
          const l = s.locations.find((x) => x.code === e.target);
          if (!l || l.code !== s.player.location) break;
          const test = testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(l),
            `Words of Set · investigate ${card(l.code).name}`,
            l.code,
            e.id,
            3,
          );
          test.extraClues = n;
        } else if (e.title === "ra") {
          const en = activeEnemy(s, e.target);
          if (!en || en.location !== s.player.location || !a) break;
          const test = startFight(s, en, a);
          // "If you succeed, this attack deals +1 damage for each secret you
          // spent as part of this ability's cost."
          test.extraDamage = (test.extraDamage || 0) + n;
        } else {
          // Words of Bast: "For each secret you spent, reveal 3 cards from
          // the top of the encounter deck. Choose and discard 1 non-peril,
          // non-Elite card among them, then return the rest to the top of
          // the encounter deck in any order."
          const top = inspectEncounters(s, 3 * n);
          if (!top.length) {
            log(s, "The encounter deck is empty: nothing is revealed.");
            break;
          }
          log(
            s,
            `Words of Bast reveals ${top.map((c) => card(c).name).join(", ")}.`,
          );
          const fits = [
            ...new Set(
              top.filter(
                (c) =>
                  !/\bPeril\./.test(card(c).text || "") &&
                  !card(c).traits?.includes("Elite"),
              ),
            ),
          ];
          const keep = (i: number) => {
            const rest = [...top];
            if (i >= 0) rest.splice(i, 1);
            return rest;
          };
          const order = (gone: number) => [
            eff("orderEncounters", {
              title: "Words of Bast",
              data: { rest: keep(gone), placed: [] },
            }),
          ];
          if (!fits.length) {
            log(s, "No non-peril, non-Elite card is revealed.");
            front(s, ...order(-1));
          } else
            choice(
              s,
              "Words of Bast",
              "Choose and discard 1 non-peril, non-Elite card among them.",
              fits.map((c) =>
                option(c, `Discard ${card(c).name}`, [
                  eff("bastDiscard", { code: c }),
                  ...order(top.indexOf(c)),
                ]),
              ),
            );
        }
        break;
      }
      case "bastDiscard": {
        const i = s.encounterDeck.indexOf(e.code!);
        if (i >= 0) {
          s.encounterDeck.splice(i, 1);
          s.encounterDiscard.push(e.code!);
          log(s, `Words of Bast discards ${card(e.code!).name}.`, "good");
        }
        break;
      }
      case "bastOrder": // Pending choices in older saves.
      case "orderEncounters": {
        // The revealed cards are taken off the top and put back one by one;
        // the first chosen ends on top.
        const rest = [...(e.data!.rest as string[])];
        const placed = [...(e.data!.placed as string[])];
        if (new Set(rest).size <= 1) {
          // The cards are still on top: replace them in the chosen order.
          const back = [...placed, ...rest];
          s.encounterDeck.splice(0, back.length, ...back);
          break;
        }
        const title = e.title || "Words of Bast";
        const place = (next: string[], left: string[]) => [
          eff("orderEncounters", {
            title,
            data: { rest: left, placed: [...placed, ...next] },
          }),
        ];
        choice(
          s,
          title,
          // The position is part of the question, so that two steps with
          // the same cards left never read alike. The ids are not bare card
          // codes: the cards were already revealed, so a step can be undone.
          `Return the cards to the encounter deck. Please choose card ${placed.length + 1} of ${placed.length + rest.length} from the top.${placed.length ? ` Already placed — ${placed.map((c) => card(c).name).join(", ")}.` : ""}`,
          [
            ...[...new Set(rest)].map((c) => {
              const left = [...rest];
              left.splice(left.indexOf(c), 1);
              const copies = rest.filter((x) => x === c).length;
              return option(
                `place-${c}`,
                `${card(c).name}${copies > 1 ? ` ×${copies}` : ""}`,
                place([c], left),
              );
            }),
            option(
              "keep-order",
              placed.length ? "Keep the remaining order" : "Keep this order",
              place(rest, []),
              rest.map((c) => card(c).name).join(" → "),
            ),
          ],
        );
        break;
      }
      case "unflappableHeal": {
        // Unflappable (1): "heal 2 horror from among cards you control."
        const amount = e.amount || 0;
        const cards = [
          ...(s.player.horror > 0
            ? [
                {
                  id: s.player.code,
                  code: s.player.code,
                  horror: s.player.horror,
                },
              ]
            : []),
          ...s.player.assets
            .filter((a) => a.horror > 0)
            .map((a) => ({ id: a.id, code: a.code, horror: a.horror })),
        ];
        if (!amount || !cards.length) break;
        const heal = (id: string, n: number) => [
          eff("healTarget", {
            target: id,
            amount: n,
            data: {
              then:
                amount - n > 0
                  ? [eff("unflappableHeal", { amount: amount - n })]
                  : [],
            },
          }),
        ];
        if (cards.length === 1)
          front(s, ...heal(cards[0].id, Math.min(amount, cards[0].horror)));
        else
          choice(
            s,
            "Unflappable",
            `Heal ${amount} horror from among cards you control, one at a time.`,
            cards.map((x) =>
              option(
                x.id,
                `${card(x.code).name} · ${x.horror} horror`,
                heal(x.id, 1),
              ),
            ),
          );
        break;
      }
      case "hypnoTest": {
        const en = activeEnemy(s, e.target);
        if (en && en.location === s.player.location)
          testStart(
            s,
            "parley",
            "intellect",
            enemyHealth(s, en) - en.damage,
            `Hypnotize · ${card(en.code).name}`,
            en.id,
            "60274",
            2,
          );
        break;
      }
      case "hypnotize": {
        // Hypnotize: "If you succeed, shuffle that enemy into the encounter
        // deck." A weakness enemy goes back to its owner's deck.
        const en = activeEnemy(s, e.id);
        if (!en) break;
        s.enemies = s.enemies.filter((x) => x.id !== en.id);
        const owner = en.owner && party(s).find((p) => p.code === en.owner);
        if (owner) {
          owner.deck.push({ id: en.id, code: en.code });
          shuffle(s, owner.deck);
          log(
            s,
            `${card(en.code).name} is shuffled into ${card(owner.code).name}’s deck.`,
            "good",
          );
        } else {
          s.encounterDeck.push(en.code);
          shuffle(s, s.encounterDeck);
          log(
            s,
            `${card(en.code).name} is shuffled into the encounter deck.`,
            "good",
          );
        }
        break;
      }
      case "psycho3": {
        // Psychoanalysis (3): "each investigator at your location reveals the
        // top 3 cards of their deck, draws 1 of those cards, shuffles the
        // remaining cards into their deck, and heals 2 horror."
        const who = s.player;
        const top = who.deck.slice(0, 3);
        const heal = eff("healTarget", {
          actor: String(e.source),
          target: who.code,
          amount: 2,
        });
        if (!top.length) {
          log(
            s,
            `${card(who.code).name}’s deck is empty: nothing is revealed.`,
          );
          front(s, heal);
          break;
        }
        log(
          s,
          `Psychoanalysis reveals the top of ${card(who.code).name}’s deck: ${top.map((c) => card(c.code).name).join(", ")}.`,
        );
        choice(
          s,
          "Psychoanalysis",
          `${card(who.code).name} draws 1 revealed card, shuffles the rest into the deck and heals 2 horror.`,
          [...new Map(top.map((c) => [c.code, c])).values()].map((c) =>
            option(c.id, `Draw ${card(c.code).name}`, [
              eff("searchDraw", { actor: who.code, id: c.id }),
              heal,
            ]),
          ),
        );
        break;
      }
      case "communeTest": {
        if (s.player.status !== "active") break;
        testStart(
          s,
          "investigate",
          "intellect",
          effectiveShroud(location(s)),
          "Commune with the Cosmos",
          s.player.location,
          "60282",
          2,
        );
        break;
      }
      case "autopsy": {
        const a = asset(s, e.id);
        if (!a || a.exhausted || s.player.status !== "active") break;
        choice(
          s,
          "Autopsy Report",
          `After an enemy at your location is defeated, you may exhaust Autopsy Report to investigate your location with +${e.amount || 0} intellect.`,
          [
            option(
              "investigate",
              `Investigate · +${e.amount || 0} intellect${investigationTax(s.player.location) ? " · spend 1 action" : ""}`,
              [eff("autopsyTest", { id: a.id, amount: e.amount })],
            ),
            option("skip", "Decline", []),
          ],
        );
        break;
      }
      case "autopsyTest": {
        const a = asset(s, e.id);
        if (!a) break;
        spendActions(s, investigationTax(s.player.location));
        a.exhausted = true;
        testStart(
          s,
          "investigate",
          "intellect",
          effectiveShroud(location(s)),
          `Autopsy Report · investigate ${card(s.player.location).name}`,
          s.player.location,
          a.id,
          e.amount || 0,
        );
        break;
      }
      case "singTest": {
        const en = activeEnemy(s, e.target);
        if (en && en.location === s.player.location)
          testStart(
            s,
            "parley",
            "combat",
            enemyHealth(s, en) - en.damage,
            `“Make ’em sing” · ${card(en.code).name}`,
            en.id,
            "60160",
          );
        break;
      }
      case "finish":
        finish(s, e.source!);
        break;
    }
    for (const p of party(s)) updateSophie(p);
    if (s.scenarioId === C(168)) {
      const cistern = s.locations.find((l) => l.code === C(174));
      if (cistern?.revealed && !cistern.clues) {
        cistern.clues = (card(C(174)).clues || 0) * partySize(s);
        log(s, `Underground Cistern replenishes to ${cistern.clues} clues.`);
      }
    }
    clearDunwichAttachments(s, s.agenda !== agendaBefore);
    sweepSpires(s);
    if (s.status === "playing" && atSentinel(s))
      sentinelObjective(s, hillRules);
    if (s.status === "playing" && s.rise) riseObjectiveCheck(s, shoreRules);
    if (s.dim) dimSweep(s, dimRules);
    if (s.status === "playing")
      for (const p of survivors(s))
        if (!p.deck.length && p.threats.includes(DE.veil))
          front(s, ...veilTrigger(s, p));
    if (s.museum) sweepMuseum(s, scholarRules);
    if (s.altar) sweepAltar(s, scholarRules);
    if (s.echoes) sweepEchoes(s, guestRules);
    if (
      s.scenarioId === CAMPUS.scenario &&
      s.act === 2 &&
      s.encounterDiscard.includes(CAMPUS.jazz)
    ) {
      s.encounterDiscard.splice(s.encounterDiscard.indexOf(CAMPUS.jazz), 1);
      front(s, eff("activity", { source: "jazz", code: CAMPUS.jazz }));
    }
    sweepAttachments(s);
    blackFan(s);
    presentEffect(s, before, e);
  }
  const quick = s.quick?.at(-1);
  if (
    quick &&
    !s.queue.length &&
    !s.event &&
    !s.test &&
    !s.decision &&
    !s.window &&
    s.status === "playing" &&
    (quick.used || !survivors(s).some((p) => p.code === quick.actor))
  ) {
    finishQuick(s);
    drain(s);
    return;
  }
  if (
    !s.queue.length &&
    !s.event &&
    !s.test &&
    !s.decision &&
    !s.window &&
    s.status === "playing" &&
    s.phase === "investigation" &&
    survivors(s).some((p) => p.code === s.turnInvestigator && !p.turnEnded)
  ) {
    focus(s, s.turnInvestigator);
    delete s.player.flags.firstActionUnderway;
  }
}
/** University Archivist left play: its extra hand slot may be over-full. */
function handSlotCheck(s: GameState, owner: Investigator) {
  const held = owner.assets.find(
    (a) => card(a.code).slot?.replace(/ x\d+$/, "") === "Hand",
  );
  if (!held) return;
  const check = eff("checkSlots", { actor: owner.code, code: held.code });
  // Discarded to make room for an incoming card: that card enters first, so
  // a second Archivist keeps the third Tome in play (Grimoire, "Slots").
  if (s.queue[0]?.kind === "equip") s.queue.splice(1, 0, check);
  else front(s, check);
}
/** Only Miskatonic allies can occupy the two restricted slots. */
function miskatonicSlots(p: Investigator, heldCodes: string[]) {
  if (!p.assets.some((a) => a.code === "60232")) return 0;
  return Math.min(2, heldCodes.filter((c) => hasTrait(c, "Miskatonic")).length);
}
function makeRoom(
  s: GameState,
  code: string,
  continuation: Effect,
  incoming = true,
) {
  const def = card(code);
  const slot = def.slot?.replace(/ x\d+$/, "");
  if (!slot) return false;
  const occupied = (code: string) =>
    Number(/ x(\d+)$/.exec(card(code).slot || "")?.[1] || 1);
  // Sacrificial Doll: "While you have 3 or fewer remaining health, Sacrificial
  // Doll does not take up a hand slot."
  const dollFree = health(s) - s.player.damage <= 3;
  if (code === "60458" && dollFree) return false;
  const conflicts = slot
    ? s.player.assets.filter(
        (a) =>
          card(a.code).slot?.replace(/ x\d+$/, "") === slot &&
          a.code !== C(115) &&
          !(a.code === "60458" && dollFree),
      )
    : [];
  // University Archivist: "You have 1 additional hand slot, which can only be
  // used to hold a Tome asset."
  const tomes = [
    ...conflicts.map((a) => a.code),
    ...(incoming ? [code] : []),
    ...s.player.threats,
  ]
    .filter((c) => hasTrait(c, "Tome"))
    .reduce((n, c) => n + occupied(c), 0);
  // Daisy's Tote Bag supplies two restricted hand slots, including for
  // the Tome occupying a hand slot in her threat area.
  const archivists =
    s.player.assets.filter(
      (a) =>
        ["60260", "60205"].includes(a.code) && !allyBlanked(s.player, a.code),
    ).length +
    2 * s.player.assets.filter((a) => a.code === "01008").length;
  // Familiar Spirit: "You have 1 additional arcane slot, which can only be
  // used to hold a Spell asset."
  const spells = [...conflicts.map((a) => a.code), ...(incoming ? [code] : [])]
    .filter((c) => hasTrait(c, "Spell"))
    .reduce((n, c) => n + occupied(c), 0);
  const spirits = s.player.assets.filter(
    (a) => a.code === "60410" && !allyBlanked(s.player, a.code),
  ).length;
  // Protective Vest (4): "You have 1 additional hand slot, which may only be
  // used to hold a Firearm asset."
  const firearms = [
    ...conflicts.map((a) => a.code),
    ...(incoming ? [code] : []),
  ]
    .filter((c) => isFirearm(c))
    .reduce((n, c) => n + occupied(c), 0);
  const vests = s.player.assets.filter((a) => a.code === "60181").length;
  // A Firearm may fill a Bandolier or Vest slot, never both at once.
  const weaponHands = [
    ...conflicts.map((a) => a.code),
    ...(incoming ? [code] : []),
  ]
    .filter((c) => hasTrait(c, "Weapon"))
    .reduce((n, c) => n + occupied(c), 0);
  const bandoliers = s.player.assets.filter(
    (a) => a.code === F.bandolier,
  ).length;
  const weaponSlots = Math.min(
    weaponHands,
    bandoliers + Math.min(vests, firearms),
  );
  const allies =
    slot === "Ally"
      ? [...conflicts.map((a) => a.code), ...(incoming ? [code] : [])]
      : [];
  const funded = miskatonicSlots(s.player, allies);
  const cap =
    slot === "Hand"
      ? 2 + Math.min(archivists, tomes) + weaponSlots
      : slot === "Arcane"
        ? 2 +
          Math.min(spirits, spells) +
          // Arcane Experience: "You have 1 additional arcane slot."
          s.player.assets.filter(
            (a) => a.code === "60478" || a.code === RM.shadows,
          ).length
        : slot === "Ally"
          ? 1 +
            funded +
            s.player.assets.filter(
              (a) => a.code === C(95) || a.code === "02158",
            ).length
          : slot === "Accessory"
            ? accessorySlots(s.player)
            : 1;
  const threatSlots = s.player.threats
    .filter((c) => card(c).slot?.replace(/ x\d+$/, "") === slot)
    .reduce((n, c) => n + occupied(c), 0);
  if (
    conflicts.length &&
    conflicts.reduce((n, a) => n + occupied(a.code), 0) +
      threatSlots +
      jacketOccupancy(s.player, slot) +
      Number(slot === "Hand" && !!s.player.flags.boneSlot) +
      (incoming ? occupied(code) : 0) >
      cap
  ) {
    choice(
      s,
      `Make room for ${def.name}`,
      `${def.name} needs ${occupied(code)} ${slot.toLowerCase()} slot${occupied(code) === 1 ? "" : "s"}. Discard an asset to make room.`,
      // Removing a funded ally may also surrender the very slot it filled.
      conflicts
        .filter(
          (a, i) =>
            !funded ||
            miskatonicSlots(
              s.player,
              allies.filter((_, j) => j !== i),
            ) === funded,
        )
        .map((a) =>
          option(a.id, `Replace ${card(a.code).name}`, [
            eff("discardAsset", { id: a.id }),
            continuation,
          ]),
        ),
    );
    return true;
  }
  return false;
}
function equip(s: GameState, id: string, extraUses = 0) {
  const c = handCard(s, id);
  if (!c) return;
  if (accessoryBlocked(s.player, c.code)) return;
  const def = card(c.code);
  if (makeRoom(s, c.code, eff("equip", { id, amount: extraUses }))) return;
  removeHand(s, id, false);
  const uses =
    (c.code === U.powder ? powderClues(s) : printedUses(c.code)) +
    extraUses +
    Number(
      printedInvestigator(s) === CI.akachi && usesKind(c.code) === "charges",
    );
  s.player.assets.push({ ...c, exhausted: false, uses, damage: 0, horror: 0 });
  log(
    s,
    extraUses
      ? `Played ${def.name} with ${extraUses} additional ${usesKind(c.code) || "uses"}.`
      : `Played ${def.name}.`,
    "good",
  );
  if (c.code === "02310" && !allyBlanked(s.player, c.code))
    front(s, eff("legacyCard", { source: "gloved", id: c.id }));
  if (c.code === C(32) || c.code === "60212" || c.code === "02020")
    front(s, eff("optionalDraw", { title: "Laboratory Assistant", amount: 2 }));
  if (c.code === "60220") front(s, eff("docent", { id: c.id }));
  if (
    c.code === DWS.student &&
    !necronomicon(s.player) &&
    mayParticipate(s, s.player.code) &&
    s.player.location !== ALTAR.classroom &&
    !masksHunterLocked(s)
  )
    front(
      s,
      eff("dunwichSeeker", { source: "student", id: c.id, code: c.code }),
    );
  if (c.code === "01032" && !necronomicon(s.player))
    front(s, eff("originalCard", { source: "librarian", id: c.id }));
  if (c.code === "60159") front(s, eff("vestSearch"));
  // Protective Vest (4): "Search the top 9 cards of your deck for a Firearm
  // or Upgrade card and add it to your hand."
  if (c.code === "60181")
    front(
      s,
      eff("searchFind", {
        code: "60181",
        data: { trait: "Firearm|Upgrade", top: 9 },
      }),
    );
  if (c.code === "60258") front(s, eff("studentHeal"));
  if (c.code === "60260") front(s, eff("archivistSearch"));
  // Mirror Form marks the card it put into play; the mark leaves with it.
  if (s.player.flags[`mirror_${c.id}`]) {
    delete s.player.flags[`mirror_${c.id}`];
    s.player.assets.at(-1)!.mirrored = true;
  }
  // Randall Cho: "After Randall Cho enters play".
  if (c.code === "60102") front(s, eff("randall"));
  // Arcane Initiate: "Forced - After Arcane Initiate enters play: Place 1
  // doom on it."
  if (c.code === CG.initiate) front(s, gear("initiate", { id: c.id }));
  if (c.code === CG.lupara) s.player.flags["lupara_" + c.id] = true;
  if (
    (c.code === "60455" || c.code === RM.initiate) &&
    placeDoom(s, s.player.assets.at(-1)!)
  ) {
    log(s, "Arcane Initiate enters play with 1 doom on it.", "bad");
  }
  if (originalLeo(c.code)) leoAction(s);
  heirloom(s, c.code);
  if (printedInvestigator(s) === C(10) && !s.player.flags.dexter)
    ordered(s, "Choose reaction order", [
      group("Dexter Drake · a magician’s trick", [eff("dexter", { id: c.id })]),
    ]);
}
/** Begin an attack whose costs are paid, with the weapon's printed bonus. */
function startFight(
  s: GameState,
  en: Enemy,
  a?: Asset,
  ignoreRetaliate = false,
  skill?: Skill,
  useEvade = false,
) {
  const weapon = a && WEAPONS[a.code];
  let bonus = weapon?.bonus || 0;
  if (a?.code === CG.lupara && s.player.flags["lupara_" + a.id]) bonus++;
  if (a?.code === DRM.typewriter) {
    bonus += Number(s.player.flags["typewriter_" + a.id] || 0);
    delete s.player.flags["typewriter_" + a.id];
  }
  if (a?.code === GU.knife) bonus += engaged(s).length;
  if (a?.code === U.formula) bonus += 2 * (en.clues || 0);
  if (a?.code === "01006" && location(s).clues > 0) bonus += 2;
  if (a?.code === "60522" && s.player.flags[`derringer_${a.id}`]) {
    bonus++;
    delete s.player.flags[`derringer_${a.id}`];
  }
  if (skill === "agility" && a && isFirearm(a.code)) {
    // Sharpshooter transfers the weapon's bonus and combat-specific
    // modifiers. Bonuses to *all* skills are already in the agility value.
    bonus += Number(s.player.flags[`ency_combat_${s.phase}`] || 0);
    for (const x of s.player.assets) {
      const modifier = STATIC_BONUSES[x.code];
      if (!modifier?.onlyWhile || modifier.onlyWhile === "fight")
        bonus += modifier?.combat || 0;
    }
  }
  // Extended Barrel: "You get +1 skill value while attacking with attached
  // asset."
  if (a)
    bonus += s.player.assets.filter(
      (x) => x.code === "60172" && x.attachedTo === a.id,
    ).length;
  // Iron Sights: "+3 skill value the next time you fight using attached
  // asset this turn." Two copies on one Firearm each add their own +3.
  const aimed = a ? Number(s.player.flags[`sights_${a.id}`] || 0) : 0;
  if (a && aimed) {
    delete s.player.flags[`sights_${a.id}`];
    bonus += aimed;
    log(
      s,
      `Iron Sights: +${aimed} skill value for this attack with ${card(a.code).name}.`,
    );
  }
  const test = testStart(
    s,
    "fight",
    skill || weapon?.skill || "combat",
    Math.max(
      0,
      (useEvade ? enemyEvade(s, en) : enemyFight(s, en)) -
        (useEvade ? 0 : avianReduction(en, a?.code)),
    ),
    `Fight ${card(en.code).name}`,
    en.id,
    a?.id,
    bonus,
  );
  if (a?.code === C(71)) test.extraDamage = 1;
  if (a?.code === DWS.acid) test.extraDamage = 2;
  if (ignoreRetaliate || weapon?.ignoreRetaliate) test.ignoreRetaliate = true;
  if (a && s.player.flags["lead_" + a.id]) {
    test.extraAmmo = Number(s.player.flags["lead_" + a.id]);
    delete s.player.flags["lead_" + a.id];
  }
  // Polished Cane: "Add your agility to your combat for this attack."
  if (weapon?.ability === "cane") test.addedSkill = "agility";
  // Ritual Dagger: "Add your [willpower] to your [combat] for this attack."
  if (weapon?.ability === "dagger") test.addedSkill = "willpower";
  return test;
}
function campusAssets(s: GameState) {
  return s.player.discard.filter(
    (c) =>
      (hasTrait(c.code, "Spell") || hasTrait(c.code, "Tome")) &&
      assetPlayable(s, c, 2),
  );
}
function districtBlocked(s: GameState, target?: string) {
  const p = s.player;
  if (
    !target ||
    target !== p.location ||
    !DISTRICT_ACTIONS[target] ||
    !location(s).revealed
  )
    return "Choose an action on your revealed location.";
  switch (target) {
    case C(147):
      if (p.flags.game_hospital) return "You have used the hospital this game.";
      if (!damageTargets(s).length) return "There is no damage to heal here.";
      break;
    case C(148):
      if (!p.deck.length && !p.discard.length)
        return "There are no cards to search or draw.";
      break;
    case C(149):
      if (p.flags.northside) return "You have used Northside this round.";
      if (p.resources < 5) return "You need 5 resources.";
      if (!arkhamClues(s).length)
        return "No revealed Arkham location has clues.";
      break;
    case C(153):
      if (s.flags.southside) return "Your group has used Southside this round.";
      break;
    case C(154):
      if (p.flags.frenchHill) return "You have used French Hill this round.";
      if (!discardable(s).length) return "You need a card you can discard.";
      if (!frenchHillAssets(p).length)
        return "You need an asset that uses charges or secrets.";
      break;
    case C(156):
      if (p.flags.game_quietCampus)
        return "You have used Quiet Campus this game.";
      if (!campusAssets(s).length)
        return "No playable Tome or Spell asset in your discard pile.";
      break;
  }
  return null;
}
function districtSearch(s: GameState, code: string) {
  const easttown = code === C(150);
  if (easttown) s.player.flags.game_easttown = true;
  const deck = s.player.deck;
  const top = easttown ? deck : deck.slice(0, 9);
  if (top.length) s.flags.game_lastDeckLook = s.nextId;
  const dead = top.find((c) => c.code === C(6));
  if (dead) {
    log(s, "Dead Ends cancels your search. Draw it and shuffle.", "bad");
    front(s, eff("searchDraw", { id: dead.id }));
    return;
  }
  const found = top.filter((c) =>
    easttown
      ? hasTrait(c.code, "Ally") && assetPlayable(s, c)
      : card(c.code).type_code === "asset" &&
        (hasTrait(c.code, "Spell") || hasTrait(c.code, "Ritual")),
  );
  if (!found.length) {
    shuffle(s, deck);
    if (easttown) log(s, "No playable Ally found. Shuffle your deck.");
    else {
      log(
        s,
        "No Spell or Ritual asset found. Shuffle your deck and draw 1 card.",
      );
      front(s, eff("draw"));
    }
    return;
  }
  choice(
    s,
    districtName(code),
    easttown
      ? "Choose an Ally asset to play, paying its cost. Then shuffle your deck."
      : "Add a Spell or Ritual asset from the top 9 cards of your deck to your hand. Then shuffle your deck.",
    [...new Map(found.map((c) => [c.code, c])).values()].map((c) =>
      option(
        c.id,
        deckCardLabel(c),
        [eff(easttown ? "districtPlay" : "takeSearch", { code, id: c.id })],
        easttown ? `Cost ${playCost(c.code, s)}` : undefined,
      ),
    ),
  );
}
function performDistrict(s: GameState, code: string) {
  const p = s.player;
  const name = districtName(code);
  let choices: Choice[] = [];
  let description = "";
  switch (code) {
    case C(147):
      p.flags.game_hospital = true;
      choices = hospitalChoices(damageTargets(s));
      description =
        "Heal up to 2 damage among investigators and Ally assets here.";
      break;
    case C(148):
      districtSearch(s, code);
      return;
    case C(149):
      p.flags.northside = true;
      description = "Discover 1 clue from any revealed Arkham location.";
      choices = arkhamClues(s).map((l) =>
        option(l.code, card(l.code).name, [
          eff("discover", { target: l.code }),
        ]),
      );
      break;
    case C(153):
      s.flags.southside = true;
      description = "Divide 3 cards among investigators at Southside.";
      choices = southsideChoices(
        survivors(s).filter((who) => who.location === code),
      );
      break;
    case C(154):
      description = "Place 1 charge or secret on an asset you control.";
      choices = frenchHillAssets(p).map((a) => {
        const kind = usesKind(a.code) === "charges" ? "charge" : "secret";
        return option(
          a.id,
          `${deckCardLabel(a)} · ${a.uses} → ${a.uses + 1} ${kind}${a.uses ? "s" : ""}`,
          [eff("districtReplenish", { id: a.id, code })],
        );
      });
      break;
    case C(156):
      p.flags.game_quietCampus = true;
      description =
        "Play a Tome or Spell asset from your discard pile for 2 fewer resources.";
      choices = campusAssets(s).map((c) =>
        option(
          c.id,
          deckCardLabel(c),
          [eff("districtPlay", { id: c.id, code })],
          `Cost ${Math.max(0, playCost(c.code, s) - 2)}`,
        ),
      );
      break;
  }
  if (choices.length === 1) front(s, ...choices[0].effects);
  else if (choices.length) choice(s, name, description, choices);
}
function perform(s: GameState, e: Effect) {
  if (museumActions.includes(e.title || ""))
    return performMuseum(s, e.title!, scholarRules);
  if (altarActions.includes(e.title || ""))
    return performAltar(s, e.title!, scholarRules);
  if (kingActions.includes(e.title || ""))
    return performKing(s, e.title!, e.target, scholarRules);
  if (echoActions.includes(e.title || ""))
    return performEchoes(s, e.title!, guestRules);
  if (parisActions.includes(e.title || ""))
    return performParis(s, e.title!, e.target, parisRules);
  if (e.title?.startsWith("house"))
    return houseEffectHandler(
      s,
      houseEffect(e.title, { target: e.target }),
      trainRules,
    );
  if (e.title?.startsWith("express"))
    return expressHandler(
      s,
      expressEffect(e.title, { target: e.target }),
      trainRules,
    );
  if (e.title?.startsWith("space"))
    return spaceHandler(
      s,
      spaceEffect(e.title, { target: e.target }),
      spaceRules,
    );
  if (e.title?.startsWith("curtain"))
    return curtainHandler(
      s,
      curtainEffect(e.title, { target: e.target }),
      stageRules,
    );
  if (e.title?.startsWith("oath"))
    return oathHandler(s, oathEffect(e.title, { target: e.target }), oathRules);
  if (e.title?.startsWith("pallid"))
    return pallidHandler(
      s,
      pallidEffect(e.title, { target: e.target }),
      catacombRules,
    );
  if (survivorKinds.includes(e.title || ""))
    return survivorHandler(
      s,
      survivorPlay(e.title!, { target: e.target }),
      cvRules,
    );
  if (keenActions.includes(e.title || ""))
    return fieldHandler(s, fieldEffect(e.title!), fieldRules);
  if (unseenActions.includes(e.title || ""))
    return unseenAction(s, e.title!, e.target, hillRules);
  if (sentinelActions.includes(e.title || ""))
    return sentinelAction(s, e.title!, hillRules);
  if (ccActions.includes(e.title || ""))
    return sharedCarcosaAction(s, e.title!, e.target, ccRules);
  if (riseActions.includes(e.title || ""))
    return riseAction(s, e.title!, e.target, shoreRules);
  if (dimActions.includes(e.title || ""))
    return dimAction(s, e.title!, e.target, dimRules);
  if (activityActions.includes(e.title || ""))
    return performActivity(s, e.title!, e.target, scholarRules);
  if (originalActions.includes(e.title || "")) {
    originalCard(
      s,
      { kind: "originalCard", source: e.title, id: e.target },
      originalRuntime,
    );
    return;
  }
  const target = e.target,
    source = e.source;
  if (e.title && GEAR_ACTIONS.includes(e.title))
    return resolveGear(s, gear(e.title, { id: e.target }), gearRules);
  if (e.title && DRM_FAST.includes(e.title))
    return resolveDunwichRM(s, drmEffect(e.title, { id: e.target }), drmRules);
  if (e.title && RM_ACTIONS.includes(e.title))
    return resolveRogueMystic(
      s,
      rmEffect(e.title, { target }),
      rogueMysticRules,
    );
  switch (e.title) {
    case "relief": {
      const a = asset(s, target);
      if (!a || !a.uses || a.exhausted) break;
      a.uses--;
      a.exhausted = true;
      const pipe = a.code === "02116";
      front(
        s,
        eff("damage", {
          damage: pipe ? 1 : 0,
          horror: pipe ? 0 : 1,
          source: a.code,
        }),
        eff("heal", { damage: pipe ? 0 : 1, horror: pipe ? 1 : 0 }),
      );
      break;
    }
    case "fieldAid":
      front(s, guard(GU.aid));
      break;
    case "shortcutMove":
    case "arcaneInsight":
    case "charlesRoss":
    case "translate":
      front(s, cs(e.title!, { id: target }));
      break;
    case "solutionHeal":
      useRestorative(s, scholarRules);
      break;
    case "pathfinder": {
      const destinations = moveDestinations(s);
      const item = asset(s, target);
      if (!item || item.exhausted || engaged(s).length || !destinations.length)
        break;
      item.exhausted = true;
      choice(
        s,
        "Pathfinder",
        "Move to a connecting location.",
        destinations.map((code) =>
          option(code, card(code).name, [eff("move", { target: code })]),
        ),
      );
      break;
    }
    case "legacyHeal":
      front(s, eff("legacyCard", { source: "heal", id: target }));
      break;
    case "solution":
      testStart(
        s,
        "ability",
        "intellect",
        4,
        "Identify Strange Solution",
        target,
        "02021",
      );
      break;
    case "searchIzzie":
      testStart(
        s,
        "investigate",
        "intellect",
        effectiveShroud(location(s)),
        "Searching for Izzie",
        s.player.location,
        DW.izzie,
      );
      break;
    case "switchRole":
    case "artistDraw":
    case "spiritSpeaker":
    case "angerSpirits":
      return peopleEffects(s, person(e.title, { target }), peopleRules);
    case "readyPete":
      front(s, dwEffect("pete", { id: target }));
      break;
    case "followTrail":
      front(
        s,
        eff("payGroup", { amount: 3 * partySize(s) }),
        eff("advanceAct"),
      );
      break;
    case "disruptRitual":
      testStart(
        s,
        "act",
        target === "agility" ? "agility" : "willpower",
        3,
        card(DEV.disrupt).name,
        undefined,
        DEV.disrupt,
      );
      break;
    case "quietGlade":
      s.player.flags.quietGlade = true;
      front(
        s,
        eff("heal", {
          damage: target === "damage" ? 1 : 0,
          horror: target === "horror" ? 1 : 0,
        }),
      );
      break;
    case "offerLita":
      if (
        s.player.assets.some((a) => a.code === LITA) &&
        s.enemies.some(
          (en) => en.code === DEV.boss && en.location === s.player.location,
        )
      ) {
        s.player.assets = s.player.assets.filter((a) => a.code !== LITA);
        delete s.campaign.litaBearer;
        finish(s, "devourerR3");
      }
      break;
    case "leaveStudy":
      front(
        s,
        eff("payGroup", { amount: 2 * partySize(s) }),
        eff("advanceAct"),
      );
      break;
    case "parleyLita":
      testStart(
        s,
        "parley",
        "intellect",
        4,
        "Parley with Lita Chantler",
        undefined,
        LITA,
      );
      break;
    case "district":
      performDistrict(s, target!);
      break;
    case "masksLocation":
      masksLocation(s, target!, masksRules);
      break;
    case "masksDraw": {
      const next = s.cultistDeck?.shift();
      if (next) front(s, eff("revelation", { code: next }));
      break;
    }
    case "resource":
      if (gainResources(s, s.player, 1)) log(s, "Gained 1 resource.");
      break;
    case "draw":
      draw(s);
      break;
    case "move":
      move(s, target!, false, false, false, false, true);
      break;
    case "investigate": {
      const l = s.locations.find(
        (l) => l.code === (target || s.player.location),
      )!;
      const a = asset(s, source);
      const tool = a && TOOLS[a.code];
      if (a?.code === DW.duke) {
        front(s, eff("legacyCard", { source: "duke", id: a.id }));
        break;
      }
      if (a && tool?.skill === "choice") {
        if (tool.spendOnUse) a.uses--;
        front(s, eff("chooseKitSkill", { id: a.id, target: l.code }));
        break;
      }
      if (a && tool?.ability === "set") {
        front(
          s,
          eff("pharaohSecrets", { id: a.id, target: l.code, title: "set" }),
        );
        break;
      }
      if (a && tool) {
        if (tool.spendOnUse) spendSecret(s, a);
        if (tool.exhausts) a.exhausted = true;
      }
      const test = testStart(
        s,
        "investigate",
        tool && tool.skill !== "choice" ? tool.skill : "intellect",
        // Old Compass: "Your location gets -1 shroud for this investigation."
        effectiveShroud(l) -
          (tool?.ability === "compass" || a?.code === V.lantern ? 1 : 0) -
          // Old Keyring: "Your location gets -2 shroud."
          (tool?.ability === "keyring" || a?.code === "01087" ? 2 : 0),
        `Investigate ${card(l.code).name}`,
        l.code,
        source,
        tool?.bonus || 0,
      );
      // Lockpicks: "Add your agility to your intellect for this test."
      if (tool?.ability === "lockpicks") test.addedSkill = "agility";
      if (source === C(70)) test.addedSkill = "willpower";
      break;
    }
    case "fight": {
      const en = activeEnemy(s, target);
      if (!en) break;
      const a = asset(s, source);
      const weapon = a && WEAPONS[a.code];
      if (
        a?.code === DRM.typewriter &&
        !e.data?.typewriterPaid &&
        s.player.actions > 0
      ) {
        front(s, drmEffect("typewriter", { id: a.id, target: en.id }));
        break;
      }
      // Dread Curse of Azathoth: "Place 1 doom on Dread Curse of Azathoth".
      if (a && weapon?.ability === "azathoth" && placeDoom(s, a)) {
        log(s, "Dread Curse of Azathoth: 1 doom is placed on it.", "bad");
      }
      if (a && weapon?.ability === "ra") {
        front(
          s,
          eff("pharaohSecrets", { id: a.id, target: en.id, title: "ra" }),
        );
        break;
      }
      if (a && offerLead(s, e, a, guardianRules)) break;
      if (a && (weapon?.uses === "ammo" || weapon?.spendOnUse)) a.uses--;
      if (a && weapon?.exhausts) a.exhausted = true;
      const sharpshooter = s.player.assets.find(
        (x) => x.code === "60327" && !x.exhausted,
      );
      if (a && isFirearm(a.code) && sharpshooter) {
        // Firearm costs were paid above. Each branch starts exactly one
        // attack, including when both substitutions are selected.
        const aim = (skill?: Skill, evade = false) => [
          eff("exhaust", { id: sharpshooter.id }),
          eff("sharpshooter", {
            source: a.id,
            target: en.id,
            skill,
            data: { evade },
          }),
        ];
        choice(
          s,
          "Sharpshooter",
          `Exhaust to change your skill, the enemy’s difficulty, or both. Fight ${enemyFight(s, en)} · Evade ${enemyEvade(s, en)}.`,
          [
            option("agility", "Attack with agility", aim("agility")),
            option("evade", "Attack against evade", aim(undefined, true)),
            option(
              "both",
              "Attack with agility against evade",
              aim("agility", true),
            ),
            option("skip", "Decline", [
              eff("sharpshooter", { source: a.id, target: en.id }),
            ]),
          ],
        );
        break;
      }
      if (a?.code === "01086") {
        choice(s, "Knife", "Choose an attack before revealing a token.", [
          option("keep", "Fight with +1 combat", [
            eff("knifeFight", { target: en.id, id: a.id }),
          ]),
          option("throw", "Discard Knife · +2 combat and +1 damage", [
            eff("knifeFight", { target: en.id, id: a.id, source: "throw" }),
          ]),
        ]);
        break;
      }
      if (a && weapon?.ability === "cleaver") {
        front(s, eff("cleaverBonus", { id: a.id, target: en.id }));
        break;
      }
      // Pocketknife: "Fight (combat or agility)."
      if (a && weapon?.ability === "pocketknife") {
        const skill = e.data?.skill as Skill | undefined;
        if (skill) startFight(s, en, a, false, skill);
        else
          choice(
            s,
            "Pocketknife",
            "Choose the skill for this attack.",
            (["combat", "agility"] as Skill[]).map((x) =>
              option(x, `${x} (${stats(s, x, "fight")})`, [
                eff("perform", {
                  title: "fight",
                  target: en.id,
                  source: a.id,
                  data: { skill: x },
                }),
              ]),
            ),
          );
        break;
      }
      // Becky: "When you trigger the above ability, exhaust Becky: This attack
      // ignores the aloof and retaliate keywords." Against an unengaged aloof
      // enemy (Pay Your Dues) it must be used; otherwise it is asked only when
      // the target is ready and has retaliate.
      if (
        a &&
        weapon?.ability === "becky" &&
        !a.exhausted &&
        en.aloof &&
        !en.engaged
      ) {
        a.exhausted = true;
        log(s, "Becky is exhausted: this attack ignores the aloof keyword.");
        startFight(s, en, a, true);
        break;
      }
      if (
        a &&
        weapon?.ability === "becky" &&
        !a.exhausted &&
        !en.exhausted &&
        !en.blanked &&
        card(en.code).text?.includes("Retaliate")
      ) {
        front(s, eff("beckyAim", { id: a.id, target: en.id }));
        break;
      }
      startFight(s, en, a);
      break;
    }
    case "evade": {
      const en = activeEnemy(s, target);
      // Ineffable Truth: "Spend 1 charge: Evade."
      const truth = asset(s, source);
      if (en && truth && exhaustToEvade(truth.code)) truth.exhausted = true;
      if (en && truth?.code === F.extinguisher) {
        s.player.assets = s.player.assets.filter((a) => a.id !== truth.id);
        exile(s, s.player, truth);
        testStart(
          s,
          "evade",
          "agility",
          enemyEvade(s, en),
          "Fire Extinguisher · evade",
          en.id,
          F.extinguisher,
          3,
        );
        break;
      }
      const spell = truth && FINE_SPELLS[truth.code];
      if (
        en &&
        truth &&
        (spell?.kind === "evade" || truth.code === DWS.freezing)
      )
        truth.uses--;
      const evasion =
        en &&
        testStart(
          s,
          "evade",
          // Shadowmeld: "Evade (willpower)."
          isWillpowerEvade(truth?.code || "") ||
            originalLight(source) ||
            source === DRM.bind
            ? "willpower"
            : "agility",
          Math.max(
            0,
            enemyEvade(s, en) -
              (truth?.code === CR.stealth && !immune(en.code) ? 2 : 0),
          ),
          `Evade ${card(en.code).name}`,
          en.id,
          source,
          source === "cracks" || source === C(41)
            ? Math.min(3, s.player.clues) * (source === C(41) ? 2 : 1)
            : source === "60271"
              ? 3
              : truth?.code === "60482"
                ? 2
                : source === "60262" || source === "60366"
                  ? 2
                  : source === "60564"
                    ? 1
                    : source === "60576"
                      ? 2
                      : spell?.bonus || 0,
        );
      // Slip Away: "Add your [intellect] to your skill value for this
      // evasion attempt."
      if (evasion && (source === "60314" || source === "60324"))
        evasion.addedSkill = "intellect";
      if (evasion && e.data?.eventId)
        evasion.eventId = e.data.eventId as string;
      if (evasion && e.amount) {
        evasion.bonus += e.amount;
        evasion.initial = (evasion.initial || 0) + e.amount;
      }
      // Quick Exit (2): "Add your [willpower] to your [agility] for this
      // test."
      if (evasion && (source === "60377" || truth?.code === CR.suggestion))
        evasion.addedSkill = "willpower";
      break;
    }
    case "engage": {
      const en = activeEnemy(s, target);
      if (en) {
        const enters = en.location !== s.player.location;
        if (enters && barricaded(s, en, s.player.location)) break;
        en.location = s.player.location;
        if (enters) {
          front(s, eff("gatherIntel"));
          enemyEntered(s, s.player.location, en.id);
        }
        log(s, `Engaged ${card(en.code).name}.`);
        engageEnemy(s, en, s.player.code);
      }
      break;
    }
    case "parley": {
      const en = activeEnemy(s, target);
      if (!en) break;
      if (en.code === "01101") {
        discardEnemy(s, en);
        log(s, "Mob Enforcer accepts the payment and leaves.", "good");
      } else if (MASKS_PARLEY[en.code]) {
        front(
          s,
          ...(en.code === MASK.herman
            ? [
                eff("discardChoice", {
                  amount: 4,
                  title: "Herman Collins · discard 4 cards",
                }),
              ]
            : []),
          eff("masks", {
            source: "capture",
            id: en.id,
            code: en.code,
            actor: "scenario",
          }),
        );
      } else if (en.code === C(141)) front(s, suspectCodex(s, en));
      else {
        const difficulty = parleyAction(s, en)?.difficulty;
        if (difficulty !== undefined)
          testStart(
            s,
            "parley",
            en.code === C(142) ? "combat" : "intellect",
            difficulty,
            en.code === C(123)
              ? "Calm the Bystander"
              : `Parley with ${card(en.code).name}`,
            en.id,
            en.code === C(123) ? undefined : en.code,
          );
      }
      break;
    }
    case "unlock":
      if (target === "combat" || target === "agility")
        front(s, sharedTest(Z.door, target, 4, s.player.location));
      else
        testStart(
          s,
          "unlock",
          target as Skill,
          4,
          "Arcane Lock",
          s.player.location,
          C(157),
        );
      break;
    case "extinguish":
      testStart(
        s,
        "extinguish",
        "agility",
        3,
        "Extinguish Fire!",
        s.player.location,
      );
      break;
    case "rest":
      s.player.flags.game_dormRest = true;
      log(s, "Rested in the dormitories: heal 1 damage and 1 horror.", "good");
      front(s, eff("heal", { damage: 1, horror: 1 }));
      break;
    case "library":
      s.player.flags.game_library = true;
      draw(s, 3);
      break;
    case "removeThreat":
      if (target === Z.dreams) {
        front(s, sharedTest(target, "willpower", 3, source || s.player.code));
        break;
      }
      front(
        s,
        eff(target === C(98) ? "threatToDeck" : "removeThreat", {
          code: target,
          actor: source || s.player.code,
        }),
      );
      break;
    case "resign":
      elimination(s, "resigned");
      break;
    case "uncover":
      front(s, eff("uncover"));
      break;
    case "containFire":
      front(
        s,
        eff("payGroup", { amount: partySize(s) }),
        eff("testExtinguish", { target: s.player.location }),
      );
      break;
    case "sluice":
      testStart(
        s,
        "sluice",
        source as Skill,
        5,
        "Stop them at all costs!",
        C(175),
        C(175),
      );
      break;
    case "elokossClue": {
      const queen = activeEnemy(s, target);
      if (
        queen?.code !== C(179) ||
        queen.location !== s.player.location ||
        s.player.clues < partySize(s)
      )
        break;
      s.player.clues -= partySize(s);
      queen.clues = (queen.clues || 0) + 1;
      log(
        s,
        `${card(s.player.code).name} places a clue on Elokoss (${queen.clues}/5).`,
        "good",
      );
      if (queen.clues >= 5)
        front(s, eff("finish", { actor: "scenario", source: "queenR2" }));
      break;
    }
    case "strayCat": {
      const cat = has(s, W.cat);
      if (cat) {
        discardAsset(s, cat.id);
        front(s, eff("testEvade", { id: target, code: W.cat }));
      }
      break;
    }
    case "clueDamage":
      front(
        s,
        eff("payGroup", { amount: partySize(s) }),
        eff("enemyDamage", { id: target, amount: partySize(s) }),
      );
      break;
    case "olivier":
      has(s, C(46))!.exhausted = true;
      move(s, target!);
      break;
    case "wrench": {
      has(s, C(2))!.exhausted = true;
      const en = activeEnemy(s, target)!;
      front(s, eff("attack", { id: en.id }));
      engageEnemy(s, en, s.player.code);
      break;
    }
    case "charm": {
      const charm = has(s, C(61))!;
      charm.exhausted = true;
      charm.uses--;
      front(s, eff("charmSource", { source: target }));
      break;
    }
    case "necronomicon":
      testStart(
        s,
        "necronomicon",
        "willpower",
        5,
        "The Necronomicon",
        C(12),
        C(12),
      );
      break;
    case "jumpsuit": {
      discardAsset(s, has(s, C(75))!.id);
      const eligible = s.player.discard.filter(
        (c) =>
          card(c.code).type_code === "asset" &&
          /Tool|Weapon/.test(card(c.code).traits || ""),
      );
      choice(
        s,
        "Jumpsuit",
        "Recover a Tool or Weapon from your discard pile.",
        eligible.map((c) =>
          option(c.id, card(c.code).name, [eff("recover", { id: c.id })]),
        ),
      );
      break;
    }
    case "fame": {
      // Fame: "Spend 1 renown: Parley. Gain 2 resources."
      const a = asset(s, target);
      if (!a) break;
      if (gainResources(s, s.player, 2))
        log(s, "Fame: gain 2 resources.", "good");
      useSupply(s, a);
      break;
    }
    case "grapevine": {
      // The Grapevine: "Spend 1 rumor and exhaust: Parley. Choose an enemy at a
      // revealed location up to 2 connections away. Move (one location at a
      // time) along the shortest path to that enemy's location and engage it."
      const a = asset(s, target);
      if (!a) break;
      const code = a.code;
      a.exhausted = true;
      useSupply(s, a);
      // The Grapevine (2): "... and engage it. Draw 1 card."
      front(
        s,
        eff("grapevineMove", { target: source }),
        ...(code === "60374" ? [eff("draw")] : []),
      );
      break;
    }
    case "psychology": {
      // Experimental Psychology: "[action]: Test intellect (2). If you
      // succeed, heal 1 horror from an investigator or Ally asset."
      const a = asset(s, target);
      if (a)
        testStart(
          s,
          "ability",
          "intellect",
          2,
          "Experimental Psychology",
          undefined,
          a.id,
        );
      break;
    }
    case "scroll": {
      const a = asset(s, target);
      if (!a) break;
      spendSecret(s, a);
      a.exhausted = true;
      front(s, eff("scrollTarget", { id: a.id }));
      break;
    }
    case "rations": {
      const a = asset(s, target);
      if (!a) break;
      const heal = (id: string) => [
        eff("exhaust", { id: a.id }),
        eff("supply", { id: a.id }),
        eff("healDamage", { target: id, amount: 1 }),
      ];
      const fits = rationTargets(s);
      if (fits.length === 1) front(s, ...heal(fits[0].id));
      else
        choice(
          s,
          "Extra Rations",
          "Heal 1 damage from your investigator or an Ally asset you control.",
          fits.map((x) =>
            option(x.id, `${x.label} · ${x.damage} damage`, heal(x.id)),
          ),
        );
      break;
    }
    case "canteen": {
      // Canteen: "Spend 1 supply and exhaust Canteen: Heal 2 horror."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      a.uses--;
      front(s, eff("healTarget", { target: s.player.code, amount: 2 }));
      break;
    }
    case "longbow": {
      // Longbow: "[action]: Replenish 1 arrow on Longbow."
      const a = asset(s, target);
      if (!a) break;
      a.uses = Math.min(printedUses(a.code), a.uses + 1);
      log(s, "Longbow: 1 arrow is replenished.");
      break;
    }
    case "sledgehammer": {
      const a = asset(s, source);
      const en = activeEnemy(s, target);
      if (a?.code !== C(28) || !en) break;
      if (e.data?.reaction) {
        if (!ownTurn(s) || s.player.actions < 1) break;
        actionCost(s, 1, true, false);
      }
      const test = testStart(
        s,
        "fight",
        "combat",
        enemyFight(s, en),
        `Sledgehammer · fight ${card(en.code).name}`,
        en.id,
        a.id,
        3,
      );
      test.variant = "heavy";
      break;
    }
    case "winchester": {
      const a = asset(s, source);
      const en = activeEnemy(s, target);
      if (!a || !en) break;
      discardAsset(s, a.id);
      testStart(
        s,
        "fight",
        "combat",
        enemyFight(s, en),
        `Winchester Model 52 · fight ${card(en.code).name}`,
        en.id,
        "winchester",
        3,
      );
      break;
    }
    case "wellReady": {
      // Well Connected: "Spend 2 resources: Ready Well Connected. (Limit
      // once per round.)"
      const a = asset(s, target);
      if (!a) break;
      spend(s, 2);
      a.exhausted = false;
      s.player.flags.wellReady = true;
      log(s, "Well Connected is readied for 2 resources.");
      break;
    }
    case "magnify": {
      // Magnifying Glass (1): "If there are no clues on your location:
      // Return Magnifying Glass to your hand."
      const a = asset(s, target);
      if (!a) break;
      s.player.assets = s.player.assets.filter((x) => x.id !== a.id);
      s.player.hand.push({ id: a.id, code: a.code });
      log(s, "Magnifying Glass returns to your hand.");
      break;
    }
    case "bast": {
      const a = asset(s, target);
      if (a) front(s, eff("pharaohSecrets", { id: a.id, title: "bast" }));
      break;
    }
    case "occultRecords": {
      const a = asset(s, target);
      if (!a) break;
      spendSecret(s, a);
      a.exhausted = true;
      front(s, eff("occultTarget"));
      break;
    }
    case "grandmere": {
      // Grand-Mère's Charm: "Take 1 direct damage and exhaust Grand-Mère's
      // Charm: Replenish 1 charge on an asset at your location."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(
        s,
        eff("damage", { damage: 1, direct: true, source: "60452" }),
        eff("grandmereTarget"),
      );
      break;
    }
    case "initiate": {
      // Arcane Initiate: "Search the top 3 cards of your deck for a Spell card
      // and draw it. Shuffle your deck."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(
        s,
        eff("searchFind", {
          code: a.code,
          data: { trait: "Spell", draw: true, top: 3 },
        }),
      );
      break;
    }
    case "bowl": {
      // Offering Bowl: "Spend 1 offering and exhaust Offering Bowl: Take 1
      // damage and gain 2 resources."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      useSupply(s, a);
      front(
        s,
        eff("damage", { damage: 1, source: "60456" }),
        eff("gain", { amount: 2 }),
      );
      break;
    }
    case "raven": {
      // Mysterious Raven: "Discard Mysterious Raven and take 1 horror:
      // Discover 1 clue at your location."
      const a = asset(s, target);
      if (!a) break;
      discardAsset(s, a.id);
      front(
        s,
        eff("damage", { horror: 1, source: "60509" }),
        eff("discover", { amount: 1 }),
      );
      break;
    }
    case "courage": {
      const eligible = courageTargets(s);
      const heal = (id: string) => [
        eff("healTarget", { target: id, amount: 1 }),
        eff("courageTest", { actor: id }),
      ];
      if (eligible.length === 1) front(s, ...heal(eligible[0].code));
      else if (eligible.length)
        choice(
          s,
          "Liquid Courage",
          "Heal 1 horror. That investigator then tests willpower (2).",
          eligible.map((p) =>
            option(
              p.code,
              `${card(p.code).name} · ${p.horror} horror`,
              heal(p.code),
            ),
          ),
        );
      break;
    }
    case "lonnie": {
      // Lonnie Ritter: "Exhaust Lonnie Ritter and spend 1 resource: Choose an
      // Item asset controlled by an investigator at your location. Heal 1
      // damage from that asset and 1 horror from Lonnie Ritter."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      spend(s, 1);
      const items = lonnieItems(s);
      const fix = (id: string) => [
        eff("healAsset", { id, damage: 1 }),
        eff("healAsset", { id: a.id, horror: 1 }),
      ];
      if (items.length === 1) front(s, ...fix(items[0].id));
      else
        choice(
          s,
          "Lonnie Ritter",
          "Heal 1 damage from an Item asset at your location.",
          items.map((x) =>
            option(
              x.id,
              `${card(x.code).name} · ${x.damage} damage`,
              fix(x.id),
            ),
          ),
        );
      break;
    }
    case "grimoire": {
      const a = asset(s, target);
      if (!a) break;
      const search = (amount: number) =>
        eff("grimoireSearch", { id: a.id, amount });
      if (tomeSecrets(s, a) < 2) front(s, search(1));
      else
        choice(
          s,
          "Mysterious Grimoire",
          "Exhaust the Grimoire to search your deck. Choose how many secrets to spend.",
          [
            option("1", "1 secret · search the top 3", [search(1)]),
            option("2", "2 secrets · search the top 6", [search(2)]),
            option("cancel", "Keep the Grimoire ready", []),
          ],
        );
      break;
    }
    case "esotericAtlas": {
      const destinations = atlasLocations(s).map((l) =>
        option(l.code, card(l.code).name, [eff("move", { target: l.code })]),
      );
      if (destinations.length === 1) front(s, ...destinations[0].effects);
      else if (destinations.length)
        choice(
          s,
          "Esoteric Atlas",
          "Move directly to a revealed location within 3 connections.",
          destinations,
        );
      break;
    }
    case "darkKnowledge": {
      const transfers = darkSources(s).flatMap((from) =>
        darkTargets(s).map((to) =>
          option(
            `${from.id}:${to.id}`,
            `${from.name} → ${card(to.code).name}`,
            [eff("darkTransfer", { id: from.id, target: to.id })],
            `${from.damage} damage available · ${enemyHealth(s, to) - to.damage} enemy health left`,
          ),
        ),
      );
      if (transfers.length === 1) front(s, ...transfers[0].effects);
      else if (transfers.length)
        choice(
          s,
          "Dark Knowledge",
          "Move 1 damage from a player card to an enemy here.",
          transfers,
        );
      break;
    }
    case "secretsRevealed": {
      const moves = moveDestinations(s).map((at) =>
        option(at, `Move to ${card(at).name}`, [
          eff("move", { target: at }),
          eff("discover"),
        ]),
      );
      if (!moves.length) front(s, eff("discover"));
      else
        choice(
          s,
          "Secrets Revealed",
          "You may move first. Discover 1 clue at your location.",
          [option("stay", "Stay here", [eff("discover")]), ...moves],
        );
      break;
    }
    case "farsight": {
      const events = farsightEvents(s);
      if (events.length)
        choice(
          s,
          "Farsight",
          "Exhaust Farsight to play an event now. Pay its resource cost and any additional costs.",
          [
            ...events.map((c) =>
              option(
                c.id,
                `${card(c.code).name} · ${playCost(c.code, s)} resources${investigationTax(s.player.location, c.code) ? " · 1 action" : ""}`,
                [eff("farsightPlay", { id: target, target: c.id })],
              ),
            ),
            option("cancel", "Keep Farsight ready", []),
          ],
        );
      break;
    }
    case "petrusDraw":
    case "petrusClue":
    case "petrusDamage": {
      const a = asset(s, target);
      if (!a) break;
      if (e.title === "petrusDraw") {
        spendSecret(s, a, 2);
        draw(s, 2);
        break;
      }
      const clue = e.title === "petrusClue";
      const choices = clue
        ? petrusClues(s).map((l) =>
            option(l.code, `${card(l.code).name} · ${l.clues} remaining`, [
              eff("discover", { target: l.code }),
            ]),
          )
        : petrusEnemies(s).map((en) =>
            option(
              en.id,
              `${card(en.code).name} · ${enemyHealth(s, en) - en.damage} health left`,
              [eff("enemyDamage", { id: en.id, amount: 3 })],
            ),
          );
      if (!choices.length) break;
      spendSecret(s, a, clue ? 3 : 4);
      if (choices.length === 1) front(s, ...choices[0].effects);
      else
        choice(
          s,
          "The Necronomicon · Petrus de Dacia Translation",
          clue
            ? "Discover 1 clue at any location."
            : "Deal 3 damage to an enemy engaged with you.",
          choices,
        );
      break;
    }
    case "encyclopedia":
    case "feedMind":
    case "forbiddenTome": {
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      useSupply(s, a);
      if (e.title === "encyclopedia") front(s, eff("encyTarget"));
      else if (e.title === "feedMind")
        testStart(
          s,
          "ability",
          "intellect",
          1,
          "Feed the Mind",
          undefined,
          a.id,
        );
      else
        front(
          s,
          eff("drawOne", { amount: 1 }),
          eff("tomeTranslate", { id: a.id }),
        );
      break;
    }
    case "relentless": {
      // Relentless: "Discard Relentless: Gain resources equal to the amount
      // of damage on it."
      const a = asset(s, target);
      if (!a) break;
      const gain = a.damage;
      discardAsset(s, a.id);
      front(s, eff("gain", { amount: gain }));
      break;
    }
    case "loner": {
      // Loner: "During your turn, exhaust Loner: Move to an empty connecting
      // location."
      const a = asset(s, target);
      if (!a) break;
      a.exhausted = true;
      front(s, eff("lonerMove"));
      break;
    }
    case "guinee":
      // Called to Guinée: "Choose and discard 3 cards from your hand: Discard
      // Called to Guinée."
      front(
        s,
        eff("discardChoice", { amount: 3, title: "Called to Guinée" }),
        eff("removeThreat", { code: "60453" }),
      );
      break;
    case "tommy": {
      // Tommy Muldoon: "Play a Firearm asset from your hand, paying its cost.
      // It enters play with 2 additional ammo on it."
      const c = handCard(s, target);
      if (!c) break;
      if (s.player.resources < (card(c.code).cost || 0)) {
        log(
          s,
          `${card(s.player.code).name} can no longer pay for ${card(c.code).name}. It stays in hand.`,
          "bad",
        );
        break;
      }
      spend(s, card(c.code).cost || 0);
      equip(s, c.id, 2);
      break;
    }
    case "ironSights": {
      const sights = asset(s, target);
      const host = asset(s, sights?.attachedTo);
      if (!sights || !host) break;
      sights.exhausted = true;
      s.player.flags[`sights_${host.id}`] =
        Number(s.player.flags[`sights_${host.id}`] || 0) + 3;
      log(
        s,
        `Iron Sights: +3 skill value the next time you fight using ${card(host.code).name} this turn.`,
      );
      break;
    }
    case "customGrip": {
      const grip = asset(s, target);
      const host = asset(s, grip?.attachedTo);
      if (!grip) break;
      discardAsset(s, grip.id);
      if (host) front(s, eff("returnAsset", { id: host.id }), eff("gripPlay"));
      break;
    }
    case "play": {
      const c =
        playCard(s, target) ||
        s.limbo?.find(
          (item) =>
            item.played && item.id === target && item.owner === s.player.code,
        );
      if (!c) break;
      const def = card(c.code);
      if (def.type_code === "asset") {
        if (c.code === DW.twins) {
          choice(
            s,
            def.name,
            "Choose X. Spend that many resources and place that much ammo.",
            Array.from({ length: s.player.resources + 1 }, (_, n) =>
              option(String(n), `${n} resources · ${n} ammo`, [
                dwEffect("twins", { id: c.id, amount: n }),
              ]),
            ),
          );
          break;
        }
        equip(s, c.id);
        break;
      }
      if (FIREARM_UPGRADES.has(c.code)) {
        // Custom Grip and Iron Sights stay in play, attached to a Firearm.
        const hosts = s.player.assets.filter((a) => isFirearm(a.code));
        if (hosts.length > 1)
          choice(
            s,
            def.name,
            "Attach to a Firearm asset you control.",
            hosts.map((a) =>
              option(a.id, `${card(a.code).name} · ${a.uses} ammo`, [
                eff("attach", { id: c.id, target: a.id }),
              ]),
            ),
          );
        else front(s, eff("attach", { id: c.id, target: hosts[0]?.id }));
        break;
      }
      if (c.code === C(64)) {
        // Premonition stays in play with a random token sealed on it.
        removeHand(s, c.id, false);
        const index = Math.floor(random(s) * s.bag.length);
        const [token] = s.bag.splice(index, 1);
        s.player.assets.push({
          ...c,
          exhausted: false,
          uses: 0,
          damage: 0,
          horror: 0,
          sealed: token,
        });
        log(
          s,
          `Premonition seals the ${token.replaceAll("_", " ")} token. It is revealed instead of the next chaos token.`,
        );
        break;
      }
      // Miguel's Knapsack: "When you play an event, exhaust Miguel's
      // Knapsack: Either play that event at a connecting location as if you
      // were at that location, or draw 1 card."
      const knapsack = s.player.assets.find(
        (a) => a.code === "60552" && !a.exhausted,
      );
      if (knapsack && !e.data?.knapsack) {
        const again = (at?: string) =>
          eff("perform", {
            title: "play",
            target: c.id,
            source: at,
            data: { ...e.data, knapsack: true },
          });
        const exhaust = eff("exhaust", { id: knapsack.id });
        choice(
          s,
          "Miguel’s Knapsack",
          `You play ${def.name}. Exhaust Miguel’s Knapsack to play it at a connecting location or to draw 1 card?`,
          [
            ...(ATTACH_EVENTS.has(c.code)
              ? availableConnections(s)
                  .filter((at) => !attachBlocked(s, at, c.code))
                  .map((at) =>
                    option(at, `Play it at ${card(at).name}`, [
                      exhaust,
                      again(at),
                    ]),
                  )
              : []),
            // When this location already holds one, only a connecting
            // location can take it.
            ...(ATTACH_EVENTS.has(c.code) &&
            attachBlocked(s, s.player.location, c.code)
              ? []
              : [
                  option("draw", "Draw 1 card", [
                    exhaust,
                    eff("draw"),
                    again(),
                  ]),
                  option("skip", "Decline", [again()]),
                ]),
          ],
        );
        break;
      }
      if (ATTACH_EVENTS.has(c.code)) {
        // "Attach to your location."
        const at = source || s.player.location;
        const l = s.locations.find((x) => x.code === at)!;
        if (!removeHand(s, c.id, false) && !takePlanCard(s.player, c.id)) {
          s.player.discard = s.player.discard.filter((x) => x.id !== c.id);
          s.limbo = s.limbo?.filter((x) => x.id !== c.id);
        }
        (l.attached ||= []).push({
          id: c.id,
          code: c.code,
          owner: s.player.code,
          exhausted: false,
        });
        log(s, `${def.name} is attached to ${card(at).name}.`);
        break;
      }
      enterLimbo(s, c.id, s.player, true);
      front(
        s,
        ...daggerOffer(s, c.id),
        eff("finishLimbo", { data: { ids: [c.id] } }),
      );
      log(s, `Played ${def.name}.`);
      switch (c.code) {
        case CG.sleight:
        case CG.uncage:
        case CG.sneak:
        case CG.storm:
        case CG.favors:
        case CG.flux:
        case CG.cache:
          front(s, gear(c.code, { id: c.id }));
          break;
        case CI.improv:
          front(s, person("improv"));
          break;
        case V.chance:
          if (e.data?.chanceAlly)
            front(
              s,
              fieldEffect("putAlly", {
                code: V.chance,
                id: String(e.data.chanceAlly),
                target: String(e.data.chanceOwner),
              }),
            );
          else front(s, survivorPlay(c.code, { id: c.id }));
          break;
        case V.spot:
        case V.flight:
        case V.waylay:
        case V.true:
          front(s, survivorPlay(c.code, { id: c.id }));
          break;
        case F.aid:
          front(s, fieldEffect("aid", { code: c.code }));
          break;
        case F.stand:
          front(s, fieldEffect("stand", { code: c.code }));
          break;
        case F.prepared:
          front(
            s,
            eff("searchFind", {
              code: c.code,
              data: { top: 9, trait: "Weapon", type: "asset" },
            }),
          );
          break;
        case F.slayer:
          front(s, fieldEffect("slayer", { code: c.code }));
          break;
        case F.chance:
          front(s, fieldEffect("chance", { code: c.code }));
          break;
        case F.flare:
          front(
            s,
            fieldEffect("flare", { code: c.code, id: c.id, data: e.data }),
          );
          break;
        case "12011":
          front(s, eff("nextTrick"));
          break;
        case "12066":
          front(
            s,
            eff("cosmosDoom"),
            eff("discover", { amount: 1 }),
            eff("cosmosClue"),
          );
          break;
        case "02017":
        case "02019":
          front(s, eff("taunt", { code: c.code }));
          break;
        case "02018":
          front(s, eff("legacyCard", { source: "teamwork" }));
          break;
        case "02022":
          front(s, eff("legacyCard", { source: "shortcut" }));
          break;
        case "02023":
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            def.name,
            s.player.location,
            c.code,
          );
          break;
        case "02034": {
          const targets = engaged(s);
          if (targets.length)
            choice(
              s,
              def.name,
              "Evade an engaged enemy.",
              targets.map((en) =>
                option(en.id, card(en.code).name, [
                  eff("test", {
                    source: c.code,
                    target: en.id,
                    skill: "agility",
                    title: def.name,
                    difficulty: enemyEvade(s, en),
                  }),
                ]),
              ),
            );
          break;
        }
        case DRM.contraband:
        case DRM.ritual:
        case DRM.delve:
        case DRM.ace:
          dunwichEvent(s, c.code, c.id, drmRules);
          break;
        case DRM.exit:
          elimination(s, "resigned");
          break;
        case DW.truth:
          front(
            s,
            ...Array.from({ length: Math.min(5, s.player.clues) }, () =>
              eff("draw"),
            ),
          );
          break;
        case "02273":
          front(s, eff("heal", { horror: 3 }), eff("draw"));
          break;
        case "02194":
          front(s, eff("gain", { amount: 3 }), eff("draw"));
          break;
        case "01088":
        case "12089":
          gainResources(s, s.player, 3);
          break;
        case "12005":
          gainResources(s, s.player, 2);
          front(s, eff("intuitionHeal"));
          break;
        case "01026":
        case "01036":
        case "01043":
          front(s, eff("originalCard", { source: c.code }));
          break;
        case "01037":
        case "12038":
          discover(s, 1);
          break;
        case "12024":
          discover(
            s,
            s.enemies.some((e) => e.location === s.player.location) ? 2 : 1,
          );
          break;
        case "12023":
          front(s, eff("search"));
          break;
        case "12043":
          front(
            s,
            eff("knowledgePick", { amount: s.player.clues >= 2 ? 8 : 5 }),
          );
          break;
        case "12037":
        case "12041": {
          const ens = engaged(s);
          if (!ens.length) break;
          const upgraded = c.code === C(41);
          const source = upgraded ? c.code : "cracks";
          if (ens.length === 1)
            front(
              s,
              eff("perform", {
                title: "evade",
                target: ens[0].id,
                source,
              }),
            );
          else
            choice(
              s,
              upgraded ? "Through the Cracks (2)" : "Through the Cracks",
              "Choose an engaged enemy to evade.",
              ens.map((en) =>
                option(en.id, card(en.code).name, [
                  eff("perform", {
                    title: "evade",
                    target: en.id,
                    source,
                  }),
                ]),
              ),
            );
          break;
        }
        case "12050": {
          const test = testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            "Breaking and Entering",
            s.player.location,
            "breaking",
          );
          test.addedSkill = "agility";
          break;
        }
        case "12051":
          front(s, eff("paintTown"));
          break;
        case "12052":
          front(s, eff("prestidigitation"));
          break;
        case "12055":
          front(
            s,
            eff("chooseFightTarget", {
              source: c.code,
              skill: "combat",
              amount: 2,
              data: { extra: 1 },
            }),
          );
          break;
        case "12079":
          choice(
            s,
            "Shove off!",
            "Choose an engaged enemy to evade.",
            engaged(s).map((en) =>
              option(en.id, card(en.code).name, [
                eff("perform", {
                  title: "evade",
                  target: en.id,
                  source: "shove",
                }),
              ]),
            ),
          );
          break;
        case "12006":
          break;
        case "60160": {
          const here = s.enemies.filter(
            (en) => en.location === s.player.location && !immune(en.code),
          );
          if (here.length === 1)
            front(s, eff("singTest", { target: here[0].id }));
          else if (here.length > 1)
            choice(
              s,
              "“Make ’em sing”",
              "Choose an enemy at your location. Test combat against its remaining health.",
              here.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · combat (${enemyHealth(s, en) - en.damage})`,
                  [eff("singTest", { target: en.id })],
                ),
              ),
            );
          break;
        }
        case "60164":
          front(s, eff("fitnessMove"));
          break;
        case "60174":
          // Physical Fitness (2): "After this move, heal 3 damage."
          front(s, eff("fitnessMove", { amount: 3 }));
          break;
        case "60173":
          s.player.flags.onTheBeat = Number(s.player.flags.onTheBeat || 0) + 1;
          log(
            s,
            "On the Beat: +3 skill value while investigating or parleying this turn.",
            "good",
          );
          break;
        case "60175":
          front(s, eff("reload", { amount: 5 }));
          break;
        case "60179":
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            "Stakeout",
            s.player.location,
            "60179",
            3,
          );
          break;
        case "60261":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60261",
              skill: "intellect",
              amount: 1,
            }),
          );
          break;
        case "60262": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60262" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Unflappable",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60263":
          draw(s, 3);
          break;
        case "60273":
          // Caustic Reaction (2): "You get +2 [intellect] and deal +1 damage
          // for this attack."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60273",
              skill: "intellect",
              amount: 2,
              data: { extra: 1 },
            }),
          );
          break;
        case "60271": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60271" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Unflappable",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60274": {
          const fits = hypnoTargets(s);
          const test = (id: string) => [eff("hypnoTest", { target: id })];
          if (fits.length === 1) front(s, ...test(fits[0].id));
          else
            choice(
              s,
              "Hypnotize",
              "Choose a non-Elite enemy at your location. The difficulty is its remaining health.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · intellect (${enemyHealth(s, en) - en.damage})`,
                  test(en.id),
                ),
              ),
            );
          break;
        }
        case "60278":
          // One at a time, starting with the investigator who plays it.
          front(
            s,
            ...survivors(s)
              .filter((p) => p.location === s.player.location)
              .sort(
                (a, b) =>
                  Number(b.code === s.player.code) -
                  Number(a.code === s.player.code),
              )
              .map((p) =>
                eff("psycho3", { actor: p.code, source: s.player.code }),
              ),
          );
          break;
        case "60282":
          // Commune with the Cosmos: "When you play Commune with the Cosmos,
          // you may take up to 3 horror."
          choice(
            s,
            "Commune with the Cosmos",
            "You may take up to 3 horror. If you succeed, discover 1 additional clue for each horror on you (to a maximum of 4).",
            [0, 1, 2, 3].map((n) =>
              option(
                String(n),
                n ? `Take ${n} horror` : "Take no horror",
                [
                  ...(n ? [eff("damage", { horror: n, source: "60282" })] : []),
                  eff("communeTest"),
                ],
                `${s.player.horror + n} horror on you`,
              ),
            ),
          );
          break;
        case "60264": {
          const here = survivors(s).filter(
            (p) => p.location === s.player.location,
          );
          const reveal = (code: string) => [
            eff("psychoReveal", { actor: code, source: s.player.code }),
          ];
          if (here.length === 1) front(s, ...reveal(here[0].code));
          else
            choice(
              s,
              "Psychoanalysis",
              "Choose an investigator at your location. Reveal the top 3 cards of their deck.",
              here.map((p) =>
                option(p.code, card(p.code).name, reveal(p.code)),
              ),
            );
          break;
        }
        case "60265": {
          const here = s.enemies.filter(
            (en) => en.location === s.player.location,
          );
          const calm = (id: string) => [eff("deEscalate", { target: id })];
          if (here.length === 1) front(s, ...calm(here[0].id));
          else
            choice(
              s,
              "De-Escalate",
              "Choose an enemy at your location. Heal horror equal to its horror value.",
              here.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.code).enemy_horror || 0} horror`,
                  calm(en.id),
                ),
              ),
            );
          break;
        }
        case "60266":
          front(s, eff("truthsCost", { data: { ids: [] } }));
          break;
        case "60364":
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            "Clean Sweep",
            s.player.location,
            "60364",
            2,
          );
          break;
        case "60365": {
          const fits = duesTargets(s);
          const pay = (id: string) => [eff("dues", { target: id })];
          if (fits.length === 1) front(s, ...pay(fits[0].id));
          else
            choice(
              s,
              "Pay Your Dues",
              "Choose a non-Elite enemy at your location. X is its remaining health.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · X = ${enemyHealth(s, en) - en.damage}`,
                  pay(en.id),
                ),
              ),
            );
          break;
        }
        case "60366": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60366" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Quick Exit",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60367":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60367",
              skill: "combat",
              amount: 2,
            }),
          );
          break;
        case "60483":
          // Bend Blood: "Fight ([willpower]). You get +3 [willpower] and deal
          // +1 damage for this attack."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60483",
              skill: "willpower",
              amount: 3,
              data: { extra: 1 },
            }),
          );
          break;
        case "60378":
          // A Sudden Fall (2): "Fight ([agility]). Add your [combat] to your
          // [agility] for this test."
          front(
            s,
            eff("chooseFightTarget", {
              source: "60378",
              skill: "agility",
              amount: 0,
              data: { added: "combat" },
            }),
          );
          break;
        case "60377": {
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", { title: "evade", target: id, source: "60377" }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else
            choice(
              s,
              "Quick Exit",
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60376": {
          // Clean Sweep (2): "Investigate ([agility]). Add your [intellect]
          // to your [agility] for this test."
          const test = testStart(
            s,
            "investigate",
            "agility",
            effectiveShroud(location(s)),
            "Clean Sweep",
            s.player.location,
            "60376",
          );
          test.addedSkill = "intellect";
          break;
        }
        case W.distraction:
          front(
            s,
            ...s.enemies
              .filter(
                (en) => en.location === s.player.location && !immune(en.code),
              )
              .map((en) => eff("testEvade", { id: en.id, code: c.code })),
          );
          break;
        case W.survive:
          s.player.flags.surviveTurn = true;
          log(
            s,
            "Will to Survive prevents chaos token draws for the rest of your turn.",
            "good",
          );
          break;
        case "60512":
          s.player.flags.willToSurvive = true;
          log(
            s,
            "Will to Survive: no chaos token for the next test this turn.",
            "good",
          );
          break;
        case C(70):
          front(s, eff("perform", { title: "investigate", source: c.code }));
          break;
        case "03197":
        case "60429":
          front(s, eff("recharge", { code: c.code }));
          break;
        case "03034":
        case "60413": {
          // Astral Travel: "Move to any revealed location and reveal a random
          // token from the chaos bag."
          const places = s.locations.filter(
            (l) =>
              l.active &&
              l.revealed &&
              l.code !== s.player.location &&
              !movementBlocked(s, l.code),
          );
          if (!places.length) break;
          choice(
            s,
            "Astral Travel",
            "Move to any revealed location.",
            places.map((l) =>
              option(l.code, card(l.code).name, [
                eff("move", { target: l.code }),
                eff("astralToken"),
              ]),
            ),
          );
          break;
        }
        case "60415":
          front(s, eff("fatesToken"));
          break;
        case "60416":
          if (gainResources(s, s.player, 1))
            log(s, "Voice of Ra: gain 1 resource.", "good");
          front(s, eff("raTokens"));
          break;
        case RM.memory:
          front(s, eff("doom", { source: "player", code: c.code, amount: 1 }));
          break;
        case RM.flame:
          front(s, eff("encounter"), eff("discover", { amount: 2 }));
          break;
        case RM.streak:
          front(s, eff("gain", { amount: 10 }));
          break;
        case RM.elusive:
        case RM.sneak:
          front(s, rmEffect(c.code));
          break;
        case RM.backstab:
        case "03194":
        case "60312":
        case "60323":
        case "60329":
          // Cheap Shot adds agility to combat. Backstab replaces combat
          // with agility and deals two additional damage.
          front(
            s,
            eff("chooseFightTarget", {
              source: c.code,
              skill:
                c.code === "60329" || c.code === RM.backstab
                  ? "agility"
                  : "combat",
              amount: e.amount || 0,
              data:
                c.code === "60329" || c.code === RM.backstab
                  ? { eventId: c.id, extra: 2 }
                  : { eventId: c.id, added: "agility" },
            }),
          );
          break;
        case DRM.bind:
        case RM.light:
        case RM.light2:
        case "60314":
        case "60324":
        case "60316": {
          // Slip Away and Sneak By: Evade. Sneak By gains 2 resources first.
          if (c.code === "60316") {
            if (gainResources(s, s.player, 2))
              log(s, "Sneak By: gain 2 resources.", "good");
          }
          const ens = engaged(s);
          const evade = (id: string) => [
            eff("perform", {
              title: "evade",
              target: id,
              source: c.code,
              amount: e.amount,
              data: { eventId: c.id },
            }),
          ];
          if (ens.length === 1) front(s, ...evade(ens[0].id));
          else if (ens.length)
            choice(
              s,
              def.name,
              "Choose an engaged enemy to evade.",
              ens.map((en) => option(en.id, card(en.code).name, evade(en.id))),
            );
          break;
        }
        case "60315":
        case "60328":
          // Pilfer: "This investigation uses [agility] instead of [intellect]."
          testStart(
            s,
            "investigate",
            "agility",
            effectiveShroud(location(s)),
            "Pilfer",
            s.player.location,
            c.code,
            e.amount || 0,
          ).eventId = c.id;
          break;
        case "60214":
          // Burning the Midnight Oil: "Investigate. When this action begins,
          // gain 2 resources."
          if (gainResources(s, s.player, 2))
            log(s, "Burning the Midnight Oil: gain 2 resources.", "good");
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            "Burning the Midnight Oil",
            s.player.location,
            "60214",
          );
          break;
        case "60215":
        case "60224": {
          const gain = crypticGain(c.code, s.player.hand.length);
          if (gainResources(s, s.player, gain))
            log(s, `Cryptic Writings: gain ${gain} resources.`, "good");
          break;
        }
        case "60221":
          front(s, eff("drawOne"), eff("glimpse"));
          break;
        case GU.hell:
        case GU.mano:
        case GU.vigilant:
          front(s, guard(c.code));
          break;
        case CS.stone:
        case CS.stone5:
        case CS.guidance:
        case CS.reasoning:
        case CS.diagrams:
          front(s, cs(c.code));
          break;
        case DWS.expose:
          playExpose(s, scholarRules, immune);
          break;
        case DWS.reality:
          beginReality(s, scholarRules);
          break;
        case DWS.plan:
          front(
            s,
            eff("chooseFightTarget", {
              source: c.code,
              skill: "intellect",
              amount: 0,
            }),
          );
          break;
        case "60225":
          front(
            s,
            eff("chooseFightTarget", {
              source: c.code,
              skill: "intellect",
              amount: 2,
            }),
          );
          break;
        case "60226":
          s.player.flags.mindOverMatter =
            Number(s.player.flags.mindOverMatter || 0) + 1;
          draw(s);
          break;
        case "60227":
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            def.name,
            s.player.location,
            c.code,
          );
          break;
        case "60216":
          discover(s, 2);
          break;
        case "60217": {
          // Occult Invocation: "As an additional cost to play Occult
          // Invocation, discard up to 2 cards from your hand."
          const most = Math.min(2, discardable(s).length);
          const fight = (n: number) => [
            ...(n
              ? [
                  eff("discardChoice", {
                    amount: n,
                    title: "Occult Invocation",
                  }),
                ]
              : []),
            eff("chooseFightTarget", {
              source: "60217",
              skill: "intellect",
              amount: n,
              data: { extra: n },
            }),
          ];
          if (!most) front(s, ...fight(0));
          else
            choice(
              s,
              "Occult Invocation",
              "Discard up to 2 cards: +1 intellect and +1 damage for each.",
              Array.from({ length: most + 1 }, (_, n) =>
                option(
                  String(n),
                  n ? `Discard ${n}` : "Discard none",
                  fight(n),
                ),
              ),
            );
          break;
        }
        case DWS.sketches:
        case "60218":
          draw(s, 3);
          break;
        case "60111":
          // Clean Them Out: "Fight. When this action begins, gain 2
          // resources."
          if (gainResources(s, s.player, 2))
            log(s, "Clean Them Out: gain 2 resources.", "good");
          front(
            s,
            eff("chooseFightTarget", {
              source: "60111",
              skill: "combat",
              amount: 0,
            }),
          );
          break;
        case "60114":
        case "60123": {
          // "Get over here!": "Move that enemy to your location, engage it,
          // and attack it."
          const pull = (id: string) => [
            eff("perform", { title: "engage", target: id }),
            eff("eventFight", { target: id, source: c.code, skill: "combat" }),
          ];
          const upgraded = c.code === "60123";
          const fits = overHereTargets(s, upgraded ? 2 : 1);
          if (fits.length === 1) front(s, ...pull(fits[0].id));
          else if (fits.length)
            choice(
              s,
              upgraded ? "“Get over here!” (2)" : "“Get over here!”",
              upgraded
                ? "Choose a non-Elite enemy up to two connections away."
                : "Choose a non-Elite enemy at your location or a connecting location.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.location).name}`,
                  pull(en.id),
                ),
              ),
            );
          break;
        }
        case "60116":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60116",
              skill: "combat",
              amount: 0,
              data: { extra: 1 },
            }),
          );
          break;
        case "60117":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60117",
              skill: "combat",
              amount: 1,
            }),
          );
          break;
        case "60132":
          front(
            s,
            eff("chooseFightTarget", {
              source: c.code,
              skill: "combat",
              data: { extra: 1, autoSuccess: true },
            }),
          );
          break;
        case "60121": {
          // The additional fight is independent of whether a Guardian asset
          // needs readying. Any unused fight-only actions expire this turn.
          s.player.flags.galvanize = Number(s.player.flags.galvanize || 0) + 1;
          log(
            s,
            "Galvanize grants one additional fight action this turn.",
            "good",
          );
          const eligible = s.player.assets.filter(
            (a) => a.exhausted && card(a.code).faction_code === "guardian",
          );
          if (eligible.length === 1)
            front(s, eff("readyAsset", { id: eligible[0].id }));
          else if (eligible.length)
            choice(
              s,
              "Galvanize",
              "Choose a Guardian asset to ready.",
              eligible.map((a) =>
                option(a.id, card(a.code).name, [
                  eff("readyAsset", { id: a.id }),
                ]),
              ),
            );
          break;
        }
        case "60125": {
          const foes = manoTargets(s);
          const hit = (id: string) =>
            eff("eventDamage", {
              source: c.code,
              amount: 2,
              data: { ids: [id] },
            });
          if (foes.length === 1) front(s, hit(foes[0].id));
          else if (foes.length)
            choice(
              s,
              "Mano a Mano (2)",
              "Deal 2 damage to an enemy engaged with you.",
              foes.map((en) => option(en.id, card(en.code).name, [hit(en.id)])),
            );
          break;
        }
        case "01024":
        case "60129":
          choice(
            s,
            c.code === "01024" ? "Dynamite Blast" : "Dynamite Blast (3)",
            "Deal 3 damage to each enemy and investigator at the chosen location.",
            blastTargets(s).map((at) =>
              option(
                at,
                card(at).name,
                [
                  eff("eventDamage", {
                    source: c.code,
                    amount: 3,
                    target: at,
                    data: {
                      ids: s.enemies
                        .filter((en) => en.location === at && !immune(en.code))
                        .map((en) => en.id),
                    },
                  }),
                ],
                [
                  ...survivors(s).filter((p) => p.location === at),
                  ...s.enemies.filter(
                    (en) => en.location === at && !immune(en.code),
                  ),
                ]
                  .map((x) => card(x.code).name)
                  .join(", "),
              ),
            ),
          );
          break;
        case "60130":
          front(s, eff("taunt"));
          break;
        case "60118": {
          // Stand Together: "Both you and that investigator gain 2 resources."
          const others = survivors(s).filter(
            (p) => p.code !== s.player.code && p.location === s.player.location,
          );
          const both = (code: string) => [
            eff("gain", { amount: 2 }),
            eff("gain", { actor: code, amount: 2 }),
          ];
          if (others.length === 1) front(s, ...both(others[0].code));
          else
            choice(
              s,
              "Stand Together",
              "Choose another investigator at your location.",
              others.map((p) =>
                option(p.code, card(p.code).name, both(p.code)),
              ),
            );
          break;
        }
        case "60564": {
          // Guerrilla Tactics: "Fight (combat) or Evade (agility). You get +1
          // skill value for this test and you may target an enemy at a
          // connecting location as if you were engaged with that enemy."
          const targets = guerrillaTargets(s);
          const here = (en: Enemy) =>
            en.location === s.player.location
              ? ""
              : ` at ${card(en.location).name}`;
          choice(
            s,
            "Guerrilla Tactics",
            "Fight with combat or evade with agility, +1 skill value.",
            targets.flatMap((en) => [
              option(
                `fight:${en.id}`,
                `Fight ${card(en.code).name}${here(en)}`,
                [
                  eff("eventFight", {
                    target: en.id,
                    source: "60564",
                    skill: "combat",
                    amount: 1,
                  }),
                ],
              ),
              ...(en.location !== s.player.location || engagedWith(en, s.player)
                ? [
                    option(
                      `evade:${en.id}`,
                      `Evade ${card(en.code).name}${here(en)}`,
                      [
                        eff("perform", {
                          title: "evade",
                          target: en.id,
                          source: "60564",
                        }),
                      ],
                    ),
                  ]
                : []),
            ]),
          );
          break;
        }
        case "60576": {
          // Guerrilla Tactics (2): "+2 skill value ... If you succeed, deal 1
          // damage to that enemy (in addition to its standard damage)."
          const targets = guerrillaTargets(s);
          const here = (en: Enemy) =>
            en.location === s.player.location
              ? ""
              : ` at ${card(en.location).name}`;
          choice(
            s,
            "Guerrilla Tactics",
            "Fight with combat or evade with agility, +2 skill value. On success, 1 more damage to that enemy.",
            targets.flatMap((en) => [
              option(
                `fight:${en.id}`,
                `Fight ${card(en.code).name}${here(en)}`,
                [
                  eff("eventFight", {
                    target: en.id,
                    source: "60576",
                    skill: "combat",
                    amount: 2,
                    data: { extra: 1 },
                  }),
                ],
              ),
              ...(en.location !== s.player.location || engagedWith(en, s.player)
                ? [
                    option(
                      `evade:${en.id}`,
                      `Evade ${card(en.code).name}${here(en)}`,
                      [
                        eff("perform", {
                          title: "evade",
                          target: en.id,
                          source: "60576",
                        }),
                      ],
                    ),
                  ]
                : []),
            ]),
          );
          break;
        }
        case "60577":
          // Respite: "Choose up to 3 level 0 event and/or skill cards in your
          // discard pile and shuffle them into your deck. Draw 1 card."
          front(s, eff("respite", { amount: 3, data: { picked: [] } }));
          break;
        case "60567":
          front(s, eff("stalkSearch"));
          break;
        case "60462":
          front(
            s,
            eff("chooseFightTarget", {
              source: "60462",
              skill: "willpower",
              amount: 0,
            }),
          );
          break;
        case "60463":
          // "As an additional cost to play Favor of Baalshandor, take 1 damage."
          front(
            s,
            eff("damage", { damage: 1, source: "60463" }),
            eff("favorChoose"),
          );
          break;
        case "60464":
          front(s, eff("infuse", { amount: 3 }));
          break;
        case "60465": {
          const fits = mirrorAssets(s);
          choice(
            s,
            "Mirror Form",
            "Choose a Spell or Charm asset in your hand to put into play. It is shuffled into your deck when the round ends.",
            fits.map((x) =>
              option(x.id, card(x.code).name, [eff("mirrorPut", { id: x.id })]),
            ),
          );
          break;
        }
        case "60466": {
          const fits = spiritualTargets(s);
          const charm = (id: string) => [eff("spiritualCharm", { target: id })];
          if (fits.length === 1) front(s, ...charm(fits[0].id));
          else
            choice(
              s,
              "Spiritual Charm",
              "Choose a non-Elite enemy at your location or a connecting location. It moves to you and engages you.",
              fits.map((en) =>
                option(
                  en.id,
                  `${card(en.code).name} · ${card(en.location).name} · gain ${(card(en.code).enemy_damage || 0) + (card(en.code).enemy_horror || 0)}`,
                  charm(en.id),
                ),
              ),
            );
          break;
        }
        case "60166":
          testStart(
            s,
            "investigate",
            "intellect",
            effectiveShroud(location(s)),
            "Stakeout",
            s.player.location,
            "60166",
            2,
          );
          break;
      }
      break;
    }
  }
}
/** Both free moves count only investigators still in the game. The Quad
 * has a group limit, while Merchant District has a per-investigator limit. */
export const quadMoveAvailable = (s: GameState) =>
  survivors(s).length <= 2 &&
  ((s.player.location === C(116) && !s.flags.quad) ||
    (s.player.location === C(151) && !s.player.flags.merchantDistrict));
function useLocationMove(s: GameState) {
  if (s.player.location === C(151)) s.player.flags.merchantDistrict = true;
  else s.flags.quad = true;
}
/** Every way Tommy Muldoon can pay for a Firearm in his hand: 1 resource, or
 * a Firearm asset he controls, then the card's own cost. Copies of one card
 * are interchangeable. */
function tommyPlays(s: GameState) {
  const inHand = [
    ...new Map(
      s.player.hand.filter((c) => isFirearm(c.code)).map((c) => [c.code, c]),
    ).values(),
  ];
  const inPlay = s.player.assets.filter((a) => isFirearm(a.code));
  return inHand.flatMap((c) => {
    const cost = card(c.code).cost || 0;
    return [
      ...(s.player.resources >= cost + 1
        ? [{ card: c, source: "resource", cost }]
        : []),
      ...(s.player.resources >= cost
        ? inPlay.map((a) => ({ card: c, source: a.id, cost }))
        : []),
    ];
  });
}
export function canAct(
  s: GameState,
  kind: string,
  target?: string,
  source?: string,
): string | null {
  const inWindow = !!s.window;
  if (!roleLegal(s.player, asset(s, source)?.code || asset(s, target)?.code))
    return "Choose an ability of Lola’s current role.";
  if (
    s.status !== "playing" ||
    s.player.status !== "active" ||
    (!inWindow && (s.player.turnEnded || s.phase !== "investigation")) ||
    s.event ||
    s.test ||
    s.decision ||
    (!inWindow && s.queue.length) ||
    !mayParticipate(s, s.player.code)
  )
    return "Finish the current resolution first.";
  const fast =
    parisFast.includes(kind) ||
    kind === "echoAdvance" ||
    kind === "museumGuard" ||
    activityFast.includes(kind) ||
    altarFast.includes(kind) ||
    unseenFast.includes(kind) ||
    kind === "sentinelGate" ||
    kind === "risePush" ||
    kind === "dimFlip" ||
    DRM_FAST.includes(kind) ||
    GEAR_FAST.includes(kind) ||
    PEOPLE_FAST.includes(kind) ||
    trainFast.includes(kind) ||
    kind === "relief" ||
    kind === "readyPete" ||
    kind === "followTrail" ||
    kind === "leaveStudy" ||
    originalFast.includes(kind) ||
    SEEKER_FAST.includes(kind) ||
    RM_FAST.includes(kind) ||
    [
      "strayCat",
      "clueDamage",
      "elokossClue",
      "containFire",
      "olivier",
      "jumpsuit",
      "wrench",
      "charm",
      "customGrip",
      "occultRecords",
      "grandmere",
      "initiate",
      "bowl",
      "loner",
      "relentless",
      "lonnie",
      "raven",
      "magnify",
      "wellReady",
      "rations",
      "canteen",
    ].includes(kind) ||
    (kind === "move" && quadMoveAvailable(s));
  if (inWindow && !fast) return "Only Fast abilities are legal in this window.";
  if (fast && holds(s.player, CC.anxiety) && kind !== "move")
    return "Whispers in Your Head prevents Fast abilities.";
  if (kind === "resource" && s.player.location === MUSEUM.entrance)
    return "You cannot gain resources at the Museum Entrance.";
  if (kind === "resource" && s.player.location === ALTAR.store)
    return "You cannot gain resources at Osborn’s General Store.";
  if (kind === "resource" && resourceBlocked(s))
    return "O’Bannion’s Thug prevents gaining resources.";
  const ability = asset(s, target) || asset(s, source);
  if (ability && allyBlanked(s.player, ability.code))
    return "Unhallowed Country blanks this Ally’s abilities.";
  if (originalActions.includes(kind)) {
    if (necronomicon(s.player))
      return "The Necronomicon forbids abilities on your other assets.";
    const reason = originalBlocked(s, kind, target, immune);
    if (reason) return reason;
  }
  if (RM_ACTIONS.includes(kind)) {
    const reason = rogueMysticBlocked(s, rogueMysticRules, kind, target);
    if (reason) return reason;
  }
  if (DRM_FAST.includes(kind))
    return dunwichAbilityBlocked(s, kind, target, drmRules);
  if (kind === "shortcutMove")
    return scholarActivation(s, kind, target!, libraryRules);
  if (
    kind === "fieldAid" ||
    kind === "translate" ||
    kind === "solutionHeal" ||
    kind === "esotericAtlas" ||
    TOME_ACTIONS.includes(kind) ||
    SEEKER_FAST.includes(kind)
  ) {
    const a = asset(s, target);
    if (!a || !seekerAbilities(s, a).some((action) => action.kind === kind))
      return "Choose an asset you control with this ability.";
    if (necronomicon(s.player))
      return "The Necronomicon forbids abilities on your other assets.";
    if (
      (TOME_ACTIONS.includes(kind) ||
        kind === "farsight" ||
        kind === "grimoire") &&
      a.exhausted
    )
      return `${card(a.code).name} is exhausted.`;
    if (kind === "pathfinder") {
      if (inWindow && !ownTurn(s))
        return "Use Pathfinder only during your turn.";
      if (a.exhausted) return "Pathfinder is exhausted.";
      if (engaged(s).length)
        return "Disengage from all enemies before using Pathfinder.";
      if (!moveDestinations(s).length)
        return "There is no accessible connecting location.";
    }
    const blockedByScholar = scholarActivation(s, kind, target!, libraryRules);
    if (blockedByScholar) return blockedByScholar;
    if (kind === "fieldAid") {
      if (!a.uses) return "First Aid has no supplies left.";
      if (!aidOptions(s).length) return "No damaged investigator or Ally here.";
    }
    if (kind === "solutionHeal") {
      if (!a.uses) return "Restorative Concoction has no supplies left.";
      if (!restorativeTargets(s).length)
        return "No investigator here has damage you can heal.";
    }
    if (kind === "grimoire") {
      if (inWindow && !ownTurn(s))
        return "Use Mysterious Grimoire only during your turn.";
      if (!tomeSecrets(s, a)) return "Mysterious Grimoire has no secrets left.";
      if (!s.player.deck.length) return "Your deck is empty.";
    }
    if (kind === "esotericAtlas") {
      if (!tomeSecrets(s, a)) return "Esoteric Atlas has no secrets left.";
      if (!atlasLocations(s, 1).length)
        return "No revealed location within 3 connections.";
    }
    if (kind === "darkKnowledge") {
      if (!darkTargets(s).length)
        return "No enemy here can receive the damage.";
      if (!darkSources(s).length)
        return "No damaged player card at your location.";
    }
    if (
      kind === "secretsRevealed" &&
      !location(s).clues &&
      !moveDestinations(s, tomeActions(s) - Number(daisyAction(s, kind))).length
    )
      return "There is no clue here or connecting location to move to.";
    if (kind === "farsight") {
      if (inWindow && !ownTurn(s)) return "Use Farsight only during your turn.";
      if (s.player.hand.length < 8)
        return "Farsight requires at least 8 cards in hand.";
      if (!farsightEvents(s).length) return "No event in hand you can play.";
    }
    if (a.code === "60233") {
      const cost = kind === "petrusDraw" ? 2 : kind === "petrusClue" ? 3 : 4;
      if (tomeSecrets(s, a) < cost) return `You need ${cost} secrets.`;
      if (kind === "petrusClue" && !petrusClues(s).length)
        return "No clues at any location.";
      if (kind === "petrusDamage" && !petrusEnemies(s).length)
        return "No eligible enemy engaged with you.";
    }
  }
  if (
    necronomicon(s.player) &&
    ([
      "forbiddenKnowledge",
      "scrying",
      "bookShadows",
      "catBurglar",
      "strayCat",
      "olivier",
      "jumpsuit",
      "wrench",
      "charm",
      "grandmere",
      "initiate",
      "bowl",
    ].includes(kind) ||
      (["investigate", "fight", "evade"].includes(kind) && source))
  )
    return "The Necronomicon forbids abilities on your other assets.";
  if (kind === "charm") {
    const charm = has(s, C(61));
    if (!charm || charm.exhausted || charm.uses <= 0)
      return "Lucky Charm must be ready and have a charge.";
    if (!charmSources(s, target).length)
      return `Nothing at this location has ${target} to move.`;
    // The charge is paid before the choices; refuse when no card you control
    // could receive the token, so the ability never resolves to nothing.
    if (
      !charmSources(s, target).some(
        (c) => charmDestinations(s, target!, c.id).length,
      )
    )
      return `None of your cards can take that ${target}.`;
  }
  if (kind === "necronomicon" && !s.player.threats.includes(C(12)))
    return "The Necronomicon is not in your threat area.";
  if (
    inWindow &&
    [
      "olivier",
      "jumpsuit",
      "move",
      "customGrip",
      "occultRecords",
      "loner",
    ].includes(kind) &&
    !ownTurn(s)
  )
    return "This ability is only available during your turn.";
  if (kind === "customGrip") {
    if (asset(s, target)?.code !== "60162")
      return "Custom Grip is not attached to a Firearm you control.";
    // "During your turn, except during an action."
    if (s.window?.test) return "Custom Grip cannot be used during an action.";
  }
  if (["grandmere", "initiate", "bowl"].includes(kind)) {
    const a = asset(s, target);
    const code = { grandmere: "60452", initiate: "60455", bowl: "60456" }[kind];
    if (
      !a ||
      (a.code !== code &&
        !(kind === "initiate" && [RM.initiate, CG.initiate].includes(a.code)))
    )
      return "Choose the card you control.";
    if (a.exhausted) return `${card(a.code).name} is exhausted.`;
    if (kind === "grandmere" && !chargedAssets(s).length)
      return "No asset at your location is missing a charge.";
    if (kind === "initiate" && !s.player.deck.length)
      return "Your deck is empty.";
    if (kind === "bowl" && a.uses <= 0)
      return "Offering Bowl has no offerings.";
  }
  if (["encyclopedia", "feedMind", "forbiddenTome"].includes(kind)) {
    const a = asset(s, target);
    const code = {
      encyclopedia: "60208",
      feedMind: "60209",
      forbiddenTome: "60210",
    }[kind];
    if (!a || a.code !== code) return "Choose the card you control.";
    if (a.exhausted) return `${card(a.code).name} is exhausted.`;
    if (a.uses <= 0) return `${card(a.code).name} has no secrets left.`;
  }
  if (kind === "raven") {
    const a = asset(s, target);
    if (!a || a.code !== "60509") return "Choose your Mysterious Raven.";
    if (!location(s).clues) return "No clue on your location.";
  }
  if (kind === "courage") {
    const a = asset(s, target);
    if (!a || a.code !== "60320") return "Choose your Liquid Courage.";
    if (!a.uses) return "Liquid Courage has no supplies left.";
    if (!courageTargets(s).length) return "No investigator here has horror.";
  }
  if (kind === "lonnie") {
    const a = asset(s, target);
    if (!a || a.code !== "60309") return "Choose your Lonnie Ritter.";
    if (a.exhausted) return "Lonnie Ritter is exhausted.";
    if (s.player.resources < 1) return "Lonnie Ritter needs 1 resource.";
    if (!lonnieItems(s).length) return "No Item asset at your location.";
  }
  if (kind === "relentless") {
    const a = asset(s, target);
    if (!a || a.code !== "60109") return "Choose your Relentless.";
    if (!a.damage) return "Relentless holds no damage.";
  }
  if (kind === "rations") {
    // Extra Rations: "Heal 1 damage from your investigator or an Ally asset
    // you control."
    const a = asset(s, target);
    if (!a || a.code !== "60570") return "Choose your Extra Rations.";
    if (a.exhausted) return "Extra Rations is exhausted.";
    if (a.uses <= 0) return "Extra Rations has no supplies left.";
    if (!rationTargets(s).length) return "Nothing you control has damage.";
  }
  if (kind === "canteen") {
    const a = asset(s, target);
    if (!a || a.code !== "60573") return "Choose your Canteen.";
    if (a.exhausted) return "Canteen is exhausted.";
    if (a.uses <= 0) return "Canteen has no supplies left.";
    if (s.player.horror <= 0) return "You have no horror.";
  }
  if (kind === "longbow") {
    const a = asset(s, target);
    if (!a || a.code !== "60580") return "Choose your Longbow.";
    if (a.uses >= printedUses(a.code)) return "Longbow already has its arrow.";
  }
  if (kind === "sledgehammer") {
    if (asset(s, source)?.code !== C(28)) return "Choose your Sledgehammer.";
    if (s.player.actions + fightDiscount(s, kind) < 2)
      return "You need 2 actions.";
    return canAct(s, "fight", target, source);
  }
  if (kind === "winchester") {
    // Winchester Model 52: "Discard Winchester Model 52: Fight."
    const a = asset(s, source);
    if (!a || a.code !== "60575") return "Choose your Winchester Model 52.";
    const base = canAct(s, "fight", target);
    if (base) return base;
  }
  if (kind === "wellReady") {
    const a = asset(s, target);
    if (!a || a.code !== "60381") return "Choose your Well Connected.";
    if (!a.exhausted) return "Well Connected is ready.";
    if (s.player.resources < 2) return "Not enough resources.";
    if (s.player.flags.wellReady) return "Limit once per round.";
  }
  if (kind === "magnify") {
    const a = asset(s, target);
    if (!a || !["60270", "01040"].includes(a.code))
      return "Choose your Magnifying Glass (1).";
    if (location(s).clues > 0) return "There are clues on your location.";
  }
  if (kind === "bast") {
    const a = asset(s, target);
    if (!a || a.code !== "60279") return "Choose your Words of Bast.";
    if (tomeSecrets(s, a) <= 0) return "Words of Bast has no secrets left.";
  }
  if (kind === "loner") {
    const a = asset(s, target);
    if (!a || a.code !== "60557") return "Choose your Loner.";
    if (a.exhausted) return "Loner is exhausted.";
    if (!emptyConnections(s).length) return "No empty connecting location.";
  }
  if (kind === "guinee") {
    if (!s.player.threats.includes("60453"))
      return "Called to Guinée is not in your threat area.";
    if (discardable(s).length < 3)
      return "Discard 3 cards from your hand to discard Called to Guinée.";
  }
  if (
    kind === "evade" &&
    source &&
    !exhaustToEvade(asset(s, source)?.code) &&
    asset(s, source)?.code !== F.extinguisher &&
    asset(s, source)?.code !== DWS.freezing &&
    !isWillpowerEvade(asset(s, source)?.code || "")
  )
    return "Choose an asset with an Evade ability, such as Shadowmeld.";
  if (
    kind === "evade" &&
    exhaustToEvade(asset(s, source)?.code) &&
    asset(s, source)?.exhausted
  )
    return "This evasion asset is exhausted.";
  if (
    kind === "evade" &&
    asset(s, source)?.code === DWS.freezing &&
    !asset(s, source)?.uses
  )
    return "Freezing Variant has no supplies left.";
  if (
    kind === "evade" &&
    FINE_SPELLS[asset(s, source)?.code || ""]?.kind === "evade" &&
    asset(s, source)!.uses <= 0
  )
    return "Ineffable Truth has no charges.";
  if (kind === "fame") {
    const a = asset(s, target);
    if (!a || a.code !== "60358") return "Choose your Fame.";
    if (a.uses <= 0) return "Fame has no renown left.";
    if (!s.enemies.some((en) => en.location === s.player.location))
      return "Fame needs an enemy at your location.";
  }
  if (kind === "grapevine") {
    const a = asset(s, target);
    if (!a || !["60359", "60374"].includes(a.code))
      return "Choose your Grapevine.";
    if (a.exhausted) return "The Grapevine is exhausted.";
    if (a.uses <= 0) return "The Grapevine has no rumors left.";
    const en = activeEnemy(s, source);
    if (!en) return "Choose an enemy.";
    if (!s.locations.find((l) => l.code === en.location)?.revealed)
      return "That enemy is not at a revealed location.";
    const reach = a.code === "60374" ? 3 : 2;
    if (distance(s, s.player.location, en.location) > reach)
      return `That enemy is more than ${reach} connections away.`;
    if (
      en.location !== s.player.location &&
      !shortestSteps(s, en.location, 1, true).length
    )
      return "You cannot pay movement costs along a shortest path.";
  }
  if (["psychology", "scroll", "occultRecords"].includes(kind)) {
    const a = asset(s, target);
    const code = {
      psychology: "60252",
      scroll: "60259",
      occultRecords: "60256",
    }[kind];
    if (!a || a.code !== code) return "Choose the card you control.";
    if (kind !== "psychology" && a.exhausted)
      return `${card(a.code).name} is exhausted.`;
    if (kind !== "psychology" && tomeSecrets(s, a) <= 0)
      return `${card(a.code).name} has no secrets left.`;
    if (
      kind === "occultRecords" &&
      !survivors(s).some(
        (p) => p.location === s.player.location && p.horror > 0,
      )
    )
      return "Nobody at your location has horror to heal.";
  }
  if (kind === "ironSights") {
    const sights = asset(s, target);
    if (sights?.code !== "60163")
      return "Iron Sights is not attached to a Firearm you control.";
    if (sights.exhausted) return "Iron Sights is exhausted.";
  }
  if (kind === "tommy") {
    if (voices(s.player)) return "Dissonant Voices prevents playing assets.";
    if (s.player.flags.languor_asset)
      return "Languor prevents playing assets this round.";
    if (printedInvestigator(s) !== "60151")
      return "Only Tommy Muldoon has this ability.";
    if (!target) {
      // The interface asks which Firearm and which cost afterwards.
      if (!s.player.hand.some((c) => isFirearm(c.code)))
        return "No Firearm asset in your hand.";
      if (!tommyPlays(s).length)
        return "Not enough resources for a Firearm in your hand.";
    } else {
      const c = handCard(s, target);
      if (!c || !isFirearm(c.code))
        return "Choose a Firearm asset in your hand.";
      const byResource = source === "resource";
      if (!byResource && !isFirearm(asset(s, source)?.code || ""))
        return "Spend 1 resource or discard a Firearm asset you control.";
      if (s.player.resources < (card(c.code).cost || 0) + (byResource ? 1 : 0))
        return "Not enough resources.";
    }
  }
  const baseCost = TOME_ACTIONS.includes(kind)
    ? tomeActions(s)
    : kind === "museumOffice"
      ? museumOfficeCost(s.player)
      : kind === "curtainDraw" || kind === "oathJacket"
        ? 2
        : kind === "curtainHeal" || kind === "dimStranger"
          ? 3
          : kind === "riseShift" ||
              kind === "discardWhisper" ||
              kind === "searchIzzie" ||
              kind === "library" ||
              kind === "studentUnion" ||
              (kind === "district" && target === C(153))
            ? 2
            : kind === "investigate"
              ? 1 + investigationTax(target || s.player.location)
              : kind === "removeThreat"
                ? threatActionCost(target)
                : fightIcons(kind)
                  ? fightIcons(kind) - fightDiscount(s, kind)
                  : fast ||
                      (kind === "evade" &&
                        printedInvestigator(s) === C(7) &&
                        !s.player.flags.extraEvade)
                    ? 0
                    : 1;
  const cost =
    baseCost +
    kingTax(s, kind, target) -
    Number(daisyAction(s, kind, target, source)) +
    (fast ? 0 : frozenCost(s.player, kind));
  if (s.player.actions < cost)
    return `You need ${cost} action${cost === 1 ? "" : "s"}.`;
  if (activityActions.includes(kind))
    return activityBlocked(s, kind, target, scholarRules);
  if (museumActions.includes(kind))
    return museumBlocked(s, kind, target, scholarRules);
  if (altarActions.includes(kind)) return altarBlocked(s, kind, target);
  if (kingActions.includes(kind)) return kingReason(s, kind, target);
  if (echoActions.includes(kind))
    return echoBlocked(s, kind, target, guestRules);
  if (parisActions.includes(kind))
    return parisBlocked(s, kind, target, parisRules);
  if (unseenActions.includes(kind) || sentinelActions.includes(kind)) {
    const action = [...unseenControls(s), ...sentinelControls(s)].find(
      (x) => x.kind === kind && x.target === target,
    );
    return action
      ? action.blocked || null
      : "This ability is unavailable here.";
  }
  if (ccActions.includes(kind)) {
    const action = sharedCarcosaControls(s).find(
      (a) => a.kind === kind && a.target === target,
    );
    return action
      ? action.blocked || null
      : "This encounter ability is unavailable.";
  }
  if (dimActions.includes(kind)) {
    const control = dimControls(s).find(
      (a) => a.kind === kind && a.target === target,
    );
    return control ? control.blocked || null : "This ability is unavailable.";
  }
  if (riseActions.includes(kind)) {
    const control = riseControls(s).find(
      (a) => a.kind === kind && a.target === target,
    );
    return control ? control.blocked || null : "This ability is unavailable.";
  }
  if (trainKinds.includes(kind)) {
    if (survivorKinds.includes(kind) && necronomicon(s.player))
      return "The Necronomicon forbids this asset ability.";
    if (kind === "lanternHit" && !roleLegal(s.player, V.lantern))
      return "Choose an ability of Lola’s current role.";
    if (kind === "oathPass" && necronomicon(s.player))
      return "The Necronomicon forbids this asset ability.";
    if (keenActions.includes(kind) && necronomicon(s.player))
      return "The Necronomicon forbids this asset ability.";
    const action = trainActions(s).find(
      (x) => x.kind === kind && x.target === target,
    );
    return action
      ? action.blocked || null
      : "This ability is unavailable here.";
  }
  if (kind === "district") return districtBlocked(s, target);
  if (kind === "masksLocation") return masksLocationBlocked(s, target);
  if (kind === "masksDraw") {
    if (s.scenarioId !== MASK.scenario || !s.cultistDeck?.length)
      return "The Cultist deck is empty.";
    const needed = 2 * partySize(s);
    if (groupClues(s) < needed)
      return `You need ${needed} available group clues.`;
  }
  if (kind === "relief") {
    const a = asset(s, target);
    if (!a || !["02116", "02117"].includes(a.code) || !a.uses || a.exhausted)
      return "Exhaust an asset with a supply.";
    return (a.code === "02116" ? s.player.horror : s.player.damage)
      ? null
      : "Nothing to heal.";
  }
  if (kind === "solution")
    return asset(s, target)?.code === "02021"
      ? null
      : "Choose your unidentified solution.";
  if (kind === "legacyHeal") {
    const a = asset(s, target);
    return a &&
      ["02024", "02030"].includes(a.code) &&
      a.uses > 0 &&
      survivors(s).some((q) => q.location === s.player.location && q.horror)
      ? null
      : "Requires one use and an investigator with horror here.";
  }
  const gearCheck = gearBlock(s, kind, target);
  if (gearCheck !== undefined) return gearCheck;
  const personCheck = checkPerson(s, kind, target);
  if (personCheck !== undefined) return personCheck;
  if (kind === "readyPete")
    return printedInvestigator(s) === DW.pete &&
      !s.player.flags.pete &&
      canReady(s.player) &&
      !!asset(s, target)?.exhausted &&
      discardable(s).length
      ? null
      : "Discard a card once per round to ready an asset.";
  if (kind === "searchIzzie")
    return party(s).some((q) => q.flags["game_izzie_" + s.player.location]) &&
      !location(s).lockedDoor &&
      s.player.location !== X.parlor
      ? null
      : "Investigate the location with Searching for Izzie.";
  if (kind === "followTrail")
    return s.scenarioId !== DEV.scenario ||
      s.act !== 1 ||
      devourerAwake(s) ||
      s.phase !== "investigation" ||
      !!s.window?.test
      ? "Advance during your turn on the trail."
      : groupClues(s) < 3 * partySize(s)
        ? "Find 3 clues per investigator."
        : null;
  if (kind === "disruptRitual")
    return s.scenarioId !== DEV.scenario ||
      s.act !== 3 ||
      devourerAwake(s) ||
      !["willpower", "agility"].includes(target || "")
      ? "The ritual is unavailable."
      : !s.player.clues || masksHunterLocked(s)
        ? "Spend 1 clue."
        : null;
  if (kind === "quietGlade")
    return s.player.location !== DEV.glade || s.player.flags.quietGlade
      ? "Use Quiet Glade once per turn."
      : (
            target === "damage"
              ? s.player.damage
              : target === "horror"
                ? s.player.horror
                : 0
          )
        ? null
        : "Nothing to heal.";
  if (kind === "offerLita")
    return devourerAwake(s) &&
      s.player.assets.some((a) => a.code === LITA) &&
      s.enemies.some(
        (en) => en.code === DEV.boss && en.location === s.player.location,
      )
      ? null
      : "You must control Lita Chantler at Umôrdhoth’s location.";
  if (kind === "leaveStudy" || kind === "parleyLita")
    return gatheringAction(s, kind);
  if (kind === "uncover") {
    if (s.scenarioId !== C(133) || !s.underLocations?.[s.player.location])
      return "No facedown card beneath this location.";
    if (groupClues(s) < 2 * partySize(s))
      return `Requires ${2 * partySize(s)} group clues.`;
  }
  if (kind === "containFire") {
    if (
      s.scenarioId !== C(168) ||
      s.act !== 2 ||
      ritualAwake(s) ||
      !location(s).fire
    )
      return "Requires Stop the Rite and Fire! at your location.";
    if (groupClues(s) < partySize(s))
      return `Requires ${partySize(s)} group clues.`;
  }
  if (
    kind === "sluice" &&
    (s.player.location !== C(175) ||
      !["agility", "combat"].includes(source || ""))
  )
    return "Choose combat or agility at Sluice Control.";
  if (kind === "investigate") {
    const l = s.locations.find((l) => l.code === (target || s.player.location));
    if (!l?.active || !l.revealed) return "Choose a revealed location.";
    if (
      l.lockedDoor &&
      !(asset(s, source)?.code === DW.duke && moveDestinations(s, 1).length)
    )
      return "Locked Door prevents investigating this location.";
    const blocked = museumInvestigationBlocked(s, l);
    if (blocked) return blocked;
    if (
      l.code === X.parlor &&
      !(asset(s, source)?.code === DW.duke && moveDestinations(s, 1).length)
    )
      return "You cannot investigate the Parlor Car.";
    if (l.code !== s.player.location) {
      const a = asset(s, source);
      if (
        !(a && TOOLS[a.code]?.remote) ||
        (a.code !== CS.know && !availableConnections(s).includes(l.code))
      )
        return "Investigate here or use Local Map or In the Know.";
    }
    if (source) {
      const a = asset(s, source);
      const tool = a && TOOLS[a.code];
      if (!a || !tool) return "This asset cannot investigate.";
      if (
        tool.remote &&
        a.code !== CS.know &&
        !availableConnections(s).includes(l.code)
      )
        return `${card(a.code).name} requires a revealed connecting location.`;
      if (tool.exhausts && a.exhausted)
        return `${card(a.code).name} is exhausted.`;
      if (tool.spendOnUse && tomeSecrets(s, a) <= 0)
        return "This asset has no uses left.";
      if (tool.ability === "set" && tomeSecrets(s, a) <= 0)
        return `${card(a.code).name} has no secrets left.`;
    }
  }
  if (
    [
      "fight",
      "evade",
      "engage",
      "parley",
      "clueDamage",
      "elokossClue",
      "strayCat",
    ].includes(kind)
  ) {
    const en = activeEnemy(s, target);
    if (!en) return "Choose an enemy.";
    if (
      en.location !== s.player.location &&
      !(
        kind === "engage" &&
        s.player.location === C(113) &&
        availableConnections(s).includes(en.location)
      )
    )
      return "That enemy is at another location.";
    // Aloof: "An investigator cannot attack an aloof enemy while that enemy
    // is not engaged."
    // Becky's reaction lets her attack ignore the aloof keyword.
    const becky = asset(s, source);
    if (kind === "fight" && forbidsAttack(s.player, en))
      return "Gift of Madness (Pity) prevents attacking Possessed enemies.";
    if (kind === "fight" && hiddenBrood(en) && becky?.code !== U.formula)
      return "Only Esoteric Formula can attack the Brood.";
    if (
      kind === "fight" &&
      becky?.code === U.formula &&
      !hasTrait(en.code, "Abomination")
    )
      return "Esoteric Formula only attacks Abominations.";
    if (
      kind === "fight" &&
      en.aloof &&
      !en.engaged &&
      !(
        becky &&
        WEAPONS[becky.code]?.ability === "becky" &&
        !becky.exhausted
      ) &&
      // Longbow: "This attack ignores the aloof keyword."
      !(becky && WEAPONS[becky.code]?.ability === "longbow")
    )
      return "This enemy is aloof: it cannot be attacked unless it is engaged.";
    if (kind === "evade" && !engagedWith(en, s.player))
      return "You can only evade an enemy engaged with you.";
    if (kind === "evade" && en.code === S.yog && !en.blanked)
      return "Yog-Sothoth cannot be evaded.";
    if (
      kind === "strayCat" &&
      (!has(s, W.cat) || hasTrait(en.code, "Elite") || immune(en.code))
    )
      return "Discard a Stray Cat to evade a non-Elite enemy here.";
    if (kind === "engage" && massive(en))
      return "Massive enemies engage everyone here while ready.";
    if (kind === "engage" && stealthBlocks(s.player, en))
      return "Stealth prevents this enemy from engaging you until the end of your turn.";
    if (kind === "engage" && engagedWith(en, s.player))
      return "That enemy is already engaged with you.";
    if (
      kind === "elokossClue" &&
      (en.code !== C(179) || s.player.clues < partySize(s))
    )
      return `Faint Embers requires ${partySize(s)} of your own clues.`;
    if (kind === "parley") {
      const action = parleyAction(s, en);
      if (!action) return "This enemy has no Parley action.";
      if (en.code === MASK.herman && discardable(s).length < 4)
        return "Herman Collins requires four non-weakness cards.";
      if (
        en.code === MASK.peter &&
        (s.player.clues < 2 || masksHunterLocked(s))
      )
        return "You must be able to spend two of your own clues.";
      if (s.player.resources < action.cost)
        return `You need ${action.cost} resource${action.cost === 1 ? "" : "s"} to parley.`;
    }
    if (
      kind === "clueDamage" &&
      (scenarioFor(s) !== CHAPTERS[0] ||
        s.act !== 4 ||
        groupClues(s) < partySize(s))
    )
      return `Blaze of Glory requires ${partySize(s)} group clues.`;
    if (kind === "fight" && source) {
      const a = asset(s, source);
      if (!a || !WEAPONS[a.code]) return "Choose a weapon.";
      if (a.code === F.springfield && engagedWith(en, s.player))
        return "Springfield M1903 cannot attack an enemy engaged with you.";
      if (WEAPONS[a.code].reactionOnly)
        return `${card(a.code).name} only fires after an enemy attacks you.`;
      if (WEAPONS[a.code].exhausts && a.exhausted)
        return `${card(a.code).name} is exhausted.`;
      if (
        (WEAPONS[a.code].uses === "ammo" || WEAPONS[a.code].spendOnUse) &&
        a.uses <= 0
      )
        return a.code === DWS.acid
          ? "Acidic Ichor has no supplies left."
          : `${card(a.code).name} is out of ammunition.`;
      if (WEAPONS[a.code].ability === "ra" && tomeSecrets(s, a) <= 0)
        return `${card(a.code).name} has no secrets left.`;
    }
  }
  if (kind === "move" && !availableConnections(s).includes(target || ""))
    return "That location is not connected.";
  if ((kind === "move" || kind === "olivier") && target) {
    const blocked = movementBlocked(s, target, cost);
    if (blocked) return blocked;
  }
  if (kind === "extinguish" && !location(s).fire)
    return "There is no fire here.";
  if (kind === "unlock" && ["combat", "agility"].includes(target || ""))
    return location(s).lockedDoor ? null : "There is no Locked Door here.";
  if (
    kind === "unlock" &&
    (!location(s).arcaneLock ||
      !["willpower", "intellect"].includes(target || ""))
  )
    return "Choose willpower or intellect to remove an Arcane Lock here.";
  if (
    kind === "rest" &&
    (s.player.location !== C(117) || s.player.flags.game_dormRest)
  )
    return "Rest is only available once per game in the Dormitories.";
  if (kind === "rest" && !s.player.damage && !s.player.horror)
    return "There is no damage or horror to heal.";
  if (
    kind === "library" &&
    (s.player.location !== C(120) || s.player.flags.game_library)
  )
    return "The library action is only available once per game.";
  if (
    kind === "removeThreat" &&
    (!survivors(s).some(
      (p) =>
        p.code === (source || s.player.code) &&
        p.location === s.player.location &&
        p.threats.includes(target || ""),
    ) ||
      !REMOVABLE_THREATS.has(target || ""))
  )
    return "This threat is not in play.";
  if (
    kind === "resign" &&
    s.scenarioId !== C(133) &&
    s.scenarioId !== MASK.scenario
  ) {
    if (s.museum)
      return s.player.location === MUSEUM.entrance
        ? null
        : "Resign at the Museum Entrance.";
    if (s.altar)
      return s.player.location === ALTAR.commons
        ? null
        : "Resign at Village Commons.";
    if (s.king)
      return s.player.location === K.foyer ? null : "Resign in the Foyer.";
    if (s.echoes)
      return s.player.location === ECHO.entry
        ? null
        : "Resign in the Entry Hall.";
    if (atUnseen(s))
      return village(s.player.location) ? null : "Resign in Dunwich Village.";
    if (atSentinel(s))
      return s.player.location === D.base
        ? null
        : "Resign at the Base of the Hill.";
    if (atHouse(s))
      return houseExit(s) ? null : "Resign at La Bella Luna or the Back Alley.";
    if (atCurtain(s))
      return curtainExit(s)
        ? null
        : "Defeat the stranger and resign at the Lobby.";
    if (s.oath)
      return oathExit(s)
        ? null
        : "Resign at the Garden while no enemy there is ready and you can use location abilities.";
    if (atExpress(s)) return "You must restart the engine.";
    if (atSpace(s))
      return s.player.location !== S.time
        ? "Resign at Tear Through Time."
        : s.player.clues < 2
          ? "Resigning costs 2 clues."
          : null;
    if (s.scenarioId === CAMPUS.scenario) {
      if (s.player.location !== CAMPUS.quad)
        return "Resign in the Miskatonic Quad.";
    } else if (s.scenarioId === DEV.scenario) {
      if (s.player.location !== DEV.start) return "Resign on the Main Path.";
    } else if (s.scenarioId === GATHERING.code) {
      if (s.player.location !== PARLOR) return "Resign in the Parlor.";
    } else if (s.scenarioId === C(168)) {
      if (s.player.location !== C(182)) return "Resign at Sewer Culvert.";
    } else if (s.act !== 4) return "Resigning becomes available during Act 4.";
  }
  if (
    kind === "olivier" &&
    (!has(s, C(46)) ||
      has(s, C(46))!.exhausted ||
      !availableConnections(s).includes(target || ""))
  )
    return "Choose a connecting location and a ready Olivier Bishop.";
  if (
    kind === "jumpsuit" &&
    (!has(s, C(75)) ||
      !s.player.discard.some(
        (c) =>
          card(c.code).type_code === "asset" &&
          /Tool|Weapon/.test(card(c.code).traits || ""),
      ))
  )
    return "Jumpsuit needs a Tool or Weapon in your discard pile.";
  if (
    kind === "wrench" &&
    (!has(s, C(2)) ||
      has(s, C(2))!.exhausted ||
      activeEnemy(s, target)?.location !== s.player.location ||
      immune(activeEnemy(s, target)!.code))
  )
    return "Choose a ready Wrench and an enemy here.";
  return null;
}
/** Events whose play is an Evade action. */
const EVADE_EVENTS = new Set([
  RM.light,
  RM.light2,
  DRM.bind,
  C(37),
  C(41),
  C(79),
  "60262",
  "60377",
  "60271",
  "60366",
  "60314",
  "60324",
  "60316",
]);
/** Trish's additional action "can only be used to evade": the basic action or
 * a card with the bold Evade designator. It is spent on the first such action
 * of her turn. */
export const bonusEvade = (s: GameState, cardCode?: string) =>
  printedInvestigator(s) === C(7) &&
  !s.player.flags.extraEvade &&
  (!cardCode || EVADE_EVENTS.has(cardCode));
/** Chuck's reaction modifies the cost before it is paid. In a player
 * window or with no actions left, only combinations granting Fast work. */
export function chuckFor(s: GameState, code: string) {
  if (
    card(code).type_code !== "event" ||
    (!hasTrait(code, "Trick") && !hasTrait(code, "Tactic")) ||
    necronomicon(s.player)
  )
    return;
  return s.player.assets.find(
    (a) => a.code === "60332" && !a.exhausted && !allyBlanked(s.player, a.code),
  );
}
function offerChuck(
  s: GameState,
  c: Instance,
  chuck: Asset,
  inWindow: boolean,
) {
  const price = playCost(c.code, s);
  const reduced = Math.max(0, price - 2);
  const full = s.player.resources + eventSupplies(s, c.code) >= price;
  const tax = investigationTax(s.player.location, c.code);
  const paidActions = 1 + frozenCost(s.player, "play", c.code);
  const action = !inWindow && s.player.actions >= tax + paidActions;
  const actionLabel = `${paidActions} action${paidActions === 1 ? "" : "s"}`;
  const play = (fast: boolean, discount: boolean, boost: boolean) => [
    eff("chuckPlay", {
      id: c.id,
      source: fast || discount || boost ? chuck.id : undefined,
      amount: boost ? 2 : 0,
      data: { fast, discount },
    }),
  ];
  const options: Choice[] = [];
  if (price)
    options.push(
      option("fastCost", `Fast · pay ${reduced}`, play(true, true, false)),
    );
  if (full)
    options.push(
      option(
        "fastSkill",
        `Fast · pay ${price} · +2 skill`,
        play(true, false, true),
      ),
    );
  if (action && price)
    options.push(
      option(
        "costSkill",
        `${actionLabel} · pay ${reduced} · +2 skill`,
        play(false, true, true),
      ),
    );
  if (action && full)
    options.push(
      option(
        "skip",
        `Keep Chuck ready · ${actionLabel} · pay ${price}`,
        play(false, false, false),
      ),
    );
  choice(
    s,
    "Chuck Fergus",
    `Exhaust Chuck to give ${card(c.code).name} two benefits. Choose Fast, pay 2 fewer resources, or add 2 to your skill.${tax ? " Waterfront District costs 1 extra action, even when Fast." : ""}`,
    [...options, option("cancel", "Cancel play", [])],
  );
}
export function canPlay(s: GameState, id: string): string | null {
  return canPlayCard(s, id, false);
}
// Old Book of Lore (3) grants the reader an immediate play even outside
// their own turn. The owner pays the secret, the reader pays the card cost.
function lorePlays(
  s: GameState,
  reader: Investigator,
  c: Instance,
  book: Asset,
): Choice[] {
  const copies =
    c.code === CS.memory
      ? memoryCandidates(s).map((x) => x.c)
      : c.code === CI.painted
        ? (reader.beneath || []).filter(
            (x) =>
              x.code !== CI.painted &&
              card(x.code).type_code === "event" &&
              !card(x.code).text?.includes("Exceptional.") &&
              !(card(x.code) as { exceptional?: boolean }).exceptional,
          )
        : [c];
  return copies.flatMap((x) => {
    const d = card(x.code);
    if (d.type_code !== "event" && d.type_code !== "asset") return [];
    if (
      ((d.text?.includes("during your turn") && d.text.startsWith("Fast.")) ||
        x.code === DRM.ace ||
        x.code === CI.improv) &&
      s.turnInvestigator !== reader.code
    )
      return [];
    const view = {
      ...s,
      companions: party(s).filter((p) => p !== reader),
      player: {
        ...reader,
        turnEnded: false,
        resources: reader.resources + 2,
        hand: reader.hand.map((q) =>
          q.id === c.id ? { ...q, code: x.code } : q,
        ),
      },
    };
    if (canPlayCard(view, c.id, true, true)) return [];
    const price = Math.max(0, playCost(x.code, view) - 2);
    return [
      option(
        x === c ? "play" : x.id,
        "Spend 1 secret · play " + d.name + " · " + price + " resources",
        [
          eff("originalCard", {
            source: "bookSpend",
            actor: s.player.code,
            id: book.id,
          }),
          eff("lorePlay", { actor: reader.code, id: c.id, target: x.id }),
        ],
      ),
    ];
  });
}
/** Farsight grants its own play instruction. All printed play restrictions
 * and costs still apply, even during a Fast window inside an action. */
function memoryOptions(s: GameState, id: string, fast = false) {
  const window =
    s.window ||
    (fast
      ? (s.queue.find((e) => e.kind === "resumeWindow")?.data?.window as
          PlayerWindow | undefined)
      : undefined);
  const p = s.player;
  const replace = (x: Instance, code: string) =>
    x.id === id ? { id, code } : x;
  return memoryCandidates(s)
    .filter(
      ({ c }) =>
        !canPlayCard(
          {
            ...s,
            window,
            player: {
              ...p,
              hand: p.hand.map((x) => replace(x, c.code)),
              discard: p.discard.map((x) => replace(x, c.code)),
            },
          },
          id,
          false,
        ),
    )
    .map(({ owner, c }) =>
      option(
        c.id,
        card(c.code).name + " · " + playCost(c.code, s) + " resources",
        [eff("recall", { id, target: c.id, data: { fast } })],
        card(owner.code).name + " · Remove both cards from the game",
      ),
    );
}
function offerRoss(s: GameState, c: Instance, fast: boolean) {
  if (s.player.flags.rossShare !== undefined) return false;
  const amount = rossFunds(s, c.code);
  if (!amount) return false;
  const cost = Math.max(
    0,
    playCost(c.code, s) -
      Number(ceremonial(s, c.code)) -
      Number(!!robesFor(s, c.code)),
  );
  const min = Math.max(0, cost - s.player.resources),
    max = Math.min(cost, amount);
  if (max <= min) return false;
  choice(
    s,
    card(CS.ross).name,
    "How much should the other investigator pay for " + card(c.code).name + "?",
    [
      ...Array.from({ length: max - min + 1 }, (_, i) =>
        option(
          String(i + min),
          "Patron pays " + (i + min) + " · You pay " + (cost - i - min),
          [eff("rossPayment", { id: c.id, amount: i + min, data: { fast } })],
        ),
      ),
      option("skip", "Cancel play", []),
    ],
  );
  return true;
}
function chooseMemory(s: GameState, c: Instance, fast = false) {
  choice(
    s,
    card(CS.memory).name,
    "Copy an Insight event from a discard pile.",
    [...memoryOptions(s, c.id, fast), option("skip", "Cancel play", [])],
  );
}
function paintOptions(s: GameState, id: string, fast = false) {
  const window =
    s.window ||
    (fast
      ? (s.queue.find((e) => e.kind === "resumeWindow")?.data?.window as
          PlayerWindow | undefined)
      : undefined);
  const p = s.player;
  return (p.beneath || [])
    .filter(
      (c) =>
        c.code !== CI.painted &&
        card(c.code).type_code === "event" &&
        !card(c.code).text?.includes("Exceptional.") &&
        !(card(c.code) as { exceptional?: boolean }).exceptional &&
        !canPlayCard(
          {
            ...s,
            window,
            player: {
              ...p,
              hand: p.hand.map((q) => (q.id === id ? { id, code: c.code } : q)),
            },
          },
          id,
          false,
        ),
    )
    .map((c) =>
      option(
        c.id,
        card(c.code).name + " · " + playCost(c.code, s) + " resources",
        [eff("paintEvent", { id, target: c.id, data: { fast } })],
      ),
    );
}
function canPlayCard(
  s: GameState,
  id: string,
  farsight: boolean,
  byJoey = false,
): string | null {
  const c = playCard(s, id);
  if (!c) return "Card is not in your hand.";
  if (isHidden(c.code))
    return "Hidden · use its printed ability to discard this card.";
  if (dimAllyBlocked(s.player, c.code))
    return "You cannot play an Ally at Bleak Plains.";
  if (jacketPrevents(s.player, c.code))
    return "Straitjacket occupies your body slot and two hand slots.";
  if (!nativeCardCodes.has(c.code))
    return "This card requires the companion rules engine. It has no script at this table.";
  if (c.code === CS.memory)
    return memoryOptions(s, id, !!s.window).length
      ? null
      : "Choose a playable Insight event from any discard pile.";
  if (c.code === CI.painted)
    return paintOptions(s, id, !!s.window).length
      ? null
      : "Store a non-exceptional event you can play first.";
  if (
    hasTrait(c.code, "Composure") &&
    s.player.assets.some((a) => hasTrait(a.code, "Composure"))
  )
    return "Limit one Composure in play.";
  if (c.code === CI.bury)
    return "Play after a non-Elite enemy here is defeated.";
  if (!roleLegal(s.player, c.code))
    return "Lola can only play Neutral cards and cards of her current role.";
  const guardianReason = guardianBlocked(s, c.code, guardianRules);
  if (guardianReason) return guardianReason;
  const scholarReason = scholarBlocked(s, c.code, libraryRules);
  if (scholarReason) return scholarReason;
  const gearReason = gearPlayBlock(s, c.code, gearRules);
  if (gearReason) return gearReason;
  const fieldReason = fieldBlock(s, c.code, fieldRules);
  if (fieldReason) return fieldReason;
  const survival = survivorBlocked(s, c.code, cvRules);
  if (survival) return survival;
  const def = card(c.code);
  if (s.player.flags[`languor_${def.type_code}`])
    return `Languor prevents playing ${def.type_code} cards this round.`;
  if (def.type_code === "event" && holds(s.player, CC.doubt))
    return "Whispers in Your Head prevents playing events.";
  if (s.player.location === ALTAR.house && def.type_code === "event")
    return "You cannot play events in the House in the Reeds.";
  if (voices(s.player) && ["event", "asset"].includes(def.type_code))
    return "Dissonant Voices prevents playing assets or events.";
  if (
    def.type_code === "event" &&
    c.code !== "60563" &&
    def.text?.includes("<b>Investigate")
  ) {
    const blocked = museumInvestigationBlocked(s, location(s));
    if (blocked) return blocked;
  }
  if (
    location(s).lockedDoor &&
    def.type_code === "event" &&
    c.code !== "60563" &&
    def.text?.includes("<b>Investigate")
  )
    return "Locked Door prevents investigating this location.";
  if (
    s.player.location === X.parlor &&
    def.type_code === "event" &&
    c.code !== "60563" &&
    def.text?.includes("<b>Investigate")
  )
    return "You cannot investigate the Parlor Car.";
  const inWindow = !!s.window;
  if (
    s.status !== "playing" ||
    s.player.status !== "active" ||
    (!inWindow && (s.player.turnEnded || s.phase !== "investigation")) ||
    s.event ||
    s.test ||
    s.decision ||
    (!inWindow && !farsight && s.queue.length) ||
    !mayParticipate(s, s.player.code)
  )
    return "Finish the current resolution first.";
  if (def.type_code === "skill")
    return "Commit this card during a matching skill test.";
  if (def.type_code === "asset" && necronomicon(s.player))
    return "The Necronomicon forbids playing assets.";
  if (allyBlanked(s.player, c.code))
    return "Unhallowed Country prevents playing Ally assets.";
  if (
    c.code === "02273" &&
    s.enemies.some((en) => en.location === s.player.location)
  )
    return "There must be no enemies here.";
  const legacyReason = dunwichPlayBlocked(s, c.code);
  if (legacyReason) return legacyReason;
  if (c.code === DW.truth && !s.player.clues)
    return "Requires at least 1 clue.";
  if (["02017", "02019"].includes(c.code) && !tauntTargets(s).length)
    return "No enemies to engage.";
  if (
    c.code === "02018" &&
    !survivors(s).some(
      (q) => q !== s.player && q.location === s.player.location,
    )
  )
    return "Requires another investigator here.";
  if (
    c.code === "02023" &&
    !availableConnections(s).some(
      (to) => s.locations.find((l) => l.code === to)?.clues,
    )
  )
    return "No clues at a connecting location.";
  if (c.code === "02034" && !engaged(s).length) return "Engage an enemy first.";
  if (c.code === C(98))
    return "The Gold Bug enters your threat area when drawn.";
  if (accessoryBlocked(s.player, c.code))
    return "The Gold Bug occupies your only accessory slot.";
  if (REACTION_EVENTS.has(c.code))
    return "This event will be offered automatically at its reaction window.";
  if (!["asset", "event"].includes(def.type_code))
    return "This card cannot be played.";
  const chuck = !farsight && chuckFor(s, c.code);
  if (
    s.player.resources +
      (chuck ? 2 : 0) +
      eventSupplies(s, c.code) +
      rossFunds(s, c.code) +
      (robesFor(s, c.code) ? 1 : 0) +
      (ceremonial(s, c.code) && playCost(c.code, s) > 0 ? 1 : 0) <
    playCost(c.code, s)
  )
    return "Not enough resources.";
  const fast =
    farsight ||
    !!chuck ||
    c.code === CI.improv ||
    c.code === DRM.ace ||
    def.text?.startsWith("Fast.");
  if (fast && dimFastBlocked(s.player))
    return "You cannot play fast cards at Depths of Demhe.";
  if (
    inWindow &&
    !byJoey &&
    (!fast || (!ownTurn(s) && !ANY_WINDOW_EVENTS.has(c.code)))
  )
    return "This Fast card may only be played during your turn.";
  const tax = investigationTax(s.player.location, c.code);
  if (tax && s.player.actions < tax + (fast || bonusEvent(s, c.code) ? 0 : 1))
    return "Investigating Waterfront District costs 1 additional action.";
  const fear = fast ? 0 : frozenCost(s.player, "play", c.code);
  if (
    fear &&
    s.player.actions <
      fear +
        tax +
        (bonusEvade(s, c.code) || bonusEvent(s, c.code) || bonusFight(s, c.code)
          ? 0
          : 1)
  )
    return `Frozen in Fear requires ${fear} additional action${fear === 1 ? "" : "s"}.`;
  if (
    !fast &&
    !bonusEvade(s, c.code) &&
    !bonusEvent(s, c.code) &&
    !bonusFight(s, c.code) &&
    s.player.actions < 1
  )
    return "No actions remaining.";
  if ([C(24), "60125"].includes(c.code) && s.player.actionsTaken > 0)
    return "Play only as your first action.";
  if (c.code === "01009")
    return "The Necronomicon enters your threat area when drawn.";
  if (c.code === "01026" && !firearmTargets(s).length)
    return "No Firearm at your location.";
  if ([C(24), C(38), "01037"].includes(c.code)) {
    if (location(s).clues === 0) return "No clues at this location.";
    const reason = clueEventBlock(s, s.player, c.id);
    if (reason) return reason;
  }
  if (c.code === C(43) && !s.player.deck.length)
    return "There are no cards in your deck to reveal.";
  if ([C(37), C(41), C(79)].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (
    c.code === W.distraction &&
    !s.enemies.some(
      (en) => en.location === s.player.location && !immune(en.code),
    )
  )
    return "No enemy you can evade at your location.";
  if (
    c.code === "60160" &&
    !s.enemies.some(
      (en) => en.location === s.player.location && !immune(en.code),
    )
  )
    return "No enemy at your location.";
  if (
    FIREARM_UPGRADES.has(c.code) &&
    !s.player.assets.some((a) => isFirearm(a.code))
  )
    return "Attach to a Firearm asset you control.";
  if (c.code === "60173" && s.player.actionsTaken > 0)
    return "Play On the Beat when your turn begins.";
  if (c.code === "60175" && !s.player.assets.some((a) => isFirearm(a.code)))
    return "No Firearm asset to reload.";
  const moveAction = fast || bonusEvent(s, c.code) ? 0 : 1;
  if (
    ["60164", "60174"].includes(c.code) &&
    !moveDestinations(s, moveAction).length
  )
    return "No connecting location to move to.";
  if (
    def.is_unique &&
    survivors(s).some((p) =>
      p.assets.some((a) => card(a.code).name === def.name),
    )
  )
    return "A unique copy is already in play.";
  if (
    def.text?.includes("Limit 1 per investigator") &&
    s.player.assets.some((a) => card(a.code).name === def.name)
  )
    return "Limit 1 per investigator.";
  if (
    ["60261", "60273", "60265", "60266"].includes(c.code) &&
    !s.enemies.some((en) => en.location === s.player.location)
  )
    return "No enemy at your location.";
  if (["60262", "60271"].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (c.code === "60274" && !hypnoTargets(s).length)
    return "No non-Elite enemy at your location.";
  if (c.code === "60263" && location(s).clues === 0)
    return "No clue on your location.";
  if (c.code === "60365" && !duesTargets(s).length)
    return "No non-Elite enemy here whose remaining health you can pay.";
  if (["60366", "60377"].includes(c.code) && !engaged(s).length)
    return "No engaged enemy to evade.";
  if (c.code === "60462" && !eventFightTargets(s).length)
    return "No enemy at your location to attack.";
  if (
    ATTACH_EVENTS.has(c.code) &&
    attachBlocked(s, s.player.location, c.code) &&
    !(
      s.player.assets.some((a) => a.code === "60552" && !a.exhausted) &&
      availableConnections(s).some((at) => !attachBlocked(s, at, c.code))
    )
  )
    return TRAPS.has(c.code)
      ? "Limit 1 Trap per location."
      : "Limit 1 Hidden Shelter per location.";
  if (["60429", "03197"].includes(c.code) && !rechargeTargets(s).length)
    return "Choose a Spell or Relic that can hold charges at your location.";
  if (
    ["03034", "60413"].includes(c.code) &&
    !s.locations.some(
      (l) =>
        l.active &&
        l.revealed &&
        l.code !== s.player.location &&
        !movementBlocked(s, l.code, moveAction),
    )
  )
    return "No other revealed location to travel to.";
  if (c.code === RM.sneak || c.code === RM.elusive)
    return rogueMysticBlocked(s, rogueMysticRules, c.code);
  if (
    ["60314", "60316", "60324", RM.light, RM.light2, DRM.bind].includes(
      c.code,
    ) &&
    !engaged(s).length
  )
    return "No engaged enemy to evade.";
  if (
    [C(55), "03194", "60312", "60323", "60329", RM.backstab].includes(c.code) &&
    !eventFightTargets(s).length
  )
    return "No enemy at your location to attack.";
  if (["60315", "60328"].includes(c.code) && location(s).clues === 0)
    return "No clue on your location.";
  if (c.code === DWS.expose && !exposeTargets(s, immune).length)
    return "Choose an enemy at your location.";
  if ([DWS.sketches, "60218"].includes(c.code) && location(s).clues === 0)
    return "Play only if there is a clue on your location.";
  if (c.code === "60216" && location(s).clues === 0)
    return "No clue on your location.";
  if (
    ["60111", "60116", "60117", "60132", "60217", "60225", DWS.plan].includes(
      c.code,
    ) &&
    !eventFightTargets(s).length
  )
    return "No enemy at your location to attack.";
  if (c.code === "60114" && !overHereTargets(s).length)
    return "No non-Elite enemy here or at a connecting location.";
  if (c.code === "60123" && !overHereTargets(s, 2).length)
    return "No non-Elite enemy within two connections.";
  if (c.code === "60125" && !manoTargets(s).length)
    return "No eligible enemy engaged with you.";
  if (c.code === "60130" && !tauntTargets(s).length)
    return "No enemy here you can engage.";
  if (
    c.code === "60118" &&
    !survivors(s).some(
      (p) => p.code !== s.player.code && p.location === s.player.location,
    )
  )
    return "No other investigator at your location.";
  if (
    c.code === "60577" &&
    s.enemies.some((en) => en.location === s.player.location)
  )
    return "Play only if there are no enemies at your location.";
  if (["60564", "60576"].includes(c.code) && !guerrillaTargets(s).length)
    return "No enemy here or at a connecting location to fight or evade.";
  if (c.code === "60463" && !favorAssets(s, c.id).length)
    return "No Spell or Ritual asset in your hand you can play at 3 less.";
  if (c.code === "60464" && !damageTargets(s).length)
    return "Nobody at your location has damage to heal.";
  if (c.code === "60465" && !mirrorAssets(s).length)
    return "No Spell or Charm asset in your hand to put into play.";
  if (c.code === "60466" && !spiritualTargets(s).length)
    return "No non-Elite enemy at your location or a connecting location.";
  if (
    ["60367", "60378", "60483", "60261", "60273", "60266"].includes(c.code) &&
    !eventFightTargets(s).length
  )
    return "No enemy at your location to attack.";
  if (
    c.code === C(52) &&
    !s.player.hand.some(
      (x) =>
        x.id !== id &&
        card(x.code).type_code === "asset" &&
        card(x.code).traits?.includes("Item") &&
        Math.max(0, (card(x.code).cost || 0) - 2) <= s.player.resources - 1 &&
        (!card(x.code).is_unique ||
          !survivors(s).some((p) => p.assets.some((a) => a.code === x.code))),
    )
  )
    return "No affordable Item in your hand.";
  return null;
}
// In the Know changes the test location, without entering it or moving engaged enemies.
function investigatingAt(s: GameState, source?: string, target?: string) {
  return target && asset(s, source)?.code === CS.know
    ? { ...s.player, location: target }
    : s.player;
}
function canAssist(s: GameState, p: Investigator) {
  return (
    p.status === "active" &&
    (p.code === s.player.code ||
      p.location ===
        investigatingAt(s, s.test?.source, s.test?.target).location ||
      p.assets.some((a) => a.code === CI.mind)) &&
    (s.peril !== s.player.code || p.code === s.peril)
  );
}
export function commitValue(s: GameState, id: string) {
  const owner = commitOwner(s, id),
    c = committedCard(s, id);
  if (c && cancelSkills(s, s.test) && card(c.code).type_code === "skill")
    return 0;
  // Arrogance: "This skill's icons subtract from your skill value instead of
  // adding to it." It is a weakness, committed by force.
  if (c?.code === "60303")
    return s.test?.committed.includes(id) ? -(card(c.code).skill_wild || 0) : 0;
  if (
    !c ||
    !nativeCardCodes.has(c.code) ||
    !owner ||
    !s.test ||
    (!s.test.committed.includes(id) && !canAssist(s, owner)) ||
    card(c.code).subtype_code
  )
    return 0;
  // Dreamer's Chronicle: "The first card you commit to this investigation
  // gains [wild]." Cards committed by teammates are not yours.
  const chronicle =
    TOOLS[asset(s, s.test.source)?.code || ""]?.ability === "chronicle" &&
    owner.code === s.player.code &&
    (() => {
      const own = s.test!.committed.filter(
        (x) => commitOwner(s, x)?.code === s.player.code,
      );
      return own.length ? own[0] === id : !s.test!.committed.includes(id);
    })();
  // Adapt and Overcome: "Commit only to a skill test during an attack or
  // evasion."
  if (c.code === "60167" && !["fight", "evade"].includes(s.test.kind)) return 0;
  // Armed to the Teeth gains two wild icons on a test that an Item asset of
  // its own investigator started.
  const source = s.test.source;
  const armed =
    c.code === "60168" &&
    owner.assets.some(
      (a) =>
        a.id === source &&
        card(a.code).type_code === "asset" &&
        hasTrait(a.code, "Item"),
    );
  // "Commit only to a skill test you are performing."
  if (
    [
      "60369",
      "60371",
      "03233",
      "60302",
      "60304",
      "60319",
      "02231",
      RM.opportunist,
      "60303",
    ].includes(c.code) &&
    owner.code !== s.player.code
  )
    return 0;
  const kind = s.test.kind;
  // André Patel's Know the Exit, Know the Line and Know the Scene.
  const know =
    (c.code === "60352" && ["fight", "evade"].includes(kind)) ||
    (c.code === "60353" && scenarioTest(s, s.test)) ||
    (c.code === "60354" && ["investigate", "parley"].includes(kind))
      ? 2
      : 0;
  // Easy Street: "gains [wild] for every 3 resources you have (to a maximum
  // of [wild] [wild] [wild])."
  const street =
    c.code === "60369" ? Math.min(3, Math.floor(owner.resources / 3)) : 0;
  // Rough: "For every 2 damage on you (rounded up), Rough gains [wild]."
  const rough = c.code === "60572" ? Math.ceil(owner.damage / 2) : 0;
  // Indomitable: "If an enemy has attacked an investigator at this location
  // this round, Indomitable gains [wild] [wild] [wild]."
  const indomitable =
    c.code === "60180" && s.flags[`attackedAt_${s.player.location}`] ? 3 : 0;
  // Torrent of Power: "For each charge spent in this way, Torrent of Power
  // gains [willpower] [wild]."
  const torrent = ["60469", "03235"].includes(c.code)
    ? (s.test.wagers?.[id] || 0) * (s.test.skill === "willpower" ? 2 : 1)
    : 0;
  const doubles =
    (s.rise &&
      s.player.location === B.wallIcons &&
      s.rise.ritual > s.rise.tide) ||
    (s.test.kind === "investigate" && s.test.target === P.icons);
  return (
    (doubles ? 2 : 1) *
    ((card(c.code)[`skill_${s.test.skill}`] || 0) +
      (c.code === F.leadership && owner.code !== s.player.code
        ? 1 + Number(s.test.skill === "willpower")
        : 0) +
      (c.code === V.fight && s.test.skill !== "intellect"
        ? s.enemies.filter((en) => engagedWith(en, owner)).length
        : 0) +
      (card(c.code).skill_wild || 0) +
      Number(s.test.minhWild?.includes(id) || false) +
      (armed ? 2 : 0) +
      (chronicle ? 1 : 0) +
      know +
      street +
      rough +
      torrent +
      indomitable)
  );
}
/** A paid cost or a mandatory commitment cannot be taken back by toggling it. */
export function canUncommit(s: GameState, id: string): boolean {
  return (
    s.test?.stage === "commit" &&
    !s.test.commitClosed &&
    s.test.committed.includes(id) &&
    !s.limbo?.some((c) => c.id === id && (c.returnToDeck || c.locked)) &&
    ![
      C(67),
      "60370",
      "60373",
      "60371",
      "03233",
      "60469",
      "03235",
      "60303",
      "60318",
      "60330",
      "60418",
      "02190",
      "60419",
    ].includes(committedCard(s, id)?.code || "")
  );
}
/** A string is an actionable conflict. Stale or ineligible clicks are ignored. */
function commitmentAllowed(
  s: GameState,
  id: string,
  byEffect = false,
): boolean | string {
  const t = s.test;
  const owner = commitOwner(s, id);
  const c = owner?.hand.find((x) => x.id === id);
  if (!t || !owner || !c || t.committed.includes(id) || !canAssist(s, owner))
    return false;
  if (owner.code !== s.player.code && owner.threats.includes(CI.king))
    return "The King in Yellow prevents committing a single card.";
  if (!roleLegal(owner, c.code))
    return "Choose a card matching Lola’s role or a Neutral card.";
  if (holds(owner, CC.dismay) && card(c.code).type_code === "skill")
    return "Whispers in Your Head prevents committing skills.";
  if (
    ["03116", "03117", "03118", "03119"].includes(c.code) &&
    sanity(s, owner) - owner.horror > 3
  )
    return "Commit only with 3 or fewer remaining sanity.";
  const at =
    owner.code === s.player.code
      ? investigatingAt(s, t.source, t.target).location
      : owner.location;
  if (
    c.code === DWS.mind &&
    !s.locations.some((l) => l.code === at && l.clues > 0)
  )
    return "Inquiring Mind requires a clue at your location.";
  if (at === ALTAR.school && card(c.code).type_code === "skill")
    return "You cannot commit skills in the Schoolhouse.";
  if ([F.rise, F.stroke].includes(c.code) && owner.code !== s.player.code)
    return "Commit only to your own skill test.";
  if (c.code === V.fight && !s.enemies.some((en) => engagedWith(en, owner)))
    return "Only commit while engaged with an enemy.";
  if (c.code === F.rise) {
    const base =
      asset(s, t.source)?.code === DW.duke
        ? 4
        : owner.assets.some(
              (a) =>
                a.code === "02310" &&
                !allyBlanked(owner, a.code) &&
                a.chosenSkills?.includes(t.skill),
            )
          ? 6
          : card(owner.code)[`skill_${t.skill}`] || 0;
    if (t.difficulty < base + 2)
      return "The difficulty must be at least 2 above your base skill.";
  }
  if (owner.flags[`languor_${card(c.code).type_code}`])
    return "Languor prevents committing this card type this round.";
  if (t.stage === "commit" && t.commitClosed) return false;
  if (
    t.stage === "revealed" &&
    (![C(81), "60582"].includes(c.code) || owner.code !== s.player.code)
  )
    return false;
  // Take Heart and Reckless may be committed without matching icons.
  if (
    c.code !== "60519" &&
    c.code !== DIM.traitor &&
    !(c.code === "60304" && owner.code === s.player.code) &&
    commitValue(s, id) <= 0
  )
    return false;
  if (
    !byEffect &&
    owner.code !== s.player.code &&
    t.committed.some((x) => commitOwner(s, x)?.code === owner.code)
  )
    return "Each assisting investigator may commit at most one card.";
  if (
    card(c.code).text?.includes("Max 1 committed") &&
    t.committed.some(
      (x) => card(committedCard(s, x)?.code || "")?.name === card(c.code).name,
    )
  )
    return "Only one copy may be committed to this test.";
  if (
    t.committed.some((x) => committedCard(s, x)?.code === "60304") ||
    (c.code === "60304" &&
      t.committed.some((x) => committedCard(s, x)?.code !== "60303"))
  )
    return "Reckless must be the only card committed to this test.";
  return true;
}
export function canCommit(s: GameState, id: string): boolean {
  return commitmentAllowed(s, id) === true;
}
/** The explicit commitment on Copycat and Daredevil can add a second
 * assisting card, but still obeys skill, title and printed restrictions. */
function canCommitFromEffect(s: GameState, owner: Investigator, c: Instance) {
  if (card(c.code).type_code !== "skill" || card(c.code).subtype_code)
    return false;
  const candidate = { ...owner, hand: [...owner.hand, c] };
  const view = {
    ...s,
    player: s.player.code === owner.code ? candidate : s.player,
    companions: s.companions.map((p) =>
      p.code === owner.code ? candidate : p,
    ),
  };
  return commitmentAllowed(view, c.id, true) === true;
}
export function testValue(s: GameState) {
  const t = s.test;
  if (!t) return 0;
  const value =
    rawStats(
      s,
      t.skill,
      t.kind,
      investigatingAt(s, t.source, t.target),
      t.source,
    ) -
    cursedLuck(s.player) +
    (asset(s, t.source)?.code === DW.duke
      ? 4 - (card(s.player.code)[`skill_${t.skill}`] || 0)
      : 0) +
    (t.addedSkill ? stats(s, t.addedSkill) : 0) +
    t.bonus +
    t.committed.reduce((n, id) => n + commitValue(s, id), 0);
  return museumCap(t)
    ? Math.min(value, card(s.player.code).skill_intellect || 0)
    : value;
}
/** The first token is replaced by Premonition even on an early draw. */
function drawSkillTokens(s: GameState, t: Test) {
  const remaining = [...s.bag];
  t.modifier = drawChain(s, t, remaining, takeSealedToken(s));
}
export function replacesDrawWithSign(s: GameState) {
  const t = s.test;
  return (
    !!t &&
    !t.autoSuccess &&
    t.committed.some((id) => committedCard(s, id)?.code === CG.seal)
  );
}

export function commitmentBlock(s: GameState) {
  const t = s.test;
  if (t?.stage !== "commit") return;
  for (const p of survivors(s)) {
    if (!p.threats.includes(CI.king)) continue;
    const count = t.committed.filter(
      (id) => commitOwner(s, id)?.code === p.code,
    ).length;
    if (count > 0 && count < 3)
      return "The King in Yellow requires zero or at least three committed cards.";
  }
}

function reveal(s: GameState) {
  const t = s.test!;
  if (replacesDrawWithSign(s)) {
    t.tokens = ["elder_sign"];
    t.modifier = testTokenModifier(s, "elder_sign", s.player, t);
    finishReveal(s);
    return;
  }
  // An automatic success skips the token draw. Committed cards and their
  // success effects still resolve against a difficulty of zero.
  if (t.autoSuccess) {
    delete s.player.flags.willToSurvive;
    t.tokens = [];
    t.modifier = 0;
    finishReveal(s);
    return;
  }
  // Will to Survive: "Do not reveal chaos tokens for the next skill test you
  // perform this turn."
  if (
    (s.player.flags.willToSurvive || s.player.flags.surviveTurn) &&
    !t.early &&
    !t.kept
  ) {
    delete s.player.flags.willToSurvive;
    t.tokens = [];
    t.modifier = 0;
    log(s, "Will to Survive: no chaos token is revealed for this test.");
    finishReveal(s);
    return;
  }
  // Scrying Mirror revealed the tokens before cards were committed.
  if (t.early) {
    finishReveal(s);
    return;
  }
  if (chooseLead(s, t, guardianRules)) return;
  if (!t.kept && !t.statueAsked && readyStatues(s).length) {
    t.statueAsked = true;
    s.test = null;
    front(
      s,
      eff("statueOffer"),
      eff("resumeTest", { data: { test: t, reveal: true } }),
    );
    return;
  }
  // Dark Prophecy: "Play when you would reveal a chaos token."
  if (
    !t.prophecyAsked &&
    !t.kept &&
    s.player.resources >= 1 &&
    s.player.hand.some((c) => c.code === "60417")
  ) {
    t.prophecyAsked = true;
    s.test = null;
    front(
      s,
      eff("prophecyOffer"),
      eff("resumeTest", { data: { test: t, reveal: true } }),
    );
    return;
  }
  // Jacqueline Fine: "When an investigator at your location would reveal
  // any number of chaos tokens: Reveal 2 additional tokens."
  const jac = !t.kept && !t.jacAsked ? jacquelineFor(s) : undefined;
  if (jac) {
    t.jacAsked = true;
    s.test = null;
    front(
      s,
      eff("jacOffer", { actor: jac.code, target: s.player.code }),
      eff("resumeTest", { data: { test: t, reveal: true } }),
    );
    return;
  }
  if (startWendy(s, t, survivorRules)) return;
  if (t.kept) {
    // The tokens Jacqueline or Dark Prophecy left to resolve.
    const pool = [...s.bag];
    for (const x of t.drawn || []) {
      const i = pool.indexOf(x);
      if (i >= 0) pool.splice(i, 1);
    }
    t.tokens = [];
    t.modifier = t.kept.reduce((n, x) => n + drawChain(s, t, pool, x), 0);
    finishReveal(s);
    return;
  }
  drawSkillTokens(s, t);
  postTokenChoices(s, t);
}
function postTokenChoices(s: GameState, t: Test) {
  // Sacrificial Doll: "After you reveal a non-[auto_fail] chaos token during a
  // skill test, take 1 damage and exhaust Sacrificial Doll: Cancel that token
  // and reveal tokens from the chaos bag until a symbol token is revealed."
  const doll = s.player.assets.find((a) => a.code === "60458" && !a.exhausted);
  if (doll && !t.tokens.includes("auto_fail") && !t.dolled) {
    t.pending = true;
    t.stage = "revealed";
    t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
    t.success = t.margin >= 0;
    s.test = null;
    front(
      s,
      eff("dollOffer", { id: doll.id }),
      eff("resumeTest", { data: { test: t } }),
    );
    return;
  }
  // Contingency: "While Contingency is committed to a skill test targeting
  // an enemy, after revealing chaos tokens, you may spend 3 resources to
  // cancel a revealed token, return it to the chaos bag, and reveal a new
  // one."
  if (offerContingency(s)) return;
  finishReveal(s);
}
/** Offer Contingency once the tokens are revealed (also after Sacrificial
 * Doll). Returns true when the test was suspended for the offer. */
function offerContingency(s: GameState) {
  const t = s.test!;
  if (t.contingencyAsked) return false;
  const contingent = contingencyOwner(s, t);
  if (!contingent) return false;
  t.contingencyAsked = true;
  t.pending = true;
  t.stage = "revealed";
  t.margin = Math.max(0, testValue(s) + t.modifier) - t.difficulty;
  t.success = t.margin >= 0;
  const performer = s.player.code;
  s.test = null;
  front(
    s,
    eff("contingencyOffer", {
      actor: contingent.code,
      data: { performer },
    }),
    eff("resumeTest", { actor: performer, data: { test: t } }),
  );
  return true;
}
/** The investigator who committed Contingency and can pay for it. */
function contingencyOwner(s: GameState, t: Test) {
  if (!activeEnemy(s, t.target)) return undefined;
  if (t.tokens.some((x) => cannotCancel(s.player, x))) return undefined;
  for (const id of t.committed)
    if (committedCard(s, id)?.code === "60383") {
      const owner = commitOwner(s, id);
      if (
        owner &&
        owner.resources >= 3 &&
        !t.tokens.some((x) => cannotCancel(owner, x))
      )
        return owner;
    }
  return undefined;
}
/** After a Contingency redraw: may the same investigator pay again? */
function contingencyOwnerFor(
  s: GameState,
  t: Test,
  payer: string,
  performer: string,
) {
  const owner = party(s).find((p) => p.code === payer);
  if (!owner || owner.resources < 3 || !activeEnemy(s, t.target)) return false;
  const who = party(s).find((p) => p.code === performer);
  return !t.tokens.some((x) => cannotCancel(who, x) || cannotCancel(owner, x));
}
function finishReveal(s: GameState, gambled = false) {
  const t = s.test!;
  if (s.dim)
    t.tokens = t.tokens.map((token) =>
      dimFailure(s, token, s.player, dimRules, t) ? "auto_fail" : token,
    );
  delete t.pending;
  if (houseTokens(s, t, trainRules)) return;
  if (atUnseen(s) && !t.unseenTablet) {
    t.unseenTablet = true;
    if (unseenTablet(s, t, hardDifficulty(s), hillRules)) return;
  }
  if (!gambled && offerGamble(s, rogueMysticRules, t)) return;
  if (dunwichSign(s, t, dunwichPlayerRules)) return;
  if (
    t.tokens.includes("elder_sign") &&
    wendySign(s, s.player, survivorRules) &&
    !testAutoFail(s, t)
  ) {
    t.autoSuccess = true;
    t.difficulty = 0;
    log(s, "Wendy’s Amulet makes this test automatically succeed.", "good");
  }
  // Ritual Candles: "After a [skull], [cultist], [tablet], or [elder_thing]
  // symbol is revealed during a test you are performing: You get +1 skill
  // value for this test."
  if (!t.candled && t.tokens.some((x) => candleSymbol(x, t.defiance))) {
    t.candled = true;
    const candles = candleBonus(s.player);
    if (candles) {
      t.bonus += candles;
      log(s, `Ritual Candles: +${candles} skill value for this test.`);
    }
  }
  refreshTest(s);
  t.stage = "revealed";
  const tokenEffects: Effect[] = [];
  if (!t.autoSuccess && !testAutoFail(s, t) && !cancelSkills(s, t))
    for (const id of t.committed)
      if (committedCard(s, id)?.code === F.stroke)
        tokenEffects.push(fieldEffect("stroke", { id, code: F.stroke }));
  if (s.museum)
    tokenEffects.push(...museumTokenEffects(s, t, hardDifficulty(s)));
  if (s.altar) tokenEffects.push(...altarTokens(t, hardDifficulty(s)));
  if (s.king) tokenEffects.push(...kingTokens(t, hardDifficulty(s)));
  if (s.echoes) tokenEffects.push(...echoTokens(s, t, hardDifficulty(s)));
  if (atParis(s)) tokenEffects.push(...parisTokens(s, t, hardDifficulty(s)));
  if (
    t.tokens.includes("elder_sign") &&
    printedInvestigator(s) === DW.pete &&
    canReady(s.player)
  ) {
    const duke = has(s, DW.duke);
    if (duke) duke.exhausted = false;
  }
  for (const token of t.tokens)
    if (token === "skull" && token !== t.defiance)
      for (const q of survivors(s))
        if (q.assets.some((a) => a.code === DW.trumpet && !a.exhausted))
          tokenEffects.push(dwEffect("trumpet", { actor: q.code }));
  if (atHouse(s) && hardDifficulty(s) && t.defiance !== "tablet")
    for (const token of t.tokens)
      if (token === "tablet")
        tokenEffects.push(eff("gain", { amount: -3, code: H.scenario }));
  if (atExpress(s) && t.defiance !== "tablet")
    for (const token of t.tokens)
      if (token === "tablet")
        tokenEffects.push(eff("masks", { source: "token", code: X.scenario }));
  if (
    (s.scenarioId === CAMPUS.scenario || atSentinel(s)) &&
    t.defiance !== "elder_thing"
  )
    for (const token of t.tokens)
      if (token === "elder_thing")
        tokenEffects.push(
          eff("activity", {
            source: "discard",
            code: s.scenarioId,
            amount: campusDiscardCount(hardDifficulty(s)),
          }),
        );
  if (s.scenarioId === DEV.scenario)
    for (const token of t.tokens) {
      if (token === t.defiance) continue;
      if (token === "cultist")
        tokenEffects.push(
          eff("devourer", {
            source: "cultist",
            amount: hardDifficulty(s) ? 2 : 1,
          }),
        );
      if (
        token === "tablet" &&
        s.enemies.some(
          (en) =>
            en.location === s.player.location && hasTrait(en.code, "Monster"),
        )
      )
        tokenEffects.push(
          eff("damage", {
            source: DEV.scenario,
            damage: 1,
            horror: hardDifficulty(s) ? 1 : 0,
          }),
        );
    }
  if (s.scenarioId === MASK.scenario && t.defiance !== "cultist")
    for (const token of t.tokens)
      if (token === "cultist")
        tokenEffects.push(
          eff("masks", { source: "token", code: MASK.scenario }),
        );
  if (
    s.scenarioId === GATHERING.code &&
    t.defiance !== "tablet" &&
    s.enemies.some(
      (en) => en.location === s.player.location && ghoulEnemy(en.code),
    )
  )
    for (const token of t.tokens)
      if (token === "tablet")
        tokenEffects.push(
          eff("damage", {
            source: GATHERING.code,
            damage: 1,
            horror: hardDifficulty(s) ? 1 : 0,
          }),
        );
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === C(1))
    tokenEffects.push(eff("elderDamage"));
  if (atUnseen(s)) tokenEffects.push(...unseenTokenEffects(s, t));
  if (
    s.oath &&
    t.defiance !== "elder_thing" &&
    t.tokens.includes("elder_thing")
  )
    tokenEffects.push(oathEffect("elder"));
  if (s.catacombs && t.defiance !== "tablet" && t.tokens.includes("tablet"))
    tokenEffects.push(pallidEffect("tablet"));
  if (atCurtain(s))
    for (const token of t.tokens)
      if (
        token !== t.defiance &&
        ["cultist", "tablet", "elder_thing"].includes(token)
      )
        tokenEffects.push(curtainEffect("token"));
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60151")
    tokenEffects.push(eff("tommySign"));
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60251")
    tokenEffects.push(eff("carolynSign"));
  // André Patel: "+2. Gain 1 resource."
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60351")
    tokenEffects.push(eff("gain", { amount: 1 }));
  // Extravagant Ring: "When you would succeed at a skill test, spend 1 renown
  // and exhaust Extravagant Ring: You get +2 skill value for this test."
  if (t.success) {
    const ring = s.player.assets.find(
      (a) => a.code === "60360" && !a.exhausted && a.uses > 0,
    );
    if (ring) tokenEffects.push(eff("ringOffer", { id: ring.id }));
    // Daring Maneuver: "Play when you would succeed at a skill test. You
    // get +2 skill value for this test."
    if (
      playableEvents(s.player).some((c) =>
        ["60313", "03030", "60322"].includes(c.code),
      )
    )
      tokenEffects.push(eff("daringOffer"));
  }
  const a = asset(s, t.source);
  if (t.tokens.some((token) => BAD_SYMBOLS.has(token))) {
    tokenEffects.push(...jewelEffects(s, drmRules));
    if (a && [RM.shrivelling, "02154", "02306"].includes(a.code))
      tokenEffects.push(
        mysticTrigger(
          s,
          a.code,
          eff("damage", { horror: a.code === "02306" ? 2 : 1, source: a.code }),
        ),
      );
    if (originalLight(t.source))
      tokenEffects.push(
        mysticTrigger(s, t.source!, rmEffect("blinded", { code: t.source })),
      );
  }
  if (
    a &&
    WEAPONS[a.code]?.ability === "cosmicFlame" &&
    t.tokens.includes("skull")
  )
    tokenEffects.push(
      mysticTrigger(s, a.code, eff("flameSkull", { id: a.id })),
    );
  if (
    a &&
    TOOLS[a.code]?.ability === "secondSight" &&
    t.tokens.includes("cultist")
  )
    tokenEffects.push(
      mysticTrigger(s, a.code, eff("sightCultist", { id: a.id })),
    );
  // Stella Clark's elder sign: "+1. You may instead choose to automatically
  // fail this skill test to heal 1 damage and 1 horror."
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60501")
    tokenEffects.push(eff("stellaSign"));
  // Granny Orne: "When an investigator at your location would fail a skill
  // test, exhaust Granny Orne: That investigator fails by either 1 less or 1
  // more."
  if (!t.success) {
    for (const p of survivors(s).filter(
      (x) => x.location === s.player.location && mayParticipate(s, x.code),
    )) {
      for (const a of p.assets.filter(
        (x) =>
          ["60508", "60527"].includes(x.code) &&
          !x.exhausted &&
          !allyBlanked(p, x.code),
      ))
        tokenEffects.push(eff("granny", { actor: p.code, id: a.id }));
      if (playableEvents(p).some((x) => x.code === "60528"))
        tokenEffects.push(eff("lucky3", { actor: p.code }));
    }
    if (playableEvents(s.player).some((c) => luckyCard(c.code)))
      tokenEffects.push(survivorEffect("lucky", { code: W.lucky }));
    if (
      playableEvents(s.player).some((x) => x.code === C(82)) &&
      t.tokens.some((x) => x !== "auto_fail")
    )
      tokenEffects.push(eff("scrapeBy"));
  }
  // Nihilism: "Forced - After you reveal, cancel, or ignore an [auto_fail]
  // token: Take 1 damage and 1 horror."
  if (
    s.player.threats.includes("60404") &&
    (t.tokens.includes("auto_fail") || (t.drawn || []).includes("auto_fail"))
  )
    tokenEffects.push(eff("damage", { damage: 1, horror: 1, source: "60404" }));
  const spell = a && FINE_SPELLS[a.code];
  if (
    a &&
    spell &&
    t.tokens.some((x) => ["elder_sign", "+1", "0"].includes(x))
  ) {
    const sideEffect =
      spell.kind === "fight"
        ? eff("damage", { damage: spell.amount, source: a.code })
        : spell.kind === "investigate"
          ? eff("damage", { horror: spell.amount, source: a.code })
          : eff("gain", { amount: -spell.amount, source: a.code });
    tokenEffects.push(mysticTrigger(s, a.code, sideEffect));
  }
  // Shadowmeld: "If you reveal a [tablet] token during this test, remove 1
  // charge from Shadowmeld (if you cannot, lose 1 action and discard this card)."
  if (a && ["60461", "60482"].includes(a.code) && t.tokens.includes("tablet"))
    tokenEffects.push(
      mysticTrigger(s, a.code, eff("meldTablet", { id: a.id })),
    );
  if (tokenEffects.length) {
    // Token consequences precede final skill values and test results. A test
    // requested by one of these effects queues behind the suspended test.
    s.test = null;
    front(s, ...tokenEffects, eff("resumeTest", { data: { test: t } }));
  } else logTestResult(s);
}
function logTestResult(s: GameState) {
  const t = s.test!;
  log(
    s,
    `${t.title}: ${t.success ? "success" : "failure"} (${t.tokens.join(", ") || "no token drawn"}).`,
    t.success ? "good" : "bad",
  );
}
function attackDamage(s: GameState, t: Test) {
  const weapon = asset(s, t.source);
  const rule = weapon && WEAPONS[weapon.code]?.damage;
  const extraWeaponDamage =
    weapon && ["60529", F.springfield, F.gun].includes(weapon.code) ? 2 : 0;
  const legacyDamage =
    weapon &&
    (["02304", "02306"].includes(weapon.code) ||
      (weapon.code === "02112" && t.tokens.includes("skull")))
      ? 2
      : 0;
  // Shotgun replaces standard damage for both a hit and friendly fire.
  const shotgun =
    weapon?.code === "01029"
      ? Math.min(5, Math.max(1, Math.abs(t.margin || 0)))
      : 1;
  // Winchester Model 12 uses the margin for a hit and replaces the damage
  // dealt to an engaged teammate on a miss.
  if (weapon?.code === C(29) && !t.success)
    return Math.min(5, Math.abs(t.margin || 0));
  const winchester =
    weapon?.code === C(29) ? Math.min(4, Math.max(0, t.margin || 0)) : 0;
  const bonus =
    (weapon?.code === C(28) && t.variant !== "heavy") ||
    rule === "always" ||
    (weapon?.code === "02032" && !s.player.resources) ||
    (weapon?.code === "01020" &&
      engaged(s).length === 1 &&
      engaged(s)[0].id === t.target) ||
    (rule === "attackedThisTurn" && s.player.flags[`attacked_${t.target}`]) ||
    (rule === "targetExhausted" && activeEnemy(s, t.target)?.exhausted);
  // Caustic Reaction: "If you control 2 or more clues, this attack deals +1
  // damage."
  const caustic = t.source === "60261" && s.player.clues >= 2 ? 1 : 0;
  // Caustic Reaction (2): "If you succeed and you control 2 or more clues,
  // this attack deals +2 damage instead." (The +1 is its extra damage.)
  const caustic2 = t.source === "60273" && s.player.clues >= 2 ? 1 : 0;
  // "I've got a plan!" counts clues when the attack deals its damage.
  const plan =
    t.source === "60225" || t.source === DWS.plan
      ? Math.min(3, s.player.clues)
      : 0;
  // A Sudden Fall: "If the targeted enemy is exhausted, this attack deals +1
  // damage."
  const fall =
    t.source === "60367" && activeEnemy(s, t.target)?.exhausted
      ? 1
      : // A Sudden Fall (2): "If the targeted enemy is exhausted, this
        // attack deals +2 damage."
        t.source === "60378" && activeEnemy(s, t.target)?.exhausted
        ? 2
        : 0;
  // Consume Life: "This attack deals +1 damage."
  const life =
    (t.source === "60462" ? 1 : 0) +
    // Longbow: "deal +2 damage for this attack."
    (weapon && WEAPONS[weapon.code]?.ability === "longbow" ? 2 : 0);
  // Switchblade: "If you succeed by 2 or more, this attack deals +1 damage."
  const blade =
    weapon &&
    WEAPONS[weapon.code]?.ability === "switchblade" &&
    (t.margin || 0) >= 2
      ? 1
      : 0;
  return (
    shotgun +
    legacyDamage +
    Number(weapon?.code === CG.derringer && Number(t.margin || 0) >= 1) +
    Number(
      weapon?.code === CG.lupara && !!s.player.flags["lupara_" + weapon.id],
    ) +
    Number(
      t.success &&
        t.tokens.includes("elder_sign") &&
        printedInvestigator(s) === DW.zoey,
    ) +
    extraWeaponDamage +
    (bonus ? (FINE_SPELLS[weapon?.code || ""]?.amount ?? 1) : 0) +
    caustic +
    caustic2 +
    plan +
    winchester +
    fall +
    life +
    blade +
    (t.extraDamage || 0)
  );
}
function resolve(s: GameState) {
  const t = s.test!;
  s.testInProgress = true;
  const success = t.success!;
  const committed = t.committed
    .map((id) => committedCard(s, id)!)
    .filter(
      (c) => c && (!cancelSkills(s, t) || card(c.code).type_code !== "skill"),
    );
  const kingOwners = success
    ? survivors(s).filter(
        (p) =>
          p.threats.includes(CI.king) &&
          committed
            .filter((c) => commitOwner(s, c.id)?.code === p.code)
            .reduce((n, c) => n + commitValue(s, c.id), 0) >= 6,
      )
    : [];
  // Normalize commitments from older saves, then discard only at ST.8.
  t.committed.forEach((id) => {
    const owner = commitOwner(s, id);
    if (owner) enterLimbo(s, id, owner);
  });
  s.test = null;
  const effects: Effect[] = zealotTestEffects(s, t, success);
  if (t.kind === "alchemy") {
    if (success && t.margin)
      effects.push(gear("resources", { amount: Math.min(3, t.margin) }));
    if (t.tokens.some((x) => x !== t.defiance && BAD_SYMBOLS.has(x)))
      effects.push(eff("damage", { source: CG.alchemy, damage: 1 }));
  }
  if (t.source === CG.storm) {
    const loc = activeEnemy(s, t.target)?.location;
    if (success)
      for (const en of s.enemies.filter(
        (en) => en.location === loc && en.id !== t.target && !immune(en.code),
      ))
        effects.push(
          eff("enemyDamage", { id: en.id, amount: 2, source: CG.storm }),
        );
    if (t.tokens.some((x) => x !== t.defiance && BAD_SYMBOLS.has(x)))
      for (const p of survivors(s).filter((q) => q.location === loc))
        effects.push(
          eff("damage", { damage: 1, actor: p.code, source: CG.storm }),
        );
  }
  if (t.kind === "bindMonster" && !success)
    effects.push(
      drmEffect("ready", { actor: "scenario", id: t.source, target: t.target }),
    );
  if (s.museum && !success) effects.push(...museumFailure(s, t));
  if (s.altar && !success)
    effects.push(...altarFailure(s, t, hardDifficulty(s)));
  if (s.echoes && !success)
    effects.push(...echoTokens(s, t, hardDifficulty(s), true));
  if (atParis(s)) {
    effects.push(...parisResult(s, t));
    if (!success) effects.push(...parisTokens(s, t, hardDifficulty(s), true));
  }
  if (s.king) {
    if (!success) effects.push(...kingTokens(t, hardDifficulty(s), true));
    effects.push(...kingResult(t));
  }
  if (s.museum && success && t.source === MUSEUM.door)
    effects.push(eff("museum", { source: "break", code: MUSEUM.door }));
  if (!success && atExpress(s))
    effects.push(...expressAfter(s, t, hardDifficulty(s), ownTurn(s)));
  if (atSpace(s)) effects.push(...spaceTest(s, t, success));
  if (atCurtain(s)) effects.push(...curtainTest(t, success));
  if (s.oath) effects.push(...oathTest(s, t, success, hardDifficulty(s)));
  if (s.catacombs) effects.push(...pallidTest(s, t, success));
  if (t.source === "02024")
    effects.push(success ? eff("heal", { horror: 1 }) : eff("discardRandom"));
  if (t.source === DWS.expose) exposeResult(s, t, scholarRules);
  if (t.source === "02021" && success) {
    if (!s.campaign.notes.includes(SOLUTION_NOTE))
      s.campaign.notes.push(SOLUTION_NOTE);
    effects.push(
      eff("discardAsset", { id: t.target }),
      eff("draw"),
      eff("draw"),
    );
  }
  if (t.rexDraw) effects.push(eff("draw"), eff("draw"), eff("draw"));
  if (!success && t.rexRedrawn && s.player.threats.includes(DW.curse)) {
    s.player.threats = s.player.threats.filter((c) => c !== DW.curse);
    s.player.deck.push(instance(s, DW.curse));
    shuffle(s, s.player.deck);
  }
  if (t.source === DW.izzie && success) {
    const owner = party(s).find((q) => q.flags["game_izzie_" + t.target]);
    if (owner) {
      delete owner.flags["game_izzie_" + t.target];
      owner.threats = owner.threats.filter((c) => c !== DW.izzie);
      owner.discard.push(instance(s, DW.izzie));
    }
  }
  if (atHouse(s)) {
    if (success && t.kind === "parley" && t.source === houseHost(s))
      effects.push(houseEffect("parley", { code: t.source }));
    if (!success && t.kind === "investigate" && t.target === H.gallery)
      effects.push(eff("gain", { amount: -2, code: H.gallery }));
    for (const token of t.tokens)
      if (token !== t.defiance) {
        if (token === "cultist" && !hardDifficulty(s) && success)
          effects.push(eff("gain", { amount: 3, code: H.scenario }));
        if (
          !success &&
          (hardDifficulty(s) ? token === "cultist" : token === "tablet")
        )
          effects.push(eff("gain", { amount: -3, code: H.scenario }));
      }
  }
  if (!success && s.scenarioId === CAMPUS.scenario) {
    if (campusFailure(s, t.skill))
      effects.push(eff("damage", { damage: 1, source: CAMPUS.science }));
    if (t.defiance !== "skull")
      for (const token of t.tokens)
        if (token === "skull")
          effects.push(
            eff("activity", {
              source: "discard",
              code: CAMPUS.scenario,
              amount: hardDifficulty(s) ? 5 : 3,
            }),
          );
  }
  effects.push(...dunwichTestEffects(s, t, success));
  if (atUnseen(s))
    effects.push(...unseenTestEffects(t, success, hardDifficulty(s)));
  if (t.source === D.vortex && !success)
    effects.push(eff("damage", { damage: 2, source: D.vortex }));
  effects.push(...carcosaTestEffects(s, t, success));
  if (s.rise)
    effects.push(...riseTestEffects(s, t, success, hardDifficulty(s)));
  if (s.dim)
    effects.push(...dimTestEffects(s, t, success, hardDifficulty(s), dimRules));
  if (
    t.kind === "evade" &&
    asset(s, t.source)?.code === CR.suggestion &&
    (!success || (t.margin || 0) < 2)
  )
    effects.push(covert("charge", { id: t.source }));
  if (s.scenarioId === DEV.scenario)
    effects.push(...devourerTestEffects(t, success));
  if (t.source === "01035" && t.target)
    effects.push(
      success
        ? eff("healDamage", { target: t.target, amount: 1 })
        : eff("damage", { actor: t.target, damage: 1, source: t.source }),
    );
  const results: TimingGroup[] = [];
  if (success && t.kind === "fight" && t.target)
    for (const c of committed.filter((c) => c.code === CI.home))
      results.push(
        group(
          "The Home Front",
          [
            person("front", {
              actor: commitOwner(s, c.id)?.code,
              id: t.target,
            }),
          ],
          1,
        ),
      );
  const reactions: TimingGroup[] = [];
  /** Follow-ups that resolve after the attack's damage. */
  const after1: Effect[] = [];
  let retaliation: Effect | undefined;
  if (success) {
    if (t.source === V.waylay)
      effects.push(fieldEffect("defeat", { id: t.target }));
    for (const c of committed.filter((c) => c.code === V.resourceful))
      results.push(
        group("Resourceful · recover a Survivor card", [
          survivorPlay(V.resourceful, {
            actor: commitOwner(s, c.id)?.code || s.player.code,
          }),
        ]),
      );
    for (const c of committed.filter((c) => c.code === GU.inspire))
      results.push(
        group("Inspiring Presence · ready and heal an Ally", [
          guard(GU.inspire, { actor: commitOwner(s, c.id)?.code }),
        ]),
      );
    for (const c of committed.filter((c) => c.code === CS.eureka))
      results.push(
        group("Eureka! · search the top 3 cards", [
          cs("search", { amount: 3, code: CS.eureka }),
        ]),
      );
    // Record the physical copy. It leaves limbo normally, then returns
    // only if it is still in its owner's discard pile at turn end.
    const threshold =
      t.source === "60323" || t.source === "60324"
        ? 3
        : t.source === "60328" || t.source === "60329"
          ? 2
          : 0;
    if (t.eventId && threshold && (t.margin || 0) >= threshold)
      s.player.flags[`returnEvent_${t.eventId}`] = true;
    switch (t.kind) {
      case "investigate": {
        const a = asset(s, t.source);
        if ((t.margin || 0) >= 2)
          for (const scavenger of s.player.assets.filter(
            (x) => x.code === W.scavenging && !x.exhausted,
          ))
            reactions.push(
              group("Scavenging · recover an Item", [
                survivorEffect("scavenging", {
                  code: W.scavenging,
                  id: scavenger.id,
                }),
              ]),
            );
        const tool = a && TOOLS[a.code];
        if (t.source === C(70) && t.tokens.some((x) => CHAOS_SYMBOLS.has(x)))
          effects.push(eff("augurHex"));
        const extra =
          (t.source === C(70) ? 1 : 0) +
          committed.filter((c) =>
            [C(39), "01039", "60267", "60219"].includes(c.code),
          ).length +
          (tool?.ability === "fingerprint" ? 1 : 0) +
          // Clairvoyance: "discover 1 additional clue at this location."
          (tool?.ability === "clairvoyance" && a
            ? FINE_SPELLS[a.code].amount
            : 0) +
          // Pilfer: "If you succeed, discover 2 additional clues."
          (t.source === "60315" || t.source === "60328" ? 2 : 0) +
          // Deduction (2): "discover 1 additional clue at that location (2
          // additional clues instead if it succeeds by 2 or more)."
          committed.filter(
            (c) => c.code === "60275" || c.code === DWS.deduction,
          ).length *
            ((t.margin || 0) >= 2 ? 2 : 1) +
          // Words of Set: 1 additional clue for each secret spent.
          (a?.code === "02028" || a?.code === "01689"
            ? 1
            : a?.code === "02233"
              ? 2
              : 0) +
          (a?.code === CS.guiding ? Math.floor((t.margin || 0) / 2) : 0) +
          (t.extraClues || 0) +
          // Commune with the Cosmos: "discover X additional clues at your
          // location, where X is the amount of horror on you (to a maximum
          // of 4 additional clues)."
          (t.source === "60282" ? Math.min(4, s.player.horror) : 0);
        if (a?.code === CS.prophecy)
          reactions.push(
            group("Prophecy Foretold · evade an enemy", [cs(CS.prophecy)]),
          );
        // Old Keyring: "If you succeed, remove 1 key from Old Keyring."
        if (tool?.ability === "keyring" && a)
          effects.push(eff("supply", { id: a.id }));
        if (
          printedInvestigator(s, investigatingAt(s, t.source, t.target)) ===
            DW.rex &&
          (t.margin || 0) >= 2
        )
          reactions.push(
            group("Rex Murphy · discover a clue", [
              dwEffect("rex", {
                target: a?.code === CS.know ? t.target : undefined,
              }),
            ]),
          );
        if (t.source === DW.izzie) {
          /* discarded above instead of the clue */
        } else if (t.source === T.mask)
          effects.push(s.dim ? dim("king") : curtainEffect("defeat"));
        else if (t.source === CAMPUS.concoction)
          effects.push(eff("activity", { source: "takeConcoction" }));
        else if (
          t.source &&
          [D.base, D.ascending, D.destroyed].includes(t.source)
        )
          effects.push(eff("sentinel", { source: "find", target: t.source }));
        else if (t.source === B.hall) {
          /* Tower key replaces discovery. */
        } else if (t.source === CC.spires)
          effects.push(ccEffect("spires", { target: t.target }));
        else if (a?.code === RM.burglary)
          effects.push(eff("gain", { amount: 3 }));
        else if (t.source === "02023")
          effects.push(
            eff("legacyCard", { source: "answers", amount: 1 + extra }),
          );
        else if (t.source === ECHO.reading) effects.push(archive("reading"));
        else if (t.source === DWS.reality)
          effects.push(
            ...realityDiscoveries(s, t.target || s.player.location, extra),
          );
        else if (t.source === "60227")
          effects.push(
            eff("seekingAnswers", { target: t.target, amount: extra }),
          );
        // Glassing may discover 1 additional clue by discarding itself.
        else if (attachmentAt(s, t.source)?.a.code === "60563")
          effects.push(
            eff("glassClue", {
              id: t.source,
              amount: 1 + extra,
              target: t.target,
            }),
          );
        else
          effects.push(
            eff("discover", {
              amount: 1 + extra,
              target: t.target,
              data: { byInvestigation: true },
            }),
          );
        const libraryReaction = echoInvestigation(s, t);
        if (libraryReaction)
          reactions.push(
            group("Historical Library · discover 1 more clue", [
              libraryReaction,
            ]),
          );
        reactions.push(group("Joe Diamond · draw a card", [eff("joe")]));
        for (const a of s.player.assets.filter(
          (a) => a.code === "01033" && !allyBlanked(s.player, a.code),
        ))
          reactions.push(
            group("Dr. Milan Christopher · gain 1 resource", [
              eff("originalReaction", {
                code: a.code,
                id: a.id,
                actor: s.player.code,
              }),
            ]),
          );
        for (const en of s.enemies)
          if (
            en.code === C(139) &&
            en.location === (t.target || s.player.location)
          )
            reactions.push(suspectReaction(en));
        // Vault of Knowledge: "After you successfully investigate, exhaust
        // Vault of Knowledge and choose an investigator at your location:
        // That investigator draws 1 card."
        for (const v of s.player.assets.filter((x) => x.code === "60202"))
          reactions.push(
            group("Vault of Knowledge · a card", [eff("vault", { id: v.id })]),
          );
        const dorothy = has(s, C(30));
        if (dorothy && (t.margin === 1 || t.margin === 3))
          reactions.push(
            group("Dorothy Simmons", [eff("dorothy", { id: dorothy.id })]),
          );
        if (a && tool?.ability === "flashlight")
          effects.push(eff("flashlight", { id: a.id, target: t.target }));
        if (a && tool?.ability === "localMap")
          effects.push(eff("localMapMove", { id: a.id, target: t.target }));
        if (tool?.ability === "thievesKit")
          effects.push(eff("gain", { amount: 1 }));
        if (tool?.ability === "chronicle")
          effects.push(eff("chronicleClue", { target: t.target }));
        if (a && tool?.ability === "secondSight")
          effects.push(eff("secondSight", { id: a.id, target: t.target }));
        if (t.source === "breaking" && (t.margin || 0) >= 2)
          effects.push(eff("autoEvade"));
        // Stakeout: "If you succeed, heal 1 horror."
        if (t.source === "60166") effects.push(eff("heal", { horror: 1 }));
        // Stakeout (3): "discover 1 additional clue at your location and heal
        // 2 horror."
        if (t.source === "60179")
          effects.push(
            eff("discover", { amount: 1 }),
            eff("heal", { horror: 2 }),
          );
        // Clean Sweep: "If you discover the last clue at your location, you
        // may move to a connecting location."
        if (t.source === "60364")
          effects.push(
            eff("sweepMove", {
              amount: s.locations.find((l) => l.code === t.target)?.clues || 0,
            }),
          );
        break;
      }
      case "fight": {
        if (
          atParis(s) &&
          s.act === 2 &&
          activeEnemy(s, t.target)?.code === P.aloof
        )
          reactions.push(
            group("Pursuing Shadows · place a clue", [paris("pursue")]),
          );
        const a = asset(s, t.source);
        if (t.source === CAMPUS.concoction)
          effects.push(eff("activity", { source: "removeConcoction" }));
        // An enemy immune to player card effects takes only the attack's 1
        // damage: a weapon's or a skill's extra damage does not affect it.
        // Nathaniel Cho: "When you deal damage to an enemy by an event or a
        // fight ability on an event: Deal 1 additional damage. (Limit once
        // per phase.)"
        // Used only when it adds damage: not against an enemy the attack
        // already defeats, nor against Tommy Malloy (1 damage at a time).
        const hit = activeEnemy(s, t.target);
        const base =
          attackDamage(s, t) +
          committed.filter((c) => DAMAGE_SKILLS.has(c.code)).length;
        const nathaniel =
          card(t.source || "")?.type_code === "event" &&
          !!hit &&
          canAddChoDamage(s, hit, base);
        if (nathaniel) s.player.flags[`nathaniel_${s.phase}`] = true;
        // Winchester Model 52: "If you succeed, automatically evade the
        // targeted enemy."
        if (
          t.source === "winchester" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          after1.push(eff("evadeEnemy", { id: t.target }));
        // Bend Blood: "If you succeed, deal 1 damage to each other enemy at
        // your location. Each enemy dealt damage by Bend Blood cannot attack
        // you for the remainder of the round."
        if (t.source === "60483")
          after1.push(eff("bendBlood", { target: t.target }));
        // Dread Curse of Azathoth: "If this attack defeats an enemy, remove 1
        // doom from Dread Curse of Azathoth."
        if (a?.code === "60474")
          after1.push(eff("curseDefeat", { id: a.id, target: t.target }));
        let damage = immune(activeEnemy(s, t.target)?.code || "")
          ? 1
          : attackDamage(s, t) +
            committed.filter((c) => DAMAGE_SKILLS.has(c.code)).length +
            // Vicious Blow (2): "+2 damage instead if it succeeds by 2 or more."
            ((t.margin || 0) >= 2
              ? committed.filter((c) => c.code === "60176" || c.code === F.blow)
                  .length
              : 0) +
            (nathaniel ? 1 : 0);
        if (
          s.catacombs &&
          t.defiance !== "cultist" &&
          t.tokens.includes("cultist")
        )
          damage = hardDifficulty(s) ? 0 : Math.max(0, damage - 1);
        // Cheap Shot: "If you succeed by 2 or more, automatically evade the
        // attacked enemy."
        if (
          (["03194", "60312"].includes(t.source || "") &&
            (t.margin || 0) >= 2) ||
          (t.source === "60323" && (t.margin || 0) >= 1)
        )
          after1.push(eff("evadeEnemy", { id: t.target }));
        // Mauser C96: "If you succeed by 2 or more, either ready Mauser C96
        // or gain 1 resource."
        if (a && WEAPONS[a.code]?.ability === "mauser" && (t.margin || 0) >= 2)
          after1.push(eff("mauserChoice", { id: a.id, amount: t.margin }));
        if (t.source === "60117" && t.variant !== "second")
          after1.push(eff("oneTwo", { target: t.target }));
        const attack =
          attachmentAt(s, t.source)?.a.code === "60566"
            ? eff("waitDamage", {
                id: t.source,
                target: t.target,
                amount: damage,
              })
            : eff("fightResult", {
                id: t.target,
                source: t.source,
                amount: damage,
                data: { margin: t.margin, heavy: t.variant === "heavy" },
              });
        const lita =
          hit &&
          hasTrait(hit.code, "Monster") &&
          !immune(hit.code) &&
          litaController(s);
        if (
          t.source === F.slayer &&
          hit &&
          !hasTrait(hit.code, "Elite") &&
          !immune(hit.code)
        )
          effects.push(fieldEffect("defeat", { id: hit.id }));
        else if (lita && !necronomicon(lita) && mayParticipate(s, lita.code))
          effects.push(
            eff("gathering", {
              source: "litaAttack",
              actor: lita.code,
              code: LITA,
              data: { hit: { ...attack, actor: s.player.code } },
            }),
          );
        else effects.push(attack);
        if (a && WEAPONS[a.code]?.ability === "pocketknife")
          effects.push(eff("knifeGain", { id: a.id, target: t.target }));
        if (a?.code === C(77) || a?.code === C(85))
          effects.push(eff("cleaverHeal", { id: t.target }));
        if (t.source === "60462")
          effects.push(eff("lifeHeal", { id: t.target }));
        // Polished Cane: "If this attack succeeds by 2 or more against a
        // non-Elite enemy, you may exhaust Polished Cane to automatically
        // evade that enemy."
        if (a && WEAPONS[a.code]?.ability === "cane" && (t.margin || 0) >= 2)
          effects.push(eff("caneEvade", { id: a.id, target: t.target }));
        break;
      }
      case "evade": {
        const evaded = activeEnemy(s, t.target);
        if (t.source === "02034")
          after1.push(eff("legacyCard", { source: "bait", id: t.target }));
        if (t.source === F.extinguisher)
          after1.push(
            ...engaged(s)
              .filter(
                (en) =>
                  en.id !== t.target && !immune(en.code) && en.code !== S.yog,
              )
              .map((en) => eff("evadeEnemy", { id: en.id })),
          );
        for (const c of committed.filter(
          (x) => x.code === W.instinct || x.code === F.instinct,
        ))
          reactions.push(
            group(
              c.code === F.instinct
                ? "Survival Instinct · evade and move"
                : "Survival Instinct · disengage and move",
              [survivorEffect("instinct", { code: c.code, target: t.target })],
            ),
          );
        if (evaded?.code === C(140)) reactions.push(suspectReaction(evaded));
        effects.push(
          eff("testEvade", {
            id: t.target,
            amount: t.margin || 0,
            data: {
              stealth: asset(s, t.source)?.code === CR.stealth,
              slippery:
                committed.some((c) => c.code === C(80)) ||
                // Quick Exit: "If you succeed by 2 or more and the evaded
                // enemy is non-Elite, that enemy does not ready during the
                // next upkeep phase."
                (t.source === "60324" &&
                  (t.margin || 0) >= 1 &&
                  !immune(activeEnemy(s, t.target)?.code || "")) ||
                (["60366", "60314"].includes(t.source || "") &&
                  (t.margin || 0) >= 2 &&
                  !immune(activeEnemy(s, t.target)?.code || "")) ||
                // Quick Exit (2): "If you succeed and the evaded enemy is
                // non-Elite, that enemy does not ready during the next
                // upkeep phase."
                (t.source === "60377" &&
                  !immune(activeEnemy(s, t.target)?.code || "")),
            },
          }),
        );
        if (t.source === DRM.bind && evaded && !hasTrait(evaded.code, "Elite"))
          effects.push(
            drmEffect("attach", { id: t.eventId, target: t.target }),
          );
        if (originalLight(t.source) && evaded && !immune(evaded.code))
          effects.push(
            eff("enemyDamage", {
              id: t.target,
              amount: t.source === RM.light2 ? 2 : 1,
              code: t.source,
            }),
          );
        if (t.source === "cracks") effects.push(eff("cracksMove"));
        if (t.source === C(41))
          effects.push(eff("cracksMove", { title: "Through the Cracks (2)" }));
        if (
          t.source === "60576" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(eff("enemyDamage", { id: t.target, amount: 1 }));
        if (attachmentAt(s, t.source)?.a.code === "60562")
          effects.push(eff("decoyMove", { id: t.source }));
        const meld = asset(s, t.source);
        if (meld?.code === "60461" || meld?.code === "60482")
          effects.push(eff("meldMove", { id: meld.id }));
        // Ineffable Truth: "If you succeed, deal 1 damage to the evaded enemy."
        if (
          meld &&
          FINE_SPELLS[meld.code]?.kind === "evade" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(
            eff("enemyDamage", {
              id: t.target,
              amount: FINE_SPELLS[meld.code].amount,
              code: meld.code,
            }),
          );
        // Right Under Their Noses: "Play after you successfully evade an enemy."
        reactions.push(
          group("Right Under Their Noses", [
            eff("noses", { amount: t.margin || 0 }),
          ]),
        );
        // Unflappable: "If you succeed and you control 2 or more clues, heal 1
        // horror."
        if (t.source === "60262" && s.player.clues >= 2)
          effects.push(eff("heal", { horror: 1 }));
        // Unflappable (1): "If you succeed, heal 2 horror from among cards
        // you control."
        if (t.source === "60271")
          effects.push(eff("unflappableHeal", { amount: 2 }));
        if (
          t.source === "shove" &&
          !immune(activeEnemy(s, t.target)?.code || "")
        )
          effects.push(eff("enemyDamage", { id: t.target, amount: 1 }));
        break;
      }
      case "parley": {
        if (t.source === CC.geist || t.source === B.cloister) break;
        // “Make ’em sing”: "automatically evade that enemy and discover 1
        // clue at your location."
        // The evasion and the clue are one effect. An ability that triggers
        // after the evasion (Black Chamber Operative) waits for both, so the
        // clue is taken first.
        if (t.source === "60160")
          effects.push(
            eff("discover", { amount: 1 }),
            eff("evadeEnemy", { id: t.target }),
          );
        else if (t.source === "60274")
          effects.push(eff("hypnotize", { id: t.target }));
        else if (t.source === CAMPUS.jazz)
          effects.push(
            eff("activity", { source: "takeJazz", target: t.target }),
          );
        else if (t.source === LITA)
          effects.push(eff("gathering", { source: "takeLita", code: LITA }));
        else if (t.source === C(142) || t.source === C(143))
          effects.push(
            eff("suspectParley", { target: t.target, code: t.source }),
          );
        else effects.push(eff("testParley", { id: t.target }));
        break;
      }
      case "unlock":
        effects.push(eff("unlock", { code: C(157), target: t.target }));
        break;
      case "extinguish":
        effects.push(eff("testExtinguish", { target: t.target }));
        break;
      case "sluice":
        effects.push(eff("floodSewers", { actor: "scenario", code: C(175) }));
        break;
      case "necronomicon":
        effects.push(eff("removeThreat", { code: C(12) }));
        break;
      case "ability":
        if (t.source === "60320") effects.push(eff("draw"));
        if (asset(s, t.source)?.code === "60252")
          effects.push(eff("psychHeal"));
        // Feed the Mind: "For each point you succeed by (to a maximum of 3),
        // draw 1 card."
        if (asset(s, t.source)?.code === "60209" && (t.margin || 0) > 0)
          effects.push(eff("drawOne", { amount: Math.min(3, t.margin || 0) }));
        break;
    }
    if (t.tokens.includes("elder_sign") && printedInvestigator(s) === RM.skids)
      results.push(
        group("Skids · gain 2 resources", [eff("gain", { amount: 2 })]),
      );
    for (const c of committed.filter(
      (c) => c.code === C(69) || c.code === "02268" || c.code === RM.fearless,
    )) {
      const actor = commitOwner(s, c.id)?.code;
      if (actor)
        results.push(
          group("Fearless · heal horror", [
            eff("heal", {
              actor,
              horror: c.code !== RM.fearless && (t.margin || 0) >= 2 ? 2 : 1,
            }),
          ]),
        );
    }
    // A Test of Will: its test names the treachery it may cancel.
    if (t.source === "60513" && t.target)
      s.flags[`willCanceled_${t.target}`] = true;
    // Establish Motive: "the performing investigator searches the top 6 cards
    // of their deck for an Insight event, draws it, and shuffles their deck."
    for (const c of committed)
      if (c.code === "60268")
        results.push(
          group("Establish Motive · search for an Insight event", [
            eff("searchFind", {
              actor: s.player.code,
              code: "60268",
              data: { trait: "Insight", type: "event", draw: true },
            }),
          ]),
        );
    // Literary Analysis: "replenish 1 secret on a Tome asset at your location."
    for (const c of committed)
      if (c.code === "60269")
        results.push(
          group("Literary Analysis · replenish 1 secret", [
            eff("replenishTome", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
            }),
          ]),
        );
    for (const c of committed) {
      // Blood Curse (3): "If this test is successful, deal 1 damage to a card
      // with health at your location."
      if (c.code === "60477")
        results.push(
          group("Blood Curse · deal 1 damage", [
            eff("curse3", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
            }),
          ]),
        );
      // Blood Curse: "If this skill test is successful, take 1 direct damage."
      if (c.code === "60467") {
        const owner = commitOwner(s, c.id)?.code || s.player.code;
        results.push(
          group(
            `Blood Curse · ${card(owner).name} takes 1 direct damage`,
            [
              eff("damage", {
                actor: owner,
                damage: 1,
                direct: true,
                source: "60467",
              }),
            ],
            1,
          ),
        );
      }
      // Cosmic Guidance: "heal 1 damage from the performing investigator."
      if (c.code === "60468")
        results.push(
          group(`Cosmic Guidance · heal 1 damage`, [
            eff("healDamage", { target: s.player.code, amount: 1 }),
          ]),
        );
    }
    // Do-or-Die: "If this skill test is successful, choose a [survivor]
    // asset or event in your discard pile and add it to your hand."
    for (const c of committed)
      if (c.code === "60568")
        results.push(
          group("Do-or-Die · return a Survivor card", [
            eff("returnFromDiscard", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
              source: "60568",
            }),
          ]),
        );
    // Marie Lambeau's elder sign: "+0. If you succeed, heal 1 damage."
    if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60451")
      results.push(
        group("Marie’s elder sign · heal 1 damage", [
          eff("healDamage", { target: s.player.code, amount: 1 }),
        ]),
      );
    // "If this test is successful, the performing investigator draws 1
    // card." The reward goes to whoever takes the test, even when a teammate
    // committed the skill.
    for (const c of committed)
      if (SKILL_DRAW_ON_SUCCESS.has(c.code))
        results.push(
          group(
            `${card(c.code).name} · ${card(s.player.code).name} draws a card`,
            [eff("draw", { actor: s.player.code })],
          ),
        );
    for (const c of committed) {
      if (!SKILL_DRAW_BY_MARGIN.has(c.code)) continue;
      const actor = commitOwner(s, c.id)?.code;
      if (!actor) continue;
      const amount = (t.margin || 0) >= 2 ? 2 : 1;
      results.push(
        group(
          `${card(c.code).name} · ${card(actor).name} draws ${amount === 1 ? "a card" : "2 cards"}`,
          [eff("draw", { actor, amount })],
        ),
      );
    }
    if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "01002") {
      const tomes = s.player.assets.filter((a) =>
        hasTrait(a.code, "Tome"),
      ).length;
      if (tomes)
        results.push(
          group("Daisy’s elder sign · draw 1 card per Tome", [
            eff("draw", { amount: tomes }),
          ]),
        );
    }
    if (t.tokens.includes("elder_sign") && printedInvestigator(s) === C(4))
      results.push(
        group("Joe’s elder sign · draw a card and gain 1 resource", [
          eff("draw"),
          eff("gain", { amount: 1 }),
        ]),
      );
  } else {
    if (t.kind === "evade") {
      const en = activeEnemy(s, t.target);
      if (en && !en.exhausted && card(en.code).text?.startsWith("Alert."))
        retaliation = eff("attack", { id: en.id, source: "alert" });
    }
    if (t.kind === "fight") {
      const en = activeEnemy(s, t.target);
      if (en?.engagedWith && en.engagedWith !== s.player.code) {
        const damage = attackDamage(s, t);
        if (asset(s, t.source)?.code !== "02016")
          effects.push(eff("damage", { actor: en.engagedWith, damage }));
      }
      // Becky's reaction and Adapt and Overcome ignore the keyword.
      const ignored =
        t.ignoreRetaliate || committed.some((c) => c.code === "60167");
      if (
        en &&
        !en.exhausted &&
        ((!en.blanked && card(en.code).text?.includes("Retaliate")) ||
          asset(s, t.source)?.code === "03110")
      ) {
        if (!ignored)
          retaliation = eff("attack", { id: en.id, source: "retaliate" });
        else
          log(
            s,
            `${card(en.code).name} does not retaliate: this attack ignores the keyword.`,
          );
      }
    }
    const margin = Math.abs(t.margin || 0);
    if (t.kind === "necronomicon")
      effects.push(
        eff("threatToDeck", { code: C(12) }),
        eff("damage", { horror: 1, source: C(12) }),
      );
    switch (t.source) {
      case "60320":
        effects.push(eff("heal", { horror: 1 }), eff("discardRandom"));
        break;
      case "agenda1":
        effects.push(eff("damage", { horror: 1 }));
        break;
      case "12169":
        effects.push(
          eff("damage", { horror: 1, direct: true, source: C(169) }),
        );
        break;
      case "agenda2":
        effects.push(eff("damage", { damage: 1 }));
        break;
      case "12126":
        effects.push(eff("forbidden", { amount: margin }));
        break;
      case "60254":
        effects.push(eff("curiosity", { amount: margin }));
        break;
      case "60256":
        effects.push(eff("discardRandom"));
        break;
      case "12127":
        effects.push(eff("damage", { damage: 1 }), eff("discardRandom"));
        break;
      case "12128":
        effects.push(eff("compulsion", { amount: margin }));
        break;
      case "12130":
        effects.push(eff("damage", { damage: margin }));
        break;
      case "12131":
        effects.push(eff("mutated"));
        break;
      case "12176":
        effects.push(eff("ashenRebirth", { code: C(176) }));
        break;
      case "12190":
        effects.push(eff("invocation", { amount: margin, code: C(190) }));
        break;
      case "12191":
        effects.push(eff("unnaturalDecay", { code: C(191) }));
        break;
      case "12192":
        effects.push(
          eff("damage", { horror: 1, source: C(192) }),
          eff("discardAssetChoice", { code: C(192) }),
        );
        break;
      case "12194":
      case "12195":
        effects.push(eff("nameCardType", { code: t.source }));
        break;
      case MASK.graveyard:
        effects.push(eff("masks", { source: "graveyard", code: t.source }));
        break;
      case MASK.lead:
        effects.push(
          eff("masks", { source: "drop", amount: margin, code: t.source }),
        );
        break;
      case "12158":
        effects.push(eff("downpour", { code: t.source, amount: margin }));
        break;
      case "12161":
        if (s.player.clues > 0)
          effects.push(eff("dropClue", { code: t.source }));
        effects.push(eff("damage", { horror: 1, source: t.source }));
        break;
      case "12165":
        effects.push(
          ...survivors(s)
            .filter((p) => p.location === s.player.location)
            .map((p) =>
              eff("damage", { actor: p.code, damage: 1, source: t.source }),
            ),
        );
        break;
      case "12167":
        effects.push(eff("damage", { horror: 2, source: t.source }));
        break;
    }
    for (const token of t.tokens) {
      if (s.scenarioId === GATHERING.code) {
        if (token === "cultist" && token !== t.defiance)
          results.push(
            group("Cultist · take horror", [
              eff("damage", {
                source: GATHERING.code,
                horror: hardDifficulty(s) ? 2 : 1,
              }),
            ]),
          );
        continue;
      }
      if (token !== "tablet" || t.defiance === token) continue;
      if (s.scenarioId === MASK.scenario)
        results.push(
          group("Tablet · return clues to your location", [
            eff("masks", {
              source: "drop",
              code: MASK.scenario,
              amount: hardDifficulty(s) ? undefined : 1,
            }),
          ]),
        );
      else if (s.scenarioId === C(133))
        results.push(
          group("Tablet · return 1 clue to your location", [eff("dropClue")]),
        );
      else if (scenarioFor(s) === CHAPTERS[0])
        results.push(
          group("Tablet · take 1 damage", [eff("damage", { damage: 1 })]),
        );
    }
    if (
      t.tokens.includes("elder_thing") &&
      t.defiance !== "elder_thing" &&
      (s.scenarioId === C(168) ||
        (scenarioFor(s) === CHAPTERS[0] && (hardDifficulty(s) || margin >= 2)))
    ) {
      results.push(
        group("Elder thing · draw Fire! from the discard pile", [
          eff("tokenFire"),
        ]),
      );
    }
  }
  // Lucky Cigarette Case: "After you succeed at a skill test by 2 or more,
  // exhaust Lucky Cigarette Case: Draw 1 card."
  if (success && (t.margin || 0) >= 2)
    for (const a of s.player.assets.filter((x) => x.code === "60308"))
      reactions.push(
        group("Lucky Cigarette Case · draw 1 card", [
          eff("cigarette", { id: a.id }),
        ]),
      );
  if (success && (t.margin || 0) >= 1)
    for (const a of s.player.assets.filter((x) => x.code === "60326"))
      reactions.push(
        group("Lucky Cigarette Case (3) · search for a card", [
          eff("cigarette", { id: a.id, amount: t.margin }),
        ]),
      );
  const owned = (c: Instance) => commitOwner(s, c.id)?.code || s.player.code;
  if (!success)
    for (const q of survivors(s)) {
      const ids = committed
        .filter(
          (c) => owned(c) === q.code && card(c.code).type_code === "skill",
        )
        .map((c) => c.id);
      if (ids.length && !necronomicon(q))
        for (const a of q.assets.filter(
          (a) => a.code === F.again && !a.exhausted,
        ))
          reactions.push(
            group("Try and Try Again · " + card(q.code).name, [
              fieldEffect("again", {
                actor: q.code,
                id: a.id,
                code: a.code,
                data: { ids },
              }),
            ]),
          );
    }
  for (const c of committed) {
    // Nimble: "For each point this skill test succeeds by, after it
    // resolves, you may immediately move to a connecting location (to a
    // maximum of 3 times)."
    if (c.code === "60317" && success && (t.margin || 0) > 0)
      results.push(
        group("Nimble · move", [
          eff("nimble", { amount: Math.min(3, t.margin || 0) }),
        ]),
      );
    // Opportunist: "If you succeed by 3 or more, return Opportunist to your
    // hand after this test instead of discarding it."
    // Arrogance: "If this test succeeds, return this skill to your hand."
    // Reckless: "If this test fails, return this skill to your hand."
    if (
      ((c.code === "60319" || c.code === RM.opportunist) &&
        success &&
        (t.margin || 0) >= 3) ||
      (c.code === "02231" && success && (t.margin || 0) >= 2) ||
      (c.code === "60303" && success) ||
      (c.code === "60304" && !success)
    )
      results.push(
        group(
          `${card(c.code).name} · back to hand`,
          [eff("returnCommitted", { actor: owned(c), data: { ids: [c.id] } })],
          1,
        ),
      );
  }
  // Crystal Pendulum: "If this test succeeds by that number or fails by that
  // number, draw 1 card."
  for (const guess of t.pendulum || [])
    if (Math.abs(t.margin || 0) === guess.n)
      results.push(
        group(`Crystal Pendulum · ${card(guess.owner).name} draws 1 card`, [
          eff("drawOne", { actor: guess.owner, amount: 1 }),
        ]),
      );
  // Prescient: "if a chaos token of the named type was revealed during this
  // test, you may return a Spell card from your discard pile to your hand."
  const seen = [...t.tokens, ...(t.drawn || [])];
  for (const named of t.prescient || [])
    if (
      seen.some((x) =>
        named.kind === "symbol"
          ? CHAOS_SYMBOLS.has(x)
          : !CHAOS_SYMBOLS.has(x) &&
            Math.abs(Number(x)) % 2 === (named.kind === "even" ? 0 : 1),
      )
    )
      results.push(
        group("Prescient · return a Spell", [
          eff("returnFromDiscard", { actor: named.owner, source: "60419" }),
        ]),
      );
  // Winifred Habbamock's elder sign: "+1. After this test ends, for every 2
  // points you succeeded by, return a card you committed to this test to
  // your hand."
  if (
    t.tokens.includes("elder_sign") &&
    printedInvestigator(s) === "60301" &&
    success &&
    (t.margin || 0) >= 2
  )
    results.push(
      group("Winifred’s elder sign · return committed cards", [
        eff("winifredSign", {
          amount: Math.floor((t.margin || 0) / 2),
          data: {
            ids: t.committed.filter(
              (id) => commitOwner(s, id)?.code === s.player.code,
            ),
          },
        }),
      ]),
    );
  // Harvey Walters's elder sign: "+1. Draw 1 card."
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60201")
    results.push(group("Harvey’s elder sign · draw 1 card", [eff("draw")]));
  // Nathaniel Cho's elder sign: "If this skill test is successful during an
  // attack, return an event from your discard pile to your hand."
  if (
    success &&
    t.kind === "fight" &&
    t.tokens.includes("elder_sign") &&
    printedInvestigator(s) === "60101"
  )
    results.push(
      group("Nathaniel’s elder sign · return an event", [
        eff("returnFromDiscard", { source: "60101" }),
      ]),
    );
  // Miguel de la Cruz's elder sign: "You may add a Trick or Trap card in
  // your discard pile to your hand."
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === "60551")
    results.push(
      group("Miguel’s elder sign · a Trick or Trap card", [
        eff("returnFromDiscard", { source: "60551" }),
      ]),
    );
  // Retests are offered after the attack has fully resolved (an elusive enemy
  // has moved by then).
  const retests: Effect[] = [];
  if (!success) {
    // On the Brink: "If this test fails, return each other card committed to
    // this test to its owner's hand."
    if (t.source === "60523" && t.eventId)
      effects.push(eff("exileEvent", { id: t.eventId }));
    for (const c of committed.filter((x) => x.code === "60526"))
      results.push(
        group("Unexpected Courage · return to hand", [
          eff("returnCommitted", { data: { ids: [c.id] } }),
        ]),
      );
    const brink = committed.find((c) => c.code === "60569" || c.code === C(84));
    if (brink)
      results.push(
        group(
          "On the Brink · return the other committed cards",
          [
            eff("brink", {
              data: { ids: t.committed.filter((id) => id !== brink.id) },
            }),
            ...(brink.code === C(84)
              ? [eff("draw", { actor: commitOwner(s, brink.id)?.code })]
              : []),
          ],
          1,
        ),
      );
    // Daniel Jameson retries a failed attack or evasion; Old Compass a
    // failed investigation with it.
    const again = (a: Asset) =>
      group(`${card(a.code).name} · test again`, [
        eff("retest", {
          id: a.id,
          data: { test: { ...t, committed: [], tokens: [] } },
        }),
      ]);
    if (["fight", "evade"].includes(t.kind))
      for (const a of s.player.assets.filter(
        (x) => x.code === "60555" && !allyBlanked(s.player, x.code),
      ))
        retests.push(again(a).effects[0]);
    const compass = asset(s, t.source);
    if (
      t.kind === "investigate" &&
      compass &&
      ["60558", C(83)].includes(compass.code)
    )
      retests.push(again(compass).effects[0]);
    // Rabbit's Foot: "After you fail a skill test, exhaust Rabbit's Foot:
    // Draw 1 card."
    for (const a of s.player.assets.filter((x) =>
      ["01075", "60560", "60510"].includes(x.code),
    ))
      reactions.push(
        group("Rabbit’s Foot · draw 1 card", [eff("rabbit", { id: a.id })]),
      );
  }
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === C(10))
    results.push(
      group("Dexter’s elder sign · return an asset to hand", [
        eff("dexterSign"),
      ]),
    );
  if (
    success &&
    t.tokens.includes("elder_sign") &&
    printedInvestigator(s) === C(13)
  )
    results.push(
      group("Isabelle’s elder sign · heal 1 horror", [
        eff("heal", { horror: 1 }),
      ]),
    );
  if (!success && t.kind === "investigate" && Math.abs(t.margin || 0) <= 3)
    reactions.push(
      group("Look what I found!", [
        eff("lookFound", { amount: Math.abs(t.margin || 0) }),
      ]),
    );
  if (!success) {
    // Stella Clark: "After you fail a skill test: You may take an
    // additional action during your turn this round. (Limit once per
    // round.)"
    if (printedInvestigator(s) === "60501" && !s.player.flags.stella)
      reactions.push(
        group("Stella Clark · an additional action", [eff("stella")]),
      );
    // Atychiphobia: "Forced - After you fail a skill test: Take 1 horror."
    if (s.player.threats.includes("60504"))
      results.push(
        group(
          "Atychiphobia · take 1 horror",
          [eff("damage", { horror: 1, source: "60504" })],
          1,
        ),
      );
    // Grimm's Fairy Tales: "After an investigator at your location fails a
    // skill test by 2 or more ... heal 1 horror from that investigator."
    if ((t.margin || 0) <= -2)
      for (const p of survivors(s).filter(
        (x) => x.location === s.player.location,
      ))
        for (const a of p.assets.filter((x) => x.code === "60506"))
          reactions.push(
            group(`Grimm's Fairy Tales · ${card(p.code).name}`, [
              eff("grimm", { actor: p.code, id: a.id, target: s.player.code }),
            ]),
          );
    // .18 Derringer: "If you fail, place 1 ammo on .18 Derringer."
    const derringer = asset(s, t.source);
    if (t.kind === "fight" && derringer?.code === "60529")
      results.push(
        group("Chainsaw · supply or damage", [
          eff("chainsawFail", { id: derringer.id, target: t.target }),
        ]),
      );
    if (
      t.kind === "fight" &&
      derringer &&
      WEAPONS[derringer.code]?.ability === "derringer"
    )
      results.push(
        group(".18 Derringer · 1 ammo back", [
          eff("derringerAmmo", { id: derringer.id }),
        ]),
      );
    // Grit Your Teeth: "Play after you fail a skill test."
    reactions.push(group("Grit Your Teeth", [eff("grit")]));
    // Dumb Luck: "Play after you fail a skill test by 2 or less during an
    // evasion attempt against a non-Elite enemy."
    const dodged = activeEnemy(s, t.target);
    if (
      t.kind === "evade" &&
      Math.abs(t.margin || 0) <= 3 &&
      dodged &&
      !hasTrait(dodged.code, "Elite") &&
      !dodged.owner &&
      !immune(dodged.code)
    )
      reactions.push(
        group("Dumb Luck", [
          eff("dumbLuck", { id: dodged.id, amount: Math.abs(t.margin || 0) }),
        ]),
      );
    // Oops!: "Play after you fail a skill test by 2 or less while attacking
    // an enemy engaged with you. Deal this attack's damage to a different
    // enemy at your location."
    if (
      t.kind === "fight" &&
      Math.abs(t.margin || 0) <= 2 &&
      dodged &&
      engagedWith(dodged, s.player)
    )
      reactions.push(
        group("Oops!", [
          eff("oops", { id: dodged.id, amount: attackDamage(s, t) }),
        ]),
      );
    // Take Heart: "If this test fails, the performing investigator draws 2
    // cards and gains 2 resources."
    for (const c of committed)
      if (c.code === "60519")
        results.push(
          group("Take Heart · draw 2, gain 2", [
            eff("drawOne", { amount: 2 }),
            eff("gain", { amount: 2 }),
          ]),
        );
  }
  // Stella Clark chose to fail automatically: "heal 1 damage and 1 horror."
  if (t.stellaSign && printedInvestigator(s) === "60501")
    results.push(
      group("Stella’s elder sign · heal", [
        eff("heal", { damage: 1, horror: 1 }),
      ]),
    );
  if (success && (t.margin || 0) >= 2)
    for (const en of s.enemies)
      if (en.code === C(144) && en.location === s.player.location)
        reactions.push(suspectReaction(en));
  // André Patel: "After you succeed at a skill test by 2 or more during your
  // turn: You may take an additional action this turn. (Limit once per round.)"
  if (
    success &&
    (t.margin || 0) >= 2 &&
    printedInvestigator(s) === "60351" &&
    ownTurn(s)
  )
    reactions.push(
      group("André Patel · take an additional action", [eff("andre")]),
    );
  for (const c of committed) {
    // "Watch this!": "If you succeed by 1 or more, gain twice that many
    // resources."
    const wager = t.wagers?.[c.id] || 0;
    if (
      ["60371", "03233"].includes(c.code) &&
      success &&
      (t.margin || 0) >= 1 &&
      wager
    )
      results.push(
        group(`“Watch this!” · gain ${2 * wager} resources`, [
          eff("gain", { amount: 2 * wager }),
        ]),
      );
    // Out the Door: "If this skill test fails, that investigator loses 2
    // resources."
    if (c.code === "60370" && !success)
      results.push(
        group("Out the Door · lose 2 resources", [eff("gain", { amount: -2 })]),
      );
    // Out the Door (1): "If this skill test fails, that investigator loses 4
    // resources."
    if (c.code === "60373" && !success)
      results.push(
        group("Out the Door · lose 4 resources", [eff("gain", { amount: -4 })]),
      );
  }
  // Eldritch Whispers: "If a symbol token is revealed during this test,
  // place up to 2 charges or 2 secrets among assets you control."
  if (t.tokens.some((x) => CHAOS_SYMBOLS.has(x)))
    for (const c of committed)
      if (c.code === "60471")
        results.push(
          group("Eldritch Whispers · place 2 charges or secrets", [
            eff("whispers", {
              actor: commitOwner(s, c.id)?.code || s.player.code,
              amount: 2,
            }),
          ]),
        );
  // Dread Curse of Azathoth: "If a [skull] or [elder_thing] token is
  // revealed during this test, remove all doom from this card."
  const curse = asset(s, t.source);
  if (
    curse?.code === "60474" &&
    t.tokens.some((x) => x === "skull" || x === "elder_thing") &&
    curse.doom
  )
    results.push(
      group("Dread Curse of Azathoth · remove all doom", [
        eff("curseClear", { id: curse.id }),
      ]),
    );
  // Lockpicks: "If you do not succeed by at least 2, discard Lockpicks."
  const picks = asset(s, t.source);
  if (
    picks &&
    TOOLS[picks.code]?.ability === "lockpicks" &&
    !(success && (t.margin || 0) >= 2)
  )
    results.push(
      ["60372", "03031"].includes(picks.code)
        ? group("Lockpicks · remove 1 supply", [
            eff("supply", { id: picks.id }),
          ])
        : group("Lockpicks · discarded", [
            eff("discardAsset", { id: picks.id }),
          ]),
    );
  if (!success) {
    // Weight of the World: "Forced - When you fail a skill test while Weight
    // of the World is in play, take 1 horror and shuffle it back into your
    // deck."
    if (s.player.threats.includes("60355"))
      results.push(
        group(
          "Weight of the World · take 1 horror",
          [
            eff("damage", { horror: 1, source: "60355" }),
            eff("threatToDeck", { code: "60355" }),
          ],
          1,
        ),
      );
    // Unaware: "Forced - The first time you fail a skill test during your
    // turn: Draw the top card of the encounter deck. If that card is an
    // enemy, discard Unaware."
    if (
      s.player.threats.includes("60356") &&
      ownTurn(s) &&
      !s.player.flags.unaware
    )
      results.push(
        group("Unaware · draw an encounter card", [eff("unaware")], 1),
      );
    // Marcus Sengstacke: "Forced - After you fail a skill test: Deal 1 horror
    // to Marcus Sengstacke."
    for (const m of s.player.assets.filter(
      (a) =>
        ["60362", "60375"].includes(a.code) && !allyBlanked(s.player, a.code),
    ))
      results.push(
        group("Marcus Sengstacke · 1 horror", [eff("marcus", { id: m.id })], 1),
      );
  }
  // Overconfident: "Forced - After you fail a skill test: Take 1 damage."
  if (!success && s.player.threats.includes("60154"))
    reactions.push(
      group(
        "Overconfident · take 1 damage",
        [eff("damage", { damage: 1, source: "60154" })],
        1,
      ),
    );
  if (
    success &&
    t.kind === "treachery" &&
    t.skill === "willpower" &&
    t.source &&
    card(t.source)?.type_code === "treachery"
  )
    for (const a of s.player.assets.filter(
      (a) =>
        a.code === ALTAR.zebulon &&
        !a.exhausted &&
        !allyBlanked(s.player, a.code),
    ))
      reactions.push(
        group("Zebulon Whateley · draw 1 card", [
          eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
        ]),
      );
  if (!success && t.source === "shove") s.player.flags.shove = true;
  if (success && (t.margin || 0) >= 2) {
    const a = has(s, C(44));
    if (a && !a.exhausted)
      reactions.push(
        group(card(C(44)).name, [
          eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
        ]),
      );
    if (committed.some((c) => c.code === C(53)))
      results.push(
        group(`${card(C(53)).name} · disengage and move`, [
          eff("cracksMove", { title: card(C(53)).name }),
        ]),
      );
  }
  if (
    success &&
    (t.margin || 0) >= 1 &&
    committed.some((c) => c.code === C(57))
  )
    results.push(
      group("Out of Sight (3) · disengage and move", [eff("outOfSight")]),
    );
  const after = [
    eff("endTest", {
      data: { ids: t.committed },
      ...(t.kind === "investigate" && asset(s, t.source)?.code === CS.know
        ? { source: CS.know, target: t.target }
        : {}),
    }),
  ];
  if (
    success &&
    asset(s, t.source)?.code === CG.derringer &&
    Number(t.margin || 0) >= 3 &&
    !s.player.flags.derringerAction
  )
    after.push(gear("extraAction"));
  for (const p of kingOwners)
    after.push(person("discardKing", { actor: p.code }));
  if (t.tokens.includes("elder_sign")) {
    const code = printedInvestigator(s);
    if (code === CI.minh)
      after.unshift(
        person("returnSkill", {
          data: {
            cards: committed.filter((c) => card(c.code).type_code === "skill"),
          },
        }),
      );
    if (code === CI.yorick && success) after.unshift(person("yorickSign"));
    if (code === CI.lola) after.unshift(person("roleSign"));
    if (code === CI.akachi) after.unshift(person("charge"));
    if (code === CI.sefina) after.unshift(person("artistSign"));
  }
  if (success && (t.margin || 0) >= 2) {
    for (const c of committed.filter((c) => c.code === DRM.quick)) {
      const actor = commitOwner(s, c.id)?.code;
      if (actor)
        after.push(
          drmEffect("quick", { actor }),
          eff("restoreTurn", { actor: s.player.code }),
        );
    }
  }
  if (atSpace(s))
    after.push(
      ...spaceAfter(
        s,
        t,
        success,
        hardDifficulty(s),
        committed.some((c) => c.code === "60502"),
      ),
    );
  if (t.source === T.green) after.push(curtainEffect("discard"));
  if (
    ["02028", "01689", "02233"].includes(asset(s, t.source)?.code || "") &&
    t.tokens.some((c) => c !== t.defiance && BAD_SYMBOLS.has(c))
  )
    after.push(eff("forcedEndTurn", { actor: s.player.code }));
  if (
    t.kind === "fight" &&
    asset(s, t.source)?.code === W.bat &&
    t.tokens.some((x) => x === "skull" || x === "auto_fail")
  )
    after.push(eff("discardAsset", { id: t.source, code: W.bat }));
  if (
    !success &&
    s.scenarioId === DEV.scenario &&
    hardDifficulty(s) &&
    t.defiance !== "skull" &&
    !committed.some((c) => c.code === "60502")
  )
    for (const token of t.tokens)
      if (token === "skull")
        after.push(eff("devourer", { source: "monster", code: DEV.scenario }));
  if (
    !success &&
    s.scenarioId === GATHERING.code &&
    hardDifficulty(s) &&
    t.defiance !== "skull" &&
    !committed.some((c) => c.code === "60502")
  )
    for (const token of t.tokens)
      if (token === "skull")
        after.push(
          eff("gathering", { source: "ghoulSearch", code: GATHERING.code }),
        );
  if (t.source === "60132" && t.variant !== "second")
    after.push(eff("oneTwo5"));
  // Elusive: after this enemy is attacked while it is ready.
  const attacked = t.kind === "fight" ? activeEnemy(s, t.target) : undefined;
  const melee = asset(s, t.source);
  if (
    attacked?.code === DE.spheres &&
    !attacked.blanked &&
    melee &&
    hasTrait(melee.code, "Melee")
  )
    after.unshift(eff("discardAsset", { id: melee.id }));
  after.unshift(...retests);
  // Live and Learn: "Play after a skill test you failed ends. Attempt that
  // test again. You get +2 skill value for this test."
  if (!success)
    after.splice(
      after.length,
      0,
      eff("liveLearn", { data: { test: { ...t, committed: [], tokens: [] } } }),
    );
  if (
    attacked &&
    !attacked.blanked &&
    elusive(attacked.code) &&
    !attacked.exhausted
  )
    after.unshift(eff("elusive", { id: attacked.id, actor: "scenario" }));
  // Thompson Submachine Gun: "After you resolve the above ability, spend 1
  // ammo: Fight. This attack deals +1 damage."
  if (t.kind === "fight" && t.variant !== "thompson2") {
    const gun = asset(s, t.source);
    if (gun && WEAPONS[gun.code]?.ability === "thompson")
      after.push(eff("thompson", { id: gun.id }));
  }
  if (t.kind === "fight" && t.variant !== "twin45") {
    const a = asset(s, t.source);
    if (a && WEAPONS[a.code]?.ability === "twin45")
      after.push(eff("twin45", { id: a.id }));
  }
  if (t.tokens.includes("elder_sign") && printedInvestigator(s) === C(7))
    after.push(eff("freeMove", { source: "disengage" }));
  // Clean Sweep (2): "After this test resolves, you may move to a connecting
  // location."
  if (t.source === "60376") after.push(eff("sweep2Move"));
  front(s, ...(retaliation ? [retaliation] : []), ...after);
  ordered(s, "Choose test reaction order", reactions);
  effects.push(...after1);
  // Neither Rain nor Snow: "If this skill test fails, cancel all effects of
  // the failed test."
  if (!success && committed.some((c) => c.code === "60502")) {
    effects.length = 0;
    retaliation = undefined;
    s.queue = s.queue.filter(
      (q) =>
        !(
          q.kind === "attack" &&
          (q.source === "retaliate" || q.source === "alert") &&
          q.id === t.target
        ),
    );
    for (let i = results.length - 1; i >= 0; i--)
      if (/^(Tablet|Elder thing|Cultist) ·/.test(results[i].label))
        results.splice(i, 1);
    log(
      s,
      "Neither Rain nor Snow cancels the effects of the failed test.",
      "good",
    );
  }
  if (effects.length) results.unshift(group(t.title, effects));
  if (success && committed.some((c) => c.code === "02026"))
    results.push(...structuredClone(results));
  ordered(s, "Choose skill test result order", results);
}
function hardDifficulty(s: GameState) {
  return s.difficulty === "hard" || s.difficulty === "expert";
}
/** Chance to pass with current commitments, before optional reactions.
 * Uses only the public bag and test state, never the seed. */
export function successChance(
  s: GameState,
  value: number,
  difficulty: number,
  p = s.player,
): number {
  const t = p.code === s.player.code ? s.test : undefined;
  const passes = (mod: number) =>
    Number(Math.max(0, value + mod) >= difficulty);
  const ignored = t?.defiance;
  const candles = t?.candled ? 0 : candleBonus(p);
  if (t?.autoFail || (t && traitorous(s, t))) return 0;
  if (t?.autoSuccess) return 1;
  if (t?.early || t?.stage === "revealed") {
    if (testAutoFail(s, t)) return 0;
    if (t.tokens.includes("elder_sign") && wendySign(s, p, survivorRules))
      return 1;
    const lit = t.tokens.some((x) => candleSymbol(x, ignored));
    return passes(t.modifier + (lit ? candles : 0));
  }
  if (t && replacesDrawWithSign(s))
    return failsAutomatically(s, "elder_sign", p)
      ? 0
      : wendySign(s, p, survivorRules)
        ? 1
        : passes(testTokenModifier(s, "elder_sign", p, t));
  if (p.flags.willToSurvive || p.flags.surviveTurn) return passes(0);

  // Each scenario has at most one symbol that extends the draw. Keep
  // the same target and Defiance checks as the real token chain.
  const redraw = (token: string) => revealAgain(s, token, t);
  const sentinelLoss =
    (atSentinel(s) || atParis(s)) && t
      ? t.committed.reduce((n, id) => {
          const c = committedCard(s, id);
          return (
            n +
            (c && card(c.code).type_code === "skill" ? commitValue(s, id) : 0)
          );
        }, 0)
      : 0;
  const tabletMod = testTokenModifier(
    s,
    s.king || s.oath
      ? "skull"
      : scenarioFor(s) === CHAPTERS[0] || s.altar
        ? "tablet"
        : s.scenarioId === DEV.scenario
          ? "elder_thing"
          : "cultist",
    p,
    t,
  );
  const result = (token: string, tablets: number) => {
    if (
      s.oath &&
      token === "elder_thing" &&
      token !== ignored &&
      !s.oath.monsters.length
    )
      return 0;
    if (token !== ignored && failsAutomatically(s, token, p)) return 0;
    if (
      atUnseen(s) &&
      token === "tablet" &&
      token !== ignored &&
      hardDifficulty(s) &&
      !s.enemies.some((en) => en.code === U.brood && en.clues)
    )
      return 0;
    if (token === "elder_sign" && wendySign(s, p, survivorRules)) return 1;
    const mod = token === ignored ? 0 : testTokenModifier(s, token, p, t);
    const lit = tablets > 0 || candleSymbol(token, ignored);
    const shared =
      (lit ? candles : 0) -
      (tablets || (atParis(s) && token === "tablet" && token !== ignored)
        ? sentinelLoss
        : 0);
    if (
      (s.scenarioId === CAMPUS.scenario || atSentinel(s)) &&
      token === "elder_thing" &&
      token !== ignored
    )
      return campusPassRate(p, hardDifficulty(s), (m) => passes(m + shared));
    return passes(tablets * tabletMod + mod + shared);
  };
  const sealed = sealedPremonition(s)?.asset.sealed;
  if (t?.extraAmmo && !t.kept)
    return leadChance(
      s.bag,
      t.extraAmmo + 1,
      sealed,
      redraw,
      result,
      (n) => passes(n * tabletMod + (n ? candles - sentinelLoss : 0)),
      CHAIN_LIMIT,
    );
  if (sealed && !redraw(sealed)) return result(sealed, 0);
  const others = s.bag.filter((token) => !redraw(token));
  const tablets = s.bag.length - others.length;
  const walk = (drawn: number): number => {
    // A sealed tablet was already outside the bag, but counts for the
    // chain's penalty and its upper bound just like an ordinary draw.
    const count = drawn + (sealed ? 1 : 0);
    const remaining = s.bag.length - drawn;
    if (!remaining || count >= CHAIN_LIMIT)
      return passes(count * tabletMod + (count ? candles - sentinelLoss : 0));
    let total = 0;
    for (const token of others) total += result(token, count);
    if (tablets > drawn) total += (tablets - drawn) * walk(drawn + 1);
    return total / remaining;
  };
  return walk(0);
}
/** Resolve "when your turn begins" effects (Obsessive) before the first
 * action is chosen and paid for. Returns true when the turn just began. */
function turnStartFirst(s: GameState) {
  if (
    s.player.turnStarted ||
    s.phase !== "investigation" ||
    s.status !== "playing" ||
    s.player.status !== "active" ||
    s.player.turnEnded ||
    s.window ||
    s.test ||
    s.decision ||
    s.queue.length ||
    (!s.player.threats.includes("60204") &&
      !s.player.threats.includes(C(193)) &&
      !(s.player.location === P.draw && !s.flags.parisDraw) &&
      !has(s, "60384") &&
      !wolfAvailable(s) &&
      !canPayWindow(s, s.player, RM.lam, 1))
  )
    return false;
  beginTurn(s);
  drain(s);
  return true;
}
function leoAction(s: GameState) {
  const p = s.player;
  if (
    ownTurn(s) &&
    !p.flags.leo &&
    p.assets.some((a) => originalLeo(a.code) && !allyBlanked(p, a.code))
  ) {
    p.actions++;
    p.flags.leo = true;
    log(s, "Leo De Luca grants 1 additional action.", "good");
  }
}
function beginTurn(s: GameState) {
  if (s.player.turnStarted) return;
  s.player.turnStarted = true;
  for (const p of party(s)) {
    delete p.flags.woundedMove;
    delete p.flags.dreadMoved;
  }
  s.turnInvestigator = s.player.code;
  // Stella Clark's additional action earned before her turn.
  if (s.player.flags.stellaLater) {
    delete s.player.flags.stellaLater;
    s.player.actions++;
  }
  // Obsessive: "Forced - When your turn begins: Discard 1 non-weakness card
  // at random from your hand."
  if (s.player.threats.includes("60204")) front(s, eff("obsessive"));
  if (s.player.threats.includes(C(193)))
    enqueue(s, eff("languor", { code: C(193) }));
  // The Red Clock: "Forced - After your turn begins".
  for (const clock of s.player.assets.filter((a) => a.code === "60384"))
    enqueue(s, eff("redClock", { id: clock.id }));
  if (canPayWindow(s, s.player, RM.lam, 1)) enqueue(s, rmEffect("onTheLam"));
  if (wolfAvailable(s)) enqueue(s, drmEffect("wolf"));
  if (s.player.location === P.draw && !s.flags.parisDraw)
    enqueue(s, paris("marais"));
  leoAction(s);
  // Only the additional action here: a defeat check now would come in the
  // middle of paying for the first action.
  blackFan(s, false);
  const a = has(s, C(72));
  if (a && (a.damage || a.horror)) front(s, eff("aleks", { id: a.id }));
}
function spend(s: GameState, n: number) {
  s.player.resources -= n;
  if (n > 0 && s.player.threats.includes(C(103)))
    front(s, eff("damage", { damage: 1, source: C(103) }));
}
/** The Black Fan: "While you have 15+ resources, you may take an additional
 * action during your turn." The action is given once per turn, as soon as
 * the investigator has 15 resources on their turn. Losing resources lowers
 * health and sanity at once. */
function blackFan(s: GameState, defeat = true) {
  const p = s.player;
  if (p.status !== "active" || !p.assets.some((a) => a.code === "60379"))
    return;
  if (
    fan(p, 15) &&
    s.phase === "investigation" &&
    p.turnStarted &&
    !p.turnEnded &&
    s.turnInvestigator === p.code &&
    !p.flags.fanAction
  ) {
    p.flags.fanAction = true;
    p.actions++;
    log(s, "The Black Fan: an additional action this turn.", "good");
  }
  if (
    defeat &&
    !s.decision &&
    !s.test &&
    !p.flags.cheatingDeath &&
    !s.queue.some(
      (q) =>
        q.actor === p.code &&
        (q.kind === "defeatCheck" ||
          (q.kind === "carcosaRogue" && q.source === "reserve")),
    ) &&
    (p.damage >= health(s) || defeatedByHorror(s, p))
  )
    front(s, eff("defeatCheck"));
}
function useSupply(s: GameState, a: Asset) {
  a.uses--;
  if (a.uses <= 0 && DISCARD_WHEN_EMPTY.has(a.code)) discardAsset(s, a.id);
}
export const commitOwner = (s: GameState, id: string) =>
  party(s).find(
    (p) =>
      p.hand.some((c) => c.id === id) ||
      (s.limbo || []).some((c) => c.id === id && c.owner === p.code),
  );
const committedCard = (s: GameState, id: string) =>
  commitOwner(s, id)?.hand.find((c) => c.id === id) ||
  s.limbo?.find((c) => c.id === id);
export const commitCards = (s: GameState, p: Investigator) => [
  ...p.hand,
  ...(s.limbo || []).filter(
    (c) => c.owner === p.code && s.test?.committed.includes(c.id),
  ),
];
/** Recheck the suspended performer's skill after each teammate response. */
function pendingFailure(s: GameState) {
  const effect = s.queue.find((q) => q.kind === "resumeTest");
  const t = effect?.data?.test as Test | undefined;
  const p = survivors(s).find((x) => x.code === effect?.actor);
  if (!t || !p) return;
  refreshTest({
    ...s,
    player: p,
    companions: party(s).filter((x) => x.code !== p.code),
    test: t,
  });
  return t.success ? undefined : { t, actor: p.code };
}
function refreshTest(s: GameState) {
  const t = s.test!;
  if (t.scrapedBy) {
    t.success = true;
    t.margin = 0;
    return;
  }
  const failed = testAutoFail(s, t);
  t.margin =
    (failed ? 0 : Math.max(0, testValue(s) + t.modifier)) - t.difficulty;
  t.success = !failed && t.margin >= 0;
  // Granny Orne: the test still fails, by 1 less or 1 more.
  if (!t.success && t.marginShift)
    t.margin = Math.min(0, t.margin + t.marginShift);
}
function suspectCodex(s: GameState, en: Enemy) {
  return eff("suspectCodex", {
    target: en.id,
    code: en.code,
    actor: s.player.code,
  });
}
function suspectReaction(en: Enemy) {
  return group(
    `${card(en.code).name} · Codex ${Number(en.code) - Number(C(138))}`,
    [eff("suspectReaction", { target: en.id, code: en.code })],
  );
}
/** The same printed Parley action supplies the cost and the table label. */
export function parleyAction(s: GameState, en: Enemy) {
  if (en.blanked) return;
  if (en.code === "01101")
    return {
      cost: 4,
      label: "Parley · spend 4 resources to discard Mob Enforcer",
    };
  if (MASKS_PARLEY[en.code]) return MASKS_PARLEY[en.code];
  if (en.code === C(141)) {
    const cost = partySize(s);
    return {
      cost,
      label: `Parley · spend ${cost} resource${cost === 1 ? "" : "s"}`,
    };
  }
  if (en.code === C(142)) {
    const difficulty = Math.max(0, 4 - en.damage);
    return { cost: 0, difficulty, label: `Parley · combat ${difficulty}` };
  }
  if (en.code === C(143)) {
    const difficulty = s.locations.find((l) => l.code === en.location)!.clues;
    return { cost: 0, difficulty, label: `Parley · intellect ${difficulty}` };
  }
  if (en.code === C(123)) return { cost: 0, difficulty: 2, label: "Parley 2" };
}
function evadeEnemy(
  s: GameState,
  id: string,
  slippery = false,
  stealth = false,
  margin = 0,
) {
  const en = activeEnemy(s, id);
  if (!en) return;
  if (en.code === S.yog && !en.blanked) return;
  en.engaged = false;
  delete en.engagedWith;
  if (stealth) {
    s.player.flags["stealth_" + en.id] = true;
    front(s, eff("engagement", { actor: "scenario" }));
  } else en.exhausted = true;
  if (!stealth && slippery && !card(en.code).traits?.includes("Elite"))
    en.skipReady = true;
  log(s, `${card(en.code).name} is evaded.`, "good");
  const follow: TimingGroup[] = [];
  if (closeTarget(en) && !immune(en.code))
    for (const p of survivors(s))
      if (
        p.location === en.location &&
        mayParticipate(s, p.code) &&
        canPayWindow(s, p, W.close, 2)
      )
        follow.push(
          group(`Close Call · ${card(p.code).name}`, [
            survivorEffect("close", {
              actor: p.code,
              id: en.id,
              code: W.close,
            }),
          ]),
        );
  if (!en.blanked && en.code === MASK.ruth)
    follow.push(
      group(
        "Ruth Turner · add to the victory display",
        [
          eff("masks", {
            source: "capture",
            id: en.id,
            code: en.code,
            actor: "scenario",
          }),
        ],
        0,
      ),
    );
  if (en.code === C(179) + "b") {
    readyEnemy(s, en);
    s.player.flags[`elokossEvaded_${en.id}`] = true;
    log(
      s,
      `Elokoss readies but cannot attack ${card(s.player.code).name} this round.`,
      "good",
    );
  }
  if (!en.blanked && en.code === C(9)) {
    follow.push(
      group(
        "Black Chamber Operative",
        [
          s.player.clues
            ? eff("dropClue")
            : eff("operativeAttack", { id: en.id }),
        ],
        0,
      ),
    );
  }
  const ops = has(s, C(8)),
    fingers = has(s, C(48)) || has(s, C(54));
  if (en.location === P.canal && !s.player.flags.parisCanal)
    follow.push(
      group("Canal Saint-Martin · move the enemy", [
        paris("canal", { id: en.id }),
      ]),
    );
  for (const a of s.player.assets.filter(
    (a) =>
      a.code === ALTAR.earl && !a.exhausted && !allyBlanked(s.player, a.code),
  ))
    follow.push(
      group("Earl Sawyer · draw 1 card", [
        eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
      ]),
    );
  for (const a of s.player.assets.filter(
    (x) =>
      x.code === CR.pockets &&
      !x.exhausted &&
      roleLegal(s.player, x.code) &&
      !necronomicon(s.player),
  ))
    follow.push(
      group("Pickpocketing (2)", [
        covert("pockets", { actor: s.player.code, id: a.id, amount: margin }),
      ]),
    );
  for (const a of s.player.assets.filter(
    (x) => x.code === RM.pockets && !x.exhausted,
  ))
    follow.push(
      group("Pickpocketing · draw a card", [
        eff("assetReward", { id: a.id, source: "draw", amount: 1 }),
      ]),
    );
  if (ops && !ops.exhausted)
    follow.push(group(card(C(8)).name, [eff("covert", { id: ops.id })]));
  if (fingers && !fingers.exhausted)
    follow.push(
      group("Sticky Fingers", [
        eff("assetReward", { id: fingers.id, amount: 1, source: "gain" }),
      ]),
    );
  ordered(s, "Choose evasion effect order", follow, s.leadInvestigator);
}
/** Paying an additional cost on a reaction must not start the investigator’s turn. */
function spendActions(s: GameState, n: number) {
  s.player.actions -= n;
  if (n > 0) s.player.flags.spent = Number(s.player.flags.spent || 0) + n;
}
function actionCost(
  s: GameState,
  n: number,
  safe: boolean,
  isAction = n > 0,
  provokes = n > 0,
) {
  const first = s.player.actionsTaken === 0;
  beginTurn(s);
  if (s.player.status !== "active") return;
  spendActions(s, n);
  const quick = s.quick?.at(-1);
  if (quick && isAction && quick.actor === s.player.code) quick.used = true;
  if (isAction) s.player.actionsTaken++;
  if (isAction && first && has(s, "60530"))
    s.player.flags.firstActionUnderway = true;
  if (provokes && !safe && !(has(s, C(115)) && first))
    enqueue(
      s,
      eff("orderAttacks", {
        source: "opportunity",
        data: {
          ids: engaged(s)
            .filter((en) => !en.exhausted)
            .map((en) => en.id),
        },
      }),
    );
}
/** A skill committed by another card must still pay its costs and
 * resolve its own commitment effects. */
function afterCommit(s: GameState, c: Instance, owner: Investigator) {
  if (!s.test) return;
  if (c.code === "02026") s.test.difficulty *= 2;
  if (c.code === "60330") {
    const test = s.test;
    const options = survivors(s)
      .filter((p) => p.code !== owner.code)
      .flatMap((p) =>
        p.discard
          .filter((x) => canCommitFromEffect(s, owner, x))
          .map((x) => {
            const def = card(x.code);
            return option(
              x.id,
              `${card(p.code).name} · ${def.name}${def.xp ? ` (${def.xp})` : ""}`,
              [
                eff("copycatCommit", {
                  id: x.id,
                  source: owner.code,
                  target: p.code,
                  data: { test },
                }),
              ],
            );
          }),
      );
    if (options.length) {
      s.test = null;
      choice(
        s,
        "Copycat",
        "Commit a skill from another investigator’s discard pile. It goes under their deck after this test.",
        options,
      );
    } else log(s, "Copycat found no eligible skill.");
    return;
  }
  if (c.code === C(67)) {
    log(
      s,
      `Soul Link: ${card(owner.code).name} takes 1 horror to commit it.`,
      "bad",
    );
    const test = s.test;
    s.test = null;
    front(
      s,
      eff("damage", { actor: owner.code, horror: 1, source: C(67) }),
      eff("resumeTest", { actor: s.player.code, data: { test } }),
    );
  }
  // Out the Door: "After Out the Door is committed to a skill test, the
  // performing investigator gains 2 resources."
  if (c.code === "60370") {
    if (gainResources(s, s.player, 2))
      log(s, `Out the Door: ${card(s.player.code).name} gains 2 resources.`);
  }
  if (c.code === "60373") {
    if (gainResources(s, s.player, 4))
      log(s, `Out the Door: ${card(s.player.code).name} gains 4 resources.`);
  }
  // "Watch this!": "As an additional cost to commit "Watch this!" spend up
  // to 3 resources."
  if (["60371", "03233"].includes(c.code) && s.test && s.player.resources > 0) {
    const test = s.test;
    s.test = null;
    choice(
      s,
      "“Watch this!”",
      "Spend up to 3 resources. If you succeed by 1 or more, gain twice that many.",
      Array.from({ length: Math.min(3, s.player.resources) + 1 }, (_, n) =>
        option(String(n), n ? `Spend ${n}` : "Spend nothing", [
          eff("gain", { amount: -n }),
          eff("resumeTest", {
            data: {
              test: { ...test, wagers: { ...test.wagers, [c.id]: n } },
            },
          }),
        ]),
      ),
    );
  }
  // Daredevil: "After you commit Daredevil to a skill test, discard cards
  // from the top of your deck until you discard a [rogue] skill you can
  // commit to this test. Commit it. Shuffle each weakness that was
  // discarded by this effect back into your deck."
  if (c.code === "60318" && s.test) {
    const weaknesses: Instance[] = [];
    let found: Instance | undefined;
    while (owner.deck.length) {
      const top = owner.deck.shift()!;
      const def = card(top.code);
      if (def.subtype_code) {
        weaknesses.push(top);
        continue;
      }
      if (def.faction_code === "rogue" && canCommitFromEffect(s, owner, top)) {
        (s.limbo ||= []).push({ ...top, owner: owner.code, locked: true });
        s.test.committed.push(top.id);
        found = top;
        log(s, `Daredevil commits ${def.name}.`);
        break;
      }
      owner.discard.push(top);
    }
    if (weaknesses.length) {
      owner.deck.push(...weaknesses);
      shuffle(s, owner.deck);
    }
    if (found) afterCommit(s, found, owner);
  }
  // Defiance: "Before revealing chaos tokens for this test, choose one of
  // the following symbols." Prescient: "After you commit Prescient to a
  // skill test, name 'even,' 'odd,' or 'symbol.'"
  if (
    (c.code === "60418" || c.code === "02190") &&
    s.test &&
    (owner.threats.includes("60403") || s.test.early)
  )
    log(
      s,
      s.test.early
        ? "Defiance: the tokens are already revealed; no symbol can be chosen."
        : "Defiance: Dark Future forbids ignoring symbol tokens.",
    );
  else if (["60418", "02190", "60419"].includes(c.code) && s.test) {
    const test = s.test;
    s.test = null;
    const names =
      c.code !== "60419"
        ? ["skull", "cultist", "tablet", "elder_thing"]
        : ["even", "odd", "symbol"];
    choice(
      s,
      card(c.code).name,
      c.code !== "60419"
        ? "Choose a symbol: ignore its effects during this test, including its modifier."
        : "Name even, odd or symbol.",
      names.map((x) =>
        option(x, x.replaceAll("_", " "), [
          eff("resumeTest", {
            actor: s.player.code,
            data: {
              test:
                c.code !== "60419"
                  ? { ...test, defiance: x }
                  : {
                      ...test,
                      prescient: [
                        ...(test.prescient || []),
                        { owner: owner.code, kind: x },
                      ],
                    },
            },
          }),
        ]),
      ),
    );
  }
  // Torrent of Power: "As an additional cost to commit Torrent of Power to
  // a skill test, spend up to 3 charges from among assets you control."
  const charges = owner.assets
    .filter((a) => usesKind(a.code) === "charges")
    .reduce((n, a) => n + a.uses, 0);
  if (["60469", "03235"].includes(c.code) && s.test && charges > 0) {
    const test = s.test;
    s.test = null;
    choice(
      s,
      "Torrent of Power",
      "Spend up to 3 charges from among your assets. Each one adds a willpower and a wild icon.",
      Array.from({ length: Math.min(3, charges) + 1 }, (_, n) =>
        option(String(n), n ? `Spend ${n}` : "Spend nothing", [
          eff("torrentSpend", { actor: owner.code, amount: n }),
          eff("resumeTest", {
            actor: s.player.code,
            data: {
              test: { ...test, wagers: { ...test.wagers, [c.id]: n } },
            },
          }),
        ]),
      ),
    );
  }
}
// Only retain an action when a real Time Warp could pay for it. The backup
// includes the seed, physical cards, campaign notes and suspended decisions.
function recordWarp(previous: GameState, s: GameState, a: Action) {
  if (previous === s || s.status !== "playing") return s;
  if (
    (a.type === "act" || a.type === "play") &&
    !previous.window &&
    !previous.decision &&
    !previous.test &&
    !previous.queue.length &&
    previous.phase === "investigation" &&
    !previous.rewind &&
    party(previous).some(
      (p) =>
        p.location === previous.player.location &&
        p.status === "active" &&
        canPayWindow(previous, p, "03311", 1),
    )
  ) {
    const actor = previous.player.code;
    const now = party(s).find((p) => p.code === actor);
    if (now && now.actionsTaken > previous.player.actionsTaken && !s.error)
      s.rewind = { actor, before: structuredClone(previous) };
  }
  const w = s.rewind;
  if (
    !w ||
    w.offered ||
    s.test ||
    s.decision ||
    s.window ||
    s.event ||
    s.queue.length
  )
    return s;
  const user = party(s).find((p) => p.code === w.actor);
  const choices: Choice[] = [];
  if (user && s.phase === "investigation" && s.round === w.before.round) {
    for (const caster of survivors(s).filter(
      (p) => p.location === user.location && canPayWindow(s, p, "03311", 1),
    )) {
      const original = party(w.before).find((p) => p.code === caster.code);
      const c = caster.hand.find(
        (q) => q.code === "03311" && original?.hand.some((t) => t.id === q.id),
      );
      if (c && original && canPayWindow(w.before, original, "03311", 1))
        choices.push(
          option(
            caster.code,
            card(caster.code).name + " · undo the last action",
            [eff("restoreWarp", { actor: caster.code, id: c.id })],
          ),
        );
    }
  }
  if (!choices.length) delete s.rewind;
  else {
    w.offered = true;
    choice(
      s,
      "Time Warp",
      "Restore the table to its state before this action and pay for Time Warp?",
      [
        ...choices,
        option("skip", "Keep the result", [
          eff("skipWarp", { actor: "scenario" }),
        ]),
      ],
    );
  }
  return s;
}
export function reduceGame(
  state: GameState,
  action: Action,
  options: { tempo?: Tempo } = {},
): GameState {
  // Presentation pacing only: which recorded events wait for confirmation.
  setTempo(options.tempo || "detailed");
  if (state.introduction && state.introduction !== "complete") {
    if (
      action.type !== "continueIntroduction" ||
      action.page !== state.introduction
    )
      return state;
    const s = structuredClone(state);
    s.introduction = action.page === "campaign" ? "scenario" : "complete";
    return s;
  }
  if (action.type === "continueIntroduction") return state;
  if (action.type === "continue") {
    // An old click must never acknowledge a newer event.
    if (!state.event || action.eventId !== state.event.id) return state;
    const s = structuredClone(state);
    s.event = null;
    s.error = null;
    drain(s);
    return recordWarp(state, s, action);
  }
  if (state.event && action.type !== "clearError") return state;
  const before = visibleSnapshot(state);
  const result = recordWarp(state, reduceCore(state, action), action);
  if (result !== state)
    presentAction(result, before, action, state.eventSerial);
  return result;
}
function reduceCore(state: GameState, action: Action): GameState {
  const s = structuredClone(state);
  s.error = null;
  if (action.type === "clearError") return s;
  if (action.type === "openWindow") {
    if (
      s.window ||
      s.test ||
      s.decision ||
      s.queue.length ||
      s.phase !== "investigation" ||
      s.status !== "playing" ||
      s.player.status !== "active" ||
      s.player.turnEnded
    )
      return state;
    beginTurn(s);
    enqueue(
      s,
      eff("playerWindow", { title: "Between actions", actor: s.player.code }),
    );
    drain(s);
    return s;
  }
  if (action.type === "passWindow") {
    if (!s.window) return state;
    closeWindow(s);
    drain(s);
    return s;
  }
  if (action.type === "fast") {
    const selected = fastOptions(s).find((o) => o.id === action.id);
    if (!selected || !s.window) return state;
    const window = s.window;
    delete s.window;
    focus(s, selected.actor);
    front(s, eff("resumeWindow", { actor: "scenario", data: { window } }));
    const a = selected.action;
    if (a.type === "boost") {
      const held = asset(s, a.id)!;
      if (held.code === F.eye) keenBoost(s, window.test!.skill);
      else
        window.test!.bonus += boostAmount(s, held, window.test!, a.fromAsset);
      payBoost(s, held, a.fromAsset);
    } else if (a.type === "play") {
      const c = playCard(s, a.id)!;
      if (c.code === CS.memory) {
        chooseMemory(s, c, true);
        return s;
      }
      if (offerRoss(s, c, true)) return s;
      if (c.code === CI.painted) {
        choice(
          s,
          card(c.code).name,
          "Play as a copy of a stored event.",
          paintOptions(s, c.id, true),
        );
        return s;
      }
      const chuck = chuckFor(s, c.code);
      if (chuck) offerChuck(s, c, chuck, true);
      else {
        front(s, eff("perform", { title: "play", target: a.id }));
        payCost(s, c.code);
      }
    } else if (a.type === "act" && a.kind === "isabelle") {
      const c = s.player.discard.find((x) => x.id === a.target);
      if (c && window.test) {
        s.player.discard = s.player.discard.filter((x) => x.id !== c.id);
        (s.limbo ||= []).push({
          ...c,
          owner: s.player.code,
          returnToDeck: true,
        });
        window.test.committed.push(c.id);
        s.player.flags.isabelle = true;
        log(
          s,
          `Isabelle Barnes takes 1 horror to commit ${card(c.code).name} from her discard pile.`,
        );
        front(
          s,
          eff("damage", { horror: 1, direct: true, source: C(13) }),
          ...(c.code === C(67)
            ? [eff("damage", { horror: 1, source: C(67) })]
            : []),
        );
      }
    } else if (a.type === "act" && a.kind === "wellConnected") {
      const well = asset(s, a.target);
      if (well && !well.exhausted && window.test) {
        const bonus = Math.floor(s.player.resources / 4);
        well.exhausted = true;
        window.test.bonus += bonus;
        log(s, `Well Connected: +${bonus} skill value for this test.`);
      }
    } else if (a.type === "act" && a.kind === "petrusBoost") {
      const tome = asset(s, a.target);
      if (tome && window.test) {
        spendSecret(s, tome);
        window.test.bonus += 2;
        log(s, "The Necronomicon gives +2 skill value for this test.");
      }
    } else if (a.type === "act" && a.kind === "centerStage") {
      const stage = asset(s, a.target);
      if (stage && window.test) {
        const bonus = Number(s.player.flags.spent || 0);
        stage.exhausted = true;
        window.test.bonus += bonus;
        log(s, `Center Stage: +${bonus} skill value for this test.`);
        useSupply(s, stage);
      }
    } else if (a.type === "act" && a.kind === "scryingMirror") {
      // "Perform the 'reveal chaos token' step of the test now (before
      // committing cards), instead of after committing cards."
      const mirror = asset(s, a.target);
      const t = window.test;
      if (mirror && t) {
        mirror.exhausted = true;
        mirror.uses--;
        t.early = true;
        t.tokens = [];
        // The tokens belong to the performer's test (their elder sign).
        const owner = s.player.code;
        focus(s, window.actor);
        const wendy = startWendy(s, t, survivorRules, true);
        if (!wendy) drawSkillTokens(s, t);
        focus(s, owner);
        if (!wendy)
          log(
            s,
            `Scrying Mirror reveals ${t.tokens.join(", ").replaceAll("_", " ")} before cards are committed.`,
          );
      }
    } else if (a.type === "act" && a.kind === "pendulum") {
      const pendulum = asset(s, a.target);
      if (pendulum && window.test) {
        pendulum.exhausted = true;
        front(s, eff("pendulumName", { target: selected.actor }));
      }
    } else if (a.type === "act" && a.kind === "winifred") {
      if (window.test) {
        window.test.winifred = true;
        front(s, eff("drawOne", { amount: 1 }));
      }
    } else if (a.type === "act" && a.kind === "policeDog") {
      const dog = asset(s, a.target);
      if (dog && window.test) {
        dog.exhausted = true;
        // Police Dog (1): "+2 skill value for this test."
        window.test.bonus += dog.code === "60170" ? 2 : 1;
        log(
          s,
          `Police Dog: ${card(window.actor).name} gets +1 skill value for this test.`,
        );
      }
    } else if (a.type === "act" && a.kind === "athame" && window.test) {
      const aTool = asset(s, a.target);
      if (aTool && !aTool.exhausted) {
        aTool.exhausted = true;
        window.test.bonus += 2;
      }
    } else if (a.type === "act" && a.kind === "sophie" && window.test) {
      window.test.bonus += 2;
      front(s, eff("damage", { damage: 1, direct: true, source: CI.sophie }));
    } else if (
      a.type === "act" &&
      (a.kind === "move" || a.kind === "olivier") &&
      a.target &&
      entryClues(s, a.target)
    ) {
      confirmEntry(s, a.kind, a.target, true);
    } else if (a.type === "act") {
      if (a.kind === "move") useLocationMove(s);
      if (survivorKinds.includes(a.kind))
        survivorPayment(s, a.kind, a.target, cvRules);
      if (RM_FAST.includes(a.kind))
        payOriginalAsset(s, rogueMysticRules, a.kind, a.target);
      front(
        s,
        eff("perform", { title: a.kind, target: a.target, source: a.source }),
      );
    }
    drain(s);
    return s;
  }
  if (s.window) return state;
  if (action.type === "switchInvestigator") {
    if (canSwitch(s, action.code)) {
      focus(s, action.code);
      s.turnInvestigator = action.code;
    } else
      s.error =
        "Finish this investigator’s turn and any pending choice before changing seats.";
    return s;
  }
  if (action.type === "mulligan") {
    if (s.status !== "mulligan") return state;
    if (pendingPlan(s.player)) {
      attachPlan(s.player, action.planned || []);
      shuffle(s, s.player.deck);
      drawOpeningHand(s, s.player);
      if (action.planned) return s;
    } else if (action.planned) return state;
    const ids = [...new Set(action.ids)].filter((id) =>
      s.player.hand.some((c) => c.id === id),
    );
    if (!openingRole(s.player, action)) {
      const old = ids.map((id) => removeHand(s, id, false)!);
      const weak: Instance[] = [];
      while (s.player.hand.length < openingHandSize(s.player)) {
        const c = s.player.deck.shift();
        if (!c) break;
        if (card(c.code).subtype_code) weak.push(c);
        else s.player.hand.push(c);
      }
      s.player.deck = shuffle(s, [...s.player.deck, ...old, ...weak]);
    }
    s.player.mulliganDone = true;
    log(s, `${card(s.player.code).name} is ready.`, "story");
    const next = party(s).find((p) => !p.mulliganDone);
    if (next) focus(s, next.code);
    else {
      s.status = "playing";
      focus(s, s.leadInvestigator);
      log(s, "Opening hands ready. Begin your investigation.", "story");
      front(
        s,
        eff("playerWindow", {
          actor: "scenario",
          title: "Before choosing the first investigator",
        }),
      );
      beginPhaseCards(s);
      drain(s);
    }
    return s;
  }
  if (action.type === "choose") {
    if (!s.decision) return state;
    const c = s.decision.choices.find((c) => c.id === action.id);
    if (!c) return state;
    s.decision = null;
    // Scenario bookkeeping (engagement, fire, ordering) may ask for a choice
    // while an eliminated investigator is still focused. Its consequences must
    // belong to an investigator who is still in play; otherwise they are
    // skipped and the same decision repeats forever.
    if (s.player.status !== "active" && survivors(s).length)
      focus(s, survivors(s)[0].code);
    front(s, ...c.effects);
    drain(s);
    const signature = (d: Decision | null) =>
      d &&
      JSON.stringify([
        d.title,
        d.description,
        d.choices.map((c) => [c.id, c.label]),
      ]);
    // Two identical triggers in a row are legitimate; a true loop also leaves
    // the pending queue exactly as it was.
    if (
      s.decision &&
      signature(s.decision) === signature(state.decision) &&
      JSON.stringify(visibleSnapshot(s)) ===
        JSON.stringify(visibleSnapshot(state)) &&
      // Compare the pending effects themselves. Two separate effects may ask
      // the same question in a row (a card and a committed skill that both
      // offer a move); the remaining ordered groups then differ.
      JSON.stringify(s.queue) === JSON.stringify(state.queue)
    )
      s.error =
        "This choice changed nothing and the same decision returned. Use Undo, or export the save and report the problem.";
    return s;
  }
  if (action.type === "commit") {
    if (!s.test) return state;
    const late = s.test.stage === "revealed";
    if (s.test.committed.includes(action.id)) {
      if (!canUncommit(s, action.id)) return state;
      if (committedCard(s, action.id)?.code === "02026")
        s.test.difficulty = Math.floor(s.test.difficulty / 2);
      s.test.committed = s.test.committed.filter((id) => id !== action.id);
      leaveLimbo(s, [action.id], false);
      return s;
    }
    const allowed = commitmentAllowed(s, action.id);
    if (!allowed) return state;
    if (typeof allowed === "string") {
      s.error = allowed;
      return s;
    }
    const c = committedCard(s, action.id)!;
    const owner = commitOwner(s, action.id)!;
    s.test.committed.push(action.id);
    enterLimbo(s, action.id, owner);
    afterCommit(s, c, owner);
    if (!s.test && !s.decision) drain(s);
    if (late) refreshTest(s);
    return s;
  }
  if (action.type === "boost" || action.type === "reveal") {
    const block = commitmentBlock(s);
    if (block) {
      s.error = block;
      return s;
    }
  }
  if (action.type === "boost") {
    const a = asset(s, action.id);
    const boost = a && skillBoost(s, a, action.fromAsset);
    if (!a || !boost || !s.test) return state;
    s.test.commitClosed = true;
    if (a.code === F.eye) keenBoost(s, s.test.skill);
    else s.test.bonus += boost.bonus;
    const obligations = s.player.threats.includes(C(103));
    if (obligations) {
      const paused = s.test;
      s.test = null;
      // Resume this test before any effects that were waiting for it to finish.
      front(s, eff("resumeTest", { data: { test: paused } }));
    }
    payBoost(s, a, action.fromAsset);
    if (obligations) drain(s);
    return s;
  }
  if (action.type === "reveal") {
    if (s.test?.stage === "commit") {
      const test = s.test;
      const prompts: Effect[] = [];
      for (const p of survivors(s)) {
        const mine = test.committed.filter(
          (id) => commitOwner(s, id)?.code === p.code,
        );
        if (!mine.length) continue;
        for (const investigator of survivors(s).filter(
          (m) =>
            printedInvestigator(s, m) === CI.minh &&
            m.location === p.location &&
            !m.flags["minh_" + p.code] &&
            mayParticipate(s, m.code),
        ))
          prompts.push(
            person("minhBoost", {
              actor: investigator.code,
              target: p.code,
              data: { cards: mine.map((id) => committedCard(s, id)) },
            }),
          );
        const a = p.assets.find((a) => !a.exhausted && a.code === CI.mind);
        if (a && mine.length === 1)
          prompts.push(person("mindDraw", { actor: p.code, id: a.id }));
      }
      test.commitClosed = true;
      s.test = null;
      if (prompts.length)
        front(
          s,
          ...prompts,
          person("reopen", { actor: s.player.code, data: { test } }),
        );
      else
        openWindow(s, {
          timing: "beforeToken",
          title: "Before revealing the chaos token",
          actor: s.player.code,
          test,
        });
    }
    drain(s);
    return s;
  }
  if (action.type === "resolve") {
    if (s.test?.stage === "revealed") {
      const t = s.test;
      if (
        t.success &&
        !t.autoSuccess &&
        t.tokens.length &&
        !t.rexRedrawn &&
        s.player.threats.includes(DW.curse)
      ) {
        t.rexRedrawn = true;
        t.tokens = [];
        t.modifier = 0;
        delete t.margin;
        delete t.success;
        if (t.candled) t.bonus -= candleBonus(s.player);
        delete t.candled;
        delete t.dwSign;
        log(
          s,
          "Rex’s Curse · return the revealed token and draw again.",
          "bad",
        );
        drawSkillTokens(s, t);
        finishReveal(s);
      } else resolve(s);
      drain(s);
    }
    return s;
  }
  if (action.type === "play") {
    // Obsessive: "When your turn begins" comes before the card is paid for.
    if (
      turnStartFirst(s) &&
      (s.decision ||
        s.queue.length ||
        s.event ||
        s.test ||
        s.window ||
        !playCard(s, action.id))
    )
      return s;
    const reason = canPlay(s, action.id);
    if (reason) {
      s.error = reason;
      return s;
    }
    const c = playCard(s, action.id)!;
    if (c.code === V.chance) {
      chooseAllyCost(s, c.id, cvRules);
      return s;
    }
    if (c.code === CS.memory) {
      chooseMemory(s, c);
      return s;
    }
    if (c.code === CI.painted) {
      choice(
        s,
        card(c.code).name,
        "Play as a copy of a stored event.",
        paintOptions(s, c.id),
      );
      return s;
    }
    const d = card(c.code);
    const chuck = chuckFor(s, c.code);
    if (chuck) {
      offerChuck(s, c, chuck, false);
      return s;
    }
    const fast =
      c.code === CI.improv ||
      c.code === DRM.ace ||
      !!d.text?.startsWith("Fast.");
    const free = !fast && bonusEvade(s, c.code);
    if (free) s.player.flags.extraEvade = true;
    const freeEvent = !fast && !free && bonusEvent(s, c.code);
    if (freeEvent) s.player.flags.extraEvent = true;
    const freeFight = !fast && !free && !freeEvent && bonusFight(s, c.code);
    if (freeFight) spendFight(s);
    if (offerRoss(s, c, false)) return s;
    const noOpportunity = payCost(s, c.code);
    // Reserve the selected discard event before any attack of opportunity
    // can change the top event or discard Wendy's Amulet.
    if (
      amuletEvent(s.player)?.id === c.id ||
      playablePlan(s.player).some((x) => x.id === c.id)
    )
      enterLimbo(s, c.id, s.player, true);
    actionCost(
      s,
      (fast || free || freeEvent || freeFight ? 0 : 1) +
        investigationTax(s.player.location, c.code) +
        (fast ? 0 : payFrozen(s.player, "play", c.code)),
      fast ||
        noOpportunity ||
        [
          CG.lupara,
          CG.storm,
          RM.light,
          RM.light2,
          RM.backstab,
          DRM.bind,
          DRM.exit,
          F.slayer,
          F.flare,
          C(11),
          C(24),
          C(37),
          C(41),
          C(50),
          C(51),
          C(55),
          C(79),
          W.distraction,
          "60160",
          "60261",
          "60262",
          "60271",
          "60273",
          "60274",
          "60265",
          "60266",
          "60365",
          "60366",
          "60367",
          "60377",
          "60378",
          "60483",
          "60462",
          "60463",
          "60466",
          "60564",
          "60576",
          "60111",
          "60114",
          "60116",
          "60117",
          "60125",
          "60132",
          "60217",
          "60225",
          DWS.plan,
          GU.hell,
          GU.mano,
          "60312",
          "03194",
          "60314",
          "60316",
          "60323",
          "60324",
          "60329",
        ].includes(c.code),
      !fast,
      // Miguel's additional action is still an action: it provokes.
      !fast && !free,
    );
    enqueue(s, eff("perform", { title: "play", target: action.id }));
    drain(s);
    return s;
  }
  if (action.type === "act") {
    // Turn-start effects resolve first; the player then chooses again.
    if (
      turnStartFirst(s) &&
      (s.decision || s.queue.length || s.event || s.test || s.window)
    )
      return s;
    if (
      ![
        "resource",
        "draw",
        "move",
        "investigate",
        "fight",
        "evade",
        "engage",
        "parley",
        "extinguish",
        "unlock",
        "rest",
        "library",
        "district",
        ...GEAR_ACTIONS,
        ...PEOPLE_FAST,
        "artistDraw",
        "relief",
        "solution",
        "legacyHeal",
        "readyPete",
        "searchIzzie",
        "followTrail",
        "quietGlade",
        "disruptRitual",
        "offerLita",
        "leaveStudy",
        "parleyLita",
        "removeThreat",
        "resign",
        "strayCat",
        "clueDamage",
        "elokossClue",
        "uncover",
        "masksLocation",
        "masksDraw",
        "containFire",
        "sluice",
        "olivier",
        "jumpsuit",
        "wrench",
        "charm",
        "necronomicon",
        "tommy",
        "ironSights",
        "customGrip",
        "psychology",
        "scroll",
        "occultRecords",
        "fame",
        "grapevine",
        "grandmere",
        "initiate",
        "bowl",
        "guinee",
        "loner",
        "relentless",
        "encyclopedia",
        "feedMind",
        "forbiddenTome",
        "esotericAtlas",
        ...TOME_ACTIONS,
        ...trainKinds,
        ...unseenActions,
        ...sentinelActions,
        ...ccActions,
        ...riseActions,
        ...dimActions,
        ...originalActions,
        ...activityActions,
        ...museumActions,
        ...altarActions,
        ...kingActions,
        ...echoActions,
        ...parisActions,
        ...SEEKER_FAST,
        "solutionHeal",
        "translate",
        "fieldAid",
        ...RM_ACTIONS,
        ...DRM_FAST,
        "courage",
        "lonnie",
        "raven",
        "magnify",
        "bast",
        "wellReady",
        "rations",
        "canteen",
        "longbow",
        "sledgehammer",
        "winchester",
      ].includes(action.kind)
    )
      return state;
    const reason = canAct(s, action.kind, action.target, action.source);
    if (reason) {
      s.error = reason;
      return s;
    }
    if (action.kind === "district" && action.target === C(154)) {
      choice(
        s,
        "French Hill",
        "Choose a card to discard before spending an action. Then place 1 charge or secret on an asset you control.",
        [
          ...discardable(s).map((c) =>
            option(c.id, `Discard ${deckCardLabel(c)}`, [
              eff("frenchHillPay", { id: c.id }),
            ]),
          ),
          option("cancel", "Cancel", []),
        ],
      );
      return s;
    }
    if (action.kind === "tommy" && !action.target) {
      // Nothing is spent until a Firearm and its cost are chosen.
      choice(
        s,
        "Tommy Muldoon",
        "Spend 1 resource, or discard a Firearm asset you control from play: play a Firearm asset from your hand, paying its cost. It enters play with 2 additional ammo. This action provokes attacks of opportunity.",
        [
          ...tommyPlays(s).map((play) =>
            option(
              `${play.card.id}:${play.source}`,
              `${card(play.card.code).name} · ${
                play.source === "resource"
                  ? "spend 1 resource"
                  : `discard ${card(asset(s, play.source)!.code).name}`
              }`,
              [eff("tommyBegin", { id: play.card.id, source: play.source })],
              `Then pay ${play.cost} resource${play.cost === 1 ? "" : "s"} · enters play with ${printedUses(play.card.code) + 2} ammo`,
            ),
          ),
          option("cancel", "Cancel", []),
        ],
      );
      return s;
    }
    const fast =
      parisFast.includes(action.kind) ||
      action.kind === "echoAdvance" ||
      action.kind === "museumGuard" ||
      activityFast.includes(action.kind) ||
      altarFast.includes(action.kind) ||
      unseenFast.includes(action.kind) ||
      action.kind === "sentinelGate" ||
      action.kind === "risePush" ||
      action.kind === "dimFlip" ||
      DRM_FAST.includes(action.kind) ||
      GEAR_FAST.includes(action.kind) ||
      PEOPLE_FAST.includes(action.kind) ||
      trainFast.includes(action.kind) ||
      action.kind === "relief" ||
      action.kind === "readyPete" ||
      action.kind === "followTrail" ||
      action.kind === "leaveStudy" ||
      originalFast.includes(action.kind) ||
      SEEKER_FAST.includes(action.kind) ||
      RM_FAST.includes(action.kind) ||
      [
        "clueDamage",
        "elokossClue",
        "containFire",
        "strayCat",
        "olivier",
        "jumpsuit",
        "wrench",
        "charm",
        "customGrip",
        "occultRecords",
        "grandmere",
        "initiate",
        "bowl",
        "loner",
        "relentless",
        "lonnie",
        "raven",
        "magnify",
        "wellReady",
        "rations",
        "canteen",
      ].includes(action.kind) ||
      (action.kind === "move" && quadMoveAvailable(s));
    if (
      (action.kind === "move" || action.kind === "olivier") &&
      action.target &&
      entryClues(s, action.target)
    ) {
      confirmEntry(s, action.kind, action.target, fast);
      return s;
    }
    if (action.kind === "move" && fast) useLocationMove(s);
    // Iron Sights: "This action does not provoke attacks of opportunity."
    const safe =
      fast ||
      action.kind === "banishGeist" ||
      (action.kind === "investigate" &&
        asset(s, action.source)?.code === CS.prophecy) ||
      action.kind === "riseParley" ||
      action.kind === "riseGuide" ||
      action.kind === "kingParley" ||
      [
        "catBurglar",
        "artistDraw",
        "houseParley",
        "expressParley",
        "oathEvade",
        "lanternHit",
        "oathHusk",
        "pallidDocent",
        "fight",
        "evade",
        "parley",
        "parleyLita",
        "resign",
        "parleyJazz",
        "concoction",
        "ironSights",
        "fame",
        "grapevine",
        "sledgehammer",
        "winchester",
      ].includes(action.kind) ||
      (action.kind === "engage" &&
        (s.player.location === C(113) || !!has(s, GU.knife)));
    // Tommy Muldoon's cost is paid before any attack of opportunity: 1
    // resource, or a Firearm asset he controls is discarded from play.
    if (action.kind === "tommy") {
      if (action.source === "resource") spend(s, 1);
      else discardAsset(s, action.source!);
    }
    if (action.kind === "courage") useSupply(s, asset(s, action.target)!);
    if (RM_ACTIONS.includes(action.kind))
      payOriginalAsset(s, rogueMysticRules, action.kind, action.target);
    // Pay the activation costs before any attack of opportunity.
    if (action.kind === "parisRail" || action.kind === "parisRefill")
      spend(s, 1);
    if (survivorKinds.includes(action.kind))
      survivorPayment(s, action.kind, action.target, cvRules);
    if (action.kind === "echoAlly") asset(s, action.target)!.exhausted = true;
    if (action.kind === "echoPeabody") has(s, ECHO.peabody)!.exhausted = true;
    if (action.kind === "altarShop") spend(s, 1);
    if (action.kind === "clearTorment") {
      s.player.clues--;
      location(s).clues++;
    }
    if (action.kind === "altarChurch") removeHand(s, action.target!);
    if (action.kind === "museumExhibit")
      enqueue(
        s,
        eff("payGroup", { amount: partySize(s), source: MUSEUM.halls }),
      );
    if (action.kind === "disruptRitual") s.player.clues--;
    if (action.kind === "district" && action.target === C(149)) spend(s, 5);
    if (action.kind === "masksLocation" && action.target === MASK.north)
      spend(s, 5);
    if (action.kind === "houseDrink" || action.kind === "houseGamble")
      spend(s, 2);
    if (action.kind === "expressParlor") spend(s, 3);
    if (action.kind === "resign" && s.player.location === S.time)
      s.player.clues -= 2;
    if (action.kind === "houseAlly") removeHand(s, action.target!);
    if (action.kind === "uncover" || action.kind === "masksDraw")
      enqueue(s, eff("payGroup", { amount: 2 * partySize(s) }));
    if (action.kind === "parley") {
      const en = activeEnemy(s, action.target);
      if (en?.code === MASK.peter) s.player.clues -= 2;
      const cost = en ? parleyAction(s, en)?.cost : 0;
      if (cost) spend(s, cost);
    }
    if (action.kind === "esotericAtlas")
      spendSecret(s, asset(s, action.target)!);
    if (action.kind === "findJazz") s.player.clues--;
    if (
      action.kind === "firstAid" ||
      action.kind === "solutionHeal" ||
      action.kind === "fieldAid"
    )
      useSupply(s, asset(s, action.target)!);
    if (
      TOME_ACTIONS.includes(action.kind) ||
      ["originalEncyclopedia", "bookOfLore"].includes(action.kind)
    )
      asset(s, action.target)!.exhausted = true;
    const extraTome = daisyAction(s, action.kind, action.target, action.source);
    if (extraTome) s.player.flags.daisyTome = true;
    const extraEvade =
      action.kind === "evade" &&
      printedInvestigator(s) === C(7) &&
      !s.player.flags.extraEvade;
    if (extraEvade) s.player.flags.extraEvade = true;
    const extraFight = fightDiscount(s, action.kind);
    if (extraFight) spendFight(s, extraFight);
    const fear = fast ? 0 : payFrozen(s.player, action.kind);
    actionCost(
      s,
      fear +
        kingTax(s, action.kind, action.target) -
        Number(extraTome) +
        (fast || extraEvade
          ? 0
          : fightIcons(action.kind)
            ? fightIcons(action.kind) - extraFight
            : TOME_ACTIONS.includes(action.kind)
              ? tomeActions(s)
              : action.kind === "museumOffice"
                ? museumOfficeCost(s.player)
                : action.kind === "curtainDraw" || action.kind === "oathJacket"
                  ? 2
                  : action.kind === "curtainHeal" ||
                      action.kind === "dimStranger"
                    ? 3
                    : action.kind === "riseShift" ||
                        action.kind === "discardWhisper" ||
                        action.kind === "searchIzzie" ||
                        action.kind === "library" ||
                        action.kind === "studentUnion" ||
                        (action.kind === "district" && action.target === C(153))
                      ? 2
                      : action.kind === "investigate"
                        ? 1 +
                          investigationTax(action.target || s.player.location)
                        : action.kind === "removeThreat"
                          ? threatActionCost(action.target)
                          : 1),
      safe,
      !fast,
      extraTome || undefined,
    );
    enqueue(
      s,
      eff("perform", {
        title: action.kind,
        target: action.target,
        source: action.source,
      }),
    );
    drain(s);
    return s;
  }
  if (action.type === "endTurn") {
    if (
      s.status !== "playing" ||
      s.player.status !== "active" ||
      s.player.turnEnded ||
      s.phase !== "investigation" ||
      s.test ||
      s.decision
    )
      return state;
    // The Red Clock and Obsessive resolve when the turn begins, before the
    // player may end it; the player then chooses again.
    if (s.quick?.length) {
      finishQuick(s);
      drain(s);
      return s;
    }
    if (
      turnStartFirst(s) &&
      (s.decision || s.queue.length || s.event || s.test || s.window)
    )
      return s;
    beginTurn(s);
    completeTurn(s);
    drain(s);
    return s;
  }
  return s;
}
/** Voluntary and forced endings share the same timing and cleanup. */
function completeTurn(s: GameState) {
  endGearTurn(s, gearRules);
  const reengage = endCovertTurn(s);
  delete s.player.flags.improv;
  delete s.player.flags.museumOffice;
  if (s.player.location === K.gallery)
    front(
      s,
      eff("test", {
        source: K.gallery,
        title: "Gallery",
        skill: "willpower",
        difficulty: 2,
      }),
    );
  s.player.actions = 0;
  s.player.turnEnded = true;
  for (const flag of Object.keys(s.player.flags))
    if (flag.startsWith("sights_")) delete s.player.flags[flag];
  const returns: Effect[] = [];
  if (s.player.location === U.heath)
    returns.push(eff("damage", { source: U.heath, damage: 1 }));
  for (const a of s.player.assets)
    if (
      ["02033", "02035"].includes(a.code) &&
      !allyBlanked(s.player, a.code) &&
      a.horror > 0
    )
      a.horror--;
  if (s.player.hand.some((c) => c.code === RM.memory)) {
    log(s, "Dark Memory is revealed at the end of the turn.", "bad");
    returns.push(eff("damage", { horror: 2, source: RM.memory }));
  }
  for (const c of s.player.threats.filter(
    (code) => code === Z.frozen || code === P.frozen,
  ))
    returns.push(sharedTest(c, "willpower", 3));
  for (const c of s.player.threats.filter((code) => code === DE.country))
    returns.push(sharedTest(c, "willpower", 3));
  if (s.player.threats.includes(DW.injury))
    returns.push(eff("damage", { damage: 1, direct: true, source: DW.injury }));
  if (s.player.threats.includes(DW.chrono))
    returns.push(eff("damage", { horror: 1, direct: true, source: DW.chrono }));
  if (s.player.threats.includes(C(137)))
    returns.push(eff("markDamage", { code: C(137) }));
  const site = s.player.location;
  if (
    site === CAMPUS.admin ||
    (site === CAMPUS.humanities && s.player.horror > 0)
  )
    returns.push(
      eff("activity", {
        source: "discard",
        code: site,
        amount: site === CAMPUS.admin ? 1 : s.player.horror,
      }),
    );
  if (site === C(185)) returns.push(eff("damage", { horror: 1, source: site }));
  if (site === S.door) returns.push(spaceEffect("door", { code: site }));
  if (atCurtain(s) && s.act === 3)
    returns.push(curtainEffect("flames", { code: site }));
  if (site === O.lobbyGain)
    returns.push(
      eff("damage", { horror: 1, source: site }),
      eff("gain", { amount: 2 }),
    );
  if (s.catacombs) returns.push(...pallidEndTurn(s));
  if (site === C(186)) returns.push(eff("cacheOffer", { code: site }));
  if (site === C(187))
    returns.push(
      eff("discardChoice", { title: "Toxic Waste Pit", code: site }),
    );
  // Reckless: "Forced - If Reckless is in your hand at the end of your
  // turn: Reveal it and lose 2 resources."
  if (s.player.hand.some((c) => c.code === "60304"))
    returns.push(eff("reckless"));
  if (s.player.threats.includes("60403")) returns.push(eff("darkFuture"));
  delete s.player.flags.willToSurvive;
  delete s.player.flags.onTheBeat;
  delete s.player.flags.surviveTurn;
  delete s.player.flags.galvanize;
  if (s.player.flags.prestidigitation) returns.push(eff("returnItem"));
  if (s.player.flags.shove) returns.push(eff("returnShove"));
  for (const c of s.player.discard) {
    const flag = `returnEvent_${c.id}`;
    if (!s.player.flags[flag]) continue;
    delete s.player.flags[flag];
    returns.push(eff("recover", { id: c.id, code: c.code }));
  }
  enqueue(
    s,
    ...returns,
    ...(reengage ? [eff("engagement", { actor: "scenario" })] : []),
    eff("nextTurn", { actor: "scenario" }),
  );
}
export function gameSummary(s: GameState) {
  return {
    scenario: scenarioFor(s).name,
    scenarioId: scenarioFor(s).code,
    ...(s.underAct && { leads: s.underAct, resolved: eliteProgress(s) }),
    status: s.status,
    introduction: s.introduction || "complete",
    round: s.round,
    phase: s.phase,
    actions: s.player.actions,
    activeInvestigator: s.player.code,
    party: party(s).map((p) => ({
      code: p.code,
      name: card(p.code).name,
      location: p.location,
      actions: p.actions,
      resources: p.resources,
      clues: p.clues,
      health: health(s, p) - p.damage,
      sanity: sanity(s, p) - p.horror,
      status: p.status,
      turnEnded: p.turnEnded,
    })),
    act: s.act,
    agenda: s.agenda,
    doom: totalDoom(s),
    player: {
      location: card(s.player.location).name,
      resources: s.player.resources,
      clues: s.player.clues,
      code: s.player.code,
      name: card(s.player.code).name,
      health: health(s) - s.player.damage,
      sanity: sanity(s) - s.player.horror,
      hand: s.player.hand.map((c) => ({
        id: c.id,
        name: card(c.code).name,
        playable: !canPlay(s, c.id),
      })),
      assets: s.player.assets.map((a) => ({ ...a, name: card(a.code).name })),
    },
    locations: s.locations
      .filter((l) => l.active)
      .map((l) =>
        l.revealed
          ? { ...l, name: card(l.code).name }
          : {
              code: l.code,
              name: card(l.code).name,
              active: true,
              revealed: false,
              fire: l.fire,
            },
      ),
    enemies: s.enemies.map((e) => ({ ...e, name: card(e.code).name })),
    test: s.test,
    window: s.window
      ? {
          ...s.window,
          options: fastOptions(s).map(({ id, label, actor }) => ({
            id,
            label,
            actor,
          })),
        }
      : null,
    decision: s.decision
      ? {
          title: s.decision.title,
          choices: s.decision.choices.map((c) => ({
            id: c.id,
            label: c.label,
          })),
        }
      : null,
    campaign: s.campaign,
    error: s.error,
    event: s.event,
    eventHistoryCount: s.eventHistory.length,
    paused:
      (!!s.introduction && s.introduction !== "complete") ||
      !!s.event ||
      !!s.test ||
      !!s.decision ||
      !!s.window,
    coordinateSystem:
      "DOM layout; map percentages measured from top-left, x right, y down",
  };
}
