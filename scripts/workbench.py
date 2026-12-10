"""Serve the built app and enable optional, server-side model follow-ups."""
import argparse
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from urllib.error import HTTPError, URLError

import relate
from flight import ROOT, DEFAULT_STORE, brief, candidate_links, packet


class Workbench(SimpleHTTPRequestHandler):
    def send_bytes(self, code, payload, content_type):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            document = (Path(self.directory) / "index.html").read_text(encoding="utf-8")
            marker = '<meta name="flight-recorder-model" content="enabled">'
            self.send_bytes(200, document.replace("</head>", marker + "</head>").encode(), "text/html; charset=utf-8")
        else:
            super().do_GET()

    def do_POST(self):
        def respond(code, data):
            self.send_bytes(code, json.dumps(data).encode(), "application/json")
        expected = f"127.0.0.1:{self.server.server_port}"
        if self.path != "/api/follow-up":
            return respond(404, {"error": "Unknown request."})
        if self.headers.get("Origin") != f"http://{expected}" or self.headers.get("Host") != expected:
            return respond(403, {"error": "Open the local server address printed by the launcher."})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 8192 or self.headers.get_content_type() != "application/json":
                return respond(400, {"error": "Expected a short JSON request."})
            payload = json.loads(self.rfile.read(length))
            if payload.get("fingerprint") != self.server.fingerprint:
                return respond(409, {"error": "Open the same archive in the browser and model server."})
            node = payload["node"]
            question = payload["question"]
            if not isinstance(node, str) or not isinstance(question, str) or len(question) > 500:
                return respond(400, {"error": "Provide a record ID and a question under 501 characters."})
            settings = self.server.settings
            start = packet(settings.store, node)
            choice = brief(start, settings.model, settings.endpoint, question)
            rule, candidates = candidate_links(start, question)
            links = [e for e in start["links"] if choice in (e["origin"], e["destination"])]
            return respond(200, {"model": settings.model, "links": links,
                                 "selection_rule": rule, "candidates": candidates,
                                 "record": packet(settings.store, choice)})
        except HTTPError as exc:
            return respond(502, {"error": f"Provider returned HTTP {exc.code}. Check your model and key."})
        except (URLError, TimeoutError):
            return respond(502, {"error": "Model endpoint unavailable. Check the server terminal settings."})
        except (ValueError, KeyError, TypeError, OSError, relate.RelateError) as exc:
            return respond(422, {"error": str(exc)})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True)
    parser.add_argument("--endpoint", default="https://api.openai.com/v1/chat/completions")
    parser.add_argument("--store", type=Path, default=DEFAULT_STORE)
    parser.add_argument("--port", type=int, default=4175)
    args = parser.parse_args()
    if not (ROOT / "dist/index.html").exists():
        parser.error("Run npm run build first.")
    handler = partial(Workbench, directory=str(ROOT / "dist"))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        server.settings = args
        server.fingerprint = hashlib.sha256(args.store.read_bytes()).hexdigest()
        print(f"Model-enabled workbench: http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()

