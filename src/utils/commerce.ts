import type {
  AdminCostRecord,
  CartItem,
  CategoryId,
  Coupon,
  DeliveryMethod,
  ExpenseRecord,
  OrderRecord,
  OrderStatus,
  PosBillRecord,
  Product,
  ProductColorVariant,
  ShippingZoneId,
  ShippingZoneRates,
  StoreSettings,
} from '../types';
import { isValidAdminImageUrl } from './imageUpload';

export const FREE_DELIVERY_THRESHOLD = 999;

export const ORDER_NUMBER_START = 202701;

/**
 * Formats a sequential order number starting from 202701 (e.g. 202701, 202702, 202703...).
 */
export function formatOrderNumber(sequence: number): string {
  const safe =
    Number.isFinite(sequence) && sequence >= ORDER_NUMBER_START
      ? Math.floor(sequence)
      : ORDER_NUMBER_START;
  return String(safe);
}

export const SUPPORT_PHONE_RAW = '6382655865';
export const SUPPORT_PHONE_DISPLAY = '+91 6382655865';
export const SUPPORT_WHATSAPP_NUMBER = '916382655865';

export const DEFAULT_MERCHANT_UPI_ID = 'msqr.deviempire@sib';

/**
 * Normalizes a UPI VPA so bank-handle typos like `msqr.deviempire.sib` (missing `@`)
 * become valid NPCI VPAs (`msqr.deviempire@sib`) that GPay / PhonePe / Paytm can scan.
 */
export function normalizeUpiId(raw?: string): string {
  const clean = (raw || '').trim().replace(/\s+/g, '');
  if (!clean) return DEFAULT_MERCHANT_UPI_ID;
  if (clean.toLowerCase() === 'devitex@okaxis') return DEFAULT_MERCHANT_UPI_ID;
  if (clean.includes('@')) return clean;
  // Recover common missing-'@' merchant handle format (e.g. name.sib -> name@sib)
  const handleMatch = clean.match(
    /^([a-zA-Z0-9._\-]+)\.(sib|okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi|icici|sbi|hdfcbank|axisbank|kotak|fbl|federal|cnrb|barodampay|pnb|indus)$/i
  );
  if (handleMatch) {
    return `${handleMatch[1]}@${handleMatch[2].toLowerCase()}`;
  }
  return clean;
}

export function isValidUpiId(raw?: string): boolean {
  const vpa = (raw || '').trim();
  return /^[a-zA-Z0-9._\-]{2,256}@[a-zA-Z0-9]{2,64}$/.test(vpa);
}

export const PRESET_SAREE_COLORS: { name: string; hex: string }[] = [
  { name: 'Maroon', hex: '#7F1D1D' },
  { name: 'Royal Blue', hex: '#1D4ED8' },
  { name: 'Peacock Green', hex: '#0F766E' },
  { name: 'Mustard Gold', hex: '#CA8A04' },
  { name: 'Rani Pink', hex: '#DB2777' },
  { name: 'Emerald', hex: '#047857' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Crimson Red', hex: '#DC2626' },
  { name: 'Lavender', hex: '#8B5CF6' },
  { name: 'Ivory Cream', hex: '#F5E6CA' },
  { name: 'Jet Black', hex: '#111827' },
  { name: 'Burnt Orange', hex: '#EA580C' },
  { name: 'Wine Purple', hex: '#581C87' },
  { name: 'Rose Pink', hex: '#F472B6' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Peach', hex: '#FDBA74' },
];

export const SAREE_CATEGORY_IDS = new Set<CategoryId>([
  'silk-pattu',
  'cotton-poonam',
  'designer-sarees',
]);

export function supportsProductSizes(category: CategoryId): boolean {
  return !SAREE_CATEGORY_IDS.has(category);
}

export const APPAREL_SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'] as const;
export const INNERWEAR_SIZE_PRESETS = [
  '28',
  '30',
  '32',
  '34',
  '36',
  '38',
  '40',
  '42',
  '44',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'Free Size',
] as const;

export function getPresetSizesForCategory(category: CategoryId): readonly string[] {
  if (!supportsProductSizes(category)) return [];
  if (category === 'essentials' || category === 'blouses-linings') {
    return INNERWEAR_SIZE_PRESETS;
  }
  return APPAREL_SIZE_PRESETS;
}

export function normalizeSizes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 16);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 16) break;
  }
  return out;
}

export function getSelectableSizesForSelection(
  product: Pick<Product, 'category' | 'sizes'>,
  selectedVariant?: Pick<ProductColorVariant, 'sizes'>
): string[] {
  if (!supportsProductSizes(product.category)) return [];
  if (selectedVariant?.sizes && selectedVariant.sizes.length > 0) {
    return selectedVariant.sizes;
  }
  return product.sizes || [];
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test((hex || '').trim());
}

export function normalizeColorVariants(raw: unknown): ProductColorVariant[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ProductColorVariant[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = String(obj.name || '').trim().slice(0, 40);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const hexRaw = String(obj.hex || '').trim();
    const hex = isValidHexColor(hexRaw) ? hexRaw.toUpperCase() : '#1D4ED8';
    const stockQty = Math.max(0, Math.min(100000, Math.floor(Number(obj.stockQty) || 0)));
    const available = obj.available !== false;
    const rawImg = typeof obj.imageUrl === 'string' ? obj.imageUrl.trim() : '';
    const imageUrl = rawImg && isValidAdminImageUrl(rawImg) ? rawImg : '';
    const sizes = normalizeSizes(obj.sizes);
    const entry: ProductColorVariant = { name, hex, stockQty, available };
    if (imageUrl) entry.imageUrl = imageUrl;
    if (sizes.length > 0) entry.sizes = sizes;
    out.push(entry);
    if (out.length >= 20) break;
  }
  return out;
}

export function isColorVariantAvailable(variant: ProductColorVariant): boolean {
  return variant.available !== false && Math.max(0, Math.floor(Number(variant.stockQty) || 0)) > 0;
}

export function getColorVariantStock(variant: ProductColorVariant): number {
  if (variant.available === false) return 0;
  return Math.max(0, Math.floor(Number(variant.stockQty) || 0));
}

export function getEffectiveProductStock(product: Pick<Product, 'stockQty' | 'colorVariants'>): number {
  if (product.colorVariants && product.colorVariants.length > 0) {
    return product.colorVariants.reduce((sum, v) => sum + getColorVariantStock(v), 0);
  }
  return Math.max(0, Math.floor(Number(product.stockQty) || 0));
}

export function getCartItemKey(
  item: Pick<CartItem, 'productId' | 'selectedColor' | 'selectedSize'>
): string {
  const colorKey = (item.selectedColor || '').trim().toLowerCase();
  const sizeKey = (item.selectedSize || '').trim().toLowerCase();
  const parts = [item.productId];
  if (colorKey) parts.push(colorKey);
  if (sizeKey) parts.push(`sz_${sizeKey}`);
  return parts.join('__');
}

/**
 * Keeps cart items synchronized with the latest live catalog prices, names,
 * images, and stock counts so any admin price update reflects immediately in
 * the bag, checkout totals, Proceed to Pay button, and UPI payment amount.
 */
