import { card, code as C } from "./data";
import type { Asset, Skill, Test } from "./types";

// Declarative card knowledge shared by the engine and the interface. Unique
// card effects still live in the engine; these tables describe the common
// archetypes so that a new weapon, tool, boost or ally is data, not code.

export type UsesKind =
  | "clues"
  | "resources"
  | "ammo"
  | "charges"
  | "supplies"
  | "secrets"
  | "renown"
  | "rumors"
  | "offerings"
  | "keys"
  | "arrows";

export interface WeaponScript {
  skill: Skill;
  /** Printed skill bonus for the attack. */
  bonus: number;
  /** Counter on the weapon; ammo is an attack cost, charges are card-specific. */
  uses?: UsesKind;
  /** When the printed +1 damage applies. */
  damage?: "always" | "attackedThisTurn" | "targetExhausted";
  /** Card-specific follow-up handled by the engine. */
  ability?:
    | "machete"
    | "sledgehammer"
    | "winchester12"
    | "bottle"
    | "cleaver"
    | "cosmicFlame"
    | "twin45"
    | "becky"
    | "cane"
    | "pocketknife"
    | "mauser"
    | "switchblade"
    | "azure"
    | "derringer"
    | "thompson"
    | "ra"
    | "azathoth"
    | "dagger"
    | "longbow";
  /** No Fight action of its own: it only fires through its reaction. */
  reactionOnly?: boolean;
  /** Exhausted to fight. */
  exhausts?: boolean;
  /** One use is spent when the attack is made. */
  spendOnUse?: boolean;
  /** "Ignore the retaliate keyword for this attack." */
  ignoreRetaliate?: boolean;
}
export const WEAPONS: Record<string, WeaponScript> = {
  "03037": { skill: "combat", bonus: 2 },
  "02114": { skill: "combat", bonus: 1 },
  "03020": { skill: "combat", bonus: 0, uses: "ammo", damage: "always" },
  "03147": { skill: "combat", bonus: 0 },
  "03190": {
    skill: "combat",
    bonus: 2,
    uses: "ammo",
    damage: "always",
    ignoreRetaliate: true,
  },
  "02226": { skill: "combat", bonus: 3, uses: "ammo" },
  "02301": { skill: "combat", bonus: 5, uses: "ammo" },
  "02010": { skill: "combat", bonus: 2, uses: "ammo", damage: "always" },
  "02014": { skill: "combat", bonus: 0, exhausts: true, damage: "always" },
  "02032": { skill: "combat", bonus: 0 },
  "02016": { skill: "combat", bonus: 1 },
  "02036": { skill: "combat", bonus: 1 },
  "01074": { skill: "combat", bonus: 2, damage: "always" },
  "01006": { skill: "combat", bonus: 1, uses: "ammo", damage: "always" },
  "01016": { skill: "combat", bonus: 1, uses: "ammo", damage: "always" },
  "01020": { skill: "combat", bonus: 1 },
  "01029": { skill: "combat", bonus: 3, uses: "ammo" },
  "01086": { skill: "combat", bonus: 1 },
  [C(2)]: { skill: "combat", bonus: 2, damage: "attackedThisTurn" },
  [C(19)]: { skill: "combat", bonus: 1, uses: "ammo", damage: "always" },
  [C(20)]: { skill: "combat", bonus: 1, ability: "machete" },
  [C(28)]: { skill: "combat", bonus: 0, ability: "sledgehammer" },
  [C(29)]: {
    skill: "combat",
    bonus: 3,
    uses: "ammo",
    ability: "winchester12",
  },
  [C(45)]: {
    skill: "agility",
    bonus: 0,
    uses: "ammo",
    damage: "targetExhausted",
  },
  [C(77)]: { skill: "combat", bonus: 1, ability: "cleaver" },
  [C(86)]: { skill: "combat", bonus: 1, ability: "bottle" },
  [C(14)]: {
    skill: "combat",
    bonus: 1,
    uses: "ammo",
    damage: "always",
    ability: "twin45",
  },
  [C(59)]: {
    skill: "willpower",
    bonus: 0,
    uses: "charges",
    ability: "cosmicFlame",
  },
  // Tommy Muldoon's deck. Becky: +2 combat, +1 damage. M1911 is the core
  // card's reprint. Service Revolver returns fire: +1 combat, +1 damage.
  "60152": {
    skill: "combat",
    bonus: 2,
    uses: "ammo",
    damage: "always",
    ability: "becky",
  },
  "60155": { skill: "combat", bonus: 1, uses: "ammo", damage: "always" },
  "60158": {
    skill: "combat",
    bonus: 1,
    uses: "ammo",
    damage: "always",
    reactionOnly: true,
  },
  // André Patel's Polished Cane adds agility to combat.
  "60363": { skill: "combat", bonus: 0, ability: "cane" },
};
/** Weapons with a Fight action the investigator can take on their turn. */
export const isWeapon = (code: string) =>
  code in WEAPONS && !WEAPONS[code].reactionOnly;
