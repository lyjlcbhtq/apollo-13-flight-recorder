# Flight Recorder iteration log

This log uses local test evidence. The project started on 10 December 2026 in Shanghai time. The contest's five weighted criteria and the project's six-part internal review are recorded separately.

## Engineering decisions

- Use the Apollo 13 mission to make a relationship testable. An investigator asks a question, inspects the typed connection behind the answer and checks it against a historical source.
- Pin both native Python and browser WASM to Relate 1.6.0. Treat the released interfaces as the contract. Read the package distribution and run it before claiming support.
- Keep the primary experience independent of model access. A native optional model tool chooses a connected record. Its choice must correspond to an actual edge before the app returns supporting context.
- Use a checked-in native single-file store so a judge can inspect the data independently in a second runtime.

## Round 1 · A real query reaches the screen

**3.17/10.** The first working slice created a native store, executed a read-only Cypher query through the CLI and rendered Aquarius → SUPPORTED → Apollo 13 crew in Chrome and the in-app browser. It answered one question, linked only to the general mission page, and had no agent. The reviewer asked for precise citations, more than one hop and an experiment that could falsify a graph explanation. [Prototype and screenshot](qa/round-1) · [Scorecard](reviews/round-1.md)

## Round 2 · A controlled experiment in WASM

**8.57/10.** The next build shipped 20 historical events, typed edges and seven source records in a native archive. It executed both index searches, highlighted a path, exported a byte-identical file and ran through native Python and MCP. Headed Chrome exercised all four leads, withhold/restore, invalid import, mobile layouts and query trace. Cutting the verification link removed the cabin reading while preserving the direct adapter match. The source URL, a clipped phone label, counterfactual questions and the light model's search for a follow-up all needed work. [Historical browser evidence](qa/round-2) · [Original checkpoint for those receipts](qa/round-2/archive.rl) · [Scorecard](reviews/round-2.md)

## Round 3 · Reproduce a claim in another process

**9.08/10.** Fixed a failing mission-report link and added PDF page fragments and printed-page locators. Improved handling of reported events, methods, event times and unsupported questions. Added a native receipt checker that detects a changed fingerprint, citation, relationship or withheld path. Verified independent data changes reach WASM after re-import. The unattended guide finished in real Chrome. A screenshot still clipped a node label at 390px. The 0.5B model reached genuine neighbors but frequently chose the wrong semantic role. [Browser rerun](qa/round-3/browser.json) · [Scorecard](reviews/round-3.md)

## Round 4 · Release and independent replay

**9.52/10** across the six internal criteria. The same reviewer awarded **96.1/100** in a separate simulation of the five official weights.

- Reworked the map to show the selected path among all returned branches. Wrapped endpoint labels at phone width, increased Cypher and locator type sizes, and checked text bounds in headed Chrome. [Final screenshots](deliverables/screenshots)
- Made the receipt reusable in the browser. Opening it reruns the original question with its exclusions and checks the resulting text, citations and ordered paths. A failed replay keeps the previous investigation on screen. [Final browser report](qa/final/browser.json)
- Added editable case JSON import/export. A second reviewer built a different archive using two NASA Webb deployment events and inspected its real results through the product. [Webb case input](reviews/webb-case.json)
- A larger local model selected the expected neighbor in three of four held-out questions. Both tested models chose only real graph edges. The optional panel now shows every candidate's direction and summary for inspection. [Provider comparison](reviews/local-inference.md)
- The first video edit advanced scenes before their narration. Re-anchored the screen recording to the first navigation, then opened and decoded the final 1080p MP4 and checked all nine chapter views. Its model chapter shows a real 1.5B call with six eligible connections. [Decoded media check](qa/video.json)
- Reinstalled from the public registry, ran eight engine tests on two Node versions, launched an extracted offline ZIP through its Windows launcher and exercised native Python, both MCP surfaces and the historical questions. [Clean-room verification](qa/clean-room.md) · [Acceptance report](qa/TEST_REPORT.md)

The model still sometimes confuses a supplier and a recipient. No classroom deployment or official judging decision is claimed. [Final independent assessment](reviews/final.md)

## December 10 · Submission

