"""Run the frozen judge questions and the visible relationship controls in Chrome."""

import asyncio
import hashlib
import json
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import getproxies

from playwright.async_api import async_playwright, expect


HERE = Path(__file__).resolve().parent
RECEIPTS = HERE / "browser-receipts"
WORK = Path(tempfile.gettempdir()) / "relate-judge-release-758cda6"
URL = "https://lyjlcbhtq.github.io/apollo-13-flight-recorder/?release=758cda6"
ASSET = "index-BvdKVOX-.js"
FROZEN = "d429ea5719de966fef5faedf530d2347751c3020d8444f547284767ee032473c"


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", "utf-8")


async def open_clean(browser, width=1450, height=1000):
    context = await browser.new_context(viewport={"width": width, "height": height}, locale="en-US", accept_downloads=True)
    page = await context.new_page()
    page.set_default_timeout(12500)
    observation = {"http_errors": [], "exceptions": [], "console_errors": [], "runtime_assets": []}
    page.on("pageerror", lambda e: observation["exceptions"].append(str(e)))
    page.on("console", lambda m: observation["console_errors"].append(m.text) if m.type == "error" else None)

    def response_received(r):
        path = urlsplit(r.url).path
        if r.status >= 400:
            observation["http_errors"].append([r.status, path])
        if path.endswith((".js", ".wasm", ".rl")):
            observation["runtime_assets"].append([r.status, path])

    page.on("response", response_received)
    response = await page.goto(URL, wait_until="domcontentloaded", timeout=40000)
    observation["document_status"] = response.status
    await expect(page.get_by_role("banner").get_by_role("status")).to_have_text("Relate WASM", timeout=60000)
    await expect(page.get_by_role("region", name="Evidence ledger", exact=True).locator("details")).to_have_count(4, timeout=15000)
    assert any(s == 200 and p.endswith("/" + ASSET) for s, p in observation["runtime_assets"])
    return context, page, observation


async def download(page, button, target):
    async with page.expect_download() as pending:
        await page.get_by_role("button", name=button, exact=True).click()
    item = await pending.value
    await item.save_as(target)


async def receipt(page, filename, question=None):
    target = RECEIPTS / (filename + ".json")
    for _ in range(3):
        await download(page, "Save brief", target)
        result = json.loads(target.read_text("utf-8"))
        if question is None or question == result["question"]:
            return result
        await page.wait_for_timeout(350)
    raise RuntimeError("Exported question did not match the supplied question")


async def query_trial(browser, case, limit):
    async with limit:
        context, page, observed = await open_clean(browser)
        try:
            box = page.get_by_role("textbox", name="Investigation question")
            await box.fill(case["question"])
            await page.get_by_role("button", name="Run query", exact=True).click()
            await page.wait_for_timeout(350)
            result = await receipt(page, case["id"], case["question"])
            brief = page.get_by_role("region", name="Investigation brief", exact=True)
            ledger = page.get_by_role("region", name="Evidence ledger", exact=True)
            displayed = await brief.inner_text()
            paragraphs = await brief.locator("p:visible").all_inner_texts()
            entries = []
            for row in await ledger.locator("details").all():
                summary = row.locator("summary")
                if await row.get_attribute("open") is None:
                    await summary.click()
                entries.append({"summary": await summary.inner_text(), "text": await row.inner_text(),
                                "links": await row.locator("a:visible").evaluate_all("(a) => a.map(x=>({text:x.innerText,url:x.href}))")})
            return {"id": case["id"], "status": result["status"], "visible_brief": displayed, "paragraphs": paragraphs,
                    "expanded_evidence": entries, "records": len(result["records"]), "paths": len(result["paths"]),
                    "database_sha256": result["database_sha256"], "network": observed}
        finally:
            await context.close()


