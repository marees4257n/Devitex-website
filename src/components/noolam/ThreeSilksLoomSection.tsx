import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';
import { SILK_EASE } from '../MotionPrimitives';

interface ThreeSilksLoomSectionProps {
  products: Product[];
  onAddBundle: (selected: Product[]) => void;
}

const BAND_COLORS = [
  '#8B1528',
  '#11635B',
  '#C4933F',
  '#5A1B82',
  '#C65A16',
  '#1E3A8A',
] as const;

export function ThreeSilksLoomSection({
  products,
  onAddBundle,
}: ThreeSilksLoomSectionProps) {
  const pool = useMemo(() => {
    const preferred = products.filter(
      (p) =>
        p.active &&
        p.stockQty > 0 &&
        (p.category === 'silk-pattu' || p.category === 'designer-sarees' || p.category === 'cotton-poonam')
    );
    return (preferred.length >= 6 ? preferred : products).slice(0, 6);
  }, [products]);

  const [borderIdx, setBorderIdx] = useState(0);
  const [bodyIdx, setBodyIdx] = useState(1 % Math.max(1, pool.length));
  const [palluIdx, setPalluIdx] = useState(2 % Math.max(1, pool.length));

  if (pool.length === 0) return null;

  const borderItem = pool[borderIdx % pool.length];
  const bodyItem = pool[bodyIdx % pool.length];
  const palluItem = pool[palluIdx % pool.length];

  const uniqueBundle = [borderItem, bodyItem, palluItem];
  const rawTotal = uniqueBundle.reduce((sum, item) => sum + item.price, 0);
  const savings = Math.round(rawTotal * 0.12);
  const finalTotal = Math.max(0, rawTotal - savings);

  const handleReset = () => {
    setBorderIdx(0);
    setBodyIdx(1 % pool.length);
    setPalluIdx(2 % pool.length);
  };

  const rows: Array<{
    key: string;
    label: string;
    activeIdx: number;
    setIdx: (i: number) => void;
    item: Product;
  }> = [
    { key: 'border', label: 'Border Silk', activeIdx: borderIdx, setIdx: setBorderIdx, item: borderItem },
    { key: 'body', label: 'Body Weave', activeIdx: bodyIdx, setIdx: setBodyIdx, item: bodyItem },
    { key: 'pallu', label: 'Pallu Zari', activeIdx: palluIdx, setIdx: setPalluIdx, item: palluItem },
  ];

  return (
    <section
      id="loom-builder"
      className="relative scroll-mt-20 bg-[#FAF7F2] dark:bg-[#14070A] py-20 sm:py-28 px-5 sm:px-8 border-t border-[#EAE1D6] dark:border-[#2E1A1E] overflow-hidden"
    >
      <div className="mx-auto max-w-[1320px] grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-14 items-center">
        {/* Left: Interactive 3-Band Silk Selector */}
        <div className="space-y-6 order-2 lg:order-1">
          <div className="space-y-2.5">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#7D655E] dark:text-[#D5BEAA] uppercase">
              <span className="w-7 h-px bg-[#C4933F]" aria-hidden="true" />
              <span>Weave Your Own Trio</span>
            </p>
            <h2 className="font-display text-[clamp(2.1rem,4.5vw,3.6rem)] font-bold tracking-[-0.025em] leading-[1.04] text-[#14080B] dark:text-[#FAF5EE]">
              Three silks,{' '}
              <span className="noolam-gradient-text">one weave.</span>
            </h2>
            <p className="text-sm text-[#6C5A5E] dark:text-[#C7B3B6] max-w-md leading-relaxed">
              Mix three live drapes across Border, Body, and Pallu to preview your handloom palette and unlock 12% bundle savings.
            </p>
          </div>

          <div className="space-y-4">
            {rows.map((row) => (
              <div
                key={row.key}
                className="p-4 rounded-2xl bg-white dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-[0.16em] text-[#6E1020] dark:text-[#DFB15B]">
                    {row.label}
                  </span>
                  <span className="text-[#5C4A4E] dark:text-[#D5C3C0] truncate max-w-[200px]">
                    {row.item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {pool.map((p, idx) => {
                    const selected = idx === row.activeIdx % pool.length;
                    return (
                      <button
                        key={`${row.key}-${p.id}`}
                        type="button"
                        onClick={() => row.setIdx(idx)}
                        aria-pressed={selected}
                        aria-label={`Choose ${p.name} for ${row.label}`}
                        className={`relative shrink-0 w-10 h-10 rounded-full p-0.5 transition-all cursor-pointer ${
                          selected
                            ? 'ring-2 ring-[#6E1020] dark:ring-[#DFB15B] scale-110'
                            : 'opacity-75 hover:opacity-100 hover:scale-105'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full overflow-hidden border border-white/60"
                          style={{ backgroundColor: BAND_COLORS[idx % BAND_COLORS.length] }}
                        >
                          {p.imageUrl && (
                            <img
                              src={p.imageUrl}
                              alt=""
                              className="w-full h-full object-cover opacity-85"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Bundle Pricing & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7D655E] dark:text-[#BFA9AD]">
                3-Silk Bundle · Save 12%
              </p>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="font-mono-num text-2xl sm:text-3xl font-bold text-[#6E1020] dark:text-[#F0CA7B]">
                  {formatINR(finalTotal)}
                </span>
                <span className="font-mono-num text-sm line-through text-[#8F7A7E]">
                  {formatINR(rawTotal)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] text-xs font-medium text-[#3B2228] dark:text-[#E5D5D7] hover:border-[#6E1020] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => onAddBundle(uniqueBundle)}
                className="btn-silk-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C1425] to-[#5E0D1B] text-white text-xs font-semibold border border-[#E0B764]/65 shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add all 3 to bag</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Wooden Handloom Frame with Live Animated Woven Bands */}
        <div className="order-1 lg:order-2 flex justify-center">
          <div className="relative w-full max-w-[500px] p-4 sm:p-6">
            {/* Handloom Wooden Outer Frame */}
            <div className="relative rounded-2xl bg-gradient-to-b from-[#6B4226] via-[#53301A] to-[#3E2212] p-3.5 sm:p-5 shadow-[0_30px_65px_-22px_rgba(38,16,8,0.48)] border border-[#9C6B3D]/55">
              {/* Top Wooden Roller Bar & Vertical Warp Threads */}
              <div className="h-3.5 rounded-full bg-gradient-to-r from-[#8C5B35] via-[#C18E5C] to-[#7A4C2A] mb-3 shadow-inner" />

              {/* Live Woven Saree Preview Bands */}
              <div className="relative rounded-xl overflow-hidden border-2 border-[#DFB15B]/75 bg-[#26070C] shadow-inner">
                {/* Band 1: Border */}
                <div className="relative h-24 sm:h-28 overflow-hidden border-b-2 border-[#F0CA7B]/85">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`border-${borderItem.id}`}
                      initial={{ opacity: 0, x: -24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={{ duration: 0.42, ease: SILK_EASE }}
                      className="absolute inset-0"
                      style={{ backgroundColor: BAND_COLORS[borderIdx % BAND_COLORS.length] }}
                    >
                      {borderItem.imageUrl && (
                        <img
                          src={borderItem.imageUrl}
                          alt={borderItem.name}
                          className="w-full h-full object-cover object-center opacity-85"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-[#1A0509]/55 via-transparent to-[#1A0509]/45" />
                    </motion.div>
                  </AnimatePresence>
                  <span className="absolute left-3 top-2.5 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[9px] font-bold uppercase tracking-[0.18em] text-[#FDECC4]">
                    Border
                  </span>
                </div>

                {/* Band 2: Body Weave */}
                <div className="relative h-32 sm:h-40 overflow-hidden border-b-2 border-[#F0CA7B]/85">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`body-${bodyItem.id}`}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.45, ease: SILK_EASE }}
                      className="absolute inset-0"
                      style={{ backgroundColor: BAND_COLORS[bodyIdx % BAND_COLORS.length] }}
                    >
                      {bodyItem.imageUrl && (
                        <img
                          src={bodyItem.imageUrl}
                          alt={bodyItem.name}
                          className="w-full h-full object-cover object-center opacity-90"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-[#1A0509]/40 via-transparent to-[#1A0509]/40" />
                    </motion.div>
                  </AnimatePresence>
                  <span className="absolute left-3 top-2.5 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[9px] font-bold uppercase tracking-[0.18em] text-[#FDECC4]">
                    Body
                  </span>
                </div>

                {/* Band 3: Pallu Zari */}
                <div className="relative h-24 sm:h-28 overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`pallu-${palluItem.id}`}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -18 }}
                      transition={{ duration: 0.45, ease: SILK_EASE }}
                      className="absolute inset-0"
                      style={{ backgroundColor: BAND_COLORS[palluIdx % BAND_COLORS.length] }}
                    >
                      {palluItem.imageUrl && (
                        <img
                          src={palluItem.imageUrl}
                          alt={palluItem.name}
                          className="w-full h-full object-cover object-top opacity-90"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A0509]/60 via-transparent to-transparent" />
                    </motion.div>
                  </AnimatePresence>
                  <span className="absolute left-3 top-2.5 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-[9px] font-bold uppercase tracking-[0.18em] text-[#FDECC4]">
                    Pallu
                  </span>
                </div>

                {/* Continuous Subtle Woven Thread Shimmer */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #FDE68A 0px, #FDE68A 1px, transparent 1px, transparent 14px)',
                  }}
                />
              </div>

              {/* Bottom Wooden Beam & Hanging Zari Tassels */}
              <div className="h-3.5 rounded-full bg-gradient-to-r from-[#7A4C2A] via-[#C18E5C] to-[#6B4226] mt-3 shadow-inner" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
