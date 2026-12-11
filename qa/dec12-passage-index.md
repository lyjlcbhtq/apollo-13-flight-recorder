# Local verification of the passage index

The production baseline was the release with the `index-D_mFdq4H.js` browser bundle. Neither shipped database was changed. This experiment reads individual statements from the open case and indexes explicit equipment actions and their arguments. Its matches must pass the existing Relate source check. Recognized date questions can use a neighbouring source to identify a named project. The supporting graph edge and both citations are then required and included in the receipt.

| Check | Baseline | Candidate |
| --- | ---: | ---: |
| Supported answers with the requested detail and source | 2/9 | 9/9 |
| Correct refusals with zero claims and zero citations | 12/21 | 21/21 |
| Previously disclosed questions with changes to the visible answer, status or ordered citation IDs | — | 0/20 |
| Full Node suite with the native Relate CLI available | 36/36 | 40/40 |

The first two rows use [the same engineering cases](../tests/passage-index.test.mjs) against both engines, including NASA's Apollo and Webb archives and a fictional pier log. The examples were selected to investigate a known weakness. These figures are development results. They do not estimate broad accuracy or replace an independent blind trial.

The Apollo compound answer quotes the source for fuel cells 1 and 3 losing nearly all oxygen flow and a separate record for fuel cell 2 being shut down. Complete oxygen loss, nitrogen rather than oxygen, the wrong number of units, and a withdrawn source produce no supported answer. The Webb compound answer returns January 5 and January 8, 2022. Removing the documented link between the events or the required source prevents it from claiming the same project context.

Four fresh app-format receipts were replayed against the native databases. The Apollo and Webb positive receipts verified two citations each. The Webb receipt also verified one graph edge. The unsupported-resource and withheld-edge receipts had zero citations. Native CLI and MCP parity were both 32, the databases were unchanged, and the existing receipt-tampering checks passed. The previously recorded Pydantic configuration warning recurred without failing an assertion.

The production JavaScript is `index-zCKNL0GP.js` with SHA-256 `bb6c8e8558644503d01007a77f4c53dbe03997d62006911fb134f537e2d977b3`. The default no-key query remains conservative. It cannot resolve arbitrary paraphrases, infer an unreported value, or identify an item when multiple source passages fit.
