/* Official company knowledge base, regions, WhatsApp groups, app data */
    /* =============================================================
       قاعدة المعرفة الرسمية المعتمدة لشركة المحتسب وعرفة (الراضي)
    ============================================================= */
    const officialKnowledgeBase = {
      companyName: 'شركة المحتسب وعرفة (الراضي)',
      founder: 'حسام المحتسب الراضي',
      founderRole: 'مدير الشركة والمؤسس',
      establishedYear: '2023',
      launchDate: '7/7/2025 (7 يوليو 2025)',
      team: [
        { name: 'حسام المحتسب الراضي', role: 'مدير الشركة والمؤسس' },
        { name: 'عماد عرفة', role: 'المنفذ العام' },
        { name: 'الأستاذة المحامية زينب زينوا', role: 'محامية' },
        { name: 'المهندسة غنى أبو شوارب', role: 'مهندسة' },
        { name: 'محمد منصور كجيج', role: 'مساعد الإعلان والتسويق' },
        { name: 'عبادي كجيج', role: 'المحاسب والمهندس' }
      ],
      phones: {
        sales: '0941187703',
        marketing: ['0941187704', '0941187705'],
        whatsapp: '0988772340'
      },
      email: 'Alradycompany@gmail.com',
      socials: {
        facebook: 'https://www.facebook.com/share/1bjrF2oXxP/',
        instagram: 'https://www.instagram.com/hsm_lrdy?igsi=MWw3YXg5eXpwMXkxdw==',
        youtube: 'https://youtube.com/@hosamalrade?si=c29JNMvADVrSKZVj',
        mapLocation: 'https://maps.app.goo.gl/x67MiwAxZvs9h77d9?g_st=ac'
      },
      address: 'ريف دمشق — كفربطنا — مقابل كازية الشالاتي',
      about: 'تأسست شركة المحتسب وعرفة (الراضي) لتكون رائدة في مجال المقاولات والتطوير العقاري، حيث تجمع بين خبرة البناء والابتكار المعماري لصناعة مجتمعات ومبانٍ حديثة تلبي تطلعات العملاء. وتسعى الشركة إلى تقديم تجربة تملك موثوقة في العقارات قيد الإنشاء، مع التركيز على المواقع الحيوية، والتصاميم العصرية، والجودة العالية في التنفيذ.',
      services: [
        'بناء وتشييد المباني: تنفيذ كافة مراحل البناء للمشاريع السكنية والتجارية.',
        'البيع قيد الإنشاء: طرح وحدات سكنية وتجارية بمخططات عصرية وأسعار ميسرة قبل وأثناء عملية البناء.',
        'خطط دفع وتقسيط ميسرة: تقديم حلول سداد مرنة تتناسب مع مراحل إنجاز المشروع.',
        'التشطيب والإكساء الكامل: تسليم العقارات والوحدات جاهزة للسكن "على المفتاح" وفق أعلى المواصفات.'
      ],
      operatingRegions: 'دمشق وريف دمشق',
      installmentPlan: 'نوفر لعملائنا نظام تقسيط مرن لتسهيل شراء العقارات.\n\nيتم دفع دفعة أولى عند شراء العقار، ثم يُقسَّط المبلغ المتبقي على دفعات شهرية لمدة سنة أو سنتين، حسب الاتفاق.\n\nمثال: إذا كان سعر الشقة 20,000 دولار، وتم دفع 5,000 دولار كدفعة أولى، يُقسَّط المبلغ المتبقي وقدره 15,000 دولار لمدة سنة، حسب الاتفاق.\n\nكما يمكن تحديد قيمة الدفعة الأولى ومدة التقسيط بما يتناسب مع سعر العقار والاتفاق بين الطرفين.',
      fallbackMsg: 'هذه المعلومة غير متوفرة لدي حاليًا، ويمكنك التواصل مع فريق شركة المحتسب وعرفة (الراضي) للحصول على التفاصيل الدقيقة.'
    };

    // المناطق الرسمية التي تتواجد فيها الشركة (تُستخدم في القسم الرئيسي وفي فهم المساعد للمواقع)
    const RADI_REGIONS = [
      'دمشق وريفها', 'ضاحية قدسيا', 'قدسيا', 'الهامة', 'جمرايا', 'الصبورة', 'جديدة عرطوز', 'دروشا',
      'برزة', 'ببيلا', 'يلدا', 'معربا', 'عقربا', 'جوبر', 'تنظيم', 'مسجد أقصاب', 'القابون', 'حرستا',
      'دوما', 'عربين', 'زملكا', 'عين ترما', 'كفر بطنا', 'طريق المطار'
    ];

    // أسماء بديلة/مختصرة شائعة لبعض المناطق يفهمها المساعد ويحوّلها للاسم الرسمي
    const RADI_REGION_ALIASES = {
      'كفربطنا': 'كفر بطنا',
      'قدسيا': 'ضاحية قدسيا',
      'ضاحية قدسيا': 'ضاحية قدسيا',
      'عرطوز': 'جديدة عرطوز',
      'مطار': 'طريق المطار',
      'طريق المطار': 'طريق المطار',
      'عينترما': 'عين ترما',
      'اقصاب': 'مسجد أقصاب',
      'مسجد اقصاب': 'مسجد أقصاب'
    };

    // مجموعات واتساب شركة المحتسب وعرفة (الراضي) (الروابط الحقيقية الموجودة فعلياً في الموقع)
    const RADI_WHATSAPP_GROUPS = [
      { num: '01', name: 'مجموعة حسام المحتسب الراضي 01', url: 'https://chat.whatsapp.com/H6gVniiF2SO1ajafluC3ur?s=cl&p=a&ilr=0' },
      { num: '02', name: 'مجموعة حسام المحتسب الراضي 02', url: 'https://chat.whatsapp.com/GXmDtM3shNHJnOcLNfcbta?s=cl&p=a&ilr=0' },
      { num: '03', name: 'مجموعة حسام المحتسب الراضي 03', url: 'https://chat.whatsapp.com/KzXPAdvKMOO6gWP7NBynRs?s=cl&p=a&ilr=0' },
      { num: '04', name: 'مجموعة حسام المحتسب الراضي 04', url: 'https://chat.whatsapp.com/FsSAN9F7a84IiIGBRMgMcg?s=cl&p=a&ilr=0' },
      { num: '05', name: 'مجموعة حسام المحتسب الراضي 05', url: 'https://chat.whatsapp.com/IfQndtyWe0LLsaGLsfrgaT?s=cl&p=a&ilr=0' },
      { num: '06', name: 'مجموعة حسام المحتسب الراضي 06', url: 'https://chat.whatsapp.com/LDBEIDGVxoiHYUbNviY3yM?s=cl&p=a&ilr=0' },
      { num: '07', name: 'مجموعة حسام المحتسب الراضي 07', url: 'https://chat.whatsapp.com/LiOdILhTM6LI9iJMSUk5XI?s=cl&p=a&ilr=0' },
      { num: '08', name: 'مجموعة حسام المحتسب الراضي 08', url: 'https://chat.whatsapp.com/DqTqOpMRq1JLbA5ZvnpL5h?s=cl&p=a&ilr=0' },
      { num: '09', name: 'مجموعة حسام المحتسب الراضي 09', url: 'https://chat.whatsapp.com/JxlRZwsd2VX5WJxOOhuX9N?s=cl&p=a&mlu=4&ilr=4' },
      { num: '10', name: 'مجموعة حسام المحتسب الراضي 10', url: 'https://chat.whatsapp.com/CauhfH5dOz49nGwc2RPPVk' }
    ];

    // Core App Data (مشاريع وخدمات وفرع شركة المحتسب وعرفة (الراضي) المعتمدة)
    const appData = {
      properties: [], // Dynamic live properties from Supabase
      projects: [], // المشاريع الرسمية تُحمّل من public.site_projects عبر Supabase
      services: [
        { id: 201, title: '1. بناء وتشييد المباني', icon: 'fa-building', desc: 'تنفيذ كافة مراحل البناء للمشاريع السكنية والتجارية.' },
        { id: 202, title: '2. البيع قيد الإنشاء', icon: 'fa-hammer', desc: 'طرح وحدات سكنية وتجارية بمخططات عصرية وأسعار ميسرة قبل وأثناء عملية البناء.' },
        { id: 203, title: '3. خطط دفع وتقسيط ميسرة', icon: 'fa-calculator', desc: 'تقديم حلول سداد مرنة تتناسب مع مراحل إنجاز المشروع.' },
        { id: 204, title: '4. التشطيب والإكساء الكامل', icon: 'fa-paint-roller', desc: 'تسليم العقارات والوحدات جاهزة للسكن "على المفتاح" وفق أعلى المواصفات.' }
      ],
      branches: [
        { name: 'المقر الرئيسي لشركة المحتسب وعرفة (الراضي)', address: 'ريف دمشق — كفربطنا — مقابل كازية الشالاتي', phone: '0941187703 / 0988772340' }
      ],
      team: officialKnowledgeBase.team.map((t, idx) => ({
        name: t.name,
        role: t.role,
        img: `./team-${(idx % 3) + 1}.jpg`
      }))
    };

    let favorites = [];
    try {
      const storedFavorites = JSON.parse(localStorage.getItem('alradhi-favorites') || '[]');
      favorites = Array.isArray(storedFavorites) ? storedFavorites.slice(0, 100) : [];
    } catch (error) { favorites = []; }
    let chatHistory = [];
    let currentIntentContext = 'general';