export function syncCartWithCatalog(cart: CartItem[], products: Product[]): CartItem[] {
  if (cart.length === 0 || products.length === 0) return cart;
  const byId = new Map<string, Product>();
  const byBarcode = new Map<string, Product>();
  for (const p of products) {
    byId.set(p.id, p);
    byBarcode.set(p.barcode, p);
  }

  let changed = false;
  const next = cart.map((item) => {
    const product = byId.get(item.productId) || byBarcode.get(item.barcode);
    if (!product) return item;

    const matchedVariant =
      item.selectedColor && product.colorVariants && product.colorVariants.length > 0
        ? product.colorVariants.find(
            (v) => v.name.trim().toLowerCase() === item.selectedColor!.trim().toLowerCase()
          )
        : undefined;

    const livePrice = Math.max(0, Number(product.price) || 0);
    const liveMaxStock = matchedVariant
      ? getColorVariantStock(matchedVariant)
      : product.stockQty;
    const liveQty = liveMaxStock > 0 ? Math.min(item.qty, liveMaxStock) : item.qty;
    const liveImage = matchedVariant?.imageUrl?.trim() || product.imageUrl || item.imageUrl;

    if (
      item.price === livePrice &&
      item.name === product.name &&
      item.barcode === product.barcode &&
      item.maxStock === liveMaxStock &&
      item.qty === liveQty &&
      item.imageUrl === liveImage
    ) {
      return item;
    }
    changed = true;
    return {
      ...item,
      price: livePrice,
      name: product.name,
      barcode: product.barcode,
      maxStock: liveMaxStock,
      qty: liveQty,
      imageUrl: liveImage,
    };
  });

  return changed ? next : cart;
}

export const DEFAULT_SHIPPING_ZONE_RATES: ShippingZoneRates = {
  virudhunagarLocal: 40,
  southTn: 60,
  westTn: 80,
  centralNorthTn: 100,
};

export const SHIPPING_ZONE_META: ReadonlyArray<{
  id: ShippingZoneId;
  label: string;
  districtsHint: string;
  eta: string;
}> = [
  {
    id: 'virudhunagarLocal',
    label: 'Virudhunagar Local Hub',
    districtsHint: 'Virudhunagar district (626xxx · VNR, Sivakasi, Rajapalayam)',
    eta: '1–2 days',
  },
  {
    id: 'southTn',
    label: 'South Tamil Nadu',
    districtsHint: 'Madurai, Tirunelveli, Thoothukudi, Theni, Sivagangai, Kanniyakumari',
    eta: '2–3 days',
  },
  {
    id: 'westTn',
    label: 'West Tamil Nadu',
    districtsHint: 'Coimbatore, Erode, Tiruppur, Salem, Namakkal, Karur, Nilgiris',
    eta: '3–4 days',
  },
  {
    id: 'centralNorthTn',
    label: 'Central & North Tamil Nadu',
    districtsHint: 'Chennai, Trichy, Thanjavur, Vellore, Cuddalore, Villupuram',
    eta: '4–5 days',
  },
];

function sanitizeZoneRate(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(2000, Math.round(num)));
}

export function normalizeShippingRates(raw: unknown): ShippingZoneRates {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SHIPPING_ZONE_RATES };
  }
  const obj = raw as Partial<Record<ShippingZoneId | 'erodeLocal', unknown>>;
  return {
    virudhunagarLocal: sanitizeZoneRate(
      obj.virudhunagarLocal ?? obj.erodeLocal,
      DEFAULT_SHIPPING_ZONE_RATES.virudhunagarLocal
    ),
    westTn: sanitizeZoneRate(obj.westTn, DEFAULT_SHIPPING_ZONE_RATES.westTn),
    centralNorthTn: sanitizeZoneRate(obj.centralNorthTn, DEFAULT_SHIPPING_ZONE_RATES.centralNorthTn),
    southTn: sanitizeZoneRate(obj.southTn, DEFAULT_SHIPPING_ZONE_RATES.southTn),
  };
}

export const DEVITEX_INSTAGRAM_HANDLE = 'devitex__';
export const DEVITEX_INSTAGRAM_URL = `https://www.instagram.com/${DEVITEX_INSTAGRAM_HANDLE}/`;
export const DEVITEX_YOUTUBE_CHANNEL_ID = 'UCRJ9CEhercQFHa-c7GV0GDw';
export const DEVITEX_YOUTUBE_CHANNEL_URL = `https://www.youtube.com/channel/${DEVITEX_YOUTUBE_CHANNEL_ID}`;
export const DEVITEX_YOUTUBE_UPLOADS_PLAYLIST_ID = `UU${DEVITEX_YOUTUBE_CHANNEL_ID.slice(2)}`;
export const DEVITEX_YOUTUBE_EMBED_URL = `https://www.youtube-nocookie.com/embed/videoseries?list=${DEVITEX_YOUTUBE_UPLOADS_PLAYLIST_ID}&rel=0&modestbranding=1`;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'DEVITEX',
  whatsappNumber: SUPPORT_WHATSAPP_NUMBER,
  upiId: normalizeUpiId(
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_MERCHANT_UPI_ID : undefined
  ),
  gstPercent: 5,
  freeShippingThreshold: FREE_DELIVERY_THRESHOLD,
  shippingRates: { ...DEFAULT_SHIPPING_ZONE_RATES },
  gstin: '',
  address: 'DEVITEX Showroom, Virudhunagar, Tamil Nadu',
  hiddenBarcodes: [],
  heroHoverTitle: "DEVITEX Women's Style Corner",
  instagramId: DEVITEX_INSTAGRAM_HANDLE,
  facebookId: '',
  mapUrl: '',
};

export function buildInviteUrl(referralCode?: string): string {
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://devitex.in';
  const code = (referralCode || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  return code ? `${base}/?ref=${encodeURIComponent(code)}` : `${base}/`;
}

export function getInstagramUrl(raw?: string): string | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) {
    try {
      const u = new URL(clean);
      if (u.protocol === 'https:' && /(^|\.)instagram\.com$/i.test(u.hostname)) {
        return u.toString();
      }
    } catch {
      return null;
    }
    return null;
  }
  const handle = clean.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  return handle ? `https://www.instagram.com/${handle}/` : null;
}

export function getInstagramLabel(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    try {
      const u = new URL(clean);
      const seg = u.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
      return seg ? `@${seg}` : clean;
    } catch {
      return clean;
    }
  }
  return clean.startsWith('@') ? clean : `@${clean}`;
}

export function getFacebookUrl(raw?: string): string | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) {
    try {
      const u = new URL(clean);
      if (u.protocol === 'https:' && /(^|\.)(facebook\.com|fb\.com)$/i.test(u.hostname)) {
        return u.toString();
      }
    } catch {
      return null;
    }
    return null;
  }
  const handle = clean.replace(/^@+/, '').replace(/[^a-zA-Z0-9._\-]/g, '');
  return handle ? `https://www.facebook.com/${handle}` : null;
}

export function getFacebookLabel(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    try {
      const u = new URL(clean);
      const seg = u.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
      return seg || clean;
    } catch {
      return clean;
    }
  }
  return clean;
}

