"""Exercise an extracted public ZIP with all non-loopback browser requests blocked."""

import argparse
import asyncio
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

from playwright.async_api import async_playwright, expect


HERE = Path(__file__).resolve().parent


async def main(folder):
    # Keep the packaged loopback server. Suppress its call to the user's desktop browser.
    launcher = "import runpy,webbrowser;webbrowser.open=lambda *a,**k:False;runpy.run_path('serve_release.py',run_name='__main__')"
    server = subprocess.Popen([sys.executable, "-u", "-c", launcher], cwd=folder, stdout=subprocess.PIPE,
                              stderr=subprocess.DEVNULL, text=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    notes = {"external_requests": [], "http_errors": [], "exceptions": []}
    try:
        url = re.search(r"http://127\.0\.0\.1:\d+/", server.stdout.readline()).group()
        async with async_playwright() as p:
            browser = await p.chromium.launch(channel="chrome", headless=True)
            context = await browser.new_context(viewport={"width": 1400, "height": 940}, accept_downloads=True)
            async def only_local(route):
                host = urlsplit(route.request.url).hostname
                if host == '127.0.0.1':
                    await route.continue_()
                else:
                    notes["external_requests"].append(route.request.url)
                    await route.abort()
            await context.route("**/*", only_local)
            page = await context.new_page()
            page.on("pageerror", lambda e: notes["exceptions"].append(str(e)))
            page.on("response", lambda r: notes["http_errors"].append([r.status, urlsplit(r.url).path]) if r.status >= 400 else None)
            await page.goto(url)
            await expect(page.get_by_role('banner').get_by_role('status')).to_have_text('Relate WASM',timeout=30000)
            notes["default_records"] = await page.get_by_role('region',name='Evidence ledger',exact=True).locator('details').count()
            original = HERE / 'browser-receipts/graph-without-3.json'
            async with page.expect_file_chooser() as prompt:
                await page.get_by_role('button',name='Open file',exact=True).click()
            await (await prompt.value).set_files(original)
            await expect(page.get_by_role('button',name='Restore link',exact=True)).to_be_visible()
            async with page.expect_download() as saved:
                await page.get_by_role('button',name='Save brief',exact=True).click()
            with tempfile.TemporaryDirectory() as temp:
                result_path = Path(temp) / 'replayed.json'
                await (await saved.value).save_as(result_path)
                notes['replayed_withheld_receipt_equals_online'] = json.loads(result_path.read_text('utf-8')) == json.loads(original.read_text('utf-8'))
            await page.get_by_role('button',name='Sources',exact=True).click()
            await page.get_by_role('button',name='Open Webb mirror deployment',exact=True).click()
            box = page.get_by_role('textbox',name='Investigation question')
            await box.fill('Which primary mirror wing latched?')
            await page.get_by_role('button',name='Run query',exact=True).click()
            brief = page.get_by_role('region',name='Investigation brief',exact=True)
            await expect(brief).to_contain_text('wing',timeout=15000)
            notes['webb_brief'] = await brief.locator('p').all_inner_texts()
            notes['webb_record_titles'] = await page.get_by_role('region',name='Evidence ledger',exact=True).locator('summary').all_inner_texts()
            await page.get_by_role('button',name='Sources',exact=True).click()
            await page.get_by_role('button',name='Return to Apollo 13',exact=True).click()
            await expect(page.get_by_role('heading',name='Apollo 13',exact=True)).to_be_visible()
            notes['returned_to_apollo'] = True
            await page.set_viewport_size({'width':390,'height':844})
            board = page.get_by_role('region',name='Evidence map',exact=True)
            notes['mobile_width'] = await page.locator('html').evaluate('(e) => e.scrollWidth')
            await board.get_by_role('button',name='Next evidence path').click()
            notes['mobile_next_path'] = await board.get_by_text('Path 2 of 3',exact=False).inner_text()
            await browser.close()
    except Exception as error:
        notes['failure'] = str(error).split('Call log:')[0][:600]
    finally:
        server.terminate()
        server.wait(timeout=10)
        for name in ('apollo13.rl','webb-mirrors.rl'):
            data=(folder/'app/data'/name).read_bytes()
            notes[name]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
        (HERE/'offline-independent.json').write_text(json.dumps(notes,ensure_ascii=False,indent=2)+'\n','utf-8')
    print('Withheld public receipt reproduced:', notes.get('replayed_withheld_receipt_equals_online'))
    print('Webb round trip:', notes.get('returned_to_apollo'), 'External requests:', len(notes['external_requests']))
    if 'failure' in notes:
        raise SystemExit(notes['failure'])


if __name__ == '__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('folder',type=Path)
    asyncio.run(main(ap.parse_args().folder.resolve()))
