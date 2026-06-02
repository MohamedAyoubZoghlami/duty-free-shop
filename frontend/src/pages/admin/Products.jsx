import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { adminApi, categoriesApi } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ConfirmModal } from '@/components/ui/Modal';
import { TableRowSkeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import ImageDropzone from '@/components/ImageDropzone';
import { Package, AlertTriangle } from '@/components/icons';

const schema = z.object({
  name: z.string().min(1, 'Required'),
  description: z.string().optional(),
  price: z.coerce.number().positive('Must be positive'),
  stock: z.coerce.number().int().min(0),
  category_id: z.coerce.number().positive('Select a category'),
  image: z.string().optional(),
  sku: z.string().optional(),
  age_restricted: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

function ProductForm({ initialData, categories, onClose, onSave }) {
  const isEdit = !!initialData?.id;
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData ? {
      name: initialData.name,
      description: initialData.description || '',
      price: initialData.price,
      stock: initialData.stock ?? 0,
      category_id: initialData.category_id,
      image: initialData.image || '',
      sku: initialData.sku || '',
      age_restricted: !!initialData.age_restricted,
      is_active: initialData.is_active !== false,
    } : { is_active: true, age_restricted: false, stock: 0 },
  });

  const onSubmit = async (data) => {
    try {
      const payload = { ...data, price: Number(data.price), stock: Number(data.stock), category_id: Number(data.category_id) };
      if (isEdit) {
        await adminApi.updateProduct(initialData.id, payload);
        toast.success('Product updated');
      } else {
        await adminApi.createProduct(payload);
        toast.success('Product created');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Input label="Name" required error={errors.name?.message} {...register('name')} />
        <Input label="SKU" placeholder="e.g. PERF-001" error={errors.sku?.message} {...register('sku')} />
        <Input label="Price (TND)" type="number" step="0.01" required error={errors.price?.message} {...register('price')} />
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Stock Status</label>
          <div className="flex gap-3 mb-2">
            <label className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input
                type="radio"
                name="stockStatus"
                value="instock"
                checked={Number(watch('stock')) > 0}
                onChange={() => { if (Number(watch('stock')) === 0) setValue('stock', 1); }}
                className="w-4 h-4"
              />
              <span className="text-green-600 dark:text-green-400 font-medium">In Stock</span>
            </label>
            <label className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input
                type="radio"
                name="stockStatus"
                value="outofstock"
                checked={Number(watch('stock')) === 0}
                onChange={() => setValue('stock', 0)}
                className="w-4 h-4"
              />
              <span className="text-red-600 dark:text-red-400 font-medium">Out of Stock</span>
            </label>
          </div>
          <Input
            label="Quantity"
            type="number"
            required
            error={errors.stock?.message}
            disabled={Number(watch('stock')) === 0}
            {...register('stock')}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Category <span className="text-red-500">*</span></label>
        <select className="input-base w-full" {...register('category_id')} required>
          <option value="">Select category...</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {errors.category_id && <p className="text-xs text-red-500 mt-1">{errors.category_id.message}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Description</label>
        <textarea className="input-base w-full" rows={2} {...register('description')} />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Product Image</label>
        <ImageDropzone
          value={watch('image') || ''}
          onChange={(url) => setValue('image', url || '', { shouldDirty: true })}
          upload={adminApi.uploadProductImage}
          fieldName="image"
          maxSizeMB={2}
          hint="Or paste an external image URL below"
        />
        <Input
          className="mt-2"
          placeholder="https://example.com/image.jpg"
          error={errors.image?.message}
          {...register('image')}
        />
      </div>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="checkbox" {...register('age_restricted')} className="w-4 h-4 rounded" />
          Age restricted (18+)
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="checkbox" {...register('is_active')} className="w-4 h-4 rounded" defaultChecked />
          Active
        </label>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="submit" variant="airport" loading={isSubmitting}>{isEdit ? 'Update Product' : 'Create Product'}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalProduct, setModalProduct] = useState(undefined);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvExporting, setCsvExporting] = useState(false);
  const csvInputRef = useRef(null);

  const handleExportCSV = async () => {
    setCsvExporting(true);
    try {
      const res = await adminApi.exportProductsCSV();
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `products-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    } finally {
      setCsvExporting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await adminApi.downloadImportTemplate();
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'products-import-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download template');
    }
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvImporting(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await adminApi.importProductsCSV(formData);
      toast.success(res.data?.message || 'Import successful');
      queryClient.invalidateQueries(['admin-products']);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Import failed');
    } finally {
      setCsvImporting(false);
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, search],
    queryFn: () => adminApi.listProducts({ page, limit: 20, search }).then((r) => r.data),
    keepPreviousData: true,
  });

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list().then((r) => r.data.categories || r.data),
    staleTime: 10 * 60 * 1000,
  });
  const categories = catData || [];

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteProduct(id),
    onSuccess: () => {
      toast.success('Product deleted');
      queryClient.invalidateQueries(['admin-products']);
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || 'Delete failed');
      setDeleteTarget(null);
    },
  });

  const products = data?.products || [];
  const totalPages = Math.ceil((data?.total || 0) / 20);

  const onSave = () => {
    queryClient.invalidateQueries(['admin-products']);
    setModalProduct(undefined);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Products</h1>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-base text-sm w-48"
          />
          <Button variant="secondary" size="sm" onClick={handleExportCSV} loading={csvExporting}>
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDownloadTemplate} title="Download a blank CSV with the columns the importer expects">
            Template
          </Button>
          <label>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImportCSV}
            />
            <Button
              as="span"
              variant="secondary"
              size="sm"
              loading={csvImporting}
              onClick={() => csvInputRef.current?.click()}
            >
              Import CSV
            </Button>
          </label>
          <Button variant="airport" size="sm" onClick={() => setModalProduct(null)}>
            + Add Product
          </Button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Product</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Category</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Price</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Stock</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Status</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
            ) : products.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">No products found.</td></tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-md bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center text-gray-400">
                        {p.image
                          ? <img src={p.image} alt="" className="w-full h-full object-cover" />
                          : <Package className="w-4 h-4" strokeWidth={1.5} />}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{p.name}</p>
                        {p.sku && <p className="text-xs text-gray-400 font-mono">{p.sku}</p>}
                        {p.age_restricted && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="w-3 h-3" /> 18+
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{p.category_name}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{Number(p.price).toFixed(2)} TND</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-amber-600' : 'text-green-600'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${
                      p.is_active !== false ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                    }`}>
                      {p.is_active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <Button variant="secondary" size="xs" onClick={() => setModalProduct(p)}>Edit</Button>
                      <Button variant="danger" size="xs" onClick={() => setDeleteTarget(p)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} className="mt-6" />

      <Modal
        isOpen={modalProduct !== undefined}
        onClose={() => setModalProduct(undefined)}
        title={modalProduct?.id ? 'Edit Product' : 'Add Product'}
        size="lg"
      >
        <ProductForm
          initialData={modalProduct}
          categories={categories}
          onClose={() => setModalProduct(undefined)}
          onSave={onSave}
        />
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        title="Delete Product"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        loading={deleteMutation.isLoading}
      />
    </div>
  );
}
