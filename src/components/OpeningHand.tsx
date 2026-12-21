import { useState } from "react";
import { ArrowCounterClockwise, Eye } from "@phosphor-icons/react";
import type { GameState } from "../game/types";
import { card } from "../game/data";
import { Button, CardFace, Modal } from "./Common";

export function OpeningHand({
  game,
  inspect,
  onBegin,
}: {
  game: GameState;
  inspect: (code: string) => void;
  onBegin: (ids: string[]) => void;
}) {
  const [replacing, setReplacing] = useState<string[]>([]);
  const { player, partyOrder } = game;
  const name = card(player.code).name;
  const kept = player.hand
    .filter((c) => !replacing.includes(c.id))
    .map((c) => card(c.code));
  const assets = kept.filter((c) => c.type_code === "asset");
  const cost = assets.reduce(
    (sum, asset) => sum + Math.max(0, asset.cost ?? 0),
    0,
  );
  const variable = assets.some((asset) => asset.cost == null || asset.cost < 0);
  return (
    <Modal title="Your opening hand" wide>
      <div className="modal-intro">
        <div className="eyebrow">
          Opening hand {partyOrder.indexOf(player.code) + 1} of{" "}
          {partyOrder.length} · {name}
        </div>
        <h2>{name}, prepare for the unknown.</h2>
        <p>Select cards to replace once. Tap a name to read the card first.</p>
      </div>
      <div className="mulligan-hand">
        {player.hand.map((c) => {
          const selected = replacing.includes(c.id);
          const entry = card(c.code);
          return (
            <div
              key={c.id}
              className={selected ? "opening-card replacing" : "opening-card"}
            >
              <CardFace
                c={entry}
                compact
                selected={selected}
                replaceable
                onClick={() =>
                  setReplacing((v) =>
                    v.includes(c.id)
                      ? v.filter((id) => id !== c.id)
                      : [...v, c.id],
                  )
                }
              />
              <button
                className="read-opening"
                onClick={() => inspect(c.code)}
                aria-label={"Inspect " + entry.name}
              >
                <Eye size={16} />
                <span>{entry.name}</span>
              </button>
              {selected && (
                <span className="replace-flag">
                  <ArrowCounterClockwise />
                  Replace
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="modal-footer">
        <div className="hand-overview" aria-live="polite">
          <strong>
            {player.resources} resources · {player.actions} actions
          </strong>
          <span>
            {!kept.length
              ? "Drawing a whole new hand."
              : !assets.length
                ? "No assets kept. Look for tools or weapons to put into play."
                : variable
                  ? "Some assets have a variable cost. Check their cards before playing."
                  : `Kept assets cost ${cost} in total. ${cost > player.resources ? "Choose which to play first." : "You can cover their printed costs."}`}
          </span>
        </div>
        <Button onClick={() => onBegin(replacing)} arrow>
          {replacing.length
            ? `Replace ${replacing.length} & begin`
            : "Keep hand & begin"}
        </Button>
      </div>
    </Modal>
  );
}
