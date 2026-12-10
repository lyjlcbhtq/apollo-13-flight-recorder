# Flight Recorder · final independent review

**Simulated score under the contest rubric: 96.1/100. Internal six-criterion mean: 9.52/10.** These scores cover the frozen local release reviewed on December 10, 2026. The organizer determines eligibility and awards. Public repository access, the required `relate` topic and Devpost submission still require separate confirmation. [Official rules](https://relate.devpost.com/rules)

## Contest rubric

| Criterion | Points | Evidence and deduction |
| --- | ---: | --- |
| Relate and connected context | 29.4/30 | Keeping the query and direct match fixed, withholding one stored edge removed exactly the measured outcome. Restoring it brought the outcome back. Both receipts replayed. The archive contains one fully developed, editor-curated mission. |
| Functionality and completeness | 24.3/25 | Search, investigation, source inspection, edge withholding, receipt replay, case authoring, native access and offline launch worked. The optional model can choose a relevant-looking neighbor that answers a different question. |
| Usefulness | 18.4/20 | An instructor can carry a historical claim, source locator and supporting path into a lesson. An investigator can challenge one link and compare the evidence. Two independently authored small cases opened successfully. A classroom or investigation-team trial would provide evidence of everyday value. |
| Documentation and reproducibility | 14.6/15 | The independent clean build passed all eight tests on two Node versions and reproduced the archive byte-for-byte. An isolated Python 3.8 installation launched the ZIP. Running the optional local model requires a separate server and model download. |
| Creativity | 9.4/10 | A reader can remove an editorial connection from an investigation, see which claim disappears, then hand someone else a receipt to repeat the experiment. The archival subject and the general evidence-graph idea are familiar. |

## Internal scorecard

| Criterion | /10 | What earned the score |
| --- | ---: | --- |
| Creativity | 9.4 | The controlled edge experiment makes an editorial choice visible and reproducible. |
| Usefulness | 9.3 | Cited findings answer concrete questions. Custom archives work, with limited evidence of value beyond the tested cases. |
| Completeness | 9.8 | The frozen package launches offline, preserves native file bytes and handles altered inputs. Authored cases enter through the same interface. |
| Clarity | 9.6 | The final desktop and phone views show seed, connected observations and sources. The 90-second captioned recording demonstrates the entire investigation. Reading the full source still requires opening its locator. |
| Graph context | 9.8 | Four executed Cypher stages expose retrieval, paths and citations. The controlled removal isolates exactly one outcome. |
| Agent integration | 9.2 | Native MCP tools and the real local model use the same archive. The user can inspect every eligible neighboring record. The 1.5B model chose the intended follow-up in three of four additional questions. |

Prior equal-weight scores were **3.17**, **8.57** and **9.08**. The initial prototype performed one query. The second review found weak briefs and phone clipping. The third still found a missed event time and weak local-model choices. The original evidence and scores are preserved. [Round 1](round-1.md) · [Round 2](round-2.md) · [Round 3](round-3.md)

## Decisive checks

- **Measured outcome.** For the cabin-air question, the same direct record remained present throughout. Four evidence records became three after withholding `adapter-assembly.verified_by.co2-recovery`, then four after restoration. The same two source publications remained represented. Printed page 6-10 of the mission report describes the initial 14.9 mm Hg reading and a range of 0.1–1.8 mm Hg during use of the supplemental cartridges. The range covers a period of operation. [Baseline](../qa/final/baseline.json) · [Withheld receipt](../qa/final/withheld.json) · [NASA mission report, PDF page 54](https://apollojournals.org/afj/ap13fj/pdf/a13-mission-report-197007.pdf#page=54)
- **Questions written before testing.** The initial seven exposed incomplete factual briefs and an unsupported counterfactual answer. Five of six additional questions initially met the expected outcome. The missed Aquarius separation time appeared after a general time-lookup fix. All 13 now pass as regression checks. Their replay scores describe known questions in one mission. [Initial seven](retrieval-initial.json) · [Revised seven](retrieval-final.json) · [Fresh six](retrieval-holdout.json) · [Revised six](retrieval-holdout-replay.json)
- **Independent authoring challenge.** On the frozen code I compiled a fresh Webb mirror-deployment archive with two events, two NASA sources and one chronological link. Chrome opened the 36,864-byte file. On the first run, “Which primary mirror wing latched?” returned `wing` first, followed by `secondary`. Its SHA-256 was `f21b61aafa0c06b72940d4150d1cf709099c3bf7e86aee9d2d5c7b7615b0ea7f`. The clean-room reviewer separately imported an independently authored greenhouse repair log in the extracted final ZIP. [Editable Webb test input](webb-case.json) · [Independent greenhouse and package tests](../qa/clean-room.md)
- **Model relevance.** With the same prompt, the 0.5B and 1.5B local models selected the intended record in one and three of four additional cases, respectively. All eight choices had a real edge and source. Both models missed which spacecraft supplied charging power. The interface exposes alternatives so a reader can inspect which endpoint supplied the power. The small sample supports a comparison on these prompts only. [Exact models and model outputs](local-inference.md) · [Browser call with six eligible edges](../qa/model-browser.json)
- **Release and presentation.** I verified the final video hash, decoded all 2,251 H.264 frames and inspected a frame inside each of the nine chapters. Expanded evidence appears at 31.6 seconds, the withheld graph at 40.7, the query trace at 54.4 and the replay confirmation at 63.6. At 75.0 seconds the screen shows Qwen2.5-1.5B-Instruct selecting the cartridge adapter via `ADDRESSED_BY` from six candidates. The final 390-pixel capture fits both ends of the connection. The clean-room run reproduced all 26 final ZIP members and exercised the application with outside network requests blocked. [Video](../deliverables/flight-recorder.mp4) · [Scene timing](../deliverables/recording.json) · [Phone capture](../qa/final/width-390.png) · [Clean-room evidence](../qa/clean-room.md)

The reviewed video has SHA-256 `318e36caeeb7b62867a8d0d88272fd014a6038db20ae5d692a794ddd51869c63`. The reviewed offline ZIP has SHA-256 `2d1b9190db1aeafea35c29ff5ae93aa1e580a3263548ed6cc825269872680efa`. The remaining product weakness is semantic role selection by the optional model. A larger set of unseen supplier/recipient and observer/reporter questions would measure how often that error occurs. [Acceptance report](../qa/TEST_REPORT.md)
