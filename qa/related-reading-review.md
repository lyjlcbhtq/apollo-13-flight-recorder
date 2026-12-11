# Related passages after an unanswered question

**Retain for integration testing.** The original question can take a reader directly to a cited archive passage when the investigator declines. The proposed change adds a small reading section to the brief, above its existing keyword-search button.

## Reader workflow

A teacher asks one question. On a refusal, up to two related event passages appear with their stored wording, publication links and locators. The label reads “For context only.” A reader can open a citation immediately or use the existing keyword search. When no passage qualifies, the existing search button remains available.

The lookup queries Relate's full-text event index, checks for shared words in the visible record title or text and traverses the stored source link. Alias-only matches are discarded. Two shared terms are required for a multiword question. A long single-word question can qualify on an exact match. Ranking favors the number of distinct matches and title overlap, with full-text rank breaking ties. This conservative rule is intended for named equipment, people or events. Paraphrases and unindexed entity-only records can be missed. The archive's small glossary vector encoder can retrieve distant topics, so this reading aid requires literal grounds the reader can inspect. The 24-record candidate limit and two-record display limit bound the amount of work.

## Scripted first-use evaluation

The invented conservation archive and seven questions were fixed before implementation. The test archive contained five fictional events, two publications and a typed relationship.

| Test | Observation |
| --- | --- |
| Four questions about an undocumented detail of a specific object | The original brief correctly declined. The expected passage appeared on the same screen for 4/4. Each linked to its publication and locator and contained the exact stored text. |
| Three unrelated questions | 0/3 displayed a passage. Two shared one incidental word with the archive. |
| Fourteen documented NASA questions that the production investigator declined | The proposed panel returned at least one required reference on 14/14, and all required references on 12/14. It missed one of two references on the Webb diagram question and on the Apollo departure/arrival question. These were known regression items. |
| Eight known NASA questions asking for details absent from the case | All eight surfaced thematically related records. A teacher still has to inspect the publication to determine what it establishes. For the tripod-material question, the second reference concerns a different mirror assembly. |
| Supported and unsupported briefs across 26 known NASA questions | All 26 answer texts, claim objects, statuses and exported receipt objects exactly matched the prior build. The contextual lookup took a median of 2.33 ms in this terminal run on the two small archives, with an observed maximum of 18.07 ms. |
| Imported native fixture and portable receipt | A native-built fixture was opened as a renamed file. After rendering the related passage, the refusal receipt replayed in WASM. The official native Python binding separately verified the file fingerprint and a receipt containing zero records and zero paths. |
| Engineering checks | 57/57 passed, including six new tests. Tests cover suppressed source links, unrelated terms, list size, escaped text, imported case isolation, receipt replay and lookup failure. |

This is a scripted workflow evaluation. Browser layout and interpretation by actual readers remain to be assessed. It matters that the contextual label stays visible together with the refusal, particularly on narrow screens.

The new case JSON has SHA-256 `7ab784f124f4c447c843c9ead990c792b6cafed85d061750a1fabd3e23764762`; the prespecified seven scenarios have SHA-256 `b711b28daeb585225257b780c4d71e1ba63b53bbb2aec4f3fd9602ac0947dcf0`. [Fictional archive](../tests/fixtures/fictional-conservation.json) · [Scenarios](../tests/fixtures/related-reading-cases.json)
