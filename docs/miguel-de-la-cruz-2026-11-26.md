# Miguel de la Cruz, the tenth playable investigator — 26 November 2026

Miguel de la Cruz is a Survivor with his own released deck, so the Survivor
class team at setup is now a full table: Isabelle Barnes, Miguel de la Cruz and
Daniela Reyes. With him every investigator of the five Chapter Two investigator
decks can be played.

## What was added

- The **Miguel de la Cruz investigator deck** as released: Miguel de la Cruz
  (60551), his signature asset Miguel's Knapsack (60552), his signature
  weakness Feline Hybrid (60553), the supplied basic weakness Blood Drinker
  (60554) and two copies of each of the fifteen level 0 cards 60555–60569.
  That is 33 cards. The pack's upgrade cards are not scripted.
- `public/data/investigator-decks.json` now holds 97 definitions; 20 card
  faces were cached and converted. `support-coverage.json` records 204 scripts
  for ten investigators.
- New engine support: player events attached to locations (saved with their
  owner and shown on the table), reactions when an enemy enters a location,
  the elusive keyword, "Prey (X only)" for any enemy, immunity to player card
  effects, "attempt that skill test again", and supplies spent as resources.

## What each card does at the table

| Card                  | At the table                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Miguel de la Cruz** | One additional action each turn that can only play an event (it still provokes attacks of opportunity). Elder sign: +1; he may return a Trick or Trap card from his discard pile. |
| **Miguel's Knapsack** | When he plays an event, exhaust to draw 1 card, or to attach a Trap or Hidden Shelter to a connecting location instead of his own.                                                |
| **Feline Hybrid**     | Weakness enemy. Elusive, Hunter; engages and hunts only Miguel. Immune to player card effects: events, Traps that affect enemies and extra damage cannot touch it.                |
| **Blood Drinker**     | Weakness enemy. Hunter, Retaliate; after it attacks it heals 1 damage.                                                                                                            |
| **Daniel Jameson**    | +1 agility. After a failed attack or evasion, exhaust to attempt the test again with +1, if the enemy is still a legal target.                                                    |
| **Hunting Dog**       | When an enemy enters play elsewhere, exhaust to move once toward it.                                                                                                              |
| **Loner**             | Fast, on his turn: exhaust to move to a connecting location with no investigators and no enemies.                                                                                 |
| **Old Compass**       | Investigate with 1 less shroud; after a failure, exhaust to attempt it again.                                                                                                     |
| **Pocketknife**       | Fight with combat or agility at +1; exhaust for 1 resource when the attack defeats the enemy.                                                                                     |
| **Rabbit's Foot**     | After he fails a test, exhaust to draw 1 card.                                                                                                                                    |
| **Same Old Thing**    | 5 supplies spent as resources for events played by anyone at its location. Discarded with its last supply.                                                                        |
| **Decoy Trap**        | Attached to a location. When an enemy enters it, Miguel may exhaust it from anywhere to evade that enemy (intellect or agility, +1), then discard it to move there.               |
| **Glassing**          | Attached. When an enemy enters, he may investigate that location (intellect or agility, +1) and discard it for 1 more clue.                                                       |
| **Guerrilla Tactics** | Fight with combat or evade with agility at +1, also against an enemy at a connecting location.                                                                                    |
| **Hidden Shelter**    | Attached. When the round ends each investigator there may draw, gain 1 resource, heal 1 damage or heal 1 horror. Discarded when an enemy enters.                                  |
| **Lie in Wait**       | Attached. When an enemy enters, he may attack it (combat or agility, +1) and discard it for +1 damage.                                                                            |
| **Stalk Prey**        | Draws an enemy from the top 9 encounter cards, then 1 card and 1 clue; he may move once toward that enemy.                                                                        |
| **Do-or-Die**         | After a success its owner returns a Survivor asset or event from their discard pile to hand.                                                                                      |
| **On the Brink**      | One wild icon; if the test fails, the other committed cards return to their owners' hands.                                                                                        |

## Rules decisions

- **Immune to player card effects.** Basic attacks and evasions, and attacks
  with an asset, still work against Feline Hybrid, but it takes only the
  attack's 1 damage. Events, Restrained, Pay Your Dues, Spiritual Charm,
  "Make 'em sing", Decoy Trap, Lie in Wait, the Wrench, Service Revolver,
  Daniela's counterattack, automatic evasions and "does not ready" cannot
  target or affect it. Glassing, which only investigates, still triggers.
- **Elusive.** After it attacks, or is attacked while ready, it moves to a
  connecting location with no investigators and exhausts. With nowhere to go
  it only exhausts.
- **Miguel's Knapsack** plays only the attach events at a connecting location;
  for every other event it offers the card draw.
- **Same Old Thing** supplies pay before resources, without a choice, and also
  pay for events played in reaction windows.
- **Elimination.** Cards Miguel attached to locations leave the game with him.

## Independent review

A second reader compared every card with the engine and found ten problems.
All are corrected, most with a test:

- Hidden Shelter's choice came after the next round had begun; it now comes
  when the round ends, and only while the Shelter is still there.
- Miguel's additional action never provoked attacks of opportunity.
- Daniel Jameson could retry an attack against an elusive enemy that had
  slipped away; retests now come after the attack resolves and check the
  target.
- Glassing ignored an immune enemy; immunity also had gaps (weapon extra
  damage, Service Revolver, Daniela, Wrench, automatic evasions, Quick Exit).
- Elusive now checks that the enemy is still ready.
- Knapsack can place a Trap at a connecting location when Miguel's own
  location already has one.
- Attached cards stayed on the table after Miguel was eliminated.
- Same Old Thing now also pays in reaction windows.
- Traps, which are Fast without a turn restriction, can be played in any
  player window.

## Verification

`tests/miguel-de-la-cruz.test.ts` (29 tests) quotes each card. The bots play
Miguel alone, in pairs and in the Survivor team; the invariants count attached
cards and know that Feline Hybrid engages only Miguel. The collection browser
suite counts ten playable investigators.
