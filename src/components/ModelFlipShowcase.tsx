import { useState } from 'react';
import { RefreshCw, Rotate3d } from 'lucide-react';
import { resolveProductModelImage } from '../data/pdfCatalog';
import type { Product, ProductColorVariant } from '../types';
import { resolveVariantTintOverlay } from '../utils/saree360';
import { ProductVisual } from './ProductVisual';

interface ModelFlipShowcaseProps {
  product: Product;
  selectedVariant?: ProductColorVariant;
  isSaree?: boolean;
  onOpenProduct: () => void;
  onOpen360?: () => void;
  className?: string;
  showDualThumbnail?: boolean;
}

/**
 * Dual Saree + Model 3D Flip Showcase for every product card & lookbook view.
 * Front face shows the garment/saree studio photo; back face flips smoothly in 3D
 * to reveal the color-matched model character wearing the selected shade.
 */
export function ModelFlipShowcase({
  product,
  selectedVariant,
  isSaree = false,
  onOpenProduct,
  onOpen360,
  className = 'aspect-[4/3]',
  showDualThumbnail = true,
}: ModelFlipShowcaseProps) {
  const [flipped, setFlipped] = useState(false);

  const activeColorPhoto = selectedVariant?.imageUrl?.trim() || undefined;
  const modelImage = resolveProductModelImage(
    product.name,
    product.category,
    selectedVariant?.name
  );
  const tintOverlay = resolveVariantTintOverlay(selectedVariant?.name, selectedVariant?.hex);

  return (
    <div
      data-testid={`flip-showcase-${product.barcode}`}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ perspective: '1100px' }}
    >
      {/* 3D Flipping Stage */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative w-full h-full will-change-transform"
      >
        {/* Front Face: Folded Saree / Garment Studio Photo */}
        <button
          type="button"
          onClick={onOpenProduct}
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          aria-label={`View ${product.name} product photo details`}
          className="absolute inset-0 w-full h-full text-left block overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1020] cursor-pointer"
        >
          <ProductVisual
            product={product}
            imageUrlOverride={activeColorPhoto}
            transitionKey={selectedVariant ? `${product.id}_${selectedVariant.name}` : undefined}
            colorTintHex={selectedVariant && !activeColorPhoto ? selectedVariant.hex : undefined}
            className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Back Face: Color-Synced Model / Character Look */}
        <button
          type="button"
          onClick={onOpen360 || onOpenProduct}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          aria-label={`View ${product.name} model look in ${selectedVariant?.name || 'default color'}`}
          className="absolute inset-0 w-full h-full block overflow-hidden bg-[#F4F3F0] dark:bg-[#0F172A] cursor-pointer"
        >
          <img
            src={modelImage}
            alt={`${product.name} model view (${selectedVariant?.name || 'default'})`}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          {tintOverlay.tintHex && (
            <div
              aria-hidden="true"
              style={{
                backgroundColor: tintOverlay.tintHex,
                opacity: tintOverlay.opacity,
              }}
              className="pointer-events-none absolute inset-0 mix-blend-color transition-all duration-300"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/62 via-transparent to-transparent"
          />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#0F172A]/78 text-white text-[10px] font-semibold backdrop-blur-sm border border-white/20">
            Model · {selectedVariant?.name || 'Look'}
          </span>
        </button>
      </div>

      {/* Dual Preview PiP Corner Bubble (shows Model img when on Saree face, Saree img when on Model face) */}
      {showDualThumbnail && (
        <button
          type="button"
          data-testid={`flip-toggle-${product.barcode}`}
          onClick={(e) => {
            e.stopPropagation();
            setFlipped((f) => !f);
          }}
          aria-pressed={flipped}
          aria-label={flipped ? `Flip back to ${product.name} product photo` : `Flip to ${product.name} model view`}
          title={flipped ? 'Show product photo' : '3D Flip to Model view'}
          className="group/pip absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 p-1 pr-2 rounded-full bg-[#0F172A]/82 hover:bg-[#6E1020] text-white border border-white/30 backdrop-blur-sm shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="relative w-7 h-7 rounded-full overflow-hidden border border-white/60 shrink-0 bg-white">
            <img
              src={flipped ? activeColorPhoto || product.imageUrl?.trim() || modelImage : modelImage}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${flipped ? '' : 'object-top'}`}
            />
            {!flipped && tintOverlay.tintHex && (
              <span
                aria-hidden="true"
                style={{
                  backgroundColor: tintOverlay.tintHex,
                  opacity: tintOverlay.opacity,
                }}
                className="absolute inset-0 mix-blend-color"
              />
            )}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide whitespace-nowrap">
            <RefreshCw className={`w-2.5 h-2.5 transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`} />
            <span>{flipped ? 'Item' : 'Model'}</span>
          </span>
        </button>
      )}

      {/* Quick 360° Button for Sarees (keeps top-right badge sleek & instant) */}
      {isSaree && onOpen360 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen360();
          }}
          aria-label={`Open 360 degree model view for ${product.name}`}
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#0F172A]/82 hover:bg-[#6E1020] text-white text-[10px] font-semibold backdrop-blur-sm border border-white/25 transition-colors cursor-pointer"
        >
          <Rotate3d className="w-3 h-3 text-sky-300" />
          <span>360°</span>
        </button>
      )}

      {/* Subtle 3D Flip badge for non-saree items too */}
      {!isSaree && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFlipped((f) => !f);
          }}
          aria-label={`3D flip ${product.name} preview`}
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#0F172A]/78 hover:bg-[#6E1020] text-white text-[10px] font-semibold backdrop-blur-sm border border-white/20 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-2.5 h-2.5 transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`} />
          <span>3D</span>
        </button>
      )}
    </div>
  );
}