Devpost displayed “Project submitted!” for Flight Recorder — Apollo 13. The published page lists the Relate by Neo4j Hackathon and embeds the narrated YouTube demo. The submission identifies the checked-in `public/data/apollo13.rl` as a single-file store and describes the browser’s in-memory working graph. [Devpost project](https://devpost.com/software/flight-recorder-apollo-13) · [Submission receipt](deliverables/screenshots/08-devpost-submitted.jpg) · [Captioned video](https://youtu.be/pUG1QbM8AL4)


## December 11 · Retest the free-text workbench after public submission

An independent review had found that only one of six additional questions was answered to the citation standard. The revised investigator follows source-linked crew roles, checks whether every requested fact has evidence, and distinguishes the physical quantity being requested from a related value. It now passes all six known cases and preserves the earlier thirteen. Three separately frozen evaluation sets had 12, 8 and 6 questions. Their first attempts scored 9, 5 and 5 respectively. After the first two sets were used for feedback they became regression checks. The final previously unseen set scored **5/6**. A quotation from Swigert’s transmission was wrongly treated as support for its radio frequency. [Scores and failure](reviews/evidence-coverage.md) · [Question-by-question receipts and archived revisions](https://github.com/lyjlcbhtq/apollo-13-evidence-audit/blob/main/DEC11_REVIEW.md)

Released the revised engine on the original GitHub Pages address. A fresh Chrome 158 session ran all four leads, removed and restored the verification link, exported and reimported the same native database, replayed both receipts, rejected corrupted inputs, and ran the automatic demonstration to completion. The browser recorded no console errors, failed requests or off-origin traffic. The same six known questions can be tried against both recorded versions in the companion audit. [Public Chrome result](qa/public-dec11/browser.json) · [Live crew assignment](qa/public-dec11/official-roles.jpg) · [Compare the two versions](https://lyjlcbhtq.github.io/apollo-13-evidence-audit/site/)

At 11:01 Beijing time the three Devpost entries still shared the earlier project story. The revised description now leads with the four-to-three cabin-air experiment, distinguishes the local model and the default investigator, discloses how each entry used the work and links to the December 11 evaluation. A new browser tab showed the updated story with all three original submission numbers. [Published story](https://devpost.com/software/flight-recorder-apollo-13) · [Rendered revision](qa/public-dec11/devpost-story.jpg)

## December 11 · Reader-selected links and the Webb archive

The morning evaluator scored the previous release 79/100 using the organizer's five weighted criteria and recorded three failures on five questions. The revised engine passed those five as known diagnostics and all 29 automated test groups. A separate frozen set of eight scored 7/8 on the previous and new engines. Both answered a compound question about cartridge use with the crew count alone, omitting 27 hours. The final software lets a reader choose any link in the original result, save the counterfactual receipt and replay it. Removing the ground-test link and removing the measured-result link give two different outcomes to the same cabin-air question. A second native archive can be opened from **Sources** to inspect Webb mirror deployment. The public browser and offline checks compare real records across both case files. The Devpost page was updated again after publication. [Earlier jury report](qa/public-dec11/JURY-FINAL.md) · [New regression results](qa/public-dec11/DETAIL-GROUNDING.md) · [Public tests](qa/public-dec11/final-release/edge-selection.json) · [Public assets](qa/public-dec11/final-release/published-files.json) · [Submitted story](qa/public-dec11/final-release/devpost-final.jpg)

The final separate model jury, uninvolved in development, scored this release **84/100**: 27/30 for connected context, 18/25 for functionality, 16/20 for usefulness, 14/15 for documentation and 9/10 for creativity. Its different frozen sample passed 5/8. The three failures were two missed documented facts and a qualitative observation incorrectly accepted as an oxygen loss rate. This assessment falls below the project's 95/100 target. [Final jury and evidence](qa/public-dec11/final-release/独立评审.md)

## December 12 · Check each requested fact against its source

An Apollo question about pounds of oxygen lost per minute previously returned four related records. None gave a numerical rate. The investigator now requires an explicit amount per time for the substance and units in the question. Six phrasings for Apollo return no evidence. A separate harbour fixture verifies that measured flow still produces a citation and that total mass, elapsed time, a planned rate or a different substance cannot supply one.

Two earlier misses now quote the original passages about the stiff book cover and the missing exterior panel beside the high-gain antenna. A question about both Webb deployments now shows January 5 and January 8, 2022 with separate NASA citations. Removing either source link withholds the compound answer. The tripod comes from the cited event title and its date from the same record's text. The Apollo and Webb database files are unchanged.

The [disclosed review questions](qa/dec12-review/questions.json) passed all ten checks, plus two older controls, in the [local replay](qa/dec12-review/relation-ready.json). Across the eight December 11 questions only the three previously identified misses changed status or citation IDs. These were development regressions. The independent December 11 score above remains the historical result.

Native CLI and MCP both returned the same 32 rows as the Python checks. Fresh no-key receipts for the Webb dates and tripod, the Apollo panel and the unsupported leak rate also replayed against the two native databases. The dependency emitted a Pydantic configuration warning while starting the Python MCP check. All asserted checks passed.

All 36 Node test groups passed, including the two [documented-relation groups](tests/documented-relations.test.mjs). The production bundle is `index-D_mFdq4H.js` (SHA-256 `b8926718b6acc59e5680e732d1854deaa405e9594b4b049caf92033645288c19`). The 3,757,245-byte offline ZIP contains 22 site files identical to the production directory. All 27 ZIP entries passed CRC verification. ZIP SHA-256 is `35be3a2260657ed5a2b92424f60838f6428119347541b0665dc83fd81ad3e994`.

## December 12 · Published workbench and source lookup

The first December 12 revision added checks for the type and units of a claimed rate, linked materials, equipment adjacency and dated deployment milestones. A new twelve-question independent review of that revision passed 5/12. An intermediate passage-index revision then passed 3/8 previously unseen questions and 5/12 on the previous set. Several rejections hid facts present in the archive. Both evaluations retain the failed answers. [First independent run](qa/dec12-blind-final/FIRST_RUN.md) · [Second independent run](qa/dec12-blind-final/SECOND_RUN.md)

The next revision separates paired questions about a numbered subsystem and distinguishes elapsed time from physical distance. In the live no-key browser, the investigator cited the near-zero oxygen flow to fuel cells 1 and 3 separately from the crew's shutdown of fuel cell 2. It also answered when Odyssey returned to full power, opened the Webb file and cited both mirror deployment dates. It continued to decline the unsupported oxygen mass-loss rate. [Browser check](qa/dec12-ui/fuel-cells-final.jpg) · [Time and compound checks](qa/dec12-compound-and-time.md)

A reader who gets a refusal can now search the open file's stored passages. A keyboard search for “cooling garment” returned the curator's summary and the printed transcript pages. Switching to Webb cleared the query and its results. The same words yielded no Webb matches, while “tripod” found the secondary support. The independent evidence receipt stays unchanged during keyword lookup. The combined build passed 49/49 test groups. [Browser search](qa/dec12-ui/source-search.jpg)

The last revision repaired two previously observed failures. It cites the brief loss of telemetry together with the main bus B voltage alarm and withholds the unstated material of Webb’s tripod. All 51 test groups passed, with native Relate available. Independent replay of the three disclosed question sets passed 5/12, 4/8 and 3/6. All eight absent facts were correctly withheld, while only four of the eighteen supported questions received a complete automatic answer. The preceding build received 81.9/100 in a simulated judging panel. These are separate measures. [Repair tests](qa/dec12-material-and-alarm.md) · [Panel report](qa/dec12-final-jury/FINAL_REVIEW.md)

## December 12 · Related reading in the first screen

A question about an absent detail now returns a refusal followed, when relevant, by up to two records from the open archive. Each shows the stored wording, a citation and its printed locator. These suggestions keep the exported evidence and path counts at zero. On a 390 × 844 browser the reader could see the refusal, its context-only label, the paragraph and its publication link in one screen. The desktop keeps the map beside the brief. [Mobile browser](qa/dec12-ui/related-mobile.png) · [Desktop browser](qa/dec12-ui/related-desktop.png)

The complete native-enabled suite passed 57/57. The source-ready and offline builds referenced `index-CS3hvDIi.js`. Eight questions frozen before this evaluation produced three complete automatic results, including both correct refusals; all five missed positive cases showed a relevant publication in the first two cards. A reviewer followed the first recommended link to PDF page 54 (printed 6-10) and verified both cabin-air readings directly. The simulated panel gave 83.6/100 using the five official weights. The evaluator helped develop the reading feature. [Frozen questions and five scores](qa/dec12-final-jury/FLAGSHIP_INDEPENDENT_REVIEW.md) · [Recorded regression on 26 earlier questions](qa/dec12-final-jury/RELEASE_REGRESSION_BZO0p7At.md)

The public Pages revision `4fe4e45` served the tested reading section. The entire 3,769,159-byte public offline ZIP matched the local file, passed its CRC checks, and contained all 22 site files byte for byte. Its SHA-256 is `ac24a66b62a2f3a20b2de3e2479b29436ffb5e35aacf3b1608868d7677142aa1`. The live JavaScript matched the built file at SHA-256 `d87d4f2907964315704500ae8417fd3b22df21d1b49fd71d6272838873e1c52c`. [Public browser screenshot](qa/dec12-ui/public-related-final.jpg)

## December 12 · Instrument functions and supported actions

A new equipment query links the named subject, an asserted action, its object and the primary-source record in the live graph. It guards against treating presence or a power transfer as evidence that an instrument carried out a measurement. In an input-function example, withdrawing the equipment edge removed both the source record and the graph path. In the browser, a question about radar powered by the entry batteries was withheld, with a separate reading suggestion for the charging timeline. A second, looser question about what radar measured using fuel-cell electricity still produced an unrelated shutdown narrative. [Positive](qa/dec12-ui/system-function-before.jpg) · [Edge removed](qa/dec12-ui/system-function-withheld.jpg) · [Missing radar evidence](qa/dec12-ui/equipment-action-refusal.jpg)

An independent, subscription-authenticated GPT-6.3 Astra review of the candidate identified five reproducible issues, including decimal truncation and attributing a delegated action to the wrong instrument. All five failed on the original candidate and passed after the repair. The integrated release passed 68/68 native-enabled engineering tests, a 32-row native/WASM/MCP comparison and 13 two-reader evidence receipts. Six receipts contained sourced claims. Seven contained refusals. [Native release gate](qa/dec12-release-gate.md)

A previously disclosed 23-question study improved from 14/23 to 17/23. The change removed three false claims of support. Complete answers to its eleven answerable questions remained at 6/11. These figures measure a development set. An earlier frozen 12-question study on the preceding version scored 4/12, all four successes on missing details.
