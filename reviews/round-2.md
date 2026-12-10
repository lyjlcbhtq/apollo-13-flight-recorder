# Round 2 · Working investigative workbench

**8.57/10**, the equal-weight mean of six internal scores. This review covers the first working browser build, captured in `qa/round-2`. Its case file had SHA-256 `54ecb1e01ea5088a839e88d548c7f061738f29eb81249d34bcd01a79b8389fe2`.

| Criterion | /10 | Observed result and remaining work |
| --- | ---: | --- |
| Creativity | 8.8 | A reader can hold a search constant, remove one editorial connection, observe exactly which historical finding disappears, then share the two receipts. A mission timeline alone already exists. |
| Usefulness | 7.8 | Four of five independent factual questions surfaced the expected evidence in the ledger. The brief itself answered three. A time-and-place paraphrase missed splashdown, and the Houston adapter question returned readings without the intervention. |
| Completeness | 8.6 | Four case leads, query trace, source records, byte-identical file download and reopen, invalid-file handling, plus native and project MCP access worked. The submission video and clean-start documentation were pending. |
| Clarity | 8.4 | Desktop and tablet show the question, direct and linked records, units and evidence locator. On the 390-pixel screenshot, the right endpoint of the default two-node path is clipped until the diagram is scrolled. |
| Graph context | 9.4 | A genuine in-process full-text query, vector lookup, bounded relationship traversal and citation query drive the answer. Native and browser evidence agree. The report URL in this snapshot returned HTTP 500 on a direct GET. |
| Agent integration | 8.4 | The project MCP returned read-only native data. A real local model picked existing edges in 3/3 initial trials but the intended follow-up in only 1/3. Revising the prompt and using the verification relationship brought the same development probes to 3/3, including one single-option case. Independent follow-up trials remain desirable. |

For the carbon-filter question, hiding the verification edge preserved the direct adapter record, the rising concentration record and the ground design record. Linked records fell from three to two. Only the supplemental cartridge reading of 0.1–1.8 mm Hg disappeared. Restoring the link reproduced the answer, source URLs and paths. The 14.9 mm Hg reading describes operation of the LM cartridge, while the 0.1–1.8 range is documented across the supplemental cartridges' operating period. Neither is presented here as an instantaneous before/after measurement.

One unrelated question correctly returned insufficient evidence. A request for a hypothetical guarantee also lacked support, but received “supported” with an answer about trajectory. Fix that status and the missing date/location and method responses, then rerun the unchanged questions and record them as regression cases. [Original questions](independent-questions.json) · [Initial retrieval results](retrieval-initial.json) · [Native model baseline](model-initial.json) · [Revised model selections](model-format-revised.json)

The saved browser captures show [the desktop view](../qa/round-2/overview.png), [the mobile clipping](../qa/round-2/width-390.png), [the source record](../qa/round-2/source-record.png) and [the executed Cypher](../qa/round-2/trace.png). [Browser checks](../qa/round-2/browser.json) · [Full receipt](../qa/round-2/baseline.json) · [Receipt after withholding](../qa/round-2/withheld.json)
