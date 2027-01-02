import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { DEVITEX_TICKER_ITEMS } from './noolamData';
import { SAREE_360_IMAGES } from '../../data/pdfCatalog';
import { SILK_EASE } from '../MotionPrimitives';

interface NoolamHeroProps {
  storeName: string;
  onJumpToSection: (sectionId: string) => void;
}

interface HeroMoodSlide {
  id: string;
  label: string;
  priceText: string;
  gradient: string;
  accentDot: string;
  modelImage: string;
  glowHex: string;
}

const HERO_SLIDES: ReadonlyArray<HeroMoodSlide> = [
  {
    id: 'magenta-shot',
    label: 'Magenta Shot Silk',
    priceText: 'Direct Store Price',
    gradient: 'radial-gradient(circle at 50% 42%, #C94592 0%, #8A1E5F 48%, #470A2E 100%)',
    accentDot: '#F69ED0',
    modelImage: SAREE_360_IMAGES.maroonFront,
    glowHex: '#F38BC5',
  },
  {
    id: 'sindoor-zari',
    label: 'Sindoor Zari Silk',
    priceText: 'Festive Collection',
    gradient: 'radial-gradient(circle at 50% 42%, #D4501E 0%, #992B0C 48%, #4A1104 100%)',
    accentDot: '#FFB26B',
    modelImage: SAREE_360_IMAGES.maroonRight,
    glowHex: '#FF9F5A',
  },
  {
    id: 'monsoon-teal',
    label: 'Monsoon Teal Silk',
    priceText: 'Pure Loom Drape',
    gradient: 'radial-gradient(circle at 50% 42%, #2B8C84 0%, #155B56 48%, #072C2A 100%)',
    accentDot: '#7CE4DA',
    modelImage: SAREE_360_IMAGES.emeraldFront,
    glowHex: '#63D6CC',
  },
  {
    id: 'royal-sapphire',
    label: 'Royal Sapphire Silk',
    priceText: 'Signature Edition',
    gradient: 'radial-gradient(circle at 50% 42%, #2F55B0 0%, #1B3372 48%, #0A1538 100%)',
    accentDot: '#8DB2FF',
    modelImage: SAREE_360_IMAGES.blueFront,
    glowHex: '#7EA8FF',
  },
];

