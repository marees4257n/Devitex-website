import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, X } from 'lucide-react';
import {
  buildRackItems,
  RACK_FILTER_CHIPS,
  type RackFilterKey,
  type RackItem,
} from './noolamData';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';

interface TheRackSectionProps {
  products: Product[];
  wishlistIds: string[];
  onAddProduct: (product: Product, size?: string, sourceEl?: HTMLElement | null) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProductModal: (product: Product, initialView?: 'photo' | '360') => void;
}

const RACK_SIZES = ['34', '36', '38', '40', '42'] as const;

export function TheRackSection({
  products,
  wishlistIds,
  onAddProduct,
  onToggleWishlist,
  onOpenProductModal,
}: TheRackSectionProps) {
  const allRackItems = useMemo(() => buildRackItems(products), [products]);
  const [activeFilter, setActiveFilter] = useState<RackFilterKey>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    if (activeFilter === 'all') return allRackItems;
    return allRackItems.filter((item) => item.filterGroup === activeFilter);
  }, [allRackItems, activeFilter]);

  const filterCounts = useMemo(() => {
    const map: Record<RackFilterKey, number> = {
      all: allRackItems.length,
      'silk-pattu': 0,
      'designer-sarees': 0,
      'blouses-linings': 0,
      'cotton-poonam': 0,
      'lehengas-ethnic': 0,
    };
    for (const item of allRackItems) {
      map[item.filterGroup] += 1;
    }
    return map;
  }, [allRackItems]);

  const hoveredItem =
    visibleItems.find((i) => i.id === hoveredId) ||
    visibleItems[Math.floor(visibleItems.length / 2)] ||
    null;

  const activeDetail: RackItem | null =
    selectedIndex !== null ? visibleItems[selectedIndex] || null : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((i) => (i === null ? null : (i + 1) % visibleItems.length));
        setSide('front');
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((i) =>
          i === null ? null : (i - 1 + visibleItems.length) % visibleItems.length
        );
        setSide('front');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, visibleItems.length]);

  const openDetail = (idx: number) => {
    setSelectedIndex(idx);
    setSide('front');
    setSelectedSize(null);
  };

  return (
    <section
      id="the-rack"
      className="relative scroll-mt-20 bg-white dark:bg-[#100608] py-20 sm:py-28 px-5 sm:px-8 border-t border-[#F0E8DC] dark:border-[#2B1319] overflow-hidden"
    >
      <div className="mx-auto max-w-[1320px]">
        {/* Header matching screenshot 05 */}
        <div className="text-center space-y-3 mb-9">
          <p className="inline-flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#7D655E] dark:text-[#D5BEAA] uppercase">
            <span className="w-7 h-px bg-[#C4933F]" aria-hidden="true" />
            <span>The Collection</span>
          </p>
          <h2 className="font-display text-[clamp(2.2rem,5vw,3.9rem)] font-bold tracking-[-0.025em] leading-[1.04] text-[#14080B] dark:text-[#FAF5EE]">
            Every silk, <span className="noolam-gradient-gold-maroon">on the rail.</span>
          </h2>
        </div>

        {/* Interactive Filter Chips with live counts */}
        <div className="no-scrollbar flex items-center lg:justify-center gap-2 overflow-x-auto pb-2 mb-12">
          {RACK_FILTER_CHIPS.map((chip) => {
            const count = filterCounts[chip.key] || 0;
            const active = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  setActiveFilter(chip.key);
                  setSelectedIndex(null);
                  setHoveredId(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#6E1020] text-white border-[#6E1020] ring-2 ring-[#C4933F]/40 shadow-sm'
                    : 'bg-white dark:bg-[#1B0B10] text-[#2A1419] dark:text-[#E7D8D9] border-[#E4D8C7] dark:border-[#3D1D25] hover:border-[#C4933F]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-semibold tabular-nums ${
                    active
                      ? 'bg-white text-[#6E1020]'
                      : 'bg-[#FAF3E6] dark:bg-[#2F151D] text-[#6E1020] dark:text-[#DFB15B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Chrome Clothes Rail + Wooden Hangers */}
        <div className="relative pt-4 pb-8">
          {/* Metallic chrome rod */}
          <div
            aria-hidden="true"
            className="relative mx-auto max-w-[1160px] h-2.5 rounded-full bg-gradient-to-b from-[#ECEEF0] via-[#C6CBD0] to-[#989FA6] shadow-[0_3px_8px_rgba(0,0,0,0.16)]"
          >
            <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gradient-to-br from-[#F3F4F6] to-[#8C939A] shadow-sm" />
            <span className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-gradient-to-br from-[#F3F4F6] to-[#8C939A] shadow-sm" />
          </div>

          {/* Hanging pieces */}
          <div className="no-scrollbar mx-auto max-w-[1160px] -mt-2 flex items-start justify-start lg:justify-center gap-1 sm:gap-2 overflow-x-auto px-4 pt-1 pb-6 min-h-[290px] sm:min-h-[340px]">
            <AnimatePresence mode="popLayout">
              {visibleItems.map((item, idx) => {
                const isHovered = hoveredItem?.id === item.id;
                return (
                  <motion.button
                    key={item.id}
                    layout
                    type="button"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.32 }}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocus={() => setHoveredId(item.id)}
                    onClick={() => openDetail(idx)}
                    aria-label={`Inspect ${item.product.name} on hanger`}
                    className={`group relative shrink-0 flex flex-col items-center cursor-pointer transition-transform duration-300 focus:outline-none ${
                      isHovered
                        ? 'z-20 scale-[1.12] -translate-y-1'
                        : 'z-10 hover:z-20 opacity-92 hover:opacity-100'
                    }`}
                  >
                    <div
                      className={`w-[120px] sm:w-[144px] h-[235px] sm:h-[275px] overflow-hidden transition-all duration-300 ${
                        isHovered
                          ? 'drop-shadow-[0_24px_26px_rgba(32,8,12,0.28)]'
                          : 'drop-shadow-[0_12px_14px_rgba(0,0,0,0.12)]'
                      }`}
                    >
                      <img
                        src={item.frontImage}
                        alt={item.product.name}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain object-top mix-blend-multiply dark:mix-blend-normal"
                      />
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Hovered Piece Label below rail */}
          <div className="h-7 text-center">
            {hoveredItem && (
              <p className="text-xs font-medium tracking-[0.2em] text-[#5C494E] dark:text-[#DFCBBF] uppercase tabular-nums">
                {hoveredItem.product.name} · {formatINR(hoveredItem.product.price)}
              </p>
            )}
          </div>
        </div>

        {/* Bottom quiet metadata row matching screenshot 05 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F0E8DC] dark:border-[#2B1319] text-[10px] tracking-[0.18em] text-[#8E7A7E] uppercase">
          <span>
            Explore the collection · {visibleItems.length} pieces
          </span>
          <span>Live DEVITEX showroom catalog · Tap any hanger</span>
        </div>
      </div>

      {/* SECTION 6: Enlarged Rack Detail Overlay (matching screenshots 06 & 07) */}
      <AnimatePresence>
        {activeDetail && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeDetail.product.name} hanger detail`}
            className="fixed inset-0 z-50 bg-white/88 dark:bg-[#100608]/92 backdrop-blur-lg flex flex-col items-center justify-between p-5 sm:p-8 overflow-y-auto no-scrollbar"
          >
            {/* Blurred rail echo behind the lifted piece */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center gap-4 opacity-28 blur-md scale-95 overflow-hidden px-12"
            >
              {visibleItems.slice(0, 7).map((bg) => (
                <img
                  key={`blur-${bg.id}`}
                  src={bg.frontImage}
                  alt=""
                  className="w-32 h-56 object-contain shrink-0"
                />
              ))}
            </div>

            {/* Top right Close */}
            <div className="relative z-10 w-full max-w-[1280px] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-[0.2em] text-[#1A0D10] dark:text-[#FAF5EE] hover:bg-[#FAF7F2] dark:hover:bg-[#2A1118] uppercase cursor-pointer"
              >
                <span>Close</span>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Center enlarged hanger stage + prev/next arrows */}
            <div className="relative z-10 w-full max-w-[1200px] flex-1 flex flex-col items-center justify-center gap-5 py-4">
              <div className="relative w-full flex items-center justify-center">
                <button
                  type="button"
                  aria-label="Previous hanger"
                  onClick={() => {
                    setSelectedIndex(
                      (selectedIndex - 1 + visibleItems.length) % visibleItems.length
                    );
                    setSide('front');
                  }}
                  className="absolute left-0 sm:left-4 w-11 h-11 rounded-full bg-white dark:bg-[#1E0C11] border border-[#DDD2C2] dark:border-[#4A252E] text-[#1A0D10] dark:text-[#FAF5EE] hover:border-[#6E1020] shadow-sm flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <motion.div
                  key={`${activeDetail.id}-${side}`}
                  initial={{ opacity: 0, y: 18, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className="w-[240px] sm:w-[300px] h-[300px] sm:h-[360px] flex items-center justify-center"
                >
                  <img
                    src={side === 'front' ? activeDetail.frontImage : activeDetail.backImage}
                    alt={`${activeDetail.product.name} ${side} view`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain drop-shadow-[0_28px_36px_rgba(32,8,12,0.28)] ${
                      side === 'front' ? 'mix-blend-multiply dark:mix-blend-normal' : 'rounded-2xl object-cover'
                    }`}
                  />
                </motion.div>

                <button
                  type="button"
                  aria-label="Next hanger"
                  onClick={() => {
                    setSelectedIndex((selectedIndex + 1) % visibleItems.length);
                    setSide('front');
                  }}
                  className="absolute right-0 sm:right-4 w-11 h-11 rounded-full bg-white dark:bg-[#1E0C11] border border-[#DDD2C2] dark:border-[#4A252E] text-[#1A0D10] dark:text-[#FAF5EE] hover:border-[#6E1020] shadow-sm flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Detail Text & Controls matching screenshots 06 & 07 */}
              <div className="flex flex-col items-center gap-3.5 text-center max-w-md">
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-bold tracking-[0.14em] text-[#14080B] dark:text-[#FAF5EE] uppercase">
                    {activeDetail.product.name}
                  </p>
                  <p className="font-mono-num text-sm text-[#5A474C] dark:text-[#DFCBBF]">
                    {formatINR(activeDetail.product.price)}
                  </p>
                </div>

                {/* Front / Back toggle */}
                <div className="inline-flex items-center p-1 rounded-full border border-[#D8CCBC] dark:border-[#4A252E] bg-white dark:bg-[#1A0B0F]">
                  <button
                    type="button"
                    onClick={() => setSide('front')}
                    className={`px-5 py-1.5 rounded-full text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                      side === 'front'
                        ? 'bg-[#14080B] dark:bg-[#DFB15B] text-white dark:text-[#1A080B]'
                        : 'text-[#6C5A5E] dark:text-[#C7B3B6]'
                    }`}
                  >
                    Front
                  </button>
                  <button
                    type="button"
                    onClick={() => setSide('back')}
                    className={`px-5 py-1.5 rounded-full text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                      side === 'back'
                        ? 'bg-[#14080B] dark:bg-[#DFB15B] text-white dark:text-[#1A080B]'
                        : 'text-[#6C5A5E] dark:text-[#C7B3B6]'
                    }`}
                  >
                    Back
                  </button>
                </div>

                {/* Size Chips 34-42 */}
                <div className="flex items-center gap-2">
                  {RACK_SIZES.map((sz) => {
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`w-9 h-9 rounded-full text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'bg-[#6E1020] text-white border-[#6E1020]'
                            : 'bg-white dark:bg-[#1E0C11] text-[#352025] dark:text-[#EADAD8] border-[#D8CCBC] dark:border-[#4A252E] hover:border-[#6E1020]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {/* Select a size / Add to bag + Wishlist */}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      if (!selectedSize) {
                        setSelectedSize('38');
                        return;
                      }
                      onAddProduct(activeDetail.product, selectedSize, e.currentTarget);
                    }}
                    className={`min-w-[196px] px-7 py-3 rounded-full text-xs font-semibold tracking-[0.18em] uppercase transition-colors cursor-pointer ${
                      selectedSize
                        ? 'bg-[#6E1020] hover:bg-[#520B17] text-white shadow-md'
                        : 'bg-[#CFC8C1] dark:bg-[#3A252A] text-white hover:bg-[#6E1020]'
                    }`}
                  >
                    {selectedSize ? `Add Size ${selectedSize}` : 'Select a Size'}
                  </button>

                  <button
                    type="button"
                    aria-label="Save to wishlist"
                    onClick={() => onToggleWishlist(activeDetail.product)}
                    className={`w-11 h-11 rounded-full border border-[#D8CCBC] dark:border-[#4A252E] bg-white dark:bg-[#1E0C11] flex items-center justify-center cursor-pointer ${
                      wishlistIds.includes(activeDetail.product.id)
                        ? 'text-[#B91C3C]'
                        : 'text-[#6E1020] dark:text-[#DFB15B]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        wishlistIds.includes(activeDetail.product.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const p = activeDetail.product;
                    setSelectedIndex(null);
                    onOpenProductModal(p, '360');
                  }}
                  className="text-[11px] font-semibold tracking-[0.18em] text-[#2A1419] dark:text-[#E5D3B3] underline underline-offset-4 hover:text-[#6E1020] uppercase cursor-pointer"
                >
                  See Availability &amp; 360° View
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
