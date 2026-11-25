# André Patel, the eighth playable investigator — 25 November 2026

André Patel is a Rogue with his own released deck, so the Rogue class team at
setup is now a full table: Trish Scarborough, André Patel and Dexter Drake.

## What was added

- The **André Patel investigator deck** as released: André Patel (60351), his
  three signature skills Know the Exit, Know the Line and Know the Scene
  (60352–60354), his signature weakness Weight of the World (60355), the
  supplied basic weakness Unaware (60356) and two copies of each of the
  fifteen level 0 cards 60357–60371. That is 35 cards. The pack's upgrade
  cards are not scripted.
- `public/data/investigator-decks.json` now holds 59 definitions; 22 card
  faces were cached and converted. `support-coverage.json` records 166 scripts
  for eight investigators.
- New engine support: an investigator taking more than three actions in a
  turn (saves accept up to six), aloof enemies, X costs, assets with renown and
  rumors, commitments that cost or pay resources, and a reaction "when you
  would succeed".

## What each card does at the table

| Card                        | At the table                                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **André Patel**             | After he succeeds at a test by 2 or more during his turn he may take an additional action this turn, once per round. Elder sign: +2, and he gains 1 resource.                            |
| **Know the Exit**           | Two more wild icons on an attack or an evasion.                                                                                                                                          |
| **Know the Line**           | Two more wild icons on a test on a scenario card: against a location or an encounter enemy, or started by an encounter card or the agenda.                                               |
| **Know the Scene**          | Two more wild icons on an investigation or a parley.                                                                                                                                     |
| **Weight of the World**     | Stays in the threat area. When he fails a test he takes 1 horror and it is shuffled back into his deck.                                                                                  |
| **Unaware**                 | Stays in the threat area. The first time he fails a test on his turn he draws the top encounter card; if it is an enemy, Unaware is discarded.                                           |
| **Center Stage**            | Fast, during one of his tests: 1 renown and exhaust for +1 for each action he has spent this round. Discarded with its last renown.                                                      |
| **Fame**                    | One action, a Parley with no attack of opportunity, while an enemy is at his location: 1 renown for 2 resources. Discarded with its last renown.                                         |
| **The Grapevine**           | One action, a Parley: 1 rumor and exhaust to move along the shortest path to an enemy at a revealed location up to 2 connections away and engage it. Discarded with its last rumor.      |
| **Extravagant Ring**        | When he would succeed at a test: 1 renown and exhaust for +2, which can turn a success by 1 into a success by 3.                                                                         |
| **Lockpicks**               | Investigate with intellect plus agility; discarded unless he succeeds by 2 or more.                                                                                                      |
| **Marcus Sengstacke**       | One more resource in each upkeep; 1 horror on Marcus after each test André fails.                                                                                                        |
| **Polished Cane**           | Fight with combat plus agility; after a success by 2 or more against a non-Elite enemy he may exhaust it to evade that enemy.                                                            |
| **Clean Sweep**             | Investigate with +2; if he discovers the last clue he may move to a connecting location.                                                                                                 |
| **Pay Your Dues**           | Cost X, a Parley: X is the remaining health of the chosen non-Elite enemy at his location. It disengages from everyone and is aloof until the end of the round, and he discovers 1 clue. |
| **Quick Exit**              | Evade with +2; after a success by 2 or more a non-Elite enemy does not ready in the next upkeep. Trish's evade action can pay for it.                                                    |
| **A Sudden Fall**           | Fight with +2; +1 damage against an exhausted enemy.                                                                                                                                     |
| **Right Under Their Noses** | After he evades an enemy with a test: 2 resources to discover 1 clue at his location, or at a revealed connecting location after a success by 2 or more.                                 |
| **Easy Street**             | Only on his own test, one per test: one more wild icon for every 3 resources he has, up to three.                                                                                        |
| **Out the Door**            | When committed the performing investigator gains 2 resources; if the test fails they lose 2. It cannot be taken back.                                                                    |
| **“Watch this!”**           | Only on his own test: he spends up to 3 resources when committing it; after a success by 1 or more he gains twice that many. It cannot be taken back.                                    |

## Rules decisions

- **Aloof.** "An investigator cannot attack an aloof enemy while that enemy is
  not engaged" and it "does not automatically engage". Pay Your Dues is the
  only source in this scenario; the engage action still works on it.
- **Scenario cards.** The Grimoire counts locations, acts, agendas, enemies
  and treacheries from the encounter deck as scenario cards. Player weaknesses
  such as the Black Chamber Operative are player cards.
- **More actions.** André's additional action is added to his remaining
  actions for this turn.

## Bots and independent review

The bots found that an enemy whose aloof ended at the start of a round stayed
ready beside an investigator without engaging; it now engages at once. A
second reader then compared every card with the engine. It confirmed that
finding and two more, each corrected with a test: Out the Door could take
resources below 0 when another result had already spent them (every loss of
resources now stops at 0), and Tommy Muldoon's Becky could not use "ignores
the aloof keyword" against an enemy made aloof by Pay Your Dues (she now
exhausts to attack it).

## Verification

`tests/andre-patel.test.ts` quotes each card and checks it against a
one-token chaos bag. The bots play André alone, in pairs and in the Rogue team;
the invariants accept an aloof enemy standing unengaged beside an
investigator. The collection and selection browser suites count eight playable
investigators and the three-member Rogue team.
