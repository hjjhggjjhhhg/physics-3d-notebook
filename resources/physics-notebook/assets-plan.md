# 高中物理 3D 互动笔记本 · 全 27 模型贴图 & SVG 表情小精灵素材规划总表

> **目标**：用最精简、风格高度统一的素材集合覆盖全部 **27 个已完成模型（`No. 01`–`No. 27`）**。通过「通用素材库复用 + 少量专属道具」，将总生图量压缩至 **15 张通用无缝 PNG 贴图 + 10 组专属道具图 + 15 组通用 SVG 表情小精灵**，并提前标明下一阶段接入后的**穿模（Clipping）重点检测点**。

---

## 一、统一视觉风格与生图规范（交给生图模型的公共 Prompt 锚点）

为了确保所有模型视觉一致、与右侧 `#fffdf6` 暖白方格手账和谐融合，所有生成素材统一遵循以下规范：

- **整体美术风格**：明亮晴空日系手账科普绘本风（Cozy Japanese Stationery & Studio-Ghibli-inspired educational illustration），柔和哑光质感，高明度低油腻，无写实脏旧污渍。
- **统一色板**：
  - 轮廓描边：深蓝墨水线 `#1f3a6e`（SVG 统一圆头描边 `2.5–3.5px`）
  - 主动体 / 橙系：`#ff7a1a`（亮面 `#fed7aa`）
  - 客体 / 木板 / 水 / 负电 / 蓝系：`#1e88e5`（亮面 `#bfdbfe`）
  - 合速度 / 弹簧 / 荧光 / 恒加速 / 绿系：`#16a34a`（亮面 `#bbf7d0`）
  - 重力 / 摩擦 / 正电 / 警示 / 红系：`#e11d48`（亮面 `#fecdd3`）
  - 辅助 / 划痕 / 临界 / 紫系：`#9333ea`（亮面 `#e9d5ff`）
- **通用无缝贴图 Prompt 后缀（用于 `TEX-*`）**：
  > `seamless tileable texture, top-down orthographic view, flat even daylight lighting, no harsh shadows, clean Japanese textbook illustration style, soft matte gouache finish, crisp subtle grain, high resolution 1024x1024`
- **精灵角色 Prompt 后缀（若用生图模型出 `SPR-*` / `PROP-*`）**：
  > `cute minimalist physics mascot sprite, clean dark-navy ink outline (#1f3a6e), expressive kawaii face, bright pastel flat cel-shading, Japanese stationery sticker style, centered with 12% margin, pure transparent background, 512x512`
- **推荐交付目录结构**（生图完成后直接放入）：
  ```text
  physics-notebook-unified/
  └── assets/
      ├── textures/   # 通用无缝贴图：TEX-WOOD-BOARD.png 等（1024×1024，地球 2048×1024）
      ├── sprites/    # 表情小精灵：SPR-BLK-ORANGE-idle.svg 等（推荐透明底 SVG，也可 PNG）
      └── props/      # 专属道具涂装/精灵：PROP-BOAT.png 等（512×512 或 1024×1024）
  ```

---

## 二、共享通用素材库（跨模型高频复用，大幅省图！）

### A. 通用「有表情物理小精灵」库（推荐 SVG，共 15 组）

> 💡 **建议**：`SPR-*` 全部采用 **SVG 矢量**（文件极小、放大不糊、可通过 JS 动态切换表情状态并直接挂在 3D 物体表面或力矢量端点），也可由生图模型先出风格参考图后转 SVG。

