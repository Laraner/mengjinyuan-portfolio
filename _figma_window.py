"""下载视窗 frame 相关组件"""
import os, sys, json, urllib.request
from urllib.parse import quote
from pathlib import Path

T = os.environ.get("FIGMA_TOKEN", "").strip()
if not T: print("ERR: FIGMA_TOKEN"); sys.exit(1)
F = "WzSUp2ABz0kfOahJw6nRBA"
DST = Path(r"E:\工作\VS Code\作品集\website\assets\figma")

def fetch(ids, fmt, scale=2):
    p = f"ids={quote(','.join(ids), safe=',')}&format={fmt}"
    if fmt == "png": p += f"&scale={scale}"
    r = urllib.request.urlopen(urllib.request.Request(
        f"https://api.figma.com/v1/images/{F}?{p}", headers={"X-Figma-Token": T}), timeout=30)
    d = json.loads(r.read())
    if d.get("err"): raise RuntimeError(d["err"])
    return d.get("images", {})

def save(url, path):
    if not url: return None
    with urllib.request.urlopen(url, timeout=30) as r:
        b = r.read()
    path.write_bytes(b)
    return len(b)

# 视窗 component PNG（包含底图 + lime 边框 + 分割线 + 滚动条）
PNG = {
    "168:13524": "screen-window-master.png",  # 视窗 component
    "163:13470": "screen-window-frame.png",   # 整个外层 frame（含 prev/next 按钮）
}
SVG = {
    "168:13522": "scroll-thumb.svg",          # 滑块组件
}

print("[PNG]")
for nid, url in fetch(PNG.keys(), "png").items():
    sz = save(url, DST / PNG[nid])
    print(f"  ✓ {nid:>11s} → {PNG[nid]:<28s} ({sz/1024:.1f} KB)")

print("\n[SVG]")
for nid, url in fetch(SVG.keys(), "svg").items():
    sz = save(url, DST / SVG[nid])
    print(f"  ✓ {nid:>11s} → {SVG[nid]:<28s} ({sz} bytes)")

print(f"\n保存至 {DST}")
