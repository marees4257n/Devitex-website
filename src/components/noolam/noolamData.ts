import {
  CATEGORY_IMAGES,
  PRODUCT_VARIANT_IMAGES,
  SAREE_360_IMAGES,
} from '../../data/pdfCatalog';
import type { CategoryId, Product } from '../../types';

export const NOOLAM_MEDIA = {
  heroShowroom: '/src/assets/images/noolam_hero_showroom_1798881722456.jpg',
  hangerGold: '/src/assets/images/noolam_hanger_saree_gold_1798881722376.jpg',
  hangerMaroon: '/src/assets/images/noolam_hanger_saree_maroon_1798881724529.jpg',
  hangerBlouseSaffron: '/src/assets/images/noolam_hanger_blouse_saffron_1798881723712.jpg',
  hangerBlouseEmerald: '/src/assets/images/noolam_hanger_blouse_emerald_1798881723317.jpg',
  museFilmStill: '/src/assets/images/noolam_muse_film_still_1798881725175.jpg',
} as const;

export interface MoodArchItem {
  id: string;
  label: string;
  category: CategoryId;
  imageUrl: string;
  subtitle: string;
  count: number;
}

export interface StyledLookPiece {
  id: string;
  kind: string;
  name: string;
  price: number;
  imageUrl: string;
  product?: Product;
}

export interface StyledLook {
  id: string;
  indexLabel: string;
  shortTitle: string;
  modelImage: string;
  backImage: string;
  accentHex: string;
  pieces: StyledLookPiece[];
}

export interface PickSilkCard {
  id: string;
  displayTitle: string;
  bgHex: string;
  titleColor: string;
  price: number;
  modelImage: string;
  product: Product;
}

export type RackFilterKey =
  | 'all'
  | 'silk-pattu'
  | 'designer-sarees'
  | 'blouses-linings'
  | 'cotton-poonam'
  | 'lehengas-ethnic';

export interface RackItem {
  id: string;
  product: Product;
  filterGroup: Exclude<RackFilterKey, 'all'>;
  frontImage: string;
  backImage: string;
  kindLabel: string;
}

export interface MuseReelItem {
  id: string;
  reelNo: string;
  duration: string;
  fabricType: string;
  title: string;
  location: string;
  imageUrl: string;
  filterCategory: CategoryId;
  featuredBarcode?: string;
}

export interface BridalSlideItem {
  id: string;
  product: Product;
  imageUrl: string;
  palluNote: string;
  discountPct: number;
}

export function computeBundleTotals(pieces: ReadonlyArray<{ price: number }>, discountRate = 0.1): {
  rawTotal: number;
  discountAmount: number;
  bundleTotal: number;
} {
  const rawTotal = pieces.reduce((sum, p) => sum + Math.max(0, Number(p.price) || 0), 0);
  const discountAmount = Math.round(rawTotal * discountRate);
  return {
    rawTotal,
    discountAmount,
    bundleTotal: Math.max(0, rawTotal - discountAmount),
  };
}

