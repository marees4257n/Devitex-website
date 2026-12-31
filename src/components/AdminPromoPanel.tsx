import { useMemo, useState } from 'react';
import { Eye, EyeOff, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { deletePromoSlide, savePromoSlide, saveStoreSettings } from '../lib/storeService';
import type { Product, PromoSlide, StoreSettings } from '../types';
import { isValidAdminImageUrl } from '../utils/imageUpload';
import { AdminImageUploadField } from './AdminImageUploadField';

interface AdminPromoPanelProps {
  promoSlides: PromoSlide[];
  settings: StoreSettings;
  products: Product[];
  defaultHeroImage: string;
  onSlidesChanged: (next: PromoSlide[]) => void;
  onSettingsSaved: (s: StoreSettings) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminPromoPanel({
  promoSlides,
  settings,
  products,
  defaultHeroImage,
  onSlidesChanged,
  onSettingsSaved,
  onNotify,
}: AdminPromoPanelProps) {
  const [hoverTitle, setHoverTitle] = useState(
    settings.heroHoverTitle || "DEVITEX Women's Style Corner"
  );
  const [savingTitle, setSavingTitle] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badge, setBadge] = useState('Upcoming');
  const [imageUrl, setImageUrl] = useState('');
  const [productBarcode, setProductBarcode] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);
  const [savingSlide, setSavingSlide] = useState(false);

  const productsWithImages = useMemo(
    () => products.filter((p) => p.imageUrl && isValidAdminImageUrl(p.imageUrl)).slice(0, 12),
    [products]
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadge('Upcoming');
    setImageUrl('');
    setProductBarcode('');
    setSortOrder(String(promoSlides.length + 1));
    setActive(true);
  };

  const handleSaveHoverTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTitle(true);
    try {
      const next: StoreSettings = {
        ...settings,
        heroHoverTitle: hoverTitle.trim() || "DEVITEX Women's Style Corner",
      };
      await saveStoreSettings(next);
      onSettingsSaved(next);
      onNotify('Hero hover text saved & updated live.', 'success');
    } catch {
      onNotify('Could not save hero hover text.', 'error');
    } finally {
      setSavingTitle(false);
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim() || !isValidAdminImageUrl(imageUrl.trim())) {
      onNotify('Please upload an image file or enter a valid https:// URL.', 'error');
      return;
    }
    setSavingSlide(true);
    try {
      const savedId = await savePromoSlide({
        id: editingId || undefined,
        title: title.trim() || "DEVITEX Women's Style Corner",
        subtitle: subtitle.trim(),
        badge: badge.trim(),
        imageUrl: imageUrl.trim(),
        productBarcode: productBarcode.trim(),
        sortOrder: Number(sortOrder) || 0,
        active,
      });
      const updatedSlide: PromoSlide = {
        id: savedId,
        title: title.trim() || "DEVITEX Women's Style Corner",
        subtitle: subtitle.trim(),
        badge: badge.trim(),
        imageUrl: imageUrl.trim(),
        productBarcode: productBarcode.trim(),
        sortOrder: Number(sortOrder) || 0,
        active,
      };
      const next = editingId
        ? promoSlides.map((s) => (s.id === editingId ? updatedSlide : s))
        : [...promoSlides, updatedSlide];
      onSlidesChanged(next.sort((a, b) => a.sortOrder - b.sortOrder));
      resetForm();
      onNotify(editingId ? 'Promo slide updated.' : 'Upcoming promo slide added to hero!', 'success');
    } catch {
      onNotify('Could not save promo slide.', 'error');
    } finally {
      setSavingSlide(false);
    }
  };

  const handleToggleActive = async (slide: PromoSlide) => {
    try {
      await savePromoSlide({ ...slide, active: !slide.active });
      onSlidesChanged(
        promoSlides.map((s) => (s.id === slide.id ? { ...s, active: !s.active } : s))
      );
      onNotify(
        !slide.active ? `"${slide.title}" published to hero showcase.` : `"${slide.title}" hidden from hero.`,
        'info'
      );
    } catch {
      onNotify('Could not update slide visibility.', 'error');
    }
  };

  const handleDelete = async (slide: PromoSlide) => {
    try {
      await deletePromoSlide(slide.id);
      onSlidesChanged(promoSlides.filter((s) => s.id !== slide.id));
      if (editingId === slide.id) resetForm();
      onNotify(`Removed promo slide "${slide.title}".`, 'info');
    } catch {
      onNotify('Could not delete promo slide.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Hero Hover Text Control */}
      <form
        onSubmit={handleSaveHoverTitle}
        className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Hero Image Hover Title</h2>
            <p className="text-xs text-[#64748B]">
              Displayed when customers hover over the main hero banner image (and upcoming promo slides).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={hoverTitle}
            onChange={(e) => setHoverTitle(e.target.value)}
            maxLength={80}
            placeholder="DEVITEX Women's Style Corner"
            className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
          <button
            type="submit"
            disabled={savingTitle}
            className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
          >
            {savingTitle ? 'Saving…' : 'Save Hover Text'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2. Add / Edit Promo Slide Form */}
        <form
          onSubmit={handleSaveSlide}
          className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            {editingId ? 'Edit Promo Slide' : 'Add Upcoming / Promo Image'}
          </h3>

          <AdminImageUploadField
            label="Promo / Upcoming Image *"
            value={imageUrl}
            onChange={setImageUrl}
            sizeHint="Recommended: 1600 × 900 px (16:9)"
            maxWidth={1440}
            maxHeight={810}
            aspectClass="aspect-[16/9]"
            onError={(msg) => onNotify(msg, 'error')}
          />

          {productsWithImages.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] text-[#64748B]">Quick-pick from catalog photos:</span>
              <div className="flex flex-wrap gap-1.5">
                {productsWithImages.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setImageUrl(p.imageUrl || '');
                      if (!title) setTitle(p.name);
                      setProductBarcode(p.barcode);
                    }}
                    className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#334155] text-[10px] hover:border-[#1D4ED8] cursor-pointer"
                  >
                    {p.barcode}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block space-y-1">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Headline Title *</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder="e.g. Festive Bridal Silk Launch"
              className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Subtitle / Teaser</span>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={180}
              placeholder="e.g. Dropping this Friday at showroom rates"
              className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Badge</span>
              <input
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                maxLength={32}
                placeholder="Upcoming"
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Order</span>
              <input
                type="number"
                min={0}
                max={1000}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Link Product Barcode (optional)</span>
            <input
              value={productBarcode}
              onChange={(e) => setProductBarcode(e.target.value)}
              placeholder="e.g. 5236"
              className="w-full px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-[#1D4ED8]"
            />
            <span>Publish immediately on homepage hero</span>
          </label>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={savingSlide}
              className="flex-1 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white font-medium cursor-pointer"
            >
              {savingSlide ? 'Saving…' : editingId ? 'Update Slide' : 'Add to Hero Showcase'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* 3. Live Preview & Slides List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-2">
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Base Hero Slide (Always Included)
            </p>
            <div className="group relative aspect-[16/7] rounded-lg overflow-hidden bg-[#F1F5F9] dark:bg-[#020617]">
              <img
                src={defaultHeroImage}
                alt={hoverTitle}
                title={hoverTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/80 via-transparent to-transparent flex items-end p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93C5FD]">
                  {hoverTitle}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
              Promotional & Upcoming Slides ({promoSlides.length})
            </h3>
            {promoSlides.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No extra promotional slides yet. Add an upcoming product image on the left to auto-rotate it in the homepage hero.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {promoSlides.map((slide) => (
                  <div
                    key={slide.id}
                    className={`rounded-2xl border overflow-hidden text-xs ${
                      slide.active
                        ? 'border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#020617]'
                        : 'border-dashed border-[#CBD5E1] dark:border-[#1E293B] opacity-70'
                    }`}
                  >
                    <div className="relative aspect-[16/9] bg-[#E2E8F0] dark:bg-[#1E293B]">
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {slide.badge && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white text-[10px] font-semibold">
                          {slide.badge}
                        </span>
                      )}
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#0F172A]/75 text-white text-[10px] font-mono-num">
                        #{slide.sortOrder}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <div>
                        <p className="font-semibold truncate">{slide.title}</p>
                        {slide.subtitle && (
                          <p className="text-[#64748B] line-clamp-1">{slide.subtitle}</p>
                        )}
                        {slide.productBarcode && (
                          <p className="font-mono-num text-[10px] text-[#1D4ED8] dark:text-[#60A5FA]">
                            Links to barcode {slide.productBarcode}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(slide)}
                            className="inline-flex items-center gap-1 font-medium text-[#334155] dark:text-[#CBD5E1] hover:text-[#1E40AF] cursor-pointer"
                          >
                            {slide.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            {slide.active ? 'Live' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(slide.id);
                              setTitle(slide.title);
                              setSubtitle(slide.subtitle || '');
                              setBadge(slide.badge || '');
                              setImageUrl(slide.imageUrl);
                              setProductBarcode(slide.productBarcode || '');
                              setSortOrder(String(slide.sortOrder));
                              setActive(slide.active);
                            }}
                            className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(slide)}
                          aria-label={`Delete slide ${slide.title}`}
                          className="text-rose-600 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
