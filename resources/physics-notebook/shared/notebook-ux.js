/* =====================================================================
   高中物理 3D 笔记本 · 统一交互增强引擎（零依赖，兼容 file://）
   功能：
   1. 拖拽改变「3D 模型 ↔ 方格笔记」左右位置（拖把手越过中线 / 点⇄互换）
      + 拖动中间金属装订脊自由调整左右分栏宽度（30% ~ 70%，记忆偏好）
   2. 方格笔记横向翻页（告别上下滚页），按物理逻辑自包含分页防来回翻页
   3. 左侧 3D 模型切换不同功能/预设/模式时，右侧笔记自动跳转对应讲解页
   4. 便利贴统一停靠侧面，支持任意拖拽至屏幕任何位置；最小化按钮同样可任意拖拽
   ===================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'phys_nb_layout_v1';
  const STICKY_KEY = 'phys_nb_sticky_v2';

  /* 5 个经典基线模型的兜底分页方案（与各页 window.NB_PAGES 一致） */
  const MODEL_CONFIGS = [
    {
      match: '小船过河',
      pages: [
        { title: '模型与正交分解', sections: ['s1', 's2'], foldSections: ['s2'] },
        { title: '最短时间',       sections: ['s3'] },
        { title: '最短位移·快船',  sections: ['s4'] },
        { title: '最短位移·慢船',  sections: ['s5'] },
        { title: '例题与易错',     sections: ['s6', 's7'] }
      ]
    },
    {
      match: '晾衣架',
      pages: [
        { title: '活结模型与公式', sections: ['s1', 's2'], foldSections: ['s2'] },
        { title: '延长线等腰△',    sections: ['s3'] },
        { title: '两大经典变式',   sections: ['s4', 's5'], foldSections: ['s5'] },
        { title: '活结 vs 死结',   sections: ['s6'], foldTables: true },
        { title: '例题与易错',     sections: ['s7'] }
      ]
    },
    {
      match: '传送带',
      pages: [
        { title: '总纲与实时 v–t', sections: ['s1', 's2'], foldSections: ['s1'] },
        { title: '水平 3 种经典',  sections: ['s3'] },
        { title: '倾斜 μ 与 tanθ', sections: ['s4'], foldTables: true },
        { title: '倾斜 4 种情景',  sections: ['s5'] },
        { title: '例题与易错',     sections: ['s6'] }
      ]
    },
    {
      match: '带电粒子',
      pages: [
        { title: '两级结构与加速', sections: ['s1', 's2'], foldSections: ['s2'] },
        { title: '偏转与同轨律',   sections: ['s3', 's4'], foldTables: true },
        { title: '中点线与荧光屏', sections: ['s5'] },
        { title: '例题与易错',     sections: ['s6'] }
      ]
    },
    {
      match: '飞机投弹',
      pages: [
        { title: '惯性同速与提前', sections: ['s1', 's2'], foldSections: ['s2'] },
        { title: '匀速连投 1:3:5', sections: ['s3'] },
        { title: '变速投弹 a≠0',   sections: ['s4'], foldTables: true },
        { title: '例题与易错',     sections: ['s5', 's6'] }
      ]
    }
  ];

  function loadLayoutPref() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        return {
          swapped: !!o.swapped,
          split: Math.min(70, Math.max(30, Number(o.split) || 50))
        };
      }
    } catch (_) {}
    return { swapped: false, split: 50 };
  }

  function saveLayoutPref(pref) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(pref)); } catch (_) {}
  }

  function loadStickyPref() {
    try {
      const raw = localStorage.getItem(STICKY_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        return {
          minimized: !!o.minimized,
          docked: o.docked !== false,
          panelPos: o.panelPos && typeof o.panelPos.x === 'number' ? o.panelPos : null,
          panelSize: o.panelSize && typeof o.panelSize.w === 'number'
            ? { w: o.panelSize.w, h: typeof o.panelSize.h === 'number' ? o.panelSize.h : null }
            : null,
          miniPos: o.miniPos && typeof o.miniPos.x === 'number' ? o.miniPos : null
        };
      }
    } catch (_) {}
    return { minimized: false, docked: true, panelPos: null, panelSize: null, miniPos: null };
  }

  function saveStickyPref(pref) {
    try { localStorage.setItem(STICKY_KEY, JSON.stringify(pref)); } catch (_) {}
  }

  /* ===============================================================
     模块一：拖拽交换「3D 模型 ↔ 方格笔记」+ 拖动装订脊调整分栏宽度
     =============================================================== */
  function initDragAndSplit() {
    const app = document.getElementById('app');
    const stage = document.getElementById('stage');
    const notebook = document.getElementById('notebook');
    const binding = document.getElementById('binding');
    if (!app || !stage || !notebook || !binding) return null;

    const pref = loadLayoutPref();

    function applyLayout() {
      app.classList.toggle('swapped', pref.swapped);
      app.style.setProperty('--split', pref.split.toFixed(1) + '%');
      window.dispatchEvent(new Event('resize'));
    }
    applyLayout();

    // 防止拖动时 canvas / iframe 截获鼠标事件
    const shield = document.createElement('div');
    shield.className = 'resize-shield';
    document.body.appendChild(shield);

    // 拖拽换位落位预览浮层
    const overlay = document.createElement('div');
    overlay.className = 'swap-overlay';
    overlay.innerHTML = `<div class="swap-zone"></div><div class="swap-ghost"></div>`;
    document.body.appendChild(overlay);
    const zoneEl = overlay.querySelector('.swap-zone');
    const ghostEl = overlay.querySelector('.swap-ghost');

    function toggleSwap() {
      pref.swapped = !pref.swapped;
      saveLayoutPref(pref);
      applyLayout();
    }

    // 1) 中间装订脊：左右拖调宽（双击还原 50%），中央嵌一颗「⇄ 拖/点换边」圆钮
    const spineBtn = document.createElement('button');
    spineBtn.className = 'spine-swap-btn';
    spineBtn.type = 'button';
    spineBtn.title = '点此一键左右互换，或按住拖向另一侧交换位置';
    spineBtn.textContent = '⇄';
    app.appendChild(spineBtn);

    let resizing = false;
    binding.addEventListener('pointerdown', e => {
      if (e.target === spineBtn) return;
      resizing = true;
      document.body.classList.add('ux-resizing');
      binding.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    window.addEventListener('pointermove', e => {
      if (!resizing) return;
      const rect = app.getBoundingClientRect();
      const frac = ((e.clientX - rect.left) / rect.width) * 100;
      const stagePct = pref.swapped ? (100 - frac) : frac;
      pref.split = Math.min(70, Math.max(30, stagePct));
      app.style.setProperty('--split', pref.split.toFixed(1) + '%');
      window.dispatchEvent(new Event('nb-layout-change'));
    });
    window.addEventListener('pointerup', () => {
      if (!resizing) return;
      resizing = false;
      document.body.classList.remove('ux-resizing');
      saveLayoutPref(pref);
      window.dispatchEvent(new Event('resize'));
    });
    binding.addEventListener('dblclick', e => {
      if (e.target === spineBtn) return;
      pref.split = 50;
      saveLayoutPref(pref);
      applyLayout();
    });

    // 2) 通用「拖动换位」绑定器（既支持拖过中线交换，也支持轻点一键交换！）
    function bindSwapDrag(handleEl, sourceKind, allowClickToggle) {
      let dragging = false, startX = 0, startY = 0, moved = false, readyToSwap = false;

      handleEl.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        readyToSwap = false;
        startX = e.clientX;
        startY = e.clientY;
        e.stopPropagation();
        e.preventDefault();
      });

      window.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 8) {
          moved = true;
          overlay.classList.add('show');
        }
        if (!moved) return;

        const rect = app.getBoundingClientRect();
        const midX = rect.left + rect.width / 2;
        const srcIsLeft = sourceKind === 'stage' ? !pref.swapped
                        : sourceKind === 'notebook' ? pref.swapped
                        : (e.clientX < midX ? false : true);

        let targetSide;
        if (sourceKind === 'spine') {
          readyToSwap = Math.abs(dx) > 75;
          targetSide = dx >= 0 ? 'right' : 'left';
        } else {
          targetSide = srcIsLeft ? 'right' : 'left';
          readyToSwap = targetSide === 'right' ? (e.clientX > midX - 20) : (e.clientX < midX + 20);
        }

        const labelText = sourceKind === 'stage' ? '🎬 3D 物理模型'
                        : sourceKind === 'notebook' ? '📓 方格笔记'
                        : '⇄ 互换左右位置';
        ghostEl.style.left = e.clientX + 'px';
        ghostEl.style.top = e.clientY + 'px';
        ghostEl.textContent = readyToSwap ? `松手互换：${labelText}` : `拖向另一侧换位：${labelText}`;

        if (targetSide === 'right') {
          zoneEl.style.left = '51%'; zoneEl.style.right = '14px';
        } else {
          zoneEl.style.left = '14px'; zoneEl.style.right = '51%';
        }
        zoneEl.classList.toggle('ready', readyToSwap);
        zoneEl.textContent = readyToSwap ? '✓ 松手立即互换左右位置' : '继续拖到这里互换位置';
      });

      window.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        overlay.classList.remove('show');
        if (!moved && allowClickToggle) {
          toggleSwap();
        } else if (moved && readyToSwap) {
          toggleSwap();
        }
      });
    }

    bindSwapDrag(spineBtn, 'spine', true);

    const stageHandle = document.createElement('div');
    stageHandle.className = 'drag-pill stage-drag-pill';
    stageHandle.title = '按住向右/左拖动即可与方格笔记互换位置，点击也可直接换边';
    stageHandle.textContent = '⠿ 拖动模型换边';
    stage.appendChild(stageHandle);
    bindSwapDrag(stageHandle, 'stage', true);

    const nbHandle = document.createElement('div');
    nbHandle.className = 'drag-pill nb-drag-pill';
    nbHandle.title = '按住向左/右拖动即可与 3D 模型互换位置，点击也可直接换边';
    nbHandle.textContent = '⠿ 换边';
    bindSwapDrag(nbHandle, 'notebook', true);

    return { app, stage, notebook, nbHandle, pref };
  }

  /* ===============================================================
     模块二：侧面悬浮可拖拽「实时便利贴」与可拖拽「最小化按钮」
     =============================================================== */
  function initSideFloatingSticky(ctx, live) {
    if (!live) return;
    const { app, notebook } = ctx;
    const sp = loadStickyPref();

    // 1) 展开态悬浮便利贴面板（默认停靠在笔记本右侧侧面，可自由拖到任意位置 + 8向自由调框大小）
    const panel = document.createElement('div');
    panel.className = 'nb-float-sticky';
    panel.innerHTML = `
      <div class="nb-fs-head" title="按住拖到任意位置；拖边框/四角调整大小；双击贴回侧面并复原尺寸">
        <span class="nb-fs-title"><span class="nb-fs-grip">⠿</span><span class="nb-fs-dot"></span><span>📌 实时便利贴</span></span>
        <div class="nb-fs-actions">
          <button type="button" class="nb-fs-btn nb-fs-dock-btn" title="贴回侧面并复原默认尺寸">⇥</button>
          <button type="button" class="nb-fs-btn nb-fs-min-btn" title="最小化便利贴">−</button>
        </div>
      </div>
      <div class="nb-fs-body"></div>
      <div class="nb-fs-rz n" data-dir="n"></div>
      <div class="nb-fs-rz s" data-dir="s"></div>
      <div class="nb-fs-rz w" data-dir="w"></div>
      <div class="nb-fs-rz e" data-dir="e"></div>
      <div class="nb-fs-rz nw" data-dir="nw"></div>
      <div class="nb-fs-rz ne" data-dir="ne"></div>
      <div class="nb-fs-rz sw" data-dir="sw"></div>
      <div class="nb-fs-rz se" data-dir="se" title="拖动调整便利贴大小"></div>
    `;
    const headEl = panel.querySelector('.nb-fs-head');
    const bodyEl = panel.querySelector('.nb-fs-body');
    const dockBtn = panel.querySelector('.nb-fs-dock-btn');
    const minBtn = panel.querySelector('.nb-fs-min-btn');
    bodyEl.appendChild(live);
    app.appendChild(panel);

    // 2) 最小化悬浮按钮（默认也停靠在侧面，同样支持自由拖拽至任意位置！）
    const mini = document.createElement('div');
    mini.className = 'nb-float-mini';
    mini.setAttribute('role', 'button');
    mini.setAttribute('tabindex', '0');
    mini.title = '点击展开实时便利贴；按住可拖到任意位置';
    mini.innerHTML = `
      <span class="nb-mini-grip">⠿</span>
      <span>📌 便利贴</span>
      <span class="nb-mini-val" id="nb-mini-val">实时</span>
      <span class="nb-mini-exp">⤢</span>
    `;
    const miniValEl = mini.querySelector('#nb-mini-val');
    app.appendChild(mini);

    function clampPos(x, y, el) {
      const pad = 8;
      const w = el.offsetWidth || 236;
      const h = el.offsetHeight || 42;
      const maxX = Math.max(pad, window.innerWidth - w - pad);
      const maxY = Math.max(pad, window.innerHeight - h - pad);
      return {
        x: Math.round(Math.min(maxX, Math.max(pad, x))),
        y: Math.round(Math.min(maxY, Math.max(pad, y)))
      };
    }

    function getDefaultSideCoords(el) {
      const nbRect = notebook.getBoundingClientRect();
      const swapped = app.classList.contains('swapped');
      const w = el.offsetWidth || (el === panel ? 236 : 168);
      const rightInset = swapped ? 22 : 12;
      const x = nbRect.right - w - rightInset;
      const y = nbRect.top + 94;
      return clampPos(x, y, el);
    }

    const DEFAULT_W = 236;
    const MIN_W = 190, MIN_H = 136;

    function applyPanelSize() {
      const maxW = Math.max(MIN_W, Math.min(640, window.innerWidth - 20));
      const maxH = Math.max(MIN_H, window.innerHeight - 20);
      if (sp.panelSize && typeof sp.panelSize.w === 'number') {
        const w = Math.round(Math.min(maxW, Math.max(MIN_W, sp.panelSize.w)));
        panel.style.width = w + 'px';
        panel.classList.toggle('wide', w >= 410);
      } else {
        panel.style.width = DEFAULT_W + 'px';
        panel.classList.remove('wide');
      }
      if (sp.panelSize && typeof sp.panelSize.h === 'number') {
        const h = Math.round(Math.min(maxH, Math.max(MIN_H, sp.panelSize.h)));
        panel.style.height = h + 'px';
        panel.classList.add('has-custom-h');
      } else {
        panel.style.height = '';
        panel.classList.remove('has-custom-h');
      }
    }

    function layoutSticky() {
      applyPanelSize();
      const nbRect = notebook.getBoundingClientRect();
      const curW = (sp.panelSize && sp.panelSize.w) ? Math.min(640, Math.max(MIN_W, sp.panelSize.w)) : DEFAULT_W;
      const wideEnough = (nbRect.width - curW) >= 400 && window.innerWidth > 900;

      panel.classList.toggle('hidden', sp.minimized);
      panel.classList.toggle('free', !sp.docked || !!sp.panelSize);
      mini.classList.toggle('hidden', !sp.minimized);

      // 仅在展开且停靠侧面、且剩余阅读宽度充裕时预留右侧边栏空间
      const reserveSide = !sp.minimized && sp.docked && wideEnough;
      notebook.classList.toggle('nb-has-side-sticky', reserveSide);
      if (reserveSide) {
        notebook.style.setProperty('--side-sticky-reserve', Math.round(curW + 14) + 'px');
      } else {
        notebook.style.removeProperty('--side-sticky-reserve');
      }

      if (!sp.minimized) {
        const pos = (!sp.docked && sp.panelPos)
          ? clampPos(sp.panelPos.x, sp.panelPos.y, panel)
          : getDefaultSideCoords(panel);
        panel.style.left = pos.x + 'px';
        panel.style.top = pos.y + 'px';
      } else {
        const pos = sp.miniPos
          ? clampPos(sp.miniPos.x, sp.miniPos.y, mini)
          : getDefaultSideCoords(mini);
        mini.style.left = pos.x + 'px';
        mini.style.top = pos.y + 'px';
      }
    }

    // 实时同步第一条核心数据到最小化按钮胶囊与 hover 提示
    function refreshMiniSummary() {
      const kv = live.querySelector('.kv');
      if (!kv) return;
      const spans = Array.from(kv.children);
      const pairs = [];
      let firstVal = '';
      for (let i = 0; i + 1 < spans.length && pairs.length < 3; i += 2) {
        const k = spans[i].textContent.trim().replace(/\s*\(.*?\)/g, '');
        const v = spans[i + 1].textContent.trim();
        if (k && v) {
          pairs.push(`${k}: ${v}`);
          if (!firstVal) firstVal = v;
        }
      }
      if (firstVal) miniValEl.textContent = firstVal;
      mini.title = (pairs.length ? `实时数据：${pairs.join(' · ')}\n` : '') + '点击展开便利贴 · 按住拖至任意位置';
    }
    refreshMiniSummary();
    let sumTimer = null;
    const obs = new MutationObserver(() => {
      if (sumTimer) return;
      sumTimer = setTimeout(() => { sumTimer = null; refreshMiniSummary(); }, 160);
    });
    obs.observe(live, { childList: true, subtree: true, characterData: true });

    // 最小化 / 还原 / 贴回侧面
    minBtn.addEventListener('click', e => {
      e.stopPropagation();
      sp.minimized = true;
      saveStickyPref(sp);
      layoutSticky();
    });
    dockBtn.addEventListener('click', e => {
      e.stopPropagation();
      sp.docked = true;
      sp.panelPos = null;
      sp.panelSize = null;
      saveStickyPref(sp);
      layoutSticky();
    });
    headEl.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      sp.docked = true;
      sp.panelPos = null;
      sp.panelSize = null;
      saveStickyPref(sp);
      layoutSticky();
    });

    // 通用任意位置拖拽绑定器（支持面板拖拽 & 最小化按钮拖拽）
    function makeFreelyDraggable(el, handle, opts) {
      let active = false, moved = false, startX = 0, startY = 0, origX = 0, origY = 0;

      handle.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (opts.ignoreSelector && e.target.closest(opts.ignoreSelector)) return;
        if (opts.shouldIgnore && opts.shouldIgnore(e)) return;
        active = true;
        moved = false;
        const rect = el.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        origX = rect.left;
        origY = rect.top;
        el.classList.add('dragging');
        document.body.classList.add('ux-dragging-sticky');
        handle.setPointerCapture?.(e.pointerId);
        e.preventDefault();
        e.stopPropagation();
      });

      window.addEventListener('pointermove', e => {
        if (!active) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!moved && Math.hypot(dx, dy) >= 6) {
          moved = true;
          if (opts.onDragStart) opts.onDragStart();
        }
        if (!moved) return;
        const next = clampPos(origX + dx, origY + dy, el);
        el.style.left = next.x + 'px';
        el.style.top = next.y + 'px';
        if (opts.onDragMove) opts.onDragMove(next);
      });

      window.addEventListener('pointerup', () => {
        if (!active) return;
        active = false;
        el.classList.remove('dragging');
        document.body.classList.remove('ux-dragging-sticky');
        if (moved) {
          const rect = el.getBoundingClientRect();
          const finalPos = clampPos(rect.left, rect.top, el);
          if (opts.onDragEnd) opts.onDragEnd(finalPos);
        } else if (opts.onClick) {
          opts.onClick();
        }
      });
    }

    // 绑定便利贴面板自由拖拽（按住顶栏或便签卡片任意空白处均可拖动，忽略按钮、缩放边框与滚动条）
    makeFreelyDraggable(panel, panel, {
      ignoreSelector: 'button, input, select, textarea, a, .nb-fs-rz',
      shouldIgnore(e) {
        if (e.target === bodyEl && e.offsetX >= bodyEl.clientWidth) return true;
        return false;
      },
      onDragStart() {
        sp.docked = false;
        panel.classList.add('free');
        notebook.classList.remove('nb-has-side-sticky');
      },
      onDragEnd(pos) {
        sp.docked = false;
        sp.panelPos = pos;
        saveStickyPref(sp);
      }
    });

    // 绑定便利贴 8 向边框/四角自由缩放
    let rzState = null;
    panel.querySelectorAll('.nb-fs-rz').forEach(rz => {
      rz.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const rect = panel.getBoundingClientRect();
        rzState = {
          dir: rz.dataset.dir,
          startX: e.clientX,
          startY: e.clientY,
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          w: rect.width,
          h: rect.height
        };
        panel.classList.add('resizing');
        document.body.classList.add('ux-resizing-sticky');
        rz.setPointerCapture?.(e.pointerId);
        e.preventDefault();
        e.stopPropagation();
      });
    });

    window.addEventListener('pointermove', e => {
      if (!rzState) return;
      const { dir, startX, startY, left, top, right, bottom, w, h } = rzState;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const pad = 8;
      const maxW = Math.max(MIN_W, Math.min(640, window.innerWidth - pad * 2));
      const maxH = Math.max(MIN_H, window.innerHeight - pad * 2);

      let newL = left, newT = top, newW = w, newH = h;
      if (dir.includes('e')) {
        newW = Math.min(maxW, Math.min(window.innerWidth - pad - left, Math.max(MIN_W, w + dx)));
      }
      if (dir.includes('w')) {
        const clampedL = Math.max(pad, Math.min(right - MIN_W, left + dx));
        newW = Math.min(maxW, right - clampedL);
        newL = right - newW;
      }
      if (dir.includes('s')) {
        newH = Math.min(maxH, Math.min(window.innerHeight - pad - top, Math.max(MIN_H, h + dy)));
      }
      if (dir.includes('n')) {
        const clampedT = Math.max(pad, Math.min(bottom - MIN_H, top + dy));
        newH = Math.min(maxH, bottom - clampedT);
        newT = bottom - newH;
      }

      newW = Math.round(newW);
      newH = Math.round(newH);
      newL = Math.round(newL);
      newT = Math.round(newT);

      panel.style.left = newL + 'px';
      panel.style.top = newT + 'px';
      panel.style.width = newW + 'px';
      panel.style.height = newH + 'px';
      panel.classList.add('has-custom-h', 'free');
      panel.classList.toggle('wide', newW >= 410);

      // 若仍在停靠侧面状态且仅拉左/下边，动态联动正文留白
      if (sp.docked) {
        const nbRect = notebook.getBoundingClientRect();
        const wideEnough = (nbRect.width - newW) >= 400 && window.innerWidth > 900;
        notebook.classList.toggle('nb-has-side-sticky', wideEnough);
        if (wideEnough) notebook.style.setProperty('--side-sticky-reserve', (newW + 14) + 'px');
      }
    });

    window.addEventListener('pointerup', () => {
      if (!rzState) return;
      const dir = rzState.dir;
      rzState = null;
      panel.classList.remove('resizing');
      document.body.classList.remove('ux-resizing-sticky');
      const rect = panel.getBoundingClientRect();
      sp.panelSize = { w: Math.round(rect.width), h: Math.round(rect.height) };
      // 若从顶边或右边拉开，转为自由定位以精准保留用户新位置
      if (dir.includes('n') || dir.includes('e') || !sp.docked) {
        sp.docked = false;
        sp.panelPos = { x: Math.round(rect.left), y: Math.round(rect.top) };
      }
      saveStickyPref(sp);
      layoutSticky();
    });

    // 绑定最小化按钮自由拖拽 + 轻点展开
    makeFreelyDraggable(mini, mini, {
      onDragEnd(pos) {
        sp.miniPos = pos;
        saveStickyPref(sp);
      },
      onClick() {
        sp.minimized = false;
        saveStickyPref(sp);
        layoutSticky();
      }
    });

    mini.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sp.minimized = false;
        saveStickyPref(sp);
        layoutSticky();
      }
    });

    // 随窗口缩放、换边、拖拽装订脊自动保持侧面精准对齐与视口边界防溢出
    window.addEventListener('resize', layoutSticky);
    window.addEventListener('nb-layout-change', layoutSticky);
    if (window.ResizeObserver) {
      new ResizeObserver(layoutSticky).observe(notebook);
    }
    layoutSticky();
    requestAnimationFrame(layoutSticky);
  }

  /* ===============================================================
     模块三：笔记本横向翻页 + 折叠按钮 + 左侧功能切换自动联动翻页
     =============================================================== */
  function createFold(summaryHtml, nodes, opts = {}) {
    const details = document.createElement('details');
    details.className = 'nb-fold' + (opts.warn ? ' warn' : '');
    if (opts.open) details.open = true;
    const sum = document.createElement('summary');
    sum.innerHTML = `<span>${summaryHtml}</span><span class="fold-arrow"></span>`;
    const body = document.createElement('div');
    body.className = 'nb-fold-body';
    nodes.forEach(n => { if (n) body.appendChild(n); });
    details.appendChild(sum);
    details.appendChild(body);
    return details;
  }

  function enhanceSectionFolds(sec, foldSelf, foldTables) {
    // 1) 例题 .ex：保留题干 .q 与演示按钮 .demo 在外，把 .ans 解答收进折叠卡
    sec.querySelectorAll('.ex').forEach(ex => {
      const answers = Array.from(ex.querySelectorAll('p.ans'));
      if (!answers.length) return;
      answers.forEach((ansP, idx) => {
        const tag = answers.length > 1 ? `💡 查看第 (${idx + 1}) 问解答` : '💡 查看例题解答过程';
        const parent = ansP.parentNode;
        const fold = createFold(tag, [], { open: false });
        parent.insertBefore(fold, ansP);
        fold.querySelector('.nb-fold-body').appendChild(ansP);
      });
    });

    // 2) 易错清单 ul.check：收入醒目的红框折叠抽屉，红笔总结口诀 p.redpen 留在外头
    sec.querySelectorAll('ul.check').forEach(ul => {
      const count = ul.querySelectorAll('li').length;
      const parent = ul.parentNode;
      const prevH2 = ul.previousElementSibling;
      const titleText = `⚠️ 易错避坑清单（共 ${count} 条高频坑）`;
      if (prevH2 && prevH2.tagName === 'H2' && /易错/.test(prevH2.textContent)) {
        prevH2.style.display = 'none';
      }
      const fold = createFold(titleText, [], { warn: true, open: false });
      parent.insertBefore(fold, ul);
      fold.querySelector('.nb-fold-body').appendChild(ul);
    });

    // 3) 静态对比附表（绝不折叠传送带核心动态表 table.seg）
    if (foldTables) {
      sec.querySelectorAll('table.cmp:not(.seg)').forEach(tbl => {
        const fold = createFold('📋 展开完整对比表', [], { open: false });
        tbl.parentNode.insertBefore(fold, tbl);
        fold.querySelector('.nb-fold-body').appendChild(tbl);
      });
    }

    // 4) 次级小节折叠卡
    if (foldSelf) {
      const h2 = sec.querySelector(':scope > h2');
      const titleTxt = h2 ? h2.textContent.replace(/^\d+/, '').trim() : '展开本节详解';
      const children = Array.from(sec.children).filter(c => c !== h2);
      const keepOutside = children.filter(c => c.classList.contains('tip') || c.classList.contains('demo'));
      const foldInside = children.filter(c => !keepOutside.includes(c));
      if (foldInside.length > 0) {
        const fold = createFold(`📖 ${titleTxt}（点击展开公式与推导）`, foldInside, { open: false });
        if (h2) h2.style.display = 'none';
        sec.prepend(fold);
      }
    }
  }

  /* 通用：根据左侧 3D 舞台点击的功能按钮，智能匹配对应笔记页 */
  function initStageToNotebookSync(stage, pageDefs, pageEls, goPage, onSynced) {
    if (!stage || pageDefs.length <= 1) return;

    const isExamplePage = pd => /例题|易错/.test(pd.title);
    const findPageByRegex = (re, preferNonEx = true) => {
      if (preferNonEx) {
        const idx = pageDefs.findIndex(pd => !isExamplePage(pd) && re.test(pd.title));
        if (idx >= 0) return idx;
      }
      return pageDefs.findIndex(pd => re.test(pd.title));
    };
    const findPageBySectionId = secId =>
      pageDefs.findIndex(pd => pd.secs.some(s => s.id === secId));

    // 为每页预先提取中文关键词（标题 + 节内 h2）用于兜底语义匹配
    const pageTexts = pageDefs.map((pd, i) => {
      const h2s = Array.from(pageEls[i].querySelectorAll('h2')).map(h => h.textContent).join(' ');
      return (pd.title + ' ' + h2s).toLowerCase();
    });

    function scoreKeywordMatch(labelText) {
      const clean = labelText
        .replace(/[①②③④⑤⑥⑦⑧⑨⑩0-9]+/g, ' ')
        .replace(/[·•：:（）()\-—–/｜|!！?？]/g, ' ')
        .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '')
        .trim()
        .toLowerCase();
      if (!clean) return -1;

      // 提取全部 2 字中文切片与关键公式记号
      const tokens = new Set();
      const cnSeqs = clean.match(/[\u4e00-\u9fa5]{2,}/g) || [];
      cnSeqs.forEach(seq => {
        for (let k = 0; k <= seq.length - 2; k++) {
          const bg = seq.slice(k, k + 2);
          if (!/^(?:模型|演示|切换|模式|情景|经典|标准|对比|物理|计算|过程|问题)$/.test(bg)) {
            tokens.add(bg);
          }
        }
      });
      const symSeqs = labelText.match(/r=r|v-t|v–t|a=0|6mg|tanθ|μ|t₀|t1|t₁/gi) || [];
      symSeqs.forEach(s => tokens.add(s.toLowerCase()));

      let bestIdx = -1, bestScore = 0;
      pageDefs.forEach((pd, i) => {
        const hay = pageTexts[i];
        let score = 0;
        tokens.forEach(tok => { if (hay.includes(tok)) score += (tok.length >= 2 ? 2 : 1); });
        // 标题直接命中额外加权
        const titleLow = pd.title.toLowerCase();
        tokens.forEach(tok => { if (titleLow.includes(tok)) score += 3; });
        if (isExamplePage(pd)) score *= 0.45;
        if (score > bestScore) { bestScore = score; bestIdx = i; }
      });
      return bestScore >= 4 ? bestIdx : -1;
    }

    function resolveTargetPage(ctrl) {
      const preset = ctrl.dataset.preset || '';
      const bid = ctrl.id || '';
      const label = (ctrl.textContent || '').trim();

      // 0) 页面自定义声明 window.NB_STAGE_SYNC 或按钮 data-nb-page
      if (ctrl.dataset.nbPage !== undefined) {
        const v = ctrl.dataset.nbPage;
        const num = Number(v);
        if (!Number.isNaN(num) && num >= 0 && num < pageDefs.length) return num;
        const bySec = findPageBySectionId(v);
        if (bySec >= 0) return bySec;
      }
      if (window.NB_STAGE_SYNC && typeof window.NB_STAGE_SYNC === 'object') {
        const rule = window.NB_STAGE_SYNC[preset] ?? window.NB_STAGE_SYNC[bid];
        if (typeof rule === 'number') return rule;
        if (typeof rule === 'string') return findPageBySectionId(rule);
        if (typeof rule === 'function') return rule(ctrl, pageDefs);
      }

      // 1) 特殊模式切换按钮 / 精准语义规则（兼容无 data-preset 或跨页情景按钮）
      if (preset === 'mindisp') {
        const vb = Number(document.getElementById('vb')?.value || 5);
        const vw = Number(document.getElementById('vw')?.value || 3);
        return findPageByRegex(vb > vw ? /快船/ : /慢船/);
      }
      if (preset === 'const_seq') {
        const idx = findPageByRegex(/匀速连投/);
        if (idx >= 0) return idx;
      }
      if (preset === 'pmax') {
        const idx = findPageByRegex(/极值|R=r/);
        if (idx >= 0) return idx;
      }
      if (preset === 'p4' && /死结|活结/.test(label)) {
        const idx = findPageByRegex(/杆绳组合|对比/);
        if (idx >= 0) return idx;
      }
      if (preset === 'p3' && /上绳下绳/.test(label)) {
        const idx = findPageByRegex(/四大剪断/);
        if (idx >= 0) return idx;
      }
      if (bid === 'm-slip') return findPageByRegex(/活结模型/);
      if (bid === 'm-fixed') return findPageByRegex(/死结/);
      if (bid === 'b-anim-h' || bid === 'b-anim-d') return findPageByRegex(/变式/);
      if (bid === 'c-aux') return ctrl.checked ? findPageByRegex(/延长线/) : -1;
      if (bid === 'chk-brake') return findPageByRegex(/刹车/);
      if (bid === 'b-hinge') return findPageByRegex(/本质|动杆/);
      if (bid === 'b-fixed') return findPageByRegex(/杆绳组合|对比/);
      if (bid === 'b-mode') {
        // 等量点电荷：点击后读取当前模式文本决定跳异种页还是同种页
        const txt = (document.getElementById('r-mode')?.textContent || document.querySelector('.readout')?.textContent || '');
        if (/同种/.test(txt)) return findPageByRegex(/同种/);
        if (/异种/.test(txt)) return findPageByRegex(/异种/);
      }
      if (bid === 'b-sw') {
        let idx = findPageByRegex(/U\s*恒定|Q\s*恒定/);
        if (idx < 0) idx = findPageByRegex(/含容/);
        if (idx >= 0) return idx;
      }
      if (bid === 'b-gnd') return findPageByRegex(/接地/);
      if (bid === 'btnBurn') return findPageByRegex(/霍曼|变轨/);
      if (bid === 'btn-pos' || bid === 'btn-neg') return findPageByRegex(/两级|加速/);

      // 2) 通用自动匹配：左侧按钮 [data-preset] ↔ 右侧笔记 .demo[data-preset]
      if (preset) {
        const matches = [];
        pageEls.forEach((pg, i) => {
          if (pg.querySelector(`.demo[data-preset="${CSS.escape(preset)}"]`)) matches.push(i);
        });
        if (matches.length > 0) {
          const nonEx = matches.find(i => !isExamplePage(pageDefs[i]));
          return nonEx !== undefined ? nonEx : matches[0];
        }
      }

      // 3) 兜底语义关键词匹配（覆盖未在笔记内放 .demo 按钮的预设与未来新模型）
      if (preset || ctrl.classList.contains('pbtn')) {
        return scoreKeywordMatch(label);
      }

      return -1;
    }

    // 过滤纯播放/视角/重置类工具按钮，仅响应功能/预设/模式切换控件
    const UTILITY_LABEL_RE = /^(?:▶\s*(?:播放|发射|开船|释放|同时释放|自动)|⏸|↺|🎥|📐|✋|🚗|✈️|💣|🧹|矢量|标签|箭头|俯视|斜视|正视|侧视|岸边|复位|重置|恢复|清空|1\.0×|0\.5×|2\.0×|跟随)/;

    function handleStageControl(ctrl, isCheckbox) {
      if (!ctrl) return;
      if (ctrl.closest('.stage-drag-pill')) return;
      if (ctrl.hasAttribute('data-view')) return;

      const hasPreset = ctrl.hasAttribute('data-preset');
      const knownModeId = /^(?:m-slip|m-fixed|b-anim-h|b-anim-d|c-aux|chk-brake|b-hinge|b-fixed|b-mode|b-sw|b-gnd|btnBurn|btn-pos|btn-neg)$/.test(ctrl.id || '');
      if (isCheckbox && !knownModeId) return;
      if (!hasPreset && !knownModeId && !ctrl.classList.contains('pbtn')) return;

      const label = (ctrl.textContent || '').trim();
      if (!hasPreset && !knownModeId && UTILITY_LABEL_RE.test(label)) return;

      // 延后一个微任务/0ms，确保模型自身的点击回调已先更新状态（如 b-mode 切换文字）
      setTimeout(() => {
        const targetIdx = resolveTargetPage(ctrl);
        if (targetIdx >= 0 && targetIdx < pageDefs.length) {
          const changed = goPage(targetIdx, { fromStageSync: true });
          if (changed && onSynced) onSynced(targetIdx);
        }
      }, 0);
    }

    stage.addEventListener('click', e => {
      if (!e.isTrusted) return; // 避免右侧 .demo 联动点击触发回跳
      const btn = e.target.closest('button');
      if (btn && stage.contains(btn)) handleStageControl(btn, false);
    });

    stage.addEventListener('change', e => {
      if (!e.isTrusted) return;
      const inp = e.target.closest('input[type="checkbox"]');
      if (inp && stage.contains(inp)) handleStageControl(inp, true);
    });
  }

  function initPaginationAndFolds(ctx) {
    const { stage, notebook, nbHandle } = ctx;
    const paper = notebook.querySelector('.paper');
    const head = paper?.querySelector('.head');
    const oldToc = paper?.querySelector('.toc');
    const layout = paper?.querySelector('.layout');
    const main = layout?.querySelector('.main');
    const live = layout?.querySelector('.live');
    if (!paper || !head || !layout || !main) return;

    // 1) 把「⠿ 换边」把手放进 .head 右侧
    const dateEl = head.querySelector('.date');
    const headRight = document.createElement('div');
    headRight.className = 'nb-head-right';
    headRight.appendChild(nbHandle);
    if (dateEl) headRight.appendChild(dateEl);
    head.appendChild(headRight);

    // 2) 读取分页配置（优先 window.NB_PAGES，其次内置匹配，兜底每节一页）
    const titleStr = document.title + ' ' + (head.querySelector('h1')?.textContent || '');
    const customPages = Array.isArray(window.NB_PAGES) && window.NB_PAGES.length > 0 ? window.NB_PAGES : null;
    const cfg = customPages ? { pages: customPages } : MODEL_CONFIGS.find(c => titleStr.includes(c.match));
    const allSecs = Array.from(main.querySelectorAll(':scope > section'));
    const pageDefs = cfg
      ? cfg.pages.map(p => ({
          title: p.title,
          secs: p.sections.map(id => main.querySelector('#' + id)).filter(Boolean),
          foldSections: p.foldSections || [],
          foldTables: !!p.foldTables
        })).filter(p => p.secs.length > 0)
      : allSecs.map((s, i) => ({
          title: s.querySelector('h2')?.textContent.replace(/^\d+/, '').trim() || `第 ${i + 1} 页`,
          secs: [s], foldSections: [], foldTables: false
        }));

    // 3) 顶部页签目录栏（替代旧 .toc 锚点）+ 联动跳转微提示
    if (oldToc) oldToc.classList.add('nb-hidden-src');
    const tabBar = document.createElement('div');
    tabBar.className = 'nb-page-tabs';
    paper.insertBefore(tabBar, layout);

    // 4) 将原 .live 升级为统一停靠侧面、可任意拖拽的悬浮便利贴 + 可拖拽最小化按钮
    initSideFloatingSticky(ctx, live);

    // 5) 构建横向单页容器
    const stageEl = document.createElement('div');
    stageEl.className = 'nb-pages-stage';
    const pageEls = [];
    const tabEls = [];

    pageDefs.forEach((pd, idx) => {
      const pg = document.createElement('div');
      pg.className = 'nb-page';
      pg.dataset.page = String(idx);
      pd.secs.forEach(sec => {
        enhanceSectionFolds(sec, pd.foldSections.includes(sec.id), pd.foldTables);
        pg.appendChild(sec);
      });
      stageEl.appendChild(pg);
      pageEls.push(pg);

      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'nb-ptab';
      tb.textContent = `${idx + 1}. ${pd.title}`;
      tb.addEventListener('click', () => goPage(idx));
      tabBar.appendChild(tb);
      tabEls.push(tb);
    });

    const syncPill = document.createElement('span');
    syncPill.className = 'nb-sync-pill';
    tabBar.appendChild(syncPill);

    paper.insertBefore(stageEl, layout);
    layout.classList.add('nb-hidden-src');

    // 6) 底部固定翻页控制栏
    const pager = document.createElement('footer');
    pager.className = 'nb-pager';
    pager.innerHTML = `
      <button type="button" class="pg-btn" id="nb-prev">‹ 上一页</button>
      <div class="pg-mid">
        <span class="pg-info" id="nb-pg-info"></span>
        <div class="pg-dots" id="nb-pg-dots"></div>
      </div>
      <button type="button" class="pg-btn" id="nb-next">下一页 ›</button>
    `;
    paper.appendChild(pager);

    const btnPrev = pager.querySelector('#nb-prev');
    const btnNext = pager.querySelector('#nb-next');
    const pgInfo = pager.querySelector('#nb-pg-info');
    const pgDots = pager.querySelector('#nb-pg-dots');

    const dotEls = pageDefs.map((pd, idx) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'pg-dot';
      d.title = `第 ${idx + 1} 页：${pd.title}`;
      d.addEventListener('click', () => goPage(idx));
      pgDots.appendChild(d);
      return d;
    });

    let curPage = -1;
    let syncTimer = null;
    function goPage(nextIdx, opts = {}) {
      nextIdx = Math.max(0, Math.min(pageEls.length - 1, nextIdx));
      const changed = nextIdx !== curPage;
      const goingBack = curPage >= 0 && nextIdx < curPage;
      curPage = nextIdx;
      pageEls.forEach((pg, i) => {
        pg.classList.toggle('turn-prev', goingBack);
        pg.classList.toggle('active', i === curPage);
        if (i === curPage) pg.scrollTop = 0;
      });
      tabEls.forEach((t, i) => t.classList.toggle('active', i === curPage));
      dotEls.forEach((d, i) => d.classList.toggle('active', i === curPage));
      pgInfo.textContent = `第 ${curPage + 1} / ${pageEls.length} 页 · ${pageDefs[curPage].title}`;
      btnPrev.disabled = curPage === 0;
      btnNext.disabled = curPage === pageEls.length - 1;
      return changed;
    }

    function showSyncPulse(idx) {
      const tb = tabEls[idx];
      if (tb) {
        tb.classList.remove('just-synced');
        void tb.offsetWidth;
        tb.classList.add('just-synced');
      }
      syncPill.textContent = `↪ 已同步：${pageDefs[idx].title}`;
      syncPill.classList.add('show');
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => syncPill.classList.remove('show'), 1800);
    }

    btnPrev.addEventListener('click', () => goPage(curPage - 1));
    btnNext.addEventListener('click', () => goPage(curPage + 1));

    // 支持 PageUp / PageDown 快速翻页
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'PageDown') { e.preventDefault(); goPage(curPage + 1); }
      else if (e.key === 'PageUp') { e.preventDefault(); goPage(curPage - 1); }
    });

    // 绑定「左侧 3D 模型切换功能 → 右侧笔记自动跳页」
    initStageToNotebookSync(stage, pageDefs, pageEls, goPage, showSyncPulse);

    // 暴露轻量 API 供特殊模型按需主动跳页
    window.NB_GO_PAGE = idx => goPage(idx);

    // 若 URL 含锚点（如 #s4），自动翻到包含该 section 的那一页
    const hashId = location.hash.replace('#', '');
    let initIdx = 0;
    if (hashId) {
      const found = pageDefs.findIndex(pd => pd.secs.some(s => s.id === hashId));
      if (found >= 0) initIdx = found;
    }
    goPage(initIdx);
  }

  function boot() {
    const ctx = initDragAndSplit();
    if (ctx) initPaginationAndFolds(ctx);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