| 素材 ID | 角色主题 | 需准备的表情 / 状态变体 | 视觉特征建议 | 复用模型编号 |
|---|---|---|---|---|
| `SPR-BLK-ORANGE` | 橙色滑块小精灵 | `idle` 呆萌 / `push` 鼓腮发力 / `sweat` 减速冒汗 / `panic` 滑离惊恐 | 圆角橙色小方块，深蓝描边，两侧小短手，随速度/滑动换表情 | `06, 08, 10, 11, 16, 19, 21` |
| `SPR-BLK-BLUE` | 蓝色物块 / 砝码小精灵 | `idle` 淡定 / `heavy` 超重被压扁 / `float` 失重飘起 | 圆角晴蓝小方块，额头可配 `m₂` 贴纸，超失重表情反差明显 | `06, 08, 16` |
| `SPR-BOARD-WOOD` | 长木板小精灵 | `calm` 稳稳托住 / `strain` 咬牙抗摩擦 / `happy` 共速笑脸 | 扁长暖木条带侧脸表情，头部在板端，不遮挡板面紫色划痕 | `06, 11` |
| `SPR-BALL-MECH` | 力学圆球小精灵（橙/蓝/绿/紫 4 色） | `happy` 开心滚动 / `rush` 眯眼冲刺 / `dizzy` 脱轨或悬停懵圈 | 光泽圆球配大眼睛小表情，4 色共享轮廓仅换底色 | `02, 05, 07, 09, 15, 16, 17, 21` |
| `SPR-FORCE-PULL` | 拉力 `F` / 牵引力小精灵 | 单态（或微动 2 帧） | 橙红色小力士，前倾拉绳/向前推的动作，融入矢量箭头头部 | `04, 05, 06, 08, 11, 20` |
| `SPR-FORCE-FRIC` | 摩擦力 `f` 小精灵 | `static` 抱地不动 / `slide` 脚底冒烟死命往回拽 | 红紫色淘气小怪，抓地反方向拖扯，直观体现「阻碍相对运动」 | `06, 10, 11, 16, 20, 21` |
| `SPR-FORCE-GRAV` | 重力 `mg` 小精灵 | 单态 | 暖红色圆胖小精灵抱着小秤砣笔直向下坠 | `03, 04, 05, 09, 16, 17, 23, 24` |
| `SPR-FORCE-NORM` | 支持力 `N` / 杆弹力小精灵 | 单态 | 晴蓝色小大力士双手托举，体现垂直接触面/沿杆支撑 | `04, 05, 06, 16, 17` |
| `SPR-FORCE-TENS` | 绳张力 `T` 小精灵 | `tight` 绷紧拔河 / `slack` 松弛吐舌 | 蓝橙配色绷绳小精灵，松弛时（如脱轨/死结松绳）切换吐舌态 | `03, 04, 05, 08, 09, 16, 17, 24` |
| `SPR-FORCE-SPRING` | 弹簧弹力 `F弹` 小精灵 | `compress` 蓄力憋气 / `stretch` 拉长回拽 | 翠绿色弹簧身材小精灵，直观区分绳突变与簧不突变 | `09, 21` |
| `SPR-FORCE-ELEC` | 电场力 `qE` 小精灵 | 单态（带正/反向镜像） | 明黄配蓝紫闪电触角小精灵，双手放电推/拉带电粒子 | `22, 23, 24, 25, 26` |
| `SPR-FORCE-CENT` | 向心力 `Fn` 小精灵 | 单态 | 翠绿色小精灵在圆心侧挥舞套索向内拉拽 | `16, 17, 18, 19` |
| `SPR-CHARGE-POS` | 正电荷 `+q` 宝宝 | `smile` 笑脸 / `zap` 加速冲刺 | 红粉色小太阳圆球，脸颊带 `+` 标志与微弱光晕 | `22, 24, 25, 26, 27` |
| `SPR-CHARGE-NEG` | 负电荷 `-q` 宝宝 | `cool` 酷酷墨镜 / `float` 油滴悬浮 | 天蓝色小圆球，脸颊带 `−` 标志，23 号油滴平衡萌感极强 | `22, 23, 25, 27` |
| `SPR-FX-BADGES` | 物理事件贴纸组（5 枚） | `共速击掌✨` / `摩擦冒烟💨` / `剪刀✂️` / `撞击火花💥` / `点火喷焰🔥` | 手账贴纸风格，在共速、剪断、打板、变轨点火瞬间弹出 | `01, 09, 10, 11, 18, 25, 26` |

---

### B. 通用 3D 无缝表面贴图库（交给生图模型出 PNG，共 15 张）

