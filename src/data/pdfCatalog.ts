import type { CategoryId, Coupon, Product } from '../types';

export const KURTI_IMAGE = '/src/assets/images/cat_kurta_kurti_1798804896222.jpg';
export const COURIER_BAG_IMAGE = '/src/assets/images/devitex_courier_bag_1798804896785.jpg';

export const CATEGORY_IMAGES: Record<CategoryId, string> = {
  'silk-pattu': '/src/assets/images/cat_silk_pattu_saree_1798625993052.jpg',
  'cotton-poonam': '/src/assets/images/cat_cotton_poonam_saree_1798625995814.jpg',
  'designer-sarees': '/src/assets/images/cat_designer_saree_1798804894297.jpg',
  'blouses-linings': '/src/assets/images/cat_designer_blouse_1798625994496.jpg',
  'western-wear': '/src/assets/images/cat_western_tops_frock_1798625993652.jpg',
  'lehengas-ethnic': '/src/assets/images/cat_ethnic_lehenga_1798625995910.jpg',
  'nightwear-lounge': '/src/assets/images/cat_nightwear_lounge_1798804895114.jpg',
  'bottoms-dupattas': '/src/assets/images/cat_bottoms_dupattas_1798804896578.jpg',
  essentials: '/src/assets/images/cat_innerwear_essentials_1798804897945.jpg',
};

export const PRODUCT_VARIANT_IMAGES = {
  silkMaroon: '/src/assets/images/var_silk_saree_maroon_1798807998936.jpg',
  silkEmerald: '/src/assets/images/var_silk_saree_emerald_1798807997878.jpg',
  silkRoyalBlue: '/src/assets/images/cat_silk_pattu_saree_1798625993052.jpg',
  cottonPoonam: '/src/assets/images/cat_cotton_poonam_saree_1798625995814.jpg',
  designerSaree: '/src/assets/images/cat_designer_saree_1798804894297.jpg',
  lehengaNavy: '/src/assets/images/cat_ethnic_lehenga_1798625995910.jpg',
  lehengaCrimson: '/src/assets/images/var_lehenga_crimson_1798807999930.jpg',
  lehengaIvory: '/src/assets/images/var_lehenga_ivory_1798808000501.jpg',
  innerwearBra: '/src/assets/images/var_innerwear_bra_1798807999476.jpg',
  innerwearSlip: '/src/assets/images/var_innerwear_slip_1798807999940.jpg',
  innerwearSet: '/src/assets/images/cat_innerwear_essentials_1798804897945.jpg',
  topNavy: '/src/assets/images/cat_western_tops_frock_1798625993652.jpg',
  topCoral: '/src/assets/images/var_top_coral_1798808948647.jpg',
  blouseKalamkari: '/src/assets/images/cat_designer_blouse_1798625994496.jpg',
  blouseSilkMaroon: '/src/assets/images/var_blouse_silk_maroon_1798808950986.jpg',
  blouseEmerald: '/src/assets/images/var_blouse_emerald_1798808950346.jpg',
  nightwearClassic: '/src/assets/images/cat_nightwear_lounge_1798804895114.jpg',
  nightwearPastel: '/src/assets/images/var_nightwear_pastel_1798808949643.jpg',
  bottomsPairing: '/src/assets/images/cat_bottoms_dupattas_1798804896578.jpg',
  bottomsLeggings: '/src/assets/images/var_bottoms_leggings_1798808952233.jpg',
  kurtiClassic: KURTI_IMAGE,
  kurtiTeal: '/src/assets/images/var_kurti_teal_1798808951336.jpg',
} as const;

export const SAREE_360_IMAGES = {
  blueFront: '/src/assets/images/saree_360_blue_front_1798809577003.jpg',
  blueRight: '/src/assets/images/saree_360_blue_right_1798809578624.jpg',
  blueBack: '/src/assets/images/saree_360_blue_back_1798809578577.jpg',
  blueLeft: '/src/assets/images/saree_360_blue_left_1798809578876.jpg',
  maroonFront: '/src/assets/images/saree_360_maroon_front_1798809578366.jpg',
  maroonRight: '/src/assets/images/saree_360_maroon_right_1798873208915.jpg',
  maroonBack: '/src/assets/images/saree_360_maroon_back_1798873211046.jpg',
  maroonLeft: '/src/assets/images/saree_360_maroon_left_1798873211317.jpg',
  emeraldFront: '/src/assets/images/saree_360_emerald_front_1798809579583.jpg',
  emeraldRight: '/src/assets/images/saree_360_emerald_right_1798873211489.jpg',
  emeraldBack: '/src/assets/images/saree_360_emerald_back_1798873211688.jpg',
  emeraldLeft: '/src/assets/images/saree_360_emerald_left_1798873212492.jpg',
} as const;

export function resolveProductModelImage(
  productName: string,
  category: CategoryId,
  variantName?: string
): string {
  const n = `${variantName || ''} ${productName}`.toUpperCase();
  if (
    n.includes('MAROON') ||
    n.includes('RED') ||
    n.includes('ROSE') ||
    n.includes('PINK') ||
    n.includes('RUST') ||
    n.includes('GULAB') ||
    n.includes('BRIDAL') ||
    n.includes('KUM') ||
    n.includes('WINE') ||
    n.includes('CRIMSON') ||
    n.includes('CORAL') ||
    n.includes('PEACH') ||
    n.includes('BLUSH') ||
    n.includes('PASTEL')
  ) {
    return SAREE_360_IMAGES.maroonFront;
  }
  if (
    n.includes('GREEN') ||
    n.includes('EMERALD') ||
    n.includes('HARIYALI') ||
    n.includes('PEACOCK') ||
    n.includes('MAYIL') ||
    n.includes('SAGE') ||
    n.includes('TEAL') ||
    n.includes('MINT') ||
    n.includes('GOLD') ||
    n.includes('MUSTARD')
  ) {
    return SAREE_360_IMAGES.emeraldFront;
  }
  if (category === 'cotton-poonam' || category === 'designer-sarees') {
    if (!variantName && category === 'designer-sarees') {
      return PRODUCT_VARIANT_IMAGES.designerSaree;
    }
  }
  return SAREE_360_IMAGES.blueFront;
}

const SILK_SAREE_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.silkRoyalBlue,
  PRODUCT_VARIANT_IMAGES.silkMaroon,
  PRODUCT_VARIANT_IMAGES.silkEmerald,
] as const;

const COTTON_SAREE_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.cottonPoonam,
  PRODUCT_VARIANT_IMAGES.silkEmerald,
  PRODUCT_VARIANT_IMAGES.silkMaroon,
  PRODUCT_VARIANT_IMAGES.designerSaree,
] as const;

const LEHENGA_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.lehengaNavy,
  PRODUCT_VARIANT_IMAGES.lehengaCrimson,
  PRODUCT_VARIANT_IMAGES.lehengaIvory,
] as const;

const DESIGNER_SAREE_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.designerSaree,
  PRODUCT_VARIANT_IMAGES.silkMaroon,
  PRODUCT_VARIANT_IMAGES.silkEmerald,
  PRODUCT_VARIANT_IMAGES.silkRoyalBlue,
] as const;

const TOP_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.topNavy,
  PRODUCT_VARIANT_IMAGES.topCoral,
] as const;

const BLOUSE_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.blouseKalamkari,
  PRODUCT_VARIANT_IMAGES.blouseSilkMaroon,
  PRODUCT_VARIANT_IMAGES.blouseEmerald,
] as const;

