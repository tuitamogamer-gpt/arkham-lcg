# Harvey Walters, the twelfth playable investigator — 26 November 2026

Harvey Walters is the second of the 2019 Investigator Starter Decks to become
playable. The Seeker team is now three Seekers: Joe Diamond, Carolyn Fern and
Harvey Walters; Trish Scarborough, who takes Seeker cards up to level 2, has no
seat left.

## What was added

- The **Harvey Walters starter deck** as released: Harvey Walters (60201), his
  signature asset Vault of Knowledge (60202), his signature weakness
  Thrice-Damned Curiosity (60203), the supplied basic weakness Obsessive
  (60204) and two copies of each of the fifteen level 0 cards 60205–60219.
  That is 33 cards.
- `public/data/investigator-decks.json` now holds 135 definitions; 20 card
  faces were cached and converted. `support-coverage.json` records 242 scripts
  for twelve investigators.
- New engine support: skill values that depend on the cards in hand, a skill
  bonus until the end of the phase, a cost that depends on the hand, and
  campaign log entries from a player card.

## What each card does at the table

| Card                         | At the table                                                                                                                                               |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Harvey Walters**           | Once per round in the investigation phase, after an investigator at his location draws from their deck, they may draw 1 more. Elder sign: +1, draw 1 card. |
| **Vault of Knowledge**       | +2 hand size; after a successful investigation, exhaust: an investigator at his location draws 1.                                                          |
| **Thrice-Damned Curiosity**  | 1 damage for every 3 cards in his hand.                                                                                                                    |
| **Obsessive**                | Stays in the threat area. When his turn begins he discards a random non-weakness card, before his first action is paid for. Two actions discard it.        |
| **Arcane Enlightenment**     | +1 hand size and one more hand slot for a Tome.                                                                                                            |
| **Celaeno Fragments**        | +1 intellect at 5 cards in hand, +1 willpower at 10, +1 more intellect at 15.                                                                              |
| **Disc of Itzamna**          | When a non-Elite enemy spawns at his location, discard it to evade that enemy or deal it 2 damage.                                                         |
| **Encyclopedia**             | Action, exhaust and 1 secret: an investigator at his location gets +2 to a skill until the end of the phase.                                               |
| **Feed the Mind**            | Action, exhaust and 1 secret: intellect test (1); draw 1 card per point of success, up to 3.                                                               |
| **Forbidden Tome**           | Action, exhaust and 1 secret: draw 1 card. With 10 cards in hand and no secrets left he may discard it to record "you have translated the tome."           |
| **Higher Education**         | With 5 or more cards in hand: 1 resource for +1 willpower or +1 intellect.                                                                                 |
| **Laboratory Assistant**     | +2 hand size; draws 2 cards when it enters play.                                                                                                           |
| **Whitton Greene**           | +1 intellect while he controls a Tome or Relic; after he reveals a location, exhaust to search the top 6 cards for one.                                    |
| **Burning the Midnight Oil** | Gain 2 resources, then investigate.                                                                                                                        |
| **Cryptic Writings**         | Gain 2 resources; when drawn during his turn he may play it for free.                                                                                      |
| **Extensive Research**       | Costs 12, 1 less for each other card in hand; discovers 2 clues.                                                                                           |
| **Occult Invocation**        | Discard up to 2 cards; attack with intellect, +1 intellect and +1 damage for each.                                                                         |
| **Preposterous Sketches**    | Only with a clue on his location: draw 3 cards.                                                                                                            |
| **Deduction**                | 1 more clue on a successful investigation.                                                                                                                 |

## Rules decisions

- Whitton Greene reacts when Harvey reveals a location by moving there, not to
  locations an act puts into play.
- Extensive Research, like other cards here that only discover clues, needs a
  clue on the location.

## Independent review

A second reader compared every card with the engine. Its findings, corrected
with a test where they change play:

- Obsessive resolved after the first action was paid for and could discard
  the very card being played; turn-start effects now resolve first.
- Losing Arcane Enlightenment did not ask to make room for a third Tome.
- Forbidden Tome did not write to the campaign log.
- The hand showed Extensive Research at its printed cost.
- Harvey's reaction was offered for an investigator who had just been
  defeated.

## Verification

`tests/harvey-walters.test.ts` (24 tests) quotes each card. The bots play
Harvey alone, in pairs and in the Seeker team; the invariants know the
Arcane Enlightenment Tome slot.
