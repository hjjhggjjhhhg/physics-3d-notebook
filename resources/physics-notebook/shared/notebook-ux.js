/* =====================================================================
   高中物理 3D 笔记本 · 统一交互增强引擎（零依赖，兼容 file://）
   功能：
   1. 拖拽改变「3D 模型 ↔ 方格笔记」左右位置（拖把手越过中线 / 点⇄互换）
      + 拖动中间金属装订脊自由调整左右分栏宽度（30% ~ 70%，记忆偏好）
   2. 方格笔记横向翻页（告别上下滚页），按物理逻辑自包含分页防来回翻页
   3. 常驻顶部可折叠「实时数据 & 便利贴」抽屉 + 页内小块折叠按钮
   ===================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'phys_nb_layout_v1';

  /* 5 个模型量身定制的防来回翻页方案（每页自包含：文+图+公式+演示同页！） */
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

  /* ===============================================================
     模块一：拖拽交换「3D 模型 ↔ 方格笔记」+ 拖动装订脊调整分栏宽度
     =============================================================== */
  function initDragAndSplit() {
    const app = document.getElementById('app');
    const stage = document.getElementById('stage');
    const notebook = document.getElementById('notebook');
    const binding = document.getElementById('binding');
    if (!app || !stage || !notebook || !binding) return;

    const pref = loadLayoutPref();

    function applyLayout() {
      app.classList.toggle('swapped', pref.swapped);
      app.style.setProperty('--split', pref.split.toFixed(1) + '%');
      // 触发各子页 resize 回调（如有监听 window resize）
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
        // 判断当前源面板是在左边还是右边
        const srcIsLeft = sourceKind === 'stage' ? !pref.swapped
                        : sourceKind === 'notebook' ? pref.swapped
                        : (e.clientX < midX ? false : true); // spine 往任一侧拖 > 90px 都可触发

        let targetSide; // 'left' | 'right'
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

    // 绑定装订脊圆钮（点一下或拖一下均可换边）
    bindSwapDrag(spineBtn, 'spine', true);

    // 3D 舞台顶部轻巧「⠿ 拖动换位」小把手
    const stageHandle = document.createElement('div');
    stageHandle.className = 'drag-pill stage-drag-pill';
    stageHandle.title = '按住向右/左拖动即可与方格笔记互换位置，点击也可直接换边';
    stageHandle.textContent = '⠿ 拖动模型换边';
    stage.appendChild(stageHandle);
    bindSwapDrag(stageHandle, 'stage', true);

    // 笔记头部「⠿ 拖动换边」小把手（稍后插入 .head 右侧）
    const nbHandle = document.createElement('div');
    nbHandle.className = 'drag-pill nb-drag-pill';
    nbHandle.title = '按住向左/右拖动即可与 3D 模型互换位置，点击也可直接换边';
    nbHandle.textContent = '⠿ 换边';
    bindSwapDrag(nbHandle, 'notebook', true);

    return { nbHandle };
  }

  /* ===============================================================
     模块二：笔记本横向翻页 + 常驻可折叠便利贴抽屉 + 小模块折叠按钮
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
    // 1) 例题 .ex：保留题干 .q 与演示按钮 .demo 在外，把 .ans 解答收进折叠卡！
    sec.querySelectorAll('.ex').forEach((ex, i) => {
      const answers = Array.from(ex.querySelectorAll('p.ans'));
      if (!answers.length) return;
      // 如果例题有多小问（如 (1)/(2)），把每组解答折叠起来
      const firstAns = answers[0];
      const holder = document.createElement('span');
      firstAns.parentNode.insertBefore(holder, firstAns);
      // 收集本 ex 内所有解答段落（保持对应顺序：如果 (1) 和 (2) 分开写，逐个折叠！）
      holder.remove();
      answers.forEach((ansP, idx) => {
        const tag = answers.length > 1 ? `💡 查看第 (${idx + 1}) 问解答` : '💡 查看例题解答过程';
        const parent = ansP.parentNode;
        const fold = createFold(tag, [], { open: false });
        parent.insertBefore(fold, ansP);
        fold.querySelector('.nb-fold-body').appendChild(ansP);
      });
    });

    // 2) 易错清单 ul.check：收入醒目的红框折叠抽屉，但红笔总结口诀 p.redpen 留在外头！
    sec.querySelectorAll('ul.check').forEach(ul => {
      const count = ul.querySelectorAll('li').length;
      const parent = ul.parentNode;
      // 如果前面紧挨着一个专门的“易错清单”小标题 h2，把它融入 summary 文字并隐藏重复 h2
      let prevH2 = ul.previousElementSibling;
      let titleText = `⚠️ 易错避坑清单（共 ${count} 条高频坑）`;
      if (prevH2 && prevH2.tagName === 'H2' && /易错/.test(prevH2.textContent)) {
        prevH2.style.display = 'none';
      }
      const fold = createFold(titleText, [], { warn: true, open: false });
      parent.insertBefore(fold, ul);
      fold.querySelector('.nb-fold-body').appendChild(ul);
    });

    // 3) 静态对比附表（绝不折叠传送带核心动态表 table.seg！）
    if (foldTables) {
      sec.querySelectorAll('table.cmp:not(.seg)').forEach(tbl => {
        const fold = createFold('📋 展开完整对比表', [], { open: false });
        tbl.parentNode.insertBefore(fold, tbl);
        fold.querySelector('.nb-fold-body').appendChild(tbl);
      });
    }

    // 4) 同页中标记为 foldSections 的次级小节：把整节主体收成一个干净的小折叠卡片，
    //    保留标题和任何实时动态代入框(.tip) / 演示按钮(.demo) 可直达！
    if (foldSelf) {
      const h2 = sec.querySelector(':scope > h2');
      const titleTxt = h2 ? h2.textContent.replace(/^\d+/, '').trim() : '展开本节详解';
      const children = Array.from(sec.children).filter(c => c !== h2);
      // 保留 .tip（实时代入条）和 .demo（一键演示按钮）在折叠外，随时可见可点！
      const keepOutside = children.filter(c => c.classList.contains('tip') || c.classList.contains('demo'));
      const foldInside = children.filter(c => !keepOutside.includes(c));
      if (foldInside.length > 0) {
        const fold = createFold(`📖 ${titleTxt}（点击展开公式与推导）`, foldInside, { open: false });
        if (h2) h2.style.display = 'none';
        sec.prepend(fold);
      }
    }
  }

  function initPaginationAndFolds(nbHandle) {
    const paper = document.querySelector('#notebook .paper');
    const head = paper?.querySelector('.head');
    const oldToc = paper?.querySelector('.toc');
    const layout = paper?.querySelector('.layout');
    const main = layout?.querySelector('.main');
    const live = layout?.querySelector('.live');
    if (!paper || !head || !layout || !main) return;

    // 1) 把「⠿ 换边」把手优雅放进 .head 右侧
    const dateEl = head.querySelector('.date');
    const headRight = document.createElement('div');
    headRight.className = 'nb-head-right';
    headRight.appendChild(nbHandle);
    if (dateEl) headRight.appendChild(dateEl);
    head.appendChild(headRight);

    // 2) 优先读取页面声明的 window.NB_PAGES，其次按标题匹配内置方案，兜底每节一页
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

    // 3) 顶部页签目录栏（替代旧 .toc 锚点）
    if (oldToc) oldToc.classList.add('nb-hidden-src');
    const tabBar = document.createElement('div');
    tabBar.className = 'nb-page-tabs';
    paper.insertBefore(tabBar, layout);

    // 4) 常驻可折叠「📌 实时数据 & 便利贴」抽屉（移动原 .live 保留全部动态绑定！）
    const dock = document.createElement('div');
    dock.className = 'nb-sticky-dock';
    dock.innerHTML = `
      <div class="nb-dock-bar" role="button" tabindex="0" aria-expanded="false">
        <span class="nb-dock-summary">📌 实时数据便利贴（随左侧 3D 联动）</span>
        <span class="nb-dock-toggle">📌 展开便利贴 ▾</span>
      </div>
      <div class="nb-dock-body"></div>
    `;
    const dockBar = dock.querySelector('.nb-dock-bar');
    const dockSummary = dock.querySelector('.nb-dock-summary');
    const dockToggle = dock.querySelector('.nb-dock-toggle');
    const dockBody = dock.querySelector('.nb-dock-body');
    if (live) {
      dockBody.appendChild(live);
      paper.insertBefore(dock, layout);

      function toggleDock(force) {
        const open = typeof force === 'boolean' ? force : !dock.classList.contains('open');
        dock.classList.toggle('open', open);
        dockBar.setAttribute('aria-expanded', String(open));
        dockToggle.textContent = open ? '📌 收起便利贴 ▴' : '📌 展开便利贴 ▾';
      }
      dockBar.addEventListener('click', () => toggleDock());
      dockBar.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDock(); }
      });
      // 点页面正文其它区域自动收起悬浮便利贴抽屉
      paper.addEventListener('click', e => {
        if (dock.classList.contains('open') && !dock.contains(e.target)) toggleDock(false);
      });

      // 自动从第一张便利贴的 .kv 提取前 3 个关键实时数值显示在折叠摘要条上！
      function refreshDockSummary() {
        const kv = live.querySelector('.kv');
        if (!kv) return;
        const spans = Array.from(kv.children);
        const pairs = [];
        for (let i = 0; i + 1 < spans.length && pairs.length < 3; i += 2) {
          const k = spans[i].textContent.trim().replace(/\s*\(.*?\)/g, '');
          const v = spans[i + 1].textContent.trim();
          if (k && v) pairs.push(`${k}: <b>${v}</b>`);
        }
        const statusTxt = live.querySelector('.status')?.textContent?.trim();
        dockSummary.innerHTML = '📌 ' + pairs.join(' · ') + (statusTxt && pairs.length < 3 ? ` · ${statusTxt}` : '');
      }
      refreshDockSummary();
      let sumTimer = null;
      const obs = new MutationObserver(() => {
        if (sumTimer) return;
        sumTimer = setTimeout(() => { sumTimer = null; refreshDockSummary(); }, 140);
      });
      obs.observe(live, { childList: true, subtree: true, characterData: true });
    }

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

    let curPage = 0;
    function goPage(nextIdx) {
      nextIdx = Math.max(0, Math.min(pageEls.length - 1, nextIdx));
      const goingBack = nextIdx < curPage;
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
      // 翻页时收起悬浮便利贴抽屉，视野清爽
      dock.classList.remove('open');
      dockToggle.textContent = '📌 展开便利贴 ▾';
    }

    btnPrev.addEventListener('click', () => goPage(curPage - 1));
    btnNext.addEventListener('click', () => goPage(curPage + 1));

    // 支持 PageUp / PageDown 快速翻页（不与飞机投弹的左右方向键冲突）
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'PageDown') { e.preventDefault(); goPage(curPage + 1); }
      else if (e.key === 'PageUp') { e.preventDefault(); goPage(curPage - 1); }
    });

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
    const handles = initDragAndSplit();
    if (handles) initPaginationAndFolds(handles.nbHandle);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