export const hasTrait = (code: string, trait: string) =>
  !!card(code)
    ?.traits?.split(". ")
    .some((t) => t.replace(".", "") === trait);
export const isFirearm = (code: string) =>
  card(code)?.type_code === "asset" && hasTrait(code, "Firearm");

export interface ToolScript {
  skill: Skill | "choice";
  bonus: number;
  uses?: UsesKind;
  /** One use is spent when the action is taken. */
  spendOnUse?: boolean;
  exhausts?: boolean;
  /** Investigate a revealed connecting location instead of your own. */
  remote?: boolean;
  /** Engine follow-up on success. */
  ability?:
    | "fingerprint"
    | "localMap"
    | "thievesKit"
    | "flashlight"
    | "secondSight"
    | "chronicle"
    | "lockpicks"
    | "compass"
    | "clairvoyance"
    | "keyring"
    | "set";
  cost: string;
  effect: string;
  counter?: string;
}
export const TOOLS: Record<string, ToolScript> = {
  "03036": {
    skill: "intellect",
    bonus: 0,
    cost: "1 action",
    effect: "Reduce shroud by 1 for this investigation.",
  },
  "03027": {
    skill: "intellect",
    bonus: 0,
    uses: "secrets",
    spendOnUse: true,
    remote: true,
    cost: "1 action · 1 secret",
    effect: "Investigate any revealed location.",
  },
  "03192": {
    skill: "intellect",
    bonus: 0,
    uses: "charges",
    spendOnUse: true,
    cost: "1 action · 1 charge",
    effect: "Discover 1 additional clue for each 2 points of success.",
  },
  "03193": {
    skill: "intellect",
    bonus: 0,
    uses: "charges",
    spendOnUse: true,
    cost: "1 action · 1 charge",
    effect:
      "No attacks of opportunity. On success, you may evade an engaged enemy.",
  },
  "02028": {
    skill: "willpower",
    bonus: 0,
    uses: "charges",
    spendOnUse: true,
    cost: "1 action · 1 charge",
    effect: "Discover 1 additional clue. A symbol ends your turn.",
  },
  "01689": {
    skill: "willpower",
    bonus: 2,
    uses: "charges",
    spendOnUse: true,
    cost: "1 action · 1 charge",
    effect:
      "Investigate at +2 willpower for 1 additional clue. A bad symbol ends your turn.",
  },
  "02233": {
    skill: "willpower",
    bonus: 2,
    uses: "charges",
    spendOnUse: true,
    cost: "1 action · 1 charge",
    effect:
      "Investigate at +2 willpower for 2 additional clues. A curse symbol ends your turn.",
  },
  "02014": {
    skill: "intellect",
    bonus: 0,
    exhausts: true,
    cost: "1 action · exhaust Duke",
    effect: "May move first. Base intellect 4.",
  },
  "01087": {
    skill: "intellect",
    bonus: 0,
    uses: "supplies",
    spendOnUse: true,
    cost: "1 action · 1 supply",
    effect: "Reduce shroud by 2 for this investigation.",
    counter: "supplies",
  },
  [C(31)]: {
    skill: "intellect",
    bonus: 1,
    uses: "supplies",
    spendOnUse: true,
    exhausts: true,
    ability: "fingerprint",
    cost: "1 action · 1 supply · exhaust this card",
    effect: "+1 intellect. On success, discover 1 additional clue.",
    counter: "supplies",
  },
  [C(33)]: {
    skill: "intellect",
    bonus: 1,
    uses: "secrets",
    spendOnUse: true,
    remote: true,
    ability: "localMap",
    cost: "1 action · 1 secret",
    effect:
      "+1 intellect at a revealed connecting location. On success, you may exhaust this card to move there.",
    counter: "secrets",
  },
  [C(49)]: {
    skill: "choice",
    bonus: 0,
    uses: "supplies",
    spendOnUse: true,
    ability: "thievesKit",
    cost: "1 action · 1 supply",
    effect: "Choose intellect or agility. On success, gain 1 resource.",
    counter: "supplies",
  },
  [C(88)]: {
    skill: "intellect",
    bonus: 1,
    ability: "flashlight",
    cost: "1 action",
    effect:
      "+1 intellect. On success, you may discard this card to lower this location’s shroud by 1 this round.",
  },
  [C(62)]: {
    skill: "willpower",
    bonus: 0,
    uses: "charges",
    ability: "secondSight",
    cost: "1 action",
    effect:
      "Investigate with willpower. On success, you may spend 1 charge to discover 1 additional clue.",
    counter: "charges",
  },
};
// Carolyn Fern's deck: Dreamer's Chronicle.
TOOLS["60255"] = {
  skill: "intellect",
  bonus: 0,
  uses: "secrets",
  spendOnUse: true,
  ability: "chronicle",
  cost: "1 action · 1 secret",
  effect:
    "The first card you commit gains a wild icon. On success, you may take 1 horror to discover 1 additional clue.",
  counter: "secrets",
};
// André Patel's deck: Lockpicks adds agility to intellect.
// Marie Lambeau's deck reprints the core Cosmic Flame and Second Sight.
WEAPONS["60459"] = WEAPONS[C(59)];
WEAPONS[C(71)] = { ...WEAPONS[C(59)], bonus: 2 };
TOOLS["60460"] = TOOLS[C(62)];
// Tommy Muldoon's upgrade cards: M1911 (2) and Thompson Submachine Gun (5).
WEAPONS["60171"] = {
  skill: "combat",
  bonus: 2,
  uses: "ammo",
  damage: "always",
  ignoreRetaliate: true,
};
WEAPONS["60182"] = {
  skill: "combat",
  bonus: 3,
  uses: "ammo",
  damage: "always",
  ability: "thompson",
};
// Stella Clark's deck.
WEAPONS["60505"] = {
  skill: "combat",
  bonus: 2,
  uses: "ammo",
  damage: "always",
  ability: "derringer",
};
WEAPONS["60522"] = { ...WEAPONS["60505"] };
WEAPONS["60529"] = {
  skill: "combat",
  bonus: 2,
  uses: "supplies",
  spendOnUse: true,
};
WEAPONS[C(85)] = { ...WEAPONS[C(77)], bonus: 2 };
TOOLS["60507"] = {
  skill: "intellect",
  bonus: 0,
  uses: "keys",
  ability: "keyring",
  cost: "1 action",
  effect: "Your location gets -2 shroud. On success remove 1 key.",
  counter: "keys",
};
// Jacqueline's three spell families share a level progression. The final
// printing doubles both the reward and the risk on a favorable token.
export const FINE_SPELLS: Record<
  string,
  {
    kind: "fight" | "investigate" | "evade";
    bonus: number;
    amount: number;
  }
