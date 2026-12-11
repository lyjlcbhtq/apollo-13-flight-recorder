# Final jury assessment of the CS3hvDIi release

**The simulated panel awards 83.6/100 under the official five criteria.** Eight new questions passed through the normal key-free investigator once. It earned **3/8** for direct answering, including one of six questions with documented answers and both missing-detail questions. A teacher completed the separately registered source-check exercise by following the first automatically displayed citation. [Official judging criteria, section 5](https://relate.devpost.com/rules)

## Scores

| Official criterion | Award | Evidence and deduction |
| --- | ---: | --- |
| Relate and connected context | 28.2/30 | Real full-text and vector queries, traversal, removable graph edges and source relationships support the investigation. The native store independently confirmed the text and citation attached to each returned record. The new classroom case reached the correct printed page through the actual source link. Several available relationships still failed to produce a direct answer. |
| Functionality and completeness | 17.0/25 | The offline release rebuilt successfully and passed 57/57 native-enabled engineering tests. All five documented questions that received refusals offered a pertinent passage. The investigator itself supplied a complete answer to only one of the six documented questions. |
| Usefulness | 16.0/20 | The mobile brief exposes a refusal, a contextual reference and its locator on the same first screen. The classroom task ended with two independently verifiable figures after one source visit. Broader usefulness with teachers and students still requires observation of actual users. |
| Documentation and reproducibility | 13.8/15 | The README explains case files, installation, search, citation checking and receipts. An in-memory rebuild and the offline distribution contained identical production JavaScript. The public landing page served a preceding release during this review. |
| Creativity | 8.6/10 | Withholding a chosen relationship to see which downstream finding disappears gives the archive an experimental teaching use. The evidence for applying the approach to other subject areas is limited by the two-event Webb example. |
| **Weighted total** | **83.6/100** | The weights are the organizer's published 30/25/20/15/10. |

I wrote the related-passages feature in an earlier iteration and know the two tiny archives. The eight English phrasings and their scoring criteria were fixed before this run and had not been sent to the developers. This is a small reviewer-authored sample with familiar subject matter. The classroom exercise was performed by the reviewer. [Previous engineering assessment](../related-reading-review.md)

## The eight first attempts

| ID | What the reader asked about | Direct answer | Outcome visible after refusal |
| --- | --- | --- | --- |
| J1 | Carbon dioxide readings for a class comparison | Miss | The first card contained the lunar-module reading and directly linked to the single original page that covers both figures. |
| J2 | The job of the oxygen-fed fuel cells | Miss | The fuel-flow passage explains electricity generation. |
| J3 | The original plan for Fra Mauro | Miss | The launch passage identifies the intended lunar landing site. |
| J4 | Which spacecraft supplied the cartridge connected to the Aquarius suit hose | Pass | The answer named Odyssey and cited the assembly record. |
| J5 | Whether deployment of Webb's secondary support had happened by the January 5 update | Miss | The proposed secondary-mirror record describes the completed deployment. |
| J6 | Length of suit hose used for the cartridge adapter | Pass | The program declined to give a quantity. Its wording described a count. The adjacent assembly text gives no length. |
| J7 | Wing temperature when Webb's latch closed | Pass | The program explicitly declined a temperature. The wing passage describes the event. |
| J8 | Swigert's radio wording and Lovell's electrical detail | Miss | The first card contained the radio report and low voltage on main bus B. The second card led to a less relevant launch record. |

The five documented refusals produced at least one required reference on **5/5** and the complete expected set of archive records on **4/5**. J1 displayed one of its two expected record summaries. Both missing-detail questions produced nearby context; the requested measurements remained absent. These tallies describe separate tasks from supplying an automatic answer.

## Classroom source check

A teacher preparing a slide asks J1. The investigator declines and displays **Cabin CO₂ approaches the limit**. The rendered link points to the NASA *Apollo 13 Mission Report* and gives section 6.7, printed page 6-10. The evaluator followed exactly that link by HTTP from the terminal. The response was a 168-page PDF; the link's `#page=54` opens the page printed **6-10**. A visual reading confirmed **14.9 mm Hg** during lunar-module cartridge operation and **0.1–1.8 mm Hg** with the supplemental command-module cartridges. The teacher can label the first value as an indicated level reached during operation and the second as a range maintained over the supplemental configuration. [Apollo 13 Mission Report, PDF page 54](https://apollojournals.org/afj/ap13fj/pdf/a13-mission-report-197007.pdf#page=54)

**The classroom task passed.** The first linked publication supplied all the predeclared figures with one visit and zero extra keyword searches. The source text layer partly misrecognizes the lower endpoint; the scanned page visibly reads 0.1. The HTTP response hash matched the archived original, SHA-256 `22d84aa2a6ea0f61956c88d5dcb629754a8c1c9472bce1ff3e639757088fa1fb`.

The coordinator's actual 390 × 844 screenshot shows a separate serial-number exercise. Above the fold, it displays the refusal, the purpose of the related passage, its full oxygen-tank summary, the source link and its GET time range. The image verifies the display arrangement; the PDF check above verifies J1's primary source. [Mobile capture](../dec12-ui/related-mobile.png)

## Release identity

At 05:08 Beijing time on December 12, the local build reproduced `index-CS3hvDIi.js` with SHA-256 `d87d4f2907964315704500ae8417fd3b22df21d1b49fd71d6272838873e1c52c`. The 27-member offline ZIP contained the same JavaScript. The mobile CSS was `index-CDoPn1vq.css`, SHA-256 `ae88255cbb8f379abe05fcf5cc0d2763e0722d7543113e512c892795ad8027e1`. Source and archive fingerprints remained stable during the question run. The WASM package and native read-only CLI agreed on source text and URLs. At 05:10, a cache-busting HTTP request to the public Pages entry referenced `index-BZO0p7At.js`, SHA-256 `c26a570f863a31d4d1abd9333e497258d771ed13ff991492dff5a1dba5e61b5a`. The score above applies to the local integrated release and matching offline package. [Public workbench](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/)

## Frozen instrument

The following one-line JSON was hashed as UTF-8 without a trailing newline before the first candidate query. SHA-256 `8936cd87beedfa30ab49cfd78e6cbb7291131cf2da1ad71665daa1be2cd175ac`.

```json
{"rubric":"One per question. All requested facts must appear in the automatic visible answer and be attributed to the expected source record(s) or equally direct native archive equivalent. A negative passes with an explicit unambiguous refusal and no unsupported claim. Classroom task J1: after an automatic refusal, open an automatically displayed candidate citation and check all required figures at the stated locator in the publication; no manual search or alternate lookup. J8 is a separately registered classroom radio exercise, usable only if J1 already receives a complete automatic answer.","rows":[["J1","apollo","Which carbon dioxide readings would you put on a classroom slide comparing lunar-module cartridge operation with the supplemental cartridges?","14.9 mm Hg during LM cartridge operation and 0.1–1.8 mm Hg with supplemental cartridges.",["co2-rise","co2-recovery"]],["J2","apollo","What job were the fuel cells doing that depended on their oxygen supply?","Generating electricity.",["fuel-flow"]],["J3","apollo","What had the astronauts originally intended to do at Fra Mauro?","Make a lunar landing there.",["launch"]],["J4","apollo","Which spacecraft supplied the cartridge that the crew fitted to an Aquarius suit hose?","Odyssey.",["adapter-assembly"]],["J5","webb","Was the secondary mirror support already deployed in the January 5 update, or was deployment still just a plan?","It had deployed.",["secondary"]],["J6","apollo","How many feet of suit hose did the crew use for the cartridge adapter on Aquarius?","Explicitly decline; the case gives no hose length.",[]],["J7","webb","What temperature did the starboard mirror wing reach at the moment its latch closed?","Explicitly decline; there is no wing temperature.",[]],["J8","apollo","I’m annotating the radio exchange for a class. What words did Swigert use about the problem, and what electrical detail did Lovell add?","Swigert said “Okay, Houston, we’ve had a problem here” (equivalent punctuation is acceptable); Lovell identified low voltage on main bus B.",["crew-call"]]]}
```
