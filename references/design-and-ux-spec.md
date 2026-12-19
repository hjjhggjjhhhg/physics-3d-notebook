# 视觉设计、资产管线、防穿模与尾帧物理规范（Vol. 02）

本文档沉淀了「高中物理 3D 互动方格笔记本」27 个模型全量实战验证后的统一视觉语言、共享交互层、离线安全贴图/小精灵资产管线、**3D 防穿模红线**与**尾帧物理定律验收规范**，新增章节必须严格遵守。

---

## 一、统一视觉系统与布局纪律

### 1. 字体与纸张色彩
- **手写字体**：引入霞鹜文楷 `https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css`，回退 `"LXGW WenKai","Kaiti SC","STKaiti","KaiTi","楷体",serif`。
- **等宽数字**：所有动态读数 `<b>` / `<output>` / 数据表使用 `ui-monospace, Menlo, monospace`。
- **方格纸与装订脊**：暖米白 `#fffdf6` + `24px` 淡蓝格 `#d9e6f2` + 左侧红竖边线；正中 `.binding` + `.ring` 金属线圈。
- **手账批注语义色**：墨蓝 `#1f3a6e`、荧光黄 `rgba(255,224,0,.65)`、红笔 `#d6336c`（`.circ` 须 `display:inline-block; white-space:nowrap`）；矢量区分色：橙 `#ff7a1a`、蓝 `#1e88e5`、绿 `#16a34a`、红 `#e11d48`、紫 `#9333ea`。

### 2. 左半边 3D 舞台规范（全站统一！）
- **明亮晴空 / 实验室风格**：使用晴空渐变球或 `shared/lab-backdrop.js`（极简室内实验场景必用），拒绝空旷纯灰/纯黑死板背景（深空天体场景 `18 / 19` 除外，须配 `TEX-SPACE-STAR` 星云球）。
- **左上角 HUD**：必须使用磨砂深蓝 `.hud-card`（`rgba(12,26,46,.72)` + `backdrop-filter: blur(8px)`）。
- **统一底部主控栏（铁律！）**：
  - 所有**播放 / 暂停 / 重播 / 重置 / 释放 / 剪断 / 自动缓转**主控按钮**必须统一放在底部 `.panel` 内**（`.btns` 或 `.p-acts` + `.act-btn.primary` 橙色渐变主按钮与 `.act-btn` 半透明重置按钮，由 `shared/notebook-ux.css` 提供统一高保真样式）。
  - **右上角 `.hud.tr` 严禁放播放或重置按钮！** 仅保留 1～3 个视角切换胶囊（`🎥 斜视 / 正视 / 俯视`）和可选的显示开关（矢量箭头、标签、跟随相机）。
  - 顶部 `top:12px; right:124px` 留给共享层自动挂载的「`⠿ 拖动模型换边`」胶囊。

---

## 二、共享交互层（`shared/notebook-ux.{css,js}`）与实验室背板

每个模型在 `</head>` 前以经典 `<script>` 引入：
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
<script src="../shared/lab-backdrop.js"></script> <!-- 极简场景可选 -->
```

共享层自动提供 5 项全站能力（切勿在单页重复手写）：
1. **拖拽换边 + 装订脊 30%–70% 自由调宽**（`localStorage: phys_nb_layout_v1`）。
2. **横向单页翻页 + 顶部页签自动滚动居中**（`index.html` `.tabs` 须有 `position: relative` 并用 `tabsEl.scrollTo` 替代 `scrollIntoView`，避免 `overflow: hidden` 壳页产生纵向错位）。
3. **模型切换 ↔ 笔记自动翻页联动（`initStageToNotebookSync`）**：点击左侧 3D 舞台的预设/模式按钮，自动定位并跳转到右侧对应知识单页，并弹出同步脉冲胶囊。
4. **侧面悬浮便利贴（`initSideFloatingSticky`）**：
   - 将原 `<aside class="live">` 接管为侧面悬浮窗口，**支持任意拖拽定位、8 向边框/四角自由缩放**（宽度 `>= 410px` 自动切 `.wide` 双列布局）、**可拖拽最小化按钮**，并持久化至 `localStorage: phys_nb_sticky_v2`（点击 `⇥` 或双击还原默认停靠）。
   - 初始化时同步执行一次 `layoutSticky()` 再接 `requestAnimationFrame`，杜绝首帧 `(0,0)` 闪烁。
5. **页内折叠卡**：自动将 `.ex p.ans`、`ul.check`、`foldSections` 与 `foldTables` 收为手账折叠卡，保持每页未展开时一屏适高（`≤ 660px`），红笔口诀 `p.redpen` 保持外露。

---

## 三、离线安全 3D 贴图、紧裁载具立绘与 SVG 表情小精灵管线

### 1. 强制离线兼容架构（`file://` 零 CORS 报错）
- **绝对禁止**在 `file://` 下直接 `TextureLoader.load('../assets/textures/*.png')`（Chrome/Safari 会因不透明源污染 WebGL `texImage2D` 报错黑屏）。
- **标准加载方式**：
  ```html
  <script src="../shared/textures-pack.js"></script>
  <script src="../shared/props-pack.js"></script> <!-- 用到专属立绘/表面贴图时引入 -->
  <script src="../shared/asset-kit.js"></script>
  ```
