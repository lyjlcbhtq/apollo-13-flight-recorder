"""Record the running workbench in real Chrome, then align local speech and subtitles."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import time
import wave

import imageio_ffmpeg
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
TMP = ROOT / ".local/demo-video"
AUDIO = ROOT / ".local/demo-audio"
OUT = ROOT / "deliverables"


def timestamp(sec, sep=","):
    ms = int(round(sec * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}{sep}{ms % 1000:03}"


def main(url, model_url):
    TMP.mkdir(parents=True, exist_ok=True)
    scenes = json.loads((ROOT / "scripts/demo-scenes.json").read_text(encoding="utf-8"))
    times, narration, captions = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=False)
        ctx = b.new_context(viewport={"width": 1920, "height": 960},
                            record_video_dir=TMP, record_video_size={"width": 1920, "height": 960},
                            reduced_motion="reduce")
        page = ctx.new_page()
        start = time.perf_counter()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def open_case(target):
            page.goto(target, wait_until="networkidle")
            expect(page.locator("#db-status")).to_contain_text("Relate WASM")
            page.add_style_tag(content="html { zoom: 1.25; }")
            page.evaluate("document.fonts.ready")

        def center(selector):
            page.locator(selector).first.evaluate("(el)=>el.scrollIntoView({block:'center', behavior:'instant'})")

        open_case(url)
        for name, words in scenes:
            moment = time.perf_counter() - start
            if name == "query":
                page.locator("#question").fill("How did the crew adapt the square carbon dioxide filters?")
                page.locator("#run").click()
                center("#workspace")
            elif name == "map":
                page.locator("#expand-map").click()
                expect(page.locator("dialog")).to_be_visible()
            elif name == "source":
                page.keyboard.press("Escape")
                row = page.locator('#ledger [data-record-id="co2-recovery"]')
                row.locator("summary").click()
                center('#ledger [data-record-id="co2-recovery"]')
            elif name == "withhold":
                page.get_by_role("button", name="Withhold link").click()
                expect(page.get_by_role("button", name="Restore link")).to_be_visible()
                center(".work-grid")
            elif name == "trace":
                page.get_by_role("button", name="Restore link").click()
                page.locator("#trace").click()
                expect(page.locator("dialog")).to_be_visible()
            elif name == "receipt":
                page.keyboard.press("Escape")
                center(".work-grid")
                with page.expect_download() as receipt:
                    page.get_by_role("button", name="Save brief").click()
                saved_brief = TMP / "apollo13-brief.json"
                receipt.value.save_as(saved_brief)
                with page.expect_download():
                    page.locator("#save-file").click()
                page.wait_for_timeout(1250)
                page.locator("#file-picker").set_input_files(saved_brief)
                expect(page.locator("#notice")).to_contain_text("Verified and replayed")
            elif name == "model":
                open_case(model_url)
                center("#model-followup")
                page.locator("#model-followup button").click()
                expect(page.locator("#model-followup .model-chain")).to_be_visible(timeout=90000)
                center("#model-followup")
            elif name == "finish":
                page.locator('#leads [data-id="lifeboat"]').click()
                center(".work-grid")
            with wave.open(str(AUDIO / (name + ".wav"))) as wav:
                audio_len = wav.getnframes() / wav.getframerate()
            times.append(moment)
            page.wait_for_timeout(max(1250, int((moment + audio_len + 1.1 - (time.perf_counter() - start)) * 1000)))
        end = time.perf_counter() - start
        video = page.video
        ctx.close()
        raw = Path(video.path())
        b.close()
        assert not errors, errors

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    # Encoder shutdown may extend the last still frame. Anchor at the first
    # navigation and cut the tail to the observed session length.
    trim = times[0]
    offsets = [value - times[0] for value in times]
    length = end - times[0]
    if not 60 <= length <= 119:
        raise ValueError(f"Recording is {length:.2f}s. Adjust narration and record again.")
    audio_args, filters, labels = [], [], []
    for i, ((name, words), at) in enumerate(zip(scenes, offsets)):
        audio_args.extend(["-i", str(AUDIO / (name + ".wav"))])
        filters.append(f"[{i+1}:a]adelay={int(at*1000)}:all=1[a{i}]")
        labels.append(f"[a{i}]")
        until = offsets[i+1] if i+1 < len(offsets) else length
        phrases = re.split(r"(?<=[.!?])\s+", words)
        word_count = sum(len(s.split()) for s in phrases)
        cursor = at
        for phrase in phrases:
            span = (until - at - 0.12) * len(phrase.split()) / word_count
            captions.append(f"{len(captions)+1}\n{timestamp(cursor)} --> {timestamp(cursor + span)}\n{phrase}\n")
            cursor += span
        narration.append(f"**{timestamp(at,'.')[:8]}**  {words}")
    (OUT / "flight-recorder.srt").write_text("\n".join(captions), encoding="utf-8")
    (OUT / "NARRATION.md").write_text("# Flight Recorder · narration\n\n" + "\n\n".join(narration) + "\n", encoding="utf-8")
    shutil.copyfile(OUT / "flight-recorder.srt", TMP / "captions.srt")
    filters.append("".join(labels) + f"amix=inputs={len(scenes)}:normalize=0,apad[audio]")
    filters.append("[0:v]pad=1920:1080:0:0:color=0x15242B,"
                   "subtitles=captions.srt:force_style='FontName=Arial,FontSize=10,PrimaryColour=&H00FFFFFF,"
                   "Outline=0,Shadow=0,Alignment=2,MarginL=20,MarginR=20,MarginV=7'[video]")
    subprocess.run([ff, "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{trim:.3f}", "-i", str(raw),
                    *audio_args, "-filter_complex", ";".join(filters),
                    "-map", "[video]", "-map", "[audio]", "-t", f"{length:.3f}",
                    "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
                    str(OUT / "flight-recorder.mp4")], cwd=TMP, check=True)
    metadata = {"seconds": round(length, 2), "dimensions": [1920, 1080], "browser": "headful Google Chrome",
                "capture": "Real browser screencast", "narration": "Microsoft Zira Desktop",
                "chapters": dict(zip([s[0] for s in scenes], offsets)), "page_errors": errors}
    (OUT / "recording.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4174/")
    parser.add_argument("--model-url", default="http://127.0.0.1:4175/")
    args = parser.parse_args()
    main(args.url, args.model_url)

