import { useMemo, useState } from "react";
import { card, STARTER_DECKS } from "../game/data";
import {
  buy,
  permanent,
  removable,
  researchNotes,
  upgradeChoices,
  type CampaignDecks,
} from "../game/progression";
import {
  readCampaignDecks,
  writeCampaignDecks,
  type StoredCampaignDecks,
} from "../game/storage";
import type { GameState } from "../game/types";
import { Button } from "./Common";

/** Each investigator's campaign deck and experience after this game: the
 * deck they brought and the experience left from earlier games, plus what
 * they earned now (added once per game). */
function startingDecks(s: GameState): StoredCampaignDecks {
  const stored = readCampaignDecks();
  const out: StoredCampaignDecks = {};
  for (const p of [s.player, ...s.companions]) {
    const kept = stored[p.code];
    const deck = p.deckList || STARTER_DECKS[p.code];
    const same =
      kept && [...kept.deck].sort().join() === [...deck].sort().join();
    const carried = same ? kept.xp : 0;
    const credited = same && kept.lastGame === s.id;
    out[p.code] = {
      deck: [...deck],
      xp: credited ? carried : carried + p.xp,
      lastGame: s.id,
      // The campaign log entries that unlock Researched cards stay recorded.
      notes: researchNotes([
        ...((same && kept.notes) || []),
        ...s.campaign.notes,
      ]),
    };
  }
  return out;
}

/**
 * Spend experience on the upgrade cards of each investigator's own deck, then
 * play Spreading Flames again with the upgraded decks.
 */
export function UpgradePanel({
  game: s,
  onPlay,
}: {
  game: GameState;
  onPlay: (decks: Record<string, string[]>) => void;
}) {
  const initial = useMemo(() => startingDecks(s), [s]);
  const [decks, setDecks] = useState<StoredCampaignDecks>(initial);
  const [removing, setRemoving] = useState<Record<string, string>>({});
  const roster = [s.player, ...s.companions];
  const save = (next: StoredCampaignDecks) => {
    setDecks(next);
    writeCampaignDecks({ ...readCampaignDecks(), ...next });
  };
  return (
    <section className="upgrade-panel" aria-label="Spend experience">
      <h3>Spend experience</h3>
      <p>
        Experience buys the upgrade cards of each investigator's own deck. An
        upgrade replaces its lower level copy; a new card replaces a level 0
        card you choose. Unspent experience is kept for the next game.
      </p>
      {roster.map((p) => {
        const entry = decks[p.code];
        const choices = upgradeChoices(
          p.code,
          entry.deck,
          entry.xp,
          entry.notes,
        );
        const spare = removable(entry.deck);
        const out = removing[p.code] || spare[0];
        return (
          <div className="upgrade-investigator" key={p.code}>
            <h4>
              {card(p.code).name} · {entry.xp} XP
            </h4>
            {!choices.length && (
              <p className="upgrade-empty">
                {entry.xp
                  ? "No scripted upgrade card is affordable or available yet."
                  : "No experience to spend."}
              </p>
            )}
            {choices.some((c) => !c.replaces) && (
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
            <ul>
              {choices.map((c) => (
                <li key={c.code}>
                  <button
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
                    {card(c.code).name} ({card(c.code).xp}) · {c.cost} XP ·{" "}
                    {permanent(c.code) && !c.replaces
                      ? "Permanent: begins in play, outside the deck"
                      : `replaces ${card(c.replaces || out).name}`}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <Button
        onClick={() => {
          save(decks);
          const lists: CampaignDecks = {};
          for (const p of roster) lists[p.code] = decks[p.code];
          onPlay(
            Object.fromEntries(
              Object.entries(lists).map(([code, v]) => [code, v.deck]),
            ),
          );
        }}
        arrow
      >
        Play Spreading Flames again with these decks
      </Button>
    </section>
  );
}
