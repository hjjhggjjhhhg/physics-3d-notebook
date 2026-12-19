---
name: physics-3d-notebook
description: >-
  Build and extend the unified interactive high-school physics 3D notebook
  ("一半 Three.js 3D 交互模型 + 中间可拖拽金属装订脊 + 一半横向翻页方格手写笔记")
  by adding new physics model HTML chapters into the existing collection.
  Use whenever the user asks to create a new physics explainer HTML in this
  3D-plus-grid-notebook style, add a new model to the existing physics notebook
  collection, or enhance the shared notebook UX (drag-to-swap layout,
  resizable split, horizontal pagination, collapsible sections/sticky notes).
---

# Physics 3D Interactive Grid Notebook

本 Skill 封装了一套已验证的「高中物理 3D 互动方格笔记本」完整工程（含 5 个基线模型与统一合集壳页），用于指导 Agent **在现有 HTML 合集基础上增量开发并无缝接入新的物理模型页面**。

## 工程初始化与基线种子

- **Skill 内置完整基线工程**：[resources/physics-notebook/](./resources/physics-notebook/)
  - 包含统一总入口 `index.html`、共享交互层 `shared/notebook-ux.{css,js}` 以及现有的 5 个完整模型（`01-小船过河` 至 `05-飞机投弹`）。
- **启动前先定位目标工程目录（默认为当前工作区的 `./physics-notebook/`，或用户指定的目录）**：
  1. 若目标目录中已存在 `index.html` 和 `models/`，直接在其上**增量添加**新章节（不要覆盖用户已有的模型！）。
  2. 若目标目录尚未初始化，先将本 Skill 内置的 [resources/physics-notebook/](./resources/physics-notebook/) 完整复制到目标目录作为起点，再开始开发新模型。

详细模型清单见 [existing-models-catalog.md](./references/existing-models-catalog.md)；视觉、3D 构图与避坑细则见 [design-and-ux-spec.md](./references/design-and-ux-spec.md)。

---

## 核心产品要求（所有新模型必须满足）

1. **一半 3D 舞台 × 一半方格笔记本**
   - 左半边 `#stage`：明亮晴空/实验室风格的 Three.js 3D 实时物理仿真（带 `OrbitControls`、`CSS2DRenderer` 矢量标签、深蓝磨砂 `.hud-card`、底部毛玻璃 `.panel` 预设与滑块）。
   - 正中间 `#binding`：金属螺旋装订脊。
   - 右半边 `#notebook`：暖白方格纸（`#fffdf6` + `24px` 蓝格 + 红页边线）、霞鹜文楷手写体、荧光黄标题、红笔批注与 `rough.js` 手绘示意插图。
2. **可拖拽互换位置 & 自由调宽（由共享层自动提供）**
   - 每个模型必须保留 `#app` / `#stage` / `#binding` / `#notebook` 骨架并引入 `../shared/notebook-ux.{css,js}`，自动获得：
     - 拖拽「`⠿ 拖动模型换边` / `⠿ 换边` / `⇄`」越过中线即可**左右互换 3D 模型与笔记的位置**（点击亦可一键换边）；
     - 按住中间金属装订脊左右拖动可 **30%～70% 自由调宽**，双击恢复 50%；
     - `ResizeObserver` 监听 `#stage` 保证 3D 画面实时无拉伸重绘。
3. **横向翻页 + 防来回翻页排布 + 小页面折叠按钮**
   - 笔记本采用**底部翻页按钮横向翻页**，不再上下长滚动；
   - 通过 `window.NB_PAGES` 将内容划分为 4～5 个**自包含单页**——每个知识点的文字、rough.js 手绘图、公式与「▶ 演示」按钮必须留在同一页；
   - 原右侧两张实时便利贴 `<aside class="live">` 会被共享层自动提拔为**每页顶部常驻的「📌 实时摘要条 + 展开便利贴 ▾」折叠抽屉**，所有元素 ID 保持实时更新，看任何一页都不用来回翻；
   - 例题解答（`.ex p.ans`）、易错清单（`ul.check`）、静态对比表（`table.cmp:not(.seg)`）及同页次级推导小节自动配备手账风折叠按钮，红笔总结口诀 `p.redpen` 保持外露。
