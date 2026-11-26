# Experience and upgrade cards — 26 November 2026

After Spreading Flames the resolution page lets each investigator spend the
experience they earned on the upgrade cards of their own released deck. The
next game of Spreading Flames is then played with the upgraded decks. This
makes the upgrade cards of the investigator decks playable, pack by pack.

## How experience is spent

- An upgrade replaces its lower level copy of the same card and costs the
  difference in level (at least 1); an Exceptional card costs twice as much. A new card replaces a level 0 card the
  player chooses and costs its level. The deck always keeps its size.
- Signatures and weaknesses never leave a deck; at most two copies of a title,
  and never more copies than the pack holds.
- Unspent experience is kept for the next game. Experience is credited once
  per game, even if the resolution page is opened again.
- Campaign decks are kept on the device and checked when a game starts and
  when a save is loaded.
- **Permanent** cards (Arcane Experience) begin the game in play and do not
  count toward the deck size: buying one adds it without replacing a card.
- **Researched** cards can be bought only once the campaign log holds the
  entry their card names. That entry is kept with the investigator's deck for
  later games.

## Scripted packs

| Investigator      | Upgrade cards                                                 |
| ----------------- | ------------------------------------------------------------- |
| Tommy Muldoon     | all 13 (60170–60182), see the Tommy Muldoon commit of 26 Nov. |
| Carolyn Fern      | all 13 (60270–60282), below                                   |
| André Patel       | all 13 (60372–60384), below                                   |
| Marie Lambeau     | all 14 (60470–60483), below                                   |
| Miguel de la Cruz | all 13 (60570–60582), below                                   |
| the other seven   | not yet                                                       |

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

## André Patel's upgrade cards

The pack holds one copy each of the Exceptional relics (The Black Fan, The Red
Clock) and two of every other upgrade.

| Card                            | At the table                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lockpicks (1)**               | Investigate adding agility to intellect; unless he succeeds by 2 it loses 1 of its 3 supplies instead of being discarded. Discarded with its last supply.             |
| **Out the Door (1)**            | Gains 4 resources when committed (it cannot be taken back); loses 4 if the test fails.                                                                                |
| **The Grapevine (2)**           | Reaches an enemy up to 3 connections away, moves there, engages it and draws 1 card.                                                                                  |
| **Marcus Sengstacke (2)**       | 1 additional resource in upkeep; 1 horror on Marcus after André fails. Shares the unique title with the level 0 Marcus.                                               |
| **Clean Sweep (2)**             | Investigate with agility plus intellect; after the test, success or not, he may move to a connecting location.                                                        |
| **Quick Exit (2)**              | Evade with agility plus willpower; on any success a non-Elite enemy does not ready in the next upkeep.                                                                |
| **A Sudden Fall (2)**           | Fight with agility plus combat; +2 damage against an exhausted enemy.                                                                                                 |
| **The Black Fan (3)**           | With 10+ resources +1 health and sanity; with 15+ one additional action on his turn; with 20+ +1 to each skill.                                                       |
| **Silver Tongue (3)**           | Starting. 1 resource: +1 intellect or agility, +2 on an evasion or parley.                                                                                            |
| **Well Connected (3)**          | Fast during a test: exhaust for +1 skill value per 4 resources. Fast: 2 resources ready it, once per round.                                                           |
| **Right Under Their Noses (3)** | After a successful evasion, 2 resources: 1 clue at his location, and after a success by 2 or more 1 at a connecting location as well.                                 |
| **Contingency (3)**             | Committed to a test against an enemy: after the reveal, 3 resources cancel the tokens and reveal again, as often as he pays.                                          |
| **The Red Clock (5)**           | When his turn begins he may take its charges as resources, then 1 charge is placed: at 1 charge +4 to his next test, at 2 up to 3 moves, at 3 two additional actions. |

### Rules decisions

- **The Black Fan.** Health and sanity follow the resources at once: falling
  below 10 with 7 damage defeats André. The additional action is given once
  per turn, as soon as he has 15 resources on his turn.