> = {};
for (const [attack, clue, evade, bonus, amount] of [
  ["60407", "60408", "60409", 0, 1],
  ["60425", "60426", "60427", 2, 1],
  ["60430", "60431", "60432", 3, 2],
] as const) {
  FINE_SPELLS[attack] = { kind: "fight", bonus, amount };
  FINE_SPELLS[clue] = { kind: "investigate", bonus, amount };
  FINE_SPELLS[evade] = { kind: "evade", bonus, amount };
  WEAPONS[attack] = {
    skill: "willpower",
    bonus,
    uses: "charges",
    damage: "always",
    ability: "azure",
    spendOnUse: true,
  };
  TOOLS[clue] = {
    skill: "willpower",
    bonus,
    uses: "charges",
    spendOnUse: true,
    ability: "clairvoyance",
    cost: "1 action · 1 charge",
    effect: `Investigate with willpower${bonus ? ` +${bonus}` : ""}. On success discover ${amount} additional clue${amount === 1 ? "" : "s"}. An elder sign, +1 or 0 costs ${amount} horror.`,
    counter: "charges",
  };
}
export const isWillpowerEvade = (code: string) =>
  ["60461", "60482"].includes(code) || FINE_SPELLS[code]?.kind === "evade";
// Winifred Habbamock's deck. Lockpicks is André Patel's card again.
WEAPONS["60306"] = {
  skill: "combat",
  bonus: 1,
  uses: "ammo",
  damage: "always",
  ability: "mauser",
  exhausts: true,
};
WEAPONS["60307"] = { skill: "combat", bonus: 0, ability: "switchblade" };
WEAPONS["03035"] = { skill: "combat", bonus: 2, exhausts: true };
WEAPONS["03110"] = { skill: "combat", bonus: 0, damage: "always" };
WEAPONS["03234"] = { skill: "combat", bonus: 2, uses: "ammo" };
WEAPONS["03309"] = {
  skill: "combat",
  bonus: 1,
  uses: "ammo",
  damage: "always",
};
WEAPONS["01044"] = WEAPONS["60307"];
WEAPONS["01047"] = {
  skill: "combat",
  bonus: 2,
  uses: "ammo",
  ability: "switchblade",
};
WEAPONS["01060"] = {
  skill: "willpower",
  bonus: 0,
  uses: "charges",
  spendOnUse: true,
  damage: "always",
};
WEAPONS["02112"] = {
  skill: "willpower",
  bonus: 1,
  uses: "charges",
  spendOnUse: true,
};
WEAPONS["02152"] = { ...WEAPONS["60307"], bonus: 2 };
WEAPONS["02154"] = { ...WEAPONS["01060"], bonus: 2 };
WEAPONS["02306"] = {
  skill: "willpower",
  bonus: 3,
  uses: "charges",
  spendOnUse: true,
};
WEAPONS["02304"] = { skill: "combat", bonus: 2, uses: "ammo" };
WEAPONS["02254"] = { skill: "willpower", bonus: 0 };
WEAPONS["02263"] = {
  skill: "combat",
  bonus: 0,
  uses: "supplies",
  spendOnUse: true,
};
TOOLS["01045"] = {
  skill: "intellect",
  bonus: 0,
  exhausts: true,
  cost: "Exhaust",
  effect: "Gain 3 resources instead of discovering clues.",
};
// Both upgraded guns exhaust and spend one ammo. Their success effects
// differ at margins of 2 and 4.
WEAPONS["60321"] = { ...WEAPONS["60306"], bonus: 2 };
WEAPONS["60331"] = {
  skill: "combat",
  bonus: 4,
  uses: "ammo",
  damage: "always",
  exhausts: true,
};
// Miguel de la Cruz's deck.
WEAPONS["60559"] = { skill: "combat", bonus: 1, ability: "pocketknife" };
TOOLS["60558"] = {
  skill: "intellect",
  bonus: 0,
  ability: "compass",
  cost: "1 action",
  effect:
    "Your location gets -1 shroud. If you fail, you may exhaust Old Compass to attempt the test again.",
};
TOOLS[C(83)] = {
  ...TOOLS["60558"],
  effect:
    "Your location gets -1 shroud. After a failure, exhaust this card to try again at -2 shroud instead.",
};
TOOLS["60361"] = TOOLS["60305"] = {
  skill: "intellect",
  bonus: 0,
  exhausts: true,
  ability: "lockpicks",
  cost: "1 action · exhaust this card",
  effect:
    "Add your agility to your intellect. If you do not succeed by at least 2, discard Lockpicks.",
};
export const isTool = (code: string) => code in TOOLS;

