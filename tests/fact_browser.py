"""Inspect visible fact briefs and their citations in a real, fresh headless Chromium session."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from urllib.parse import urljoin, urlparse

from playwright.sync_api import expect, sync_playwright


def run(url, directory, survey, webb):
    directory.mkdir(parents=True, exist_ok=True)
    assertions, errors, remote = [], [], set()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 960}, device_scale_factor=2,
                                      reduced_motion="reduce", accept_downloads=True)
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: remote.add(r.url) if urlparse(r.url).scheme in ("https", "http") and
                urlparse(r.url).netloc != urlparse(url).netloc else None)

        def ask(case, question, text, refs):
            page.locator("#question").fill(question)
            page.locator("#run").click()
            answer = page.locator("#brief .answer")
            for fragment in text:
                expect(answer).to_contain_text(fragment)
            cited = answer.locator(".inline-cite").evaluate_all("(a) => a.map(n => n.dataset.id)")
            assert set(cited) == set(refs), (question, cited, refs)
            if not refs:
                expect(page.locator("#ledger details")).to_have_count(0)
            assertions.append({"case": case, "question": question, "displayed": answer.inner_text(),
                               "displayed_citations": cited})

        def record_ok(record):
            page.locator(f'#brief .inline-cite[data-id="{record}"]').first.click()
            card = page.locator(f'#ledger details[data-record-id="{record}"]')
            expect(card).to_have_attribute("open", "")
            expect(card.locator("a").first).to_be_visible()

        def shot(name):
            page.locator("#brief-panel").screenshot(path=directory / name, animations="disabled")

        def load_case(path):
            page.locator("#file-picker").set_input_files(path)
            expect(page.locator("#notice")).to_contain_text("Opened " + path.name)

        page.goto(url, wait_until="networkidle")
        expect(page.locator("#db-status")).to_contain_text("Relate WASM", timeout=30000)
        page.evaluate("document.fonts.ready")
        script = page.locator('script[type="module"][src]').first.get_attribute("src")
        asset_url = urljoin(url, script)
        asset_hash = sha256(context.request.get(asset_url).body()).hexdigest()
        ask("Apollo 13", "Who were the lunar module pilot and command module pilot?",
            ["Fred Haise", "lunar module pilot", "Jack Swigert", "command module pilot"], ["haise", "swigert"])
        shot("browser-roles.png")
        record_ok("haise")
        record_ok("swigert")
        with page.expect_download() as receipt:
            page.locator('[data-action="receipt"]').click()
        receipt.value.save_as(directory / "role-receipt.json")
        page.locator("#file-picker").set_input_files(directory / "role-receipt.json")
        expect(page.locator("#notice")).to_contain_text("Verified and replayed")
        ask("Apollo 13", "Which crew member held the camera when the damaged service module was photographed?",
            ["does not identify the individual"], [])
        shot("browser-abstention.png")
        ask("Apollo 13", "Which astronaut reported that the first filter adapter had been assembled?",
            ["Jack Swigert", "first adapter assembly complete"], ["swigert", "adapter-assembly"])
        ask("Apollo 13", "How many inches wide was the missing exterior panel?",
            ["No cited passage"], [])
        ask("Apollo 13", "Which fuel cell did the crew shut down, and how long afterwards did the command module computer and navigation platform follow?",
            ["fuel cell 2", "ten minutes later"], ["final-cell"])
        ask("Apollo 13", "Where did Odyssey splash down and on what calendar date?",
            ["South Pacific", "April 17, 1970"], ["splashdown"])
        ask("Apollo 13", "How many amp-hours did battery B receive when charging began at 126:10?",
            ["No cited passage"], [])
        load_case(survey)
        ask("Field survey", "Which individual photographed the calibration board?",
            ["Sol Ren", "photographed the calibration board"], ["calibration", "surveyor"])
        ask("Field survey", "Which individual photographed the cracked housing?",
            ["does not identify the individual"], [])
        ask("Field survey", "Which vessel collected the team?", ["Moorhen"], ["arrival"])
        load_case(webb)
        ask("Webb", "Which primary mirror wing latched?", ["starboard primary mirror wing"], ["wing"])
        version = browser.version
        browser.close()
    assert not errors, errors
    assert not remote, remote
    root = Path(__file__).resolve().parents[1]
    assert sha256((root / "dist/assets" / Path(urlparse(asset_url).path).name).read_bytes()).hexdigest() == asset_hash
    revision = subprocess.check_output(["git", "log", "-1", "--format=%H", "--", "engine"], cwd=root, text=True).strip()
    return {"browser": version, "engine_revision": revision, "javascript": Path(urlparse(asset_url).path).name,
            "javascript_sha256": asset_hash,
            "assertions": assertions, "role_receipt_replayed": True, "both_role_citations_opened": True,
            "locally_imported_sha256": {p.name: sha256(p.read_bytes()).hexdigest() for p in (survey, webb)},
            "external_requests": sorted(remote), "page_errors": errors}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--survey", required=True, type=Path)
    parser.add_argument("--webb", required=True, type=Path)
    args = parser.parse_args()
    result = run(args.url, args.out, args.survey, args.webb)
    (args.out / "case-browser.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", "utf-8")
    print(len(result["assertions"]), "browser question flows passed; two native imports and one receipt replayed")