const NIGHTWEAR_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.nightwearClassic,
  PRODUCT_VARIANT_IMAGES.nightwearPastel,
] as const;

const BOTTOMS_VARIANTS = [
  PRODUCT_VARIANT_IMAGES.bottomsPairing,
  PRODUCT_VARIANT_IMAGES.bottomsLeggings,
] as const;

function variantHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function isKurtiProductName(name: string): boolean {
  const n = name.toUpperCase();
  return n.includes('KURTI') || n.includes('KURTA');
}

export function resolveProductDefaultImage(name: string, category: CategoryId, barcode = ''): string {
  const n = name.toUpperCase();
  const h = variantHash(barcode || n);

  if (isKurtiProductName(n)) {
    return h % 2 === 0 ? PRODUCT_VARIANT_IMAGES.kurtiTeal : PRODUCT_VARIANT_IMAGES.kurtiClassic;
  }
  if (n.includes('BLOUSE') && !n.includes('WITH BLOUSE') && !n.includes('WITH OUT BLOUSE') && !n.includes('WITHOUTBLOUSE')) {
    if (n.includes('GOLD') || n.includes('MAROON') || n.includes('HOT') || n.includes('EMD')) {
      return PRODUCT_VARIANT_IMAGES.blouseSilkMaroon;
    }
    if (n.includes('SILVER') || n.includes('WORK') || n.includes('SILK')) {
      return PRODUCT_VARIANT_IMAGES.blouseEmerald;
    }
    return BLOUSE_VARIANTS[h % BLOUSE_VARIANTS.length];
  }
  if (category === 'blouses-linings') {
    return BLOUSE_VARIANTS[h % BLOUSE_VARIANTS.length];
  }
  if (n.includes('NIGHTY') || n.includes('NIGHT DRESS') || category === 'nightwear-lounge') {
    return NIGHTWEAR_VARIANTS[h % NIGHTWEAR_VARIANTS.length];
  }
  if (n.includes('BRA')) {
    return PRODUCT_VARIANT_IMAGES.innerwearBra;
  }
  if (n.includes('SLIP')) {
    return PRODUCT_VARIANT_IMAGES.innerwearSlip;
  }
  if (n.includes('PANTIE') || n.includes('HANDKERCHIEF') || n.includes('PALIN ') || category === 'essentials') {
    return PRODUCT_VARIANT_IMAGES.innerwearSet;
  }
  if (
    n.includes('INSKIRT') ||
    n.includes('LEGGIN') ||
    n.includes('PATTIYALA') ||
    n.includes('JEGGEN') ||
    n.includes('PALAZO') ||
    n.includes('DUPATTA') ||
    category === 'bottoms-dupattas'
  ) {
    if (n.includes('DUPATTA') || n.includes('INSKIRT')) {
      return PRODUCT_VARIANT_IMAGES.bottomsPairing;
    }
    if (n.includes('LEGGIN') || n.includes('PATTIYALA') || n.includes('PALAZO') || n.includes('JEGGEN')) {
      return PRODUCT_VARIANT_IMAGES.bottomsLeggings;
    }
    return BOTTOMS_VARIANTS[h % BOTTOMS_VARIANTS.length];
  }
  if (
    n.includes('WESTERN') ||
    n.includes('TOPS') ||
    n.includes('TOP ') ||
    n === 'TOPS' ||
    n.includes('FROCK') ||
    category === 'western-wear'
  ) {
    if (n.includes('COTTON') || n.includes('PLAIN') || n.includes('POPCORN') || n.includes('UMBERLA')) {
      return PRODUCT_VARIANT_IMAGES.topCoral;
    }
    return TOP_VARIANTS[h % TOP_VARIANTS.length];
  }
  if (category === 'lehengas-ethnic' || n.includes('LEGHANGA') || n.includes('LEHENGA')) {
    if (n.includes('RED') || n.includes('MAROON') || n.includes('BRIDAL')) return PRODUCT_VARIANT_IMAGES.lehengaCrimson;
    if (n.includes('IVORY') || n.includes('CREAM') || n.includes('WHITE') || n.includes('GOLD')) return PRODUCT_VARIANT_IMAGES.lehengaIvory;
    if (n.includes('BLUE') || n.includes('NAVY')) return PRODUCT_VARIANT_IMAGES.lehengaNavy;
    return LEHENGA_VARIANTS[h % LEHENGA_VARIANTS.length];
  }
  if (category === 'cotton-poonam') {
    if (n.includes('RED') || n.includes('PINK') || n.includes('ROJA') || n.includes('GULAB')) {
      return PRODUCT_VARIANT_IMAGES.silkMaroon;
    }
    if (n.includes('GREEN') || n.includes('CHETTINAD')) {
      return PRODUCT_VARIANT_IMAGES.silkEmerald;
    }
    return COTTON_SAREE_VARIANTS[h % COTTON_SAREE_VARIANTS.length];
  }
  if (category === 'silk-pattu' || category === 'designer-sarees') {
    if (n.includes('RED') || n.includes('MAROON') || n.includes('GULAB') || n.includes('KUM') || n.includes('RUST') || n.includes('BROWN') || n.includes('MIRACHI') || n.includes('BRIDAL')) {
      return PRODUCT_VARIANT_IMAGES.silkMaroon;
    }
    if (n.includes('GREEN') || n.includes('HARIYALI') || n.includes('EMERALD') || n.includes('PEACOCK') || n.includes('MAYIL')) {
      return PRODUCT_VARIANT_IMAGES.silkEmerald;
    }
    if (n.includes('BLUE') || n.includes('SKY') || n.includes('NAVY') || n.includes('ROYAL')) {
      return PRODUCT_VARIANT_IMAGES.silkRoyalBlue;
    }
    if (category === 'silk-pattu') {
      return SILK_SAREE_VARIANTS[h % SILK_SAREE_VARIANTS.length];
    }
    return DESIGNER_SAREE_VARIANTS[h % DESIGNER_SAREE_VARIANTS.length];
  }
  return CATEGORY_IMAGES[category];
}

interface ColorSwatchSeed {
  name: string;
  hex: string;
  imageUrl: string;
}

