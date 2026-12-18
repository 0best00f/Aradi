/* Assistant intents, data service and answers */
    /* =============================================================
       طبقة بيانات المساعد الذكي (assistantDataService)
       تصل مباشرة إلى appData.properties (المصدر الحي من Supabase عبر fetchPosts)
       ولا تُخزَّن فيها أي بيانات ثابتة — كل شيء يُقرأ لحظياً من قاعدة البيانات.
    ============================================================= */
    const RADI_INTENTS = {
      PROPERTY_SEARCH: 'PROPERTY_SEARCH',
      PROPERTY_BY_LOCATION: 'PROPERTY_BY_LOCATION',
      DELETED_PROPERTIES: 'DELETED_PROPERTIES',
      WHATSAPP_GROUPS: 'WHATSAPP_GROUPS',
      INSTALLMENT_INFO: 'INSTALLMENT_INFO',
      INSTALLMENT_CALCULATION: 'INSTALLMENT_CALCULATION',
      COMPANY_LOCATIONS: 'COMPANY_LOCATIONS',
      COMPANY_INFO: 'COMPANY_INFO',
      CONTACT: 'CONTACT',
      GENERAL_QUESTION: 'GENERAL_QUESTION'
    };

    // تطبيع النص العربي (إزالة التشكيل، توحيد الألف/الياء/التاء المربوطة، إزالة الفراغات) لمطابقة أدق لأسماء المناطق
    function normalizeArabic(text) {
      return String(text || '')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[إأآا]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, '')
        .toLowerCase()
        .trim();
    }

    function buildRegionIndex() {
      const index = [];
      RADI_REGIONS.forEach(r => index.push({ norm: normalizeArabic(r), canonical: r }));
      Object.entries(RADI_REGION_ALIASES).forEach(([alias, canonical]) => index.push({ norm: normalizeArabic(alias), canonical }));
      return index.sort((a, b) => b.norm.length - a.norm.length);
    }
    const RADI_REGION_INDEX = buildRegionIndex();

    // يحاول التعرف على اسم منطقة رسمي من نص المستخدم مهما اختلفت طريقة كتابته
    function resolveRegionQuery(rawText) {
      const norm = normalizeArabic(rawText);
      if (!norm) return null;
      const found = RADI_REGION_INDEX.find(entry => norm.includes(entry.norm));
      return found ? found.canonical : null;
    }

    function propertyMatchesRegion(prop, regionQuery) {
      const normQuery = normalizeArabic(regionQuery);
      if (!normQuery) return false;
      const haystack = normalizeArabic([prop.city, prop.location, prop.title].filter(Boolean).join(' '));
      return haystack.includes(normQuery);
    }

    const assistantDataService = {
      // 1. المنشورات الحالية (appData.properties يُحدَّث تلقائياً من Supabase في fetchPosts، لذلك أي منشور جديد أو محذوف أو سعر معدَّل ينعكس هنا فوراً بدون أي تعديل بالكود)
      getActiveProperties() {
        return Array.isArray(appData.properties) ? appData.properties : [];
      },
      searchPropertiesByRegion(regionQuery) {
        if (!regionQuery) return [];
        return this.getActiveProperties().filter(p => propertyMatchesRegion(p, regionQuery));
      },
      searchPropertiesFreeText(text) {
        const norm = normalizeArabic(text);
        if (!norm) return [];
        return this.getActiveProperties().filter(p => {
          const hay = normalizeArabic([p.title, p.description, p.city, p.location, p.property_type, p.purpose].filter(Boolean).join(' '));
          return hay.includes(norm);
        });
      },
      searchPropertiesByBudget(maxPrice) {
        if (!maxPrice) return [];
        return this.getActiveProperties().filter(p => {
          const price = parseFloat(String(p.price || '').replace(/[^\d.]/g, ''));
          return !isNaN(price) && price > 0 && price <= maxPrice;
        });
      },
      // 3. مجموعات واتساب الحقيقية الموجودة فعلياً في الموقع (لا روابط مُخترعة)
      getWhatsappGroups(filterText) {
        if (!filterText) return RADI_WHATSAPP_GROUPS.slice();
        const numMatch = String(filterText).match(/\d+/);
        if (numMatch) {
          const target = numMatch[0].replace(/^0+/, '');
          const found = RADI_WHATSAPP_GROUPS.filter(g => g.num.replace(/^0+/, '') === target);
          if (found.length) return found;
        }
        return RADI_WHATSAPP_GROUPS.slice();
      },
      // 4. سجل المنشورات المحذوفة (اختياري): إن وُجد جدول deleted_properties في Supabase يُستعلَم عنه هنا فقط عند سؤال المستخدم عن معلومات سابقة.
      // إن لم يوجد الجدول بعد، يُعيد المساعد قائمة فارغة بأمان بدلاً من اختراع معلومات.
      async getDeletedPropertiesByRegion(regionQuery) {
        try {
          const { data, error } = await sb.from('deleted_properties').select('*').limit(100);
          if (error || !Array.isArray(data)) return [];
          return data.filter(p => propertyMatchesRegion(p, regionQuery));
        } catch (e) {
          return [];
        }
      }
    };

    function calculateInstallmentPlan(price, down, months) {
      const remaining = Math.max(Number(price) - Number(down), 0);
      const monthly = months ? remaining / months : 0;
      return { price: Number(price), down: Number(down), remaining, monthly, months };
    }

    // يستخرج القيم المالية من نص المستخدم مع فهم "ألف/آلاف" كمضاعف، ويتجاهل الأرقام المرتبطة بمدة زمنية (شهر/أشهر)
    function parseMoneyNumbers(text) {
      const regex = /(\d+(?:[.,]\d+)?)\s*(ألف|الف|آلاف|الاف|شهرا|أشهر|اشهر|شهر)?/g;
      const results = [];
      let m;
      while ((m = regex.exec(text))) {
        let val = parseFloat(m[1].replace(/,/g, ''));
        if (isNaN(val)) continue;
        const unit = m[2];
        if (unit === 'ألف' || unit === 'الف' || unit === 'آلاف' || unit === 'الاف') val *= 1000;
        else if (unit === 'شهرا' || unit === 'أشهر' || unit === 'اشهر' || unit === 'شهر') continue;
        results.push(val);
      }
      return results;
    }

    function extractMonthsFromText(clean) {
      if (/سنتين|سنتان/.test(clean)) return 24;
      if (/سنة|سنه/.test(clean)) return 12;
      const m = clean.match(/(\d+)\s*(شهر|أشهر|اشهر)/);
      if (m) return parseInt(m[1], 10);
      return null;
    }

    function monthsLabel(months) {
      if (months === 12) return 'سنة';
      if (months === 24) return 'سنتين';
      return `${months} شهراً`;
    }

    function formatUsd(n) {
      return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
    }

    function handleInstallmentCalculation(rawQuery, clean) {
      const numbers = parseMoneyNumbers(rawQuery);
      const months = extractMonthsFromText(clean);

      if (numbers.length >= 2) {
        const [price, down] = numbers;
        const calc = calculateInstallmentPlan(price, down, months);
        const monthlyLine = months
          ? `\nوعلى مدة ${monthsLabel(months)}، يكون القسط الشهري التقريبي: **${formatUsd(calc.monthly)}$**`
          : `\nحدد لي مدة التقسيط (سنة أو سنتين مثلاً) لأحسب لك القسط الشهري.`;
        return {
          response: `بحسب الأرقام المُدخلة:\nسعر العقار: **${formatUsd(price)}$**\nالدفعة الأولى: **${formatUsd(down)}$**\nالمبلغ المتبقي: **${formatUsd(calc.remaining)}$**${monthlyLine}\n\n(هذا حساب تقريبي، والقيمة النهائية للأقساط تخضع للاتفاق بين الطرفين).`,
          context: 'installment_calc'
        };
      }

      if (numbers.length === 1 && months) {
        const remaining = numbers[0];
        const monthly = remaining / months;
        return {
          response: `إذا كان المبلغ المتبقي **${formatUsd(remaining)}$** على مدة ${monthsLabel(months)}، فإن القسط الشهري التقريبي هو:\n**${formatUsd(monthly)}$ شهرياً**\n\n(حساب تقريبي، والقيمة النهائية تخضع للاتفاق).`,
          context: 'installment_calc'
        };
      }

      return {
        response: `لحساب التقسيط أرسل لي سعر العقار والدفعة الأولى، مثلاً: "سعر العقار 30 ألف والدفعة الأولى 5 آلاف"، وسأحسب لك المبلغ المتبقي والقسط الشهري التقريبي.`,
        context: 'installment_info'
      };
    }

    // 10. Intent Detection — يصنّف سؤال المستخدم قبل تحديد المصدر المناسب للإجابة
    function detectIntent(rawQuery, clean) {
      const hasMoney = /\d/.test(rawQuery);
      const calcWords = /قديش|كم يتبقى|كم يصير|بيضل|بضل|بالشهر|شهريا|شهرياً|كل شهر|قسط شهري/;
      const installmentWords = /تقسيط|قسط|اقساط|أقساط|دفعة اولى|الدفعة الأولى|دفعة أولى/;
      const deletedWords = /كان في|كان يوجد|سابقا|سابقاً|قبل|محذوف|اتحذف|انحذف|لم يعد موجود|لسا موجود/;
      const propertyWords = /عقار|عقارات|شقة|شقق|بيت|بيوت|محل|أرض|ارض|منشور|عروض|شي متوفر|في شي|شو عندكم|المتوفر|بدي/;

      if (installmentWords.test(clean) && hasMoney && calcWords.test(clean)) return RADI_INTENTS.INSTALLMENT_CALCULATION;
      if (hasMoney && calcWords.test(clean) && (extractMonthsFromText(clean) || parseMoneyNumbers(rawQuery).length >= 2)) return RADI_INTENTS.INSTALLMENT_CALCULATION;
      if (installmentWords.test(clean)) return RADI_INTENTS.INSTALLMENT_INFO;

      if (/واتساب|whatsapp|مجموعة/.test(clean)) return RADI_INTENTS.WHATSAPP_GROUPS;

      const region = resolveRegionQuery(rawQuery);
      if (deletedWords.test(clean) && region) return RADI_INTENTS.DELETED_PROPERTIES;
      if (region) return RADI_INTENTS.PROPERTY_BY_LOCATION;
      if (propertyWords.test(clean)) return RADI_INTENTS.PROPERTY_SEARCH;

      if (clean.includes('مدير') || clean.includes('المؤسس') || clean.includes('حسام')) return RADI_INTENTS.COMPANY_INFO;
      if (clean.includes('اسم الشركة') || clean.includes('شو اسم') || clean.includes('احكيلي') || clean.includes('عن شركة') || clean.includes('من نحن')) return RADI_INTENTS.COMPANY_INFO;
      if (clean.includes('رقم المبيعات') || clean.includes('مبيعات')) return RADI_INTENTS.CONTACT;
      if (clean.includes('وين') || clean.includes('موقع') || clean.includes('عنوان') || clean.includes('فروع')) return RADI_INTENTS.COMPANY_LOCATIONS;

      return RADI_INTENTS.GENERAL_QUESTION;
    }

    // 13. عرض النتائج داخل المحادثة كبطاقات بدل نص طويل
    function viewPropertyFromAssistant(id) {
      closeFullAssistant();
      switchView('properties');
      setTimeout(() => {
        const el = document.getElementById('property-' + id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
    }

    function buildPropertyCardsHtml(list) {
      const cards = list.slice(0, 8).map(p => {
        const img = (p.property_images && p.property_images[0] && p.property_images[0].image_url) || DEFAULT_REAL_ESTATE_IMAGE;
        const priceLine = p.price ? `${escapeHtml(p.price)} ${escapeHtml(p.currency || '')}` : 'السعر عند الطلب';
        const locLine = [p.city, p.location].filter(Boolean).map(escapeHtml).join(' - ') || '—';
        return `<div class="ai-property-card">
          <img src="${img}" alt="${escapeHtml(p.title || 'عقار')}" loading="lazy" onerror="this.onerror=null;this.src='${DEFAULT_REAL_ESTATE_IMAGE}';">
          <div class="ai-property-card-body">
            <div class="ai-property-card-title">${escapeHtml(p.title || 'عرض عقاري')}</div>
            <div class="ai-property-card-meta"><span><i class="fa-solid fa-location-dot"></i> ${locLine}</span></div>
            <div class="ai-property-card-price">${priceLine}</div>
            <button type="button" onclick="viewPropertyFromAssistant('${String(p.id).replace(/'/g, "\\'")}')" class="ai-action-btn ai-action-btn-link"><i class="fa-solid fa-eye text-[10px]"></i><span>عرض المنشور</span></button>
          </div>
        </div>`;
      }).join('');
      return `<div class="ai-cards-scroll">${cards}</div>`;
    }

    function buildWaGroupsHtml(list) {
      const cards = list.map(g => `<div class="ai-wa-mini-card">
          <span class="radi-wa-icon"><i class="fa-brands fa-whatsapp"></i></span>
          <h4 class="radi-wa-name">${escapeHtml(g.name)}</h4>
          <a href="${g.url}" target="_blank" rel="noopener" class="ai-action-btn ai-action-btn-wa"><i class="fa-brands fa-whatsapp text-xs"></i><span>انضمام</span></a>
        </div>`).join('');
      return `<div class="ai-cards-scroll">${cards}</div>`;
    }

    // 11 و14: ترتيب مصادر المعلومة، وعدم اختراع أي إجابة غير موجودة فعلياً في البيانات
    async function processUserQuerySmart(query) {
      const rawQuery = String(query || '');
      const clean = rawQuery.trim().toLowerCase();

      const createCallBtn = (phone) => `<a href="tel:${phone}" class="ai-action-btn ai-action-btn-call"><i class="fa-solid fa-phone text-[10px]"></i><span>اتصال الآن</span></a>`;
      const createWaBtn = (phone) => `<a href="https://wa.me/963${phone.substring(1)}" target="_blank" rel="noopener" class="ai-action-btn ai-action-btn-wa"><i class="fa-brands fa-whatsapp text-xs"></i><span>تواصل الآن</span></a>`;
      const createMapBtn = (url, label="فتح الموقع") => `<a href="${url}" target="_blank" rel="noopener" class="ai-action-btn ai-action-btn-map"><i class="fa-solid fa-map-location-dot text-[10px]"></i><span>${label}</span></a>`;

      if (!clean) {
        return { response: officialKnowledgeBase.fallbackMsg, context: 'general' };
      }

      const intent = detectIntent(rawQuery, clean);

      switch (intent) {
        case RADI_INTENTS.INSTALLMENT_CALCULATION:
          return handleInstallmentCalculation(rawQuery, clean);

        case RADI_INTENTS.INSTALLMENT_INFO:
          return { response: officialKnowledgeBase.installmentPlan, context: 'installment_info' };

        case RADI_INTENTS.WHATSAPP_GROUPS: {
          const groups = assistantDataService.getWhatsappGroups(rawQuery);
          if (!groups.length) {
            return { response: 'لم أجد حالياً مجموعة واتساب متاحة مطابقة لطلبك.', context: 'whatsapp_groups' };
          }
          return { response: `مجموعات واتساب شركة المحتسب وعرفة (الراضي) المتوفرة حالياً:${buildWaGroupsHtml(groups)}`, context: 'whatsapp_groups' };
        }

        case RADI_INTENTS.DELETED_PROPERTIES: {
          const region = resolveRegionQuery(rawQuery);
          if (!region) return { response: 'من فضلك حدد اسم المنطقة التي تسأل عنها.', context: 'general' };
          const active = assistantDataService.searchPropertiesByRegion(region);
          if (active.length) {
            return { response: `نعم، لا يزال يوجد حالياً منشور متاح عن عقار في ${escapeHtml(region)}:${buildPropertyCardsHtml(active)}`, context: 'property_results' };
          }
          const deleted = await assistantDataService.getDeletedPropertiesByRegion(region);
          if (deleted.length) {
            return { response: `نعم، كان يوجد سابقاً منشور عن عقار في ${escapeHtml(region)}، ذُكر سابقاً في الموقع، لكن المنشور لم يعد متاحاً حالياً لأنه تم حذفه. لا أستطيع اعتباره عرضاً متاحاً حالياً.`, context: 'deleted_info' };
          }
          return { response: `لا تتوفر لدي معلومات عن وجود عقار سابق في ${escapeHtml(region)}.`, context: 'general' };
        }

        case RADI_INTENTS.PROPERTY_BY_LOCATION:
        case RADI_INTENTS.PROPERTY_SEARCH: {
          const region = resolveRegionQuery(rawQuery);
          const matches = region ? assistantDataService.searchPropertiesByRegion(region) : assistantDataService.searchPropertiesFreeText(rawQuery);

          if (matches.length) {
            const countWord = matches.length > 1 ? `${matches.length} منشورات` : 'منشور واحد';
            return {
              response: `نعم، يوجد حالياً ${countWord} عن عقار${region ? ' في ' + escapeHtml(region) : ''} ضمن المنشورات الحالية على الموقع:${buildPropertyCardsHtml(matches)}`,
              context: 'property_results'
            };
          }

          if (region) {
            const deleted = await assistantDataService.getDeletedPropertiesByRegion(region);
            if (deleted.length) {
              return {
                response: `لم أجد حالياً منشوراً متاحاً في ${escapeHtml(region)}. كان يوجد سابقاً منشور هناك، لكنه لم يعد متاحاً حالياً لأنه تم حذفه من الموقع.\n\nيمكنك التواصل معنا مباشرة: ${createWaBtn(officialKnowledgeBase.phones.whatsapp)}`,
                context: 'deleted_info'
              };
            }
          }

          return {
            response: `لم أجد حالياً منشوراً متاحاً${region ? ' في ' + escapeHtml(region) : ' يطابق طلبك'}. يمكنك تصفح كل العروض الحالية، أو التواصل معنا مباشرة: ${createWaBtn(officialKnowledgeBase.phones.whatsapp)}`,
            context: 'no_results'
          };
        }

        case RADI_INTENTS.COMPANY_LOCATIONS:
          return {
            response: `<i class="fa-solid fa-location-dot"></i> **عنوان شركة المحتسب وعرفة (الراضي) الرسمـي:**\n${officialKnowledgeBase.address}\n\n<i class="fa-solid fa-map-location-dot"></i> **موقع الشركة على الخريطة:** ${createMapBtn(officialKnowledgeBase.socials.mapLocation, 'فتح الموقع')}\n\nنتواجد أيضاً في: ${RADI_REGIONS.join('، ')}.`,
            context: 'location_options'
          };

        case RADI_INTENTS.CONTACT: {
          const p = officialKnowledgeBase.phones.sales;
          return { response: `قسم المبيعات:\n<i class="fa-solid fa-phone"></i> **${p}** ${createCallBtn(p)}`, context: 'contact_options' };
        }

        case RADI_INTENTS.COMPANY_INFO:
          if (clean.includes('مدير') || clean.includes('المؤسس') || clean.includes('حسام')) {
            return { response: "حسام المحتسب الراضي — مدير الشركة والمؤسس.", context: 'manager_options' };
          }
          if (clean.includes('احكيلي') || clean.includes('عن شركة') || clean.includes('من نحن')) {
            return { response: officialKnowledgeBase.about, context: 'about_options' };
          }
          return { response: "الاسم الرسمـي المعتمد هو:\n**شركة المحتسب وعرفة (الراضي)**", context: 'about_options' };

        default: {
          if (clean.includes('واتساب') || clean.includes('whatsapp')) {
            const wa = officialKnowledgeBase.phones.whatsapp;
            return { response: `<i class="fa-brands fa-whatsapp"></i> **واتساب الشركة المعتمد:**\n${wa} ${createWaBtn(wa)}`, context: 'contact_options' };
          }
          const wa = officialKnowledgeBase.phones.whatsapp;
          return { response: `${officialKnowledgeBase.fallbackMsg}\n\nيمكنك التواصل المباشر معنا: ${createWaBtn(wa)}`, context: 'contact_options' };
        }
      }
    }

    async function sendFullChatMessage(e) {
      if (e) e.preventDefault();
      const input = document.getElementById('chat-full-input');
      if (!input || !input.value.trim()) return;

      const userText = input.value.trim();
      addUserChatMessage(userText);
      input.value = '';

      isUserTyping = false;
      isThinking = true;
      setAssistantSubtext("جاري البحث في بيانات الشركة...");

      showTypingIndicator();

      let result;
      try {
        const [queryResult] = await Promise.all([
          processUserQuerySmart(userText),
          new Promise(resolve => setTimeout(resolve, 400))
        ]);
        result = queryResult;
      } catch (err) {
        result = { response: officialKnowledgeBase.fallbackMsg, context: 'general' };
      }

      removeTypingIndicator();
      addAssistantChatMessage(result.response);
      updateSmartChipsSuggestions(result.context, result.suggestions);

      isThinking = false;
      setAssistantSubtext("هل لديك أي استفسار آخر؟");
    }
