    /* Apply saved theme / language before first paint (prevents flash) */
(function(){
const saved = localStorage.getItem('alradhi-theme') || 'light';
const savedLanguage = localStorage.getItem('alradhi-language') || 'ar';
document.documentElement.dataset.theme = saved;
document.documentElement.classList.toggle('dark', saved === 'dark');
document.documentElement.classList.toggle('light', saved === 'light');
document.documentElement.dataset.language = savedLanguage === 'en' ? 'en' : 'ar';
document.documentElement.lang = savedLanguage === 'en' ? 'en' : 'ar';
document.documentElement.dir = savedLanguage === 'en' ? 'ltr' : 'rtl';
    })();
