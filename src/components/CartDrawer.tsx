import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { ToyVisual } from './ToyVisual';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    deliveryCharge,
    cartTotal,
    settings,
    activeTheme,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const threshold = settings.general.freeDeliveryThreshold;
  const remainingForFree = threshold > 0 ? Math.max(0, threshold - cartSubtotal) : 0;

  return (
    <div
      onClick={() => setCartOpen(false)}
      className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" style={{ color: activeTheme.primaryColor }} />
            <h2 className="font-display font-bold text-lg text-slate-900">Your Toy Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {threshold > 0 && cart.length > 0 && (
          <div className="px-6 py-2.5 bg-blue-50/70 border-b border-blue-100 text-xs text-blue-900">
            {remainingForFree === 0
              ? 'You unlocked Free Nationwide Delivery!'
              : `Add ${formatPKR(remainingForFree, settings.general.currencySymbol)} more for Free Delivery`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">Your cart is empty</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Explore electric cars, RC trucks, blocks, and plush toys to fill your basket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('catalog');
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ backgroundColor: activeTheme.primaryColor }}
              >
                Explore Toys
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.cartKey}
                className="flex gap-3.5 pb-4 border-b border-slate-100 last:border-0"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <ToyVisual src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-semibold text-sm text-slate-900 line-clamp-2">
                    {item.name}
                  </h4>
                  {(item.selectedColor || item.selectedSize) && (
                    <div className="text-xs text-slate-500 mt-0.5">
                      {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-slate-600 hover:text-slate-950"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-slate-600 hover:text-slate-950"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-bold tabular-nums text-slate-900">
                      {formatPKR(item.price * item.quantity, settings.general.currencySymbol)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.cartKey)}
                  aria-label="Remove item"
                  className="text-slate-400 hover:text-rose-600 self-start p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold">
                  {formatPKR(cartSubtotal, settings.general.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="tabular-nums font-semibold">
                  {deliveryCharge === 0
                    ? 'Free'
                    : formatPKR(deliveryCharge, settings.general.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatPKR(cartTotal, settings.general.currencySymbol)}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={clearCart}
                className="px-3.5 py-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('cart');
                }}
                className="flex-1 py-3 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
                style={{
                  backgroundColor: activeTheme.primaryColor,
                  color: activeTheme.buttonTextColor,
                }}
              >
                <span>Checkout via WhatsApp</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
