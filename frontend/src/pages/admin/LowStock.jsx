import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { reportsApi } from '@/services/api';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import {
  AlertTriangle, CheckCircle2, Package, RefreshCw,
} from '@/components/icons';

export default function AdminLowStock() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['low-stock'],
    queryFn: () => reportsApi.lowStock().then((r) => r.data),
    staleTime: 60 * 1000,
  });

  const products = data?.products || [];

  const stockLevel = (stock, reorderLevel) => {
    if (stock === 0) return { label: 'Out of stock', cls: 'badge-cancelled' };
    if (stock <= (reorderLevel || 5)) return { label: 'Critical', cls: 'badge bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-900/40' };
    return { label: 'Low', cls: 'badge-pending' };
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="page-title">Low stock</h1>
          <p className="page-subtitle">Products at or below reorder level.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={refetch} loading={isFetching}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {products.length > 0 && (
        <div className="mb-4 p-3 rounded-md border border-amber-200 dark:border-amber-900/30 bg-amber-50 dark:bg-amber-900/10 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-300 font-medium">
            {products.length} product{products.length !== 1 ? 's' : ''} need restocking
          </p>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
                <th className="th-cell text-left">Product</th>
                <th className="th-cell text-left">Category</th>
                <th className="th-cell text-right">Stock</th>
                <th className="th-cell text-right">Reorder level</th>
                <th className="th-cell text-left">Status</th>
                <th className="th-cell text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" strokeWidth={1.5} />
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">All products are well-stocked.</p>
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const level = stockLevel(p.stock, p.reorder_level);
                  return (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-md bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center text-gray-400">
                            {p.image
                              ? <img src={p.image} alt="" className="w-full h-full object-cover" />
                              : <Package className="w-4 h-4" strokeWidth={1.5} />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                            {p.sku && <p className="text-xs text-gray-400 font-mono">{p.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{p.category_name || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white tabular-nums">{p.stock}</span>
                        <span className="text-xs text-gray-400 ml-1">u.</span>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-600 dark:text-gray-400 tabular-nums">{p.reorder_level ?? 5}</td>
                      <td className="px-4 py-3">
                        <span className={level.cls}>{level.label}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link to="/admin/products">
                          <Button variant="secondary" size="xs">Edit stock</Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
