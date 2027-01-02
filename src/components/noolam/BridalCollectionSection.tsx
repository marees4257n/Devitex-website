import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { buildBridalSarees } from './noolamData';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';
import { SILK_EASE } from '../MotionPrimitives';

interface BridalCollectionSectionProps {
  products: Product[];
  wishlistIds: string[];
  onAddProduct: (product: Product, sourceEl?: HTMLElement | null) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export function BridalCollectionSection({
  products,
  wishlistIds,
  onAddProduct,
  onToggleWishlist,
  onOpenProduct,
}: BridalCollectionSectionProps) {
  const slides = useMemo(() => buildBridalSarees(products), [products]);
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = activeIdx % Math.max(1, slides.length);
  const current = slides[safeIdx];

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % slides.length);
    }, 4600);
    return () => window.clearInterval(id);
  }, [slides.length]);

  const goPrev = () => setActiveIdx((i) => (i - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIdx((i) => (i + 1) % slides.length);

  if (!current) return null;

  const isSaved = wishlistIds.includes(current.product.id);

  return (
    <section
      id="bridal"
      className="relative scroll-mt-20 py-20 sm:py-28 px-5 sm:px-8 overflow-hidden text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #8A4A1C 0%, #4A1C0A 44%, #1A0805 100%)',
      }}
    >
      {/* Atmospheric Brass Corridor Pillars & Warm Diya Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(223,177,91,0.06) 0px, rgba(223,177,91,0.06) 24px, transparent 24px, transparent 110px)',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.38, 0.72, 0.38], scale: [1, 1.08, 1] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[620px] sm:h-[620px] rounded-full bg-[#F5A623]/28 blur-3xl"
      />
      {/* Left & Right Glowing Brass Lamp Spots */}
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [0.45, 0.9, 0.45] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-6 sm:left-16 bottom-24 w-24 h-24 rounded-full bg-[#FFD27D]/30 blur-2xl"
      />
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [0.55, 0.95, 0.55] }}
        transition={{ duration: 3.2, delay: 0.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute right-6 sm:right-16 bottom-28 w-28 h-28 rounded-full bg-[#FFD27D]/28 blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-[1320px] grid grid-cols-1 lg:grid-cols-[1fr_minmax(280px,420px)_1fr] items-center gap-8 lg:gap-10">
        {/* Left Copy */}
        <div className="text-center lg:text-left space-y-3">
          <p className="inline-flex items-center justify-center lg:justify-start gap-2.5 text-[11px] font-semibold tracking-[0.22em] text-[#F5DBA0] uppercase">
            <span className="w-7 h-px bg-[#DFB15B]" aria-hidden="true" />
            <span>For the wedding &amp; every vow after</span>
          </p>
          <h2 className="font-display text-[clamp(2.3rem,5vw,4.1rem)] font-bold tracking-[-0.025em] leading-[1.02] text-white">
            The Bridal{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F8E2A8] to-[#DFB15B]">
              Collection.
            </span>
          </h2>
          <p className="text-sm text-[#F4DEC2]/88 max-w-sm mx-auto lg:mx-0 leading-relaxed">
            Rich heirloom silks, grand zari borders, and celebratory bridal drapes illuminated straight from our showroom.
          </p>
        </div>

        {/* Center Warm Brass-Framed Spotlight Arch */}
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[380px] aspect-[3/4.1]">
          <div className="relative w-full h-full rounded-t-full rounded-b-2xl overflow-hidden border-[3px] border-[#DFB15B] shadow-[0_32px_70px_-18px_rgba(0,0,0,0.72)] bg-[#230B06]">
            <AnimatePresence mode="wait">
              <motion.button
                key={current.id}
                type="button"
                onClick={() => onOpenProduct(current.product)}
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.65, ease: SILK_EASE }}
                className="relative w-full h-full block cursor-pointer"
              >
                <img
                  src={current.imageUrl}
                  alt={current.product.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1A0805]/85 via-transparent to-[#FFD27D]/10"
                />
                {current.discountPct > 0 && (
                  <span className="absolute top-12 right-5 px-2.5 py-0.5 rounded-full bg-[#6E1020] border border-[#DFB15B]/70 text-[#FDECC4] text-[10px] font-bold tabular-nums shadow-lg">
                    -{current.discountPct}%
                  </span>
                )}
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Product Details & Controls */}
        <div className="text-center lg:text-right space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.38 }}
              className="space-y-1.5"
            >
              <p className="text-[10px] font-semibold tracking-[0.22em] text-[#F0CA7B] uppercase">
                {current.palluNote}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                {current.product.name}
              </h3>
              <p className="font-mono-num text-xl font-bold text-[#F5DBA0]">
                {formatINR(current.product.price)}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-center lg:justify-end gap-2.5 pt-2">
            <button
              type="button"
              aria-label="Previous bridal saree"
              onClick={goPrev}
              className="w-10 h-10 rounded-full border border-[#DFB15B]/55 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => onAddProduct(current.product, e.currentTarget)}
              className="btn-silk-shimmer inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] text-xs font-bold uppercase tracking-[0.1em] shadow-lg hover:-translate-y-0.5 transition-transform cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to bag</span>
            </button>
            <button
              type="button"
              aria-label="Save bridal saree to wishlist"
              onClick={() => onToggleWishlist(current.product)}
              className={`w-10 h-10 rounded-full border border-[#DFB15B]/55 flex items-center justify-center transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#B91C3C] text-white'
                  : 'bg-white/10 text-[#F5DBA0] hover:bg-white/20'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              aria-label="Next bridal saree"
              onClick={goNext}
              className="w-10 h-10 rounded-full border border-[#DFB15B]/55 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