function getSwatchPaletteForProduct(name: string, category: CategoryId): ColorSwatchSeed[] {
  const n = name.toUpperCase();
  if (isKurtiProductName(n)) {
    return [
      { name: 'Peacock Teal', hex: '#0F5C6E', imageUrl: PRODUCT_VARIANT_IMAGES.kurtiTeal },
      { name: 'Festive Wine', hex: '#8B1E3F', imageUrl: PRODUCT_VARIANT_IMAGES.kurtiClassic },
    ];
  }
  if (
    (n.includes('BLOUSE') && !n.includes('WITH BLOUSE') && !n.includes('WITH OUT BLOUSE') && !n.includes('WITHOUTBLOUSE')) ||
    category === 'blouses-linings'
  ) {
    return [
      { name: 'Kalamkari Blue', hex: '#23406E', imageUrl: PRODUCT_VARIANT_IMAGES.blouseKalamkari },
      { name: 'Bridal Maroon', hex: '#6D1B2A', imageUrl: PRODUCT_VARIANT_IMAGES.blouseSilkMaroon },
      { name: 'Emerald Zari', hex: '#0B6B4D', imageUrl: PRODUCT_VARIANT_IMAGES.blouseEmerald },
    ];
  }
  if (n.includes('NIGHTY') || n.includes('NIGHT DRESS') || category === 'nightwear-lounge') {
    return [
      { name: 'Classic Lounge', hex: '#3B4C66', imageUrl: PRODUCT_VARIANT_IMAGES.nightwearClassic },
      { name: 'Dusty Lavender', hex: '#9D8BA1', imageUrl: PRODUCT_VARIANT_IMAGES.nightwearPastel },
      { name: 'Blush Peach', hex: '#E4BBA7', imageUrl: PRODUCT_VARIANT_IMAGES.nightwearPastel },
    ];
  }
  if (n.includes('BRA')) {
    return [
      { name: 'Dusty Rose', hex: '#C88E97', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearBra },
      { name: 'Slate Grey', hex: '#7A8189', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearBra },
      { name: 'Charcoal Black', hex: '#1E2226', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearBra },
    ];
  }
  if (n.includes('SLIP')) {
    return [
      { name: 'Soft Ivory', hex: '#EAE3D2', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSlip },
      { name: 'Blush Mauve', hex: '#B59496', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSlip },
      { name: 'Deep Navy', hex: '#182A42', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSlip },
    ];
  }
  if (n.includes('PANTIE') || n.includes('HANDKERCHIEF') || n.includes('PALIN ') || category === 'essentials') {
    return [
      { name: 'Blush Pink', hex: '#D3A0A1', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSet },
      { name: 'Sage Mint', hex: '#9EB39E', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSet },
      { name: 'Pure Ivory', hex: '#EAE5D8', imageUrl: PRODUCT_VARIANT_IMAGES.innerwearSet },
    ];
  }
  if (
    n.includes('INSKIRT') ||
    n.includes('LEGGIN') ||
    n.includes('PATTIYALA') ||
    n.includes('JEGGEN') ||
    n.includes('PALAZO') ||
    n.includes('DUPATTA') ||
    category === 'bottoms-dupattas'
  ) {
    return [
      { name: 'Wine Maroon', hex: '#5E1929', imageUrl: PRODUCT_VARIANT_IMAGES.bottomsLeggings },
      { name: 'Mustard Gold', hex: '#B58932', imageUrl: PRODUCT_VARIANT_IMAGES.bottomsLeggings },
      { name: 'Classic Pairing', hex: '#2B3E50', imageUrl: PRODUCT_VARIANT_IMAGES.bottomsPairing },
    ];
  }
  if (
    n.includes('WESTERN') ||
    n.includes('TOPS') ||
    n.includes('TOP ') ||
    n === 'TOPS' ||
    n.includes('FROCK') ||
    category === 'western-wear'
  ) {
    return [
      { name: 'Midnight Navy', hex: '#1E3A8A', imageUrl: PRODUCT_VARIANT_IMAGES.topNavy },
      { name: 'Coral Terracotta', hex: '#C2634A', imageUrl: PRODUCT_VARIANT_IMAGES.topCoral },
      { name: 'Sage Print', hex: '#7F9C84', imageUrl: PRODUCT_VARIANT_IMAGES.topCoral },
    ];
  }
  if (category === 'lehengas-ethnic' || n.includes('LEGHANGA') || n.includes('LEHENGA')) {
    return [
      { name: 'Midnight Navy', hex: '#172A4D', imageUrl: PRODUCT_VARIANT_IMAGES.lehengaNavy },
      { name: 'Bridal Crimson', hex: '#8E1B22', imageUrl: PRODUCT_VARIANT_IMAGES.lehengaCrimson },
      { name: 'Champagne Ivory', hex: '#D9CBB2', imageUrl: PRODUCT_VARIANT_IMAGES.lehengaIvory },
    ];
  }
  if (category === 'cotton-poonam') {
    return [
      { name: 'Soft Pastel', hex: '#D7A8A8', imageUrl: PRODUCT_VARIANT_IMAGES.cottonPoonam },
      { name: 'Temple Maroon', hex: '#7F1D1D', imageUrl: PRODUCT_VARIANT_IMAGES.silkMaroon },
      { name: 'Emerald Green', hex: '#047857', imageUrl: PRODUCT_VARIANT_IMAGES.silkEmerald },
      { name: 'Boutique Rose', hex: '#9F2B55', imageUrl: PRODUCT_VARIANT_IMAGES.designerSaree },
    ];
  }
  if (category === 'designer-sarees') {
    return [
      { name: 'Boutique Rose', hex: '#9F2B55', imageUrl: PRODUCT_VARIANT_IMAGES.designerSaree },
      { name: 'Royal Blue', hex: '#1D4ED8', imageUrl: PRODUCT_VARIANT_IMAGES.silkRoyalBlue },
      { name: 'Temple Maroon', hex: '#7F1D1D', imageUrl: PRODUCT_VARIANT_IMAGES.silkMaroon },
      { name: 'Emerald Green', hex: '#047857', imageUrl: PRODUCT_VARIANT_IMAGES.silkEmerald },
    ];
  }
  return [
    { name: 'Royal Blue', hex: '#1D4ED8', imageUrl: PRODUCT_VARIANT_IMAGES.silkRoyalBlue },
    { name: 'Temple Maroon', hex: '#7F1D1D', imageUrl: PRODUCT_VARIANT_IMAGES.silkMaroon },
    { name: 'Emerald Green', hex: '#047857', imageUrl: PRODUCT_VARIANT_IMAGES.silkEmerald },
  ];
}

function buildDefaultColorVariants(
  name: string,
  category: CategoryId,
  barcode: string,
  totalStock: number,
  primaryImage: string
) {
  const palette = getSwatchPaletteForProduct(name, category);
  // Put the swatch matching the product's primaryImage first so initial card photo and active swatch match 1:1
  const matchIdx = palette.findIndex((sw) => sw.imageUrl === primaryImage);
  const rotated =
    matchIdx > 0
      ? [...palette.slice(matchIdx), ...palette.slice(0, matchIdx)]
      : [...palette];
  const safeTotal = Math.max(0, Math.floor(totalStock));
  const count = rotated.length;
  const offset = safeTotal < count ? 0 : variantHash(barcode) % count;
  const baseQty = Math.floor(safeTotal / count);
  const rem = safeTotal % count;

  return rotated.map((sw, idx) => {
    const extra = ((idx - offset + count) % count) < rem ? 1 : 0;
    const stockQty = safeTotal === 0 ? 0 : baseQty + extra;
    // If total stock < count, still give the primary swatch >= 1 piece and keep exact sum === safeTotal
    return {
      name: sw.name,
      hex: sw.hex,
      stockQty,
      available: stockQty > 0,
      imageUrl: sw.imageUrl,
    };
  });
}

