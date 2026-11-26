# Nathaniel Cho, the eleventh playable investigator — 26 November 2026

Upgrade cards from the investigator decks cannot be used here: Spreading
Flames has no deck upgrades with experience, so scripting them would change
nothing at the table. The catalog also holds the five 2019 Investigator Starter
Decks, which are playable as released. Nathaniel Cho is the first of them.

## What was added

- The **Nathaniel Cho starter deck** as released: Nathaniel Cho (60101), his
  signature asset Randall Cho (60102), his signature weakness Tommy Malloy
  (60103), the supplied basic weakness Self-Destructive (60104) and two copies
  of each of the fifteen level 0 cards 60105–60119. That is 33 cards.
- `public/data/investigator-decks.json` now holds 116 definitions; 20 card
  faces were cached and converted. `support-coverage.json` records 223 scripts
  for eleven investigators.
- **Class teams seat at most three.** The class's own investigators come
  first, then guests while seats remain. The Guardian team is now Daniela
  Reyes, Tommy Muldoon and Nathaniel Cho; Joe Diamond, who takes Guardian cards
  up to level 2, has no seat left. The other teams are unchanged.

## What each card does at the table

| Card                  | At the table                                                                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nathaniel Cho**     | When an event attack of his deals damage, 1 more, once per phase; used only when it adds damage. Elder sign: +1; after a successful attack he returns an event from his discard pile. |
| **Randall Cho**       | When he enters play: heal 3 damage, or play a Weapon asset from the deck or discard pile, paying its cost.                                                                            |
| **Tommy Malloy**      | Weakness enemy. Hunter; engages and hunts only Nathaniel; takes at most 1 damage at a time.                                                                                           |
| **Self-Destructive**  | Stays in the threat area. Each time Nathaniel damages an enemy he takes 1 damage. Two actions discard it.                                                                             |
| **Boxing Gloves**     | +1 combat while fighting; after he defeats an enemy, exhaust to search the top 6 cards for a Spirit event.                                                                            |
| **Flesh Ward**        | When an enemy attack deals him damage or horror, exhaust and spend 1 charge to cancel 1 of it.                                                                                        |
| **Grete Wagner**      | +1 combat; after he defeats an enemy, exhaust and 1 damage on her to discover 1 clue.                                                                                                 |
| **Physical Training** | 1 resource: +1 willpower or +1 combat for the test.                                                                                                                                   |
| **Relentless**        | When he deals excess damage, exhaust to keep it on Relentless; Fast: discard it for that many resources.                                                                              |
| **Safeguard**         | After another investigator moves away from his location, exhaust to follow.                                                                                                           |
| **Clean Them Out**    | Gain 2 resources, then attack.                                                                                                                                                        |
| **Counterpunch**      | After an enemy attacks him, even a cancelled attack: attack that enemy.                                                                                                               |
| **Dodge**             | 1 resource, when an enemy attacks an investigator at his location: cancel that attack.                                                                                                |
| **"Get over here!"**  | A non-Elite enemy here or at a connecting location moves to him, engages him, and he attacks it.                                                                                      |
| **Glory**             | 1 resource, after he defeats an enemy: draw 2 cards.                                                                                                                                  |
| **Monster Slayer**    | Attack for +1 damage.                                                                                                                                                                 |
| **One-Two Punch**     | Attack with +1 combat; after a success he may attack again with +2 combat and +1 damage.                                                                                              |
| **Stand Together**    | He and another investigator at his location gain 2 resources each.                                                                                                                    |
| **Vicious Blow**      | +1 damage on a successful attack.                                                                                                                                                     |

## Independent review

A second reader compared every card with the engine. Its findings, corrected
with a test:

- Counterpunch was not offered after Dodge cancelled the attack ("even if that
  attack was canceled").
- Two Relentless could both keep the same excess damage, doubling the
  resources; the excess now goes on one.
- Nathaniel's bonus used up its once-per-phase limit on attacks where it added
  nothing; it is now taken only when it adds damage.
- A second copy of Glory or Counterpunch could not answer the same trigger.
- The class team wording no longer promises every investigator who uses a
  class's cards.

One known difference is kept: One-Two Punch is in the discard pile while its
second attack resolves.

## Verification

`tests/nathaniel-cho.test.ts` (24 tests) quotes each card. The bots play
Nathaniel alone, in pairs and in the Guardian team. The selection browser
suite checks the three-Guardian team on desktop and on a phone.
