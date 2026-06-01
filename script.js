/* ============================================================
   MENGJINYUAN OS · v0.9 demo · 交互脚本
   - 主页默认无聚焦：除非用户操作（hover / 键盘），否则不显示选中
   - 鼠标移出卡带行 → 清空选中
   - 当前选中预览栏：空状态 ↔ 主题色高亮
   - 多页面 + 返回时不重播开机动画
   ============================================================ */

(() => {
  'use strict';

  const CART_URLS = {
    'game-experience': 'game-experience.html',
    'ai-pipeline':     'ai-pipeline.html',
    'pacoo':           'pacoo.html',
    'mewmate':         'mewmate.html',
    'inovance':        'inovance.html',
    'going-deeper':    'going-deeper.html',
    'about':           'about.html',
    'contact':         'contact.html',
  };
  const CART_ORDER = ['game-experience', 'ai-pipeline', 'pacoo', 'mewmate', 'inovance', 'going-deeper'];

  const CART_INFO = {
    'game-experience': { name: '卡带 01 · 游戏体验概览',     desc: '17 款游戏的深度交互拆解 · 含动森 455h+、黑神话 100h 等' },
    'ai-pipeline':     { name: '卡带 02 · AI 驱动工作流',    desc: '重构 AI-Figma 工作流 · Spec-Driven + ProtoGen + MCP' },
    'pacoo':           { name: '卡带 03 · Pacoo',           desc: '模块化爬宠生态空间设计品牌 · 团队项目 · 负责交互设计' },
    'mewmate':         { name: '卡带 04 · MewMate',         desc: '基于家庭场景的智能猫咪陪伴照护助手 · 学院收藏作品' },
    'inovance':        { name: '卡带 05 · 汇川 INOVANCE',    desc: '"AI+"品牌与展会体验研究报告 · ToB · 应用峰终定律' },
    'going-deeper':    { name: '卡带 06 · 其他项目',         desc: 'iF Award 2022 · 任天堂展馆 · 手绘工业设计 · 平面' },
    'about':           { name: '系统 · 关于我',              desc: '角色信息：游戏体验设计师 · 蒙津源' },
    'contact':         { name: '系统 · 联系方式',            desc: '联机存档：微信 · 邮箱 · GitHub · 简历下载' },
  };

  const EMPTY_STATE = {
    label: '▸ 待机',
    name:  '—— 请选择卡带 ——',
    desc:  '鼠标悬停查看 · ← → 选择 · A / Enter 进入',
  };

  // ---- 元素引用 -------------------------------------------------
  const $body        = document.body;
  const $boot        = document.getElementById('boot');
  const $cartRow     = document.getElementById('cart-row');
  const $preview     = document.getElementById('preview');
  const $previewLabel = document.getElementById('preview-label');
  const $previewName = document.getElementById('preview-name');
  const $previewDesc = document.getElementById('preview-desc');
  const $muteBtn     = document.getElementById('mute-toggle');
  const $crtToggle   = document.getElementById('crt-toggle');     // 已移除，留 null 兼容
  const $crtOverlay  = document.getElementById('crt-overlay');
  const $toast       = document.getElementById('toast');

  const PAGE_MODE    = $body.dataset.page || 'home';
  const CURRENT_CART = $body.dataset.cart || '';

  // ---- 状态 ----------------------------------------------------
  let selectedIndex = -1;          // -1 = 没有任何卡带被选中（默认空态）
  let isMuted = localStorage.getItem('mjy_sfx_muted') === '1';
  let isBooted = !$boot;
  let isNavigating = false;

  // 已开机过 → 跳过 boot 动画
  if ($boot && sessionStorage.getItem('mjy_booted') === '1') {
    isBooted = true;
    $boot.remove();
  }

  // ---- 初始化 --------------------------------------------------
  applyMute();

  if (PAGE_MODE === 'home') initHome();
  if (PAGE_MODE === 'detail') initDetail();

  document.addEventListener('keydown', (e) => {
    if (!isBooted) { bootDone(); return; }
    if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
    if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') {
      if (PAGE_MODE === 'detail') {
        navigate('index.html', null, { skipFlash: true });
      } else {
        hideToast();
      }
      return;
    }
    if (PAGE_MODE === 'home')   handleHomeKey(e);
    if (PAGE_MODE === 'detail') handleDetailKey(e);
  });

  // ─────────────────────────────────────────────────────────────
  // HOME · 主菜单
  // ─────────────────────────────────────────────────────────────
  function initHome() {
    if (!$cartRow) return;
    const carts = Array.from($cartRow.querySelectorAll('.cart'));

    // 关键：默认不选中任何卡带，显示空态
    deselectAll();

    // 鼠标 hover 卡带 → 选中
    carts.forEach((cart, idx) => {
      cart.addEventListener('mouseenter', () => {
        if (selectedIndex !== idx) {
          selectCart(idx);
          playSfx('blip');
        }
      });
      cart.addEventListener('click', () => enterCart(idx));
    });

    // 鼠标移出整片卡带行 → 清空选中
    $cartRow.addEventListener('mouseleave', () => {
      deselectAll();
    });

    // 系统小卡带（关于 / 联机）
    document.querySelectorAll('.sys-cart').forEach((sc) => {
      if (sc.id === 'crt-toggle') return;
      sc.addEventListener('mouseenter', () => playSfx('blip'));
      sc.addEventListener('click', () => {
        const slug = sc.dataset.slug;
        const theme = getComputedStyle(sc).getPropertyValue('--theme').trim();
        navigate(CART_URLS[slug] || 'index.html', theme);
      });
    });

    // 关键的内部函数闭包 ------------------------
    function selectCart(idx) {
      if (idx < 0 || idx >= carts.length) return deselectAll();
      selectedIndex = idx;
      carts.forEach((c, i) => c.classList.toggle('is-selected', i === idx));

      const slug = carts[idx].dataset.slug;
      const theme = carts[idx].dataset.theme;
      const info = CART_INFO[slug];
      if (info) {
        if ($previewLabel) $previewLabel.textContent = '▸ 当前选中';
        if ($previewName)  $previewName.textContent  = info.name;
        if ($previewDesc)  $previewDesc.textContent  = info.desc;
      }
      if ($preview) {
        $preview.classList.add('is-active');
        $preview.dataset.theme = theme || '';
      }
    }
    function deselectAll() {
      selectedIndex = -1;
      carts.forEach((c) => c.classList.remove('is-selected'));
      if ($previewLabel) $previewLabel.textContent = EMPTY_STATE.label;
      if ($previewName)  $previewName.textContent  = EMPTY_STATE.name;
      if ($previewDesc)  $previewDesc.textContent  = EMPTY_STATE.desc;
      if ($preview) {
        $preview.classList.remove('is-active');
        $preview.removeAttribute('data-theme');
      }
    }
    function enterCart(idx) {
      const cart = carts[idx];
      const slug = cart.dataset.slug;
      const theme = getComputedStyle(cart).getPropertyValue('--theme').trim();
      navigate(CART_URLS[slug] || 'index.html', theme);
    }

    // 暴露给键盘 handler
    handleHomeKey._select = selectCart;
    handleHomeKey._deselect = deselectAll;
    handleHomeKey._enter  = enterCart;
    handleHomeKey._count  = () => carts.length;
  }

  function handleHomeKey(e) {
    const count = handleHomeKey._count ? handleHomeKey._count() : 0;
    if (!count) return;
    switch (e.key) {
      case 'ArrowRight':
      case 'd': case 'D':
        e.preventDefault();
        // 从空态开始 → 选中第 0 张；否则向右移
        handleHomeKey._select(selectedIndex < 0 ? 0 : (selectedIndex + 1) % count);
        playSfx('blip');
        break;
      case 'ArrowLeft':
        e.preventDefault();
        handleHomeKey._select(selectedIndex < 0 ? count - 1 : (selectedIndex - 1 + count) % count);
        playSfx('blip');
        break;
      case 'a': case 'A':
      case 'Enter':
      case ' ':
        // 空态时按 A → 选中第一张作为提示，再按一次才进入
        if (selectedIndex < 0) {
          e.preventDefault();
          handleHomeKey._select(0);
          playSfx('blip');
        } else {
          e.preventDefault();
          handleHomeKey._enter(selectedIndex);
        }
        break;
      case 'Tab':
        playSfx('blip');
        break;
    }
  }

  // ─────────────────────────────────────────────────────────────
  // DETAIL
  // ─────────────────────────────────────────────────────────────
  function initDetail() {
    document.querySelectorAll('a[data-nav]').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const href = a.getAttribute('href');
        const isHomeBtn = a.dataset.nav === 'home' || href === 'index.html';
        navigate(href, null, { skipFlash: isHomeBtn });
      });
      a.addEventListener('mouseenter', () => playSfx('blip'));
    });

    document.querySelectorAll('.statusbar a, .logo').forEach(a => {
      if (!a.getAttribute('href') || a.getAttribute('href').startsWith('#')) return;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const href = a.getAttribute('href');
        navigate(href, null, { skipFlash: href === 'index.html' });
      });
    });
  }

  function handleDetailKey(e) {
    const currentIdx = CART_ORDER.indexOf(CURRENT_CART);
    switch (e.key) {
      case 'ArrowRight':
      case 'd': case 'D': {
        e.preventDefault();
        if (currentIdx === -1) return;
        const nextSlug = CART_ORDER[(currentIdx + 1) % CART_ORDER.length];
        navigate(CART_URLS[nextSlug]);
        break;
      }
      case 'ArrowLeft': {
        e.preventDefault();
        if (currentIdx === -1) return;
        const prevSlug = CART_ORDER[(currentIdx - 1 + CART_ORDER.length) % CART_ORDER.length];
        navigate(CART_URLS[prevSlug]);
        break;
      }
      case 'a': case 'A':
      case 'Enter':
        if (document.activeElement && document.activeElement.tagName === 'A') return;
        e.preventDefault();
        navigate('index.html', null, { skipFlash: true });
        break;
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 共用：导航 / CRT 过渡
  // ─────────────────────────────────────────────────────────────
  // 跳转目标页 → 主题色 映射（让 CRT 闪屏使用目标页的主题色）
  const NAV_THEME_BY_FILE = {
    'index.html':           '#d4ff3a',  // home 主题（lime）
    'game-experience.html': '#ff2e88',  // 粉
    'ai-pipeline.html':     '#00e5ff',  // 青
    'pacoo.html':           '#3dd673',  // 绿
    'mewmate.html':         '#ffb13a',  // 琥珀
    'inovance.html':        '#5c8cff',  // 蓝
    'going-deeper.html':    '#c77dff',  // 紫
    'about.html':           '#d4ff3a',  // lime
    'contact.html':         '#f5f5f5',  // 白
  };

  function navigate(href, themeColor, options = {}) {
    if (isNavigating || !href) return;
    isNavigating = true;

    // 把 CRT 线颜色切到「目标页」主题色（在 body 上设 inline 变量，覆盖 selector 的优先级）
    const fileName = href.split('/').pop().split('?')[0].split('#')[0] || 'index.html';
    const targetColor = NAV_THEME_BY_FILE[fileName] || NAV_THEME_BY_FILE['index.html'];
    document.body.style.setProperty('--page-theme', targetColor);

    // 所有跳转都播放统一的 CRT 闪屏（颜色 = 目标页主题色）
    playSfx('ding');
    flashCrt();
    setTimeout(() => { window.location.href = href; }, 380);
  }

  function flashCrt() {
    if (!$crtOverlay) return;
    $crtOverlay.classList.remove('is-flashing');
    void $crtOverlay.offsetWidth;
    $crtOverlay.classList.add('is-flashing');
    setTimeout(() => $crtOverlay.classList.remove('is-flashing'), 640);
  }

  // ─────────────────────────────────────────────────────────────
  // BOOT
  // ─────────────────────────────────────────────────────────────
  function bootDone() {
    if (isBooted) return;
    isBooted = true;
    sessionStorage.setItem('mjy_booted', '1');
    if (!$boot) return;
    $boot.classList.add('is-leaving');
    setTimeout(() => $boot.remove(), 420);
    playSfx('boot');
  }
  if ($boot) {
    setTimeout(() => $boot.addEventListener('click', bootDone), 1400);
  }

  // ─────────────────────────────────────────────────────────────
  // MUTE
  // ─────────────────────────────────────────────────────────────
  function toggleMute() {
    isMuted = !isMuted;
    localStorage.setItem('mjy_sfx_muted', isMuted ? '1' : '0');
    applyMute();
    if (!isMuted) playSfx('blip');
  }
  function applyMute() {
    if (!$muteBtn) return;
    $muteBtn.textContent = isMuted ? '🔇' : '🔊';
    $muteBtn.setAttribute('aria-pressed', String(isMuted));
  }
  if ($muteBtn) $muteBtn.addEventListener('click', toggleMute);

  // ─────────────────────────────────────────────────────────────
  // TOAST
  // ─────────────────────────────────────────────────────────────
  let toastTimer = 0;
  function showToast(text, themeColor) {
    if (!$toast) return;
    $toast.textContent = text;
    if (themeColor) $toast.style.setProperty('--theme', themeColor);
    $toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 1800);
  }
  function hideToast() { if ($toast) $toast.classList.remove('is-show'); }

  // ─────────────────────────────────────────────────────────────
  // SFX
  // ─────────────────────────────────────────────────────────────
  let audioCtx = null;
  function getCtx() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    return audioCtx;
  }
  function beep(freq, dur, type = 'square', gain = 0.04) {
    if (isMuted) return;
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur + 0.02);
  }
  function playSfx(name) {
    switch (name) {
      case 'blip':  beep(880, 0.04, 'square', 0.03); break;
      case 'ding':  beep(660, 0.06, 'square', 0.04); setTimeout(() => beep(1320, 0.10, 'square', 0.04), 70); break;
      case 'back':  beep(440, 0.08, 'square', 0.04); break;
      case 'boot':  beep(523, 0.08, 'square', 0.04); setTimeout(() => beep(659, 0.08, 'square', 0.04), 100); setTimeout(() => beep(784, 0.14, 'square', 0.05), 200); break;
      case 'error': beep(220, 0.16, 'sawtooth', 0.04); break;
    }
  }
  ['click', 'keydown', 'touchstart'].forEach(evt => {
    window.addEventListener(evt, () => {
      const ctx = getCtx();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    }, { once: true });
  });

})();

