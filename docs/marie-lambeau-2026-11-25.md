# Marie Lambeau, the ninth playable investigator — 25 November 2026

Marie Lambeau is a Mystic with her own released deck, so the Mystic class team
at setup is now a full table: Dexter Drake, Marie Lambeau and Isabelle Barnes.

## What was added

- The **Marie Lambeau investigator deck** as released: Marie Lambeau (60451),
  her signature asset Grand-Mère's Charm (60452), her signature weakness Called
  to Guinée (60453), the supplied basic weakness Hemophobia (60454) and two
  copies of each of the fifteen level 0 cards 60455–60469. That is 33 cards.
  The pack's upgrade cards are not scripted.
- `public/data/investigator-decks.json` now holds 78 definitions; 20 card
  faces were cached and converted. `support-coverage.json` records 185 scripts
  for nine investigators.
- New engine support: one healing helper that every damage heal on an
  investigator goes through (Called to Guinée forbids it), a chaos token chain
  that can be cancelled and drawn again (Sacrificial Doll), a hand slot that
  depends on remaining health, assets put into play until the round ends,
  commitments that spend charges, and offerings as a kind of uses.

## What each card does at the table

| Card                     | At the table                                                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Marie Lambeau**        | After damage is placed on her she may draw 2 cards and discard 1 of those two, once per phase. Elder sign: +0; if she succeeds she heals 1 damage.                            |
| **Grand-Mère's Charm**   | Fast, in any player window: 1 direct damage on Marie and exhaust to replenish 1 charge on an asset at her location, never above its printed charges.                          |
| **Called to Guinée**     | Stays in the threat area. Marie cannot heal damage (horror still heals). One action and 3 discarded cards from her hand discard it.                                           |
| **Hemophobia**           | Stays in the threat area. The first time each round an investigator at her location takes damage, she takes 1 horror. Two actions discard it.                                 |
| **Arcane Initiate**      | Enters play with 1 doom, which counts towards the agenda. Fast: exhaust to search the top 3 cards of her deck for a Spell and draw it.                                        |
| **Offering Bowl**        | Fast: 1 offering and exhaust to take 1 damage and gain 2 resources. Discarded with its last offering.                                                                         |
| **Bloodstone**           | +1 willpower.                                                                                                                                                                 |
| **Sacrificial Doll**     | Takes no hand slot while she has 3 or fewer remaining health. After a non-auto-fail token: 1 damage and exhaust to cancel it and reveal until a symbol token, which resolves. |
| **Cosmic Flame**         | The core card's reprint: fight with willpower, spend a charge for +1 damage, a skull costs a charge.                                                                          |
| **Second Sight**         | The core card's reprint: investigate with willpower, spend a charge for 1 more clue, a cultist costs a charge.                                                                |
| **Shadowmeld**           | Evade with willpower. After a success she may spend 1 charge to move to a connecting location. A tablet costs a charge, or 1 action and the card when it has none.            |
| **Consume Life**         | Fight with willpower for +1 damage. If the attack defeats the enemy she heals 1 damage from an investigator or Ally at her location.                                          |
| **Favor of Baalshandor** | Costs 1 damage, then plays a Spell or Ritual asset from her hand at 3 less. No attack of opportunity.                                                                         |
| **Infuse Life**          | Heals 3 damage, one at a time, among investigators and Ally assets at her location.                                                                                           |
| **Mirror Form**          | Fast, on her turn: a Spell or Charm asset from her hand enters play for free and is shuffled into her deck when the round ends.                                               |
| **Spiritual Charm**      | A Parley: a non-Elite enemy at her location or a connecting one moves to her and engages her; she gains its damage plus horror in resources.                                  |
| **Blood Curse**          | Four wild icons, one per test; after a success its owner takes 1 direct damage.                                                                                               |
| **Cosmic Guidance**      | After a success the performing investigator heals 1 damage.                                                                                                                   |
| **Torrent of Power**     | When committed its owner spends up to 3 charges from their assets; each adds a willpower and a wild icon. It cannot be taken back.                                            |

## Rules decisions

- **Called to Guinée.** Moving damage away with Lucky Charm is not healing and
  still works. Its action is used by Marie, discarding from her own hand.
- **Sacrificial Doll.** Every token revealed for the test is cancelled, so a
  tablet that led to another draw is cancelled with the token it revealed.
  Number tokens drawn while looking for a symbol are ignored. The 1 damage may
  be assigned to the Doll itself, as for any damage that is not direct.
- **Once per phase.** Marie's limit is kept per phase of the round and reset
  with the other round limits.

## Independent review

A second reader compared every card with the engine. Its findings, each
corrected with a test:

- Marie's reaction ran by itself; it is now offered with a Decline, and
  declining keeps the once-per-phase limit for a later damage.
- Under Called to Guinée, Bandages and Detective's Intuition still offered to
  heal damage that cannot be healed, spending a supply for nothing. Both now
  ask whether the investigator may heal damage.
- Mirror Form remembered the card by its id, so a copy that left play and was
  played again normally in the same round would also have been shuffled
  away. The mark now sits on the card in play and leaves with it.

One reading is kept: when a tablet leads to an auto-fail, Sacrificial Doll is
not offered, because the token that decides the test is the auto-fail.

## Verification

`tests/marie-lambeau.test.ts` quotes each card and checks it against small
chaos bags. The bots play Marie alone, in pairs and in the Mystic team; the
invariants accept a third hand asset beside a Sacrificial Doll at 3 or fewer
remaining health. The collection and selection browser suites count nine
playable investigators and the three-member Mystic team.
