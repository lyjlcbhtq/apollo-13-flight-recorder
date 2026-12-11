"""Verify independently collected browser receipts with the public release's Python CLI."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("checkout", type=Path)
    parser.add_argument("python", type=Path)
    parser.add_argument("database", type=Path)
    args = parser.parse_args()
    root = args.checkout.resolve()
    database = args.database.resolve()
    env = {**os.environ, "PYTHONUTF8": "1"}

    def run(*argv):
        p = subprocess.run([str(args.python), *map(str, argv)], cwd=root, env=env, capture_output=True, encoding="utf-8", timeout=45)
        return {"exit": p.returncode, "stdout": p.stdout.strip(), "stderr": p.stderr.strip()}

    receipts = HERE / "browser-receipts"
    results = {"git_head": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip(),
               "archive_sha256": digest(database), "repository_archive_sha256": digest(root / "public/data/apollo13.rl"),
               "receipts": {p.stem: run("scripts/verify_receipt.py", p, "--store", database) for p in sorted(receipts.glob("*.json"))},
               "count_events": run("scripts/flight.py", "query", "MATCH (e:Event) RETURN count(e) AS events"),
               "inspect_filter": run("scripts/flight.py", "inspect", "adapter-assembly")}
    with tempfile.TemporaryDirectory(prefix="relate-native-negative-") as temp:
        copy = json.loads((receipts / "graph-intact.json").read_text("utf-8"))
        copy["excluded_edge_ids"] = [copy["paths"][0]["edges"][0]["id"]]
        altered = Path(temp) / "self-contradictory-receipt.json"
        altered.write_text(json.dumps(copy), "utf-8")
        results["excluded_but_claimed_edge"] = run("scripts/verify_receipt.py", altered, "--store", database)
    results["wrong_archive"] = run("scripts/verify_receipt.py", receipts / "graph-intact.json", "--store", root / "public/data/webb-mirrors.rl")
    (HERE / "native-reproduction.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print("Passed authentic receipts", sum(x["exit"] == 0 for x in results["receipts"].values()), "of", len(results["receipts"]))
    print("Contradictory path and mismatched archive exit codes:", results["excluded_but_claimed_edge"]["exit"], results["wrong_archive"]["exit"])
    print("Native count:", results["count_events"]["stdout"])


if __name__ == "__main__":
    main()
