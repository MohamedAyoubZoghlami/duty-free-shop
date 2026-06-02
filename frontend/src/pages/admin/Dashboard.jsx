import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { dashboardAPI } from '@/services/api';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/Badge';
import { ClipboardList, Users, Boxes, AlertTriangle } from '@/components/icons';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler);

const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 } } },
    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
  },
};

const DOUGHNUT_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'right', labels: { boxWidth: 8, padding: 8, font: { size: 11 } } } },
  cutout: '65%',
};

const NAVY = '#1a3a5c';
const PALETTE = [NAVY, '#a88532', '#10b981', '#dc2626', '#7c3aed', '#f59e0b', '#0ea5e9'];

function StatCard({ Icon, label, value, sub }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-2">
        <Icon className="w-4 h-4" strokeWidth={1.75} />
        <span className="text-xs uppercase tracking-wider font-medium">{label}</span>
      </div>
      <p className="text-2xl font-semibold text-gray-900 dark:text-white tracking-tight tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="card p-4">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
      <div className="h-56">{children}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const [s, mr, pm, sal, cp, ru, rr] = await Promise.all([
        dashboardAPI.getStats().then((r) => r.data.stats),
        dashboardAPI.mostReservedProducts().then((r) => r.data.data || []),
        dashboardAPI.reservationsPerMonth().then((r) => r.data.data || []),
        dashboardAPI.salesSimulation().then((r) => r.data.data),
        dashboardAPI.categoryPerformance().then((r) => r.data.data || []),
        dashboardAPI.recentUsers().then((r) => r.data.data || []),
        dashboardAPI.recentReservations().then((r) => r.data.data || []),
      ]);
      return { stats: s, mostReserved: mr, perMonth: pm, sales: sal, categoryPerf: cp, recentUsers: ru, recentReservations: rr };
    },
    staleTime: 2 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
        </div>
      </div>
    );
  }

  const { stats, mostReserved = [], perMonth = [], sales, categoryPerf = [], recentUsers = [], recentReservations = [] } = data || {};

  const barData = {
    labels: mostReserved.map((r) => (r.name || '').slice(0, 14)),
    datasets: [{ data: mostReserved.map((r) => r.total_quantity), backgroundColor: NAVY, borderRadius: 2, barThickness: 14 }],
  };

  const lineData = {
    labels: perMonth.map((m) => m.month),
    datasets: [{ data: perMonth.map((m) => m.count), borderColor: NAVY, tension: 0.3, fill: true, backgroundColor: `${NAVY}12`, pointRadius: 2, pointBackgroundColor: NAVY }],
  };

  const salesLineData = {
    labels: (sales?.byMonth || []).map((m) => m.month),
    datasets: [{ data: (sales?.byMonth || []).map((m) => m.sales), borderColor: '#10b981', tension: 0.3, fill: true, backgroundColor: '#10b98112', pointRadius: 2, pointBackgroundColor: '#10b981' }],
  };

  const doughnutData = {
    labels:   categoryPerf.filter((c) => Number(c.total_value) > 0).map((c) => c.name),
    datasets: [{ data: categoryPerf.filter((c) => Number(c.total_value) > 0).map((c) => Number(c.total_value)), backgroundColor: PALETTE, borderWidth: 0 }],
  };

  return (
    <div>
      <div className="mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Tunis-Carthage Duty Free · overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard Icon={ClipboardList} label="Reservations" value={stats?.totalReservations ?? '—'} sub={`${stats?.pendingReservations ?? 0} pending`} />
        <StatCard Icon={Users}        label="Travelers"    value={stats?.totalUsers ?? '—'} />
        <StatCard Icon={Boxes}        label="Products"     value={stats?.totalProducts ?? '—'} sub={`${stats?.lowStockProducts ?? 0} low stock`} />
        <StatCard Icon={AlertTriangle} label="Revenue (TND)" value={Number(stats?.totalRevenue || 0).toFixed(0)} sub={`${sales?.ordersCount || 0} paid orders`} />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        <ChartCard title="Most reserved products">
          <Bar data={barData} options={CHART_OPTS} />
        </ChartCard>
        <ChartCard title="Reservations per month">
          <Line data={lineData} options={CHART_OPTS} />
        </ChartCard>
        <ChartCard title="Revenue per month (TND)">
          <Line data={salesLineData} options={CHART_OPTS} />
        </ChartCard>
        <ChartCard title="Category performance">
          <Doughnut data={doughnutData} options={DOUGHNUT_OPTS} />
        </ChartCard>
      </div>

      {/* Recent activity */}
      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <div className="card">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Recent sign-ups</h3>
            <Link to="/admin/users" className="text-xs text-primary-800 dark:text-primary-300 hover:underline">View all →</Link>
          </div>
          {recentUsers.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">No users yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 flex items-center justify-center text-xs font-semibold shrink-0">
                    {u.avatar_url
                      ? <img src={u.avatar_url} alt={u.name} className="w-full h-full object-cover" />
                      : (u.name || '?').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                  </div>
                  <span className="text-[11px] text-gray-400 shrink-0">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Recent reservations</h3>
            <Link to="/admin/reservations" className="text-xs text-primary-800 dark:text-primary-300 hover:underline">View all →</Link>
          </div>
          {recentReservations.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">No reservations yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recentReservations.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      <span className="font-mono text-gray-500">#{r.id}</span> · {r.user_name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {r.flight_number || '—'} · <span className="tabular-nums">{Number(r.total_amount).toFixed(2)} TND</span>
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
