import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, Plus, ShoppingCart } from 'lucide-react';
import { buildStyledLooks, computeBundleTotals } from './noolamData';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';

interface TryTheLookSectionProps {
  products: Product[];
  wishlistIds: string[];
  onAddProduct: (product: Product, sourceEl?: HTMLElement | null) => void;
  onAddCustomAccessory: (item: { id: string; name: string; price: number; imageUrl: string }) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export function TryTheLookSection({
  products,
  wishlistIds,
  onAddProduct,
  onAddCustomAccessory,
  onToggleWishlist,
  onOpenProduct,
}: TryTheLookSectionProps) {
  const looks = useMemo(() => buildStyledLooks(products), [products]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [savedExtras, setSavedExtras] = useState<string[]>([]);
  const dragStartXRef = useRef<number | null>(null);

  const safeActive = activeIdx % looks.length;
  const activeLook = looks[safeActive] || looks[0];
  const bundle = computeBundleTotals(activeLook.pieces, 0.1);

  const goPrev = () => setActiveIdx((i) => (i - 1 + looks.length) % looks.length);
  const goNext = () => setActiveIdx((i) => (i + 1) % looks.length);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (dx <= -42) goNext();
    else if (dx >= 42) goPrev();
  };

  const toggleExtraHeart = (id: string) => {
    setSavedExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddFullLook = (btn: HTMLButtonElement) => {
    for (const piece of activeLook.pieces) {
      if (piece.product) {
        onAddProduct(piece.product, btn);
      } else {
        onAddCustomAccessory({
          id: piece.id,
          name: piece.name,
          price: piece.price,
          imageUrl: piece.imageUrl,
        });
      }
    }
  };

  // Compute relative circular distance from center (-3..+3)
  const getRelativeOffset = (idx: number) => {
    let diff = idx - safeActive;
    if (diff > looks.length / 2) diff -= looks.length;
    if (diff < -looks.length / 2) diff += looks.length;
    return diff;
  };

  return (
    <section
      id="try-the-look"
      className="relative scroll-mt-20 bg-white dark:bg-[#100608] border-t border-[#F0E8DC] dark:border-[#2B1319] overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_390px]">
        {/* Left Stage: Drag / Scroll 8 Full-Length Models */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="relative flex flex-col justify-between px-5 sm:px-10 pt-14 pb-8 select-none touch-pan-y overflow-hidden min-h-[580px] sm:min-h-[680px]"
        >
          {/* Heading */}
          <div className="relative z-10 space-y-2 max-w-md">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#7D655E] dark:text-[#D5BEAA] uppercase">
              <span className="w-7 h-px bg-[#C4933F]" aria-hidden="true" />
              <span>Styled Head to Toe</span>
            </p>
            <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] font-bold tracking-[-0.025em] leading-[1.0] text-[#14080B] dark:text-[#FAF5EE]">
              Try the <span className="text-[#6E1020] dark:text-[#E5B867]">Look.</span>
            </h2>
            <p className="text-sm text-[#6C5A5E] dark:text-[#C7B3B6]">
              Eight styled saree looks from our live catalog. Drag or tap a look to see every piece.
            </p>
          </div>

          {/* Model Carousel Stage */}
          <div className="relative flex-1 flex items-center justify-center my-4 min-h-[380px] sm:min-h-[450px]">
            {looks.map((look, idx) => {
              const offset = getRelativeOffset(idx);
              if (Math.abs(offset) > 3) return null;
              const isCenter = offset === 0;
              const abs = Math.abs(offset);
              const translateX = offset * 170;
              const scale = isCenter ? 1 : abs === 1 ? 0.8 : abs === 2 ? 0.65 : 0.52;
              const blurPx = isCenter ? 0 : abs === 1 ? 1.5 : abs === 2 ? 4 : 7;
              const opacity = isCenter ? 1 : abs === 1 ? 0.88 : abs === 2 ? 0.5 : 0.25;

              return (
                <motion.button
                  key={look.id}
                  type="button"
                  onClick={() => {
                    if (isCenter && look.pieces[0]?.product) {
                      onOpenProduct(look.pieces[0].product);
                    } else {
                      setActiveIdx(idx);
                    }
                  }}
                  animate={{
                    x: translateX,
                    scale,
                    opacity,
                    filter: `blur(${blurPx}px)`,
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                  style={{ zIndex: 10 - abs }}
                  aria-label={`Select look ${idx + 1}: ${look.shortTitle}`}
                  className="absolute w-[220px] sm:w-[270px] aspect-[3/4.6] rounded-2xl overflow-hidden cursor-pointer focus:outline-none"
                >
                  <img
                    src={look.modelImage}
                    alt={`${look.shortTitle} styled saree look`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-top transition-shadow duration-300 ${
                      isCenter
                        ? 'shadow-[0_26px_48px_-20px_rgba(38,9,15,0.4)]'
                        : ''
                    }`}
                  />
                </motion.button>
              );
            })}
          </div>

          {/* Bottom Stage Controls */}
          <div className="relative z-10 flex items-center justify-between gap-4 pt-2 border-t border-[#F0E8DC] dark:border-[#2B1319]">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous look"
              className="w-10 h-10 rounded-full border border-[#E2D6C5] dark:border-[#4A252E] text-[#1D0C10] dark:text-[#FAF5EE] hover:border-[#6E1020] hover:text-[#6E1020] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
              <div className="w-full max-w-[260px] h-0.5 bg-[#EFE6D8] dark:bg-[#3A1C24] rounded-full overflow-hidden">
                <motion.div
                  animate={{ width: `${((safeActive + 1) / looks.length) * 100}%` }}
                  transition={{ duration: 0.35 }}
                  className="h-full bg-[#6E1020] dark:bg-[#DFB15B]"
                />
              </div>
              <p className="text-[11px] font-medium text-[#6C5A5E] dark:text-[#C7B3B6] truncate tabular-nums">
                {activeLook.indexLabel} · {activeLook.shortTitle}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-[11px] text-[#8E7A7E]">• Scroll or drag</span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next look"
                className="w-10 h-10 rounded-full border border-[#E2D6C5] dark:border-[#4A252E] text-[#1D0C10] dark:text-[#FAF5EE] hover:border-[#6E1020] hover:text-[#6E1020] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: "In this look" item list + 10% bundle CTA */}
        <aside className="flex flex-col justify-between bg-[#FFFEFC] dark:bg-[#170A0E] border-t lg:border-t-0 lg:border-l border-[#ECE2D4] dark:border-[#2E151C] px-5 sm:px-6 py-7">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#160A0D] dark:text-[#FAF5EE] tracking-wide">
              In this look
            </h3>

            <div className="no-scrollbar divide-y divide-[#F0E8DC] dark:divide-[#2C141B] max-h-[450px] overflow-y-auto">
              {activeLook.pieces.map((piece, pIdx) => {
                const isWish = piece.product
                  ? wishlistIds.includes(piece.product.id)
                  : savedExtras.includes(piece.id);
                return (
                  <div
                    key={piece.id}
                    className="py-3 flex items-center gap-3 group"
                  >
                    <div className="relative w-14 h-16 rounded-lg overflow-hidden bg-[#FAF7F2] dark:bg-[#241016] border border-[#EDE3D5] dark:border-[#3A1C24] shrink-0">
                      <img
                        src={piece.imageUrl}
                        alt={piece.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute top-0.5 right-0.5 text-[9px] font-semibold text-[#4A252E] bg-white/90 px-1 rounded tabular-nums">
                        {pIdx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[9px] font-semibold tracking-[0.14em] text-[#8A7579] dark:text-[#BDA8AC] uppercase truncate">
                        {piece.kind}
                      </p>
                      <button
                        type="button"
                        onClick={() => piece.product && onOpenProduct(piece.product)}
                        className="text-left text-[13px] font-medium text-[#160A0D] dark:text-[#FAF5EE] hover:text-[#6E1020] dark:hover:text-[#DFB15B] line-clamp-2 leading-snug cursor-pointer"
                      >
                        {piece.name}
                      </button>
                      <p className="text-xs font-mono-num font-semibold text-[#5E4E52] dark:text-[#E5D3B3]">
                        {formatINR(piece.price)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Save ${piece.name} to wishlist`}
                        onClick={() =>
                          piece.product
                            ? onToggleWishlist(piece.product)
                            : toggleExtraHeart(piece.id)
                        }
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isWish
                            ? 'text-[#B91C3C] bg-[#FDF2F4]'
                            : 'text-[#8C6D73] hover:text-[#6E1020] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isWish ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Add ${piece.name} to bag`}
                        onClick={(e) => {
                          if (piece.product) {
                            onAddProduct(piece.product, e.currentTarget);
                          } else {
                            onAddCustomAccessory({
                              id: piece.id,
                              name: piece.name,
                              price: piece.price,
                              imageUrl: piece.imageUrl,
                            });
                          }
                        }}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#160A0D] dark:text-[#FAF5EE] hover:bg-[#6E1020] hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bundle Footer */}
          <div className="pt-4 mt-4 border-t border-[#ECE2D4] dark:border-[#2E151C] space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#160A0D] dark:text-[#FAF5EE]">
                  Complete the look
                </p>
                <p className="text-[11px] text-[#7D6A6E] dark:text-[#BDA8AC]">
                  Bundle all {activeLook.pieces.length} pieces · save 10%
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-[11px] line-through text-[#9A878B]">
                  {formatINR(bundle.rawTotal)}
                </p>
                <p className="text-lg font-bold text-[#160A0D] dark:text-[#DFB15B]">
                  {formatINR(bundle.bundleTotal)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => handleAddFullLook(e.currentTarget)}
                className="flex-1 inline-flex items-center justify-between gap-2 pl-5 pr-2 py-2 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs sm:text-sm font-semibold transition-all shadow-[0_10px_24px_-10px_rgba(110,16,32,0.55)] cursor-pointer"
              >
                <span>Add full look to bag</span>
                <span className="w-8 h-8 rounded-full bg-white text-[#6E1020] flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                aria-label="Save complete look"
                onClick={() => {
                  if (activeLook.pieces[0]?.product) {
                    onToggleWishlist(activeLook.pieces[0].product);
                  }
                }}
                className="w-11 h-11 rounded-full border border-[#DEC9B5] dark:border-[#4A252E] text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#FDF6EE] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    activeLook.pieces[0]?.product &&
                    wishlistIds.includes(activeLook.pieces[0].product.id)
                      ? 'fill-current'
                      : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
