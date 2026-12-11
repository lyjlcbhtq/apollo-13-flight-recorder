# Local verification of compound questions and relative intervals

This incremental candidate uses the previous passage-index release as its baseline. It does not change either database. The following checks deliberately target two observed faults. They are development regressions and do not replace independent blind results.

| Additional check on Apollo, Webb and the fictional port | Previous release | Candidate |
| --- | ---: | ---: |
| Supported answers containing every requested detail and its source | 3/11 | 11/11 |
| Correct refusals with no claims or citations | 11/19 | 19/19 |
| Earlier open-archive questions with changes to visible answer, status or ordered source IDs | — | 0/20 |
| Full test groups with the official native CLI available | 40/40 | 43/43 |

The original thirty passage-index checks still pass. An additional check verifies that two different facts from the same source remain separate claims and share the same citation number in the visible answer. The latest independent question set was not used as a development file.

The compound fuel-cell question now quotes the measured oxygen **flow** to cells 1 and 3, plus the separately recorded shutdown of cell 2. Neither passage measures remaining oxygen inventory. Asking for absolute depletion, a different substance, an unrecorded feature, or withholding either source produces no evidence for the whole question. When keeping a longer graph narrative, the investigator checks that every independently verified claim is visible under its own citation.

The interval question returns the source wording that Odyssey returned to full power about two and a half hours before atmospheric entry. Matching requires the two endpoints, direction and compatible measurement units. The port check distinguishes hours before an inspection from miles ahead of a convoy. The code does not infer intervals by subtracting unrelated times.

Four new app-format receipts were verified against native Relate. The complete fuel-cell answer verified two citations, the temporal answer verified one, and the two unsupported cases verified zero citations. Production bundle `index-uMk1GWkh.js` has SHA-256 `2480dbd2cfd8a603eb7496b6a1513688832362b6699193e4d3cc2202ca4bb3eb`.
