import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { productsApi, categoriesApi } from '@/services/api';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useWishlistContext } from '@/context/WishlistContext';
import { useCurrency } from '@/context/CurrencyContext';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import LoginPromptModal from '@/components/LoginPromptModal';
import { Heart, Search, Package, AlertTriangle } from '@/components/icons';

const PAGE_SIZE = 12;

function StockBadge({ stock, t }) {
  if (stock === 0)  return <span className="text-[11px] font-medium text-red-700 dark:text-red-400">{t('products_outOfStock')}</span>;
  if (stock <= 5)   return <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">{t('products_onlyXLeft').replace('{n}', stock)}</span>;
  return <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{t('products_inStock')}</span>;
}

function ProductCard({ product, onAddToCart, onGuestAction }) {
  const { t } = useLanguage();
  const { items } = useCart();
  const { user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const { format } = useCurrency();
  const inCart = items.some((i) => (i.productId || i.product_id) === product.id);
  const outOfStock = product.stock === 0;
  const wishlisted = isWishlisted(product.id);

  const handleWishlist = (e) => {
    e.preventDefault();
    if (!user) { onGuestAction?.(t('common_addToWishlistAction')); return; }
    toggleWishlist({
      id: product.id, name: product.name, price: product.price, image: product.image,
      category_name: product.category_name, stock: product.stock,
    });
    toast.success(`${product.name} ${wishlisted ? t('cart_removedFromWishlist') : t('cart_addedToWishlist')}`);
  };

  return (
    <div className="product-card relative flex flex-col">
      {/* Wishlist heart — fades in fully on hover, stays subtle otherwise */}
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
              <Package className="w-10 h-10" strokeWidth={1.25} />
            </div>
          )}
        </div>
      </Link>

      <div className="p-3 flex flex-col flex-1">
        <div className="flex items-center gap-2 mb-1.5">
          {product.age_restricted && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3 h-3" /> 18+
            </span>
          )}
          <StockBadge stock={product.stock} t={t} />
        </div>

        <Link to={`/products/${product.id}`}>
          <h3 className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 hover:text-primary-800 dark:hover:text-primary-300 transition-colors min-h-[2.5rem]">
            {product.name}
          </h3>
        </Link>
        <p className="text-[11px] uppercase tracking-wider text-gray-400 mt-0.5">{product.category_name}</p>

        <div className="flex items-center justify-between mt-3">
          <span className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
            {format(product.price)}
          </span>
          {outOfStock ? (
            <span className="text-xs text-gray-400">—</span>
          ) : inCart ? (
            <Link to="/cart" className="text-xs font-medium text-primary-800 dark:text-primary-300 hover:underline">
              {t('products_inCart')}
            </Link>
          ) : (
            <button
              onClick={() => onAddToCart(product)}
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

export default function Products() {
  const { t } = useLanguage();
  const { addItem } = useCart();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [loginPrompt, setLoginPrompt] = useState({ open: false, action: '' });

  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('category_id') || searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '';

  const setParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    next.delete('page');
    setPage(1);
    setSearchParams(next);
  };

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list().then((r) => r.data.categories || r.data),
    staleTime: 10 * 60 * 1000,
  });
  const categories = catData || [];

  const { data, isLoading, isError } = useQuery({
    queryKey: ['products', search, categoryId, sort, page],
    queryFn: () => {
      const params = { page, limit: PAGE_SIZE };
      if (search) params.search = search;
      if (categoryId) params.category_id = categoryId;
      if (sort) params.sort = sort;
      return productsApi.list(params).then((r) => r.data);
    },
    keepPreviousData: true,
  });

  const products = data?.products || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleAdd = (product) => {
    if (!user) { setLoginPrompt({ open: true, action: t('common_addToCartAction') }); return; }
    addItem(product, 1);
    toast.success(`${product.name} ${t('cart_added')}`);
  };

  const handleGuestAction = (action) => setLoginPrompt({ open: true, action });

  const sortOptions = [
    { value: '',           label: t('sort_default') },
    { value: 'name_asc',   label: t('sort_nameAsc') },
    { value: 'name_desc',  label: t('sort_nameDesc') },
    { value: 'price_asc',  label: t('sort_priceAsc') },
    { value: 'price_desc', label: t('sort_priceDesc') },
  ];

  return (
    <div className="page-container py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="page-title">{t('products_title')}</h1>
          {!isLoading && (
            <p className="page-subtitle tabular-nums">
              {total.toLocaleString()} {t('products_itemsAvailable')}
            </p>
          )}
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            placeholder={t('products_search')}
            value={search}
            onChange={(e) => setParam('search', e.target.value)}
            className="input-base pl-8"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setParam('category_id', e.target.value)}
          className="input-base w-auto"
        >
          <option value="">{t('products_allCategories')}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <select
          value={sort}
          onChange={(e) => setParam('sort', e.target.value)}
          className="input-base w-auto"
        >
          {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        {(search || categoryId || sort) && (
          <button
            type="button"
            onClick={() => { setSearchParams({}); setPage(1); }}
            className="text-xs font-medium text-gray-500 hover:text-primary-800 dark:hover:text-primary-300 transition-colors"
          >
            {t('products_clearFilters')}
          </button>
        )}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : isError ? (
        <div className="text-center py-16 border border-dashed border-gray-200 dark:border-gray-800 rounded-md">
          <p className="text-sm text-red-600">{t('products_loadFailed')}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-gray-200 dark:border-gray-800 rounded-md">
          <Search className="w-8 h-8 text-gray-300 mx-auto mb-3" strokeWidth={1.25} />
          <p className="text-sm text-gray-500">{t('products_noResults')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} onAddToCart={handleAdd} onGuestAction={handleGuestAction} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-10" />

      <LoginPromptModal
        isOpen={loginPrompt.open}
        onClose={() => setLoginPrompt({ open: false, action: '' })}
        action={loginPrompt.action}
      />
    </div>
  );
}