export const HERO_IMAGE = '/src/assets/images/hero_devitex_silk_1798625996123.jpg';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  labelTa: string;
  labelHi: string;
  shortDesc: string;
  hasPhoto: boolean;
  swatchGradient: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'silk-pattu', label: 'Silk & Pattu', labelTa: 'பட்டு & சில்க்', labelHi: 'सिल्क और पट्टू', shortDesc: 'Heritage pattu, Japan silk, Bridal & festive weaves', hasPhoto: true, swatchGradient: 'from-blue-950 via-blue-800 to-indigo-900' },
  { id: 'cotton-poonam', label: 'Cotton & Poonam', labelTa: 'காட்டன் & பூனம்', labelHi: 'कॉटन और पूनम', shortDesc: 'Daily fancy cotton, Chettinad, Mul mul & Poonam', hasPhoto: true, swatchGradient: 'from-sky-900 via-slate-700 to-blue-900' },
  { id: 'designer-sarees', label: 'Designer Sarees', labelTa: 'டிசைனர் சேலைகள்', labelHi: 'डिज़ाइनर साड़ियाँ', shortDesc: 'Shilpkala, Stone work, Organza & Ready-to-wear', hasPhoto: true, swatchGradient: 'from-indigo-950 via-blue-900 to-slate-800' },
  { id: 'blouses-linings', label: 'Blouses & Linings', labelTa: 'பிளவுஸ் & லைனிங்', labelHi: 'ब्लाउज़ और लाइनिंग', shortDesc: 'Kalamkari, Embroidery blouses & 80cm/1m linings', hasPhoto: true, swatchGradient: 'from-slate-900 via-blue-950 to-sky-900' },
  { id: 'western-wear', label: 'Western Wear', labelTa: 'வெஸ்டர்ன் உடைகள்', labelHi: 'वेस्टर्न वियर', shortDesc: 'Western tops, kurtis, frocks & 3-piece sets', hasPhoto: true, swatchGradient: 'from-slate-800 via-indigo-900 to-blue-950' },
  { id: 'lehengas-ethnic', label: 'Lehengas & Sets', labelTa: 'லெஹங்கா & செட்', labelHi: 'लहंगा और सेट', shortDesc: 'Festive pleated lehengas & curated combo sets', hasPhoto: true, swatchGradient: 'from-blue-950 via-slate-900 to-amber-950' },
  { id: 'nightwear-lounge', label: 'Nightwear & Sal', labelTa: 'நைட்டி & லவுஞ்ச்', labelHi: 'नाइटवियर और लाउंज', shortDesc: 'Gold/Silver nighties, feeding nighties & dresses', hasPhoto: true, swatchGradient: 'from-sky-950 via-slate-800 to-blue-950' },
  { id: 'bottoms-dupattas', label: 'Bottoms & Dupattas', labelTa: 'லெக்கின்ஸ் & துப்பட்டா', labelHi: 'बॉटम्स और दुपट्टा', shortDesc: 'Leggings, palazzos, pattiyalas, inskirts & dupattas', hasPhoto: true, swatchGradient: 'from-slate-900 via-slate-700 to-blue-900' },
  { id: 'essentials', label: 'Innerwear & Care', labelTa: 'உள்ளாடை & அத்தியாவசியம்', labelHi: 'इनरवियर और एसेंशियल्स', shortDesc: 'Bras, slips, panties & soft cotton handkerchiefs', hasPhoto: true, swatchGradient: 'from-slate-800 via-blue-900 to-slate-900' },
];

export const DEFAULT_COUPONS: Coupon[] = [
  { id: 'coupon_devitex10', code: 'DEVITEX10', type: 'percent', value: 10, minOrder: 499, description: '10% off orders ₹499 and above', active: true },
  { id: 'coupon_silk150', code: 'SILK150', type: 'flat', value: 150, minOrder: 1200, description: 'Flat ₹150 off silk & festive orders above ₹1,200', active: true },
  { id: 'coupon_welcome50', code: 'WELCOME50', type: 'flat', value: 50, minOrder: 299, description: '₹50 welcome discount on orders above ₹299', active: true },
];

type RawRow = [barcode: string, name: string, qty: number, price: number, featured?: boolean];

