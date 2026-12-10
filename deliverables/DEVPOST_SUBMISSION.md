# Devpost submission kit

## Project title

Flight Recorder — Apollo 13

## Tagline

Follow the links that brought Apollo 13 home. Remove one connection and see exactly which evidence your investigator loses.

## Inspiration

The lunar module was built to land two people on the Moon. On Apollo 13, it helped three people get home. Searching a mission history for “lifeboat” can find that fact. It takes a chain of relationships to explain how a failing spacecraft, two incompatible systems and a series of decisions became one survival problem.

## What it does

Flight Recorder is a local evidence workbench for an incident investigator, educator or student. Open the Apollo 13 case, choose a lead and follow a highlighted path from a question to the mission records that support it. Select a record to inspect its context and NASA source. Withhold a relationship and repeat the investigation. The surviving evidence shows exactly how much the answer depended on that connection.

## How we built it

The release embeds Relate in the browser with WebAssembly. The investigator runs a keyword and vector search, follows typed graph edges and assembles a brief from the records it can reach. A query trace lets judges inspect the actual Cypher behind a result. The cabin-air lead starts with one direct record and reaches three additional records. Withholding VERIFIED_BY removes the measured outcome while preserving the direct match. Every step in the main experience runs locally.

The repository ships a native Relate single-file database. The same archive can travel from a browser download to a Python process, the Relate CLI or an MCP client. An optional model-assisted CLI selects the next record to inspect. The application checks its choice against a real graph edge before returning the record and its source. A saved JSON receipt carries the question, archive fingerprint, precisely cited records and graph paths. A colleague can reopen it to rerun the investigation or verify it independently in Python.

## Challenges

The published WASM API and the development branch had different file-opening capabilities. We pinned the release, tested it and made the supported import format explicit. A second challenge was keeping two questions separate in the interface. Is a record relevant to the words in the question? Is there still a supported path to it when a relationship is withheld?

## Accomplishments

A judge can test an explanation by changing one assumption, then repeat the investigation independently against the distributed database. The default workflow needs no account, hosted database or model key.

## What we learned

A graph explanation becomes easier to challenge when the interface shows which records came from search, which arrived by traversal and what disappeared in the controlled rerun. Even a small historical archive can make that distinction visible.

## What's next

Extend the case format to other public incident reports. Add time-aware views to distinguish the evidence a team held during an incident from findings added later.

## Built with

Relate 1.6.0, Cypher, WebAssembly, JavaScript, Vite, Python, Model Context Protocol, NASA Apollo 13 historical sources.

## Significant AI assistance and reused material

OpenAI Codex and GPT-6.2 Astra agents were used extensively for research, implementation, troubleshooting, automated and browser-based testing, simulated judging, narration scripting and submission drafting. The local model-assisted follow-up is optional at runtime. The project was created for this contest on December 10, 2026. Third-party dependencies, historical sources, typefaces and the archival photograph are credited in the repository. Historical summaries and graph relationships are the project's editorial work.

## Optional model setup for judges

The entire main investigation works without a key. For the extra follow-up panel, we ran Qwen2.5-1.5B-Instruct-Q4_K_M through a local llama.cpp chat-completions endpoint. The README includes the precise provider command, model identifier, and instructions for a hosted OpenAI-compatible endpoint. Judges who use a hosted provider enter their own key in the local terminal environment as FLIGHT_API_KEY. The video includes a real local inference call.

## Form fields and publication

Public links for the entry

- [GitHub repository](https://github.com/lyjlcbhtq/apollo-13-flight-recorder)
- [Live interactive demo](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/)
- [Narrated video on a public web page](https://lyjlcbhtq.github.io/apollo-13-flight-recorder/video/)

- Select **single file** for the persistent Relate store. The checked-in store is `public/data/apollo13.rl`. If multiple selections or explanatory text are available, add **in memory** for the browser working graph. Browser WASM, native Python, CLI and MCP are demonstrated or tested surfaces.
- Create a **public GitHub repository** from this directory. The actual GitHub topic **relate** is required. **relate-neo4j-hackathon** is recommended. Keep the repository public and tagged through the winner announcement.
- Paste the real public repository URL into the project link field. Upload the supplied MP4 to a video host accepted by Devpost, choose public or unlisted access and verify playback while signed out. Paste that link into the video field and add the screenshots from this repository.
- Verify your eligibility under the current rules, list the actual human participant(s), join the contest and submit. The official deadline is **December 12, 2026 at 10:00 Beijing time**, equivalent to December 11 at 6:00 p.m. PST. [Official rules](https://relate.devpost.com/rules)

