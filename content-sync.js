/* Managed content sync: Supabase content with a local fallback. */
(function () {
  'use strict';

  const asArray = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return parsed; } catch (_) {}
      return value.split('\n').map((item) => item.trim()).filter(Boolean);
    }
    return [];
  };

  const normalizeProject = (row, index) => ({
    images: asArray(row.image_urls).filter(Boolean).concat(row.image_url && !asArray(row.image_urls).includes(row.image_url) ? [row.image_url] : []).slice(0, 12),
    videos: asArray(row.video_urls).filter(Boolean).slice(0, 4), mapUrl: row.map_url || '',
    id: row.id || `managed-${index + 1}`,
    title: row.title || 'مشروع عقاري',
    location: row.location || '', city: row.city || '', status: row.status || '',
    landArea: row.land_area || '', apartmentAreas: row.apartment_areas || '',
    directions: row.directions || '', floors: Number(row.floors || 0), delivery: row.delivery || '',
    price: row.price || '', payment: row.payment || '', type: row.type || '',
    features: asArray(row.features), legal: row.legal || '', team: row.team || '',
    companyLocation: row.company_location || '', img: row.image_url || './assets/property-placeholder.svg',
    available: row.available !== false, sortOrder: Number(row.sort_order || 0), managed: true
  });

  function applyManagedCompanySettings(settings) {
    if (!settings) return;
    Object.assign(officialKnowledgeBase, {
      companyName: settings.company_name || officialKnowledgeBase.companyName,
      founder: settings.founder || officialKnowledgeBase.founder,
      founderRole: settings.founder_role || officialKnowledgeBase.founderRole,
      establishedYear: settings.established_year || officialKnowledgeBase.establishedYear,
      launchDate: settings.launch_date || officialKnowledgeBase.launchDate,
      phones: settings.phones || officialKnowledgeBase.phones,
      email: settings.email || officialKnowledgeBase.email,
      socials: settings.socials || officialKnowledgeBase.socials,
      address: settings.address || officialKnowledgeBase.address,
      about: settings.about || officialKnowledgeBase.about,
      services: asArray(settings.services).length ? asArray(settings.services) : officialKnowledgeBase.services,
      operatingRegions: settings.operating_regions || officialKnowledgeBase.operatingRegions,
      installmentPlan: settings.installment_plan || officialKnowledgeBase.installmentPlan
    });

    const textMap = {
      'company-about-name': officialKnowledgeBase.companyName,
      'company-about-founder': `${officialKnowledgeBase.founder} — ${officialKnowledgeBase.founderRole}.`,
      'company-about-regions': officialKnowledgeBase.operatingRegions,
      'company-about-services': officialKnowledgeBase.services.join('، '),
      'company-about-copy': officialKnowledgeBase.about,
      'company-contact-address': officialKnowledgeBase.address,
      'company-contact-email': officialKnowledgeBase.email
    };
    Object.entries(textMap).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el && value) el.textContent = value;
    });

    const phones = officialKnowledgeBase.phones || {};
    const sales = document.getElementById('company-contact-sales');
    if (sales && phones.sales) { sales.textContent = phones.sales; sales.href = `tel:${phones.sales}`; }
    const whatsapp = document.getElementById('company-contact-whatsapp');
    if (whatsapp && phones.whatsapp) { whatsapp.textContent = phones.whatsapp; whatsapp.href = `https://wa.me/963${String(phones.whatsapp).replace(/^0/, '')}`; }
    const email = document.getElementById('company-contact-email-link');
    if (email && officialKnowledgeBase.email) { email.textContent = officialKnowledgeBase.email; email.href = `mailto:${officialKnowledgeBase.email}`; }
  }

  async function loadManagedContent() {
    if (typeof sb === 'undefined') return;
    try {
      const [projectsResult, settingsResult] = await Promise.all([
        sb.from('site_projects').select('*').eq('available', true).order('sort_order', { ascending: true }).order('id', { ascending: true }),
        sb.from('site_settings').select('*').eq('id', 'company').maybeSingle()
      ]);
      if (!projectsResult.error && Array.isArray(projectsResult.data) && projectsResult.data.length) {
        appData.projects = projectsResult.data.map(normalizeProject);
      }
      if (!settingsResult.error && settingsResult.data) applyManagedCompanySettings(settingsResult.data);
      if (!projectsResult.error && appData.projects.length) renderAll();
    } catch (error) {
      // عدم وجود الجداول قبل تنفيذ SQL ليس خطأً يعطّل الموقع.
      console.info('Managed content unavailable; using local content fallback.');
    }
  }

  window.loadManagedContent = loadManagedContent;
  window.applyManagedCompanySettings = applyManagedCompanySettings;
})();
