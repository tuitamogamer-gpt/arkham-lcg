import test from "node:test";
import assert from "node:assert/strict";
import { createGame, reduceGame as step } from "./helpers";
import {
  canAct,
  canPlay,
  commitValue,
  fastOptions,
  health,
  party,
  reduceGame as raw,
  sanity,
  stats,
} from "../src/game/engine";
import { card, code as C, STARTER_DECKS } from "../src/game/data";
import { printedUses } from "../src/game/cards";
import { validSave } from "../src/game/storage";
import type {
  Asset,
  Effect,
  Enemy,
  GameState,
  Instance,
} from "../src/game/types";

// Marie Lambeau's investigator deck, card by card, against small chaos bags.
const MARIE = "60451";
const CHARM = "60452",
  GUINEE = "60453",
  HEMOPHOBIA = "60454",
  INITIATE = "60455",
  BOWL = "60456",
  BLOODSTONE = "60457",
  DOLL = "60458",
  FLAME = "60459",
  SIGHT = "60460",
  MELD = "60461",
  CONSUME = "60462",
  FAVOR = "60463",
  INFUSE = "60464",
  MIRROR = "60465",
  SPIRITUAL = "60466",
  CURSE = "60467",
  GUIDANCE = "60468",
  TORRENT = "60469";
const CANTOR = C(121), // fight 2, health 2, evade 2, damage 1, horror 1
  HELLHOUND = C(122), // fight 2, health 3, evade 4
  SERVANT = C(114), // Elite
  DORMS = C(117);

function ready(codes = [MARIE], bag = ["0"]) {
  let s = createGame("easy", 60451, codes);
  while (s.status === "mulligan") s = step(s, { type: "mulligan", ids: [] });
  for (const p of party(s)) {
    p.hand = [];
    p.assets = [];
    p.resources = 10;
    p.deck = Array.from({ length: 8 }, (_, i) => ({
      id: `draw-${p.code}-${i}`,
      code: C(89),
    }));
    p.discard = [];
  }
  s.locations.find((l) => l.code === s.player.location)!.clues = 6;
  s.bag = bag;
  return s;
}
let serial = 0;
const id = () => `fixture-${++serial}`;
function give(s: GameState, ...codes: string[]): Instance[] {
  const cards = codes.map((code) => ({ id: id(), code }));
  s.player.hand.push(...cards);
  return cards;
}
function equip(s: GameState, code: string, extra: Partial<Asset> = {}): Asset {
  const a: Asset = {
    id: id(),
    code,
    exhausted: false,
    uses: printedUses(code),
    damage: 0,
    horror: 0,
    ...extra,
  };
  s.player.assets.push(a);
  return a;
}
function enemy(s: GameState, code: string, extra: Partial<Enemy> = {}): Enemy {
  const e: Enemy = {
    id: id(),
    code,
    location: s.player.location,
    damage: 0,
    exhausted: false,
    engaged: true,
    engagedWith: s.player.code,
    ...extra,
  };
  s.enemies.push(e);
  return e;
}
function resolve(s: GameState, ...effects: Effect[]) {
  s.decision = {
    title: "Fixture",
    description: "",
    choices: [{ id: "go", label: "Resolve", effects }],
  };
  return step(s, { type: "choose", id: "go" });
}
const choose = (s: GameState, choice: string) =>
  step(s, { type: "choose", id: choice });
/** Accept every pending reaction and take the first option of each choice. */
const settle = (s: GameState) => {
  for (let n = 0; s.decision && n < 20; n++)
    s = choose(s, s.decision.choices[0].id);
  return s;
};
const finishTest = (s: GameState, ...commits: string[]) => {
  for (const c of commits) s = step(s, { type: "commit", id: c });
  s = step(s, { type: "reveal" });
  return step(s, { type: "resolve" });
};
const inPlay = (s: GameState, code: string) =>
  s.player.assets.find((a) => a.code === code);
const foe = (s: GameState, e: Enemy) => s.enemies.find((x) => x.id === e.id);
const open = (s: GameState, code: string) => {
  const l = s.locations.find((x) => x.code === code)!;
  l.active = true;
  l.revealed = true;
  return l;
};
const hurt = (s: GameState, damage: number) =>
  resolve(s, { kind: "damage", damage } as Effect);

