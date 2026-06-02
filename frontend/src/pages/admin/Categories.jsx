import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ConfirmModal } from '@/components/ui/Modal';

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [modalCat, setModalCat] = useState(undefined);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminApi.listCategories().then((r) => r.data.categories || r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteCategory(id),
    onSuccess: () => {
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Delete failed'),
  });

  const openCreate = () => { setModalCat(null); setName(''); };
  const openEdit = (c) => { setModalCat(c); setName(c.name); };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (modalCat?.id) {
        await adminApi.updateCategory(modalCat.id, { name: name.trim() });
        toast.success('Category updated');
      } else {
        await adminApi.createCategory({ name: name.trim() });
        toast.success('Category created');
      }
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalCat(undefined);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categories</h1>
        <Button variant="airport" size="sm" onClick={openCreate}>+ Add Category</Button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Products</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {isLoading ? (
              <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : categories.length === 0 ? (
              <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500">No categories yet.</td></tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{c.name}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{c.product_count ?? '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Button variant="secondary" size="xs" onClick={() => openEdit(c)}>Edit</Button>
                      <Button variant="danger" size="xs" onClick={() => setDeleteTarget(c)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalCat !== undefined}
        onClose={() => setModalCat(undefined)}
        title={modalCat?.id ? 'Edit Category' : 'Add Category'}
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label="Category Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Perfumes & Fragrances"
            autoFocus
          />
          <div className="flex gap-3">
            <Button variant="airport" loading={saving} onClick={handleSave}>{modalCat?.id ? 'Update' : 'Create'}</Button>
            <Button variant="secondary" onClick={() => setModalCat(undefined)}>Cancel</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}"? Products in this category will lose their category.`}
        confirmLabel="Delete"
        danger
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