/* ============================================================
   v3.0 全局补丁：顶部 sticky nav + 图片大图模态框
   ============================================================ */
(() => {
  'use strict';

  // ─── 1. 顶部 nav 自动收起 ───────────────────────────────
  const body = document.body;
  let lastY = window.pageYOffset;
  let ticking = false;
  const HIDE_THRESHOLD = 80;   // 滚动超过这个值才允许隐藏
  const JITTER = 4;            // 抖动阈值

  // 增加一个不可见的"顶部悬浮检测区"
  const hoverZone = document.createElement('div');
  hoverZone.className = 'nav-hover-zone';
  body.appendChild(hoverZone);

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.pageYOffset;
      if (y < HIDE_THRESHOLD) {
        body.classList.remove('nav-hidden');
      } else if (y > lastY + JITTER) {
        body.classList.add('nav-hidden');
      } else if (y < lastY - JITTER) {
        body.classList.remove('nav-hidden');
      }
      lastY = y;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // 鼠标进入顶部 64px 区域 → 显示 nav
  hoverZone.addEventListener('mouseenter', () => {
    body.classList.remove('nav-hidden');
  });
  // 触屏：触摸顶部也显示
  hoverZone.addEventListener('touchstart', () => {
    body.classList.remove('nav-hidden');
  }, { passive: true });

  // ─── 2. 图片点击 → 大图模态框 ──────────────────────────
  let lightbox, lightboxImg, lightboxClose;

  function ensureLightbox() {
    if (lightbox) return;
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.id = 'lightbox';
    lightbox.innerHTML = `
      <button class="lightbox__close" aria-label="关闭" type="button">✕</button>
      <img class="lightbox__img" alt="" />
    `;
    body.appendChild(lightbox);
    lightboxImg = lightbox.querySelector('.lightbox__img');
    lightboxClose = lightbox.querySelector('.lightbox__close');

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    lightboxImg.addEventListener('click', (e) => e.stopPropagation());
  }

  function openLightbox(src, alt) {
    ensureLightbox();
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    lightbox.classList.add('is-open');
    body.classList.add('lightbox-open');
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    body.classList.remove('lightbox-open');
  }

  // 绑定可点击图片：仅对详情页 .detail-img 启用大图模态框；视窗里的 .shot 不再启用
  document.querySelectorAll('.detail-img img').forEach(img => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => openLightbox(img.currentSrc || img.src, img.alt));
  });

  // Esc 关闭
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('is-open')) {
      closeLightbox();
    }
  });

  // ─── 3. 页面加载入场动画已废弃 ─────────────────────────
  // （改为：所有跳转动画在出发页面 navigate() 时播放，颜色 = 目标页主题色）

  // ─── 3.5 TYPEWRITER · 通用打字机组件 ───────────────────
  // 用法（HTML）：
  //   <span data-typewriter data-speed="90" data-autoplay="true">
  //     <b class="hi">Hi！</b><span>我是 蒙津源</span>
  //   </span>
  // 属性：
  //   data-speed     number  每字间隔 ms，默认 90
  //   data-autoplay  bool    加载后是否自动从头播放，默认 true
  //   data-trigger   string  值变化时重新播放（用 MutationObserver 监听）
  //   data-delay     number  开始前延迟 ms（默认 0）
  // 事件：
  //   元素会派发 'typewriter:done'（CustomEvent），可监听
  // 编程接口：
  //   const tw = el._typewriter; tw.play(); tw.stop();
  (function initTypewriter() {
    // 把 originalHTML 按字符 count 截取，同时保留所有嵌套元素的样式
    function buildPartial(originalHtml, count) {
      const tpl = document.createElement('template');
      tpl.innerHTML = originalHtml;
      const root = tpl.content;
      let remaining = count;
      function walk(node) {
        if (node.nodeType === 3) { // Text
          const t = node.textContent;
          if (t.length <= remaining) {
            remaining -= t.length;
          } else {
            node.textContent = t.slice(0, Math.max(0, remaining));
            remaining = 0;
          }
          return;
        }
        // Element
        const kids = Array.from(node.childNodes);
        const toRemove = [];
        for (const c of kids) {
          if (remaining <= 0) {
            toRemove.push(c);
          } else {
            walk(c);
          }
        }
        toRemove.forEach(c => c.parentNode && c.parentNode.removeChild(c));
      }
      const topKids = Array.from(root.childNodes);
      const remove = [];
      for (const c of topKids) {
        if (remaining <= 0) remove.push(c);
        else walk(c);
      }
      remove.forEach(c => c.parentNode && c.parentNode.removeChild(c));
      const out = document.createElement('div');
      out.appendChild(root.cloneNode(true));
      return out.innerHTML;
    }

    function createTypewriter(el) {
      const opts = {
        speed:    Math.max(1, parseInt(el.dataset.speed || '90', 10)),
        autoplay: el.dataset.autoplay !== 'false',
        delay:    Math.max(0, parseInt(el.dataset.delay || '0', 10))
      };
      const originalHtml = el.innerHTML;
      const fullText = el.textContent;
      const len = fullText.length;

      let i = 0;
      let timer = null;
      let started = false;

      function clear() {
        if (timer) { clearTimeout(timer); timer = null; }
      }
      function render() {
        el.innerHTML = buildPartial(originalHtml, i);
      }
      function tick() {
        if (i >= len) {
          el.innerHTML = originalHtml; // 收尾恢复完整结构
          el.classList.add('is-done');
          el.dispatchEvent(new CustomEvent('typewriter:done', { bubbles: true }));
          return;
        }
        i++;
        render();
        timer = setTimeout(tick, opts.speed);
      }
      function play() {
        clear();
        el.classList.remove('is-done');
        i = 0;
        render();
        started = true;
        if (opts.delay > 0) {
          timer = setTimeout(tick, opts.delay);
        } else {
          tick();
        }
      }
      function stop() { clear(); }

      const api = { play, stop, get progress() { return len ? i / len : 0; } };
      el._typewriter = api;

      // 初始：清空显示，等播放
      i = 0;
      el.innerHTML = '';

      if (opts.autoplay) play();

      // trigger 监听：data-trigger 属性变化时重新播放
      const obs = new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === 'attributes' && m.attributeName === 'data-trigger') {
            play();
            return;
          }
        }
      });
      obs.observe(el, { attributes: true, attributeFilter: ['data-trigger'] });

      return api;
    }

    // 暴露给页面（可手动 new、可直接读取已绑定实例）
    window.Typewriter = {
      bind: createTypewriter,
      auto() {
        document.querySelectorAll('[data-typewriter]:not([data-typewriter-bound])')
          .forEach(el => {
            el.setAttribute('data-typewriter-bound', '');
            createTypewriter(el);
          });
      }
    };

    // 自动绑定页面上的全部 [data-typewriter]
    window.Typewriter.auto();
  })();

  // ─── 3.6 PAGE JUMP · 顶/底跳转按钮（卡带 2-6 详情页） ──
  // 行为：未到底部时显示「到达底部」；到达底部时图标旋转 180° 变成「回顶部」。
  (function initPageJump() {
    const btn = document.getElementById('page-jump');
    if (!btn) return;
    const img = btn.querySelector('img');

    function isAtBottom() {
      const doc = document.documentElement;
      return (window.scrollY + window.innerHeight) >= (doc.scrollHeight - 8);
    }
    function update() {
      // 页面短到无需滚动 → 直接隐藏
      const canScroll = document.documentElement.scrollHeight > window.innerHeight + 40;
      btn.classList.toggle('is-ready', canScroll);
      btn.classList.toggle('is-flipped', isAtBottom());
      btn.setAttribute('aria-label', isAtBottom() ? '回到顶部' : '到达底部');
      if (img) img.setAttribute('alt', isAtBottom() ? '回到顶部' : '到达底部');
    }
    btn.addEventListener('click', () => {
      if (isAtBottom()) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
      }
    });
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  // ─── 4. SCROLL CAROUSEL · hover + wheel 横滑（卡带 06 etc.） ───
  // 行为：鼠标悬浮在 .scroll-carousel__window 上时，滚轮触发横滑；
  //       滑到最后一张 / 第一张之外的方向时，把事件交还浏览器，页面继续上下滚；
  //       离开 window，滚轮即恢复页面默认滚动。
  (function initScrollCarousels() {
    const carousels = document.querySelectorAll('.scroll-carousel');
    if (!carousels.length) return;

    // 每滚一像素，progress 推进的量；值越小越"重"。400 = 滚 ~400px 切一张。
    const PX_PER_STEP = 380;

    carousels.forEach(carousel => {
      const win = carousel.querySelector('.scroll-carousel__window');
      const track = carousel.querySelector('.scroll-carousel__track');
      const slides = carousel.querySelectorAll('.scroll-carousel__slide');
      const dots = carousel.querySelectorAll('.scroll-carousel__dot');
      if (!win || !track) return;

      const count = Math.max(1, parseInt(carousel.dataset.count || '1', 10));
      if (count <= 1) return;

      let progress = 0; // 0..1
      const maxSteps = count - 1;
      // slide 宽度 = 70% window；窗口中心位置 = 50%
      // 居中第 N 张：tx = 50 - (N * 70 + 35) = 15 - 70 * N（单位：% of window/track）
      const SLIDE_W = 70;       // % of window
      const CENTER_OFFSET = (100 - SLIDE_W) / 2; // = 15

      function render() {
        const continuousIdx = progress * maxSteps;
        const tx = CENTER_OFFSET - SLIDE_W * continuousIdx;
        track.style.transform = 'translate3d(' + tx.toFixed(3) + '%, 0, 0)';

        const idx = Math.round(continuousIdx);
        slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
        carousel.classList.toggle('is-done', progress > 0.02);
      }

      win.addEventListener('wheel', (e) => {
        const delta = e.deltaY;
        // 已到末张继续下滚 → 把事件交还，页面正常下滚
        if (delta > 0 && progress >= 1) return;
        // 已到首张继续上滚 → 交还，页面正常上滚
        if (delta < 0 && progress <= 0) return;

        e.preventDefault();
        const step = delta / PX_PER_STEP / maxSteps;
        progress = Math.max(0, Math.min(1, progress + step));
        render();
      }, { passive: false });

      // 初始化首帧
      render();
    });
  })();

})();
