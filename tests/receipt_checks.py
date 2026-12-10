"""Replay proofs exported by a real browser and verify meaningful failure cases."""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from verify_receipt import verify
from flight import DEFAULT_STORE


def run(directory):
    baseline = json.loads((directory / "baseline.json").read_text(encoding="utf-8"))
    withheld = json.loads((directory / "withheld.json").read_text(encoding="utf-8"))
    results = {"baseline": verify(DEFAULT_STORE, baseline), "withheld": verify(DEFAULT_STORE, withheld)}
    assert baseline["question"] == withheld["question"]
    assert {r["id"] for r in baseline["records"]} - {r["id"] for r in withheld["records"]} == {"co2-recovery"}
    checks = []
    for label in ["different fingerprint", "incorrect citation", "withheld path", "incorrect relationship"]:
        altered = deepcopy(baseline)
        if label == "different fingerprint":
            altered["database_sha256"] = "0" * 64
        elif label == "incorrect citation":
            altered["records"][0]["locator"] += " (different page)"
        elif label == "withheld path":
            altered["excluded_edge_ids"] = withheld["excluded_edge_ids"]
        else:
            altered["paths"][0]["edges"][0]["type"] = "PRECEDED" if altered["paths"][0]["edges"][0]["type"] != "PRECEDED" else "USED"
        try:
            verify(DEFAULT_STORE, altered)
        except ValueError:
            checks.append(label)
        else:
            raise AssertionError("Unexpectedly accepted " + label)
    results["rejected"] = checks
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    output = json.dumps(run(args.directory), indent=2)
    print(output)
    if args.report:
        args.report.write_text(output + "\n", encoding="utf-8")

