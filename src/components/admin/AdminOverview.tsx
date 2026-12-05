import { AlertTriangle, Boxes, FolderTree, Package, ShoppingCart, TrendingUp } from 'lucide-react';
import { formatPKR, useStore } from '../../context/StoreContext';
import type { Order, Product } from '../../types/store';

interface AdminOverviewProps {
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
  orders: Order[];
  activityLog: { id: string; message: string; timestamp: string }[];
  onSwitchTab: (tab: 'products' | 'orders') => void;
}

export function AdminOverview({
  stats,
  products,
  orders,
  activityLog,
  onSwitchTab,
}: AdminOverviewProps) {
  const { settings } = useStore();
  const currency = settings.general.currencySymbol;
  const lowStockItems = products.filter((p) => p.stockQuantity <= 10);

  const kpis = [
    { label: 'Total Products', value: stats.totalProducts, icon: Package, color: '#1D4ED8' },
    { label: 'Total Categories', value: stats.totalCategories, icon: FolderTree, color: '#7C3AED' },
    { label: 'Orders Recorded', value: stats.totalOrders, icon: ShoppingCart, color: '#F97316' },
    { label: 'Stock Units', value: stats.totalInStockUnits, icon: Boxes, color: '#0EA5E9' },
    {
      label: 'Confirmed Sales',
      value: formatPKR(stats.totalRecordedRevenue, currency),
      icon: TrendingUp,
      color: '#16A34A',
    },
    { label: 'Low Stock Alerts', value: stats.lowStockCount, icon: AlertTriangle, color: '#DC2626' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Dashboard Overview</h2>
        <p className="text-sm text-slate-500 mt-1">
          Live store metrics, inventory alerts, and recorded WhatsApp/manual order activity.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="p-5 bg-white border border-slate-200 rounded-2xl flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                <div className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {kpi.value}
                </div>
              </div>
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${kpi.color}15`, color: kpi.color }}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">Low Stock Products</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('products')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Manage Stock
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">All toys have healthy stock levels (&gt; 10 units).</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.slice(0, 6).map((p) => (
                <div key={p.id} className="px-6 py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">SKU: {p.sku}</div>
                  </div>
                  <span
                    className={`font-bold tabular-nums text-xs ${
                      p.stockQuantity === 0 ? 'text-rose-600' : 'text-amber-600'
                    }`}
                  >
                    {p.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders & Activity */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900">Recent Orders & Activity</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('orders')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View Orders
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id} className="px-6 py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">
                    {o.orderNumber} · {o.customerName} ({o.city})
                  </div>
                  <div className="text-xs text-slate-500">
                    Status: {o.status} · {new Date(o.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="font-bold tabular-nums text-slate-900 shrink-0">
                  {formatPKR(o.total, currency)}
                </div>
              </div>
            ))}
            {activityLog.slice(0, 4).map((act) => (
              <div key={act.id} className="px-6 py-2.5 text-xs text-slate-500 flex justify-between gap-3">
                <span className="truncate">{act.message}</span>
                <span className="shrink-0 tabular-nums">
                  {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
