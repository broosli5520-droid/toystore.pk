import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_DATABASE } from '../data/seedData';
import type {
  CartItem,
  Category,
  Product,
  StoreSettings,
  ThemeSettings,
} from '../types/store';

export type AppView =
  | 'home'
  | 'catalog'
  | 'category'
  | 'product'
  | 'cart'
  | 'admin'
  | 'not_found';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  loading: boolean;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  activeTheme: ThemeSettings;
  previewThemeOverride: ThemeSettings | null;
  setPreviewThemeOverride: (t: ThemeSettings | null) => void;
  refreshStore: () => Promise<void>;

  // Navigation
  view: AppView;
  selectedCategorySlug: string | null;
  selectedProductSlug: string | null;
  searchQuery: string;
  catalogQuickFilter: 'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts';
  navigate: (
    nextView: AppView,
    opts?: {
      categorySlug?: string | null;
      productSlug?: string | null;
      search?: string;
      quickFilter?: 'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts';
    },
  ) => void;
  setSearchQuery: (q: string) => void;

  // Cart
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    quantity?: number,
    selectedColor?: string,
    selectedSize?: string,
  ) => void;
  updateCartQty: (cartKey: string, quantity: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  deliveryCharge: number;
  cartTotal: number;

  // Wishlist & Recently Viewed
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;

  // Admin Session (stored in React memory only)
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: 'success' | 'info' | 'error') => void;

  // Policies Modal
  policyModal: 'shipping' | 'return' | 'privacy' | 'terms' | null;
  setPolicyModal: (p: 'shipping' | 'return' | 'privacy' | 'terms' | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'playcraft_pk_cart_v1';
const WISHLIST_STORAGE_KEY = 'playcraft_pk_wishlist_v1';
const RECENT_STORAGE_KEY = 'playcraft_pk_recent_v1';

export function formatPKR(amount: number, symbol = 'Rs.'): string {
  return `${symbol} ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function getEffectivePrice(product: Product): number {
  if (
    product.discountedPrice !== null &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.regularPrice
  ) {
    return product.discountedPrice;
  }
  return product.regularPrice;
}

export function getDiscountPercent(product: Product): number {
  if (
    product.discountedPrice !== null &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.regularPrice
  ) {
    return Math.round(((product.regularPrice - product.discountedPrice) / product.regularPrice) * 100);
  }
  return 0;
}

export function getPrimaryImage(product: Product): string {
  const primary = product.images.find((i) => i.isPrimary);
  return primary?.url || product.images[0]?.url || '';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>(INITIAL_DATABASE.products);
  const [categories, setCategories] = useState<Category[]>(INITIAL_DATABASE.categories);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_DATABASE.settings);
  const [previewThemeOverride, setPreviewThemeOverride] = useState<ThemeSettings | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogQuickFilter, setCatalogQuickFilter] = useState<
    'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts'
  >('all');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [policyModal, setPolicyModal] = useState<'shipping' | 'return' | 'privacy' | 'terms' | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store/bootstrap');
      if (res.ok) {
        const data = (await res.json()) as {
          products: Product[];
          categories: Category[];
          settings: StoreSettings;
        };
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // Keeps fallback seed state if API temporarily unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  // Sync URL pathname (e.g. /admin, /catalog) and legacy hash routes on popstate & initial load
  useEffect(() => {
    const applyRouteFromUrl = () => {
      const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
      const rawHash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
      const route = rawPath !== '/' ? rawPath : rawHash || '/';

      if (route === '/admin' || route.startsWith('/admin/')) {
        setView('admin');
      } else if (route === '/cart' || route.startsWith('/cart/')) {
        setView('cart');
      } else if (route === '/catalog' || route.startsWith('/catalog/')) {
        setView('catalog');
      } else if (route.startsWith('/category/')) {
        setSelectedCategorySlug(route.replace('/category/', ''));
        setView('category');
      } else if (route.startsWith('/product/')) {
        setSelectedProductSlug(route.replace('/product/', ''));
        setView('product');
      } else if (route === '/' || route === '') {
        setView('home');
      } else {
        setView('not_found');
      }
    };
    applyRouteFromUrl();
    window.addEventListener('popstate', applyRouteFromUrl);
    window.addEventListener('hashchange', applyRouteFromUrl);
    return () => {
      window.removeEventListener('popstate', applyRouteFromUrl);
      window.removeEventListener('hashchange', applyRouteFromUrl);
    };
  }, []);

  const navigate = useCallback(
    (
      nextView: AppView,
      opts?: {
        categorySlug?: string | null;
        productSlug?: string | null;
        search?: string;
        quickFilter?: 'all' | 'featured' | 'best_sellers' | 'new_arrivals' | 'discounts';
      },
    ) => {
      if (opts?.categorySlug !== undefined) setSelectedCategorySlug(opts.categorySlug);
      if (opts?.productSlug !== undefined) setSelectedProductSlug(opts.productSlug);
      if (opts?.search !== undefined) setSearchQuery(opts.search);
      if (opts?.quickFilter !== undefined) setCatalogQuickFilter(opts.quickFilter);

      setView(nextView);
      let nextPath = '/';
      if (nextView === 'admin') nextPath = '/admin';
      else if (nextView === 'cart') nextPath = '/cart';
      else if (nextView === 'catalog') nextPath = '/catalog';
      else if (nextView === 'category' && opts?.categorySlug) nextPath = `/category/${opts.categorySlug}`;
      else if (nextView === 'product' && opts?.productSlug) nextPath = `/product/${opts.productSlug}`;
      else if (nextView === 'not_found') nextPath = '/404';

      if (window.location.pathname !== nextPath || window.location.hash) {
        window.history.pushState(null, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore
    }
  }, [recentlyViewedIds]);

  // Apply dynamic CSS theme variables + document title + favicon
  const activeTheme = previewThemeOverride ?? settings.theme;
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--pc-primary', activeTheme.primaryColor);
    root.style.setProperty('--pc-secondary', activeTheme.secondaryColor);
    root.style.setProperty('--pc-orange', activeTheme.accentOrange);
    root.style.setProperty('--pc-purple', activeTheme.accentPurple);
    root.style.setProperty('--pc-bg', activeTheme.backgroundColor);
    root.style.setProperty('--pc-surface', activeTheme.surfaceColor);
    root.style.setProperty('--pc-text', activeTheme.textColor);
    root.style.setProperty('--pc-muted', activeTheme.mutedTextColor);
    root.style.setProperty('--pc-btn-text', activeTheme.buttonTextColor);
    root.style.setProperty('--pc-radius', `${activeTheme.borderRadius}px`);
    root.style.setProperty('--pc-font-display', `'${activeTheme.displayFont}', sans-serif`);
    root.style.setProperty('--pc-font-body', `'${activeTheme.bodyFont}', sans-serif`);
    root.style.setProperty('--pc-font-size', `${activeTheme.baseFontSize}px`);

    if (view !== 'product') {
      document.title = `${settings.general.storeName} — Premium 3D Online Toy Store`;
    }
    if (settings.general.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = settings.general.faviconUrl;
    }
  }, [activeTheme, settings.general.storeName, settings.general.faviconUrl, view]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, selectedColor?: string, selectedSize?: string) => {
      if (product.availability === 'out_of_stock' || product.stockQuantity <= 0) {
        showToast('This toy is currently out of stock.', 'error');
        return;
      }
      const color = selectedColor || product.variations.colors[0];
      const size = selectedSize || product.variations.sizes[0];
      const cartKey = `${product.id}__${color || 'default'}__${size || 'default'}`;
      const price = getEffectivePrice(product);
      const image = getPrimaryImage(product);

      setCart((prev) => {
        const existing = prev.find((i) => i.cartKey === cartKey);
        if (existing) {
          const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
          return prev.map((i) => (i.cartKey === cartKey ? { ...i, quantity: nextQty, price } : i));
        }
        return [
          ...prev,
          {
            cartKey,
            productId: product.id,
            name: product.name,
            slug: product.slug,
            image,
            price,
            regularPrice: product.regularPrice,
            quantity: Math.min(product.stockQuantity, Math.max(1, quantity)),
            selectedColor: color,
            selectedSize: size,
            stockQuantity: product.stockQuantity,
          },
        ];
      });
      showToast(`Added "${product.name}" to cart`, 'success');
    },
    [showToast],
  );

  const updateCartQty = useCallback((cartKey: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.cartKey === cartKey ? { ...i, quantity: Math.min(i.stockQuantity || 99, quantity) } : i,
      ),
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast],
  );

  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const cartCount = useMemo(() => cart.reduce((acc, i) => acc + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((acc, i) => acc + i.price * i.quantity, 0), [cart]);
  const deliveryCharge = useMemo(() => {
    if (cart.length === 0) return 0;
    const { deliveryCharge: baseCharge, freeDeliveryThreshold } = settings.general;
    if (freeDeliveryThreshold > 0 && cartSubtotal >= freeDeliveryThreshold) return 0;
    return Math.max(0, baseCharge);
  }, [cart.length, cartSubtotal, settings.general]);
  const cartTotal = cartSubtotal + deliveryCharge;

  return (
    <StoreContext.Provider
      value={{
        loading,
        products,
        categories,
        settings,
        activeTheme,
        previewThemeOverride,
        setPreviewThemeOverride,
        refreshStore,
        view,
        selectedCategorySlug,
        selectedProductSlug,
        searchQuery,
        catalogQuickFilter,
        navigate,
        setSearchQuery,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        deliveryCharge,
        cartTotal,
        wishlistIds,
        toggleWishlist,
        recentlyViewedIds,
        recordProductView,
        adminToken,
        setAdminToken,
        toasts,
        showToast,
        policyModal,
        setPolicyModal,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
