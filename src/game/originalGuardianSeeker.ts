import { card } from "./data";
import { hasTrait, isFirearm } from "./cards";
import type {
  Asset,
  Choice,
  Effect,
  Enemy,
  GameState,
  Instance,
  Investigator,
  Skill,
  Test,
} from "./types";

// The original Core cards often have names shared with newer printings,
// but several have different costs, timing, targets or effects.
const abilityCodes: Record<string, string[]> = {
  firstAid: ["01019"],
  beatCop: ["01018", "01028"],
  policeBadge: ["01027"],
  bookOfLore: ["01031", "01686"],
  medicalTexts: ["01035"],
  originalEncyclopedia: ["01042"],
  readNecronomicon: ["01009"],
};
export const originalActions = Object.keys(abilityCodes);
export const originalFast = ["policeBadge", "beatCop"];

const here = (s: GameState) =>
  [s.player, ...s.companions].filter(
    (p) => p.status === "active" && p.location === s.player.location,
  );
const aidTargets = (s: GameState) =>
  here(s).flatMap((p) => [
    ...(p.damage && !p.threats.includes("60453")
      ? [{ p, kind: "damage" }]
      : []),
    ...(p.horror ? [{ p, kind: "horror" }] : []),
  ]);
export const firearmTargets = (s: GameState) =>
  here(s).flatMap((p) =>
    p.assets.filter((a) => isFirearm(a.code)).map((a) => ({ p, a })),
  );

export function originalAbility(a: Asset, secrets = a.uses) {
  const kind = originalActions.find((k) => abilityCodes[k].includes(a.code));
  if (!kind) return;
  const details: Record<string, string> = {
    "01018": "discard to deal 1 damage",
    "01019": `heal 1 damage or horror · ${a.uses} supplies`,
    "01027": "discard for 2 extra actions",
    "01028": "exhaust and take 1 damage to deal 1 damage",
    "01031": "search the top 3 cards and draw 1",
    "01686": `(3) · draw from top 3${secrets ? " · play for 2 less · " + secrets + " secret" + (secrets === 1 ? "" : "s") : " · no secrets left"}`,
    "01035": "test intellect (2) to heal damage",
    "01042": "+2 to a skill this phase",
  };
  return {
    kind,
    label: `${card(a.code).name} · ${details[a.code]}`,
    fast: originalFast.includes(kind),
  };
}

export function originalBlocked(
  s: GameState,
  kind: string,
  target: string | undefined,
  immune: (code: string) => boolean,
) {
  if (kind === "readNecronomicon")
    return here(s).some(
      (x) => x.threats.includes("01009") && Number(x.flags.game_bookHorror) > 0,
    )
      ? null
      : "There is no horror on The Necronomicon.";
  const a = s.player.assets.find((x) => x.id === target);
  if (!a || !abilityCodes[kind]?.includes(a.code))
    return "Choose an asset you control with this ability.";
  if (["01028", "01031", "01686", "01042"].includes(a.code) && a.exhausted)
    return `${card(a.code).name} is exhausted.`;
  switch (kind) {
    case "beatCop":
      if (
        !s.enemies.some(
          (en) => en.location === s.player.location && !immune(en.code),
        )
      )
        return "No eligible enemy at your location.";
      break;
    case "firstAid":
      if (!a.uses) return "First Aid has no supplies left.";
      if (!aidTargets(s).length) return "No investigator here needs healing.";
      break;
    case "policeBadge":
      if (
        s.phase !== "investigation" ||
        !here(s).some(
          (p) =>
            p.code === s.turnInvestigator &&
            !p.turnEnded &&
            (p.turnStarted || (!s.window && s.player.code === p.code)),
        )
      )
        return "The investigator taking a turn must be at your location.";
      break;
    case "bookOfLore":
      if (!here(s).some((p) => p.deck.length))
        return "No investigator here has cards in their deck.";
      break;
  }
  return null;
}

export const tomeAbility = (p: Investigator, kind: string, source?: string) => {
  if (kind === "investigate")
    return p.assets.some((a) => a.id === source && hasTrait(a.code, "Tome"));
  if (kind === "necronomicon") return true;
  return [
    "readNecronomicon",
    "translate",
    "bookOfLore",
    "medicalTexts",
    "originalEncyclopedia",
    "bookShadows",
    "museumTome",
    "psychology",
    "scroll",
    "bast",
    "encyclopedia",
    "forbiddenTome",
    "esotericAtlas",
    "darkKnowledge",
    "secretsRevealed",
  ].includes(kind);
};

export const barricaded = (s: GameState, en: Enemy, at?: string) =>
  at !== en.location &&
  !hasTrait(en.code, "Elite") &&
  !card(en.code).text?.includes("immune to player card effects") &&
  !!s.locations
    .find((l) => l.code === at)
    ?.attached?.some((a) => a.code === "01038");

