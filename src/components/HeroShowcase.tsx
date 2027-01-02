import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { CATEGORY_IMAGES, SAREE_360_IMAGES } from '../data/pdfCatalog';
import { isValidAdminImageUrl } from '../utils/imageUpload';
import { isPromoSlideLive } from '../utils/promoSchedule';
import type { PromoSlide } from '../types';
import { SILK_EASE, SPRING_CRISP } from './MotionPrimitives';
import { SilkFabricCanvas, type PointerNorm } from './SilkFabricCanvas';

const HERO_MODEL_OPTIONS = [
  { id: 'blue', label: 'Royal Blue', hex: '#6E1020', image: SAREE_360_IMAGES.blueFront },
  { id: 'maroon', label: 'Temple Maroon', hex: '#7F1D1D', image: SAREE_360_IMAGES.maroonFront },
  { id: 'emerald', label: 'Emerald Green', hex: '#047857', image: SAREE_360_IMAGES.emeraldFront },
] as const;

interface HeroShowcaseProps {
  defaultImage: string;
  hoverTitle: string;
  promoSlides: PromoSlide[];
  onSelectBarcode?: (barcode: string) => void;
}

interface ResolvedSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle?: string;
  badge?: string;
  productBarcode?: string;
  isDefault: boolean;
}

const SLIDE_INTERVAL_MS = 4500;
const SWIPE_THRESHOLD_PX = 45;

