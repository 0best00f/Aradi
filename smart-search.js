/* البحث الذكي للمشاريع: فهم لغة طبيعية عربية (مدينة، حالة، طوابق، دفعة، مساحة، تسليم) + بحث نصي متسامح مع الأخطاء. يعمل محلياً دون خادم. */
(function () {
  'use strict';
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])));
  const AR = '٠١٢٣٤٥٦٧٨٩';
  // appData معرّف بـ const في ملف آخر (ليس خاصية على window) لذلك نصل إليه بالاسم مباشرة.
  const projectsList = () => { try { return Array.isArray(appData.projects) ? appData.projects : []; } catch (_) { return []; } };

  function norm(s) {
    return String(s ?? '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[٠-٩]/g, (d) => AR.indexOf(d))
      .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1')
      .replace(/\$/g, ' دولار ')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/(\d+(?:\.\d+)?)\s*(?:الف|الاف|k)(?![a-z\u0600-\u06FF])/g, (m, n) => String(Math.round(parseFloat(n) * 1000)))
      .replace(/[،؛؟?!:;«»"“”()\[\]\-–—_\\/|]/g, ' ')
      .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  const strip = (w) => (w.length > 4 && w.startsWith('ال') ? w.slice(2) : w);
  function lev1(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  }
  const SYN = {
    مصعد: ['مصعد', 'اسانسير', 'اصنصير', 'مصاعد'], درج: ['درج', 'سلالم'], انترفون: ['انترفون', 'اينترفون'],
    مرخص: ['مرخص', 'ترخيص', 'رخصه'], طابو: ['طابو', 'اخضر'], تقسيط: ['تقسيط', 'قسط', 'اقساط', 'دفعات'], قسط: ['تقسيط', 'قسط', 'اقساط'],
    فوائد: ['فوائد', 'ربا'], حجر: ['حجر', 'تلبيس'], كهرباء: ['كهرباء', 'كهربا'], ماء: ['ماء', 'مياه', 'ميه'], محامي: ['محامي', 'محاميه', 'محام'],
    رخيص: ['مخفض', 'مخفضه'], مخفض: ['مخفض', 'مخفضه']
  };
  Object.keys(SYN).forEach((k) => SYN[k].forEach((a) => { if (!SYN[a]) SYN[a] = SYN[k]; }));
  const STOP = new Set('في من الي الى على عن مع او و ب ل لي لو ابي ابغي اريد بدي بدنا ابحث بحث دور لقي اعطني اعرض اظهر اظهرلي مشروع مشاريع شقه شقق عقار عقارات مطلوب فيه يكون هل ما هو هي كل كم مناسب جيد افضل حاله ان انا عندي فيها ذو ذات التي الذي هذا هاي هاد راضي محتسب عرفه شركه الراضي المحتسب'.split(' '));
  const CMP_MAX = 'اقل من|اقل|تحت|دون|حتي|لا يزيد عن|لا تزيد عن|الي حد|اقصي|بحدود|max';
  const CMP_MIN = 'اكبر من|اوسع من|اكثر من|اكثر|اعلي من|فوق|يزيد عن|تزيد عن|على الاقل|لا يقل عن|لا تقل عن|min';
  const opOf = (w) => (w ? (new RegExp('^(?:' + CMP_MAX + ')$').test(w) ? 'le' : 'ge') : 'eq');
  const cmp = (v, op, n) => (v == null ? false : op === 'le' ? v <= n : op === 'ge' ? v >= n : v === n);
  const opTxt = { le: '≤ ', ge: '≥ ', eq: '' };

  /* ---------- استخراج حقول المشروع ---------- */
  function info(p) {
    if (p.__si) return p.__si;
    const pay = norm(p.payment);
    let m = pay.match(/دفعه اولي(?:ه)?\s*(?:فقط\s*)?(?:دولار\s*)?(\d+)/) || pay.match(/(\d+)\s*دولار\s*دفعه اولي/);
    const firstPay = m ? parseInt(m[1], 10) : null;
    const land = (norm(p.landArea).match(/\d+/) || [null])[0];
    const apt = (norm(p.apartmentAreas).match(/\d+/g) || []).map(Number);
    const dm = norm(p.delivery);
    const dn = dm.match(/(\d+)\s*(?:اشهر|شهر)/);
    const delivMonths = dn ? parseInt(dn[1], 10) : /سنه|عام/.test(dm) ? 12 : null;
    const hay = norm([p.title, p.location, p.city, p.status, p.type, p.directions, p.delivery, p.price, p.payment, (p.features || []).join(' '), p.legal, p.team, p.companyLocation].join(' '));
    const words = hay.split(' ').filter(Boolean).map(strip);
    const titleW = norm(p.title + ' ' + p.city).split(' ').map(strip);
    const locW = norm(p.location + ' ' + p.city).split(' ').map(strip);
    return (p.__si = { firstPay, land: land ? +land : null, apt, delivMonths, words, titleW, locW, floors: Number(p.floors || 0), city: norm(p.city), place: norm(p.title + ' ' + p.location), status: norm(p.status), sold: p.available === false || norm(p.status).includes('بيع بالكامل') });
  }
  const wMatch = (tok, w) => /^\d+$/.test(tok) ? w === tok : w === tok || (tok.length >= 3 && w.startsWith(tok)) || (w.length >= 4 && tok.length > w.length && tok.startsWith(w)) || (tok.length >= 4 && lev1(tok, w));
  function tokScore(tok, words, titleW, locW) {
    const alts = (SYN[tok] || [tok]).map(strip);
    let best = 0;
    for (const a of alts) {
      if (titleW.some((w) => wMatch(a, w))) best = Math.max(best, 3);
      else if (locW.some((w) => wMatch(a, w))) best = Math.max(best, 2);
      else if (words.some((w) => wMatch(a, w))) best = Math.max(best, 1);
    }
    return best;
  }

  /* ---------- تحليل الجملة ---------- */
  function parse(raw, projects) {
    let q = ' ' + norm(raw) + ' ';
    const filters = []; let sort = null;
    const take = (re, fn) => { q = q.replace(re, (...a) => { fn(a); return ' '; }); };
    const cm = '(?:(' + CMP_MAX + '|' + CMP_MIN + ')\\s+)?';

    take(new RegExp('\\s' + cm + '(?:(\\d+)\\s*(?:طوابق|طابق|ادوار|دور|طبقات)|(?:طوابق|طابق|ادوار)\\s+(\\d+))(?=\\s)'), (a) => {
      const n = +(a[2] || a[3]), op = opOf(a[1]);
      filters.push({ k: 'floors', icon: '🏢', label: `${opTxt[op]}${n} طوابق`, test: (p) => cmp(info(p).floors, op, n) });
    });
    take(new RegExp('\\s' + cm + '(?:دفعه اولي(?:ه)?|مقدم|دفعه)\\s*(?:(' + CMP_MAX + '|' + CMP_MIN + ')\\s+)?(?:دولار\\s*)?(\\d+)(?:\\s*دولار)?(?=\\s)'), (a) => {
      const n = +a[3], op = opOf(a[1] || a[2]);
      filters.push({ k: 'pay', icon: '💵', label: `دفعة أولى ${opTxt[op]}${n.toLocaleString('en')}$`, test: (p) => cmp(info(p).firstPay, op, n) });
    });
    take(new RegExp('\\s' + cm + '(\\d+)\\s*دولار(?=\\s)'), (a) => {
      const n = +a[2], op = opOf(a[1]);
      filters.push({ k: 'pay', icon: '💵', label: `دفعة أولى ${opTxt[op]}${n.toLocaleString('en')}$`, test: (p) => cmp(info(p).firstPay, op, n) });
    });
    take(/\sتسليم\s*(?:بعد|خلال|في)?\s*(\d+)\s*(?:اشهر|شهر)(?=\s)/, (a) => {
      const n = +a[1]; filters.push({ k: 'deliv', icon: '⏱️', label: `تسليم بعد ${n} أشهر`, test: (p) => info(p).delivMonths === n });
    });
    take(/\sتسليم\s*(?:بعد|خلال|في)?\s*(?:سنه|عام)(?=\s)/, () => {
      filters.push({ k: 'deliv', icon: '⏱️', label: 'تسليم بعد سنة', test: (p) => info(p).delivMonths === 12 });
    });
    take(new RegExp('\\s' + cm + '(?:مساحه\\s*)?(?:ارض|قطعه)\\s*(?:مساحه\\s*)?(?:(' + CMP_MAX + '|' + CMP_MIN + ')\\s+)?(\\d+)\\s*(?:متر|م2|م)?(?=\\s)'), (a) => {
      const n = +a[3], op = opOf(a[1] || a[2]);
      filters.push({ k: 'land', icon: '📐', label: `أرض ${opTxt[op]}${n}م`, test: (p) => cmp(info(p).land, op, n) });
    });
    take(new RegExp('\\s' + cm + '(?:شقه|شقق)\\s*(?:مساحه\\s*)?(\\d+)\\s*(?:متر|م2|م)?(?=\\s)'), (a) => {
      const n = +a[2], op = opOf(a[1]);
      filters.push({ k: 'apt', icon: '🏠', label: `شقة ${opTxt[op]}${n}م`, test: (p) => info(p).apt.some((x) => cmp(x, op, n)) });
    });
    take(new RegExp('\\s' + cm + '(\\d+)\\s*(?:متر|م2)(?=\\s)'), (a) => {
      const n = +a[2], op = opOf(a[1]);
      filters.push({ k: 'area', icon: '📐', label: `مساحة ${opTxt[op]}${n}م`, test: (p) => cmp(info(p).land, op, n) || info(p).apt.some((x) => cmp(x, op, n)) });
    });

    take(/\s(?:قيد الانشاء|تحت الانشاء|جاري البناء|جاري الانشاء|تحت التنفيذ|قيد التنفيذ)(?=\s)/, () => filters.push({ k: 'status', icon: '🏗️', label: 'قيد الإنشاء', test: (p) => info(p).status.includes('قيد الانشاء') }));
    take(/\s(?:مرحله\s*)?(?:تلبيس(?: الحجر)?|الاكساء|مرحله الحجر)(?=\s)/, () => filters.push({ k: 'status', icon: '🧱', label: 'مرحلة تلبيس الحجر', test: (p) => info(p).status.includes('تلبيس') }));
    take(/\s(?:تم البيع بالكامل|بيع بالكامل|مباع\S*|منتهي\S*|مكتمل البيع)(?=\s)/, () => filters.push({ k: 'sold', icon: '🔒', label: 'مباع بالكامل', test: (p) => info(p).sold }));
    take(/\s(?:متاح\S*|متوفر\S*|للحجز|للبيع|غير مباع\S*|فيه شقق)(?=\s)/, () => filters.push({ k: 'avail', icon: '✅', label: 'متاح للاستفسار', test: (p) => !info(p).sold }));

    if (/\s(?:ارخص|الارخص|اقل سعرا|اقل دفعه)(?=\s)/.test(q)) { sort = { label: 'الأقل دفعة أولى', fn: (a, b) => (info(a).firstPay ?? 1e12) - (info(b).firstPay ?? 1e12) }; q = q.replace(/\s(?:ارخص|الارخص|اقل سعرا|اقل دفعه)(?=\s)/, ' '); }
    else if (/\s(?:اكبر|الاكبر|اوسع|الاوسع)(?=\s)/.test(q)) { sort = { label: 'الأكبر مساحة', fn: (a, b) => (info(b).land ?? 0) - (info(a).land ?? 0) }; q = q.replace(/\s(?:اكبر|الاكبر|اوسع|الاوسع)(?=\s)/, ' '); }

    // المدن من البيانات نفسها
    const cities = [...new Set((projects || []).map((p) => norm(p.city)).filter(Boolean))].sort((a, b) => b.length - a.length);
    for (const c of cities) {
      const cc = strip(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('\\s(?:في|ب|ل)?(?:ال)?' + cc + '(?=\\s)');
      if (re.test(q)) {
        q = q.replace(re, ' ');
        const label = (projects.find((p) => norm(p.city) === c) || {}).city || c;
        filters.push({ k: 'city', icon: '📍', label, test: (p) => info(p).city === c || (' ' + info(p).place + ' ').includes(' ' + c + ' ') });
      }
    }
    const tokens = q.split(' ').filter((t) => t && !STOP.has(t) && (t.length >= 2 || /^\d+$/.test(t))).map(strip);
    return { filters, tokens, sort, empty: !filters.length && !tokens.length };
  }

  /* ---------- التنفيذ ---------- */
  function run(parsed, list, noRelax) {
    let pool = list.filter((p) => parsed.filters.every((f) => f.test(p)));
    let approx = false, res;
    const score = (p, need) => {
      const I = info(p); let s = 0, hit = 0;
      parsed.tokens.forEach((t) => { const v = tokScore(t, I.words, I.titleW, I.locW); if (v) { hit++; s += v; } });
      return hit >= need ? s : -1;
    };
    if (!parsed.tokens.length) res = pool.map((p) => ({ p, s: 0 }));
    else {
      res = pool.map((p) => ({ p, s: score(p, parsed.tokens.length) })).filter((r) => r.s >= 0);
      if (!res.length && parsed.tokens.length > 1) { res = pool.map((p) => ({ p, s: score(p, 1) })).filter((r) => r.s >= 0); approx = res.length > 0; }
    }
    res.sort((a, b) => b.s - a.s);
    if (parsed.sort) res.sort((a, b) => parsed.sort.fn(a.p, b.p));
    let relax = [];
    if (!res.length && !noRelax) {
      relax = parsed.filters.map((f, i) => {
        const rest = { ...parsed, filters: parsed.filters.filter((_, j) => j !== i) };
        return { f, n: run(rest, list, true).list.length, rest };
      }).filter((r) => r.n > 0);
    }
    return { list: res.map((r) => r.p), approx, relax };
  }

  /* ---------- فلاتر يدوية (القوائم داخل الحوار) ---------- */
  function manual(list) {
    const v = (id) => document.getElementById(id)?.value || '';
    const loc = v('project-filter-location'), st = v('project-filter-status'), fl = v('project-filter-floors'), pay = v('project-filter-payment');
    return list.filter((p) => (!loc || p.city === loc) && (!st || p.status === st) && (!fl || String(p.floors) === fl) && (!pay || (p.payment || '').includes(pay)));
  }
  function results(query) {
    const all = projectsList();
    const base = manual(all);
    const parsed = parse(query, all);
    if (parsed.empty) return { list: base, parsed, approx: false, relax: [] };
    return Object.assign(run(parsed, base), { parsed });
  }

  /* ---------- الاقتراحات أثناء الكتابة (مثل جوجل) — مبنية من بيانات المشاريع الفعلية فقط ---------- */
  let vocabKey = '', vocabList = [];
  function vocab() {
    const all = projectsList();
    const key = all.map((p) => p.id + '|' + p.title + '|' + p.status + '|' + p.floors + '|' + p.payment + '|' + p.location).join('~');
    if (key === vocabKey) return vocabList;
    const map = new Map();
    const add = (t, w) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length < 2) return; const n = norm(t); if (!n) return; const o = map.get(n); if (!o || o.w < w) map.set(n, { t, n, w }); };
    all.forEach((p) => {
      const I = info(p);
      add(p.title, 5); add(p.city, 6); if (p.city) add('مشروع ' + p.city, 4);
      String(p.location || '').split(/[،,\-–]/).forEach((x) => { if (x.trim().length >= 3) add(x, 3); });
      add(p.status, 4); if (p.floors) add(p.floors + ' طوابق', 3);
      if (p.city && p.status) add(p.city + ' ' + p.status, 4);
      if (p.city && p.floors) add(p.city + ' ' + p.floors + ' طوابق', 3);
      if (I.firstPay) add('دفعة أولى أقل من ' + I.firstPay + '$', 2);
      if (p.delivery) add('تسليم ' + p.delivery, 2);
      if (I.land) add('أرض ' + I.land + ' متر', 2);
      I.apt.forEach((a) => add('شقة ' + a + ' متر', 2));
      (p.features || []).forEach((f) => add(f, 2));
      if (/دون فوائد/.test(p.payment || '')) add('تقسيط دون فوائد', 3); else if (/تقسيط/.test(p.payment || '')) add('تقسيط', 3);
      add(I.sold ? 'مباع بالكامل' : 'متاح للحجز', 3);
    });
    if (all.length > 1) { add('أرخص مشروع', 1); add('أكبر مساحة', 1); }
    vocabKey = key; vocabList = [...map.values()];
    return vocabList;
  }
  function suggest(q) {
    const nq = norm(q); if (!nq) return [];
    const qt = nq.split(' ');
    const ranked = [];
    for (const c of vocab()) {
      const cw = c.n.split(' '); let score = 0, ok = true;
      qt.forEach((t, i) => {
        const last = i === qt.length - 1, ts = strip(t); let best = -1;
        cw.forEach((w, j) => {
          const ws = strip(w);
          if (w.startsWith(t) || ws.startsWith(ts)) best = Math.max(best, j === 0 && i === 0 ? 3 : 2);
          else if (t.length >= 3 && (last ? lev1(ts, ws.slice(0, ts.length)) : lev1(ts, ws))) best = Math.max(best, 1);
        });
        if (best < 0) ok = false; score += best;
      });
      if (!ok) continue;
      if (c.n.startsWith(nq)) score += 3;
      if (c.n === nq) score -= 6;
      ranked.push({ c, score: score + c.w * 0.3 });
    }
    ranked.sort((a, b) => b.score - a.score);
    const out = [];
    for (const r of ranked.slice(0, 14)) {
      const n = results(r.c.t).list.length;
      if (n > 0) out.push({ t: r.c.t, n });
      if (out.length >= 7) break;
    }
    return out;
  }

  /* ---------- الواجهة ---------- */
  const S = { committed: '', ov: null, mode: 'results', idx: -1, sugs: [] };
  const recent = () => { try { return JSON.parse(localStorage.getItem('alradhi-smart-recent') || '[]'); } catch (_) { return []; } };
  const saveRecent = (q) => { q = q.trim(); if (!q) return; try { localStorage.setItem('alradhi-smart-recent', JSON.stringify([q, ...recent().filter((x) => x !== q)].slice(0, 5))); } catch (_) {} };

  function chipsHtml(parsed) {
    return parsed.filters.map((f) => `<span class="smart-chip">${f.icon} ${esc(f.label)}</span>`).join('') + parsed.tokens.map((t) => `<span class="smart-chip txt">🔎 ${esc(t)}</span>`).join('');
  }
  function renderActive() {
    const bar = document.getElementById('smart-bar-text'), act = document.getElementById('smart-active');
    if (bar) { bar.textContent = S.committed || 'ابحث بذكاء عن مشروع...'; bar.classList.toggle('has', !!S.committed); }
    if (!act) return;
    if (!S.committed) { act.innerHTML = ''; act.classList.add('hidden'); return; }
    const parsed = parse(S.committed, projectsList());
    act.classList.remove('hidden');
    act.innerHTML = chipsHtml(parsed) + `<button type="button" class="smart-chip sug" onclick="SmartSearch.clear()">✕ مسح البحث</button>`;
  }

  // الفلاتر تظهر مباشرة تحت خانة البحث، وخياراتها تؤخذ من المشاريع الفعلية.
  function selectsHtml() {
    const all = projectsList();
    const uniq = (f) => [...new Set(all.map(f).filter((x) => x !== '' && x != null))];
    const keep = (id) => document.getElementById(id)?.value || '';
    const sel = { l: keep('project-filter-location'), s: keep('project-filter-status'), f: keep('project-filter-floors'), p: keep('project-filter-payment') };
    const opt = (arr, v, label, fmt) => `<option value="">${label}</option>` + arr.map((x) => `<option value="${esc(x)}" ${String(x) === v ? 'selected' : ''}>${esc(fmt ? fmt(x) : x)}</option>`).join('');
    return `<div><label>الموقع</label><select id="project-filter-location" onchange="SmartSearch.refresh()">${opt(uniq((p) => p.city), sel.l, 'كل المواقع')}</select></div>
      <div><label>حالة المشروع</label><select id="project-filter-status" onchange="SmartSearch.refresh()">${opt(uniq((p) => p.status), sel.s, 'كل الحالات')}</select></div>
      <div><label>عدد الطوابق</label><select id="project-filter-floors" onchange="SmartSearch.refresh()">${opt(uniq((p) => String(p.floors)).sort((a, b) => a - b), sel.f, 'كل الطوابق', (x) => x + ' طوابق')}</select></div>
      <div><label>طريقة الدفع</label><select id="project-filter-payment" onchange="SmartSearch.refresh()">${opt(['تقسيط', 'دفعة أولى', 'دون فوائد'], sel.p, 'كل طرق الدفع')}</select></div>`;
  }
  const FILTER_IDS = ['location', 'status', 'floors', 'payment'];
  const resetSelects = () => FILTER_IDS.forEach((k) => { const s = document.getElementById('project-filter-' + k); if (s) s.value = ''; });

  function open() {
    if (S.ov) return;
    const ov = document.createElement('div'); ov.className = 'ss-ov'; ov.setAttribute('data-lenis-prevent', ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'البحث الذكي');
    ov.innerHTML = `<div class="ss-panel" onclick="event.stopPropagation()">
      <div class="ss-head"><b>✨ البحث الذكي عن المشاريع</b><button type="button" class="ss-x" aria-label="إغلاق" data-c="close">✕</button></div>
      <div class="ss-box"><span>🔍</span><input id="ss-input" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اسم المشروع أو المنطقة أو الشروط..." value="${esc(S.committed)}"><button type="button" data-c="erase" aria-label="مسح">⌫</button></div>
      <div class="ss-man"><div class="g" id="ss-filters">${selectsHtml()}</div></div>
      <div class="ss-body" id="ss-body"></div>
      <div class="ss-foot"><button type="button" data-c="clear">مسح الكل</button><button type="button" class="go" data-c="go" id="ss-go">عرض النتائج</button></div></div>`;
    document.body.appendChild(ov); document.body.style.overflow = 'hidden'; S.ov = ov;
    // الكيبورد يغطي أسفل الشاشة: نضبط الحوار على المساحة المرئية فقط حتى تبقى الاقتراحات ظاهرة فوقه.
    const vv = window.visualViewport;
    S.fit = () => { if (!vv || !S.ov) return; ov.style.top = vv.offsetTop + 'px'; ov.style.height = vv.height + 'px'; ov.style.bottom = 'auto'; };
    if (vv) { vv.addEventListener('resize', S.fit); vv.addEventListener('scroll', S.fit); S.fit(); }
    const inp = ov.querySelector('#ss-input'); let t;
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.mode = inp.value.trim() ? 'typing' : 'results'; S.idx = -1; refresh(); }, 60); });
    inp.addEventListener('keydown', (e) => {
      const n = S.sugs.length;
      if (S.mode === 'typing' && n && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); S.idx = (S.idx + (e.key === 'ArrowDown' ? 1 : -1) + n + 1) % (n + 1) - (0); if (S.idx >= n) S.idx = -1; paintActive(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (S.mode === 'typing' && S.idx >= 0 && S.sugs[S.idx]) inp.value = S.sugs[S.idx].t; apply(); }
    });
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]');
      if (!b) { if (e.target === ov) close(); return; }
      const c = b.dataset.c;
      if (c === 'close') close(); else if (c === 'go') apply();
      else if (c === 'erase') { inp.value = ''; S.mode = 'results'; inp.focus(); refresh(); }
      else if (c === 'clear') { inp.value = ''; S.mode = 'results'; resetSelects(); refresh(); }
      else if (c === 'sug') { inp.value = b.dataset.q; apply(); }
      else if (c === 'fill') { inp.value = b.dataset.q + ' '; S.mode = 'typing'; S.idx = -1; refresh(); inp.focus(); }
      else if (c === 'lit') apply();
      else if (c === 'relax') { inp.value = b.dataset.q; S.mode = 'results'; refresh(); }
      else if (c === 'open') { const id = b.dataset.id; saveRecent(inp.value); S.committed = inp.value.trim(); close(); renderActive(); filterAndShow(); if (typeof openProjectDetails === 'function') openProjectDetails(isNaN(+id) ? id : +id); }
    });
    document.addEventListener('keydown', escKey);
    S.mode = 'results'; refresh(); inp.focus();
  }
  const escKey = (e) => { if (e.key === 'Escape') close(); };
  function close() { if (!S.ov) return; if (window.visualViewport && S.fit) { visualViewport.removeEventListener('resize', S.fit); visualViewport.removeEventListener('scroll', S.fit); } S.ov.remove(); S.ov = null; document.body.style.overflow = ''; document.removeEventListener('keydown', escKey); }

  function row(p) {
    const I = info(p); const img = (Array.isArray(p.images) && p.images[0]) || p.img || './assets/property-placeholder.svg';
    const safe = typeof safeMediaUrl === 'function' ? safeMediaUrl(img) : img;
    return `<button type="button" class="ss-row" data-c="open" data-id="${esc(p.id)}"><img src="${esc(safe)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='./assets/property-placeholder.svg'">
      <div style="min-width:0;flex:1"><div class="t">${esc(p.title)}</div><div class="l">📍 ${esc(p.location || p.city)}</div>
      <div class="ss-tags"><span class="${I.sold ? 's-sold' : 's-ok'}">${I.sold ? 'مباع' : 'متاح'}</span><span>${esc(p.status || '')}</span><span>🏢 ${p.floors} طوابق</span>${I.firstPay ? `<span>💵 ${I.firstPay.toLocaleString('en')}$</span>` : ''}</div></div></button>`;
  }

  function refresh() {
    if (!S.ov) return;
    const inp = S.ov.querySelector('#ss-input'); const body = S.ov.querySelector('#ss-body'); const q = inp.value;
    const r = results(q);
    const go0 = S.ov.querySelector('#ss-go'); go0.textContent = `عرض النتائج (${r.list.length})`; go0.disabled = !r.list.length;
    const typing = S.mode === 'typing' && !!q.trim();
    const man = S.ov.querySelector('.ss-man'); if (man) man.style.display = typing ? 'none' : '';
    if (typing) { renderSuggestions(body, q, r); return; }
    S.sugs = [];
    let h = '';
    if (q.trim()) h += `<div><div class="ss-lbl">فهمتُ طلبك كالتالي</div><div class="ss-chips">${chipsHtml(r.parsed) || '<span class="smart-chip txt">بحث عام</span>'}${r.parsed.sort ? `<span class="smart-chip">↕️ ${esc(r.parsed.sort.label)}</span>` : ''}</div></div>`;
    if (r.approx) h += '<div class="ss-note">لا توجد نتيجة تطابق كل الكلمات، هذه أقرب النتائج.</div>';
    if (!r.list.length) {
      h += `<div class="ss-note">لا توجد مشاريع مطابقة. ${r.relax.length ? 'جرّب تخفيف أحد الشروط:' : 'تحقق من الكلمات أو الفلاتر.'}</div>`;
      if (r.relax.length) h += `<div class="ss-chips">${r.relax.map((x) => `<button type="button" class="smart-chip sug" data-c="relax" data-q="${esc(removeFilterText(q, x.f))}">بدون «${esc(x.f.label)}» (${x.n})</button>`).join('')}</div>`;
      const rec = recent();
      if (rec.length) h += `<div><div class="ss-lbl">🕘 عمليات بحث سابقة</div><div class="ss-chips">${rec.map((x) => `<button type="button" class="smart-chip sug" data-c="sug" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;
    } else h += `<div><div class="ss-lbl">${r.list.length} ${r.list.length === 1 ? 'مشروع' : 'مشاريع'}</div><div class="ss-res">${r.list.slice(0, 30).map(row).join('')}</div></div>`;
    body.innerHTML = h;
    const go = S.ov.querySelector('#ss-go'); go.textContent = `عرض النتائج (${r.list.length})`; go.disabled = !r.list.length;
  }
  function hl(text, qt) {
    return text.split(' ').map((w) => {
      const nw = norm(w); const t = qt.find((x) => x && nw.startsWith(x));
      return t ? esc(w.slice(0, t.length)) + '<b>' + esc(w.slice(t.length)) + '</b>' : esc(w);
    }).join(' ');
  }
  function renderSuggestions(body, q, r) {
    S.sugs = suggest(q);
    const qt = norm(q).split(' ');
    const lit = `<button type="button" class="ss-sg lit" data-c="lit"><span class="i">🔍</span><span class="x">${esc(q.trim())}</span><span class="n">${r.list.length ? r.list.length + ' نتيجة' : 'لا نتائج'}</span></button>`;
    const rows = S.sugs.map((x, i) => `<div class="ss-sg" data-i="${i}"><button type="button" class="m" data-c="sug" data-q="${esc(x.t)}"><span class="i">🔍</span><span class="x">${hl(x.t, qt)}</span><span class="n">${x.n} ${x.n === 1 ? 'مشروع' : 'مشاريع'}</span></button><button type="button" class="f" data-c="fill" data-q="${esc(x.t)}" aria-label="استخدام الاقتراح">↖</button></div>`).join('');
    body.innerHTML = `<div class="ss-sugs">${lit}${rows}</div>`;
    paintActive();
  }
  function paintActive() { S.ov?.querySelectorAll('.ss-sg[data-i]').forEach((el) => el.classList.toggle('on', +el.dataset.i === S.idx)); }
  // يعيد صياغة الجملة بدون الشرط المحدد
  function removeFilterText(q, f) {
    const p = parse(q, projectsList());
    const rest = p.filters.filter((x) => x.label !== f.label).map((x) => x.label.replace(/^≤ /, 'اقل من ').replace(/^≥ /, 'اكثر من '));
    return [...rest, ...p.tokens].join(' ');
  }
  function filterAndShow() { if (typeof filterProjects === 'function') filterProjects(); }
  function apply() { const q = S.ov.querySelector('#ss-input').value.trim(); saveRecent(q); S.committed = q; close(); renderActive(); filterAndShow(); document.getElementById('all-projects-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function clear() { S.committed = ''; resetSelects(); renderActive(); filterAndShow(); }

  window.SmartSearch = { suggest, open, close, apply, clear, refresh, results, parse, norm, renderActive, get committed() { return S.committed; } };
})();
