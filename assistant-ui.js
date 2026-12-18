/* Floating assistant and chat interface */
    /* =============================================================
       AI Assistant Script Integration
    ============================================================= */
    let isAssistantChatOpen = false;
    let isFloatingFinished = false;

    const assistantAppearances = [
      { delay: 5000, direction: 'dir-right', msg: "أهلًا بك في شركة المحتسب وعرفة (الراضي) <i class=\"fa-solid fa-hand\"></i><br/>أنا المساعد الذكي الرسمي، كيف يمكنني مساعدتك؟" },
      { delay: 11000, direction: 'dir-left', msg: "هل تبحث عن خدماتنا، أرقام التواصل، أم موقع الشركة؟ <i class=\"fa-solid fa-building\"></i>" },
      { delay: 16500, direction: 'dir-right', msg: "إذا كان لديك أي سؤال عن الشركة ستجدني في الأعلى <i class=\"fa-solid fa-hand\"></i>" }
    ];

    function initFloatingAssistantSystem() {
      setTimeout(() => triggerAppearance(0), assistantAppearances[0].delay);
      setTimeout(() => triggerAppearance(1), assistantAppearances[1].delay);
      setTimeout(() => triggerFinalAppearance(), assistantAppearances[2].delay);
    }

    function triggerAppearance(index) {
      if (isAssistantChatOpen || isFloatingFinished) return;
      const btn = document.getElementById('floating-assistant-btn');
      const textEl = document.getElementById('floating-msg-text');
      const item = assistantAppearances[index];

      if (textEl) textEl.innerHTML = translateText(item.msg);
      if (btn) {
        btn.classList.remove('dir-left', 'dir-right', 'visible');
        btn.classList.add(item.direction);
        setTimeout(() => { if (!isAssistantChatOpen && !isFloatingFinished) btn.classList.add('visible'); }, 50);
        setTimeout(() => { if (!isAssistantChatOpen && !isFloatingFinished) btn.classList.remove('visible'); }, 3200);
      }
    }

    function triggerFinalAppearance() {
      if (isAssistantChatOpen || isFloatingFinished) return;
      const btn = document.getElementById('floating-assistant-btn');
      const textEl = document.getElementById('floating-msg-text');
      const item = assistantAppearances[2];

      if (textEl) textEl.innerHTML = translateText(item.msg);
      if (btn) {
        btn.classList.remove('dir-left', 'dir-right', 'visible');
        btn.classList.add(item.direction);
        setTimeout(() => { if (!isAssistantChatOpen && !isFloatingFinished) btn.classList.add('visible'); }, 50);
        setTimeout(() => { if (!isAssistantChatOpen && !isFloatingFinished) animateAssistantToToolbar(); }, 1800);
      }
    }

    function animateAssistantToToolbar() {
      const floatingBtn = document.getElementById('floating-assistant-btn');
      if (!floatingBtn) return;

      const isDesktop = window.innerWidth >= 1024;
      const targetBtn = isDesktop ? document.getElementById('dt-toolbar-assistant-btn') : document.getElementById('mb-toolbar-assistant-btn');

      if (!targetBtn) {
        floatingBtn.classList.remove('visible');
        isFloatingFinished = true;
        return;
      }

      const floatingRect = floatingBtn.getBoundingClientRect();
      const targetRect = targetBtn.getBoundingClientRect();

      const deltaX = (targetRect.left + targetRect.width / 2) - (floatingRect.left + floatingRect.width / 2);
      const deltaY = (targetRect.top + targetRect.height / 2) - (floatingRect.top + floatingRect.height / 2);

      floatingBtn.classList.add('animating-to-toolbar');
      floatingBtn.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.2)`;

      setTimeout(() => {
        floatingBtn.classList.remove('visible', 'animating-to-toolbar');
        floatingBtn.style.transform = '';
        targetBtn.classList.add('toolbar-target-glow');
        setTimeout(() => targetBtn.classList.remove('toolbar-target-glow'), 1300);
        isFloatingFinished = true;
      }, 1600);
    }

    const subtextPhrases = [
      "المساعد الذكي الرسمي لشركة المحتسب وعرفة (الراضي)",
      "إجابات معتمدة ودقيقة عن خدماتنا وعناويننا",
      "أرقام المبيعات، التسويق، وواتساب الشركة",
      "شركة المحتسب وعرفة (الراضي)"
    ];

    let currentSubtextIdx = 0;
    let subtextTimer = null;
    let isUserTyping = false;
    let isThinking = false;

    function setAssistantSubtext(text) {
      const subEl = document.getElementById('assistant-header-subtext');
      if (!subEl) return;
      subEl.classList.add('opacity-0');
      setTimeout(() => {
        subEl.textContent = translateText(text);
        subEl.classList.remove('opacity-0');
      }, 300);
    }

    function startSubtextRotation() {
      if (subtextTimer) clearInterval(subtextTimer);
      subtextTimer = setInterval(() => {
        if (!isUserTyping && !isThinking) {
          currentSubtextIdx = (currentSubtextIdx + 1) % subtextPhrases.length;
          setAssistantSubtext(subtextPhrases[currentSubtextIdx]);
        }
      }, 6500);
    }

    function handleInputStateChange() {
      const input = document.getElementById('chat-full-input');
      if (!input) return;
      if (input.value.trim().length > 0) {
        isUserTyping = true;
        setAssistantSubtext("يكتب الآن...");
      } else {
        isUserTyping = false;
        if (!isThinking) setAssistantSubtext(subtextPhrases[currentSubtextIdx]);
      }
    }

    function initToolbarTexts() {
      const textContainer = document.getElementById('dt-toolbar-ai-text');
      if (!textContainer) return;
      const toolbarPhrases = ["سؤالك بداية الحل", "أنا هنا لمساعدتك", "المساعد الذكي للراضي"];
      let tIdx = 0;
      setInterval(() => {
        tIdx = (tIdx + 1) % toolbarPhrases.length;
        textContainer.style.opacity = '0';
        setTimeout(() => {
          textContainer.textContent = translateText(toolbarPhrases[tIdx]);
          textContainer.style.opacity = '1';
        }, 300);
      }, 7000);
    }

    function handleFloatingAssistantClick() { openFullAssistant(); }

    function openFullAssistant() {
      const overlay = document.getElementById('chat-full-overlay');
      const btn = document.getElementById('floating-assistant-btn');
      if (!overlay) return;

      isAssistantChatOpen = true;
      if (btn) btn.classList.remove('visible');

      document.body.style.overflow = 'hidden';
      overlay.classList.add('active');

      if (chatHistory.length === 0) {
        const welcomeMessage = `مرحبًا بك في شركة المحتسب وعرفة (الراضي) <i class="fa-solid fa-hand"></i>\nأنا المساعد الذكي الرسمي، كيف يمكنني مساعدتك اليوم؟`;
        addAssistantChatMessage(welcomeMessage);
        setAssistantSubtext("أهلاً بك في شركة المحتسب وعرفة (الراضي)");
        updateSmartChipsSuggestions('general');
      } else {
        setAssistantSubtext("كيف يمكنني مساعدتك الآن؟");
      }
      
      startSubtextRotation();
    }

    function closeFullAssistant() {
      const overlay = document.getElementById('chat-full-overlay');
      if (!overlay) return;
      document.body.style.overflow = '';
      overlay.classList.remove('active');
      isAssistantChatOpen = false;
      if (subtextTimer) clearInterval(subtextTimer);
    }

    function updateSmartChipsSuggestions(intentContext, dynamicSuggestions) {
      currentIntentContext = intentContext;
      const container = document.getElementById('chat-suggestions-container');
      if (!container) return;

      if (dynamicSuggestions && dynamicSuggestions.length > 0) {
        container.innerHTML = dynamicSuggestions.map(item => `
          <button onclick="handleSuggestionClick('${item.query}')" class="ai-chip-btn">
            <span>${translateText(item.text)}</span>
          </button>
        `).join('');
        return;
      }

      let items = [
        { text: 'العروض المتوفرة حالياً', query: 'شو المتوفر حالياً؟' },
        { text: 'نظام التقسيط', query: 'كيف نظام التقسيط؟' },
        { text: 'مجموعات واتساب', query: 'عندكم مجموعات واتساب؟' },
        { text: 'عن الشركة', query: 'احكيلي عن شركة المحتسب وعرفة (الراضي)' },
        { text: 'رقم المبيعات', query: 'بدي رقم المبيعات' },
        { text: 'موقع الشركة', query: 'وين موقعكم؟' }
      ];

      container.innerHTML = items.slice(0, 5).map(item => `
        <button onclick="handleSuggestionClick('${item.query}')" class="ai-chip-btn">
          <span>[ ${translateText(item.text)} ]</span>
        </button>
      `).join('');
    }

    function handleSuggestionClick(queryText) {
      const input = document.getElementById('chat-full-input');
      if (input) {
        input.value = queryText;
        handleInputStateChange();
        sendFullChatMessage();
      }
    }

    function addAssistantChatMessage(text) {
      chatHistory.push({ sender: 'bot', text });
      renderChatMessages();
    }

    function addUserChatMessage(text) {
      chatHistory.push({ sender: 'user', text });
      renderChatMessages();
    }

    function renderChatMessages() {
      const body = document.getElementById('chat-full-body');
      if (!body) return;

      body.innerHTML = chatHistory.map(msg => {
        const isUser = msg.sender === 'user';
        const visibleMessage = (!isUser && currentLanguage === 'en') ? translateText(msg.text) : msg.text;
        const formattedText = visibleMessage.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

        return `
          <div class="flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''} msg-anim">
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${isUser ? 'bg-slate-700 text-white' : 'bg-[#0B1F33] text-brand-gold border border-brand-gold/40'} text-sm shadow-sm">
              ${isUser ? '<i class="fa-solid fa-user"></i>' : `
                <svg viewBox="0 0 24 24" fill="none" class="w-5 h-5 text-brand-gold">
                  <rect x="5" y="6" width="14" height="12" rx="3" stroke="currentColor" stroke-width="2" />
                  <path d="M12 2V6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                  <circle cx="12" cy="2" r="1.25" fill="currentColor" />
                  <circle cx="9" cy="11" r="1.5" class="robot-eye-glow" fill="currentColor" />
                  <circle cx="15" cy="11" r="1.5" class="robot-eye-glow" fill="currentColor" />
                  <path d="M9.5 15C10.2 15.6 11.1 16 12 16C12.9 16 13.8 15.6 14.5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                  <path d="M2 11H5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                  <path d="M19 11H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                </svg>
              `}
            </div>
            <div class="max-w-[85%] sm:max-w-[78%] rounded-2xl p-3.5 text-xs sm:text-sm font-bold leading-relaxed shadow-sm ${
              isUser 
                ? 'bg-brand-gold text-navy font-black rounded-tr-none' 
                : 'bg-white dark:bg-slate-800 text-[#0B1F33] dark:text-slate-100 border border-slate-200/60 dark:border-white/10 rounded-tl-none'
            }">
              ${formattedText}
            </div>
          </div>
        `;
      }).join('');

      body.scrollTop = body.scrollHeight;
    }

    function showTypingIndicator() {
      const body = document.getElementById('chat-full-body');
      if (!body) return;

      const indicatorHtml = `
        <div id="typing-indicator" class="flex items-center gap-3 msg-anim">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F33] text-brand-gold border border-brand-gold/40 text-sm">
            <svg viewBox="0 0 24 24" fill="none" class="w-5 h-5 text-brand-gold">
              <rect x="5" y="6" width="14" height="12" rx="3" stroke="currentColor" stroke-width="2" />
              <path d="M12 2V6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <circle cx="12" cy="2" r="1.25" fill="currentColor" />
              <circle cx="9" cy="11" r="1.5" class="robot-eye-glow" fill="currentColor" />
              <circle cx="15" cy="11" r="1.5" class="robot-eye-glow" fill="currentColor" />
              <path d="M9.5 15C10.2 15.6 11.1 16 12 16C12.9 16 13.8 15.6 14.5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              <path d="M2 11H5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <path d="M19 11H22" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-white/10 p-3 rounded-2xl rounded-tl-none flex items-center gap-1.5">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      `;
      body.insertAdjacentHTML('beforeend', indicatorHtml);
      body.scrollTop = body.scrollHeight;
    }

    function removeTypingIndicator() {
      const el = document.getElementById('typing-indicator');
      if (el) el.remove();
    }
