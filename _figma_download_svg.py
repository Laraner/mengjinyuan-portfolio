"""下载 Figma 里所有需要的 SVG 节点（按节点 ID → 文件名映射）"""
import os, sys, json, urllib.request
from urllib.parse import quote
from pathlib import Path

token = os.environ.get("FIGMA_TOKEN", "").strip()
if not token:
    print("ERROR: 设置 FIGMA_TOKEN 环境变量")
    sys.exit(1)

file_key = "WzSUp2ABz0kfOahJw6nRBA"
NODES = {
    "140:13522": "selection-frame.svg",         # 选中框（原版）
    "132:13301": "title-select-cartridge.svg",  # "请选择卡带" 标题文字
}
out_dir = Path(r"E:\工作\VS Code\作品集\website\assets\figma")
out_dir.mkdir(parents=True, exist_ok=True)

ids = quote(",".join(NODES.keys()), safe=",")
api = f"https://api.figma.com/v1/images/{file_key}?ids={ids}&format=svg"
print(f"请求 {len(NODES)} 个节点...")
req = urllib.request.Request(api, headers={"X-Figma-Token": token})
with urllib.request.urlopen(req, timeout=30) as r:
    data = json.loads(r.read())

if data.get("err"):
    print(f"Figma 错误：{data['err']}"); sys.exit(2)

for nid, fname in NODES.items():
    img_url = data.get("images", {}).get(nid)
    if not img_url:
        print(f"  ✗ {nid}  →  无 URL");  continue
    with urllib.request.urlopen(img_url, timeout=30) as r:
        content = r.read()
    out = out_dir / fname
    out.write_bytes(content)
    print(f"  ✓ {nid:>11s}  →  {fname:<30s} ({len(content)} bytes)")

