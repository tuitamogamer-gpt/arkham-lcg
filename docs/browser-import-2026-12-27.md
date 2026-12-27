# Browser import, 27 December 2026

## What you can play

In **Expansions & campaigns**, choose a scenario under **Scripted play**. Start at the first chapter to carry over the campaign log, injuries, cards and XP. Choosing a later chapter from this page starts a fresh game. The browser handles one to three investigators on one device. Cards with special timing or unusual combinations may still need corrections.

| Campaign | Chapters | Opening | Finale |
| --- | ---: | --- | --- |
| Brethren of Ash | 3 | Spreading Flames | Queen of Ash |
| Night of the Zealot | 3 | The Gathering | The Devourer Below |
| The Dunwich Legacy | 8 | Extracurricular Activity | Lost in Time and Space |
| The Path to Carcosa | 8 | Curtain Call | Dim Carcosa |

The selector contains 22 scenarios and 31 investigator decks. Five suggested Core 2026 lists and ten separately sold starter decks match the supplied snapshot. The other 16 lists were assembled for the app from the original Core, Dunwich and Carcosa families. The five Revised Core investigator printings link to the corresponding original Core seats.

The setup screen supports level 0 swaps and a text or JSON starting list. Expand **Customize** and **Import or copy a deck list**. Paste card codes, one per line, optionally preceded by a quantity such as `2x 01088`. A JSON object may contain an `investigator_code` and a `slots` map of code to quantity. **Check list** previews added signatures, weaknesses and equivalent printings before applying anything. The 358 distinct level 0 choices across these investigators are restricted by the individual starting pool, class, quantity, title, deck size and investigator requirements. A scripted card can still be unavailable to a particular investigator.

The ten investigator packs have all 131 distinct printed upgrade codes, including the 65 missing in the earlier browser build. Core 2026 adds its 22 previously unavailable XP cards and three further basic weaknesses. Revised Core adds Old Book of Lore (3), Rite of Seeking (2) and Eucatastrophe (3). Campaign purchases use a pool for each investigator and include research requirements, replacement costs, permanents and supported exile effects.

Purchases now belong to their saved investigation. A backup taken after a purchase includes the updated list. The next case carries the unspent XP and research of the investigators who enter it. Older device-wide upgrade entries are read only when their saved game ID matches the case. An old backup without purchase data cannot recover changes made on another device. A separate copy or imported backup receives its own ID, including its pending Time Warp checkpoint.

## What the numbers mean

The November 21 snapshot contains 6,178 distinct records from 117 products. A record may be an alternate printing, a second face or a setup placeholder. Product listings can overlap.

| Card archive filter | Definitions | What it means |
| --- | ---: | --- |
| Scripted | 1,421 | This code belongs to the browser rules registry, including scenario, story, encounter and player cards. |
| Matching printing | 126 | A different code matches an existing rules definition. The original printing stays in the archive. Setup can substitute its supported equivalent when eligible. |
| Manual only | 4,631 | The browser has no separate rules script or verified equivalent for the record. This includes the random basic weakness placeholder `01000`, which setup replaces before dealing. |

The three groups cover the whole local snapshot. Direct counts include 196 Core 2026, 323 investigator pack, 183 original Core, three Revised Core, 333 Dunwich and 383 Carcosa records. The other 113 Revised Core records match scripts. Matching checks compare rules-bearing fields, including back text, after normalizing whitespace and printing metadata. A title or duplicate hint alone cannot grant an alias. The five Revised Core dossier codes also have to declare the expected investigator identity.

Open **Card archive**, choose **Filter by browser rules** and select **Export results · CSV**. This follows the search, product and spoiler settings. The command below produces the complete developer inventory in `output/import-review/`, including hidden titles in the card lists. Treat codes as text in spreadsheet imports to preserve leading zeroes.

```sh
npm run inventory:browser
```

- `products.csv` shows per-product counts and scripted scenario references.
- `all.csv`, `scripted.csv`, `matching.csv` and `manual.csv` give one row per printing. The matching list includes the target script code.

## Manual play

Choose **Open manual table** in **Expansions & campaigns** or start from an investigator or product entry. Select the scenario reference, add encounter sets from your guide and review the deck lists, starting cards, bag and set-aside pieces. The 154 scenario references include variants. There are 121 investigator records, including 20 auxiliary records such as miniatures or story forms.

