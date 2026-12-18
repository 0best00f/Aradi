/* =====================================================================
   Motion System — GSAP + ScrollTrigger (one engine) + Lenis (smooth scroll)
   Principles
   • Content is never left hidden: reveals start BEFORE elements enter the viewport,
     skip instantly on fast flicks, and a sweeper force-shows anything missed.
   • Natural scrolling is never blocked (touch stays native; modals/chat opt out).
   • Everything degrades: no GSAP → page fully visible; Reduce Motion → no effects.
   ===================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const viewport = document.getElementById('app-viewport');
  if (!viewport) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const CLEAR = 'opacity,transform,translate,scale,rotate';

  /* ------------------------------------------------------------------
     A) DOM-only features (also run when GSAP is missing)
     ------------------------------------------------------------------ */

  // A1. Blur-to-sharp for images that are still loading
  function markImage(img) {
    if (img.dataset.mi) return;
    img.dataset.mi = '1';
    if (img.complete && img.naturalWidth) return;
    img.classList.add('img-loading');
    const done = () => img.classList.remove('img-loading');
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    setTimeout(done, 5000);
  }
  const scanImages = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (node.matches && node.matches('img.post-media-item, img.card-img-zoom')) markImage(node);
    node.querySelectorAll && node.querySelectorAll('img.post-media-item, img.card-img-zoom').forEach(markImage);
  };

  // A2. Let inner scrollers keep native behaviour (Lenis ignores them)
  const PREVENT = '#app-modal-overlay, #chat-full-overlay, #authModal, .ai-cards-scroll, .comments-list, textarea';
  const markPrevent = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (node.matches && node.matches(PREVENT)) node.setAttribute('data-lenis-prevent', '');
    node.querySelectorAll && node.querySelectorAll(PREVENT).forEach(n => n.setAttribute('data-lenis-prevent', ''));
  };
  markPrevent(document.body);

  // A3. Pointer drift of the photo inside its frame (desktop)
  if (finePointer && !reduce) {
    let raf = 0, last = null, ev = null;
    const WRAP = '.media-container, .project-card .overflow-hidden';
    const reset = (w) => { w.style.setProperty('--tx', '0px'); w.style.setProperty('--ty', '0px'); };
    viewport.addEventListener('pointermove', (e) => {
      const w = e.target.closest && e.target.closest(WRAP);
      if (!w) { if (last) { reset(last); last = null; } return; }
      if (last && last !== w) reset(last);
      last = w; ev = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = w.getBoundingClientRect();
        w.style.setProperty('--tx', (((ev.clientX - r.left) / r.width - .5) * -16).toFixed(1) + 'px');
        w.style.setProperty('--ty', (((ev.clientY - r.top) / r.height - .5) * -12).toFixed(1) + 'px');
      });
    }, { passive: true });
    viewport.addEventListener('pointerleave', () => { if (last) { reset(last); last = null; } });
  }

  // A4. Magnetic buttons (desktop only, small radius)
  if (finePointer && !reduce) {
    const MAG = '.gold-button';
    document.addEventListener('pointermove', (e) => {
      const b = e.target.closest && e.target.closest(MAG);
      if (!b) return;
      const r = b.getBoundingClientRect();
      const dx = Math.max(-9, Math.min(9, (e.clientX - (r.left + r.width / 2)) * .22));
      const dy = Math.max(-7, Math.min(7, (e.clientY - (r.top + r.height / 2)) * .22));
      b.classList.add('is-magnet');
      b.style.setProperty('--mx', dx.toFixed(1) + 'px');
      b.style.setProperty('--my', dy.toFixed(1) + 'px');
    }, { passive: true });
    document.addEventListener('pointerout', (e) => {
      const b = e.target.closest && e.target.closest(MAG);
      if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return;
      b.classList.remove('is-magnet');
      b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px');
    });
  }

  // A5. Modal: animate closing (open animation is pure CSS)
  if (!reduce) {
    const overlay = document.getElementById('app-modal-overlay');
    const origClose = window.closeModal, origOpen = window.openModal;
    if (overlay && typeof origClose === 'function') {
      window.closeModal = function () {
        if (overlay.classList.contains('hidden') || overlay.classList.contains('is-closing')) return origClose.apply(this, arguments);
        overlay.classList.add('is-closing');
        const args = arguments, self = this;
        setTimeout(() => {
          if (!overlay.classList.contains('is-closing')) return;   // re-opened meanwhile
          overlay.classList.remove('is-closing');
          origClose.apply(self, args);
        }, 240);
      };
    }
    if (overlay && typeof origOpen === 'function') {
      window.openModal = function () { overlay.classList.remove('is-closing'); return origOpen.apply(this, arguments); };
    }
  }

  // observe dynamic DOM for images / scroll-prevent targets
  new MutationObserver((ms) => ms.forEach(m => m.addedNodes.forEach(n => { scanImages(n); markPrevent(n); })))
    .observe(document.body, { childList: true, subtree: true });
  scanImages(viewport);

  /* ------------------------------------------------------------------
     B) GSAP system
     ------------------------------------------------------------------ */
  if (!hasGsap || reduce) { root.classList.add('motion-off'); return; }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });   // no jumps when mobile URL bar collapses
  gsap.defaults({ overwrite: 'auto' });

  /* B1. Smooth scrolling (Lenis) */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: .92,
      touchMultiplier: 1.2,
      syncTouch: false          // touch keeps the device's native momentum
    });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    const syncLock = () => { if (document.body.style.overflow === 'hidden') lenis.stop(); else lenis.start(); };
    new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    syncLock();
  }
  const toTop = () => { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0); };

  /* B2. Hero — cinematic opening, then parallax */
  const hero = $('.architectural-grid');
  const intro = document.getElementById('intro-screen');
  function whenIntroGone(cb) {
    let fired = false;
    const go = () => { if (fired) return; fired = true; cb(); };
    if (!intro || !document.body.contains(intro)) return go();
    const mo = new MutationObserver(() => { if (!document.body.contains(intro)) { mo.disconnect(); go(); } });
    mo.observe(document.body, { childList: true });
    setTimeout(() => { mo.disconnect(); go(); }, 2600);
  }

  if (hero) {
    const bgWrap = hero.querySelector('.hero-drone-bg') && hero.querySelector('.hero-drone-bg').parentElement;
    const content = hero.querySelector('.relative.z-10');
    const h1 = hero.querySelector('h1');
    const gold = hero.querySelector('.hero-gold-title');
    const parts = {
      logo: hero.querySelector('.hero-logo-standalone'),
      chip: hero.querySelector('.hero-platform-chip'),
      p: hero.querySelector('p'),
      btns: $$('button', hero),
      tiles: $$('.glass-panel.p-3', hero)
    };
    const all = [parts.logo, parts.chip, h1, parts.p].concat(parts.btns, parts.tiles).filter(Boolean);

    // hide NOW (the splash screen is covering the page), reveal after it leaves
    gsap.set(all, { opacity: 0, y: 34 });
    if (parts.logo) gsap.set(parts.logo, { scale: .82, y: 20 });
    if (gold) gsap.set(gold, { opacity: 0, y: 18 });
    gsap.set(hero, { clipPath: 'inset(7% 5% 7% 5% round 38px)' });
    if (bgWrap) gsap.set(bgWrap, { scale: 1.34, transformOrigin: '50% 50%' });

    whenIntroGone(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to(hero, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.7, clearProps: 'clipPath' }, 0)
        .to(bgWrap || {}, { scale: 1.12, duration: 2.6, ease: 'power3.out' }, 0)
        .to(parts.logo || {}, { opacity: 1, y: 0, scale: 1, duration: 1.2 }, .25)
        .to(parts.chip || {}, { opacity: 1, y: 0, duration: 1 }, .45)
        .to(h1 || {}, { opacity: 1, y: 0, duration: 1.2 }, .6)
        .to(gold || {}, { opacity: 1, y: 0, duration: 1.1 }, .85)
        .to(parts.p || {}, { opacity: 1, y: 0, duration: 1 }, 1.0)
        .to(parts.btns, { opacity: 1, y: 0, duration: .9, stagger: .12, clearProps: CLEAR }, 1.15)
        .to(parts.tiles, { opacity: 1, y: 0, duration: .9, stagger: .1, clearProps: CLEAR }, 1.3)
        .set(all.concat(gold ? [gold] : []), { clearProps: CLEAR });

      // animated counters (numbers only, e.g. 2023 / 100%)
      $$('.text-brand-gold', hero).forEach((el) => {
        const txt = el.textContent.trim();
        const m = txt.match(/^(\d{1,4})(%?)$/);
        if (!m) return;
        const end = +m[1], suffix = m[2], start = end > 1000 ? end - 40 : 0;
        const o = { v: start };
        el.textContent = start + suffix;
        gsap.to(o, { v: end, duration: 2.4, delay: 1.45, ease: 'power3.out',
          onUpdate: () => { el.textContent = Math.round(o.v) + suffix; },
          onComplete: () => { el.textContent = txt; } });
      });
    });

    // scroll-linked depth (transform only)
    const trig = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    if (bgWrap) gsap.to(bgWrap, { yPercent: 5, ease: 'none', scrollTrigger: trig });
    if (content) gsap.to(content, { yPercent: -6, ease: 'none', scrollTrigger: trig });
  }

  /* B3. Scroll reveal with stagger (cards, panels, section blocks, headings, images) */
  const CARD = '.app-card, .post-card';
  const REVEAL = [
    '.app-card', '.post-card', '.glass-panel',
    '.view-section > div', '.view-section > section',
    '.view-section h1', '.view-section h2'
  ].join(',');
  const seen = new WeakSet();

  function isWrapper(el) {
    return el.parentElement && el.parentElement.classList.contains('view-section') &&
           !el.matches('.glass-panel, .app-card, .post-card');
  }
  function eligible(el) {
    if (seen.has(el)) return false;
    if (el.closest('.architectural-grid, #app-modal-overlay')) return false;
    if (el.parentElement && el.parentElement.closest('[data-m]')) return false;       // nested in an animated block
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false;  // view not shown yet
    if (isWrapper(el) && el.querySelector(CARD + ', .glass-panel')) return false;     // let its cards animate individually
    return true;
  }

  function show(batch, instant) {
    const list = Array.isArray(batch) ? batch : [batch];
    const done = () => list.forEach(e => { e.dataset.mDone = '1'; });
    if (instant) { gsap.set(list, { opacity: 1, y: 0, scale: 1, clearProps: CLEAR }); done(); return; }
    gsap.to(list, { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'expo.out', stagger: .085,
      clearProps: CLEAR, onComplete: done });
  }

  function revealMedia(img) {
    const wrap = img.parentElement;
    if (!wrap || img.dataset.mr) return;
    img.dataset.mr = '1';
    gsap.set(wrap, { clipPath: 'inset(0 0 100% 0)' });
    gsap.set(img, { scale: 1.22 });
    ScrollTrigger.create({
      trigger: wrap, start: 'top bottom+=6%', once: true,
      onEnter: (self) => {
        const fast = Math.abs(self.getVelocity()) > 1800;
        gsap.to(wrap, { clipPath: 'inset(0 0 0% 0)', duration: fast ? .01 : 1.2, ease: 'expo.out', delay: fast ? 0 : .12, clearProps: 'clipPath' });
        gsap.to(img, { scale: 1, duration: fast ? .01 : 1.6, ease: 'expo.out', delay: fast ? 0 : .12, clearProps: 'transform,scale' });
      }
    });
  }

  function scan(rootEl) {
    const r = rootEl || viewport;
    const found = [];
    if (r.nodeType === 1 && r.matches && r.matches(REVEAL)) found.push(r);
    r.querySelectorAll && r.querySelectorAll(REVEAL).forEach(e => found.push(e));
    const els = [];
    found.forEach((el) => { if (eligible(el)) { seen.add(el); el.dataset.m = '1'; els.push(el); } });
    if (els.length) {
      gsap.set(els, { opacity: 0, y: 44, scale: .972 });
      ScrollTrigger.batch(els, {
        start: 'top bottom+=10%', once: true, batchMax: 6, interval: .06,
        onEnter: (batch, triggers) => show(batch, Math.abs(triggers[0].getVelocity()) > 1800)
      });
    }
    // photo mask reveal
    const imgs = [];
    if (r.matches && r.matches('img.post-media-item, img.card-img-zoom')) imgs.push(r);
    r.querySelectorAll && r.querySelectorAll('img.post-media-item, img.card-img-zoom').forEach(i => imgs.push(i));
    imgs.forEach(i => { if (i.offsetParent) revealMedia(i); });
  }

  // safety net: nothing may stay hidden
  function sweep() {
    const lim = window.innerHeight * 1.08;
    $$('[data-m]:not([data-m-done])', viewport).forEach((el) => {
      if (el.dataset.mDone) return;
      if (!el.offsetParent) return;
      if (el.getBoundingClientRect().top < lim) show(el, true);
    });
  }
  setInterval(sweep, 1200);

  let queued = false; const pend = new Set();
  new MutationObserver((ms) => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) pend.add(n); }));
    if (queued || !pend.size) return;
    queued = true;
    requestAnimationFrame(() => { pend.forEach(scan); pend.clear(); queued = false; ScrollTrigger.refresh(); });
  }).observe(viewport, { childList: true, subtree: true });

  scan(viewport);
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

  /* B4. Page-to-page transitions (+ rescan newly visible view) */
  const origSwitch = window.switchView;
  if (typeof origSwitch === 'function') {
    window.switchView = function (viewId) {
      const run = () => { origSwitch(viewId); toTop(); scan(viewport); };
      if (typeof document.startViewTransition !== 'function' || root.hasAttribute('data-vt')) { run(); return; }
      root.setAttribute('data-vt', '1');
      let t;
      try { t = document.startViewTransition(run); } catch (e) { root.removeAttribute('data-vt'); run(); return; }
      const end = () => { root.removeAttribute('data-vt'); ScrollTrigger.refresh(); };
      t.finished.then(end, end);
    };
  }

  /* B5. Filtering: cards that become visible re-enter with a soft stagger */
  const origFilter = window.filterProperties;
  if (typeof origFilter === 'function') {
    window.filterProperties = function () {
      const cards = $$('#postsFeed .post-card');
      const was = new Map(cards.map(c => [c, c.style.display !== 'none']));
      const out = origFilter.apply(this, arguments);
      const shown = cards.filter(c => c.style.display !== 'none' && was.get(c) === false);
      if (shown.length) {
        gsap.fromTo(shown, { opacity: 0, y: 26, scale: .96 },
          { opacity: 1, y: 0, scale: 1, duration: .75, ease: 'expo.out', stagger: .05, clearProps: CLEAR });
      }
      ScrollTrigger.refresh();
      return out;
    };
  }

  /* B6. Pause infinite CSS animations when off-screen */
  const pauser = new IntersectionObserver((entries) => {
    entries.forEach(e => e.target.classList.toggle(e.target.id === 'radiHeroCarousel' ? 'radi-paused' : 'fx-paused', !e.isIntersecting));
  });
  if (hero) pauser.observe(hero);
  const carousel = document.getElementById('radiHeroCarousel');
  if (carousel) pauser.observe(carousel);
})();
