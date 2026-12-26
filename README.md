# Arkham Chronicle

A cinematic, local-first Arkham Horror: The Card Game prototype, built with React, TypeScript and Vite. The collection uses a **21 November 2026** reference snapshot of verified published Arkham content, including the original, revised and 2026 cores, expansion cycles, investigator decks, standalone and parallel scenarios, Return To, novella and promo content, and Barkham. The published app runs directly in the browser with no companion installation. Imported expansions are browsable; their native gameplay integration is retained as an optional developer build. The original Core game follows **Spreading Flames** from the **March 2026 Core Set / Chapter Two** campaign **Brethren of Ash**.

## Run

Play the deployed build at **https://arkham-lcg.vercel.app**.

```sh
npm install
npm run dev
```

Open http://localhost:5187. For a production build, run `npm run build`; serve the output with `npm run preview`.

The published app needs no Mac companion, local server or account. **Expansions & campaigns** offers browser play and a searchable product library with direct links to the card archive. Imported content is not automatically playable: **Spreading Flames** is the browser scenario, with its existing saves, offline support and 15 investigator decks.

The native integration and scenario corrections remain available for development. Explicitly enable its UI with `VITE_ENABLE_LOCAL_RULES=true npm run dev` (or the same variable for `npm run build`), then run `npm run rules:server` separately. This is not enabled in the default or production build. Existing native saves remain under ignored `output/rules-server/`; they are not converted or deleted. See [developer installation and limitations](docs/rules-server.md). The macOS packaging workflow is manual-only and no longer runs for routine pushes or deployments.

## Starting an investigation

- Choose **First game** for Joe Diamond on Easy at Smart tempo, pick a portrait to build a party, or choose **Daily case**. Use the arrow keys, Home and End on the portrait shelf. Setup lets you compare decks, inspect their cards and switch to a solo investigator.
- The daily solo game rotates investigators at midnight UTC. Everyone starts with the same investigator and shuffle on Standard. A replay creates a separate save. The daily briefing also lists earlier saves for that UTC date.
- Select a card name to inspect it. Mark opening cards for replacement with **1–5**, or use **Mark all** and **Clear marks**. Check the combined cost of the assets you plan to keep before confirming.
- During your turn, press **M** for the map, **A** for actions, **H** for your hand or **T** for nearby threats. These shortcuts spend no actions. **Turn guide** highlights available moves and explains the risks. Press **?** at the table to search the **Field guide** without leaving the current turn.
- Expand **View bag** during a skill test to check the public token counts and how each number affects the test. The probability display updates as you commit cards. The result shows the final margin and waits for confirmation.
- The campus, evidence desk and dormitory illustrations were generated with Nano Banana 3 through OpenArt. The riverfront, abandoned study and sealed letter were generated with Nano Banana 3 through Higgsfield. Muse Video 2.0 through Higgsfield animates the cover and the two opening scenes. Pause carries across scenes. Reduced motion, Subtle, Off and browser data saving use stills. The offline shell includes the stills and the videos load only on demand.

## Playable now

