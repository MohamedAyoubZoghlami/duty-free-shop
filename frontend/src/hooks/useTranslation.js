import { useLanguage } from '@/context/LanguageContext';

export const useTranslation = () => {
  const { t, lang, language } = useLanguage();
  return { t, lang, language };
};
