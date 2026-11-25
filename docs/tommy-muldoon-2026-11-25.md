# Tommy Muldoon, the sixth playable investigator — 25 November 2026

The browser game played Spreading Flames with the five investigators of the
2026 core set. Each has a different class, so the setup option **Or play a
whole class** could only seat a class's own investigator and the one who takes
its cards as a second class. Tommy Muldoon is the first investigator added
from outside the core set. He is a Guardian with his own released deck, and
the Guardian class team is now a full table: Daniela Reyes, Tommy Muldoon and
Joe Diamond.

## What was added

- The **Tommy Muldoon investigator deck** as released: Tommy Muldoon (60151),
  his signature asset Becky (60152), his signature weakness Loose Cannon
  (60153), the supplied basic weakness Overconfident (60154) and two copies of
  each of the fifteen level 0 cards 60155–60169. That is 33 cards, the same
  size as the core starter lists. The thirteen upgrade cards in the same pack
  (60170–60182) are not scripted; the browser game has no deck upgrades yet.
- `public/data/investigator-decks.json` holds those 19 definitions, copied by
  `scripts/build-investigator-decks.mjs` from the imported catalog at revision
  `6ffcc6fe9ed6ed322efacbd0f0372b82e45415a1`. Its provenance and SHA-256 are in
  `investigator-decks-source.json`. Like the Core snapshot, the file changes
  only when that script is run on purpose: `tests/script-support.test.ts`
  fails if a later catalog import alters one of these cards before its script
  has been reviewed.
- The 19 card faces and the reverse of the investigator card are cached in
  `art-source/cards/` and served as WebP like the core cards
  (`CARD_CODES=… node scripts/cache-card-art.mjs`, then
  `CARD_CODES=… node scripts/optimize-art.mjs`; both scripts now accept a list
  so that the existing faces are not re-encoded).
- `public/data/support-coverage.json` lists 126 scripted cards for six
  investigators. Its native evidence is dated and untouched:
  `node scripts/build-support-coverage.mjs --core-only` refreshes only the
  browser engine's own section.

## What each card does at the table

Printed text decides. Where a card says "you may", the table asks.

| Card                        | At the table                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tommy Muldoon**           | One action: _Tommy Muldoon · play a Firearm with 2 extra ammo_. The table asks which Firearm in hand and which cost: 1 resource, or a Firearm he controls, discarded with its attachments. Nothing is spent before that answer, and the choice can be cancelled. The cost is paid first, then attacks of opportunity resolve, then the Firearm's own cost is paid and it enters play with 2 additional ammo. Elder sign: +1, and 1 ammo is placed on an asset with ammo (he chooses if there are several). |
| **Becky**                   | Both hand slots, 2 ammo. Fight with +2 combat and +1 damage. When the target is ready and has retaliate the table asks whether to exhaust Becky so that the attack ignores it.                                                                                                                                                                                                                                                                                                                             |
| **Loose Cannon**            | Revealed when drawn: discard each Firearm asset, or lose 5 resources. An option that would change nothing is not offered; with fewer than 5 resources he loses them all.                                                                                                                                                                                                                                                                                                                                   |
| **Overconfident**           | Stays in the threat area. 1 damage after each test Tommy fails. Two actions discard it; a teammate at his location may spend them.                                                                                                                                                                                                                                                                                                                                                                         |
| **M1911**, **Vicious Blow** | The core cards' reprints, with the same scripts.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Police Dog**              | In the Fast window of an attack or investigation at Tommy's location, by him or a teammate: exhaust for +1 skill value.                                                                                                                                                                                                                                                                                                                                                                                    |
| **Rookie Cop**              | May take damage and horror dealt to another investigator at Tommy's location, never direct damage. When defeated, Tommy may discover 1 clue at his location.                                                                                                                                                                                                                                                                                                                                               |
| **Service Revolver**        | No Fight action of its own. After an enemy attacks Tommy, the table offers to spend 1 ammo and fight that enemy with +1 combat and +1 damage, wherever the enemy is by then. Each revolver may answer each attack once, including attacks of opportunity and retaliation.                                                                                                                                                                                                                                  |
| **Protective Vest**         | 2 health. After it is played, Tommy may search the top 6 cards for a Firearm or Upgrade card; if one is there it must be taken, and the deck is shuffled.                                                                                                                                                                                                                                                                                                                                                  |
| **“Make ’em sing”**         | Parley, so no attack of opportunity. Tests combat against the chosen enemy's remaining health; success discovers 1 clue and evades the enemy. An ability that reacts to the evasion resolves after both.                                                                                                                                                                                                                                                                                                   |
| **Bounty**                  | Offered when an enemy is defeated at Tommy's location. The investigators there gain its printed health in resources, at most 6, divided as he wishes. A per-investigator health value counts every investigator. A second copy in hand is offered for the same defeat.                                                                                                                                                                                                                                     |
| **Custom Grip**             | Fast, attaches to a Firearm. Between actions on his turn it can be discarded to return that Firearm to hand; he may then play a Firearm from hand, which enters play with its printed ammo.                                                                                                                                                                                                                                                                                                                |
| **Iron Sights**             | Fast, attaches to a Firearm. One action without an attack of opportunity exhausts it: +3 to the next attack with that Firearm this turn. Two copies on one Firearm add +3 each.                                                                                                                                                                                                                                                                                                                            |
| **Physical Fitness**        | A move, so it provokes attacks of opportunity. After the move Tommy heals 2 damage.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Restrained**              | Offered after a non-Elite enemy attacks Tommy. The enemy is evaded and cannot ready while Restrained is attached. A Humanoid stays held until it leaves play; any other enemy breaks free when the round ends.                                                                                                                                                                                                                                                                                             |
| **Stakeout**                | Investigate with +2 intellect; success also heals 1 horror.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Adapt and Overcome**      | Commits only to an attack or an evasion. A failed attack is not answered by retaliate.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Armed to the Teeth**      | Two more wild icons on a test started by an Item asset of the investigator who commits it.                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Rules decisions

