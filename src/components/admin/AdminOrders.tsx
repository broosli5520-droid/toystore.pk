import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatPKR, getEffectivePrice, getPrimaryImage, useStore } from '../../context/StoreContext';
import type { Order, OrderStatus, Product } from '../../types/store';

interface AdminOrdersProps {
  orders: Order[];
  products: Product[];
  onReload: () => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminOrders({ orders, products, onReload }: AdminOrdersProps) {
  const { adminToken, settings, showToast } = useStore();
  const currency = settings.general.currencySymbol;
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newOrder, setNewOrder] = useState({
    customerName: '',
    mobileNumber: '',
    whatsappNumber: '',
    city: 'Lahore',
    deliveryAddress: '',
    notes: '',
    productId: products[0]?.id || '',
    quantity: 1,
    status: 'confirmed' as OrderStatus,
  });

  const updateStatus = async (order: Order, status: OrderStatus) => {
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status,
        whatsappSentConfirmedByAdmin: status !== 'pending' ? true : order.whatsappSentConfirmedByAdmin,
      }),
    });
    if (res.ok) {
      showToast(`Order ${order.orderNumber} marked as ${status}`, 'success');
      await onReload();
    }
  };

  const confirmWhatsAppReceipt = async (order: Order) => {
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: order.status === 'pending' ? 'confirmed' : order.status,
        whatsappSentConfirmedByAdmin: true,
      }),
    });
    if (res.ok) {
      showToast(`Confirmed WhatsApp order ${order.orderNumber}`, 'success');
      await onReload();
    }
  };

  const deleteOrder = async (order: Order) => {
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      showToast(`Deleted order ${order.orderNumber}`, 'info');
      setSelectedOrder(null);
      await onReload();
    }
  };

  const handleRecordManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === newOrder.productId);
    if (!product) return;
    const price = getEffectivePrice(product);
    const res = await fetch('/api/admin/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        ...newOrder,
        items: [
          {
            productId: product.id,
            name: product.name,
            sku: product.sku,
            image: getPrimaryImage(product),
            price,
            quantity: newOrder.quantity,
          },
        ],
      }),
    });
    if (res.ok) {
      showToast('Manual order recorded!', 'success');
      setCreateOpen(false);
      await onReload();
    }
  };

  const visible = orders.filter((o) => (filterStatus === 'all' ? true : o.status === filterStatus));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Order Management</h2>
          <p className="text-sm text-slate-500">
            Review WhatsApp checkout leads, confirm received messages, record manual orders, and track fulfillment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Record Manual Order</span>
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {(['all', ...ORDER_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
              filterStatus === st
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3.5 px-4">Order #</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Source / Verification</th>
              <th className="py-3.5 px-4 text-right">Total</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-500">
                  No orders in this filter.
                </td>
              </tr>
            ) : (
              visible.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900 tabular-nums">
                    <div>{o.orderNumber}</div>
                    <div className="text-xs text-slate-400 font-normal">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{o.customerName}</div>
                    <div className="text-xs text-slate-500">
                      {o.mobileNumber} · {o.city}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {o.whatsappSentConfirmedByAdmin ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verified by Admin ({o.source === 'whatsapp' ? 'WhatsApp' : 'Manual'})</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => confirmWhatsAppReceipt(o)}
                        className="text-amber-700 font-semibold underline hover:text-amber-900 text-left"
                      >
                        WhatsApp Initiated · Click to Confirm Receipt
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900">
                    {formatPKR(o.total, currency)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={o.status}
                      onChange={(e) => updateStatus(o, e.target.value as OrderStatus)}
                      className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white capitalize"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOrder(o)}
                        aria-label="Delete order"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold">Order {selectedOrder.orderNumber}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm space-y-1 text-slate-700">
              <div><strong>Name:</strong> {selectedOrder.customerName}</div>
              <div><strong>Mobile:</strong> {selectedOrder.mobileNumber} · <strong>WhatsApp:</strong> {selectedOrder.whatsappNumber}</div>
              <div><strong>City:</strong> {selectedOrder.city}</div>
              <div><strong>Address:</strong> {selectedOrder.deliveryAddress}</div>
              {selectedOrder.notes && <div><strong>Notes:</strong> {selectedOrder.notes}</div>}
            </div>
            <div className="border-t border-slate-200 pt-3 space-y-2">
              <div className="text-xs font-bold text-slate-500">ORDERED TOYS</div>
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>
                    {item.name} × {item.quantity}
                    {item.selectedColor ? ` (${item.selectedColor})` : ''}
                  </span>
                  <span className="font-semibold tabular-nums">{formatPKR(item.price * item.quantity, currency)}</span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-base">
                <span>Total (incl. delivery {formatPKR(selectedOrder.deliveryCharge, currency)})</span>
                <span className="tabular-nums">{formatPKR(selectedOrder.total, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleRecordManualOrder} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Record Confirmed / Manual Order</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Customer Name"
                value={newOrder.customerName}
                onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <input
                required
                placeholder="Mobile Number"
                value={newOrder.mobileNumber}
                onChange={(e) => setNewOrder({ ...newOrder, mobileNumber: e.target.value, whatsappNumber: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <input
                required
                placeholder="City"
                value={newOrder.city}
                onChange={(e) => setNewOrder({ ...newOrder, city: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <select
                value={newOrder.status}
                onChange={(e) => setNewOrder({ ...newOrder, status: e.target.value as OrderStatus })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <input
              placeholder="Delivery Address"
              value={newOrder.deliveryAddress}
              onChange={(e) => setNewOrder({ ...newOrder, deliveryAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={newOrder.productId}
                onChange={(e) => setNewOrder({ ...newOrder, productId: e.target.value })}
                className="col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatPKR(getEffectivePrice(p), currency)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={newOrder.quantity}
                onChange={(e) => setNewOrder({ ...newOrder, quantity: Math.max(1, Number(e.target.value)) })}
                className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold">
                Save Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
