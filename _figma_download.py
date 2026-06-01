"""
通过 Figma REST API 下载主页所需的 8 个组件 PNG。
令牌通过环境变量 FIGMA_TOKEN 传入，不写在代码里。
"""
import os
import sys
import json
import urllib.request
from urllib.parse import quote
from pathlib import Path

FILE_KEY = "WzSUp2ABz0kfOahJw6nRBA"
TOKEN = os.environ.get("FIGMA_TOKEN", "").strip()
if not TOKEN:
    print("ERROR: FIGMA_TOKEN env var not set", file=sys.stderr)
    sys.exit(1)

NODES = {
    "137:13500": "cart-01.png",
    "137:13501": "cart-02.png",
    "137:13502": "cart-03.png",
    "137:13503": "cart-04.png",
    "137:13504": "cart-05.png",
    "137:13505": "cart-06.png",
    "137:13506": "about-icon.png",
    "137:13507": "about-bubble.png",
}

DST_DIR = Path(r"E:\工作\VS Code\作品集\website\assets\figma")
DST_DIR.mkdir(parents=True, exist_ok=True)

ids_param = quote(",".join(NODES.keys()), safe=",")
api_url = f"https://api.figma.com/v1/images/{FILE_KEY}?ids={ids_param}&scale=2&format=png"

print(f"[1/2] 请求 Figma API → {len(NODES)} 个节点 ...")
req = urllib.request.Request(api_url, headers={"X-Figma-Token": TOKEN})
try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())
except urllib.error.HTTPError as e:
    print(f"HTTP 错误 {e.code}: {e.read().decode('utf-8', 'replace')}", file=sys.stderr)
    sys.exit(2)

if data.get("err"):
    print(f"Figma API 错误：{data['err']}", file=sys.stderr)
    sys.exit(3)

images = data.get("images", {})

print(f"[2/2] 开始下载到 {DST_DIR} ...\n")
ok = 0
miss = []
for node_id, fname in NODES.items():
    image_url = images.get(node_id)
    if not image_url:
        print(f"  ✗ {node_id:>11s}  →  (Figma 没有返回图像 URL)")
        miss.append(node_id)
        continue
    dst = DST_DIR / fname
    try:
        with urllib.request.urlopen(image_url, timeout=30) as resp:
            content = resp.read()
        dst.write_bytes(content)
        size_kb = len(content) / 1024
        print(f"  ✓ {node_id:>11s}  →  {fname:<22s} ({size_kb:6.1f} KB)")
        ok += 1
    except Exception as ex:
        print(f"  ✗ {node_id:>11s}  →  {fname}  下载失败：{ex}")
        miss.append(node_id)

print(f"\n完成：{ok}/{len(NODES)} 个文件已保存到 {DST_DIR}")
if miss:
    print(f"失败：{miss}")
    sys.exit(4)
