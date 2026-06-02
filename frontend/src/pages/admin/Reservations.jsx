import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '@/services/api';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { Search, QrCode, Receipt } from '@/components/icons';

const STATUS_ACTIONS = {
  pending: [
    { label: 'Confirm', status: 'confirmed', variant: 'primary' },
    { label: 'Cancel',  status: 'cancelled', variant: 'danger' },
  ],
  confirmed: [
    { label: 'Mark packed', status: 'packed',    variant: 'secondary' },
    { label: 'Cancel',      status: 'cancelled', variant: 'danger' },
  ],
  packed: [
    { label: 'Mark ready', status: 'ready', variant: 'secondary' },
  ],
  ready: [
    { label: 'Collected', status: 'collected', variant: 'success' },
  ],
};

export default function AdminReservations() {
  const queryClient = useQueryClient();
  const authToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-reservations', page, statusFilter, searchQuery],
    queryFn: () => {
      const params = { page, limit: 20, adminView: true };
      if (statusFilter) params.status = statusFilter;
      if (searchQuery)  params.search = searchQuery;
      return adminApi.listReservations(params).then((r) => r.data);
    },
    placeholderData: (prev) => prev,
    refetchInterval: 20 * 1000,
  });

  const reservations = data?.reservations || [];
  const totalPages = Math.ceil((data?.total || 0) / 20);

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateReservationStatus(id, status),
    onSuccess: () => {
      toast.success('Status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-reservations'] });
      setConfirmAction(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || 'Update failed');
      setConfirmAction(null);
    },
  });

  const handleAction = (reservation, action) => {
    if (action.status === 'cancelled') {
      setConfirmAction({ reservation, action });
    } else {
      updateMutation.mutate({ id: reservation.id, status: action.status });
    }
  };

  const statusOptions = ['', 'pending', 'confirmed', 'packed', 'ready', 'collected', 'cancelled', 'expired'];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-end gap-3">
          <div>
            <h1 className="page-title">Reservations</h1>
            <p className="page-subtitle">Auto-refreshes every 20 seconds.</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded border ${
            isFetching
              ? 'bg-amber-50  text-amber-800  border-amber-200  dark:bg-amber-900/20  dark:text-amber-300  dark:border-amber-900/40'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-900/40'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isFetching ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            {isFetching ? 'Updating' : 'Live'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="search"
              placeholder="Search flight, user…"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              className="input-base pl-8 w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="input-base w-auto"
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>{s || 'All statuses'}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">ID</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Traveler</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Flight</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Items</th>
                <th className="text-right px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Total</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Status</th>
                <th className="text-right px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={7} />)
              ) : reservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    No reservations found.
                  </td>
                </tr>
              ) : (
                reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-gray-900 dark:text-white">#{r.id}</td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{r.user_name}</p>
                      <p className="text-xs text-gray-500">{r.user_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r.flight_number && (
                        <p className="font-mono text-sm font-semibold text-primary-800 dark:text-primary-300">{r.flight_number}</p>
                      )}
                      {r.departure_date && (
                        <p className="text-xs text-gray-500">
                          {new Date(r.departure_date).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-gray-600 dark:text-gray-400 space-y-0.5">
                        {(r.items || []).slice(0, 2).map((item) => (
                          <div key={item.id}>{item.product_name} ×{item.quantity}</div>
                        ))}
                        {(r.items || []).length > 2 && (
                          <div className="text-gray-400">+{r.items.length - 2} more</div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white tabular-nums">
                      {r.total_amount
                        ? `${Number(r.total_amount).toFixed(2)} TND`
                        : `${(r.items || []).reduce((s, i) => s + i.quantity * i.unit_price, 0).toFixed(2)} TND`
                      }
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex gap-1 justify-end flex-wrap">
                        {(STATUS_ACTIONS[r.status] || []).map((action) => (
                          <Button
                            key={action.status}
                            variant={action.variant}
                            size="xs"
                            onClick={() => handleAction(r, action)}
                            loading={updateMutation.isLoading && updateMutation.variables?.id === r.id}
                          >
                            {action.label}
                          </Button>
                        ))}
                        <a href={`/api/reservations/${r.id}/qr?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="xs"><QrCode className="w-3 h-3" /></Button>
                        </a>
                        <a href={`/api/reservations/${r.id}/receipt?token=${encodeURIComponent(authToken)}`} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="xs"><Receipt className="w-3 h-3" /></Button>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-6" />

      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => updateMutation.mutate({ id: confirmAction.reservation.id, status: 'cancelled' })}
        title="Cancel reservation"
        message={`Cancel reservation #${confirmAction?.reservation?.id} for ${confirmAction?.reservation?.user_name}?`}
        confirmLabel="Cancel reservation"
        danger
        loading={updateMutation.isLoading}
      />
    </div>
  );
}
