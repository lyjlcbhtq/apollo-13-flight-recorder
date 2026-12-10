"""Package the production build with an offline launcher and dependency notices."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "deliverables/flight-recorder-offline.zip"


def main():
    site = ROOT / "dist"
    if not (site / "index.html").exists():
        raise SystemExit("Run npm run build first.")
    with ZipFile(OUT, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(site.rglob("*")):
            if file.is_file():
                archive.write(file, "app/" + file.relative_to(site).as_posix())
        archive.write(ROOT / "scripts/serve_release.py", "serve_release.py")
        archive.write(ROOT / "LICENSE", "LICENSE")
        archive.write(ROOT / "THIRD_PARTY.md", "THIRD_PARTY.md")
        archive.writestr("Open Flight Recorder.cmd",
            '@echo off\r\ncd /d "%~dp0"\r\nwhere py >nul 2>&1\r\n'
            'if errorlevel 1 (python serve_release.py) else (py -3 serve_release.py)\r\n'
            'if errorlevel 1 pause\r\n')
        archive.writestr("START-HERE.txt",
            "Extract the entire ZIP. On Windows double-click Open Flight Recorder.cmd.\n"
            "On macOS or Linux run python3 serve_release.py here. Python 3.8+ is sufficient.\n"
            "The launcher opens a browser on localhost. Close the terminal to stop.\n"
            "The graph, interpreter and fonts are included. NASA links open external sources.\n"
            "The inspectable database is app/data/apollo13.rl.\n")
    print(OUT.name, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()

