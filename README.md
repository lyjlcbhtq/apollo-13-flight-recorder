# Flight Recorder · Apollo 13

**What evidence would disappear if you removed one connection?** Flight Recorder lets an investigator ask that question of Apollo 13, using a real Relate database in a browser.

[Open the workbench](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/) · [Start the guided investigation](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/?demo=1) · [Watch the 90-second demo](https://youtu.be/pUG1QbM8AL4) · [Submitted Devpost entry](https://devpost.com/software/flight-recorder-apollo-13)

[![Apollo 13 investigation workbench](qa/public-dec11/final-release/browser/overview.png)](qa/public-dec11/final-release/browser/overview.png)

When a question asks for a fact the investigator cannot establish, the brief can still suggest up to two related records from the open case. Follow the publication link to check the printed page yourself. In a classroom exercise the first suggestion located both Apollo carbon dioxide readings on the same report page. The automatic answer and the records suggested for reading are evaluated separately. [Classroom task and held-out questions](qa/dec12-final-jury/FLAGSHIP_INDEPENDENT_REVIEW.md)

## Try it in a minute

**Download and run offline.** Extract [the prebuilt ZIP](deliverables/flight-recorder-offline.zip). Double-click **Open Flight Recorder.cmd** on Windows, or run `python3 serve_release.py` on macOS or Linux. Python 3.8+ and a current Chromium browser are sufficient. The archive includes the application, Relate WASM, fonts and database. The browser opens on a loopback address.

**Run the source.** With Node.js 22.12+ and npm, double-click `start.cmd` on Windows or run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**. Select **Play guided demo**, or append `?demo=1` to replay the investigation automatically. Source links open the original online publications. The core investigation uses no model key.

### A result you can challenge

If a free question returns no answer, select **Search source passages** below the brief, or open **Sources**. Enter one or two words you expect in the record. The search scans the current file’s record titles and stored text, follows each record’s citation in Relate and shows its locator. The stored wording is a curator’s summary. The publication link lets you check the original. A keyword hit changes neither the validated brief nor its saved receipt.

1. Choose **Cabin air**. The crew fitted a command-module cartridge to a lunar-module suit hose. The air-to-ground transcript documents the assembly. The mission report separately records cabin readings of **0.1–1.8 mm Hg** during supplemental cartridge operation.
2. Follow the **verified by** edge from **Square cartridges adapted** to **Cabin readings recover**. Click its source record to find the mission report section and printed page.
3. Click **Withhold link**. The same question still finds the adapter assembly. Its connected outcome drops from the result. Click **Restore link** to recover the original evidence.
4. Open **Query trace** to examine the Cypher that ran. Use **Save brief** to export a machine-checkable receipt and **Save .rl** to take the underlying database to another process. In that case, open the JSON with **Open file** to rerun the question and verify the same evidence and excluded edge.

To test a different hypothesis on the same evidence, choose **Houston tests a filter adapter · implemented as → Square cartridges adapted** in the relationship selector, then click **Withhold link**. The ground-test record disappears and the measured cabin readings remain. The selector lists distinct graph edges used in the original result. The saved receipt records your chosen edge.

A curator can use this workflow to audit a source-to-claim chain. An instructor can give students the same archive and compare their explanations. It matters that the corpus distinguishes a crew report of *doing something* from a later record of its *measured outcome*.

**Try a second mission.** Choose **Sources → Open Webb mirror deployment**. Ask “Which primary mirror wing latched?” and open the January 8 NASA announcement. The case contains two dated events and one chronological link. Open **Sources → Return to Apollo 13** to switch back. The source JSON and 36 KiB native file are included for reproducibility. [Editable case](reviews/webb-case.json) · [Native Webb archive](public/data/webb-mirrors.rl) · [Case authoring guide](engine/CASE_FORMAT.md)

## How it uses Relate

**Persistent mode: single file.** [The actual database](public/data/apollo13.rl) travels with the entry. The native CLI, Python and MCP read this file directly. It includes events, people, spacecraft systems, operational records, source nodes, typed edges and search indexes.

**Browser mode: in memory.** The pinned `@relate/relate-wasm@1.6.0` release lacks a host-file open API. Flight Recorder reads a supported v1 native JSON checkpoint, loads its records and relationships into a real `RelateDb`, and creates the full-text and cosine vector indexes there. The browser's **Open file** accepts compatible Flight Recorder case files. **Save .rl** downloads the original database bytes. Withholding an edge is a query-time experiment and travels in the separate evidence receipt.

**Retrieval and agent behavior.** The local investigator runs Cypher `SEARCH` against both indexes, combines ranks, follows up to three stored evidence edges and checks each selected record's `DOCUMENTED_BY` link. Its 96-dimensional encoder uses a mission glossary plus hashed terms. The default investigator is deterministic. Its brief uses source-linked record summaries, with a trace of the executed statements. Free text is limited by the curated archive. When its evidence checks fail, the investigator returns an empty evidence set. The December 11 release now declines a question about an undocumented radio frequency. In a later eight-question blind set, it correctly declined all four missing details and fully answered three of four factual questions. Asked how many people used a cartridge and for how long, it retrieved the crew roster and omitted the duration. An optional model can choose a next step among actual neighboring records.

![How native Relate, browser WASM and the evidence receipt fit together](deliverables/architecture.svg)

### Inspect the same file outside the browser

Install the optional native tools in a virtual environment with Python 3.11+.

```sh
python -m venv .venv
# Activate it: Windows PowerShell .\.venv\Scripts\Activate.ps1
# macOS / Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/flight.py inspect adapter-assembly
python scripts/flight.py query "MATCH (e:Event)-[:DOCUMENTED_BY]->(s:Source) RETURN e.label AS event, s.title AS source ORDER BY event"
python scripts/verify_receipt.py qa/final/baseline.json --store public/data/apollo13.rl
```

The verifier checks the SHA-256 of the file and independently reads each receipt record, locator, source URL and path edge from native Relate. A withheld edge in a claimed path fails verification. Its scope is the receipt's cited graph material. Historical interpretation still belongs to the reader.

With the [official Relate 1.6.0 CLI](https://github.com/relatedb/relate/releases/tag/v1.6.0) on PATH:

```sh
relate -d public/data/apollo13.rl --read-only "MATCH (e:Event) RETURN count(e) AS events"
relate serve -d public/data/apollo13.rl --read-only --mcp stdio
```

The first query returns **20**. For a domain-specific MCP server, point an MCP host's stdio command at the virtual environment's Python executable and pass the absolute path of `scripts/flight_mcp.py` as its argument. An optional second argument selects another compatible store. Call `list_records`, then `inspect_record` with `{"node_id":"adapter-assembly"}`. The test suite performs the handshake, calls the tools and compares the result with a direct native query.

### Optional real model

The static app works on its own. To enable a **Model follow-up** panel, run the local Python server against a chat-completions endpoint. The tested provider is llama.cpp serving **Qwen2.5-1.5B-Instruct-Q4_K_M**. Use the [pinned download and llama-server command](reviews/local-inference.md) to start this provider, then run the workbench.

```sh
npm run build
python scripts/workbench.py --endpoint http://127.0.0.1:18914/v1/chat/completions --model Qwen2.5-1.5B-Instruct-Q4_K_M
```

Open **http://127.0.0.1:4175/** and click **Find next record**. The model receives the question and candidate records from the local database. Native Relate validates its choice and supplies the record and original source. An explicit verification question follows a recorded `VERIFIED_BY` link when available. Expand **Compare candidate connections** to look at the other eligible records and the direction of each relationship. On four held-out questions, this model selected the expected next record three times. Each of its four selections was a real connection. [Model evaluation and limitations](reviews/local-inference.md)

For a hosted OpenAI-compatible provider, set `FLIGHT_API_KEY` **in the terminal environment**, supply its full HTTPS chat-completions URL and an available model that accepts temperature and max_tokens. The server reads the key, and the browser sends only a case fingerprint, starting record and question to localhost. The chosen provider receives the question and relevant archive text. To use just the CLI:

```sh
python scripts/flight.py brief adapter-assembly --endpoint http://127.0.0.1:18914/v1/chat/completions --model Qwen2.5-1.5B-Instruct-Q4_K_M --question "Which connected measurement verifies whether this fix actually worked?"
```

### Rebuild and verify

```sh
npm test
npm run build
node engine/build.mjs --relate /path/to/relate --output /path/to/new-case.rl
python tests/native_interop.py --cli /path/to/relate
```

To adapt the project to another incident, [export an editable case and build a new archive](engine/CASE_FORMAT.md). Use a separate output path when rebuilding. The checked-in archive's fingerprint binds the distributed receipts. The browser reader expects this application's schema, a v1 JSON checkpoint within its documented size limit and no pending replay. A directory store, arbitrary schema or unsupported snapshot triggers an explanatory error.

See the [test report](qa/TEST_REPORT.md) for browser, native, model and receipt checks, the [iteration log](ITERATION_LOG.md) for changes after judging, and [source credits](THIRD_PARTY.md) for third-party materials. The [narrated demo](deliverables/flight-recorder.mp4) was recorded from the running app. The [submission text](deliverables/DEVPOST_SUBMISSION.md) includes the AI-use disclosure.

Flight Recorder application code is distributed under the [MIT license](LICENSE).

The original six-question test improved from 1/6 to 6/6 after feedback. Fresh tests were run before their wording was given to the developer. On successive independent sets of 12, 8, 6 and 8, first attempts scored 9, 5, 5 and 7 respectively. The final eight-question result matches its immediate predecessor. The independent audit retains earlier answers, including the radio-frequency false positive that prompted a change. [Question history](https://github.com/lyjlcbhtq/apollo-13-evidence-audit/blob/main/DEC11_REVIEW.md) · [Evidence checks and their limits](qa/public-dec11/DETAIL-GROUNDING.md) · [Two-archive browser tests](qa/public-dec11/final-release/edge-selection.json)

A separate assessor who did not develop the program then froze a different eight-question set and tested the final public website. It passed 5/8. Two documented facts were missed and one unsupported oxygen loss rate was marked as supported. The assessor reproduced the public JavaScript, WASM and archive bytes from the source checkout, verified 14 genuine receipts natively and rejected two altered ones. One cold start exceeded 60 seconds before a fresh visit succeeded. [Independent browser observations](qa/public-dec11/final-release/browser-observations.json) · [Full assessment and scoring](qa/public-dec11/final-release/独立评审.md)


## Asking about an instrument

Try **What did the fuel cells use oxygen to do?** The brief quotes the oxygen-flow record and links it to the fuel cells. Choose **Withhold link** to remove that connection. The brief then returns no supporting record. **Which lunar landing radar did the entry batteries power?** returns a refusal because the charging record does not establish any radar load. The examples use the bundled Apollo file and run locally. [Native release checks](qa/dec12-release-gate.md) · [Browser before removal](qa/dec12-ui/system-function-before.jpg) · [Browser after removal](qa/dec12-ui/system-function-withheld.jpg)

Question phrasing still matters. A longer question about what radar measured using fuel-cell electricity incorrectly returned a shutdown narrative when tested. Read the cited record before relying on a brief. The related-reading panel also gives access to primary sources when a question receives a refusal.
