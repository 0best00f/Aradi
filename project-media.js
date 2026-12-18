/* مدير وسائط المشروع — صور (معاينة/قص/تعديل/ترتيب) + فيديو YouTube + رابط خريطة Google.
   يُستخدم في لوحة الإدارة (admin.html) وفي نافذة تعديل بطاقة المشروع بالموقع العام. */
(function () {
  'use strict';
  const CROPPER_JS = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js';
  const CROPPER_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css';
  const MAX_SIDE = 2400, MAX_FILE = 15 * 1024 * 1024;
  const PLACEHOLDER = 'property-placeholder.svg';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
  const uid = () => Math.random().toString(36).slice(2, 10);

  /* ---------- أدوات الروابط ---------- */
  function ytId(url) {
    try {
      const u = new URL(String(url || '').trim());
      if (!/^https?:$/.test(u.protocol)) return '';
      const h = u.hostname.replace(/^(www|m)\./, '');
      let id = '';
      if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
      else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
        if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
        else { const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/); if (m) id = m[2]; }
      }
      return /^[\w-]{11}$/.test(id) ? id : '';
    } catch (_) { return ''; }
  }
  const ytWatch = (id) => `https://www.youtube.com/watch?v=${id}`;
  const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const ytEmbed = (id, auto) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&modestbranding=1${auto ? '&autoplay=1' : ''}`;

  function safeMap(url) {
    try {
      const u = new URL(String(url || '').trim());
      if (u.protocol !== 'https:') return '';
      const h = u.hostname.toLowerCase();
      const ok = h === 'maps.app.goo.gl' || h === 'maps.google.com' ||
        (h === 'goo.gl' && u.pathname.startsWith('/maps')) ||
        (/^(www\.)?google\.[a-z.]+$/.test(h) && u.pathname.startsWith('/maps'));
      return ok ? u.href : '';
    } catch (_) { return ''; }
  }
  const safeImg = (u) => /^(https?:\/\/|\.{0,2}\/|blob:|data:image\/)/i.test(String(u || '').trim());

  /* ---------- تحميل مكتبة القص عند الحاجة فقط ---------- */
  let cropperPromise = null;
  function loadCropper() {
    if (window.Cropper) return Promise.resolve();
    if (cropperPromise) return cropperPromise;
    cropperPromise = new Promise((resolve, reject) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CROPPER_CSS; document.head.appendChild(l);
      const s = document.createElement('script'); s.src = CROPPER_JS;
      s.onload = () => resolve(); s.onerror = () => { cropperPromise = null; reject(new Error('cropper')); };
      document.head.appendChild(s);
    });
    return cropperPromise;
  }

  /* ---------- تصغير الصورة قبل الرفع ---------- */
  async function downscale(file) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
      if (!blob) return file;
      return new File([blob], (file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } catch (_) { return file; }
  }

  function notify(opts, msg, type) {
    const fn = opts.toast || window.toast || window.showToast;
    if (typeof fn === 'function') fn(msg, type === 'error' ? 'error' : 'success'); else alert(msg);
  }

  /* ---------- المكوّن ---------- */
  function create(root, options) {
    const opts = Object.assign({ bucket: 'property-media', maxImages: 12, maxVideos: 4 }, options || {});
    let items = [], videos = [], mapUrl = '';
    let dragFrom = null;
    const rtl = getComputedStyle(root).direction === 'rtl';
    const ARROW_EARLY = rtl ? '▶' : '◀', ARROW_LATE = rtl ? '◀' : '▶';

    function load(data) {
      data = data || {};
      items = (data.images || []).filter((u) => u && safeImg(u) && !String(u).includes(PLACEHOLDER)).slice(0, opts.maxImages).map((u) => ({ id: uid(), url: String(u) }));
      videos = (data.videos || []).map(ytId).filter(Boolean).slice(0, opts.maxVideos);
      mapUrl = data.map || '';
      render();
    }

    function render() {
      const mapOk = !!safeMap(mapUrl);
      root.innerHTML = `<div class="pm" data-lenis-prevent>
        <div class="pm-sec">
          <div class="pm-head"><span>🖼️ صور المشروع</span><span class="pm-count">${items.length} / ${opts.maxImages}</span></div>
          <div class="pm-drop" data-drop>
            <div class="pm-big">📷</div>
            <div>اسحب الصور وأفلتها هنا، أو اختر من الجهاز</div>
            <button type="button" class="pm-btn pm-primary" data-a="pick">＋ إضافة صور</button>
            <small>تُصغَّر وتُضغط تلقائياً قبل الرفع • يمكنك قصّها وتعديلها بعد الإضافة</small>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden data-file>
          </div>
          <div class="pm-row"><input type="url" placeholder="أو الصق رابط صورة https://..." data-imgurl><button type="button" class="pm-btn" data-a="addurl">إضافة</button></div>
          <div class="pm-grid">${items.length ? items.map(tile).join('') : '<div class="pm-empty">لا توجد صور بعد. أول صورة تصبح الغلاف.</div>'}</div>
        </div>
        <div class="pm-sec">
          <div class="pm-head"><span>▶️ فيديو YouTube</span><span class="pm-count">${videos.length} / ${opts.maxVideos}</span></div>
          <div class="pm-row" style="margin-top:0"><input type="url" placeholder="https://www.youtube.com/watch?v=..." data-yt><button type="button" class="pm-btn" data-a="addyt">إضافة</button></div>
          <div class="pm-grid">${videos.length ? videos.map(vtile).join('') : '<div class="pm-empty">يُعرض الفيديو داخل الموقع نفسه دون مغادرته.</div>'}</div>
        </div>
        <div class="pm-sec">
          <div class="pm-head"><span>📍 موقع المشروع على خرائط Google</span></div>
          <input type="url" placeholder="https://maps.app.goo.gl/..." value="${esc(mapUrl)}" data-map>
          <div class="pm-msg ${mapOk ? 'ok' : mapUrl ? 'bad' : ''}" data-mapmsg>${mapOk ? '✓ رابط صحيح — سيظهر زر «عرض على الخريطة». <a href="' + esc(safeMap(mapUrl)) + '" target="_blank" rel="noopener" style="text-decoration:underline">اختبار</a>' : mapUrl ? 'الرابط غير صالح: استخدم رابط مشاركة من Google Maps.' : 'اتركه فارغاً لإخفاء زر الخريطة.'}</div>
        </div>
      </div>`;
    }
    function tile(it, i) {
      return `<div class="pm-tile" draggable="true" data-i="${i}">
        <button type="button" class="pm-thumb" data-a="prev" data-i="${i}" title="معاينة"><img src="${esc(it.url)}" alt="" loading="lazy">${i === 0 ? '<span class="pm-badge">الغلاف</span>' : ''}${it.file ? '<span class="pm-badge pm-new">جديدة</span>' : ''}</button>
        <div class="pm-acts">
          <button type="button" data-a="early" data-i="${i}" title="تقديم" ${i === 0 ? 'disabled' : ''}>${ARROW_EARLY}</button>
          <button type="button" data-a="edit" data-i="${i}" title="قص وتعديل">✂️</button>
          <button type="button" data-a="cover" data-i="${i}" title="تعيين كغلاف" class="${i === 0 ? 'pm-on' : ''}">★</button>
          <button type="button" data-a="late" data-i="${i}" title="تأخير" ${i === items.length - 1 ? 'disabled' : ''}>${ARROW_LATE}</button>
          <button type="button" class="pm-del" data-a="del" data-i="${i}" title="حذف">✕</button>
        </div></div>`;
    }
    function vtile(id, i) {
      return `<div class="pm-tile"><button type="button" class="pm-thumb" data-a="vprev" data-i="${i}" title="تشغيل"><img src="${ytThumb(id)}" alt="" loading="lazy"><span class="pm-play">▶</span></button>
        <div class="pm-acts"><button type="button" class="pm-del" data-a="vdel" data-i="${i}" title="حذف">✕</button></div></div>`;
    }

    /* ---------- إضافة ---------- */
    async function addFiles(files) {
      for (const f of Array.from(files || [])) {
        if (items.length >= opts.maxImages) { notify(opts, `الحد الأقصى ${opts.maxImages} صورة.`, 'error'); break; }
        if (!f.type.startsWith('image/')) { notify(opts, 'الملف المختار ليس صورة.', 'error'); continue; }
        if (f.size > MAX_FILE) { notify(opts, 'حجم الصورة كبير (أكثر من 15MB).', 'error'); continue; }
        const out = await downscale(f);
        items.push({ id: uid(), file: out, url: URL.createObjectURL(out) });
      }
      render();
    }
    function move(i, j) { if (j < 0 || j >= items.length) return; const [x] = items.splice(i, 1); items.splice(j, 0, x); render(); }

    /* ---------- المعاينة ---------- */
    function lightbox(kind, start) {
      let idx = start;
      const list = kind === 'v' ? videos : items;
      const ov = document.createElement('div'); ov.className = 'pm-lb'; ov.setAttribute('data-lenis-prevent', '');
      const show = () => {
        const body = kind === 'v' ? `<iframe src="${ytEmbed(list[idx], true)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `<img src="${esc(list[idx].url)}" alt="">`;
        ov.innerHTML = `<div class="pm-lb-body">${body}</div><button class="x" type="button">✕</button>${list.length > 1 ? '<button class="p" type="button">›</button><button class="n" type="button">‹</button>' : ''}`;
      };
      const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
      const go = (d) => { idx = (idx + d + list.length) % list.length; show(); };
      const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(-1); if (e.key === 'ArrowLeft') go(1); };
      ov.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.classList.contains('x') || e.target === ov) close(); else if (b?.classList.contains('p')) go(-1); else if (b?.classList.contains('n')) go(1); });
      document.addEventListener('keydown', key); show(); document.body.appendChild(ov);
    }

    /* ---------- محرر القص والتعديل ---------- */
    async function openEditor(i) {
      const it = items[i]; if (!it) return;
      try { await loadCropper(); } catch (_) { return notify(opts, 'تعذر تحميل أداة القص. تحقق من الاتصال بالإنترنت.', 'error'); }
      const ov = document.createElement('div'); ov.className = 'pm-ed'; ov.setAttribute('data-lenis-prevent', ''); ov.setAttribute('role', 'dialog');
      const ratios = [['حر', NaN], ['16:9', 16 / 9], ['4:3', 4 / 3], ['1:1', 1], ['3:4', 3 / 4], ['9:16', 9 / 16]];
      ov.innerHTML = `<div class="pm-ed-top"><b>✂️ تعديل الصورة</b><button class="pm-tool" type="button" data-e="close">✕</button></div>
        <div class="pm-ed-stage"><img alt=""></div>
        <div class="pm-ed-tools">
          <div class="pm-chips">${ratios.map((r, k) => `<button type="button" class="pm-chip ${k === 0 ? 'on' : ''}" data-r="${r[1]}">${r[0]}</button>`).join('')}</div>
          <div class="pm-chips">
            <button type="button" class="pm-tool" data-e="rl">⟲ تدوير</button><button type="button" class="pm-tool" data-e="rr">⟳ تدوير</button>
            <button type="button" class="pm-tool" data-e="fx">⇋ قلب أفقي</button><button type="button" class="pm-tool" data-e="fy">⇅ قلب رأسي</button>
            <button type="button" class="pm-tool" data-e="zi">＋ تكبير</button><button type="button" class="pm-tool" data-e="zo">－ تصغير</button>
            <button type="button" class="pm-tool" data-e="reset">↺ إعادة ضبط</button>${it.orig ? '<button type="button" class="pm-tool" data-e="orig">استرجاع الأصلية</button>' : ''}
          </div>
          ${[['b', 'السطوع'], ['c', 'التباين'], ['s', 'التشبّع']].map(([k, t]) => `<label class="pm-sl"><span>${t}</span><input type="range" min="50" max="150" value="100" data-f="${k}"><em>100</em></label>`).join('')}
        </div>
        <div class="pm-ed-foot"><button type="button" class="pm-btn" data-e="close">إلغاء</button><button type="button" class="pm-btn pm-primary" data-e="apply">✓ تطبيق</button></div>`;
      document.body.appendChild(ov);
      const img = ov.querySelector('img'); let cropper = null, sx = 1, sy = 1; const F = { b: 100, c: 100, s: 100 };
      const setF = () => ov.style.setProperty('--pm-f', `brightness(${F.b}%) contrast(${F.c}%) saturate(${F.s}%)`);
      const close = () => { try { cropper && cropper.destroy(); } catch (_) {} ov.remove(); };
      const start = () => { cropper = new window.Cropper(img, { viewMode: 1, dragMode: 'move', autoCropArea: 1, background: false, guides: true, center: true, highlight: false, toggleDragModeOnDblclick: false, responsive: true }); };
      img.crossOrigin = 'anonymous';
      img.onload = () => { img.onload = null; start(); };
      img.onerror = () => { close(); notify(opts, 'تعذر فتح هذه الصورة للتعديل (المصدر لا يسمح بذلك). ارفعها من الجهاز بدلاً من الرابط.', 'error'); };
      img.src = it.url;

      ov.addEventListener('input', (e) => { const k = e.target.dataset.f; if (!k) return; F[k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; setF(); });
      ov.addEventListener('click', async (e) => {
        const r = e.target.closest('[data-r]');
        if (r && cropper) { ov.querySelectorAll('[data-r]').forEach((b) => b.classList.toggle('on', b === r)); cropper.setAspectRatio(parseFloat(r.dataset.r)); return; }
        const b = e.target.closest('[data-e]'); if (!b || !cropper && b.dataset.e !== 'close') return;
        switch (b.dataset.e) {
          case 'close': close(); break;
          case 'rl': cropper.rotate(-90); break;
          case 'rr': cropper.rotate(90); break;
          case 'fx': cropper.scaleX(sx = -sx); break;
          case 'fy': cropper.scaleY(sy = -sy); break;
          case 'zi': cropper.zoom(0.1); break;
          case 'zo': cropper.zoom(-0.1); break;
          case 'reset': cropper.reset(); sx = sy = 1; F.b = F.c = F.s = 100; ov.querySelectorAll('[data-f]').forEach((x) => { x.value = 100; x.nextElementSibling.textContent = 100; }); setF(); break;
          case 'orig': it.url = it.orig.url; it.file = it.orig.file; it.orig = null; close(); render(); break;
          case 'apply': {
            b.disabled = true;
            try {
              const c = cropper.getCroppedCanvas({ maxWidth: MAX_SIDE, maxHeight: MAX_SIDE, fillColor: '#fff', imageSmoothingQuality: 'high' });
              if (!c) throw new Error('empty');
              if (F.b !== 100 || F.c !== 100 || F.s !== 100) {
                const ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, c.width, c.height), p = d.data, bb = F.b / 100, cc = F.c / 100, ss = F.s / 100;
                for (let k = 0; k < p.length; k += 4) {
                  let R = p[k] * bb, G = p[k + 1] * bb, B = p[k + 2] * bb;
                  R = (R - 128) * cc + 128; G = (G - 128) * cc + 128; B = (B - 128) * cc + 128;
                  const g = 0.299 * R + 0.587 * G + 0.114 * B;
                  p[k] = g + (R - g) * ss; p[k + 1] = g + (G - g) * ss; p[k + 2] = g + (B - g) * ss;
                }
                ctx.putImageData(d, 0, 0);
              }
              const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
              if (!blob) throw new Error('blob');
              if (!it.orig) it.orig = { url: it.url, file: it.file };
              it.file = new File([blob], 'edited-' + uid() + '.jpg', { type: 'image/jpeg' });
              it.url = URL.createObjectURL(it.file);
              close(); render();
            } catch (err) { b.disabled = false; notify(opts, 'تعذر حفظ التعديل على هذه الصورة. جرّب رفعها من الجهاز.', 'error'); }
          }
        }
      });
    }

    /* ---------- الأحداث ---------- */
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b || !root.contains(b)) return;
      const i = +b.dataset.i;
      switch (b.dataset.a) {
        case 'pick': root.querySelector('[data-file]').click(); break;
        case 'addurl': {
          const inp = root.querySelector('[data-imgurl]'); const v = inp.value.trim();
          if (!/^https?:\/\//i.test(v)) return notify(opts, 'الصق رابط صورة يبدأ بـ https://', 'error');
          if (items.length >= opts.maxImages) return notify(opts, `الحد الأقصى ${opts.maxImages} صورة.`, 'error');
          items.push({ id: uid(), url: v }); render(); break;
        }
        case 'prev': lightbox('i', i); break;
        case 'edit': openEditor(i); break;
        case 'cover': if (i > 0) move(i, 0); break;
        case 'early': move(i, i - 1); break;
        case 'late': move(i, i + 1); break;
        case 'del': items.splice(i, 1); render(); break;
        case 'addyt': {
          const inp = root.querySelector('[data-yt]'); const id = ytId(inp.value);
          if (!id) return notify(opts, 'رابط YouTube غير صالح.', 'error');
          if (videos.includes(id)) return notify(opts, 'هذا الفيديو مضاف مسبقاً.', 'error');
          if (videos.length >= opts.maxVideos) return notify(opts, `الحد الأقصى ${opts.maxVideos} فيديوهات.`, 'error');
          videos.push(id); render(); break;
        }
        case 'vprev': lightbox('v', i); break;
        case 'vdel': videos.splice(i, 1); render(); break;
      }
    });
    root.addEventListener('change', (e) => { if (e.target.matches('[data-file]')) { addFiles(e.target.files); e.target.value = ''; } });
    root.addEventListener('input', (e) => {
      if (!e.target.matches('[data-map]')) return;
      mapUrl = e.target.value.trim(); const ok = safeMap(mapUrl); const m = root.querySelector('[data-mapmsg]');
      m.className = 'pm-msg ' + (ok ? 'ok' : mapUrl ? 'bad' : '');
      m.innerHTML = ok ? '✓ رابط صحيح — سيظهر زر «عرض على الخريطة». <a href="' + esc(ok) + '" target="_blank" rel="noopener" style="text-decoration:underline">اختبار</a>' : mapUrl ? 'الرابط غير صالح: استخدم رابط مشاركة من Google Maps.' : 'اتركه فارغاً لإخفاء زر الخريطة.';
    });
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-imgurl],[data-yt]')) { e.preventDefault(); e.target.nextElementSibling.click(); } });
    // سحب وإفلات الملفات + إعادة ترتيب البطاقات بالسحب
    root.addEventListener('dragover', (e) => { const d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('over'); } else if (dragFrom !== null) { const t = e.target.closest('.pm-tile[data-i]'); if (t) { e.preventDefault(); } } });
    root.addEventListener('dragleave', (e) => { e.target.closest?.('[data-drop]')?.classList.remove('over'); });
    root.addEventListener('drop', (e) => {
      const d = e.target.closest('[data-drop]');
      if (d) { e.preventDefault(); d.classList.remove('over'); addFiles(e.dataTransfer.files); return; }
      const t = e.target.closest('.pm-tile[data-i]');
      if (t && dragFrom !== null) { e.preventDefault(); const to = +t.dataset.i, from = dragFrom; dragFrom = null; move(from, to); }
    });
    root.addEventListener('dragstart', (e) => { const t = e.target.closest?.('.pm-tile[data-i]'); if (t) { dragFrom = +t.dataset.i; t.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'pm'); } catch (_) {} } });
    root.addEventListener('dragend', () => { dragFrom = null; root.querySelectorAll('.drag').forEach((x) => x.classList.remove('drag')); });

    /* ---------- النتيجة النهائية ---------- */
    function validate() {
      if (mapUrl && !safeMap(mapUrl)) return 'رابط خريطة Google غير صالح.';
      const pending = root.querySelector('[data-yt]')?.value.trim();
      if (pending && !ytId(pending)) return 'رابط YouTube المكتوب لم يُضف بعد أو غير صالح.';
      return '';
    }
    async function resolve(onProgress) {
      const total = items.filter((x) => x.file).length; let done = 0; const urls = [];
      for (const it of items) {
        if (it.file) {
          const path = `projects/${Date.now()}-${uid()}.jpg`;
          const { error } = await opts.client.storage.from(opts.bucket).upload(path, it.file, { cacheControl: '31536000', upsert: false, contentType: it.file.type || 'image/jpeg' });
          if (error) throw new Error('upload');
          const { data } = opts.client.storage.from(opts.bucket).getPublicUrl(path);
          it.url = data.publicUrl; it.file = null; it.orig = null; done++;
          if (onProgress) onProgress(done, total);
        }
        urls.push(it.url);
      }
      return { image_urls: urls, video_urls: videos.map(ytWatch), map_url: safeMap(mapUrl) || null };
    }

    load(opts);
    return { load, validate, resolve };
  }

  window.ProjectMedia = { create, util: { ytId, ytWatch, ytThumb, ytEmbed, safeMap } };
})();
