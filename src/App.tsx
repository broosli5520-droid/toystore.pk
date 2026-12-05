/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { CartCheckoutView } from './components/CartCheckoutView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogPage } from './components/CatalogPage';
import { FloatingActions, NotFoundView } from './components/FloatingActions';
import { Footer } from './components/Footer';
import { HomeSections } from './components/HomeSections';
import { Navbar } from './components/Navbar';
import { ProductDetailView } from './components/ProductDetailView';
import { QuickViewModal } from './components/QuickViewModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { StoreProvider, useStore } from './context/StoreContext';
import type { Product } from './types/store';

function StorefrontShell() {
  const { loading, view, settings } = useStore();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="w-11 h-11 rounded-2xl border-4 border-blue-200 border-t-blue-700 animate-spin" />
        <div className="font-display font-bold text-lg text-slate-800">
          {settings.general.storeName}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-14 md:pb-0">
      <Navbar />

      <main className="flex-1 min-w-0">
        {view === 'home' && <HomeSections onQuickView={setQuickViewProduct} />}
        {view === 'catalog' && <CatalogPage onQuickView={setQuickViewProduct} />}
        {view === 'category' && <CatalogPage isCategoryView onQuickView={setQuickViewProduct} />}
        {view === 'product' && <ProductDetailView onQuickView={setQuickViewProduct} />}
        {view === 'cart' && <CartCheckoutView />}
        {view === 'admin' && <AdminDashboard />}
        {view === 'not_found' && <NotFoundView />}
      </main>

      {view !== 'admin' && <Footer />}
      <CartDrawer />
      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
      <FloatingActions />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StorefrontShell />
    </StoreProvider>
  );
}
