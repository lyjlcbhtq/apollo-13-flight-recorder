"""First working slice. Run with the path to the official Relate 1.6.0 CLI."""
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

CLI = sys.argv[1]
QUERY = """MATCH (a:Module)-[r:SUPPORTED]->(b:Crew)
RETURN a.name AS module, type(r) AS link, b.name AS crew"""
SEED = """CREATE (:Module {name:'Aquarius'})-[:SUPPORTED]->(:Crew {name:'Apollo 13 crew'})"""
PAGE = """<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Apollo 13 / First flight</title>
<link rel="icon" href="data:,"><style>
body{font:20px system-ui;background:#f0eee6;color:#142d34;max-width:1000px;margin:10vh auto}
header{font:600 14px monospace;letter-spacing:.15em}h1{font-size:64px;margin:26px 0 12px}
button{background:#173f46;color:white;font:inherit;padding:10px 22px;border:0;border-radius:4px}
#path{background:white;padding:35px 24px;display:flex;gap:30px;align-items:center;margin:28px 0}
strong{border:1px solid #327782;padding:20px;border-radius:6px}code{display:block;padding:15px 0}
a{color:#17616a}</style><header>FLIGHT RECORDER / ENGINE PROTOTYPE</header>
<h1>Apollo 13</h1><p>Which spacecraft supported the crew after the accident?</p>
<button>Trace the connection</button><div id="path" aria-live="polite">Awaiting investigation</div>
<code></code><a href="https://www.nasa.gov/mission/apollo-13/">NASA mission overview</a>
<script>document.querySelector('button').onclick=async()=>{const response=await fetch('/query');
const data=await response.json();const r=data.rows[0];const p=document.querySelector('#path');
p.replaceChildren();for(const [tag,text] of [['strong',r.module],['span',r.link+' →'],['strong',r.crew]]){
const el=document.createElement(tag);el.textContent=text;p.append(el)}document.querySelector('code').textContent=data.query}</script></html>"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/query":
            result = subprocess.check_output([CLI, "--read-only", "-d", store, "--json", QUERY],
                                             encoding="utf-8")
            body = json.dumps({"rows": json.loads(result)["data"], "query": QUERY}).encode()
            mime = "application/json"
        elif self.path == "/":
            body, mime = PAGE.encode(), "text/html; charset=utf-8"
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    with TemporaryDirectory(dir=Path(__file__).resolve().parents[2] / ".local") as tmp:
        store = str(Path(tmp) / "flight.rl")
        subprocess.run([CLI, "-d", store, SEED], check=True)
        HTTPServer(("127.0.0.1", 5178), Handler).serve_forever()