export interface BoostScript {
  skills: Skill[];
  /** +2 instead of +1 when the test matches. */
  doubled: (test: Test, sourceCode?: string) => boolean;
}
const spellTest = (_test: Test, sourceCode?: string) =>
  /Spell|Ritual/.test((sourceCode && card(sourceCode)?.traits) || "");
export const BOOSTS: Record<string, BoostScript> = {
  "03107": { skills: ["combat", "agility"], doubled: () => false },
  "03109": { skills: ["intellect", "combat"], doubled: () => false },
  "03111": { skills: ["willpower", "agility"], doubled: () => false },
  "03113": {
    skills: ["willpower", "intellect", "combat", "agility"],
    doubled: () => false,
  },
  "03115": { skills: ["willpower", "intellect"], doubled: () => false },
  "02193": { skills: ["combat", "agility"], doubled: () => false },
  "02185": { skills: ["combat", "intellect"], doubled: () => false },
  "01077": { skills: ["willpower", "agility"], doubled: () => false },
  "01017": { skills: ["willpower", "combat"], doubled: () => false },
  "01034": { skills: ["intellect", "agility"], doubled: () => false },
  [C(17)]: {
    skills: ["combat", "agility"],
    doubled: (t) => ["fight", "evade"].includes(t.kind),
  },
  [C(35)]: {
    skills: ["intellect", "willpower"],
    doubled: (t) => ["investigate", "parley"].includes(t.kind),
  },
  [C(47)]: {
    skills: ["intellect", "agility"],
    doubled: (t) => ["evade", "parley"].includes(t.kind),
  },
  [C(76)]: {
    skills: ["willpower", "agility"],
    doubled: (t) => ["treachery", "extinguish", "parley"].includes(t.kind),
  },
  [C(63)]: { skills: ["willpower", "combat"], doubled: spellTest },
  // Nathaniel Cho's Physical Training.
  "60108": { skills: ["willpower", "combat"], doubled: () => false },
  "60131": { skills: ["willpower", "combat"], doubled: () => false },
  "60428": { skills: ["willpower", "intellect"], doubled: () => false },
  "01049": { skills: ["combat", "agility"], doubled: () => false },
  "01062": { skills: ["willpower", "intellect"], doubled: () => false },
  // Tommy Muldoon's Endurance (3): +2 while attacking or evading.
  "60178": {
    skills: ["combat", "agility"],
    doubled: (t) => ["fight", "evade"].includes(t.kind),
  },
  // Stella Clark's Scrapper.
  "60511": { skills: ["combat", "agility"], doubled: () => false },
};
export function boostAmount(a: Asset, t: Test, sourceCode?: string): number {
  const boost = BOOSTS[a.code];
  if (!boost || !boost.skills.includes(t.skill)) return 0;
  return boost.doubled(t, sourceCode) ? 2 : 1;
}

