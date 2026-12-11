"""Exercise real production controls in desktop Chrome and phone-sized viewports."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qsl, urlencode, urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(url, dest, channel, guided, headless=False):
    dest.mkdir(parents=True, exist_ok=True)
    errors, failed, remote, checks = [], [], set(), []
    evidence = {"checks": checks, "console_errors": errors, "request_failures": failed}
    with sync_playwright() as runner, TemporaryDirectory() as downloads:
        browser = runner.chromium.launch(channel=channel, headless=headless)
        evidence["browser"] = browser.version
        ctx = browser.new_context(viewport={"width": 1440, "height": 960},
                                  reduced_motion="reduce", accept_downloads=True)
        page = ctx.new_page()
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("response", lambda r: failed.append([r.status, r.url]) if r.status >= 400 else None)
        page.on("request", lambda r: remote.add(r.url) if urlparse(r.url).scheme in ("http", "https")
                and urlparse(r.url).netloc != urlparse(url).netloc else None)

        def shot(name, element=None):
            if element is None:
                page.screenshot(path=dest / f"{name}.png", animations="disabled")
            else:
                element.screenshot(path=dest / f"{name}.png", animations="disabled")

        def export(selector, path):
            with page.expect_download() as download:
                page.locator(selector).click()
            download.value.save_as(path)

        page.goto(url, wait_until="networkidle")
        expect(page.locator("#db-status")).to_contain_text("Relate WASM", timeout=30000)
        page.evaluate("document.fonts.ready")
        expect(page.locator("#run")).to_be_enabled()
        shot("overview")
        checks.append("Fresh load and initial Cypher result")
        leads = page.locator("#leads button")
        assert leads.count() >= 4
        counts = {}
        for i in range(leads.count()):
            lead = leads.nth(i)
            key = lead.get_attribute("data-id")
            lead.click()
            expect(lead).to_have_attribute("aria-pressed", "true")
            counts[key] = page.locator("#ledger details").count()
            assert counts[key] > 0
        evidence["lead_record_counts"] = counts
        checks.append("All case leads return evidence")
        page.locator('#leads button[data-id="carbon"]').click()
        page.locator("#map-panel").scroll_into_view_if_needed()
        shot("graph", page.locator("#map-panel"))
        initial_ids = page.locator("#ledger details").evaluate_all("(a)=>a.map(n=>n.dataset.recordId)")
        export('[data-action="receipt"]', dest / "baseline.json")
        page.get_by_role("button", name="Withhold link").click()
        expect(page.get_by_role("button", name="Restore link")).to_be_visible()
        changed_ids = page.locator("#ledger details").evaluate_all("(a)=>a.map(n=>n.dataset.recordId)")
        lost = sorted(set(initial_ids) - set(changed_ids))
        assert lost, (initial_ids, changed_ids)
        evidence["records_lost"] = lost
        shot("withheld", page.locator(".work-grid"))
        export('[data-action="receipt"]', dest / "withheld.json")
        page.get_by_role("button", name="Restore link").click()
        assert initial_ids == page.locator("#ledger details").evaluate_all("(a)=>a.map(n=>n.dataset.recordId)")
        checks.append("Identical input withhold and restore, exported both receipts")
        page.locator("#trace").click()
        expect(page.locator("dialog")).to_be_visible()
        assert "MATCH" in page.locator("#dialog-body").inner_text()
        shot("trace", page.locator("dialog"))
        page.keyboard.press("Escape")
        page.locator("#expand-map").click()
        expect(page.locator("dialog")).to_be_visible()
        shot("expanded-map", page.locator("dialog"))
        page.keyboard.press("Escape")
        page.locator("#library").click()
        expect(page.locator("#dialog-body a").first).to_be_visible()
        shot("sources", page.locator("dialog"))
        page.keyboard.press("Escape")
        detail = page.locator("#ledger details").first
        detail.locator("summary").click()
        expect(detail.locator("a")).to_be_visible()
        shot("source-record", detail)
        checks.append("Trace, expanded map, source library, individual source")
        bundle = Path(downloads) / "downloaded.rl"
        export("#save-file", bundle)
        assert bundle.read_bytes() == (ROOT / "public/data/apollo13.rl").read_bytes()
        evidence["export_sha256"] = sha256(bundle.read_bytes()).hexdigest()
        page.locator("#file-picker").set_input_files(bundle)
        expect(page.locator("#notice")).to_contain_text("Opened downloaded.rl")
        for name, ids in [("withheld", changed_ids), ("baseline", initial_ids)]:
            page.locator("#file-picker").set_input_files(dest / f"{name}.json")
            expect(page.locator("#notice")).to_contain_text("Verified and replayed")
            assert ids == page.locator("#ledger details").evaluate_all("(a)=>a.map(n=>n.dataset.recordId)")
        corrupted = json.loads((dest / "baseline.json").read_text(encoding="utf-8"))
        corrupted["records"][0]["text"] += " Changed."
        page.locator("#file-picker").set_input_files({"name": "altered.json", "mimeType": "application/json",
                                                     "buffer": json.dumps(corrupted).encode()})
        expect(page.locator("#notice")).to_contain_text("could not reproduce")
        assert initial_ids == page.locator("#ledger details").evaluate_all("(a)=>a.map(n=>n.dataset.recordId)")
        checks.append("Replayed withheld and original receipts; edited text rejected with prior result intact")
        page.locator("#file-picker").set_input_files(
            {"name": "invalid.rl", "mimeType": "application/octet-stream", "buffer": b"not a database"})
        expect(page.locator("#notice")).to_contain_text("Could not open")
        expect(page.locator("#run")).to_be_enabled()
        checks.append("Byte-identical export, reimport and invalid-file recovery")
        page.locator("#question").fill("What fossils were found in Jurassic limestone?")
        page.locator("#run").click()
        expect(page.locator("#ledger details")).to_have_count(0)
        shot("no-evidence", page.locator("#brief-panel"))
        checks.append("Out-of-archive query abstains")
        page.locator('#leads button[data-id="carbon"]').click()
        for width in [390, 768]:
            page.set_viewport_size({"width": width, "height": 844})
            page.evaluate("window.scrollTo(0,0)")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            clipped = page.locator("#map-figure").evaluate("""figure => {
                const box = figure.getBoundingClientRect();
                return [...figure.querySelectorAll('svg .map-node text')].filter(node => {
                    const b = node.getBoundingClientRect();
                    return b.width && (b.left < box.left-1 || b.right > box.right+1);
                }).map(node => node.textContent);
            }""")
            assert not clipped, (width, clipped)
            expect(page.locator("#run")).to_be_visible()
            shot(f"width-{width}")
        checks.append("390px and 768px layouts fit the document")
        if guided:
            page.set_viewport_size({"width": 1440, "height": 960})
            address = urlparse(url)
            parameters = dict(parse_qsl(address.query, keep_blank_values=True))
            parameters["demo"] = "1"
            page.goto(address._replace(query=urlencode(parameters)).geturl(), wait_until="networkidle")
            expect(page.locator("#tour")).to_be_visible()
            expect(page.locator("#notice")).to_contain_text("demo complete", timeout=65000)
            checks.append("Automatic guided demo finished without clicks")
        evidence["external_requests"] = sorted(remote)
        browser.close()
    (dest / "browser.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8")
    assert not errors and not failed and not remote, evidence
    return evidence


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:5173")
    parser.add_argument("--out", type=Path, default=ROOT / "qa/latest")
    parser.add_argument("--channel", default="chrome")
    parser.add_argument("--guided", action="store_true")
    parser.add_argument("--headless", action="store_true", help="Run the same browser checks without opening a desktop window.")
    args = parser.parse_args()
    print(json.dumps(check(args.url, args.out, args.channel, args.guided, args.headless), indent=2))

