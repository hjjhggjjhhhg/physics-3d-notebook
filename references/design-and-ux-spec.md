# 视觉设计、交互架构与避坑规范

本文档汇总了「高中物理 3D 互动方格笔记本」的统一视觉语言、3D 建模准则、分页折叠交互规范及历史踩坑清单，新增模型必须严格遵守。

---

## 一、统一视觉系统（与现有 01~05 保持完全一致）

### 1. 字体与纸张色彩
- **手写字体**：引入霞鹜文楷 `https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css`，回退 `"LXGW WenKai","Kaiti SC","STKaiti","KaiTi","楷体",serif`。
- **等宽数字**：所有动态读数 `<b>` / `<output>` / 表格数据列使用 `ui-monospace, Menlo, monospace`。
- **方格纸样式**：
  - 纸底色：`#fffdf6`（暖米白）
  - 方格线：`24px × 24px` 淡蓝线 `#d9e6f2`
  - 左侧竖红边线：`2px solid rgba(214,51,108,.45)`
  - 中间金属螺旋线圈：`.binding` + `.ring`（3D 金属渐变，由 `buildRings()` 随高度动态铺满）
- **手账批注语义色**：
  - 墨蓝正文：`#1f3a6e`
  - 荧光黄标题/高亮：`rgba(255,224,0,.65)`
  - 红笔重点/圆圈批注：`#d6336c`（`.circ` 必须 `display:inline-block; white-space:nowrap` 防止折行裂圈！）
  - 物理矢量区分色：橙 `#ff7a1a`、蓝 `#1e88e5`、绿 `#16a34a`、红 `#e11d48`、紫 `#9333ea`

### 2. 左半边 3D 舞台规范
- **明亮晴空风格**：采用渐层蓝天球 + `HemisphereLight` + 带软阴影 `DirectionalLight`（拒绝黑漆漆背景），与右侧暖白纸面协调。
- **左上角 HUD 必须使用 `.hud-card` 磨砂深蓝底衬**（`rgba(12,26,46,.72)` + `backdrop-filter: blur(8px)`），保证在浅蓝天空背景上文字锐利清晰。
- **底部控制台 `.panel`**：暗蓝毛玻璃圆角卡片，包含：预设胶囊行 → 参数滑块网格（2 列或 3 列）→ 播放/重置/倍率/辅助开关行。
- **右上角 `.hud.tr`**：2~3 个视角切换胶囊 + 辅助开关；顶部「`⠿ 拖动模型换边`」胶囊由 `shared/notebook-ux.js` 自动挂载于 `top:12px; right:124px`，**切勿在该区域放置会遮挡的自定义元素**。
- **长镜头类模型（如飞机投弹、长距运动）**：
  - 默认把 `OrbitControls` 设为左键平移（`LEFT: THREE.MOUSE.PAN`）、右键 3D 旋转，配右上角 `✋ 左键平移 / 🔄 左键旋转` 切换按钮与底部「↔ 长镜头平移」全景滑条 + `✈️ 回飞机` 按钮；
  - 地面与标尺按纹理周期（如 `50 m`）跟随 `controls.target.x` 步进延展，永不飞出地图边缘。

---

## 二、共享交互层（`shared/notebook-ux.css` + `shared/notebook-ux.js`）约定

所有放入 `models/` 的模型 HTML **必须**在 `</head>` 前引入：
```html
<script>
window.NB_PAGES = [
  { title: '页标题1', sections: ['s1', 's2'], foldSections: ['s2'] },
  { title: '页标题2', sections: ['s3'] },
  { title: '页标题3', sections: ['s4'], foldTables: true },
  { title: '例题与易错', sections: ['s5', 's6'] }
];
</script>
<link rel="stylesheet" href="../shared/notebook-ux.css">
<script defer src="../shared/notebook-ux.js"></script>
```

共享引擎自动为你提供三大能力，**切勿重复手写**：
1. **拖拽换位 + 装订脊调宽**：
   - 自动在 `#app` 中央挂载 `⇄` 按钮、在 `#stage` 和 `#notebook .head` 挂载 `⠿ 换边` 拖拽把手；
   - 按住装订脊左右拖可 30%~70% 调节宽度，双击还原 50%；
   - 左右互换与比例通过 `localStorage`（`phys_nb_layout_v1`）跨章节持久共享。
