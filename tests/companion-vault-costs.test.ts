import test from "node:test";
import assert from "node:assert/strict";
import {
  buildChoiceAnswer,
  decodeNativeQuestion,
  describeCompanionChoice,
  describeCompanionCost,
} from "../src/game/companionProtocol";

const source = {
  tag: "AbilitySource",
  contents: [{ tag: "TreacherySource", contents: "vault-n" }, 1],
};
const target = { tag: "InvestigatorTarget", contents: "investigator-a" };
const shroud = {
  tag: "LocationMaybeFieldCalculation",
  contents: ["location-a", "LocationShroud"],
};
const split = (damage: number, horror: number) => ({
  tag: "DamageAndHorrorCost",
  contents: [source, target, damage, horror],
});

test("Ancient Vault N split costs keep exact damage/horror amounts and native answer identity", () => {
  const choices = Array.from({ length: 4 }, (_, damage) => ({
    tag: "CostLabel",
    cost: split(damage, 3 - damage),
  }));
  const model = decodeNativeQuestion(
    { tag: "ChooseOne", choices },
    { playerId: "seat-a", game: { scenarioSteps: 19 } },
  );
  const before = JSON.stringify(choices);
  for (let index = 0; index < 4; index++) {
    assert.equal(
      model.choices[index].label,
      `Take ${index} damage and ${3 - index} horror`,
    );
    assert.equal(model.choices[index].disabled, false);
    assert.deepEqual(buildChoiceAnswer(model, index), {
      tag: "Answer",
      contents: { choice: index, playerId: "seat-a", questionVersion: 19 },
    });
  }
  assert.equal(JSON.stringify(choices), before);
});

test("calculated vault costs describe the shroud rule without evaluating hidden or changing state", () => {
  const costs = {
    tag: "Costs",
    contents: [
      { tag: "ActionCost", contents: 1 },
      { tag: "CalculatedDiscardAssetCombinedCost", contents: shroud },
    ],
  };
  assert.equal(
    describeCompanionCost(costs),
    "1 action, Discard assets from your play area with a total printed resource cost of at least the attached location's shroud",
  );
  assert.equal(
    describeCompanionCost({
      tag: "CalculatedDamageAndHorrorCost",
      contents: [source, shroud],
    }),
    "Take damage and/or horror totaling the attached location's shroud",
  );
  assert.equal(
    describeCompanionCost({
      tag: "CalculatedDiscardAssetCombinedCost",
      contents: { tag: "Fixed", contents: 0 },
    }),
    "Discard assets from your play area with a total printed resource cost of at least 0",
  );
  assert.equal(
    describeCompanionCost({ tag: "DiscardAssetCombinedCost", contents: 3 }),
    "Discard assets from your play area with a total printed resource cost of at least 3",
  );
});

test("malformed vault payment options remain explicit and cannot submit a fabricated zero cost", () => {
  for (const cost of [
    { tag: "DamageAndHorrorCost", contents: [source, target, -1, 3] },
    { tag: "DamageAndHorrorCost", contents: [source, target, "1", 2] },
    { tag: "DamageAndHorrorCost", contents: [source, target, 1] },
    { tag: "DiscardAssetCombinedCost", contents: Number.MAX_SAFE_INTEGER + 1 },
    {
      tag: "CalculatedDiscardAssetCombinedCost",
      contents: { tag: "FutureCalculation", contents: 4 },
    },
    {
      tag: "CalculatedDamageAndHorrorCost",
      contents: [
        source,
        { ...shroud, contents: ["location-a", "LocationClues"] },
      ],
    },
    {
      tag: "Costs",
      contents: [
        { tag: "ActionCost", contents: 1 },
        { tag: "DiscardAssetCombinedCost", contents: -3 },
      ],
    },
    {
      tag: "OrCost",
      contents: [
        split(1, 2),
        { tag: "OptionalCost", contents: split(1.5, 1.5) },
      ],
    },
  ]) {
    const model = decodeNativeQuestion(
      { tag: "ChooseOne", choices: [{ tag: "CostLabel", cost }] },
      { playerId: "seat-a", game: { scenarioSteps: 19 } },
    );
    assert.equal(model.choices[0].disabled, true);
    assert.match(model.choices[0].label, /Cost|Calculated|Discard|Damage/);
    assert.throws(() => buildChoiceAnswer(model, 0), /available option/);
  }
});

test("vault labels preserve legacy cost display and unknown choice rejection", () => {
  assert.equal(
    describeCompanionCost({ tag: "DamageCost", contents: [source, target, 2] }),
    "Take 2 damage",
  );
  assert.equal(
    describeCompanionCost({ tag: "HorrorCost", contents: [source, target, 1] }),
    "Take 1 horror",
  );
  assert.match(
    describeCompanionCost({ tag: "FutureCost", contents: [2, "Rare"] }),
    /Future.*2.*Rare/,
  );
  assert.equal(
    describeCompanionChoice({ tag: "FutureCostChoice", cost: split(1, 2) })
      .disabled,
    true,
  );
});
