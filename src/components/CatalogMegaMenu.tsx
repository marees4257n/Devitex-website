import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Flame,
  Gem,
  Layers,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../data/pdfCatalog';
import type { CategoryId, LanguageCode } from '../types';

export type MegaPriceBand = 'all' | 'under-299' | '300-599' | '600-999' | '1000-plus';

export interface CatalogFilterPick {
  category: 'all' | CategoryId;
  query?: string;
  priceBand?: MegaPriceBand;
}

interface MegaLinkItem {
  label: string;
  labelTa?: string;
  isNew?: boolean;
  isHot?: boolean;
  pick: CatalogFilterPick;
}

interface MegaColumn {
  id: string;
  heading: string;
  headingTa: string;
  subtitle: string;
  subtitleTa: string;
  viewAllCategory?: 'all' | CategoryId;
  icon: typeof Sparkles;
  spotlightImage: string;
  spotlightTag: string;
  spotlightTitle: string;
  spotlightCta: string;
  spotlightPick: CatalogFilterPick;
  subColumns?: [MegaLinkItem[], MegaLinkItem[]];
  items?: MegaLinkItem[];
}

const MEGA_COLUMNS: MegaColumn[] = [
  {
    id: 'silk',
    heading: 'Silk & Pattu',
    headingTa: 'பட்டு & சில்க்',
    subtitle: 'Bridal & temple weaves',
    subtitleTa: 'திருமண & கோவில் பட்டு',
    viewAllCategory: 'silk-pattu',
    icon: Gem,
    spotlightImage: CATEGORY_IMAGES['silk-pattu'],
    spotlightTag: 'Trending Edit',
    spotlightTitle: 'Kanchipuram & Bridal Mayil Pattu',
    spotlightCta: 'Shop Silk Edit',
    spotlightPick: { category: 'silk-pattu' },
    items: [
      { label: 'Kanchipuram Pattu', labelTa: 'காஞ்சிபுரம் பட்டு', isNew: true, pick: { category: 'silk-pattu', query: 'KANCHIPURAM' } },
      { label: 'Soft Silk Saree', labelTa: 'சாஃப்ட் சில்க்', isHot: true, pick: { category: 'silk-pattu', query: 'SOFT SILK' } },
      { label: 'Bridal Mayil Pattu', labelTa: 'மணமகள் மயில் பட்டு', isNew: true, pick: { category: 'silk-pattu', query: 'Bridal' } },
      { label: 'Japan Silk', labelTa: 'ஜப்பான் சில்க்', pick: { category: 'silk-pattu', query: 'JAPAN SILK' } },
      { label: 'Ganga Pattu', labelTa: 'கங்கா பட்டு', pick: { category: 'silk-pattu', query: 'GANGA PATTU' } },
      { label: 'Lucknavi Silk', labelTa: 'லக்னவி சில்க்', isNew: true, pick: { category: 'silk-pattu', query: 'LUCKNAVI' } },
      { label: 'Silk · Under ₹600', labelTa: 'பட்டு · ₹600 கீழ்', pick: { category: 'silk-pattu', priceBand: '300-599' } },
      { label: 'Silk · ₹600 – ₹999', labelTa: 'பட்டு · ₹600 – ₹999', pick: { category: 'silk-pattu', priceBand: '600-999' } },
      { label: 'Silk · ₹1,000+', labelTa: 'பட்டு · ₹1,000+', pick: { category: 'silk-pattu', priceBand: '1000-plus' } },
    ],
  },
  {
    id: 'cotton',
    heading: 'Cotton & Poonam',
    headingTa: 'காட்டன் & பூனம்',
    subtitle: 'Breezy daily drapes',
    subtitleTa: 'மென்மையான தினசரி சேலை',
    viewAllCategory: 'cotton-poonam',
    icon: Layers,
    spotlightImage: CATEGORY_IMAGES['cotton-poonam'],
    spotlightTag: 'Everyday Icon',
    spotlightTitle: 'Chettinad Cotton & Grape Poonam',
    spotlightCta: 'Shop Cotton Edit',
    spotlightPick: { category: 'cotton-poonam' },
    subColumns: [
      [
        { label: 'Fancy Cotton', labelTa: 'ஃபேன்சி காட்டன்', pick: { category: 'cotton-poonam', query: 'FANCY COTTON' } },
        { label: 'Pure Cotton', labelTa: 'தூய காட்டன்', pick: { category: 'cotton-poonam', query: 'PURE COTTON' } },
        { label: 'Chettinad Cotton', labelTa: 'செட்டிநாடு காட்டன்', isNew: true, pick: { category: 'cotton-poonam', query: 'Chettinad' } },
        { label: 'Chungidi Cotton', labelTa: 'சுங்கடி காட்டன்', pick: { category: 'cotton-poonam', query: 'CHUNGIDI' } },
        { label: 'Mul Mul Cotton', labelTa: 'மல் மல் காட்டன்', pick: { category: 'cotton-poonam', query: 'MUL MUL' } },
        { label: 'Jute Cotton', labelTa: 'ஜூட் காட்டன்', pick: { category: 'cotton-poonam', query: 'JUET' } },
      ],
      [
        { label: 'Poonam Saree', labelTa: 'பூனம் சேலை', isHot: true, pick: { category: 'cotton-poonam', query: 'POONAM' } },
        { label: 'Poonam With Blouse', labelTa: 'பூனம் பிளவுஸுடன்', pick: { category: 'cotton-poonam', query: 'WITH BLOUSE' } },
        { label: 'Grape Saree', labelTa: 'கிரேப் சேலை', isNew: true, pick: { category: 'cotton-poonam', query: 'GRAPE' } },
        { label: 'Grape Box', labelTa: 'கிரேப் பாக்ஸ்', pick: { category: 'cotton-poonam', query: 'GRAPE BOX' } },
        { label: 'Putta Cotton', labelTa: 'புட்டா காட்டன்', pick: { category: 'cotton-poonam', query: 'PUTTA' } },
        { label: 'All Cotton & Poonam', labelTa: 'அனைத்து காட்டன்', pick: { category: 'cotton-poonam' } },
      ],
    ],
  },
  {
    id: 'designer',
    heading: 'Designer & Festive',
    headingTa: 'டிசைனர் & விழாக்காலம்',
    subtitle: 'Party & Insta trends',
    subtitleTa: 'பார்ட்டி & இன்ஸ்டா ட்ரெண்ட்',
    viewAllCategory: 'designer-sarees',
    icon: Sparkles,
    spotlightImage: CATEGORY_IMAGES['lehengas-ethnic'],
    spotlightTag: 'Insta Viral',
    spotlightTitle: 'Ready-to-Wear & Festive Lehengas',
    spotlightCta: 'Explore Festive',
    spotlightPick: { category: 'designer-sarees' },
    items: [
      { label: 'Shilpkala Saree', labelTa: 'ஷில்ப்கலா சேலை', isNew: true, pick: { category: 'designer-sarees', query: 'SHILPKALA' } },
      { label: 'Ready to Wear', labelTa: 'ரெடி டு வியர்', isNew: true, isHot: true, pick: { category: 'designer-sarees', query: 'READY TO WEAR' } },
      { label: 'Insta Trend Sarees', labelTa: 'இன்ஸ்டா ட்ரெண்ட்', isNew: true, pick: { category: 'designer-sarees', query: 'Insta trend' } },
      { label: 'Dhanalaxmi', labelTa: 'தனலட்சுமி', pick: { category: 'designer-sarees', query: 'DHANALAXMI' } },
      { label: 'Tower Border', labelTa: 'டவர் பார்டர்', pick: { category: 'designer-sarees', query: 'TOWER' } },
      { label: 'Kundan Jhalar', labelTa: 'குந்தன் ஜாலர்', pick: { category: 'designer-sarees', query: 'KUNDAN' } },
      { label: 'Stone Work Sarees', labelTa: 'ஸ்டோன் ஒர்க்', pick: { category: 'designer-sarees', query: 'STONE' } },
      { label: 'Lehengas & Sets', labelTa: 'லெஹங்கா & செட்', isNew: true, pick: { category: 'lehengas-ethnic' } },
    ],
  },
  {
    id: 'apparel',
    heading: 'Apparel & Essentials',
    headingTa: 'ஆடைகள் & அத்தியாவசியம்',
    subtitle: 'Blouses, tops & basics',
    subtitleTa: 'பிளவுஸ், டாப்ஸ் & நைட்டி',
    icon: Shirt,
    spotlightImage: CATEGORY_IMAGES['western-wear'],
    spotlightTag: 'Style Corner',
    spotlightTitle: 'Blouses, Western Tops & Comfort Wear',
    spotlightCta: 'Shop Apparel',
    spotlightPick: { category: 'western-wear' },
    items: [
      { label: 'Kalamkari Blouse', labelTa: 'கலம்காரி பிளவுஸ்', isNew: true, pick: { category: 'blouses-linings', query: 'KALAMKARI' } },
      { label: 'Embroidery Blouse', labelTa: 'எம்ப்ராய்டரி பிளவுஸ்', pick: { category: 'blouses-linings', query: 'EMD BLOUSE' } },
      { label: 'Blouses & Linings', labelTa: 'பிளவுஸ் & லைனிங்', pick: { category: 'blouses-linings' } },
      { label: 'Western Tops & Kurtis', labelTa: 'வெஸ்டர்ன் டாப்ஸ்', isNew: true, pick: { category: 'western-wear' } },
      { label: 'Western Frocks', labelTa: 'வெஸ்டர்ன் ஃப்ராக்ஸ்', pick: { category: 'western-wear', query: 'FROCK' } },
      { label: 'Nightwear & Sal', labelTa: 'நைட்டி & லவுஞ்ச்', pick: { category: 'nightwear-lounge' } },
      { label: 'Bottoms & Dupattas', labelTa: 'லெக்கின்ஸ் & துப்பட்டா', pick: { category: 'bottoms-dupattas' } },
      { label: 'Innerwear & Care', labelTa: 'உள்ளாடை & அத்தியாவசியம்', pick: { category: 'essentials' } },
    ],
  },
];