/** Constant skill bonuses while the asset is in play. */
export const STATIC_BONUSES: Record<
  string,
  Partial<Record<Skill, number>> & { onlyWhile?: string }
> = {
  [C(30)]: { intellect: 1 },
  "02106": { willpower: 1 },
  "02027": { combat: 1 },
  "02033": { agility: 1 },
  "02035": { agility: 1, willpower: 1 },
  "02232": { intellect: 1 },
  "01018": { combat: 1 },
  "01027": { willpower: 1 },
  "01028": { combat: 1 },
  "01030": { intellect: 1, onlyWhile: "investigate" },
  "01033": { intellect: 1 },
  "02061": { intellect: 1 },
  "02140": { intellect: 1 },
  "02217": { willpower: 1 },
  "02218": { agility: 1 },
  "01040": { intellect: 1, onlyWhile: "investigate" },
  [C(34)]: { intellect: 1, onlyWhile: "investigate" },
  [C(115)]: { intellect: 1, willpower: 1 },
  [C(18)]: { combat: 1 },
  [C(46)]: { agility: 1 },
  [C(60)]: { willpower: 1 },
  // Marie Lambeau's Bloodstone.
  "60457": { willpower: 1 },
  // Daniel Jameson.
  "02080": { combat: 1 },
  "60555": { agility: 1 },
  // Lonnie Ritter.
  "60309": { combat: 1 },
  // Crystal Pendulum.
  "60411": { willpower: 1 },
  // Granny Orne.
  "60508": { willpower: 1 },
  "60527": { willpower: 1, intellect: 1 },
  // Detective Sherman.
  "60177": { combat: 1 },
  // Jim Culver (4).
  "60479": { willpower: 1 },
  // Boxing Gloves and Grete Wagner.
  "60105": { combat: 1, onlyWhile: "fight" },
  "60107": { combat: 1 },
  "60127": { combat: 2, onlyWhile: "fight" },
  "60128": { combat: 1, intellect: 1 },
};

