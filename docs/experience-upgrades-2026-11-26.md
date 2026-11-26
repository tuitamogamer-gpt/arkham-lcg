# Experience and upgrade cards — 26 November 2026

After Spreading Flames the resolution page lets each investigator spend the
experience they earned on the upgrade cards of their own released deck. The
next game of Spreading Flames is then played with the upgraded decks. This
makes the upgrade cards of the investigator decks playable, pack by pack.

## How experience is spent

- An upgrade replaces its lower level copy of the same card and costs the
  difference in level (at least 1). A new card replaces a level 0 card the
  player chooses and costs its level. The deck always keeps its size.
- Signatures and weaknesses never leave a deck; at most two copies of a title,
  and never more copies than the pack holds.
- Unspent experience is kept for the next game. Experience is credited once
  per game, even if the resolution page is opened again.
- Campaign decks are kept on the device and checked when a game starts and
  when a save is loaded.
- **Researched** cards can be bought only once the campaign log holds the
  entry their card names. That entry is kept with the investigator's deck for
  later games.

## Scripted packs

| Investigator  | Upgrade cards                                                 |
| ------------- | ------------------------------------------------------------- |
| Tommy Muldoon | all 13 (60170–60182), see the Tommy Muldoon commit of 26 Nov. |
| Carolyn Fern  | all 13 (60270–60282), below                                   |
| the other ten | not yet                                                       |

## Carolyn Fern's upgrade cards

| Card                                       | At the table                                                                                                                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Magnifying Glass (1)**                   | Fast. +1 intellect while investigating. Fast: when her location has no clues, return it to her hand.                                                                       |
| **Unflappable (1)**                        | Evade at agility +3 (no attack of opportunity). On success heal 2 horror from among her cards, one at a time.                                                              |
| **Typewriter (2)**                         | 3 secrets that her Tomes may spend: Dreamer's Chronicle, Occult Records and the Scrolls of the Pharaohs. Discarded with its last secret.                                   |
| **Caustic Reaction (2)**                   | Fight with intellect +2 for 2 damage; 3 damage when she controls 2 or more clues.                                                                                          |
| **Hypnotize (2)**                          | Parley with intellect +2 against a non-Elite enemy at her location; the difficulty is its remaining health. On success the enemy is shuffled into the encounter deck.      |
| **Deduction (2)**                          | 1 additional clue on a successful investigation, 2 if it succeeds by 2 or more.                                                                                            |
| **Autopsy Report (3)**                     | After an enemy at her location is defeated she may exhaust it to investigate with +X intellect, X the enemy's printed health (at most 5).                                  |
| **Sharp Rhetoric (3)**                     | Starting. 1 resource: +1 intellect or willpower, +2 on an investigation or parley.                                                                                         |
| **Psychoanalysis (3)**                     | Each investigator at her location, one at a time and starting with her: reveal 3, draw 1, shuffle the rest back, heal 2 horror.                                            |
| **Scroll of the Pharaohs (Words of Bast)** | Researched. Action: 1 horror and 1 or 2 secrets. Reveal 3 encounter cards per secret, discard 1 non-peril non-Elite card, return the rest on top in the order she chooses. |
| **Scroll of the Pharaohs (Words of Ra)**   | Researched. Fight action with intellect +3 for 1 horror and 1 or 2 secrets; +1 damage per secret on success.                                                               |
| **Scroll of the Pharaohs (Words of Set)**  | Researched. Investigate action with intellect +3 for 1 horror and 1 or 2 secrets; 1 additional clue per secret on success.                                                 |
| **Commune with the Cosmos (5)**            | She may take up to 3 horror, then investigates at intellect +2; on success 1 additional clue for each horror on her, at most 4.                                            |

The three Researched scrolls are unlocked by "You have unearthed the secrets of
the Pharaohs", which the level 0 Scroll of the Pharaohs records when its last
secret is spent.

## Rules decisions

- **Typewriter.** A Tome spends its own secrets first and the Typewriter's only
  when it has none left. A level 0 Scroll of the Pharaohs is discarded with
  its own last secret, so it still records the campaign log entry.
- **Hypnotize** cannot choose an enemy immune to player card effects. A
  weakness enemy that belongs to an investigator is shuffled into its owner's
  deck, because an encounter deck holds only encounter cards.
- **Scrolls of the Pharaohs.** The horror and the secrets are both costs, paid
  before the reveal, the attack or the investigation. If the horror defeats
  Carolyn, the effect does not resolve. Words of Ra may attack an enemy
  immune to player card effects; that enemy takes only the attack's 1 damage.
- **Autopsy Report.** X is the printed health; a "per investigator" health
  counts once.

## Independent review

A second reader compared every card with the engine, probed the edge cases
(the horror cost defeating Carolyn, immune and aloof enemies, attacks of
opportunity, Typewriter on every Tome, Autopsy Report after a companion's
kill) and played 400 bot games with a fully upgraded Carolyn. It found:

- Words of Bast asked the same question twice in a row while repeated
  encounter cards were put back, which the engine refused as a choice that
  changed nothing. Each step now names its position and the cards already
  placed; a regression test covers it.
- Each ordering step offered encounter card codes, so it could not be undone.
  The choices now have their own ids.
- Autopsy Report was missing from the engine's lists of reactions on assets.
- The Scroll and Occult Records buttons now count the Typewriter's secrets.

## Verification

`tests/carolyn-upgrades.test.ts` quotes each card. The bots buy upgrades in
every other game and have unlocked the Researched cards in half of those.
