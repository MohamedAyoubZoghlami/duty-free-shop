import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import {
  Target, Sparkles, ShoppingBag, Wallet, Clock, Smartphone, ArrowRight, Plane,
} from '@/components/icons';

export default function About() {
  const { t } = useLanguage();
  const FEATURES = [
    { Icon: ShoppingBag, text: t('about_feature1') },
    { Icon: Wallet,      text: t('about_feature2') },
    { Icon: Clock,       text: t('about_feature3') },
    { Icon: Smartphone,  text: t('about_feature4') },
  ];
  return (
    <div>
      {/* Hero — restrained, white-on-navy, no decorative icon block */}
      <section className="bg-primary-800 text-white border-b border-primary-900">
        <div className="page-container py-16 sm:py-20 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-xs text-white/60 mb-3">
            <Plane className="w-3.5 h-3.5" />
            Tunis-Carthage International Airport
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">{t('about_title')}</h1>
          <p className="text-base text-white/70 mt-3 leading-relaxed max-w-2xl">
            {t('about_subtitle')}
          </p>
        </div>
      </section>

      <section className="page-container py-12 max-w-3xl">
        <div className="card p-6 sm:p-8 mb-6">
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {t('about_body')}
          </p>
        </div>

        <div className="card p-6 sm:p-8 mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            <Target className="w-4 h-4 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t('about_mission')}</h2>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {t('about_missionBody')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 mb-4">
          <Sparkles className="w-4 h-4 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t('about_whatWeOffer')}</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-10">
          {FEATURES.map(({ Icon, text }, i) => (
            <div key={i} className="card-hover p-5 flex items-start gap-3">
              <Icon className="w-5 h-5 text-primary-800 dark:text-primary-300 shrink-0 mt-0.5" strokeWidth={1.5} />
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        <div>
          <Link to="/products" className="inline-flex items-center gap-2 bg-primary-800 hover:bg-primary-900 text-white text-sm font-medium px-5 py-2.5 rounded-md transition-colors">
            {t('home_browseProducts')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
