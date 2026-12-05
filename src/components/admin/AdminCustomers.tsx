import { MapPin, Phone, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatPKR, useStore } from '../../context/StoreContext';
import type { Order } from '../../types/store';

export function AdminCustomers({ orders }: { orders: Order[] }) {
  const { settings } = useStore();
  const [query, setQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        mobile: string;
        whatsapp: string;
        city: string;
        address: string;
        orders: Order[];
        totalSpent: number;
      }
    >();

    for (const o of orders) {
      const key = o.mobileNumber.replace(/\D/g, '') || o.customerName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.orders.push(o);
        if (o.status !== 'cancelled') existing.totalSpent += o.total;
      } else {
        map.set(key, {
          key,
          name: o.customerName,
          mobile: o.mobileNumber,
          whatsapp: o.whatsappNumber,
          city: o.city,
          address: o.deliveryAddress,
          orders: [o],
          totalSpent: o.status !== 'cancelled' ? o.total : 0,
        });
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.mobile.includes(query) ||
      c.city.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Customer Directory</h2>
        <p className="text-sm text-slate-500">
          Customer contact numbers, delivery addresses, and order history compiled from recorded orders.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customers by name, phone, or city..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full p-10 bg-white border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
            No customer records found yet.
          </div>
        ) : (
          filtered.map((c) => {
            const isExpanded = expandedKey === c.key;
            return (
              <div key={c.key} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900">{c.name}</h3>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{c.mobile}</span>
                      <span>·</span>
                      <span>WhatsApp: {c.whatsapp}</span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-start gap-1.5 mt-1">
                      <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>
                        {c.address}, {c.city}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-sm tabular-nums text-slate-900">
                      {formatPKR(c.totalSpent, settings.general.currencySymbol)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {c.orders.length} {c.orders.length === 1 ? 'order' : 'orders'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedKey(isExpanded ? null : c.key)}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  {isExpanded ? 'Hide Order History' : 'View Order History'}
                </button>

                {isExpanded && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {c.orders.map((o) => (
                      <div key={o.id} className="flex justify-between text-xs text-slate-600">
                        <span>
                          {o.orderNumber} · {new Date(o.createdAt).toLocaleDateString()} ({o.status})
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatPKR(o.total, settings.general.currencySymbol)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