test("Marie Lambeau is a Mystic with 8 health, 7 sanity and her released 33-card deck", () => {
  const marie = card(MARIE);
  assert.deepEqual(
    [
      marie.skill_willpower,
      marie.skill_intellect,
      marie.skill_combat,
      marie.skill_agility,
    ],
    [4, 4, 1, 3],
  );
  const s = ready();
  assert.equal(health(s), 8);
  assert.equal(sanity(s), 7);
  const deck = STARTER_DECKS[MARIE];
  assert.equal(deck.length, 33);
  for (const one of [CHARM, GUINEE, HEMOPHOBIA])
    assert.equal(deck.filter((c) => c === one).length, 1);
  for (let n = 60455; n <= 60469; n++)
    assert.equal(deck.filter((c) => c === String(n)).length, 2, String(n));
  const fresh = createGame("standard", 3, [MARIE]);
  assert.equal(fresh.player.deck.length, 28);
});

test("after damage is placed on Marie she draws 2 cards and discards 1 of them, once per phase", () => {
  // "[reaction] After damage is placed on Marie Lambeau: Draw 2 cards and
  // discard 1 of them. (Limit once per phase.)"
  let s = ready();
  s.player.deck = [
    { id: "a", code: C(89) },
    { id: "b", code: C(86) },
    { id: "c", code: C(89) },
  ];
  s = hurt(s, 1);
  assert.equal(s.player.damage, 1);
  // The reaction is offered, then she chooses which drawn card to discard.
  // The reaction is optional.
  assert.equal(s.decision?.title, "Marie Lambeau");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["draw", "skip"],
  );
  s = choose(s, "draw");
  assert.equal(s.decision?.title, "Marie Lambeau");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["a", "b"],
  );
  s = choose(s, "a");
  assert.deepEqual(
    s.player.hand.map((c) => c.id),
    ["b"],
  );
  assert.ok(s.player.discard.some((c) => c.id === "a"));
  assert.ok(validSave(structuredClone(s)));
  // A second damage in the same phase: no reaction.
  s = hurt(s, 1);
  assert.equal(s.decision, null);
  assert.equal(s.player.hand.length, 1);
  // Declining keeps the limit for a later damage in the same phase.
  let d = ready();
  d = hurt(d, 1);
  d = choose(d, "skip");
  assert.equal(d.player.hand.length, 0);
  d = hurt(d, 1);
  assert.equal(d.decision?.title, "Marie Lambeau");
  // Horror alone places no damage.
  let t = ready();
  t = resolve(t, { kind: "damage", horror: 1 } as Effect);
  assert.equal(t.decision, null);
  assert.equal(t.player.hand.length, 0);
});

test("Marie's elder sign is +0 and heals 1 damage when she succeeds", () => {
  let s = ready([MARIE], ["elder_sign"]);
  s.player.damage = 2;
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.test!.modifier, 0);
  s = step(s, { type: "resolve" });
  s = settle(s);
  assert.equal(s.player.damage, 1);
});

test("Grand-Mère's Charm takes 1 direct damage to replenish a charge at Marie's location", () => {
  // "[fast] Take 1 direct damage and exhaust Grand-Mère's Charm: Replenish 1
  // charge on an asset at your location."
  let s = ready();
  const charm = equip(s, CHARM);
  const meld = equip(s, MELD);
  assert.match(canAct(s, "grandmere", charm.id) || "", /missing a charge/i);
  meld.uses = 2;
  const full = equip(s, FLAME);
  assert.equal(full.uses, 3);
  s = step(s, { type: "act", kind: "grandmere", target: charm.id });
  s = settle(s);
  assert.equal(s.player.damage, 1, "direct damage on Marie, not the Charm");
  assert.equal(inPlay(s, CHARM)!.damage, 0);
  assert.equal(inPlay(s, CHARM)!.exhausted, true);
  assert.equal(inPlay(s, MELD)!.uses, 3, "the only asset missing a charge");
  assert.equal(inPlay(s, FLAME)!.uses, 3);
  assert.equal(s.player.actions, 3, "a Fast ability costs no action");
});

