import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useCart } from '@/hooks/useCart';
import { productsApi } from '@/services/api';
import { useCurrency } from '@/context/CurrencyContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  ShoppingCart, Plus, Minus, Trash2, ArrowRight, ArrowLeft, Package,
} from '@/components/icons';

function QtyButton({ onClick, disabled, children, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="w-7 h-7 flex items-center justify-center rounded border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary-800 hover:text-primary-800 dark:hover:border-primary-300 dark:hover:text-primary-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}

function CartItem({ item, product, onUpdateQty, onRemove }) {
  const { format } = useCurrency();
  const { t } = useLanguage();
  const productId = item.productId || item.product_id;
  const subtotal = parseFloat(product.price) * item.quantity;

  return (
    <div className="flex gap-4 p-4 border border-gray-200 dark:border-gray-800 rounded-md bg-white dark:bg-gray-900">
      <Link to={`/products/${product.id}`} className="shrink-0">
        <div className="w-20 h-20 rounded-md bg-gray-50 dark:bg-gray-800 overflow-hidden border border-gray-200 dark:border-gray-800">
          {product.image ? (
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-gray-700">
              <Package className="w-6 h-6" strokeWidth={1.25} />
            </div>
          )}
        </div>
      </Link>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          {product.category_name && (
            <p className="text-[11px] uppercase tracking-wider text-gray-400">{product.category_name}</p>
          )}
          <Link
            to={`/products/${product.id}`}
            className="text-sm font-medium text-gray-900 dark:text-white hover:text-primary-800 dark:hover:text-primary-300 transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">{format(product.price)} {t('cart_perUnit')}</p>
        </div>

        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1.5">
            <QtyButton onClick={() => onUpdateQty(productId, item.quantity - 1)} disabled={item.quantity <= 1} label="Decrease">
              <Minus className="w-3 h-3" />
            </QtyButton>
            <span className="w-7 text-center text-sm font-medium text-gray-900 dark:text-white tabular-nums">
              {item.quantity}
            </span>
            <QtyButton onClick={() => onUpdateQty(productId, item.quantity + 1)} disabled={item.quantity >= product.stock} label="Increase">
              <Plus className="w-3 h-3" />
            </QtyButton>
          </div>
          <button
            type="button"
            onClick={() => onRemove(productId)}
            className="ml-auto flex items-center gap-1 text-xs text-gray-400 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('cart_remove')}
          </button>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">{format(subtotal)}</p>
      </div>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <div key={i} className="flex gap-4 p-4 rounded-md border border-gray-200 dark:border-gray-800">
          <Skeleton className="w-20 h-20 rounded-md shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-7 w-28 mt-2" />
          </div>
          <Skeleton className="w-16 h-5 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export default function Cart() {
  const { format } = useCurrency();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, total, itemCount } = useCart();

  const productIds = [...new Set(items.map((i) => i.productId || i.product_id).filter(Boolean))];

  const { data: productsMap = {}, isLoading } = useQuery({
    queryKey: ['cart-products', productIds],
    queryFn: async () => {
      if (productIds.length === 0) return {};
      const responses = await Promise.all(productIds.map((id) => productsApi.getById(id)));
      const map = {};
      responses.forEach((r) => {
        const p = r.data?.product;
        if (p) map[p.id] = p;
      });
      return map;
    },
    enabled: productIds.length > 0,
  });

  if (items.length === 0) {
    return (
      <div className="page-container py-20 flex flex-col items-center text-center">
        <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-gray-700 mb-4" strokeWidth={1.25} />
        <h2 className="text-h2 text-gray-900 dark:text-white mb-1">{t('cart_empty')}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-sm">
          {t('cart_emptySubtitle')}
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
      <div className="mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <h1 className="page-title">{t('cart_title')}</h1>
        <p className="page-subtitle">{itemCount} {t('cart_readyForCheckout')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {isLoading ? <CartSkeleton /> : (
            items.map((item) => {
              const productId = item.productId || item.product_id;
              const product = productsMap[productId];
              if (!product) return null;
              return (
                <CartItem
                  key={productId}
                  item={item}
                  product={product}
                  onUpdateQty={updateQuantity}
                  onRemove={removeItem}
                />
              );
            })
          )}

          <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-800 dark:hover:text-primary-300 transition-colors mt-3">
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('cart_continueShopping')}
          </Link>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{t('cart_orderSummary')}</h2>
            </div>

            <div className="p-5 space-y-3">
              {!isLoading && (
                <div className="space-y-1.5">
                  {items.map((item) => {
                    const productId = item.productId || item.product_id;
                    const product = productsMap[productId];
                    if (!product) return null;
                    return (
                      <div key={productId} className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400 truncate mr-2">
                          {product.name} <span className="text-gray-400">× {item.quantity}</span>
                        </span>
                        <span className="text-gray-900 dark:text-gray-100 shrink-0 tabular-nums">
                          {format(parseFloat(product.price) * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-gray-800 pt-3 flex justify-between text-sm">
                <span className="text-gray-500">{t('cart_vat')}</span>
                <span className="text-gray-700 dark:text-gray-300 font-medium">{t('cart_vatValue')}</span>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-800 pt-3 flex justify-between items-center">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{t('cart_total')}</span>
                <span className="text-lg font-semibold text-gray-900 dark:text-white tabular-nums">{format(total)}</span>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => navigate('/checkout')}
              >
                {t('cart_checkout')} <ArrowRight className="w-3.5 h-3.5" />
              </Button>

              <p className="text-[11px] text-gray-400 text-center pt-1">
                {t('cart_noPaymentNote')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
