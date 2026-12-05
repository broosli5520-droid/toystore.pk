import {
  ArrowLeft,
  FolderTree,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Package,
  Palette,
  Settings,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { Category, Order, Product, StoreSettings } from '../../types/store';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminCategories } from './AdminCategories';
import { AdminContentAndHomepage } from './AdminContentAndHomepage';
import { AdminCustomers } from './AdminCustomers';
import { AdminOrders } from './AdminOrders';
import { AdminOverview } from './AdminOverview';
import { AdminProducts } from './AdminProducts';
import { AdminSettingsAndDeploy } from './AdminSettingsAndDeploy';
import { AdminThemeCustomizer } from './AdminThemeCustomizer';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'content'
  | 'theme'
  | 'settings';

interface OverviewResponse {
  stats: {
    totalProducts: number;
    totalCategories: number;
    totalOrders: number;
    totalInStockUnits: number;
    lowStockCount: number;
    confirmedOrdersCount: number;
    totalRecordedRevenue: number;
    newsletterCount: number;
  };
  products: Product[];
  categories: Category[];
  orders: Order[];
  settings: StoreSettings;
  activityLog: { id: string; message: string; timestamp: string }[];
}

function AdminWorkspace() {
  const { adminToken, setAdminToken, navigate, settings: storeSettings } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      if (res.ok) {
        setData((await res.json()) as OverviewResponse);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken, setAdminToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Gallery', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'content', label: 'Content & Homepage', icon: LayoutTemplate },
    { id: 'theme', label: 'Theme Customizer', icon: Palette },
    { id: 'settings', label: 'Settings & Cloudflare', icon: Settings },
  ];

  return (
    <div className="min-h-[85vh] bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="px-3 py-2">
            <div className="text-xs font-semibold text-slate-400">Store Control Panel</div>
            <div className="font-display font-bold text-base text-slate-900 truncate">
              {storeSettings.general.storeName}
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Live Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
        {loading && !data ? (
          <div className="py-20 text-center text-sm text-slate-500">Loading store dashboard...</div>
        ) : data ? (
          <>
            {activeTab === 'overview' && (
              <AdminOverview
                stats={data.stats}
                products={data.products}
                orders={data.orders}
                activityLog={data.activityLog}
                onSwitchTab={(t) => setActiveTab(t)}
              />
            )}
            {activeTab === 'products' && (
              <AdminProducts
                products={data.products}
                categories={data.categories}
                onReload={loadOverview}
              />
            )}
            {activeTab === 'categories' && (
              <AdminCategories categories={data.categories} onReload={loadOverview} />
            )}
            {activeTab === 'orders' && (
              <AdminOrders
                orders={data.orders}
                products={data.products}
                onReload={loadOverview}
              />
            )}
            {activeTab === 'customers' && <AdminCustomers orders={data.orders} />}
            {activeTab === 'content' && (
              <AdminContentAndHomepage initialSettings={data.settings} onReload={loadOverview} />
            )}
            {activeTab === 'theme' && (
              <AdminThemeCustomizer initialSettings={data.settings} onReload={loadOverview} />
            )}
            {activeTab === 'settings' && (
              <AdminSettingsAndDeploy initialSettings={data.settings} onReload={loadOverview} />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}

export function AdminDashboard() {
  return (
    <AdminAuthGate>
      <AdminWorkspace />
    </AdminAuthGate>
  );
}
