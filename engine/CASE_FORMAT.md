# Author a Flight Recorder case

Export the Apollo 13 source case as editable UTF-8 JSON. This command needs only Node.js.

```sh
node engine/build.mjs --export-case my-case.json
```

Edit the source records and links, then build the database with the Relate 1.6.0 CLI on your PATH.

```sh
node engine/build.mjs --input my-case.json
```

This creates `my-case.rl` beside the JSON file. Choose **Open file** in Flight Recorder. For another output location or CLI installation, pass `--output path/to/case.rl` or `--relate path/to/relate`. The builder checks references, constructs both search indexes, and verifies the native checkpoint’s record and relationship counts before publishing the output.

## Source structure

The root is an object with these arrays. `sources` and `events` each require at least one record. The other arrays can be empty or omitted.

| Array | Fields |
| --- | --- |
| `sources` | Each object needs a globally unique string `id`, a `title` and an absolute HTTP(S) `url`. Optional fields include `publisher` and `catalogueUrl`. |
| `events` | Each object needs `id`, `label`, `summary`, `sourceId` and `loc`, a page, section or other precise locator. Optional strings include `time`, search `aliases` and `sourceFragment`, such as `#page=54`. Use the mission’s elapsed time when known. |
| `entities` | Each object needs `id`, `label`, `summary`, `sourceId` and a `kind` of `person`, `system` or `operation`. Optional strings include `time`, `loc` and `sourceFragment`. |
| `evidenceLinks` | Each row is `[fromEventId, TYPE, toEventId, displayLabel, sourceId]`. This directed relationship is eligible for evidence traversal. Its cited source should support the specific connection. |
| `entityLinks` | Each row is `[fromId, TYPE, toId]`. These context links join events or entities and inherit the source of the starting record. |

For example, the exported case contains this connection between assembly and measurement.

```json
["adapter-assembly", "VERIFIED_BY", "co2-recovery", "verified by", "report"]
```

IDs must be unique across the three record arrays. Link types use uppercase letters, digits and underscores, starting with a letter. Each combination of starting ID, type and ending ID must be unique. Flight Recorder generates the `DOCUMENTED_BY` links, vectors and indexes. The browser accepts compatible JSON checkpoints up to 32 MiB. The included four guided questions refer to the Apollo 13 case. Free-text investigation uses the records in the file you open.
