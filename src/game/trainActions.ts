import type { GameState } from "./types";
import { houseActions, houseHint } from "./houseAlwaysWins";
import { expressActions, expressHint } from "./essexCounty";
import { spaceActions, spaceHint } from "./lostSpace";
import { curtainActions, curtainHint } from "./curtainCall";
import { oathActions, oathFast, oathKinds, oathHint } from "./unspeakableOath";
import { pallidActions, pallidHint, pallidKinds } from "./pallidMask";
import { keenEye, keenActions } from "./dunwichFieldwork";
import {
  survivorControls,
  survivorKinds,
  survivorFast,
} from "./carcosaSurvivor";
import type { TrainAction } from "./dunwichTrain";
export const trainKinds = [
  ...survivorKinds,
  ...pallidKinds,
  ...oathKinds,
  "curtainMask",
  "curtainAdvance",
  "curtainOffice",
  "curtainGreen",
  "curtainDraw",
  "curtainHeal",
  "houseAlly",
  "houseDrink",
  "houseGamble",
  "houseVIP",
  "houseParley",
  "housePeter",
  "expressParlor",
  "expressLuggage",
  "expressParley",
  "spaceSearch",
  "spaceAdvance",
  ...keenActions,
];
export const trainFast = [
  ...survivorFast,
  "pallidClues",
  ...oathFast,
  "curtainAdvance",
  "houseVIP",
  "housePeter",
  "spaceAdvance",
  ...keenActions,
];
export function trainActions(s: GameState): TrainAction[] {
  const options: TrainAction[] = [
    ...survivorControls(s),
    ...houseActions(s),
    ...expressActions(s),
    ...spaceActions(s),
    ...curtainActions(s),
    ...oathActions(s),
    ...pallidActions(s),
  ];
  if (keenEye(s) && !s.window?.test && !s.test)
    for (const kind of keenActions)
      options.push({
        kind,
        fast: true,
        label:
          "Keen Eye · 2 resources for +1 " +
          (kind === "keenMind" ? "intellect" : "combat") +
          " this phase",
        blocked: s.player.resources < 2 ? "Spend 2 resources." : undefined,
      });
  return options;
}
export function trainHint(s: GameState): string | undefined {
  return (
    houseHint(s) ||
    expressHint(s) ||
    spaceHint(s) ||
    curtainHint(s) ||
    oathHint(s) ||
    pallidHint(s)
  );
}