| 素材 ID | 贴图名称 | 尺寸 & 格式 | 画面描述要点（用于生图 Prompt） | 复用模型编号 |
|---|---|---|---|---|
| `TEX-WOOD-BOARD` | 暖色桦木板无缝纹理 | `1024×1024` PNG | 浅暖桦木/松木直木纹，干净柔和日系绘本风，无深色木节 | `03, 05, 06, 08, 11, 13, 23, 25, 26` |
| `TEX-METAL-BRUSH` | 浅银拉丝金属纹理 | `1024×1024` PNG | 明亮银灰细拉丝铝合金质感，低调高光，干净实验室器材感 | `03, 04, 07, 08, 09, 10, 16, 17, 23, 25, 26` |
| `TEX-ROUGH-GRIT` | 粗糙防滑磨砂面（`μ>0`） | `1024×1024` PNG | 暖灰/炭灰细砂纸颗粒与防滑斜纹，视觉一眼看出「有摩擦」 | `06, 07, 10, 11, 16, 21` |
| `TEX-ICE-SMOOTH` | 冰蓝光滑釉面（`μ=0`） | `1024×1024` PNG | 淡天蓝镜面微反光斜纹，视觉一眼看出「绝对光滑无摩擦」 | `05, 06, 11, 15, 21` |
| `TEX-ASPHALT-ROAD` | 手绘双车道公路纹理 | `1024×1024` PNG | 清爽浅灰蓝手绘沥青路面，含白色中心虚线与柔和路肩边线 | `01, 14, 20` |
| `TEX-GRASS-LAWN` | 绘本晴空草坪纹理 | `1024×1024` PNG | 嫩绿清爽手绘水彩草地，点缀极淡小草纹理，明快不杂乱 | `01, 03, 12, 14, 15` |
| `TEX-BRICK-WALL` | 清爽浅色砖墙纹理 | `1024×1024` PNG | 暖白/浅青灰手绘砖砌立面，浅灰勾缝，用于塔身/靠墙固定端 | `02, 04, 13, 21` |
| `TEX-WATER-RIPPLE` | 手绘碧蓝水波纹理 | `1024×1024` PNG | 透明感浅青蓝水波纹与柔和白色浪线，支持 UV 滚动流动 | `12, 13` |
| `TEX-ROPE-BRAID` | 暖色编织绳纹理 | `512×512` PNG | 浅米棕麻绳斜向编织纹，适合绕圆柱/管状轻绳无缝重复 | `03, 04, 05, 08, 09, 13, 16, 17, 24` |
| `TEX-LAB-FLOOR` | 实验室浅瓷砖地面 | `1024×1024` PNG | 暖白配极淡蓝灰网格瓷砖，柔和哑光反光，适配所有实验台 | `02, 04–11, 16, 17, 21, 22` |
| `TEX-SPACE-STAR` | 深蓝手绘星空背景 | `2048×1024` PNG | 深邃藏蓝手绘宇宙夜空，柔和淡紫/青星云与细腻星点 | `18, 19` |
| `TEX-PLANET-EARTH` | 手绘科普地球贴图 | `2048×1024` PNG | 等距柱状投影（Equirectangular），明快海洋与手绘绿色大陆、柔白云层 | `18, 19` |
| `TEX-STAR-SUN` | 恒星表面纹理（金/蓝双色） | `1024×1024` PNG | 手绘柔光日冕颗粒纹：一张暖金橙（主星）、一张冰清蓝（伴星） | `19` |
| `TEX-GLASS-DIEL` | 冰晶电介质玻璃板 | `512×512` PNG | 浅冰青半透明磨砂玻璃，带斜向柔和反光条与细边框 | `23, 25` |
| `TEX-PCB-BREAD` | 电学面包板孔阵贴图 | `1024×1024` PNG | 浅薄荷绿实验电路板底盘，带整齐小圆孔与红蓝正负极导轨线 | `27` |

---

### C. 模型专属特色道具图 / 涂装（共 10 组，按需生成）

