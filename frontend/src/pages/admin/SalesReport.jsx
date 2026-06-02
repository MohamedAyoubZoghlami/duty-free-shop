import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/services/api';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import {
  Wallet, ClipboardList, Boxes, TrendingUp, Download, Calendar,
} from '@/components/icons';

const DATE_PRESETS = [
  { label: '7 days',  days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
];

function toISODate(d) { return d.toISOString().split('T')[0]; }

function defaultRange(days) {
  const end = new Date();
  const start = new Date(Date.now() - days * 24 * 3600 * 1000);
  return { start: toISODate(start), end: toISODate(end) };
}

function StatCard({ Icon, label, value, loading }) {
  return (
    <div className="card p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors">
      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-2">
        <Icon className="w-4 h-4" strokeWidth={1.75} />
        <span className="text-[11px] uppercase tracking-wider font-medium">{label}</span>
      </div>
      <p className="text-xl font-semibold text-gray-900 dark:text-white tracking-tight tabular-nums">
        {loading ? '—' : value}
      </p>
    </div>
  );
}

export default function AdminSalesReport() {
  const [range, setRange] = useState(defaultRange(30));
  const [applied, setApplied] = useState(range);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['sales-report', applied],
    queryFn: () => reportsApi.sales({ from: applied.start, to: applied.end }).then((r) => r.data),
  });

  const report = data?.totals || {};
  const topProducts = data?.topProducts || [];

  const handlePreset = (days) => {
    const r = defaultRange(days);
    setRange(r); setApplied(r);
  };

  const handleExportCSV = () => {
    if (!topProducts.length) return;
    const header = ['Product', 'Category', 'Qty Sold', 'Revenue (TND)'];
    const rows = topProducts.map((p) => [
      `"${p.name || p.product_name || ''}"`,
      `"${p.category_name || ''}"`,
      p.total_sold,
      Number(p.total_revenue).toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${applied.start}-${applied.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="page-title">Sales report</h1>
          <p className="page-subtitle">Revenue and top-selling products.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleExportCSV} disabled={!topProducts.length}>
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>

      {/* Date range controls */}
      <div className="card p-4 mb-6 bg-gray-50/50 dark:bg-gray-900/40">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex gap-1.5">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => handlePreset(p.days)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-primary-800 hover:text-primary-800 dark:hover:border-primary-300 dark:hover:text-primary-300 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] uppercase tracking-wider font-semibold text-gray-500">From</label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                <input
                  type="date"
                  value={range.start}
                  max={range.end}
                  onChange={(e) => setRange((r) => ({ ...r, start: e.target.value }))}
                  className="input-base pl-8 text-sm"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] uppercase tracking-wider font-semibold text-gray-500">To</label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                <input
                  type="date"
                  value={range.end}
                  min={range.start}
                  max={toISODate(new Date())}
                  onChange={(e) => setRange((r) => ({ ...r, end: e.target.value }))}
                  className="input-base pl-8 text-sm"
                />
              </div>
            </div>
            <Button variant="primary" size="sm" loading={isFetching} onClick={() => setApplied(range)}>
              Apply
            </Button>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard Icon={Wallet}        label="Total revenue"    value={`${Number(report.total_revenue || 0).toFixed(2)} TND`} loading={isLoading} />
        <StatCard Icon={ClipboardList} label="Reservations"     value={report.total_reservations ?? '—'}                     loading={isLoading} />
        <StatCard Icon={Boxes}         label="Items sold"       value={report.total_items ?? '—'}                              loading={isLoading} />
        <StatCard Icon={TrendingUp}    label="Avg order value"  value={`${Number(report.avg_order_value || 0).toFixed(2)} TND`} loading={isLoading} />
      </div>

      {/* Top products table */}
      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Top products</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">#</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Product</th>
                <th className="text-left  px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Category</th>
                <th className="text-right px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Qty sold</th>
                <th className="text-right px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
              ) : topProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                    No sales data for the selected period.
                  </td>
                </tr>
              ) : (
                topProducts.map((p, idx) => (
                  <tr key={p.product_id ?? idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-mono">{idx + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{p.name || p.product_name}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{p.category_name || '—'}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white tabular-nums">{p.total_sold}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white tabular-nums">
                      {Number(p.total_revenue).toFixed(2)} TND
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
