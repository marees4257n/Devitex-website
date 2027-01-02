import { useMemo, useState } from 'react';
import { CalendarClock, Eye, EyeOff, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { deletePromoSlide, savePromoSlide, saveStoreSettings } from '../lib/storeService';
import type { Product, PromoSlide, StoreSettings } from '../types';
import { isValidAdminImageUrl } from '../utils/imageUpload';
import {
  formatPromoScheduleLabel,
  fromDateTimeLocalInput,
  getPromoSlideStatus,
  toDateTimeLocalInput,
} from '../utils/promoSchedule';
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
  const [startAtLocal, setStartAtLocal] = useState('');
  const [endAtLocal, setEndAtLocal] = useState('');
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
    setStartAtLocal('');
    setEndAtLocal('');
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
    const startAtIso = fromDateTimeLocalInput(startAtLocal);
    const endAtIso = fromDateTimeLocalInput(endAtLocal);
    if (startAtIso && endAtIso && Date.parse(endAtIso) <= Date.parse(startAtIso)) {
      onNotify('End date & time must be after the start date & time.', 'error');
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
        startAt: startAtIso,
        endAt: endAtIso,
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
        startAt: startAtIso,
        endAt: endAtIso,
      };
      const next = editingId
        ? promoSlides.map((s) => (s.id === editingId ? updatedSlide : s))
        : [...promoSlides, updatedSlide];
      onSlidesChanged(next.sort((a, b) => a.sortOrder - b.sortOrder));
      resetForm();
      const status = getPromoSlideStatus(updatedSlide);
      const notifyMsg = editingId
        ? 'Promo slide updated.'
        : status === 'scheduled'
        ? 'Promo slide scheduled! It will appear automatically at start time.'
        : 'Upcoming promo slide added to hero!';
      onNotify(notifyMsg, 'success');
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
        className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Hero Image Hover Title</h2>
            <p className="text-xs text-[#6C5A5E]">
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
            className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
          />
          <button
            type="submit"
            disabled={savingTitle}
            className="px-4 py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium cursor-pointer"
          >
            {savingTitle ? 'Saving…' : 'Save Hover Text'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2. Add / Edit Promo Slide Form */}
        <form
          onSubmit={handleSaveSlide}
          className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#6E1020]" />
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
              <span className="text-[11px] text-[#6C5A5E]">Quick-pick from catalog photos:</span>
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
                    className="px-2 py-1 rounded border border-[#EAE1D6] dark:border-[#3B2228] text-[10px] hover:border-[#6E1020] cursor-pointer"
                  >
                    {p.barcode}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block space-y-1">
            <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Headline Title *</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder="e.g. Festive Bridal Silk Launch"
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Subtitle / Teaser</span>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={180}
              placeholder="e.g. Dropping this Friday at showroom rates"
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Badge</span>
              <input
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                maxLength={32}
                placeholder="Upcoming"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Order</span>
              <input
                type="number"
                min={0}
                max={1000}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 font-mono-num rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Link Product Barcode (optional)</span>
            <input
              value={productBarcode}
              onChange={(e) => setProductBarcode(e.target.value)}
              placeholder="e.g. 5236"
              className="w-full px-3 py-2 font-mono-num rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
            />
          </label>

          <div className="p-3 rounded-xl border border-[#EAE1D6] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#100608] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#3B2228] dark:text-[#EAE1D6] inline-flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B]" />
                Schedule Display (Optional)
              </span>
              {(startAtLocal || endAtLocal) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartAtLocal('');
                    setEndAtLocal('');
                  }}
                  className="text-[10px] font-medium text-rose-600 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6]">Start Date &amp; Time</span>
              <input
                type="datetime-local"
                value={startAtLocal}
                onChange={(e) => setStartAtLocal(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#3B2228]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6]">End Date &amp; Time</span>
              <input
                type="datetime-local"
                value={endAtLocal}
                onChange={(e) => setEndAtLocal(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#3B2228]"
              />
            </label>
            <p className="text-[10px] text-[#6C5A5E] leading-snug">
              Leave blank to show anytime. When set, the banner auto-appears at start time and hides after end time.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-[#6E1020]"
            />
            <span>
              {startAtLocal || endAtLocal
                ? 'Enable slide (auto-shows during schedule)'
                : 'Publish immediately on homepage hero'}
            </span>
          </label>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={savingSlide}
              className="flex-1 py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white font-medium cursor-pointer"
            >
              {savingSlide ? 'Saving…' : editingId ? 'Update Slide' : 'Add to Hero Showcase'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 rounded-full border border-[#D8C8B8] dark:border-[#3B2228] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* 3. Live Preview & Slides List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-2">
            <p className="text-xs font-semibold text-[#6C5A5E] uppercase tracking-wide">
              Base Hero Slide (Always Included)
            </p>
            <div className="group relative aspect-[16/7] rounded-lg overflow-hidden bg-[#F3ECE2] dark:bg-[#100608]">
              <img
                src={defaultHeroImage}
                alt={hoverTitle}
                title={hoverTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#100608]/80 via-transparent to-transparent flex items-end p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C4933F]">
                  {hoverTitle}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#6E1020]" />
              Promotional & Upcoming Slides ({promoSlides.length})
            </h3>
            {promoSlides.length === 0 ? (
              <p className="text-xs text-[#6C5A5E] py-6 text-center">
                No extra promotional slides yet. Add an upcoming product image on the left to auto-rotate it in the homepage hero.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {promoSlides.map((slide) => {
                  const status = getPromoSlideStatus(slide);
                  const scheduleLabel = formatPromoScheduleLabel(slide);
                  const statusBadgeStyle =
                    status === 'live'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : status === 'scheduled'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : status === 'expired'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                  const statusText =
                    status === 'live'
                      ? 'Live'
                      : status === 'scheduled'
                      ? 'Scheduled'
                      : status === 'expired'
                      ? 'Expired'
                      : 'Hidden';
                  return (
                  <div
                    key={slide.id}
                    className={`rounded-2xl border overflow-hidden text-xs ${
                      status === 'live' || status === 'scheduled'
                        ? 'border-[#EAE1D6] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#100608]'
                        : 'border-dashed border-[#D8C8B8] dark:border-[#2E1A1E] opacity-75'
                    }`}
                  >
                    <div className="relative aspect-[16/9] bg-[#EAE1D6] dark:bg-[#2E1A1E]">
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold ${statusBadgeStyle}`}
                      >
                        {statusText}
                      </span>
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-[#1B0C0F]/75 text-white text-[10px] font-mono-num">
                        #{slide.sortOrder}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold truncate">{slide.title}</p>
                          {slide.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-[#6E1020]/10 text-[#6E1020] dark:bg-[#9E2438]/20 dark:text-[#C4933F] text-[10px] font-semibold">
                              {slide.badge}
                            </span>
                          )}
                        </div>
                        {slide.subtitle && (
                          <p className="text-[#6C5A5E] line-clamp-1">{slide.subtitle}</p>
                        )}
                        {scheduleLabel && (
                          <p className="inline-flex items-center gap-1 text-[10px] text-[#544045] dark:text-[#B8A2A6] pt-0.5">
                            <CalendarClock className="w-3 h-3 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                            <span className="truncate">{scheduleLabel}</span>
                          </p>
                        )}
                        {slide.productBarcode && (
                          <p className="font-mono-num text-[10px] text-[#6E1020] dark:text-[#DFB15B]">
                            Links to barcode {slide.productBarcode}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(slide)}
                            className="inline-flex items-center gap-1 font-medium text-[#3B2228] dark:text-[#D8C8B8] hover:text-[#520B17] cursor-pointer"
                          >
                            {slide.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            {slide.active ? statusText : 'Hidden'}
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
                              setStartAtLocal(toDateTimeLocalInput(slide.startAt));
                              setEndAtLocal(toDateTimeLocalInput(slide.endAt));
                            }}
                            className="text-[#6E1020] dark:text-[#DFB15B] font-medium hover:underline cursor-pointer"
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
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
