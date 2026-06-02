import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { reservationsApi } from '@/services/api';
import { useCart } from '@/hooks/useCart';
import { useLanguage } from '@/context/LanguageContext';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { ReservationCardSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import OrderTimeline from '@/components/ui/OrderTimeline';
import {
  Calendar, Clock, ArrowRight, QrCode, Receipt, RefreshCw, X,
} from '@/components/icons';

function MetaItem({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
      <Icon className="w-3 h-3" /> {children}
    </span>
  );
}

function ReservationCard({ reservation, onCancel }) {
  const { addItem } = useCart();
  const { t } = useLanguage();
  const isCancellable = ['pending', 'confirmed'].includes(reservation.status);
  const authToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
  const isReorderable = ['collected', 'cancelled'].includes(reservation.status);

  const handleReorder = () => {
    (reservation.items || []).forEach((item) => {
      addItem({
        id: item.product_id,
        name: item.product_name || item.name,
        price: item.unit_price,
        stock: 99,
      }, item.quantity);
    });
    toast.success(t('reservation_itemsAdded'));
  };

  return (
    <article className="card overflow-hidden">
      <header className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold text-gray-900 dark:text-white">#{reservation.id}</span>
          <StatusBadge status={reservation.status} />
          <span className="text-xs text-gray-500">
            {new Date(reservation.created_at || reservation.reservation_date).toLocaleString('fr-FR', {
              day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </span>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <a href={`/api/reservations/${reservation.id}/qr?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" size="xs"><QrCode className="w-3 h-3" /> {t('reservation_qrCode')}</Button>
          </a>
          <a href={`/api/reservations/${reservation.id}/receipt?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" size="xs"><Receipt className="w-3 h-3" /> {t('reservation_receipt')}</Button>
          </a>
          {isReorderable && (
            <Button variant="secondary" size="xs" onClick={handleReorder}>
              <RefreshCw className="w-3 h-3" /> {t('reservation_reorder')}
            </Button>
          )}
          {isCancellable && (
            <Button variant="danger" size="xs" onClick={() => onCancel(reservation)}>
              <X className="w-3 h-3" /> {t('reservation_cancel')}
            </Button>
          )}
        </div>
      </header>

      <div className="px-5 py-4 space-y-3">
        {/* Flight info row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {reservation.flight_direction && (
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
              {reservation.flight_direction === 'arrival' ? t('checkout_arrival') : t('checkout_departure')}
            </span>
          )}
          {reservation.flight_number && (
            <span className="text-sm font-mono font-semibold text-primary-800 dark:text-primary-300">
              {reservation.flight_number}
            </span>
          )}
          {reservation.flight_destination && (
            <span className="text-xs text-gray-600 dark:text-gray-400">→ {reservation.flight_destination}</span>
          )}
          {reservation.departure_date && (
            <MetaItem icon={Calendar}>
              {new Date(reservation.departure_date + 'T00:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
              {reservation.departure_time && ` · ${reservation.departure_time.slice(0, 5)}`}
            </MetaItem>
          )}
          {reservation.pickup_window_start && (
            <MetaItem icon={Clock}>
              {t('reservation_pickup')} {new Date(reservation.pickup_window_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </MetaItem>
          )}
        </div>

        <OrderTimeline status={reservation.status} />

        <div className="border-t border-gray-100 dark:border-gray-800 pt-3">
          <ul className="space-y-1">
            {(reservation.items || []).map((item) => (
              <li key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {item.product_name} <span className="text-gray-400">× {item.quantity}</span>
                </span>
                <span className="text-gray-900 dark:text-gray-100 tabular-nums">
                  {(item.quantity * item.unit_price).toFixed(2)} TND
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between mt-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-sm font-semibold">
            <span className="text-gray-900 dark:text-white">{t('reservation_total')}</span>
            <span className="text-gray-900 dark:text-white tabular-nums">
              {Number(reservation.total_amount || (reservation.items || []).reduce((s, i) => s + i.quantity * i.unit_price, 0)).toFixed(2)} TND
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ReservationHistory() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['reservations', page, statusFilter],
    queryFn: () => {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      return reservationsApi.list(params).then((r) => r.data);
    },
    placeholderData: (prev) => prev,
  });

  const reservations = data?.reservations || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 10);

  const cancelMutation = useMutation({
    mutationFn: (id) => reservationsApi.cancel(id),
    onSuccess: () => {
      toast.success(t('reservation_cancelled'));
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      setCancelTarget(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || t('reservation_cancelFailed'));
      setCancelTarget(null);
    },
  });

  const statusOptions = [
    { value: '',          label: t('reservation_allStatuses') },
    { value: 'pending',   label: t('status_pending') },
    { value: 'confirmed', label: t('status_confirmed') },
    { value: 'packed',    label: t('status_packed') },
    { value: 'ready',     label: t('status_ready') },
    { value: 'collected', label: t('status_collected') },
    { value: 'cancelled', label: t('status_cancelled') },
  ];

  return (
    <div className="page-container py-8 max-w-3xl">
      <div className="flex items-end justify-between gap-4 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800 flex-wrap">
        <div>
          <h1 className="page-title">{t('nav_reservations')}</h1>
          <p className="page-subtitle">{t('reservation_subtitle')}</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="input-base w-auto"
        >
          {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <ReservationCardSkeleton key={i} />)}
        </div>
      ) : reservations.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-gray-200 dark:border-gray-800 rounded-md">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {statusFilter ? t('reservation_noWithStatus') : t('reservation_noneYet')}
          </p>
          <Link to="/products">
            <Button variant="primary" size="sm">{t('home_browseProducts')} <ArrowRight className="w-3.5 h-3.5" /></Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {reservations.map((r) => (
            <ReservationCard key={r.id} reservation={r} onCancel={setCancelTarget} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-8" />

      <ConfirmModal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelMutation.mutate(cancelTarget?.id)}
        title={t('reservation_cancelTitle')}
        message={t('reservation_cancelMessage').replace('{id}', cancelTarget?.id || '')}
        confirmLabel={t('reservation_cancelYes')}
        danger
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
