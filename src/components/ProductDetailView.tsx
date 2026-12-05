import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
  useStore,
} from '../context/StoreContext';
import type { Product } from '../types/store';
import { ProductCard } from './ProductCard';
import { ToyVisual } from './ToyVisual';

export function ProductDetailView({ onQuickView }: { onQuickView: (p: Product) => void }) {
  const {
    products,
    categories,
    settings,
    activeTheme,
    selectedProductSlug,
    navigate,
    addToCart,
    setCartOpen,
    wishlistIds,
    toggleWishlist,
    recentlyViewedIds,
    recordProductView,
    showToast,
  } = useStore();

  const product = products.find((p) => p.slug === selectedProductSlug) || products[0];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  useEffect(() => {
    if (!product) return;
    setActiveImageIdx(0);
    setQuantity(1);
    setSelectedColor(product.variations.colors[0] || '');
    setSelectedSize(product.variations.sizes[0] || '');
    recordProductView(product.id);
    document.title = `${product.name} — ${settings.general.storeName}`;
  }, [product, recordProductView, settings.general.storeName]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold">Toy not found</h2>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="mt-4 px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const sortedImages = [...product.images]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt || product.name,
      mediaType: img.mediaType || ('image' as const),
    }));
  const sortedVideos = [...(product.videos || [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((v) => ({
      id: v.id,
      url: v.url,
      alt: v.title || `${product.name} Video`,
      mediaType: 'video' as const,
    }));
  const mediaItems = [...sortedImages, ...sortedVideos];
  const activeMedia = mediaItems[activeImageIdx] || mediaItems[0];
  const activeImage = activeMedia?.url || '';
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isOutOfStock = product.availability === 'out_of_stock' || product.stockQuantity <= 0;
  const isWishlisted = wishlistIds.includes(product.id);

  const recentProducts = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const handleShareWhatsApp = () => {
    const shareText = `Check out ${product.name} (${formatPKR(effectivePrice, settings.general.currencySymbol)}) at ${settings.general.storeName}: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Product link copied!', 'info');
    } catch {
      showToast('Copy failed — please copy from address bar.', 'info');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 mb-6">
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-950"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </button>
        <span>/</span>
        {category && (
          <>
            <button
              type="button"
              onClick={() => navigate('category', { categorySlug: category.slug })}
              className="hover:text-slate-900"
            >
              {category.name}
            </button>
            <span>/</span>
          </>
        )}
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </div>

      {/* Main Split Product Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Unlimited Multi-Image Gallery */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <div
            onClick={() => setZoomOpen(true)}
            className="relative aspect-[4/3] w-full overflow-hidden liquid-glass cursor-zoom-in group"
            style={{ borderRadius: `${activeTheme.borderRadius}px` }}
          >
            <ToyVisual
              src={activeImage}
              alt={activeMedia?.alt || product.name}
              mediaType={activeMedia?.mediaType}
              controls={activeMedia?.mediaType === 'video'}
              accentColor={category?.accentColor || activeTheme.primaryColor}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <button
              type="button"
              aria-label="Zoom media"
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 text-slate-800 text-xs font-semibold shadow-sm border border-slate-200"
            >
              <ZoomIn className="w-4 h-4" />
              <span>Zoom ({activeImageIdx + 1}/{Math.max(1, mediaItems.length)})</span>
            </button>
          </div>

          {mediaItems.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {mediaItems.map((media, idx) => (
                <button
                  key={media.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative aspect-square overflow-hidden border-2 transition-all bg-white ${
                    activeImageIdx === idx
                      ? 'border-blue-600 ring-2 ring-blue-600/20'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                  style={{ borderRadius: `${Math.min(activeTheme.borderRadius, 12)}px` }}
                >
                  <ToyVisual
                    src={media.url}
                    alt={media.alt || product.name}
                    mediaType={media.mediaType}
                    className="w-full h-full object-cover"
                  />
                  {media.mediaType === 'video' && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-[9px] font-bold text-white">
                      VIDEO
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div
          className="lg:col-span-5 p-5 sm:p-8 liquid-glass-strong space-y-6 lg:sticky lg:top-24 min-w-0"
          style={{ borderRadius: `${activeTheme.borderRadius}px` }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
              <span>{category?.name || 'Toys'}</span>
              <span>·</span>
              <span>SKU: {product.sku}</span>
              <span>·</span>
              <span className={isOutOfStock ? 'text-rose-600 font-semibold' : 'text-emerald-700 font-semibold'}>
                {isOutOfStock ? 'Out of Stock' : `${product.stockQuantity} in stock`}
              </span>
            </div>

            <h1
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance"
              style={{ color: activeTheme.textColor }}
            >
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold tabular-nums" style={{ color: activeTheme.textColor }}>
                {formatPKR(effectivePrice, settings.general.currencySymbol)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-slate-400 line-through tabular-nums">
                    {formatPKR(product.regularPrice, settings.general.currencySymbol)}
                  </span>
                  <span className="text-sm font-bold text-orange-600">Save {discountPct}%</span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{product.description}</p>

          {/* Variations */}
          {product.variations.colors.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Color: <span className="text-slate-900">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variations.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      selectedColor === c
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                    style={{ borderRadius: `${Math.min(activeTheme.borderRadius, 10)}px` }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.variations.sizes.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Variant / Size: <span className="text-slate-900">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variations.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSize(s)}
                    className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                      selectedSize === s
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                    style={{ borderRadius: `${Math.min(activeTheme.borderRadius, 10)}px` }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="inline-flex items-center justify-between border border-slate-300 rounded-xl px-2 h-12 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2 text-slate-600 hover:text-slate-950"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-bold text-sm tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity || 99, q + 1))}
                aria-label="Increase quantity"
                className="p-2 text-slate-600 hover:text-slate-950"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => {
                addToCart(product, quantity, selectedColor, selectedSize);
                setCartOpen(true);
              }}
              className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-6 text-sm font-semibold shadow-sm transition-transform active:scale-95 disabled:opacity-45"
              style={{
                backgroundColor: activeTheme.primaryColor,
                color: activeTheme.buttonTextColor,
                borderRadius: `${Math.min(activeTheme.borderRadius, 12)}px`,
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`h-12 w-12 shrink-0 rounded-xl border flex items-center justify-center transition-colors ${
                isWishlisted
                  ? 'border-rose-300 bg-rose-50 text-rose-600'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Highlights */}
          {product.highlights.length > 0 && (
            <ul className="space-y-2 pt-3 border-t border-slate-100">
              {product.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Delivery + Share */}
          <div className="pt-4 border-t border-slate-100 space-y-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Free delivery over {formatPKR(settings.general.freeDeliveryThreshold, settings.general.currencySymbol)} · Otherwise {formatPKR(settings.general.deliveryCharge, settings.general.currencySymbol)} nationwide
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Pre-dispatch QC verified · Cash on Delivery across Pakistan</span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share on WhatsApp</span>
              </button>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="text-xs font-semibold text-slate-600 hover:text-slate-950 hover:underline"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      {product.specifications.length > 0 && (
        <div
          className="mt-10 sm:mt-12 p-5 sm:p-8 liquid-glass"
          style={{ borderRadius: `${activeTheme.borderRadius}px` }}
        >
          <h2 className="font-display text-xl font-bold mb-4" style={{ color: activeTheme.textColor }}>
            Technical Specifications
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y divide-slate-200/70">
            {product.specifications.map((spec, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                <span className="text-slate-500">{spec.label}</span>
                <span className="font-semibold text-slate-900 text-right">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <div className="mt-12 sm:mt-14">
          <h2 className="font-display text-2xl font-bold mb-6" style={{ color: activeTheme.textColor }}>
            Recently Viewed Toys
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {recentProducts.map((p, idx) => (
              <ProductCard key={p.id} product={p} onQuickView={onQuickView} index={idx} />
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Zoom Lightbox */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl w-full max-h-[85vh] overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <ToyVisual
              src={activeImage}
              alt={product.name}
              mediaType={activeMedia?.mediaType}
              controls={activeMedia?.mediaType === 'video'}
              className="w-full h-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
