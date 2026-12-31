import { ArrowUpRight } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/pdfCatalog';
import type { CategoryId, LanguageCode } from '../types';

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
      className="overflow-hidden border-y border-[#E2E8F0] dark:border-[#1E293B] bg-[#F1F5F9]/75 dark:bg-[#0F172A] py-3"
    >
      <div className="atelier-marquee-track flex items-center gap-8 text-[12px] font-medium tracking-[0.14em] text-[#64748B] dark:text-[#94A3B8]">
        {repeated.map((label, idx) => (
          <span key={`${label}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
            <span>{label}</span>
            <span className="text-[#2563EB] dark:text-[#60A5FA]">·</span>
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
  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-16 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-5">
        <div className="space-y-1">
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#1D4ED8] dark:text-[#60A5FA]">
            {language === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட தொகுப்புகள்' : 'Curated Textile Lookbook'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {language === 'ta' ? 'சிறப்பு சேலை & ஆடை வகைகள்' : 'Signature Collections'}
          </h2>
        </div>
        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-xs leading-relaxed">
          {language === 'ta'
            ? 'ஒவ்வொரு தொகுப்பையும் தேர்வு செய்து நேரடி கடை விலைப்பட்டியலை பார்க்கவும்.'
            : 'Explore heritage weaves and modern silhouettes directly from our floor archive.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
        {LOOKBOOK_TILES.map((tile) => {
          const count = categoryCounts[tile.id] ?? 0;
          const displayTitle = language === 'ta' ? tile.titleTa : tile.title;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => {
                onSelectCategory(tile.id);
                window.setTimeout(() => {
                  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }}
              className={`group relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] text-left cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.21)] active:scale-[0.99] ${tile.spanClass}`}
            >
              <img
                src={tile.image}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                loading="lazy"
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
            </button>
          );
        })}
      </div>
    </section>
  );
}
