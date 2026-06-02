import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import translations from '@/translations';

const LanguageContext = createContext(null);

const RTL_LANGS = ['ar'];

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('language') || 'fr');

  const isRTL = RTL_LANGS.includes(lang);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  }, [lang, isRTL]);

  const setLanguage = useCallback((newLang) => {
    if (!['en', 'fr', 'ar'].includes(newLang)) return;
    setLangState(newLang);
    localStorage.setItem('language', newLang);
  }, []);

  const t = useCallback(
    (key) => translations[lang]?.[key] ?? translations['fr']?.[key] ?? key,
    [lang]
  );

  const value = useMemo(() => ({ lang, language: lang, setLanguage, changeLanguage: setLanguage, t, isRTL }), [lang, setLanguage, t, isRTL]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
