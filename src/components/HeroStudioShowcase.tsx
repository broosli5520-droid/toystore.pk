import { ArrowDown, ArrowRight, Play, ShoppingBag } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
  getPrimaryImage,
  useStore,
} from '../context/StoreContext';
import { ToyVisual } from './ToyVisual';

export function HeroStudioShowcase() {
  const { products, settings, activeTheme, navigate, addToCart, setCartOpen } = useStore();
  const heroRef = useRef<HTMLElement | null>(null);

  const spotlightProducts = products.filter((p) => p.featured).slice(0, 5);
  const items = spotlightProducts.length > 0 ? spotlightProducts : products.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [items.length]);

  const activeProduct = items[activeIdx] || items[0];

  // Scroll-driven depth parallax for the hero backdrop and headline
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  // Interactive 3D perspective tilt on spotlight stage
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [4, -4]), {
    stiffness: 180,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 180,
    damping: 24,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5);
    mouseY.set((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const scrollToStory = () => {
    const el =
      document.getElementById('scroll-story-showcase') ||
      document.getElementById('search-discovery-dock');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const heroMediaSrc = settings.content.heroVideoUrl || settings.content.heroImageUrl;
  const isHeroVideo = Boolean(settings.content.heroVideoUrl);

  const price = activeProduct ? getEffectivePrice(activeProduct) : 0;
  const discount = activeProduct ? getDiscountPercent(activeProduct) : 0;
  const currency = settings.general.currencySymbol;

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden min-h-[78vh] lg:min-h-[88vh] flex items-center py-8 sm:py-12"
    >
      {/* Full-bleed Studio Photography / Video Backdrop with Scroll Parallax */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="absolute inset-0 z-0 pointer-events-none"
      >
        <ToyVisual
          src={heroMediaSrc}
          alt={settings.content.heroHeadline}
          mediaType={isHeroVideo ? 'video' : 'image'}
          className="w-full h-full object-cover"
        />
        {/* Measured Liquid Glass Scrim for razor-sharp text contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(11,10,8,0.88) 0%, rgba(11,10,8,0.62) 48%, rgba(11,10,8,0.28) 100%)',
          }}
        />
      </motion.div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Bold Editorial Copy */}
          <motion.div
            style={{ y: copyY, opacity: copyOpacity }}
            initial={{ opacity: 0, x: -32 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-5 text-white min-w-0"
          >
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/12 backdrop-blur-md border border-white/25">
              {settings.general.storeLogoUrl && (
                <img
                  src={settings.general.storeLogoUrl}
                  alt={settings.general.storeName}
                  className="w-9 h-9 rounded-xl object-cover border border-white/80 bg-white shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-wider uppercase text-amber-300">
                  {settings.content.heroEyebrow}
                </div>
                <div className="text-xs font-semibold text-white/90">
                  {settings.general.storeName}
                </div>
              </div>
            </div>

            <h1
              className="font-display font-extrabold tracking-tight text-balance leading-[1.03] text-white drop-shadow-sm"
              style={{ fontSize: 'clamp(2.25rem, 5vw, 4.2rem)' }}
            >
              {settings.content.heroHeadline}
            </h1>

            <p className="text-sm sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {settings.content.heroSubheadline}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('catalog', { quickFilter: 'all' })}
                className="px-6 py-3.5 text-sm font-bold shadow-xl transition-transform active:scale-95 whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                style={{
                  backgroundColor: activeTheme.secondaryColor,
                  color: '#0F172A',
                  borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px`,
                }}
              >
                <span>{settings.content.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={scrollToStory}
                className="px-5 py-3.5 text-sm font-bold bg-white/15 backdrop-blur-md border border-white/30 text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                style={{
                  borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px`,
                }}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Scroll Showcase</span>
              </button>
            </div>

            {/* Interactive Spotlight Selector */}
            {items.length > 0 && (
              <div className="pt-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-white/70 mb-2">
                  Signature Collection Preview
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        idx === activeIdx
                          ? 'bg-white text-slate-950 shadow-md'
                          : 'bg-white/12 text-white/90 hover:bg-white/22 border border-white/20'
                      }`}
                    >
                      {item.name.split(' ').slice(0, 2).join(' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Right: Frosted Liquid Glass 3D Tilt Spotlight Toy Card */}
          {activeProduct && (
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 min-w-0"
              style={{ perspective: 1100 }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <motion.div
                style={{ rotateX, rotateY }}
                className="relative rounded-3xl overflow-hidden bg-white/18 backdrop-blur-2xl border border-white/35 p-3 shadow-2xl"
              >
                <div
                  onClick={() => navigate('product', { productSlug: activeProduct.slug })}
                  className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-white cursor-pointer"
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProduct.id}
                      initial={{ opacity: 0, x: 24, scale: 1.03 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -24, scale: 0.98 }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full h-full"
                    >
                      <ToyVisual
                        src={
                          activeProduct.videos?.[0]?.url || getPrimaryImage(activeProduct)
                        }
                        mediaType={activeProduct.videos?.[0]?.url ? 'video' : 'image'}
                        alt={activeProduct.name}
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {discount > 0 && (
                    <span
                      className="absolute top-3 left-3 px-3 py-1 rounded-xl text-xs font-extrabold text-white shadow-md"
                      style={{ backgroundColor: activeTheme.accentOrange }}
                    >
                      Save {discount}%
                    </span>
                  )}
                </div>

                {/* Floating Glass Product Dock */}
                <div className="mt-3 p-3.5 rounded-2xl bg-white/95 border border-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate('product', { productSlug: activeProduct.slug })}
                      className="font-display font-bold text-sm sm:text-base text-slate-900 hover:underline truncate block max-w-full text-left"
                    >
                      {activeProduct.name}
                    </button>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="font-display font-extrabold text-base sm:text-lg text-stone-950 tabular-nums">
                        {formatPKR(price, currency)}
                      </span>
                      {discount > 0 && (
                        <span className="text-xs text-slate-400 line-through tabular-nums">
                          {formatPKR(activeProduct.regularPrice, currency)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(activeProduct, 1);
                      setCartOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 transition-transform active:scale-95"
                    style={{
                      backgroundColor: activeTheme.primaryColor,
                      color: activeTheme.buttonTextColor,
                    }}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Cart</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Scroll Down Prompt */}
      <button
        type="button"
        onClick={scrollToStory}
        aria-label="Scroll to interactive showcase"
        className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold absolute bottom-5 left-1/2 -translate-x-1/2 hover:bg-white/25 transition-colors z-10"
      >
        <span>Scroll to experience toys in motion</span>
        <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
      </button>
    </section>
  );
}