export function getShopMapUrl(mapUrl?: string, address?: string): string {
  const clean = (mapUrl || '').trim();
  if (/^https:\/\//i.test(clean)) {
    try {
      const u = new URL(clean);
      if (
        /(^|\.)(google\.[a-z.]+|goo\.gl|maps\.app\.goo\.gl)$/i.test(u.hostname)
      ) {
        return u.toString();
      }
    } catch {
      // fall through to search URL
    }
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    (address || DEFAULT_STORE_SETTINGS.address || 'DEVITEX Virudhunagar').trim()
  )}`;
}

export const TRACKING_STEPS: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'return_requested',
  'return_approved',
  'refund_initiated',
  'refunded',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Order Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return Requested',
  return_approved: 'Return Approved',
  refund_initiated: 'Refund Initiated',
  refunded: 'Refunded',
};

export const ORDER_STATUS_NOTES: Record<OrderStatus, string> = {
  placed: 'Order received by DEVITEX store desk.',
  confirmed: 'Order confirmed and assigned for showroom picking.',
  processing: 'Preparing items and quality-checking fabric & finish.',
  packed: 'Quality checked, folded, and securely packed.',
  shipped: 'Dispatched with courier partner.',
  out_for_delivery: 'Package is out for delivery to your doorstep.',
  delivered: 'Delivered to customer address.',
  cancelled: 'Order cancelled by store admin.',
  return_requested: 'Return request submitted by customer and under review.',
  return_approved: 'Return approved. Pickup instructions shared.',
  refund_initiated: 'Refund initiated to original payment mode.',
  refunded: 'Refund completed.',
};

export const DELIVERY_OPTIONS: Record<
  DeliveryMethod,
  { id: DeliveryMethod; fee: number; freeAbove?: number; etaDays: string; label: string }
> = {
  standard: {
    id: 'standard',
    fee: 60,
    freeAbove: FREE_DELIVERY_THRESHOLD,
    etaDays: '1–5 business days (Tamil Nadu only)',
    label: 'Standard Delivery',
  },
  express: {
    id: 'express',
    fee: 149,
    etaDays: '1–2 business days',
    label: 'Express Priority',
  },
  pickup: {
    id: 'pickup',
    fee: 0,
    etaDays: 'Ready in 2 hours',
    label: 'Store Pickup (DEVITEX)',
  },
};

export const ACTIVE_CHECKOUT_DELIVERY_OPTIONS = [DELIVERY_OPTIONS.standard];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function calculateSubtotal(items: CartItem[]): number {
  return (
    Math.round(
      items.reduce((sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.qty), 0) * 100
    ) / 100
  );
}

export function calculateDeliveryFee(
  subtotal: number,
  method: DeliveryMethod,
  freeAboveThreshold: number = FREE_DELIVERY_THRESHOLD
): number {
  const opt = DELIVERY_OPTIONS[method];
  if (!opt) return 0;
  if (subtotal <= 0) return 0;
  if (method === 'standard' && subtotal >= freeAboveThreshold) {
    return 0;
  }
  if (method !== 'standard' && typeof opt.freeAbove === 'number' && subtotal >= opt.freeAbove) {
    return 0;
  }
  return opt.fee;
}

export function calculateGst(taxableAmount: number, gstPercent: number): number {
  const safeAmt = Math.max(0, taxableAmount);
  const safePct = Math.max(0, Math.min(28, gstPercent));
  return Math.round(((safeAmt * safePct) / 100) * 100) / 100;
}

export function applyCouponDiscount(
  subtotal: number,
  coupon: Coupon | null | undefined
): { discount: number; valid: boolean; reason?: string } {
  if (!coupon) return { discount: 0, valid: false };
  if (!coupon.active) return { discount: 0, valid: false, reason: 'This coupon is currently inactive.' };
  if (subtotal < coupon.minOrder) {
    return {
      discount: 0,
      valid: false,
      reason: `Minimum order of ${formatINR(coupon.minOrder)} required for ${coupon.code}.`,
    };
  }
  let discount = 0;
  if (coupon.type === 'percent') {
    discount = Math.round(((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100) * 100) / 100;
  } else {
    discount = Math.min(subtotal, Math.max(0, coupon.value));
  }
  return { discount, valid: true };
}

export function getShippingChargeForLocation(
  subtotal: number,
  method: DeliveryMethod,
  freeAboveThreshold: number = FREE_DELIVERY_THRESHOLD,
  location?: {
    pincode?: string;
    district?: string;
    shippingRates?: ShippingZoneRates;
  }
): {
  fee: number;
  zoneId: ShippingZoneId | null;
  zoneLabel: string;
  isLocationBased: boolean;
  isFree: boolean;
} {
  const opt = DELIVERY_OPTIONS[method];
  if (!opt || subtotal <= 0) {
    return { fee: 0, zoneId: null, zoneLabel: '', isLocationBased: false, isFree: false };
  }
  if (method === 'pickup') {
    return { fee: 0, zoneId: null, zoneLabel: 'Store Pickup', isLocationBased: false, isFree: true };
  }
  if (method === 'standard' && freeAboveThreshold > 0 && subtotal >= freeAboveThreshold) {
    const pin = (location?.pincode || '').replace(/\D/g, '');
    const dist = (location?.district || '').trim();
    const hasLoc = pin.length === 6 || dist.length >= 2;
    const est = hasLoc ? calculateTamilNaduDeliveryDays(pin, dist) : null;
    return {
      fee: 0,
      zoneId: est ? est.zoneId : null,
      zoneLabel: est ? est.zone : '',
      isLocationBased: Boolean(est),
      isFree: true,
    };
  }
  if (method !== 'standard') {
    const fee =
      typeof opt.freeAbove === 'number' && subtotal >= opt.freeAbove ? 0 : opt.fee;
    return { fee, zoneId: null, zoneLabel: opt.label, isLocationBased: false, isFree: fee === 0 };
  }

  const rates = normalizeShippingRates(location?.shippingRates);
  const pin = (location?.pincode || '').replace(/\D/g, '');
  const dist = (location?.district || '').trim();
  const isTnPin = pin.length === 6 && Number(pin.slice(0, 3)) >= 600 && Number(pin.slice(0, 3)) <= 643 && !isPuducherryPincode(pin);

  if (isTnPin || dist.length >= 2) {
    const est = calculateTamilNaduDeliveryDays(isTnPin ? pin : '', dist);
    return {
      fee: rates[est.zoneId],
      zoneId: est.zoneId,
      zoneLabel: est.zone,
      isLocationBased: true,
      isFree: false,
    };
  }

  return {
    fee: rates.westTn,
    zoneId: null,
    zoneLabel: '',
    isLocationBased: false,
    isFree: false,
  };
}

export function calculateOrderTotals(
  items: CartItem[],
  deliveryMethod: DeliveryMethod,
  coupon?: Coupon | null,
  gstPercent: number = 0,
  freeAboveThreshold: number = FREE_DELIVERY_THRESHOLD,
  location?: {
    pincode?: string;
    district?: string;
    shippingRates?: ShippingZoneRates;
  }
): {
  subtotal: number;
  discount: number;
  gstAmount: number;
  deliveryFee: number;
  shippingZoneId: ShippingZoneId | null;
  shippingZoneLabel: string;
  isLocationShipping: boolean;
  total: number;
  couponValid: boolean;
  couponReason?: string;
} {
  const subtotal = calculateSubtotal(items);
  const couponResult = applyCouponDiscount(subtotal, coupon);
  const afterDiscount = Math.max(0, subtotal - couponResult.discount);
  const gstAmount = calculateGst(afterDiscount, gstPercent);
  const shipInfo = location
    ? getShippingChargeForLocation(afterDiscount, deliveryMethod, freeAboveThreshold, location)
    : {
        fee: calculateDeliveryFee(afterDiscount, deliveryMethod, freeAboveThreshold),
        zoneId: null,
        zoneLabel: '',
        isLocationBased: false,
        isFree: false,
      };
  const deliveryFee = shipInfo.fee;
  const total = Math.round((afterDiscount + gstAmount + deliveryFee) * 100) / 100;
  return {
    subtotal,
    discount: couponResult.discount,
    gstAmount,
    deliveryFee,
    shippingZoneId: shipInfo.zoneId,
    shippingZoneLabel: shipInfo.zoneLabel,
    isLocationShipping: shipInfo.isLocationBased,
    total,
    couponValid: couponResult.valid,
    couponReason: couponResult.reason,
  };
}

function buildUpiQueryString(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  orderNumber: string;
  includeTr?: boolean;
  compactNote?: boolean;
}): string {
  const normalizedVpa = normalizeUpiId(params.upiId);
  const safeName = (params.merchantName || 'DEVITEX')
    .replace(/[^a-zA-Z0-9 .\-]/g, '')
    .trim()
    .slice(0, 50) || 'DEVITEX';
  const safeOrder = (params.orderNumber || 'ORDER').trim().replace(/[^a-zA-Z0-9\-]/g, '').slice(0, 30);
  const safeOrderAlnum = safeOrder.replace(/[^a-zA-Z0-9]/g, '');
  const safeAmount = Math.max(0, Number(params.amount) || 0);
  const parts: [string, string][] = [
    ['pa', normalizedVpa],
    ['pn', safeName],
  ];
  if (safeAmount > 0) {
    parts.push(['am', safeAmount.toFixed(2)]);
  }
  parts.push(['cu', 'INR']);
  if (params.includeTr !== false && safeOrder) {
    parts.push(['tr', safeOrder]);
  }
  const noteText = params.compactNote
    ? `Order${safeOrderAlnum || 'DEVITEX'}`.slice(0, 40)
    : `DEVITEX Order ${safeOrder}`.slice(0, 50);
  parts.push(['tn', noteText]);
  // Do NOT percent-encode '@' inside `pa` since some older GPay/PhonePe scanners prefer literal '@'.
  return parts
    .map(([k, v]) => (k === 'pa' ? `${k}=${encodeURIComponent(v).replace(/%40/gi, '@')}` : `${k}=${encodeURIComponent(v)}`))
    .join('&');
}

export interface UpiQrValidation {
  valid: boolean;
  normalizedUpi: string;
  exactAmount: string;
  amountValue: number;
  reason: string;
}

export function getUpiQrValidation(upiId: string | undefined, amount: number): UpiQrValidation {
  const normalizedUpi = normalizeUpiId(upiId);
  const numericAmount = Number(amount);
  const safeAmount = Number.isFinite(numericAmount) ? Math.max(0, numericAmount) : 0;
  const exactAmount = safeAmount.toFixed(2);
  if (!isValidUpiId(normalizedUpi)) {
    return {
      valid: false,
      normalizedUpi,
      exactAmount,
      amountValue: safeAmount,
      reason: `UPI ID "${normalizedUpi}" is missing a valid @bank handle (e.g. @sib).`,
    };
  }
  if (safeAmount <= 0) {
    return {
      valid: false,
      normalizedUpi,
      exactAmount,
      amountValue: safeAmount,
      reason: 'Order amount must be greater than ₹0 to generate a payment QR code.',
    };
  }
  return {
    valid: true,
    normalizedUpi,
    exactAmount,
    amountValue: safeAmount,
    reason: '',
  };
}

export function buildUpiUri(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  orderNumber: string;
}): string {
  return `upi://pay?${buildUpiQueryString({ ...params, includeTr: true })}`;
}

