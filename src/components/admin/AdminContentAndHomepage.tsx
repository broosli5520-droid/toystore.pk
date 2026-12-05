import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { ContentSettings, HomepageSectionConfig, StoreSettings } from '../../types/store';

interface AdminContentAndHomepageProps {
  initialSettings: StoreSettings;
  onReload: () => Promise<void>;
}

const SECTION_TYPE_OPTIONS: HomepageSectionConfig['type'][] = [
  'hero',
  'scroll_story',
  'categories',
  'featured',
  'best_sellers',
  'new_arrivals',
  'special_discounts',
  'trending',
  'recommended',
  'promo_banner',
  'why_choose_us',
  'reviews',
  'faq',
  'newsletter',
];

export function AdminContentAndHomepage({ initialSettings, onReload }: AdminContentAndHomepageProps) {
  const { adminToken, showToast, refreshStore } = useStore();
  const [content, setContent] = useState<ContentSettings>(initialSettings.content);
  const [sections, setSections] = useState<HomepageSectionConfig[]>(
    [...initialSettings.sections].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [saving, setSaving] = useState(false);
  const [uploadingMediaFor, setUploadingMediaFor] = useState<'hero' | 'promo' | null>(null);
  const heroVideoFileRef = useRef<HTMLInputElement | null>(null);
  const promoVideoFileRef = useRef<HTMLInputElement | null>(null);
  const [newSectionType, setNewSectionType] = useState<HomepageSectionConfig['type']>('featured');

  const uploadContentVideo = async (file: File, target: 'hero' | 'promo') => {
    setUploadingMediaFor(target);
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = (await res.json()) as { files?: { url: string }[]; error?: string };
      if (!res.ok || !data.files?.[0]) {
        showToast(data.error || 'Video upload failed.', 'error');
        return;
      }
      const url = data.files[0].url;
      if (target === 'hero') {
        setContent((prev) => ({ ...prev, heroVideoUrl: url }));
      } else {
        setContent((prev) => ({ ...prev, promoVideoUrl: url }));
      }
      showToast('Video uploaded! Click Save All Changes to publish.', 'success');
    } catch {
      showToast('Upload error.', 'error');
    } finally {
      setUploadingMediaFor(null);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setSections(copy.map((s, i) => ({ ...s, sortOrder: i + 1 })));
  };

  const addSection = () => {
    const label = newSectionType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    setSections((prev) => [
      ...prev,
      {
        id: `sec-${Date.now()}`,
        type: newSectionType,
        title: label,
        subtitle: 'Custom homepage showcase',
        enabled: true,
        sortOrder: prev.length + 1,
        backgroundColor: '#FFFFFF',
        layout: 'grid',
      },
    ]);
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
        body: JSON.stringify({ content, sections }),
      });
      if (res.ok) {
        showToast('Website content & homepage layout saved!', 'success');
        await onReload();
        await refreshStore();
      } else {
        showToast('Failed to save changes.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Homepage Builder & Content Editor
          </h2>
          <p className="text-sm text-slate-500">
            Reorder, show/hide, add/remove homepage sections and customize every visible heading, FAQ, and review.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
        </button>
      </div>

      {/* Homepage Sections Builder */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display font-bold text-base text-slate-900">
            Homepage Sections ({sections.length})
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={newSectionType}
              onChange={(e) => setNewSectionType(e.target.value as HomepageSectionConfig['type'])}
              className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
            >
              {SECTION_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addSection}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Section</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className={`p-4 rounded-xl border ${
                sec.enabled ? 'border-slate-200 bg-slate-50/60' : 'border-slate-200 bg-slate-100/50 opacity-70'
              } grid grid-cols-1 lg:grid-cols-12 gap-3 items-center`}
            >
              <div className="lg:col-span-3 flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 tabular-nums w-6">#{idx + 1}</span>
                <span className="text-xs font-bold uppercase text-blue-700">
                  {sec.type.replace(/_/g, ' ')}
                </span>
              </div>

              <input
                type="text"
                value={sec.title}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setSections(next);
                }}
                placeholder="Section title"
                className="lg:col-span-3 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />

              <input
                type="text"
                value={sec.subtitle}
                onChange={(e) => {
                  const next = [...sections];
                  next[idx] = { ...next[idx], subtitle: e.target.value };
                  setSections(next);
                }}
                placeholder="Section subtitle"
                className="lg:col-span-3 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />

              <div className="lg:col-span-3 flex items-center justify-end gap-1.5">
                <input
                  type="color"
                  title="Section background"
                  value={sec.backgroundColor || '#FFFFFF'}
                  onChange={(e) => {
                    const next = [...sections];
                    next[idx] = { ...next[idx], backgroundColor: e.target.value };
                    setSections(next);
                  }}
                  className="w-8 h-8 rounded border border-slate-300 p-0.5 bg-white"
                />
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-30"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sections.length - 1}
                  className="p-2 rounded-lg border border-slate-200 bg-white disabled:opacity-30"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...sections];
                    next[idx] = { ...next[idx], enabled: !next[idx].enabled };
                    setSections(next);
                  }}
                  className={`p-2 rounded-lg border ${
                    sec.enabled
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSections(sections.filter((s) => s.id !== sec.id))}
                  className="p-2 rounded-lg border border-rose-200 bg-white text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hero, Promo & Text Copy */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-slate-900">Hero, Banner & Store Copy</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 flex items-center gap-3">
            <input
              type="checkbox"
              checked={content.topAnnouncementEnabled}
              onChange={(e) => setContent({ ...content, topAnnouncementEnabled: e.target.checked })}
              className="w-4 h-4 rounded"
            />
            <input
              type="text"
              value={content.topAnnouncementText}
              onChange={(e) => setContent({ ...content, topAnnouncementText: e.target.value })}
              placeholder="Top announcement bar text"
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Eyebrow</label>
            <input
              type="text"
              value={content.heroEyebrow}
              onChange={(e) => setContent({ ...content, heroEyebrow: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
            <input
              type="text"
              value={content.heroHeadline}
              onChange={(e) => setContent({ ...content, heroHeadline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subheadline</label>
            <textarea
              rows={2}
              value={content.heroSubheadline}
              onChange={(e) => setContent({ ...content, heroSubheadline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary CTA Button</label>
            <input
              type="text"
              value={content.heroPrimaryCta}
              onChange={(e) => setContent({ ...content, heroPrimaryCta: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary CTA Button</label>
            <input
              type="text"
              value={content.heroSecondaryCta}
              onChange={(e) => setContent({ ...content, heroSecondaryCta: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Promo Banner Title</label>
            <input
              type="text"
              value={content.promoBannerTitle}
              onChange={(e) => setContent({ ...content, promoBannerTitle: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Promo Banner Subtitle</label>
            <input
              type="text"
              value={content.promoBannerSubtitle}
              onChange={(e) => setContent({ ...content, promoBannerSubtitle: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">About / Why Choose Us Title</label>
            <input
              type="text"
              value={content.aboutTitle}
              onChange={(e) => setContent({ ...content, aboutTitle: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Footer Tagline</label>
            <input
              type="text"
              value={content.footerTagline}
              onChange={(e) => setContent({ ...content, footerTagline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hero Background Video URL (Optional MP4 / WebM / YouTube)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={content.heroVideoUrl || ''}
                  onChange={(e) => setContent({ ...content, heroVideoUrl: e.target.value })}
                  placeholder="/uploads/... or MP4/YouTube URL"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => heroVideoFileRef.current?.click()}
                  disabled={uploadingMediaFor === 'hero'}
                  className="px-3 py-2 rounded-xl bg-purple-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{uploadingMediaFor === 'hero' ? '...' : 'Upload'}</span>
                </button>
                <input
                  ref={heroVideoFileRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadContentVideo(f, 'hero');
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Promo Banner Video URL (Optional MP4 / WebM / YouTube)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={content.promoVideoUrl || ''}
                  onChange={(e) => setContent({ ...content, promoVideoUrl: e.target.value })}
                  placeholder="/uploads/... or MP4/YouTube URL"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => promoVideoFileRef.current?.click()}
                  disabled={uploadingMediaFor === 'promo'}
                  className="px-3 py-2 rounded-xl bg-purple-700 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{uploadingMediaFor === 'promo' ? '...' : 'Upload'}</span>
                </button>
                <input
                  ref={promoVideoFileRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadContentVideo(f, 'promo');
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FAQs Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-slate-900">Frequently Asked Questions</h3>
          <button
            type="button"
            onClick={() =>
              setContent({
                ...content,
                faqs: [...content.faqs, { id: `faq-${Date.now()}`, question: '', answer: '' }],
              })
            }
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            + Add FAQ
          </button>
        </div>

        <div className="space-y-3">
          {content.faqs.map((f, idx) => (
            <div key={f.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Question"
                  value={f.question}
                  onChange={(e) => {
                    const next = [...content.faqs];
                    next[idx] = { ...next[idx], question: e.target.value };
                    setContent({ ...content, faqs: next });
                  }}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setContent({ ...content, faqs: content.faqs.filter((x) => x.id !== f.id) })
                  }
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Answer"
                value={f.answer}
                onChange={(e) => {
                  const next = [...content.faqs];
                  next[idx] = { ...next[idx], answer: e.target.value };
                  setContent({ ...content, faqs: next });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
