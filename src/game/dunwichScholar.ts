import type { Scenario } from "./scenario";
import type {
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Location,
  Skill,
  Test,
} from "./types";
import { ACTIVITY } from "./activityBoard";
import { MUSEUM_SCENARIO } from "./museumBoard";
import { BLOOD_ON_THE_ALTAR } from "./altarBoard";

export const chapters: Scenario[] = [
  ACTIVITY,
  MUSEUM_SCENARIO,
  BLOOD_ON_THE_ALTAR,
];

/** Shared entry points supplied by the engine for the three chapters.
 * The registry loads before card data, so chapter declarations use only
 * literal identifiers, never runtime card or engine functions. */
export interface ScholarRuntime {
  random(s: GameState): number;
  drawTokens(s: GameState, n: number): string[];
  revealLocation(s: GameState, at: string): void;
  placeDoom(s: GameState, target: Enemy | GameState, n?: number): boolean;
  engageEnemy(s: GameState, en: Enemy, actor: string): void;
  front(s: GameState, ...effects: Effect[]): void;
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  log(
    s: GameState,
    message: string,
    tone?: "neutral" | "bad" | "story" | "good",
  ): void;
  shuffle<T>(s: GameState, cards: T[]): T[];
  instance(s: GameState, code: string): Instance;
  spawn(
    s: GameState,
    code: string,
    at?: string,
    id?: string,
    drawn?: boolean,
  ): void;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target?: string,
    source?: string,
  ): Test;
  groupClues(s: GameState, at?: string): number;
  finish(s: GameState, result: string): void;
  discardTop(s: GameState, p: Investigator, n: number): Instance[];
  discardAsset(s: GameState, id: string): void;
  effectiveShroud(l: Location): number;
  enemyFight(s: GameState, en: Enemy): number;
}
export interface ScholarControl {
  kind: string;
  label: string;
  target?: string;
  fast?: boolean;
}
export function awardStory(s: GameState, owner: string, code: string) {
  const cards = (s.campaign.storyCards ??= {});
  const deck = (cards[owner] ??= []);
  if (!Object.values(cards).some((list) => list.includes(code)))
    deck.push(code);
}