export function computeDiscountPercent(price: number, mrp?: number): number {
  if (!mrp || mrp <= price || price <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

function pickProduct(
  list: Product[],
  predicate: (p: Product) => boolean,
  fallbackIndex = 0
): Product | undefined {
  return list.find(predicate) || list[fallbackIndex % Math.max(1, list.length)];
}

export function buildSixMoods(products: Product[]): MoodArchItem[] {
  const counts: Record<CategoryId, number> = {
    'silk-pattu': 0,
    'cotton-poonam': 0,
    'designer-sarees': 0,
    'blouses-linings': 0,
    'western-wear': 0,
    'lehengas-ethnic': 0,
    'nightwear-lounge': 0,
    'bottoms-dupattas': 0,
    essentials: 0,
  };
  for (const p of products) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }

  return [
    {
      id: 'wedding-edit',
      label: 'Wedding Edit',
      category: 'silk-pattu',
      imageUrl: SAREE_360_IMAGES.maroonFront,
      subtitle: 'Bridal muhurtham silks',
      count: counts['silk-pattu'],
    },
    {
      id: 'silk-icons',
      label: 'Silk Icons',
      category: 'silk-pattu',
      imageUrl: SAREE_360_IMAGES.blueFront,
      subtitle: 'Pure zari festive borders',
      count: counts['silk-pattu'],
    },
    {
      id: 'heritage-heirs',
      label: 'Designer Heirlooms',
      category: 'designer-sarees',
      imageUrl: PRODUCT_VARIANT_IMAGES.designerSaree,
      subtitle: 'Statement festive weaves',
      count: counts['designer-sarees'],
    },
    {
      id: 'festive-radiance',
      label: 'Festive Radiance',
      category: 'cotton-poonam',
      imageUrl: SAREE_360_IMAGES.emeraldFront,
      subtitle: 'Breathable everyday drapes',
      count: counts['cotton-poonam'],
    },
    {
      id: 'blouse-atelier',
      label: 'Zari Blouses',
      category: 'blouses-linings',
      imageUrl: PRODUCT_VARIANT_IMAGES.blouseKalamkari,
      subtitle: 'Tailored silk & kalamkari',
      count: counts['blouses-linings'],
    },
    {
      id: 'bridal-lehengas',
      label: 'Bridal Élan',
      category: 'lehengas-ethnic',
      imageUrl: PRODUCT_VARIANT_IMAGES.lehengaCrimson,
      subtitle: 'Grand celebratory sets',
      count: counts['lehengas-ethnic'],
    },
  ];
}

export function buildStyledLooks(products: Product[]): StyledLook[] {
  const silks = products.filter((p) => p.category === 'silk-pattu' || p.category === 'designer-sarees');
  const cottons = products.filter((p) => p.category === 'cotton-poonam');
  const blouses = products.filter((p) => p.category === 'blouses-linings');
  const pool = silks.length > 0 ? silks : products;

  const configs: Array<{
    id: string;
    shortTitle: string;
    modelImage: string;
    backImage: string;
    accentHex: string;
    sareePickIdx: number;
    blousePickIdx: number;
    blouseFallbackImg: string;
    blouseLabel: string;
  }> = [
    {
      id: 'look-1',
      shortTitle: 'Temple Maroon',
      modelImage: SAREE_360_IMAGES.maroonFront,
      backImage: SAREE_360_IMAGES.maroonBack,
      accentHex: '#6E1020',
      sareePickIdx: 0,
      blousePickIdx: 0,
      blouseFallbackImg: NOOLAM_MEDIA.hangerBlouseSaffron,
      blouseLabel: 'Saffron Raw Silk Blouse',
    },
    {
      id: 'look-2',
      shortTitle: 'Emerald Zari',
      modelImage: SAREE_360_IMAGES.emeraldFront,
      backImage: SAREE_360_IMAGES.emeraldBack,
      accentHex: '#065F46',
      sareePickIdx: 1,
      blousePickIdx: 1,
      blouseFallbackImg: NOOLAM_MEDIA.hangerBlouseEmerald,
      blouseLabel: 'Emerald Zari Silk Blouse',
    },
    {
      id: 'look-3',
      shortTitle: 'Royal Blue Pattu',
      modelImage: SAREE_360_IMAGES.blueFront,
      backImage: SAREE_360_IMAGES.blueBack,
      accentHex: '#1E3A8A',
      sareePickIdx: 2,
      blousePickIdx: 2,
      blouseFallbackImg: PRODUCT_VARIANT_IMAGES.blouseKalamkari,
      blouseLabel: 'Kalamkari Border Blouse',
    },
    {
      id: 'look-4',
      shortTitle: 'Golden Brocade',
      modelImage: SAREE_360_IMAGES.maroonRight,
      backImage: SAREE_360_IMAGES.maroonLeft,
      accentHex: '#A16207',
      sareePickIdx: 3,
      blousePickIdx: 3,
      blouseFallbackImg: PRODUCT_VARIANT_IMAGES.blouseSilkMaroon,
      blouseLabel: 'Antique Gold Silk Blouse',
    },
    {
      id: 'look-5',
      shortTitle: 'Peacock Drape',
      modelImage: SAREE_360_IMAGES.emeraldRight,
      backImage: SAREE_360_IMAGES.emeraldLeft,
      accentHex: '#047857',
      sareePickIdx: 4,
      blousePickIdx: 0,
      blouseFallbackImg: NOOLAM_MEDIA.hangerBlouseEmerald,
      blouseLabel: 'Handwork Elbow Blouse',
    },
    {
      id: 'look-6',
      shortTitle: 'Saffron Loom',
      modelImage: SAREE_360_IMAGES.blueRight,
      backImage: SAREE_360_IMAGES.blueLeft,
      accentHex: '#9A3412',
      sareePickIdx: 5,
      blousePickIdx: 1,
      blouseFallbackImg: NOOLAM_MEDIA.hangerBlouseSaffron,
      blouseLabel: 'Embroidered Silk Blouse',
    },
    {
      id: 'look-7',
      shortTitle: 'Bridal Crimson',
      modelImage: SAREE_360_IMAGES.maroonFront,
      backImage: SAREE_360_IMAGES.maroonBack,
      accentHex: '#7F1D1D',
      sareePickIdx: 6,
      blousePickIdx: 2,
      blouseFallbackImg: PRODUCT_VARIANT_IMAGES.blouseSilkMaroon,
      blouseLabel: 'Bridal Zari Blouse',
    },
    {
      id: 'look-8',
      shortTitle: 'Cotton Grace',
      modelImage: SAREE_360_IMAGES.emeraldFront,
      backImage: SAREE_360_IMAGES.emeraldBack,
      accentHex: '#115E59',
      sareePickIdx: 0,
      blousePickIdx: 3,
      blouseFallbackImg: PRODUCT_VARIANT_IMAGES.blouseEmerald,
      blouseLabel: 'Contrast Cotton Silk Blouse',
    },
  ];

  return configs.map((cfg, idx) => {
    const sourceList = idx === 7 && cottons.length > 0 ? cottons : pool;
    const saree = sourceList[cfg.sareePickIdx % Math.max(1, sourceList.length)] || products[0];
    const blouse = blouses[cfg.blousePickIdx % Math.max(1, blouses.length)];
    const sareeImg = saree?.imageUrl || CATEGORY_IMAGES['silk-pattu'];
    const blouseImg = blouse?.imageUrl || cfg.blouseFallbackImg;

    const pieces: StyledLookPiece[] = [];
    if (saree) {
      pieces.push({
        id: `${cfg.id}-saree`,
        kind: 'DEVITEX · SAREE',
        name: saree.name,
        price: saree.price,
        imageUrl: sareeImg,
        product: saree,
      });
    }
    if (blouse) {
      pieces.push({
        id: `${cfg.id}-blouse`,
        kind: 'DEVITEX · BLOUSE',
        name: blouse.name,
        price: blouse.price,
        imageUrl: blouseImg,
        product: blouse,
      });
    }
    pieces.push(
      {
        id: `${cfg.id}-choker`,
        kind: 'STYLING · CHOKER',
        name: 'Temple Kundan Choker',
        price: 1250,
        imageUrl: NOOLAM_MEDIA.hangerGold,
      },
      {
        id: `${cfg.id}-jhumka`,
        kind: 'STYLING · JHUMKAS',
        name: 'Gold Pearl Drop Jhumkas',
        price: 680,
        imageUrl: NOOLAM_MEDIA.hangerMaroon,
      },
      {
        id: `${cfg.id}-bangles`,
        kind: 'STYLING · BANGLES',
        name: 'Antique Zari Bangle Stack',
        price: 540,
        imageUrl: PRODUCT_VARIANT_IMAGES.blouseSilkMaroon,
      }
    );

    return {
      id: cfg.id,
      indexLabel: `${idx + 1} of ${configs.length}`,
      shortTitle: cfg.shortTitle,
      modelImage: cfg.modelImage,
      backImage: cfg.backImage,
      accentHex: cfg.accentHex,
      pieces,
    };
  });
}

const PICK_SILK_PALETTE = [
  { bgHex: '#C75C16', titleColor: '#FFF7ED', modelImage: SAREE_360_IMAGES.maroonFront },
  { bgHex: '#5B1D91', titleColor: '#F5F3FF', modelImage: SAREE_360_IMAGES.blueFront },
  { bgHex: '#8E1722', titleColor: '#FFF1F2', modelImage: SAREE_360_IMAGES.maroonRight },
  { bgHex: '#E5A836', titleColor: '#1E1205', modelImage: SAREE_360_IMAGES.emeraldFront },
  { bgHex: '#A6173B', titleColor: '#FFF1F2', modelImage: SAREE_360_IMAGES.maroonLeft },
  { bgHex: '#DFB312', titleColor: '#1E1403', modelImage: SAREE_360_IMAGES.emeraldRight },
  { bgHex: '#157A42', titleColor: '#ECFDF5', modelImage: SAREE_360_IMAGES.blueRight },
] as const;

export function buildPickSilkCards(products: Product[]): PickSilkCard[] {
  const candidates = products.filter(
    (p) =>
      p.active &&
      p.stockQty > 0 &&
      (p.category === 'silk-pattu' || p.category === 'designer-sarees' || p.category === 'cotton-poonam')
  );
  const chosen = (candidates.length >= 7 ? candidates : products).slice(0, 7);

  return chosen.map((product, idx) => {
    const style = PICK_SILK_PALETTE[idx % PICK_SILK_PALETTE.length];
    const cleanTitle = product.name
      .replace(/\(.*?\)/g, '')
      .replace(/-\s*\d+/g, '')
      .trim()
      .toUpperCase()
      .slice(0, 18);

    return {
      id: `pick-${product.id}`,
      displayTitle: cleanTitle || 'DEVITEX SILK',
      bgHex: style.bgHex,
      titleColor: style.titleColor,
      price: product.price,
      modelImage: style.modelImage,
      product,
    };
  });
}

export function buildRackItems(products: Product[]): RackItem[] {
  const mapGroup = (cat: CategoryId): Exclude<RackFilterKey, 'all'> | null => {
    if (cat === 'silk-pattu') return 'silk-pattu';
    if (cat === 'designer-sarees') return 'designer-sarees';
    if (cat === 'blouses-linings') return 'blouses-linings';
    if (cat === 'cotton-poonam') return 'cotton-poonam';
    if (cat === 'lehengas-ethnic') return 'lehengas-ethnic';
    return null;
  };

  const groups: Array<Exclude<RackFilterKey, 'all'>> = [
    'silk-pattu',
    'designer-sarees',
    'blouses-linings',
    'cotton-poonam',
    'lehengas-ethnic',
  ];

  const collected: Product[] = [];
  for (const g of groups) {
    const slice = products
      .filter((p) => p.active && mapGroup(p.category) === g)
      .slice(0, g === 'silk-pattu' || g === 'blouses-linings' ? 4 : 3);
    collected.push(...slice);
  }

  return collected.map((product, idx) => {
    const group = mapGroup(product.category) || 'silk-pattu';
    let frontImage: string = product.imageUrl || CATEGORY_IMAGES[product.category];
    let backImage: string = SAREE_360_IMAGES.maroonBack;
    let kindLabel = 'SILK SAREE';

    if (group === 'silk-pattu') {
      frontImage = idx % 2 === 0 ? NOOLAM_MEDIA.hangerGold : NOOLAM_MEDIA.hangerMaroon;
      backImage = idx % 2 === 0 ? SAREE_360_IMAGES.emeraldBack : SAREE_360_IMAGES.maroonBack;
      kindLabel = 'SILK SAREE';
    } else if (group === 'designer-sarees') {
      frontImage = idx % 2 === 0 ? NOOLAM_MEDIA.hangerMaroon : NOOLAM_MEDIA.hangerGold;
      backImage = SAREE_360_IMAGES.blueBack;
      kindLabel = 'DESIGNER SAREE';
    } else if (group === 'blouses-linings') {
      frontImage = idx % 2 === 0 ? NOOLAM_MEDIA.hangerBlouseSaffron : NOOLAM_MEDIA.hangerBlouseEmerald;
      backImage =
        idx % 2 === 0
          ? PRODUCT_VARIANT_IMAGES.blouseSilkMaroon
          : PRODUCT_VARIANT_IMAGES.blouseEmerald;
      kindLabel = 'SILK BLOUSE';
    } else if (group === 'cotton-poonam') {
      frontImage = product.imageUrl || PRODUCT_VARIANT_IMAGES.cottonPoonam;
      backImage = SAREE_360_IMAGES.emeraldRight;
      kindLabel = 'COTTON & POONAM';
    } else if (group === 'lehengas-ethnic') {
      frontImage = product.imageUrl || PRODUCT_VARIANT_IMAGES.lehengaCrimson;
      backImage = PRODUCT_VARIANT_IMAGES.lehengaIvory;
      kindLabel = 'LEHENGA SET';
    }

    return {
      id: `rack-${product.id}`,
      product,
      filterGroup: group,
      frontImage,
      backImage,
      kindLabel,
    };
  });
}

export const MUSE_REELS: MuseReelItem[] = [
  {
    id: 'reel-1',
    reelNo: 'REEL 01',
    duration: '0:16',
    fabricType: 'SIGNATURE SILK',
    title: 'Temple Maroon',
    location: 'Virudhunagar Showroom',
    imageUrl: SAREE_360_IMAGES.maroonFront,
    filterCategory: 'silk-pattu',
  },
  {
    id: 'reel-2',
    reelNo: 'REEL 02',
    duration: '0:24',
    fabricType: 'HANDWOVEN COTTON',
    title: 'Morning Grace',
    location: 'Everyday Showroom',
    imageUrl: PRODUCT_VARIANT_IMAGES.cottonPoonam,
    filterCategory: 'cotton-poonam',
  },
  {
    id: 'reel-3',
    reelNo: 'REEL 03',
    duration: '0:19',
    fabricType: 'ROYAL ZARI BROCADE',
    title: 'Sapphire Pattu',
    location: 'Heritage Floor',
    imageUrl: SAREE_360_IMAGES.blueFront,
    filterCategory: 'silk-pattu',
  },
  {
    id: 'reel-4',
    reelNo: 'REEL 04',
    duration: '0:15',
    fabricType: 'EMERALD SILK',
    title: 'Pachai Pattu',
    location: "The Bride's Chamber",
    imageUrl: SAREE_360_IMAGES.emeraldFront,
    filterCategory: 'silk-pattu',
  },
  {
    id: 'reel-5',
    reelNo: 'REEL 05',
    duration: '0:28',
    fabricType: 'DESIGNER BLOUSE',
    title: 'Saffron Zari',
    location: 'Tailor Atelier',
    imageUrl: NOOLAM_MEDIA.hangerBlouseSaffron,
    filterCategory: 'blouses-linings',
  },
];

export function buildBridalSarees(products: Product[]): BridalSlideItem[] {
  const bridalPool = products.filter(
    (p) => p.active && (p.category === 'silk-pattu' || p.category === 'designer-sarees' || p.category === 'lehengas-ethnic')
  );
  const chosen = (bridalPool.length >= 5 ? bridalPool : products).slice(0, 7);
  const modelCycle = [
    SAREE_360_IMAGES.maroonFront,
    SAREE_360_IMAGES.emeraldFront,
    SAREE_360_IMAGES.blueFront,
    PRODUCT_VARIANT_IMAGES.lehengaCrimson,
    SAREE_360_IMAGES.maroonRight,
    SAREE_360_IMAGES.emeraldRight,
    PRODUCT_VARIANT_IMAGES.designerSaree,
  ];
  const noteCycle = [
    'Pattu · Antique temple-gold pallu',
    'Silk · Woven zari border',
    'Bridal · Rich contrast pallu',
    'Heirloom · Hand-finished tassel edge',
    'Festive · Soft silk sheen drape',
  ];

  return chosen.map((product, idx) => ({
    id: `bridal-${product.id}`,
    product,
    imageUrl: modelCycle[idx % modelCycle.length],
    palluNote: noteCycle[idx % noteCycle.length],
    discountPct: computeDiscountPercent(product.price, product.mrp),
  }));
}

export function getHeroShowcaseImage(fallback?: string): string {
  return NOOLAM_MEDIA.heroShowroom || fallback || CATEGORY_IMAGES['silk-pattu'];
}

export const RACK_FILTER_CHIPS: ReadonlyArray<{ key: RackFilterKey; label: string }> = [
  { key: 'all', label: 'All pieces' },
  { key: 'silk-pattu', label: 'Silk Sarees' },
  { key: 'designer-sarees', label: 'Designer Sarees' },
  { key: 'blouses-linings', label: 'Blouses' },
  { key: 'cotton-poonam', label: 'Cotton & Poonam' },
  { key: 'lehengas-ethnic', label: 'Lehengas' },
];

export const DEVITEX_TICKER_ITEMS: ReadonlyArray<{ tag: string; copy: string }> = [
  { tag: 'TRY THE LOOK', copy: 'Eight signature saree looks, styled head to toe' },
  { tag: 'HERITAGE SILK', copy: 'Direct showroom weaves from DEVITEX Virudhunagar' },
  { tag: 'THE RACK', copy: 'Browse live sarees, blouses & everyday apparel on the rail' },
  { tag: 'BRIDAL', copy: 'Heirloom bridal drapes for the wedding day' },
  { tag: 'FREE SHIPPING', copy: 'Tamil Nadu orders ₹999+ ship free' },
  { tag: 'HONEST PRICING', copy: 'Direct barcode catalog rates with GST invoice' },
];

export function pickFeaturedProductForReel(products: Product[], category: CategoryId): Product | undefined {
  return pickProduct(products, (p) => p.category === category && p.stockQty > 0, 0);
}