| 素材 ID | 归属模型 | 建议格式 & 尺寸 | 内容与风格说明 |
|---|---|---|---|
| `PROP-CAR-CHASE` | `01` 追及刹车 | PNG `512×512`（或 SVG） | 橙色流线小轿车 & 蓝色轿车/警车 侧面涂装贴纸 + 刹车红灯惊恐表情前脸 |
| `PROP-WATERDROP` | `02` 落体与上抛 | SVG `512×512` | 屋檐 `1:3:5` 等时滴水专用：透明感水滴小精灵（下落拉长开心表情） |
| `PROP-CLOTHES-HANGER` | `03` 晾衣架模型 | SVG / PNG `512×512` | 挂在衣架上的可爱彩色小衬衫/卫衣立绘 + 光滑滑钩/死结蝴蝶结贴纸 |
| `PROP-BOAT` | `12` 小船过河、`13` 绳杆关联 | PNG `512×512` + SVG | 手绘木纹小船船身涂装 + 戴水手帽的小船精灵（顺水/顶流表情） |
| `PROP-PLANE-BOMB` | `14` 飞机投弹 | PNG `512×512` + SVG | 蓝白涂装复古小飞机机翼标徽 + 圆滚滚呆萌信号弹小精灵 + 地面红白靶心贴图 |
| `PROP-TRAIN-BRIDGE` | `16` 水平圆周、`17` 竖直圆周 | PNG `1024×1024` | Q 版火车车厢侧绘涂装（`16`）+ 暖灰石拱桥砖块纹理（`17`） |
| `PROP-SATELLITE` | `18` 卫星变轨 | PNG `512×512` | 深蓝网格太阳能电池板纹理 + 卫星箔金机身贴图 |
| `PROP-LOCOMOTIVE` | `20` 机车两种启动 | PNG `512×512` + SVG | 橙色恒功率高铁车厢侧绘 + 绿色恒加速高铁车厢侧绘 + 车头表情眼 |
| `PROP-SCOPE-SCREEN` | `25` 示波管 | SVG / PNG `512×512` | 墨绿色荧光屏十字坐标刻度格贴图（透明光斑叠加效果极佳） |
| `PROP-CIRCUIT-PARTS` | `27` 闭合电路 | PNG `512×512` + SVG | 卡通红金干电池外壳贴图 + 铜丝绕线变阻器纹理 + 发光微笑灯泡贴纸 |

---

## 三、全 27 个模型逐一素材映射与 Phase 2 穿模检测预告表

> 严格按 `todo.md` 顺序排列。表中「穿模检测预告」标注了下一阶段贴图/精灵接入时将重点校验与修复的几何接触面。

### 必修第一册（`No. 01` – `No. 11`）

