"""Check the ZIP against the build and run its own launcher with a headless browser."""
import argparse
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urljoin, urlparse
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "deliverables/flight-recorder-offline.zip"


def verify():
    tree = {p.relative_to(ROOT / "dist").as_posix(): p for p in (ROOT / "dist").rglob("*") if p.is_file()}
    with TemporaryDirectory() as staging, ZipFile(PACKAGE) as archive:
        names = archive.namelist()
        assert archive.testzip() is None
        assert set(tree) == {name[4:] for name in names if name.startswith("app/")}
        assert all(archive.read("app/" + name) == path.read_bytes() for name, path in tree.items())
        assert all(not PurePosixPath(n).is_absolute() and ".." not in PurePosixPath(n).parts for n in names)
        assert archive.read("serve_release.py") == (ROOT / "scripts/serve_release.py").read_bytes()
        archive.extractall(staging)
        code = ("import runpy, webbrowser; webbrowser.open = lambda *args: True; "
                "runpy.run_path('serve_release.py',run_name='__main__')")
        launcher = subprocess.Popen([sys.executable, "-u", "-c", code], cwd=staging, text=True,
                                    stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        try:
            url = re.search(r"http://127\.0\.0\.1:\d+/", launcher.stdout.readline())[0]
            external = []
            with sync_playwright() as runner:
                browser = runner.chromium.launch(channel="chrome", headless=True)
                screen = browser.new_page()
                screen.on("request", lambda r: external.append(r.url) if urlparse(r.url).scheme in ("http", "https")
                          and urlparse(r.url).netloc != urlparse(url).netloc else None)
                screen.goto(url, wait_until="networkidle")
                expect(screen.locator("#db-status")).to_contain_text("Relate WASM", timeout=30000)
                screen.locator("#question").fill("Where did Odyssey splash down and on what calendar date?")
                screen.locator("#run").click()
                expect(screen.locator("#brief .answer")).to_contain_text("April 17, 1970")
                expect(screen.locator("#brief .inline-cite").first).to_have_attribute("data-id", "splashdown")
                asset = urljoin(url, screen.locator('script[type="module"][src]').first.get_attribute("src"))
                javascript = sha256(screen.request.get(asset).body()).hexdigest()
                store = sha256(screen.request.get(urljoin(url, "data/apollo13.rl")).body()).hexdigest()
                observed = screen.locator("#brief .answer").inner_text()
                version = browser.version
                browser.close()
            assert not external, external
        finally:
            launcher.terminate()
            launcher.wait(timeout=10)
    return {"zip_sha256": sha256(PACKAGE.read_bytes()).hexdigest(), "zip_bytes": PACKAGE.stat().st_size,
            "all_crc_valid": True, "verified_production_files": len(tree), "zip_members": len(names),
            "launcher_bound_loopback": True, "browser": version, "javascript_sha256": javascript,
            "store_sha256": store, "displayed": observed, "displayed_citation": "splashdown", "external_requests": external}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    result = verify()
    args.report.write_text(json.dumps(result, indent=2) + "\n", "utf-8")
    print(result["zip_sha256"], result["verified_production_files"], "identical production files")