/**
 * Generates an NPCI-compatible UPI QR URI omitting unregistered `tr=` references
 * and using a compact alphanumeric `tn=` so GPay, PhonePe, Paytm, and BHIM scanners
 * immediately display the pre-filled amount on scan.
 */
export function buildUpiQrUri(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  orderNumber: string;
}): string {
  return `upi://pay?${buildUpiQueryString({ ...params, includeTr: false, compactNote: true })}`;
}

export function buildUpiAppLinks(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  orderNumber: string;
}): {
  universal: string;
  gpay: string;
  gpayAndroid: string;
  phonepe: string;
  phonepeAndroid: string;
  paytm: string;
  paytmAndroid: string;
} {
  const qs = buildUpiQueryString({ ...params, includeTr: false, compactNote: true });
  const universal = `upi://pay?${qs}`;
  return {
    universal,
    gpay: `tez://upi/pay?${qs}`,
    gpayAndroid: `intent://pay?${qs}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
    phonepe: `phonepe://pay?${qs}`,
    phonepeAndroid: `intent://pay?${qs}#Intent;scheme=upi;package=com.phonepe.app;end`,
    paytm: `paytmmp://pay?${qs}`,
    paytmAndroid: `intent://pay?${qs}#Intent;scheme=upi;package=net.one97.paytm;end`,
  };
}

export interface PincodeCheckResult {
  valid: boolean;
  serviceable: boolean;
  zoneId?: ShippingZoneId;
  zone: string;
  shippingFee?: number;
  state: string;
  district: string;
  city: string;
  minDays: number;
  maxDays: number;
  etaLabel: string;
  expectedDateRange: string;
  codAvailable: boolean;
  expressAvailable: boolean;
  verifiedLive: boolean;
  message: string;
}

function addBusinessDays(base: Date, daysToAdd: number): Date {
  const d = new Date(base.getTime());
  let added = 0;
  while (added < daysToAdd) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) {
      added += 1;
    }
  }
  return d;
}

function formatExpectedDateRange(minDays: number, maxDays: number, baseDate: Date = new Date()): string {
  const start = addBusinessDays(baseDate, minDays);
  const end = addBusinessDays(baseDate, maxDays);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return minDays === maxDays ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
}

// Known Puducherry / Karaikal pincode blocks that fall inside 605/609 ranges
function isPuducherryPincode(pin: string): boolean {
  const num = Number(pin);
  return (
    (num >= 605001 && num <= 605014) ||
    (num >= 605101 && num <= 605111) ||
    (num >= 605501 && num <= 605502) ||
    (num >= 609601 && num <= 609609)
  );
}

export function calculateTamilNaduDeliveryDays(
  pin: string,
  districtHint?: string,
  baseDate?: Date
): {
  zoneId: ShippingZoneId;
  minDays: number;
  maxDays: number;
  zone: string;
  etaLabel: string;
  expectedDateRange: string;
} {
  const prefix3 = Number(pin.slice(0, 3));
  const distLower = (districtHint || '').toLowerCase();

  let zoneId: ShippingZoneId = 'centralNorthTn';
  let minDays = 3;
  let maxDays = 4;
  let zone = 'Central & North Tamil Nadu';

  const hasValidPin = pin.length === 6 && Number(pin.slice(0, 3)) >= 600 && Number(pin.slice(0, 3)) <= 643;
  if (hasValidPin) {
    if (prefix3 === 626) {
      zoneId = 'virudhunagarLocal';
      minDays = 1;
      maxDays = 2;
      zone = 'Virudhunagar Local Hub';
    } else if ([623, 625, 627, 628, 629, 630].includes(prefix3)) {
      zoneId = 'southTn';
      minDays = 2;
      maxDays = 3;
      zone = 'South Tamil Nadu';
    } else if ([635, 636, 637, 638, 639, 641, 642, 643].includes(prefix3)) {
      zoneId = 'westTn';
      minDays = 3;
      maxDays = 4;
      zone = 'West Tamil Nadu';
    } else {
      zoneId = 'centralNorthTn';
      minDays = 4;
      maxDays = 5;
      zone = 'Central & North Tamil Nadu';
    }
  } else if (/virudhunagar|\bvnr\b|sivakasi|rajapalayam|sattur|aruppukottai|srivilliputhur/.test(distLower)) {
    zoneId = 'virudhunagarLocal';
    minDays = 1;
    maxDays = 2;
    zone = 'Virudhunagar Local Hub';
  } else if (
    /madurai|theni|sivagangai|ramanathapuram|tirunelveli|tenkasi|thoothukudi|tuticorin|kanniyakumari|kanyakumari/.test(distLower)
  ) {
    zoneId = 'southTn';
    minDays = 2;
    maxDays = 3;
    zone = 'South Tamil Nadu';
  } else if (
    /erode|coimbatore|tiruppur|tirupur|salem|namakkal|karur|nilgiris|dharmapuri|krishnagiri/.test(distLower)
  ) {
    zoneId = 'westTn';
    minDays = 3;
    maxDays = 4;
    zone = 'West Tamil Nadu';
  } else {
    zoneId = 'centralNorthTn';
    minDays = 4;
    maxDays = 5;
    zone = 'Central & North Tamil Nadu';
  }

  return {
    zoneId,
    minDays,
    maxDays,
    zone,
    etaLabel: `${minDays}–${maxDays} business days`,
    expectedDateRange: formatExpectedDateRange(minDays, maxDays, baseDate),
  };
}