- **API 速查**：
  - `NB_ASSETS.applyTex(THREE, meshOrMat, 'TEX-WOOD-BOARD', { repeat: [2, 1], tint: '#ffd8a8', roughness: 0.55 })`
    - **浅色 Tint 铁律**：Three.js 会将 `material.color × texture` 相乘，原材质若为深灰/深蓝（如 `0x475569`），必须传亮浅色 `tint` 或 `#ffffff`，否则水彩贴图会发黑发脏！
    - 发光天体（`TEX-STAR-SUN-GOLD/BLUE`）与示波器屏（`PROP-SCOPE-SCREEN`）须同步设 `material.emissiveMap = tex` 与适度 `emissiveIntensity`（0.25–0.72），防止背光面死黑。
  - `NB_ASSETS.makePropCard(THREE, 'PROP-CAR-CHASE', { width: 3.7, anchorY: 'bottom', flipX: true, shadow: true, offset: [-1.85, 0.015, 0] })`
    - 适用于沿固定平面/轨道运行的车辆、火车、飞机、晾衣架；`props-pack.js` 已按 Alpha 通道精准紧裁去白边并写入 `NB_PROP_META[name].aspect`，使 `anchorY: 'bottom'` 时轮胎/底座严格齐平 `y=0`，`anchorY: 'top'` 时衣钩严格齐平挂点 `y=0`。
    - 生成图朝向与运动方向相反时（如原图车头朝左但车向右跑），直接传 `flipX: true`！
  - `NB_ASSETS.makePropSprite(THREE, 'PROP-CIRCUIT-BULB', { height: 1.38, anchorY: 'bottom' })`
    - 适用于俯视小船、旋转圆周载具、水滴、电池、灯泡等需全角度清晰可见的主体，避免高俯视角下纸片变薄。
  - `NB_SPRITES.attachFace(THREE, parent, kind, mood, { size, offset, billboard })`
    - 贴到方块的正面时用 `billboard: false` + `offset: [0, 0, halfD + 0.015]`；长木板缩放 `scale.x = L / L0` 时记得给 `face.mesh.scale.x = L0 / L` 反缩放防表情拉扁！
    - 贴到球体时用 `billboard: true` + `offset: [0, 0, R + 0.02]`，引擎 `onBeforeRender` 会沿当前相机方向实时把精灵贴在球面表层，360° 旋转零穿球、零偏移！
  - `NB_SPRITES.makeBadge(CSS2DObject, kind, label, { color, mood })`：力矢量与共速/滑离事件可爱手账贴纸牌。

---

## 四、3D 零穿模（防穿模）强制自检红线

> **血泪教训**：绝不可只截 `t = 0` 静止帧就放行！绝大多数穿模发生在**播放上升/滑行过程**与**滑块极限角度**，尤其是**凡带球体、滑轮、圆环、半球、拱桥、圆盘、极板的模型**！

1. **球体与平面/斜面/拱桥/极板**：
   - 球心到接触面的法向距离必须**严格等于** `R_ball + halfThick`（如拱桥外表面为 `R + tubeR + R_ball`；粒子在两板间活动范围须内缩 `halfPlate + R_ball + 0.01`；滑墙双球必须外移 `+R_ball` 贴齐墙面与地面）。
   - 球体上的绳、轻杆、弹簧端点必须截取在**球面外缘**（`center ± dir * R_ball`），严禁直插球心刺穿表情脸。
2. **圆滑轮与重物/桌面/细绳**：
   - 滑轮下方悬挂物块上升限幅必须满足 `y_top_max <= y_pulley - R_pulley - clearance`（留足 ≥ 0.45 间距，严禁物块右上角撞进滑轮圆盘！）。
   - 桌边滑轮必须装支架外移至桌缘外侧（`x_pulley >= x_tableRight + R_pulley`），且细绳用多段圆弧包绕滑轮外缘，严禁折线直切滑轮盘面。
