import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatPKR, getEffectivePrice, useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogPageProps {
  isCategoryView?: boolean;
  onQuickView: (p: Product) => void;
}

export function CatalogPage({ isCategoryView = false, onQuickView }: CatalogPageProps) {
  const {
    products,
    categories,
    settings,
    activeTheme,
    selectedCategorySlug,
    searchQuery,
    setSearchQuery,
    catalogQuickFilter,
    navigate,
  } = useStore();

  const activeCategoryObj = isCategoryView
    ? categories.find((c) => c.slug === selectedCategorySlug)
    : null;

  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(100000);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price_asc' | 'price_desc'>('popular');
  const [collectionTab, setCollectionTab] = useState<
    'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts'
  >(catalogQuickFilter);

  const effectiveCategoryFilter = activeCategoryObj ? activeCategoryObj.id : selectedCatId;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (effectiveCategoryFilter !== 'all' && p.categoryId !== effectiveCategoryFilter) return false;
      if (onlyInStock && (p.availability === 'out_of_stock' || p.stockQuantity <= 0)) return false;

      const price = getEffectivePrice(p);
      if (price > maxPrice) return false;

      if (collectionTab === 'featured' && !p.featured) return false;
      if (collectionTab === 'best_sellers' && !p.bestSeller) return false;
      if (collectionTab === 'new_arrivals' && !p.newArrival) return false;
      if (
        collectionTab === 'discounts' &&
        !(p.discountedPrice !== null && p.discountedPrice < p.regularPrice)
      ) {
        return false;
      }

      if (q) {
        const catName = categories.find((c) => c.id === p.categoryId)?.name.toLowerCase() || '';
        const matchName = p.name.toLowerCase().includes(q);
        const matchTags = p.tags.some((t) => t.toLowerCase().includes(q));
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchCat = catName.includes(q);
        if (!matchName && !matchTags && !matchSku && !matchCat) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
      if (sortBy === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return Number(b.bestSeller) - Number(a.bestSeller) || Number(b.featured) - Number(a.featured);
    });
  }, [
    products,
    categories,
    effectiveCategoryFilter,
    onlyInStock,
    maxPrice,
    collectionTab,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCatId('all');
    setMaxPrice(100000);
    setOnlyInStock(false);
    setCollectionTab('all');
    setSortBy('popular');
    if (isCategoryView) navigate('catalog', { quickFilter: 'all' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header Banner */}
      <div
        className="p-5 sm:p-8 liquid-glass mb-6 sm:mb-8"
        style={{ borderRadius: `${activeTheme.borderRadius}px` }}
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-700 mb-1">
              {activeCategoryObj ? 'Category Collection' : 'Toy Store Catalog'}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: activeTheme.textColor }}>
              {activeCategoryObj ? activeCategoryObj.name : 'Explore All Toys'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
              {activeCategoryObj
                ? activeCategoryObj.description
                : 'Search by toy name, category, or tags, and filter by budget, availability, and collection.'}
            </p>
          </div>
          <div className="text-sm font-medium text-slate-500 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
          </div>
        </div>

        {/* Collection Segmented Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Toys' },
            { id: 'featured', label: 'Featured' },
            { id: 'best_sellers', label: 'Best Sellers' },
            { id: 'new_arrivals', label: 'New Arrivals' },
            { id: 'discounts', label: 'On Sale' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCollectionTab(tab.id as typeof collectionTab)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                collectionTab === tab.id
                  ? 'text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              style={
                collectionTab === tab.id
                  ? { backgroundColor: activeTheme.primaryColor, color: activeTheme.buttonTextColor }
                  : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters + Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          className="lg:col-span-3 p-5 liquid-glass space-y-5 min-w-0"
          style={{ borderRadius: `${activeTheme.borderRadius}px` }}
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-display font-bold text-sm text-slate-900">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter & Sort</span>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Search */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Search</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, tag, SKU..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="popular">Popular & Best Sellers</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
            <select
              value={effectiveCategoryFilter}
              onChange={(e) => {
                const val = e.target.value;
                if (isCategoryView) {
                  if (val === 'all') navigate('catalog');
                  else {
                    const c = categories.find((x) => x.id === val);
                    if (c) navigate('category', { categorySlug: c.slug });
                  }
                } else {
                  setSelectedCatId(val);
                }
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Max Price */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Max Price</span>
              <span className="tabular-nums text-blue-700">
                {formatPKR(maxPrice, settings.general.currencySymbol)}
              </span>
            </div>
            <input
              type="range"
              min={1000}
              max={100000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
          </div>

          {/* Availability */}
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="w-4 h-4 rounded text-blue-700"
            />
            <span>In stock only</span>
          </label>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 min-w-0">
          {filteredProducts.length === 0 ? (
            <div
              className="p-10 sm:p-12 liquid-glass text-center space-y-3"
              style={{ borderRadius: `${activeTheme.borderRadius}px` }}
            >
              <h3 className="font-display text-lg font-bold text-slate-900">
                No matching toys found
              </h3>
              <p className="text-sm text-slate-500">
                Try clearing your search query or expanding the price filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-700"
              >
                Show All Toys
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6">
              {filteredProducts.map((p, idx) => (
                <ProductCard key={p.id} product={p} onQuickView={onQuickView} index={idx} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
