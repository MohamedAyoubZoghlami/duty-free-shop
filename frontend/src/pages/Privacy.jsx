import { useLanguage } from '@/context/LanguageContext';

export default function Privacy() {
  const { t, lang } = useLanguage();
  const today = new Date().toLocaleDateString(lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-GB');

  return (
    <div className="page-container max-w-3xl py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white mb-2">{t('privacy_title')}</h1>
      <p className="text-xs text-gray-500 mb-8">{t('terms_lastUpdated')}: {today}</p>

      <div className="space-y-8 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
        <p>{t('privacy_intro')}</p>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('privacy_collect')}</h2>
          <p>{t('privacy_collectBody')}</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('privacy_use')}</h2>
          <p>{t('privacy_useBody')}</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{t('terms_contact')}</h2>
          <p>{t('privacy_contactBody')}</p>
        </section>
      </div>
    </div>
  );
}
