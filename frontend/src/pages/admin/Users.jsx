import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [banTarget, setBanTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search],
    queryFn: () => adminApi.listUsers({ page, limit: 20, search }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const users = data?.users || [];
  const totalPages = Math.ceil((data?.total || 0) / 20);

  const banMutation = useMutation({
    mutationFn: ({ id, banned }) => adminApi.setBanUser(id, banned),
    onSuccess: (_, { banned }) => {
      toast.success(banned ? 'User banned' : 'User unbanned');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setBanTarget(null);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Action failed'),
  });

  const ROLE_COLORS = {
    admin: 'bg-airport-navy text-airport-gold',
    staff: 'bg-indigo-100 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400',
    traveler: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400',
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users</h1>
        <input
          type="search"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="input-base text-sm w-64"
        />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">User</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Role</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Joined</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Last Login</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Status</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">No users found.</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 flex items-center justify-center text-xs font-bold shrink-0">
                        {(u.name || '?').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{u.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] || ROLE_COLORS.traveler}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                    {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-4 py-3">
                    {u.is_banned ? (
                      <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 font-medium">Banned</span>
                    ) : (
                      <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-medium">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <Button
                        variant={u.is_banned ? 'secondary' : 'danger'}
                        size="xs"
                        onClick={() => setBanTarget({ ...u, action: !u.is_banned })}
                      >
                        {u.is_banned ? 'Unban' : 'Ban'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-6" />

      <ConfirmModal
        isOpen={!!banTarget}
        onClose={() => setBanTarget(null)}
        onConfirm={() => banMutation.mutate({ id: banTarget.id, banned: banTarget.action })}
        title={banTarget?.action ? 'Ban User' : 'Unban User'}
        message={
          banTarget?.action
            ? `Ban ${banTarget?.name}? They will not be able to login.`
            : `Restore access for ${banTarget?.name}?`
        }
        confirmLabel={banTarget?.action ? 'Ban User' : 'Restore Access'}
        danger={banTarget?.action}
        loading={banMutation.isPending}
      />
    </div>
  );
}