export function checkPincodeDelivery(
  rawPincode: string,
  baseDate?: Date,
  shippingRates?: ShippingZoneRates
): PincodeCheckResult {
  const pin = rawPincode.replace(/\D/g, '');
  if (pin.length !== 6 || pin.startsWith('0')) {
    return {
      valid: false,
      serviceable: false,
      zone: '',
      state: '',
      district: '',
      city: '',
      minDays: 0,
      maxDays: 0,
      etaLabel: '',
      expectedDateRange: '',
      codAvailable: false,
      expressAvailable: false,
      verifiedLive: false,
      message: 'Enter a valid 6-digit Tamil Nadu pincode (e.g. 626001, 600001).',
    };
  }

  const prefix3 = Number(pin.slice(0, 3));
  const isTnPrefix = prefix3 >= 600 && prefix3 <= 643 && !isPuducherryPincode(pin);
  if (!isTnPrefix) {
    return {
      valid: true,
      serviceable: false,
      zone: 'Outside Tamil Nadu',
      state: isPuducherryPincode(pin) ? 'Puducherry' : 'Outside Tamil Nadu',
      district: '',
      city: '',
      minDays: 0,
      maxDays: 0,
      etaLabel: '',
      expectedDateRange: '',
      codAvailable: false,
      expressAvailable: false,
      verifiedLive: false,
      message: `Sorry, delivery is currently available only within Tamil Nadu (${pin} is outside Tamil Nadu).`,
    };
  }

  const rates = normalizeShippingRates(shippingRates);
  const est = calculateTamilNaduDeliveryDays(pin, '', baseDate);
  const fee = rates[est.zoneId];
  return {
    valid: true,
    serviceable: true,
    zoneId: est.zoneId,
    zone: est.zone,
    shippingFee: fee,
    state: 'Tamil Nadu',
    district: '',
    city: '',
    minDays: est.minDays,
    maxDays: est.maxDays,
    etaLabel: est.etaLabel,
    expectedDateRange: est.expectedDateRange,
    codAvailable: false,
    expressAvailable: false,
    verifiedLive: false,
    message: `Delivery available to ${pin} (${est.zone}) · Shipping ${formatINR(fee)} · ${est.etaLabel} (Est. ${est.expectedDateRange}).`,
  };
}

export async function verifyPincodeRealTime(
  rawPincode: string,
  shippingRates?: ShippingZoneRates
): Promise<PincodeCheckResult> {
  const pin = rawPincode.replace(/\D/g, '');
  const localFallback = checkPincodeDelivery(pin, undefined, shippingRates);
  if (!localFallback.valid) return localFallback;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    });
    if (!res.ok) return localFallback;
    const data = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{
        Name?: string;
        District?: string;
        Block?: string;
        State?: string;
      }> | null;
    }>;
    const entry = Array.isArray(data) ? data[0] : undefined;
    if (!entry || entry.Status !== 'Success' || !entry.PostOffice || entry.PostOffice.length === 0) {
      return {
        ...localFallback,
        valid: false,
        serviceable: false,
        verifiedLive: true,
        message: `Pincode ${pin} was not found in India Post records. Please check and try again.`,
      };
    }

    const po = entry.PostOffice[0];
    const state = (po.State || '').trim();
    const district = (po.District || '').trim();
    const city = (po.Block && po.Block !== 'NA' ? po.Block : po.Name || district).trim();

    if (state.toLowerCase() !== 'tamil nadu') {
      return {
        valid: true,
        serviceable: false,
        zone: 'Outside Tamil Nadu',
        state: state || 'Outside Tamil Nadu',
        district,
        city,
        minDays: 0,
        maxDays: 0,
        etaLabel: '',
        expectedDateRange: '',
        codAvailable: false,
        expressAvailable: false,
        verifiedLive: true,
        message: `Sorry, delivery is currently available only within Tamil Nadu. (${pin} is in ${district ? `${district}, ` : ''}${state}).`,
      };
    }

    const rates = normalizeShippingRates(shippingRates);
    const est = calculateTamilNaduDeliveryDays(pin, district);
    const fee = rates[est.zoneId];
    return {
      valid: true,
      serviceable: true,
      zoneId: est.zoneId,
      zone: est.zone,
      shippingFee: fee,
      state: 'Tamil Nadu',
      district,
      city,
      minDays: est.minDays,
      maxDays: est.maxDays,
      etaLabel: est.etaLabel,
      expectedDateRange: est.expectedDateRange,
      codAvailable: false,
      expressAvailable: false,
      verifiedLive: true,
      message: `Delivery available to ${district || city}, Tamil Nadu (${pin}) · Shipping ${formatINR(fee)} · ${est.etaLabel} (Est. ${est.expectedDateRange}).`,
    };
  } catch {
    return localFallback;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export interface CsvImportRow {
  rowNum: number;
  barcode: string;
  name: string;
  stockQty: number | null;
  price: number | null;
  category: CategoryId;
  isDuplicate: boolean;
  issues: string[];
  canImport: boolean;
}

const VALID_CATEGORIES = new Set<CategoryId>([
  'silk-pattu',
  'cotton-poonam',
  'designer-sarees',
  'blouses-linings',
  'western-wear',
  'lehengas-ethnic',
  'nightwear-lounge',
  'bottoms-dupattas',
  'essentials',
]);

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === '\t') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function inferImportCategory(name: string, explicitCat?: string): CategoryId {
  const cleanExplicit = (explicitCat || '').trim().toLowerCase() as CategoryId;
  if (VALID_CATEGORIES.has(cleanExplicit)) return cleanExplicit;
  const u = name.toUpperCase();
  if (u.includes('PATTU') || u.includes('SILK') || u.includes('KANJI') || u.includes('KANCHI')) return 'silk-pattu';
  if (u.includes('LEHG') || u.includes('LEHANG')) return 'lehengas-ethnic';
  if (u.includes('WESTERN') || u.includes('FROCK') || u.includes('KURT')) return 'western-wear';
  if (u.includes('NIGHT')) return 'nightwear-lounge';
  if (u.includes('POONAM') || u.includes('GRAPE') || u.includes('COTTON')) return 'cotton-poonam';
  if (u.includes('BLOUSE') || u.includes('LINING') || u.includes('KALAMKARI')) return 'blouses-linings';
  if (u.includes('LEGGIN') || u.includes('PALAZ') || u.includes('INSKIRT') || u.includes('DUPATTA')) return 'bottoms-dupattas';
  if (u.includes('BRA') || u.includes('SLIP') || u.includes('PANT') || u.includes('HANDKER')) return 'essentials';
  return 'designer-sarees';
}

