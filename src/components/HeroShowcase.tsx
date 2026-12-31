import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isValidAdminImageUrl } from '../utils/imageUpload';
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

export function HeroShowcase({
  defaultImage,
  hoverTitle,
  promoSlides,
  onSelectBarcode,
}: HeroShowcaseProps) {
  const slides = useMemo<ResolvedSlide[]>(() => {
    const activePromos = promoSlides
      .filter((s) => s.active && Boolean(s.imageUrl) && isValidAdminImageUrl(s.imageUrl))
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

    return [
      {
        id: 'default-hero',
        imageUrl: defaultImage,
        title: hoverTitle,
        subtitle: 'Sarees, Blouses, Western Tops & Everyday Family Apparel',
        isDefault: true,
      },
      ...activePromos,
    ];
  }, [defaultImage, hoverTitle, promoSlides]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= slides.length) setActiveIndex(0);
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[activeIndex] || slides[0];
  const clickable = Boolean(current.productBarcode && onSelectBarcode);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onClick={() => {
        if (clickable && current.productBarcode && onSelectBarcode) {
          onSelectBarcode(current.productBarcode);
        }
      }}
      title={hoverTitle}
      className={`group relative aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F1F5F9] dark:bg-[#0F172A] shadow-[0_18px_45px_-26px_rgba(15,23,42,0.17)] ${
        clickable ? 'cursor-pointer' : ''
      }`}
    >
      <img
        src={current.imageUrl}
        alt={current.title || hoverTitle}
        title={hoverTitle}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
      />

      {/* Hairline inner rose-gold frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-xl border border-[#BFDBFE]/45 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      />

      {/* Refined hover caption — keeps photography serene at rest and reveals editorial details on hover */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F172A]/86 via-[#0F172A]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6 sm:p-8">
        <div className="space-y-1.5 text-[#F8FAFC] transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
          <div className="flex items-center gap-2.5 flex-wrap text-[11px] font-medium tracking-[0.14em] text-[#BFDBFE]">
            <span>{hoverTitle}</span>
            {current.badge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#F8FAFC]">{current.badge}</span>
              </>
            )}
          </div>
          {!current.isDefault && (
            <p className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-white">
              {current.title}
            </p>
          )}
          {current.subtitle && (
            <p className="text-xs sm:text-sm text-[#F1F5F9] max-w-md">
              {current.subtitle}
              {clickable ? ' · Click to view piece' : ''}
            </p>
          )}
        </div>
      </div>

      {/* Subtle promo slide controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous promotional slide"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#F8FAFC]/92 dark:bg-[#0F172A]/92 text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next promotional slide"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev + 1) % slides.length);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#F8FAFC]/92 dark:bg-[#0F172A]/92 text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-[#1D4ED8] hover:text-white hover:border-[#1D4ED8] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer shadow-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 right-5 flex items-center gap-1.5 z-10">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${s.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  idx === activeIndex
                    ? 'w-7 bg-[#BFDBFE]'
                    : 'w-2 bg-white/55 hover:bg-white/90'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
