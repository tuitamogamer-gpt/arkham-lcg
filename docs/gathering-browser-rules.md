# The Gathering in the browser

The local 2016 Core catalog supplies the scenario card, agendas, acts, five locations, Ghoul Priest, Lita Chantler and two named Ghouls (01104–01119). The encounter deck adds the catalog quantities of Rats, Ghouls, Striking Fear, Ancient Evils and Chilling Cold (01159–01168). The 26 cards are shuffled at setup. Only the Study starts in play.

## Campaign assumptions

The supplied files omit the full campaign guide. The browser uses the existing difficulty bags with the symbols on The Gathering’s reference card. The Hallway connects to the Attic, Cellar and Parlor. The barrier prevents investigators from entering the Parlor until Act 3.

The browser records the numbered outcomes printed on the cards and uses these campaign conventions.

| Ending | Record |
| --- | --- |
| R1 | The house burns. The investigator controlling Lita becomes her bearer, or the lead takes her if she is uncontrolled. |
| R2 | The house remains. Lita does not join the campaign deck. |
| R3 | The investigators still in play are marked defeated. |
| Final agenda during Act 3 | The remaining investigators are defeated and each suffers 1 physical trauma. Investigators who resigned keep their status. |
| Resignation or defeat before resolving the act | The case closes without a numbered resolution. |

For either unnumbered ending, the browser keeps the Ghoul Priest’s survival in the campaign log and assigns Lita to her controller or the lead. Experience uses printed victory values on defeated enemies and cleared, revealed locations, with each investigator’s own weakness penalties. The browser awards no additional campaign-guide experience or trauma.

## Regression coverage

The tests in `tests/gathering.test.ts` exercise these outcomes, including a full solo game as Joe Diamond on easy difficulty, seed 1081. It plays the starter deck with the normal opening hand, token bag and encounter deck and reloads saves at clue payments, test decisions and chapter resolution.