export function parseCsvProductImport(
  csvText: string,
  existingBarcodes: Set<string>
): {
  rows: CsvImportRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { rows: [], validCount: 0, duplicateCount: 0, errorCount: 0 };
  }

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const looksLikeHeader =
    firstCols.some((c) => c.includes('barcode') || c.includes('product') || c.includes('rate') || c.includes('qty'));
  const startIdx = looksLikeHeader ? 1 : 0;

  const seenInCsv = new Set<string>();
  const rows: CsvImportRow[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    // Supports: barcode,name,qty,price,category OR s.no,barcode,name,qty,price
    const hasSerialCol = cols.length >= 5 && /^\d+$/.test(cols[0]) && /^\d{3,}$/.test(cols[1]);
    const barcode = (hasSerialCol ? cols[1] : cols[0] || '').replace(/[^a-zA-Z0-9_\-]/g, '');
    const name = (hasSerialCol ? cols[2] : cols[1] || '').trim();
    const rawQty = (hasSerialCol ? cols[3] : cols[2] || '').trim();
    const rawPrice = (hasSerialCol ? cols[4] : cols[3] || '').trim();
    const rawCat = (hasSerialCol ? cols[5] : cols[4] || '').trim();

    const issues: string[] = [];
    if (!barcode) issues.push('Missing barcode');
    if (!name) issues.push('Missing name');

    // Per PDF §20: NEVER guess missing price or qty
    let stockQty: number | null = null;
    if (!rawQty) {
      issues.push('Missing qty');
    } else {
      const parsedQty = Number(rawQty);
      if (!Number.isFinite(parsedQty) || parsedQty < 0) {
        issues.push('Invalid qty');
      } else {
        stockQty = Math.floor(parsedQty);
      }
    }

    let price: number | null = null;
    if (!rawPrice) {
      issues.push('Missing price');
    } else {
      const parsedPrice = Number(rawPrice.replace(/[₹,\s]/g, ''));
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        issues.push('Invalid price');
      } else {
        price = Math.round(parsedPrice * 100) / 100;
      }
    }

    const isDupExisting = Boolean(barcode && existingBarcodes.has(barcode));
    const isDupFile = Boolean(barcode && seenInCsv.has(barcode));
    const isDuplicate = isDupExisting || isDupFile;
    if (isDupFile) issues.push('Duplicate in file');
    else if (isDupExisting) issues.push('Barcode already exists');
    if (barcode) seenInCsv.add(barcode);

    const canImport = Boolean(barcode && name && stockQty !== null && price !== null && !isDupFile);

    rows.push({
      rowNum: i + 1,
      barcode,
      name,
      stockQty,
      price,
      category: inferImportCategory(name, rawCat),
      isDuplicate,
      issues,
      canImport,
    });
  }

  return {
    rows,
    validCount: rows.filter((r) => r.canImport).length,
    duplicateCount: rows.filter((r) => r.isDuplicate).length,
    errorCount: rows.filter((r) => !r.canImport).length,
  };
}

export function mergeCatalogWithOverrides(
  baseCatalog: Product[],
  overrides: Product[],
  hiddenBarcodes: string[] = []
): Product[] {
  const hiddenSet = new Set(hiddenBarcodes.map((b) => String(b).trim()));
  const map = new Map<string, Product>();
  for (const item of baseCatalog) {
    map.set(item.barcode, item);
  }
  for (const ov of overrides) {
    map.set(ov.barcode, { ...map.get(ov.barcode), ...ov, isOverride: true });
  }
  return Array.from(map.values()).filter(
    (p) => p.active !== false && !hiddenSet.has(p.barcode)
  );
}

export function computeInventoryStats(products: Product[]): {
  totalSkus: number;
  totalUnits: number;
  inventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
} {
  let totalUnits = 0;
  let inventoryValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const p of products) {
    const qty = Math.max(0, p.stockQty || 0);
    totalUnits += qty;
    inventoryValue += qty * Math.max(0, p.price || 0);
    if (qty === 0) outOfStockCount += 1;
    else if (qty <= 5) lowStockCount += 1;
  }
  return {
    totalSkus: products.length,
    totalUnits,
    inventoryValue: Math.round(inventoryValue),
    lowStockCount,
    outOfStockCount,
  };
}

export function computeSalesAnalytics(orders: OrderRecord[]): {
  totalRevenue: number;
  orderCount: number;
  avgOrderValue: number;
  categoryBreakdown: { category: string; revenue: number; units: number }[];
  paymentBreakdown: { method: string; count: number; revenue: number }[];
} {
  const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
  const totalRevenue = Math.round(validOrders.reduce((s, o) => s + o.total, 0));
  const orderCount = validOrders.length;
  const avgOrderValue = orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0;

  const catMap = new Map<string, { revenue: number; units: number }>();
  const payMap = new Map<string, { count: number; revenue: number }>();

  for (const order of validOrders) {
    const payEntry = payMap.get(order.paymentMethod) || { count: 0, revenue: 0 };
    payEntry.count += 1;
    payEntry.revenue += order.total;
    payMap.set(order.paymentMethod, payEntry);

    for (const item of order.items) {
      const catEntry = catMap.get(item.category) || { revenue: 0, units: 0 };
      catEntry.revenue += item.price * item.qty;
      catEntry.units += item.qty;
      catMap.set(item.category, catEntry);
    }
  }

  return {
    totalRevenue,
    orderCount,
    avgOrderValue,
    categoryBreakdown: Array.from(catMap.entries())
      .map(([category, vals]) => ({ category, ...vals }))
      .sort((a, b) => b.revenue - a.revenue),
    paymentBreakdown: Array.from(payMap.entries()).map(([method, vals]) => ({ method, ...vals })),
  };
}

export function computeProfitSummary(
  orders: OrderRecord[],
  posBills: PosBillRecord[],
  adminCosts: Record<string, AdminCostRecord>,
  expenses: ExpenseRecord[]
): {
  onlineRevenue: number;
  posRevenue: number;
  totalRevenue: number;
  gstCollected: number;
  estimatedCogs: number;
  totalExpenses: number;
  netProfit: number;
  missingCostSkus: number;
} {
  const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
  const onlineRevenue = Math.round(validOrders.reduce((s, o) => s + o.total, 0));
  const posRevenue = Math.round(posBills.reduce((s, b) => s + b.total, 0));
  const totalRevenue = onlineRevenue + posRevenue;
  const gstCollected = Math.round(
    validOrders.reduce((s, o) => s + (o.gstAmount || 0), 0) +
      posBills.reduce((s, b) => s + (b.gstAmount || 0), 0)
  );

  let estimatedCogs = 0;
  const missingSet = new Set<string>();

  for (const o of validOrders) {
    for (const it of o.items) {
      const cost = adminCosts[it.barcode];
      if (cost) estimatedCogs += cost.purchasePrice * it.qty;
      else missingSet.add(it.barcode);
    }
  }
  for (const b of posBills) {
    for (const it of b.items) {
      const cost = adminCosts[it.barcode];
      if (cost) estimatedCogs += cost.purchasePrice * it.qty;
      else missingSet.add(it.barcode);
    }
  }

  const totalExpenses = Math.round(expenses.reduce((s, e) => s + (e.amount || 0), 0));
  const netProfit = Math.round(totalRevenue - gstCollected - estimatedCogs - totalExpenses);

  return {
    onlineRevenue,
    posRevenue,
    totalRevenue,
    gstCollected,
    estimatedCogs: Math.round(estimatedCogs),
    totalExpenses,
    netProfit,
    missingCostSkus: missingSet.size,
  };
}

export const RETURN_STATUSES: OrderStatus[] = [
  'return_requested',
  'return_approved',
  'refund_initiated',
  'refunded',
];

export function isReturnOrder(order: OrderRecord): boolean {
  return RETURN_STATUSES.includes(order.status) || Boolean(order.returnReason);
}

export function formatPaymentMethodLabel(method: OrderRecord['paymentMethod']): string {
  switch (method) {
    case 'gpay_upi':
      return 'GPay / UPI';
    case 'stripe_card':
      return 'Online / Card';
    case 'cod':
      return 'Online Payment';
    default:
      return String(method).replace('_', ' ');
  }
}

