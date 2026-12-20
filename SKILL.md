---
name: physics-3d-notebook
description: >-
  Build and extend the unified interactive high-school physics 3D notebook
  ("一半 Three.js 3D 交互模型 + 中间可拖拽金属装订脊 + 一半横向翻页方格手写笔记")
  covering 53 completed models (人教版 2019 必修一 01–11、必修二 12–21、必修三 22–27、
  选择性必修一 28–36、选择性必修二 37–46、选择性必修三 47–53),
  with unified watercolor 3D textures, tight-cropped vehicle/prop sprites,
  15 expressive SVG physics sprite sets, bright 3D physics lab backdrops,
  stage-to-notebook page sync, draggable 8-way resizable floating sticky notes,
  unified bottom playback controls, and strict 3D zero-clipping & physics-law QA.
  Use whenever the user asks to create a new physics explainer HTML in this
  3D-plus-grid-notebook style, add a new model (No. 54+) to the collection,
  audit/fix 3D clipping or physics laws, or enhance the shared notebook UX/assets.
---

# Physics 3D Interactive Grid Notebook (Vol. 03 · 53 合 1 全 6 册完结版)

本 Skill 封装了已完成并经全量语法、DOM 交叉引用、防穿模与物理规律复检的「**高中物理 3D 互动方格笔记本**」完整工程（**人教版 2019 必修第一至三册 01–27 + 选择性必修第一至三册 28–53，全 6 册共 53 个模型 100% 齐备**，附统一手账风 16 张无缝 3D 贴图 + 14 组紧裁载具/道具立绘 + 15 组有表情 SVG 物理小精灵），用于指导 Agent **在现有 53 合 1 全量工程基础上继续拓展自定义专题（No. 54+）或维护升级**。

## 工程初始化与内置成果种子

- **Skill 内置完整 53 合 1 成果种子**：[resources/physics-notebook/](./resources/physics-notebook/)
  - 统一入口：`index.html`（含 6 册 53 章分册筛选与搜索封面、53 幅手绘 `rough.js` 预览图、顶部滚动标签居中定位、进度表 `todo.md` 与素材总表 `assets-plan.md`）。
  - 共享核心引擎 `shared/`（6 个零依赖文件，全部严格兼容 `file://` 直接双击与 `http(s)://`）：
    - `notebook-ux.css` + `notebook-ux.js`：拖拽换边、装订脊 30%–70% 调宽、横向翻页、**模型切换自动联动笔记翻页**、**侧面悬浮可拖拽且 8 向自由缩放便利贴 + 可拖拽最小化悬浮球**、**统一底部 `.p-acts` 播放/重置主控样式**。
    - `lab-backdrop.js`：为极简实验室场景提供带木框标定背板、窗景搁架与铺砖地板的明亮 3D 实验室背面小背景。
    - `textures-pack.js`（16 张无缝贴图离线 DataURI）、`props-pack.js`（14 组精准去白边紧裁立绘/表面贴图 + 精确宽高比元数据 `NB_PROP_META`）、`asset-kit.js`（统一贴图/立绘加载器 + 15 组有表情 SVG 小精灵引擎 + 球体 360° 表层推离防穿模钩子）。
  - 全部 53 章成品：`models/01-追及相遇与刹车陷阱.html` ～ `models/53-核衰变与磁场偏转双圆.html`。
  - 原始资产库：`assets/textures/`（16 PNG）、`assets/props/`（14 PNG）、`assets/sprites/`（32 SVG）。
- **启动前先定位目标工程目录（优先用户指定目录，否则为工作区 `./physics-notebook-unified/` 或 `./physics-notebook/`）**：
  1. 若目标目录已存在 `index.html` 与 `models/`，直接在其上**增量添加**新章节（从下一个两位编号如 `54` 开始，切勿覆盖已有模型）。
  2. 若目标目录尚未初始化，先将本 Skill 内置的 [resources/physics-notebook/](./resources/physics-notebook/) 完整复制到目标目录作为起点，再继续开发。

完整 53 模型成果与资产清单见 [existing-models-catalog.md](./references/existing-models-catalog.md)；视觉、贴图小精灵、防穿模与尾帧物理规律红线见 [design-and-ux-spec.md](./references/design-and-ux-spec.md)。

---

## 核心产品与工程规范（所有新模型必须满足）

1. **一半 3D 舞台 × 装订脊 × 一半方格手写笔记**
   - 左半边 `#stage`：明亮晴空/实验室风格 Three.js 实时 3D 仿真（`OrbitControls`、`CSS2DRenderer` 矢量标签、深蓝磨砂 `.hud-card`、底部毛玻璃 `.panel` 预设/滑块/主控按钮）。极简模型引入 `../shared/lab-backdrop.js` 补充实验室背面小背景，避免背景空洞单调。
   - 正中间 `#binding`：可拖拽 30%–70% 自由调宽的金属螺旋装订脊（双击还原 50%）。
   - 右半边 `#notebook`：暖米白方格纸（`#fffdf6` + `24px` 蓝格 + 红边线）、霞鹜文楷手写体、荧光黄标题、红笔批注与 `rough.js` 手绘教学图。
