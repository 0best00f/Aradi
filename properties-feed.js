/* Session, likes, property feed, comments, sharing */
    /* =============================================================
       Supabase Feed & Helper Logic (From Attached File)
    ============================================================= */
    function getRelativeTime(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      const now = new Date();
      const seconds = Math.floor((now - date) / 1000);

      if (seconds < 10) return "منذ ثوانٍ";
      if (seconds < 60) return `منذ ${seconds} ثانية`;

      const minutes = Math.floor(seconds / 60);
      if (minutes === 1) return "منذ دقيقة";
      if (minutes === 2) return "منذ دقيقتين";
      if (minutes < 11) return `منذ ${minutes} دقائق`;
      if (minutes < 60) return `منذ ${minutes} دقيقة`;

      const hours = Math.floor(minutes / 60);
      if (hours === 1) return "منذ ساعة";
      if (hours === 2) return "منذ ساعتين";
      if (hours < 11) return `منذ ${hours} ساعات`;
      if (hours < 24) return `منذ ${hours} ساعة`;

      const days = Math.floor(hours / 24);
      if (days === 1) return "منذ يوم";
      if (days === 2) return "منذ يومين";
      if (days < 11) return `منذ ${days} أيام`;
      if (days < 30) return `منذ ${days} يوماً`;

      const months = Math.floor(days / 30);
      if (months === 1) return "منذ شهر";
      if (months === 2) return "منذ شهرين";
      if (months < 12) return `منذ ${months} أشهر`;

      const years = Math.floor(days / 365);
      if (years === 1) return "منذ سنة";
      if (years === 2) return "منذ سنتين";
      return `منذ ${years} سنوات`;
    }

    const commentCooldowns = new Map();
    const likeRequests = new Set();

    function initSmartVideoAutoplay() {
      if (videoObserver) videoObserver.disconnect();

      videoObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const video = entry.target;
          if (entry.isIntersecting) {
            video.muted = true;
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise.catch(() => { video.muted = true; video.play().catch(() => {}); });
            }
          } else {
            video.pause();
          }
        });
      }, { threshold: 0.6 });

      document.querySelectorAll('video').forEach(video => {
        video.muted = true;
        videoObserver.observe(video);
      });
    }

    async function initUserSession() {
      const { data: { session } } = await sb.auth.getSession();
      if (session && session.user) {
        currentUser = session.user;
        await fetchUserProfile();
      } else {
        currentUser = null;
        userProfile = null;
      }
      updateUserUI();
      if (typeof renderAll === 'function') renderAll();
    }

    async function fetchUserProfile() {
      if (!currentUser) return;
      const { data } = await sb.from('profiles').select('*').eq('id', currentUser.id).single();
      const fallbackUsername = currentUser.user_metadata?.username || currentUser.email.split('@')[0];
      
      if (data) {
        userProfile = data;
      } else {
        userProfile = { username: fallbackUsername, is_admin: false };
      }
    }

    function updateUserUI() {
      const nameDisp = document.getElementById('userNameDisplay');
      const emailDisp = document.getElementById('userEmailDisplay');
      const avatarDisp = document.getElementById('userAvatarDisplay');
      const controls = document.getElementById('userControls');

      if (currentUser) {
        const displayName = userProfile?.username || currentUser.user_metadata?.username || currentUser.email.split('@')[0];
        if (nameDisp) nameDisp.textContent = displayName;
        if (emailDisp) emailDisp.textContent = currentUser.email;
        if (avatarDisp) avatarDisp.textContent = displayName.charAt(0).toUpperCase();

        if (controls) {
          controls.innerHTML = `
            <button class="auth-btn edit" onclick="openEditModal()">تعديل</button>
            <button class="auth-btn logout" onclick="handleLogout()">خروج</button>
          `;
        }
      } else {
        if (nameDisp) nameDisp.textContent = "زائر";
        if (emailDisp) emailDisp.textContent = "سجل الدخول لتتمكن من التعليق والإعجاب";
        if (avatarDisp) avatarDisp.innerHTML = `<svg class="svg-icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        if (controls) controls.innerHTML = `<button class="auth-btn" onclick="openAuthModal()">تسجيل الدخول</button>`;
      }
      updateHeaderAuthButton();
    }

    function updateHeaderAuthButton() {
      const buttons = ['dtAccountToggleBtn', 'mbAccountToggleBtn'].map(id => document.getElementById(id)).filter(Boolean);
      const panel = document.getElementById('profileDetailsPanel');
      if (!buttons.length) return;
      if (currentUser) {
        const displayName = userProfile?.username || currentUser.user_metadata?.username || currentUser.email.split('@')[0];
        buttons.forEach(btn => {
          btn.title = displayName;
          btn.setAttribute('aria-label', displayName);
          btn.classList.add('is-logged-in');
        });
      } else {
        buttons.forEach(btn => {
          btn.title = 'الحساب';
          btn.setAttribute('aria-label', 'الحساب');
          btn.classList.remove('is-logged-in');
        });
        if (panel) panel.classList.remove('open');
      }
    }

    function toggleAccountPanel() {
      const panel = document.getElementById('profileDetailsPanel');
      if (panel) panel.classList.toggle('open');
    }

    document.addEventListener('click', (e) => {
      const panel = document.getElementById('profileDetailsPanel');
      if (!panel || !panel.classList.contains('open')) return;
      const dtBtn = document.getElementById('dtAccountToggleBtn');
      const mbBtn = document.getElementById('mbAccountToggleBtn');
      if (panel.contains(e.target) || (dtBtn && dtBtn.contains(e.target)) || (mbBtn && mbBtn.contains(e.target))) return;
      panel.classList.remove('open');
    });

    async function loadLikes() {
      if (!currentUser) {
        userLikes.clear();
        return;
      }
      const { data } = await sb.from('property_likes').select('property_id').eq('user_id', currentUser.id);
      if (data) {
        userLikes = new Set(data.map(l => l.property_id));
      }
    }

    async function fetchPosts() {
      const feed = document.getElementById('postsFeed');
      if (feed) feed.textContent = "جاري تحميل العروض...";

      await loadLikes();

      const { data: properties, error } = await sb
        .from('properties')
        .select(`
          *,
          property_images(image_url),
          property_videos(video_url),
          property_likes(id),
          property_comments(id)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        if (feed) feed.innerHTML = `<div class="empty-state"><i class="fa-solid fa-circle-exclamation"></i><p>تعذر تحميل العروض الآن. يرجى المحاولة بعد قليل.</p></div>`;
        return;
      }

      appData.properties = properties || [];

      if (!properties || properties.length === 0) {
        if (feed) feed.innerHTML = `<div style="text-align:center;padding:20px;color:#85898d">لا توجد عروض متاحة حالياً.</div>`;
        return;
      }

      if (feed) feed.innerHTML = '';
      properties.forEach(prop => {
        const card = renderPropertyCard(prop);
        if (feed) feed.appendChild(card);
        setupViewObserver(card, prop.id, prop.views || prop.views_count || 0);
      });

      // Render home featured properties preview
      const homeFeatured = document.getElementById('home-featured-properties');
      if (homeFeatured) {
        homeFeatured.innerHTML = properties.slice(0, 3).map(p => renderPropertyCard(p).outerHTML).join('');
      }

      initSmartVideoAutoplay();
      filterProperties();
      renderFavorites();
    }

    function renderPropertyCard(prop) {
      const card = document.createElement('div');
      card.className = 'post-card';
      card.dataset.search = [prop.title, prop.description, prop.city, prop.location, prop.property_type, prop.purpose, prop.price, prop.currency].filter(Boolean).join(' ').toLocaleLowerCase('ar');
      card.id = `property-${prop.id}`;

      const isLiked = userLikes.has(prop.id);
      const isFav = favorites.includes(prop.id);
      const likesCount = prop.property_likes ? prop.property_likes.length : 0;
      const commentsCount = prop.property_comments ? prop.property_comments.length : 0;
      const viewsCount = prop.views || prop.views_count || 0;

      let mediaHtml = '';
      if (prop.property_videos && prop.property_videos.length > 0) {
        mediaHtml = `
          <div class="media-container">
            <div class="video-wrapper">
              <video 
                src="${escapeHtml(safeMediaUrl(prop.property_videos[0].video_url))}#t=0.001" 
                preload="metadata" 
                playsinline 
                loop 
                controls 
                onplay="this.parentElement.classList.add('playing')" 
                onpause="this.parentElement.classList.remove('playing')"
                onclick="togglePlayVideo(this)">
              </video>
              <div class="play-overlay-btn"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div>
            </div>
          </div>
        `;
      } else {
        const imageUrl = (prop.property_images && prop.property_images.length > 0 && prop.property_images[0].image_url) 
          ? safeMediaUrl(prop.property_images[0].image_url) 
          : DEFAULT_REAL_ESTATE_IMAGE;

        mediaHtml = `
          <div class="media-container">
            <img class="post-media-item" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(prop.title || 'عرض عقاري')}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${DEFAULT_REAL_ESTATE_IMAGE}';">
          </div>
        `;
      }

      const relativeDate = getRelativeTime(prop.created_at);

      card.innerHTML = `
        <div class="post-header">
          <div class="publisher-info">
            <div class="publisher-avatar"><img src="https://i.postimg.cc/K8MCj1kp/IMG-20260916-WA0002.jpg" alt="شركة المحتسب وعرفة (الراضي)"></div>
            <div class="publisher-details">
              <span class="publisher-name">شركة المحتسب وعرفة (الراضي)</span>
              <span class="post-time">${relativeDate}</span>
            </div>
          </div>
          <button onclick="event.stopPropagation(); toggleFavorite('${prop.id}')" class="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200/60 dark:bg-slate-800 text-rose-500 transition active:scale-90" aria-label="المفضلة">
            <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
          </button>
        </div>
        <div class="post-body">
          ${prop.title ? `<div class="post-title">${escapeHtml(prop.title)}</div>` : ''}
          <div class="prop-meta-pills">
            ${prop.price ? `<span class="prop-pill"><svg class="svg-icon" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> ${escapeHtml(prop.price)} ${escapeHtml(prop.currency || '')}</span>` : ''}
            ${prop.purpose ? `<span class="prop-pill"><svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg> ${escapeHtml(prop.purpose)}</span>` : ''}
            ${prop.property_type ? `<span class="prop-pill"><svg class="svg-icon" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> ${escapeHtml(prop.property_type)}</span>` : ''}
            ${prop.city ? `<span class="prop-pill"><svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg> ${escapeHtml(prop.city)} ${prop.location ? '- ' + escapeHtml(prop.location) : ''}</span>` : ''}
          </div>
          ${prop.description ? `<div class="post-text">${escapeHtml(prop.description)}</div>` : ''}
        </div>
        ${mediaHtml}
        <div class="post-stats-row">
          <div class="stat-item">
            <svg class="svg-icon heart-icon" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.72-8.72 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            <span id="likes-count-${prop.id}">${likesCount}</span> إعجاب
          </div>
          <div style="display:flex; gap:12px;">
            <div class="stat-item">
              <svg class="svg-icon" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span id="views-count-${prop.id}">${viewsCount}</span> مشاهدة
            </div>
            <div class="stat-item">
              <svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span id="comments-count-${prop.id}">${commentsCount}</span> تعليق
            </div>
          </div>
        </div>
        <div class="post-actions-bar">
          <button class="action-button ${isLiked ? 'liked' : ''}" id="like-btn-${prop.id}" onclick="toggleLike('${prop.id}')">
            <svg class="svg-icon" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.72-8.72 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            <span>إعجاب</span>
          </button>
          <button class="action-button" onclick="toggleCommentsSection('${prop.id}')">
            <svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span>تعليق</span>
          </button>
          <button class="action-button" onclick="sharePost('${prop.id}')">
            <svg class="svg-icon" viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
            <span>مشاركة</span>
          </button>
        </div>
        <div class="comments-container" id="comments-box-${prop.id}">
          <div class="comments-list" id="comments-list-${prop.id}">جاري التحميل...</div>
          <div class="comment-input-wrap">
            <input type="text" id="comment-input-${prop.id}" placeholder="عبر عن رأيك..." dir="auto" lang="ar" autocomplete="off" maxlength="${APP_LIMITS.commentMaxLength}" onfocus="checkAuthBeforeAction()" onkeydown="if(event.key==='Enter') submitComment('${prop.id}')">
            <button class="comment-submit-btn" onclick="submitComment('${prop.id}')">نشر</button>
          </div>
        </div>
      `;

      return card;
    }

    function getViewerKey() {
      try {
        let key = localStorage.getItem('rady_visitor_id');
        if (!key) {
          key = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ('v-' + Date.now() + '-' + Math.random().toString(36).slice(2));
          localStorage.setItem('rady_visitor_id', key);
        }
        return key;
      } catch (e) { return null; }
    }

    // ظهور سلس عند التمرير لقسم "إدارة وتطوير الأعمال والحضور الرقمي" فقط، دون التأثير على أي قسم آخر
    function initProfileSectionReveal() {
      const el = document.getElementById('radi-profile-section');
      if (!el) return;
      if (!window.IntersectionObserver) { el.classList.add('radi-in-view'); return; }
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            el.classList.add('radi-in-view');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      observer.observe(el);
    }

    function setupViewObserver(cardElement, propertyId, currentViews) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !viewedProperties.has(propertyId)) {
            viewedProperties.add(propertyId);
            incrementViewCount(propertyId);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      observer.observe(cardElement);
    }

    async function incrementViewCount(propertyId) {
      try {
        const viewerKey = getViewerKey();
        const { data: newViews, error } = await sb.rpc('record_property_view', { row_id: propertyId, viewer_key: viewerKey });
        if (error) return;

        const countEl = document.getElementById(`views-count-${propertyId}`);
        if (countEl && typeof newViews === 'number') countEl.textContent = newViews;
      } catch (err) {}
    }

    function setupPropertiesViewsRealtime() {
      sb.channel('public:properties-views')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'properties' }, (payload) => {
          const updated = payload.new;
          if (!updated || updated.id === undefined) return;
          const countEl = document.getElementById(`views-count-${updated.id}`);
          if (countEl && updated.views !== undefined) {
            countEl.textContent = updated.views;
          }
        })
        .subscribe();
    }

    function togglePlayVideo(vid) {
      vid.muted = false;
      if (vid.paused) vid.play();
      else vid.pause();
    }

    async function toggleLike(propertyId) {
      if (!currentUser) { openAuthModal(); return; }
      if (likeRequests.has(propertyId)) return;
      likeRequests.add(propertyId);

      const btn = document.getElementById(`like-btn-${propertyId}`);
      const countEl = document.getElementById(`likes-count-${propertyId}`);
      let count = parseInt(countEl?.textContent || '0');

      if (userLikes.has(propertyId)) {
        userLikes.delete(propertyId);
        if (btn) btn.classList.remove('liked');
        count = Math.max(0, count - 1);
        if (countEl) countEl.textContent = count;
        await sb.from('property_likes').delete().eq('property_id', propertyId).eq('user_id', currentUser.id);
      } else {
        userLikes.add(propertyId);
        if (btn) btn.classList.add('liked');
        count = count + 1;
        if (countEl) countEl.textContent = count;
        const { error } = await sb.from('property_likes').insert({ property_id: propertyId, user_id: currentUser.id });
        if (error) { userLikes.delete(propertyId); if (btn) btn.classList.remove('liked'); if (countEl) countEl.textContent = Math.max(0, count - 1); showToast('تعذر حفظ الإعجاب الآن.', 'error'); }
      }
      likeRequests.delete(propertyId);
    }

    async function toggleCommentsSection(propertyId) {
      const box = document.getElementById(`comments-box-${propertyId}`);
      if (!box) return;
      if (box.style.display === 'block') {
        box.style.display = 'none';
      } else {
        box.style.display = 'block';
        await loadComments(propertyId);
      }
    }

    async function loadComments(propertyId) {
      const list = document.getElementById(`comments-list-${propertyId}`);
      if (!list) return;
      
      const { data: comments, error } = await sb
        .from('property_comments')
        .select('*')
        .eq('property_id', propertyId)
        .order('created_at', { ascending: true });

      if (error) {
        list.innerHTML = `<div class="empty-state compact">تعذر تحميل التعليقات الآن.</div>`;
        return;
      }

      if (!comments || comments.length === 0) {
        list.innerHTML = `<div style="font-size:12px;color:#85898d;text-align:center;padding:8px">لا توجد تعليقات بعد. كن أول المعلقين!</div>`;
        return;
      }

      const userIds = [...new Set(comments.map(c => c.user_id).filter(Boolean))];
      let profilesMap = {};

      if (userIds.length > 0) {
        const { data: profiles } = await sb.from('profiles').select('id, username').in('id', userIds);
        if (profiles) profiles.forEach(p => { if (p.username) profilesMap[p.id] = p.username; });
      }

      list.innerHTML = comments.map(c => {
        const userName = profilesMap[c.user_id] || 'مستخدم';
        const dateStr = getRelativeTime(c.created_at);

        return `
          <div class="comment-bubble">
            <div class="comment-meta">
              <span class="comment-user-name">${escapeHtml(userName)}</span>
              <span class="comment-date">${dateStr}</span>
            </div>
            <div class="comment-text" dir="${detectTextDirection(c.comment || '')}">${escapeHtml(c.comment || '')}</div>
          </div>
        `;
      }).join('');
    }

    async function submitComment(propertyId) {
      if (!currentUser) { openAuthModal(); return; }

      const input = document.getElementById(`comment-input-${propertyId}`);
      const text = input ? input.value.trim().replace(/\s{2,}/g, ' ') : '';
      if (!text) return;
      if (text.length > APP_LIMITS.commentMaxLength) { showToast(`التعليق طويل جدًا. الحد الأقصى ${APP_LIMITS.commentMaxLength} حرفًا.`, 'error'); return; }
      const lastSubmit = commentCooldowns.get(propertyId) || 0;
      if (Date.now() - lastSubmit < APP_LIMITS.commentCooldownMs) { showToast('يرجى الانتظار قليلًا قبل نشر تعليق آخر.', 'error'); return; }
      commentCooldowns.set(propertyId, Date.now());
      input.value = '';

      const { error } = await sb.from('property_comments').insert({
        property_id: propertyId,
        user_id: currentUser.id,
        comment: text
      });

      if (error) {
        commentCooldowns.delete(propertyId);
        showToast('تعذر نشر التعليق الآن. يرجى المحاولة لاحقًا.', "error");
        return;
      }

      const countEl = document.getElementById(`comments-count-${propertyId}`);
      if (countEl) {
        const newCount = parseInt(countEl.textContent || '0') + 1;
        countEl.textContent = newCount;
      }

      await loadComments(propertyId);
    }

    async function sharePost(propertyId) {
      const url = `${window.location.origin}${window.location.pathname}#property-${propertyId}`;
      try {
        if (navigator.share) {
          await navigator.share({title:'شركة المحتسب وعرفة (الراضي) — عرض عقاري', text:'شاهد هذا العرض العقاري من شركة المحتسب وعرفة (الراضي)', url});
          showToast('تمت المشاركة بنجاح', 'success');
        } else {
          await navigator.clipboard.writeText(url);
          showToast('تم نسخ رابط العرض بنجاح', 'success');
        }
      } catch (e) {
        if (e?.name !== 'AbortError') showToast('تعذر إكمال المشاركة', 'error');
      }
    }