- **The Red Clock.** It resolves before the first action of his turn, like
  other "when your turn begins" effects; he then chooses that action again.
  The +4 applies to his next skill test, whenever it comes.
- **Contingency** cancels every token revealed together, as Sacrificial Doll
  does, and pays with the resources of whoever committed it. Under Dark Future
  a symbol token cannot be canceled.
- **Right Under Their Noses.** With both levels in hand, one choice offers the
  plays of both.

### Independent review of André's cards

A second reader compared every card with the engine and played 600 bot games
with fully upgraded André decks. It found, all corrected with tests:

- With the Black Fan, a card paid for before the first action could lower
  André's health and defeat him in the middle of paying for that action,
  leaving a negative action count. The turn start now only grants the
  additional action; the defeat check follows the payment.
- Ending the turn as the first input resolved The Red Clock after the turn
  had ended, losing its 2 additional actions. It now resolves first, as with
  an action.
- Contingency was never offered after Sacrificial Doll; it now is.
- Smaller points: Dark Future and Nihilism also apply to the investigator who
  pays for Contingency, and The Red Clock's +4 is not given again on a retest.

## Marie Lambeau's upgrade cards

The pack holds one Dread Curse of Azathoth (Exceptional) and one Arcane
Experience (Limit 1 per deck), and two of every other upgrade.

| Card                            | At the table                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Ceremonial Robes (1)**        | The first Spell or Ritual card she plays each round costs 1 less.                                                                                            |
| **Eldritch Whispers (1)**       | After a symbol token on the test, she places up to 2 charges or 2 secrets (one kind) among her assets.                                                       |
| **Blood Ward (2)**              | In the attack window, 1 resource: cancel a non-Elite enemy's attack on an investigator at her location and heal 2 of that investigator's damage.             |
| **Retribution (2)**             | In the attack window, 2 resources: she takes the attack's damage and horror and deals 1 damage per point to enemies at her location.                         |
| **Dread Curse of Azathoth (3)** | Action: 1 doom on it to fight with willpower +2 for 2 damage. A kill removes 1 doom; a skull or elder thing removes all. Its doom counts toward the agenda.  |
| **Ritual Dagger (3)**           | Fight adding willpower to combat. After she plays a Spell event, 1 damage and exhaust: the event is shuffled into her deck instead of being discarded.       |
| **Spiritual Intuition (3)**     | Starting. 1 resource: +1 willpower or combat, +2 on a test of a Spell or Ritual card.                                                                        |
| **Blood Curse (3)**             | Five wild icons. After a success she deals 1 damage to a card with health at her location.                                                                   |
| **Arcane Experience (4)**       | Permanent: begins the game in play. A third arcane slot.                                                                                                     |
| **Jim Culver (4)**              | +1 willpower. After she takes damage or horror, exhaust: draw 1 card and gain 1 resource.                                                                    |
| **Ultimate Sacrifice (4)**      | When the investigation phase ends: every investigator takes another investigation phase; at its end Marie is defeated with 1 physical trauma. Once per game. |
| **Second Sight (5)**            | Investigate with willpower +2; on success a charge discovers 1 more clue here or 1 at a connecting location.                                                 |
| **Shadowmeld (5)**              | Evade with willpower +2; on success a charge moves her to a location up to 2 connections away.                                                               |
| **Bend Blood (5)**              | Fight with willpower +3 for 2 damage; on success 1 damage to each other enemy here. Each enemy it damaged cannot attack her for the rest of the round.       |

### Rules decisions

- **Retribution** uses the attacking enemy's printed damage and horror; she may
  assign them to her own assets as usual. Enemies immune to player card effects
  cannot take its damage.
- **Ultimate Sacrifice.** Round limits stay used during the repeated phase,
  because it is the same round.
- **Ritual Dagger** is also offered for Spell events played in a reaction
  window (Blood Ward, Retribution, Ultimate Sacrifice).

### Independent review of Marie's cards

