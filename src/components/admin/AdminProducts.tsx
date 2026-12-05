import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Film,
  ImagePlus,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { formatPKR, getPrimaryImage, useStore } from '../../context/StoreContext';
import type { Category, Product, ProductImage, ProductVideo } from '../../types/store';
import { compressImageFile, compressImageFiles } from '../../utils/imageCompression';
import { ToyVisual } from '../ToyVisual';

interface AdminProductsProps {
  products: Product[];
  categories: Category[];
  onReload: () => Promise<void>;
}

const emptyProduct = (defaultCategoryId: string): Omit<Product, 'id' | 'createdAt' | 'updatedAt'> => ({
  name: '',
  slug: '',
  description: '',
  regularPrice: 0,
  discountedPrice: null,
  categoryId: defaultCategoryId,
  sku: '',
  stockQuantity: 10,
  availability: 'in_stock',
  status: 'active',
  specifications: [{ label: 'Recommended Age', value: '3+ Years' }],
  highlights: ['Pre-dispatch quality inspected'],
  tags: [],
  featured: false,
  bestSeller: false,
  newArrival: true,
  recommended: true,
  trending: false,
  saleBadge: '',
  variations: { colors: [], sizes: [] },
  images: [],
  videos: [],
});

export function AdminProducts({ products, categories, onReload }: AdminProductsProps) {
  const { adminToken, settings, showToast, refreshStore } = useStore();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyProduct(categories[0]?.id || ''));
  const [colorsInput, setColorsInput] = useState('');
  const [sizesInput, setSizesInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [highlightsInput, setHighlightsInput] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingImageId, setReplacingImageId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    const blank = emptyProduct(categories[0]?.id || '');
    setForm(blank);
    setColorsInput('');
    setSizesInput('');
    setTagsInput('');
    setHighlightsInput(blank.highlights.join('\n'));
    setVideoUrlInput('');
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      regularPrice: p.regularPrice,
      discountedPrice: p.discountedPrice,
      categoryId: p.categoryId,
      sku: p.sku,
      stockQuantity: p.stockQuantity,
      availability: p.availability,
      status: p.status,
      specifications: p.specifications.length ? p.specifications : [{ label: '', value: '' }],
      highlights: p.highlights,
      tags: p.tags,
      featured: p.featured,
      bestSeller: p.bestSeller,
      newArrival: p.newArrival,
      recommended: p.recommended,
      trending: p.trending,
      saleBadge: p.saleBadge,
      variations: p.variations,
      images: [...p.images].sort((a, b) => a.sortOrder - b.sortOrder),
      videos: [...(p.videos || [])].sort((a, b) => a.sortOrder - b.sortOrder),
    });
    setColorsInput(p.variations.colors.join(', '));
    setSizesInput(p.variations.sizes.join(', '));
    setTagsInput(p.tags.join(', '));
    setHighlightsInput(p.highlights.join('\n'));
    setVideoUrlInput('');
    setFormOpen(true);
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList);
    if (rawFiles.length === 0) return;
    setUploading(true);
    try {
      const files = await compressImageFiles(rawFiles, { maxDimension: 1200, quality: 0.8, targetSizeKB: 150 });
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = (await res.json()) as {
        files?: { filename: string; url: string; originalName: string }[];
        error?: string;
      };
      if (!res.ok || !data.files) {
        showToast(data.error || 'Image upload failed.', 'error');
        return;
      }
      const newImgs: ProductImage[] = data.files.map((f, idx) => ({
        id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        url: f.url,
        alt: form.name || f.originalName,
        isPrimary: form.images.length === 0 && idx === 0,
        sortOrder: form.images.length + idx + 1,
      }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...newImgs] }));
      showToast(`Uploaded ${newImgs.length} image(s)!`, 'success');
    } catch {
      showToast('Upload error. Check connection.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile || !replacingImageId) return;
    setUploading(true);
    try {
      const file = await compressImageFile(rawFile, { maxDimension: 1200, quality: 0.8, targetSizeKB: 150 });
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = (await res.json()) as { files?: { url: string }[] };
      if (res.ok && data.files?.[0]) {
        const newUrl = data.files[0].url;
        setForm((prev) => ({
          ...prev,
          images: prev.images.map((img) =>
            img.id === replacingImageId ? { ...img, url: newUrl } : img,
          ),
        }));
        showToast('Image replaced!', 'success');
      }
    } finally {
      setUploading(false);
      setReplacingImageId(null);
      e.target.value = '';
    }
  };

  const addImageByUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          id: `img-${Date.now()}`,
          url: trimmed,
          alt: prev.name || 'Product Image',
          isPrimary: prev.images.length === 0,
          sortOrder: prev.images.length + 1,
        },
      ],
    }));
    setImageUrlInput('');
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= form.images.length) return;
    const copy = [...form.images];
    const temp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = temp;
    setForm((prev) => ({
      ...prev,
      images: copy.map((img, i) => ({ ...img, sortOrder: i + 1 })),
    }));
  };

  const setPrimaryImage = (id: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img) => ({ ...img, isPrimary: img.id === id })),
    }));
  };

  const removeImage = (id: string) => {
    setForm((prev) => {
      const filtered = prev.images.filter((img) => img.id !== id);
      if (filtered.length > 0 && !filtered.some((i) => i.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return { ...prev, images: filtered.map((img, i) => ({ ...img, sortOrder: i + 1 })) };
    });
  };

  const uploadVideoFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setUploadingVideo(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = (await res.json()) as {
        files?: { filename: string; url: string; originalName: string }[];
        error?: string;
      };
      if (!res.ok || !data.files) {
        showToast(data.error || 'Video upload failed.', 'error');
        return;
      }
      const existingVideos = form.videos || [];
      const newVideos: ProductVideo[] = data.files.map((f, idx) => ({
        id: `vid-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        url: f.url,
        title: form.name || f.originalName,
        sortOrder: existingVideos.length + idx + 1,
      }));
      setForm((prev) => ({ ...prev, videos: [...(prev.videos || []), ...newVideos] }));
      showToast(`Uploaded ${newVideos.length} video(s)!`, 'success');
    } catch {
      showToast('Video upload error. Check connection or file size (< 50MB).', 'error');
    } finally {
      setUploadingVideo(false);
    }
  };

  const addVideoByUrl = () => {
    const trimmed = videoUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => {
      const current = prev.videos || [];
      return {
        ...prev,
        videos: [
          ...current,
          {
            id: `vid-${Date.now()}`,
            url: trimmed,
            title: prev.name || 'Product Video',
            sortOrder: current.length + 1,
          },
        ],
      };
    });
    setVideoUrlInput('');
  };

  const removeVideo = (id: string) => {
    setForm((prev) => ({
      ...prev,
      videos: (prev.videos || [])
        .filter((v) => v.id !== id)
        .map((v, idx) => ({ ...v, sortOrder: idx + 1 })),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Product name is required.', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      variations: {
        colors: colorsInput.split(',').map((s) => s.trim()).filter(Boolean),
        sizes: sizesInput.split(',').map((s) => s.trim()).filter(Boolean),
      },
      tags: tagsInput.split(',').map((s) => s.trim()).filter(Boolean),
      highlights: highlightsInput.split('\n').map((s) => s.trim()).filter(Boolean),
      specifications: form.specifications.filter((s) => s.label.trim() && s.value.trim()),
    };

    try {
      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || 'Failed to save product.', 'error');
        return;
      }
      showToast(editingId ? 'Product updated!' : 'Product created!', 'success');
      setFormOpen(false);
      await onReload();
      await refreshStore();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      showToast(`Deleted "${p.name}"`, 'info');
      await onReload();
      await refreshStore();
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Product Management</h2>
          <p className="text-sm text-slate-500">
            Add unlimited toys, manage stock, pricing, variations, and unlimited multi-image galleries.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search */}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search products by name or SKU..."
        className="w-full max-w-md px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
      />

      {/* Product Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4 text-right">Price</th>
              <th className="py-3.5 px-4 text-right">Stock</th>
              <th className="py-3.5 px-4">Images</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              return (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <ToyVisual src={getPrimaryImage(p)} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate max-w-[240px]">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{cat?.name || 'Uncategorized'}</td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <div className="font-semibold text-slate-900">
                      {formatPKR(p.discountedPrice || p.regularPrice, settings.general.currencySymbol)}
                    </div>
                    {p.discountedPrice && p.discountedPrice < p.regularPrice && (
                      <div className="text-xs text-slate-400 line-through">
                        {formatPKR(p.regularPrice, settings.general.currencySymbol)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold">
                    <span className={p.stockQuantity <= 5 ? 'text-rose-600' : 'text-slate-900'}>
                      {p.stockQuantity}
                    </span>
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs text-slate-600">
                    {p.images.length} photos
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold capitalize">
                    <span className={p.status === 'active' ? 'text-emerald-700' : 'text-slate-500'}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingId ? 'Edit Toy Product' : 'Add New Toy Product'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Unlimited Multi-Image Gallery Uploader */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-slate-900">
                    Unlimited Product Image Gallery ({form.images.length} images)
                  </label>
                  <span className="text-xs text-slate-500">
                    Drag & drop unlimited photos, reorder, replace, or set primary image
                  </span>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (e.dataTransfer.files) uploadFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                    dragActive
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100/70'
                  }`}
                >
                  <UploadCloud className="w-8 h-8 mx-auto text-blue-600 mb-2" />
                  <div className="text-sm font-semibold text-slate-800">
                    {uploading
                      ? 'Uploading images...'
                      : 'Drag & drop multiple product photos here, or click to browse'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Supports JPG, PNG, WebP, GIF, SVG · No limit on number of images per product
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) uploadFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleReplaceFile}
                  />
                </div>

                {/* Add by URL */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste an image URL..."
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={addImageByUrl}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Add URL</span>
                  </button>
                </div>

                {/* Image Gallery Grid */}
                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {form.images.map((img, idx) => (
                      <div
                        key={img.id}
                        className={`border rounded-xl overflow-hidden bg-white ${
                          img.isPrimary ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-slate-100 relative">
                          <ToyVisual src={img.url} alt={img.alt || form.name} className="w-full h-full object-cover" />
                          {img.isPrimary && (
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-blue-700 text-white text-[10px] font-bold">
                              Primary
                            </span>
                          )}
                        </div>
                        <div className="p-2 flex items-center justify-between gap-1 bg-slate-50 border-t border-slate-100">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(idx, -1)}
                              disabled={idx === 0}
                              title="Move left/up"
                              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5 -rotate-90" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(idx, 1)}
                              disabled={idx === form.images.length - 1}
                              title="Move right/down"
                              className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5 -rotate-90" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(img.id)}
                              title="Set as primary image"
                              className={`p-1 rounded hover:bg-amber-100 ${
                                img.isPrimary ? 'text-amber-500' : 'text-slate-400'
                              }`}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setReplacingImageId(img.id);
                                replaceInputRef.current?.click();
                              }}
                              title="Replace image"
                              className="p-1 rounded text-slate-600 hover:bg-slate-200"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeImage(img.id)}
                              title="Delete image"
                              className="p-1 rounded text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Videos Uploader */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <label className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                    <Film className="w-4 h-4 text-purple-600" />
                    <span>Product Videos ({(form.videos || []).length} videos)</span>
                  </label>
                  <span className="text-xs text-slate-500">
                    Upload MP4, WebM, MOV reels (up to 50MB) or paste a direct video / YouTube URL
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={uploadingVideo}
                    className="px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Video className="w-4 h-4" />
                    <span>{uploadingVideo ? 'Uploading Video...' : 'Upload Video File'}</span>
                  </button>
                  <input
                    ref={videoInputRef}
                    type="file"
                    multiple
                    accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) uploadVideoFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />

                  <input
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="Or paste MP4 / WebM / YouTube video URL..."
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={addVideoByUrl}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Add Video URL
                  </button>
                </div>

                {(form.videos || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(form.videos || []).map((vid) => (
                      <div
                        key={vid.id}
                        className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50"
                      >
                        <div className="aspect-video bg-slate-900">
                          <ToyVisual
                            src={vid.url}
                            mediaType="video"
                            controls
                            alt={vid.title || form.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-2 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-600 truncate">{vid.url}</span>
                          <button
                            type="button"
                            onClick={() => removeVideo(vid.id)}
                            title="Delete video"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Core Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Regular Price (PKR)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.regularPrice}
                    onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Discounted Price (Optional PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountedPrice ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discountedPrice: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Leave empty if no discount"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="TS-TOY-001"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Availability</label>
                  <select
                    value={form.availability}
                    onChange={(e) =>
                      setForm({ ...form, availability: e.target.value as Product['availability'] })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="preorder">Pre-Order</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Product['status'] })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="active">Active (Visible in Store)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Color Variations (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={colorsInput}
                    onChange={(e) => setColorsInput(e.target.value)}
                    placeholder="Royal Blue, Orange, White"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Size / Variant Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={sizesInput}
                    onChange={(e) => setSizesInput(e.target.value)}
                    placeholder="Standard 12V, Dual Motor 24V"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sale Badge Text
                  </label>
                  <input
                    type="text"
                    value={form.saleBadge}
                    onChange={(e) => setForm({ ...form, saleBadge: e.target.value })}
                    placeholder="Best Seller, Hot Deal..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="ride-on, gift, boys, outdoor"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Highlights (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={highlightsInput}
                    onChange={(e) => setHighlightsInput(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              {/* Specifications */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Product Specifications</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        specifications: [...form.specifications, { label: '', value: '' }],
                      })
                    }
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    + Add Spec Row
                  </button>
                </div>
                <div className="space-y-2">
                  {form.specifications.map((spec, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Label (e.g. Battery)"
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...form.specifications];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setForm({ ...form, specifications: next });
                        }}
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. 12V 7Ah)"
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...form.specifications];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setForm({ ...form, specifications: next });
                        }}
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Homepage Placement Flags */}
              <div className="flex flex-wrap gap-5 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
                {[
                  { key: 'featured', label: 'Featured Product' },
                  { key: 'bestSeller', label: 'Best Seller' },
                  { key: 'newArrival', label: 'New Arrival' },
                  { key: 'trending', label: 'Trending' },
                  { key: 'recommended', label: 'Recommended' },
                ].map((flag) => (
                  <label key={flag.key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form[flag.key as keyof typeof form])}
                      onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-700"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