- **Spreading Flames** with **1–3 investigators controlled by one person**: Joe Diamond (12004), Daniela Reyes (12001), Trish Scarborough (12007), Dexter Drake (12010) and Isabelle Barnes (12013), each using their exact official **33-card starter deck**, and **Tommy Muldoon** (60151) with his released 33-card investigator deck: Becky, Loose Cannon, Overconfident and two copies of each of its fifteen level 0 cards, **Carolyn Fern** (60251), **André Patel** (60351), **Marie Lambeau** (60451) and **Miguel de la Cruz** (60551) with their released decks, and **Nathaniel Cho** (60101), **Harvey Walters** (60201), **Winifred Habbamock** (60301), **Jacqueline Fine** (60401) and **Stella Clark** (60501) with their released starter decks — every investigator with a starter deck in the catalog. What their cards do at the table: [Tommy Muldoon](docs/tommy-muldoon-2026-11-25.md), [Carolyn Fern](docs/carolyn-fern-2026-11-25.md), [André Patel](docs/andre-patel-2026-11-25.md), [Marie Lambeau](docs/marie-lambeau-2026-11-25.md), [Miguel de la Cruz](docs/miguel-de-la-cruz-2026-11-26.md), [Nathaniel Cho](docs/nathaniel-cho-2026-11-26.md), [Harvey Walters](docs/harvey-walters-2026-11-26.md), [Winifred Habbamock](docs/winifred-habbamock-2026-11-26.md), [Jacqueline Fine](docs/jacqueline-fine-2026-11-26.md), [Stella Clark](docs/stella-clark-2026-11-26.md).
- Choose the party and lead investigator, mulligan each hand, then select a ready investigator to take a complete turn. Each seat keeps its own actions, hand, resources, assets, clues, injuries, weaknesses and once-per-round abilities.
- **Play a whole class**: at setup, one choice seats up to three playable investigators who use that class's cards, all controlled by you: the class's own investigators first, then an investigator whose Deckbuilding Options take that class up to level 2 while seats remain. Guardian is Daniela Reyes, Tommy Muldoon and Nathaniel Cho, Seeker is Joe Diamond, Carolyn Fern and Harvey Walters, Rogue is Trish Scarborough, André Patel and Winifred Habbamock, Mystic is Dexter Drake, Marie Lambeau and Jacqueline Fine, Survivor is Isabelle Barnes, Miguel de la Cruz and Stella Clark. The lead and the party can still be changed by hand.
- Shared rounds, one encounter per investigator, party-scaled clues and boss health, group clue contributions, nearby skill assistance, owned enemy engagements and friendly fire. Defeated or resigned investigators leave while the others continue.
- One-time opening mulligan; three-action turns; resources, draw, movement, investigation, combat, evasion and parley.
- Skill-card commitment; optional resource boosts; seeded chaos bag draws without replacement within a test; skull, tablet, elder thing, elder sign and auto-fail effects; all four difficulties.
- Explicit Fast windows before/after commitment, after mythos encounters, between investigators' enemy attacks and before upkeep readying. Use **Fast abilities · all investigators** between actions. Legal options respect ownership, own-turn restrictions and Peril; passing continues the interrupted sequence.
- Choose the order of simultaneous scripted Forced effects, Fire locations, Hunter movement, optional reactions and skill-test results. Scenario Forced effects retain priority over player Forced effects. Encounter-deck resets wait for the enclosing effect to finish.
- Starter asset/event/skill effects, weapon ammo, exhausted assets, slots, discard/search, signature weakness, basic weakness and optional reactions.
- All first-scenario encounters, fire, hunters, attacks of opportunity, retaliate, doomed, enemy/upkeep/mythos phases, hand limits, damage/horror assignment.
- Four acts, three agendas, campus reveal progression, Servant of Flame, Dr. Armitage, victory/defeat/resignation, XP, trauma and campaign records.
- **Player-controlled event progression**: every visible scripted step pauses with its source card, affected investigator, and before/after changes. Attacks and encounter revelations wait for confirmation before their effects resolve. Phase transitions, draws, injuries, and reactions unfold step by step, with no timers or autoplay.
- Inspect the table or cards while paused; review the most recent 500 events in the read-only event history. Closing a checkpoint only minimizes it. Unrelated actions and stale confirmations cannot skip it.
- **Game tempo**: Detailed pauses on every recorded event, Smart pauses only on attacks, encounters, injuries, fire, hunters, new rounds and story, Fast pauses on story, attacks, encounter reveals and defeat. Every event is still written to the history. Enter continues an event; the tempo can be changed from the event window, the setup screen or Settings.
- **Undo** of the last public action within the current investigator turn (button, Ctrl+Z or ⌘Z). Card draws, hidden-deck searches/shuffles, newly explored locations, chaos-token reveals, story transitions, seat changes and phase changes clear earlier undo snapshots, so undo cannot look ahead.
- **Chance of success** shown before drawing, computed from the public chaos bag and the scenario's token rules, including tablet redraws and each investigator's elder sign.
- **Return to your case**: the campaign home shows your current party and progress, with direct access to all saved investigations and the expansion chooser. Opening hands and closed cases have distinct status labels.
- **Saved investigations**: every game keeps its own slot (up to 12) with open, export and delete controls in Settings & saves; starting a new case no longer replaces the previous one. Older single-slot saves migrate automatically. Closed cases are recorded on the home page.
- **Conflicting saves**: an older tab cannot overwrite a changed investigation. Keep its version as a separate copy, export it, or explicitly choose the stored version. Imported backups receive their own slot. Switching cases waits for a successful save; see the [reliability foundation](docs/player-reliability-2026-10-13.md) for behavior and browser support.
- **Interactive tutorial** through the first turn, shown once and available again from Settings. **Optional sound**: synthesized ambience/effects and three short local Fish Audio voices for act, agenda and ending milestones, off by default, with master volume and mute. [Sound controls and source assets](docs/sound-effects.md). **Installable and offline**: an app manifest and service worker keep the app shell available without a network; card art is cached as it is seen. Phones get a bottom navigation bar.
- Local autosave, save export/import, preservation of pending events, tests and choices, automatic migration of older solo and party saves, keyboard-accessible dialogs, fullscreen (F).
- Save-slot metadata recovers from its payload when damaged. If the whole save index is lost or corrupt, intact cases remain available from the home page and Settings with an unknown-date label. Failed deletion preserves the saved copy; failed autosave offers export and retry, including restoration of closed-case history. Failed imports preserve the open case; quota failures retain the previous saved copy. PWA updates wait for **Save & update** in Settings and do not interrupt another open game tab. Visited artwork remains available offline and revalidates online.
- Physical tabletop based on the 2026 rulebook and real session photography: landscape act/agenda stacks, full location faces, miniature investigator markers, tactile counters, sideways exhausted assets, player/encounter piles and a public chaos-bag/victory viewer. See [design research and sources](docs/tabletop-design-research.md).
- Dark Miskatonic setting, aged campaign files, investigator seats, brass typography, original card scans and a physical card table optimized for desktop. Sticky controls and status, compact headers, and keyboard **1–3** selection keep the party manageable.
- Collection of **6,178 normalized card definitions across 117 products**, with original printings, reprints, variants and hidden faces retained. Search by card, trait, text, class, type or product; browse product categories and repackaged expansion membership. Story cards stay sealed by default; an explicit collection spoiler switch opens them for reference without unlocking your saved investigation.
- The card archive includes name/XP/card-number sorting, direct paging above and below results, separate card/product searches, a return-to-products link, readable mobile filters and a filter reset that also reseals spoilers.
- Investigator and deck selection identifies the source product, distinguishes **10 separately sold ready-to-play Investigator Decks** from the **five suggested 2026 Core starter lists**, and shows every supplied card and upgrade. Investigators from expansion boxes show their printed deckbuilding requirements; no deck recipes are invented.

