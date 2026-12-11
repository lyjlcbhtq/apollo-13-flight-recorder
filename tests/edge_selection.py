"""Exercise every displayed cabin-air relationship in anonymous Chromium."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


def run(url, output):
    output.mkdir(parents=True, exist_ok=True)
    expected_loss = {
        "adapter-assembly.verified_by.co2-recovery": "co2-recovery",
        "ground-design.implemented_as.adapter-assembly": "ground-design",
        "co2-rise.addressed_by.adapter-assembly": "co2-rise",
    }
    result = {"url": url, "sessions": [], "errors": []}
    with sync_playwright() as tools, TemporaryDirectory() as temp:
        browser = tools.chromium.launch(channel="chrome", headless=True)
        result["browser"] = browser.version
        for width in (390, 1440):
            page = browser.new_page(viewport={"width": width, "height": 920}, has_touch=width == 390)
            page.on("pageerror", lambda exc: result["errors"].append(str(exc)))
            page.on("console", lambda message: result["errors"].append(message.text) if message.type in ("warning", "error") else None)
            page.on("requestfailed", lambda request: result["errors"].append(request.url))
            page.goto(url, wait_until="networkidle")
            picker = page.get_by_role("combobox", name="Relationship to withhold")
            expect(picker).to_be_visible()
            ids = picker.locator("option").evaluate_all("(options) => options.map(o => o.value)")
            assert set(ids) == set(expected_loss), ids
            baseline = set(page.locator("#ledger [data-record-id]").evaluate_all("(records) => records.map(r => r.dataset.recordId)"))
            assert len(baseline) == 4
            samples = []
            for edge in ids:
                picker.select_option(edge)
                page.get_by_role("button", name="Withhold link", exact=True).click()
                expect(page.get_by_role("button", name="Restore link", exact=True)).to_be_visible()
                with page.expect_download() as download:
                    page.get_by_role("button", name="Save brief", exact=True).click()
                file = Path(temp) / "selection.json"
                download.value.save_as(file)
                receipt = json.loads(file.read_bytes())
                remaining = {record["id"] for record in receipt["records"]}
                assert baseline - remaining == {expected_loss[edge]} and remaining <= baseline
                assert receipt["excluded_edge_ids"] == [edge]
                assert all(edge != item["id"] for path in receipt["paths"] for item in path["edges"])
                page.locator("#file-picker").set_input_files(file)
                expect(page.locator("#notice")).to_contain_text("Verified and replayed")
                if width == 1440 and expected_loss[edge] == "ground-design":
                    (output/"selected-receipt.json").write_bytes(file.read_bytes())
                page.get_by_role("button", name="Restore link", exact=True).click()
                expect(picker).to_have_value(edge)
                assert set(page.locator("#ledger [data-record-id]").evaluate_all("(records) => records.map(r => r.dataset.recordId)")) == baseline
                samples.append({"edge": edge, "only_missing": expected_loss[edge], "records": len(remaining), "restored": True, "replayed": True})
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            page.get_by_role("button", name="Run query").click()
            expect(picker).to_have_value("adapter-assembly.verified_by.co2-recovery")
            page.get_by_role("button", name="Sources", exact=True).click()
            page.get_by_role("button", name="Open Webb mirror deployment").click()
            expect(page.locator("#case-title")).to_have_text("Webb mirror deployment")
            page.locator("#question").fill("Which primary mirror wing latched?")
            page.get_by_role("button", name="Run query").click()
            expect(page.locator("#brief .answer")).to_contain_text("starboard")
            if width == 1440:
                page.screenshot(path=output/"webb-public.jpg", type="jpeg", quality=95, animations="disabled")
            page.get_by_role("button", name="Withhold link", exact=True).click()
            expect(page.locator("#ledger-count")).to_have_text("1")
            expect(page.locator("#brief .answer")).to_contain_text("starboard")
            page.get_by_role("button", name="Restore link", exact=True).click()
            expect(page.locator("#ledger-count")).to_have_text("2")
            with page.expect_download() as archive_download:
                page.get_by_role("button", name="Save .rl", exact=True).click()
            archived = Path(temp) / "exported-webb.rl"
            archive_download.value.save_as(archived)
            assert sha256(archived.read_bytes()).hexdigest() == "f21b61aafa0c06b72940d4150d1cf709099c3bf7e86aee9d2d5c7b7615b0ea7f"
            page.get_by_role("button", name="Sources", exact=True).click()
            announcement = page.locator(".source-item").filter(has_text="Major deployments complete").get_by_role("link", name="Open source")
            expect(announcement).to_have_attribute("href", "https://science.nasa.gov/blogs/webb/2022/01/08/primary-mirror-wings-deployed-all-major-deployments-complete/")
            page.get_by_role("button", name="Return to Apollo 13").click()
            expect(page.locator("#case-title")).to_have_text("Apollo 13")
            expect(picker).to_have_value("adapter-assembly.verified_by.co2-recovery")
            result["sessions"].append({"width": width, "comparisons": samples, "default_restored_on_new_query": True,
                                       "webb_answer": "starboard", "webb_record_counts": [2, 1, 2],
                                       "webb_export_byte_identical": True, "returned_to_apollo": True})
            page.close()
        browser.close()
    assert not result["errors"], result["errors"]
    (output/"edge-selection.json").write_text(json.dumps(result, indent=2)+"\n", "utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    run(args.url, args.out)
