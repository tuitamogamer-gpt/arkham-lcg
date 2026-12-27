import { useMemo, useState } from "react";
import { DeckSwaps } from "./DeckSwaps";
import { card } from "../game/data";
import {
  buy,
  adaptDeck,
  adaptableLeft,
  permanent,
  legalReplacement,
  removable,
  caseDecks,
  upgradeChoices,
} from "../game/progression";
import { readCampaignDecks, type StoredCampaignDecks } from "../game/storage";
import type { GameState } from "../game/types";
import { Button } from "./Common";
import { campaignChapters, nextScenario } from "../game/scenario";

function cardName(code: string) {
  const c = card(code);
  return c.subname ? `${c.name} · ${c.subname}` : c.name;
}

/**
 * Spend experience on the upgrade cards of each investigator's own deck, then
 * continue the campaign or start a new run with those decks.
 */
export function UpgradePanel({
  game: s,
  onPlay,
  onUpgrade: save,
}: {
  game: GameState;
  onUpgrade: (decks: StoredCampaignDecks) => void;
  onPlay: (decks: StoredCampaignDecks, mode?: "continue" | "replay") => void;
}) {
  const next = nextScenario(s);
  const first = campaignChapters(s)[0];
  const decks = useMemo(() => caseDecks(s, readCampaignDecks()), [s]);
  const [removing, setRemoving] = useState<Record<string, string>>({});
  const roster = [s.player, ...s.companions];
  return (
    <section className="upgrade-panel" aria-label="Spend experience">
      <h3>Spend experience</h3>
      <p>
        Spend XP to upgrade a card or replace a level 0 card of your choice.
        Permanent cards go straight into play. You keep any unspent XP.
      </p>
      {s.campaign.killed?.length ? (
        <p>
          {next
            ? "Only surviving investigators continue to the next chapter."
            : "A fresh run can use the decks of fallen investigators."}
        </p>
      ) : null}
      {roster.map((p) => {
        const entry = decks[p.code];
        const choices = upgradeChoices(
          p.code,
          entry.deck,
          entry.xp,
          entry.notes,
          entry,
        );
        const spare = removable(entry.deck);
        const out = spare.includes(removing[p.code])
          ? removing[p.code]
          : spare[0];
        return (
          <div className="upgrade-investigator" key={p.code}>
            <h4>
              {card(p.code).name} · {entry.xp} XP
            </h4>
            {adaptableLeft(entry) > 0 && (
              <DeckSwaps
                id={p.code}
                deck={entry.deck}
                allowance={adaptableLeft(entry)}
                onSwap={(out, add) =>
                  save({
                    ...decks,
                    [p.code]: adaptDeck(p.code, entry, out, add),
                  })
                }
              />
            )}
            {!!entry.exiled?.length && (
              <p>
                Exiled this game · {entry.exiled.map(cardName).join(", ")}.
                These slots were refilled with level 0 cards at no cost.
              </p>
            )}
            {!choices.length && (
              <p className="upgrade-empty">
                {entry.xp
                  ? "No scripted upgrade card is affordable or available yet."
                  : "No experience to spend."}
              </p>
            )}
            {choices.some((c) => !c.replaces && !permanent(c.code)) && (
              <label>
                New cards replace{" "}
                <select
                  value={out}
                  onChange={(e) =>
                    setRemoving({ ...removing, [p.code]: e.target.value })
                  }
                >
                  {spare.map((c) => (
                    <option key={c} value={c}>
                      {card(c).name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {p.code === "03006" && choices.length > 0 && (
              <p>
                Lola needs seven cards in each of at least three classes. Choose
                a different card to replace if an upgrade is disabled.
              </p>
            )}
            <ul>
              {choices.map((c) => (
                <li key={c.code}>
                  <button
                    disabled={
                      !legalReplacement(
                        p.code,
                        entry.deck,
                        c.code,
                        c.replaces || (permanent(c.code) ? undefined : out),
                      )
                    }
                    data-preview-code={c.code}
                    onClick={() =>
                      save({
                        ...decks,
                        [p.code]: {
                          ...buy(entry, p.code, c.code, out),
                          lastGame: s.id,
                        },
                      })
                    }
                  >
                    {cardName(c.code)} ({card(c.code).xp}) · {c.cost} XP ·{" "}
                    {c.discount ? `Déjà Vu −${c.discount} XP · ` : ""}
                    {permanent(c.code) && !c.replaces
                      ? "Permanent"
                      : `replaces ${cardName(c.replaces || out)}`}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {next && (
        <Button
          arrow
          onClick={() => {
            onPlay(decks, "continue");
          }}
        >
          Continue to {next.name}
        </Button>
      )}
      <Button
        secondary={!!next}
        arrow
        onClick={() => {
          onPlay(decks, "replay");
        }}
      >
        Play {first.name} again with these decks
      </Button>
    </section>
  );
}
