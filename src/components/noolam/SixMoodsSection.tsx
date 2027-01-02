import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { buildSixMoods } from './noolamData';
import type { CategoryId, Product } from '../../types';
import { SILK_EASE } from '../MotionPrimitives';

interface SixMoodsSectionProps {
  storeName: string;
  products: Product[];
  onSelectCategory: (cat: CategoryId) => void;
}

const PLEAT_COLORS: ReadonlyArray<{ base: string; stripe: string }> = [
  { base: '#6E1020', stripe: '#A8263D' },
  { base: '#11635B', stripe: '#1F9689' },
  { base: '#591A78', stripe: '#8D35B8' },
  { base: '#B5630A', stripe: '#EA991F' },
  { base: '#0F6338', stripe: '#229C5C' },
  { base: '#8E142D', stripe: '#C93855' },
];

export function SixMoodsSection({
  storeName,
  products,
  onSelectCategory,
}: SixMoodsSectionProps) {
  const moods = useMemo(() => buildSixMoods(products), [products]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  // Auto-cycle smoothly on both desktop & mobile
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % moods.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [paused, moods.length]);

  return (
    <section
      id="six-moods"
      className="relative scroll-mt-20 bg-white dark:bg-[#100608] py-16 sm:py-24 px-4 sm:px-8 overflow-hidden"
    >
      <div className="mx-auto max-w-[1320px]">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 sm:mb-14">
          <div className="space-y-2 max-w-3xl">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#7D655E] dark:text-[#D5BEAA] uppercase">
              <span className="w-7 h-px bg-[#C4933F]" aria-hidden="true" />
              <span>The {storeName.toUpperCase()} Archive</span>
            </p>
            <h2 className="font-display text-[clamp(2rem,4.6vw,3.5rem)] font-bold tracking-[-0.025em] leading-[1.06] text-[#14080B] dark:text-[#FAF5EE]">
              Six moods.{' '}
              <span className="noolam-gradient-text">Timeless drapes.</span>
            </h2>
          </div>

          <p className="text-sm text-[#6C5A5E] dark:text-[#C7B3B6] max-w-xs md:text-right leading-relaxed">
            Six curated collections, from bridal silks to everyday cotton weaves. Tap a temple door to unfold it.
          </p>
        </div>

        {/* Desktop & Mobile Expanding Accordion Temple Doors */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="flex items-stretch gap-2 sm:gap-3 h-[390px] sm:h-[470px] w-full"
        >
          {moods.map((mood, idx) => {
            const isOpen = idx === activeIdx;
            const pleat = PLEAT_COLORS[idx % PLEAT_COLORS.length];

            return (
              <motion.button
                key={mood.id}
                type="button"
                layout
                onClick={() => {
                  if (isOpen) {
                    onSelectCategory(mood.category);
                  } else {
                    setActiveIdx(idx);
                    setPaused(true);
                  }
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                animate={{
                  flex: isOpen ? 5.2 : 0.85,
                }}
                transition={{ duration: 0.62, ease: SILK_EASE }}
                className={`group relative overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C4933F] text-left rounded-t-[60px] sm:rounded-t-[110px] rounded-b-2xl border-2 transition-colors ${
                  isOpen
                    ? 'border-[#D4A44D] shadow-[0_24px_48px_-20px_rgba(110,16,32,0.34)]'
                    : 'border-[#C4933F]/55 hover:border-[#DFB15B]'
                }`}
              >
                {/* Kalash Finial Peak */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
                >
                  <span className="w-2 h-2 rounded-full bg-[#F5DBA0] shadow-sm" />
                  <span className="w-3.5 h-1 rounded-full bg-[#C4933F] mt-0.5" />
                </span>

                {/* Vibrant Pleated Silk Fabric when Collapsed */}
                <div
                  aria-hidden="true"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${pleat.base} 0px, ${pleat.base} 10px, ${pleat.stripe} 14px, ${pleat.base} 20px)`,
                  }}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    isOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                {/* Ornate Gold Vertical Trim on Pleated Strip */}
                {!isOpen && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 via-black/25 to-transparent flex items-end justify-center pb-3"
                  >
                    <span className="hidden sm:inline text-[9px] font-bold tracking-[0.18em] text-[#FDECC4] uppercase [writing-mode:vertical-rl] rotate-180 opacity-90">
                      {mood.label}
                    </span>
                  </div>
                )}

                {/* Expanded Portrait Photo + Silk Sheen */}
                <motion.div
                  animate={{
                    opacity: isOpen ? 1 : 0,
                    scale: isOpen ? 1 : 1.08,
                  }}
                  transition={{ duration: 0.55, ease: SILK_EASE }}
                  className="absolute inset-0"
                >
                  <img
                    src={mood.imageUrl}
                    alt={mood.label}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#1A060A]/90 via-[#1A060A]/22 to-[#1A060A]/12"
                  />
                </motion.div>

                {/* Active Door Label + Explore Button */}
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, delay: 0.14, ease: SILK_EASE }}
                    className="absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
                  >
                    <div className="space-y-1 text-white">
                      <p className="text-[10px] font-semibold tracking-[0.22em] text-[#F0CA7B] uppercase tabular-nums">
                        {mood.count} pieces
                      </p>
                      <h3 className="font-display text-xl sm:text-3xl font-bold leading-tight">
                        {mood.label}
                      </h3>
                      <p className="text-xs text-white/85 hidden sm:block">{mood.subtitle}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-full bg-white text-[#6E1020] text-[11px] font-bold uppercase tracking-[0.12em] shadow-lg whitespace-nowrap shrink-0">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Dot Indicators for Quick Mobile Tapping */}
        <div className="flex items-center justify-center gap-2 mt-5">
          {moods.map((mood, idx) => (
            <button
              key={mood.id}
              type="button"
              aria-label={`Open ${mood.label}`}
              onClick={() => {
                setActiveIdx(idx);
                setPaused(true);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === activeIdx ? 'w-7 bg-[#6E1020] dark:bg-[#DFB15B]' : 'w-2 bg-[#D8C8B8] dark:bg-[#3B2228]'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