4. **物理严谨性与长镜头体验**
   - 物理求解优先采用**精确解析解或事件驱动分段求解**（避免粗糙积分漂移），例题尽量选整洁可口算数字（如 3-4-5、$g = 10\,\text{m/s}^2$）。
   - 若新模型为长水平跨度镜头（如运动追及、多段轨迹），默认支持**左键拖拽平移 + 底部长镜头全景滑条 + 地面按周期随相机无限延展**（参考 `models/05-飞机投弹.html`）。

---

## 新增一个物理模型的标准 5 步流程

### 第 1 步：确定编号与分页规划
1. 查看目标目录 `models/` 下现有文件，取下一个两位编号（如 `06`），命名格式：`models/06-模型名称.html`。
2. 先规划 4～5 页的 `window.NB_PAGES` 分组（每页 1 个核心主题、默认未展开折卡时高度控制在 1 屏内，确保图与文不拆页）。

### 第 2 步：基于标准模板编写模型 HTML
1. 复制参考骨架 [model-template.html](./resources/model-template.html) 到 `models/06-模型名称.html`（也可直接阅读 `models/02~05` 参考对应高级特性，如动态 $v$–$t$ 面积表、双模式切换、对比留影轨迹、长镜头平移）。
2. 在 `<head>` 末尾声明 `window.NB_PAGES` 并以**普通脚本**引入共享层（**严禁**对本地脚本加 `type="module"`，防止 `file://` CORS 拦截）：
   ```html
   <script>
   window.NB_PAGES = [
     { title: '页1标题', sections: ['s1', 's2'], foldSections: ['s2'] },
     { title: '页2标题', sections: ['s3'] },
     { title: '页3标题', sections: ['s4'], foldTables: true },
     { title: '例题与易错', sections: ['s5'] }
   ];
   </script>
   <link rel="stylesheet" href="../shared/notebook-ux.css">
   <script defer src="../shared/notebook-ux.js"></script>
   ```
3. 实现精确物理求解器、3D 场景与矢量箭头（3D 标签修饰类用 `.p-red`/`.p-gold`/`.p-aux`/`.p-dim`，绝不用 `.red`）、rough.js 手绘教学图、实时代入条 `.tip` 和 `<aside class="live">` 双便利贴。
4. 笔记本每节配「▶ 演示」按钮（`data-preset`），点击自动联动左侧 3D 舞台套用参数并开始播放。

### 第 3 步：注册到统一入口 `index.html`
打开工程根目录 `index.html`，只需追加两处（顶栏计数 `N 合 1`、印章计数和数字快捷键会自动更新）：
1. 在 `MODELS` 数组末尾追加新条目：
   ```js
   {
     id: '06',
     icon: '🧲',
     short: '短标题',
     title: '完整模型标题',
     tag: '所属专题',
     file: './models/06-模型名称.html',
     accent: '#0d9488',
     tape: 'rgba(153,246,228,.82)',
     desc: '一两句话概括 3D 亮点与核心考点。',
     motto: '口诀：……',
     chips: '亮点1 · 亮点2 · 亮点3'
   }
   ```
2. 在 `PREVIEW_DRAWERS` 对象中追加 `'06': (p) => { ... }`，用 `rough.js` 绘制封面卡片的 `300×120` 手绘简图。

### 第 4 步：自动化校验与视觉 QA（必做！）
1. 运行本 Skill 自带的校验脚本 [verify_model.py](./scripts/verify_model.py)，一次性检查语法、必需 DOM、共享层引入、分页配置与 `index.html` 注册一致性，并可选渲染无头 Chrome 截图：
   ```bash
   python3 <skill-dir>/scripts/verify_model.py ./physics-notebook --shot 06
   ```
2. 使用 `read_file` 打开 `/tmp/nb_verify_06.png` 肉眼检查：
   - 3D 主体与全部标签是否完整位于 HUD 与底部面板之间、零重叠、零残留在原点的幽灵标签；
   - 右侧单页是否一屏完整装下、无多余上下滚动条、折卡与翻页栏清晰齐整；
   - 用 Node 跑一遍核心物理预设的数值验算，确保物理公式与显示数值 100% 吻合。

### 第 5 步：可选同步基线与打开预览
- 在浏览器打开 `index.html#06` 验证实际交互。
- 若用户希望把新增模型也固化进本 Skill 的种子副本，执行同步拷贝更新 `./resources/physics-notebook/` 并补充 [existing-models-catalog.md](./references/existing-models-catalog.md)。
