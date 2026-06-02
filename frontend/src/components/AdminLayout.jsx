import { useState } from 'react';
import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/services/api';
import {
  LayoutDashboard, ClipboardList, Boxes, FolderTree, Users, BarChart3, AlertTriangle, Menu, X,
} from '@/components/icons';

// Each item declares which key of /sidebar-counts to read and how to phrase the tooltip.
// `tone` controls badge color — amber for things needing action, gray for informational.
const NAV_ITEMS = [
  {
    to: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard,
  },
  {
    to: '/admin/reservations', label: 'Reservations', Icon: ClipboardList,
    badgeKey: 'pendingReservations', tone: 'amber',
    tooltip: (n, all) => `${n} pending · ${all} total`,
    totalKey: 'totalReservations',
  },
  {
    to: '/admin/products', label: 'Products', Icon: Boxes,
    badgeKey: 'totalProducts', tone: 'gray',
    tooltip: (n) => `${n} active products`,
  },
  {
    to: '/admin/categories', label: 'Categories', Icon: FolderTree,
    badgeKey: 'totalCategories', tone: 'gray',
    tooltip: (n) => `${n} categories`,
  },
  {
    to: '/admin/users', label: 'Users', Icon: Users,
    badgeKey: 'totalUsers', tone: 'gray',
    tooltip: (n) => `${n} travellers registered`,
  },
  {
    to: '/admin/reports', label: 'Sales Report', Icon: BarChart3,
  },
  {
    to: '/admin/low-stock', label: 'Low Stock', Icon: AlertTriangle,
    badgeKey: 'lowStockProducts', tone: 'amber',
    tooltip: (n) => `${n} product${n !== 1 ? 's' : ''} need restocking`,
  },
];

function Badge({ value, tone }) {
  if (value === undefined || value === null) return null;
  const cls = tone === 'amber'
    ? 'bg-accent text-primary-900'
    : 'bg-white/15 text-white/80';
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${cls} tabular-nums`}>
      {value > 99 ? '99+' : value}
    </span>
  );
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const close = () => setSidebarOpen(false);

  const handleLogout = async () => {
    close();
    await logout();
    navigate('/login');
  };

  // Poll every 30 s — keeps badges fresh as the staff move orders through the pipeline.
  const { data: countsResp } = useQuery({
    queryKey: ['sidebar-counts'],
    queryFn: () => adminApi.sidebarCounts().then((r) => r.data.counts),
    refetchInterval: 30 * 1000,
    staleTime: 15 * 1000,
  });
  const counts = countsResp || {};

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-950 flex overflow-hidden">
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 bg-black/40 z-30" onClick={close} aria-hidden="true" />
      )}

      <button
        type="button"
        onClick={() => setSidebarOpen((o) => !o)}
        className="md:hidden fixed top-3 left-3 z-40 p-2 rounded-md bg-primary-800 text-white"
        aria-label="Toggle admin menu"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed md:relative inset-y-0 left-0 z-40 w-60 bg-primary-800 text-white shrink-0 flex flex-col h-full transform transition-transform duration-150 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Logo strip — click → public site home */}
        <div className="px-4 py-5 border-b border-white/10 shrink-0 flex items-center justify-between">
          <Link to="/" onClick={close} className="flex items-center gap-3 group">
            <div className="bg-white rounded-md p-1.5 group-hover:bg-gray-50 transition-colors">
              <img src="/logo.png" alt="" className="h-16 w-auto block" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-white group-hover:text-accent-light transition-colors">Tunis-Carthage</div>
              <div className="text-accent-light text-[10px] font-semibold uppercase tracking-widest mt-0.5">Admin Portal</div>
            </div>
          </Link>
          <button type="button" onClick={close} className="md:hidden p-1 text-white/60 hover:text-white" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, Icon, badgeKey, tone, tooltip, totalKey }) => {
            const value = badgeKey ? counts[badgeKey] : undefined;
            const totalValue = totalKey ? counts[totalKey] : undefined;
            const title = tooltip && value !== undefined ? tooltip(value, totalValue) : label;
            return (
              <NavLink
                key={to}
                to={to}
                onClick={close}
                title={title}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                  {label}
                </span>
                <Badge value={value} tone={tone} />
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-2 mb-2 px-1">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-white/10 flex items-center justify-center text-xs font-semibold shrink-0">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.slice(0, 2).toUpperCase() || 'AD'
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{user?.name || 'Admin'}</p>
              <p className="text-[10px] text-white/50 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-xs py-1.5 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 overflow-auto pt-12 md:pt-0 min-w-0">
        <div className="p-5 sm:p-8 max-w-7xl">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
