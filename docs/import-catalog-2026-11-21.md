# Catalog import and game audit — 21 November 2026

The reference catalog now uses ArkhamDB JSON revision
`6ffcc6fe9ed6ed322efacbd0f0372b82e45415a1` (20 November), with cutoff
`2026-11-21`. The previous snapshot used revision
`5f633d3afaaa924d7ff4672ed0af43d50794420f` and cutoff `2026-10-22`; 111 source
commits separate them.

| | 22 October | 21 November |
| --- | --- | --- |
| Card definitions | 6,109 | **6,178** |
| Products | 116 | **117** |
| Original packs | 103 | 104 |
| Encounter sets | 388 | 390 |
| Hidden faces | 341 | 351 |
| Starter lists | 15 | 15 |

## Traces to Nowhere

The source now carries the complete scenario pack that the October snapshot
excluded: **69 definitions** for its 59 printed card numbers and 10 reverse
faces, 79 physical cards, in the encounter sets *Traces to Nowhere* and
*Dimensional Madness*. The card numbers match the ones quoted in the
[publisher's announcement](https://www.fantasyflightgames.com/gone-without-a-trace/)
(Steer's Office 8, Josephine Husserl 34, Abductor 53a, Aziza Steer 59), and the
publisher's [product page](https://www.fantasyflightgames.com/product/traces-to-nowhere/)
describes a scenario pack that plays standalone or as a campaign side-story.

Its release day, 16 October, comes from the source catalog and the live
ArkhamDB pack list. The publisher only announced an October release, so the
product keeps `releaseDateBasis: "repository"` and the collection labels it a
catalog date, not a confirmed release date.

Every card in the pack, including its reward, belongs to an encounter set. The
archive therefore keeps the whole product sealed until story cards are
requested; its empty first view now says so and offers that switch directly.
ArkhamDB has published no scans for the pack and none are invented. The
collection's second art host already serves them, so the cards show their
printed faces when viewed online and readable text otherwise.

Importing the pack does not make the scenario playable. Spreading Flames is
still the browser scenario.

## Upstream corrections

**674 existing records** change. Most are formatting: of 268 changed rules-text
fields, 159 differ only in whitespace, 46 in punctuation and 30 in markup; 33
change wording. Flavor text accounts for another 440 field changes. The
substantive corrections include:

- printed values: Teetawn Passage's shroud (−14 → 4), three River Docks
  (−11 → 1), Arkham Police Station's swapped shroud and clues, Ancient Gallery
  without victory, Ursine Hybrid as unique;
- rules text: "Look Out!" tests willpower, Castle Hallways names intellect,
  Dromaeosaurus "choose and discard", Aftermath's missing "slain civilians",
  Marked for Sacrifice's token-bank clue;
- names and traits: Languor, Cementerio de la Recoleta, Frank Elwood's Room,
  the "(v. II)" act and agenda titles, Peter Warren's Miskatonic trait, the two
  Machination story faces;
- two Children of Blood treacheries are now duplicates of their Core originals
  and inherit those scans.

The source also moved several folders (`pack/core_ch2`, `investigator_decks_ch2`,
`promotional`, `side_stories`, `small_campaign_expansions`) and added the cycle
`scenario_packs_ch2`. The importer walks the tree, so the moves only change the
recorded source paths (162 files). The new cycle exposed a real defect: an
unknown product line fell through to "Deluxe expansion". Scenario packs are now
standalone scenarios, and any product line the importer does not know stops the
import before anything is written.

This import used the live API for scan paths (6,048 records) for the first time
since September; the two previous refreshes ran offline. One API-only hidden
face, `86024b`, is absent from the source repository and stays excluded: the
repository is the authority for definitions.

## Deliberate Core runtime refresh

The browser game reads its own 196-definition Core snapshot, preserved
byte-for-byte by ordinary refreshes. The reference catalog had drifted from it
on ten cards, and two of the differences were visible at the table: act 2,
*Escape the Dorms*, printed "Somcetimes", and the treachery *Languor* was
spelled "Langour".

This import therefore ran `--refresh-core` once, on purpose. Exactly **13 text
fields on 10 cards** changed (12001, 12105, 12110, 12133, 12138, 12168, 12170,
12175, 12180, 12193): a typo, a name, punctuation after chaos symbols, markup
and the codex glyph. No statistic, trait, cost, slot, icon, scan path or card
identifier changed, and neither did any printed keyword the engine reads
(Hunter, Retaliate, Peril, Fast, Max 1 committed, Limit 1 per investigator,
Uses). A second ordinary run then recorded the steady state: the Core pair is
preserved again and no longer differs from the reference catalog.

| File | SHA-256 |
| --- | --- |
| `core-2026.json` | `819202a025f98bea94d9f3804d6aa78a16a72e0e0cee40afea61eeb0232d98fb` |
| `source.json` | `6be4f0f1cbeffdf9f637c77ec5238bdb3df78dd60b4e4de716ca70257d9879d3` |

Saves store card identifiers, never card text, so existing investigations load
unchanged. `tests/core-reference.test.ts` now pins every keyword and trait list
the engine derives from printed text; a future refresh that would change
behaviour fails there instead of at a player's table. The chaos-bag guide read
the old "[skull] -X" notation literally; it now accepts both notations.

The earlier [support map](../public/data/support-coverage.json) keeps its own
dated evidence and was not regenerated.

## Game audit

The whole browser engine was read against the printed cards, the
[Arkham Grimoire v1.1](https://images-cdn.fantasyflightgames.com/filer_public/b6/ac/b6ac3b87-f5af-4d4c-b036-f7c51ced063d/arkham_grimoire_v11_web_1.pdf)
and the [campaign guide](https://images-cdn.fantasyflightgames.com/filer_public/f0/22/f022ac7c-9c30-4521-ac16-1f74f00e1d31/ahc100_campaign_guide-web.pdf),
then played by bots under table invariants: every investigator owns exactly
the starter deck, the scenario holds exactly 29 encounter cards, nothing is
negative, nothing survives its own defeat, engagement is consistent, slots and
unique cards hold. Reading found the skill reward, Trish's action, the Quad
and both In Harm's Way defects below; random play and a goal-seeking bot found
the rest, and games started from Acts 3 and 4 then found nothing further. Each
has a regression in `tests/audit-2026-11.test.ts` (the skill reward in
`tests/rules-followup.test.ts`). The invariants live in `tests/invariants.ts`
and run on every step of `tests/fuzz.test.ts`; `npm run soak` repeats the
audit with the same bots.

| Situation | Before | Now |
| --- | --- | --- |
| A teammate commits Guts, Manual Dexterity, Overpower or Perception to another investigator's successful test | The teammate who committed the card drew | The printed 2026 text is "the performing investigator draws 1 card": the investigator taking the test draws, and resolves anything that draw reveals |
| Trish plays Through the Cracks | It always cost an ordinary action | Her evade-only action pays for a card with the Evade designator, once per turn |
| Act 1 advances while Your Friend's Room already burns (the agenda reached stage 3 first) | The set-aside copy of Fire! vanished: the room could only "burn" or not | The room holds both copies. Each burns separately at the end of the investigation phase, the action discards one copy, and both return to the discard pile when the room is removed |
| Dr. Armitage is defeated or discarded | He entered his controller's discard pile and could be reshuffled, drawn and played as an ordinary ally | A story asset belongs to the scenario: he is set aside, and the resolution still chooses his bearer |
| Ward of Protection cancels Fire! or Unspeakable Truths and its horror defeats the player | The canceled card was never discarded and left the game | It goes to the encounter discard pile |
| In Harm's Way is discarded at 3 damage and drawn again after a reshuffle | It kept its old count and discarded itself after the first hit | A redrawn copy starts at 0 |
| The final agenda defeats an investigator who has In Harm's Way in play | The weakness's "when the game ends" trauma was skipped | 1 physical trauma, charged once |
| A party of three loses an investigator and another stands on Miskatonic Quad | The Quad's free move stayed unavailable: eliminated investigators were counted | "Exactly 1 or 2 investigators in the game" counts those still in it |
| A card and a committed skill both offer "disengage and move" with nowhere to go | Two empty questions, then a false "this choice changed nothing" error | No question when nothing can change; with enemies engaged she may still disengage, and a ready enemy engages again at once |

The first row reverses a ruling from the 30 September review, which had read
the older wording of those skills. The card scans in `art-source/` show the
2026 text.

Deliberate rulings from the earlier audits were checked against the Grimoire
and left alone, including enemy-phase attackers exhausting only after their
attack and its reactions, "Prey (… only)" ignoring other investigators, and
weaknesses resolving their end-of-game text when their owner is eliminated.

## Interface corrections

- **Map:** investigator pawns and location tokens are placed relative to the
  location card. A name that wrapped to two lines, such as Miskatonic Quad once
  it is revealed, used to slide under the pawns.
- **Chaos bag at the table:** the symbol rules showed internal names
  ("elder_thing: -3"). They now use the token faces, add the automatic failure
  and the active investigator's elder sign, and state the skull's current
  value. On phones the rules take the full width.
- **Phone navigation:** with a case open, the sixth tab sat below the others
  without its name, and three labels ended in an ellipsis. Tabs are aligned and
  use short names, with shorter ones again below 380 pixels.
- **Threat area:** In Harm's Way shows its damage out of 3.
- **Resolution and archive:** the campaign-log panel and the collection tag had
  no padding and dark-green text on a dark-green fill.
- **Archive:** a sealed scenario pack explains why it is empty and offers its
  story cards directly; "1 product found" and "1 card found" are singular.

## Verification

The suite passes **678 tests** (661 before), with TypeScript and the
production/PWA build. On the finished engine the table invariants held for
3,600 bot games and 900,389 steps: 1,200 random and 800 goal-seeking games
from the opening hand, and 1,600 games started in Act 3 or Act 4, nine of
which ended in a win. No game threw, stalled or reported an error after a
legal action.

All ten CI browser suites pass against the production build. That now
includes `scripts/catalog-browser-check.mjs`, repaired for the paged archive
and extended to open the sealed scenario pack. The screens above were captured
and inspected at 1440, 390 and 320 pixels.

Eleven older browser scripts that are not in CI were run against a dev server
for both the previous `main` and this batch. Only `pacing` passed before;
`pacing` and `improvements` pass now and the others fail as they did; at
least two of them read a save immediately after a click, before it is written.
They are recorded as historical in the README, not repaired here. One real regression surfaced in
that comparison and was fixed before release: a taller burning location
overlapped its neighbour by a fraction of a pixel at 1920 pixels.

Reproduce the import with a checkout of the revision above and a saved API
response:

```sh
node scripts/sync-cards.mjs --source-dir /path/to/arkhamdb-json-data \
  --api-file /path/to/arkham-api-cards.json --as-of 2026-11-21
```

## Scope

The browser game is still Spreading Flames with the five Core starter decks.
The native rules integration, its extensions and its support map are not
touched by this batch. The audit establishes the listed corrections and
invariants; it does not certify every possible card interaction.
