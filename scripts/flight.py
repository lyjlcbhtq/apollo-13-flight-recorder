"""Investigate the portable flight graph in a native Python process."""
import argparse
from contextlib import closing
import json
import os
import re
from pathlib import Path
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

import relate

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_STORE = ROOT / "public/data/apollo13.rl"
NODES = "MATCH (n:MissionNode) RETURN n.id AS id, n.label AS label, n.kind AS kind ORDER BY n.id"
DETAIL = """MATCH (n:MissionNode {id: $id})
RETURN n.id AS id, n.label AS label, n.summary AS summary, n.time AS time, n.loc AS locator"""
SOURCES = """MATCH (n:MissionNode {id: $id})-[:DOCUMENTED_BY]->(s:Source)
RETURN s.id AS id, s.title AS title, s.url AS url ORDER BY s.id"""
NEIGHBORS = """MATCH (a:MissionNode)-[r]->(b:MissionNode)
WHERE a.id = $id OR b.id = $id
RETURN a.id AS origin, type(r) AS relation, b.id AS destination,
a.label AS origin_label, b.label AS destination_label,
CASE WHEN a.id = $id THEN b.summary ELSE a.summary END AS neighbor_summary
ORDER BY origin, relation, destination"""


def read(store, query, params=None):
    path = Path(store).resolve(strict=True)
    with closing(relate.connect(str(path), read_only=True)) as conn:
        return conn.execute(query, params or {}).data()


def packet(store, node_id):
    rows = read(store, DETAIL, {"id": node_id})
    if not rows:
        raise ValueError(f"Unknown node '{node_id}'. Use list to see available IDs.")
    return {"node": rows[0], "sources": read(store, SOURCES, {"id": node_id}),
            "links": read(store, NEIGHBORS, {"id": node_id})}


def candidate_links(data, question):
    # A request for validation follows the graph's explicit verification relation
    # whenever the archivist supplied one for this starting record.
    validation = re.search(r"\b(verif\w*|confirm\w*|outcome|worked|effective\w*|success\w*)\b",
                           question, re.IGNORECASE)
    if validation:
        proof = [e for e in data["links"] if e["origin"] == data["node"]["id"]
                 and e["relation"] == "VERIFIED_BY"]
        if proof:
            return "outgoing verification evidence", proof
    return "connected records", data["links"]


def brief(data, model, endpoint, question):
    """Let a real model choose the next connected record, then resolve it locally."""
    address = urlparse(endpoint)
    if address.scheme != "https" and not (address.scheme == "http" and address.hostname in
                                          {"localhost", "127.0.0.1", "::1"}):
        raise ValueError("Use HTTPS for remote inference, or HTTP on loopback.")
    _, links = candidate_links(data, question)
    ids = sorted({edge[k] for edge in links for k in ("origin", "destination")}
                 - {data["node"]["id"]})
    if not ids:
        raise ValueError("This node has no connected follow-up.")
    instruction = ("Answer the multiple-choice reading-comprehension question. Choose the record "
                   "that directly supplies the requested evidence. Return one letter, with no extra words.")
    options = {}
    candidates = []
    for i, edge in enumerate(links):
        label = chr(ord('A') + i) if i < 26 else str(i + 1)
        options[label] = (edge["destination"] if edge["origin"] == data["node"]["id"] else edge["origin"])
        candidates.append(f'{label}. {edge["origin_label"]} --{edge["relation"]}--> '
                          f'{edge["destination_label"]}. {edge["neighbor_summary"]}')
    prompt = ("\n".join(candidates) + f"\n\nQuestion: {question}\nAnswer with one of "
              + ", ".join(options) + ".")
    payload = {"model": model, "messages": [{"role": "system", "content": instruction},
               {"role": "user", "content": prompt}],
               "temperature": 0, "max_tokens": 48}
    headers = {"Content-Type": "application/json"}
    if token := os.getenv("FLIGHT_API_KEY"):
        headers["Authorization"] = f"Bearer {token}"
    request = Request(endpoint, json.dumps(payload).encode(), headers, method="POST")
    with urlopen(request, timeout=90) as result:
        choice = json.load(result)["choices"][0]["message"]["content"].strip().strip("`'\". \n")
    choice = options.get(choice.upper(), choice)
    if choice not in ids:
        raise ValueError("Model did not select a valid neighboring ID. No follow-up was admitted.")
    return choice


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--store", type=Path, default=DEFAULT_STORE)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("list")
    sub.add_parser("inspect").add_argument("node_id")
    sub.add_parser("query", help="Run a read-only Cypher query").add_argument("cypher")
    ask = sub.add_parser("brief", help="Ask an OpenAI-compatible model to choose a grounded next step")
    ask.add_argument("node_id")
    ask.add_argument("--question", default="What related evidence should I inspect next?")
    ask.add_argument("--model", required=True)
    ask.add_argument("--endpoint", default="https://api.openai.com/v1/chat/completions")
    args = parser.parse_args()
    if args.action in {"inspect", "brief"}:
        result = packet(args.store, args.node_id)
        if args.action == "brief":
            next_id = brief(result, args.model, args.endpoint, args.question)
            result = {"model": args.model, "question": args.question, "start": args.node_id,
                      "selection_rule": candidate_links(result, args.question)[0],
                      "selected_connection": [e for e in result["links"] if next_id in
                                              (e["origin"], e["destination"])],
                      "follow_up": packet(args.store, next_id)}
    else:
        result = read(args.store, NODES if args.action == "list" else args.cypher)
    print(json.dumps(result, ensure_ascii=False, indent=2, default=str))


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        main()
    except HTTPError as exc:
        sys.exit(f"Model endpoint returned HTTP {exc.code}. Check the provider, model and key.")
    except (relate.RelateError, URLError, OSError, ValueError, KeyError, IndexError) as exc:
        sys.exit(str(exc))

