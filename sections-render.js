/* Projects, regions, favorites, modals and page rendering */
    /* =============================================================
       Projects & App View Rendering Logic
    ============================================================= */
    function projectStatusClass(status) {
      return status === 'تم البيع بالكامل' ? 'project-status-sold' : 'project-status-progress';
    }

    function projectImageList(project) {
      const list = Array.isArray(project.images) ? project.images.filter(Boolean) : [];
      if (!list.length && project.img) list.push(project.img);
      return list.length ? list.slice(0, 12) : ['./assets/property-placeholder.svg'];
    }

    function projectMediaSlides(project) {
      const U = window.ProjectMedia?.util;
      const slides = projectImageList(project).map((src) => ({ type: 'img', src }));
      (Array.isArray(project.videos) ? project.videos : []).forEach((v) => { const id = U?.ytId(v); if (id) slides.push({ type: 'yt', id }); });
      return slides;
    }

    function renderProjectGallery(project, compact = true) {
      const slides = projectMediaSlides(project);
      const title = translateText(project.title);
      const html = slides.map((m, i) => m.type === 'img'
        ? `<div class="proj-slide"><img src="${escapeHtml(safeMediaUrl(m.src))}" onerror="this.onerror=null;this.src='./assets/property-placeholder.svg'" alt="${title} - ${i + 1}" loading="${i === 0 ? 'eager' : 'lazy'}" draggable="false" /></div>`
        : `<div class="proj-slide" data-yt="${escapeHtml(m.id)}">${projectVideoFacade(m.id, compact)}</div>`).join('');
      const multi = slides.length > 1;
      return `<div class="proj-gal ${compact ? '' : 'contain'}" data-count="${slides.length}"><div class="proj-slider">${html}</div>${multi ? `<button type="button" class="proj-nav prev" aria-label="السابق" onclick="projSlideStep(this,-1,event)"><i class="fa-solid fa-chevron-right"></i></button><button type="button" class="proj-nav next" aria-label="التالي" onclick="projSlideStep(this,1,event)"><i class="fa-solid fa-chevron-left"></i></button><div class="proj-dots">${slides.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
    }

    function projectVideoFacade(id, compact) {
      const U = window.ProjectMedia?.util;
      const play = ` onclick="projPlayVideo(this,event)"`;
      return `<button type="button" class="proj-slide" style="width:100%"${play} aria-label="تشغيل الفيديو"><img src="${U ? U.ytThumb(id) : ''}" alt="فيديو" loading="lazy" draggable="false" /><span class="proj-play"><span><i class="fa-solid fa-play"></i></span></span></button>`;
    }

    function projSlideTo(gal, idx) {
      const slider = gal.querySelector('.proj-slider'); const slides = slider.children;
      idx = Math.max(0, Math.min(slides.length - 1, idx));
      slider.scrollTo({ left: slides[idx].offsetLeft - slider.offsetLeft - (slider.clientWidth - slides[idx].clientWidth) / 2 + 0, behavior: 'smooth' });
    }
    function projSlideStep(btn, dir, event) {
      if (event) { event.stopPropagation(); event.preventDefault(); }
      const gal = btn.closest('.proj-gal'); const slider = gal.querySelector('.proj-slider');
      const cur = Math.round(Math.abs(slider.scrollLeft) / slider.clientWidth);
      const sign = getComputedStyle(slider).direction === 'rtl' ? -1 : 1;
      const next = Math.max(0, Math.min(slider.children.length - 1, cur + dir));
      slider.scrollTo({ left: sign * next * slider.clientWidth, behavior: 'smooth' });
    }
    function projPlayVideo(btn, event) {
      if (event) { event.stopPropagation(); event.preventDefault(); }
      const slide = btn.closest('[data-yt]'); const U = window.ProjectMedia?.util; if (!slide || !U) return;
      slide.innerHTML = `<iframe src="${U.ytEmbed(slide.dataset.yt, true)}" title="فيديو المشروع" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }
    function projResetVideos(gal, keepIndex) {
      gal.querySelectorAll('[data-yt]').forEach((slide, _) => {
        if (slide.querySelector('iframe') && Array.prototype.indexOf.call(slide.parentNode.children, slide) !== keepIndex) slide.innerHTML = projectVideoFacade(slide.dataset.yt, false);
      });
    }
    document.addEventListener('scroll', (e) => {
      const slider = e.target; if (!slider || !slider.classList || !slider.classList.contains('proj-slider')) return;
      const gal = slider.closest('.proj-gal'); const idx = Math.round(Math.abs(slider.scrollLeft) / (slider.clientWidth || 1));
      gal.querySelectorAll('.proj-dots i').forEach((d, i) => d.classList.toggle('on', i === idx));
      const c = gal.parentElement.querySelector('.proj-counter'); if (c) c.textContent = `${idx + 1}/${gal.dataset.count}`;
      projResetVideos(gal, idx);
    }, true);

    function projectMapButton(project, extra = '') {
      const href = window.ProjectMedia?.util.safeMap(project.mapUrl);
      if (!href) return '';
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="proj-map-btn ${extra}"><i class="fa-solid fa-location-dot"></i>${translateText('عرض على الخريطة')}</a>`;
    }

    function renderProjectCard(project) {
      const statusLabel = translateText(project.status);
      const availability = project.available ? 'متاح للاستفسار' : 'مباع بالكامل';
      const mediaCount = projectMediaSlides(project).length;
      return `<article class="app-card project-card group" onclick="openProjectDetails(${project.id})" tabindex="0">
        <div class="relative h-56 overflow-hidden rounded-t-2xl">
          ${renderProjectGallery(project)}
          <div class="absolute inset-x-3 top-3 flex items-start justify-between gap-2 pointer-events-none" style="z-index:4"><span class="${projectStatusClass(project.status)} px-3 py-1.5 rounded-full text-[11px] font-black shadow-lg">${statusLabel}</span><span class="bg-black/60 text-white px-3 py-1.5 rounded-full text-[10px] font-bold backdrop-blur-md">${project.floors} ${translateText('طوابق')}</span></div>
          ${mediaCount > 1 ? `<span class="proj-counter">1/${mediaCount}</span>` : ''}
        </div>
        <div class="p-5 space-y-3">
          <div><h3 class="text-base font-black text-[#0B1F33] dark:text-white leading-snug">${translateText(project.title)}</h3><p class="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400"><i class="fa-solid fa-location-dot text-brand-gold ml-1"></i>${translateText(project.location)}</p></div>
          <div class="project-info-grid text-[10px] font-bold"><div class="project-info-item"><span class="block text-slate-400">${translateText('مساحة الأرض')}</span><strong>${translateText(project.landArea)}</strong></div><div class="project-info-item"><span class="block text-slate-400">${translateText('المساحات المتوفرة')}</span><strong>${translateText(project.apartmentAreas)}</strong></div><div class="project-info-item"><span class="block text-slate-400">${translateText('موعد التسليم')}</span><strong>${translateText(project.delivery)}</strong></div><div class="project-info-item"><span class="block text-slate-400">${translateText('الدفعة الأولى')}</span><strong>${translateText((project.payment || '').split('،')[0])}</strong></div></div>
          ${projectMapButton(project, 'w-full')}
          <div class="flex items-center justify-between border-t border-slate-200/50 dark:border-white/10 pt-3"><span class="text-[11px] font-black ${project.available ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}"><i class="fa-solid ${project.available ? 'fa-circle-check' : 'fa-lock'} ml-1"></i>${translateText(availability)}</span><button onclick="event.stopPropagation(); openProjectDetails(${project.id})" class="gold-button px-4 py-2 rounded-xl text-xs font-black">${translateText('عرض التفاصيل')}</button></div>
        </div>
      </article>`;
    }

    function updateProjectsCount(count) { const el = document.getElementById('projects-results-count'); if (el) el.textContent = `${count} ${translateText('مشاريع')}`; }

    function filterProjects() {
      let list;
      if (window.SmartSearch) { list = SmartSearch.results(SmartSearch.committed).list; SmartSearch.renderActive(); }
      else {
        const location = document.getElementById('project-filter-location')?.value || '';
        const status = document.getElementById('project-filter-status')?.value || '';
        const floors = document.getElementById('project-filter-floors')?.value || '';
        const payment = document.getElementById('project-filter-payment')?.value || '';
        list = appData.projects.filter(p => (!location || p.city === location) && (!status || p.status === status) && (!floors || String(p.floors) === floors) && (!payment || p.payment.includes(payment)));
      }
      const grid = document.getElementById('all-projects-grid');
      if (grid) grid.innerHTML = list.length ? list.map(renderProjectCard).join('') : `<div class="col-span-full text-center py-12 text-slate-400 font-bold">${translateText('لا توجد مشاريع مطابقة للبحث الحالي.')}</div>`;
      updateProjectsCount(list.length);
      translateStaticDom();
    }

    function openProjectDetails(id) {
      const project = appData.projects.find(p => p.id === id);
      const overlay = document.getElementById('app-modal-overlay');
      const card = document.getElementById('app-modal-card');
      if (!project || !overlay || !card) return;
      const featureList = project.features.map(item => `<span><i class="fa-solid fa-check text-brand-gold ml-1"></i>${translateText(item)}</span>`).join('');
      const soldNote = project.available ? '' : `<div class="rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 p-3 text-xs font-black"><i class="fa-solid fa-lock ml-1"></i>هذا المشروع تم البيع بالكامل، ولا يعرض للحجز حاليًا.</div>`;
      card.className = 'app-modal w-full max-w-3xl glass-panel rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto';
      const adminEditButton = userProfile?.is_admin === true && project.managed ? `<button onclick="openProjectEditor(${Number(project.id)})" class="gold-button w-full rounded-xl py-3 text-xs font-black"><i class="fa-solid fa-pen-to-square ml-1"></i>تعديل محتوى المشروع والصور</button>` : '';
      card.innerHTML = `<div class="flex justify-between items-start gap-3 border-b border-slate-200/50 dark:border-white/10 pb-3"><div><span class="${projectStatusClass(project.status)} inline-flex px-3 py-1 rounded-full text-[10px] font-black mb-2">${translateText(project.status)}</span><h3 class="text-lg font-black text-[#0B1F33] dark:text-white">${translateText(project.title)}</h3><p class="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1"><i class="fa-solid fa-location-dot text-brand-gold ml-1"></i>${translateText(project.location)}</p></div><button onclick="closeModal()" class="text-slate-400 hover:text-rose-500 transition" aria-label="إغلاق"><i class="fa-solid fa-xmark text-lg"></i></button></div>
        <div class="overflow-hidden rounded-2xl h-72 sm:h-96 relative">${renderProjectGallery(project, false)}</div>
        ${soldNote}<div class="project-info-grid text-xs font-bold"><div class="project-info-item"><span class="block text-slate-400">${translateText('مساحة الأرض')}</span>${translateText(project.landArea)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('مساحات الشقق')}</span>${translateText(project.apartmentAreas)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('الاتجاهات')}</span>${translateText(project.directions)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('عدد الطوابق')}</span>${project.floors} ${translateText('طوابق')}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('موعد التسليم')}</span>${translateText(project.delivery)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('السعر')}</span>${translateText(project.price)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('طريقة الدفع')}</span>${translateText(project.payment)}</div><div class="project-info-item"><span class="block text-slate-400">${translateText('النوع')}</span>${translateText(project.type)}</div></div>
        <div class="space-y-2"><h4 class="text-sm font-black text-brand-gold"><i class="fa-solid fa-list-check ml-1"></i>${translateText('المواصفات')}</h4><div class="project-feature-list">${featureList}</div></div>
        ${project.legal ? `<div class="rounded-xl bg-brand-gold/10 border border-brand-gold/25 p-3 text-xs font-bold leading-relaxed"><strong class="text-brand-gold block mb-1">${translateText('الأمان القانوني')}</strong>${translateText(project.legal)}</div>` : ''}
        ${project.team ? `<p class="text-xs font-bold leading-relaxed"><strong class="text-brand-gold">${translateText('فريق المشروع')}:</strong> ${translateText(project.team)}</p>` : ''}<p class="text-xs font-bold text-slate-500 dark:text-slate-400"><strong>${translateText('موقع الشركة')}:</strong> ${translateText(project.companyLocation || 'شركة المحتسب وعرفة (الراضي)')}</p>
        <div class="space-y-2">${adminEditButton}${projectMapButton(project, 'w-full')}<div class="flex gap-2"><button onclick="closeModal(); ${project.available ? `openModal('project', ${project.id})` : ''}" class="${project.available ? 'gold-button' : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'} flex-1 rounded-xl py-3 text-xs font-black" ${project.available ? '' : 'disabled'}>${project.available ? translateText('حجز وحدة') : translateText('مباع بالكامل')}</button><button onclick="closeModal()" class="settings-choice flex-1"><span>${translateText('إغلاق')}</span></button></div></div>`;
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      translateStaticDom();
    }

    function openProjectEditor(id) {
      if (userProfile?.is_admin !== true) return showToast('هذه الخاصية متاحة للمشرف فقط.', 'error');
      const project = appData.projects.find(p => Number(p.id) === Number(id));
      const overlay = document.getElementById('app-modal-overlay');
      const card = document.getElementById('app-modal-card');
      if (!project || !project.managed || !overlay || !card) return showToast('هذا المشروع غير مرتبط بقاعدة المشاريع بعد.', 'error');
      const value = (v) => escapeHtml(v ?? '');
      const images = projectImageList(project).filter(img => !String(img).includes('property-placeholder.svg'));
      if (!window.ProjectMedia) return showToast('تعذر تحميل أداة الوسائط. حدّث الصفحة.', 'error');
      card.className = 'app-modal w-full max-w-4xl glass-panel rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[94vh] overflow-y-auto';
      card.innerHTML = `<div class="flex items-center justify-between border-b border-slate-200/50 dark:border-white/10 pb-3"><div><span class="text-[10px] font-black text-brand-gold">وضع المشرف</span><h3 class="text-lg font-black text-[#0B1F33] dark:text-white">تعديل مشروع: ${value(project.title)}</h3><p class="text-xs font-bold text-slate-500">عدّل محتوى بطاقة المشروع والصور فقط.</p></div><button onclick="closeModal()" class="text-slate-400" aria-label="إغلاق"><i class="fa-solid fa-xmark text-lg"></i></button></div>
      <form onsubmit="saveProjectFromPublicEditor(event, ${Number(project.id)})" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-right">
        <label class="text-xs font-black">اسم المشروع<input name="title" required maxlength="160" value="${value(project.title)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">المدينة<input name="city" maxlength="80" value="${value(project.city)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black sm:col-span-2">الموقع التفصيلي<input name="location" maxlength="220" value="${value(project.location)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">الحالة<input name="status" maxlength="80" value="${value(project.status)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">نوع المشروع<input name="type" maxlength="120" value="${value(project.type)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">مساحة الأرض<input name="land_area" maxlength="100" value="${value(project.landArea)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">مساحات الشقق<input name="apartment_areas" maxlength="180" value="${value(project.apartmentAreas)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black sm:col-span-2">الاتجاهات والواجهات<input name="directions" maxlength="240" value="${value(project.directions)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">عدد الطوابق<input name="floors" type="number" min="0" max="100" value="${Number(project.floors || 0)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black">موعد التسليم<input name="delivery" maxlength="100" value="${value(project.delivery)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black sm:col-span-2">السعر<input name="price" maxlength="240" value="${value(project.price)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black sm:col-span-2">خطة الدفع<textarea name="payment" maxlength="600" class="textarea-ui mt-1" rows="3">${value(project.payment)}</textarea></label>
        <label class="text-xs font-black sm:col-span-2">المواصفات — ميزة في كل سطر<textarea name="features" maxlength="1800" class="textarea-ui mt-1" rows="5">${value((project.features || []).join('\n'))}</textarea></label>
        <label class="text-xs font-black sm:col-span-2">المعلومات القانونية<textarea name="legal" maxlength="600" class="textarea-ui mt-1" rows="3">${value(project.legal)}</textarea></label>
        <label class="text-xs font-black sm:col-span-2">فريق المشروع<input name="team" maxlength="300" value="${value(project.team)}" class="input-ui mt-1"></label>
        <label class="text-xs font-black sm:col-span-2">موقع الشركة<input name="company_location" maxlength="240" value="${value(project.companyLocation)}" class="input-ui mt-1"></label>
        <div class="sm:col-span-2" id="pe-media"></div>
        <label class="flex items-center gap-2 text-xs font-black"><input name="available" type="checkbox" ${project.available ? 'checked' : ''}> إظهار المشروع في الموقع</label>
        <div class="sm:col-span-2 flex gap-2"><button class="gold-button flex-1 rounded-xl py-3 text-xs font-black" type="submit">حفظ التعديلات والصور</button><button class="settings-choice flex-1" type="button" onclick="closeModal()">إلغاء</button></div>
      </form>`;
      window.__peMedia = window.ProjectMedia.create(document.getElementById('pe-media'), { client: sb, bucket: 'property-media', images: images, videos: project.videos || [], map: project.mapUrl || '', toast: showToast });
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      translateStaticDom();
    }

    async function saveProjectFromPublicEditor(event, id) {
      event.preventDefault();
      if (userProfile?.is_admin !== true) return showToast('ليس لديك صلاحية تعديل المشاريع.', 'error');
      const form = event.currentTarget;
      const get = (name) => form.elements[name];
      const pm = window.__peMedia; if (!pm) return showToast('أداة الوسائط غير جاهزة.', 'error');
      const problem = pm.validate(); if (problem) return showToast(problem, 'error');
      const submitBtn = form.querySelector('button[type="submit"]'); const oldLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'جارٍ رفع الوسائط...'; }
      let media;
      try { media = await pm.resolve((d, t) => { if (submitBtn) submitBtn.textContent = `جارٍ رفع الصور ${d}/${t}...`; }); }
      catch (err) { if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldLabel; } return showToast('تعذر رفع إحدى الصور. تأكد من إعداد Storage.', 'error'); }
      const urls = media.image_urls;
      const payload = { title: get('title').value.trim(), city: get('city').value.trim(), location: get('location').value.trim(), status: get('status').value.trim(), type: get('type').value.trim(), land_area: get('land_area').value.trim(), apartment_areas: get('apartment_areas').value.trim(), directions: get('directions').value.trim(), floors: Number(get('floors').value || 0), delivery: get('delivery').value.trim(), price: get('price').value.trim(), payment: get('payment').value.trim(), features: get('features').value.split('\n').map(v => v.trim()).filter(Boolean), legal: get('legal').value.trim(), team: get('team').value.trim(), company_location: get('company_location').value.trim(), image_url: urls[0] || null, image_urls: urls, video_urls: media.video_urls, map_url: media.map_url, available: get('available').checked };
      let { error } = await sb.from('site_projects').update(payload).eq('id', id);
      let mediaColumnsMissing = false;
      if (error && /video_urls|map_url/i.test(error.message || '')) {
        mediaColumnsMissing = true; delete payload.video_urls; delete payload.map_url;
        ({ error } = await sb.from('site_projects').update(payload).eq('id', id));
      }
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldLabel; }
      if (error) return showToast('تعذر حفظ المشروع. تأكد من تنفيذ SQL وصلاحيات الأدمن.', 'error');
      if (mediaColumnsMissing) showToast('حُفظت الصور، لكن الفيديو والخريطة يحتاجان تنفيذ ملف project-media.sql في Supabase.', 'error');
      showToast('تم تعديل المشروع والصور بنجاح.');
      closeModal();
      await loadManagedContent();
      renderAll();
    }

    // عرض مناطق التواجد: منطقة واحدة ثابتة المكان تتبدّل تلقائياً (Fade + Scale خفيف) دون أي شريط متحرك أو تمرير أفقي،
    // مع زر "عرض الكل" يفتح قائمة Grid تعرض كل المناطق الـ24 دفعة واحدة وقابلة للإغلاق.
    let regionsRotatorState = null;
    let currentRegionIndex = 0;

    function buildRegionsFullGrid(container) {
      container.innerHTML = RADI_REGIONS.map(r => `
        <div class="radi-regions-full-item"><span class="radi-region-dot"></span><span>${translateText(r)}</span></div>
      `).join('');
    }

    function initRegionsRotator() {
      const rotatorWrap = document.getElementById('radi-regions-rotator');
      const textEl = document.getElementById('radi-region-current-text');
      const viewAllBtn = document.getElementById('radi-regions-viewall-btn');
      const fullPanel = document.getElementById('radi-regions-full');
      const fullGrid = document.getElementById('radi-regions-full-grid');
      const closeBtn = document.getElementById('radi-regions-close-btn');
      if (!rotatorWrap || !textEl) return;

      // إذا كان مُهيّأً مسبقاً، فقط أعد ترجمة النص الحالي وقائمة "عرض الكل" دون كسر الدورة الجارية (مثلاً عند تبديل اللغة)
      if (regionsRotatorState) {
        textEl.textContent = translateText(RADI_REGIONS[currentRegionIndex % RADI_REGIONS.length]);
        if (fullGrid) buildRegionsFullGrid(fullGrid);
        return;
      }

      currentRegionIndex = 0;
      textEl.textContent = translateText(RADI_REGIONS[0]);

      function showNext() {
        currentRegionIndex = (currentRegionIndex + 1) % RADI_REGIONS.length;
        // تختفي المنطقة الحالية بسلاسة (Fade + Scale خفيف)، وبمجرد اختفائها تظهر المنطقة التالية في نفس المكان مباشرة — بدون أي فراغ
        textEl.classList.add('radi-fade-out');
        setTimeout(() => {
          textEl.textContent = translateText(RADI_REGIONS[currentRegionIndex]);
          textEl.classList.remove('radi-fade-out');
          // إعادة تشغيل حركة الدخول (Fade + Scale) من جديد لكل كلمة
          textEl.style.animation = 'none';
          void textEl.offsetWidth; // فرض إعادة تدفق لضمان إعادة تشغيل الأنيميشن
          textEl.style.animation = '';
        }, 220);
      }

      const timer = setInterval(showNext, 2200);

      if (viewAllBtn && fullPanel && fullGrid) {
        buildRegionsFullGrid(fullGrid);
        viewAllBtn.addEventListener('click', () => {
          rotatorWrap.classList.add('hidden');
          fullPanel.classList.remove('hidden');
        });
        if (closeBtn) {
          closeBtn.addEventListener('click', () => {
            fullPanel.classList.add('hidden');
            rotatorWrap.classList.remove('hidden');
          });
        }
      }

      regionsRotatorState = { timer };
    }

    function renderRegionsAndInstallment() {
      initRegionsRotator();

      const installmentEl = document.getElementById('radi-installment-examples');
      if (installmentEl && !installmentEl.dataset.rendered) {
        const examples = [
          { price: 20000, down: 5000, months: 12 },
          { price: 30000, down: 5000, months: 12 }
        ];
        installmentEl.innerHTML = examples.map(ex => {
          const calc = calculateInstallmentPlan(ex.price, ex.down, ex.months);
          return `
            <div class="radi-installment-card">
              <div class="radi-installment-price">${calc.price.toLocaleString('en-US')}$</div>
              <div class="radi-installment-row"><span>${translateText('الدفعة الأولى')}</span><strong>${calc.down.toLocaleString('en-US')}$</strong></div>
              <div class="radi-installment-row"><span>${translateText('المتبقي')}</span><strong>${calc.remaining.toLocaleString('en-US')}$</strong></div>
              <div class="radi-installment-row"><span>${translateText('مدة التقسيط')}</span><strong>${ex.months === 12 ? translateText('سنة') : (ex.months + ' ' + translateText('شهر'))}</strong></div>
              <div class="radi-installment-row"><span>${translateText('القسط التقريبي')}</span><strong>${calc.monthly.toLocaleString('en-US', {maximumFractionDigits: 2})}$ / ${translateText('شهرياً')}</strong></div>
            </div>
          `;
        }).join('');
        installmentEl.dataset.rendered = '1';
      }
    }

    function renderAll() {
      const homeProj = document.getElementById('home-projects-list');
      const allProj = document.getElementById('all-projects-grid');
      const projectHTML = appData.projects.map(pj => renderProjectCard(pj)).join('');
      if (homeProj) homeProj.innerHTML = appData.projects.slice(0, 2).map(pj => renderProjectCard(pj)).join('');
      if (allProj) { allProj.innerHTML = projectHTML; updateProjectsCount(appData.projects.length); if (window.SmartSearch && SmartSearch.committed) filterProjects(); }

      const homeServ = document.getElementById('home-services-list');
      const allServ = document.getElementById('all-services-grid');
      const servHTML = appData.services.map(s => `
        <div class="app-card p-5 space-y-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gold/15 text-brand-gold text-xl font-black">
            <i class="fa-solid ${s.icon}"></i>
          </div>
          <h3 class="text-sm font-black text-[#0B1F33] dark:text-white">${s.title}</h3>
          <p class="text-xs font-bold text-slate-500 dark:text-slate-400 leading-relaxed">${s.desc}</p>
        </div>
      `).join('');
      if (homeServ) homeServ.innerHTML = servHTML;
      if (allServ) allServ.innerHTML = servHTML;

      renderRegionsAndInstallment();

      const branchesEl = document.getElementById('branches-grid');
      if (branchesEl) {
        branchesEl.innerHTML = appData.branches.map(b => `
          <div class="app-card p-6 space-y-3">
            <h3 class="text-base font-black text-[#0B1F33] dark:text-white"><i class="fa-solid fa-building-circle-check text-brand-gold ml-2"></i>${b.name}</h3>
            <p class="text-xs font-bold text-slate-500 dark:text-slate-400"><i class="fa-solid fa-map-pin ml-2 text-brand-gold"></i>${b.address}</p>
            <p class="text-xs font-bold text-slate-500 dark:text-slate-400"><i class="fa-solid fa-phone ml-2 text-brand-gold"></i>${b.phone}</p>
            <a href="${officialKnowledgeBase.socials.mapLocation}" target="_blank" rel="noopener noreferrer" class="gold-button block text-center w-full py-2.5 rounded-xl text-xs font-black">فتح الموقع على الخريطة</a>
          </div>
        `).join('');
      }

      const teamEl = document.getElementById('team-grid');
      if (teamEl) {
        teamEl.innerHTML = appData.team.map(t => `
          <div class="app-card p-4 text-center space-y-3">
            <div class="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-brand-gold/40">
              <img src="${escapeHtml(safeMediaUrl(t.img, './assets/property-placeholder.svg'))}" onerror="this.onerror=null;this.src='./assets/property-placeholder.svg'" alt="${t.name}" class="h-full w-full object-cover" />
            </div>
            <div>
              <h3 class="text-sm font-black text-[#0B1F33] dark:text-white">${t.name}</h3>
              <small class="text-[11px] font-bold text-brand-gold">${t.role}</small>
            </div>
          </div>
        `).join('');
      }

      renderFavorites();
      if (typeof translateStaticDom === 'function') translateStaticDom();
    }

    function toggleFavorite(id) {
      if (favorites.includes(id)) {
        favorites = favorites.filter(f => f !== id);
        showToast('تم إزالة العرض من المفضلة');
      } else {
        favorites.push(id);
        showToast('تم إضافة العرض إلى المفضلة');
      }
      localStorage.setItem('alradhi-favorites', JSON.stringify(favorites));
      fetchPosts();
      renderFavorites();
    }

    function renderFavorites() {
      const favGrid = document.getElementById('favorites-grid');
      if (!favGrid) return;
      const list = appData.properties.filter(p => favorites.includes(p.id));
      if (list.length === 0) {
        favGrid.innerHTML = `<div class="col-span-full text-center py-12 text-slate-400 font-bold">لم تقم بإضافة أي عرض للمفضلة بعد.</div>`;
      } else {
        favGrid.innerHTML = list.map(p => renderPropertyCard(p).outerHTML).join('');
      }
    }

    function openModal(type, extraId) {
      const overlay = document.getElementById('app-modal-overlay');
      const card = document.getElementById('app-modal-card');
      if (!overlay || !card) return;

      let content = '';

      if (type === 'consultation') {
        content = `
          <div class="flex justify-between items-center border-b border-slate-200/50 dark:border-white/10 pb-3">
            <h3 class="text-base font-black text-[#0B1F33] dark:text-white">طلب استشارة عقارية</h3>
            <button onclick="closeModal()" class="text-slate-400"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form onsubmit="submitDemoForm(event, 'تم استلام طلب الاستشارة، سيتواصل معك فريق شركة المحتسب وعرفة (الراضي).')" class="space-y-3">
            <input type="text" placeholder="الاسم الكامل" required class="input-ui">
            <input type="tel" placeholder="رقم الهاتف" required class="input-ui">
            <select class="select-ui"><option>شراء قيد الإنشاء</option><option>استثمار</option><option>بناء وتشييد</option></select>
            <textarea placeholder="ملاحظات إضافية..." class="textarea-ui" rows="3"></textarea>
            <button type="submit" class="gold-button w-full rounded-xl py-3 text-xs font-black">إرسال الطلب</button>
          </form>
        `;
      } else if (type === 'project') {
        const proj = appData.projects.find(p => p.id === extraId);
        if (!proj || !proj.available) return;
        content = `
          <div class="flex justify-between items-center border-b border-slate-200/50 dark:border-white/10 pb-3">
            <h3 class="text-base font-black text-[#0B1F33] dark:text-white">حجز وحدة في: ${proj ? proj.title : 'المشروع'}</h3>
            <button onclick="closeModal()" class="text-slate-400"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form onsubmit="submitDemoForm(event, 'تم حجز موعد للمعاينة والاستفسار، شكراً لاهتمامكم.')" class="space-y-3">
            <input type="text" placeholder="الاسم الكامل" required class="input-ui">
            <input type="tel" placeholder="رقم الهاتف" required class="input-ui">
            <select class="select-ui"><option>شقة سكنية</option><option>مكتب تجاري</option><option>استثمار</option></select>
            <input type="date" required class="input-ui">
            <button class="gold-button w-full rounded-xl py-3 text-xs font-black">تأكيد الموعد</button>
          </form>
        `;
      }

      card.innerHTML = content;
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      translateStaticDom();
    }

    function closeModal() {
      const overlay = document.getElementById('app-modal-overlay');
      if (overlay) overlay.classList.add('hidden');
      document.body.style.overflow = '';
      navigationState.locked = false;
      updateSmartNavigation();
    }

    function submitDemoForm(e, msg) {
      e.preventDefault();
      closeModal();
      if (e.target.reset) e.target.reset();
      showToast(msg);
    }