/** Skill cards whose successful test lets the performing investigator draw. */
export const SKILL_DRAW_ON_SUCCESS = new Set([
  C(90),
  C(91),
  C(92),
  C(93),
  "01089",
  "01090",
  "01091",
  "01092",
]);
/** The level 2 skills reward their owner, including when assisting. */
export const SKILL_DRAW_BY_MARGIN = new Set([
  "60126",
  "60228",
  "60325",
  "60424",
]);
/** Threats investigators can remove through the action on the card. */
export const REMOVABLE_THREATS = new Set([
  "03041",
  "01098",
  "01099",
  "01100",
  "02015",
  "02038",
  "02039",
  "01182",
  C(137),
  C(98),
  C(125),
  C(193),
  C(103),
  C(104),
  C(102),
  "60154",
  "60454",
  "60104",
  "60204",
  "60404",
  "60503",
  "60504",
]);
export const threatActionCost = (code?: string) =>
  code === C(98) || code === "01182" ? 1 : 2;
/** Supply assets discarded when their last supply is spent. */
export const DISCARD_WHEN_EMPTY = new Set([
  "03230",
  "01019",
  "01058",
  "01071",
  "60421",
  C(73),
  C(74),
  "60357",
  "60358",
  "60359",
  // Lockpicks (1) and The Grapevine (2).
  "60372",
  "03031",
  "60374",
  // Extra Rations and Hunter's Instinct (2).
  "60570",
  "60574",
  "60456",
  "60561",
  "60507",
]);
export const HAND_SIZE_BONUS: Record<string, number> = {
  [C(32)]: 2,
  // Harvey Walters's Vault of Knowledge, Arcane Enlightenment and
  // Laboratory Assistant.
  "60202": 2,
  "60205": 1,
  "60212": 2,
  "02020": 2,
};
export const usesKind = (code: string): UsesKind | undefined =>
  code === "02219"
    ? "clues"
    : WEAPONS[code]?.uses ||
      TOOLS[code]?.uses ||
      ((/Uses \(\d+ (ammo|charges|supplies|secrets|renown|rumors|offerings|keys|resources)\)/.exec(
        card(code)?.text || "",
      )?.[1] ||
        (/Uses \(\d+ arrows?\)/.test(card(code)?.text || "")
          ? "arrows"
          : undefined)) as UsesKind | undefined);