// Transcribed directly from attached "Devi tex-26" Price List PDF (Pages 1–10, barcodes 5001–5471)
const RAW_PDF_ROWS: RawRow[] = [
  // Page 1
  ['5001', 'FANCY COTTON', 914, 104, true],
  ['5002', 'POONAM WITH BLOUSE', 105, 98],
  ['5003', 'GRAPE BOX', 68, 156],
  ['5004', 'POONAM WITH OUT BLOUSE', 106, 195],
  ['5005', 'GRAPE SAREE', 77, 234],
  ['5006', 'DHANALAXMI', 6, 585],
  ['5007', 'ONLY YASH', 5, 715],
  ['5008', 'ALASKA', 4, 780],
  ['5009', 'SHILPKALA(VANDE BHARAT)', 8, 715],
  ['5010', 'SHILPKALA', 16, 715, true],
  ['5011', 'MILE STONE', 13, 715],
  ['5012', 'TOWER BORDER', 27, 455],
  ['5013', 'PUTTA COTTON', 2, 520],
  ['5014', 'VEER SHASHAN', 6, 715],
  ['5015', 'JAPAN SILK', 12, 748, true],
  ['5016', 'GOD GIFT', 10, 715],
  ['5017', 'MUL MUL', 25, 624],
  ['5018', 'JUET COTTON', 34, 455],
  ['5019', 'JOTHI', 8, 485],
  ['5020', 'MONOPOLLY', 9, 845],
  ['5021', 'JOTHIKA', 5, 819],
  ['5022', 'CELIBRITY SILK', 11, 819],
  ['5023', 'CHUNGIDI COTTON B/P', 46, 585],
  ['5024', 'BINGO', 7, 715],
  ['5025', 'GANGA PATTU', 18, 585, true],
  ['5026', 'BAHUBALI', 12, 715],
  ['5027', 'RED GULAB', 6, 715],
  ['5028', 'SILVER SPICE', 20, 585],
  ['5029', 'CHANDANI', 11, 494],
  ['5030', 'CHUNGIDI COTTON B/P', 5, 455],
  ['5031', 'POONDAMIL', 41, 429],
  ['5032', 'MONIKA-5032', 5, 390],
  ['5033', 'HARIYALI', 8, 364],
  ['5034', 'TISHU', 17, 585],
  ['5035', 'WHITE ROSE', 6, 455],
  ['5036', 'MANGO TREE', 7, 845],
  ['5037', 'NAYANTHARA STONE', 10, 715],
  ['5038', 'FANCY MIX', 7, 234],
  ['5039', 'BLUTOOTH', 2, 338],
  ['5040', 'KUNDAN JHALAR', 56, 338],
  ['5041', 'ACTIVE LINING (80CM)', 50, 32],
  ['5042', 'ACTIVE LINING(1MTR)', 50, 36],
  // Page 2
  ['5043', 'SILK COTTON BLOUSE', 22, 46],
  ['5044', 'KALAMKARI DESIGN BLOUSE', 72, 85, true],
  ['5045', 'EMD BLOUSE', 14, 390],
  ['5046', 'KALAMKARI DESIGN BLOUSE', 0, 117],
  ['5047', 'DESIGN BLOUSE', 0, 143],
  ['5048', 'UTTAM GALAXY(80CM)', 47, 85],
  ['5049', 'UTTAM GALAXY(1MTR)', 44, 124],
  ['5050', 'TISHU', 0, 59],
  ['5051', 'SILVER NIGHTY', 3, 143],
  ['5052', 'SILVER NIGHTY', 15, 156],
  ['5053', 'GOLD NIGHTY', 16, 208],
  ['5054', 'GOLD NIGHTY', 20, 247],
  ['5055', 'SAL', 24, 98],
  ['5056', 'SAL', 34, 65],
  ['5057', 'SAL', 20, 58],
  ['5058', 'INSKIRT', 36, 78],
  ['5059', 'INSKIRT', 35, 91],
  ['5060', 'INSKIRT', 49, 117],
  ['5061', 'INSKIRT', 10, 130],
  ['5062', 'INSKIRT', 25, 176],
  ['5063', 'INSKIRT', 41, 188],
  ['5064', 'INSKIRT', 28, 195],
  ['5065', 'INSKIRT', 55, 221],
  ['5066', 'LEGGINS-5066', 62, 195],
  ['5068', 'WESTERN FROCK', 6, 780, true],
  ['5069', 'WESTERN FROCK', 4, 585],
  ['5070', 'WESTERN TOP', 12, 332],
  ['5071', 'WESTERN TOP', 4, 351],
  ['5072', 'WESTERN TOPS', 4, 312],
  ['5073', 'WESTERN TOPS', 6, 286],
  ['5074', 'WESTERN TOPS', 11, 292],
  ['5075', 'WESTERN TOPS', 6, 273],
  ['5076', 'WESTERN TOPS', 4, 286],
  ['5077', 'WESTERN TOPS', 4, 312],
  ['5078', 'WESTERN TOPS', 2, 292],
  ['5079', 'WESTERN TOPS', 1, 299],
  ['5080', 'WESTERN TOPS', 3, 299],
  ['5081', 'WESTERN TOPS', 4, 280],
  ['5082', 'WESTERN TOPS', 5, 273],
  ['5083', 'WESTERN TOPS', 5, 299],
  ['5084', 'WESTERN TOPS', 4, 273],
  ['5085', 'WESTERN TOPS', 3, 292],
  ['5086', 'WESTERN TOPS', 6, 312],
  ['5087', 'WESTERN TOPS', 6, 325],
  ['5088', 'WESTERN TOPS', 5, 312],
  ['5089', 'WESTERN TOPS', 4, 306],
  ['5090', 'WESTERN TOPS', 5, 299],
  // Page 3
  ['5091', 'WESTERN TOPS', 3, 292],
  ['5092', 'WESTERN TOPS', 4, 299],
  ['5093', 'WESTERN TOPS', 4, 306],
  ['5094', 'WESTERN TOPS', 3, 273],
  ['5095', 'WESTERN FROCK', 16, 455],
  ['5096', 'WESTERN TOPS', 5, 280],
  ['5097', 'WESTERN TOPS', 5, 299],
  ['5098', 'WESTERN FROCK', 3, 715],
  ['5099', 'WESTERN TOPS', 5, 299],
  ['5100', 'WESTERN TOPS', 6, 286],
  ['5101', 'WESTERN TOPS', 6, 325],
  ['5102', 'WESTERN TOPS', 3, 319],
  ['5103', 'WESTERN TOPS', 3, 293],
  ['5104', 'WESTERN TOPS', 5, 286],
  ['5105', 'WESTERN TOPS', 6, 332],
  ['5106', 'WESTERN TOPS', 6, 429],
  ['5107', 'WESTERN TOPS', 6, 306],
  ['5108', 'WESTERN TOPS', 4, 280],
  ['5109', 'WESTERN TOPS', 5, 286],
  ['5110', 'WESTERN TOPS', 14, 299],
  ['5111', 'APPLE TIO', 61, 208],
  ['5112', 'WESTERN TOPS', 18, 234],
  ['5113', 'WESTERN TOPS', 65, 208],
  ['5114', 'WESTERN TOPS', 9, 195],
  ['5115', 'WESTERN TOPS', 4, 293],
  ['5116', 'WESTERN TOPS', 7, 241],
  ['5117', 'WESTERN TOPS', 2, 286],
  ['5118', 'SOFT POONAM WITH BLOUSE', 10, 250],
  ['5119', 'GRAPE WITH BLOUSE', 5, 250],
  ['5120', 'POONAM', 3, 190],
  ['5121', 'SAMY SAREE', 7, 262],
  ['5122', 'SOFT POONAM', 2, 250],
  ['5123', 'DESIGNER FOIL QUEEN', 5, 385],
  ['5124', 'DESIGNER ALIAAN', 11, 450],
  ['5125', 'DESIGNER JHUMK', 3, 380],
  ['5126', 'SILVER KALKI', 5, 350],
  ['5127', 'PUTTA COTTON', 0, 320],
  ['5128', 'ERODE COTTON', 6, 300],
  ['5129', 'DIGITAL STONE JHALKO', 6, 300],
  ['5130', 'ERODE COTTON', 3, 330],
  ['5131', 'LENAN COTTON', 5, 350],
  ['5132', 'BARROSO', 3, 350],
  ['5133', 'LINAN', 6, 380],
  ['5134', 'STONE SAREE FANCY', 1, 350],
  ['5135', 'STONE PARIES LADY', 3, 380],
  ['5136', 'SILK WORK BLOUSE', 1, 750],
  ['5137', 'BLOUSE WORK BUTTER FLY', 2, 350],
  ['5138', 'BLOUSE WORK SUN CITY', 5, 350],
  // Page 4
  ['5139', 'BLOUSE WORK FUIL HADI', 3, 350],
  ['5140', 'BLOUSE WORK GOLD', 3, 362],
  ['5141', 'BLOUSE WORK SILVER', 3, 325],
  ['5142', 'BLOUSE WORK LEELAVATHI', 4, 325],
  ['5143', 'BLOUSE WORK LEELAVATHI', 3, 380],
  ['5144', 'BLOUSE WORK HOT SILK', 2, 390],
  ['5145', 'FANCY', 2, 330],
  ['5146', 'COTTON STONE', 0, 330],
  ['5147', 'ELAPILLAI VANADANA PATTU', 4, 750],
  ['5148', 'RED GULAB', 2, 350],
  ['5149', 'SURYA JOTHIKA', 1, 530],
  ['5158', 'INSKIRT', 59, 234],
  ['5159', 'LEGGINS XL', 12, 190],
  ['5160', 'LEGGINS XXL-5160', 6, 190],
  ['5161', 'LEGGINS XXL', 37, 220],
  ['5162', 'PATTIYALA XL', 14, 240],
  ['5163', 'PATTIYALA XXL', 4, 250],
  ['5164', 'JEGGENIES', 19, 169],
  ['5165', 'PALAZOO XL', 9, 169],
  ['5166', 'PALAZOO XXL', 9, 169],
  ['5167', 'PALIN 75 TO 80', 2, 65],
  ['5168', 'PALIN 785O 90', 10, 70],
  ['5169', 'PALIN 95 TO 100', 6, 83],
  ['5170', 'BRA 75 TO 80', 5, 117],
  ['5171', 'BRA 95TO 100', 9, 133],
  ['5172', 'BRA 95 TO 100', 10, 124],
  ['5173', 'BRA', 10, 143],
  ['5174', 'BRA', 5, 117],
  ['5175', 'Poonam Saree', 602, 65],
  ['5176', 'NIGHT DRESS XXL', 9, 325],
  ['5177', 'PLAIN TOPS XL', 5, 190],
  ['5178', 'COTTON TOPS PRINTED XL', 6, 119],
  ['5179', 'COTTON TOPS XXL', 3, 210],
  ['5180', 'COTTON TOPS XXL', 7, 249],
  ['5181', 'UMBERLA TOPS XXL', 3, 260],
  ['5182', 'UMBERLA TOPS XXL', 5, 299],
  ['5184', 'POPCORN TOPS XL', 10, 140],
  ['5185', 'POPCORN TOPS XXL', 9, 160],
  // Page 5
  ['5187', 'TOPS', 5, 199],
  ['5188', 'COTTON WORK', 2, 260],
  ['5189', 'TOPS STONE WORK', 3, 260],
  ['5190', 'LINING(80CM)', 47, 40],
  ['5191', 'TIP-TOP(1MTR)', 38, 60],
  ['5192', 'ACTIVA(1MTR)', 37, 70],
  ['5193', 'STAR LIGHT', 2, 350],
  ['5194', 'SILK PRIENT', 4, 750],
  ['5195', 'SILVER SHINE', 36, 585],
  ['5196', 'SILK SAREE', 4, 550],
  ['5197', 'ELAIPILLAI', 4, 600],
  ['5198', 'PRINTED SILK', 4, 650],
  ['5199', 'SURABI PATTU', 3, 780],
  ['5201', 'ANU SHREE DIGITAL STONE', 2, 750],
  ['5202', 'MASKAN COTTON', 1, 550],
  ['5203', 'SOFT COTTON', 3, 250],
  ['5204', 'TIP-TOP(80CM)', 26, 55],
  ['5205', 'CHOLEE(1MTR)', 11, 40],
  ['5206', 'TISSUE(1MTR)', 25, 80],
  ['5207', 'NAKODA', 5, 580],
  ['5208', 'WORK BLOUSE', 14, 210],
  ['5209', 'KALAMKARI(1MTR)', 23, 60],
  ['5210', 'TIP-TOP-5210', 19, 55],
  ['5211', 'NIGHT DRESS L', 5, 325],
  ['5212', 'NIGHT DRESS XL', 10, 325],
  ['5213', 'NIGHT DRESS 3XL', 4, 325],
  ['5214', 'VEER SHASHAN', 11, 748],
  ['5215', 'VEER SHASHAN', 6, 748],
  ['5216', 'SHILPKALA', 32, 780],
  ['5217', 'DHANALAXMI', 8, 780],
  ['5218', 'SUNRISE', 11, 715],
  ['5219', 'FRENDY SILK', 12, 754],
  ['5220', 'MONIKA-5220', 15, 390],
  ['5221', 'KIARA', 6, 455],
  ['5222', 'OREO', 14, 390],
  ['5223', 'GOLENCOIN', 12, 715],
  ['5224', 'LINEN COTTON', 11, 585],
  ['5225', 'LAVANYA', 7, 455],
  ['5226', 'GOLDEN AWARD', 8, 455],
  ['5227', 'GAME CHANGER', 15, 494],
  ['5228', 'FANCY SAREE', 12, 715],
  ['5229', 'FANCY SAREE', 10, 585],
  ['5230', 'FANCY SAREE', 8, 585],
  ['5231', 'BUTTER SILK', 12, 715],
  ['5232', 'LINEN COTTON', 8, 418],
  ['5233', 'BAHUBALI', 6, 715],
  ['5234', 'TIE AND DYE SAREE', 17, 585],
  // Page 6
  ['5235', 'CHANDANI', 6, 494],
  ['5236', 'KANCHIPURAM PATTU', 10, 715, true],
  ['5237', 'FLIPKART PATTU', 12, 715],
  ['5238', 'SOFT SILK saree', 23, 624, true],
  ['5239', 'KUBER PATTU SAREE', 28, 585],
  ['5240', 'POONDAMILI', 21, 429],
  ['5241', 'ERODE VAYIEL SAREE', 14, 390],
  ['5242', 'NIGHTY', 4, 312],
  ['5243', 'NIGHTY', 21, 325],
  ['5244', 'EMD BLOUSE', 38, 260],
  ['5245', 'KALAMKARI(UNNATHI)', 23, 104],
  ['5246', 'KALAMKARI(SUBHAMANGAL)', 24, 117],
  ['5247', 'ACTIVE LINING (80CM)', 95, 32],
  ['5248', 'ACTIVE LINING(1MTR)', 94, 36],
  ['5249', 'LEGGINS L', 6, 145],
  ['5250', 'TURKEY SILK', 45, 325],
  ['5251', 'SHILPKALA', 8, 715],
  ['5252', 'PURE COTTON', 8, 1014],
  ['5253', 'SATHYANARAYANA', 6, 819],
  ['5254', 'CRASH CATLOG', 6, 780],
  ['5255', 'WATER LOOK', 12, 715],
  ['5256', 'SATHYANARAYANA', 6, 819],
  ['5257', 'MT SAREE', 6, 845],
  ['5258', 'LUCKNAVI SILK', 12, 780, true],
  ['5259', 'PURE COTTON', 0, 624],
  ['5260', 'VERSINO SAREE', 7, 754],
  ['5261', 'FANCY SAREE', 26, 819],
  ['5262', 'PATTU', 0, 325],
  ['5263', 'SAYAM', 117, 338],
  ['5264', 'DESIGNER BLOUSE', 16, 110],
  ['5265', 'SATHYANARAYANA', 6, 819],
  ['5266', 'DESIGNER BLOUSE', 9, 120],
  ['5267', 'SUPER ROSE', 12, 494],
  ['5268', 'SUPER ROSE-Jothika', 22, 819],
  ['5269', 'DEEPIKA PATTU', 5, 455],
  ['5270', 'PRIYA DAMANI', 6, 494],
  ['5271', 'PRIYA DAMANI', 6, 494],
  ['5272', 'MOSAM MASTHI', 12, 715],
  ['5273', 'BRA 75', 5, 109],
  ['5274', 'BRA 80(32)', 3, 119],
  ['5275', 'BRA 90(36)', 5, 129],
  ['5276', 'BRA 100(40)', 5, 130],
  ['5277', 'GOLDEN AWARD', 8, 455],
  ['5278', 'SUPER ROSE', 23, 429],
  ['5279', 'LINEN COTTON', 16, 520],
  ['5280', 'AN SAREE', 7, 780],
  ['5281', 'FANCY SAREE', 12, 520],
  ['5282', 'PUSHPA SAREES', 24, 351],
  // Page 7
  ['5283', 'PURE COTTON', 50, 832, true],
  ['5284', 'G SALE', 5, 975],
  ['5285', 'AT SAREES', 0, 780],
  ['5286', 'SHILPKALA', 6, 975],
  ['5287', 'SHILPKALA', 6, 754],
  ['5288', 'SHILPKALA', 8, 832],
  ['5289', 'SHILPKALA', 8, 624],
  ['5290', 'SHILPKALA', 8, 845],
  ['5291', 'SHILPKALA', 8, 832],
  ['5292', 'SHILPKALA', 8, 845],
  ['5293', 'GRAPE SAREE', 140, 325],
  ['5294', 'SUMITHRA', 32, 390],
  ['5295', 'VIDHATA SILKY CRAPE', 125, 390],
  ['5296', 'PATTU', 23, 130],
  ['5297', 'PATTU', 56, 325],
  ['5298', 'RAINBOW', 25, 520],
  ['5299', 'CHANDRIKA', 20, 624],
  ['5300', 'OM SAKTHI', 7, 286],
  ['5301', 'ROJA POONAM', 97, 494],
  ['5302', 'LUCKNAVI SILK', 17, 715],
  ['5303', 'NEGAMAM', 12, 455],
  ['5304', 'LEGHANGA', 20, 1040, true],
  ['5305', 'GRAPE BOX', 138, 169],
  ['5306', 'LEGHANGA', 26, 1170],
  ['5307', 'LEGHANGA', 11, 1560, true],
  ['5308', 'PRINCY BRA 75', 10, 141],
  ['5309', 'PRINCY BRA 80', 9, 141],
  ['5310', 'PRINCY BRA 85', 9, 141],
  ['5311', 'PRINCY BRA 90', 5, 141],
  ['5312', 'PRINCY BRA 95', 6, 155],
  ['5313', 'PRINCY BRA 100', 9, 155],
  ['5314', 'SPORTS BRA 75', 10, 131],
  ['5316', 'SPORTS BRA 85', 4, 131],
  ['5318', 'SPORTS BRA 95', 9, 144],
  ['5319', 'SPORTS BRA 100', 9, 144],
  ['5320', 'JOSHIL SLIP 75', 10, 121],
  ['5321', 'JOSHIL SLIP 80', 10, 121],
  ['5322', 'JOSHIL SLIP 85', 10, 121],
  ['5323', 'JOSHIL SLIP 90', 4, 121],
  ['5324', 'JOSHILSLIP 95', 10, 133],
  ['5325', 'JOSHILSLIP 100', 8, 133],
  ['5326', 'JOSHIL PANTIES75', 10, 95],
  ['5327', 'JOSHIL PANTIES80', 10, 108],
  ['5328', 'JOSHIL PANTIES85', 4, 95],
  ['5329', 'JOSHIL PANTIES90', 5, 96],
  // Page 8
  ['5331', 'JOSHIL PANTIES 100', 9, 105],
  ['5332', 'ROYALPANTIES 75', 9, 85],
  ['5333', 'ROYALPANTIES 80', 10, 85],
  ['5336', 'ROYALPANTIES 95', 6, 94],
  ['5337', 'ROYALPANTIES 100', 8, 94],
  ['5338', 'ROSE SLIP 75', 8, 112],
  ['5339', 'ROSE SLIP 80', 10, 112],
  ['5340', 'ROSE SLIP 85', 9, 112],
  ['5341', 'ROSE SLIP 90', 10, 112],
  ['5342', 'ROSE SLIP 95', 8, 119],
  ['5343', 'ROSE SLIP 100', 10, 119],
  ['5344', 'Minister Combo Set', 2, 750],
  ['5346', 'Fancy Tops SCAdi 02-26', 6, 392],
  ['5347', 'Fancy Tops SCAdi 01-26', 26, 93],
  ['5348', 'Fancy Tops SCAdi 02-26', 16, 102],
  ['5349', 'Fancy Tops SCAdi 02-26', 25, 102],
  ['5350', 'Fancy Tops SCAdi 02-26', 15, 95],
  ['5351', 'Fancy Tops SCAdi 03-26', 19, 126],
  ['5352', 'Fancy Tops SCAdi 02-26', 4, 198],
  ['5353', 'Fancy Tops SCAdi 02-26', 11, 156],
  ['5354', 'Fancy Tops SCAdi 02-26', 4, 128],
  ['5355', 'Fancy Tops SCAdi 11-25', 8, 84],
  ['5356', 'Fancy Tops SCAdi 01-26', 10, 128],
  ['5357', 'Fancy Tops SCAdi 01-26', 8, 130],
  ['5358', 'Dupatta GSMS', 24, 37],
  ['5359', 'Ankle Shimmer Leggins JE', 21, 182],
  ['5360', 'Nazmeen Diamond Lace PT', 19, 104],
  ['5361', 'Fancy Tops SCAdi 01-26', 8, 160],
  ['5362', 'Fancy kurties NFAdi 07-24', 3, 364],
  ['5363', 'Fancy Tops SCAdi 02-26', 5, 230],
  ['5364', 'Fancy Tops KLC 09-25', 8, 499],
  ['5365', 'Fancy Tops SCAdi 02-26', 4, 180],
  ['5366', 'Fancy Tops SCAdi 08-25', 4, 196],
  ['5367', 'Fancy Tops/ 3pcs set KLC 01-26', 7, 787],
  ['5368', 'Fancy Tops RSC 09-25', 8, 615],
  ['5369', 'Saya vol-4 AsAdi 02-26', 3, 667],
  ['5370', 'Alia Vol- 2 ASAdi 02-26', 2, 797],
  ['5371', 'Simmer with ghanti lace Dupatta RTS', 8, 104],
  ['5372', 'Handkerchief MST 02-26', 6, 25],
  ['5373', 'Handkerchief MST 02-26', 9, 18],
  ['5374', 'Handkerchief MST 02-26', 9, 16],
  ['5375', 'Handkerchief MST 02-26', 17, 19],
  ['5376', 'Zipless Feeding Nighty JE 12-25 -XL', 4, 359],
  ['5377', 'Zipless Feeding Nighty JE 12-25-XXL', 2, 359],
  ['5378', 'Gulab sarees', 10, 584],
  // Page 9
  ['5379', 'Purple sarees', 5, 646],
  ['5380', 'Jaipur cotton', 4, 468],
  ['5381', 'M.N.G sarees', 10, 484],
  ['5382', 'baby pink', 9, 458],
  ['5383', 'Chettinad cotton', 2, 1547, true],
  ['5384', 'semi silk', 5, 819],
  ['5385', 'KL GP2', 5, 614],
  ['5386', 'Banarasi semi silk sarees', 5, 632],
  ['5387', 'Dot black sarees', 5, 445],
  ['5388', 'Sky blue dot sarees', 10, 458],
  ['5389', 'KL knsh', 1, 1622],
  ['5390', 'KL gold', 1, 1329],
  ['5391', 'KL trend', 2, 927],
  ['5392', 'KL S2', 5, 637],
  ['5393', 'KL S1', 5, 534],
  ['5394', 'KL onion mundhi', 3, 519],
  ['5395', 'KL elephant', 1, 736],
  ['5396', 'KL peacock saree', 5, 503],
  ['5397', 'Mutlicolor saree', 4, 646],
  ['5398', 'Thread embradery sarees', 4, 760],
  ['5399', 'Hand work sarees', 6, 880],
  ['5400', 'Chandri cotton sarees', 4, 911],
  ['5401', 'Linen cut work', 10, 1091],
  ['5402', 'Dot green sarees', 5, 289],
  ['5403', 'Embridery cotton sarees', 14, 768],
  ['5404', 'Kerala mul mul', 5, 871],
  ['5405', 'Linen charm sarees', 8, 400],
  ['5406', 'dhursam sarees', 19, 555],
  ['5407', 'Fresh cloth sarees', 9, 632],
  ['5408', 'Insta trend sarees', 9, 896],
  ['5409', 'Renchill sarees', 4, 629],
  ['5410', 'Sik cotton sarees', 1, 1339],
  ['5411', 'Organdy Embridery sarees', 4, 1008],
  ['5412', 'Butta boss', 5, 676],
  ['5413', 'Ganga yamuna', 5, 910],
  ['5414', 'Snega', 5, 910],
  ['5415', 'Kattan', 5, 845],
  ['5416', 'Rust putta', 3, 899],
  ['5417', 'Brown putta', 5, 975],
  ['5418', 'Mul mul', 5, 585],
  ['5419', 'Kadhi', 4, 455],
  ['5420', 'Jothika', 5, 559],
  ['5421', 'Nayanthara kadhi', 10, 429],
  ['5422', 'Kadhi Sunflower', 15, 339],
  ['5423', 'Gini Tissue', 20, 599],
  ['5424', '1000 Butta', 8, 699],
  ['5425', 'Kubera', 20, 499],
  ['5426', 'Bridal Mayil Pattu', 5, 1599, true],
  // Page 10
  ['5427', 'Yaira Oosi', 30, 676],
  ['5428', 'All Self', 11, 1040],
  ['5429', 'POONAM WITHOUTBLOUSE', 146, 98],
  ['5430', 'Muska cotton', 26, 208],
  ['5431', 'Anupriya', 7, 676],
  ['5432', 'Black queen', 4, 585],
  ['5433', 'Sumitra silk', 16, 351],
  ['5434', 'Ganga pattu 1', 18, 455],
  ['5435', 'Linen cotton', 10, 520],
  ['5436', 'Siganature stone', 4, 624],
  ['5437', 'Super choice fendy', 3, 520],
  ['5438', 'Ferrari full ston 1', 20, 1040],
  ['5439', 'Viha 6', 2, 936],
  ['5440', 'Black baeery', 1, 650],
  ['5441', 'Kum kum-2', 2, 949],
  ['5442', 'Wax with blowuse spl', 1, 1040],
  ['5443', 'Kalki mal mal cotton', 1, 780],
  ['5444', 'Reyon wax', 1, 715],
  ['5445', 'Wax 3d mal mal', 1, 975],
  ['5446', 'VEER SHASHAN', 6, 845],
  ['5447', 'SIDHARTH', 6, 845],
  ['5448', 'SHIP KALA', 7, 780],
  ['5449', 'OM SAKTHI', 45, 234],
  ['5450', 'FANCY SAREE', 10, 624],
  ['5453', 'FANCY SAREE-5453', 2, 816],
  ['5454', 'READY TO WEAR', 3, 722],
  ['5455', 'Poonam saree', 50, 111],
  ['5456', 'Pattu', 25, 195],
  ['5457', 'Taste', 16, 624],
  ['5458', 'Silver burberry', 12, 306],
  ['5459', 'Veldhari cotton', 10, 936],
  ['5460', 'Divyani', 12, 780],
  ['5461', 'Set saree', 15, 455],
  ['5462', 'Gold mothi', 5, 715],
  ['5463', 'Kanchi cotton', 5, 904],
  ['5464', 'Mirachi masala', 6, 455],
  ['5465', 'Indhrani pattu', 6, 845],
  ['5466', 'Chettinad cotton', 5, 839],
  ['5467', 'Insta trend-5467', 5, 896],
  ['5468', 'Fresh cloth-5468', 10, 592],
  ['5469', 'READY TO WEAR-5469', 6, 930],
  ['5470', 'Insta trend-5470', 2, 896],
  ['5471', 'Ship on sarees - 5471', 10, 690],
];

