/* Supabase client and global state */
    /* =============================================================
       Supabase Client & Official Configuration
    ============================================================= */
    const SUPABASE_URL = "https://ipjhnynottehhzukbhje.supabase.co";
    const SUPABASE_KEY = "sb_publishable_CVGI2bG9MOHc9oaOJ2GmLw_rm9T37li";
    const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const DEFAULT_REAL_ESTATE_IMAGE = "./assets/property-placeholder.svg";
    const APP_LIMITS = Object.freeze({
      commentMaxLength: 500,
      usernameMaxLength: 32,
      minPasswordLength: 8,
      commentCooldownMs: 5000,
      maxSearchLength: 80
    });

    function safeMediaUrl(value, fallback = DEFAULT_REAL_ESTATE_IMAGE) {
      const candidate = String(value || '').trim();
      if (!candidate) return fallback;
      try {
        const parsed = new URL(candidate, window.location.href);
        if (!['http:', 'https:'].includes(parsed.protocol)) return fallback;
        return parsed.href;
      } catch (error) {
        return fallback;
      }
    }

    let currentUser = null;
    let userProfile = null;
    let currentMode = "login";
    let userLikes = new Set();
    let viewedProperties = new Set();
    let videoObserver = null;