- Keyboard navigation includes a skip-to-content link, page focus, current-page announcements and descriptive browser titles. Optional-page failures keep the navigation available, and Settings indicates a waiting app update. Slow companion reads share a single request sequence so polling cannot indefinitely delay the table; superseded reads cannot replace newer choices or another seat.

- Direct **Fight with weapon** buttons show the action/ammo cost beside each enemy; skill tests identify the selected weapon. Daniela’s optional counterattack is explicitly explained and attributed to her investigator card.
- Pointer and keyboard previews for agenda, act, investigator, assets, enemies and campaign information. Act/agenda transitions show the completed card’s reverse-side story and the new objective; previews do not reveal future story faces.
- Encounter checkpoints show reveal, resolution and destination, including attached threats, Fire!, spawned enemies and the discard pile. Dialogs keep one accessible focus owner while inspecting cards.
- Card dealing/playing, investigator movement, token changes, attacks, injuries, chaos-token draws, phases and story turns have contextual animations. Settings offer **Cinematic**, **Subtle**, and **Off**, and honor the device's reduced-motion preference. Animations never advance a checkpoint or spend an action.
- Significant resolved events have short, silent accents: Hyperframes for act advances, Tesseract for agenda advances, and Remotion for investigation endings. They work offline, retain accessible text, and follow the same motion settings. Loading a save, undoing or switching investigator seats does not replay them. Editable sources and rendering instructions are in [`motion/`](motion/DESIGN.md).
- Campaign discoveries survive save export/import, reload and event-history rollover; older saves recover what is already public. Starting a new investigation starts a fresh discovery record.

## Scope and next milestones