function inferCategory(name: string): CategoryId {
  const n = name.toUpperCase();
  if (n.includes('LEGHANGA') || n.includes('COMBO SET') || n.includes('3PCS SET') || n.includes('SAYA VOL') || n.includes('ALIA VOL')) {
    return 'lehengas-ethnic';
  }
  if (n.includes('WESTERN') || n.includes('TOPS') || n.includes('TOP ') || n === 'TOPS' || n.includes('KURTIE') || n.includes('FROCK')) {
    return 'western-wear';
  }
  if (n.includes('NIGHTY') || n.includes('NIGHT DRESS') || n === 'SAL') {
    return 'nightwear-lounge';
  }
  if (n.includes('BRA') || n.includes('SLIP') || n.includes('PANTIE') || n.includes('PALIN ') || n.includes('HANDKERCHIEF')) {
    return 'essentials';
  }
  if (n.includes('INSKIRT') || n.includes('LEGGIN') || n.includes('PATTIYALA') || n.includes('JEGGEN') || n.includes('PALAZO') || n.includes('DUPATTA')) {
    return 'bottoms-dupattas';
  }
  if (
    n.includes('POONAM') ||
    n.includes('GRAPE') ||
    n.includes('CHUNGIDI') ||
    n.includes('MUL MUL') ||
    n.includes('MAL MAL') ||
    n.includes('KADHI') ||
    n.includes('LINEN') ||
    n.includes('LINAN') ||
    n.includes('LENAN') ||
    n.includes('COTTON') && !n.includes('BLOUSE') && !n.includes('TOPS') && !n.includes('HANDKERCHIEF')
  ) {
    return 'cotton-poonam';
  }
  if (
    (n.includes('BLOUSE') && !n.includes('WITH BLOUSE') && !n.includes('WITH OUT BLOUSE') && !n.includes('WITHOUTBLOUSE')) ||
    n.includes('LINING') ||
    n.includes('TIP-TOP') ||
    n.includes('ACTIVA') ||
    n.includes('UTTAM GALAXY') ||
    n.includes('CHOLEE') ||
    n.includes('TISSUE(1MTR)') ||
    n.includes('KALAMKARI(') ||
    n.includes('KALAMKARI DESIGN')
  ) {
    return 'blouses-linings';
  }
  if (
    n.includes('PATTU') ||
    n.includes('SILK') ||
    n.includes('BANARASI') ||
    n.includes('KANCHIPURAM') ||
    n.includes('KUBER') ||
    n.includes('TISHU') ||
    n.includes('TISSUE')
  ) {
    return 'silk-pattu';
  }
  return 'designer-sarees';
}

