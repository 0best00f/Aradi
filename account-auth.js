/* Auth modal, profile, toast, search filter, helpers */
    function openAuthModal() { 
      const modal = document.getElementById('authModal');
      if (modal) { modal.style.display = 'flex'; modal.classList.remove('hidden'); }
    }
    function closeAuthModal() { 
      const modal = document.getElementById('authModal');
      if (modal) { modal.style.display = 'none'; modal.classList.add('hidden'); }
    }

    function switchTab(mode) {
      currentMode = mode;
      document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
      document.getElementById('tabRegister').classList.toggle('active', mode === 'register');
      document.getElementById('authName').style.display = mode === 'register' ? 'block' : 'none';
      document.getElementById('authSubmitBtn').textContent = mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب';
    }

    async function handleAuthSubmit() {
      const email = document.getElementById('authEmail').value.trim();
      const password = document.getElementById('authPassword').value;
      const username = document.getElementById('authName').value.trim();

      if (!email || !password) {
        showToast('يرجى ملء البريد الإلكتروني وكلمة المرور.', "error");
        return;
      }

      if (currentMode === 'register') {
        if (!username) {
          showToast('يرجى كتابة اسم المستخدم.', "error");
          return;
        }
        if (username.length > APP_LIMITS.usernameMaxLength) {
          showToast(`اسم المستخدم طويل جدًا. الحد الأقصى ${APP_LIMITS.usernameMaxLength} حرفًا.`, 'error');
          return;
        }
        if (password.length < APP_LIMITS.minPasswordLength) {
          showToast(`كلمة المرور يجب أن تكون ${APP_LIMITS.minPasswordLength} أحرف على الأقل.`, 'error');
          return;
        }

        const { data: authData, error } = await sb.auth.signUp({
          email, password,
          options: { data: { username: username } }
        });

        if (error) {
          showToast('تعذر إنشاء الحساب. تحقق من البيانات وحاول مرة أخرى.', "error");
        } else {
          if (authData.user) {
            await sb.from('profiles').upsert({
              id: authData.user.id,
              username: username,
              updated_at: new Date().toISOString()
            });
          }
          showToast('تم إنشاء الحساب بنجاح!', "success");
          closeAuthModal();
          await initUserSession();
          await fetchPosts();
        }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          showToast('تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.', "error");
        } else {
          closeAuthModal();
          await initUserSession();
          await fetchPosts();
        }
      }
    }

    function openEditModal() {
      if (!userProfile) return;
      document.getElementById('editName').value = userProfile.username || currentUser?.user_metadata?.username || '';
      const modal = document.getElementById('editProfileModal');
      if (modal) { modal.style.display = 'flex'; modal.classList.remove('hidden'); }
    }
    function closeEditModal() {
      const modal = document.getElementById('editProfileModal');
      if (modal) { modal.style.display = 'none'; modal.classList.add('hidden'); }
    }

    async function handleSaveProfile() {
      if (!currentUser) return;
      const newUsername = document.getElementById('editName').value.trim().replace(/\s{2,}/g, ' ');

      if (!newUsername) {
        showToast('يرجى كتابة اسم مستخدم جديد.', "error");
        return;
      }
      if (newUsername.length > APP_LIMITS.usernameMaxLength) {
        showToast(`اسم المستخدم طويل جدًا. الحد الأقصى ${APP_LIMITS.usernameMaxLength} حرفًا.`, 'error');
        return;
      }

      const { error } = await sb.from('profiles').upsert({
        id: currentUser.id,
        username: newUsername,
        updated_at: new Date().toISOString()
      });

      if (!error) {
        showToast('تم تحديث اسم المستخدم بنجاح.', "success");
        closeEditModal();
        await fetchUserProfile();
        updateUserUI();
        await fetchPosts();
      } else {
        showToast('تعذر تحديث البيانات الآن. يرجى المحاولة لاحقًا.', "error");
      }
    }

    async function handleLogout() {
      await sb.auth.signOut();
      currentUser = null;
      userProfile = null;
      updateUserUI();
      await fetchPosts();
    }

    function checkAuthBeforeAction() {
      if (!currentUser) { openAuthModal(); return false; }
      return true;
    }

    function detectTextDirection(text) {
      const value = String(text || '').trim();
      if (!value) return 'auto';
      return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(value.charAt(0)) ? 'rtl' : 'ltr';
    }

    let appToastTimer = null;
    function showToast(message, type = 'success') {
      const toast = document.getElementById('appToast');
      if (!toast) return;
      clearTimeout(appToastTimer);
      toast.textContent = String(message || '');
      toast.className = 'toast-popup show ' + (type === 'error' ? 'error' : 'success');
      appToastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
    }

    function filterProperties() {
      const input = document.getElementById('propertySearch');
      const query = (input?.value || '').trim().slice(0, APP_LIMITS.maxSearchLength).toLocaleLowerCase('ar');
      const cards = [...document.querySelectorAll('#postsFeed .post-card')];
      let visible = 0;
      cards.forEach(card => {
        const match = !query || (card.dataset.search || '').includes(query);
        card.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      const count = document.getElementById('searchCount');
      if (count) count.textContent = query ? `${visible} نتيجة` : 'كل العروض';
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }
