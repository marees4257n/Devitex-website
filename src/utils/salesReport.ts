import type {
  AdminCostRecord,
  CategoryId,
  ExpenseRecord,
  OrderRecord,
  PosBillRecord,
  Product,
  ShippingZoneId,
  StoreSettings,
} from '../types';
import {
  calculateTamilNaduDeliveryDays,
  SHIPPING_ZONE_META,
  toLocalDateKey,
} from './commerce';

export type SalesPeriodMode = 'daily' | 'monthly' | 'range' | 'all';
export type SalesSourceFilter = 'all' | 'online' | 'pos';

export interface SalesReportFilter {
  mode: SalesPeriodMode;
  date: string; // YYYY-MM-DD (used when mode === 'daily')
  month: string; // YYYY-MM (used when mode === 'monthly')
  fromDate: string; // YYYY-MM-DD (used when mode === 'range')
  toDate: string; // YYYY-MM-DD (used when mode === 'range')
  source: SalesSourceFilter;
}

export interface SalesReportLineEntry {
  id: string;
  source: 'online' | 'pos';
  refNumber: string;
  dateKey: string;
  createdAt: string;
  customerLabel: string;
  locationLabel: string;
  zoneId: ShippingZoneId | 'store_pickup' | null;
  units: number;
  grossProductSales: number;
  discount: number;
  netProductSales: number; // subtotal - discount (product price realized)
  costPrice: number; // our purchase price (COGS)
  shippingCharge: number;
  gstAmount: number;
  totalReceived: number; // netProductSales + gst + shipping
  productProfit: number; // netProductSales - costPrice
  missingCostCount: number;
  paymentStatusLabel: string;
}

export interface DailySalesBucket {
  dateKey: string;
  shortLabel: string;
  orderCount: number;
  units: number;
  netProductSales: number;
  costPrice: number;
  shippingCharge: number;
  gstAmount: number;
  expenses: number;
  totalReceived: number;
  profit: number; // netProductSales - costPrice - expenses
}

export interface LocationShippingBucket {
  zoneId: ShippingZoneId | 'store_pickup';
  zoneLabel: string;
  orderCount: number;
  productSales: number;
  shippingCharge: number;
  freeShippingOrders: number;
}

