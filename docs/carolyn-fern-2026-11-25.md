# Carolyn Fern, the seventh playable investigator — 25 November 2026

Carolyn Fern is the second investigator added from outside the core set. She
is a Seeker with her own released deck, so the Seeker class team at setup is
now a full table: Joe Diamond, Carolyn Fern and Trish Scarborough.

## What was added

- The **Carolyn Fern investigator deck** as released: Carolyn Fern (60251),
  her signature asset Experimental Psychology (60252), her signature weakness
  Unbroken Web (60253), the supplied basic weakness Lethal Curiosity (60254)
  and two copies of each of the fifteen level 0 cards 60255–60269. The pack's
  upgrade cards are not scripted.
- `public/data/investigator-decks.json` now holds 38 definitions (Tommy
  Muldoon's and Carolyn Fern's), still copied from the catalog by
  `scripts/build-investigator-decks.mjs`. Twenty card faces were cached and
  converted. `support-coverage.json` records 145 scripts for seven
  investigators.

## Healing horror

Her deck is built on healing horror, so the engine now has one place where
horror is healed. Every heal that removes at least 1 horror lets the healer's
"after you heal horror" reactions answer: Carolyn's own ability, Private
Practice and Experimental Psychology. Healing that removes nothing triggers
nothing (Grimoire, "Heal"). The existing heals use it too: resting in the
Dormitories, Meat Cleaver, Isabelle Barnes's elder sign and Detective's
Intuition.

## What each card does at the table

| Card                        | At the table                                                                                                                                                                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Carolyn Fern**            | After she heals horror from an investigator or Ally asset she may discover 1 clue at her location, once per round. Elder sign: +1, and 1 horror is healed from an investigator at her location (she chooses if several are hurt).                                      |
| **Experimental Psychology** | One action, with attacks of opportunity: test intellect (2); success heals 1 horror from an investigator or Ally asset at her location. After she heals horror from an investigator she may exhaust it: that investigator gets +2 to their next skill test this round. |
| **Unbroken Web**            | Stays in the threat area. Whenever she would discover clues, the table asks whether to place that much horror on it instead; the clues stay on the location. At 4 horror it is discarded. While it stays she earns 2 fewer experience, also when she is eliminated.    |
| **Lethal Curiosity**        | Revealed when drawn: test willpower (4). For each point failed she takes 1 damage or places 1 of her clues on her location.                                                                                                                                            |
| **Dreamer's Chronicle**     | Investigate for 1 secret. The first card she commits gains a wild icon; a teammate's card does not. On success she may take 1 horror to discover 1 additional clue.                                                                                                    |
| **Occult Records**          | Fast, in any player window of her turn: 1 secret and exhaust to heal 2 horror from an investigator at her location, then test willpower (2); failure discards 1 random card from her hand.                                                                             |
| **Private Practice**        | Limit 1 per investigator. After she heals horror, exhaust: gain 1 resource.                                                                                                                                                                                            |
| **Psychology Student**      | When played she may heal 2 horror from an investigator or Ally asset at her location.                                                                                                                                                                                  |
| **Scroll of the Pharaohs**  | One action: 1 secret and exhaust to deal 1 horror to an investigator or Ally asset at her location. When its last secret is spent it is discarded, she draws 3 cards and the campaign log records "You have unearthed the secrets of the Pharaohs."                    |
| **University Archivist**    | A third hand slot that only a Tome may use. When it enters play she may search the top 6 cards for a Tome asset. If it leaves play while three hands are full, she discards an asset to make room.                                                                     |
| **Caustic Reaction**        | Fight with intellect +1; +1 damage while she controls 2 or more clues.                                                                                                                                                                                                 |
| **Unflappable**             | Evade with agility +2; on success with 2 or more clues she heals 1 horror. Trish Scarborough's evade action can pay for it.                                                                                                                                            |
| **Preposterous Sketches**   | Only while a clue is on her location: draw 3 cards.                                                                                                                                                                                                                    |
| **Psychoanalysis**          | She chooses an investigator at her location and reveals the top 3 cards of their deck. That investigator chooses: draw one and shuffle the rest in, or heal 2 horror (Carolyn is the healer) and put the cards back on top in the order they choose.                   |
| **De-Escalate**             | Parley, no attack of opportunity: heal horror equal to the chosen enemy's horror value.                                                                                                                                                                                |
| **Insidious Truths**        | She may discard up to 2 cards as an additional cost; each gives +2 combat and +1 damage to the attack.                                                                                                                                                                 |
| **Deduction**               | The core card's reprint.                                                                                                                                                                                                                                               |
| **Establish Motive**        | On success the performing investigator searches the top 6 cards of their deck for an Insight event and draws it.                                                                                                                                                       |
| **Literary Analysis**       | On success, 1 secret is replenished on a Tome asset at her location, never above its printed uses (Grimoire, "Replenish").                                                                                                                                             |

## Rules decisions

- **Unbroken Web is a reaction.** Reactions are optional, so the table asks
  each time. Its Forced experience penalty is the reason to use it.
- **Who heals.** "After you heal" belongs to the investigator whose effect
  heals. Psychoanalysis is Carolyn's card, so its heal is hers even though the
  other investigator chooses it.
- **Occult Records during a test.** "During your turn" includes the player
  windows of a skill test on her turn; its own test then waits for the first
  one to finish.

## Independent review

A second reader compared every card with the engine. It found no crash, stuck
decision or lost card, and four defects, each corrected with a test: Occult
Records' willpower test now resolves before the "after you heal" reactions
(the rest of an effect comes first, Grimoire "Effects"), and Psychoanalysis
puts the cards back before them; Occult Records can no longer be used when
nobody at her location has horror; replacing one University Archivist with
the second no longer discards a Tome; and the investigator who commits
Literary Analysis, not the one testing, chooses the Tome. One point is left as
printed: if the Scroll's last horror defeats the Archivist and she discards
the Scroll to make room, the Scroll is gone before its final draw.

## Verification

`tests/carolyn-fern.test.ts` quotes each card and checks it against a
one-token chaos bag. The bots play Carolyn alone, in pairs and in the Seeker
team; the invariants allow the Archivist's extra hand slot only for Tomes. The
collection and selection browser suites count seven playable investigators and
the three-member Seeker team.
