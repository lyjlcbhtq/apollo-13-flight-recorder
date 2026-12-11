# Flight Recorder acceptance report

Tested on 10 December 2026, Shanghai time. The default experience was exercised in real, headed Google Chrome 158 on Windows. The inspectable case contains **39 nodes** (20 events, 12 people/systems/operations and 7 sources) and **74 relationships** (42 domain links and 32 citation links).

| Surface | Observed result | Evidence |
| --- | --- | --- |
| Clean source checkout | Public-registry installs, production builds and 8/8 engine tests passed on Node 22.12 and 24.18. The published bundle includes the pinned WASM interpreter. | [Independent release check](clean-room.md) |
| Native engine | Pinned Relate 1.6.0 CLI and Python, the project's domain MCP tools and the official `read_cypher` MCP procedure read identical mission records. The store fingerprint stayed unchanged. | [Interop transcript](native-interop.json) |
| Desktop investigation | All four leads returned records (4, 4, 3, 4). Real full-text, vector, traversal and citation queries appeared in the trace. Console errors, HTTP errors and off-origin requests all counted zero in the core journey. | [Chrome results](final/browser.json) · [Cypher screenshot](../deliverables/screenshots/05-cypher-trace.png) |
| Edge experiment | With the same cabin-air question and the same direct match, withholding the verification edge dropped only `co2-recovery`. Restoring it recovered the original records. The transcript and mission-report publications both remain represented in the remaining evidence. | [Baseline receipt](final/baseline.json) · [Withheld receipt](final/withheld.json) |
| Portable proof | Both browser receipts replayed against the original case. Native verification checked the file, cited text, URL, locator, edge direction and path membership. It rejected a changed fingerprint, locator, edge type, and a path that used a withheld edge. | [Native verification result](final/receipt-verification.json) |
| File handling | Browser export was byte-identical to the native archive. Reopening it worked. An invalid file and an edited JSON receipt preserved the previous investigation. An independently edited, recheckpointed native case changed actual WASM results. | [Browser probes](final/browser.json) · [Engine tests](../tests/engine.test.mjs) |
| Case authoring | Exported the actual curated data as editable JSON. A two-event revision built successfully, loaded in WASM and surfaced its altered source and typed link. A failed build preserved the existing output. Rebuilding the full starter reproduced the shipped archive byte-for-byte. | [Builder contract](../engine/CASE_FORMAT.md) · [Release check](clean-room.md) |
| Small screens and guided playback | Checked 390px and 768px layouts. The final carbon-map endpoint labels fit the panel. The five-step guided run finished unattended. | [Phone capture](final/width-390.png) · [Browser results](final/browser.json) |
| Offline delivery | A fresh unpack launched from a Windows path with spaces. The independent tester used the actual CMD launcher and an isolated Python 3.8.10 runtime, then exercised browser retrieval, export/reimport and receipt replay. The production app also ran below a nested URL prefix. | [Clean-room test](clean-room.md) |
| Local model | Real Qwen 0.5B and 1.5B models ran through llama.cpp. In four held-out follow-up questions, all selected edges existed. The larger model chose the expected record in 3/4, the smaller in 1/4. The final browser call used six candidate relationships. | [Model results and exact versions](../reviews/local-inference.md) · [Browser response](model-browser.json) |
| Historical questions | Original blind passes exposed a counterfactual false positive, unhelpful briefs and a missed event time. After fixes, all seven initial cases and all six additional cases passed as regression checks. | [First pass](../reviews/retrieval-initial.json) · [Revised seven](../reviews/retrieval-final.json) · [Additional first pass](../reviews/retrieval-holdout.json) · [Revised six](../reviews/retrieval-holdout-replay.json) |
| Presentation | Recorded the running production app in real Chrome, including a live local-model call, with English speech and burned-in captions. Independent PNGs were taken at native 2× device scale, including individual Cypher stages. The clipboard panel copied all four fields, with normal Windows line-ending conversion. | [Video](../deliverables/flight-recorder.mp4) · [Timing](../deliverables/recording.json) · [Capture gallery](../deliverables/screenshots) |

## Reproduce

Start the source or production server, then use the corresponding URL below. Browser QA requires a locally installed Google Chrome and the Python packages in `qa/requirements.txt`. The Playwright package may also need its FFmpeg helper for video capture (`python -m playwright install ffmpeg`). Native verification requires `requirements.txt`.

```sh
npm test
python tests/browser_acceptance.py --url http://127.0.0.1:5173 --out qa/replay --guided
python tests/receipt_checks.py qa/replay
python tests/native_interop.py --cli /absolute/path/to/relate
```

Set `RELATE_BIN` to the native executable for the npm suite's CLI integration cases. The pinned browser and Python paths were exercised locally. Cloud provider credentials, a public GitHub deployment and a submitted Devpost entry are outside these local test results.


## Published revision, December 11

The **11:16 engine with the later published interface** passed all 29 test groups with the native CLI enabled. On both 390 px and 1440 px Chromium viewports, a reader selected each of the Cabin air result's three relationships in turn, removed it, verified the one missing record, exported and reopened the receipt and restored the original list. The same sessions switched to the Webb mirror-deployment archive, answered the starboard wing question and returned to Apollo. A separate public session completed the full nine-part suite including the guided demo. The final package has 22 production files, 27 members and SHA-256 `08dac06427e7826b29f45147cae7e9ad34bd08be679d7d02bb511713319d2fe8`. [Selectable paths and Webb](public-dec11/final-release/edge-selection.json) · [Full public browser run](public-dec11/final-release/browser/browser.json) · [Offline validation](public-dec11/final-release/offline.json) · [Webb on the published site](public-dec11/final-release/webb-public.jpg)

### Earlier December 11 build

The revised engine passed 25/25 tests on the release machine with the native Relate CLI enabled. The offline ZIP unpacks to 21 production files that match the local production build byte for byte. A second, anonymous Chrome 158 session at the original public address completed nine end-to-end checks including automatic playback and .rl export, import and receipt replay. The exported .rl SHA-256 was `7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258`. This release preserves the database and changes the retrieval code. [Offline checks](evidence-coverage/offline.json) · [Public browser report](public-dec11/browser.json) · [Retrieval errors and independent evaluation](../reviews/evidence-coverage.md)