| 编号 | 模型名称 | 复用通用贴图 (`TEX`) | 复用表情小精灵 (`SPR`) | 专属素材 (`PROP`) | 接入后重点穿模检测点（Phase 2） |
|---|---|---|---|---|---|
| `01` | 追及相遇与刹车陷阱 | `TEX-ASPHALT-ROAD`、`TEX-GRASS-LAWN` | `SPR-FX-BADGES`（共速/刹车冒烟） | `PROP-CAR-CHASE` | 车轮与路面贴合（防悬空/陷入）；双车同道相遇临界时横向分道间距防车身互穿 |
| `02` | 自由落体与竖直上抛 | `TEX-BRICK-WALL`、`TEX-LAB-FLOOR` | `SPR-BALL-MECH`（橙/蓝） | `PROP-WATERDROP` | 屋檐水滴释放点与塔檐边缘间隙；两球空中相遇时轻微 `z` 错位防球体重叠闪烁 |
| `03` | 晾衣架模型（活结与死结） | `TEX-WOOD-BOARD`、`TEX-METAL-BRUSH`、`TEX-GRASS-LAWN`、`TEX-ROPE-BRAID` | `SPR-FORCE-GRAV`、`SPR-FORCE-TENS` | `PROP-CLOTHES-HANGER` | 衣钩环与晾衣绳切点贴合；死结极端短绳态衣物与左侧杆/地面间隙检测 |
| `04` | 动杆与定杆模型 | `TEX-BRICK-WALL`、`TEX-METAL-BRUSH`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-FORCE-NORM`、`SPR-FORCE-TENS`、`SPR-FORCE-GRAV`、`SPR-FORCE-PULL` | — | 铰链销轴与墙面/杆端齐平；大倾角下斜绳与杆身/滑轮槽防穿插 |
| `05` | 动态平衡四大法 | `TEX-WOOD-BOARD`、`TEX-ICE-SMOOTH`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-BALL-MECH`、`SPR-FORCE-GRAV`、`SPR-FORCE-NORM`、`SPR-FORCE-TENS` | — | 缓转挡板旋转至小夹角 `15°` 时与小球球面严格相切（防切入球内）；光滑半球切点对齐 |
| `06` | 斜面与叠加体静摩擦临界 | `TEX-ROUGH-GRIT`、`TEX-ICE-SMOOTH`、`TEX-WOOD-BOARD`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-BLK-BLUE`、`SPR-BOARD-WOOD`、`SPR-FORCE-PULL`、`SPR-FORCE-FRIC`、`SPR-FORCE-NORM` | — | 斜面倾角变化时滑块底面精确贴合斜坡（防角部扎入斜面）；叠加体 `A` 滑离 `B` 边缘时高度衔接 |
| `07` | 等时圆模型 | `TEX-METAL-BRUSH`、`TEX-ROUGH-GRIT`、`TEX-LAB-FLOOR` | `SPR-BALL-MECH`（4 色） | — | 4 颗小球半径 `r=0.32` 沿弦滑动时球心对弦线的偏置；起点/终点汇聚时避免 4 球严重叠模 |
| `08` | 连接体与内力分配 | `TEX-WOOD-BOARD`、`TEX-METAL-BRUSH`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-BLK-BLUE`、`SPR-FORCE-TENS`、`SPR-FORCE-PULL` | — | 桌边模式绳子绕滑轮切线与桌角清隙；阿特伍德机滑块升降极限与滑轮/地面防碰撞 |
| `09` | 轻绳与轻弹簧瞬时突变 | `TEX-METAL-BRUSH`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-BALL-MECH`、`SPR-FORCE-SPRING`、`SPR-FORCE-TENS`、`SPR-FORCE-GRAV`、`SPR-FX-BADGES`（剪刀） | — | 弹簧端头与两球球面精准对接（防弹簧扎入球心）；剪断后两球下落不穿透实验底板 |
| `10` | 传送带模型 | `TEX-ROUGH-GRIT`、`TEX-METAL-BRUSH`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-FORCE-FRIC`、`SPR-FX-BADGES`（共速/冒烟） | — | 物块底面与倾斜皮带严格平行贴合；传送带两端滚筒与划痕图层 `z/y` 偏移防 Z-fighting |
| `11` | 板块模型（滑块-长木板） | `TEX-WOOD-BOARD`、`TEX-ROUGH-GRIT`、`TEX-ICE-SMOOTH`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-BOARD-WOOD`、`SPR-FORCE-PULL`、`SPR-FORCE-FRIC`、`SPR-FX-BADGES`（共速/冒烟） | — | 滑块底部与木板顶面精确贴合；紫色划痕贴片高度微抬 `0.008` 防闪烁；滑离后平顺落地不穿板端 |

### 必修第二册（`No. 12` – `No. 21`）

| 编号 | 模型名称 | 复用通用贴图 (`TEX`) | 复用表情小精灵 (`SPR`) | 专属素材 (`PROP`) | 接入后重点穿模检测点（Phase 2） |
|---|---|---|---|---|---|
| `12` | 小船过河模型 | `TEX-WATER-RIPPLE`、`TEX-GRASS-LAWN`、`TEX-WOOD-BOARD` | —（可配水手船精灵表情） | `PROP-BOAT` | 船体吃水线与波浪着色器起伏协调；靠岸瞬间船头止于河岸前不插入岸堤 |
| `13` | 绳杆关联速度 | `TEX-WATER-RIPPLE`、`TEX-WOOD-BOARD`、`TEX-BRICK-WALL`、`TEX-ROPE-BRAID` | — | `PROP-BOAT` | 拉船模式绳头与码头滑轮槽对齐；滑杆模式杆两端严格贴合竖墙与地面（防端头钻墙/入地） |
| `14` | 飞机投弹模型 | `TEX-ASPHALT-ROAD`、`TEX-GRASS-LAWN` | `SPR-FX-BADGES`（爆炸/命中） | `PROP-PLANE-BOMB` | 炸弹触地瞬间停于地平线并触发弹坑贴纸（防半截穿地）；炸弹与机身挂载点分离顺畅 |
| `15` | 斜面平抛与斜抛 | `TEX-ICE-SMOOTH`、`TEX-GRASS-LAWN` | `SPR-BALL-MECH` | — | 小球落斜面瞬间球心距斜面法向抬高半径 `r`（防半球嵌入斜坡）；斜抛落点与地面齐平 |
| `16` | 水平面圆周 | `TEX-METAL-BRUSH`、`TEX-ROUGH-GRIT`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-BLK-BLUE`、`SPR-BALL-MECH`、`SPR-FORCE-FRIC`、`SPR-FORCE-CENT`、`SPR-FORCE-TENS`、`SPR-FORCE-GRAV`、`SPR-FORCE-NORM` | `PROP-TRAIN-BRIDGE` | 同盘双物与盘面贴合且绳子不穿盘轴；火车转弯轮缘与倾斜内外轨精准贴合 |
| `17` | 竖直面圆周 | `TEX-METAL-BRUSH`、`TEX-ROPE-BRAID`、`TEX-LAB-FLOOR` | `SPR-BALL-MECH`、`SPR-FORCE-TENS`、`SPR-FORCE-NORM`、`SPR-FORCE-GRAV`、`SPR-FORCE-CENT` | `PROP-TRAIN-BRIDGE`（拱桥石纹） | 拱桥模式小球底部紧贴拱桥外弧（防穿入桥体）；脱轨斜抛轨迹与内圆环清隙 |
| `18` | 卫星变轨与霍曼转移 | `TEX-SPACE-STAR`、`TEX-PLANET-EARTH` | `SPR-FORCE-CENT`、`SPR-FX-BADGES`（点火喷焰🔥） | `PROP-SATELLITE` | 卫星近地点轨道半径与地球大气层/云层留足安全距；追及双星同轨道交会时微错位防重叠 |
| `19` | 双星三星与赤道自转 | `TEX-SPACE-STAR`、`TEX-PLANET-EARTH`、`TEX-STAR-SUN` | `SPR-BLK-ORANGE`（赤道物块）、`SPR-FORCE-CENT` | — | 赤道物块底面紧贴行星赤道表面（旋转时严格沿切面，不陷入星球）；双星最小质量比时两星不重叠 |
| `20` | 机车两种启动 | `TEX-ASPHALT-ROAD`、`TEX-METAL-BRUSH` | `SPR-FORCE-PULL`、`SPR-FORCE-FRIC` | `PROP-LOCOMOTIVE` | 车轮与钢轨顶面精准接触；里程碑标牌与左侧轨道清隙；双车并排间距防精灵标签重叠 |
| `21` | 多过程功能关系 | `TEX-ICE-SMOOTH`、`TEX-ROUGH-GRIT`、`TEX-BRICK-WALL`、`TEX-LAB-FLOOR` | `SPR-BLK-ORANGE`、`SPR-FORCE-FRIC`、`SPR-FORCE-SPRING` | — | 滑块由斜面过渡到平道拐角处平滑衔接（防底部扎角）；压缩弹簧至最短时滑块不穿透弹簧线圈/右墙 |

