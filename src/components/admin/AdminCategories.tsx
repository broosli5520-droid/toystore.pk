import { Edit3, Plus, Trash2, UploadCloud, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { Category } from '../../types/store';
import { compressImageFile } from '../../utils/imageCompression';
import { ToyVisual } from '../ToyVisual';

interface AdminCategoriesProps {
  categories: Category[];
  onReload: () => Promise<void>;
}

export function AdminCategories({ categories, onReload }: AdminCategoriesProps) {
  const { adminToken, showToast, refreshStore } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    image: '',
    sortOrder: categories.length + 1,
    enabled: true,
    accentColor: '#1D4ED8',
  });
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      slug: '',
      description: '',
      image: '',
      sortOrder: categories.length + 1,
      enabled: true,
      accentColor: '#1D4ED8',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      sortOrder: c.sortOrder,
      enabled: c.enabled,
      accentColor: c.accentColor,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (rawFile: File) => {
    setUploading(true);
    try {
      const file = await compressImageFile(rawFile, { maxDimension: 960, quality: 0.78, targetSizeKB: 120 });
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = (await res.json()) as { files?: { url: string }[] };
      if (res.ok && data.files?.[0]) {
        setForm((prev) => ({ ...prev, image: data.files![0].url }));
        showToast('Category image uploaded!', 'success');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingId ? `/api/admin/categories/${editingId}` : '/api/admin/categories';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      showToast(editingId ? 'Category updated!' : 'Category added!', 'success');
      setModalOpen(false);
      await onReload();
      await refreshStore();
    }
  };

  const handleDelete = async (c: Category) => {
    const res = await fetch(`/api/admin/categories/${c.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      showToast(`Deleted "${c.name}"`, 'info');
      await onReload();
      await refreshStore();
    }
  };

  const toggleEnabled = async (c: Category) => {
    await fetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ ...c, enabled: !c.enabled }),
    });
    await onReload();
    await refreshStore();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Category Management</h2>
          <p className="text-sm text-slate-500">
            Create unlimited toy categories, upload category visuals, reorder, or enable/disable them.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] bg-slate-100 relative">
                <ToyVisual src={cat.image} alt={cat.name} accentColor={cat.accentColor} className="w-full h-full object-cover" />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-white/95 text-xs font-bold text-slate-800 shadow-sm tabular-nums">
                  Order #{cat.sortOrder}
                </span>
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-slate-900">{cat.name}</h3>
                  <button
                    type="button"
                    onClick={() => toggleEnabled(cat)}
                    className={`text-xs font-semibold ${cat.enabled ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {cat.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{cat.description}</p>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white border border-slate-200 inline-flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Edit Category' : 'Add Category'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 rounded-xl hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Accent Color</label>
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="w-full h-10 border border-slate-300 rounded-xl p-1"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category Image</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/uploads/... or URL"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{uploading ? '...' : 'Upload'}</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f);
                  }}
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <span>Category Enabled (visible to customers)</span>
            </label>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold">
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
