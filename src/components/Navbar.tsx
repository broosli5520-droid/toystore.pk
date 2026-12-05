import { ShoppingBag, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const { settings, activeTheme, view, navigate, cartCount, setCartOpen } = useStore();

  const isRoyal = activeTheme.headerStyle === 'royal-bar';
  const tickerText = settings.content.topAnnouncementText;

  return (
    <>
      {/* Slim Scrolling Offers Marquee Ticker */}
      {settings.content.topAnnouncementEnabled && tickerText && view !== 'admin' && (
        <div
          className="marquee-wrap overflow-hidden py-1.5 text-[11px] sm:text-xs font-semibold tracking-wide border-b border-amber-400/20"
          style={{
            background: `linear-gradient(90deg, ${activeTheme.primaryColor}, #1F1B12, ${activeTheme.primaryColor})`,
            color: '#F4E7BE',
          }}
        >
          <div className="animate-marquee flex items-center gap-12 whitespace-nowrap">
            <span className="inline-flex items-center gap-2 px-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{tickerText}</span>
            </span>
            <span className="inline-flex items-center gap-2 px-4" aria-hidden="true">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{tickerText}</span>
            </span>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Liquid Glass Header (No Admin link, no cluttered header search) */}
      <header
        className={`sticky top-0 z-40 transition-colors ${
          isRoyal
            ? 'text-white border-b border-white/20 shadow-sm'
            : 'liquid-glass-strong border-b border-white/70'
        }`}
        style={isRoyal ? { backgroundColor: activeTheme.primaryColor } : undefined}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Logo Badge + Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl"
          >
            {settings.general.storeLogoUrl ? (
              <img
                src={settings.general.storeLogoUrl}
                alt={settings.general.storeName}
                className="h-9 w-9 sm:h-10 sm:w-10 object-cover rounded-xl shadow-sm border border-white/80 bg-white"
                referrerPolicy="no-referrer"
              />
            ) : null}
            <span
              className="font-display text-lg sm:text-xl font-extrabold tracking-tight"
              style={{ color: isRoyal ? '#FFFFFF' : activeTheme.textColor }}
            >
              {settings.general.storeName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => navigate('home')}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isRoyal ? 'text-white/90 hover:text-white' : 'text-slate-700 hover:text-slate-950'
              } ${view === 'home' ? 'underline underline-offset-8 decoration-2' : ''}`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('catalog', { quickFilter: 'all' })}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isRoyal ? 'text-white/90 hover:text-white' : 'text-slate-700 hover:text-slate-950'
              } ${view === 'catalog' || view === 'category' ? 'underline underline-offset-8 decoration-2' : ''}`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => navigate('catalog', { quickFilter: 'discounts' })}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isRoyal ? 'text-white/90 hover:text-white' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              Deals
            </button>
            <button
              type="button"
              onClick={() => {
                if (view !== 'home') {
                  navigate('home');
                  window.setTimeout(
                    () => document.getElementById('how-to-order')?.scrollIntoView({ behavior: 'smooth' }),
                    160,
                  );
                } else {
                  document.getElementById('how-to-order')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isRoyal ? 'text-white/90 hover:text-white' : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              How to Order
            </button>
          </nav>

          {/* Zone 3: Primary Action (Cart) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: isRoyal ? activeTheme.secondaryColor : activeTheme.primaryColor,
                color: isRoyal ? '#0F172A' : activeTheme.buttonTextColor,
                borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px`,
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
