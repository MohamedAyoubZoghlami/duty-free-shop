import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { ExternalLink } from '@/components/icons';

export default function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="relative bg-primary-800 text-white mt-auto">
      {/* Gold accent strip at the top — mirrors the hero */}
      <div className="absolute top-0 inset-x-0 h-0.5 bg-accent" />

      <div className="page-container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-white rounded-md p-1.5">
                <img src="/logo.png" alt="" className="h-14 w-auto" />
              </div>
              <div className="leading-tight">
                <div className="text-base font-semibold">Tunis-Carthage</div>
                <div className="text-accent-light text-xs font-semibold uppercase tracking-widest">Duty Free</div>
              </div>
            </div>
            <p className="text-white/70 text-sm leading-relaxed max-w-md">
              {t('footer_tagline')}
            </p>
            <div className="flex gap-3 mt-4 text-xs text-white/60">
              <a
                href="https://www.oaca.nat.tn"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-accent-light transition-colors"
              >
                OACA <ExternalLink className="w-3 h-3" />
              </a>
              <span className="text-white/30">·</span>
              <span>Terminal 1 &amp; 2</span>
            </div>
          </div>

          <div>
            <h3 className="text-accent-light text-xs font-semibold uppercase tracking-widest mb-3">
              {t('footer_quick_links')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/products"     className="text-white/70 hover:text-white transition-colors">{t('nav_products')}</Link></li>
              <li><Link to="/reservations" className="text-white/70 hover:text-white transition-colors">{t('nav_reservations')}</Link></li>
              <li><Link to="/about"        className="text-white/70 hover:text-white transition-colors">{t('footer_about')}</Link></li>
              <li><Link to="/contact"      className="text-white/70 hover:text-white transition-colors">{t('footer_contact')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-accent-light text-xs font-semibold uppercase tracking-widest mb-3">
              {t('footer_info')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/privacy" className="text-white/70 hover:text-white transition-colors">{t('footer_privacy')}</Link></li>
              <li><Link to="/terms"   className="text-white/70 hover:text-white transition-colors">{t('footer_terms')}</Link></li>
            </ul>
            <div className="mt-4 text-xs text-white/50 space-y-0.5">
              <p>Tunis-Carthage International Airport</p>
              <p>Route de la Goulette, Tunis</p>
              <p className="font-mono">+216 71 754 000</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-5 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-white/50 text-xs">© {year} Tunis-Carthage Duty Free</p>
          <p className="text-white/50 text-xs">{t('footer_no_payment')}</p>
        </div>
      </div>
    </footer>
  );
}