test("Called to Guinée stops damage healing and leaves for 3 discarded cards", () => {
  // "You cannot heal damage." / "[action] Choose and discard 3 cards from
  // your hand: Discard Called to Guinée."
  let s = ready([MARIE], ["0"]);
  s.player.threats = [GUINEE];
  s.player.damage = 2;
  s.player.horror = 2;
  s = resolve(s, { kind: "heal", damage: 1, horror: 1 } as Effect);
  assert.equal(s.player.damage, 2, "damage cannot be healed");
  assert.equal(s.player.horror, 1, "horror still can");
  give(s, C(89), C(89));
  assert.match(canAct(s, "guinee") || "", /3 cards/);
  give(s, C(86));
  s = step(s, { type: "act", kind: "guinee" });
  s = settle(s);
  assert.equal(s.player.hand.length, 0);
  assert.deepEqual(s.player.threats, []);
  assert.ok(s.player.discard.some((c) => c.code === GUINEE));
  assert.equal(s.player.actions, 2);
  // Bandages are not offered for damage that cannot be healed.
  let b = ready();
  b.player.threats = [GUINEE];
  const bandages = equip(b, C(73));
  b = hurt(b, 1);
  assert.notEqual(b.decision?.title, "Bandages");
  b = settle(b);
  assert.equal(b.player.damage, 1);
  assert.equal(inPlay(b, C(73))!.uses, bandages.uses);
});

test("Hemophobia costs 1 horror the first time each round an investigator at Marie's location takes damage", () => {
  let s = ready([MARIE, C(1)]);
  s.player.threats = [HEMOPHOBIA];
  const roland = party(s).find((p) => p.code === C(1))!;
  roland.location = s.player.location;
  s = resolve(s, { kind: "damage", actor: C(1), damage: 1 } as Effect);
  s = settle(s);
  assert.equal(party(s).find((p) => p.code === MARIE)!.horror, 1);
  s = resolve(s, { kind: "damage", actor: MARIE, damage: 1 } as Effect);
  s = settle(s);
  assert.equal(
    party(s).find((p) => p.code === MARIE)!.horror,
    1,
    "only the first time each round",
  );
  // Two actions discard it.
  assert.equal(canAct(s, "removeThreat", HEMOPHOBIA), null);
  s = step(s, { type: "act", kind: "removeThreat", target: HEMOPHOBIA });
  assert.deepEqual(s.player.threats, []);
});

test("Arcane Initiate enters play with 1 doom and searches the top 3 cards for a Spell", () => {
  let s = ready();
  const [initiate] = give(s, INITIATE);
  s = step(s, { type: "play", id: initiate.id });
  assert.equal(inPlay(s, INITIATE)!.doom, 1);
  s.player.deck = [
    { id: "x", code: C(89) },
    { id: "spell", code: MELD },
    { id: "y", code: C(89) },
    { id: "deep", code: FLAME },
  ];
  s = step(s, {
    type: "act",
    kind: "initiate",
    target: inPlay(s, INITIATE)!.id,
  });
  assert.equal(s.decision?.title, "Arcane Initiate");
  assert.deepEqual(
    s.decision!.choices.map((c) => c.id),
    ["spell"],
    "only the top 3 cards",
  );
  s = choose(s, "spell");
  assert.ok(s.player.hand.some((c) => c.id === "spell"));
  assert.equal(inPlay(s, INITIATE)!.exhausted, true);
});

test("Offering Bowl turns 1 damage into 2 resources and is discarded without offerings", () => {
  let s = ready();
  const bowl = equip(s, BOWL, { uses: 1 });
  s = step(s, { type: "act", kind: "bowl", target: bowl.id });
  s = settle(s);
  assert.equal(s.player.damage, 1);
  assert.equal(s.player.resources, 12);
  assert.equal(inPlay(s, BOWL), undefined);
  assert.ok(s.player.discard.some((c) => c.id === bowl.id));
});

test("Bloodstone gives +1 willpower", () => {
  const s = ready();
  assert.equal(stats(s, "willpower"), 4);
  equip(s, BLOODSTONE);
  assert.equal(stats(s, "willpower"), 5);
});