The full collection is imported for browsing and deck reference. The native
TypeScript table remains a **playable Spreading Flames implementation** with
15 fixed decks and one-to-three investigator control. The optional companion
mode enables broader scripted play using the separately installed
[Arkham Horror engine](https://github.com/halogenandtoast/ArkhamHorror/releases/tag/v20260904.1)
through Chronicle's original physical table and explicit decision controls.
Official starter imports, campaign and standalone selection, deck
building/upgrades and server saves are integrated. Live checks started
Night of the Zealot, Brethren of Ash, The Dunwich Legacy and Children of Blood,
reached their first investigation phase, executed a resource action and
reloaded the persisted result.

**Full-catalog scripting is not complete.** The original Barkham extension now
implements its 57 full cards and five investigators in a verified native build.
Its 42 focused Haskell examples and all five fresh real saved-game setup/action
checks pass. The shared Barkham, Epic Labyrinth and Machinations native engine/API
now passes **232 Haskell examples** and **52 recorded actual API checks across
six main Epic games**, including physical transfers, undo boundaries, timers
and endings. All nine cross-era location wrappers are now actually registered;
Labyrinth's physical diagrams, Glyph rewards and printed endings are repaired.
[Current evidence and exact scope](docs/import-scenario-continuation-2026-10-08.md)
records the controlled prerequisites and separate legal-playthrough results.
The [previous 194-example release](docs/import-native-aggregate-linux-2026-10-07.md)
also verified client setup/Ready, twelve real Chromium/WebKit actions and
eleven-save persistence through a managed database restart under that identity.
Several upstream campaigns/standalones retain beta content. A declared card
definition is not a certification of all its interactions. Product availability
reports registration separately from implementation claims. The companion
distribution runs locally on Apple silicon. The separate private Linux acceptance
route uses the actual compiled aggregate without claiming a signed installation;
the static production deployment does not include its Haskell/PostgreSQL server.
The [ARM64 Mac build/export pipeline](docs/macos-runtime-release.md) verifies
the actual candidate; its hosted build runs the full native test driver and
exports a checksum-bound archive with ad-hoc installation signatures.
Developer ID signing, notarization and Mac gameplay acceptance remain separate.
The native game remains usable
without the companion.

The engine scripts these five fixed starter decks. Fast windows offer legal abilities from that pool, including another investigator's Wrench during a test. Windows with no available abilities need no additional pass. Event checkpoints control presentation and do not introduce extra rules windows or undo effects. Intermediate windows, ordered effects, commitments and nested resolution boundaries survive saves. All 196 card definitions have local original artwork (233 faces including reverses and the hidden Elokoss face). Downloads use the arkham.build image mirror with ArkhamDB fallback. Broken images recover to a bounded text frame. Game attributes and rules text use the original Arkham symbol font.

The [September rules audit](docs/rules-audit.md) records the Grimoire v1.1 baseline and errata reconciliation. The [30 September follow-up](docs/review-2026-09-30.md) documents corrections to multiplayer skill rewards, slots, spell timing, starter-card costs, player-card doom, undo and saves. The TypeScript suite now has **936 passing tests**, including a rules test for each card of Tommy Muldoon's, Carolyn Fern's, André Patel's, Marie Lambeau's and Miguel de la Cruz's, Nathaniel Cho's, Harvey Walters's, Winifred Habbamock's, Jacqueline Fine's and Stella Clark's decks, random legal play across all fifteen investigators under table invariants (card conservation, defeat, engagement, slots, attachments), class teams, catalog/deck validation and companion protocol regressions. Later Core scenarios and campaign upgrades use the companion; the independent TypeScript engine still covers Spreading Flames. Tests cover specified interactions; they do not certify every possible combination of cards or custom decks.

## Data sources

The full importer and its coverage, release cutoff, supplemental Barkham data, product mappings and repeatable checks are documented in [content import](docs/content-import.md). Run `npm run sync:cards -- --as-of 2026-11-21` to regenerate the snapshot. Three small card shards load when the collection is first opened; the installed app precaches the card data for offline browsing. The scripted 196-card Core snapshot is preserved independently of the larger reference catalog.

The [recorded support map](public/data/support-coverage.json) separates imported definitions, native source declarations, captured registry aliases, focused rule tests, legal playthrough reports and installation status. Its provenance and regeneration commands are documented in [support coverage](docs/support-coverage.md). The campaign/scenario chooser now retains the upstream Alpha/Beta labels, including multipart and variant modes.

The [15 October native scenario continuation](docs/import-scenario-core2026-2026-10-15.md) corrects French Hill's discard cost, Queen of Ash's starting Cultist selection and A Gathering's conditional Servant spawn. These corrections use the companion's `--with-scenario-fixes` profile, also selected by the Mac build workflow.

The [following encounter batch](docs/import-scenario-encounters-2026-10-15.md) fixes St. Elmo's Fire relocation, Blasphemous Invocation when doom is replaced, and teammate assistance with Infected! and Eye of the Deep.

The [16 October native continuation](docs/import-apiary-search-2026-10-16.md) extends Apiary Tender’s doom coverage and corrects encounter search completion after no matches.

The [expanded 16 October import](docs/import-expanded-scenarios-2026-10-16.md) adds eleven correction areas, including keyed search identity, before-doom interrupts, Fortune or Fate, and eight encounter cards.

The [25 October continuation](docs/import-vault-frieze-2026-10-25.md) imports the printed costs on Ancient Vault O/N and Eroded Frieze's leave-play replacement into the optional native rules profile. The reference catalog and browser scenario selection remain unchanged.

The [21 November import and audit](docs/import-catalog-2026-11-21.md) adds the complete **Traces to Nowhere** scenario pack and 111 source commits of corrections, deliberately refreshes the browser game's Core text (act 2 no longer prints "Somcetimes"), and fixes nine rules defects and several interface defects found by reading the engine against the printed cards and the Grimoire and by bot play under table invariants. Among them: a teammate's Guts, Perception, Overpower or Manual Dexterity now rewards the investigator performing the test, as the 2026 cards print. Traces to Nowhere is browsable, not playable.

ArkhamDB provides a public JSON API with no credential needed for public card endpoints:

- Documentation: https://arkhamdb.com/api/doc
- Core set: `GET https://arkhamdb.com/api/public/cards/core_2026.json?encounter=1`
- Individual card: `GET https://arkhamdb.com/api/public/card/12004.json`
- All cards including encounters: `GET https://arkhamdb.com/api/public/cards/?encounter=1`

The documented `.json` API endpoint was verified live and returned 195 cards. It omits the hidden Elokoss face and inherited older Machete text. The sync therefore reconciles every API response with the maintained [ArkhamDB data repository](https://github.com/zzorba/arkhamdb-json-data). The Core snapshot was first taken at revision `7ae21d7563ce9f68396c0d5e3a36f40f90fe1156` on 23 September 2026 and deliberately refreshed to revision `6ffcc6fe9ed6ed322efacbd0f0372b82e45415a1` on 21 November 2026. `duplicate_of` records are expanded recursively, then overlaid with the 2026 printing, preserving errata such as the July 2026 Machete update. Provenance is recorded in `public/data/source.json`.

```sh
npm run sync:cards
```

The sync script requests API metadata and always reconciles it with current repository definitions, expanding reprints and retaining hidden faces, before validating and replacing the snapshot. If the repository cannot be verified, the previous snapshot is preserved. Updating data does **not** automatically implement new rules or card scripts. Review snapshot changes before release.

Official references:

- [2026 release announcement](https://www.arkhamhorror.com/news/ah-tcg-new-core-set-now-available/)
- [2026 rulebook](https://images-cdn.fantasyflightgames.com/filer_public/0e/d0/0ed09507-1705-47ed-a630-cd15885cabb0/ahc100_rulebook-web.pdf), including Daniela, Joe, and Trish’s starter lists (pp. 25–27).
- [Brethren of Ash campaign guide](https://images-cdn.fantasyflightgames.com/filer_public/f0/22/f022ac7c-9c30-4521-ac16-1f74f00e1d31/ahc100_campaign_guide-web.pdf), setup and resolutions (pp. 2–4).
- [Arkham Grimoire v1.1](https://images-cdn.fantasyflightgames.com/filer_public/b6/ac/b6ac3b87-f5af-4d4c-b036-f7c51ced063d/arkham_grimoire_v11_web_1.pdf), including July 2026 errata and FAQ.

## Architecture and verification

- `src/game/engine.ts`: pure serializable state transitions, pending decisions, and effect queue. No React dependency; deterministic random seed is part of a save.
- `src/game/presentation.ts`: public-state changes, source-card attribution, event history and confirmation checkpoints. Hidden future draws are excluded from presentation snapshots.
- `src/game/knowledge.ts`: shared discovery policy for the archive, card inspection and story reverses; persisted independently of the bounded journal.
- `src/game/motion.ts` and `src/components/Motion.tsx`: presentation cues from resolved public state and cancellable table animations, independent of the rules queue.
- `src/game/milestones.ts` and `src/components/Milestones.tsx`: significant public act/agenda/end transitions, with finite video accents and a lazy Remotion player. Decoration failures leave the table usable.
- `src/game/data.ts`: the scripted card pool (the Core snapshot and `public/data/investigator-decks.json`), eight exact starter lists, chaos bags and map connections.
- `scripts/build-investigator-decks.mjs`: copies the definitions of each scripted investigator deck from the imported catalog into `public/data/investigator-decks.json` with its provenance. Like the Core snapshot it changes only when run on purpose.
- `src/game/classTeam.ts`: the class teams offered at setup, read from the investigator cards.
- `src/game/storage.ts`: guarded local storage, portable version 3 saves, migration of version 1 and 2 saves, per-investigation save slots with an index, and the record of closed cases.
- `src/game/saveSession.ts` and `src/useInvestigationSave.ts`: observed save versions, shared Web Locks, serialized writes, conflict recovery and protection of unsaved changes.
- `src/game/decks.ts`: printed deckbuilding filters, explicit choices, signatures, weaknesses, copy/XP restrictions, physical setup lists and ordinary upgrades. Unknown rules block validation.
- `src/game/scriptSupport.ts`: conservative native behavior fingerprints; equivalent printings retain their source identity. Alias dispatch is not yet enabled at the native table.
- `src/game/rulesServer.ts`, `src/components/ExpandedPlay.tsx`, `src/components/CompanionTable.tsx`: original companion adapter, exact starter/JSON imports, live availability, physical game table and typed player decisions.
- `scripts/rules-server.mjs`: loopback launcher/proxy for a pinned, independently downloaded engine, private local guest and persistent database. No engine binaries or upstream engine source are committed.
- `src/audio.ts` and `src/milestoneAudio.ts`: synthesized ambience/effects and optional local Fish Audio milestone voices, with shared volume, mute and cancellation; never gate a rules action.
- `src/components/Tutorial.tsx`: the first-turn tutorial, anchored to table elements and advanced by the player's own actions.
- `scripts/optimize-art.mjs`: generates the served WebP faces (full size and thumbnails) from the originals kept in `art-source/`; run `npm run art` after caching new scans.
- `.github/workflows/ci.yml`: TypeScript, the test suite, the production build and a real Chromium smoke test on every push and pull request.
- `src/components/`: game table, campaign home, archive, investigator files and shared dialogs.
- `tests/invariants.ts` and `tests/soak.ts`: what must always hold at a settled table (each investigator owns exactly the starter deck, the scenario holds exactly 29 encounter cards, nothing survives its own defeat, engagement and slots are consistent), and the bots that play thousands of games against it. The same invariants run on every step of the random play in `tests/fuzz.test.ts`.
- `tests/`: rules regressions, save validation and explicit checkpoint tests. Legacy rules fixtures acknowledge checkpoints and pass Fast opportunities through `tests/helpers.ts`; timing and pacing tests exercise the reducer directly.
- `scripts/browser-check.mjs` and `scripts/party-browser-check.mjs`: real Chromium interaction checks and desktop/mobile captures.
- `scripts/quality-browser-check.mjs`: save-index recovery, cancelled/failed deletion, quota recovery/export, closed-case record retry, keyboard navigation, mobile home layout and optional-page loading failure.
- `scripts/save-conflict-browser-check.mjs`: real shared-browser tabs, newer-save preservation, separate copies, deletion, imports and blocked switches after quota failures.
- `scripts/campaign-continuation-browser-check.mjs`: explicit protocol fixtures for lead selection, campaign options, deck upgrades, reload and continuation; included in CI.
- `scripts/pacing-browser-check.mjs`: explicit confirmation, table/card/history inspection, phase progression, saved pauses and desktop layout checks. Older broad browser flows explicitly acknowledge checkpoints with `scripts/browser-pacing.mjs`.
- `scripts/rules-browser-check.mjs`: multiplayer damage allocation, Peril, limbo/reload, attack ordering, elder-sign timing and queued-test checks.
- `scripts/timing-browser-check.mjs`: actual Fast choices, cross-investigator interruptions, ordered results/Forced effects/Fire, saved windows, encounter-reset boundaries, and compact desktop dialogs.
- `window.render_game_to_text()`: concise observable game state for automation.
- `window.advanceTime(ms)`: deterministic compatibility hook; game state changes only on user actions.

```sh
npm test
npm run build
npm run check   # types, tests and build in one step
# Bot play under the table invariants (not part of npm test; exits 1 on a finding):
npm run soak -- --games 600
npm run soak -- --games 400 --policy seek          # works towards each act
npm run soak -- --games 400 --policy seek --act 4  # starts at the Servant of Flame
# Maintained browser suites, run by CI against the served production build
# (npm run build, then npx vite preview --port 5187 --host 127.0.0.1):
export BASE_URL=http://127.0.0.1:5187
node scripts/browser-check.mjs
node --import tsx scripts/review-browser-check.mjs
node --import tsx scripts/quality-browser-check.mjs
node --import tsx scripts/save-conflict-browser-check.mjs
node --import tsx scripts/milestone-offline-check.mjs
node --import tsx scripts/fish-audio-browser-check.mjs
node scripts/browser-first-check.mjs
node scripts/catalog-browser-check.mjs
# Significant-event presentation checks (isolated save/protocol fixtures);
# NATIVE_BASE_URL points at a build made with VITE_ENABLE_LOCAL_RULES=true:
NATIVE_BASE_URL=http://127.0.0.1:5188 node --import tsx scripts/milestone-browser-check.mjs
# Verify the production game:
BASE_URL=https://arkham-lcg.vercel.app node scripts/browser-check.mjs
```

The older scripted flows (`party`, `pacing`, `rules`, `timing`, `tabletop`, `refinements`, `discovery-motion`, `story-complete`, `chaos-draw`, `improvements`, `investigation-ability` `-browser-check.mjs`) expect `npm run dev` and are not part of CI. Most of them predate later changes to saving, paging and the introduction. On 21 November only `pacing` passed against the previous `main`; after this batch `pacing` and `improvements` pass and the others still fail as they did. Treat them as historical evidence until they are repaired.

Browser artifacts are written under ignored `output/` directories. Desktop is the current design priority. Scenario-chain tests use controlled fixtures and do not claim to establish full-game balance or exhaust every possible card interaction.

## Deployment

The private GitHub repository is [tuitamogamer-gpt/arkham-lcg](https://github.com/tuitamogamer-gpt/arkham-lcg). Vercel is connected to this repository; pushes to `main` deploy to production. `vercel.json` uses `npm ci`, `npm run build`, the `dist` output directory, and immutable cache headers for `/fonts` and hashed `/assets`. Stable artwork paths revalidate online, while the service worker serves cached artwork immediately and keeps visited images available offline. GitHub Actions runs the CI workflow on every push; to make a green check a condition for deployment, require the `verify` job in the repository's branch protection for `main` and merge through pull requests. Local Vercel configuration and environment files are ignored by Git and excluded from uploads. The page carries a `noindex` robots tag so the fan build stays out of search results.

## Art and attribution

This is an independent fan project, not an official Fantasy Flight Games product. Arkham Horror, its cards, text and the official card images remain the property of their respective owners. Preview image source URLs are in `docs/art-sources.json`; downloaded original scans, exact source URLs, and unavailable images are recorded in `docs/card-image-sources.json`. Originals live in `art-source/` and are not served; `npm run art` converts them into the WebP faces under `public/art/` (233 full faces of about 70–160 KB plus 360-pixel thumbnails of about 25–40 KB, instead of the former 250–350 KB JPEG scans). Refresh scans with `node scripts/cache-card-art.mjs` after a card sync, optionally selecting a comma-separated `CARD_CODES` list, then run `npm run art`. The campus illustration was created with the built-in image generation tool; its prompt and saved location are in `docs/art-direction.md`. Typography: Cinzel, Cormorant Garamond and DM Sans. Interface icons: Phosphor. Game symbols: ArkhamCards’ Arkham icon font (provenance in `docs/icon-sources.json`).
