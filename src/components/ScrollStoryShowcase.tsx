import { ArrowRight, Play, ShoppingBag } from 'lucide-react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import {
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
  getPrimaryImage,
  useStore,
} from '../context/StoreContext';
import type { Product } from '../types/store';
import { ToyVisual } from './ToyVisual';

const CHAPTER_ACCENTS = [
  'radial-gradient(circle at 75% 40%, rgba(214,176,69,0.22), transparent 55%)',
  'radial-gradient(circle at 25% 45%, rgba(234,88,12,0.16), transparent 55%)',
  'radial-gradient(circle at 75% 50%, rgba(156,122,34,0.20), transparent 55%)',
  'radial-gradient(circle at 30% 40%, rgba(11,10,8,0.10), transparent 55%)',
];

function DesktopStoryChapter({
  product,
  index,
  total,
  progress,
  onSelectProduct,
  onAddToCart,
  currency,
  primaryColor,
  buttonTextColor,
  accentOrange,
}: {
  product: Product;
  index: number;
  total: number;
  progress: MotionValue<number>;
  onSelectProduct: (slug: string) => void;
  onAddToCart: (p: Product) => void;
  currency: string;
  primaryColor: string;
  buttonTextColor: string;
  accentOrange: string;
}) {
  const seg = 1 / total;
  const start = index * seg;
  const enter = start + seg * 0.16;
  const holdEnd = start + seg * 0.82;
  const end = (index + 1) * seg;

  // First chapter starts visible, last chapter stays visible until end
  const inputRange =
    index === 0
      ? [0, holdEnd, end]
      : index === total - 1
        ? [start, enter, 1]
        : [start, enter, holdEnd, end];

  const isFromRight = index % 2 === 0;

  const opacityRange =
    index === 0
      ? [1, 1, 0]
      : index === total - 1
        ? [0, 1, 1]
        : [0, 1, 1, 0];

  const mediaXRange =
    index === 0
      ? [0, 0, -200]
      : index === total - 1
        ? [isFromRight ? 220 : -220, 0, 0]
        : [isFromRight ? 220 : -220, 0, 0, isFromRight ? -200 : 200];

  const copyXRange =
    index === 0
      ? [0, 0, 100]
      : index === total - 1
        ? [isFromRight ? -110 : 110, 0, 0]
        : [isFromRight ? -110 : 110, 0, 0, isFromRight ? 90 : -90];

  const mediaScaleRange =
    index === 0
      ? [1, 1, 0.9]
      : index === total - 1
        ? [0.88, 1, 1]
        : [0.88, 1, 1, 0.9];

  const rotateRange =
    index === 0
      ? [0, 0, -4]
      : index === total - 1
        ? [isFromRight ? 6 : -6, 0, 0]
        : [isFromRight ? 6 : -6, 0, 0, isFromRight ? -4 : 4];

  const opacity = useTransform(progress, inputRange, opacityRange);
  const mediaX = useTransform(progress, inputRange, mediaXRange);
  const copyX = useTransform(progress, inputRange, copyXRange);
  const mediaScale = useTransform(progress, inputRange, mediaScaleRange);
  const mediaRotate = useTransform(progress, inputRange, rotateRange);

  const [isInteractive, setIsInteractive] = useState(index === 0);
  useMotionValueEvent(opacity, 'change', (v) => {
    setIsInteractive(v > 0.45);
  });

  const videoUrl = product.videos?.[0]?.url;
  const mediaUrl = videoUrl || getPrimaryImage(product);
  const price = getEffectivePrice(product);
  const discount = getDiscountPercent(product);

  return (
    <motion.div
      style={{ opacity, pointerEvents: isInteractive ? 'auto' : 'none' }}
      className="absolute inset-0 flex items-center px-6 lg:px-10"
    >
      <div className="w-full grid grid-cols-12 gap-10 items-center">
        {/* Editorial Product Story Copy */}
        <motion.div
          style={{ x: copyX }}
          className={`col-span-5 space-y-5 ${isFromRight ? 'order-1' : 'order-2'}`}
        >
          <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-amber-700">
            <span className="tabular-nums">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            <span className="w-8 h-[2px] bg-amber-600/50" />
            <span>{videoUrl ? 'Studio Video Reel' : 'Signature Spotlight'}</span>
          </div>

          <h3 className="font-display text-3xl xl:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.1] text-balance">
            {product.name}
          </h3>

          <p className="text-sm xl:text-base text-slate-600 leading-relaxed line-clamp-3">
            {product.description}
          </p>

          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl xl:text-3xl font-extrabold text-slate-950 tabular-nums">
              {formatPKR(price, currency)}
            </span>
            {discount > 0 && (
              <>
                <span className="text-sm text-slate-400 line-through tabular-nums">
                  {formatPKR(product.regularPrice, currency)}
                </span>
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-lg text-white"
                  style={{ backgroundColor: accentOrange }}
                >
                  Save {discount}%
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 shadow-md transition-transform active:scale-95"
              style={{ backgroundColor: primaryColor, color: buttonTextColor }}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectProduct(product.slug)}
              className="px-5 py-3 rounded-xl text-sm font-bold bg-white/90 border border-slate-200 text-slate-900 hover:bg-white inline-flex items-center gap-1.5"
            >
              <span>Inspect Specs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* Choreographed Studio Product Visual / Video */}
        <motion.div
          style={{ x: mediaX, scale: mediaScale, rotate: mediaRotate }}
          className={`col-span-7 ${isFromRight ? 'order-2' : 'order-1'}`}
        >
          <div
            onClick={() => onSelectProduct(product.slug)}
            className="relative aspect-[16/10] w-full rounded-3xl overflow-hidden bg-white shadow-2xl border-2 border-white cursor-pointer group"
          >
            <ToyVisual
              src={mediaUrl}
              mediaType={videoUrl ? 'video' : 'image'}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {videoUrl && (
              <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 text-white text-xs font-semibold backdrop-blur-md">
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Playing Video</span>
              </span>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export function ScrollStoryShowcase({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  const { products, settings, activeTheme, navigate, addToCart, setCartOpen } = useStore();
  const trackRef = useRef<HTMLDivElement | null>(null);

  const storyItems = useMemo(() => {
    const withVideo = products.filter((p) => p.videos && p.videos.length > 0);
    const featured = products.filter((p) => p.featured && !withVideo.some((w) => w.id === p.id));
    const others = products.filter(
      (p) => !withVideo.some((w) => w.id === p.id) && !featured.some((f) => f.id === p.id),
    );
    return [...withVideo, ...featured, ...others].slice(0, 4);
  }, [products]);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 22,
    restDelta: 0.001,
  });

  const [activeChapter, setActiveChapter] = useState(0);
  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    if (storyItems.length === 0) return;
    const idx = Math.min(storyItems.length - 1, Math.floor(latest * storyItems.length));
    setActiveChapter(idx);
  });

  if (storyItems.length === 0) return null;

  const currency = settings.general.currencySymbol;

  const jumpToChapter = (idx: number) => {
    if (!trackRef.current) return;
    const top = trackRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = trackRef.current.offsetHeight - window.innerHeight;
    const targetScroll = top + (scrollable * (idx + 0.35)) / storyItems.length;
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  return (
    <section id="scroll-story-showcase" className="py-6 sm:py-10">
      {/* Desktop Sticky Scroll-Choreographed Cinema Stage (lg+) */}
      <div
        ref={trackRef}
        className="hidden lg:block relative"
        style={{ height: `${Math.max(2, storyItems.length) * 85}vh` }}
      >
        <div className="sticky top-16 h-[calc(100vh-4.25rem)] max-w-7xl mx-auto px-6 lg:px-8 flex flex-col justify-center">
          <div
            className="relative w-full h-[84%] rounded-[32px] liquid-glass-strong overflow-hidden shadow-2xl border border-white/80"
            style={{
              backgroundImage: CHAPTER_ACCENTS[activeChapter % CHAPTER_ACCENTS.length],
            }}
          >
            {/* Top Header Strip inside Cinema Stage */}
            <div className="relative z-20 px-8 pt-6 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {title || 'In Motion — Flagship Showcase'}
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  {subtitle || 'Keep scrolling to glide smoothly from toy to toy'}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {storyItems.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums transition-all ${
                      activeChapter === idx
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-white/75 text-slate-600 hover:bg-white'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrubbed Timeline Chapters */}
            <div className="relative w-full h-[calc(100%-90px)]">
              {storyItems.map((prod, idx) => (
                <DesktopStoryChapter
                  key={prod.id}
                  product={prod}
                  index={idx}
                  total={storyItems.length}
                  progress={smoothProgress}
                  onSelectProduct={(slug) => navigate('product', { productSlug: slug })}
                  onAddToCart={(p) => {
                    addToCart(p, 1);
                    setCartOpen(true);
                  }}
                  currency={currency}
                  primaryColor={activeTheme.primaryColor}
                  buttonTextColor={activeTheme.buttonTextColor}
                  accentOrange={activeTheme.accentOrange}
                />
              ))}
            </div>

            {/* Bottom Continuous Scrubbed Progress Bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-200/60">
              <motion.div
                className="h-full origin-left"
                style={{
                  scaleX: smoothProgress,
                  background: `linear-gradient(90deg, ${activeTheme.primaryColor}, ${activeTheme.accentOrange}, ${activeTheme.accentPurple})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Smooth Cinematic Cards (< lg) */}
      <div className="lg:hidden max-w-7xl mx-auto px-3 sm:px-6 space-y-5">
        <div className="px-1">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
            {title || 'In Motion — Flagship Showcase'}
          </div>
          <h2
            className="font-display text-xl sm:text-2xl font-bold mt-0.5"
            style={{ color: activeTheme.textColor }}
          >
            {subtitle || 'Explore flagship toys frame by frame'}
          </h2>
        </div>

        <div className="space-y-4">
          {storyItems.map((prod, idx) => {
            const videoUrl = prod.videos?.[0]?.url;
            const mediaUrl = videoUrl || getPrimaryImage(prod);
            const price = getEffectivePrice(prod);
            const discount = getDiscountPercent(prod);

            return (
              <motion.div
                key={prod.id}
                initial={{ opacity: 0, y: 24, scale: 0.985 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.16 }}
                transition={{ duration: 0.72, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="liquid-glass-strong overflow-hidden p-3 sm:p-4 space-y-3"
                style={{ borderRadius: `${activeTheme.borderRadius}px` }}
              >
                <div
                  onClick={() => navigate('product', { productSlug: prod.slug })}
                  className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-white cursor-pointer"
                >
                  <ToyVisual
                    src={mediaUrl}
                    mediaType={videoUrl ? 'video' : 'image'}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                  {discount > 0 && (
                    <span
                      className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl text-[11px] font-bold text-white shadow-sm"
                      style={{ backgroundColor: activeTheme.accentOrange }}
                    >
                      Save {discount}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-amber-800 tabular-nums">
                      0{idx + 1} · {videoUrl ? 'Video Reel' : 'Spotlight'}
                    </div>
                    <h3
                      onClick={() => navigate('product', { productSlug: prod.slug })}
                      className="font-display font-bold text-sm sm:text-base text-stone-950 truncate cursor-pointer"
                    >
                      {prod.name}
                    </h3>
                    <div className="text-sm font-extrabold text-stone-950 tabular-nums mt-0.5">
                      {formatPKR(price, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(prod, 1);
                      setCartOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                    style={{
                      backgroundColor: activeTheme.primaryColor,
                      color: activeTheme.buttonTextColor,
                    }}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