interface CatalogMegaMenuProps {
  language: LanguageCode;
  categoryCounts?: Partial<Record<'all' | CategoryId, number>>;
  onPick: (pick: CatalogFilterPick) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export function CatalogMegaMenu({
  language,
  categoryCounts,
  onPick,
  onMouseEnter,
  onMouseLeave,
}: CatalogMegaMenuProps) {
  const [activeColId, setActiveColId] = useState<string>(MEGA_COLUMNS[0].id);
  const activeCol = MEGA_COLUMNS.find((c) => c.id === activeColId) || MEGA_COLUMNS[0];

  const renderLink = (item: MegaLinkItem) => (
    <button
      key={`${item.label}_${item.pick.category}_${item.pick.query || ''}_${item.pick.priceBand || ''}`}
      type="button"
      role="menuitem"
      onClick={() => onPick(item.pick)}
      className="group/link w-full flex items-center justify-between gap-2 px-2.5 py-1.5 -mx-2.5 rounded-xl text-left text-[13px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-all duration-150 cursor-pointer"
    >
      <span className="flex items-center gap-2 min-w-0">
        <span className="truncate group-hover/link:translate-x-0.5 transition-transform duration-150">
          {language === 'ta' && item.labelTa ? item.labelTa : item.label}
        </span>
        {item.isNew && (
          <span className="shrink-0 px-1.5 py-[1px] rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-[9px] font-bold uppercase tracking-wider leading-tight shadow-xs">
            NEW
          </span>
        )}
        {!item.isNew && item.isHot && (
          <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[9px] font-bold uppercase tracking-wider leading-tight">
            <Flame className="w-2.5 h-2.5" />
            HOT
          </span>
        )}
      </span>
      <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-0 -translate-x-1 group-hover/link:opacity-100 group-hover/link:translate-x-0 transition-all duration-150 text-[#1D4ED8] dark:text-[#60A5FA]" />
    </button>
  );

  return (
    <div
      role="menu"
      aria-label="Catalog categories mega menu"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="hidden md:block absolute left-0 right-0 top-full z-50 w-full bg-[#FFFFFF]/98 dark:bg-[#0B1120]/98 backdrop-blur-xl border-t border-b border-[#E2E8F0] dark:border-[#1E293B] shadow-[0_32px_64px_-20px_rgba(15,23,42,0.22)] animate-[megaIn_180ms_cubic-bezier(0.16,1,0.3,1)]"
    >
      <style>{`
        @keyframes megaIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div className="w-full px-6 lg:px-10 xl:px-14 py-7">
        <div className="grid grid-cols-12 gap-6 items-start">
          {/* 4 Category Columns (col-span-9 or 10 on xl) */}
          <div className="col-span-9 grid grid-cols-4 divide-x divide-[#F1F5F9] dark:divide-[#1E293B]">
            {MEGA_COLUMNS.map((col, idx) => {
              const Icon = col.icon;
              const isColActive = activeCol.id === col.id;
              const catCount = col.viewAllCategory
                ? categoryCounts?.[col.viewAllCategory]
                : undefined;

              return (
                <div
                  key={col.heading}
                  onMouseEnter={() => setActiveColId(col.id)}
                  className={`${idx === 0 ? 'pr-5' : idx === MEGA_COLUMNS.length - 1 ? 'pl-5' : 'px-5'} space-y-3.5 min-w-0`}
                >
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#F1F5F9] dark:border-[#1E293B]">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                          isColActive
                            ? 'bg-[#1D4ED8] text-white shadow-sm'
                            : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1D4ED8] dark:text-[#60A5FA]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        {col.viewAllCategory ? (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => onPick({ category: col.viewAllCategory! })}
                            className="text-left font-display text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer block truncate"
                          >
                            {language === 'ta' ? col.headingTa : col.heading}
                          </button>
                        ) : (
                          <h3 className="font-display text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {language === 'ta' ? col.headingTa : col.heading}
                          </h3>
                        )}
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                          {language === 'ta' ? col.subtitleTa : col.subtitle}
                        </p>
                      </div>
                    </div>
                    {typeof catCount === 'number' && (
                      <span className="font-mono-num text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                        {catCount}
                      </span>
                    )}
                  </div>

                  {col.subColumns ? (
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                      <div className="space-y-0.5">{col.subColumns[0].map(renderLink)}</div>
                      <div className="space-y-0.5">{col.subColumns[1].map(renderLink)}</div>
                    </div>
                  ) : (
                    <div className="space-y-0.5">{col.items?.map(renderLink)}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Dynamic Editorial Spotlight Card */}
          <div className="col-span-3 pl-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => onPick(activeCol.spotlightPick)}
              className="group/card relative w-full h-full min-h-[270px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] text-left cursor-pointer shadow-sm hover:shadow-xl transition-all duration-300"
            >
              <img
                src={activeCol.spotlightImage || HERO_IMAGE}
                alt={activeCol.spotlightTitle}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/90 via-[#020617]/35 to-transparent" />
              <div className="absolute top-3 left-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[#0F172A] text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 text-[#1D4ED8]" />
                  {activeCol.spotlightTag}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 space-y-1.5 text-white">
                <p className="font-display text-lg font-bold leading-tight">
                  {activeCol.spotlightTitle}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#93C5FD] group-hover/card:text-white transition-colors">
                  {activeCol.spotlightCta}
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Sleek Bottom Price Strip + View All (Zero Home item inside Catalog) */}
        <div className="mt-6 pt-4 border-t border-[#F1F5F9] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[#64748B] dark:text-[#94A3B8] font-semibold uppercase tracking-wider text-[10px] mr-1">
              {language === 'ta' ? 'விலை வாரியாக:' : 'Shop by Budget'}
            </span>
            {(
              [
                { band: 'under-299', label: 'Under ₹299' },
                { band: '300-599', label: '₹300 – ₹599' },
                { band: '600-999', label: '₹600 – ₹999' },
                { band: '1000-plus', label: '₹1,000+' },
              ] as const
            ).map((p) => (
              <button
                key={p.band}
                type="button"
                role="menuitem"
                onClick={() => onPick({ category: 'all', priceBand: p.band })}
                className="px-3.5 py-1.5 rounded-full bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1] font-medium hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all duration-150 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => onPick({ category: 'all', priceBand: 'all', query: '' })}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-[#2563EB] text-white font-semibold hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] transition-all duration-150 cursor-pointer"
          >
            {language === 'ta'
              ? `அனைத்து பொருட்கள்${typeof categoryCounts?.all === 'number' ? ` (${categoryCounts.all})` : ''}`
              : `Explore All${typeof categoryCounts?.all === 'number' ? ` (${categoryCounts.all})` : ''}`}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
