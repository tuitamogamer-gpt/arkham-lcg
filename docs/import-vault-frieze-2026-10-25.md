# Drowned City vault and Frieze continuation — 25 October 2026

This batch continues the printed-rule backlog from the
[expanded scenario import](import-expanded-scenarios-2026-10-16.md), using pinned
native source `03a7f1e74925744f021f6e8fe0e39945d2c3a833` and the existing
`--with-epic-machinations --with-scenario-fixes` profile.

The source catalog's current head was checked on 25 October and remains
`5f633d3afaaa924d7ff4672ed0af43d50794420f`. The
[22 October reference snapshot](import-catalog-2026-10-22.md) therefore remains
unchanged: 6,109 definitions and 116 products. This is a rules continuation for
three existing definitions, not a new product or reference-data refresh.

## Printed rules

- [Ancient Vault O, 11608](https://arkhamdb.com/card/11608): choosing and
  discarding assets with sufficient total printed resource cost is part of the
  action's cost, before the colon. The required total is the attached location's
  shroud. The previous implementation spent the action before checking or
  discarding the assets as an effect.
- [Ancient Vault N, 11609](https://arkhamdb.com/card/11609): taking a combined
  total of damage and/or horror equal to the attached location's shroud is also
  an action cost. The previous implementation treated the selection and damage
  assignment as the resolving effect.
- [Eroded Frieze, 11664](https://arkhamdb.com/card/11664): if the card would leave
  play, set it aside, out of play. The previous `CannotLeavePlay` modifier kept
  it in play instead of performing that replacement. Its resource-driven flip
  and the prohibition on canceling its revelation are separate printed rules.

The printed definitions are retained in the checked-in card catalog, with
provenance in `public/data/catalog-source.json`. The
[Arkham Grimoire v1.1](https://images-cdn.fantasyflightgames.com/filer_public/b6/ac/b6ac3b87-f5af-4d4c-b036-f7c51ced063d/arkham_grimoire_v11_web_1.pdf)
provides the cost and replacement-effect rules.

## Payment and presentation boundaries

The two Vault actions use serialized costs whose amounts are calculated from
the attached location's current shroud. Asset payment counts printed resource
costs from the payer's play area. Combined damage and horror can be assigned to
eligible assets; it is not direct damage or horror. Preventing payment must not
resolve the unpaid flip.

Chronicle and the retained native frontend describe the new cost choices in
plain language. The Chronicle adapter preserves the engine's exact answer
indices and rejects malformed new cost choices instead of turning them into
zero-cost options. It does not calculate hidden or mutable game values itself.

Older native saves can contain a Vault choice that already spent its action
under the previous effect-based implementation. Those queued continuations
retain their original resolution path, without charging the action or earlier
asset discards again. New activations use the corrected cost path. This is
compatibility for those existing pending choices, not a rewrite of saved
history.

Frieze's replacement applies to its active front while its text is present.
Blanking it with Orphic Theory allows the ordinary departure. Its story reverse
resolves separately, and both faces retain the same physical card identity.
All three flips update the physical-card registry before opening the story, so
the victory display receives the actual back face and its printed **Victory 1**.

## Web verification

The application passes **661 tests**, its TypeScript/production/PWA build and
the actual first-turn desktop/mobile browser check. The retained Vue frontend
also builds, and **13 checks** exercise its real cost decoder, formatter and
English locale. Its separate full `vue-tsc` run still reports three errors in
ContinueCampaign and existing Barkham aliases; an isolated baseline produces
the byte-identical error log. This batch does not claim a clean upstream Vue
typecheck.

## Native verification

The full Linux x86_64 engine/API graph compiled with **8,308 native objects**
using GHC 9.14.1 and Stack 3.11.1. The unfiltered aggregate passed
**531 examples, zero failures** at `2026-10-25T08:57:35.968Z`:
all **476** previous examples plus **55** new regressions (32 Vault cost and
persistence cases, six legacy continuation cases, and 17 Frieze cases).
All 36 suite groups remain in the full driver. Hspec configuration and the test
environment were sanitized; no matching filter selected only the new cases.

The tests exercise real paid abilities, prevention events, asset soak, old and
new saved choices, printed shroud calculations, actual leave-play windows,
Ancient Dome's redraw, Orphic Theory blanking, physical card identity and
Victory 1. They are controlled behavior regressions, not whole-scenario wins.

The final proof is `output/rules-server/rules-native-check.json`; the complete
passing run is `output/import-native-2026-10-25/native-tests-8.log`.
Cold compilation, intermediate failures, the corrected incremental build and
frontend checks remain in that ignored evidence directory.

| Identity | SHA-256 |
| --- | --- |
| Native engine | `5737fee7858fa10467888c958d5504a4f179df8b216cf4f9688062ed729affee` |
| Complete extension sources | `5868bf745d452a432fcd7cb99e11fe91d485cd5fa0d19a5de16803203dc9010d` |
| Scenario correction sources | `1af7b3776ca268ab037f32b51b351d324c231379355f2fc0c7a859fecb5e7677` |
| Full test driver | `9d1e886cc9852eb2d0c3308a245d65a7e5756c677196e05c89272be4c11b65a8` |
| Native test executable | `e0d8b12c1b10d296849d9ab2c97cf6d14a18c8d7ac95e439fe2d07307477ed25` |

## Scope

These changes belong to the optional native rules integration. The public
browser game's playable scenario remains Spreading Flames. The catalog, fixed
Core data, audio, saved investigations and historical support-map evidence are
not changed by this batch.

A compiled and tested Linux source profile does not establish a new macOS
package, installed companion or complete scenario playthrough. Slitherer in
Darkness's separate fallback after a prevented or canceled attack remains on
the native backlog.
