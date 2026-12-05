import { Check, Eye, Film, Heart, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import {
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
  getPrimaryImage,
  useStore,
} from '../context/StoreContext';
import type { Product } from '../types/store';
import { ToyVisual } from './ToyVisual';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  index?: number;
}

export function ProductCard({ product, onQuickView, index = 0 }: ProductCardProps) {
  const {
    categories,
    settings,
    activeTheme,
    addToCart,
    navigate,
    wishlistIds,
    toggleWishlist,
  } = useStore();

  const [justAdded, setJustAdded] = useState(false);

  const category = categories.find((c) => c.id === product.categoryId);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const primaryImage = getPrimaryImage(product);
  const hasVideo = Boolean(product.videos && product.videos.length > 0);
  const isOutOfStock = product.availability === 'out_of_stock' || product.stockQuantity <= 0;
  const isWishlisted = wishlistIds.includes(product.id);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const stockLabel = isOutOfStock
    ? 'Out of Stock'
    : product.stockQuantity <= 5
      ? `${product.stockQuantity} left`
      : 'In Stock';

  const colDelay = (index % 4) * 0.055;

  return (
    <motion.article
      initial={{ opacity: 0, y: 24, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, delay: colDelay, ease: [0.16, 1, 0.3, 1] }}
      className="group liquid-glass flex flex-col overflow-hidden transition-all duration-500 ease-expo-out hover:-translate-y-1.5 hover:shadow-2xl min-w-0"
      style={{
        borderRadius: `${activeTheme.borderRadius}px`,
      }}
    >
      {/* Image Area */}
      <div
        onClick={() => navigate('product', { productSlug: product.slug })}
        className="relative aspect-[4/3] w-full overflow-hidden bg-white/90 cursor-pointer"
      >
        <ToyVisual
          src={primaryImage}
          alt={product.name}
          accentColor={category?.accentColor || activeTheme.primaryColor}
          className="w-full h-full object-cover transition-transform duration-700 ease-expo-out group-hover:scale-[1.045]"
        />

        {(discountPct > 0 || product.saleBadge) && (
          <span
            className="absolute top-2.5 left-2.5 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wide rounded-xl shadow-sm"
            style={{
              backgroundColor: discountPct > 0 ? activeTheme.accentOrange : activeTheme.primaryColor,
              color: '#FFFFFF',
            }}
          >
            {discountPct > 0 ? `${discountPct}% OFF` : product.saleBadge}
          </span>
        )}

        {hasVideo && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/75 text-white text-[10px] font-semibold backdrop-blur-sm">
            <Film className="w-3 h-3" />
            <span>Video</span>
          </span>
        )}

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shadow-sm transition-colors ${
              isWishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-slate-700 hover:text-rose-500'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Quick view ${product.name}`}
              className="hidden sm:flex w-9 h-9 rounded-xl bg-white/90 text-slate-700 hover:text-slate-950 items-center justify-center shadow-sm transition-colors"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1 truncate">
            <span className="truncate">{category?.name || 'Toys'}</span>
            <span aria-hidden="true">·</span>
            <span className={isOutOfStock ? 'text-rose-600 font-semibold' : 'text-emerald-700 font-semibold'}>
              {stockLabel}
            </span>
          </div>

          <h3
            onClick={() => navigate('product', { productSlug: product.slug })}
            className="font-display font-semibold text-xs sm:text-sm leading-snug line-clamp-2 cursor-pointer hover:underline"
            style={{ color: activeTheme.textColor }}
          >
            {product.name}
          </h3>
        </div>

        <div className="pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-extrabold tabular-nums truncate" style={{ color: activeTheme.textColor }}>
              {formatPKR(effectivePrice, settings.general.currencySymbol)}
            </div>
            {discountPct > 0 && (
              <div className="text-[11px] text-slate-400 line-through tabular-nums">
                {formatPKR(product.regularPrice, settings.general.currencySymbol)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            style={{
              backgroundColor: justAdded ? '#16A34A' : activeTheme.primaryColor,
              color: activeTheme.buttonTextColor,
              borderRadius: `${Math.min(activeTheme.borderRadius, 12)}px`,
            }}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{isOutOfStock ? 'Sold Out' : 'Add'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
