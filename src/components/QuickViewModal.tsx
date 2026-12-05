import { ShoppingBag, X } from 'lucide-react';
import { formatPKR, getDiscountPercent, getEffectivePrice, getPrimaryImage, useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { ToyVisual } from './ToyVisual';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { categories, settings, activeTheme, addToCart, navigate, setCartOpen } = useStore();
  if (!product) return null;

  const category = categories.find((c) => c.id === product.categoryId);
  const price = getEffectivePrice(product);
  const discount = getDiscountPercent(product);
  const isOut = product.availability === 'out_of_stock' || product.stockQuantity <= 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white max-w-3xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 relative"
        style={{ borderRadius: `${Math.max(activeTheme.borderRadius, 18)}px` }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-xl bg-white/95 text-slate-700 hover:text-slate-950 flex items-center justify-center shadow"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] md:aspect-auto md:h-full bg-slate-100">
          <ToyVisual
            src={getPrimaryImage(product)}
            alt={product.name}
            accentColor={category?.accentColor || activeTheme.primaryColor}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="text-xs text-slate-500">
              {category?.name || 'Toys'} · {isOut ? 'Out of Stock' : `${product.stockQuantity} available`}
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900">{product.name}</h3>

            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold tabular-nums text-slate-900">
                {formatPKR(price, settings.general.currencySymbol)}
              </span>
              {discount > 0 && (
                <span className="text-sm text-slate-400 line-through tabular-nums">
                  {formatPKR(product.regularPrice, settings.general.currencySymbol)}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 line-clamp-4 leading-relaxed">{product.description}</p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              disabled={isOut}
              onClick={() => {
                addToCart(product, 1);
                onClose();
                setCartOpen(true);
              }}
              className="w-full py-3 px-4 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-95 disabled:opacity-45"
              style={{
                backgroundColor: activeTheme.primaryColor,
                color: activeTheme.buttonTextColor,
                borderRadius: `${Math.min(activeTheme.borderRadius, 12)}px`,
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isOut ? 'Sold Out' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('product', { productSlug: product.slug });
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl"
            >
              View Full Product Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
