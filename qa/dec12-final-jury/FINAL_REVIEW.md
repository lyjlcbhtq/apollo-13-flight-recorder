# Final independent review of Flight Recorder

**Simulated panel score: 81.9/100.** Searching the archive now gives a reader a useful recovery path when the investigator cannot answer. Automatic free-form answering remains the largest weakness. This assessment concerns the local release with JavaScript SHA-256 `1bac19c37b3500f3dfe9a4cff40e736e71acf83e7f4abf6be8901083cd956f42`. It is neither an official result nor a forecast of prize odds.

## Evidence

| Test | Result | Interpretation |
| --- | ---: | --- |
| First 12 previously disclosed questions | 4/12 | Previously 5/12. A2 formerly answered the bus alarm and telemetry interruption together. It now declines both. Eight supported questions produced no supported answers; all four genuine negatives were correctly declined. |
| Next eight previously disclosed questions | 4/8 | Previously 3/8. N02 now correctly cites two and a half hours before atmospheric entry. N04 still gives both Aquarius supplies. Two of six supported and both unsupported questions passed. |
| **Fresh automatic questions** | **2/6** | Four supported and two unsupported. The combined build correctly answered one documented fact and correctly refused one absent detail. |
| **Separate archive keyword search** | **4/4 positive questions** | One prespecified search per question surfaced all five required source-linked passages across the four documented cases. No keyword result was counted toward automatic answer accuracy. |
| Engineering regression suite | 49/49 | Run against the reproduced source in a separate directory with the native CLI enabled. No skips or failures. Engineering contracts and natural-language generalization measure different things. |

The two regression suites together remained at 8/20. There was a genuine improvement on one item and a genuine regression on another. These are previously disclosed prompts. The new six are a small purposive sample, five Apollo questions and one Webb question. The reviewer also developed the archive keyword panel and knew its behavior. This makes the manual-path results useful for verification but unsuitable as independent human usability research. The six new natural-language prompts, expectations and manual-path keywords were frozen together before this build was queried, under SHA-256 `5087b2d726658111258474bd676a35055a0b13894046c6918bbe0ddf46641009`.

| Fresh subject | Automatic result | Separate lookup |
| --- | --- | --- |
| What the crew transferred before shutdown | Miss. It declined the documented guidance reference. | The term `transfer` found the correct record. |
| What the pressure readings showed during venting | Pass. It cited the decline in remaining oxygen. | `pressure readings` found the corroborating record. |
| Supplemental-cartridge readings | Miss. It declined the documented 0.1–1.8 mm Hg range. | `supplemental cartridges` found the mission-report passage. |
| Computer and platform at shutdown and before entry | Miss. Two records describe shutdown and subsequent alignment. | `computer platform` found both records. |
| Stamped tank serial number | Pass. The case does not establish this identifier. | The nearby rupture record gives a tank number, not a serial number. |
| Webb tripod construction material | Miss. The system marked an unrelated deployment date as supported. It did not invent a material. | The nearby deployment record still gives no material. |

The search control follows the actual citation relationship in the open database. The native CLI independently checked the text and source of every returned passage. The UI labels the passages as the curator's stored wording. The link opens the original publication, with a page fragment where present. A nearby passage neither supplies an absent fact nor changes a brief or receipt. The [coordinator's visual check](../dec12-ui/source-search.jpg) records the combined interface. This reviewer did not perform a second browser session.

## Simulated five-factor scoring

| Official criterion | Points | Basis |
| --- | ---: | --- |
| Relate and connected context | 28.0/30 | Native single-file storage, real WASM retrieval, typed path intervention and citation-linked archive browsing serve the core investigation. The engineering checks demonstrate that withholding the verification edge removes the outcome from the cited explanation. A stored path still often goes unused in free questions. |
| Functionality and completeness | 16.5/25 | The guided experiment, keyword discovery, citations and receipts work. A reproduced offline pack contains the exact release. The automatic investigator missed three fresh documented answers and incorrectly endorsed an irrelevant citation on a missing-material question. |
| Usefulness | 14.8/20 | A reader or teacher can now recover original case records using words from a failed question. The two-action workflow is especially useful when two records need comparison. It still depends on a helpful keyword and on readers recognizing when a supported-looking answer misses their question. No independent educator or curator trial was observed. |
| Documentation and reproducibility | 14.0/15 | The README explains offline use, archive limitations, retrieval and the new manual workflow. The isolated source rebuilt the nominated JavaScript byte for byte; all 49 engineering tests passed; the offline ZIP independently contained that same file. This audit did not reinstall every dependency from scratch or rerun the optional model. |
| Creativity | 8.6/10 | Withholding a selected relationship and observing its effect on the historical explanation remains a memorable demonstration of Relate. The second case has only two events, limiting evidence for wider generalization. |
| **Total** | **81.9/100** | The previous independent assessment was 78.3. The strongest reason for increasing the score is a usable, evidence-tested way to recover from a refused answer. |

Weights follow the [official contest rules, section 5](https://relate.devpost.com/rules) and the [event overview](https://relate.devpost.com/). Agent qualities enter the relevant five factors. No additional sixth weight was applied.

The [frozen questions](NEW_QUESTIONS.json), [unaltered responses, native oracle and keyword hits](observed.json), [reproducible observation script](observe.mjs) and [release/package comparison](package-comparison.json) are retained. The zipped release had 27 members and SHA-256 `759aa6fac882471cae6b0f4f80f836ac96657f1041043a2e080a20e0081b499c`. This audit did not change production source or assert that the live public site or Devpost submission had already adopted the build.
