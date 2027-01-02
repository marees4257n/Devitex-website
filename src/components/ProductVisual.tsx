import { useEffect, useRef, useState } from 'react';
import { CATEGORY_MAP, resolveProductDefaultImage } from '../data/pdfCatalog';
import type { Product } from '../types';

interface ProductVisualProps {
  product: Product;
  className?: string;
  forcePhoto?: boolean;
  imageUrlOverride?: string;
  transitionKey?: string;
  colorTintHex?: string;
}

const SWATCH_PALETTES = [
  'from-[#4A1220] via-[#6B1D2E] to-[#3A0E19]', // Temple Maroon Silk
  'from-[#1E2E2B] via-[#27403B] to-[#13201E]', // Peacock Forest Emerald
  'from-[#2D1F2F] via-[#452B49] to-[#1F1421]', // Royal Aubergine Zari
  'from-[#3E2A1E] via-[#5C3D28] to-[#2B1C13]', // Raw Tussar Bronze
  'from-[#1D2533] via-[#27344A] to-[#141A24]', // Midnight Indigo Handloom
  'from-[#4D2922] via-[#6D382B] to-[#341B15]', // Terracotta Kanchipuram
  'from-[#3D311E] via-[#5A4728] to-[#282013]', // Antique Mustard Gold
  'from-[#2A1D1F] via-[#44282C] to-[#1B1214]', // Deep Mulberry Velvet
];

function hashBarcode(barcode: string): number {
  let hash = 0;
  for (let i = 0; i < barcode.length; i += 1) {
    hash = (hash * 31 + barcode.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function isBundledCategoryImage(url: string): boolean {
  return url.startsWith('/src/assets/images/cat_') || url.startsWith('/src/assets/images/var_');
}

export function ProductVisual({
  product,
  className = 'aspect-[4/3]',
  forcePhoto = false,
  imageUrlOverride,
  transitionKey,
  colorTintHex,
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const prevKeyRef = useRef<string | undefined>(transitionKey);
  const cat = CATEGORY_MAP.get(product.category);
  const overrideSrc = (imageUrlOverride || '').trim();
  const productImg = (product.imageUrl || '').trim();
  const resolvedDefault = resolveProductDefaultImage(product.name, product.category, product.barcode);
  const src =
    overrideSrc ||
    (productImg && !isBundledCategoryImage(productImg) ? productImg : resolvedDefault);
  const allowPhoto = Boolean(forcePhoto || product.featured || product.isOverride);
  const hasCustomPhoto = Boolean(overrideSrc || productImg || resolvedDefault);
  const showPhoto = Boolean(
    src && !imgFailed && (hasCustomPhoto || (allowPhoto && cat?.hasPhoto))
  );

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  useEffect(() => {
    if (prevKeyRef.current !== transitionKey) {
      prevKeyRef.current = transitionKey;
      setShouldAnimate(true);
    }
  }, [transitionKey]);

  const animClass = shouldAnimate ? 'animate-color-swap' : '';

  if (showPhoto) {
    return (
      <div className={`relative overflow-hidden bg-[#F3EDE4] dark:bg-[#201918] ${className}`}>
        <img
          key={transitionKey || src}
          src={src}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${animClass}`}
          loading="lazy"
        />
        {colorTintHex && !overrideSrc && (
          <div
            aria-hidden="true"
            style={{ backgroundColor: colorTintHex }}
            className="pointer-events-none absolute inset-0 opacity-28 mix-blend-color transition-colors duration-300"
          />
        )}
      </div>
    );
  }

  const hash = hashBarcode(product.barcode);
  const gradient = SWATCH_PALETTES[hash % SWATCH_PALETTES.length];
  const patternId = `weave_${product.barcode}_${hash % 97}`;

  return (
    <div
      key={transitionKey || undefined}
      style={
        colorTintHex
          ? {
              background: `linear-gradient(135deg, ${colorTintHex} 0%, ${colorTintHex}CC 52%, #0F172A 100%)`,
            }
          : undefined
      }
      className={`relative overflow-hidden bg-gradient-to-br ${gradient} flex flex-col justify-between p-5 text-[#FAF7F2] ${
        transitionKey ? 'animate-color-swap' : ''
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 150"
        className="absolute inset-0 w-full h-full opacity-[0.13] pointer-events-none"
        preserveAspectRatio="none"
      >
        <defs>
          {hash % 3 === 0 ? (
            <pattern id={patternId} width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M0 9h18M9 0v18" stroke="#E5CC95" strokeWidth="0.7" />
              <circle cx="9" cy="9" r="1.2" fill="#E5CC95" />
            </pattern>
          ) : hash % 3 === 1 ? (
            <pattern id={patternId} width="22" height="22" patternUnits="userSpaceOnUse">
              <path d="M11 1L21 11L11 21L1 11Z" fill="none" stroke="#E5CC95" strokeWidth="0.75" />
              <circle cx="11" cy="11" r="1.4" fill="#E5CC95" />
            </pattern>
          ) : (
            <pattern id={patternId} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M0 20L20 0M-5 5L5 -5M15 25L25 15" stroke="#E5CC95" strokeWidth="0.6" />
            </pattern>
          )}
        </defs>
        <rect width="200" height="150" fill={`url(#${patternId})`} />
      </svg>

      {/* Delicate double zari border motif along bottom hem */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-2 h-px bg-gradient-to-r from-transparent via-[#D6B77A]/65 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#C4A265]/25 via-[#E5CC95]/75 to-[#C4A265]/25"
      />

      <div className="relative flex items-center justify-between gap-2 text-[11px] text-[#E6CFA0]/90">
        <span className="font-mono-num tracking-wider">{product.barcode}</span>
        <span className="truncate">{cat?.label}</span>
      </div>

      <div className="relative space-y-1">
        <p className="font-display text-2xl font-semibold leading-tight text-[#FAF7F2] line-clamp-2">
          {product.name}
        </p>
        <p className="text-[11px] tracking-wide text-[#E6CFA0]/75">DEVITEX Archive</p>
      </div>
    </div>
  );
}
