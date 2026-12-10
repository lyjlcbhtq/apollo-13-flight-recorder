"""Start a local GGUF model, invoke the product CLI, and check its selected edge."""

import argparse
from contextlib import closing
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener

import relate


ROOT = Path(__file__).resolve().parents[1]


def sha256(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def replay(args):
    with socket.socket() as unused_port:
        unused_port.bind(("127.0.0.1", 0))
        port = unused_port.getsockname()[1]
    base = f"http://127.0.0.1:{port}"
    endpoint = base + "/v1/chat/completions"
    environment = os.environ.copy()
    environment.pop("FLIGHT_API_KEY", None)
    environment["NO_PROXY"] = environment["no_proxy"] = "127.0.0.1,localhost"
    local_http = build_opener(ProxyHandler({}))
    start = [
        str(args.server), "--model", str(args.gguf), "--alias", args.model,
        "--host", "127.0.0.1", "--port", str(port), "--ctx-size", "4096",
        "--threads", "4", "--parallel", "1", "--no-webui",
    ]
    with tempfile.TemporaryFile(mode="w+b") as log:
        server = subprocess.Popen(
            start, stdout=log, stderr=log, env=environment,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        try:
            for _ in range(120):
                if server.poll() is not None:
                    log.seek(0)
                    raise RuntimeError(log.read()[-800:].decode(errors="replace"))
                try:
                    with local_http.open(base + "/v1/models", timeout=1) as response:
                        models = json.load(response)["data"]
                    if any(model["id"] == args.model for model in models):
                        break
                except (URLError, OSError):
                    pass
                time.sleep(0.5)
            else:
                raise RuntimeError("The local model did not finish starting within 60 seconds.")

            command = [
                sys.executable, str(ROOT / "scripts/flight.py"), "--store", str(args.store),
                "brief", args.node_id, "--question", args.question,
                "--model", args.model, "--endpoint", endpoint,
            ]
            output = subprocess.run(
                command, capture_output=True, text=True, encoding="utf-8",
                env=environment, timeout=120,
            )
            if output.returncode:
                raise RuntimeError(output.stderr.strip() or output.stdout.strip())
            brief = json.loads(output.stdout)
        finally:
            server.terminate()
            try:
                server.wait(timeout=10)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()

    selected = brief["follow_up"]["node"]["id"]
    with closing(relate.connect(str(args.store), read_only=True)) as db:
        records = db.execute(
            """MATCH (n:MissionNode {id: $start})-[r]-(other:MissionNode {id: $selected})
               RETURN type(r) AS relation ORDER BY relation""",
            {"start": args.node_id, "selected": selected},
        ).data()
    if not records:
        raise RuntimeError(f"The proposed record {selected} has no edge to {args.node_id}.")
    sources = brief["follow_up"]["sources"]
    if not sources:
        raise RuntimeError("The admitted follow-up did not return a source record.")
    return {
        "tested_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "provider": "llama.cpp on CPU at 127.0.0.1",
        "model": args.model,
        "model_sha256": sha256(args.gguf),
        "store_sha256": sha256(args.store),
        "question": args.question,
        "start": args.node_id,
        "model_selected": selected,
        "independent_native_edge_rows": records,
        "source_ids": [source["id"] for source in sources],
        "source_urls": [source["url"] for source in sources],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("node_id")
    parser.add_argument("--question", required=True)
    parser.add_argument("--server", required=True, type=Path, help="llama-server binary")
    parser.add_argument("--gguf", required=True, type=Path, help="Path to the Qwen GGUF")
    parser.add_argument("--model", default="Qwen2.5-0.5B-Instruct-Q4_K_M",
                        help="Model identifier advertised by this local provider")
    parser.add_argument("--store", type=Path, default=ROOT / "public/data/apollo13.rl")
    args = parser.parse_args()
    print(json.dumps(replay(args), ensure_ascii=False, indent=2))
