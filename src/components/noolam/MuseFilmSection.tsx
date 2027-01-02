import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { PRODUCT_VARIANT_IMAGES, SAREE_360_IMAGES } from '../../data/pdfCatalog';
import { SILK_EASE } from '../MotionPrimitives';

interface MuseFilmSectionProps {
  onPurchaseClick: () => void;
}

interface FilmSlide {
  id: string;
  title: string;
  caption: string;
  tag: string;
  imageUrl: string;
}

const FILM_SLIDES: ReadonlyArray<FilmSlide> = [
  {
    id: 'wine-drape',
    title: 'Wine Georgette Flight',
    caption: 'Fluid silk sheen draped to catch every step and evening light.',
    tag: 'Signature Drape',
    imageUrl: SAREE_360_IMAGES.maroonFront,
  },
  {
    id: 'emerald-zari',
    title: 'Emerald Temple Weave',
    caption: 'Deep forest sheen contrasted with antique gold zari border work.',
    tag: 'Heritage Edition',
    imageUrl: SAREE_360_IMAGES.emeraldFront,
  },
  {
    id: 'sapphire-banarasi',
    title: 'Sapphire Festive Silk',
    caption: 'Rich woven motifs tailored for receptions and celebrations.',
    tag: 'Festive Edit',
    imageUrl: SAREE_360_IMAGES.blueFront,
  },
  {
    id: 'designer-crimson',
    title: 'Crimson Bridal Glint',
    caption: 'Statement pallu craftsmanship curated at our Virudhunagar floor.',
    tag: 'Bridal Showcase',
    imageUrl: PRODUCT_VARIANT_IMAGES.designerSaree,
  },
  {
    id: 'cotton-grace',
    title: 'Soft Cotton & Poonam',
    caption: 'Feather-light daily elegance with breathable natural drape.',
    tag: 'Everyday Grace',
    imageUrl: PRODUCT_VARIANT_IMAGES.cottonPoonam,
  },
];

export function MuseFilmSection({ onPurchaseClick }: MuseFilmSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const count = FILM_SLIDES.length;

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % count);
    }, 4000);
    return () => window.clearInterval(id);
  }, [count]);

  const goPrev = () => setActiveIdx((i) => (i - 1 + count) % count);
  const goNext = () => setActiveIdx((i) => (i + 1) % count);

  const getOffset = (idx: number) => {
    let diff = idx - activeIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  const current = FILM_SLIDES[activeIdx];

  return (
    <section
      id="the-muse"
      className="relative scroll-mt-20 bg-gradient-to-b from-[#1A0509] via-[#2B070E] to-[#170408] text-white py-20 sm:py-28 overflow-hidden border-t border-[#C4933F]/30"
    >
      {/* Glowing warm crimson & gold ambiance */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[420px] rounded-full bg-[#C4933F]/14 blur-3xl"
      />

      {/* Flowing Diagonal Golden-Bordered Silk Ribbon Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-10%] top-1/2 -translate-y-1/2 h-[270px] sm:h-[360px] -rotate-[7deg] bg-gradient-to-r from-[#590B18] via-[#8E1722] to-[#4A0914] border-y-[5px] border-[#DFB15B] shadow-[0_30px_80px_rgba(0,0,0,0.65)] opacity-90"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(223,177,91,0.16) 0px, rgba(223,177,91,0.16) 2px, transparent 2px, transparent 28px)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-14">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.24em] text-[#E9C97E] uppercase">
              <span className="w-7 h-px bg-[#DFB15B]" aria-hidden="true" />
              <span>The Muse Ribbon</span>
            </p>
            <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] font-bold tracking-[-0.025em] leading-[1.02] text-white">
              One endless{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F5DBA0] to-[#C4933F]">
                saree.
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              aria-label="Previous film slide"
              onClick={goPrev}
              className="w-10 h-10 rounded-full border border-[#DFB15B]/50 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next film slide"
              onClick={goNext}
              className="w-10 h-10 rounded-full border border-[#DFB15B]/50 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Flowing 3D Filmstrip Frames (works smoothly on desktop & mobile) */}
        <div
          style={{ perspective: '1200px' }}
          className="relative h-[340px] sm:h-[420px] flex items-center justify-center overflow-hidden"
        >
          {FILM_SLIDES.map((slide, idx) => {
            const offset = getOffset(idx);
            const abs = Math.abs(offset);
            const isCenter = offset === 0;
            const translateX = offset * 240;
            const translateY = offset * -18;
            const rotateZ = offset * -3.5;
            const rotateY = offset * -16;
            const scale = isCenter ? 1 : abs === 1 ? 0.8 : 0.62;
            const opacity = isCenter ? 1 : abs === 1 ? 0.86 : 0.45;

            return (
              <motion.button
                key={slide.id}
                type="button"
                onClick={() => (isCenter ? onPurchaseClick() : setActiveIdx(idx))}
                animate={{
                  x: translateX,
                  y: translateY,
                  rotateZ,
                  rotateY,
                  scale,
                  opacity,
                }}
                transition={{ duration: 0.72, ease: SILK_EASE }}
                style={{
                  zIndex: 20 - abs * 4,
                  transformStyle: 'preserve-3d',
                }}
                className={`absolute w-[210px] sm:w-[265px] h-[290px] sm:h-[360px] rounded-2xl overflow-hidden border-[3px] shadow-[0_28px_56px_-18px_rgba(0,0,0,0.72)] cursor-pointer focus:outline-none ${
                  isCenter ? 'border-[#F0CA7B]' : 'border-[#DFB15B]/55'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1A0509]/85 via-transparent to-transparent"
                />
                {isCenter && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#2B070E]/82 backdrop-blur-sm border border-[#DFB15B]/60 text-[9px] font-bold uppercase tracking-[0.18em] text-[#F5DBA0]">
                    {slide.tag}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Active Ribbon Caption & CTA */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-2xl mx-auto text-center sm:text-left">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="space-y-1"
            >
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {current.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#F2DFD5]/88">{current.caption}</p>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={onPurchaseClick}
            className="btn-silk-shimmer shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] hover:from-[#F2D590] hover:to-[#D4A44D] text-[#26070C] text-xs font-bold uppercase tracking-[0.12em] shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Explore Collection</span>
          </button>
        </div>
      </div>
    </section>
  );
}