Of the 101 regular investigator records with editable lists, 31 use the scripted starters and 70 have additional examples. The deck validator accepts 97 lists. Four Barkham examples require human review of artwork or special restrictions. The app does not determine card ownership or verify that a single physical collection can supply the entire party.

Manual play tracks physical cards, piles, tests, tokens, counters, the log and the next setup. Players choose targets, adjust totals and resolve special abilities, the mythos, story branches, XP, trauma and victory conditions. Use the campaign guide you own. Manual play has a separate local save, backup and restore controls. Export before replacing a table. Local saves contain hidden cards and are intended for trusted players sharing a device.

## Campaign conventions and limits

The implementation uses the local card records, existing artwork and project rules. Some campaign guides and illustrated layouts were absent from the supplied files. Short connecting text, map links, setup choices, interludes, chapter rewards and outcomes in these cases are browser adaptations. For example, see [The Gathering](gathering-browser-rules.md). Missing art can fall back to text or investigator initials.

<details>
<summary>Examples with campaign spoilers</summary>

- The Last King records conviction after an interview. Echoes of the Past resolution 3 records intrusion at the meeting and assigns the Cloak to the lead investigator.
- A Phantom of Truth uses the campaign records to select its act and pursuit route. Ties use Doubt. The Pallid Mask begins at the Gate to Hell and places the Tomb of Shadows and Blocked Passage behind a shuffled group of junctions.
- Dunwich proceeds in the order shown in the selector. The game uses the supplied reference cards and the app’s difficulty presets for the chaos bag.

</details>

Known edge cases include combinations of reveal replacements with Eat lead!, additional remote-location reactions during In the Know, variable-cost play prompts with Old Book of Lore and nested redraws. A registry entry identifies an implemented path. Exhaustive timing, game balance and exact correspondence to every printed guide have not been verified.

## Rebuild and verify

These extraction steps use the existing local snapshot. No catalog synchronization is required.

```sh
node scripts/build-investigator-decks.mjs
node scripts/build-scenario-cards.mjs
npm run support:coverage -- --core-only
npm run inventory:browser
node --import tsx --test --test-concurrency=4 --test-reporter=spec tests/*.test.ts
npm run build
npm run soak:chapters -- --runs 9 --every 3
npm run soak -- --games 300 --policy seek
```

Start a local preview on port 5203 with `npm run preview -- --port 5203` or set `BASE_URL` to its actual address in the shell used for these checks.

```sh
npm run test:chapters
node scripts/coverage-browser-check.mjs
node --import tsx scripts/manual-table-browser-check.mjs
node --import tsx scripts/campaign-browser-check.mjs
node --import tsx scripts/campaign-upgrade-browser-check.mjs
```

The final Windows test run passed 2,587 tests with zero failures. Six Linux and POSIX platform checks were skipped. Additional tests loaded all 682 combinations of chapter and investigator, compared 88 starting bags to their previews and saved a purchase of every offered upgrade with and without Collector. The production build succeeded with a Vite size warning for the rules bundle, about 1.75 MB before compression.

The browser checks opened all 22 chapters across 31 investigator runs, took an action and reloaded. They covered desktop and phone layouts, deck imports, campaign continuation, backup handling, filter counts and CSV downloads. The upgrade check also ran with a recorded Joe Diamond win on Easy, seed 5. Buying Bodyguard (2) reduced the balance from six to four XP and the new list survived a reload in Smoke and Mirrors.

The 198 chapter simulations completed 80,239 steps, 27,372 JSON reloads and 162 chapter transitions. A final rerun of 66 simulations on the completed checkout covered 26,195 steps, 13,297 reloads and 54 transitions with no errors. Both runs included defeats. The separate 300-game Spreading Flames bot run finished without invariant errors, with all 300 games ending in defeat. A separate solo playthrough won with Joe in round six. An eight-chapter Minh Thi Phan run reached Dim Carcosa resolution 2 after 1,975 recorded steps. These are distinct checks of stability and playability.

The generated [support map](../public/data/support-coverage.json) keeps current browser counts in `core.browserCatalog`. The earlier native inventory under `catalog` and its Linux and macOS evidence are separate. This work used the local Windows checkout and browser build. It did not rebuild the optional Haskell companion or update the hosted site.