- **Attachments.** Custom Grip, Iron Sights and Restrained stay in play as
  events under Tommy's control. They ready and exhaust on their own and are
  discarded when the card they are attached to leaves play (Grimoire,
  "Attachments" and "Leaves Play"). A Firearm returned to hand and played
  again is a new card in play: a bonus that Iron Sights promised to the
  attached asset does not follow it.
- **Attacks of opportunity.** Tommy's own ability is an activate action with
  no action designator, so it provokes them. Becky is a Fight, “Make ’em
  sing” a Parley, and Iron Sights says it does not; Stakeout (Investigate) and
  Physical Fitness (Move) do.
- **"After an enemy attacks you."** Service Revolver and Restrained answer
  every enemy attack: the enemy phase, attacks of opportunity and retaliation.
  Neither prevents the attack's damage.
- **Keywords that are not in this scenario.** No enemy in Spreading Flames is
  aloof or alert. Becky and Adapt and Overcome therefore only change
  retaliate, which the Cantor of Flame and the Servant of Flame have.
- **Restrained.** "Attached enemy cannot ready" also stops card effects that
  would ready it.
- **Copies of a reaction.** "If multiple instances of the same ability are
  eligible to initiate, each instance may be used once" (Grimoire, "Triggering
  Condition"). A second Bounty is offered for the same defeat and two Iron
  Sights on one Firearm add +3 each. The same now holds for the core cards
  Lesson Learned, Gather Intel and "Look what I found!", which used to offer
  one copy per trigger.
- **The attacker's location.** Service Revolver targets the enemy that
  attacked, "even an enemy that is presently at a different location"
  (Grimoire FAQ, which names this card and Daniela Reyes).

## Independent review

After the first version passed its own tests and the bots, a second reader
compared every card with the engine without the author's notes. It confirmed
the cards above and found four defects, all corrected here with a test each:
two Iron Sights on one Firearm gave +3 instead of +6; a second Bounty was not
offered; “Make ’em sing” let the Black Chamber Operative's Forced effect
resolve before the clue was found, so an investigator without clues was
attacked; and Service Revolver was not offered against an attacker at another
location.

## Verification

- `tests/tommy-muldoon.test.ts` quotes each card and checks it against a
  one-token chaos bag, so every result follows from the printed numbers.
- The bots in `tests/soak.ts` and `tests/fuzz.test.ts` now play Tommy alone, in
  pairs and in the Guardian team, with his action, Iron Sights and Custom Grip
  among their moves. `tests/invariants.ts` also requires that an upgrade is
  attached to a Firearm of its own investigator and that a restrained enemy is
  exhausted and not Elite.
- The investigator selection suite seats the Guardian team of three and starts
  the scenario on a phone; the review suite plays Tommy's action and Iron
  Sights with real clicks.
