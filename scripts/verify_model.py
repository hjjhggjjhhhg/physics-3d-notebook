#!/usr/bin/env python3
"""
校验 physics-notebook 合集及新增模型 HTML 的完整性、语法与接入规范。
用法：
  python3 verify_model.py ./physics-notebook
  python3 verify_model.py ./physics-notebook --shot 06
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.parse


def check_js_syntax(js_code: str, label: str) -> list[str]:
    errs = []
    with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False, encoding='utf-8') as f:
        f.write(js_code)
        tmp = f.name
    try:
        r = subprocess.run(['node', '--check', tmp], capture_output=True, text=True)
        if r.returncode != 0:
            errs.append(f'[JS语法错误] {label}: {r.stderr.strip()}')
    finally:
        os.unlink(tmp)
    return errs


def verify_model_html(path: str, is_builtin_top5: bool) -> list[str]:
    errs = []
    name = os.path.basename(path)
    text = open(path, encoding='utf-8').read()

    # 1. 必需 DOM 骨架
    for req in ('id="app"', 'id="stage"', 'id="binding"', 'id="notebook"', 'class="paper"', 'class="live"'):
        if req not in text:
            errs.append(f'[{name}] 缺少必需结构 {req}')

    # 2. 共享交互层引入（不能用 type="module" 加载本地相对脚本！）
    if '../shared/notebook-ux.css' not in text:
        errs.append(f'[{name}] 未引入 ../shared/notebook-ux.css')
    if '../shared/notebook-ux.js' not in text:
        errs.append(f'[{name}] 未引入 ../shared/notebook-ux.js')
    if re.search(r'<script[^>]*type=["\']module["\'][^>]*src=["\']\.\./shared/notebook-ux\.js', text):
        errs.append(f'[{name}] 禁止对本地 ../shared/notebook-ux.js 使用 type="module"（file:// 下会触发 CORS）')

    # 3. 新模型建议声明 window.NB_PAGES
    if not is_builtin_top5 and 'NB_PAGES' not in text:
        errs.append(f'[{name}] 新模型缺少 window.NB_PAGES 分页配置，请显式声明各页分组以防来回翻页')

    # 4. 避免 .plabel.red 与笔记本 .red 冲突
    if '.plabel.red' in text:
        errs.append(f'[{name}] 检测到 .plabel.red，请改用 .plabel.p-red 避免与笔记 .red 文字色冲突')

    # 5. 检查 module JS 语法
    for idx, m in enumerate(re.finditer(r'<script type="module">([\s\S]*?)</script>', text)):
        errs.extend(check_js_syntax(m.group(1), f'{name}#module{idx}'))

    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('root', help='physics-notebook 根目录路径')
    ap.add_argument('--shot', help='可选：使用无头 Chrome 为指定编号(如 06 或 home)渲染 1600x900 截图到 /tmp/nb_verify.png')
    args = ap.parse_args()

    root = os.path.abspath(args.root)
    index_path = os.path.join(root, 'index.html')
    ux_js = os.path.join(root, 'shared', 'notebook-ux.js')
    ux_css = os.path.join(root, 'shared', 'notebook-ux.css')
    errs = []

    for p in (index_path, ux_js, ux_css):
        if not os.path.isfile(p):
            errs.append(f'缺少核心文件: {p}')

    if errs:
        print('\n'.join(errs))
        sys.exit(1)

    # 校验 shared/notebook-ux.js 语法
    errs.extend(check_js_syntax(open(ux_js, encoding='utf-8').read(), 'shared/notebook-ux.js'))

    # 校验 index.html 语法与 MODELS 注册一致性
    idx_text = open(index_path, encoding='utf-8').read()
    m_mod = re.search(r'<script type="module">([\s\S]*?)</script>', idx_text)
    if m_mod:
        errs.extend(check_js_syntax(m_mod.group(1), 'index.html#module'))

    registered = re.findall(r"id:\s*'(\d+)'[\s\S]*?file:\s*'(\./models/[^']+)'", idx_text)
    if not registered:
        errs.append('index.html 中未解析到 MODELS 注册项')

    reg_files = set()
    for mid, rel in registered:
        full = os.path.normpath(os.path.join(root, rel))
        reg_files.add(os.path.basename(full))
        if not os.path.isfile(full):
            errs.append(f'index.html 注册的 No.{mid} 文件不存在: {rel}')
        else:
            errs.extend(verify_model_html(full, is_builtin_top5=(mid in {'01', '02', '03', '04', '05'})))

    models_dir = os.path.join(root, 'models')
    for fn in sorted(os.listdir(models_dir)):
        if fn.endswith('.html') and fn not in reg_files:
            errs.append(f'models/{fn} 尚未注册到 index.html 的 MODELS 数组中')

    if errs:
        print('❌ 校验发现以下问题：')
        for e in errs:
            print('  -', e)
        sys.exit(1)

    print(f'✅ 校验全部通过！共注册 {len(registered)} 个物理模型，语法与结构均无误。')

    if args.shot:
        candidates = [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            shutil.which('google-chrome'),
            shutil.which('chromium'),
            shutil.which('chromium-browser'),
        ]
        chrome = next((c for c in candidates if c and os.path.isfile(c)), None)
        if not chrome:
            print('⚠️ 未找到 Chrome/Chromium，跳过截图')
            return
        if args.shot == 'home':
            url = 'file://' + urllib.parse.quote(index_path)
        else:
            match = [rel for mid, rel in registered if mid == args.shot]
            if not match:
                print(f'❌ 未找到编号 {args.shot}')
                sys.exit(1)
            full = os.path.normpath(os.path.join(root, match[0]))
            url = 'file://' + urllib.parse.quote(full)
        out = f'/tmp/nb_verify_{args.shot}.png'
        cmd = [
            chrome, '--headless=new', '--disable-gpu-sandbox',
            '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
            '--window-size=1600,900', '--virtual-time-budget=2200',
            f'--screenshot={out}', url
        ]
        subprocess.run(cmd, check=False)
        if os.path.isfile(out):
            print(f'📸 截图已生成: {out}')


if __name__ == '__main__':
    main()
