/* =====================================================================
   高中物理 3D 笔记本 · 统一贴图加载器 & 15 组手账风 SVG 表情小精灵引擎
   兼容 file://（自动读取 window.NB_TEX_DATA 免 WebGL CORS 污染）与 http(s)://
   提供：
   - window.NB_ASSETS.tex(THREE, name, opts)
   - window.NB_ASSETS.applyTex(THREE, meshOrMat, name, opts)
   - window.NB_SPRITES.svg(kind, mood, opts)        // 生成标准 128x128 矢量 SVG
   - window.NB_SPRITES.faceTex(THREE, kind, mood)   // 缓存透明 CanvasTexture 贴到 3D 物体表面
   - window.NB_SPRITES.attachFace(THREE, parent, kind, mood, opts) // 挂接可动态换表情的 3D 精灵脸
   - window.NB_SPRITES.makeBadge(CSS2DObject, kind, label, opts)   // 力矢量/事件可爱 SVG 精灵牌
   ===================================================================== */
(function () {
  'use strict';

  const INK = '#1f3a6e';
  const _texBaseCache = new Map();
  const _faceTexCache = new Map();
  let _badgeStyleInjected = false;

  function injectBadgeStyle() {
    if (_badgeStyleInjected || !document.head) return;
    _badgeStyleInjected = true;
    const st = document.createElement('style');
    st.textContent = `
      .sp-badge{
        display:inline-flex;align-items:center;gap:4px;
        padding:2px 7px 2px 3px;border-radius:999px;
        background:rgba(255,253,246,.94);
        border:2px solid var(--sp-c,#1f3a6e);
        box-shadow:0 3px 10px rgba(15,28,48,.18);
        font:700 12px "LXGW WenKai","Kaiti SC","KaiTi",serif;
        color:var(--sp-c,#1f3a6e);white-space:nowrap;pointer-events:none;
        line-height:1.15;
      }
      .sp-badge .sp-ico{width:26px;height:26px;display:inline-flex;flex:none}
      .sp-badge .sp-ico svg{width:100%;height:100%;display:block}
      .sp-badge.fx{
        padding:3px 9px 3px 4px;font-size:12.5px;
        background:linear-gradient(135deg,#fff9c4,#fffdf6);
        border-color:#d97706;color:#92400e;
        animation:spPop .3s cubic-bezier(.2,1.4,.4,1);
      }
      .sp-badge.fx .sp-ico{width:28px;height:28px}
      @keyframes spPop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
    `;
    document.head.appendChild(st);
  }

  /* ===============================================================
     一、统一无缝 3D 贴图 & 专属载具/道具加载器 (window.NB_ASSETS)
     =============================================================== */
  function getTexSource(name) {
    const isFile = location.protocol === 'file:';
    const packed = window.NB_TEX_DATA && window.NB_TEX_DATA[name];
    if (isFile && packed) return packed;
    return `../assets/textures/${name}.png`;
  }

  function getPropSource(name) {
    // 优先使用已精准紧裁透明边且免 file:// CORS 的 props-pack.js 数据
    if (window.NB_PROP_DATA && window.NB_PROP_DATA[name]) return window.NB_PROP_DATA[name];
    return `../assets/props/${name}.png`;
  }

  const _propBaseCache = new Map();
  function loadPropBaseTexture(THREE, name) {
    if (_propBaseCache.has(name)) return _propBaseCache.get(name);
    const meta = (window.NB_PROP_META && window.NB_PROP_META[name]) || {};
    const tex = new THREE.Texture();
    const isCutout = meta.cutout !== false;
    tex.wrapS = isCutout ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = isCutout ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { tex.image = img; tex.needsUpdate = true; };
    img.onerror = () => {
      const fb = `../assets/props/${name}.png`;
      if (img.src !== fb) img.src = fb;
    };
    img.src = getPropSource(name);
    _propBaseCache.set(name, tex);
    return tex;
  }

  function getPropTex(THREE, name, opts = {}) {
    const base = loadPropBaseTexture(THREE, name);
    const needClone = opts.repeat || opts.rotation || opts.offset || opts.flipX || opts.wrap;
    if (!needClone) return base;
    const t = base.clone();
    if (opts.wrap === 'repeat' || opts.repeat) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    } else if (opts.wrap === 'clamp') {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    if (opts.offset) t.offset.set(opts.offset[0], opts.offset[1]);
    if (opts.flipX) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -(Math.abs(t.repeat.x) || 1);
      t.offset.x = 1;
    }
    if (opts.rotation) { t.center.set(0.5, 0.5); t.rotation = opts.rotation; }
    if (base.image) {
      t.image = base.image;
      t.needsUpdate = true;
    } else {
      const poll = setInterval(() => {
        if (base.image) { clearInterval(poll); t.image = base.image; t.needsUpdate = true; }
      }, 40);
      setTimeout(() => clearInterval(poll), 5000);
    }
    return t;
  }

  function applyPropTex(THREE, target, name, opts = {}) {
    if (!target) return null;
    const mat = target.material ? target.material : target;
    const mats = Array.isArray(mat) ? mat : [mat];
    const tex = getPropTex(THREE, name, opts);
    mats.forEach(m => {
      if (!m) return;
      m.map = tex;
      if (m.color) m.color.set(opts.tint !== undefined ? opts.tint : '#ffffff');
      if (opts.roughness !== undefined && 'roughness' in m) m.roughness = opts.roughness;
      if (opts.metalness !== undefined && 'metalness' in m) m.metalness = opts.metalness;
      if (opts.opacity !== undefined) { m.transparent = opts.opacity < 1; m.opacity = opts.opacity; }
      m.needsUpdate = true;
    });
    return tex;
  }

  function resolvePropSize(name, opts = {}) {
    const aspect = (window.NB_PROP_META && window.NB_PROP_META[name] && window.NB_PROP_META[name].aspect) || 1;
    let w = opts.width, h = opts.height;
    if (w && !h) h = w / aspect;
    else if (h && !w) w = h * aspect;
    else if (!w && !h) { h = 1.6; w = h * aspect; }
    return { w, h, aspect };
  }

  /**
   * 创建 3D 场景内对齐轨道/平面的双面手账立绘卡（自动按紧裁比例贴合地面/挂钩，零悬空零穿模）
   * opts: { width, height, anchorY: 'bottom'|'top'|'center', flipX, shadow, offset: [x,y,z], rotation: [rx,ry,rz] }
   */
  function makePropCard(THREE, name, opts = {}) {
    const { w, h } = resolvePropSize(name, opts);
    const tex = getPropTex(THREE, name, { wrap: 'clamp' });
    const geo = new THREE.PlaneGeometry(w, h);
    if (opts.flipX) geo.scale(-1, 1, 1);
    const anchor = opts.anchorY || 'bottom';
    if (anchor === 'bottom') geo.translate(0, h * 0.5, 0);
    else if (anchor === 'top') geo.translate(0, -h * 0.5, 0);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: opts.alphaTest !== undefined ? opts.alphaTest : 0.12,
      side: THREE.DoubleSide,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = opts.renderOrder || 2;

    const grp = new THREE.Group();
    grp.add(mesh);
    if (opts.shadow && anchor === 'bottom') {
      const shGeo = new THREE.CircleGeometry(w * 0.44, 24).rotateX(-Math.PI / 2);
      shGeo.scale(1, 1, 0.36);
      const shMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.18, depthWrite: false });
      const sh = new THREE.Mesh(shGeo, shMat);
      sh.position.y = 0.018;
      grp.add(sh);
    }
    if (opts.offset) grp.position.set(opts.offset[0], opts.offset[1], opts.offset[2]);
    if (opts.rotation) grp.rotation.set(opts.rotation[0], opts.rotation[1], opts.rotation[2]);
    grp.userData.propCard = mesh;
    grp.userData.propSize = { w, h };
    return grp;
  }

  /**
   * 创建始终面向相机的手账立绘精灵（适用于水滴/电池/灯泡/旋转圆周载具/俯视小船）
   * opts: { width, height, anchorY: 'bottom'|'top'|'center', flipX, offset: [x,y,z] }
   */
  function makePropSprite(THREE, name, opts = {}) {
    const { w, h } = resolvePropSize(name, opts);
    const tex = getPropTex(THREE, name, opts.flipX ? { flipX: true } : { wrap: 'clamp' });
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      alphaTest: opts.alphaTest !== undefined ? opts.alphaTest : 0.08,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(w, h, 1);
    const anchor = opts.anchorY || 'bottom';
    if (anchor === 'bottom') sp.center.set(0.5, 0.0);
    else if (anchor === 'top') sp.center.set(0.5, 1.0);
    else sp.center.set(0.5, 0.5);
    if (opts.offset) sp.position.set(opts.offset[0], opts.offset[1], opts.offset[2]);
    sp.renderOrder = opts.renderOrder || 2;
    sp.userData.propSize = { w, h };
    return sp;
  }

  function loadBaseTexture(THREE, name) {
    if (_texBaseCache.has(name)) return _texBaseCache.get(name);
    const tex = new THREE.Texture();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      tex.image = img;
      tex.needsUpdate = true;
    };
    img.onerror = () => {
      // HTTP 缺失时兜底用打包数据
      const packed = window.NB_TEX_DATA && window.NB_TEX_DATA[name];
      if (packed && img.src !== packed) img.src = packed;
    };
    img.src = getTexSource(name);
    _texBaseCache.set(name, tex);
    return tex;
  }

  function getTex(THREE, name, opts = {}) {
    const base = loadBaseTexture(THREE, name);
    const needClone = opts.repeat || opts.rotation || opts.offset || opts.wrap === 'clamp';
    let t = base;
    if (needClone) {
      t = base.clone();
      t.wrapS = opts.wrap === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.wrapT = opts.wrap === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
      if (opts.offset) t.offset.set(opts.offset[0], opts.offset[1]);
      if (opts.rotation) { t.center.set(0.5, 0.5); t.rotation = opts.rotation; }
      // 当基础 image 尚未加载完时，等待其加载完成后同步更新克隆体
      if (base.image) {
        t.image = base.image;
        t.needsUpdate = true;
      } else {
        const poll = setInterval(() => {
          if (base.image) {
            clearInterval(poll);
            t.image = base.image;
            t.needsUpdate = true;
          }
        }, 40);
        setTimeout(() => clearInterval(poll), 5000);
      }
    }
    return t;
  }

  function applyTex(THREE, target, name, opts = {}) {
    if (!target) return null;
    const mat = target.material ? target.material : target;
    const mats = Array.isArray(mat) ? mat : [mat];
    const tex = getTex(THREE, name, opts);
    mats.forEach(m => {
      if (!m) return;
      m.map = tex;
      if (m.color) m.color.set(opts.tint !== undefined ? opts.tint : '#ffffff');
      if (opts.roughness !== undefined && 'roughness' in m) m.roughness = opts.roughness;
      if (opts.metalness !== undefined && 'metalness' in m) m.metalness = opts.metalness;
      if (opts.opacity !== undefined) { m.transparent = opts.opacity < 1; m.opacity = opts.opacity; }
      m.needsUpdate = true;
    });
    return tex;
  }

  window.NB_ASSETS = {
    tex: getTex,
    applyTex,
    propTex: getPropTex,
    applyPropTex,
    makePropCard,
    makePropSprite
  };

  /* ===============================================================
     二、15 组统一手账风有表情 SVG 物理小精灵库 (window.NB_SPRITES)
     =============================================================== */
  function faceParts(mood, cx = 64, cy = 66, s = 1) {
    const g = (inner) => `<g transform="translate(${cx},${cy}) scale(${s})">${inner}</g>`;
    const cheeks = `<ellipse cx="-24" cy="7" rx="7.5" ry="4.5" fill="#fda4af" opacity=".78"/><ellipse cx="24" cy="7" rx="7.5" ry="4.5" fill="#fda4af" opacity=".78"/>`;
    switch (mood) {
      case 'push': // 鼓腮发力
        return g(`
          ${cheeks}
          <path d="M-22,-10 L-10,-4 L-22,2" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M22,-10 L10,-4 L22,2" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M-11,13 Q0,6 11,13" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
          <path d="M29,-22 C33,-16 33,-10 29,-10 C25,-10 25,-16 29,-22Z" fill="#60a5fa" stroke="${INK}" stroke-width="2.2"/>
        `);
      case 'sweat': // 减速刹车冒汗
      case 'strain':
        return g(`
          ${cheeks}
          <path d="M-21,-7 L-9,-3" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M21,-7 L9,-3" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
          <circle cx="-15" cy="1" r="4" fill="${INK}"/><circle cx="15" cy="1" r="4" fill="${INK}"/>
          <path d="M-12,15 Q-6,10 0,15 Q6,10 12,15" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M31,-20 C36,-12 36,-4 31,-4 C26,-4 26,-12 31,-20Z" fill="#38bdf8" stroke="${INK}" stroke-width="2.4"/>
        `);
      case 'panic': // 滑离/打滑惊恐
        return g(`
          <circle cx="-16" cy="-4" r="9" fill="#fff" stroke="${INK}" stroke-width="3.4"/>
          <circle cx="16" cy="-4" r="9" fill="#fff" stroke="${INK}" stroke-width="3.4"/>
          <circle cx="-16" cy="-4" r="3.4" fill="${INK}"/><circle cx="16" cy="-4" r="3.4" fill="${INK}"/>
          <ellipse cx="0" cy="15" rx="8" ry="10" fill="#e11d48" stroke="${INK}" stroke-width="3.4"/>
          <path d="M-32,-24 L-24,-16 M32,-24 L24,-16 M0,-28 L0,-19" stroke="#e11d48" stroke-width="3.6" stroke-linecap="round"/>
        `);
      case 'happy': // 共速开心弯弯笑眼
      case 'smile':
        return g(`
          ${cheeks}
          <path d="M-23,-2 Q-15,-13 -7,-2" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M7,-2 Q15,-13 23,-2" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M-11,9 Q0,21 11,9" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        `);
      case 'heavy': // 超重压扁憋气
        return g(`
          ${cheeks}
          <path d="M-23,-3 L-9,-3 M9,-3 L23,-3" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
          <path d="M-14,12 Q0,17 14,12" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M-8,-23 L0,-14 L8,-23" fill="none" stroke="#e11d48" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        `);
      case 'float': // 失重飘起星星眼
        return g(`
          ${cheeks}
          <circle cx="-15" cy="-4" r="6" fill="${INK}"/><circle cx="-17" cy="-6" r="2.2" fill="#fff"/>
          <circle cx="15" cy="-4" r="6" fill="${INK}"/><circle cx="13" cy="-6" r="2.2" fill="#fff"/>
          <circle cx="0" cy="12" r="5" fill="#fb7185" stroke="${INK}" stroke-width="3"/>
        `);
      case 'rush': // 眯眼高速冲刺
      case 'zap':
        return g(`
          ${cheeks}
          <path d="M-22,-9 L-8,-3 L-20,2" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="15" cy="-3" r="5.2" fill="${INK}"/><circle cx="17" cy="-5" r="1.8" fill="#fff"/>
          <path d="M-9,10 Q2,18 14,9" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
        `);
      case 'dizzy': // 脱轨/悬停懵圈蚊香眼
        return g(`
          ${cheeks}
          <path d="M-21,-9 L-11,1 M-11,-9 L-21,1" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M11,-9 L21,1 M21,-9 L11,1" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M-9,14 Q0,9 9,14" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        `);
      case 'cool': // 负电荷酷酷墨镜
        return g(`
          <rect x="-28" y="-12" width="23" height="14" rx="5" fill="#1e293b" stroke="${INK}" stroke-width="3"/>
          <rect x="5" y="-12" width="23" height="14" rx="5" fill="#1e293b" stroke="${INK}" stroke-width="3"/>
          <line x1="-5" y1="-6" x2="5" y2="-6" stroke="${INK}" stroke-width="3.5"/>
          <line x1="-22" y1="-8" x2="-15" y2="-2" stroke="#93c5fd" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="11" y1="-8" x2="18" y2="-2" stroke="#93c5fd" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M-9,12 Q0,18 10,11" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        `);
      case 'slack': // 松弛吐舌
        return g(`
          <circle cx="-15" cy="-4" r="4.8" fill="${INK}"/><circle cx="15" cy="-4" r="4.8" fill="${INK}"/>
          <line x1="-12" y1="10" x2="12" y2="10" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M2,10 Q7,22 12,10Z" fill="#fb7185" stroke="${INK}" stroke-width="2.6"/>
        `);
      default: // idle / calm 呆萌豆豆眼
        return g(`
          ${cheeks}
          <circle cx="-15" cy="-4" r="5.5" fill="${INK}"/><circle cx="-17" cy="-6" r="2" fill="#fff"/>
          <circle cx="15" cy="-4" r="5.5" fill="${INK}"/><circle cx="13" cy="-6" r="2" fill="#fff"/>
          <path d="M-8,10 Q0,17 8,10" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
        `);
    }
  }

  function buildSvg(kind, mood = 'idle', opts = {}) {
    const faceOnly = !!opts.faceOnly;
    const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${inner}</svg>`;

    // 仅渲染透明面部表情贴纸（直接贴在已有 3D 贴图/材质的方块或球体正面，超自然！）
    if (faceOnly) {
      if (kind === 'charge-pos') {
        return wrap(`
          ${faceParts(mood === 'idle' ? 'smile' : mood, 64, 62, 1.05)}
          <g transform="translate(96,28)">
            <circle r="16" fill="#fff" stroke="#e11d48" stroke-width="3.5"/>
            <path d="M-7,0 H7 M0,-7 V7" stroke="#e11d48" stroke-width="4" stroke-linecap="round"/>
          </g>
        `);
      }
      if (kind === 'charge-neg') {
        return wrap(`
          ${faceParts(mood === 'idle' ? 'cool' : mood, 64, 62, 1.05)}
          <g transform="translate(96,28)">
            <circle r="16" fill="#fff" stroke="#2563eb" stroke-width="3.5"/>
            <path d="M-7,0 H7" stroke="#2563eb" stroke-width="4.2" stroke-linecap="round"/>
          </g>
        `);
      }
      if (kind === 'board-wood') {
        return wrap(faceParts(mood === 'idle' ? 'calm' : mood, 64, 64, 1.05));
      }
      return wrap(faceParts(mood, 64, 64, 1.05));
    }

    // 完整 15 组角色精灵（用于 Badge / 悬浮图标 / 独立 SVG 素材导出）
    switch (kind) {
      case 'blk-orange':
        return wrap(`
          <rect x="20" y="22" width="88" height="84" rx="18" fill="#ff9642" stroke="${INK}" stroke-width="5"/>
          <path d="M28,36 Q64,26 100,36 L100,48 Q64,38 28,48Z" fill="#ffd8b0" opacity=".65"/>
          <path d="M18,68 Q8,62 12,52 M110,68 Q120,62 116,52" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
          ${faceParts(mood, 64, 68, 0.92)}
        `);
      case 'blk-blue':
        return wrap(`
          <rect x="20" y="22" width="88" height="84" rx="18" fill="#3b97f0" stroke="${INK}" stroke-width="5"/>
          <path d="M28,36 Q64,26 100,36 L100,48 Q64,38 28,48Z" fill="#bae6fd" opacity=".65"/>
          <path d="M18,70 Q8,76 12,84 M110,70 Q120,76 116,84" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
          ${faceParts(mood, 64, 68, 0.92)}
        `);
      case 'board-wood':
        return wrap(`
          <rect x="10" y="38" width="108" height="52" rx="14" fill="#e6c396" stroke="${INK}" stroke-width="5"/>
          <path d="M18,52 H110 M24,78 H104" stroke="#c89d6b" stroke-width="2.5" opacity=".7"/>
          ${faceParts(mood, 64, 64, 0.78)}
        `);
      case 'ball-mech': {
        const pal = { orange: ['#ff8b38','#fed7aa'], blue: ['#3898f2','#bae6fd'], green: ['#22c55e','#bbf7d0'], purple: ['#a855f7','#e9d5ff'] };
        const [c1, c2] = pal[opts.color || 'orange'] || pal.orange;
        return wrap(`
          <circle cx="64" cy="64" r="46" fill="${c1}" stroke="${INK}" stroke-width="5"/>
          <ellipse cx="48" cy="39" rx="16" ry="9" transform="rotate(-24 48 39)" fill="${c2}" opacity=".75"/>
          ${faceParts(mood, 64, 68, 0.92)}
        `);
      }
      case 'force-pull': // 拉力 F 小力士
        return wrap(`
          <path d="M16,64 H82" stroke="#ea580c" stroke-width="10" stroke-linecap="round"/>
          <polygon points="116,64 78,40 78,88" fill="#ff7a1a" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="46" cy="56" r="24" fill="#ffedd5" stroke="${INK}" stroke-width="4.5"/>
          <path d="M26,46 Q46,32 66,46" fill="#ff7a1a" stroke="${INK}" stroke-width="3.5"/>
          ${faceParts('push', 46, 59, 0.54)}
          <path d="M68,62 L84,62" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
        `);
      case 'force-fric': // 摩擦力 f 小怪（趴地反拽冒烟）
        return wrap(`
          <circle cx="24" cy="92" r="10" fill="#e2e8f0" stroke="${INK}" stroke-width="3"/>
          <circle cx="38" cy="98" r="7" fill="#f1f5f9" stroke="${INK}" stroke-width="2.6"/>
          <path d="M112,68 H44" stroke="#d6336c" stroke-width="9" stroke-linecap="round"/>
          <polygon points="16,68 48,48 48,88" fill="#e11d48" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M52,78 C52,44 102,44 102,78 Z" fill="#f472b6" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M66,46 L60,32 L74,42 M88,46 L94,32 L80,42" fill="#e11d48" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
          ${faceParts(mood === 'static' ? 'push' : 'sweat', 77, 65, 0.48)}
        `);
      case 'force-grav': // 重力 mg 小精灵（抱秤砣向下坠）
        return wrap(`
          <path d="M64,14 V82" stroke="#e11d48" stroke-width="9" stroke-linecap="round"/>
          <polygon points="64,116 40,80 88,80" fill="#e11d48" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="64" cy="54" r="27" fill="#fecdd3" stroke="${INK}" stroke-width="4.5"/>
          ${faceParts('heavy', 64, 57, 0.56)}
        `);
      case 'force-norm': // 支持力 N / 杆弹力小精灵（双手托举）
        return wrap(`
          <path d="M64,112 V44" stroke="#0284c7" stroke-width="9" stroke-linecap="round"/>
          <polygon points="64,12 40,48 88,48" fill="#38bdf8" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="64" cy="76" r="26" fill="#e0f2fe" stroke="${INK}" stroke-width="4.5"/>
          <path d="M40,66 Q32,48 46,42 M88,66 Q96,48 82,42" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
          ${faceParts('happy', 64, 78, 0.54)}
        `);
      case 'force-tens': // 绳张力 T 小精灵
        return wrap(`
          <path d="M12,64 H116" stroke="#c89d6b" stroke-width="8" stroke-dasharray="10 5" stroke-linecap="round"/>
          <circle cx="64" cy="60" r="28" fill="#dbeafe" stroke="${INK}" stroke-width="4.5"/>
          <path d="M36,64 L20,64 M92,64 L108,64" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          ${faceParts(mood === 'slack' ? 'slack' : 'push', 64, 62, 0.58)}
        `);
      case 'force-spring': // 弹簧弹力小精灵
        return wrap(`
          <path d="M22,64 L34,42 L48,86 L62,42 L76,86 L90,42 L104,64" fill="none" stroke="#16a34a" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="64" cy="56" r="24" fill="#dcfce7" stroke="${INK}" stroke-width="4.2"/>
          ${faceParts(mood === 'stretch' ? 'sweat' : 'push', 64, 58, 0.5)}
        `);
      case 'force-elec': // 电场力 qE 闪电小精灵
        return wrap(`
          <polygon points="74,14 40,66 64,66 52,114 92,58 66,58" fill="#fde047" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="64" cy="64" r="23" fill="#fef9c3" stroke="${INK}" stroke-width="4"/>
          ${faceParts('zap', 64, 66, 0.48)}
        `);
      case 'force-cent': // 向心力 Fn 套索小精灵
        return wrap(`
          <circle cx="64" cy="64" r="44" fill="none" stroke="#16a34a" stroke-width="5" stroke-dasharray="10 6"/>
          <polygon points="64,64 88,48 80,74" fill="#22c55e" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
          <circle cx="64" cy="64" r="24" fill="#bbf7d0" stroke="${INK}" stroke-width="4.5"/>
          ${faceParts('rush', 64, 66, 0.5)}
        `);
      case 'charge-pos': // 正电荷 +q 宝宝
        return wrap(`
          <circle cx="64" cy="64" r="44" fill="#fb7185" stroke="${INK}" stroke-width="5"/>
          <circle cx="64" cy="64" r="54" fill="none" stroke="#fda4af" stroke-width="3" stroke-dasharray="8 8"/>
          ${faceParts(mood === 'zap' ? 'zap' : 'smile', 64, 68, 0.85)}
          <circle cx="98" cy="28" r="16" fill="#fff" stroke="#e11d48" stroke-width="3.5"/>
          <path d="M91,28 H105 M98,21 V35" stroke="#e11d48" stroke-width="4" stroke-linecap="round"/>
        `);
      case 'charge-neg': // 负电荷 -q 宝宝
        return wrap(`
          <circle cx="64" cy="64" r="44" fill="#38bdf8" stroke="${INK}" stroke-width="5"/>
          <circle cx="64" cy="64" r="54" fill="none" stroke="#93c5fd" stroke-width="3" stroke-dasharray="8 8"/>
          ${faceParts(mood === 'float' ? 'float' : 'cool', 64, 68, 0.85)}
          <circle cx="98" cy="28" r="16" fill="#fff" stroke="#2563eb" stroke-width="3.5"/>
          <path d="M91,28 H105" stroke="#2563eb" stroke-width="4.2" stroke-linecap="round"/>
        `);
      case 'fx-badge': {
        if (mood === 'smoke') {
          return wrap(`
            <circle cx="48" cy="74" r="24" fill="#f1f5f9" stroke="${INK}" stroke-width="4"/>
            <circle cx="78" cy="66" r="28" fill="#fff" stroke="${INK}" stroke-width="4"/>
            <circle cx="64" cy="46" r="18" fill="#e2e8f0" stroke="${INK}" stroke-width="4"/>
            <path d="M22,86 H44 M18,98 H38" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
          `);
        }
        if (mood === 'cut') {
          return wrap(`
            <circle cx="38" cy="88" r="16" fill="#fecdd3" stroke="${INK}" stroke-width="4.5"/>
            <circle cx="84" cy="88" r="16" fill="#fecdd3" stroke="${INK}" stroke-width="4.5"/>
            <path d="M48,76 L92,22 M74,76 L30,22" stroke="#e11d48" stroke-width="8" stroke-linecap="round"/>
            <circle cx="61" cy="54" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>
          `);
        }
        if (mood === 'hit') {
          return wrap(`
            <polygon points="64,10 78,42 114,34 90,64 114,96 76,86 64,118 52,86 14,96 38,64 14,34 50,42" fill="#fde047" stroke="#e11d48" stroke-width="5" stroke-linejoin="round"/>
            <circle cx="64" cy="64" r="18" fill="#ff7a1a"/>
          `);
        }
        if (mood === 'burn') {
          return wrap(`
            <path d="M64,12 C94,44 102,76 86,104 C76,118 52,118 42,104 C26,76 34,44 64,12Z" fill="#ff7a1a" stroke="${INK}" stroke-width="4.5"/>
            <path d="M64,46 C80,68 82,88 72,104 C66,110 62,110 56,104 C46,88 48,68 64,46Z" fill="#fde047"/>
          `);
        }
        // 默认 sync 共速击掌闪星
        return wrap(`
          <polygon points="64,12 76,46 112,48 84,70 94,106 64,86 34,106 44,70 16,48 52,46" fill="#fde047" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
          ${faceParts('happy', 64, 64, 0.56)}
        `);
      }
      default:
        return wrap(`<circle cx="64" cy="64" r="44" fill="#fde047" stroke="${INK}" stroke-width="5"/>${faceParts(mood, 64, 66, 0.85)}`);
    }
  }

  function makeFaceTexture(THREE, kind, mood = 'idle', opts = {}) {
    const key = `${kind}|${mood}|${opts.faceOnly ? 1 : 0}|${opts.color || ''}`;
    if (_faceTexCache.has(key)) return _faceTexCache.get(key);
    const svgStr = buildSvg(kind, mood, opts);
    const tex = new THREE.Texture();
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      ctx.drawImage(img, 0, 0, 256, 256);
      tex.image = c;
      tex.needsUpdate = true;
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    _faceTexCache.set(key, tex);
    return tex;
  }

  /**
   * 给任意 3D 物体（滑块/木板/球体）正面贴上可动态切换表情的透明 SVG 精灵脸！
   * opts: { size: [w, h] | number, offset: [x, y, z], billboard: false, faceOnly: true, color }
   */
  function attachFace(THREE, parent, kind, mood = 'idle', opts = {}) {
    const faceOnly = opts.faceOnly !== false;
    const tex = makeFaceTexture(THREE, kind, mood, { faceOnly, color: opts.color });
    let obj, mat;
    if (opts.billboard) {
      mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      obj = new THREE.Sprite(mat);
      const sz = Array.isArray(opts.size) ? opts.size : [opts.size || 0.8, opts.size || 0.8];
      obj.scale.set(sz[0], sz[1], 1);
    } else {
      const sz = Array.isArray(opts.size) ? opts.size : [opts.size || 0.72, opts.size || 0.72];
      mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      obj = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), mat);
    }
    const off = opts.offset || [0, 0, 0.52];
    obj.position.set(off[0], off[1], off[2]);
    if (opts.rotation) obj.rotation.set(opts.rotation[0], opts.rotation[1], opts.rotation[2]);
    // 球体正面 billboard 表情：始终沿指向当前相机的方向贴在球面表层，360°旋转绝不穿模或偏移！
    if (opts.billboard && off[0] === 0 && off[1] === 0 && off[2] > 0) {
      const pushR = off[2];
      const _vW = new THREE.Vector3();
      const _vC = new THREE.Vector3();
      const _qInv = new THREE.Quaternion();
      const _sW = new THREE.Vector3();
      obj.onBeforeRender = (renderer, scene, camera) => {
        if (!obj.parent || !camera) return;
        obj.parent.getWorldPosition(_vW);
        camera.getWorldPosition(_vC);
        _vC.sub(_vW);
        if (_vC.lengthSq() < 1e-8) return;
        _vC.normalize().multiplyScalar(pushR);
        obj.parent.getWorldQuaternion(_qInv).invert();
        _vC.applyQuaternion(_qInv);
        obj.parent.getWorldScale(_sW);
        obj.position.set(_vC.x / (_sW.x || 1), _vC.y / (_sW.y || 1), _vC.z / (_sW.z || 1));
        obj.updateMatrixWorld();
        obj.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, obj.matrixWorld);
      };
    }
    obj.renderOrder = 3;
    parent.add(obj);

    let curMood = mood;
    return {
      mesh: obj,
      setMood(nextMood) {
        if (nextMood === curMood) return;
        curMood = nextMood;
        mat.map = makeFaceTexture(THREE, kind, nextMood, { faceOnly, color: opts.color });
        mat.needsUpdate = true;
      }
    };
  }

  /**
   * 创建带手账风有表情小精灵 SVG 的力矢量 / 状态 CSS2DObject 贴纸牌
   */
  function makeBadge(CSS2DObject, kind, label = '', opts = {}) {
    injectBadgeStyle();
    const el = document.createElement('div');
    el.className = 'sp-badge' + (kind === 'fx-badge' ? ' fx' : '');
    if (opts.color) el.style.setProperty('--sp-c', opts.color);
    const ico = document.createElement('span');
    ico.className = 'sp-ico';
    let curMood = opts.mood || 'idle';
    ico.innerHTML = buildSvg(kind, curMood, opts);
    const txt = document.createElement('span');
    txt.className = 'sp-txt';
    txt.textContent = label;
    el.appendChild(ico);
    el.appendChild(txt);
    const obj = new CSS2DObject(el);
    obj.setLabel = s => { txt.textContent = s; };
    obj.setMood = m => {
      if (m === curMood) return;
      curMood = m;
      ico.innerHTML = buildSvg(kind, m, opts);
    };
    return obj;
  }

  window.NB_SPRITES = {
    svg: buildSvg,
    faceTex: makeFaceTexture,
    attachFace,
    makeBadge
  };
})();
