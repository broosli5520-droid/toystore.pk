import { Cloud, Download, Save, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { ContactSettings, GeneralSettings, StoreSettings } from '../../types/store';

interface AdminSettingsAndDeployProps {
  initialSettings: StoreSettings;
  onReload: () => Promise<void>;
}

export function AdminSettingsAndDeploy({ initialSettings, onReload }: AdminSettingsAndDeployProps) {
  const { adminToken, showToast, refreshStore } = useStore();
  const [general, setGeneral] = useState<GeneralSettings>(initialSettings.general);
  const [contact, setContact] = useState<ContactSettings>(initialSettings.contact);
  const [saving, setSaving] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ general, contact }),
      });
      if (res.ok) {
        showToast('Store & WhatsApp settings saved!', 'success');
        await onReload();
        await refreshStore();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    const res = await fetch('/api/admin/export', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) return;
    const blob = new Blob([await res.text()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playcraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    const text = await file.text();
    const res = await fetch('/api/admin/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: text,
    });
    if (res.ok) {
      showToast('Database backup restored!', 'success');
      await onReload();
      await refreshStore();
    } else {
      showToast('Invalid JSON backup file.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Store, WhatsApp & Cloudflare Settings
          </h2>
          <p className="text-sm text-slate-500">
            Configure store identity, Pakistani WhatsApp order receiver, delivery rules, policies, and GitHub/Cloudflare deployment.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {/* Contact & WhatsApp */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-slate-900">
          WhatsApp & Contact Settings
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp Order Number (Pakistan Format: 923001234567)
            </label>
            <input
              type="text"
              value={contact.whatsappNumber}
              onChange={(e) => setContact({ ...contact, whatsappNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Display Contact Phone</label>
            <input
              type="text"
              value={contact.contactNumber}
              onChange={(e) => setContact({ ...contact, contactNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              value={contact.email}
              onChange={(e) => setContact({ ...contact, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Support Hours</label>
            <input
              type="text"
              value={contact.supportHours}
              onChange={(e) => setContact({ ...contact, supportHours: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Store Address</label>
            <input
              type="text"
              value={contact.storeAddress}
              onChange={(e) => setContact({ ...contact, storeAddress: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook URL</label>
            <input
              type="url"
              value={contact.facebookUrl}
              onChange={(e) => setContact({ ...contact, facebookUrl: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram URL</label>
            <input
              type="url"
              value={contact.instagramUrl}
              onChange={(e) => setContact({ ...contact, instagramUrl: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* General & Delivery Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-slate-900">
          General, Delivery & Store Policies
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name</label>
            <input
              type="text"
              value={general.storeName}
              onChange={(e) => setGeneral({ ...general, storeName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
            <input
              type="text"
              value={general.currencySymbol}
              onChange={(e) => setGeneral({ ...general, currencySymbol: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Charge</label>
            <input
              type="number"
              min={0}
              value={general.deliveryCharge}
              onChange={(e) => setGeneral({ ...general, deliveryCharge: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Free Delivery Threshold (0 = disabled)
            </label>
            <input
              type="number"
              min={0}
              value={general.freeDeliveryThreshold}
              onChange={(e) =>
                setGeneral({ ...general, freeDeliveryThreshold: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Store Description</label>
            <input
              type="text"
              value={general.storeDescription}
              onChange={(e) => setGeneral({ ...general, storeDescription: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Shipping Information</label>
            <textarea
              rows={2}
              value={general.shippingInfo}
              onChange={(e) => setGeneral({ ...general, shippingInfo: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Return & Warranty Policy</label>
            <textarea
              rows={2}
              value={general.returnPolicy}
              onChange={(e) => setGeneral({ ...general, returnPolicy: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Cloudflare + GitHub Deployment & Backup */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Cloud className="w-5 h-5 text-orange-500" />
          <h3 className="font-display font-bold text-base text-slate-900">
            GitHub & Cloudflare Pages (D1 + R2) Readiness
          </h3>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          This codebase includes <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">wrangler.toml</code>,{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">d1/schema.sql</code>,{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">functions/api/[[route]].ts</code>, and{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">.github/workflows/deploy.yml</code>. Push to GitHub and connect Cloudflare Pages with D1 binding <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">DB</code> and R2 binding <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">MEDIA_BUCKET</code>. See <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">DEPLOYMENT.md</code> for step-by-step instructions.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href="/downloads/toystore-pk-project.zip"
            download="toystore-pk-project.zip"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Full Project + Functions (.zip)</span>
          </a>

          <a
            href="/downloads/toystore-pk-cloudflare-dist.zip"
            download="toystore-pk-cloudflare-dist.zip"
            className="px-4 py-2.5 rounded-xl border border-amber-400/60 bg-amber-50 hover:bg-amber-100 text-slate-900 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Cloudflare Pages Dist (.zip)</span>
          </a>

          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export Store Backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Import Backup (.json)</span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImport(f);
            }}
          />
        </div>
      </div>
    </div>
  );
}