export const printedUses = (code: string) =>
  Number(/Uses \((\d+)/.exec(card(code)?.text || "")?.[1] || 0);
/** Events offered automatically at their reaction window, never by hand. */
export const REACTION_EVENTS = new Set([
  "03156",
  "03157",
  "03314",
  "03150",
  "03022",
  "03106",
  "03263",
  "03304",
  "02113",
  "02225",
  "02261",
  "02153",
  "02307",
  "02025",
  "01079",
  "01080",
  "01083",
  "01084",
  "01692",
  "01022",
  "01023",
  "01010",
  "01056",
  "01065",
  "01068",
  // Daring Maneuver.
  "60313",
  "03030",
  "03267",
  "03270",
  "03310",
  "03311",
  "60322",
  // Hypnotic Gaze and Dark Prophecy.
  "60414",
  "60417",
  "60420",
  "60423",
  // Stella Clark: A Test of Will, Dumb Luck, Grit Your Teeth, Live and
  // Learn, "Look what I found!", Oops!
  "60513",
  "60514",
  "60515",
  "60516",
  "60517",
  "60518",
  "60523",
  "60524",
  "60525",
  "60528",
  C(82),
  // Counterpunch, Dodge and Glory.
  "60112",
  "60113",
  "60115",
  // Evidence! (1), Counterpunch (2), Lesson Learned (2).
  "60120",
  "60122",
  "60124",
  C(22),
  C(26),
  C(36),
  C(78),
  C(65),
  "60161",
  "60165",
  "60368",
  // Right Under Their Noses (3).
  "60382",
  // Blood Ward, Retribution and Ultimate Sacrifice.
  "60472",
  "60473",
  "60480",
]);
/** Events that stay in play attached to a Firearm asset the player controls. */
export const FIREARM_UPGRADES = new Set(["60162", "60163", "60172"]);
/** Skill cards that add 1 damage to a successful attack (Vicious Blow). */
export const DAMAGE_SKILLS = new Set([
  C(25),
  "01025",
  "60169",
  "60119",
  "60176",
  "02299",
]);
/** Fast cards that may be played in any window, even outside your turn. */
// Fast events with no "during your turn" restriction: Premonition, and
// Miguel de la Cruz's Decoy Trap, Glassing and Lie in Wait.
export const ANY_WINDOW_EVENTS = new Set([
  "03108",
  "03307",
  C(64),
  "60562",
  "60563",
  "60566",
  "02228",
]);
// "Get over here!" (2), Dynamite Blast (3), Taunt (3).
for (const code of ["60123", "60129", "60130"]) ANY_WINDOW_EVENTS.add(code);
/** Field Dressing is offered when its window opens. */
REACTION_EVENTS.add("60571");
ANY_WINDOW_EVENTS.add("03038");

// Carolyn Fern's upgrade cards.
// Magnifying Glass (1): "You get +1 [intellect] while investigating."
STATIC_BONUSES["60270"] = { intellect: 1, onlyWhile: "investigate" };
STATIC_BONUSES["01055"] = { agility: 1 };
STATIC_BONUSES["01059"] = { willpower: 1 };
// Sharp Rhetoric: +1 intellect or willpower, +2 on an investigation or parley.
BOOSTS["60277"] = BOOSTS[C(35)];
// Scroll of the Pharaohs (Words of Ra): "Take 1 horror and spend 1 or 2
// secrets: Fight ([intellect]). You get +3 [intellect] for this attack."
WEAPONS["60280"] = {
  skill: "intellect",
  bonus: 3,
  uses: "secrets",
  ability: "ra",
};
// Scroll of the Pharaohs (Words of Set): "Take 1 horror and spend 1 or 2
// secrets: Investigate ([intellect]). You get +3 [intellect]."
TOOLS["60281"] = {
  skill: "intellect",
  bonus: 3,
  uses: "secrets",
  ability: "set",
  cost: "1 action · 1 horror · 1 or 2 secrets",
  effect:
    "+3 intellect. On success, discover 1 additional clue for each secret spent.",
  counter: "secrets",
};

// André Patel's upgrade cards.
// Lockpicks (1): "Uses (3 supplies). If you do not succeed by at least 2,
// remove 1 supply from Lockpicks."
TOOLS["60372"] = {
  ...TOOLS["60361"],
  uses: "supplies",
  cost: "1 action · exhaust this card",
  effect:
    "Add your agility to your intellect. If you do not succeed by at least 2, remove 1 supply.",
  counter: "supplies",
};
TOOLS["03031"] = TOOLS["60372"];
// Silver Tongue: +1 intellect or agility, +2 on an evasion or parley.
BOOSTS["60380"] = BOOSTS[C(47)];

// Marie Lambeau's upgrade cards.
// Dread Curse of Azathoth: "Place 1 doom on Dread Curse of Azathoth: Fight
// ([willpower]). You get +2 [willpower] and deal +1 damage for this attack."
WEAPONS["60474"] = {
  skill: "willpower",
  bonus: 2,
  damage: "always",
  ability: "azathoth",
};
// Ritual Dagger: "Fight ([combat]). Add your [willpower] to your [combat]."
WEAPONS["60475"] = { skill: "combat", bonus: 0, ability: "dagger" };
// Spiritual Intuition: +1 willpower or combat, +2 on a Spell or Ritual.
BOOSTS["60476"] = BOOSTS[C(63)];
// Second Sight (5): "You get +2 [willpower] for this investigation."
TOOLS["60481"] = {
  ...TOOLS[C(62)],
  bonus: 2,
  effect:
    "Investigate with willpower +2. On success, you may spend 1 charge to discover 1 additional clue here or 1 clue at a connecting location.",
};

// Miguel de la Cruz's upgrade cards.
// Winchester Model 52: "Spend 1 ammo: Fight ([combat]). You get +3 [combat]
// and deal +1 damage for this attack."
WEAPONS["60575"] = {
  skill: "combat",
  bonus: 3,
  uses: "ammo",
  damage: "always",
};
// Longbow: "Spend 1 arrow: Fight ([agility]). You get +2 [agility] and deal
// +2 damage for this attack. This attack ignores the aloof keyword."
WEAPONS["60580"] = {
  skill: "agility",
  bonus: 2,
  uses: "arrows",
  spendOnUse: true,
  ability: "longbow",
};
