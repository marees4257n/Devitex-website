import { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/pdfCatalog';
import type { CategoryId, LanguageCode } from '../types';
import { FloralLineArt } from './LuxuryMotionLayer';
import { AnimatedCounter, RevealOnScroll, SILK_EASE } from './MotionPrimitives';

interface LookbookTile {
  id: CategoryId;
  index: string;
  title: string;
  titleTa: string;
  subtitle: string;
  image: string;
  spanClass: string;
}

const LOOKBOOK_TILES: LookbookTile[] = [
  {
    id: 'silk-pattu',
    index: '01',
    title: 'Silk & Pattu',
    titleTa: 'பட்டு & சில்க்',
    subtitle: 'Kanchipuram, soft silk, bridal & festive zari weaves',
    image: CATEGORY_IMAGES['silk-pattu'],
    spanClass: 'lg:col-span-6 lg:row-span-2 aspect-[4/3] lg:aspect-auto lg:min-h-[420px]',
  },
  {
    id: 'cotton-poonam',
    index: '02',
    title: 'Cotton & Poonam',
    titleTa: 'காட்டன் & பூனம்',
    subtitle: 'Breathable everyday drapes & Chettinad weaves',
    image: CATEGORY_IMAGES['cotton-poonam'],
    spanClass: 'lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:min-h-[202px]',
  },
  {
    id: 'blouses-linings',
    index: '03',
    title: 'Blouses & Linings',
    titleTa: 'பிளவுஸ் & லைனிங்',
    subtitle: 'Kalamkari, embroidery & matching linings',
    image: CATEGORY_IMAGES['blouses-linings'],
    spanClass: 'lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:min-h-[202px]',
  },
  {
    id: 'lehengas-ethnic',
    index: '04',
    title: 'Lehengas & Sets',
    titleTa: 'லெஹங்கா & செட்',
    subtitle: 'Festive pleated ensembles & celebration sets',
    image: CATEGORY_IMAGES['lehengas-ethnic'],
    spanClass: 'lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:min-h-[202px]',
  },
  {
    id: 'western-wear',
    index: '05',
    title: 'Western Wear',
    titleTa: 'வெஸ்டர்ன் உடைகள்',
    subtitle: 'Modern tops, kurtis, frocks & 3-piece sets',
    image: CATEGORY_IMAGES['western-wear'],
    spanClass: 'lg:col-span-3 aspect-[4/3] lg:aspect-auto lg:min-h-[202px]',
  },
];

const MARQUEE_ITEMS = [
  'Kanchipuram Silk',
  'Pure Cotton & Poonam',
  'Designer Sarees',
  'Bridal & Kalamkari Blouses',
  'Festive Lehengas',
  'Western Tops & Kurtis',
  'Direct Showroom Pricing',
];

export function AtelierMarqueeRibbon() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div
      aria-hidden="true"
      className="group overflow-hidden border-y border-[#E2E8F0] dark:border-[#1E293B] bg-[#F1F5F9]/75 dark:bg-[#0F172A] py-3"
    >
      <div className="atelier-marquee-track group-hover:[animation-play-state:paused] flex items-center gap-8 text-[12px] font-medium tracking-[0.14em] text-[#64748B] dark:text-[#94A3B8]">
        {repeated.map((label, idx) => (
          <span key={`${label}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
            <span>{label}</span>
            <span className="text-[#B68B3D] dark:text-[#E7C98A]">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

interface SignatureCollectionsGridProps {
  language: LanguageCode;
  categoryCounts: Partial<Record<'all' | CategoryId, number>>;
  onSelectCategory: (cat: CategoryId) => void;
}

export function SignatureCollectionsGrid({
  language,
  categoryCounts,
  onSelectCategory,
}: SignatureCollectionsGridProps) {
  const curatedTotal = LOOKBOOK_TILES.reduce(
    (sum, tile) => sum + (categoryCounts[tile.id] ?? 0),
    0
  );

  const jumpToCatalog = () => {
    window.setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-16 space-y-6">
      <RevealOnScroll className="luxury-lookbook-intro relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-gradient-to-br from-[#FFFFFF] via-[#F8FAFC] to-[#EFF6FF]/85 dark:from-[#0F172A] dark:via-[#0F172A] dark:to-[#1E293B]/75 shadow-[0_14px_34px_-22px_rgba(15,23,42,0.22)]">
        <FloralLineArt variant="corner" className="absolute -top-2 right-0 w-36 h-36 opacity-80" />
        <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.18em] text-[#1D4ED8] dark:text-[#60A5FA]">
              <span aria-hidden="true" className="w-7 h-px bg-[#1D4ED8] dark:bg-[#60A5FA]" />
              <span>{language === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட தொகுப்புகள்' : 'Curated Textile Lookbook'}</span>
            </div>
            <h2
              data-cinema-headline
              className="font-display text-3xl sm:text-[2.6rem] font-semibold leading-[1.08] tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
              style={{ textWrap: 'balance' }}
            >
              {language === 'ta' ? 'சிறப்பு சேலை & ஆடை வகைகள்' : 'Signature Collections'}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-xl">
              {language === 'ta'
                ? 'ஒவ்வொரு தொகுப்பையும் தேர்வு செய்து நேரடி கடை விலைப்பட்டியலை உடனே பார்க்கவும்.'
                : 'Explore heritage weaves, festive drapes, and modern silhouettes directly from our showroom floor archive.'}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-6 lg:gap-8 shrink-0">
            <div className="flex items-center gap-6 text-left">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold leading-none tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  <AnimatedCounter value={LOOKBOOK_TILES.length} />
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 whitespace-nowrap">
                  {language === 'ta' ? 'சிறப்பு வகைகள்' : 'Curated Edits'}
                </p>
              </div>
              <span aria-hidden="true" className="h-9 w-px bg-[#CBD5E1] dark:bg-[#334155]" />
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold leading-none tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                  <AnimatedCounter value={curatedTotal} />
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 whitespace-nowrap">
                  {language === 'ta' ? 'நேரடி இருப்பு' : 'Archive Designs'}
                </p>
              </div>
            </div>

            <a
              href="#catalog"
              data-cinema-magnetic
              className="btn-silk-shimmer luxury-gold-button inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold tracking-[0.06em] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <span>{language === 'ta' ? 'அனைத்தும் பார்க்க' : 'Explore All'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <nav
          aria-label="Signature collection shortcuts"
          className="px-6 sm:px-8 py-3 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/80 dark:bg-[#020617]/50 flex items-center gap-x-6 gap-y-2 overflow-x-auto no-scrollbar"
        >
          {LOOKBOOK_TILES.map((tile) => {
            const count = categoryCounts[tile.id] ?? 0;
            const displayTitle = language === 'ta' ? tile.titleTa : tile.title;
            return (
              <button
                key={`jump-${tile.id}`}
                type="button"
                onClick={() => {
                  onSelectCategory(tile.id);
                  jumpToCatalog();
                }}
                className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <span className="font-mono-num text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">{tile.index}.</span>
                <span className="group-hover:underline underline-offset-4">{displayTitle}</span>
                <span className="font-mono-num text-[11px] text-[#94A3B8] dark:text-[#64748B]">({count})</span>
              </button>
            );
          })}
        </nav>
      </RevealOnScroll>

      <div data-cinema-reveal className="luxury-bento-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
        {LOOKBOOK_TILES.map((tile, idx) => (
          <PortfolioTiltCard
            key={tile.id}
            tile={tile}
            idx={idx}
            language={language}
            count={categoryCounts[tile.id] ?? 0}
            onClick={() => {
              onSelectCategory(tile.id);
              window.setTimeout(() => {
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
          />
        ))}
      </div>
    </section>
  );
}

interface PortfolioTiltCardProps {
  tile: LookbookTile;
  idx: number;
  language: LanguageCode;
  count: number;
  onClick: () => void;
}

function PortfolioTiltCard({ tile, idx, language, count, onClick }: PortfolioTiltCardProps) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const sx = useSpring(rawX, { stiffness: 180, damping: 24, mass: 0.5 });
  const sy = useSpring(rawY, { stiffness: 180, damping: 24, mass: 0.5 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-4.5, 4.5]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [4.5, -4.5]);
  const [glintPos, setGlintPos] = useState({ x: 50, y: 50, active: false });

  const displayTitle = language === 'ta' ? tile.titleTa : tile.title;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.5, delay: idx * 0.06, ease: SILK_EASE }}
      style={{
        transformPerspective: 1000,
        rotateX,
        rotateY,
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        rawX.set(px - 0.5);
        rawY.set(py - 0.5);
        setGlintPos({ x: px * 100, y: py * 100, active: true });
      }}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
        setGlintPos((prev) => ({ ...prev, active: false }));
      }}
      onClick={onClick}
      className={`luxury-bento-card group relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] text-left cursor-pointer transition-shadow duration-300 hover:shadow-[0_22px_44px_-18px_rgba(29,78,216,0.28)] will-change-transform ${tile.spanClass}`}
    >
      <div data-cinema-silk-mask className="absolute inset-0 overflow-hidden">
        <img
          src={tile.image}
          alt={displayTitle}
          referrerPolicy="no-referrer"
          data-cinema-parallax-img
          className="w-full h-[112%] -mt-[6%] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
          loading="lazy"
        />
      </div>
      {/* Subtle cursor-tracking silk specular gleam */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          glintPos.active ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: `radial-gradient(280px circle at ${glintPos.x}% ${glintPos.y}%, rgba(254, 243, 199, 0.22), transparent 65%)`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/86 via-[#0F172A]/22 to-transparent transition-opacity duration-300" />
      <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-between text-[#F8FAFC]">
        <div className="flex items-center justify-between text-[11px] tracking-[0.14em] text-[#BFDBFE]">
          <span className="font-mono-num">{tile.index}.</span>
          <span className="font-mono-num">{count} items</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-none text-white">
              {displayTitle}
            </h3>
            <p className="text-xs text-[#F1F5F9] line-clamp-1 max-w-sm">
              {tile.subtitle}
            </p>
          </div>
          <span className="w-9 h-9 rounded-full border border-[#BFDBFE]/55 bg-white/10 backdrop-blur-xs flex items-center justify-center text-[#F8FAFC] shrink-0 transition-all duration-200 group-hover:bg-[#1D4ED8] group-hover:border-[#1D4ED8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </motion.button>
  );
}
