# Independent retest of the passage-index candidate

**Original questions, now regressions: 5/12 (previously 5/12). Fresh questions: 3/8.** Six fresh questions had answers in the shipped passages. The system answered one of those six and correctly declined both genuinely missing details. All five fresh false negatives returned no evidence. These small, purposive samples do not estimate population accuracy.

The reviewer copied the designated working source, public data, front-end files and package metadata from the retained lab into an isolated directory before testing. The lab omitted the project README, so a copy of the current project README was used for the runner's documentation fingerprint only. A separate Vite rebuild of the isolated code reproduced `index-zCKNL0GP.js`, SHA-256 `bb6c8e8558644503d01007a77f4c53dbe03997d62006911fb134f537e2d977b3`. The shipped archives were unchanged. The fresh [eight questions and rubric](second-blind-questions.json) were frozen under SHA-256 `2977cf02d39761319402200950b0824d0de169d3aad765ed5f70eb01206fe865` before either suite ran on this candidate. The two-event Webb archive had few untested positive details, so the new sample contains seven Apollo questions and one Webb provenance question.

The real WASM investigator returned the same answer text, status and evidence as the first build on every [old question](observed-index-zCKNL0GP.json). New developer test wordings about fuel cells do not demonstrate that the original A3 wording works.

| New item | Verdict | Passage check |
| --- | --- | --- |
| N01, bag origin | Miss | The bag came from a cooling garment. The answer interpreted origin as an unrelated place. |
| N02, time before reentry | Miss | Odyssey returned to full power about two and a half hours before entry. The answer treated “how far ahead” as a physical dimension. |
| N03, radio interval | Miss | The crew-call record states a fifteen-second gap. The system declined. |
| N04, Aquarius supplies | Pass | The answer and verified source identify both oxygen and electrical power. |
| N05, burn duration | Miss | The post-flyby descent-engine firing lasted 263.82 seconds. Its record distinguishes it from the earlier 34.23-second burn. |
| N06, departure and splashdown dates | Miss | The launch and splashdown records give April 11 and April 17, 1970. Neither reached the answer. |
| N07, controller name | Pass | The record attributes selection of the Pacific recovery area to controllers collectively. No individual is named. |
| N08, receiving ground station | Pass | The Webb case documents a wing latching and names no receiving station. |

One of five fresh single-record positives passed. The two-record date question failed. The answer to N04 attached the correct NASA page and passage locator. The official native Relate CLI independently traversed the source links in both read-only files. Every required passage and cited source was present, and the two nearby passages associated with genuine negatives did not contain the requested information. The [native references](second-native-reference.json) and [first raw observations on new items](observed-index-zCKNL0GP-new-eight.json) accompany this report.

This run establishes no general gain in open-ended answering. It does preserve the distinction between known demonstrations and fresh phrasing. No browser was opened, and no optional external model was used. No production source was changed during the audit.