async def relationship_trial(browser):
    context, page, observed = await open_clean(browser)
    output = {"network": observed}
    try:
        before = await receipt(page, "graph-intact")
        output["intact_record_ids"] = [r["id"] for r in before["records"]]
        output["intact_path_count"] = len(before["paths"])
        dropdown = page.get_by_role("combobox", name="Relationship to withhold")
        labels = await dropdown.locator("option").all_inner_texts()
        output["relationship_choices"] = labels
        changes = []
        for index in [2, 1, 0]:
            await dropdown.select_option(index=index)
            await page.get_by_role("button", name="Withhold link", exact=True).click()
            await expect(page.get_by_role("button", name="Restore link", exact=True)).to_be_visible()
            without = await receipt(page, f"graph-without-{index + 1}")
            changed = {r["id"] for r in without["records"]}
            changes.append({"label": labels[index], "excluded": without["excluded_edge_ids"], "remaining_records": sorted(changed),
                            "lost": sorted(set(output["intact_record_ids"]) - changed), "remaining_paths": len(without["paths"])})
            if index == 2:
                await page.get_by_role("region", name="Evidence map", exact=True).scroll_into_view_if_needed()
                await page.screenshot(path=HERE / "public-withheld.png", animations="disabled")
            await page.get_by_role("button", name="Restore link", exact=True).click()
            await expect(page.get_by_role("button", name="Withhold link", exact=True)).to_be_visible()
        restored = await receipt(page, "graph-restored")
        output["removed_relationships"] = changes
        output["fully_restored"] = before == restored
        # The trace is part of the site. It exposes the query through the ordinary UI.
        await page.get_by_role("button", name="Query trace", exact=True).click()
        output["trace_text"] = await page.locator("pre:visible").all_inner_texts()
        output["trace_dialog"] = await page.get_by_role("dialog").all_inner_texts()
        close = page.get_by_role("button", name=re.compile(r"close", re.I))
        if await close.count() and await close.last.is_visible():
            await close.last.click()
        archive = WORK / "from-browser.rl"
        await download(page, "Save .rl", archive)
        output["archive_size"] = archive.stat().st_size
        output["archive_sha256"] = hashlib.sha256(archive.read_bytes()).hexdigest()
        output["archive_matches_receipt"] = output["archive_sha256"] == before["database_sha256"]
        fresh, reloaded, _ = await open_clean(browser)
        try:
            async with reloaded.expect_file_chooser() as pending:
                await reloaded.get_by_role("button", name="Open file", exact=True).click()
            await (await pending.value).set_files(archive)
            await reloaded.wait_for_timeout(500)
            imported = await receipt(reloaded, "graph-reimported")
            output["reimport_matches_default"] = before == imported
        finally:
            await fresh.close()
    except Exception as error:
        output["failure"] = str(error).split("Call log:")[0][:850]
    finally:
        await context.close()
    return output


async def main():
    raw = (HERE / "blind-questions.json").read_bytes()
    assert hashlib.sha256(raw).hexdigest() == FROZEN
    cases = json.loads(raw)["questions"]
    RECEIPTS.mkdir(exist_ok=True)
    WORK.mkdir(exist_ok=True)
    proxy = getproxies().get("https") or getproxies().get("http")
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(channel="chrome", headless=True, proxy={"server": proxy} if proxy else None)
        limit = asyncio.Semaphore(2)
        if len(sys.argv) == 3 and sys.argv[1] == "--recover-startup":
            saved = json.loads((HERE / "browser-observations.json").read_text("utf-8"))
            case = next(c for c in cases if c["id"] == sys.argv[2])
            previous = next(c for c in saved["blind_trials"] if c["id"] == case["id"])
            assert "Opening Relate" in previous["failure"] and not (RECEIPTS / (case["id"] + ".json")).exists()
            result = await query_trial(browser, case, limit)
            saved["startup_recovery"] = {"id": case["id"], "prior_failure": previous["failure"], "first_attempt_reached_question": False}
            saved["blind_trials"][saved["blind_trials"].index(previous)] = result
            saved["recovered_utc"] = datetime.now(timezone.utc).isoformat()
            save_json(HERE / "browser-observations.json", saved)
            await browser.close()
            print("Fresh startup; archived first query for", case["id"])
            return
        questions, graph = await asyncio.gather(
            asyncio.gather(*(query_trial(browser, c, limit) for c in cases), return_exceptions=True),
            relationship_trial(browser), return_exceptions=True,
        )
        if isinstance(graph, BaseException):
            graph = {"failure": str(graph)[:800]}
        trials = [x if isinstance(x, dict) else {"id": case["id"], "failure": str(x)[:750]} for case, x in zip(cases, questions)]
        data = {"utc": datetime.now(timezone.utc).isoformat(), "release": URL, "browser": browser.version,
                "frozen_sha256": FROZEN, "blind_trials": trials, "relationship_trial": graph}
        await browser.close()
    save_json(HERE / "browser-observations.json", data)
    print("Blind cases captured:", sum("failure" not in x for x in trials), "/", len(trials))
    for case in trials:
        if "failure" in case:
            print(case["id"], case["failure"])
    print("Relationship trial:", graph.get("failure", "completed"))


if __name__ == "__main__":
    asyncio.run(main())
