import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useWishlistContext } from '@/context/WishlistContext';
import { useCart } from '@/hooks/useCart';
import { useCurrency } from '@/context/CurrencyContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';
import { Heart, Package, ArrowRight } from '@/components/icons';

function StockBadge({ stock, t }) {
  if (stock === 0) return <span className="text-[11px] font-medium text-red-700 dark:text-red-400">{t('products_outOfStock')}</span>;
  if (stock <= 5) return <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">{t('products_onlyXLeft').replace('{n}', stock)}</span>;
  return <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">{t('products_inStock')}</span>;
}

export default function Wishlist() {
  const { wishlist, toggleWishlist } = useWishlistContext();
  const { addItem, items } = useCart();
  const { format } = useCurrency();
  const { t } = useLanguage();

  const handleAddToCart = (product) => {
    addItem(product, 1);
    toast.success(`${product.name} ${t('cart_added')}`);
  };

  const handleRemove = (product) => {
    toggleWishlist(product);
    toast.success(`${product.name} ${t('cart_removedFromWishlist')}`);
  };

  if (wishlist.length === 0) {
    return (
      <div className="page-container py-20 flex flex-col items-center text-center">
        <Heart className="w-12 h-12 text-gray-300 dark:text-gray-700 mb-4" strokeWidth={1.25} />
        <h2 className="text-h2 text-gray-900 dark:text-white mb-1">{t('wishlist_empty')}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-sm">
          {t('wishlist_emptySub')}
        </p>
        <Link to="/products">
          <Button variant="primary" size="md">
            {t('home_browseProducts')} <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container py-8">
      <div className="flex items-end justify-between gap-3 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="page-title">{t('wishlist_title')}</h1>
          <p className="page-subtitle">{wishlist.length} {t('wishlist_savedItems')}.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {wishlist.map((product) => {
          const inCart = items.some((i) => (i.productId || i.product_id) === product.id);
          return (
            <div key={product.id} className="product-card relative flex flex-col">
              <button
                onClick={() => handleRemove(product)}
                className="absolute top-2 right-2 z-10 w-7 h-7 flex items-center justify-center bg-white/95 dark:bg-gray-900/95 backdrop-blur rounded-md border border-gray-200 dark:border-gray-800 text-red-500 hover:scale-110 transition-all"
                aria-label="Remove from wishlist"
              >
                <Heart className="w-3.5 h-3.5" fill="currentColor" strokeWidth={0} />
              </button>

              <Link to={`/products/${product.id}`} className="block">
                <div className="aspect-square bg-gray-50 dark:bg-gray-800 overflow-hidden">
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="product-card-image w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-200 dark:text-gray-700">
                      <Package className="w-10 h-10" strokeWidth={1.25} />
                    </div>
                  )}
                </div>
              </Link>

              <div className="p-3 flex flex-col flex-1">
                <div className="flex items-center gap-2 mb-1">
                  {product.category_name && (
                    <span className="text-[11px] uppercase tracking-wider text-gray-400">{product.category_name}</span>
                  )}
                </div>
                <Link to={`/products/${product.id}`}>
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 hover:text-primary-800 dark:hover:text-primary-300 transition-colors min-h-[2.5rem]">
                    {product.name}
                  </h3>
                </Link>
                <div className="mb-1.5"><StockBadge stock={product.stock} t={t} /></div>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
                    {format(product.price)}
                  </span>
                  {product.stock === 0 ? (
                    <span className="text-xs text-gray-400">—</span>
                  ) : inCart ? (
                    <Link to="/cart" className="text-xs font-medium text-primary-800 dark:text-primary-300 hover:underline">{t('products_inCart')}</Link>
                  ) : (
                    <button
                      onClick={() => handleAddToCart(product)}
                      className="text-xs font-medium px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 hover:border-primary-800 hover:text-primary-800 dark:hover:border-primary-300 dark:hover:text-primary-300 transition-colors"
                    >
                      {t('products_add')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
