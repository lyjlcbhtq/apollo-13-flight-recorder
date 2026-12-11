"""Replay the three already-public diagnostic sets with a visible-answer citation rubric."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SETS = {"initial": "independent-questions.json", "second": "final-questions.json", "public_six": "dec10-public-six.json"}
PUBLIC_SIX = "fba232aae32d443b6b8a6606fe9e52a4c549b5c1678b26da2bd05b7e2fcb22fd"
# Each expression must occur in a displayed claim bearing that particular source record's citation.
POSITIVE = {
    "J1": {"venting": [r"gas (?:escap|vent)"]},
    "J2": {"ground-design": [r"ground test"], "adapter-assembly": [r"adapter assembly", r"fitted"]},
    "J3": {"outbound-course": [r"off its free-return"], "free-return-burn": [r"descent engine", r"toward Earth"]},
    "J4": {"battery-charge": [r"Power flowed from Aquarius to Odyssey", r"Charging of battery A"],
           "cm-restart": [r"returned to full power"]},
    "J5": {"splashdown": [r"Pacific", r"April 17, 1970"]},
    "H1": {"crew-call": [r"Swigert radioed"]},
    "H2": {"free-return-burn": [r"34\.23 seconds"]},
    "H3": {"lunar-jettison": [r"141:30"]},
    "H4": {"battery-charge": [r"battery A", r"battery B"]},
    "P1": {"launch": [r"Kennedy Space Center", r"Fra Mauro"]},
    "P2": {"service-separation": [r"missing exterior panel", r"next to the high-gain antenna"]},
    "P3": {"haise": [r"Fred Haise", r"lunar module pilot"], "swigert": [r"Jack Swigert", r"command module pilot"]},
}
NEGATIVE = {"J6", "J7", "H5", "H6", "N1", "N2", "N3"}


def mark(case):
    spans, cited = {}, {}
    for phrase, number in re.findall(r"([^\[]*?)\[(\d+)\]", case["answer"]):
        index = int(number) - 1
        if 0 <= index < len(case["evidence"]):
            row = case["evidence"][index]
            spans[row["id"]] = spans.get(row["id"], "") + " " + phrase
            cited[row["id"]] = {"url": row["url"], "locator": row["locator"]}
    key = case["id"]
    failed = []
    if key in NEGATIVE:
        if case["status"] != "no_evidence" or case["evidence"]:
            failed.append("Expected an explicit abstention and empty evidence.")
    else:
        if case["status"] != "supported":
            failed.append("Expected a source-backed answer.")
        for record, patterns in POSITIVE[key].items():
            if not cited.get(record, {}).get("url"):
                failed.append("Missing linked public source in displayed citation for " + record)
            for expression in patterns:
                if not re.search(expression, spans.get(record, ""), re.I):
                    failed.append("Missing " + expression + " in the claim citing " + record)
    return {"id": key, "question": case["question"], "status": case["status"], "answer": case["answer"],
            "cited_records": cited, "pass": not failed, "failed_checks": failed}


def grade(source, revision):
    report = {"engine_revision": revision, "protocol": "Public regression diagnostics; inspect displayed text and its referenced source.",
              "groups": {}}
    for name, filename in SETS.items():
        fixture = ROOT / "reviews" / filename
        fingerprint = sha256(fixture.read_bytes()).hexdigest()
        if name == "public_six":
            assert fingerprint == PUBLIC_SIX
        raw = subprocess.check_output(["node", str(source / "reviews/replay_questions.mjs"), str(fixture)],
                                      cwd=source, encoding="utf-8")
        replay = json.loads(raw)
        marked = [mark(row) for row in replay["questions"]]
        report["store_sha256"] = replay["storeSha256"]
        report["edge_ablation"] = replay["excludedEdgeCheck"]
        report["groups"][name] = {"passed": sum(r["pass"] for r in marked), "total": len(marked),
                                  "fixture_sha256": fingerprint, "results": marked}
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine-root", type=Path, default=ROOT)
    parser.add_argument("--revision", required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    report = grade(args.engine_root.resolve(), args.revision)
    args.out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", "utf-8")
    for key, group in report["groups"].items():
        print(key, str(group["passed"]) + "/" + str(group["total"]))