export function formatPaymentStatusLabel(status: OrderRecord['paymentStatus']): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'cod_due':
      return 'Payment Pending';
    case 'pending':
      return 'Pending';
    case 'failed':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return String(status);
  }
}

export const PAYMENT_VERIFICATION_NOTES: Record<'paid' | 'pending' | 'failed' | 'refunded', string> = {
  paid: 'Payment received and verified (Completed).',
  pending: 'Payment verification in progress (Processing).',
  failed: 'Payment not received yet. Please verify UPI transfer or contact support.',
  refunded: 'Payment refunded to original payment mode.',
};

export function formatPaymentVerificationLabel(status: OrderRecord['paymentStatus']): string {
  switch (status) {
    case 'paid':
      return 'Completed';
    case 'pending':
    case 'cod_due':
      return 'Processing';
    case 'failed':
      return 'Payment Not Received';
    case 'refunded':
      return 'Refunded';
    default:
      return String(status);
  }
}

export interface ItemPaymentRow {
  barcode: string;
  name: string;
  selectedColor?: string;
  selectedColorHex?: string;
  selectedSize?: string;
  qty: number;
  unitPrice: number;
  grossAmount: number;
  discountShare: number;
  gstShare: number;
  payableAmount: number;
  paymentMethodLabel: string;
  paymentStatusLabel: string;
}

export function computeItemPaymentBreakdown(order: OrderRecord): ItemPaymentRow[] {
  const grossTotal = order.items.reduce((s, it) => s + Math.max(0, it.price) * Math.max(0, it.qty), 0);
  const totalDiscount = Math.max(0, order.discount || 0);
  const totalGst = Math.max(0, order.gstAmount || 0);
  const methodLabel = formatPaymentMethodLabel(order.paymentMethod);
  const statusLabel = formatPaymentStatusLabel(order.paymentStatus);

  let usedDiscount = 0;
  let usedGst = 0;

  return order.items.map((it, idx) => {
    const grossAmount = Math.round(Math.max(0, it.price) * Math.max(0, it.qty) * 100) / 100;
    const isLast = idx === order.items.length - 1;
    const weight = grossTotal > 0 ? grossAmount / grossTotal : 0;

    const discountShare = isLast
      ? Math.round((totalDiscount - usedDiscount) * 100) / 100
      : Math.round(totalDiscount * weight * 100) / 100;
    const gstShare = isLast
      ? Math.round((totalGst - usedGst) * 100) / 100
      : Math.round(totalGst * weight * 100) / 100;

    usedDiscount = Math.round((usedDiscount + discountShare) * 100) / 100;
    usedGst = Math.round((usedGst + gstShare) * 100) / 100;

    const payableAmount = Math.round(Math.max(0, grossAmount - discountShare + gstShare) * 100) / 100;

    return {
      barcode: it.barcode,
      name: it.name,
      selectedColor: it.selectedColor,
      selectedColorHex: it.selectedColorHex,
      selectedSize: it.selectedSize,
      qty: it.qty,
      unitPrice: it.price,
      grossAmount,
      discountShare,
      gstShare,
      payableAmount,
      paymentMethodLabel: methodLabel,
      paymentStatusLabel: statusLabel,
    };
  });
}

export function toLocalDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function filterOrdersByDateRange(
  orders: OrderRecord[],
  fromDate: string,
  toDate: string
): OrderRecord[] {
  const from = fromDate.trim();
  const to = toDate.trim();
  if (!from && !to) return orders;

  return orders.filter((o) => {
    const key = toLocalDateKey(o.createdAt);
    if (!key) return false;
    if (from && key < from) return false;
    if (to && key > to) return false;
    return true;
  });
}

