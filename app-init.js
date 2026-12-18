/* Application bootstrap */
    document.addEventListener('DOMContentLoaded', async () => {
      const savedTheme = localStorage.getItem('alradhi-theme') || 'light';
      applyTheme(savedTheme);
      applyTextSize(localStorage.getItem('alradhi-text-size') || 'medium');
      applyLanguage(localStorage.getItem('alradhi-language') || 'ar');
      
      const modalOverlay = document.getElementById('app-modal-overlay');
      if (modalOverlay) modalOverlay.addEventListener('click', (event) => { if (event.target === modalOverlay) closeModal(); });
      
      const searchInput = document.getElementById('propertySearch');
      if (searchInput) searchInput.addEventListener('input', filterProperties);

      // تحميل المحتوى الإداري قبل الرسم، مع fallback محلي عند غياب جداول Supabase.
      try { await loadManagedContent(); } catch (error) { console.info('Using local content fallback.'); }
      renderAll();
      initFloatingAssistantSystem();
      initToolbarTexts();
      initSmartNavigation();
      initProfileSectionReveal();

      try {
        await initUserSession();
        await fetchPosts();
        setupPropertiesViewsRealtime();
      } catch (error) {
        console.warn('Initial data load failed', error);
        const feed = document.getElementById('postsFeed');
        if (feed) feed.innerHTML = '<div class="empty-state"><i class="fa-solid fa-wifi"></i><p>الموقع يعمل، لكن العروض المباشرة غير متاحة مؤقتًا.</p></div>';
      }

      setTimeout(() => {
        const intro = document.getElementById('intro-screen');
        if (intro) {
          intro.style.opacity = '0';
          setTimeout(() => intro.remove(), 500);
        }
      }, 600);
    });