export function NoolamHero({ storeName, onJumpToSection }: NoolamHeroProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const tickerRepeated = [...DEVITEX_TICKER_ITEMS, ...DEVITEX_TICKER_ITEMS];
  const current = HERO_SLIDES[slideIdx];

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  const goPrev = () => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);

  return (
    <section
      id="hero"
      className="relative w-full min-h-[100svh] flex flex-col justify-between overflow-hidden text-white"
    >
      {/* Animated Color-Shifting Silk Backdrop */}
      <AnimatePresence mode="sync">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: SILK_EASE }}
          style={{ background: current.gradient }}
          className="absolute inset-0"
        />
      </AnimatePresence>

      {/* Soft diagonal silk light sheen + subtle woven texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(118deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 22px)',
        }}
      />
      <div
        aria-hidden="true"
        style={{ background: `radial-gradient(circle, ${current.glowHex}55 0%, transparent 65%)` }}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[760px] sm:h-[760px] rounded-full blur-3xl transition-colors duration-700"
      />

      {/* Main Split-Title Stage (Desktop: Left / Model / Right · Mobile: Stacked Title / Model / Controls) */}
      <div className="relative z-10 flex-1 w-full max-w-[1380px] mx-auto px-5 sm:px-8 pt-24 sm:pt-28 pb-6 flex flex-col lg:grid lg:grid-cols-[1fr_minmax(300px,430px)_1fr] items-center lg:items-end gap-4 lg:gap-6">
        {/* Left Column (Split Headline + DEVITEX original copy + Buttons on Desktop) */}
        <div className="w-full flex flex-col items-center lg:items-start text-center lg:text-left lg:self-stretch lg:justify-between lg:py-8">
          <div className="hidden lg:block h-4" />

          {/* Split Title Left */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.72, ease: SILK_EASE }}
            className="lg:my-auto"
          >
            <h1 className="font-display text-[clamp(2.9rem,6.4vw,5.4rem)] font-bold tracking-[-0.03em] leading-[0.94] text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.28)]">
              <span className="lg:block">Silk </span>
              <span className="lg:block">for the </span>
              <span className="lg:hidden text-[#F5DBA0]">woven divine.</span>
            </h1>
          </motion.div>

          {/* Desktop Bottom-Left Copy & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.2, ease: SILK_EASE }}
            className="hidden lg:flex flex-col gap-4 max-w-sm"
          >
            <p className="text-sm text-white/90 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.25)]">
              {storeName} brings heritage silk sarees, cotton &amp; poonam drapes, designer
              blouses, lehengas, and everyday apparel straight from our Virudhunagar showroom.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onJumpToSection('try-the-look')}
                className="btn-silk-shimmer inline-flex items-center gap-2.5 pl-5 pr-1.5 py-2 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs font-semibold border border-[#E0B764]/75 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Try the Look</span>
                <span className="w-7 h-7 rounded-full bg-white text-[#6E1020] flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('the-rack')}
                className="inline-flex items-center gap-2.5 pl-5 pr-1.5 py-2 rounded-full bg-white hover:bg-[#FAF5EB] text-[#26090F] text-xs font-semibold border border-[#E0B764]/65 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Browse the Rack</span>
                <span className="w-7 h-7 rounded-full bg-[#FAF3E6] text-[#6E1020] flex items-center justify-center border border-[#E5CFA2]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('catalog')}
                className="btn-silk-shimmer inline-flex items-center gap-2.5 pl-5 pr-1.5 py-2 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] hover:from-[#F0D088] hover:to-[#D4A04A] text-[#26070C] text-xs font-bold border border-[#FAF1DC]/70 shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Explore</span>
                <span className="w-7 h-7 rounded-full bg-[#26070C] text-[#F5DBA0] flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </motion.div>
        </div>

        {/* Center Column: Tall Auto-Cycling Saree Model Spotlight */}
        <div className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[430px] h-[390px] sm:h-[480px] lg:h-[74vh] max-h-[680px] flex items-end justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 1.02 }}
              transition={{ duration: 0.65, ease: SILK_EASE }}
              className="relative w-full h-full flex items-end justify-center"
            >
              <div className="relative w-full h-full rounded-t-full overflow-hidden border-t-2 border-x-2 border-[#F5DBA0]/45 shadow-[0_28px_60px_-20px_rgba(0,0,0,0.48)]">
                <img
                  src={current.modelImage}
                  alt={current.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column (Desktop Split Headline Right + Slide Controls / Active Drape Label) */}
        <div className="w-full flex flex-col items-center lg:items-end text-center lg:text-right lg:self-stretch lg:justify-between lg:py-8 gap-4">
          <div className="hidden lg:block h-4" />

          {/* Split Title Right (Desktop) */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.72, ease: SILK_EASE }}
            className="hidden lg:block lg:my-auto"
          >
            <p
              aria-hidden="true"
              className="font-display text-[clamp(2.9rem,6.4vw,5.4rem)] font-bold tracking-[-0.03em] leading-[0.94] text-[#FDECC4] drop-shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
            >
              <span className="block">woven</span>
              <span className="block">divine.</span>
            </p>
          </motion.div>

          {/* Active Saree Mood Indicator + Prev/Next Controls */}
          <div className="flex flex-col items-center lg:items-end gap-2.5">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35 }}
                className="space-y-0.5"
              >
                <p className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight drop-shadow">
                  {current.label}
                </p>
                <p className="text-xs font-medium tracking-[0.16em] text-[#F5DBA0] uppercase">
                  {current.priceText}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                aria-label="Previous featured saree"
                onClick={goPrev}
                className="w-8 h-8 rounded-full border border-white/35 bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1.5">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show ${s.label}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === slideIdx ? 'w-6 bg-[#F5DBA0]' : 'w-1.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next featured saree"
                onClick={goNext}
                className="w-8 h-8 rounded-full border border-white/35 bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile Buttons */}
          <div className="flex lg:hidden flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onJumpToSection('try-the-look')}
              className="btn-silk-shimmer inline-flex items-center gap-2 pl-4 pr-1.5 py-2 rounded-full bg-[#6E1020] text-white text-xs font-semibold border border-[#E0B764]/75 shadow-lg cursor-pointer"
            >
              <span>Try the Look</span>
              <span className="w-6 h-6 rounded-full bg-white text-[#6E1020] flex items-center justify-center">
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('the-rack')}
              className="inline-flex items-center gap-2 pl-4 pr-1.5 py-2 rounded-full bg-white text-[#26090F] text-xs font-semibold border border-[#E0B764]/65 shadow-lg cursor-pointer"
            >
              <span>Browse Rack</span>
              <span className="w-6 h-6 rounded-full bg-[#FAF3E6] text-[#6E1020] flex items-center justify-center">
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToSection('catalog')}
              className="btn-silk-shimmer inline-flex items-center gap-2 pl-4 pr-1.5 py-2 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] text-xs font-bold border border-[#FAF1DC]/70 shadow-lg cursor-pointer"
            >
              <span>Explore</span>
              <span className="w-6 h-6 rounded-full bg-[#26070C] text-[#F5DBA0] flex items-center justify-center">
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Ornate Gold Zari Border Strip + Scrolling Ticker */}
      <div className="relative z-10 w-full">
        <div
          aria-hidden="true"
          className="h-3.5 w-full bg-gradient-to-r from-[#2B070E] via-[#C4933F] to-[#2B070E] opacity-90"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #DFB15B 0px, #DFB15B 6px, #4D0B18 6px, #4D0B18 14px, #F5DBA0 14px, #F5DBA0 17px, #2B070E 17px, #2B070E 26px)',
          }}
        />
        <div className="w-full bg-[#2B070E] border-t border-[#C4933F]/45 py-2.5 overflow-hidden">
          <div className="noolam-ticker-track items-center gap-8 text-[11px] sm:text-xs">
            {tickerRepeated.map((item, idx) => (
              <div
                key={`${item.tag}-${idx}`}
                className="flex items-center gap-3 whitespace-nowrap shrink-0"
              >
                <span className="text-[#DFB15B] font-semibold" aria-hidden="true">
                  ✦
                </span>
                <span className="tracking-[0.2em] font-semibold text-[#F0CA7B] uppercase">
                  {item.tag}
                </span>
                <span className="text-[#F8EDE0]/85 font-normal">{item.copy}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
