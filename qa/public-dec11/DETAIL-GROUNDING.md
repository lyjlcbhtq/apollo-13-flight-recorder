# Local evidence-matching check, December 11

The candidate was frozen at **11:16 Beijing time** for a separate evaluation. The shipped Apollo database is unchanged. The tests below use previously known questions or implementation fixtures. They establish behavior on those questions only.

| Check | Observed result |
| --- | --- |
| Native Relate and WASM test suite | **29/29 groups**, zero skips. The prior 25 groups passed. Four new groups run 21 queries against a fictional workshop log. They cover stated amounts, units, named equipment, observations, separation mechanisms, and adjacent clauses that refer to a different object. [Tests](../../tests/evidence-fields.test.mjs) · [Fixture](../../tests/fixtures/workshop-log.json) |
| Three public regression sets | **7/7, 6/6, 6/6.** Keeping the same question and direct match, withholding the verification edge still removes the measured outcome and restoring it recovers the original result. [Grader](../../reviews/grade_known.py) |
| Three previously evaluated independent sets | **12/12, 8/8, 6/6** on this development replay. Each previously correct factual answer retained its displayed text, cited record IDs, URLs and locators. Each missing detail returned an explicit abstention with zero records. B3 now returns the directly cited separation record on its own. The remaining radio-frequency failure in the shipped version now abstains. The first-exposure results of those sets are recorded separately. [Prior results](../../reviews/evidence-coverage.md) |
| Five questions from the 10:53 jury check | **5/5** on a temporary Vite production build, tested in fresh headless Chrome 158. The three factual answers cite `fuel-flow`, `service-separation` and `lunar-jettison`. Questions about the cartridge serial number and photograph count each return an empty ledger. Zero page errors. [Exact questions and pre-change results](JURY-FINAL.md) |

For supported counts and frequencies, a cited passage must carry the amount and match the requested object. A passage documenting a plan to take pictures does not establish a count of pictures taken. A frequency value from one relay cannot be attributed to the other relay named in the next clause. A qualitative question about a high-gain antenna can match a cited observation without specifying a dimension. The mechanism check can include the previous sentence when a direct statement refers back to named objects. Ambiguous pronouns, alternative phrasing, unit conversion, and more complex tables of numbers remain outside the demonstrated coverage.

## Reproduction

Run from the repository root with Node 22.12+ and Relate CLI 1.6.0. The path below is the release machine's local CLI. A different machine can point `RELATE_BIN` to its installed executable. The public regression output goes to the operating system's temporary directory.

```powershell
$env:RELATE_BIN = (Resolve-Path '.local/relate.exe').Path
npm.cmd test
python -B reviews/grade_known.py --revision detail-candidate --out (Join-Path $env:TEMP 'flight-recorder-known.json')
```

The following commands print the answers, citation records and controlled edge comparison for each of the three previously evaluated sets when the separate audit checkout is present. The matching `round1-shipped.json`, `round2-shipped.json` and `round3-shipped.json` in the audit provide the original displayed answers and source locators.

```powershell
node reviews/replay_questions.mjs ../ai-openbuild-apollo13/runs/2026-12-11/round1-questions.json
node reviews/replay_questions.mjs ../ai-openbuild-apollo13/runs/2026-12-11/round2-questions.json
node reviews/replay_questions.mjs ../ai-openbuild-apollo13/runs/2026-12-11/round3-questions.json
```

Candidate fingerprint: `aa218b76f8d07eae8e7ecfce3593fdf95d6f36ae46f0632ab32c4aefe6395d3f`. Compute SHA-256 for each file with LF line endings. Concatenate the six lines `path + space + lowercase hex digest + LF` in the following order, then hash the resulting UTF-8 bytes.

1. `engine/attributes.js`
2. `engine/detail-requests.js`
3. `engine/fact-evidence.js`
4. `engine/fact-requests.js`
5. `tests/evidence-fields.test.mjs`
6. `tests/fixtures/workshop-log.json`