function escapeCsvValue(value: unknown): string {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateInvoicesCsv(orders: OrderRecord[], settings: StoreSettings): string {
  const header = [
    'Invoice / Order No',
    'Order Date',
    'Customer Name',
    'Phone',
    'City',
    'Pincode',
    'Order Status',
    'Barcode',
    'Product Name',
    'Qty',
    'Unit Price (INR)',
    'Gross Amount (INR)',
    'Discount Share (INR)',
    `GST ${settings.gstPercent}% Share (INR)`,
    'Item Payable (INR)',
    'Delivery Fee (Order INR)',
    'Order Grand Total (INR)',
    'Payment Method',
    'Payment Status',
    'Transaction / Ref ID',
    'Return Type',
    'Return Reason',
  ].join(',');

  const lines: string[] = [header];

  for (const order of orders) {
    const rows = computeItemPaymentBreakdown(order);
    const dateKey = toLocalDateKey(order.createdAt) || order.createdAt.slice(0, 10);
    rows.forEach((row, idx) => {
      lines.push(
        [
          order.orderNumber,
          dateKey,
          order.customerName,
          order.customerPhone,
          order.city,
          order.pincode,
          ORDER_STATUS_LABELS[order.status] || order.status,
          row.barcode,
          [
            row.name,
            row.selectedColor ? `Color: ${row.selectedColor}` : '',
            row.selectedSize ? `Size: ${row.selectedSize}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
          row.qty,
          row.unitPrice.toFixed(2),
          row.grossAmount.toFixed(2),
          row.discountShare.toFixed(2),
          row.gstShare.toFixed(2),
          row.payableAmount.toFixed(2),
          idx === 0 ? order.deliveryFee.toFixed(2) : '',
          idx === 0 ? order.total.toFixed(2) : '',
          row.paymentMethodLabel,
          row.paymentStatusLabel,
          order.paymentRef || '',
          order.returnType || '',
          order.returnReason || '',
        ]
          .map(escapeCsvValue)
          .join(',')
      );
    });
  }

  return lines.join('\n');
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildSingleInvoiceHtmlBody(order: OrderRecord, settings: StoreSettings): string {
  const rows = computeItemPaymentBreakdown(order);
  const dateLabel = new Date(order.createdAt).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const returnBlock = isReturnOrder(order)
    ? `<div style="margin-top:12px;padding:10px 12px;border:1px solid #f59e0b;background:#fffbeb;border-radius:6px;font-size:12px;">
        <strong>${escapeHtml((order.returnType || 'return').toUpperCase())} / REFUND DETAILS:</strong>
        Status: ${escapeHtml(ORDER_STATUS_LABELS[order.status] || order.status)}
        ${order.returnReason ? ` · Reason: ${escapeHtml(order.returnReason)}` : ''}
        ${order.trackingNote ? ` · Note: ${escapeHtml(order.trackingNote)}` : ''}
      </div>`
    : '';

  const itemRows = rows
    .map(
      (r) => `<tr>
        <td>${escapeHtml(r.barcode)}</td>
        <td><strong>${escapeHtml(r.name)}</strong>${
          r.selectedColor || r.selectedSize
            ? ` <span style="color:#475569;font-size:11px;">(${escapeHtml(
                [r.selectedColor, r.selectedSize ? `Size ${r.selectedSize}` : ''].filter(Boolean).join(' · ')
              )})</span>`
            : ''
        }</td>
        <td class="r">${r.qty}</td>
        <td class="r">${escapeHtml(formatINR(r.unitPrice))}</td>
        <td class="r">${r.discountShare > 0 ? `-${escapeHtml(formatINR(r.discountShare))}` : '—'}</td>
        <td class="r">${r.gstShare > 0 ? escapeHtml(formatINR(r.gstShare)) : '—'}</td>
        <td class="r"><strong>${escapeHtml(formatINR(r.payableAmount))}</strong></td>
        <td>${escapeHtml(r.paymentMethodLabel)} · ${escapeHtml(r.paymentStatusLabel)}</td>
      </tr>`
    )
    .join('');

  return `<section class="invoice">
    <div class="head">
      <div>
        <h2>${escapeHtml(settings.storeName)}</h2>
        <p>${escapeHtml(settings.address || '')}</p>
        ${settings.gstin ? `<p>GSTIN: ${escapeHtml(settings.gstin)}</p>` : ''}
      </div>
      <div class="r">
        <div class="tag">TAX INVOICE</div>
        <div><strong>${escapeHtml(order.orderNumber)}</strong></div>
        <div>${escapeHtml(dateLabel)}</div>
        <div>Status: ${escapeHtml(ORDER_STATUS_LABELS[order.status] || order.status)}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="lbl">Customer Profile &amp; Delivery (${escapeHtml(order.userId && !order.userId.startsWith('guest') ? 'Registered Member' : 'Guest Order')})</div>
        <div><strong>${escapeHtml(order.customerName || 'Guest Customer')}</strong></div>
        ${order.customerEmail ? `<div>Email: ${escapeHtml(order.customerEmail)}</div>` : ''}
        <div>Ph: ${escapeHtml(order.customerPhone)}</div>
        <div>${escapeHtml(order.shippingAddress)}</div>
        <div>${escapeHtml(order.city)}${order.district && order.district !== order.city ? `, ${escapeHtml(order.district)}` : ''}, ${escapeHtml(order.state)} - ${escapeHtml(order.pincode)}</div>
      </div>
      <div class="r">
        <div class="lbl">Payment Details</div>
        <div>Method: <strong>${escapeHtml(formatPaymentMethodLabel(order.paymentMethod))}</strong></div>
        <div>Status: <strong>${escapeHtml(formatPaymentStatusLabel(order.paymentStatus))}</strong></div>
        ${order.paymentRef ? `<div>Transaction Ref: ${escapeHtml(order.paymentRef)}</div>` : ''}
        ${order.courierPartner ? `<div>Courier: ${escapeHtml(order.courierPartner)} ${escapeHtml(order.trackingNumber || '')}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Barcode</th>
          <th>Product</th>
          <th class="r">Qty</th>
          <th class="r">Rate</th>
          <th class="r">Discount</th>
          <th class="r">GST</th>
          <th class="r">Payable</th>
          <th>Payment</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div class="totals">
      <div><span>Subtotal</span><span>${escapeHtml(formatINR(order.subtotal))}</span></div>
      ${order.discount > 0 ? `<div><span>Discount ${order.couponCode ? `(${escapeHtml(order.couponCode)})` : ''}</span><span>-${escapeHtml(formatINR(order.discount))}</span></div>` : ''}
      ${(order.gstAmount || 0) > 0 ? `<div><span>GST (${settings.gstPercent}%)</span><span>${escapeHtml(formatINR(order.gstAmount || 0))}</span></div>` : ''}
      <div><span>Delivery</span><span>${order.deliveryFee === 0 ? 'FREE' : escapeHtml(formatINR(order.deliveryFee))}</span></div>
      <div class="grand"><span>Grand Total (INR)</span><span>${escapeHtml(formatINR(order.total))}</span></div>
    </div>
    ${returnBlock}
    <p class="foot">Thank you for shopping at ${escapeHtml(settings.storeName)}. Computer-generated tax invoice in Indian Rupees (INR).</p>
  </section>`;
}

export function buildBulkInvoicesHtml(
  orders: OrderRecord[],
  settings: StoreSettings,
  dateRangeLabel: string
): string {
  const paidTotal = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.total, 0);
  const dueTotal = orders
    .filter((o) => o.paymentStatus === 'cod_due' || o.paymentStatus === 'pending')
    .reduce((s, o) => s + o.total, 0);
  const refundedTotal = orders
    .filter((o) => o.paymentStatus === 'refunded' || o.status === 'refunded')
    .reduce((s, o) => s + o.total, 0);
  const grandTotal = orders.reduce((s, o) => s + o.total, 0);

  const summaryRows = orders
    .map(
      (o) => `<tr>
        <td>${escapeHtml(o.orderNumber)}</td>
        <td>${escapeHtml(toLocalDateKey(o.createdAt))}</td>
        <td>${escapeHtml(o.customerName)}</td>
        <td>${escapeHtml(formatPaymentMethodLabel(o.paymentMethod))}</td>
        <td>${escapeHtml(formatPaymentStatusLabel(o.paymentStatus))}</td>
        <td>${escapeHtml(ORDER_STATUS_LABELS[o.status] || o.status)}</td>
        <td class="r"><strong>${escapeHtml(formatINR(o.total))}</strong></td>
      </tr>`
    )
    .join('');

  const invoiceSections = orders
    .map((o) => buildSingleInvoiceHtmlBody(o, settings))
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(settings.storeName)} Invoices - ${escapeHtml(dateRangeLabel)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; background: #fff; }
  .summary { border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; margin-bottom: 24px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0; }
  .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; font-size: 12px; }
  .kpi strong { display: block; font-size: 16px; margin-top: 4px; }
  .invoice { border: 1px solid #cbd5e1; border-radius: 10px; padding: 22px; margin-bottom: 24px; page-break-before: always; break-before: page; }
  .head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; font-size: 12px; }
  .head h2 { margin: 0 0 4px; font-size: 20px; }
  .head p { margin: 2px 0; color: #475569; }
  .tag { font-weight: 700; color: #1d4ed8; font-size: 14px; letter-spacing: 0.04em; }
  .grid { display: flex; justify-content: space-between; gap: 16px; margin: 14px 0; font-size: 12px; }
  .lbl { text-transform: uppercase; font-size: 10px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
  th, td { border: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; }
  th { background: #f8fafc; color: #475569; font-weight: 600; }
  .r { text-align: right; }
  .totals { width: 260px; margin: 14px 0 0 auto; font-size: 12px; }
  .totals > div { display: flex; justify-content: space-between; padding: 3px 0; }
  .totals .grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 6px; font-weight: 700; font-size: 14px; }
  .foot { text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; margin-top: 16px; padding-top: 10px; }
  .print-btn { padding: 8px 14px; background: #1d4ed8; color: #fff; border: 0; border-radius: 6px; font-size: 12px; cursor: pointer; }
  @media print { .no-print { display: none; } body { margin: 10px; } .invoice { border: 0; padding: 0; } }
</style>
</head>
<body>
  <div class="no-print" style="text-align:right;margin-bottom:12px;">
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="summary">
    <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(settings.storeName)} — Date-wise Invoice & Payment Report</h1>
    <p style="margin:0;font-size:12px;color:#475569;">Period: ${escapeHtml(dateRangeLabel)} · Generated: ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
    <div class="kpis">
      <div class="kpi">Total Invoices<strong>${orders.length}</strong></div>
      <div class="kpi">Paid Amount<strong>${escapeHtml(formatINR(paidTotal))}</strong></div>
      <div class="kpi">Pending Payment<strong>${escapeHtml(formatINR(dueTotal))}</strong></div>
      <div class="kpi">Refunded<strong>${escapeHtml(formatINR(refundedTotal))}</strong></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Order No</th><th>Date</th><th>Customer</th><th>Payment</th><th>Pay Status</th><th>Order Status</th><th class="r">Total (INR)</th>
        </tr>
      </thead>
      <tbody>${summaryRows}</tbody>
      <tfoot>
        <tr><th colspan="6" class="r">Period Gross Total</th><th class="r">${escapeHtml(formatINR(grandTotal))}</th></tr>
      </tfoot>
    </table>
  </div>
  ${invoiceSections}
</body>
</html>`;
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