2. **统一按钮布局与双向联动（全站 27 模型统一标准）**
   - **底部控制栏（`.panel` / `.bot`）**：**所有**播放/暂停/重播/重置/释放/剪断/自动缓转等主控按钮**必须统一放在底部**（橙色渐变主按钮 + 半透明重置按钮）；**严禁**将播放或重置按钮放在右上角 `.hud.tr`。
   - **右上角（`.hud.tr`）**：仅放置视角切换（`🎥 斜视 / 正视 / 俯视`）与辅助显示开关（如矢量箭头、标签、跟随相机）。
   - **模型功能 ↔ 笔记自动翻页联动**：`notebook-ux.js` 自动监听左侧预设/模式按钮点击，实时跳转到右侧对应的笔记本单页并高亮页签脉冲。
   - **侧面悬浮便利贴**：原 `<aside class="live">` 由共享层自动接管为侧面悬浮便利贴，支持任意位置拖拽、**8 向边框/四角自由调尺寸**（宽 ≥ 410px 自动双列排布）、自由拖拽最小化按钮与 `localStorage` 持久化（`phys_nb_sticky_v2`），并同步渲染防首帧 `(0,0)` 闪烁。
3. **统一手账风贴图、载具立绘与有表情 SVG 小精灵（兼容 `file://`）**
   - 严禁在 `file://` 下直接用 `TextureLoader` 裸读 `../assets/*.png`（会触发 WebGL `texImage2D` 跨域污染）；必须通过经典 `<script>` 引入 `../shared/textures-pack.js`、`../shared/props-pack.js`（用到道具时）、`../shared/asset-kit.js`，并调用 `NB_ASSETS.applyTex()`、`NB_ASSETS.makePropCard()`、`NB_ASSETS.makePropSprite()` 与 `NB_SPRITES.attachFace()` / `makeBadge()`。
   - 贴图务必配明亮浅色 `tint`（默认 `#ffffff`），避免暗色原材质把水彩贴图乘暗发脏。
   - 球体表情用 `attachFace(..., { billboard: true, offset: [0, 0, R + 0.02] })`，引擎已内置 360° 面向相机表层推离，任意角度旋转不穿球。
4. **3D 零穿模（动态+静态）与尾帧物理定律零违背**
   - **禁止只看 `t=0` 静止帧！** 必须在**播放全过程、尾帧结束态及所有滑块极限值**下检验：
     - 球体/滑块与圆盘/滑轮/圆环/半球/斜面/拱桥/极板之间必须按**真实半径与半厚**留出数学接触偏置（切勿用圆心直接重合接触面，切勿把绳/弹簧画进球心或穿透半球）；
     - 严禁滑块在相对滑动离板后悬空漂浮、严禁拱桥 $v \ge \sqrt{gR}$ 时仍粘在桥面下滑、严禁赤道超临界自转物块径向同步悬空、严禁光滑曲面遗漏曲率项破坏机械能守恒、严禁到达轨道/极板/限位终点后继续空跑或速度箭头不清零。

---

## 新增第 54+ 个拓展物理模型的标准 5 步流程

### 第 1 步：确定编号与分页规划
1. 查看目标目录 `models/` 下现有编号（Vol. 03 已覆盖 `01`–`53`），取下一个两位编号（如 `54`），命名格式：`models/54-模型名称.html`。
2. 规划 4～5 页 `window.NB_PAGES`（图文同页、对比同页、未展开折卡时一屏适高），并核对是否需要复用现有 16 贴图 / 14 载具 / 15 组 SVG 精灵，或补充新资产并重新打包 `textures-pack.js` / `props-pack.js`。

### 第 2 步：基于标准模板编写模型 HTML
1. 复制 [model-template.html](./resources/model-template.html) 或参考同类成品模型（如 `11-板块模型`、`17-竖直面圆周`、`25-带电粒子在电场中的运动`、`27-闭合电路动态分析与输出功率`）。
2. 在 `</head>` 前以**经典 `<script>`**（**严禁**对本地相对脚本加 `type="module"`）引入共享层与素材引擎：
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
   <!-- 极简场景可加：<script src="../shared/lab-backdrop.js"></script> -->
   <script src="../shared/textures-pack.js"></script>
   <!-- 用到专属立绘/表面贴图时加：<script src="../shared/props-pack.js"></script> -->
   <script src="../shared/asset-kit.js"></script>
   ```
3. 编写精确解析解/高阶数值解（RK2/能量投影）+ 3D 场景（底部 `.panel` 放预设、滑块与 `.p-acts` 播放/重置按钮，右上角 `.hud.tr` 仅放视角与辅助显示开关）+ `rough.js` 手绘图 + `<aside class="live">` 实时便利贴。

### 第 3 步：注册到统一入口 `index.html` 与 `todo.md`
1. 在 `index.html` 的 `MODELS` 数组末尾追加新条目（对应分册与编号）并在 `PREVIEW_DRAWERS` 中追加 `rough.js` 手绘封面简图。
2. 同步更新 `todo.md` 进度清单。

### 第 4 步：自动化校验 + 动态 WebGL 穿模与尾帧物理 QA（必做！）
1. 运行升级版校验脚本 [verify_model.py](./scripts/verify_model.py)，自动检查 53+ 模型 JS 语法、DOM 骨架、本地脚本非 module 规范、**右上角零播放/重置按钮**、GLSL `#include` 换行规范、`scene.add(...).position` 误链 Bug 以及 `index.html` 注册一致性：
   ```bash
   python3 <skill-dir>/scripts/verify_model.py ./resources/physics-notebook --shot 54
   ```
2. 用无头 Chrome WebGL 实际渲染**初帧 + 播放中段 + 尾帧/撞板/脱轨后**与 `file://` 双击加载，肉眼检查截图确认：零 JS/Shader/CORS 报错、零球体/圆盘/滑轮/地板穿模、能量与运动学读数严格自洽、尾帧停稳并切回 `▶ 重播`。

### 第 5 步：同步固化至本 Skill 种子（可选）
- 若希望把新增章节也沉淀进本 Skill，更新 `./resources/physics-notebook/` 并补充 [existing-models-catalog.md](./references/existing-models-catalog.md)。
