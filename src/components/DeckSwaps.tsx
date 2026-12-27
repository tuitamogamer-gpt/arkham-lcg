import { useMemo, useState } from "react";
import {
  card,
  cards,
  STARTER_DECKS,
  DUNWICH_INVESTIGATORS,
} from "../game/data";
import { cachedCatalogCards } from "../game/catalog";
import { deckLines } from "../game/deckText";
import { readStartingDeck } from "../game/startingDeck";
import { removable, swapStartingCard, swapPool } from "../game/progression";
import { Button } from "./Common";
import "./deck-swaps.css";

export function DeckSwaps({
  id,
  deck,
  onSwap,
  allowance,
  inspect,
  onList,
}: {
  id: string;
  deck: string[];
  onSwap: (out: string, add: string, next: string[]) => void;
  allowance?: number;
  inspect?: (code: string) => void;
  onList?: (deck: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [out, setOut] = useState("");
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState<ReturnType<typeof readStartingDeck>>();
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");
  const change = (next: string) => {
    setDraft(next);
    setReview(undefined);
    setMessage("");
    setFailure("");
  };
  const apply = (next: string[]) => {
    onList?.(next);
    setOut("");
    setAdd("");
    change("");
    setMessage(next.length + " cards ready for " + card(id).name + ".");
  };
  const [add, setAdd] = useState("");
  const options = removable(deck);
  const selected = options.includes(out) ? out : options[0];
  const choices = useMemo(
    () =>
      open && selected
        ? swapPool(id)
            .filter((c) => swapStartingCard(id, deck, selected, c))
            .sort((a, b) => card(a).name.localeCompare(card(b).name))
        : [],
    [selected, deck, id, open],
  );
  const next = choices.includes(add) ? add : choices[0];
  const label = (code: string) =>
    `${card(code).name} · ${card(code).faction_code} · ${code}`;
  const splash = deck.filter(
    (c) =>
      card(c).xp === 0 &&
      !["neutral", card(id).faction_code].includes(card(c).faction_code),
  ).length;
  return (
    <details
      className="deck-swaps"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        {allowance === undefined
          ? `Customize ${card(id).name}’s deck`
          : `Adaptable · ${allowance} free swaps left`}
      </summary>
      <p>
        Level 0 ·{" "}
        {DUNWICH_INVESTIGATORS.includes(id) && (
          <>{splash} of 5 off-class cards. </>
        )}
        Options respect class, copy and deck limits.
      </p>
      <label>
        Remove
        <select
          value={selected}
          onChange={(e) => {
            setOut(e.target.value);
            setAdd("");
          }}
        >
          {options.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Add
        <select
          value={next || ""}
          disabled={!next}
          onChange={(e) => setAdd(e.target.value)}
        >
          {!next && <option value="">No legal replacements</option>}
          {choices.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
      </label>
      <div>
        {inspect && next && (
          <Button secondary onClick={() => inspect(next)}>
            Inspect
          </Button>
        )}
        <Button
          secondary
          disabled={!next || allowance === 0}
          onClick={() => {
            const changed = swapStartingCard(id, deck, selected, next);
            if (changed) {
              onSwap(selected, next, changed);
              setOut(next);
              setAdd("");
              change("");
              setMessage("Added " + card(next).name + ".");
            }
          }}
        >
          Swap cards
        </Button>
      </div>
      {onList && (
        <details className="starting-list">
          <summary>Import or copy a deck list</summary>
          <p>
            Paste card codes with quantities or a JSON deck with slots. Only
            scripted level 0 cards are accepted. Check the preview for added
            signatures, the basic weakness or equivalent printings.
          </p>
          <label>
            Starting list for {card(id).name}
            <textarea
              spellCheck={false}
              maxLength={64000}
              value={draft}
              rows={5}
              placeholder={"2x 01088\n01087"}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <div>
            <Button secondary onClick={() => change(deckLines(deck))}>
              Show current list
            </Button>
            <Button
              secondary
              disabled={!draft.trim()}
              onClick={() => {
                try {
                  setReview(
                    readStartingDeck(id, draft, cachedCatalogCards() || cards),
                  );
                  setFailure("");
                } catch (err) {
                  setReview(undefined);
                  setFailure(
                    err instanceof Error ? err.message : "Check the list.",
                  );
                }
              }}
            >
              Check list
            </Button>
          </div>
          {failure && <p role="alert">{failure}</p>}
          {review && (
            <section className="deck-review">
              <p role="status">
                {review.deck.length} cards ·{" "}
                {review.added.length
                  ? "Added " + review.added.map((c) => card(c).name).join(", ")
                  : "All required cards present"}
                .
              </p>
              {review.replacements.length > 0 && (
                <p>Play using these codes · {review.replacements.join(", ")}</p>
              )}
              <ul>
                {[...new Set(review.deck)].map((c) => (
                  <li key={c} data-preview-code={c}>
                    <button onClick={() => inspect?.(c)}>
                      {review.deck.filter((x) => x === c).length} ×{" "}
                      {card(c).name} · {c}
                    </button>
                  </li>
                ))}
              </ul>
              <Button onClick={() => apply(review.deck)}>Use this list</Button>
            </section>
          )}
        </details>
      )}
      {message && <p role="status">{message}</p>}
      {onList && deck !== STARTER_DECKS[id] && (
        <Button secondary onClick={() => apply(STARTER_DECKS[id])}>
          Restore starting deck
        </Button>
      )}
    </details>
  );
}
