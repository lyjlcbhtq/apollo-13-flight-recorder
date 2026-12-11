# Can the source answer the whole question?

**Later December 11 release.** The radio-frequency error documented below now has a regression check. The new build also added checks for unsupported counts and several action verbs. An independently withheld group of eight earned 7/8 on both that build and its predecessor. The missed factual question combined a crew count with time spent using a cartridge. [Known regressions](../qa/public-dec11/DETAIL-GROUNDING.md) · [Fourth frozen set and raw answers](https://github.com/lyjlcbhtq/apollo-13-evidence-audit/blob/main/DEC11_REVIEW.md)

The December 11 retrieval revision answered all 19 previously documented Apollo questions. In its final, independently withheld set, it answered the three documented questions and abstained on two of the three undocumented questions. It marked a question about radio frequency as supported even though its cited passage described a call and supplied no frequency. The retrieval code was frozen before that set ran.

## Outcomes by evaluation set

| Evaluation set | Original `c6bc040` | First candidate `4c63c52` | Second candidate `e48ee67` | Final `082b1ea` |
| --- | ---: | ---: | ---: | ---: |
| Seven original regression questions | 7/7 | 7/7 | 7/7 | 7/7 |
| Six additional regression questions | 6/6 | 6/6 | 6/6 | 6/6 |
| December 10 published six | **1/6** | 6/6 | 6/6 | **6/6** |
| Independent December 11 set of twelve | 9/12 | 9/12, first exposure | 12/12 | 12/12 |
| Independent December 11 set of eight | 5/8 | — | 5/8, first exposure | 8/8 |
| Final independent set of six | 5/6 | — | — | **5/6, first exposure** |

The evaluator authored and ran the three December 11 sets separately from implementation. A score after the first exposure is a regression result. The final six were used once. These small, deliberately selected sets describe the tested questions. They do not estimate accuracy for arbitrary questions.

The known-set replay requires every requested fact in the displayed answer and a link to the record supporting it. An undocumented query passes with an explicit abstention and an empty evidence ledger. The original NASA roster cards cite the mission overview at page level. Other records carry their source document locator when available. The unchanged six-question fixture, complete original and revised outputs, and reusable scoring script are available here. [Published fixture](dec10-public-six.json) · [Original replay](../qa/evidence-coverage/baseline-known.json) · [Revised replay](../qa/evidence-coverage/revised-known.json) · [Scoring script](grade_known.py)

## What changed in the workbench

Asking for both module pilots now follows the case’s actual crew-manifest links and cites each assignment separately. An origin and a planned destination must each appear in a source. An individual attribution needs a named actor in the relevant passage or a matching typed participant relationship. A collective photograph gives an empty answer when the question asks for its individual photographer. [Two cited roles](../qa/evidence-coverage/browser-roles.png) · [Collective attribution](../qa/evidence-coverage/browser-abstention.png)

The engine also distinguishes calendar dates, elapsed intervals, dimensional measurements, electrical quantities and equipment labels. It checks the requested property against the cited passage and preserves the full record for inspection. Coordinated questions share their event where the wording allows it. A supported passage appears once when it answers both clauses. Retrieval still uses the full-text and vector indexes inside the open Relate database. Citations require a live `DOCUMENTED_BY` edge. [Retrieval](../engine/retrieval.js) · [Fact matching](../engine/fact-evidence.js) · [Quantities and dates](../engine/attributes.js)

## Independent verification

| Check | Result |
| --- | --- |
| Regression suite with the official native CLI enabled | 25 test groups passed, zero skipped. Three fictional imported cases exercise different names, sites, instruments and recorded values. [Survey](../tests/fixtures/field-survey.json) · [Harbour](../tests/fixtures/harbour-log.json) · [Pier station](../tests/fixtures/station-log.json) |
| Production browser | All four guided leads, desktop and 390/768 px layouts, receipt replay, corrupted files, source inspection, and automatic demo passed. Additional checks ran eleven question flows and loaded the survey and Webb databases in the same tab. Chromium 158 reported zero page errors or external requests in those runs. [Guided report](../qa/evidence-coverage/browser.json) · [Question flows](../qa/evidence-coverage/case-browser.json) |
| Relationship comparison | Withholding the cartridge verification edge removed only the measured outcome from the original four records. Restoring the edge reproduced the original result. Independent Python verification also rejected four deliberately altered receipts. [Verification](../qa/evidence-coverage/receipts.json) |
| Inspectable source and graph paths | The exported pilot receipt replayed in Chromium. The independent Python reader verified three cited records, two graph paths and both relationship occurrences. Application and official Relate stdio MCP servers returned the expected data. Python, native CLI and official MCP agreed on 32 records. [Pilot receipt](../qa/evidence-coverage/role-receipt.json) · [Independent verification](../qa/evidence-coverage/role-verification.json) · [Native and MCP check](../qa/evidence-coverage/native.json) |
| Offline release | The ZIP's 21 production files matched the build byte for byte. Its extracted launcher served the app on loopback. A fresh browser displayed the South Pacific and April 17, 1970 with the splashdown citation. [Offline verification](../qa/evidence-coverage/offline.json) |

The evidence archive keeps SHA-256 `7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258`. The current offline ZIP is 3,748,070 bytes, SHA-256 `5e20f4786767e2651b054be8f3925f60fbe81ceb767aaccc7a49b26aa3894c0a`. The original ZIP remains downloadable at its original commit and has SHA-256 `2d1b9190db1aeafea35c29ff5ae93aa1e580a3263548ed6cc825269872680efa`. [Current ZIP](../deliverables/flight-recorder-offline.zip) · [Original ZIP at c6bc040](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/blob/c6bc0407abaa25f0d21d0be9dff91e16a8702530/deliverables/flight-recorder-offline.zip)

## Reproduce

Use Node.js 22.12 or later and the package lock. Set the `RELATE_BIN` environment variable to the official native Relate executable to run every native test. Python browser checks use Playwright with the Chrome channel. The receipt and MCP checks use the project's Python requirements.

```sh
npm ci
npm test
npm run build
python reviews/grade_known.py --revision 082b1ea5db2d028749509642c77b2ab6c2648d4a --out revised.json
python tests/verify_packaged_release.py --report offline.json
python scripts/verify_receipt.py qa/evidence-coverage/role-receipt.json
```

To replay the browser comparisons, build two case files with `node engine/build.mjs --input <case.json> --output <case.rl> --relate <official-cli>`. Use the survey fixture above and the Webb case. Serve `dist` on loopback, then run the two browser scripts. The optional model follow-up is separate from the deterministic brief evaluated here. [Webb case](webb-case.json)

```sh
python tests/browser_acceptance.py --headless --guided --url http://127.0.0.1:8976 --out browser-proof
python tests/fact_browser.py --url http://127.0.0.1:8976 --out fact-proof --survey field-survey.rl --webb webb.rl
```
