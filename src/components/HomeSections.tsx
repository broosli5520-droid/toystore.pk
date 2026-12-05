import {
  ArrowRight,
  Award,
  ChevronDown,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatPKR, getEffectivePrice, getPrimaryImage, useStore } from '../context/StoreContext';
import type { HomepageSectionConfig, Product } from '../types/store';
import { HeroStudioShowcase } from './HeroStudioShowcase';
import { ProductCard } from './ProductCard';
import { ScrollStoryShowcase } from './ScrollStoryShowcase';
import { ToyVisual } from './ToyVisual';

function SearchAndCategoryDock() {
  const {
    products,
    categories,
    settings,
    activeTheme,
    searchQuery,
    setSearchQuery,
    navigate,
  } = useStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const matchingSuggestions =
    searchQuery.trim().length >= 1
      ? products
          .filter((p) => {
            const q = searchQuery.toLowerCase();
            return (
              p.name.toLowerCase().includes(q) ||
              p.tags.some((t) => t.toLowerCase().includes(q)) ||
              p.sku.toLowerCase().includes(q)
            );
          })
          .slice(0, 5)
      : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    navigate('catalog', { search: searchQuery });
  };

  return (
      <motion.section
      id="search-discovery-dock"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      className="py-6 sm:py-8"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8">
        <div
          ref={wrapRef}
          className="liquid-glass-strong p-4 sm:p-6 shadow-lg relative"
          style={{ borderRadius: `${Math.max(activeTheme.borderRadius, 22)}px` }}
        >
          <form onSubmit={handleSubmit} className="relative flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Search electric ride-on cars, 4x4 RC trucks, STEM kits, plush bears..."
                className="w-full pl-11 pr-9 py-3 rounded-2xl bg-white/95 border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-transform active:scale-95"
              style={{
                backgroundColor: activeTheme.primaryColor,
                color: activeTheme.buttonTextColor,
              }}
            >
              Search Toys
            </button>
          </form>

          {dropdownOpen && matchingSuggestions.length > 0 && (
            <div className="mt-2 rounded-2xl bg-white border border-stone-200 p-2 shadow-2xl divide-y divide-stone-100">
              {matchingSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('product', { productSlug: item.slug });
                  }}
                  className="w-full p-2.5 flex items-center gap-3 hover:bg-amber-50/70 rounded-xl text-left transition-colors"
                >
                  <div className="w-12 h-9 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                    <ToyVisual
                      src={getPrimaryImage(item)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-xs font-bold text-amber-800 tabular-nums">
                      {formatPKR(getEffectivePrice(item), settings.general.currencySymbol)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Quick Category Shortcuts */}
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => navigate('catalog', { quickFilter: 'all' })}
              className="px-3 py-1.5 rounded-xl bg-stone-950 text-amber-300 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              All Toys
            </button>
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate('category', { categorySlug: cat.slug })}
                className="px-3 py-1.5 rounded-xl bg-white/85 hover:bg-white border border-stone-200/80 text-xs font-semibold text-stone-700 whitespace-nowrap shrink-0 transition-colors"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

function CountdownTimer({ targetIso }: { targetIso: string }) {
  const [left, setLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
      setLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return (
    <div className="flex items-center gap-2 sm:gap-3 tabular-nums">
      {[
        { label: 'Days', val: left.days },
        { label: 'Hrs', val: left.hours },
        { label: 'Min', val: left.mins },
        { label: 'Sec', val: left.secs },
      ].map((unit) => (
        <div
          key={unit.label}
          className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-white/15 border border-white/25 text-center min-w-[46px] sm:min-w-[54px]"
        >
          <div className="text-base sm:text-lg font-bold text-white leading-none">
            {String(unit.val).padStart(2, '0')}
          </div>
          <div className="text-[10px] sm:text-[11px] text-white/80 mt-1">{unit.label}</div>
        </div>
      ))}
    </div>
  );
}

interface HomeSectionsProps {
  onQuickView: (product: Product) => void;
}

export function HomeSections({ onQuickView }: HomeSectionsProps) {
  const { products, categories, settings, activeTheme, navigate, showToast } = useStore();
  const [openFaqId, setOpenFaqId] = useState<string | null>(settings.content.faqs[0]?.id ?? null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const orderedSections = [...settings.sections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      if (res.ok) {
        setNewsletterEmail('');
        showToast('Subscribed to toystore.pk Family Club!', 'success');
      } else {
        const data = (await res.json()) as { error?: string };
        showToast(data.error || 'Subscription failed.', 'error');
      }
    } catch {
      showToast('Could not connect to server.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const renderProductSection = (
    sec: HomepageSectionConfig,
    items: Product[],
    quickFilter: 'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts',
  ) => {
    if (items.length === 0) return null;
    return (
      <section key={sec.id} className="py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-end justify-between gap-3 mb-5 sm:mb-7"
          >
            <div className="min-w-0">
              <h2
                className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight"
                style={{ color: activeTheme.textColor }}
              >
                {sec.title}
              </h2>
              {sec.subtitle && (
                <p className="mt-1 text-xs sm:text-sm" style={{ color: activeTheme.mutedTextColor }}>
                  {sec.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('catalog', { quickFilter })}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 hover:underline"
              style={{ color: activeTheme.primaryColor }}
            >
              <span>See all</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {items.slice(0, 8).map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={onQuickView}
                index={idx}
              />
            ))}
          </div>
        </div>
      </section>
    );
  };

  const renderWhyIcon = (name: string) => {
    switch (name) {
      case 'Truck':
        return <Truck className="w-5 h-5" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5" />;
      case 'Award':
        return <Award className="w-5 h-5" />;
      default:
        return <MessageCircle className="w-5 h-5" />;
    }
  };

  let searchDockRendered = false;

  return (
    <div>
      {orderedSections.map((sec) => {
        if (sec.type === 'hero') {
          const showSearchAfterHero = !searchDockRendered;
          searchDockRendered = true;
          return (
            <div key={sec.id}>
              <HeroStudioShowcase />
              {showSearchAfterHero && <SearchAndCategoryDock />}
            </div>
          );
        }

        if (sec.type === 'scroll_story') {
          return <ScrollStoryShowcase key={sec.id} title={sec.title} subtitle={sec.subtitle} />;
        }

        if (sec.type === 'categories') {
          return (
            <section id="categories-showcase" key={sec.id} className="py-8 sm:py-12">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center justify-between gap-3 mb-5"
                >
                  <div className="min-w-0">
                    <h2
                      className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight"
                      style={{ color: activeTheme.textColor }}
                    >
                      {sec.title}
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm text-stone-500 mt-1">{sec.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('catalog', { quickFilter: 'all' })}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 hover:underline"
                    style={{ color: activeTheme.primaryColor }}
                  >
                    <span>All Categories</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
                  {categories.map((cat, idx) => {
                    const count = products.filter((p) => p.categoryId === cat.id).length;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        initial={{ opacity: 0, y: 22, scale: 0.985 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.14 }}
                        transition={{ duration: 0.7, delay: (idx % 5) * 0.045, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => navigate('category', { categorySlug: cat.slug })}
                        className="group text-left overflow-hidden liquid-glass transition-all duration-500 ease-expo-out hover:-translate-y-1.5 hover:shadow-xl min-w-0"
                        style={{ borderRadius: `${Math.min(activeTheme.borderRadius, 18)}px` }}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-white/90">
                          <ToyVisual
                            src={cat.image}
                            alt={cat.name}
                            accentColor={cat.accentColor || activeTheme.primaryColor}
                            className="w-full h-full object-cover transition-transform duration-700 ease-expo-out group-hover:scale-[1.045]"
                          />
                        </div>
                        <div className="p-3 sm:p-3.5">
                          <div
                            className="font-display font-bold text-xs sm:text-sm truncate"
                            style={{ color: activeTheme.textColor }}
                          >
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                            {count} {count === 1 ? 'toy' : 'toys'}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === 'featured') {
          return renderProductSection(
            sec,
            products.filter((p) => p.featured),
            'featured',
          );
        }

        if (sec.type === 'best_sellers') {
          return renderProductSection(
            sec,
            products.filter((p) => p.bestSeller),
            'best_sellers',
          );
        }

        if (sec.type === 'new_arrivals') {
          return renderProductSection(
            sec,
            products.filter((p) => p.newArrival),
            'new_arrivals',
          );
        }

        if (sec.type === 'special_discounts') {
          return renderProductSection(
            sec,
            products.filter((p) => p.discountedPrice !== null && p.discountedPrice < p.regularPrice),
            'discounts',
          );
        }

        if (sec.type === 'trending') {
          return renderProductSection(
            sec,
            products.filter((p) => p.trending),
            'all',
          );
        }

        if (sec.type === 'recommended') {
          return renderProductSection(
            sec,
            products.filter((p) => p.recommended),
            'all',
          );
        }

        if (sec.type === 'promo_banner') {
          const promoMedia =
            settings.content.promoVideoUrl || sec.imageUrl || settings.content.heroImageUrl;
          return (
            <section key={sec.id} className="py-8 sm:py-12">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 26, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
                  className="liquid-glass-dark overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xl"
                  style={{
                    borderRadius: `${Math.max(activeTheme.borderRadius, 22)}px`,
                  }}
                >
                  <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-4 text-white">
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                      <Sparkles className="w-4 h-4" />
                      <span>{settings.content.promoBannerBadge}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-balance">
                      {settings.content.promoBannerTitle}
                    </h2>
                    <p className="text-white/85 text-xs sm:text-base max-w-xl">
                      {settings.content.promoBannerSubtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <CountdownTimer targetIso={settings.content.promoCountdownEnd} />
                      <button
                        type="button"
                        onClick={() => navigate('catalog', { quickFilter: 'discounts' })}
                        className="px-5 sm:px-6 py-3 text-xs sm:text-sm font-bold transition-transform active:scale-95 whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: activeTheme.secondaryColor,
                          color: '#0F172A',
                          borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px`,
                        }}
                      >
                        {settings.content.promoBannerCta}
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-5 min-h-[240px] bg-white/10">
                    <ToyVisual
                      src={promoMedia}
                      mediaType={settings.content.promoVideoUrl ? 'video' : undefined}
                      alt={settings.content.promoBannerTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </motion.div>
              </div>
            </section>
          );
        }

        if (sec.type === 'why_choose_us') {
          return (
            <section id="how-to-order" key={sec.id} className="py-8 sm:py-14">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-10">
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.16 }}
                  transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                  className="liquid-glass-strong p-6 sm:p-8"
                  style={{ borderRadius: `${Math.max(activeTheme.borderRadius, 22)}px` }}
                >
                  <div className="max-w-2xl mb-6">
                    <h2
                      className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight"
                      style={{ color: activeTheme.textColor }}
                    >
                      How to Order on {settings.general.storeName}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-stone-600">
                      Simple 3-step ordering with zero account signup and Cash on Delivery across Pakistan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                    {[
                      {
                        step: '01',
                        title: 'Pick Toys & Add to Cart',
                        desc: 'Explore any category or showcase, pick color or size, and tap Add to Cart.',
                        icon: ShoppingBag,
                        color: activeTheme.primaryColor,
                      },
                      {
                        step: '02',
                        title: 'Enter Delivery Details',
                        desc: 'Open your Cart and fill in your Name, Mobile, City, and Home Address.',
                        icon: MapPin,
                        color: activeTheme.accentOrange,
                      },
                      {
                        step: '03',
                        title: 'Send on WhatsApp & Pay COD',
                        desc: 'Tap Place Order on WhatsApp, press Send, and pay Cash on Delivery at your door.',
                        icon: MessageCircle,
                        color: '#16A34A',
                      },
                    ].map((s, idx) => {
                      const StepIcon = s.icon;
                      return (
                        <motion.div
                          key={s.step}
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.16 }}
                          transition={{ duration: 0.68, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                          className="p-5 rounded-2xl bg-white border border-stone-200/70 flex items-start gap-4 transition-shadow duration-300 hover:shadow-md"
                        >
                          <div
                            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-sm"
                            style={{ backgroundColor: s.color }}
                          >
                            <StepIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-[11px] font-bold text-slate-400">STEP {s.step}</div>
                            <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 mt-0.5">
                              {s.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                              {s.desc}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Trust Highlights */}
                <div>
                  <div className="max-w-2xl mb-6">
                    <h2
                      className="font-display text-xl sm:text-2xl font-bold tracking-tight"
                      style={{ color: activeTheme.textColor }}
                    >
                      {settings.content.aboutTitle || sec.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm" style={{ color: activeTheme.mutedTextColor }}>
                      {settings.content.aboutDescription || sec.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {settings.content.whyChooseItems.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.16 }}
                        transition={{ duration: 0.68, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        className="p-5 liquid-glass transition-shadow duration-300 hover:shadow-lg"
                        style={{ borderRadius: `${activeTheme.borderRadius}px` }}
                      >
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center mb-3.5"
                          style={{
                            backgroundColor: `${activeTheme.primaryColor}16`,
                            color: activeTheme.primaryColor,
                          }}
                        >
                          {renderWhyIcon(item.iconName)}
                        </div>
                        <h3 className="font-display font-bold text-sm sm:text-base mb-1" style={{ color: activeTheme.textColor }}>
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: activeTheme.mutedTextColor }}>
                          {item.description}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === 'reviews') {
          return (
            <section key={sec.id} className="py-8 sm:py-12">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="mb-6">
                  <h2
                    className="font-display text-xl sm:text-2xl font-bold tracking-tight"
                    style={{ color: activeTheme.textColor }}
                  >
                    {sec.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm" style={{ color: activeTheme.mutedTextColor }}>
                    {sec.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                  {settings.content.reviews.map((rev, idx) => (
                    <motion.div
                      key={rev.id}
                      initial={{ opacity: 0, y: 22 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.16 }}
                      transition={{ duration: 0.7, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
                      className="p-5 sm:p-6 liquid-glass flex flex-col justify-between gap-4"
                      style={{ borderRadius: `${activeTheme.borderRadius}px` }}
                    >
                      <div>
                        <div className="flex items-center gap-1 text-amber-400 mb-3">
                          {Array.from({ length: rev.rating }).map((_, starIdx) => (
                            <Star key={starIdx} className="w-4 h-4 fill-current" />
                          ))}
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed text-slate-700">“{rev.comment}”</p>
                      </div>
                      <div className="pt-3 border-t border-slate-200/60 text-xs text-slate-500">
                        <span className="font-bold text-slate-900">{rev.customerName}</span>
                        <span className="mx-1.5">·</span>
                        <span>{rev.city}</span>
                        <div className="mt-0.5 truncate text-slate-400">{rev.productPurchased}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === 'faq') {
          return (
            <section id="faq-section" key={sec.id} className="py-8 sm:py-12">
              <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="mb-6 text-center">
                  <h2
                    className="font-display text-xl sm:text-2xl font-bold tracking-tight"
                    style={{ color: activeTheme.textColor }}
                  >
                    {sec.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm" style={{ color: activeTheme.mutedTextColor }}>
                    {sec.subtitle}
                  </p>
                </div>

                <div
                  className="divide-y divide-slate-200/70 liquid-glass overflow-hidden"
                  style={{ borderRadius: `${activeTheme.borderRadius}px` }}
                >
                  {settings.content.faqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div key={faq.id}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/60 transition-colors"
                        >
                          <span className="font-display font-semibold text-sm sm:text-base text-slate-900">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 sm:px-6 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        if (sec.type === 'newsletter') {
          return (
            <section key={sec.id} className="py-8 sm:py-12">
              <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                  className="liquid-glass-strong p-6 sm:p-10 text-center"
                  style={{ borderRadius: `${Math.max(activeTheme.borderRadius, 22)}px` }}
                >
                  <h2
                    className="font-display text-xl sm:text-2xl font-bold tracking-tight"
                    style={{ color: activeTheme.textColor }}
                  >
                    {settings.content.newsletterTitle || sec.title}
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm" style={{ color: activeTheme.mutedTextColor }}>
                    {settings.content.newsletterSubtitle || sec.subtitle}
                  </p>
                  <form
                    onSubmit={handleNewsletter}
                    className="mt-5 flex flex-col sm:flex-row gap-2.5 max-w-lg mx-auto"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="flex-1 px-4 py-3 bg-white/95 border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      style={{ borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px` }}
                    />
                    <button
                      type="submit"
                      disabled={subscribing}
                      className="px-6 py-3 text-sm font-bold whitespace-nowrap shrink-0 transition-transform active:scale-95 disabled:opacity-60"
                      style={{
                        backgroundColor: activeTheme.primaryColor,
                        color: activeTheme.buttonTextColor,
                        borderRadius: `${Math.min(activeTheme.borderRadius, 14)}px`,
                      }}
                    >
                      {subscribing ? 'Joining...' : 'Subscribe'}
                    </button>
                  </form>
                </motion.div>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
