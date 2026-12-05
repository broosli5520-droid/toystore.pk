import { RotateCcw, Save, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_SETTINGS } from '../../data/seedData';
import type { StoreSettings, ThemeSettings } from '../../types/store';
import { compressImageFile } from '../../utils/imageCompression';

interface AdminThemeCustomizerProps {
  initialSettings: StoreSettings;
  onReload: () => Promise<void>;
}

const FONT_OPTIONS = [
  'Outfit',
  'Plus Jakarta Sans',
  'Bricolage Grotesque',
  'DM Sans',
  'Manrope',
];

export function AdminThemeCustomizer({ initialSettings, onReload }: AdminThemeCustomizerProps) {
  const { adminToken, setPreviewThemeOverride, showToast, refreshStore } = useStore();
  const [theme, setTheme] = useState<ThemeSettings>(initialSettings.theme);
  const [logoUrl, setLogoUrl] = useState(initialSettings.general.storeLogoUrl);
  const [faviconUrl, setFaviconUrl] = useState(initialSettings.general.faviconUrl);
  const [saving, setSaving] = useState(false);

  const logoRef = useRef<HTMLInputElement | null>(null);
  const favRef = useRef<HTMLInputElement | null>(null);

  // Live preview across the entire app while editing!
  useEffect(() => {
    setPreviewThemeOverride(theme);
    return () => setPreviewThemeOverride(null);
  }, [theme, setPreviewThemeOverride]);

  const uploadBrandingFile = async (rawFile: File, target: 'logo' | 'favicon') => {
    const file = await compressImageFile(rawFile, { maxDimension: 512, quality: 0.84, targetSizeKB: 90 });
    const fd = new FormData();
    fd.append('files', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd,
    });
    const data = (await res.json()) as { files?: { url: string }[] };
    if (res.ok && data.files?.[0]) {
      if (target === 'logo') setLogoUrl(data.files[0].url);
      else setFaviconUrl(data.files[0].url);
      showToast(`Uploaded ${target}!`, 'success');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          theme,
          general: {
            ...initialSettings.general,
            storeLogoUrl: logoUrl,
            faviconUrl,
          },
        }),
      });
      if (res.ok) {
        setPreviewThemeOverride(null);
        showToast('Theme & branding saved to database!', 'success');
        await onReload();
        await refreshStore();
      }
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setTheme(INITIAL_SETTINGS.theme);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Theme & Brand Customization (Live Preview)
          </h2>
          <p className="text-sm text-slate-500">
            Adjust colors, typography, radius, header/footer styles, and logo. Changes preview live immediately before saving.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={resetDefaults}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Theme'}</span>
          </button>
        </div>
      </div>

      {/* Live Mini Preview Card */}
      <div
        className="p-6 border border-slate-200 shadow-sm space-y-4"
        style={{
          background: theme.heroBackground,
          borderRadius: `${theme.borderRadius}px`,
          fontFamily: `'${theme.bodyFont}', sans-serif`,
        }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
          Live Component Preview
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3
              className="text-2xl font-bold"
              style={{ color: theme.textColor, fontFamily: `'${theme.displayFont}', sans-serif` }}
            >
              {initialSettings.general.storeName} · Playful 3D Toy Studio
            </h3>
            <p className="text-sm mt-1" style={{ color: theme.mutedTextColor }}>
              Previewing {theme.displayFont} headings, {theme.bodyFont} body text, and {theme.borderRadius}px corners.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className="px-4 py-2.5 text-xs font-semibold shadow-sm"
              style={{
                backgroundColor: theme.primaryColor,
                color: theme.buttonTextColor,
                borderRadius: `${Math.min(theme.borderRadius, 14)}px`,
              }}
            >
              Primary Button
            </span>
            <span
              className="px-4 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.secondaryColor,
                color: '#0F172A',
                borderRadius: `${Math.min(theme.borderRadius, 14)}px`,
              }}
            >
              Accent Yellow
            </span>
          </div>
        </div>
      </div>

      {/* Colors */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <h3 className="font-display font-bold text-base text-slate-900">Color Palette</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {(
            [
              ['primaryColor', 'Primary Color'],
              ['secondaryColor', 'Secondary Yellow'],
              ['accentOrange', 'Accent Orange'],
              ['accentPurple', 'Accent Purple'],
              ['backgroundColor', 'Page Background'],
              ['surfaceColor', 'Card Surface'],
              ['textColor', 'Heading & Text'],
              ['mutedTextColor', 'Muted Text'],
              ['buttonTextColor', 'Button Label'],
            ] as [keyof ThemeSettings, string][]
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">{label}</label>
              <div className="flex items-center gap-2 border border-slate-300 rounded-xl p-1.5">
                <input
                  type="color"
                  value={String(theme[key])}
                  onChange={(e) => setTheme({ ...theme, [key]: e.target.value })}
                  className="w-8 h-8 rounded-lg border-0 p-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-600">{String(theme[key])}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography & Layout */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Display Font</label>
          <select
            value={theme.displayFont}
            onChange={(e) => setTheme({ ...theme, displayFont: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Body Font</label>
          <select
            value={theme.bodyFont}
            onChange={(e) => setTheme({ ...theme, bodyFont: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Base Font Size ({theme.baseFontSize}px)
          </label>
          <input
            type="range"
            min={14}
            max={18}
            value={theme.baseFontSize}
            onChange={(e) => setTheme({ ...theme, baseFontSize: Number(e.target.value) })}
            className="w-full accent-blue-700 mt-2"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Corner Radius ({theme.borderRadius}px)
          </label>
          <input
            type="range"
            min={4}
            max={28}
            value={theme.borderRadius}
            onChange={(e) => setTheme({ ...theme, borderRadius: Number(e.target.value) })}
            className="w-full accent-blue-700 mt-2"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Header Appearance</label>
          <select
            value={theme.headerStyle}
            onChange={(e) =>
              setTheme({ ...theme, headerStyle: e.target.value as ThemeSettings['headerStyle'] })
            }
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="clean-light">Clean White Header</option>
            <option value="royal-bar">Royal Primary Header</option>
            <option value="glass-float">Soft Frosted Header</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Footer Appearance</label>
          <select
            value={theme.footerStyle}
            onChange={(e) =>
              setTheme({ ...theme, footerStyle: e.target.value as ThemeSettings['footerStyle'] })
            }
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="deep-navy">Deep Navy Slate</option>
            <option value="slate-minimal">Charcoal Minimal</option>
            <option value="royal-accent">Royal Primary Footer</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Hero Background CSS (Color or Gradient)
          </label>
          <input
            type="text"
            value={theme.heroBackground}
            onChange={(e) => setTheme({ ...theme, heroBackground: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl"
          />
        </div>
      </div>

      {/* Logo & Favicon */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Website Logo</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/uploads/... or leave empty for wordmark"
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <button
              type="button"
              onClick={() => logoRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </button>
            <input
              ref={logoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadBrandingFile(f, 'logo');
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Favicon</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={faviconUrl}
              onChange={(e) => setFaviconUrl(e.target.value)}
              placeholder="/uploads/... or URL"
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <button
              type="button"
              onClick={() => favRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload</span>
            </button>
            <input
              ref={favRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadBrandingFile(f, 'favicon');
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
