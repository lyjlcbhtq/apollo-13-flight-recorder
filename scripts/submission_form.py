"""Build a local copy panel from the English Devpost submission draft."""
from html import escape
from pathlib import Path
import re

OUT = Path(__file__).resolve().parents[1] / "deliverables"
source = (OUT / "DEVPOST_SUBMISSION.md").read_text(encoding="utf-8")
parts = re.split(r"^## (.+)$", source, flags=re.M)
sections = {parts[i]: parts[i+1].strip() for i in range(1, len(parts), 2)}
story_keys = ["Inspiration", "What it does", "How we built it", "Challenges", "Accomplishments",
              "What we learned", "What's next", "Significant AI assistance and reused material",
              "Optional model setup for judges"]
story = "\n\n".join("## " + key + "\n\n" + sections[key] for key in story_keys)
fields = [("Project title", sections["Project title"]), ("Tagline", sections["Tagline"]),
          ("Project story", story), ("Built with", sections["Built with"])]
cards = []
for i, (title, value) in enumerate(fields):
    rows = 9 if title == "Project story" else 2
    cards.append(f'<section><div><label for="f{i}">{title}</label><button data-id="f{i}">复制</button></div>'
                 f'<textarea id="f{i}" rows="{rows}" readonly>{escape(value)}</textarea></section>')
page = """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flight Recorder · Devpost 提交文案</title><style>
body{font:16px/1.55 system-ui,sans-serif;max-width:800px;margin:36px auto;padding:0 20px;background:#f7f6ef;color:#24392f}
h1{font-size:34px;margin:0}h2{font-size:20px}section{border:1px solid #c4cfc3;border-radius:8px;background:#fffefa;margin:14px 0;padding:16px}
section div{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}label{font-weight:700}textarea{font:15px/1.5 system-ui,sans-serif;box-sizing:border-box;width:100%;color:#223b31;background:#f8f9f4;border:1px solid #cbd3c9;padding:10px}button{font:inherit;color:white;background:#285644;border:0;padding:5px 14px;border-radius:4px;cursor:pointer}#status{min-height:1.5em}</style>
<h1>Flight Recorder</h1><p>分别复制到 Devpost 的对应字段。Project story 已包含来源、AI 协作披露和可选模型的使用说明。</p>
""" + "\n".join(cards) + """
<p id="status" role="status"></p><h2>发布前</h2><p>公开 GitHub 仓库，添加 <b>relate</b> 主题。把英文演示视频上传到 Devpost 支持的视频平台，确认退出账号也能观看。持久化模式选 <b>single file</b>，浏览器工作副本使用 <b>in memory</b>。在北京时间 2026 年 12 月 12 日 10:00 前提交。</p>
<script>
for (const b of document.querySelectorAll('button')) b.onclick=async()=>{
 const f=document.getElementById(b.dataset.id);
 let copied=false;
 try{await navigator.clipboard.writeText(f.value);copied=true}catch{f.focus();f.select();copied=document.execCommand('copy')}
 document.getElementById('status').textContent=copied?f.labels[0].textContent+' 已复制。':'文字已选中，按 Ctrl+C 复制。';
};
</script></html>"""
(OUT / "COPY_TO_DEVPOST.html").write_text(page, encoding="utf-8")

