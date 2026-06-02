import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { productsApi, reviewsApi } from '@/services/api';
import { useCart } from '@/hooks/useCart';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { useWishlistContext } from '@/context/WishlistContext';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import StarRating from '@/components/StarRating';
import LoginPromptModal from '@/components/LoginPromptModal';
import {
  Package, Plus, Minus, AlertTriangle, ChevronRight, Trash2, Heart,
} from '@/components/icons';

function Meta({ label, value }) {
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-md px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wider text-gray-400">{label}</div>
      <div className="text-sm font-medium text-gray-900 dark:text-white mt-0.5">{value}</div>
    </div>
  );
}

export default function ProductDetail() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { addItem, items } = useCart();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const { isWishlisted, toggleWishlist } = useWishlistContext();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsApi.getById(id).then((r) => r.data.product),
  });

  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => reviewsApi.getForProduct(id).then((r) => r.data),
  });

  const reviews = reviewsData?.reviews || reviewsData || [];
  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length
    : 0;
  const myReview = user ? reviews.find((r) => r.user_id === user.id) : null;

  const createReviewMutation = useMutation({
    mutationFn: ({ rating, comment }) => reviewsApi.create(id, { rating, comment }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      setReviewRating(0); setReviewComment('');
      toast.success(t('reviews_submitted'));
    },
    onError: (err) => toast.error(err?.response?.data?.message || t('reviews_failed')),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId) => reviewsApi.remove(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      toast.success(t('reviews_deleted'));
    },
    onError: () => toast.error(t('reviews_deleteFailed')),
  });

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (reviewRating === 0) { toast.error(t('reviews_ratingRequired')); return; }
    createReviewMutation.mutate({ rating: reviewRating, comment: reviewComment });
  };

  const product = data;
  const inCart = items.some((i) => (i.productId || i.product_id) === Number(id));

  const handleAddToCart = () => {
    if (!product || product.stock < 1) return;
    if (!user) { setLoginPromptOpen(true); return; }
    const qty = Math.min(quantity, product.stock);
    addItem(product, qty);
    toast.success(`${product.name} ${t('cart_added')}`);
  };

  const wishlisted = product ? isWishlisted(product.id) : false;
  const handleWishlist = () => {
    if (!product) return;
    if (!user) { setLoginPromptOpen(true); return; }
    toggleWishlist({
      id: product.id, name: product.name, price: product.price, image: product.image,
      category_name: product.category_name, stock: product.stock,
    });
    toast.success(`${product.name} ${wishlisted ? t('cart_removedFromWishlist') : t('cart_addedToWishlist')}`);
  };

  if (isLoading) {
    return (
      <div className="page-container py-8">
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-md" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="page-container py-16 text-center">
        <p className="text-sm text-gray-600 mb-4">{t('product_notFound')}</p>
        <Link to="/products" className="text-primary-800 dark:text-primary-300 text-sm hover:underline">{t('product_back')}</Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const maxQty = Math.min(product.stock, 10);

  return (
    <div className="page-container py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-gray-500 mb-6">
        <Link to="/" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">{t('nav_home')}</Link>
        <ChevronRight className="w-3 h-3" />
        <Link to="/products" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">{t('products_title')}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-700 dark:text-gray-300 truncate">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        {/* Image */}
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-md overflow-hidden">
          <div className="aspect-square flex items-center justify-center">
            {product.image ? (
              <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <Package className="w-12 h-12 text-gray-300 dark:text-gray-700" strokeWidth={1.25} />
            )}
          </div>
        </div>

        {/* Info */}
        <div>
          <p className="text-[11px] uppercase tracking-wider text-gray-400 mb-2">{product.category_name}</p>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{product.name}</h1>
            <button
              type="button"
              onClick={handleWishlist}
              className="shrink-0 w-9 h-9 flex items-center justify-center rounded-md border border-gray-200 dark:border-gray-800 text-gray-400 hover:text-red-500 hover:border-red-200 dark:hover:border-red-900/40 hover:scale-105 transition-all"
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart
                className="w-4 h-4"
                strokeWidth={wishlisted ? 0 : 1.75}
                fill={wishlisted ? 'currentColor' : 'none'}
                style={wishlisted ? { color: '#dc2626' } : undefined}
              />
            </button>
          </div>
          {product.sku && <p className="text-xs text-gray-400 mt-1 font-mono">{t('product_sku')} {product.sku}</p>}

          <div className="text-3xl font-semibold text-gray-900 dark:text-white mt-4 tabular-nums">
            {Number(product.price).toFixed(2)} <span className="text-base font-normal text-gray-500">TND</span>
          </div>

          {/* Stock line */}
          <div className="flex items-center gap-2 mt-2">
            {inStock ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-sm text-emerald-700 dark:text-emerald-400">
                  {product.stock < 10 ? t('product_onlyXLeft').replace('{n}', product.stock) : t('products_inStock')}
                </span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                <span className="text-sm text-red-700 dark:text-red-400">{t('products_outOfStock')}</span>
              </>
            )}
          </div>

          {product.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed mt-5 pt-5 border-t border-gray-200 dark:border-gray-800">
              {product.description}
            </p>
          )}

          {/* Meta grid */}
          {(product.country_of_origin || product.weight_grams || product.alcohol_percentage || product.alcohol_volume_ml) && (
            <div className="grid grid-cols-2 gap-2 mt-5">
              {product.country_of_origin && <Meta label={t('product_origin')}  value={product.country_of_origin} />}
              {product.weight_grams       && <Meta label={t('product_weight')}  value={`${product.weight_grams} g`} />}
              {product.alcohol_percentage && <Meta label={t('product_alcohol')} value={`${product.alcohol_percentage} %`} />}
              {product.alcohol_volume_ml  && <Meta label={t('product_volume')}  value={`${product.alcohol_volume_ml} ml`} />}
            </div>
          )}

          {product.age_restricted && (
            <div className="flex gap-2 mt-5 p-3 rounded-md bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 text-amber-900 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs leading-relaxed">
                {t('product_ageRestrictedWarning')}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-800">
            {inStock && !inCart && (
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-gray-300 dark:border-gray-700 rounded-md">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                    aria-label="Decrease"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="px-3 py-2 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                    aria-label="Increase"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <Button variant="primary" size="lg" onClick={handleAddToCart} className="flex-1">
                  {t('products_addToCart')}
                </Button>
              </div>
            )}

            {inCart && (
              <Link to="/cart" className="block">
                <Button variant="primary" size="lg" className="w-full">{t('product_viewCart')}</Button>
              </Link>
            )}

            {!inStock && (
              <Button variant="secondary" size="lg" disabled className="w-full">{t('products_outOfStock')}</Button>
            )}

            <p className="text-[11px] text-gray-400 text-center mt-3">
              {t('product_taxFreeNote')}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-12 pt-10 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-4 mb-6">
          <h2 className="text-h2 text-gray-900 dark:text-white">{t('reviews_title')}</h2>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <StarRating rating={averageRating} size="sm" />
              <span className="font-medium text-gray-700 dark:text-gray-300 tabular-nums">{averageRating.toFixed(1)}</span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-500">{reviews.length} {reviews.length !== 1 ? t('reviews_reviews') : t('reviews_review')}</span>
            </div>
          )}
        </div>

        {user && !myReview && (
          <form onSubmit={handleSubmitReview} className="mb-8 p-4 rounded-md border border-gray-200 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">{t('reviews_write')}</h3>
            <div className="mb-3">
              <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1.5">{t('reviews_yourRating')}</label>
              <StarRating rating={reviewRating} onRate={setReviewRating} size="lg" />
            </div>
            <div className="mb-3">
              <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1.5">{t('reviews_comment')}</label>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={3}
                placeholder={t('reviews_commentPlaceholder')}
                className="input-base resize-none"
              />
            </div>
            <Button type="submit" variant="primary" size="sm" disabled={createReviewMutation.isPending} loading={createReviewMutation.isPending}>
              {t('reviews_submit')}
            </Button>
          </form>
        )}

        {user && myReview && (
          <div className="mb-6 p-4 rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 flex items-center justify-center text-xs font-semibold uppercase shrink-0">
                  {(myReview.user_name || user.name || 'U')[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {myReview.user_name || user.name}
                    <span className="text-[11px] uppercase tracking-wider text-accent ml-2 font-semibold">{t('reviews_yourReview')}</span>
                  </p>
                  <StarRating rating={Number(myReview.rating)} size="sm" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteReviewMutation.mutate(myReview.id)}
                disabled={deleteReviewMutation.isPending}
                className="text-gray-400 hover:text-red-600 transition-colors"
                aria-label="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {myReview.comment && <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 ml-11">{myReview.comment}</p>}
          </div>
        )}

        {reviewsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">{t('reviews_none')}</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {reviews.filter((r) => !myReview || r.id !== myReview.id).map((review) => (
              <li key={review.id} className="flex gap-3 py-4">
                <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 flex items-center justify-center text-xs font-semibold uppercase shrink-0">
                  {(review.user_name || 'U')[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{review.user_name || 'Anonymous'}</p>
                    <span className="text-xs text-gray-400">
                      {review.created_at ? formatDistanceToNow(new Date(review.created_at), { addSuffix: true }) : ''}
                    </span>
                  </div>
                  <StarRating rating={Number(review.rating)} size="sm" className="mt-0.5" />
                  {review.comment && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{review.comment}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <LoginPromptModal
        isOpen={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        action={t('common_addToCartAction')}
      />
    </div>
  );
}
