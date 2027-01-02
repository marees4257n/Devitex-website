import { useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react';
import {
  compressImageFileForUpload,
  estimateDataUrlBytes,
  formatBytes,
} from '../utils/imageUpload';

interface AdminImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  sizeHint: string;
  maxWidth: number;
  maxHeight: number;
  aspectClass?: string;
  onError?: (msg: string) => void;
}

export function AdminImageUploadField({
  label,
  value,
  onChange,
  sizeHint,
  maxWidth,
  maxHeight,
  aspectClass = 'aspect-[4/3]',
  onError,
}: AdminImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [metaText, setMetaText] = useState('');
  const [localError, setLocalError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setLocalError('');
    try {
      const result = await compressImageFileForUpload(file, {
        maxWidth,
        maxHeight,
        initialQuality: 0.82,
      });
      onChange(result.dataUrl);
      setMetaText(`${result.width}×${result.height} px · ${formatBytes(result.sizeBytes)}`);
      setShowUrlInput(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not process image.';
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const isDataUrl = value.startsWith('data:image/');
  const displayMeta = metaText || (isDataUrl ? `Uploaded · ${formatBytes(estimateDataUrlBytes(value))}` : '');

  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-medium text-[#3B2228] dark:text-[#D8C8B8]">{label}</span>
        <span className="text-[11px] text-[#B8A2A6] dark:text-[#B8A2A6]">{sizeHint}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
      />

      {value ? (
        <div className="rounded-2xl border border-[#EAE1D6] dark:border-[#3B2228] bg-white dark:bg-[#100608] p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className={`w-full sm:w-32 ${aspectClass} rounded-lg overflow-hidden bg-[#F3ECE2] dark:bg-[#1B0C0F] shrink-0`}>
            <img
              src={value}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6] truncate">
              {displayMeta || 'External HTTPS image URL attached'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#1B0C0F] font-medium hover:border-[#6E1020] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {processing ? 'Optimizing…' : 'Change Image'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setMetaText('');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={processing}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="w-full rounded-2xl border-2 border-dashed border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#100608] hover:border-[#6E1020] hover:bg-[#F3ECE2]/40 dark:hover:bg-[#2E1A1E]/20 px-4 py-5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
        >
          <ImagePlus className="w-6 h-6 text-[#B8A2A6]" />
          <span className="font-medium text-[#3B2228] dark:text-[#EAE1D6]">
            {processing ? 'Compressing image…' : 'Click or drag image file to upload'}
          </span>
          <span className="text-[11px] text-[#B8A2A6]/90 dark:text-[#B8A2A6]">
            {sizeHint} · Auto-optimized for fast loading
          </span>
        </button>
      )}

      {localError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{localError}</p>}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowUrlInput((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] text-[#6C5A5E] hover:text-[#520B17] dark:hover:text-[#DFB15B] cursor-pointer"
        >
          <Link2 className="w-3 h-3" />
          {showUrlInput ? 'Hide image link input' : 'Or paste HTTPS image link'}
        </button>
      </div>

      {showUrlInput && (
        <input
          type="url"
          value={isDataUrl ? '' : value}
          onChange={(e) => {
            setMetaText('');
            onChange(e.target.value);
          }}
          placeholder="https://example.com/photo.jpg"
          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] text-xs"
        />
      )}
    </div>
  );
}
