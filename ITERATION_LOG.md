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