### 必修第三册（`No. 22` – `No. 27`）

| 编号 | 模型名称 | 复用通用贴图 (`TEX`) | 复用表情小精灵 (`SPR`) | 专属素材 (`PROP`) | 接入后重点穿模检测点（Phase 2） |
|---|---|---|---|---|---|
| `22` | 等量点电荷 3D 电场 | `TEX-LAB-FLOOR` | `SPR-CHARGE-POS`、`SPR-CHARGE-NEG`、`SPR-FORCE-ELEC` | — | 检验电荷振动接近源电荷时设最小安全半径防穿球；3D 电场线端头收口于电荷球面 |
| `23` | 平行板电容器动态分析 | `TEX-METAL-BRUSH`、`TEX-WOOD-BOARD`、`TEX-GLASS-DIEL` | `SPR-CHARGE-NEG`（油滴）、`SPR-FORCE-ELEC`、`SPR-FORCE-GRAV` | — | 极板缩小时油滴与电介质板同步缩放/限位，严防上下极板夹穿油滴或电介质板 |
| `24` | 重电等效复合场 | `TEX-ROPE-BRAID`、`TEX-METAL-BRUSH` | `SPR-CHARGE-POS`、`SPR-FORCE-GRAV`、`SPR-FORCE-ELEC`、`SPR-FORCE-TENS` | — | 小球过等效最高点 `B′` 脱轨斜抛时与圆环标记清隙；力矢量精灵朝向自动避让不互叠 |
| `25` | 带电粒子在电场中的运动 | `TEX-METAL-BRUSH`、`TEX-WOOD-BOARD`、`TEX-GLASS-DIEL` | `SPR-CHARGE-POS`、`SPR-CHARGE-NEG`、`SPR-FORCE-ELEC`、`SPR-FX-BADGES`（打板火花💥） | `PROP-SCOPE-SCREEN` | 粒子打中偏转极板时在板表面精确截断（不穿板飞出）；荧光屏光斑略浮于屏面防 Z-fighting |
| `26` | 交变电场中的粒子运动 | `TEX-METAL-BRUSH`、`TEX-WOOD-BOARD` | `SPR-CHARGE-POS`、`SPR-FORCE-ELEC`、`SPR-FX-BADGES`（撞板💥） | — | 粒子往复至左右极板 `A/B` 内壁时在 `±(d/2 - r)` 精确停住（防穿板） |
| `27` | 闭合电路动态分析与输出功率 | `TEX-PCB-BREAD`、`TEX-METAL-BRUSH` | `SPR-CHARGE-POS` / `SPR-CHARGE-NEG`（电流小粒子） | `PROP-CIRCUIT-PARTS` | 变阻器滑片移动范围严格限定在线圈两端内；电流粒子沿导线中心走线不穿元件外壳 |