export function HeroShowcase({
  defaultImage,
  hoverTitle,
  promoSlides,
  onSelectBarcode,
}: HeroShowcaseProps) {
  const hasScheduledSlides = useMemo(
    () => promoSlides.some((s) => Boolean(s.startAt || s.endAt)),
    [promoSlides]
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!hasScheduledSlides) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [hasScheduledSlides]);

  const slides = useMemo<ResolvedSlide[]>(() => {
    const activePromos = promoSlides
      .filter(
        (s) =>
          isPromoSlideLive(s, nowMs) &&
          Boolean(s.imageUrl) &&
          isValidAdminImageUrl(s.imageUrl)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => ({
        id: s.id,
        imageUrl: s.imageUrl,
        title: s.title || hoverTitle,
        subtitle: s.subtitle,
        badge: s.badge,
        productBarcode: s.productBarcode,
        isDefault: false,
      }));

    const fallbackPromos: ResolvedSlide[] =
      activePromos.length > 0
        ? activePromos
        : [
            {
              id: 'curated-silk-pattu',
              imageUrl: CATEGORY_IMAGES['silk-pattu'],
              title: 'Silk & Pattu Showcase',
              subtitle: 'Handpicked bridal & festive weaves crafted for Tamil Nadu celebrations',
              badge: 'Featured Edit',
              isDefault: false,
            },
            {
              id: 'curated-cotton-poonam',
              imageUrl: CATEGORY_IMAGES['cotton-poonam'],
              title: 'Cotton & Poonam Classics',
              subtitle: 'Breathable everyday drapes designed for comfort and effortless grace',
              badge: 'Daily Favorites',
              isDefault: false,
            },
            {
              id: 'curated-blouses',
              imageUrl: CATEGORY_IMAGES['blouses-linings'],
              title: 'Designer Blouses & Linings',
              subtitle: 'Tailored fits and vibrant shades to pair with every saree in your wardrobe',
              badge: 'New Season',
              isDefault: false,
            },
          ];

    return [
      {
        id: 'default-hero',
        imageUrl: defaultImage,
        title: hoverTitle,
        subtitle: 'Sarees, Blouses, Western Tops & Everyday Family Apparel',
        badge: 'Showroom Edit',
        isDefault: true,
      },
      ...fallbackPromos,
    ];
  }, [defaultImage, hoverTitle, promoSlides, nowMs]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [progressFilled, setProgressFilled] = useState(false);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [heroModelId, setHeroModelId] = useState<'blue' | 'maroon' | 'emerald'>('blue');
  const [revealing, setRevealing] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!revealing) return;
    const timer = window.setTimeout(() => {
      setRevealing(false);
    }, 1950);
    return () => window.clearTimeout(timer);
  }, [revealing]);

  const pointerStartXRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);

  // Smooth zero-rerender pointer ref for Three.js silk wave ripples + 3D parallax springs
  const pointerRef = useRef<PointerNorm>({ x: 0, y: 0, u: 0.5, v: 0.5, active: false });
  const rawPx = useMotionValue(0);
  const rawPy = useMotionValue(0);
  const smoothPx = useSpring(rawPx, { stiffness: 130, damping: 22, mass: 0.6 });
  const smoothPy = useSpring(rawPy, { stiffness: 130, damping: 22, mass: 0.6 });
  const tiltRotateY = useTransform(smoothPx, [-1, 1], [-2.8, 2.8]);
  const tiltRotateX = useTransform(smoothPy, [-1, 1], [2.4, -2.4]);
  const captionShiftX = useTransform(smoothPx, [-1, 1], [-6, 6]);
  const captionShiftY = useTransform(smoothPy, [-1, 1], [-4, 4]);
  const frameShiftX = useTransform(smoothPx, [-1, 1], [5, -5]);
  const frameShiftY = useTransform(smoothPy, [-1, 1], [4, -4]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const u = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const nx = u * 2 - 1;
    const ny = v * 2 - 1;
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
    pointerRef.current.u = u;
    pointerRef.current.v = v;
    pointerRef.current.active = true;
    rawPx.set(nx);
    rawPy.set(ny);
  };

  const handleHeroMouseLeave = () => {
    setHovered(false);
    pointerRef.current.active = false;
    rawPx.set(0);
    rawPy.set(0);
  };

  const isAutoPaused = hovered || dragging || slides.length <= 1;

  useEffect(() => {
    if (activeIndex >= slides.length) setActiveIndex(0);
  }, [activeIndex, slides.length]);

  useEffect(() => {
    setProgressFilled(false);
    if (isAutoPaused) return;
    const raf = window.requestAnimationFrame(() => {
      setProgressFilled(true);
    });
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
      setResetKey((k) => k + 1);
    }, SLIDE_INTERVAL_MS);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, [slides.length, isAutoPaused, activeIndex, resetKey]);

  const goToSlide = (nextIdx: number) => {
    const wrapped = (nextIdx + slides.length) % slides.length;
    setActiveIndex(wrapped);
    setResetKey((k) => k + 1);
    setProgressFilled(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (slides.length <= 1) return;
    if ((e.target as HTMLElement).closest('button')) return;
    pointerStartXRef.current = e.clientX;
    pointerIdRef.current = e.pointerId;
    dragMovedRef.current = false;
    setDragging(true);
    setDragOffsetX(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerStartXRef.current === null) return;
    const delta = e.clientX - pointerStartXRef.current;
    if (Math.abs(delta) > 6) {
      dragMovedRef.current = true;
    }
    setDragOffsetX(delta);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerStartXRef.current === null) return;
    const delta = e.clientX - pointerStartXRef.current;
    if (pointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerIdRef.current);
      } catch {
        // ignore
      }
    }
    pointerStartXRef.current = null;
    pointerIdRef.current = null;
    setDragging(false);
    setDragOffsetX(0);

    if (delta <= -SWIPE_THRESHOLD_PX) {
      goToSlide(activeIndex + 1);
    } else if (delta >= SWIPE_THRESHOLD_PX) {
      goToSlide(activeIndex - 1);
    }
  };

  const current = slides[activeIndex] || slides[0];
  const clickable = Boolean(current.productBarcode && onSelectBarcode);
  const activeHeroModel =
    HERO_MODEL_OPTIONS.find((m) => m.id === heroModelId) || HERO_MODEL_OPTIONS[0];

  return (
    <motion.div
      role="region"
      aria-roledescription="carousel"
      aria-label={hoverTitle}
      style={{
        transformPerspective: 1200,
        rotateX: tiltRotateX,
        rotateY: tiltRotateY,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleHeroMouseMove}
      onMouseLeave={handleHeroMouseLeave}
      onPointerDown={heroFlipped ? undefined : handlePointerDown}
      onPointerMove={heroFlipped ? undefined : handlePointerMove}
      onPointerUp={heroFlipped ? undefined : finishDrag}
      onPointerCancel={heroFlipped ? undefined : finishDrag}
      onClick={() => {
        if (heroFlipped) return;
        if (dragMovedRef.current) {
          dragMovedRef.current = false;
          return;
        }
        if (clickable && current.productBarcode && onSelectBarcode) {
          onSelectBarcode(current.productBarcode);
        }
      }}
      title={hoverTitle}
      className={`group relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] shadow-[0_18px_45px_-26px_rgba(15,23,42,0.22)] select-none touch-pan-y will-change-transform ${
        dragging ? 'cursor-grabbing' : clickable && !heroFlipped ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* Top-right 3D Flip toggle button (Campaign <-> Model Showcase) */}
      <button
        type="button"
        data-testid="hero-3d-flip-btn"
        aria-pressed={heroFlipped}
        onClick={(e) => {
          e.stopPropagation();
          setHeroFlipped((f) => !f);
        }}
        className="absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A]/82 hover:bg-[#6E1020] text-white text-[10px] sm:text-[11px] font-semibold backdrop-blur-md border border-white/25 shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
      >
        <RefreshCw
          className={`w-3 h-3 text-sky-300 transition-transform duration-500 ${
            heroFlipped ? 'rotate-180' : ''
          }`}
        />
        <span>{heroFlipped ? 'Campaign View' : '3D Model Flip'}</span>
      </button>

      {/* 3D Flip Stage */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: heroFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative h-full w-full will-change-transform"
      >
        {/* FRONT FACE: Editorial Campaign Slides + Three.js Silk Wave */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
          className="absolute inset-0 h-full w-full overflow-hidden rounded-2xl"
        >
      {/* Smooth horizontal slide track */}
      <div
        className={`flex h-full w-full ${
          dragging ? '' : 'transition-transform duration-700 ease-out'
        }`}
        style={{
          transform: `translateX(calc(-${activeIndex * 100}% + ${dragOffsetX}px))`,
        }}
      >
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div key={slide.id} className="relative h-full w-full shrink-0 overflow-hidden">
              <img
                src={slide.imageUrl}
                alt={slide.title || hoverTitle}
                draggable={false}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-[4500ms] ease-out ${
                  isActive ? 'scale-[1.06]' : 'scale-100'
                }`}
              />

              {/* Subtle inner frame with gentle depth parallax */}
              <motion.div
                aria-hidden="true"
                style={{ x: frameShiftX, y: frameShiftY }}
                className={`pointer-events-none absolute inset-3 rounded-xl border border-[#BFDBFE]/45 transition-opacity duration-700 z-[4] ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Three.js continuous realistic silk saree wave simulation overlay */}
      <SilkFabricCanvas
        imageUrl={current.imageUrl}
        pointerRef={pointerRef}
        isActive={!dragging && !revealing && !heroFlipped}
        className="z-[2]"
      />

      {/* Cinematic silk light sheen sweeping softly above the fabric wave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] overflow-hidden"
      >
        <div className="hero-silk-sheen absolute -inset-y-8 w-[42%] bg-gradient-to-r from-transparent via-amber-100/[0.11] to-transparent" />
        {/* Preserves exact editorial gradient legibility above the WebGL silk layer */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/82 via-[#0F172A]/22 to-transparent" />
      </div>

      {/* Always-crisp active caption layer above the Three.js silk wave */}
      <div className="pointer-events-none absolute inset-0 z-[6] flex flex-col justify-end p-3.5 pb-10 sm:p-8 sm:pb-16">
        <motion.div
          key={`top-cap-${current.id}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: SILK_EASE }}
          style={{ x: captionShiftX, y: captionShiftY }}
          className="space-y-1 sm:space-y-1.5 text-[#F8FAFC] px-0.5 sm:px-1 max-w-[88%] sm:max-w-full"
        >
          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
            <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.11em] uppercase text-[#BFDBFE]/95 truncate max-w-full">
              {hoverTitle}
            </p>
            {current.badge && (
              <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[9px] sm:text-[10px] font-semibold tracking-[0.08em] uppercase whitespace-nowrap">
                {current.badge}
              </span>
            )}
          </div>
          <p className="font-display text-xl sm:text-3xl font-semibold leading-tight text-white drop-shadow-sm line-clamp-2">
            {current.title}
          </p>
          {current.subtitle && (
            <p className="text-[11px] sm:text-sm text-[#E2E8F0] max-w-md leading-snug sm:leading-relaxed line-clamp-2">
              {current.subtitle}
              {current.productBarcode && onSelectBarcode ? ' · Tap to view piece' : ''}
            </p>
          )}
        </motion.div>
      </div>

      {/* One-Time Rising Sea Wave Reveal Overlay (bottom to top) */}
      <AnimatePresence>
        {revealing && (
          <div
            data-testid="promo-sea-wave-reveal"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {/* Deep ocean swell rising from bottom to top */}
            <motion.svg
              viewBox="0 0 1200 1000"
              preserveAspectRatio="none"
              initial={{ y: '8%' }}
              animate={{ y: '-118%' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 -bottom-[20%] w-full h-[145%] will-change-transform"
            >
              <defs>
                <linearGradient id="seaWaveDeep" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.92" />
                  <stop offset="22%" stopColor="#6E1020" stopOpacity="0.97" />
                  <stop offset="62%" stopColor="#3B0A13" />
                  <stop offset="100%" stopColor="#020617" />
                </linearGradient>
                <linearGradient id="seaWaveFoam" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.9" />
                </linearGradient>
              </defs>
              <path
                d="M0,120 C160,30 320,190 480,105 C640,20 800,185 960,95 C1060,40 1140,85 1200,110 L1200,1000 L0,1000 Z"
                fill="url(#seaWaveDeep)"
              />
              {/* Sea foam crest highlight along the leading wave ridge */}
              <path
                d="M0,120 C160,30 320,190 480,105 C640,20 800,185 960,95 C1060,40 1140,85 1200,110"
                fill="none"
                stroke="url(#seaWaveFoam)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Soft inner tide shimmer curve */}
              <path
                d="M0,210 C185,125 360,265 560,190 C760,115 975,260 1200,185"
                fill="none"
                stroke="rgba(186,230,253,0.34)"
                strokeWidth="20"
              />
              <path
                d="M0,330 C210,255 410,385 650,310 C890,235 1040,360 1200,300"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="26"
              />
            </motion.svg>

            {/* Translucent azure surface wave gliding slightly ahead from bottom to top */}
            <motion.svg
              viewBox="0 0 1200 1000"
              preserveAspectRatio="none"
              initial={{ y: '12%', opacity: 0.85 }}
              animate={{ y: '-128%', opacity: 0.25 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.56, delay: 0.02, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 -bottom-[20%] w-full h-[140%] will-change-transform"
            >
              <defs>
                <linearGradient id="seaWaveCrest" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.62" />
                  <stop offset="40%" stopColor="#9E2438" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#3B0A13" stopOpacity="0.15" />
                </linearGradient>
              </defs>
              <path
                d="M0,150 C200,220 380,45 580,145 C780,245 990,55 1200,130 L1200,1000 L0,1000 Z"
                fill="url(#seaWaveCrest)"
              />
              <path
                d="M0,150 C200,220 380,45 580,145 C780,245 990,55 1200,130"
                fill="none"
                stroke="rgba(224,242,254,0.75)"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </motion.svg>

            {/* Subtle rising sea-mist sheen */}
            <motion.div
              initial={{ y: '100%', opacity: 0.65 }}
              animate={{ y: '-115%', opacity: 0 }}
              transition={{ duration: 1.35, ease: SILK_EASE }}
              className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-sky-200/35 via-white/15 to-transparent"
            />
          </div>
        )}
      </AnimatePresence>

      {/* Always-visible manual slide controls */}
      {slides.length > 1 && (
        <>
          <motion.button
            type="button"
            aria-label="Previous promotional slide"
            whileHover={{ scale: 1.1, x: -2 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_CRISP}
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(activeIndex - 1);
            }}
            className="absolute left-3 top-[42%] sm:top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md text-[#0F172A] dark:text-[#F8FAFC] border border-white/60 dark:border-[#334155] flex items-center justify-center hover:bg-[#6E1020] hover:text-white hover:border-[#6E1020] transition-colors duration-200 cursor-pointer shadow-md"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
          <motion.button
            type="button"
            aria-label="Next promotional slide"
            whileHover={{ scale: 1.1, x: 2 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_CRISP}
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(activeIndex + 1);
            }}
            className="absolute right-3 top-[42%] sm:top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md text-[#0F172A] dark:text-[#F8FAFC] border border-white/60 dark:border-[#334155] flex items-center justify-center hover:bg-[#6E1020] hover:text-white hover:border-[#6E1020] transition-colors duration-200 cursor-pointer shadow-md"
          >
            <ChevronRight className="w-4 h-4" />
          </motion.button>

          {/* Bottom bar: slide indicator dots with shared-element morph */}
          <div className="absolute bottom-4 left-6 right-5 flex items-center justify-end gap-3 z-10">
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Show slide ${idx + 1}: ${s.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(idx);
                  }}
                  className="relative h-2.5 flex items-center justify-center cursor-pointer px-0.5"
                >
                  {idx === activeIndex ? (
                    <motion.span
                      layoutId="heroSlideActiveDot"
                      transition={SPRING_CRISP}
                      className="block h-2 w-8 rounded-full bg-[#DFB15B] shadow-sm"
                    />
                  ) : (
                    <span className="block h-2 w-2 rounded-full bg-white/60 hover:bg-white transition-colors" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Animated auto-slide progress bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15 z-10">
            <div
              key={`${activeIndex}-${resetKey}`}
              className="h-full bg-gradient-to-r from-[#DFB15B] to-[#BFDBFE] transition-[width] ease-linear"
              style={{
                width: isAutoPaused ? '0%' : progressFilled ? '100%' : '0%',
                transitionDuration: isAutoPaused ? '0ms' : `${SLIDE_INTERVAL_MS}ms`,
              }}
            />
          </div>
        </>
      )}
        </div>

        {/* BACK FACE: Interactive 3D Model Showcase with instant saree color switch */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 h-full w-full overflow-hidden rounded-2xl bg-[#F4F3F0] dark:bg-[#0F172A] flex items-center justify-center"
        >
          <img
            src={activeHeroModel.image}
            alt={`DEVITEX ${activeHeroModel.label} saree model showcase`}
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top transition-all duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/82 via-[#0F172A]/12 to-transparent"
          />
          <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 z-10 flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-0.5 text-white">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BFDBFE]">
                3D Model Showcase
              </p>
              <p className="font-display text-lg sm:text-2xl font-semibold leading-tight">
                {activeHeroModel.label} Silk Drape
              </p>
            </div>
            <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-[#0F172A]/78 backdrop-blur-md border border-white/20">
              {HERO_MODEL_OPTIONS.map((opt) => {
                const active = opt.id === heroModelId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={`Preview ${opt.label} saree on model`}
                    aria-pressed={active}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroModelId(opt.id);
                    }}
                    className={`w-6 h-6 rounded-full border-2 transition-all cursor-pointer ${
                      active
                        ? 'scale-115 border-white ring-2 ring-[#DFB15B]'
                        : 'border-white/50 hover:scale-105'
                    }`}
                    style={{ backgroundColor: opt.hex }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
