import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { productsApi, categoriesApi } from '@/services/api';
import { useCart } from '@/hooks/useCart';
import { useCurrency } from '@/context/CurrencyContext';
import { useWishlistContext } from '@/context/WishlistContext';
import { Skeleton } from '@/components/ui/Skeleton';
import LoginPromptModal from '@/components/LoginPromptModal';
import {
  Sparkles, Wine, Cigarette, Cookie, Glasses, Watch, Briefcase,
  Smartphone, UtensilsCrossed, Luggage, Gift, Baby, ShoppingBag,
  ArrowRight, Package, Plane, ClipboardList, QrCode, Flower2, Brush, Heart,
} from '@/components/icons';

const CATEGORY_ICONS = [
  { keywords: ['parfum', 'perfume', 'fragrance', 'toilette'],                              Icon: Flower2 },
  { keywords: ['spiritueux', 'alcool', 'alcohol', 'vin', 'spirit', 'whisky', 'whiskey',
               'vodka', 'rum', 'rhum', 'cognac', 'champagne', 'liqueur'],                  Icon: Wine },
  { keywords: ['cosm', 'beauty', 'maquillage', 'makeup', 'soin'],                          Icon: Sparkles },
  { keywords: ['tabac', 'tobacco', 'cigarette', 'cigare'],                                 Icon: Cigarette },
  { keywords: ['confis', 'chocolat', 'chocolate', 'bonbon', 'candy', 'sucrerie'],          Icon: Cookie },
  { keywords: ['lunette', 'eyewear', 'optique', 'sunglass'],                               Icon: Glasses },
  { keywords: ['montre', 'bijou', 'watch', 'jewelry', 'jewel'],                            Icon: Watch },
  { keywords: ['mode', 'fashion', 'bag', 'sac', 'foulard', 'maroquin'],                    Icon: Briefcase },
  { keywords: ['électronique', 'electronique', 'electronic', 'tech', 'gadget',
               'casque', 'headphone', 'speaker', 'enceinte'],                              Icon: Smartphone },
  { keywords: ['aliment', 'gourmet', 'épicerie', 'huile', 'harissa', 'dattes',
               'café', 'food', 'spécialit'],                                               Icon: UtensilsCrossed },
  { keywords: ['voyage', 'travel', 'valise', 'bagage', 'luggage'],                         Icon: Luggage },
  { keywords: ['enfant', 'jouet', 'toy', 'kids', 'jeux'],                                  Icon: Baby },
];

function getCategoryIcon(name) {
  const lower = (name || '').toLowerCase();
  for (const entry of CATEGORY_ICONS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) return entry.Icon;
  }
  return Gift;
}

const STEP_ICONS = [ShoppingBag, ClipboardList, QrCode, Package];

function StockBadge({ stock, t }) {
  if (stock === 0) return <span className="text-[11px] font-medium text-red-700 dark:text-red-400">{t('products_outOfStock')}</span>;
  if (stock <= 5)  return <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">{t('products_onlyXLeft').replace('{n}', stock)}</span>;
  return <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{t('products_inStock')}</span>;
}

