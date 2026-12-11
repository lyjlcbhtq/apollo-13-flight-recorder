# Devpost submission kit

## Project title

Flight Recorder — Apollo 13

## Tagline

Follow the links that brought Apollo 13 home. Remove one connection and see exactly which evidence your investigator loses.

## Try the cabin-air investigation

The crew fitted a square carbon dioxide cartridge to a round hose. Did it work? In **Cabin air**, one record describes the assembly and another gives the cabin readings of **0.1–1.8 mm Hg** during use of the supplemental cartridges. Select **Withhold link**. Four cited records become three. The assembly report stays visible, but the measured outcome loses its path. Select **Restore link** to bring it back. The selector also lets you remove the link to Houston’s ground test. This time the materials test drops out and the measured outcome stays. A teacher can run that experiment in class with a browser and no account or API key. [Open the workbench](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/) · [Watch the 90-second demonstration](https://youtu.be/pUG1QbM8AL4)

## How the investigator uses Relate

The Apollo 13 case contains 39 nodes and 74 relationships drawn from seven publications. Relate runs in the browser through WebAssembly. Full-text search and a 96-dimensional vector representation of mission terms locate a starting record. The investigator follows typed relationships, highlights the paths it used and links each finding to a passage in the source. The query trace exposes the actual Cypher. A reader can export the single-file Relate database, called `apollo13.rl`, and a JSON receipt recording the question, citations, paths and archive fingerprint. A Python verifier replays the evidence against the same file. The repository also includes native CLI and MCP workflows. To try a second real archive, choose **Sources → Open Webb mirror deployment** and ask which primary mirror wing latched. The January 8 NASA announcement identifies the starboard wing. [Source and one-command setup](https://github.com/lyjlcbhtq/apollo-13-flight-recorder) · [Offline judging package](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/raw/refs/heads/main/deliverables/flight-recorder-offline.zip)

## Where the language model makes a decision

In the optional Python workflow, Qwen2.5-1.5B-Instruct selects which neighboring record to inspect next. The application checks that an edge exists before returning its citation. On four held-out follow-ups, the model selected a real neighbor four times and the intended record three times. Asked which spacecraft supplied charging power, it chose a restart event instead of Aquarius. The video shows one actual local inference. A judge can reproduce it with a local model or configure an OpenAI-compatible endpoint. [Model setup and observed results](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/blob/main/reviews/local-inference.md)

## When a relevant source still fails to answer

The investigator can withhold an unsupported detail, and can also miss a fact the archive contains. On the December 12 release, a replay of 26 previously disclosed natural-language questions gave four complete answers to 18 documented questions and correctly withheld all eight undocumented details. When an answer is withheld, the brief can show up to two related passages and their publication links. In a new classroom exercise, the first link led directly to page 6-10 of the NASA mission report, where the reader could compare both recorded cabin-air readings. **Search source passages** also accepts one or two keywords. For example, searching for **cooling garment** surfaces the printed pages of the Apollo transcript. In a separate engineering check, all 57 automated test groups passed. On eight fresh questions, three complete automatic results passed and all five missed positive cases suggested a relevant source. [Independent question sets](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/tree/main/qa/dec12-blind-final) · [Latest simulated judging report](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/blob/main/qa/dec12-final-jury/FLAGSHIP_INDEPENDENT_REVIEW.md)

## Project history, assistance and credits

The student entrant set the product goal and delivery requirements. OpenAI Codex and GPT agents performed the research, implementation, testing, simulated judging, narration scripting and submission drafting. The workbench and demonstration were built for Relate by Neo4j on December 10, 2026. The six-question audit and its interactive review were added for AI OpenBuild. GenHacks received the shared workbench and audit in its AI, Agentic Systems, Cybersecurity, and Dev Tools track. All three entries share this public project page. The workbench and evaluation were revised on December 11 and 12. NASA publications and imagery are credited in the repository, along with the software, typefaces and optional model. [Commit history](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/commits/main/) · [Sources and licenses](https://github.com/lyjlcbhtq/apollo-13-flight-recorder/blob/main/THIRD_PARTY.md)

## Built with

Relate 1.6.0, Cypher, WebAssembly, JavaScript, Vite, Python, Model Context Protocol, NASA Apollo 13 historical sources.

## Submission record

Devpost confirmed entries 1344174 (Relate), 1344293 (AI OpenBuild) and 1344336 (GenHacks). The public repository carries the `relate` and `relate-neo4j-hackathon` topics. The persistent Relate store is one file; the browser opens an in-memory working graph. Keep the repository public and tagged through the winner announcement. [Submitted project](https://devpost.com/software/flight-recorder-apollo-13) · [Official Relate rules](https://relate.devpost.com/rules)