function buildDescription(name: string, category: CategoryId, barcode: string): string {
  switch (category) {
    case 'silk-pattu':
      return `${name} (Barcode ${barcode}) — Rich woven silk & zari finish selected from the DEVITEX heritage collection. Ideal for weddings, temple occasions, and festive draping.`;
    case 'cotton-poonam':
      return `${name} (Barcode ${barcode}) — Breathable everyday drape crafted for South Indian climate comfort with lasting colourfast finish.`;
    case 'designer-sarees':
      return `${name} (Barcode ${barcode}) — Contemporary boutique saree featuring fine detailing, graceful fall, and versatile occasion styling.`;
    case 'blouses-linings':
      return `${name} (Barcode ${barcode}) — Tailoring-grade blouse piece or lining fabric with neat edge finish and soft drape for custom fitting.`;
    case 'western-wear':
      return `${name} (Barcode ${barcode}) — Modern ready-to-wear silhouette designed for crisp daily comfort, easy care, and confident styling.`;
    case 'lehengas-ethnic':
      return `${name} (Barcode ${barcode}) — Festive ethnic ensemble crafted with celebratory border work and graceful pleated movement.`;
    case 'nightwear-lounge':
      return `${name} (Barcode ${barcode}) — Soft breathable home & lounge wear tailored for relaxed everyday comfort.`;
    case 'bottoms-dupattas':
      return `${name} (Barcode ${barcode}) — Essential pairing bottom wear or lace-edged dupatta made to coordinate cleanly with sarees and kurtis.`;
    case 'essentials':
      return `${name} (Barcode ${barcode}) — Everyday innerwear and cotton care essential sourced for reliable softness and durability.`;
  }
}

export const PDF_CATALOG: Product[] = RAW_PDF_ROWS.map(([barcode, name, qty, price, featured]) => {
  const category = inferCategory(name);
  const mrp = Math.round(price * 1.18);
  const imageUrl = resolveProductDefaultImage(name, category, barcode);
  const colorVariants = buildDefaultColorVariants(name, category, barcode, qty, imageUrl);
  return {
    id: `prod_${barcode}`,
    barcode,
    name: name.trim(),
    category,
    price,
    mrp,
    stockQty: qty,
    unit: category === 'blouses-linings' && name.includes('CM') ? 'piece' : 'unit',
    description: buildDescription(name.trim(), category, barcode),
    imageUrl,
    colorVariants,
    featured: Boolean(featured),
    active: true,
  };
});

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));
