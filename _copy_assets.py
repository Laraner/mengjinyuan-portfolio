"""
把作品集中需要的图片复制到 website/assets/images/，并重命名为语义化的名字。
"""
import shutil
from pathlib import Path

src_dir = Path(r'E:\工作\VS Code\作品集\图片')
dst_dir = Path(r'E:\工作\VS Code\作品集\website\assets\images')
dst_dir.mkdir(parents=True, exist_ok=True)

mapping = {
    # 主菜单卡带封面 + 详情页 hero
    '4':  'games-overview',         # 01 游戏体验：第一页带游戏截图
    '13': 'ai-pipeline-hero',       # 02 AI：4 阶段管线图
    '15': 'pacoo-cover',            # 03 Pacoo：青蛙绿色封面
    '30': 'mewmate-cover',          # 04 MewMate：白色机器人产品图
    '48': 'inovance-hero',          # 05 INOVANCE：LED 展厅效果
    '55': 'deeper-cover',           # 06 Going Deeper：Switch + 卡比模型

    # AI 工作流详情页
    '11': 'ai-concept',
    '14': 'ai-demo',

    # Pacoo 详情页
    '16': 'pacoo-bg',
    '17': 'pacoo-market',
    '18': 'pacoo-personas',
    '19': 'pacoo-needs',
    '20': 'pacoo-solution',
    '21': 'pacoo-product',
    '22': 'pacoo-app',
    '23': 'pacoo-flow',
    '24': 'pacoo-onboarding',
    '27': 'pacoo-workshop',
    '28': 'pacoo-control',

    # MewMate 详情页
    '32': 'mewmate-market',
    '34': 'mewmate-competitive',
    '36': 'mewmate-research',
    '40': 'mewmate-behavior',
    '44': 'mewmate-app',

    # INOVANCE 详情页
    '50': 'inovance-interaction',

    # Going Deeper 详情页
    '56': 'deeper-nintendo',
    '58': 'deeper-sketches',
}

print(f'Source: {src_dir}')
print(f'Dest:   {dst_dir}\n')
copied = 0
missing = []
for num, name in mapping.items():
    s = src_dir / f'{num}.png'
    d = dst_dir / f'{name}.png'
    if not s.exists():
        missing.append(s.name)
        continue
    shutil.copy(s, d)
    print(f'  {s.name:>8s}  ->  {d.name}')
    copied += 1

print(f'\nDone. {copied} files copied to {dst_dir}.')
if missing:
    print(f'Missing: {missing}')
