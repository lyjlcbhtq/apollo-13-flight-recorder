"""Capture native high-DPI PNGs of the production app for the submission."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def capture(url):
    dest = ROOT / "deliverables/screenshots"
    dest.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel="chrome", headless=False)
        page = browser.new_page(device_scale_factor=2, viewport={"width": 1440, "height": 960},
                                reduced_motion="reduce")
        page.goto(url, wait_until="networkidle")
        expect(page.locator("#db-status")).to_contain_text("Relate WASM")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=dest / "01-workbench.png")
        page.locator("#expand-map").click()
        page.locator("dialog").screenshot(path=dest / "02-evidence-map.png")
        page.keyboard.press("Escape")
        page.get_by_role("button", name="Withhold link").click()
        page.locator(".work-grid").screenshot(path=dest / "03-link-withheld.png")
        page.get_by_role("button", name="Restore link").click()
        source = page.locator('[data-record-id="co2-recovery"]')
        source.locator("summary").click()
        source.screenshot(path=dest / "04-mission-report.png")
        page.locator("#trace").click()
        page.locator("dialog").screenshot(path=dest / "05-cypher-trace.png")
        stages = dest / "trace-stages"
        stages.mkdir(exist_ok=True)
        for index, row in enumerate(page.locator(".trace-row").all(), 1):
            row.screenshot(path=stages / f"{index}.png")
        page.keyboard.press("Escape")
        page.set_viewport_size({"width": 390, "height": 844})
        page.locator("#map-panel").screenshot(path=dest / "06-mobile-map.png")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4174/")
    capture(parser.parse_args().url)

