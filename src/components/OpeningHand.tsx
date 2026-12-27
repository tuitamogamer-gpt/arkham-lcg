import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  Coins,
  Eye,
} from "@phosphor-icons/react";
import { canStore, CI } from "../game/carcosaInvestigators";
import { pendingPlan, planOptions } from "../game/carcosaGuardian";
import { ROLES } from "../game/carcosaDecks";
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
  onPlan,
}: {
  game: GameState;
  inspect: (code: string) => void;
  onPlan: (ids: string[]) => void;
  onBegin: (ids: string[], beneath?: string[], role?: string) => void;
}) {
  const [replacing, setReplacing] = useState<string[]>([]);
  const [role, setRole] = useState("neutral");
  const [stored, setStored] = useState<string[]>([]);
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
        !/^[1-9]$/.test(event.key)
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
  if (pendingPlan(player)) {
    const choices = planOptions(player);
    const names = choices
      .filter((c) => stored.includes(c.id))
      .map((c) => card(c.code).name);
    return (
      <Modal title="Stick to the Plan" wide>
        <div className="artist-opening">
          <h2>{name} · Stick to the Plan</h2>
          <p>
            Before drawing your opening hand, attach up to three different
            Tactic or Supply events. Exhaust Stick to the Plan to play an
            attached event.
          </p>
          {choices.map((c) => {
            const def = card(c.code),
              chosen = stored.includes(c.id);
            return (
              <div className="artist-row" key={c.id}>
                <button onClick={() => inspect(c.code)}>
                  <Eye size={16} /> {def.name}
                  {def.xp ? " (" + def.xp + ")" : ""}
                </button>
                <Button
                  secondary
                  aria-pressed={chosen}
                  disabled={
                    !chosen && (names.includes(def.name) || stored.length >= 3)
                  }
                  onClick={() => setStored(toggle(stored, c.id))}
                >
                  {chosen ? "Remove" : "Attach"}
                </Button>
              </div>
            );
          })}
          <div className="artist-footer">
            <span aria-live="polite">{stored.length} / 3 attached</span>
            <Button arrow onClick={() => onPlan(stored)}>
              Draw opening hand
            </Button>
          </div>
        </div>
      </Modal>
    );
  }
  if (player.code === CI.sefina) {
    const full = replacing.length === 5;
    return (
      <Modal title="Sefina Rousseau · Opening hand" wide>
        <div className="artist-opening">
          <h2>Keep eight cards</h2>
          <p>
            Set five cards aside. You may store events beneath Sefina for later.
            The rest go to your discard pile. Sefina cannot mulligan.
          </p>
          {player.hand.map((c) => {
            const def = card(c.code),
              out = replacing.includes(c.id);
            return (
              <div className="artist-row" key={c.id}>
                <button onClick={() => inspect(c.code)}>
                  <Eye size={16} /> {def.name} · {def.type_code}
                </button>
                <select
                  aria-label={"Opening choice for " + def.name}
                  value={
                    stored.includes(c.id) ? "store" : out ? "discard" : "keep"
                  }
                  onChange={(e) => {
                    const choice = e.target.value;
                    setReplacing([
                      ...replacing.filter((x) => x !== c.id),
                      ...(choice === "keep" ? [] : [c.id]),
                    ]);
                    setStored([
                      ...stored.filter((x) => x !== c.id),
                      ...(choice === "store" ? [c.id] : []),
                    ]);
                  }}
                >
                  <option value="keep">Keep</option>
                  {canStore(c.code) && (
                    <option value="store" disabled={!out && full}>
                      Store
                    </option>
                  )}
                  <option value="discard" disabled={!out && full}>
                    Discard
                  </option>
                </select>
              </div>
            );
          })}
          <div className="artist-footer">
            <span aria-live="polite">
              {13 - replacing.length} kept · {stored.length} stored ·{" "}
              {replacing.length - stored.length} discarded
            </span>
            <Button
              disabled={!full}
              arrow
              onClick={() => onBegin(replacing, stored)}
            >
              Keep eight &amp; begin
            </Button>
          </div>
        </div>
      </Modal>
    );
  }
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
          {CARD_ART[player.code] ? (
            <img src={CARD_ART[player.code]} alt="" />
          ) : (
            <Eye size={23} />
          )}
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
      <div className="mulligan-hand" ref={hand} data-count={player.hand.length}>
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
          {player.code === CI.lola && (
            <label className="lola-role">
              Starting role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          )}
          <Button
            onClick={() =>
              onBegin(
                replacing,
                undefined,
                player.code === CI.lola ? role : undefined,
              )
            }
            arrow
          >
            {replacing.length
              ? `Replace ${replacing.length} & begin`
              : "Keep hand & begin"}
          </Button>
        </div>
      </footer>
    </Modal>
  );
}
