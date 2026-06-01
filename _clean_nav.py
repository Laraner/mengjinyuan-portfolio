"""把所有详情页的顶部导航统一为：主页 / 关于 / 联机
删除每个文件里 [体验馆] 和 [工坊] 两条链接（含可能的 is-active 变体）"""
import re
from pathlib import Path

ROOT = Path(r"E:\工作\VS Code\作品集\website")

# 需要删除的两行（兼容 is-active 变体）
PATTERNS = [
    re.compile(r'\s*<a href="game-experience\.html"(?:\s+class="is-active")?>体验馆</a>\n'),
    re.compile(r'\s*<a href="ai-pipeline\.html"(?:\s+class="is-active")?>工坊</a>\n'),
]

FILES = [
    "ai-pipeline.html",
    "going-deeper.html",
    "contact.html",
    "mewmate.html",
    "pacoo.html",
    "inovance.html",
    # game-experience.html 和 about.html 此前已处理（或不需要处理）
]

print(f"扫描 {len(FILES)} 个文件...\n")
for fname in FILES:
    fp = ROOT / fname
    if not fp.exists():
        print(f"  ✗ {fname}  (不存在)")
        continue
    txt = fp.read_text(encoding="utf-8")
    new = txt
    for pat in PATTERNS:
        new = pat.sub('', new)
    if new == txt:
        print(f"  · {fname}  (无变化)")
    else:
        fp.write_text(new, encoding="utf-8")
        removed = txt.count("体验馆") + txt.count("工坊") - new.count("体验馆") - new.count("工坊")
        print(f"  ✓ {fname}  (移除 {removed} 行)")

print("\n完成。建议按 Ctrl+F5 强制刷新所有详情页查看顶部导航。")
