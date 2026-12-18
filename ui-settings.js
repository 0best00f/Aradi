/* Language, theme, view switching, text size, settings */
    let currentLanguage = localStorage.getItem('alradhi-language') === 'en' ? 'en' : 'ar';
    const languagePairs = {
      'شركة المحتسب وعرفة (الراضي)': 'Al-Mohtaseb & Arafa Company (Al-Radhi)', 'المحتسب وعرفة (الراضي)': 'Al-Mohtaseb & Arafa (Al-Radhi)', 'حسام المحتسب الراضي': 'Hossam Al-Mohtaseb Al-Radhi',
      'أحدث العروض': 'Latest Offers', 'تصفح أحدث العروض': 'Browse Latest Offers', 'بحث في العروض': 'Search Offers',
      'العروض المفضلة': 'Favorite Offers', 'لم تقم بإضافة أي عرض للمفضلة بعد.': 'You have not added any offers to favorites yet.', 'لا توجد عروض مطابقة للبحث.': 'No offers match your search.',
      'المشاريع المعروضة حاليًا': 'Currently Featured Projects', 'استعرض تفاصيل المشاريع ومراحل التنفيذ والمساحات المتوفرة': 'Explore project details, construction stages, and available areas', 'كل المواقع': 'All locations', 'كل الحالات': 'All statuses', 'كل الطوابق': 'All floors', 'كل طرق الدفع': 'All payment methods', 'مشاريع': 'Projects', 'تم البيع بالكامل': 'Sold Out', 'بمرحلة تلبيس الحجر': 'Stone Cladding Stage', 'السعر عند الطلب': 'Price on request', 'الموقع': 'Location', 'عدد الطوابق': 'Number of floors', 'المساحات المتوفرة': 'Available areas', 'موعد التسليم': 'Delivery date', 'الدفعة الأولى': 'Down payment', 'مدة التقسيط': 'Installment period', 'مساحة الأرض': 'Land area', 'مساحات الشقق': 'Apartment areas', 'الاتجاهات': 'Orientations', 'المواصفات': 'Specifications', 'طريقة الدفع': 'Payment method', 'الأمان القانوني': 'Legal security', 'فريق المشروع': 'Project team', 'موقع الشركة': 'Company location', 'عرض التفاصيل': 'View details', 'متاح للاستفسار': 'Available for inquiry', 'مباع بالكامل': 'Sold out', 'مشروع سكني': 'Residential project',
      'شركة الراضي': 'Al-Radhi Company', 'شركة المحتسب وعرفة': 'Al-Mohtaseb & Arafa',
      'المقاولات والتطوير العقاري': 'Construction & Real Estate Development',
      'الرئيسية': 'Home', 'المشاريع': 'Projects', 'الخدمات': 'Services',
      'المزيد': 'More', 'المفضلة': 'Favorites', 'موقعنا': 'Our Location', 'فريق العمل': 'Our Team',
      'عن الشركة': 'About Us', 'اتصل بنا': 'Contact Us', 'المساعد الذكي': 'AI Assistant', 'المساعد': 'Assistant',
      'سؤالك بداية الحل': 'Your question is the start of the solution', 'أنا هنا لمساعدتك': 'I am here to help', 'المساعد الذكي للراضي': 'Al-Radhi AI Assistant',
      'طلب استشارة': 'Request a Consultation', 'الحساب': 'Account', 'تبديل المظهر': 'Toggle theme', 'تغيير اللغة': 'Change language',
      'استشارة عقارية': 'Real Estate Consultation', 'سنة التأسيس': 'Founded', 'انطلاق الشركة': 'Company launch', 'مناطق العمل': 'Operating areas', 'إكساء على المفتاح': 'Turnkey finishing',
      'مشاريع الراضي': 'Al-Radhi Projects', 'مشاريع قيد الإنشاء وجاهزة': 'Projects Under Construction & Ready', 'استكشف المشاريع': 'Explore Projects', 'خدمات الشركة': 'Company Services', 'حلول بناء وتطوير عقاري متكاملة': 'Integrated Construction & Real Estate Solutions',
      'دمشق': 'Damascus', 'ريف دمشق': 'Damascus Countryside', 'كفربطنا': 'Kafr Batna', 'قدسيا': 'Qudsaya', 'زملكا': 'Zamalka', 'جمرايا': 'Jamraya', 'المتحلق الجنوبي': 'Southern Ring Road'
    };

    function translateText(value) {
      if (typeof value !== 'string' || !value) return value;
      const pairs = Object.entries(languagePairs).sort((a, b) => {
        const aKey = currentLanguage === 'en' ? a[0] : a[1];
        const bKey = currentLanguage === 'en' ? b[0] : b[1];
        return bKey.length - aKey.length;
      });
      return pairs.reduce((text, [ar, en]) => text.split(currentLanguage === 'en' ? ar : en).join(currentLanguage === 'en' ? en : ar), value);
    }

    function translateStaticDom() {
      document.documentElement.lang = currentLanguage;
      document.documentElement.dir = currentLanguage === 'en' ? 'ltr' : 'rtl';
      document.documentElement.dataset.language = currentLanguage;
      document.querySelectorAll('[placeholder], [aria-label], [title], option, img[alt]').forEach(el => {
        ['placeholder', 'aria-label', 'title', 'alt'].forEach(attr => { if (el.hasAttribute && el.hasAttribute(attr)) el.setAttribute(attr, translateText(el.getAttribute(attr))); });
        if (el.tagName === 'OPTION') el.textContent = translateText(el.textContent);
      });
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
      nodes.forEach(textNode => {
        if (textNode.parentElement && textNode.parentElement.closest('script,style')) return;
        const value = textNode.nodeValue || '';
        const trimmed = value.trim();
        if (!trimmed) return;
        const leading = value.match(/^\s*/)?.[0] || '';
        const trailing = value.match(/\s*$/)?.[0] || '';
        textNode.nodeValue = leading + translateText(trimmed) + trailing;
      });
      document.querySelectorAll('.language-toggle-label').forEach(el => { el.textContent = currentLanguage === 'en' ? 'عربي' : 'EN'; });
    }

    function applyLanguage(language, opts = {}) {
      currentLanguage = language === 'en' ? 'en' : 'ar';
      localStorage.setItem('alradhi-language', currentLanguage);
      document.documentElement.lang = currentLanguage;
      document.documentElement.dir = currentLanguage === 'en' ? 'ltr' : 'rtl';
      document.documentElement.dataset.language = currentLanguage;
      document.title = currentLanguage === 'en' ? 'Al-Mohtaseb & Arafa Company (Al-Radhi) | Offers & Projects' : 'شركة المحتسب وعرفة (الراضي) | أحدث العروض والمشاريع';
      renderAll();
      translateStaticDom();
      // لا تظهر رسالة تغيير اللغة عند التحميل الأول، فقط عند تغيير المستخدم
      if (opts.notify) {
        showToast(currentLanguage === 'en' ? 'Language changed to English' : 'تم تغيير اللغة إلى العربية');
      }
    }

    function toggleLanguage() { applyLanguage(currentLanguage === 'en' ? 'ar' : 'en', { notify: true }); }

    function applyTheme(theme) {
      document.documentElement.dataset.theme = theme;
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('alradhi-theme', theme);
      
      const iconDt = document.getElementById('theme-icon-dt');
      const iconMb = document.getElementById('theme-icon-mb');
      if (iconDt) iconDt.className = theme === 'dark' ? 'fa-solid fa-sun text-amber-400' : 'fa-solid fa-moon text-slate-700';
      if (iconMb) iconMb.className = theme === 'dark' ? 'fa-solid fa-sun text-amber-400' : 'fa-solid fa-moon text-slate-700';
    }

    function toggleTheme() {
      const current = document.documentElement.dataset.theme || 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    }

    function switchView(viewId) {
      const views = document.querySelectorAll('.view-section');
      views.forEach(v => v.classList.add('hidden'));

      const target = document.getElementById(`view-${viewId}`);
      if (target) {
        target.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'auto' });
      }

      document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-target') === viewId);
      });
      document.querySelectorAll('.nav-link-dt').forEach(btn => {
        btn.classList.toggle('text-brand-gold', btn.getAttribute('onclick')?.includes(viewId));
      });
    }

    const textSizeOptions = { small: 0.9, medium: 1, large: 1.1, xlarge: 1.2 };
    function applyTextSize(size) {
      const selected = textSizeOptions[size] ? size : 'medium';
      document.documentElement.style.setProperty('--font-scale', textSizeOptions[selected]);
      localStorage.setItem('alradhi-text-size', selected);
      return selected;
    }

    function openSettingsDetail(detailId) {
      const detail = document.getElementById(detailId);
      if (!detail) return;
      const entry = detail.closest('.settings-entry');
      const wasOpen = detail.classList.contains('is-open');
      document.querySelectorAll('.settings-detail.is-open').forEach(el => el.classList.remove('is-open'));
      document.querySelectorAll('.settings-entry.is-active').forEach(el => el.classList.remove('is-active'));
      if (!wasOpen) {
        detail.classList.add('is-open');
        if (entry) entry.classList.add('is-active');
      }
    }

    function settingsEntry(id, icon, title, subtitle, detail) {
      return `<div class="settings-entry">
        <button class="settings-option" aria-expanded="false" onclick="openSettingsDetail('${id}')">
          <i class="${icon} text-brand-gold"></i><span><strong class="block text-xs font-black">${title}</strong><small class="text-[10px] text-slate-500">${subtitle}</small></span><i class="settings-chevron fa-solid fa-chevron-left text-[10px] text-slate-400"></i>
        </button>
        <div id="${id}" class="settings-detail rounded-2xl border border-brand-gold/25 bg-brand-gold/5 p-4 space-y-2">${detail}</div>
      </div>`;
    }

    function openSettingsModal() {
      const overlay = document.getElementById('app-modal-overlay');
      const card = document.getElementById('app-modal-card');
      if (!overlay || !card) return;
      const currentTheme = document.documentElement.dataset.theme || 'light';
      const currentSize = localStorage.getItem('alradhi-text-size') || 'medium';
      const activeLanguage = currentLanguage === 'en' ? 'English' : 'العربية';
      const entry = (id, icon, title, subtitle, detail) => settingsEntry(id, icon, title, subtitle, detail);
      card.className = 'app-modal settings-panel-card w-full glass-panel rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto';
      card.innerHTML = `
        <div class="settings-hero rounded-2xl p-4 flex items-center gap-3">
          <div class="h-14 w-14 p-1 shrink-0"><img src="./assets/brand-mark.png" alt="شعار شركة المحتسب وعرفة (الراضي)" class="alradhi-logo" /></div>
          <div class="min-w-0 flex-1"><p class="text-[10px] font-black text-brand-gold uppercase tracking-widest">${activeLanguage}</p><h3 class="text-lg font-black text-[#0B1F33] dark:text-white">الإعدادات</h3><p class="text-[11px] text-slate-500 dark:text-slate-400">خصص تجربتك داخل منصة شركة المحتسب وعرفة (الراضي)</p></div>
          <button onclick="closeModal()" class="flex h-9 w-9 items-center justify-center rounded-xl bg-white/50 dark:bg-black/20 text-slate-400 hover:text-rose-500 transition" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div class="settings-quick-grid">
          ${entry('settings-language-detail','fa-solid fa-globe','تغيير اللغة','العربية / English',`<h4 class="text-sm font-black text-brand-gold">تغيير اللغة</h4><button class="settings-choice ${currentLanguage === 'ar' ? 'is-selected' : ''}" onclick="applyLanguage('ar', { notify: true }); openSettingsModal(); openSettingsDetail('settings-language-detail')"><span><i class="fa-solid fa-language"></i> العربية</span>${currentLanguage === 'ar' ? '<i class="fa-solid fa-check text-brand-gold"></i>' : ''}</button><button class="settings-choice ${currentLanguage === 'en' ? 'is-selected' : ''}" onclick="applyLanguage('en', { notify: true }); openSettingsModal(); openSettingsDetail('settings-language-detail')"><span><i class="fa-solid fa-language"></i> English</span>${currentLanguage === 'en' ? '<i class="fa-solid fa-check text-brand-gold"></i>' : ''}</button>`)}
          ${entry('settings-theme-detail',currentTheme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun','تغيير الوضع',currentTheme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح',`<h4 class="text-sm font-black text-brand-gold">تغيير الوضع</h4><button class="settings-choice ${currentTheme === 'light' ? 'is-selected' : ''}" onclick="applyTheme('light'); openSettingsModal(); openSettingsDetail('settings-theme-detail')"><span><i class="fa-solid fa-sun"></i> الوضع الفاتح</span>${currentTheme === 'light' ? '<i class="fa-solid fa-check text-brand-gold"></i>' : ''}</button><button class="settings-choice ${currentTheme === 'dark' ? 'is-selected' : ''}" onclick="applyTheme('dark'); openSettingsModal(); openSettingsDetail('settings-theme-detail')"><span><i class="fa-solid fa-moon"></i> الوضع الداكن</span>${currentTheme === 'dark' ? '<i class="fa-solid fa-check text-brand-gold"></i>' : ''}</button>`)}
          ${entry('settings-text-detail','fa-solid fa-text-height','حجم الخط',currentSize,`<h4 class="text-sm font-black text-brand-gold">حجم الخط</h4>${[['small','صغير'],['medium','متوسط'],['large','كبير'],['xlarge','كبير جدًا']].map(([key,label]) => `<button class="settings-choice ${currentSize === key ? 'is-selected' : ''}" onclick="applyTextSize('${key}'); openSettingsModal(); openSettingsDetail('settings-text-detail')"><span>${label}</span>${currentSize === key ? '<i class="fa-solid fa-check text-brand-gold"></i>' : ''}</button>`).join('')}`)}
        </div>

        <div class="settings-list">
          ${currentUser ? entry('settings-account-detail','fa-solid fa-user-check', 'الحساب', (userProfile?.username || currentUser.user_metadata?.username || currentUser.email.split('@')[0]), `<h4 class="text-sm font-black text-brand-gold">الحساب</h4><p class="text-xs font-bold text-slate-500 dark:text-slate-400">مسجل الدخول باسم <strong class="text-[#0B1F33] dark:text-white">${userProfile?.username || currentUser.user_metadata?.username || currentUser.email.split('@')[0]}</strong></p><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><button onclick="closeModal(); openEditModal();" class="auth-btn edit rounded-xl py-3 text-xs font-black w-full"><i class="fa-solid fa-pen ml-1"></i>تعديل الاسم</button><button onclick="handleLogout(); closeModal();" class="auth-btn logout rounded-xl py-3 text-xs font-black w-full"><i class="fa-solid fa-right-from-bracket ml-1"></i>تسجيل خروج</button></div>`) : entry('settings-account-detail','fa-solid fa-user-shield','الحساب','تسجيل الدخول أو إدارة الحساب',`<h4 class="text-sm font-black text-brand-gold">الحساب</h4><p class="text-xs font-bold text-slate-500 dark:text-slate-400">سجل الدخول للتفاعل مع العروض وإضافة تعليقاتك وإعجاباتك.</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><button onclick="closeModal(); openAuthModal();" class="gold-button rounded-xl py-3 text-xs font-black"><i class="fa-solid fa-right-to-bracket ml-1"></i>تسجيل الدخول</button></div>`)}
          ${entry('settings-assistant-detail','fa-solid fa-robot','المساعد','افتح المساعد الذكي الرسمي',`<h4 class="text-sm font-black text-brand-gold">المساعد الذكي</h4><p class="text-xs font-bold text-slate-500 dark:text-slate-400">افتح المساعد الرسمي للاستفسار عن المشاريع والخدمات وبيانات التواصل.</p><button onclick="closeModal(); openFullAssistant()" class="gold-button w-full rounded-xl py-3 text-xs font-black"><i class="fa-solid fa-comments ml-1"></i>فتح المساعد الذكي</button>`)}
          ${entry('settings-about-detail','fa-solid fa-building','نبذة عنا','شركة المحتسب وعرفة (الراضي) العقارية',`<h4 class="text-sm font-black text-brand-gold">نبذة عن شركة المحتسب وعرفة (الراضي)</h4><p class="text-xs font-bold leading-relaxed">${officialKnowledgeBase.about}</p>`)}
        </div>
      `;
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      translateStaticDom();
    }
