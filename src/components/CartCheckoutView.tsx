import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { formatPKR, useStore } from '../context/StoreContext';
import { ToyVisual } from './ToyVisual';

const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
  'Abbottabad',
];

export function formatPakistanWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '923001234567';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return `92${digits}`;
}

export function CartCheckoutView() {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    deliveryCharge,
    cartTotal,
    settings,
    activeTheme,
    navigate,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [city, setCity] = useState('Lahore');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [whatsappLaunchUrl, setWhatsappLaunchUrl] = useState<string | null>(null);
  const [lastOrderRef, setLastOrderRef] = useState<string | null>(null);

  const currency = settings.general.currencySymbol;

  const buildOrderMessage = (): string => {
    const lines: string[] = [
      'NEW TOY ORDER',
      '',
      `Customer Name: ${customerName.trim()}`,
      '',
      `Phone: ${mobileNumber.trim()}`,
      `WhatsApp: ${whatsappNumber.trim()}`,
      '',
      `Address: ${deliveryAddress.trim()}`,
      '',
      `City: ${city.trim()}`,
      '',
      'ORDER DETAILS:',
      '',
    ];

    cart.forEach((item, index) => {
      const variant = [item.selectedColor, item.selectedSize].filter(Boolean).join(', ');
      lines.push(`${index + 1}. ${item.name}${variant ? ` (${variant})` : ''}`);
      lines.push(`   Quantity: ${item.quantity}`);
      lines.push(`   Price: ${formatPKR(item.price * item.quantity, currency)}`);
      lines.push('');
    });

    lines.push(`Subtotal: ${formatPKR(cartSubtotal, currency)}`);
    lines.push('');
    lines.push(
      `Delivery: ${deliveryCharge === 0 ? 'Free' : formatPKR(deliveryCharge, currency)}`,
    );
    lines.push('');
    lines.push(`TOTAL: ${formatPKR(cartTotal, currency)}`);
    lines.push('');
    lines.push(`Order Notes: ${notes.trim() || 'None'}`);
    lines.push('');
    lines.push('Please confirm my order.');
    return lines.join('\n');
  };

  const handlePlaceOrderOnWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (cart.length === 0) {
      setFormError('Your cart is empty. Add toys before placing an order.');
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (mobileNumber.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid Pakistani mobile number (e.g. 03001234567).');
      return;
    }
    if (whatsappNumber.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid WhatsApp number.');
      return;
    }
    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 6) {
      setFormError('Please enter your complete delivery street address.');
      return;
    }
    if (!city.trim()) {
      setFormError('Please enter or select your city.');
      return;
    }

    setSubmitting(true);
    try {
      let orderNumber = '';
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: customerName.trim(),
            mobileNumber: mobileNumber.trim(),
            whatsappNumber: whatsappNumber.trim(),
            deliveryAddress: deliveryAddress.trim(),
            city: city.trim(),
            notes: notes.trim(),
            items: cart.map((c) => ({
              productId: c.productId,
              quantity: c.quantity,
              selectedColor: c.selectedColor,
              selectedSize: c.selectedSize,
            })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { order?: { orderNumber?: string } };
          orderNumber = data.order?.orderNumber || '';
        }
      } catch {
        // Still allow WhatsApp order launch even if network logging hiccups
      }

      const storeWa = formatPakistanWhatsAppNumber(settings.contact.whatsappNumber);
      const message = buildOrderMessage();
      const waUrl = `https://wa.me/${storeWa}?text=${encodeURIComponent(message)}`;

      setWhatsappLaunchUrl(waUrl);
      setLastOrderRef(orderNumber || null);

      const anchor = document.createElement('a');
      anchor.href = waUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      showToast('WhatsApp opened — press Send in WhatsApp to submit your order.', 'info');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-md mx-auto">
          Browse our electric ride-ons, remote control trucks, building blocks, and plush toys to start an order.
        </p>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="px-6 py-3.5 rounded-xl text-sm font-semibold shadow-sm"
          style={{
            backgroundColor: activeTheme.primaryColor,
            color: activeTheme.buttonTextColor,
          }}
        >
          Shop All Toys
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: activeTheme.textColor }}>
            Shopping Cart & WhatsApp Checkout
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            No account needed. Review your toys, enter your delivery address, and send your order directly on WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline self-start sm:self-auto"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Cart Items */}
        <div
          className="lg:col-span-7 liquid-glass-strong overflow-hidden min-w-0"
          style={{ borderRadius: `${activeTheme.borderRadius}px` }}
        >
          <div className="divide-y divide-slate-100">
            {cart.map((item) => (
              <div key={item.cartKey} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <ToyVisual src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate('product', { productSlug: item.slug })}
                    className="font-display font-semibold text-base text-slate-900 hover:underline text-left"
                  >
                    {item.name}
                  </button>
                  {(item.selectedColor || item.selectedSize) && (
                    <div className="text-xs text-slate-500 mt-0.5">
                      {[item.selectedColor, item.selectedSize].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    Unit Price: {formatPKR(item.price, currency)}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center border border-slate-300 rounded-xl">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 text-slate-600 hover:text-slate-950"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-slate-600 hover:text-slate-950"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="w-28 text-right font-bold text-sm sm:text-base tabular-nums text-slate-900">
                    {formatPKR(item.price * item.quantity, currency)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.cartKey)}
                    aria-label="Remove product"
                    className="p-2 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Checkout Form + Summary */}
        <form
          onSubmit={handlePlaceOrderOnWhatsApp}
          className="lg:col-span-5 p-5 sm:p-8 liquid-glass-strong space-y-5 min-w-0"
          style={{ borderRadius: `${activeTheme.borderRadius}px` }}
        >
          <h2 className="font-display text-xl font-bold text-slate-900">Delivery Information</h2>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ayesha Kamran"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value);
                    if (!whatsappNumber) setWhatsappNumber(e.target.value);
                  }}
                  placeholder="0300 1234567"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                City (Pakistan) *
              </label>
              <input
                list="pakistan-cities"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore, Karachi, Islamabad..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <datalist id="pakistan-cities">
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Complete Delivery Address *
              </label>
              <textarea
                required
                rows={2}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House / Flat #, Street, Sector / Block, Landmark"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Optional Order Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gift wrap request, call before delivery, etc."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Totals Breakdown */}
          <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums font-semibold">{formatPKR(cartSubtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charges</span>
              <span className="tabular-nums font-semibold">
                {deliveryCharge === 0 ? 'Free' : formatPKR(deliveryCharge, currency)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Final Order Total</span>
              <span className="tabular-nums">{formatPKR(cartTotal, currency)}</span>
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-display font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-md transition-transform active:scale-[0.99] disabled:opacity-60"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{submitting ? 'Preparing WhatsApp Order...' : 'PLACE ORDER ON WHATSAPP'}</span>
          </button>

          {whatsappLaunchUrl && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-950">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold">
                    WhatsApp Opened — Please Press Send in WhatsApp
                    {lastOrderRef ? ` (Ref: ${lastOrderRef})` : ''}
                  </div>
                  <p className="mt-1 text-emerald-800 leading-relaxed">
                    Your order is NOT confirmed until you press Send inside WhatsApp and our store team replies to confirm stock and dispatch. Your cart remains saved until you clear it.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={whatsappLaunchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-emerald-800 underline"
                >
                  <span>Open WhatsApp Again</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={clearCart}
                  className="font-semibold text-slate-600 hover:text-slate-900 underline"
                >
                  I Sent It — Clear Cart
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
