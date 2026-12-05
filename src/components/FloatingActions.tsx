import {
  AlertCircle,
  ArrowUp,
  CheckCircle2,
  Grid,
  Home,
  Info,
  Layers,
  MessageCircle,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatPakistanWhatsAppNumber } from './CartCheckoutView';

export function FloatingActions() {
  const { settings, toasts, view, navigate, cartCount, setCartOpen, activeTheme } = useStore();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const waNumber = formatPakistanWhatsAppNumber(settings.contact.whatsappNumber);
  const supportUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum ${settings.general.storeName}, I need help choosing a toy.`,
  )}`;

  const jumpToCategories = () => {
    if (view !== 'home') {
      navigate('home');
      window.setTimeout(
        () => document.getElementById('categories-showcase')?.scrollIntoView({ behavior: 'smooth' }),
        180,
      );
    } else {
      document.getElementById('categories-showcase')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Toast Notifications */}
      <div className="fixed top-16 sm:top-20 right-3 sm:right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 liquid-glass-strong ${
              t.tone === 'error'
                ? 'border-rose-200 text-rose-800'
                : t.tone === 'info'
                  ? 'border-blue-200 text-blue-900'
                  : 'border-emerald-200 text-emerald-900'
            }`}
          >
            {t.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : t.tone === 'info' ? (
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      {/* Floating WhatsApp Support & Back-to-Top */}
      {view !== 'admin' && (
        <div className="fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-40 flex items-center gap-2">
          {showTop && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Back to top"
              className="w-10 h-10 rounded-full bg-slate-900 text-white shadow-lg flex items-center justify-center hover:bg-slate-800 transition-transform active:scale-95"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          )}
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="h-10 px-3.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-lg inline-flex items-center gap-1.5 text-xs font-bold transition-transform active:scale-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      )}

      {/* Slim Mobile Bottom Navigation Bar (52px compact shopper tabs — no Admin link) */}
      {view !== 'admin' && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-13 liquid-glass-strong border-t border-white/80 grid grid-cols-5 items-center px-1"
        >
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold transition-colors ${
              view === 'home' ? 'text-stone-950 font-bold' : 'text-stone-500'
            }`}
          >
            <Home className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('catalog', { quickFilter: 'all' })}
            className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold transition-colors ${
              view === 'catalog' ? 'text-stone-950 font-bold' : 'text-stone-500'
            }`}
          >
            <Grid className="w-4 h-4 mb-0.5" />
            <span>Shop</span>
          </button>

          <button
            type="button"
            onClick={jumpToCategories}
            className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold transition-colors ${
              view === 'category' ? 'text-stone-950 font-bold' : 'text-stone-500'
            }`}
          >
            <Layers className="w-4 h-4 mb-0.5" />
            <span>Categories</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('catalog', { quickFilter: 'discounts' })}
            className="flex flex-col items-center justify-center h-full text-[10px] font-semibold text-amber-700"
          >
            <Tag className="w-4 h-4 mb-0.5" />
            <span>Deals</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`relative flex flex-col items-center justify-center h-full text-[10px] font-semibold transition-colors ${
              view === 'cart' ? 'text-stone-950 font-bold' : 'text-stone-500'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-4 h-4 mb-0.5" />
              {cartCount > 0 && (
                <span
                  className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums"
                  style={{
                    backgroundColor: activeTheme.primaryColor,
                    color: activeTheme.buttonTextColor,
                  }}
                >
                  {cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
        </nav>
      )}
    </>
  );
}

export function NotFoundView() {
  const { navigate, activeTheme } = useStore();
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="font-display text-6xl font-extrabold text-slate-200">404</div>
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
        Oops! That Toy Shelf Is Empty
      </h1>
      <p className="text-sm sm:text-base text-slate-600">
        The page you’re looking for may have moved or been renamed. Explore our latest toy arrivals instead.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="px-6 py-3 rounded-xl text-sm font-semibold"
          style={{ backgroundColor: activeTheme.primaryColor, color: activeTheme.buttonTextColor }}
        >
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="px-6 py-3 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700 bg-white"
        >
          Browse Catalog
        </button>
      </div>
    </div>
  );
}
