# Native release verification · December 12

All three checks passed locally on December 12, 2026 at 09:23 Beijing time. The production script was `index-BBq0sv4J.js`, SHA-256 `7648a7ad0906908dbfff8b331d93305e582ec2840ad595cb79c3d1295ac0d991`. An in-memory Vite rebuild reproduced all 13 emitted files byte for byte. The Apollo and Webb databases in `dist/data` also matched their source files.

| Check | Observed result |
| --- | --- |
| Full Node suite | 68 passed, 0 failed, 0 skipped, 0 cancelled. Node 24.18.0 ran the suite with the official Relate 1.6.0 executable available. |
| Native interoperability | The official CLI and its read-only MCP server each returned all 32 Apollo rows in the same order, with the same values, as native Python. The application MCP server returned the expected source and links for a record and rejected an unknown ID. The database digest remained unchanged. |
| Fresh receipts | 13 of 13 passed. The release engine reproduced every claim and path. A separate Python process using `relate-db` 1.6.0 reopened each original file and verified its fingerprint, cited text, source, path membership and excluded edges. Six cases had evidence and seven returned empty claim, record and path lists. |

The Apollo fuel-cell question cited two records and one path. Withdrawing `fuel-flow.affected.fuel-cells` removed both records and the path. The helium input and the Webb tripod material each yielded an empty receipt. The independent fictional calibration file reproduced all five equipment-purpose review cases, withheld an incorrect ingredient, and supplied two records and one path for a gauge reading. Removing that path or changing its location yielded an empty receipt.

The Python binding verifies the contents of a receipt against the native database. The question, expected answer or abstention, and retrieval rerun are checked separately in the [release test script](dec12-native-gate.mjs). The MCP Python dependency emitted a Pydantic `IncompleteFieldDefinitionWarning` about `lifespan` during startup. The real stdio handshakes, queries and comparisons completed successfully.

## Reproduce on the release machine

Run from the competition workspace. The test script creates its small fictional database, individual receipts and a JSON result table under the wrapper's project-specific temporary directory.

```powershell
& .\.contest-work\contest.ps1 -Project relate-hackathon -Run {
  $env:RELATE_BIN = (Resolve-Path .local/relate.exe).Path
  $env:RELATE_PYTHON = (Resolve-Path .venv/Scripts/python.exe).Path
  & $env:RELATE_BIN --version
  npm.cmd test
  if ($LASTEXITCODE) { throw 'Node suite failed' }
  & $env:RELATE_PYTHON -B tests/native_interop.py --cli $env:RELATE_BIN --report (Join-Path $env:TEMP 'dec12-gate-interop.json')
  if ($LASTEXITCODE) { throw 'Native interoperability failed' }
  node qa/dec12-native-gate.mjs
  if ($LASTEXITCODE) { throw 'Receipt verification failed' }
}
```

Apollo SHA-256 was `7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258`. Webb SHA-256 was `f21b61aafa0c06b72940d4150d1cf709099c3bf7e86aee9d2d5c7b7615b0ea7f`.
