import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Palette, Plus, Trash2, X } from 'lucide-react';
import type { ProductColorVariant } from '../types';
import {
  getColorVariantStock,
  isColorVariantAvailable,
  PRESET_SAREE_COLORS,
} from '../utils/commerce';
import { compressImageFileForUpload, formatBytes } from '../utils/imageUpload';

interface AdminColorVariantsEditorProps {
  variants: ProductColorVariant[];
  onChange: (next: ProductColorVariant[]) => void;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminColorVariantsEditor({
  variants,
  onChange,
  onNotify,
}: AdminColorVariantsEditorProps) {
  const [customName, setCustomName] = useState('');
  const [customHex, setCustomHex] = useState('#7F1D1D');
  const [customQty, setCustomQty] = useState<number>(5);
  const [customImageUrl, setCustomImageUrl] = useState<string>('');
  const [uploadingTarget, setUploadingTarget] = useState<number | 'custom' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingTargetRef = useRef<number | 'custom' | null>(null);

  const existingNames = new Set(variants.map((v) => v.name.trim().toLowerCase()));
  const availableCount = variants.filter(isColorVariantAvailable).length;
  const totalUnits = variants.reduce((sum, v) => sum + getColorVariantStock(v), 0);
  const uploadedPhotoCount = variants.filter((v) => Boolean(v.imageUrl && v.imageUrl.trim())).length;

  const triggerFilePicker = (target: number | 'custom') => {
    pendingTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (file?: File) => {
    const target = pendingTargetRef.current;
    if (!file || target === null) return;
    setUploadingTarget(target);
    try {
      const result = await compressImageFileForUpload(file, {
        maxWidth: 640,
        maxHeight: 480,
        initialQuality: 0.78,
        maxChars: 80000,
      });
      if (target === 'custom') {
        setCustomImageUrl(result.dataUrl);
      } else {
        handleUpdate(target, { imageUrl: result.dataUrl });
      }
      onNotify?.(`Color photo added (${formatBytes(result.sizeBytes)}).`, 'success');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Could not process color photo.',
        'error'
      );
    } finally {
      setUploadingTarget(null);
      pendingTargetRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddVariant = (name: string, hex: string, qty: number, imageUrl?: string) => {
    const cleanName = name.trim().slice(0, 40);
    if (!cleanName) {
      onNotify?.('Please enter a color name.', 'error');
      return;
    }
    if (variants.length >= 20) {
      onNotify?.('Maximum 20 colors per product.', 'error');
      return;
    }
    if (existingNames.has(cleanName.toLowerCase())) {
      onNotify?.(`${cleanName} is already added.`, 'info');
      return;
    }
    const safeQty = Math.max(0, Math.min(100000, Math.floor(Number(qty) || 0)));
    const newVariant: ProductColorVariant = {
      name: cleanName,
      hex: /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : '#1D4ED8',
      stockQty: safeQty,
      available: safeQty > 0,
      ...(imageUrl ? { imageUrl } : {}),
    };
    onChange([...variants, newVariant]);
  };

  const handleCustomAdd = () => {
    if (!customName.trim()) {
      onNotify?.('Enter a color name (e.g. Peacock Green).', 'error');
      return;
    }
    handleAddVariant(customName, customHex, customQty, customImageUrl || undefined);
    setCustomName('');
    setCustomQty(5);
    setCustomImageUrl('');
  };

  const handleUpdate = (idx: number, patch: Partial<ProductColorVariant>) => {
    onChange(
      variants.map((v, i) => {
        if (i !== idx) return v;
        const next = { ...v, ...patch };
        if (patch.stockQty !== undefined) {
          const safeQty = Math.max(0, Math.min(100000, Math.floor(Number(patch.stockQty) || 0)));
          next.stockQty = safeQty;
          if (safeQty === 0) {
            next.available = false;
          } else if (v.stockQty === 0 && v.available === false) {
            next.available = true;
          }
        }
        return next;
      })
    );
  };

  const handleRemove = (idx: number) => {
    onChange(variants.filter((_, i) => i !== idx));
  };

  return (
    <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/80 dark:bg-[#020617]/50 space-y-3.5 text-xs">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Color Options &amp; Per-Color Stock
          </span>
          <span className="text-[11px] text-[#64748B]">(Optional)</span>
        </div>
        {variants.length > 0 && (
          <span className="font-mono-num text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            {availableCount}/{variants.length} available · Total {totalUnits} pcs
          </span>
        )}
      </div>

      {/* Quick Preset Saree Color Chips */}
      <div className="space-y-1.5">
        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          Quick add saree colors:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_SAREE_COLORS.map((preset) => {
            const added = existingNames.has(preset.name.toLowerCase());
            return (
              <button
                key={preset.name}
                type="button"
                disabled={added}
                onClick={() => handleAddVariant(preset.name, preset.hex, 5)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                  added
                    ? 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#1E293B]/60 text-[#94A3B8] cursor-default'
                    : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#E2E8F0] hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: preset.hex }}
                />
                <span>{preset.name}</span>
                {added && <span className="text-[10px]">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Color Add Row */}
      <div className="grid grid-cols-[auto_auto_1fr_72px_auto] gap-2 items-center pt-1">
        <input
          type="color"
          aria-label="Pick custom color"
          value={customHex}
          onChange={(e) => setCustomHex(e.target.value)}
          className="w-9 h-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white p-0.5 cursor-pointer"
        />
        {customImageUrl ? (
          <div className="relative w-9 h-9 shrink-0">
            <button
              type="button"
              onClick={() => triggerFilePicker('custom')}
              title="Replace color photo"
              className="w-9 h-9 rounded-lg overflow-hidden border border-[#1D4ED8]/50 cursor-pointer block"
            >
              <img src={customImageUrl} alt="New color preview" className="w-full h-full object-cover" />
            </button>
            <button
              type="button"
              onClick={() => setCustomImageUrl('')}
              aria-label="Remove new color photo"
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploadingTarget === 'custom'}
            onClick={() => triggerFilePicker('custom')}
            title="Upload photo for this color"
            aria-label="Upload photo for new color"
            className="w-9 h-9 rounded-lg border border-dashed border-[#94A3B8] dark:border-[#475569] bg-white dark:bg-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#64748B] flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            {uploadingTarget === 'custom' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
          </button>
        )}
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleCustomAdd();
            }
          }}
          placeholder="Custom color name (e.g. Temple Gold)"
          maxLength={40}
          className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]"
        />
        <input
          type="number"
          min={0}
          max={100000}
          value={customQty}
          onChange={(e) => setCustomQty(Math.max(0, Number(e.target.value) || 0))}
          aria-label="Initial stock quantity for color"
          placeholder="Qty"
          className="w-full px-2 py-2 text-xs font-mono-num text-right rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]"
        />
        <button
          type="button"
          onClick={handleCustomAdd}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0F172A] dark:bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {/* Added Colors List */}
      {variants.length > 0 ? (
        <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
          {variants.map((variant, idx) => {
            const avail = isColorVariantAvailable(variant);
            const hasPhoto = Boolean(variant.imageUrl && variant.imageUrl.trim());
            const isBusy = uploadingTarget === idx;
            return (
              <div
                key={`${variant.name}_${idx}`}
                className={`flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl border transition-colors ${
                  avail
                    ? 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155]'
                    : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                }`}
              >
                <input
                  type="color"
                  aria-label={`Color swatch for ${variant.name}`}
                  value={variant.hex}
                  onChange={(e) => handleUpdate(idx, { hex: e.target.value.toUpperCase() })}
                  className="w-7 h-7 rounded-md border border-black/15 bg-white p-0.5 cursor-pointer shrink-0"
                />

                {/* Small per-color product image upload icon / thumbnail */}
                {hasPhoto ? (
                  <div className="relative w-7 h-7 shrink-0">
                    <button
                      type="button"
                      onClick={() => triggerFilePicker(idx)}
                      title={`Replace photo for ${variant.name}`}
                      aria-label={`Replace photo for ${variant.name}`}
                      className="w-7 h-7 rounded-md overflow-hidden border border-[#1D4ED8]/50 block cursor-pointer"
                    >
                      <img
                        src={variant.imageUrl}
                        alt={`${variant.name} preview`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(idx, { imageUrl: '' })}
                      aria-label={`Remove photo for ${variant.name}`}
                      title="Remove color photo"
                      className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => triggerFilePicker(idx)}
                    title={`Upload photo for ${variant.name}`}
                    aria-label={`Upload photo for ${variant.name}`}
                    className="w-7 h-7 rounded-md border border-dashed border-[#94A3B8] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#020617] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[#64748B] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                <input
                  type="text"
                  value={variant.name}
                  maxLength={40}
                  onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                  aria-label="Color name"
                  className="min-w-[100px] flex-1 px-2 py-1 text-xs font-medium rounded-md bg-transparent border border-transparent hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-white dark:focus:bg-[#020617]"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] text-[#64748B]">Qty:</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={variant.stockQty}
                    aria-label={`Stock quantity for ${variant.name}`}
                    onChange={(e) => handleUpdate(idx, { stockQty: Number(e.target.value) })}
                    className="w-16 px-2 py-1 text-xs font-mono-num text-right rounded-md bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate(idx, {
                      available: !avail,
                      stockQty: !avail && variant.stockQty === 0 ? 1 : variant.stockQty,
                    })
                  }
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                    avail
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {avail ? 'Available' : 'Not Available'}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={`Remove ${variant.name}`}
                  className="p-1.5 rounded-md text-[#94A3B8] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Tap the small photo icon beside any color to upload its product photo ({uploadedPhotoCount}/{variants.length} photos added). Customers see that photo smoothly animate when they pick the color.
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          No color options added yet. Tap any preset color above or add a custom color with its saree quantity and optional photo.
        </p>
      )}
    </div>
  );
}