A second reader compared every card with the engine and played 250 bot games
with fully upgraded Marie decks. It found nine rules errors, all corrected
with tests:

- **Exceptional** cards cost their level in experience instead of twice their
  level. Dread Curse of Azathoth now costs 6; André's Black Fan 6 and Red
  Clock 10.
- A Permanent card could be chosen for the Hellhound's discard. Permanent
  cards are never offered.
- Ritual Dagger was missing when Marie played Retribution or Ultimate
  Sacrifice for another investigator, and after Hypnotic Gaze.
- Ceremonial Robes did not discount Spells played in the attack window.
- Ultimate Sacrifice kept the first phase's "once per phase" and per-turn
  limits and skipped the window before the first turn.
- Blood Curse (0) and Blood Curse (3) could both be committed to one test;
  "Max 1 committed" now compares titles.
- Retribution canceled the attack. Now the attack still happens and Marie
  takes its damage and horror, so reactions to the attack still occur.
- Retribution against a lone enemy dealt one hit instead of 1 damage per
  point.

## Miguel de la Cruz's upgrade cards

| Card                        | At the table                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Extra Rations (1)**       | Fast: 1 supply and exhaust to heal 1 damage from Miguel or an Ally he controls. Discarded with its last supply.                                     |
| **Field Dressing (1)**      | After a Creature or Monster enemy at his location is defeated, 2 resources: heal up to 3 damage among investigators and Allies there.               |
| **Rough (1)**               | One wild icon more for every 2 damage on its owner, rounded up.                                                                                     |
| **Canteen (2)**             | Fast: 1 supply and exhaust to heal 2 horror.                                                                                                        |
| **Hunter's Instinct (2)**   | After he engages an enemy, 1 supply and exhaust: a level 0–2 event from his discard pile to his hand.                                               |
| **Winchester Model 52 (2)** | Fight for 1 ammo at combat +3 for 2 damage; or discard it to fight at +3 and evade the enemy on success. Neither provokes an attack of opportunity. |
| **Guerrilla Tactics (2)**   | Fight or evade at +2, also an enemy at a connecting location; on success 1 more damage to that enemy.                                               |
| **Respite (2)**             | Only with no enemy at his location: up to 3 level 0 events or skills from his discard pile shuffled into his deck, then draw 1.                     |
| **Rope Trap (2)**           | Attached Trap: when an enemy enters, exhaust to deal 1 damage, then a token is revealed; a skull or auto-fail discards the trap.                    |
| **Levelheaded (3)**         | Starting. 1 resource: +1 willpower or agility, +2 on a test against a scenario card.                                                                |
| **Longbow (3)**             | 1 arrow: fight at agility +2 for 3 damage, ignoring aloof. Action: replenish its arrow.                                                             |
| **Makeshift Bomb (3)**      | Attached Trap: after an enemy or investigator enters, discard it to deal 3 damage to each enemy and investigator there.                             |
| **Timely Intervention (3)** | Three wild icons; may be committed after the tokens are revealed on his own test.                                                                   |

### Independent review of Miguel's cards

A second reader compared every card with the engine and played 470 bot games
with fully upgraded Miguel decks, counting that every new card was used. It
found, all corrected with tests:

- Field Dressing, Miguel's first event played from a reaction window, did not
  offer his Knapsack's draw.
- Makeshift Bomb let "after defeated" reactions (Field Dressing, Bounty)
  resolve before the investigators took its 3 damage. All of its damage now
  comes first.
- Smaller points: the Bomb was offered once per entering enemy and once for
  the investigator in a single move (now once); a used Rope Trap or a
  discarded Bomb could still be listed; a Longbow retest against an aloof
  enemy was refused; the Timely Intervention button showed for a second copy.

## Verification

`tests/carolyn-upgrades.test.ts`, `tests/andre-upgrades.test.ts`,
`tests/marie-upgrades.test.ts` and `tests/miguel-upgrades.test.ts` quote each
card. The bots buy upgrades in
every other game and have unlocked the Researched cards in half of those.
