"""Serve the prebuilt browser app locally with Python's standard library."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser


def main():
    site = Path(__file__).resolve().parent / "app"
    if not (site / "index.html").exists():
        raise SystemExit("Extract the release ZIP before running this launcher.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(site))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Flight Recorder is ready at {url}\nPress Ctrl+C here to stop.", flush=True)
        threading.Timer(0.3, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