export const coverClues = (p: Investigator) =>
  p.threats.includes("01007") ? Number(p.flags.game_coverUp || 0) : 0;
export function resolveCoverUp(s: GameState, p: Investigator) {
  if (!coverClues(p)) return;
  p.mentalTrauma++;
  s.campaign.notes.push(
    `${card(p.code).name} suffered 1 mental trauma from Cover Up.`,
  );
}

interface Runtime {
  choice(
    s: GameState,
    title: string,
    description: string,
    choices: Choice[],
  ): void;
  front(s: GameState, ...effects: Effect[]): void;
  log(s: GameState, message: string): void;
  testStart(
    s: GameState,
    kind: string,
    skill: Skill,
    difficulty: number,
    title: string,
    target: string,
    source: string,
  ): Test;
  immune(code: string): boolean;
  tomeSecrets(s: GameState, a: Asset): number;
  spendSecret(s: GameState, a: Asset): void;
  lorePlays(
    s: GameState,
    reader: Investigator,
    c: Instance,
    book: Asset,
  ): Choice[];
}
const skip: Choice = { id: "skip", label: "Decline", effects: [] };
const effect = (source: string, data: Partial<Effect> = {}): Effect => ({
  kind: "originalCard",
  source,
  ...data,
});
const creatureChoice = (en: Enemy, effects: Effect[]): Choice => ({
  id: en.id,
  label: card(en.code).name,
  effects,
});