test("Sacrificial Doll frees its hand slot at 3 or fewer remaining health", () => {
  let s = ready();
  equip(s, DOLL);
  equip(s, C(86));
  const [third] = give(s, C(20));
  s = step(s, { type: "play", id: third.id });
  assert.equal(s.decision?.title, "Make room for Machete", "two hands used");
  let t = ready();
  t.player.damage = 5;
  equip(t, DOLL);
  equip(t, C(86));
  const [machete] = give(t, C(20));
  t = step(t, { type: "play", id: machete.id });
  assert.equal(t.decision, null);
  assert.ok(inPlay(t, C(20)) && inPlay(t, DOLL) && inPlay(t, C(86)));
});

test("Sacrificial Doll cancels a revealed token for 1 damage and reveals until a symbol token", () => {
  let s = ready([MARIE], ["-8"]);
  const doll = equip(s, DOLL);
  s = step(s, { type: "act", kind: "investigate" });
  s = step(s, { type: "reveal" });
  assert.equal(s.decision?.title, "Sacrificial Doll");
  assert.match(s.decision!.description, /would fail/);
  // Numbers are revealed and ignored; the elder sign resolves.
  s.bag.push("-1", "elder_sign");
  s.bag.splice(s.bag.indexOf("-1"), 1);
  s = choose(s, "use");
  // The cost may be assigned to the Doll itself; Marie takes it.
  assert.equal(s.decision?.title, "Assign 1 damage");
  s = choose(s, "self");
  s = settle(s);
  assert.deepEqual(s.test!.tokens, ["elder_sign"]);
  assert.equal(s.test!.modifier, 0);
  assert.equal(s.test!.success, true);
  assert.equal(s.player.damage, 1);
  assert.equal(inPlay(s, DOLL)!.exhausted, true);
  assert.equal(inPlay(s, DOLL)!.id, doll.id);
  // An auto-fail cannot be canceled.
  let t = ready([MARIE], ["auto_fail"]);
  equip(t, DOLL);
  t = step(t, { type: "act", kind: "investigate" });
  t = step(t, { type: "reveal" });
  assert.equal(t.decision, null);
  assert.equal(t.test!.success, false);
});

test("Cosmic Flame and Second Sight from Marie's deck use willpower", () => {
  let s = ready();
  const flame = equip(s, FLAME);
  const cantor = enemy(s, CANTOR);
  s = step(s, {
    type: "act",
    kind: "fight",
    target: cantor.id,
    source: flame.id,
  });
  assert.equal(s.test!.skill, "willpower");
  let t = ready();
  const sight = equip(t, SIGHT);
  t = step(t, { type: "act", kind: "investigate", source: sight.id });
  assert.equal(t.test!.skill, "willpower");
});

test("Shadowmeld evades with willpower and may spend a charge to move", () => {
  let s = ready();
  const meld = equip(s, MELD);
  const hound = enemy(s, HELLHOUND);
  open(s, DORMS);
  assert.equal(canAct(s, "evade", hound.id, meld.id), null);
  assert.match(
    canAct(s, "evade", hound.id, equip(s, BOWL).id) || "",
    /Shadowmeld/,
  );
  s = step(s, {
    type: "act",
    kind: "evade",
    target: hound.id,
    source: meld.id,
  });
  assert.equal(s.test!.skill, "willpower");
  s = finishTest(s);
  assert.equal(s.decision?.title, "Shadowmeld");
  const destination = s.decision!.choices[0].id;
  s = choose(s, destination);
  assert.equal(s.player.location, destination);
  assert.equal(inPlay(s, MELD)!.uses, 3);
  assert.equal(foe(s, hound)!.engaged, false);
});

test("a tablet during Shadowmeld removes a charge, or costs an action and the card", () => {
  let s = ready([MARIE], ["tablet"]);
  const meld = equip(s, MELD);
  const hound = enemy(s, HELLHOUND);
  s = step(s, {
    type: "act",
    kind: "evade",
    target: hound.id,
    source: meld.id,
  });
  s = finishTest(s);
  s = settle(s);
  assert.equal(inPlay(s, MELD)!.uses, 3);
  let t = ready([MARIE], ["tablet"]);
  const empty = equip(t, MELD, { uses: 0 });
  const hound2 = enemy(t, HELLHOUND);
  t = step(t, {
    type: "act",
    kind: "evade",
    target: hound2.id,
    source: empty.id,
  });
  assert.equal(t.player.actions, 2);
  t = finishTest(t);
  t = settle(t);
  assert.equal(inPlay(t, MELD), undefined);
  assert.equal(t.player.actions, 1, "lose 1 action");
});

