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
  StoreSettings,
} from '../types';

export const FREE_DELIVERY_THRESHOLD = 999;

export const SUPPORT_PHONE_RAW = '6382655865';
export const SUPPORT_PHONE_DISPLAY = '+91 6382655865';
export const SUPPORT_WHATSAPP_NUMBER = '916382655865';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'DEVITEX',
  whatsappNumber: SUPPORT_WHATSAPP_NUMBER,
  upiId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MERCHANT_UPI_ID) || 'msqr.deviempire.sib',
  gstPercent: 5,
  freeShippingThreshold: FREE_DELIVERY_THRESHOLD,
  gstin: '',
  address: 'DEVITEX Showroom, Main Textile Road, Erode, Tamil Nadu',
  hiddenBarcodes: [],
  heroHoverTitle: "DEVITEX Women's Style Corner",
  instagramId: 'devitex_',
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
    (address || DEFAULT_STORE_SETTINGS.address || 'DEVITEX Erode').trim()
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

export function calculateOrderTotals(
  items: CartItem[],
  deliveryMethod: DeliveryMethod,
  coupon?: Coupon | null,
  gstPercent: number = 0,
  freeAboveThreshold: number = FREE_DELIVERY_THRESHOLD
): {
  subtotal: number;
  discount: number;
  gstAmount: number;
  deliveryFee: number;
  total: number;
  couponValid: boolean;
  couponReason?: string;
} {
  const subtotal = calculateSubtotal(items);
  const couponResult = applyCouponDiscount(subtotal, coupon);
  const afterDiscount = Math.max(0, subtotal - couponResult.discount);
  const gstAmount = calculateGst(afterDiscount, gstPercent);
  const deliveryFee = calculateDeliveryFee(afterDiscount, deliveryMethod, freeAboveThreshold);
  const total = Math.round((afterDiscount + gstAmount + deliveryFee) * 100) / 100;
  return {
    subtotal,
    discount: couponResult.discount,
    gstAmount,
    deliveryFee,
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
}): string {
  const safeName = (params.merchantName || 'DEVITEX').trim().slice(0, 60);
  const safeOrder = (params.orderNumber || 'ORDER').trim().replace(/[^a-zA-Z0-9\-]/g, '');
  const parts: [string, string][] = [
    ['pa', params.upiId.trim()],
    ['pn', safeName],
    ['am', Math.max(0, params.amount).toFixed(2)],
    ['cu', 'INR'],
    ['tr', safeOrder],
    ['tn', `DEVITEX Order ${safeOrder}`],
  ];
  // Use encodeURIComponent (%20) instead of URLSearchParams (+) so GPay/PhonePe/Paytm parse cleanly.
  return parts.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

export function buildUpiUri(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  orderNumber: string;
}): string {
  return `upi://pay?${buildUpiQueryString(params)}`;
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
  const qs = buildUpiQueryString(params);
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
  zone: string;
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
): { minDays: number; maxDays: number; zone: string; etaLabel: string; expectedDateRange: string } {
  const prefix3 = Number(pin.slice(0, 3));
  const distLower = (districtHint || '').toLowerCase();

  let minDays = 3;
  let maxDays = 4;
  let zone = 'Tamil Nadu';

  if (prefix3 === 638 || distLower.includes('erode')) {
    minDays = 1;
    maxDays = 2;
    zone = 'Erode Local Hub';
  } else if (
    [635, 636, 637, 639, 641, 642, 643].includes(prefix3) ||
    /coimbatore|tiruppur|tirupur|salem|namakkal|karur|nilgiris|dharmapuri|krishnagiri/.test(distLower)
  ) {
    minDays = 2;
    maxDays = 3;
    zone = 'West Tamil Nadu';
  } else if (
    [623, 625, 626, 627, 628, 629, 630].includes(prefix3) ||
    /madurai|theni|virudhunagar|sivagangai|ramanathapuram|tirunelveli|tenkasi|thoothukudi|tuticorin|kanniyakumari|kanyakumari/.test(distLower)
  ) {
    minDays = 4;
    maxDays = 5;
    zone = 'South Tamil Nadu';
  } else {
    minDays = 3;
    maxDays = 4;
    zone = 'Central & North Tamil Nadu';
  }

  return {
    minDays,
    maxDays,
    zone,
    etaLabel: `${minDays}–${maxDays} business days`,
    expectedDateRange: formatExpectedDateRange(minDays, maxDays, baseDate),
  };
}

export function checkPincodeDelivery(rawPincode: string, baseDate?: Date): PincodeCheckResult {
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
      message: 'Enter a valid 6-digit Tamil Nadu pincode (e.g. 638001, 600001).',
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

  const est = calculateTamilNaduDeliveryDays(pin, '', baseDate);
  return {
    valid: true,
    serviceable: true,
    zone: est.zone,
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
    message: `Standard Delivery available to ${pin} (${est.zone}) in ${est.etaLabel} · Est. ${est.expectedDateRange}.`,
  };
}

export async function verifyPincodeRealTime(rawPincode: string): Promise<PincodeCheckResult> {
  const pin = rawPincode.replace(/\D/g, '');
  const localFallback = checkPincodeDelivery(pin);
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

    const est = calculateTamilNaduDeliveryDays(pin, district);
    return {
      valid: true,
      serviceable: true,
      zone: est.zone,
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
      message: `Delivery available to ${district || city}, Tamil Nadu (${pin}) in ${est.etaLabel} · Est. ${est.expectedDateRange}.`,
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
      return 'Stripe / Card';
    case 'cod':
      return 'Cash on Delivery';
    default:
      return String(method).replace('_', ' ');
  }
}

export function formatPaymentStatusLabel(status: OrderRecord['paymentStatus']): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'cod_due':
      return 'COD Due';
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

export interface ItemPaymentRow {
  barcode: string;
  name: string;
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
          row.name,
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
        <td><strong>${escapeHtml(r.name)}</strong></td>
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
        <div class="lbl">Billed / Shipped To</div>
        <div><strong>${escapeHtml(order.customerName)}</strong></div>
        <div>${escapeHtml(order.shippingAddress)}</div>
        <div>${escapeHtml(order.city)}, ${escapeHtml(order.state)} - ${escapeHtml(order.pincode)}</div>
        <div>Ph: ${escapeHtml(order.customerPhone)}</div>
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
      <div class="kpi">Pending / COD Due<strong>${escapeHtml(formatINR(dueTotal))}</strong></div>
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

