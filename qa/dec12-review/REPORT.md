# December 12 review of documented objects and deployment dates

The original engine declined both Apollo questions even though its own .rl file contains the answers. A separate failure appeared on Webb. The January 5 and January 8 sources were both retrieved, but the visible answer gave only January 5. Checking citations alone would have missed this failure.

## Scores

| Evaluation | Before changes | After changes |
| --- | ---: | ---: |
| Prior jury regressions C03 and C05 | 0/2 | 2/2 |
| Ten new questions frozen at 00:43:40 Beijing time, December 12 | 4/10 on first use | 10/10 as regressions |
| Subset with a documented answer | 0/6 | 6/6 |
| Subset without the requested evidence | 4/4 | 4/4 |

The questions and scoring conditions were frozen before the first engine run or feedback. The reviewer later implemented the Apollo relationship handler, and a separate developer fixed the Webb paths. The scores after those changes are regression results. These twelve cases cannot estimate general free-text accuracy. The separate [independent jury sample](../dec12-blind-final/FIRST_RUN.md) has its own candidate snapshot and scoring.

## What the loaded source files contain

| Record | Supported evidence | Limits relevant here |
| --- | --- | --- |
| Apollo ground-design | Mission Control told Haise about the successful cooling-garment bag test. Tape and a stiff book cover were needed. [NASA transcript, PDF page 387, printed pages 380–381, GET 083:54:15](https://www.nasa.gov/wp-content/uploads/2026/01/as13-tec.pdf#page=387) | The excerpt does not give the thickness of that cover. The scorer accepts the recorded “stiff book cover” without requiring a material composition. |
| Apollo service-separation | The crew photographed a missing exterior panel next to the high-gain antenna. [NASA summary, transearth coast, GET 138:01:48](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_13a_Summary.htm) | The local passage does not say “S-band”. The scorer requires the panel and the high-gain antenna. |
| Webb secondary | The cited record title identifies the support as a tripod. The passage dates deployment to January 5, 2022. [NASA Webb announcement](https://science.nasa.gov/blogs/webb/2022/01/05/secondary-mirror-deployment-confirmed/) | The short summary by itself omits “tripod”. The scorer checks the cited title as well as the passage and locator. |
| Webb wing | Latching the starboard primary mirror wing on January 8, 2022 completed major deployments. [NASA Webb announcement](https://science.nasa.gov/blogs/webb/2022/01/08/primary-mirror-wings-deployed-all-major-deployments-complete/) | No wing thickness is recorded. The date and object must appear in the visible answer. |

Each source and locator above came from a loaded case. The baseline output includes the stored titles, texts and URLs. The review did not fetch full NASA publications. Negative controls concern the two packaged archives. The same mirror-wing question ran against both cases. The same service-module question also ran against both cases. These matched pairs check that an answer from one archive cannot be borrowed for the other.

## Reproduction

Run from the project root using the installed Node dependencies. No browser, server, model key or network access is used.

    python qa/dec12-review/replay_revision.py 0ede6143a065c8039f482ac131f2d5c2a10cbfdd repeat-baseline
    node qa/dec12-review/run.mjs repeat-current
    node --test tests/documented-relations.test.mjs

The [frozen question list](questions.json) has SHA-256 44dd26f1cc237c18458b941d384c7ecc22eee3af39ce8e72009df62e25480948. The production investigator loaded both real .rl files with Relate WASM 1.6.0 under Node 24.18.0. [Preserved baseline](preserved-baseline.json) and [integrated results](integrated-final.json) include the archive, WASM and engine module hashes, visible answers, citations and executed query-stage row counts.

The [initial working-copy result](pre-review.json) preserves the first scores, and its engine was under concurrent development. That first harness recorded an optional evidence label field. The production API uses title. The corrected scorer, run against the preserved Git baseline, produced the same scores and row verdicts.

The additional test file uses an explicitly fictional workshop notebook and the same Relate WASM machinery. It checks other materials, the requested recipient and landmark, instructions assigned to different people, a negated requirement and an unidentified item. It does not modify either NASA archive.
