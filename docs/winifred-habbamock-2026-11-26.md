# Winifred Habbamock, the thirteenth playable investigator — 26 November 2026

Winifred Habbamock is the third of the 2019 Investigator Starter Decks to
become playable. The Rogue team is now three Rogues: Trish Scarborough, André
Patel and Winifred Habbamock; Dexter Drake, who takes Rogue cards up to level
2, has no seat left.

## What was added

- The **Winifred Habbamock starter deck** as released: Winifred Habbamock
  (60301), her signature skill Anything You Can Do, Better (60302), her
  signature weakness Arrogance (60303), the supplied basic weakness Reckless
  (60304) and two copies of each of the fifteen level 0 cards 60305–60319.
  That is 33 cards.
- `public/data/investigator-decks.json` now holds 154 definitions; 20 card
  faces were cached and converted. `support-coverage.json` records 261 scripts
  for thirteen investigators.
- New engine support: a weakness committed by force with a negative value,
  cards that return to hand after a test, cards committed from the deck and
  locked in, weapons that exhaust, and boosts that cost 2 resources.

## What each card does at the table

| Card                            | At the table                                                                                                                                                                |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Winifred Habbamock**          | Fast, once per test: with 2 different non-weakness cards of hers committed, draw 1 card. Elder sign: +1; after a success, 1 committed card back to hand for every 2 points. |
| **Anything You Can Do, Better** | Six wild icons, only on her own test.                                                                                                                                       |
| **Arrogance**                   | Committed by force to each test she performs, when the test opens; subtracts 1; back to hand after a success.                                                               |
| **Reckless**                    | Only alone on her own test, and nothing else may join it; back to hand after a failure; at the end of her turn in hand it costs 2 resources.                                |
| **Lockpicks**                   | André Patel's card again: investigate adding agility; discarded unless she succeeds by 2.                                                                                   |
| **Mauser C96**                  | Exhaust and 1 ammo: fight with +1 combat and +1 damage; after a success by 2, ready it or gain 1 resource.                                                                  |
| **Switchblade**                 | Fast asset; fight, +1 damage after a success by 2.                                                                                                                          |
| **Lucky Cigarette Case**        | After a success by 2, exhaust to draw 1 card.                                                                                                                               |
| **Lonnie Ritter**               | +1 combat; Fast, exhaust and 1 resource: heal 1 damage from an Item at her location and 1 horror from Lonnie.                                                               |
| **Leather Jacket**              | Fast Body asset with 2 health.                                                                                                                                              |
| **Streetwise**                  | 2 resources: +2 intellect or +2 agility for the test.                                                                                                                       |
| **Cheap Shot**                  | Attack adding agility; after a success by 2 the enemy is evaded.                                                                                                            |
| **Daring Maneuver**             | When she would succeed: +2.                                                                                                                                                 |
| **Slip Away**                   | Evade adding intellect; after a success by 2 a non-Elite enemy does not ready next upkeep.                                                                                  |
| **Pilfer**                      | Investigate with agility; 2 more clues on a success.                                                                                                                        |
| **Sneak By**                    | Gain 2 resources, then evade.                                                                                                                                               |
| **Nimble**                      | After a success, move once per point, up to 3 times.                                                                                                                        |
| **Daredevil**                   | Discards from her deck until a Rogue skill she can commit, commits it (it cannot be taken back), and shuffles weaknesses back.                                              |
| **Opportunist**                 | One wild icon on her own test; back to hand after a success by 3.                                                                                                           |

## Rules decisions

- Pilfer, like other cards here that only discover clues, needs a clue on the
  location.
- Nimble moves the investigator performing the test.
- Daredevil stops when the deck runs out; it does not reshuffle.

## Independent review

A second reader compared every card with the engine. Its findings, corrected
with a test:

- Reckless never appeared among the cards that could be committed, so it could
  not be cleared; it is now listed when it can be committed. Arrogance is shown
  while committed.
- Arrogance placed on a test that was only queued made the save invalid; it is
  now committed when the test opens.
- Daredevil and the card it found could be taken back, drawing from the deck
  or digging again; both are locked in.
- Daredevil on a teammate's test could stop on a skill she may commit only to
  her own.
- Lonnie Ritter wrongly needed a damaged Item; Streetwise ignored an added
  skill; a second Daring Maneuver was not offered.

## Verification

`tests/winifred-habbamock.test.ts` (25 tests) quotes each card. The bots play
Winifred alone, in pairs and in the Rogue team.