---

## 四、推荐生图优先级（省额度分批方案）

如果生图额度有限，建议按以下 **3 批优先级** 提交给生图模型：

1. **第 1 批（最高杠杆 · 10 张无缝 PNG）**：`TEX-WOOD-BOARD`、`TEX-METAL-BRUSH`、`TEX-ROUGH-GRIT`、`TEX-ICE-SMOOTH`、`TEX-LAB-FLOOR`、`TEX-ASPHALT-ROAD`、`TEX-GRASS-LAWN`、`TEX-BRICK-WALL`、`TEX-WATER-RIPPLE`、`TEX-ROPE-BRAID` —— 仅 10 张图就能立刻覆盖 **23 / 27 个模型**的 3D 主材质！
2. **第 2 批（太空 & 电学专项 · 5 张 PNG）**：`TEX-SPACE-STAR`、`TEX-PLANET-EARTH`、`TEX-STAR-SUN`、`TEX-GLASS-DIEL`、`TEX-PCB-BREAD` —— 补齐天体航天与静电场/电路板块。
3. **第 3 批（特色载具/道具 · 10 组 `PROP-*`）**：按视觉最抢眼的载具优先生成（`PROP-CAR-CHASE`、`PROP-BOAT`、`PROP-PLANE-BOMB`、`PROP-LOCOMOTIVE`、`PROP-CLOTHES-HANGER` 等）。
4. **表情小精灵（`SPR-*` 共 15 组）**：**可以直接用纯代码 SVG 批量绘制**（零生图额度消耗、严格统一描边与配色、任意缩放不失真、方便按物理状态实时切换呆萌/冒汗/惊恐表情！），如需生图模型提供角色立绘风格参考，只需让生图模型生成 **1 张「九宫格物理小精灵角色设定图」** 即可统一全套 SVG 风格！

---

## 五、下一步衔接方式

生图完成后，您只需将生成的图片按上述文件名放入 `physics-notebook-unified/assets/` 对应子目录（或直接发给我路径），我将：
1. 编写统一贴图加载与 SVG 精灵挂接模块（兼容 `file://` 与离线兜底）；
2. 将贴图与有表情的 SVG 小精灵接入对应模型（例如 `11-板块模型` 的滑块/木板/拉力/摩擦力动态表情联动）；
3. 对全部 27 个模型执行**系统性穿模检测与几何修复**（包括接触面法向偏置、滑离/落点截断、极限参数防夹穿、Z-fighting 消除与 3D 精灵标签避让）。
