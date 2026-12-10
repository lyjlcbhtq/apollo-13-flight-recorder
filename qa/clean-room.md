# Independent release check

On December 10, 2026, a fresh Windows x64 checkout copy built the application from the public npm registry. A separate browser profile then opened the extracted release through its Windows launcher and completed the guided investigation.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| [Offline ZIP](../deliverables/flight-recorder-offline.zip) | 3,738,198 | `2d1b9190db1aeafea35c29ff5ae93aa1e580a3263548ed6cc825269872680efa` |
| [Apollo 13 database](../public/data/apollo13.rl) | 69,632 | `7cceaeac99a2182505392f02a5b5aaf8b688414d1d544e8faca1f38189a96258` |

## From source

| Check | Observed result |
| --- | --- |
| Fresh install | Copied repository inputs with Git's tracked and nonignored file list. Installed with Node 24.18.0, npm 11.16.0 and an empty cache. All 68 lockfile tarball URLs pointed to the public npm registry. |
| Engine tests and build | With `RELATE_BIN` set to the official 1.6.0 executable, all eight tests passed with zero skips. Vite 7.3.8 built 18 modules. A second installation on the documented minimum Node 22.12.0 with npm 10.9.0 passed the same eight tests and produced identical bytes for all 21 web application files. |
| Archive authoring | Exported the editable case with `--export-case` and rebuilt it with `--input`. The resulting 39-record, 74-relationship database matched the published SHA-256. The edited-case test reopened a six-record custom archive and preserved the last good output after an invalid edit. |
| Independent native reader | Installed the pinned requirements from public PyPI in an empty Python 3.12.10 virtual environment. The Python API, official CLI and official stdio MCP server agreed on all 32 mission nodes. The application MCP returned the same adapter record as native Python and rejected an unknown ID. The event-count query returned 20. |
| Release packaging | Rebuilt with `python scripts/package_release.py`. All 26 uncompressed ZIP members matched byte for byte, and the published ZIP passed its CRC check. ZIP entry timestamps varied between packaging runs. |

## From the ZIP

The test extracted the ZIP to a folder with spaces and invoked **Open Flight Recorder.cmd** from another working directory. The standard-library opener handed its generated loopback URL to a fresh Chrome 158.0.8127.108 profile. The browser blocked non-loopback DNS and rejected any application request outside the test origin. A second launch used the extracted Python launcher directly with the standard-library-only Windows Python 3.8.10 distribution and site packages disabled.

- The four leads returned 4, 4, 3 and 4 source records in application order. Withholding the cabin-air verification edge reduced four records to three, removing only `co2-recovery`. Restoring the edge recovered the original four in order.
- The browser exported and replayed both receipts, rejected an edited citation, and exported and reopened a byte-identical database. The independent native verifier accepted both original receipts and rejected changes to the fingerprint, citation, relationship and withheld path.
- The source library exposed seven publication links. The guided demo completed. The page requested its database, WASM, mission photograph and fonts locally. The run recorded zero off-origin attempts, failed requests, page exceptions or console errors.
- A second production deployment ran at `/entries/apollo-13/`. The same investigation succeeded there. A direct question URL returned the Aquarius separation time of 141:30, and every application request stayed beneath the mount path. The source development server also passed the core investigation.
- A new greenhouse case exercised the authoring guide with a jammed shutter, its repair and one maintenance log. **Open file** loaded it in the released app, a free-text query returned both records, its own source appeared in the library, and **Save .rl** reproduced the 32,768-byte custom database.

## Distribution checks

The ZIP includes the project MIT license and attribution file. Its three font notices and full Vite notice match the pinned npm packages byte for byte. The Apache 2.0 text matches the Relate Python wheel after line-ending normalization. A marker scan found zero local workstation profiles, private-key headers or common credential signatures in the release. The generic build-runner paths inside the Relate WASM also occur in the byte-identical public npm binary. [Credits and license details](../THIRD_PARTY.md)

A case-sensitive link check resolved the repository-relative documentation, images, receipts, video and download links, including links from the acceptance report.

Two diagnostics appeared with the tested package versions. npm 11.16.0 printed an esbuild install-script advisory, and the fresh Python environment printed a Pydantic annotation warning during MCP startup. The production build, MCP handshake, record lookup and `pip check` all succeeded.