test("Consume Life attacks with willpower for +1 damage and heals 1 damage when it defeats the enemy", () => {
  let s = ready();
  s.player.damage = 2;
  const cantor = enemy(s, CANTOR);
  const [life] = give(s, CONSUME);
  s = step(s, { type: "play", id: life.id });
  assert.equal(s.test!.skill, "willpower");
  s = finishTest(s);
  s = settle(s);
  assert.equal(foe(s, cantor), undefined, "2 damage defeats the Cantor");
  assert.equal(s.player.damage, 1);
});

test("Favor of Baalshandor costs 1 damage and plays a Spell at 3 less without an attack of opportunity", () => {
  let s = ready();
  s.player.resources = 0;
  const [favor, meld] = give(s, FAVOR, MELD);
  enemy(s, HELLHOUND);
  assert.equal(canPlay(s, favor.id), null);
  s = step(s, { type: "play", id: favor.id });
  s = settle(s);
  assert.ok(inPlay(s, MELD));
  assert.equal(
    s.player.hand.some((c) => c.id === meld.id),
    false,
  );
  assert.equal(s.player.damage, 1, "only the additional cost, no attack");
  assert.equal(s.player.resources, 0);
  const t = ready();
  const [lone] = give(t, FAVOR);
  assert.match(canPlay(t, lone.id) || "", /Spell or Ritual/);
});

test("Infuse Life heals 3 damage among investigators and Ally assets at Marie's location", () => {
  let s = ready();
  s.player.damage = 2;
  const ally = equip(s, INITIATE, { damage: 1, doom: 1 });
  const [infuse] = give(s, INFUSE);
  s = step(s, { type: "play", id: infuse.id });
  for (let n = 0; s.decision && n < 5; n++)
    s = choose(s, s.decision.choices[0].id);
  assert.equal(s.player.damage, 0);
  assert.equal(inPlay(s, INITIATE)!.damage, 0);
  assert.equal(inPlay(s, INITIATE)!.id, ally.id);
});

test("Mirror Form puts a Spell into play for free until the round ends", () => {
  let s = ready();
  s.player.resources = 0;
  const [mirror, meld] = give(s, MIRROR, MELD);
  // Mirror Form costs 1 resource.
  s.player.resources = 1;
  s = step(s, { type: "play", id: mirror.id });
  s = choose(s, meld.id);
  assert.ok(inPlay(s, MELD));
  assert.equal(s.player.resources, 0);
  assert.equal(s.player.actions, 3, "Fast");
  s = resolve(s, { kind: "roundEnd", actor: "scenario" } as Effect);
  assert.equal(
    party(s)
      .find((p) => p.code === MARIE)!
      .assets.some((a) => a.id === meld.id),
    false,
  );
  assert.ok(
    party(s)
      .find((p) => p.code === MARIE)!
      .deck.some((c) => c.id === meld.id),
  );
  // The round end follows the card Mirror Form put into play, not its id: a
  // copy discarded and played again normally stays.
  let t = ready();
  t.player.resources = 5;
  const [mirror2, meld2] = give(t, MIRROR, MELD);
  t = step(t, { type: "play", id: mirror2.id });
  t = choose(t, meld2.id);
  t.player.assets = t.player.assets.filter((a) => a.id !== meld2.id);
  t.player.hand.push({ id: meld2.id, code: MELD });
  t = step(t, { type: "play", id: meld2.id });
  assert.ok(inPlay(t, MELD));
  t = resolve(t, { kind: "roundEnd", actor: "scenario" } as Effect);
  assert.ok(
    party(t)
      .find((p) => p.code === MARIE)!
      .assets.some((a) => a.id === meld2.id),
  );
});