export interface SalesProfitReport {
  periodLabel: string;
  filter: SalesReportFilter;
  orderCount: number;
  onlineOrderCount: number;
  posBillCount: number;
  excludedCount: number; // cancelled / refunded online orders not counted in sales
  totalUnits: number;
  grossProductSales: number;
  totalDiscount: number;
  netProductSales: number; // product sales after discount
  totalCost: number; // our purchase price
  totalShipping: number; // courier/shipment charges collected
  totalGst: number;
  totalExpenses: number; // operating expenses in period
  totalReceived: number; // customer grand total collected
  grossProfit: number; // netProductSales - totalCost
  netProfit: number; // grossProfit - totalExpenses
  profitMarginPct: number;
  missingCostItemsCount: number;
  missingCostBarcodes: string[];
  entries: SalesReportLineEntry[];
  dailyBuckets: DailySalesBucket[];
  locationBuckets: LocationShippingBucket[];
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function matchesDateFilter(dateKey: string, filter: SalesReportFilter): boolean {
  if (!dateKey) return filter.mode === 'all';
  if (filter.mode === 'daily') {
    return Boolean(filter.date) && dateKey === filter.date;
  }
  if (filter.mode === 'monthly') {
    return Boolean(filter.month) && dateKey.startsWith(`${filter.month}-`);
  }
  if (filter.mode === 'range') {
    if (filter.fromDate && dateKey < filter.fromDate) return false;
    if (filter.toDate && dateKey > filter.toDate) return false;
    return true;
  }
  return true;
}

function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey || 'This Month';
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function formatDayShortLabel(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatPeriodDisplayLabel(filter: SalesReportFilter): string {
  if (filter.mode === 'daily') {
    return filter.date ? formatDayShortLabel(filter.date) : 'Today';
  }
  if (filter.mode === 'monthly') {
    return formatMonthLabel(filter.month);
  }
  if (filter.mode === 'range') {
    if (filter.fromDate && filter.toDate) {
      return `${formatDayShortLabel(filter.fromDate)} – ${formatDayShortLabel(filter.toDate)}`;
    }
    if (filter.fromDate) return `From ${formatDayShortLabel(filter.fromDate)}`;
    if (filter.toDate) return `Until ${formatDayShortLabel(filter.toDate)}`;
    return 'Custom Dates';
  }
  return 'All Time';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeSalesProfitReport(params: {
  orders: OrderRecord[];
  posBills: PosBillRecord[];
  adminCosts: Record<string, AdminCostRecord>;
  expenses: ExpenseRecord[];
  filter: SalesReportFilter;
}): SalesProfitReport {
  const { orders, posBills, adminCosts, expenses, filter } = params;

  const entries: SalesReportLineEntry[] = [];
  const missingBarcodes = new Set<string>();
  let excludedCount = 0;
  let missingCostItemsCount = 0;
  let onlineOrderCount = 0;
  let posBillCount = 0;

  if (filter.source === 'all' || filter.source === 'online') {
    for (const o of orders) {
      const dateKey = toLocalDateKey(o.createdAt);
      if (!matchesDateFilter(dateKey, filter)) continue;

      if (o.status === 'cancelled' || o.status === 'refunded' || o.paymentStatus === 'refunded') {
        excludedCount += 1;
        continue;
      }

      onlineOrderCount += 1;
      const units = o.items.reduce((s, it) => s + Math.max(0, Number(it.qty) || 0), 0);
      const grossProductSales = Math.max(0, Number(o.subtotal) || 0);
      const discount = Math.max(0, Number(o.discount) || 0);
      const netProductSales = Math.max(0, grossProductSales - discount);
      const shippingCharge = Math.max(0, Number(o.deliveryFee) || 0);
      const gstAmount = Math.max(0, Number(o.gstAmount) || 0);
      const totalReceived = Number(o.total) || netProductSales + gstAmount + shippingCharge;

      let costPrice = 0;
      let orderMissingCosts = 0;
      for (const it of o.items) {
        const qty = Math.max(0, Number(it.qty) || 0);
        const rec = adminCosts[it.barcode];
        if (rec && Number.isFinite(rec.purchasePrice) && rec.purchasePrice >= 0) {
          costPrice += rec.purchasePrice * qty;
        } else {
          orderMissingCosts += qty;
          missingCostItemsCount += qty;
          if (it.barcode) missingBarcodes.add(it.barcode);
        }
      }

      const locText = [o.district || o.city, o.pincode].filter(Boolean).join(' · ') || 'Tamil Nadu';
      let zoneId: ShippingZoneId | 'store_pickup' | null = null;
      if (o.deliveryMethod === 'pickup') {
        zoneId = 'store_pickup';
      } else if ((o.pincode || '').replace(/\D/g, '').length === 6 || o.district || o.city) {
        zoneId = calculateTamilNaduDeliveryDays(
          (o.pincode || '').replace(/\D/g, ''),
          o.district || o.city
        ).zoneId;
      }

      const payLabel =
        o.paymentStatus === 'paid'
          ? 'Completed'
          : o.paymentStatus === 'failed'
          ? 'Not Received'
          : 'Processing';

      entries.push({
        id: `online_${o.id}`,
        source: 'online',
        refNumber: o.orderNumber,
        dateKey,
        createdAt: o.createdAt,
        customerLabel: o.customerName || 'Customer',
        locationLabel: locText,
        zoneId,
        units,
        grossProductSales: round2(grossProductSales),
        discount: round2(discount),
        netProductSales: round2(netProductSales),
        costPrice: round2(costPrice),
        shippingCharge: round2(shippingCharge),
        gstAmount: round2(gstAmount),
        totalReceived: round2(totalReceived),
        productProfit: round2(netProductSales - costPrice),
        missingCostCount: orderMissingCosts,
        paymentStatusLabel: payLabel,
      });
    }
  }

  if (filter.source === 'all' || filter.source === 'pos') {
    for (const b of posBills) {
      const dateKey = toLocalDateKey(b.createdAt);
      if (!matchesDateFilter(dateKey, filter)) continue;

      posBillCount += 1;
      const units = b.items.reduce((s, it) => s + Math.max(0, Number(it.qty) || 0), 0);
      const grossProductSales = Math.max(0, Number(b.subtotal) || 0);
      const discount = Math.max(0, Number(b.discount) || 0);
      const netProductSales = Math.max(0, grossProductSales - discount);
      const gstAmount = Math.max(0, Number(b.gstAmount) || 0);
      const totalReceived = Number(b.total) || netProductSales + gstAmount;

      let costPrice = 0;
      let billMissingCosts = 0;
      for (const it of b.items) {
        const qty = Math.max(0, Number(it.qty) || 0);
        const rec = adminCosts[it.barcode];
        if (rec && Number.isFinite(rec.purchasePrice) && rec.purchasePrice >= 0) {
          costPrice += rec.purchasePrice * qty;
        } else {
          billMissingCosts += qty;
          missingCostItemsCount += qty;
          if (it.barcode) missingBarcodes.add(it.barcode);
        }
      }

      entries.push({
        id: `pos_${b.id}`,
        source: 'pos',
        refNumber: b.billNumber,
        dateKey,
        createdAt: b.createdAt,
        customerLabel: b.customerName || 'Walk-in Customer',
        locationLabel: 'Showroom Counter',
        zoneId: 'store_pickup',
        units,
        grossProductSales: round2(grossProductSales),
        discount: round2(discount),
        netProductSales: round2(netProductSales),
        costPrice: round2(costPrice),
        shippingCharge: 0,
        gstAmount: round2(gstAmount),
        totalReceived: round2(totalReceived),
        productProfit: round2(netProductSales - costPrice),
        missingCostCount: billMissingCosts,
        paymentStatusLabel: 'Counter Paid',
      });
    }
  }

  // Sort entries newest first
  entries.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  // Filter operating expenses in period (only include expenses for 'all' view or always deduct clearly)
  const expByDate = new Map<string, number>();
  let totalExpenses = 0;
  for (const exp of expenses) {
    const dk = toLocalDateKey(exp.createdAt);
    if (!matchesDateFilter(dk, filter)) continue;
    const amt = Math.max(0, Number(exp.amount) || 0);
    totalExpenses += amt;
    if (dk) expByDate.set(dk, round2((expByDate.get(dk) || 0) + amt));
  }

  // Daily buckets
  const bucketMap = new Map<string, DailySalesBucket>();
  const ensureBucket = (dk: string): DailySalesBucket => {
    const existing = bucketMap.get(dk);
    if (existing) return existing;
    const created: DailySalesBucket = {
      dateKey: dk,
      shortLabel: formatDayShortLabel(dk),
      orderCount: 0,
      units: 0,
      netProductSales: 0,
      costPrice: 0,
      shippingCharge: 0,
      gstAmount: 0,
      expenses: 0,
      totalReceived: 0,
      profit: 0,
    };
    bucketMap.set(dk, created);
    return created;
  };

  let totalUnits = 0;
  let grossProductSales = 0;
  let totalDiscount = 0;
  let netProductSales = 0;
  let totalCost = 0;
  let totalShipping = 0;
  let totalGst = 0;
  let totalReceived = 0;

  const zoneMap = new Map<ShippingZoneId | 'store_pickup', LocationShippingBucket>();
  for (const z of SHIPPING_ZONE_META) {
    zoneMap.set(z.id, {
      zoneId: z.id,
      zoneLabel: z.label,
      orderCount: 0,
      productSales: 0,
      shippingCharge: 0,
      freeShippingOrders: 0,
    });
  }
  zoneMap.set('store_pickup', {
    zoneId: 'store_pickup',
    zoneLabel: 'Showroom / Pickup',
    orderCount: 0,
    productSales: 0,
    shippingCharge: 0,
    freeShippingOrders: 0,
  });

  for (const e of entries) {
    totalUnits += e.units;
    grossProductSales += e.grossProductSales;
    totalDiscount += e.discount;
    netProductSales += e.netProductSales;
    totalCost += e.costPrice;
    totalShipping += e.shippingCharge;
    totalGst += e.gstAmount;
    totalReceived += e.totalReceived;

    if (e.dateKey) {
      const b = ensureBucket(e.dateKey);
      b.orderCount += 1;
      b.units += e.units;
      b.netProductSales = round2(b.netProductSales + e.netProductSales);
      b.costPrice = round2(b.costPrice + e.costPrice);
      b.shippingCharge = round2(b.shippingCharge + e.shippingCharge);
      b.gstAmount = round2(b.gstAmount + e.gstAmount);
      b.totalReceived = round2(b.totalReceived + e.totalReceived);
    }

    if (e.zoneId) {
      const zb = zoneMap.get(e.zoneId);
      if (zb) {
        zb.orderCount += 1;
        zb.productSales = round2(zb.productSales + e.netProductSales);
        zb.shippingCharge = round2(zb.shippingCharge + e.shippingCharge);
        if (e.source === 'online' && e.shippingCharge === 0) {
          zb.freeShippingOrders += 1;
        }
      }
    }
  }

  // Merge expense dates into daily buckets so profit accurately reflects expenses
  for (const [dk, amt] of expByDate.entries()) {
    const b = ensureBucket(dk);
    b.expenses = round2(amt);
  }

  const dailyBuckets = Array.from(bucketMap.values())
    .map((b) => ({
      ...b,
      profit: round2(b.netProductSales - b.costPrice - b.expenses),
    }))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  const locationBuckets = Array.from(zoneMap.values()).filter((z) => z.orderCount > 0);

  const grossProfit = round2(netProductSales - totalCost);
  const netProfit = round2(grossProfit - totalExpenses);
  const profitMarginPct = netProductSales > 0 ? round2((netProfit / netProductSales) * 100) : 0;

  return {
    periodLabel: formatPeriodDisplayLabel(filter),
    filter,
    orderCount: entries.length,
    onlineOrderCount,
    posBillCount,
    excludedCount,
    totalUnits,
    grossProductSales: round2(grossProductSales),
    totalDiscount: round2(totalDiscount),
    netProductSales: round2(netProductSales),
    totalCost: round2(totalCost),
    totalShipping: round2(totalShipping),
    totalGst: round2(totalGst),
    totalExpenses: round2(totalExpenses),
    totalReceived: round2(totalReceived),
    grossProfit,
    netProfit,
    profitMarginPct,
    missingCostItemsCount,
    missingCostBarcodes: Array.from(missingBarcodes),
    entries,
    dailyBuckets,
    locationBuckets,
  };
}

function formatMoneyPlain(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatReadableDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey || '—';
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function csvSafeCell(val: unknown): string {
  const s = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const PRODUCT_CATEGORY_LABELS: Record<CategoryId, string> = {
  'silk-pattu': 'Silk & Pattu',
  'cotton-poonam': 'Cotton & Poonam',
  'designer-sarees': 'Designer Sarees',
  'blouses-linings': 'Blouses & Linings',
  'western-wear': 'Western Wear',
  'lehengas-ethnic': 'Lehengas & Ethnic',
  'nightwear-lounge': 'Nightwear & Lounge',
  'bottoms-dupattas': 'Bottoms & Dupattas',
  essentials: 'Essentials',
};

const EXCEL_UTF8_BOM = '\uFEFF';

export function generateSalesProfitCsv(report: SalesProfitReport): string {
  const headers = [
    'Date',
    'Order / Bill',
    'Source',
    'Customer',
    'Location',
    'Qty',
    'Product Sales (Rs.)',
    'Discount (Rs.)',
    'Shipment Charge (Rs.)',
    'GST (Rs.)',
    'Total Paid (Rs.)',
    'Payment',
  ];
  const rows = report.entries.map((e) =>
    [
      csvSafeCell(formatReadableDate(e.dateKey)),
      csvSafeCell(e.refNumber),
      csvSafeCell(e.source === 'online' ? 'Online' : 'POS'),
      csvSafeCell(e.customerLabel),
      csvSafeCell(e.locationLabel),
      e.units,
      e.netProductSales.toFixed(2),
      e.discount.toFixed(2),
      e.shippingCharge.toFixed(2),
      e.gstAmount.toFixed(2),
      e.totalReceived.toFixed(2),
      csvSafeCell(e.paymentStatusLabel),
    ].join(',')
  );
  rows.push(
    [
      csvSafeCell('TOTAL'),
      csvSafeCell(`${report.orderCount} entries`),
      csvSafeCell(report.periodLabel),
      csvSafeCell(''),
      csvSafeCell(''),
      report.totalUnits,
      report.netProductSales.toFixed(2),
      report.totalDiscount.toFixed(2),
      report.totalShipping.toFixed(2),
      report.totalGst.toFixed(2),
      report.totalReceived.toFixed(2),
      csvSafeCell('Summary'),
    ].join(',')
  );
  return EXCEL_UTF8_BOM + [headers.map(csvSafeCell).join(','), ...rows].join('\r\n');
}

export function buildSalesDetailsInvoiceHtml(
  report: SalesProfitReport,
  settings: StoreSettings
): string {
  const storeName = escapeHtml(settings.storeName || 'Devitex Fashions');
  const addressLine = settings.address ? escapeHtml(settings.address) : '';
  const contactParts: string[] = [];
  if (settings.whatsappNumber) contactParts.push(`Phone: ${escapeHtml(settings.whatsappNumber)}`);
  if (settings.gstin) contactParts.push(`GSTIN: ${escapeHtml(settings.gstin)}`);
  const generatedOn = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const sourceLabel =
    report.filter.source === 'online'
      ? 'Online Orders'
      : report.filter.source === 'pos'
      ? 'POS Counter Bills'
      : 'Online + POS Bills';

  const orderRowsHtml =
    report.entries.length === 0
      ? `<tr><td colspan="10" class="empty">No sales recorded for ${escapeHtml(report.periodLabel)}.</td></tr>`
      : report.entries
          .map(
            (e, idx) => `
          <tr>
            <td class="num muted">${idx + 1}</td>
            <td class="nowrap">${escapeHtml(formatReadableDate(e.dateKey))}</td>
            <td class="mono nowrap"><strong>${escapeHtml(e.refNumber)}</strong><div class="sub">${e.source === 'online' ? 'Online' : 'POS'}</div></td>
            <td><div>${escapeHtml(e.customerLabel)}</div><div class="sub">${escapeHtml(e.locationLabel)}</div></td>
            <td class="num">${e.units}</td>
            <td class="num">${escapeHtml(formatMoneyPlain(e.netProductSales))}</td>
            <td class="num">${e.discount > 0 ? escapeHtml(formatMoneyPlain(e.discount)) : '—'}</td>
            <td class="num">${e.shippingCharge > 0 ? escapeHtml(formatMoneyPlain(e.shippingCharge)) : e.source === 'online' ? 'Free' : '—'}</td>
            <td class="num">${e.gstAmount > 0 ? escapeHtml(formatMoneyPlain(e.gstAmount)) : '—'}</td>
            <td class="num"><strong>${escapeHtml(formatMoneyPlain(e.totalReceived))}</strong><div class="sub">${escapeHtml(e.paymentStatusLabel)}</div></td>
          </tr>`
          )
          .join('');

  const locationRowsHtml =
    report.locationBuckets.length === 0
      ? ''
      : `
      <h2 class="section-title">Shipment Summary by Location</h2>
      <table>
        <thead>
          <tr>
            <th>Delivery Zone</th>
            <th class="num">Orders</th>
            <th class="num">Free Shipping</th>
            <th class="num">Product Sales</th>
            <th class="num">Shipment Charge</th>
          </tr>
        </thead>
        <tbody>
          ${report.locationBuckets
            .map(
              (z) => `
            <tr>
              <td>${escapeHtml(z.zoneLabel)}</td>
              <td class="num">${z.orderCount}</td>
              <td class="num">${z.freeShippingOrders}</td>
              <td class="num">${escapeHtml(formatMoneyPlain(z.productSales))}</td>
              <td class="num"><strong>${escapeHtml(formatMoneyPlain(z.shippingCharge))}</strong></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Sales Details Invoice - ${escapeHtml(report.periodLabel)} - ${storeName}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; line-height: 1.45; }
    .sheet { max-width: 980px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px 32px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #0f172a; padding-bottom: 16px; }
    .brand h1 { margin: 0; font-size: 22px; letter-spacing: -0.01em; }
    .brand p { margin: 3px 0 0; font-size: 12px; color: #475569; }
    .doc-meta { text-align: right; }
    .doc-badge { display: inline-block; background: #0f172a; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 4px 10px; border-radius: 6px; }
    .doc-meta p { margin: 6px 0 0; font-size: 12px; color: #334155; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 20px 0; }
    .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 10px; padding: 12px 14px; }
    .kpi .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
    .kpi .val { font-size: 18px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .kpi .hint { font-size: 11px; color: #64748b; margin-top: 2px; }
    .kpi.highlight { background: #eff6ff; border-color: #bfdbfe; }
    .kpi.highlight .label, .kpi.highlight .val { color: #1d4ed8; }
    .section-title { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #334155; margin: 22px 0 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead th { background: #f1f5f9; color: #334155; text-align: left; font-weight: 700; padding: 9px 10px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; }
    tbody td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tbody tr:nth-child(even) { background: #fcfdff; }
    tfoot td { background: #f8fafc; font-weight: 700; padding: 10px; border-top: 2px solid #0f172a; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .mono { font-family: Consolas, Monaco, monospace; }
    .nowrap { white-space: nowrap; }
    .sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    .muted { color: #64748b; }
    .empty { text-align: center; padding: 24px; color: #64748b; }
    .totals-box { margin-top: 18px; margin-left: auto; width: 320px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; background: #f8fafc; }
    .totals-row { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; font-variant-numeric: tabular-nums; }
    .totals-row.grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 8px; font-size: 15px; font-weight: 700; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    .actions { text-align: right; margin: 0 auto 14px; max-width: 980px; }
    .print-btn { background: #1d4ed8; color: #fff; border: none; padding: 9px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: none; border-radius: 0; padding: 10px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="actions no-print">
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="top">
      <div class="brand">
        <h1>${storeName}</h1>
        ${addressLine ? `<p>${addressLine}</p>` : ''}
        ${contactParts.length > 0 ? `<p>${contactParts.join(' · ')}</p>` : ''}
      </div>
      <div class="doc-meta">
        <span class="doc-badge">Sales Details Invoice</span>
        <p><strong>Period:</strong> ${escapeHtml(report.periodLabel)}</p>
        <p><strong>Source:</strong> ${escapeHtml(sourceLabel)}</p>
        <p><strong>Generated:</strong> ${escapeHtml(generatedOn)}</p>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="label">Active Sales</div>
        <div class="val">${report.orderCount}</div>
        <div class="hint">${report.totalUnits} pcs sold (${report.onlineOrderCount} online · ${report.posBillCount} POS)</div>
      </div>
      <div class="kpi">
        <div class="label">Product Sales</div>
        <div class="val">${escapeHtml(formatMoneyPlain(report.netProductSales))}</div>
        <div class="hint">${report.totalDiscount > 0 ? `After ${escapeHtml(formatMoneyPlain(report.totalDiscount))} discount` : 'Net after discounts'}</div>
      </div>
      <div class="kpi">
        <div class="label">Shipment Charge</div>
        <div class="val">${escapeHtml(formatMoneyPlain(report.totalShipping))}</div>
        <div class="hint">Location-based delivery fees</div>
      </div>
      <div class="kpi highlight">
        <div class="label">Total Paid</div>
        <div class="val">${escapeHtml(formatMoneyPlain(report.totalReceived))}</div>
        <div class="hint">GST: ${escapeHtml(formatMoneyPlain(report.totalGst))}</div>
      </div>
    </div>

    <h2 class="section-title">Order &amp; Bill Details</h2>
    <table>
      <thead>
        <tr>
          <th class="num">#</th>
          <th>Date</th>
          <th>Order / Bill</th>
          <th>Customer &amp; Location</th>
          <th class="num">Qty</th>
          <th class="num">Product Sales</th>
          <th class="num">Discount</th>
          <th class="num">Shipment</th>
          <th class="num">GST</th>
          <th class="num">Total Paid</th>
        </tr>
      </thead>
      <tbody>
        ${orderRowsHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="4">TOTAL (${report.orderCount} entries)</td>
          <td class="num">${report.totalUnits}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(report.netProductSales))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(report.totalDiscount))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(report.totalShipping))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(report.totalGst))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(report.totalReceived))}</td>
        </tr>
      </tfoot>
    </table>

    ${locationRowsHtml}

    <div class="totals-box">
      <div class="totals-row"><span>Gross Product Sales</span><span>${escapeHtml(formatMoneyPlain(report.grossProductSales))}</span></div>
      <div class="totals-row"><span>Total Discount</span><span>- ${escapeHtml(formatMoneyPlain(report.totalDiscount))}</span></div>
      <div class="totals-row"><span>Net Product Sales</span><span>${escapeHtml(formatMoneyPlain(report.netProductSales))}</span></div>
      <div class="totals-row"><span>Shipment Charges</span><span>+ ${escapeHtml(formatMoneyPlain(report.totalShipping))}</span></div>
      <div class="totals-row"><span>GST Collected</span><span>+ ${escapeHtml(formatMoneyPlain(report.totalGst))}</span></div>
      <div class="totals-row grand"><span>Total Received</span><span>${escapeHtml(formatMoneyPlain(report.totalReceived))}</span></div>
    </div>

    <div class="footer">
      <span>Computer-generated sales details statement by ${storeName}</span>
      <span>${report.excludedCount > 0 ? `${report.excludedCount} cancelled/refunded order(s) excluded` : 'All active sales included'}</span>
    </div>
  </div>
</body>
</html>`;
}

export interface ProductProfitRow {
  id: string;
  barcode: string;
  name: string;
  category: CategoryId;
  categoryLabel: string;
  stockQty: number;
  mrp: number;
  price: number;
  profitPerUnit: number; // mrp - price
  marginPct: number; // (profitPerUnit / mrp) * 100
  totalMrpValue: number; // mrp * stockQty
  totalSaleValue: number; // price * stockQty
  totalProfitValue: number; // profitPerUnit * stockQty
}

export interface ProductProfitSummary {
  productCount: number;
  totalStockQty: number;
  totalMrpValue: number;
  totalSaleValue: number;
  totalProfitValue: number;
  totalUnitProfitSum: number;
  avgMarginPct: number;
  rows: ProductProfitRow[];
}

export function computeProductProfitDetails(products: Product[]): ProductProfitSummary {
  let totalStockQty = 0;
  let totalMrpValue = 0;
  let totalSaleValue = 0;
  let totalProfitValue = 0;
  let totalUnitProfitSum = 0;

  const rows: ProductProfitRow[] = products.map((p) => {
    const price = Math.max(0, Number(p.price) || 0);
    const rawMrp = Number(p.mrp);
    const mrp = Number.isFinite(rawMrp) && rawMrp > price ? rawMrp : price;
    const stockQty = Math.max(0, Number(p.stockQty) || 0);
    const profitPerUnit = round2(Math.max(0, mrp - price));
    const marginPct = mrp > 0 ? round2((profitPerUnit / mrp) * 100) : 0;
    const rowMrpValue = round2(mrp * stockQty);
    const rowSaleValue = round2(price * stockQty);
    const rowProfitValue = round2(profitPerUnit * stockQty);

    totalStockQty += stockQty;
    totalMrpValue += rowMrpValue;
    totalSaleValue += rowSaleValue;
    totalProfitValue += rowProfitValue;
    totalUnitProfitSum += profitPerUnit;

    return {
      id: p.id,
      barcode: p.barcode || '',
      name: p.name || 'Unnamed Product',
      category: p.category,
      categoryLabel: PRODUCT_CATEGORY_LABELS[p.category] || p.category,
      stockQty,
      mrp: round2(mrp),
      price: round2(price),
      profitPerUnit,
      marginPct,
      totalMrpValue: rowMrpValue,
      totalSaleValue: rowSaleValue,
      totalProfitValue: rowProfitValue,
    };
  });

  totalMrpValue = round2(totalMrpValue);
  totalSaleValue = round2(totalSaleValue);
  totalProfitValue = round2(totalProfitValue);
  totalUnitProfitSum = round2(totalUnitProfitSum);
  const avgMarginPct =
    totalMrpValue > 0 ? round2((totalProfitValue / totalMrpValue) * 100) : 0;

  return {
    productCount: rows.length,
    totalStockQty,
    totalMrpValue,
    totalSaleValue,
    totalProfitValue,
    totalUnitProfitSum,
    avgMarginPct,
    rows,
  };
}

export function generateProductProfitCsv(summary: ProductProfitSummary): string {
  const headers = [
    'Barcode',
    'Product Name',
    'Category',
    'Stock Qty',
    'MRP (Rs.)',
    'Sale Price (Rs.)',
    'Profit / Pc (Rs.)',
    'Margin (%)',
    'Total MRP (Rs.)',
    'Total Sale (Rs.)',
    'Total Profit (Rs.)',
  ];

  const rows = summary.rows.map((r) =>
    [
      csvSafeCell(r.barcode),
      csvSafeCell(r.name),
      csvSafeCell(r.categoryLabel),
      r.stockQty,
      r.mrp.toFixed(2),
      r.price.toFixed(2),
      r.profitPerUnit.toFixed(2),
      r.marginPct.toFixed(1),
      r.totalMrpValue.toFixed(2),
      r.totalSaleValue.toFixed(2),
      r.totalProfitValue.toFixed(2),
    ].join(',')
  );

  rows.push(
    [
      csvSafeCell('TOTAL'),
      csvSafeCell(`${summary.productCount} products`),
      csvSafeCell('MRP - Price'),
      summary.totalStockQty,
      csvSafeCell(''),
      csvSafeCell(''),
      summary.totalUnitProfitSum.toFixed(2),
      summary.avgMarginPct.toFixed(1),
      summary.totalMrpValue.toFixed(2),
      summary.totalSaleValue.toFixed(2),
      summary.totalProfitValue.toFixed(2),
    ].join(',')
  );

  return EXCEL_UTF8_BOM + [headers.map(csvSafeCell).join(','), ...rows].join('\r\n');
}

export function buildProductProfitInvoiceHtml(
  summary: ProductProfitSummary,
  settings: StoreSettings
): string {
  const storeName = escapeHtml(settings.storeName || 'Devitex Fashions');
  const addressLine = settings.address ? escapeHtml(settings.address) : '';
  const contactParts: string[] = [];
  if (settings.whatsappNumber) contactParts.push(`Phone: ${escapeHtml(settings.whatsappNumber)}`);
  if (settings.gstin) contactParts.push(`GSTIN: ${escapeHtml(settings.gstin)}`);
  const generatedOn = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const bodyRows =
    summary.rows.length === 0
      ? `<tr><td colspan="9" class="empty">No products found in catalog.</td></tr>`
      : summary.rows
          .map(
            (r, idx) => `
          <tr>
            <td class="num muted">${idx + 1}</td>
            <td class="mono nowrap">${escapeHtml(r.barcode)}</td>
            <td><strong>${escapeHtml(r.name)}</strong><div class="sub">${escapeHtml(r.categoryLabel)}</div></td>
            <td class="num">${r.stockQty}</td>
            <td class="num">${escapeHtml(formatMoneyPlain(r.mrp))}</td>
            <td class="num">${escapeHtml(formatMoneyPlain(r.price))}</td>
            <td class="num profit">${escapeHtml(formatMoneyPlain(r.profitPerUnit))}</td>
            <td class="num">${r.marginPct.toFixed(1)}%</td>
            <td class="num profit"><strong>${escapeHtml(formatMoneyPlain(r.totalProfitValue))}</strong></td>
          </tr>`
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Profit Details Invoice - ${storeName}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; line-height: 1.45; }
    .sheet { max-width: 980px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px 32px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #0f172a; padding-bottom: 16px; }
    .brand h1 { margin: 0; font-size: 22px; }
    .brand p { margin: 3px 0 0; font-size: 12px; color: #475569; }
    .doc-meta { text-align: right; }
    .doc-badge { display: inline-block; background: #065f46; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 4px 10px; border-radius: 6px; }
    .doc-meta p { margin: 6px 0 0; font-size: 12px; color: #334155; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 20px 0; }
    .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 10px; padding: 12px 14px; }
    .kpi .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
    .kpi .val { font-size: 18px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .kpi .hint { font-size: 11px; color: #64748b; margin-top: 2px; }
    .kpi.profit-box { background: #ecfdf5; border-color: #a7f3d0; }
    .kpi.profit-box .label, .kpi.profit-box .val { color: #047857; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead th { background: #f1f5f9; color: #334155; text-align: left; font-weight: 700; padding: 9px 10px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; }
    tbody td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tbody tr:nth-child(even) { background: #fcfdff; }
    tfoot td { background: #ecfdf5; font-weight: 700; padding: 10px; border-top: 2px solid #065f46; color: #064e3b; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .mono { font-family: Consolas, Monaco, monospace; }
    .nowrap { white-space: nowrap; }
    .profit { color: #047857; }
    .sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    .muted { color: #64748b; }
    .empty { text-align: center; padding: 24px; color: #64748b; }
    .totals-box { margin-top: 18px; margin-left: auto; width: 340px; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px 16px; background: #ecfdf5; }
    .totals-row { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; font-variant-numeric: tabular-nums; }
    .totals-row.grand { border-top: 2px solid #065f46; margin-top: 6px; padding-top: 8px; font-size: 15px; font-weight: 700; color: #064e3b; }
    .footer { margin-top: 22px; padding-top: 12px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px; color: #64748b; }
    .actions { text-align: right; margin: 0 auto 14px; max-width: 980px; }
    .print-btn { background: #059669; color: #fff; border: none; padding: 9px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: none; border-radius: 0; padding: 10px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="actions no-print">
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="top">
      <div class="brand">
        <h1>${storeName}</h1>
        ${addressLine ? `<p>${addressLine}</p>` : ''}
        ${contactParts.length > 0 ? `<p>${contactParts.join(' · ')}</p>` : ''}
      </div>
      <div class="doc-meta">
        <span class="doc-badge">Profit Details Invoice</span>
        <p><strong>Basis:</strong> MRP − Sale Price</p>
        <p><strong>Products:</strong> ${summary.productCount} (${summary.totalStockQty} total qty)</p>
        <p><strong>Generated:</strong> ${escapeHtml(generatedOn)}</p>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="label">Total Products</div>
        <div class="val">${summary.productCount}</div>
        <div class="hint">${summary.totalStockQty} stock units</div>
      </div>
      <div class="kpi">
        <div class="label">Total MRP Value</div>
        <div class="val">${escapeHtml(formatMoneyPlain(summary.totalMrpValue))}</div>
        <div class="hint">MRP × stock qty</div>
      </div>
      <div class="kpi">
        <div class="label">Total Sale Value</div>
        <div class="val">${escapeHtml(formatMoneyPlain(summary.totalSaleValue))}</div>
        <div class="hint">Sale price × stock qty</div>
      </div>
      <div class="kpi profit-box">
        <div class="label">Total Profit (MRP − Price)</div>
        <div class="val">${escapeHtml(formatMoneyPlain(summary.totalProfitValue))}</div>
        <div class="hint">Avg margin ${summary.avgMarginPct.toFixed(1)}%</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="num">#</th>
          <th>Barcode</th>
          <th>Product &amp; Category</th>
          <th class="num">Qty</th>
          <th class="num">MRP</th>
          <th class="num">Sale Price</th>
          <th class="num">Profit / Pc</th>
          <th class="num">Margin</th>
          <th class="num">Total Profit</th>
        </tr>
      </thead>
      <tbody>
        ${bodyRows}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="3">TOTAL (${summary.productCount} products)</td>
          <td class="num">${summary.totalStockQty}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(summary.totalMrpValue))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(summary.totalSaleValue))}</td>
          <td class="num">${escapeHtml(formatMoneyPlain(summary.totalUnitProfitSum))}</td>
          <td class="num">${summary.avgMarginPct.toFixed(1)}%</td>
          <td class="num">${escapeHtml(formatMoneyPlain(summary.totalProfitValue))}</td>
        </tr>
      </tfoot>
    </table>

    <div class="totals-box">
      <div class="totals-row"><span>Total MRP Value</span><span>${escapeHtml(formatMoneyPlain(summary.totalMrpValue))}</span></div>
      <div class="totals-row"><span>Total Sale Price Value</span><span>- ${escapeHtml(formatMoneyPlain(summary.totalSaleValue))}</span></div>
      <div class="totals-row grand"><span>Total Profit</span><span>${escapeHtml(formatMoneyPlain(summary.totalProfitValue))}</span></div>
    </div>

    <div class="footer">
      <span>Profit Details statement (MRP − Sale Price) · ${storeName}</span>
      <span>Avg Margin: ${summary.avgMarginPct.toFixed(1)}%</span>
    </div>
  </div>
</body>
</html>`;
}

