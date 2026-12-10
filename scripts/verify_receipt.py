"""Check a browser receipt against an independently opened native Relate file."""
import argparse
from contextlib import closing
import hashlib
import json
from pathlib import Path
import sys
import relate

from flight import DEFAULT_STORE

RECORDS = """MATCH (n:MissionNode)-[:DOCUMENTED_BY]->(s:Source)
RETURN n.id AS id, n.label AS title, n.summary AS text, n.loc AS locator,
s.id AS source_id, s.url AS base_url, n.sourceFragment AS fragment"""
EDGES = """MATCH (a)-[r]->(b)
RETURN r.id AS id, a.id AS origin, type(r) AS relation, b.id AS destination"""


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(store, receipt):
    require(receipt["format"] == "flight-recorder/receipt-v1", "Unknown receipt format.")
    require(hashlib.sha256(store.read_bytes()).hexdigest() == receipt["database_sha256"],
            "Database fingerprint differs from the one used in the browser.")
    with closing(relate.connect(str(store), read_only=True)) as conn:
        rows = {r["id"]: r for r in conn.execute(RECORDS).data()}
        for item in rows.values():
            item["url"] = item["base_url"] + (item["fragment"] or "")
        edges = {r["id"]: (r["origin"], r["relation"], r["destination"])
                 for r in conn.execute(EDGES).data()}
    excluded = set(receipt["excluded_edge_ids"])
    require(excluded <= edges.keys(), "Unknown withheld relationship.")
    records = receipt["records"]
    paths = receipt["paths"]
    require(isinstance(records, list) and isinstance(paths, list), "Invalid evidence arrays.")
    require(receipt["status"] == ("supported" if records else "no_evidence"),
            "Record count disagrees with the declared status.")
    for row in records:
        actual = rows.get(row["id"])
        require(actual and all((actual[k] or "") == row[k] for k in
                               ("title", "text", "locator", "source_id", "url")),
                f"Record or citation mismatch: {row['id']}")
    edge_count = 0
    for path in paths:
        nodes, chain = path["nodes"], path["edges"]
        require(nodes and len(nodes) == len(chain) + 1, "Invalid path length.")
        require(all(node in rows for node in nodes), "Unknown path node.")
        for a, b, edge in zip(nodes, nodes[1:], chain):
            edge_id = edge["id"]
            endpoints = (edge["from"], edge["type"], edge["to"])
            require(edge_id not in excluded and edges.get(edge_id) == endpoints,
                    f"Missing, withheld or altered edge: {edge_id}")
            require({a, b} == {edge["from"], edge["to"]}, "Disconnected path.")
            edge_count += 1
    return {"verified": True, "records": len(records), "paths": len(paths),
            "edge_occurrences": edge_count, "withheld": sorted(excluded),
            "scope": "Store fingerprint, cited record text, source links, and path membership"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("--store", type=Path, default=DEFAULT_STORE)
    args = parser.parse_args()
    try:
        result = verify(args.store.resolve(), json.loads(args.receipt.read_text(encoding="utf-8")))
        print(json.dumps(result, indent=2))
    except (KeyError, ValueError, TypeError, OSError, relate.RelateError) as exc:
        sys.exit(f"Receipt verification failed: {exc}")

