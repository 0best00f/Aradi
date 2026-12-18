/* Scroll progress and smart header / bottom navigation */
    const navigationState = {
      lastY: 0,
      refY: 0,
      movingDown: false,
      ticking: false,
      atFooter: false, // true once the user has reached the very end of the page
      locked: false,
      barState: 'visible' // 'visible' -> bars shown, 'hidden' -> bars hidden (Facebook-style, together)
    };

    function setToolbarVisibility(show) {
      const desktopToolbar = document.getElementById('site-toolbar');
      const mobileToolbar = document.getElementById('mobile-toolbar');
      [desktopToolbar, mobileToolbar].forEach(el => {
        if (el) el.classList.toggle('nav-hidden', !show);
      });
    }

    // Bottom navigation behaviour (never covers content, never shifts layout):
    //  • Mid-page            -> always visible (floating).
    //  • Passing the footer  -> slides away while the user keeps scrolling down, so it
    //                           can't sit on top of footer text, phone numbers, socials...
    //  • Reaching the end    -> slides back in; the footer reserves space for it (CSS), so
    //                           the last line of content stays fully readable above it.
    //  • Scrolling back up   -> slides in again at once.
    function setBottomNavHidden(hidden) {
      const bottomNav = document.getElementById('bottom-nav');
      if (!bottomNav) return;
      bottomNav.classList.remove('nav-docked');
      bottomNav.classList.toggle('nav-hidden', hidden);
    }

    function applyBarState(footerOverlapsNav) {
      if (navigationState.locked) return;
      const show = navigationState.barState === 'visible';
      setToolbarVisibility(show);
      // Hide whenever the floating nav would sit on top of footer content — in either scroll
      // direction — and bring it back only once the real end of the page is reached
      // (the footer has reserved space for it there).
      setBottomNavHidden(footerOverlapsNav && !navigationState.atFooter);
    }

    function updateSmartNavigation() {
      const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const modalOpen = document.getElementById('app-modal-overlay')?.classList.contains('hidden') === false;
      navigationState.locked = modalOpen;

      const bar = document.getElementById('scroll-progress');
      if (bar) bar.style.transform = `scaleX(${maxY ? Math.min(1, y / maxY) : 0})`;

      const NEAR_TOP = 24;       // px from the very top treated as "at rest"
      const FLIP_THRESHOLD = 14; // px of sustained travel required before the state flips
      const END_BUFFER = 8;      // px from the true end that counts as "arrived"

      navigationState.atFooter = maxY <= END_BUFFER || y >= maxY - END_BUFFER;

      // Would the floating nav (in its visible position) overlap the footer right now?
      const footerEl = document.querySelector('footer');
      const navEl = document.getElementById('bottom-nav');
      const navTopWhenVisible = window.innerHeight - (navEl ? navEl.offsetHeight : 72) - 28;
      const footerOverlapsNav = !!footerEl && footerEl.getBoundingClientRect().top < navTopWhenVisible;

      if (!modalOpen) {
        const rawDelta = y - navigationState.lastY;

        // Reset the measuring point whenever the drag direction reverses,
        // so only a *sustained* swipe (not a tiny jitter) can flip the state.
        if (rawDelta > 0.5 && !navigationState.movingDown) {
          navigationState.movingDown = true;
          navigationState.refY = navigationState.lastY;
        } else if (rawDelta < -0.5 && navigationState.movingDown) {
          navigationState.movingDown = false;
          navigationState.refY = navigationState.lastY;
        }

        if (y <= NEAR_TOP) {
          navigationState.barState = 'visible';
          navigationState.refY = y;
        } else {
          const travelled = y - navigationState.refY;
          if (travelled > FLIP_THRESHOLD) {
            navigationState.barState = 'hidden'; // scrolling down -> bars hide
            navigationState.refY = y;
          } else if (travelled < -FLIP_THRESHOLD) {
            navigationState.barState = 'visible'; // scrolling up -> bars show
            navigationState.refY = y;
          }
        }

        applyBarState(footerOverlapsNav);
      }
      navigationState.lastY = y;
      navigationState.ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!navigationState.ticking) {
        window.requestAnimationFrame(updateSmartNavigation);
        navigationState.ticking = true;
      }
    }, { passive: true });

    function initSmartNavigation() {
      updateSmartNavigation();
    }

    document.addEventListener('keydown', e => { 
      if (e.key === 'Escape') {
        closeModal(); 
        closeFullAssistant();
        closeAuthModal();
        closeEditModal();
      }
    });
