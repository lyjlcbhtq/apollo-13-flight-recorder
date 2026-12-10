# Round 1 · Native graph prototype

The prototype returned one row from its own read-only Relate query. I called its live HTTP endpoint, inspected the server source and reviewed the 1440 × 900 screenshot. The visible path was **Aquarius → SUPPORTED → Apollo 13 crew**. The browser log recorded the same row and an empty console-error list.

| Internal criterion | /10 | What the working slice demonstrated |
| --- | ---: | --- |
| Creativity | 3.0 | Apollo 13 gives the graph a recognizable setting. The single lookup reproduces one familiar fact. |
| Usefulness | 2.5 | A visitor can identify the supporting spacecraft. The general mission link leaves readers to find the underlying passage themselves. |
| Completeness | 2.5 | One button, one query and one answer work. The prototype creates its store in a temporary directory. |
| Clarity | 7.5 | Question, action and result are legible. The word “supported” leaves the supplied capability ambiguous. |
| Graph context | 3.5 | A real typed edge supplied the visible answer. Adding a second hop, an alternative connection or a checkable source would test what the relationship contributes. |
| Agent integration | 0.0 | This revision contains no running agent workflow. |

**Equal-weight mean 3.17/10.** This internal scale is separate from the sponsor's weighted rubric. The next review needs a reproducible case with source-linked records, a controlled edge exclusion, a native graph artifact and an observed agent call.

The saved evidence comprises [the prototype source](../qa/round-1/prototype.py), [browser result](../qa/round-1/browser.json) and [desktop capture](../qa/round-1/prototype.png).