function ProductMiniCard({ product, onGuestAdd }) {
  const { addItem, items } = useCart();
  const { user } = useAuth();
  const { format } = useCurrency();
  const { t } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const inCart = items.some((i) => (i.productId || i.product_id) === product.id);
  const outOfStock = product.stock === 0;
  const wishlisted = isWishlisted(product.id);

  const handleAdd = () => {
    if (!user) { onGuestAdd?.(); return; }
    addItem(product, 1);
    toast.success(`${product.name} ${t('cart_added')}`);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    if (!user) { onGuestAdd?.(); return; }
    toggleWishlist({
      id: product.id, name: product.name, price: product.price, image: product.image,
      category_name: product.category_name, stock: product.stock,
    });
    toast.success(`${product.name} ${wishlisted ? t('cart_removedFromWishlist') : t('cart_addedToWishlist')}`);
  };

  return (
    <div className="product-card relative shrink-0 w-52 md:w-auto flex flex-col">
      {/* Wishlist heart — same treatment as the Products grid card */}
      <button
        onClick={handleWishlist}
        className="absolute top-2 right-2 z-10 w-7 h-7 flex items-center justify-center bg-white/95 dark:bg-gray-900/95 backdrop-blur rounded-md border border-gray-200 dark:border-gray-800 text-gray-400 hover:text-red-500 hover:scale-110 transition-all"
        aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <Heart
          className="w-3.5 h-3.5"
          strokeWidth={wishlisted ? 0 : 1.5}
          fill={wishlisted ? 'currentColor' : 'none'}
          style={wishlisted ? { color: '#dc2626' } : undefined}
        />
      </button>

      <Link to={`/products/${product.id}`} className="block">
        <div className="aspect-square bg-gray-50 dark:bg-gray-800 overflow-hidden">
          {product.image ? (
            <img src={product.image} alt={product.name} loading="lazy" className="product-card-image w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-200 dark:text-gray-700">
              <Package className="w-8 h-8" strokeWidth={1.25} />
            </div>
          )}
        </div>
      </Link>
      <div className="p-3 flex flex-col flex-1">
        {product.category_name && (
          <span className="text-[11px] uppercase tracking-wider text-gray-400">{product.category_name}</span>
        )}
        <Link to={`/products/${product.id}`}>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate hover:text-primary-800 dark:hover:text-primary-300 transition-colors mt-0.5">
            {product.name}
          </h3>
        </Link>
        <div className="mt-1 mb-2"><StockBadge stock={product.stock} t={t} /></div>
        <div className="flex items-center justify-between mt-auto">
          <span className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">{format(product.price)}</span>
          {outOfStock ? (
            <span className="text-xs text-gray-400">—</span>
          ) : inCart ? (
            <Link to="/cart" className="text-xs text-primary-800 dark:text-primary-300 font-medium hover:underline">{t('products_inCart')}</Link>
          ) : (
            <button
              onClick={handleAdd}
              className="text-xs font-medium px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 hover:border-primary-800 hover:text-primary-800 dark:hover:border-primary-300 dark:hover:text-primary-300 transition-colors"
            >
              {t('products_add')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductRowSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="p-3 space-y-2">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list().then((r) => r.data.categories || r.data || []),
    staleTime: 10 * 60 * 1000,
  });
  const categories = categoriesData || [];

  const { data: bestSellersData, isLoading: bestSellersLoading } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: () => productsApi.bestSellers().then((r) => r.data?.products || r.data || []),
    staleTime: 5 * 60 * 1000,
  });

  const { data: newArrivalsData, isLoading: newArrivalsLoading } = useQuery({
    queryKey: ['new-arrivals'],
    queryFn: () => productsApi.newArrivals().then((r) => r.data?.products || r.data || []),
    staleTime: 5 * 60 * 1000,
  });

  const bestSellers = bestSellersData || [];
  const newArrivals = newArrivalsData || [];

  const STEPS = [
    { Icon: STEP_ICONS[0], title: t('home_step1_title'), desc: t('home_step1_desc') },
    { Icon: STEP_ICONS[1], title: t('home_step2_title'), desc: t('home_step2_desc') },
    { Icon: STEP_ICONS[2], title: t('home_step3_title'), desc: t('home_step3_desc') },
    { Icon: STEP_ICONS[3], title: t('home_step4_title'), desc: t('home_step4_desc') },
  ];

  return (
    <div className="bg-white dark:bg-gray-950">
      {/* Hero — fills the viewport so it owns the first scroll */}
      <section className="relative bg-primary-800 text-white overflow-hidden min-h-[calc(100vh-5rem)] flex items-center">
        {/* Gold accent bar at the top */}
        <div className="absolute top-0 inset-x-0 h-1 bg-accent" />
        {/* Decorative cross/plus pattern — subtle, tiled */}
        <div className="absolute inset-0 opacity-[0.08]" style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }} />
        {/* Subtle radial highlight */}
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle at 70% 30%, white 0%, transparent 50%)',
        }} />

        <div className="relative page-container py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center w-full">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-light mb-5 uppercase tracking-widest">
              <Plane className="w-3.5 h-3.5" />
              <span>{t('home_hero_eyebrow')}</span>
            </div>
            <h1 className="text-display text-white mb-5">
              {t('home_hero_titleLine1')}<br />
              <span className="text-accent-light">{t('home_hero_titleLine2')}</span>
            </h1>
            <p className="text-base text-white/75 mb-8 max-w-md leading-relaxed">
              {t('home_hero_subtitle')}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-dark text-primary-900 text-sm font-semibold px-5 py-2.5 rounded-md transition-colors"
              >
                {t('home_browseProducts')} <ArrowRight className="w-4 h-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="inline-flex items-center text-sm font-medium text-white hover:bg-white/10 border border-white/30 hover:border-white/60 px-5 py-2.5 rounded-md transition-colors"
                >
                  {t('home_createAccount')}
                </Link>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-px bg-white/10 rounded-md overflow-hidden">
            {[
              { value: '500+', label: t('home_stat_products') },
              { value: '0%',   label: t('home_stat_vat') },
              { value: '12h',  label: t('home_stat_cancel') },
              { value: '24/7', label: t('home_stat_service') },
            ].map((s) => (
              <div key={s.label} className="bg-primary-800 px-5 py-6">
                <div className="text-3xl font-semibold text-accent-light tracking-tight">{s.value}</div>
                <div className="text-xs text-white/60 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="page-container py-14">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-h2 text-gray-900 dark:text-white">{t('home_shopByCategory')}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('home_categoryDesc')}</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-primary-800 dark:text-primary-300 hover:underline">
            {t('home_viewAll')}
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.length > 0 ? categories.map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            return (
              <Link
                key={cat.id}
                to={`/products?category_id=${cat.id}`}
                className="group relative flex flex-col items-center text-center px-4 py-6 rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-primary-800 dark:hover:border-primary-400 hover:shadow-md hover:-translate-y-0.5 transition-all overflow-hidden"
              >
                <span className="absolute inset-x-0 top-0 h-0.5 bg-accent scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                <Icon className="w-6 h-6 text-primary-800 dark:text-primary-300 mb-2" strokeWidth={1.5} />
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300 leading-tight">{cat.name}</span>
              </Link>
            );
          }) : (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card p-5 text-center skeleton h-20" />
            ))
          )}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="border-t border-gray-200 dark:border-gray-800">
        <div className="page-container py-14">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-h2 text-gray-900 dark:text-white">{t('home_bestSellers')}</h2>
            <Link to="/products?sort=popular" className="text-sm font-medium text-primary-800 dark:text-primary-300 hover:underline">
              {t('home_seeMore')}
            </Link>
          </div>
          {bestSellersLoading ? <ProductRowSkeleton /> : bestSellers.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">—</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {bestSellers.slice(0, 8).map((p) => (
                <ProductMiniCard key={p.id} product={p} onGuestAdd={() => setLoginPromptOpen(true)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40">
        <div className="page-container py-14">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-h2 text-gray-900 dark:text-white">{t('home_newArrivals')}</h2>
            <Link to="/products?sort=newest" className="text-sm font-medium text-primary-800 dark:text-primary-300 hover:underline">
              {t('home_seeMore')}
            </Link>
          </div>
          {newArrivalsLoading ? <ProductRowSkeleton /> : newArrivals.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">—</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {newArrivals.slice(0, 8).map((p) => (
                <ProductMiniCard key={p.id} product={p} onGuestAdd={() => setLoginPromptOpen(true)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-gray-200 dark:border-gray-800">
        <div className="page-container py-14">
          <h2 className="text-h2 text-gray-900 dark:text-white mb-2">{t('home_howItWorks')}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">{t('home_howItWorksDesc')}</p>
          <ol className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md px-5 py-6 flex flex-col hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all overflow-hidden">
                {/* Number badge top-right with accent color */}
                <span className="absolute top-3 right-4 text-2xl font-mono font-semibold text-primary-100 dark:text-gray-800 select-none">
                  0{i + 1}
                </span>
                <div className="w-9 h-9 rounded-md bg-primary-50 dark:bg-primary-900/40 text-primary-800 dark:text-primary-300 flex items-center justify-center mb-3">
                  <s.Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{s.title}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <LoginPromptModal
        isOpen={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        action={t('common_addToCartAction')}
      />

      {!isAuthenticated && (
        <section className="border-t border-gray-200 dark:border-gray-800 bg-primary-800 text-white">
          <div className="page-container py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">{t('home_ctaTitle')}</h2>
              <p className="text-sm text-white/70 mt-1">{t('home_ctaSubtitle')}</p>
            </div>
            <div className="flex gap-3">
              <Link to="/register" className="bg-white text-primary-900 text-sm font-medium px-5 py-2.5 rounded-md hover:bg-gray-100 transition-colors">
                {t('common_createAccount')}
              </Link>
              <Link to="/products" className="border border-white/30 hover:border-white text-white text-sm font-medium px-5 py-2.5 rounded-md transition-colors">
                {t('home_browseGuest')}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
