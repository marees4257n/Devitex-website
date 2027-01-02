import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Palette, Plus, Ruler, Trash2, X } from 'lucide-react';
import type { CategoryId, ProductColorVariant } from '../types';
import {
  getColorVariantStock,
  getPresetSizesForCategory,
  isColorVariantAvailable,
  normalizeSizes,
  PRESET_SAREE_COLORS,
  supportsProductSizes,
} from '../utils/commerce';
import { compressImageFileForUpload, formatBytes } from '../utils/imageUpload';

interface AdminColorVariantsEditorProps {
  category: CategoryId;
  variants: ProductColorVariant[];
  productSizes?: string[];
  onChange: (next: ProductColorVariant[]) => void;
  onProductSizesChange?: (nextSizes: string[]) => void;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

function formatSizeBadgeLabel(sizes?: string[]): string {
  if (!sizes || sizes.length === 0) return 'Size';
  if (sizes.length === 1) return sizes[0];
  if (sizes.length === 2) return `${sizes[0]}, ${sizes[1]}`;
  return `${sizes[0]}–${sizes[sizes.length - 1]} (${sizes.length})`;
}

export function AdminColorVariantsEditor({
  category,
  variants,
  productSizes = [],
  onChange,
  onProductSizesChange,
  onNotify,
}: AdminColorVariantsEditorProps) {
  const [customName, setCustomName] = useState('');
  const [customHex, setCustomHex] = useState('#7F1D1D');
  const [customQty, setCustomQty] = useState<number>(5);
  const [customImageUrl, setCustomImageUrl] = useState<string>('');
  const [customSizes, setCustomSizes] = useState<string[]>([]);
  const [openSizeTarget, setOpenSizeTarget] = useState<number | 'custom' | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<number | 'custom' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingTargetRef = useRef<number | 'custom' | null>(null);
  const popoverRootRef = useRef<HTMLDivElement>(null);

  const showSizeOptions = supportsProductSizes(category);
  const presetSizes = getPresetSizesForCategory(category);
  const cleanProductSizes = normalizeSizes(productSizes);

  const existingNames = new Set(variants.map((v) => v.name.trim().toLowerCase()));
  const availableCount = variants.filter(isColorVariantAvailable).length;
  const totalUnits = variants.reduce((sum, v) => sum + getColorVariantStock(v), 0);
  const uploadedPhotoCount = variants.filter((v) => Boolean(v.imageUrl && v.imageUrl.trim())).length;

  useEffect(() => {
    if (openSizeTarget === null) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRootRef.current && !popoverRootRef.current.contains(e.target as Node)) {
        setOpenSizeTarget(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openSizeTarget]);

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

  const toggleSizeInList = (current: string[], size: string): string[] => {
    const exists = current.some((s) => s.toLowerCase() === size.toLowerCase());
    const next = exists
      ? current.filter((s) => s.toLowerCase() !== size.toLowerCase())
      : [...current, size];
    return normalizeSizes(next);
  };

  const handleToggleProductSize = (size: string) => {
    if (!onProductSizesChange) return;
    onProductSizesChange(toggleSizeInList(cleanProductSizes, size));
  };

  const handleAddVariant = (
    name: string,
    hex: string,
    qty: number,
    imageUrl?: string,
    sizes?: string[]
  ) => {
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
    const resolvedSizes = showSizeOptions
      ? normalizeSizes(sizes && sizes.length > 0 ? sizes : cleanProductSizes)
      : [];
    const newVariant: ProductColorVariant = {
      name: cleanName,
      hex: /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : '#6E1020',
      stockQty: safeQty,
      available: safeQty > 0,
      ...(imageUrl ? { imageUrl } : {}),
      ...(resolvedSizes.length > 0 ? { sizes: resolvedSizes } : {}),
    };
    onChange([...variants, newVariant]);
  };

  const handleCustomAdd = () => {
    if (!customName.trim()) {
      onNotify?.('Enter a color name (e.g. Peacock Green).', 'error');
      return;
    }
    handleAddVariant(
      customName,
      customHex,
      customQty,
      customImageUrl || undefined,
      customSizes
    );
    setCustomName('');
    setCustomQty(5);
    setCustomImageUrl('');
    setCustomSizes([]);
    setOpenSizeTarget(null);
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
    if (openSizeTarget === idx) setOpenSizeTarget(null);
    onChange(variants.filter((_, i) => i !== idx));
  };

  const renderSizePopover = (
    selectedSizes: string[],
    onToggle: (size: string) => void,
    onClear: () => void,
    title: string
  ) => (
    <div
      role="dialog"
      aria-label={title}
      className="absolute left-0 top-full mt-1.5 z-40 w-60 p-3 rounded-xl border border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] shadow-xl space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#1B0C0F] dark:text-[#FAF7F2] truncate">
          {title}
        </span>
        <button
          type="button"
          onClick={() => setOpenSizeTarget(null)}
          aria-label="Close size picker"
          className="text-[#6C5A5E] hover:text-[#1B0C0F] dark:hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presetSizes.map((sz) => {
          const active = selectedSizes.some((s) => s.toLowerCase() === sz.toLowerCase());
          return (
            <button
              key={sz}
              type="button"
              onClick={() => onToggle(sz)}
              aria-pressed={active}
              className={`min-w-[36px] px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#6E1020] border-[#6E1020] text-white'
                  : 'bg-[#FAF7F2] dark:bg-[#100608] border-[#D8C8B8] dark:border-[#3B2228] text-[#3B2228] dark:text-[#D8C8B8] hover:border-[#6E1020]'
              }`}
            >
              {sz}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F3ECE2] dark:border-[#2E1A1E]">
        <button
          type="button"
          onClick={onClear}
          className="text-[10px] font-medium text-[#6C5A5E] hover:text-rose-600 cursor-pointer"
        >
          Clear sizes
        </button>
        <button
          type="button"
          onClick={() => setOpenSizeTarget(null)}
          className="px-2.5 py-1 rounded-md bg-[#1B0C0F] dark:bg-[#9E2438] text-white text-[10px] font-semibold cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );

  return (
    <div
      ref={popoverRootRef}
      className="p-4 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FAF7F2]/80 dark:bg-[#100608]/50 space-y-3.5 text-xs"
    >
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
          <Palette className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B]" />
          <span className="font-semibold text-[#1B0C0F] dark:text-[#FAF7F2]">
            {showSizeOptions ? 'Colors, Sizes & Stock' : 'Color Options & Per-Color Stock'}
          </span>
          <span className="text-[11px] text-[#6C5A5E]">(Optional)</span>
        </div>
        {variants.length > 0 && (
          <span className="font-mono-num text-[11px] font-semibold text-[#6E1020] dark:text-[#DFB15B]">
            {availableCount}/{variants.length} available · Total {totalUnits} pcs
          </span>
        )}
      </div>

      {/* Default Product Sizes Quick-Picker (shown for non-saree categories only) */}
      {showSizeOptions && onProductSizesChange && (
        <div className="p-3 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B0C0F] dark:text-[#FAF7F2]">
              <Ruler className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B]" />
              Available Sizes
            </span>
            {cleanProductSizes.length > 0 ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono-num text-[#6E1020] dark:text-[#DFB15B]">
                  {cleanProductSizes.join(', ')}
                </span>
                <button
                  type="button"
                  onClick={() => onProductSizesChange([])}
                  className="text-[10px] text-[#6C5A5E] hover:text-rose-600 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            ) : (
              <span className="text-[11px] text-[#6C5A5E]">Tap sizes to enable on storefront</span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presetSizes.map((sz) => {
              const active = cleanProductSizes.some((s) => s.toLowerCase() === sz.toLowerCase());
              return (
                <button
                  key={`prod-sz-${sz}`}
                  type="button"
                  onClick={() => handleToggleProductSize(sz)}
                  aria-pressed={active}
                  className={`min-w-[38px] px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B0C0F] dark:bg-[#9E2438] border-[#1B0C0F] dark:border-[#9E2438] text-white'
                      : 'bg-[#FAF7F2] dark:bg-[#100608] border-[#D8C8B8] dark:border-[#3B2228] text-[#3B2228] dark:text-[#D8C8B8] hover:border-[#6E1020] hover:text-[#6E1020]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Preset Color Chips */}
      <div className="space-y-1.5">
        <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6]">
          {showSizeOptions ? 'Quick add colors:' : 'Quick add saree colors:'}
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
                    ? 'border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#F3ECE2] dark:bg-[#2E1A1E]/60 text-[#B8A2A6] cursor-default'
                    : 'border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] text-[#3B2228] dark:text-[#EAE1D6] hover:border-[#6E1020] hover:text-[#6E1020] cursor-pointer'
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

      {/* Custom Color Add Row (with Size Picker right beside the image upload icon!) */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center pt-1">
        <input
          type="color"
          aria-label="Pick custom color"
          value={customHex}
          onChange={(e) => setCustomHex(e.target.value)}
          className="w-9 h-9 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] bg-white p-0.5 cursor-pointer shrink-0"
        />
        {customImageUrl ? (
          <div className="relative w-9 h-9 shrink-0">
            <button
              type="button"
              onClick={() => triggerFilePicker('custom')}
              title="Replace color photo"
              className="w-9 h-9 rounded-lg overflow-hidden border border-[#6E1020]/50 cursor-pointer block"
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
            className="w-9 h-9 rounded-lg border border-dashed border-[#B8A2A6] dark:border-[#544045] bg-white dark:bg-[#1B0C0F] hover:border-[#6E1020] hover:text-[#6E1020] text-[#6C5A5E] flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            {uploadingTarget === 'custom' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
          </button>
        )}

        {/* Size picker directly beside the image upload icon (non-saree categories only) */}
        {showSizeOptions && (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() =>
                setOpenSizeTarget((prev) => (prev === 'custom' ? null : 'custom'))
              }
              aria-expanded={openSizeTarget === 'custom'}
              aria-label="Select sizes for new color"
              title="Select sizes for this color"
              className={`h-9 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                customSizes.length > 0
                  ? 'border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/30 text-[#6E1020] dark:text-[#C4933F]'
                  : 'border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] text-[#544045] dark:text-[#D8C8B8] hover:border-[#6E1020]'
              }`}
            >
              <Ruler className="w-3.5 h-3.5 shrink-0" />
              <span>{formatSizeBadgeLabel(customSizes)}</span>
            </button>
            {openSizeTarget === 'custom' &&
              renderSizePopover(
                customSizes,
                (sz) => setCustomSizes((prev) => toggleSizeInList(prev, sz)),
                () => setCustomSizes([]),
                'Sizes for new color'
              )}
          </div>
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
          placeholder="Color name (e.g. Navy Blue)"
          maxLength={40}
          className="min-w-[120px] flex-1 px-3 py-2 text-xs rounded-lg bg-white dark:bg-[#1B0C0F] border border-[#D8C8B8] dark:border-[#3B2228]"
        />
        <input
          type="number"
          min={0}
          max={100000}
          value={customQty}
          onChange={(e) => setCustomQty(Math.max(0, Number(e.target.value) || 0))}
          aria-label="Initial stock quantity for color"
          placeholder="Qty"
          className="w-16 px-2 py-2 text-xs font-mono-num text-right rounded-lg bg-white dark:bg-[#1B0C0F] border border-[#D8C8B8] dark:border-[#3B2228] shrink-0"
        />
        <button
          type="button"
          onClick={handleCustomAdd}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1B0C0F] dark:bg-[#9E2438] hover:bg-[#6E1020] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>

      {/* Added Colors List */}
      {variants.length > 0 ? (
        <div className="space-y-2 pt-2 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
          {variants.map((variant, idx) => {
            const avail = isColorVariantAvailable(variant);
            const hasPhoto = Boolean(variant.imageUrl && variant.imageUrl.trim());
            const isBusy = uploadingTarget === idx;
            const rowSizes = variant.sizes || [];
            return (
              <div
                key={`${variant.name}_${idx}`}
                className={`flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl border transition-colors ${
                  avail
                    ? 'bg-white dark:bg-[#1B0C0F] border-[#EAE1D6] dark:border-[#3B2228]'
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
                      className="w-7 h-7 rounded-md overflow-hidden border border-[#6E1020]/50 block cursor-pointer"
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
                    className="w-7 h-7 rounded-md border border-dashed border-[#B8A2A6] dark:border-[#544045] bg-[#FAF7F2] dark:bg-[#100608] hover:border-[#6E1020] hover:text-[#6E1020] text-[#6C5A5E] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                {/* Per-color Size Picker directly beside the image upload icon */}
                {showSizeOptions && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenSizeTarget((prev) => (prev === idx ? null : idx))}
                      aria-expanded={openSizeTarget === idx}
                      aria-label={`Select sizes for ${variant.name}`}
                      title={
                        rowSizes.length > 0
                          ? `Sizes: ${rowSizes.join(', ')}`
                          : 'Pick sizes for this color'
                      }
                      className={`h-7 px-2 rounded-md border text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                        rowSizes.length > 0
                          ? 'border-[#6E1020]/60 bg-[#FAF5EE] dark:bg-[#3B0A13]/30 text-[#6E1020] dark:text-[#C4933F]'
                          : 'border-[#D8C8B8] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#100608] text-[#544045] dark:text-[#D8C8B8] hover:border-[#6E1020]'
                      }`}
                    >
                      <Ruler className="w-3 h-3 shrink-0" />
                      <span>{formatSizeBadgeLabel(rowSizes)}</span>
                    </button>
                    {openSizeTarget === idx &&
                      renderSizePopover(
                        rowSizes,
                        (sz) => handleUpdate(idx, { sizes: toggleSizeInList(rowSizes, sz) }),
                        () => handleUpdate(idx, { sizes: [] }),
                        `Sizes · ${variant.name}`
                      )}
                  </div>
                )}

                <input
                  type="text"
                  value={variant.name}
                  maxLength={40}
                  onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                  aria-label="Color name"
                  className="min-w-[88px] flex-1 px-2 py-1 text-xs font-medium rounded-md bg-transparent border border-transparent hover:border-[#D8C8B8] focus:border-[#6E1020] focus:bg-white dark:focus:bg-[#100608]"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] text-[#6C5A5E]">Qty:</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={variant.stockQty}
                    aria-label={`Stock quantity for ${variant.name}`}
                    onChange={(e) => handleUpdate(idx, { stockQty: Number(e.target.value) })}
                    className="w-14 px-2 py-1 text-xs font-mono-num text-right rounded-md bg-[#FAF7F2] dark:bg-[#100608] border border-[#D8C8B8] dark:border-[#3B2228]"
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
                  className="p-1.5 rounded-md text-[#B8A2A6] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
          <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6]">
            {showSizeOptions
              ? `Tap the photo icon to upload a color image (${uploadedPhotoCount}/${variants.length} added) and the Size button right beside it to choose available sizes for tops, leggings, blouses, or innerwear.`
              : `Tap the small photo icon beside any color to upload its product photo (${uploadedPhotoCount}/${variants.length} photos added). Customers see that photo smoothly animate when they pick the color.`}
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6]">
          {showSizeOptions
            ? 'Select sizes above for the whole product, or add colors with their photo and per-color sizes.'
            : 'No color options added yet. Tap any preset color above or add a custom color with its saree quantity and optional photo.'}
        </p>
      )}
    </div>
  );
}