export function originalCard(
  s: GameState,
  e: Effect,
  {
    choice,
    front,
    log,
    testStart,
    immune,
    tomeSecrets,
    spendSecret,
    lorePlays,
  }: Runtime,
) {
  const p = s.player;
  const a = p.assets.find((x) => x.id === e.id);
  switch (e.source) {
    case "readNecronomicon": {
      const owner = here(s).find(
        (x) => x.threats.includes("01009") && x.flags.game_bookHorror,
      );
      if (!owner) break;
      owner.flags.game_bookHorror = Number(owner.flags.game_bookHorror) - 1;
      // Moving horror is not taking horror. It cannot be assigned to an
      // asset or prevented, and it does not trigger attack reactions.
      owner.horror++;
      log(s, "Moved 1 horror from The Necronomicon to Daisy Walker.");
      front(
        s,
        ...(owner.flags.game_bookHorror
          ? []
          : [{ kind: "removeThreat", code: "01009", actor: owner.code }]),
        { kind: "defeatCheck", actor: owner.code },
      );
      break;
    }
    case "cover": {
      const n = Math.min(coverClues(p), e.amount || 0);
      p.flags.game_coverUp = coverClues(p) - n;
      log(s, `Removed ${n} clue${n === 1 ? "" : "s"} from Cover Up.`);
      break;
    }
    case "roland":
      p.flags.roland = true;
      front(s, { kind: "discover", amount: 1 });
      break;
    case "firstAid": {
      const targets = aidTargets(s);
      if (targets.length)
        choice(
          s,
          "First Aid",
          "Choose an investigator here to heal.",
          targets.map(({ p, kind }) => ({
            id: `${p.code}:${kind}`,
            label: `${card(p.code).name} · heal 1 ${kind}`,
            effects: [
              {
                kind: kind === "damage" ? "healDamage" : "healTarget",
                target: p.code,
                amount: 1,
              },
            ],
          })),
        );
      break;
    }
    case "beatCop": {
      if (!a) break;
      const targets = s.enemies.filter(
        (en) => en.location === p.location && !immune(en.code),
      );
      const price =
        a.code === "01018"
          ? { kind: "discardAsset", id: a.id }
          : effect("copCost", { id: a.id });
      if (targets.length)
        choice(
          s,
          "Beat Cop",
          "Choose an enemy here to deal 1 damage to.",
          targets.map((en) =>
            creatureChoice(en, [
              price,
              { kind: "enemyDamage", id: en.id, amount: 1 },
            ]),
          ),
        );
      break;
    }
    case "copCost":
      if (a) {
        a.exhausted = true;
        if (++a.damage >= (card(a.code).health || 0))
          front(s, { kind: "discardAsset", id: a.id });
      }
      break;
    case "policeBadge": {
      const active = here(s).find(
        (x) => x.code === s.turnInvestigator && !x.turnEnded,
      );
      if (active && a) {
        front(s, { kind: "discardAsset", id: a.id });
        active.actions += 2;
        log(
          s,
          `Police Badge grants ${card(active.code).name} two additional actions this turn.`,
        );
      }
      break;
    }
    case "originalEncyclopedia":
      front(s, { kind: "encyTarget" });
      break;
    case "medicalTexts":
    case "bookOfLore":
    case "01043": {
      const code =
        e.source === "medicalTexts"
          ? "01035"
          : e.source === "bookOfLore"
            ? "01031"
            : "01043";
      const targets = here(s).filter((x) => code !== "01031" || x.deck.length);
      if (targets.length)
        choice(
          s,
          card(code).name,
          "Choose an investigator at your location.",
          targets.map((x) => ({
            id: x.code,
            label: card(x.code).name,
            effects: [
              code === "01035"
                ? effect("medicine", { target: x.code })
                : code === "01031"
                  ? effect("bookSearch", {
                      actor: x.code,
                      id: a?.id,
                      target: p.code,
                      code: a?.code,
                    })
                  : { kind: "draw", actor: x.code, amount: 3 },
            ],
          })),
        );
      break;
    }
    case "medicine":
      testStart(
        s,
        "ability",
        "intellect",
        2,
        "Medical Texts",
        e.target!,
        "01035",
      );
      break;
    case "bookSearch": {
      const top = p.deck.slice(0, 3);
      if (top.length)
        choice(
          s,
          "Old Book of Lore",
          "Choose one card to draw. Shuffle the others back into your deck.",
          top.map((c) => ({
            id: c.id,
            label: card(c.code).name,
            detail: card(c.code).subname,
            effects: [
              { kind: "searchDraw", id: c.id },
              ...(e.code === "01686"
                ? [
                    effect("bookOffer", {
                      actor: e.target,
                      id: e.id,
                      code: p.code,
                      target: c.id,
                    }),
                  ]
                : []),
            ],
          })),
        );
      break;
    }
    case "bookOffer": {
      const reader = [p, ...s.companions].find(
        (x) => x.code === e.code && x.status === "active",
      );
      const c = reader?.hand.find((x) => x.id === e.target);
      if (!a || a.code !== "01686" || !reader || !c || !tomeSecrets(s, a))
        break;
      const choices = lorePlays(s, reader, c, a);
      if (choices.length)
        choice(
          s,
          "Old Book of Lore (3)",
          card(p.code).name +
            " may spend 1 secret to let " +
            card(reader.code).name +
            " play the drawn card immediately for 2 fewer resources.",
          [
            ...choices,
            {
              id: "skip",
              label: "Keep the card in hand and save the secret",
              effects: [],
            },
          ],
        );
      break;
    }
    case "bookSpend":
      if (a && a.code === "01686" && tomeSecrets(s, a)) spendSecret(s, a);
      break;
    case "librarian":
      choice(
        s,
        "Research Librarian",
        "Search your deck for a Tome asset and add it to your hand?",
        [
          {
            id: "search",
            label: "Search for a Tome",
            effects: [
              {
                kind: "searchFind",
                code: "01032",
                data: { type: "asset", trait: "Tome", top: p.deck.length },
              },
            ],
          },
          skip,
        ],
      );
      break;
    case "01026": {
      const targets = firearmTargets(s);
      if (targets.length)
        choice(
          s,
          "Extra Ammunition",
          "Choose a Firearm at your location to receive 3 ammo.",
          targets.map(({ p, a }) => ({
            id: a.id,
            label: `${card(a.code).name} · ${card(p.code).name}`,
            effects: [effect("reload", { id: a.id, actor: p.code })],
          })),
        );
      break;
    }
    case "reload":
      if (a) {
        a.uses += 3;
        log(s, `Added 3 ammo to ${card(a.code).name}.`);
      }
      break;
    case "01036":
      p.flags.useIntellect = true;
      log(
        s,
        "Mind over Matter lets you test intellect in place of combat or agility this round.",
      );
      break;
  }
}

export function originalReaction(
  s: GameState,
  e: Effect,
  { choice }: Pick<Runtime, "choice">,
) {
  const en = s.enemies.find((x) => x.id === e.target);
  const accept = (title: string, label: string, effects: Effect[]) =>
    choice(s, title, `${label}?`, [{ id: "use", label, effects }, skip]);
  if (e.code === "01001" && !s.player.flags.roland)
    accept("Roland Banks", "Discover 1 clue at your location", [
      effect("roland"),
    ]);
  if (e.code === "01033")
    accept("Dr. Milan Christopher", "Gain 1 resource", [
      { kind: "gain", amount: 1 },
    ]);
  if (e.code === "01021" && en)
    accept("Guard Dog", `Deal 1 damage to ${card(en.code).name}`, [
      { kind: "enemyDamage", id: en.id, amount: 1 },
    ]);
  if (e.code === "01041" && en)
    accept(
      "Disc of Itzamna",
      `Discard Disc of Itzamna to discard ${card(en.code).name}`,
      [
        { kind: "discardAsset", id: e.id },
        { kind: "testParley", id: en.id },
      ],
    );
}
