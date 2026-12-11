import argparse, io, subprocess, tempfile, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[2]
p=argparse.ArgumentParser(description='Replay the frozen questions against the exact engine tree of a Git commit, using the shipped cases and installed Relate WASM package.')
p.add_argument('revision');p.add_argument('label')
args=p.parse_args()
commit=subprocess.check_output(['git','rev-parse','--verify',args.revision+'^{commit}'],cwd=root,text=True).strip()
files=subprocess.check_output(['git','archive','--format=zip',commit,'engine','package.json'],cwd=root)
with tempfile.TemporaryDirectory(prefix='.qa-engine-',dir=Path(__file__).parent) as tmp:
    with zipfile.ZipFile(io.BytesIO(files)) as z:z.extractall(tmp)
    subprocess.run(['node','qa/dec12-review/run.mjs',args.label,tmp,commit],cwd=root,check=True)