2. **横向翻页（无上下长滚）**：
   - 根据 `window.NB_PAGES` 把各 `<section id="sX">` 组织成独立单页，顶部生成页签胶囊、底部生成固定翻页栏（`‹ 上一页` + 圆点页码 + `下一页 ›`），支持 `PageUp`/`PageDown`。
3. **常驻折叠便利贴 + 页内小块折叠**：
   - 自动将你的 `<aside class="live">`（原黄色+绿色双便利贴）**原节点移动**到每页顶部常驻的「📌 实时数据摘要条 + 展开便利贴 ▾」抽屉中，**所有 DOM ID 保持不变，你的实时刷新脚本继续生效**；
   - 自动将 `.ex` 中的 `p.ans` 解答段落包成「`💡 查看解答过程`」折叠卡（题干 `.q` 和演示按钮 `.demo` 保留在外）；
   - 自动将 `ul.check` 易错清单包成红框「`⚠️ 易错避坑清单`」折叠卡（红笔口诀 `p.redpen` 保留在外）；
   - 在 `NB_PAGES` 中指定 `foldSections: ['s2']` 可把同页的次要推导小节收成折卡（同时保留其中的 `.tip` 实时代入条和 `.demo` 按钮在外）；指定 `foldTables: true` 可把静态 `table.cmp:not(.seg)` 收成折叠表。

### 防来回翻页的黄金编排原则
- **图文同页**：每条核心结论、对应 rough.js 手绘图、核心公式与「▶ 演示」按钮必须安排在同一页；
- **对比同页**：成对出现的概念（如最短时间 vs 快船、上下移 vs 拉远杆、偏转平抛 vs 同轨不变律）尽量放在同一页或紧邻页，避免翻来翻去；
- **一屏适高**：每页默认未展开折卡时总高度控制在 `≤ 660px`（`svg.fig` 高度由共享 CSS 自动限高 `192px`），在 1600×900 屏幕上默认不出现纵向滚动条；
- **严禁把实时便利贴放到最后一页**：始终保留标准 `<aside class="live">` 结构让共享层提拔为常驻顶部折叠抽屉。

---

## 三、历史踩坑与必防 Checklist

1. **`file://` 本地协议限制**：
   - 本地共享脚本 `../shared/notebook-ux.js` **严禁**加 `type="module"`，否则 Chrome 在 `file://` 下报 CORS 拒绝加载；
   - 外部 CDN 依赖（Three.js via importmap、rough.js via dynamic `import()`）放在内联 `<script type="module">` 中可正常加载，且 rough.js 需 `.catch(() => {})` 优雅降级为普通 SVG 线。
2. **CSS 类名冲突**：
   - 3D `CSS2DObject` 标签修饰类一律使用 `.p-red`、`.p-gold`、`.p-aux`、`.p-dim`，**禁止使用 `.red`**（会与笔记 `.red { color: var(--red) }` 冲突导致红底红字看不清！）。
3. **相机自适应半屏宽高比 & 重置跟拍基准**：
   - 半屏 `aspect` 约 `0.85~0.95`（比全屏窄很多！），计算初始相机距离必须同时按 `tanV` 和 `tanH = tanV * aspect` 两个方向取最大值，并留出左上角 HUD 和底部 `.panel` 约 25% 竖直余量；
   - `ResizeObserver` 监听 `#stage` 时务必判断 `r.width > 0 && r.height > 0`；
   - 凡有相机水平跟拍（`dx = objX - prevCamX`），`resetSim()` 和 `setView(..., true)` 必须同步重置 `prevCamX = objX` 并临时关闭 `OrbitControls.enableDamping` 清空惯性，防止重播时镜头被踹飞！
4. **物理数值精确性**：
   - 优先使用**精确解析解 / 事件驱动分段求解**（如传送带分段事件、电场打板解析时间、飞机解析投弹时刻），避免低帧率下欧拉积分漂移；
   - 3D 矢量箭头在隐藏（`len === 0` 或未勾选分解）时，必须显式调用 `.set(..., 0)` 把 `visible` 和 `label.visible` 同时设 `false`，防止幽灵标签残留在原点 `(0, 0, 0)`；
   - 例题数据尽量选用 3-4-5 勾股数（37°/53°）、$g = 10\,\text{m/s}^2$、$H = 125\,\text{m} \Rightarrow T = 5\,\text{s}$ 等整洁数字，方便师生口算验算。
