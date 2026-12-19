/* =====================================================================
   高中物理 3D 笔记本 · 通用物理实验室「背面小背景」模块（零依赖，兼容 file://）
   用法：在模型 <head> 引入 <script src="../shared/lab-backdrop.js"></script>
         然后在 Three.js scene 创建后调用：
         window.addLabBackdrop?.(THREE, scene, { ... });
   特点：
   - 柔和晴空/实验室渐变背景（替代单调纯色空屏）
   - 背面实验室墙壁 + 木质腰线/踢脚线 + 居中标定演示背板（网格/刻度/等时圆参考圈/量角器）
   - 两侧低饱和小景：透光百叶实验室窗 + 极简木搁架小道具（不喧宾夺主，反衬彩色物理矢量）
   - 墙面采用 FrontSide，用户旋转到模型背面观察时自动透视不遮挡！
   ===================================================================== */
(function () {
  'use strict';

  const THEMES = {
    sky:      { skyTop: '#b9dff8', skyMid: '#dff1fc', skyBot: '#f1f5f9', wall: '#f6f8fb', wainscot: '#e6edf6', accent: '#3b82f6', fog: '#e2f0fb' },
    lavender: { skyTop: '#d9d4fb', skyMid: '#eeeaff', skyBot: '#f7f5ff', wall: '#faf8ff', wainscot: '#ece8fb', accent: '#8b5cf6', fog: '#efeaff' },
    cyan:     { skyTop: '#bcebf5', skyMid: '#dff7fc', skyBot: '#f2fafc', wall: '#f6fbfc', wainscot: '#e3f1f5', accent: '#0891b2', fog: '#e2f5fa' },
    rose:     { skyTop: '#fbd6de', skyMid: '#fcecef', skyBot: '#fdf6f7', wall: '#fdf8f8', wainscot: '#f5e7ea', accent: '#e11d48', fog: '#fbecef' },
    indigo:   { skyTop: '#cdd6fb', skyMid: '#e8ecfe', skyBot: '#f5f6fe', wall: '#f7f8fd', wainscot: '#e6eaf8', accent: '#4f46e5', fog: '#e8ecfd' }
  };

  function makeSkyTexture(THREE, th) {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, th.skyTop);
    g.addColorStop(0.55, th.skyMid);
    g.addColorStop(1, th.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBoardTexture(THREE, style, label, accent) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 640;
    const ctx = c.getContext('2d');

    // 暖白亚光演示背板底色 + 柔和四角暗角
    ctx.fillStyle = '#fcfdff';
    ctx.fillRect(0, 0, 1024, 640);
    const rad = ctx.createRadialGradient(512, 320, 80, 512, 320, 620);
    rad.addColorStop(0, 'rgba(255,255,255,0)');
    rad.addColorStop(1, 'rgba(148,163,184,0.13)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 640);

    // 柔和蓝灰实验方格线
    ctx.strokeStyle = 'rgba(100,116,139,0.12)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 1024; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 622); ctx.stroke();
    }
    for (let y = 32; y < 640; y += 32) {
      ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(1006, y); ctx.stroke();
    }
    // 主刻度网格
    ctx.strokeStyle = 'rgba(71,85,105,0.20)';
    ctx.lineWidth = 1.4;
    for (let x = 128; x < 1024; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 622); ctx.stroke();
    }
    for (let y = 128; y < 640; y += 128) {
      ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(1006, y); ctx.stroke();
    }

    // 按模型类型绘制专属背景校准刻度
    ctx.save();
    if (style === 'circle') {
      // 同心微弱参考圆 + 铅垂/水平十字轴
      const cx = 512, cy = 320;
      ctx.strokeStyle = 'rgba(100,116,139,0.22)';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 1.6;
      [110, 195, 270].forEach(r => {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.beginPath(); ctx.moveTo(cx, 36); ctx.lineTo(cx, 604); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(80, cy); ctx.lineTo(944, cy); ctx.stroke();
      // 角度刻度短线
      for (let deg = 0; deg < 360; deg += 15) {
        const a = deg * Math.PI / 180;
        const r1 = deg % 45 === 0 ? 256 : 263;
        ctx.beginPath();
        ctx.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a));
        ctx.lineTo(cx + 272 * Math.cos(a), cy + 272 * Math.sin(a));
        ctx.stroke();
      }
    } else if (style === 'angle') {
      // 半圆量角器辅助弧 + 角度标尺
      const cx = 512, cy = 510;
      ctx.strokeStyle = 'rgba(100,116,139,0.24)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      [160, 290, 390].forEach(r => {
        ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
      });
      ctx.setLineDash([]);
      for (let deg = 0; deg <= 180; deg += 15) {
        const a = Math.PI - deg * Math.PI / 180;
        const r1 = deg % 30 === 0 ? 368 : 378;
        ctx.beginPath();
        ctx.moveTo(cx + r1 * Math.cos(a), cy - r1 * Math.sin(a));
        ctx.lineTo(cx + 392 * Math.cos(a), cy - 392 * Math.sin(a));
        ctx.stroke();
        if (deg % 30 === 0 && deg > 0 && deg < 180) {
          ctx.fillStyle = 'rgba(71,85,105,0.45)';
          ctx.font = '600 16px ui-monospace, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(deg + '°', cx + 345 * Math.cos(a), cy - 345 * Math.sin(a) + 5);
        }
      }
    } else if (style === 'track') {
      // 水平标尺 + 高度辅助虚线
      ctx.strokeStyle = 'rgba(71,85,105,0.30)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(40, 565); ctx.lineTo(984, 565); ctx.stroke();
      ctx.fillStyle = 'rgba(71,85,105,0.48)';
      ctx.font = '600 15px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i <= 10; i++) {
        const x = 64 + i * 89.6;
        ctx.beginPath(); ctx.moveTo(x, 550); ctx.lineTo(x, 574); ctx.stroke();
        ctx.fillText((i * 2) + 'm', x, 598);
      }
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = 'rgba(100,116,139,0.20)';
      [180, 310, 440].forEach(y => {
        ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(984, y); ctx.stroke();
      });
    } else {
      // 默认 ruler：左右双侧垂直高度刻度标尺 + 中央铅垂辅助线
      ctx.strokeStyle = 'rgba(71,85,105,0.34)';
      ctx.lineWidth = 1.6;
      [58, 966].forEach(rx => {
        ctx.beginPath(); ctx.moveTo(rx, 50); ctx.lineTo(rx, 590); ctx.stroke();
        for (let y = 64; y <= 576; y += 16) {
          const major = (y - 64) % 64 === 0;
          const len = major ? 18 : 9;
          const dir = rx < 500 ? 1 : -1;
          ctx.beginPath(); ctx.moveTo(rx, y); ctx.lineTo(rx + dir * len, y); ctx.stroke();
        }
      });
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(100,116,139,0.22)';
      ctx.beginPath(); ctx.moveTo(512, 46); ctx.lineTo(512, 596); ctx.stroke();
    }
    ctx.restore();

    // 右下角低调精致实验室铭牌（避开左上角 HUD 信息卡，绝不被遮挡）
    const plateW = 304, plateH = 34, px = 1024 - plateW - 24, py = 640 - plateH - 22;
    ctx.fillStyle = 'rgba(248,250,252,0.94)';
    ctx.strokeStyle = 'rgba(148,163,184,0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px, py, plateW, plateH, 8) : ctx.rect(px, py, plateW, plateH);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = accent || '#3b82f6';
    ctx.fillRect(px + 10, py + 9, 6, 16);
    ctx.fillStyle = '#475569';
    ctx.font = '700 15.5px "LXGW WenKai", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label || 'PHYSICS LAB · 力学演示背板', px + 24, py + 23);

    // 外框细边
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 1004, 620);

    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWindowTexture(THREE, th) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 384;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#a8d8f7');
    g.addColorStop(0.6, '#d8eefc');
    g.addColorStop(1, '#f4f9fd');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 384);
    // 柔和小白云剪影
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath(); ctx.arc(78, 125, 30, 0, Math.PI * 2); ctx.arc(112, 118, 38, 0, Math.PI * 2); ctx.arc(148, 128, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(172, 238, 24, 0, Math.PI * 2); ctx.arc(200, 232, 30, 0, Math.PI * 2); ctx.fill();
    // 斜向日光反光条
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(130, 0); ctx.lineTo(190, 0); ctx.lineTo(0, 140); ctx.closePath(); ctx.fill();
    // 窗棂格子
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 374);
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 384); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 192); ctx.lineTo(256, 192); ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  window.addLabBackdrop = function addLabBackdrop(THREE, scene, opts = {}) {
    const th = THEMES[opts.theme || 'sky'] || THEMES.sky;
    const s = opts.scale || 1;
    const centerX = opts.centerX ?? 0;
    const wallZ = opts.wallZ ?? -3.0;
    const floorY = opts.floorY ?? -3.2;
    const wallW = opts.width ?? 28 * s;
    const wallH = opts.height ?? 13.5 * s;
    const wallCenterY = opts.wallCenterY ?? (floorY + wallH * 0.5);

    // 1) 柔和渐变晴空/实验室全局背景 + 轻雾深度感
    scene.background = makeSkyTexture(THREE, th);
    if (opts.fog !== false) {
      scene.fog = new THREE.Fog(th.fog, (opts.fogNear ?? 36 * s), (opts.fogFar ?? 110 * s));
    }

    const group = new THREE.Group();
    group.name = 'lab-backdrop';

    const woodMat = new THREE.MeshStandardMaterial({ color: '#d8b78e', emissive: '#b89468', emissiveIntensity: 0.14, roughness: 0.72 });
    if (window.NB_ASSETS) window.NB_ASSETS.applyTex(THREE, woodMat, 'TEX-WOOD-BOARD', { repeat: [2, 1], tint: '#f6dfc0' });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#dbe4ef', emissive: '#cbd5e1', emissiveIntensity: 0.18, roughness: 0.5, metalness: 0.12 });
    const wallMat = new THREE.MeshStandardMaterial({ color: th.wall, emissive: th.skyMid, emissiveIntensity: 0.34, roughness: 0.88, side: THREE.FrontSide });
    const wainMat = new THREE.MeshStandardMaterial({ color: th.wainscot, emissive: th.wainscot, emissiveIntensity: 0.28, roughness: 0.88, side: THREE.FrontSide });

    // 2) 背面实验室主墙（FrontSide，从后方旋转观察时自动透明不遮挡）
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(wallW, wallH), wallMat);
    backWall.position.set(centerX, wallCenterY, wallZ);
    group.add(backWall);

    // 下半部护墙板 + 暖木腰线 + 踢脚线
    const wainH = Math.min(wallH * 0.28, 3.4 * s);
    const wain = new THREE.Mesh(new THREE.PlaneGeometry(wallW, wainH), wainMat);
    wain.position.set(centerX, floorY + wainH * 0.5, wallZ + 0.015 * s);
    group.add(wain);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.14 * s, 0.08 * s), woodMat);
    dado.position.set(centerX, floorY + wainH, wallZ + 0.04 * s);
    group.add(dado);

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.24 * s, 0.1 * s), woodMat);
    skirt.position.set(centerX, floorY + 0.12 * s, wallZ + 0.05 * s);
    group.add(skirt);

    // 顶部低调收边梁
    const crown = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.18 * s, 0.12 * s), trimMat);
    crown.position.set(centerX, floorY + wallH - 0.09 * s, wallZ + 0.05 * s);
    group.add(crown);

    // 3) 居中物理实验室标定演示背板（带木/铝边框）
    const boardW = opts.boardW ?? Math.min(wallW * 0.50, 12.8 * s);
    const boardH = opts.boardH ?? Math.min(wallH * 0.58, 7.6 * s);
    const boardY = opts.boardY ?? (wallCenterY + 0.45 * s);
    const boardTex = makeBoardTexture(THREE, opts.boardStyle || 'ruler', opts.label, th.accent);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.32 * s, boardH + 0.32 * s, 0.12 * s), woodMat);
    frame.position.set(centerX, boardY, wallZ + 0.06 * s);
    group.add(frame);

    const boardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(boardW, boardH),
      new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.FrontSide })
    );
    boardMesh.position.set(centerX, boardY, wallZ + 0.13 * s);
    group.add(boardMesh);

    // 长轨道模型（如 11-板块模型）沿途补充几块柔和的壁面标定条，随镜头平移不空旷
    if (opts.longTrack) {
      for (let ox = centerX - 24 * s; ox <= centerX + 36 * s; ox += 15 * s) {
        if (Math.abs(ox - centerX) < 10 * s) continue;
        const winMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2 * s, 5.2 * s),
          new THREE.MeshBasicMaterial({ map: makeWindowTexture(THREE, th), side: THREE.FrontSide })
        );
        winMesh.position.set(ox, boardY + 0.3 * s, wallZ + 0.08 * s);
        group.add(winMesh);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(4.6 * s, 0.16 * s, 0.28 * s), woodMat);
        sill.position.set(ox, boardY - 2.35 * s, wallZ + 0.14 * s);
        group.add(sill);
      }
    } else if (wallW >= boardW + 6.5 * s) {
      // 4) 左侧柔光实验室窗户小景
      const sideOffset = boardW * 0.5 + Math.min(3.3 * s, (wallW - boardW) * 0.25);
      const winW = Math.min(3.4 * s, (wallW - boardW) * 0.34);
      const winH = Math.min(5.0 * s, boardH * 0.72);
      const winX = centerX - sideOffset;
      const winY = boardY + 0.25 * s;

      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.22 * s, winH + 0.22 * s, 0.12 * s), trimMat);
      winFrame.position.set(winX, winY, wallZ + 0.06 * s);
      group.add(winFrame);

      const winPane = new THREE.Mesh(
        new THREE.PlaneGeometry(winW, winH),
        new THREE.MeshBasicMaterial({ map: makeWindowTexture(THREE, th), side: THREE.FrontSide })
      );
      winPane.position.set(winX, winY, wallZ + 0.13 * s);
      group.add(winPane);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.45 * s, 0.14 * s, 0.34 * s), woodMat);
      sill.position.set(winX, winY - winH * 0.5 - 0.12 * s, wallZ + 0.16 * s);
      group.add(sill);

      // 5) 右侧极简实验室木搁架 + 小法码/烧杯/实验记录册剪影
      const shelfX = centerX + sideOffset;
      const shelfW = winW * 0.92;
      const shelfY1 = boardY + 0.7 * s;
      const shelfY2 = boardY - 1.2 * s;
      [shelfY1, shelfY2].forEach(sy => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(shelfW, 0.13 * s, 0.48 * s), woodMat);
        plank.position.set(shelfX, sy, wallZ + 0.24 * s);
        group.add(plank);
      });
      // 小道具：低饱和淡彩砝码 + 玻璃烧杯 + 书册
      const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a96e', roughness: 0.42, metalness: 0.35 });
      const glassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.62, roughness: 0.2 });
      const bookMat1 = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.8 });
      const bookMat2 = new THREE.MeshStandardMaterial({ color: '#fca5a5', roughness: 0.8 });

      const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.22 * s, 0.42 * s, 14), brassMat);
      w1.position.set(shelfX - shelfW * 0.26, shelfY1 + 0.27 * s, wallZ + 0.24 * s);
      const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.16 * s, 0.32 * s, 14), brassMat);
      w2.position.set(shelfX - shelfW * 0.05, shelfY1 + 0.22 * s, wallZ + 0.24 * s);
      const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.56 * s, 16), glassMat);
      beaker.position.set(shelfX + shelfW * 0.22, shelfY1 + 0.35 * s, wallZ + 0.24 * s);
      group.add(w1, w2, beaker);

      const bk1 = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.72 * s, 0.36 * s), bookMat1);
      bk1.position.set(shelfX - shelfW * 0.24, shelfY2 + 0.42 * s, wallZ + 0.22 * s);
      const bk2 = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.64 * s, 0.36 * s), bookMat2);
      bk2.position.set(shelfX - shelfW * 0.07, shelfY2 + 0.38 * s, wallZ + 0.22 * s);
      bk2.rotation.z = -0.1;
      const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.2 * s, 0.12 * s, 12), trimMat);
      globeBase.position.set(shelfX + shelfW * 0.22, shelfY2 + 0.12 * s, wallZ + 0.22 * s);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 16, 16), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 }));
      globe.position.set(shelfX + shelfW * 0.22, shelfY2 + 0.40 * s, wallZ + 0.22 * s);
      group.add(bk1, bk2, globeBase, globe);
    }

    // 6) 实验室地面 / 桌面底座（为悬空模型提供真实物理承托与空间纵深）
    if (opts.addFloor !== false) {
      const floorDepth = opts.floorDepth ?? 14 * s;
      const floorMat = new THREE.MeshStandardMaterial({ color: '#eef3f9', emissive: '#e2ebf5', emissiveIntensity: 0.22, roughness: 0.9 });
      if (window.NB_ASSETS) window.NB_ASSETS.applyTex(THREE, floorMat, 'TEX-LAB-FLOOR', { repeat: [Math.max(4, Math.round(wallW / (4 * s))), Math.max(3, Math.round(floorDepth / (4 * s)))], tint: '#ffffff' });
      const floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(wallW, floorDepth),
        floorMat
      );
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.set(centerX, floorY, wallZ + floorDepth * 0.5);
      group.add(floorMesh);

      const gridDiv = Math.max(10, Math.round(wallW / (1.4 * s)));
      const floorGrid = new THREE.GridHelper(Math.min(wallW, floorDepth * 1.4), gridDiv, '#b8c8dc', '#d7e2ee');
      floorGrid.position.set(centerX, floorY + 0.012 * s, wallZ + floorDepth * 0.42);
      group.add(floorGrid);
    }

    // 7) 可选龙门支架（支撑原本悬空在半空的横梁，如 09-轻绳与轻弹簧）
    if (opts.gantry) {
      const gw = opts.gantry.width ?? 9.4;
      const topY = opts.gantry.topY ?? 5.2;
      const colH = Math.max(1, topY - floorY);
      const colMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.35, roughness: 0.55 });
      const footMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4, roughness: 0.5 });
      [-gw * 0.5, gw * 0.5].forEach(cx => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.16 * s, colH, 14), colMat);
        col.position.set(centerX + cx, floorY + colH * 0.5, -0.35 * s);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.8 * s, 0.22 * s, 1.3 * s), footMat);
        foot.position.set(centerX + cx, floorY + 0.11 * s, -0.15 * s);
        group.add(col, foot);
      });
    }

    scene.add(group);
    return group;
  };
})();
