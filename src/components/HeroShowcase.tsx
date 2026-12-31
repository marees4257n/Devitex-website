import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/pdfCatalog';
import { isValidAdminImageUrl } from '../utils/imageUpload';
import { isPromoSlideLive } from '../utils/promoSchedule';
import type { PromoSlide } from '../types';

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

  const pointerStartXRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const dragMovedRef = useRef(false);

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

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={hoverTitle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={() => {
        if (dragMovedRef.current) {
          dragMovedRef.current = false;
          return;
        }
        if (clickable && current.productBarcode && onSelectBarcode) {
          onSelectBarcode(current.productBarcode);
        }
      }}
      title={hoverTitle}
      className={`group relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] shadow-[0_18px_45px_-26px_rgba(15,23,42,0.22)] select-none touch-pan-y ${
        dragging ? 'cursor-grabbing' : clickable ? 'cursor-pointer' : 'cursor-grab'
      }`}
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

              {/* Subtle inner frame */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-3 rounded-xl border border-[#BFDBFE]/45 transition-opacity duration-700 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Automatic editorial caption overlay — always revealed smoothly on the active slide */}
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/88 via-[#0F172A]/28 to-transparent transition-opacity duration-700 flex flex-col justify-end p-6 sm:p-8 pb-16 sm:pb-16 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div
                  className={`space-y-1.5 text-[#F8FAFC] transition-all duration-700 ease-out ${
                    isActive ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                  }`}
                >
                  <div className="flex items-center flex-wrap gap-2">
                    <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#BFDBFE]/95">
                      {hoverTitle}
                    </p>
                    {slide.badge && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white text-[10px] font-semibold tracking-[0.08em] uppercase whitespace-nowrap">
                        {slide.badge}
                      </span>
                    )}
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-white drop-shadow-sm">
                    {slide.title}
                  </p>
                  {slide.subtitle && (
                    <p className="text-xs sm:text-sm text-[#E2E8F0] max-w-md leading-relaxed">
                      {slide.subtitle}
                      {slide.productBarcode && onSelectBarcode ? ' · Tap to view piece' : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Always-visible manual slide controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous promotional slide"
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(activeIndex - 1);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md text-[#0F172A] dark:text-[#F8FAFC] border border-white/60 dark:border-[#334155] flex items-center justify-center hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer shadow-md"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next promotional slide"
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(activeIndex + 1);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md text-[#0F172A] dark:text-[#F8FAFC] border border-white/60 dark:border-[#334155] flex items-center justify-center hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer shadow-md"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Bottom bar: slide indicator dots */}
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
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeIndex
                      ? 'w-8 bg-[#60A5FA] shadow-sm'
                      : 'w-2 bg-white/60 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Animated auto-slide progress bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/15 z-10">
            <div
              key={`${activeIndex}-${resetKey}`}
              className="h-full bg-gradient-to-r from-[#60A5FA] to-[#BFDBFE] transition-[width] ease-linear"
              style={{
                width: isAutoPaused ? '0%' : progressFilled ? '100%' : '0%',
                transitionDuration: isAutoPaused ? '0ms' : `${SLIDE_INTERVAL_MS}ms`,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
