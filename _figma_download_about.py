"""下载「关于我」页面所需的所有 Figma 资产
PNG: 图标 + 个人照片
SVG: hero 文字 + 装饰
"""
import os, sys, json, urllib.request
from urllib.parse import quote
from pathlib import Path

TOKEN = os.environ.get("FIGMA_TOKEN", "").strip()
if not TOKEN:
    print("ERROR: 设置 FIGMA_TOKEN")
    sys.exit(1)

FILE_KEY = "WzSUp2ABz0kfOahJw6nRBA"
DST = Path(r"E:\工作\VS Code\作品集\website\assets\figma")
DST.mkdir(parents=True, exist_ok=True)

PNG_NODES = {
    "145:14491": "icon-netease.png",
    "145:14492": "icon-chatgpt.png",
    "145:14493": "icon-gemini.png",
    "145:14496": "icon-claude.png",
    "145:14497": "icon-figma.png",
    "145:14498": "icon-vscode.png",
    "144:13905": "personal-photo.png",  # 带相框装饰的照片
}

SVG_NODES = {
    "144:14315": "about-hero-text.svg",   # Hi，我是 蒙津源
    "144:14319": "about-hero-mark.svg",   # 粉色像素方块装饰
}

def fetch_image_urls(node_ids, fmt, scale=2):
    ids = quote(",".join(node_ids), safe=",")
    params = f"ids={ids}&format={fmt}"
    if fmt == "png":
        params += f"&scale={scale}"
    api = f"https://api.figma.com/v1/images/{FILE_KEY}?{params}"
    req = urllib.request.Request(api, headers={"X-Figma-Token": TOKEN})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read())
    if data.get("err"):
        raise RuntimeError(f"Figma {fmt} 错误: {data['err']}")
    return data.get("images", {})

def download(url, out):
    with urllib.request.urlopen(url, timeout=30) as r:
        content = r.read()
    out.write_bytes(content)
    return len(content)

def batch(node_map, fmt, scale=2):
    print(f"\n[ {fmt.upper()} × {len(node_map)} ]")
    urls = fetch_image_urls(list(node_map.keys()), fmt, scale)
    for nid, fname in node_map.items():
        url = urls.get(nid)
        if not url:
            print(f"  ✗ {nid:>11s}  →  {fname} (无 URL)");  continue
        sz = download(url, DST / fname)
        print(f"  ✓ {nid:>11s}  →  {fname:<28s} ({sz/1024:.1f} KB)")

batch(PNG_NODES, "png", scale=2)
batch(SVG_NODES, "svg")

print(f"\n完成，所有文件 → {DST}")
