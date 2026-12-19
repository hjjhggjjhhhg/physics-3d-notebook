#!/usr/bin/env python3
"""
校验 physics-notebook (Vol. 02 · 27 合 1 及后续新增模型) 的完整性、JS 语法、
离线贴图/立绘规范、统一底部主控按钮、防穿模与着色器红线以及 index.html 注册一致性。
用法：
  python3 verify_model.py ./physics-notebook-unified
  python3 verify_model.py ./physics-notebook-unified --shot 11
"""
import argparse
import glob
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


def verify_model_html(path: str) -> list[str]:
    errs = []
    name = os.path.basename(path)
    text = open(path, encoding='utf-8').read()

    # 1. 必需 DOM 骨架
    for req in ('id="app"', 'id="stage"', 'id="binding"', 'id="notebook"', 'class="paper"', 'class="live"'):
        if req not in text:
            errs.append(f'[{name}] 缺少必需结构 {req}')

    # 2. 共享交互层引入 & 严禁对本地 ../shared/*.js 加 type="module"
    if '../shared/notebook-ux.css' not in text:
        errs.append(f'[{name}] 未引入 ../shared/notebook-ux.css')
    if '../shared/notebook-ux.js' not in text:
        errs.append(f'[{name}] 未引入 ../shared/notebook-ux.js')
    for m in re.finditer(r'<script[^>]*type=["\']module["\'][^>]*src=["\'](\.\./shared/[^"\']+)["\']', text):
        errs.append(f'[{name}] 禁止对本地脚本 {m.group(1)} 使用 type="module"（file:// 下会触发 CORS）')

    # 3. 离线贴图/专属立绘打包依赖一致性
    if ('NB_ASSETS' in text or 'NB_SPRITES' in text) and '../shared/asset-kit.js' not in text:
        errs.append(f'[{name}] 调用了 NB_ASSETS/NB_SPRITES 但未引入 ../shared/asset-kit.js')
    if 'applyTex(' in text and '../shared/textures-pack.js' not in text:
        errs.append(f'[{name}] 调用了 applyTex 但未引入 ../shared/textures-pack.js（file:// 下将触发 WebGL 跨域污染）')
    if any(k in text for k in ('makePropCard', 'makePropSprite', 'applyPropTex')) and '../shared/props-pack.js' not in text:
        errs.append(f'[{name}] 调用了道具立绘 API 但未引入 ../shared/props-pack.js')

    # 4. 避免 .plabel.red 与笔记本 .red 冲突
    if '.plabel.red' in text:
        errs.append(f'[{name}] 检测到 .plabel.red，请改用 .plabel.p-red 避免与笔记 .red 文字色冲突')

    # 5. 统一按钮位置红线：右上角 .tr 严禁放播放/暂停/重置/释放/剪断/缓转按钮
    tr_m = re.search(r'<div class="[^"]*\btr\b[^"]*"[^>]*>([\s\S]*?)</div>', text)
    if tr_m:
        for b in re.findall(r'<button[^>]*>[\s\S]*?</button>', tr_m.group(1)):
            lbl = re.sub(r'<[^>]+>', '', b).strip()
            if any(k in lbl for k in ('播放', '暂停', '重置', '释放', '恢复', '剪断', '缓转', '重播', '发射')):
                errs.append(f'[{name}] 右上角 .tr 发现主控按钮「{lbl}」，请统一迁移至底部控制栏！')

    # 6. 严禁 scene.add(...).position 误链（会平移整个 3D 场景！）
    if re.search(r'scene\.add\([^)]+\)\.position\b', text):
        errs.append(f'[{name}] 检测到 scene.add(...).position 链式调用，会误平移整个 THREE.Scene！')

    # 7. GLSL #include 必须独占一行（不可与前面的 ; 或后面的 } 写在同一行）
    if re.search(r';[ \t]*#include[ \t]*<', text) or re.search(r'#include[ \t]*<[^>]+>[ \t]*\}', text):
        errs.append(f'[{name}] 检测到 GLSL 片元着色器单行内联 #include，必须另起一行避免编译报错！')

    # 8. 检查 module JS 语法
    for idx, m in enumerate(re.finditer(r'<script type="module">([\s\S]*?)</script>', text)):
        errs.extend(check_js_syntax(m.group(1), f'{name}#module{idx}'))

    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('root', help='physics-notebook 根目录路径')
    ap.add_argument('--shot', help='可选：使用无头 Chrome 为指定编号(如 11 或 home)渲染 1600x900 截图到 /tmp/nb_verify.png')
    args = ap.parse_args()

    root = os.path.abspath(args.root)
    index_path = os.path.join(root, 'index.html')
    shared_dir = os.path.join(root, 'shared')
    ux_js = os.path.join(shared_dir, 'notebook-ux.js')
    ux_css = os.path.join(shared_dir, 'notebook-ux.css')
    errs = []

    for p in (index_path, ux_js, ux_css):
        if not os.path.isfile(p):
            errs.append(f'缺少核心文件: {p}')

    if errs:
        print('\n'.join(errs))
        sys.exit(1)

    # 校验 shared/ 下所有 JS 语法
    for js_path in sorted(glob.glob(os.path.join(shared_dir, '*.js'))):
        errs.extend(check_js_syntax(open(js_path, encoding='utf-8').read(), f'shared/{os.path.basename(js_path)}'))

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
            errs.extend(verify_model_html(full))

    models_dir = os.path.join(root, 'models')
    for fn in sorted(os.listdir(models_dir)):
        if fn.endswith('.html') and fn not in reg_files:
            errs.append(f'models/{fn} 尚未注册到 index.html 的 MODELS 数组中')

    if errs:
        print('❌ 校验发现以下问题：')
        for e in errs:
            print('  -', e)
        sys.exit(1)

    print(f'✅ 校验全部通过！共注册 {len(registered)} 个物理模型，共享引擎、按钮布局、防穿模/着色器红线与 JS 语法全部无误。')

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
