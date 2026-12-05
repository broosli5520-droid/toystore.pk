import { Mail, MapPin, Phone, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { settings, categories, activeTheme, navigate, policyModal, setPolicyModal } = useStore();

  const isRoyal = activeTheme.footerStyle === 'royal-accent';
  const isSlate = activeTheme.footerStyle === 'slate-minimal';

  const footerBg = isRoyal
    ? activeTheme.primaryColor
    : isSlate
      ? '#1C1917'
      : '#0B0A08';

  const policyContentMap = {
    shipping: { title: 'Shipping Information', body: settings.general.shippingInfo },
    return: { title: 'Return & Warranty Policy', body: settings.general.returnPolicy },
    privacy: { title: 'Privacy Policy', body: settings.general.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: settings.general.termsAndConditions },
  };

  return (
    <>
      <footer className="text-slate-300 mt-12" style={{ backgroundColor: footerBg }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Store Identity */}
          <div className="space-y-3">
            <div className="font-display text-xl font-bold text-white">
              {settings.general.storeName}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {settings.content.footerTagline || settings.general.storeDescription}
            </p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs text-slate-300">
              {settings.contact.facebookUrl && (
                <a href={settings.contact.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white underline">
                  Facebook
                </a>
              )}
              {settings.contact.instagramUrl && (
                <a href={settings.contact.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white underline">
                  Instagram
                </a>
              )}
              {settings.contact.tiktokUrl && (
                <a href={settings.contact.tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white underline">
                  TikTok
                </a>
              )}
              {settings.contact.youtubeUrl && (
                <a href={settings.contact.youtubeUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white underline">
                  YouTube
                </a>
              )}
            </div>
          </div>

          {/* Popular Categories */}
          <div>
            <h3 className="font-display text-sm font-bold text-white mb-4">Top Categories</h3>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate('category', { categorySlug: cat.slug })}
                    className="hover:text-white transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Help */}
          <div>
            <h3 className="font-display text-sm font-bold text-white mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => setPolicyModal('shipping')} className="hover:text-white">
                  Shipping Information
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPolicyModal('return')} className="hover:text-white">
                  Return & Warranty Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPolicyModal('privacy')} className="hover:text-white">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setPolicyModal('terms')} className="hover:text-white">
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3 text-sm">
            <h3 className="font-display text-sm font-bold text-white mb-4">Contact Us</h3>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
              <span>{settings.contact.contactNumber}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
              <span className="break-all">{settings.contact.email}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
              <span>{settings.contact.storeAddress}</span>
            </div>
            <div className="text-xs text-slate-400 pt-1">{settings.contact.supportHours}</div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              © {new Date().getFullYear()} {settings.general.storeName}. All rights reserved.
            </span>
            <span>Nationwide Cash on Delivery & WhatsApp Toy Concierge across Pakistan</span>
          </div>
        </div>
      </footer>

      {policyModal && (
        <div
          onClick={() => setPolicyModal(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-lg w-full p-6 sm:p-8 rounded-2xl shadow-2xl space-y-4 text-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">
                {policyContentMap[policyModal].title}
              </h3>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Close modal"
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {policyContentMap[policyModal].body}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