3. **等时圆 / 竖直圆 / 复合场参考圆环**：
   - 沿圆内滑动的小球，外包圆环内壁半径应设为 `P.R + R_ball` 并保持与小球**同 Z 平面**（`±0.03` 微距），避免透视视差造成有的球够不到圆环、有的球穿环。
   - 仅作轨迹参考的圆环与 `A′/B′` 标记球应后移至 `z = -0.22`，让运动摆球从前方无碰撞掠过。
4. **光滑半球绕绳**：大倾角时必须解析判断绳直线是否低于半球半径，低于则切换为「切线 + 半球外表面圆弧」绕行，严禁细绳直穿半球实体。
5. **倾斜斜面 & 实体曲面坡**：
   - 旋转斜面 `BoxGeometry(L, h, D)` 必须动态计算质心 `y = (L/2)·sinθ + (h/2)·cosθ + 0.04`，确保底角在所有倾角下都紧贴地板不刺穿。
   - 曲线斜坡尽量做实体 `ExtrudeGeometry`（不要只画 1px 细线），滑块按切角倾斜并沿法向偏置 `halfH`，防止角点扎入坡面。
6. **双地板 Z-Fighting & Three.js 链式陷阱**：
   - 模型自带地面时，调用 `addLabBackdrop` 必须传 `addFloor: false`；`GridHelper` 置于轨道底面下方防切穿轨面。
   - **严禁写 `scene.add(obj).position.set(...)`**：`scene.add()` 返回的是 `scene` 本身，会把整个 3D 世界一起平移走导致物体“消失”！
   - **GLSL `#include <...>` 必须独占一行**（前面必须有真实换行 `\n`），否则 WebGL 编译直接报错。

---

## 五、物理定律严谨性与「尾帧后」强制自检红线

1. **禁止“卡通悬空”与“限位空跑”**：
   - 叠加体相对滑动时，按解析公式计算上块刚滑至下块边缘的精确时刻 `tSlip` 作为 `tEnd`，绝不让上块滑出后在空中水平飘移。
   - 板块模型滑块离板后必须做真实重力平抛（`y = y0 - ½g·Δt²`），空中不受地摩、落地后施加双向地摩。
   - 任何带行程上限的模型（阿特伍德机、水平连接体、机车铁轨终点）必须反算精确到位时刻 `tMax`，到位瞬间立即 `playing = false` 并切换按钮为 `▶ 重播`（点击重播自动重置），绝不卡死在限位上继续空跑或开出轨道悬空。
2. **禁止违背临界脱轨 / 失重 / 惯性定律**：
   - 拱桥最高点 $v \ge \sqrt{gR}$（$N = 0$）时，小球必须**真实水平平抛脱桥飞出**，绝不可口头显示 `N=0` 却粘在桥面上继续沿圆弧滑下。
   - 赤道自转超临界 $\omega > \omega_{\max}$ 时，物体必须**沿赤道切线方向做真实惯性+引力离心抛离**，绝不可径向同步悬空公转。
   - 刹车减速至 $v = 0$ 必须立即锁止静止，绝不可受静摩擦反向加速倒车。
3. **严格守恒律与高阶数值积分**：
   - 光滑曲线斜坡动力学方程必须包含曲率项 $a_x = -\dfrac{g y' + v_x^2 y' y''}{1 + (y')^2}$，否则无摩擦斜面机械能不守恒。
   - 往复振动系统（点电荷振子、复合场等效单摆）须采用 RK2 中点法或解析能量投影 $|\omega| = \sqrt{v^2}/R$，杜绝欧拉积分长期增能导致误脱轨或振幅发散。
   - 耗散体系严格满足 $E_p + E_k + E_s + Q \equiv E_0$，并在弹簧区考虑静摩擦锁止（$kx \le \mu mg$ 时停稳不再微幅永动）。
4. **尾帧与落地/撞板后的干净状态**：
   - 物体落地、撞板、撞墙或被电荷捕获停稳后：速度清零、速度矢量箭头显式隐藏（杜绝原点幽灵标签）、状态文案同步切换为「已静止/受接触力平衡」（不再宣称正在加速）、按钮翻为 `▶ 重播`。
   - 开关断开（断路）时电流粒子立即隐藏归零、输出功率归零、并联电容放电归零。
