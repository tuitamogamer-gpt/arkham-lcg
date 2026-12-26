import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  Coins,
  Eye,
} from "@phosphor-icons/react";
import type { GameState } from "../game/types";
import { card, CARD_ART } from "../game/data";
import { Button, CardFace, GameSymbol, Modal, topDialog } from "./Common";
import "./opening-hand.css";

function toggle(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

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
  const hand = useRef<HTMLDivElement>(null);
  const { player, partyOrder } = game;
  const name = card(player.code).name;
  const seat = partyOrder.indexOf(player.code);
  const next = partyOrder[seat + 1];
  useEffect(() => {
    const mark = (event: KeyboardEvent) => {
      if (
        !topDialog()?.contains(hand.current) ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        !/^[1-5]$/.test(event.key)
      )
        return;
      const item = player.hand[Number(event.key) - 1];
      if (!item) return;
      event.preventDefault();
      setReplacing((ids) => toggle(ids, item.id));
    };
    window.addEventListener("keydown", mark);
    return () => window.removeEventListener("keydown", mark);
  }, [player.hand]);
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
      <header className="opening-header">
        <button
          className="member-photo"
          aria-label={`Read ${name} investigator card`}
          onClick={() => inspect(player.code)}
        >
          <img src={CARD_ART[player.code]} alt="" />
        </button>
        <div>
          <div className="case-caption">
            Opening hand{" "}
            {partyOrder.length > 1 && (
              <>
                {" "}
                <i /> {seat + 1} of {partyOrder.length}
              </>
            )}
          </div>
          <h2>{name}</h2>
        </div>
        <div className="opening-supplies">
          <span>
            <Coins /> {player.resources} resources
          </span>
          <span>
            <GameSymbol symbol="action" /> {player.actions} actions
          </span>
        </div>
      </header>
      <div className="opening-controls">
        <p>
          Mark cards to replace once.{" "}
          <span className="opening-keys">
            Use keys 1–{player.hand.length} or select the cards.{" "}
          </span>
          Tap a name to inspect.
        </p>
        <button
          onClick={() =>
            setReplacing(
              replacing.length ? [] : player.hand.map((item) => item.id),
            )
          }
        >
          <ArrowCounterClockwise size={17} />
          {replacing.length ? "Clear marks" : "Mark all"}
        </button>
      </div>
      <div className="mulligan-hand" ref={hand}>
        {player.hand.map((c, index) => {
          const selected = replacing.includes(c.id);
          const entry = card(c.code);
          return (
            <div
              key={c.id}
              className={selected ? "opening-card replacing" : "opening-card"}
            >
              <div
                className="opening-face"
                style={{ animationDelay: `${index * 48}ms` }}
              >
                <CardFace
                  c={entry}
                  compact
                  selected={selected}
                  replaceable
                  onClick={() => setReplacing((ids) => toggle(ids, c.id))}
                />
                {selected && (
                  <span className="replace-flag">
                    <ArrowsClockwise />
                    Replace
                  </span>
                )}
              </div>
              <button
                className="read-opening"
                onClick={() => inspect(c.code)}
                aria-label={"Inspect " + entry.name}
              >
                <span>
                  <Eye size={15} />
                  {entry.name}
                </span>
                <small>
                  {entry.type_code}
                  {entry.cost != null &&
                    ` · Cost ${entry.cost < 0 ? "X" : entry.cost}`}
                </small>
              </button>
            </div>
          );
        })}
      </div>
      <footer className="opening-footer">
        <div className="hand-overview" aria-live="polite">
          <strong>
            {kept.length} kept · {replacing.length} marked
          </strong>
          <span>
            {!kept.length
              ? "You’ll draw a whole new hand."
              : !assets.length
                ? "No assets kept. Look for tools or weapons."
                : variable
                  ? "Some assets have a variable cost. Read their cards first."
                  : `Kept assets cost ${cost} in total. ${cost > player.resources ? "Choose which to play first." : "You can cover their printed costs."}`}
          </span>
        </div>
        <div className="opening-confirm">
          {next && <small>Next · {card(next).name}</small>}
          <Button onClick={() => onBegin(replacing)} arrow>
            {replacing.length
              ? `Replace ${replacing.length} & begin`
              : "Keep hand & begin"}
          </Button>
        </div>
      </footer>
    </Modal>
  );
}