test("Spiritual Charm brings a non-Elite enemy from a connecting location and pays its damage plus horror", () => {
  let s = ready();
  open(s, DORMS);
  const cantor = enemy(s, CANTOR, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  enemy(s, SERVANT, {
    location: DORMS,
    engaged: false,
    engagedWith: undefined,
  });
  const [charm] = give(s, SPIRITUAL);
  s = step(s, { type: "play", id: charm.id });
  // The Elite enemy is not a choice, so the Cantor is taken at once.
  s = settle(s);
  assert.equal(foe(s, cantor)!.location, s.player.location);
  assert.equal(foe(s, cantor)!.engagedWith, MARIE);
  const value =
    (card(CANTOR).enemy_damage || 0) + (card(CANTOR).enemy_horror || 0);
  assert.equal(s.player.resources, 10 + value);
});

test("Blood Curse adds four wild icons and costs 1 direct damage on a success", () => {
  let s = ready();
  const [curse] = give(s, CURSE);
  s = step(s, { type: "act", kind: "investigate" });
  assert.equal(commitValue(s, curse.id), 4);
  s = finishTest(s, curse.id);
  s = settle(s);
  assert.equal(s.player.damage, 1);
});

test("Cosmic Guidance heals 1 damage from the performing investigator on a success", () => {
  let s = ready();
  s.player.damage = 1;
  const [guidance] = give(s, GUIDANCE);
  s = step(s, { type: "act", kind: "investigate" });
  // Commit to an intellect test: Cosmic Guidance has only a willpower icon.
  assert.equal(commitValue(s, guidance.id), 0);
  let t = ready();
  t.player.damage = 1;
  const [g2] = give(t, GUIDANCE);
  t = resolve(t, {
    kind: "test",
    skill: "willpower",
    difficulty: 2,
    title: "Fixture test",
  } as Effect);
  t = finishTest(t, g2.id);
  t = settle(t);
  assert.equal(t.player.damage, 0);
});

test("Torrent of Power spends up to 3 charges, each adding a willpower and a wild icon", () => {
  let s = ready();
  const meld = equip(s, MELD);
  const [torrent] = give(s, TORRENT);
  s = resolve(s, {
    kind: "test",
    skill: "willpower",
    difficulty: 4,
    title: "Fixture test",
  } as Effect);
  s = step(s, { type: "commit", id: torrent.id });
  assert.equal(s.decision?.title, "Torrent of Power");
  assert.equal(s.decision!.choices.length, 4, "nothing, 1, 2 or 3");
  s = choose(s, "2");
  assert.equal(inPlay(s, MELD)!.uses, 2);
  assert.equal(inPlay(s, MELD)!.id, meld.id);
  assert.equal(
    commitValue(s, torrent.id),
    5,
    "1 wild + 2 × (willpower + wild)",
  );
  const again = step(s, { type: "commit", id: torrent.id });
  assert.ok(
    again.test!.committed.includes(torrent.id),
    "it cannot be taken back",
  );
  // On an intellect test only the wild icons count.
  let t = ready();
  equip(t, MELD);
  const [t2] = give(t, TORRENT);
  t = step(t, { type: "act", kind: "investigate" });
  t = step(t, { type: "commit", id: t2.id });
  t = choose(t, "3");
  assert.equal(commitValue(t, t2.id), 4);
  assert.ok(validSave(structuredClone(t)));
});

test("a player window offers Marie's Charm, Initiate and Bowl as Fast abilities", () => {
  let s = ready();
  equip(s, CHARM);
  equip(s, MELD, { uses: 1 });
  equip(s, INITIATE);
  equip(s, BOWL);
  s = raw(s, { type: "openWindow" });
  const labels = fastOptions(s).map((o) => o.label);
  for (const name of ["Grand-Mère", "Arcane Initiate", "Offering Bowl"])
    assert.ok(
      labels.some((l) => l.startsWith(name)),
      `${name} in ${labels}`,
    );
  const bowl = fastOptions(s).find((o) => o.label.startsWith("Offering Bowl"))!;
  s = raw(s, { type: "fast", id: bowl.id });
  for (let n = 0; (s.event || s.decision) && n < 20; n++)
    s = s.event
      ? raw(s, { type: "continue", eventId: s.event.id })
      : raw(s, { type: "choose", id: s.decision!.choices[0].id });
  assert.equal(s.player.resources, 12);
  assert.equal(inPlay(s, BOWL)!.uses, 2);
});
