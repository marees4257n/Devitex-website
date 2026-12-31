import type { OrderRecord, PaymentMethod, StoreSettings } from '../types';
import {
  formatINR,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  ORDER_STATUS_LABELS,
  toLocalDateKey,
} from './commerce';

export interface SalesBreakdownRow {
  key: string;
  label: string;
  count: number;
  amount: number;
}

export interface SalesSummaryReport {
  dayCount: number;
  startDateKey: string;
  endDateKey: string;
  orderCount: number;
  totalUnitsSold: number;
  grossSubtotal: number;
  totalDiscount: number;
  totalGst: number;
  totalDelivery: number;
  ordersGrandTotal: number;
  paidTotal: number;
  dueTotal: number;
  refundedTotal: number;
  cancelledTotal: number;
  methodBreakdown: SalesBreakdownRow[];
  statusBreakdown: SalesBreakdownRow[];
}

export interface SalesSummaryEditableMeta {
  reportTitle: string;
  periodLabel: string;
  preparedBy: string;
  adjustmentLabel: string;
  adjustmentAmount: number;
  remarks: string;
}

function parseDateKeyMs(key: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key.trim());
  if (!m) return null;
  const dt = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(dt) ? null : dt;
}

export function computeInclusiveDays(startKey: string, endKey: string): number {
  const a = parseDateKeyMs(startKey);
  const b = parseDateKeyMs(endKey);
  if (a === null || b === null) return 0;
  const diff = Math.round(Math.abs(b - a) / 86_400_000);
  return diff + 1;
}

export function computeSalesSummaryReport(
  orders: OrderRecord[],
  fromDate = '',
  toDate = ''
): SalesSummaryReport {
  const orderDateKeys = orders
    .map((o) => toLocalDateKey(o.createdAt))
    .filter(Boolean)
    .sort();

  const startDateKey = fromDate.trim() || orderDateKeys[0] || '';
  const endDateKey = toDate.trim() || orderDateKeys[orderDateKeys.length - 1] || startDateKey;
  const dayCount =
    startDateKey && endDateKey ? computeInclusiveDays(startDateKey, endDateKey) : 0;

  let totalUnitsSold = 0;
  let grossSubtotal = 0;
  let totalDiscount = 0;
  let totalGst = 0;
  let totalDelivery = 0;
  let ordersGrandTotal = 0;
  let paidTotal = 0;
  let dueTotal = 0;
  let refundedTotal = 0;
  let cancelledTotal = 0;

  const methodTotals: Record<PaymentMethod, { count: number; amount: number }> = {
    gpay_upi: { count: 0, amount: 0 },
    stripe_card: { count: 0, amount: 0 },
    cod: { count: 0, amount: 0 },
  };

  let paidCount = 0;
  let dueCount = 0;
  let refundedCount = 0;
  let failedCount = 0;
  let failedTotal = 0;

  for (const o of orders) {
    const units = o.items.reduce((s, it) => s + Math.max(0, Number(it.qty) || 0), 0);
    totalUnitsSold += units;
    grossSubtotal += Number(o.subtotal) || 0;
    totalDiscount += Number(o.discount) || 0;
    totalGst += Number(o.gstAmount) || 0;
    totalDelivery += Number(o.deliveryFee) || 0;
    const total = Number(o.total) || 0;
    ordersGrandTotal += total;

    if (o.status === 'cancelled') {
      cancelledTotal += total;
    }

    const mKey: PaymentMethod =
      o.paymentMethod === 'stripe_card'
        ? 'stripe_card'
        : o.paymentMethod === 'cod'
        ? 'cod'
        : 'gpay_upi';
    methodTotals[mKey].count += 1;
    methodTotals[mKey].amount += total;

    if (o.paymentStatus === 'refunded' || o.status === 'refunded') {
      refundedCount += 1;
      refundedTotal += total;
    } else if (o.paymentStatus === 'paid') {
      paidCount += 1;
      paidTotal += total;
    } else if (o.paymentStatus === 'failed') {
      failedCount += 1;
      failedTotal += total;
    } else {
      dueCount += 1;
      dueTotal += total;
    }
  }

  return {
    dayCount,
    startDateKey,
    endDateKey,
    orderCount: orders.length,
    totalUnitsSold,
    grossSubtotal: Math.round(grossSubtotal),
    totalDiscount: Math.round(totalDiscount),
    totalGst: Math.round(totalGst),
    totalDelivery: Math.round(totalDelivery),
    ordersGrandTotal: Math.round(ordersGrandTotal),
    paidTotal: Math.round(paidTotal),
    dueTotal: Math.round(dueTotal),
    refundedTotal: Math.round(refundedTotal),
    cancelledTotal: Math.round(cancelledTotal),
    methodBreakdown: [
      {
        key: 'gpay_upi',
        label: 'GPay / UPI',
        count: methodTotals.gpay_upi.count,
        amount: Math.round(methodTotals.gpay_upi.amount),
      },
      {
        key: 'stripe_card',
        label: 'Card',
        count: methodTotals.stripe_card.count,
        amount: Math.round(methodTotals.stripe_card.amount),
      },
      {
        key: 'cod',
        label: 'Cash on Delivery',
        count: methodTotals.cod.count,
        amount: Math.round(methodTotals.cod.amount),
      },
    ],
    statusBreakdown: [
      { key: 'paid', label: 'Paid', count: paidCount, amount: Math.round(paidTotal) },
      { key: 'pending_or_cod', label: 'Pending / COD Due', count: dueCount, amount: Math.round(dueTotal) },
      { key: 'refunded', label: 'Refunded', count: refundedCount, amount: Math.round(refundedTotal) },
      { key: 'failed', label: 'Failed', count: failedCount, amount: Math.round(failedTotal) },
    ],
  };
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildSalesSummaryHtml(
  orders: OrderRecord[],
  report: SalesSummaryReport,
  meta: SalesSummaryEditableMeta,
  settings: StoreSettings
): string {
  const adjustment = Number.isFinite(meta.adjustmentAmount) ? Math.round(meta.adjustmentAmount) : 0;
  const netSalesTotal = Math.round(report.ordersGrandTotal + adjustment);
  const effectivePeriod = meta.periodLabel.trim() || 'All Dates';
  const daysText =
    report.dayCount > 0
      ? `${report.dayCount} day${report.dayCount === 1 ? '' : 's'}`
      : '—';

  const methodRows = report.methodBreakdown
    .map(
      (r) => `<tr>
        <td>${escapeHtml(r.label)}</td>
        <td class="r">${r.count}</td>
        <td class="r"><strong>${escapeHtml(formatINR(r.amount))}</strong></td>
      </tr>`
    )
    .join('');

  const statusRows = report.statusBreakdown
    .map(
      (r) => `<tr>
        <td>${escapeHtml(r.label)}</td>
        <td class="r">${r.count}</td>
        <td class="r"><strong>${escapeHtml(formatINR(r.amount))}</strong></td>
      </tr>`
    )
    .join('');

  const orderRows = orders
    .map((o) => {
      const units = o.items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
      return `<tr>
        <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
        <td>${escapeHtml(toLocalDateKey(o.createdAt))}</td>
        <td>${escapeHtml(o.customerName)}<br /><span class="muted">${escapeHtml(o.customerPhone)}</span></td>
        <td class="r">${units}</td>
        <td>${escapeHtml(formatPaymentMethodLabel(o.paymentMethod))} · ${escapeHtml(formatPaymentStatusLabel(o.paymentStatus))}</td>
        <td>${escapeHtml(o.paymentRef || '—')}</td>
        <td>${escapeHtml(ORDER_STATUS_LABELS[o.status] || o.status)}</td>
        <td class="r"><strong>${escapeHtml(formatINR(o.total))}</strong></td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(settings.storeName)} - ${escapeHtml(meta.reportTitle)} (${escapeHtml(effectivePeriod)})</title>
<style>
  body { font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; background: #fff; }
  .sheet { max-width: 980px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 14px; padding: 28px; }
  .head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; }
  .head h1 { margin: 0 0 4px; font-size: 22px; }
  .head p { margin: 2px 0; font-size: 12px; color: #475569; }
  .tag { font-weight: 700; color: #1d4ed8; font-size: 15px; text-transform: uppercase; letter-spacing: 0.04em; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0; }
  .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; font-size: 11px; color: #64748b; }
  .kpi strong { display: block; font-size: 17px; color: #0f172a; margin-top: 4px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 16px 0; }
  h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; vertical-align: top; }
  th { background: #f8fafc; color: #475569; font-weight: 600; }
  .r { text-align: right; }
  .muted { color: #64748b; font-size: 10px; }
  .totals { width: 320px; margin: 18px 0 0 auto; font-size: 12px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; background: #f8fafc; }
  .totals > div { display: flex; justify-content: space-between; padding: 3px 0; }
  .totals .grand { border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 8px; font-weight: 700; font-size: 15px; }
  .remarks { margin-top: 16px; padding: 12px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 12px; color: #334155; }
  .foot { margin-top: 20px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center; }
  .no-print { text-align: right; margin-bottom: 12px; max-width: 980px; margin-left: auto; margin-right: auto; }
  .btn { padding: 8px 16px; border: 0; border-radius: 999px; background: #1d4ed8; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }
  @media print { .no-print { display: none; } body { margin: 8px; } .sheet { border: 0; padding: 0; } }
</style>
</head>
<body>
  <div class="no-print">
    <button class="btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div>
        <h1>${escapeHtml(settings.storeName)}</h1>
        <p>${escapeHtml(settings.address || '')}</p>
        ${settings.gstin ? `<p>GSTIN: ${escapeHtml(settings.gstin)}</p>` : ''}
      </div>
      <div class="r">
        <div class="tag">${escapeHtml(meta.reportTitle || 'Sales Summary Invoice')}</div>
        <p><strong>Period:</strong> ${escapeHtml(effectivePeriod)} (${escapeHtml(daysText)})</p>
        <p><strong>Prepared by:</strong> ${escapeHtml(meta.preparedBy || settings.storeName)}</p>
        <p><strong>Generated:</strong> ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">Days Covered<strong>${escapeHtml(daysText)}</strong></div>
      <div class="kpi">Total Orders<strong>${report.orderCount}</strong></div>
      <div class="kpi">Total Units Sold<strong>${report.totalUnitsSold}</strong></div>
      <div class="kpi">Net Sales Total<strong>${escapeHtml(formatINR(netSalesTotal))}</strong></div>
    </div>

    <div class="grid2">
      <div>
        <h2>Payment Method Breakdown</h2>
        <table>
          <thead><tr><th>Method</th><th class="r">Orders</th><th class="r">Amount</th></tr></thead>
          <tbody>${methodRows}</tbody>
        </table>
      </div>
      <div>
        <h2>Payment Status Breakdown</h2>
        <table>
          <thead><tr><th>Status</th><th class="r">Orders</th><th class="r">Amount</th></tr></thead>
          <tbody>${statusRows}</tbody>
        </table>
      </div>
    </div>

    <div style="margin-top:18px;">
      <h2>Itemized Orders in Period (${orders.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Order #</th><th>Date</th><th>Customer</th><th class="r">Units</th><th>Payment</th><th>Txn Ref</th><th>Status</th><th class="r">Total</th>
          </tr>
        </thead>
        <tbody>${orderRows || '<tr><td colspan="8" style="text-align:center;color:#64748b;">No orders in this period.</td></tr>'}</tbody>
      </table>
    </div>

    <div class="totals">
      <div><span>Gross Subtotal</span><span>${escapeHtml(formatINR(report.grossSubtotal))}</span></div>
      <div><span>Total Discounts</span><span>${report.totalDiscount > 0 ? `-${escapeHtml(formatINR(report.totalDiscount))}` : '₹0'}</span></div>
      <div><span>Total GST</span><span>${escapeHtml(formatINR(report.totalGst))}</span></div>
      <div><span>Total Delivery Fees</span><span>${escapeHtml(formatINR(report.totalDelivery))}</span></div>
      <div><span>Orders Grand Total</span><span>${escapeHtml(formatINR(report.ordersGrandTotal))}</span></div>
      ${adjustment !== 0 ? `<div><span>${escapeHtml(meta.adjustmentLabel || 'Adjustment')}</span><span>${adjustment > 0 ? '+' : ''}${escapeHtml(formatINR(adjustment))}</span></div>` : ''}
      <div class="grand"><span>Net Sales Summary</span><span>${escapeHtml(formatINR(netSalesTotal))}</span></div>
    </div>

    ${meta.remarks.trim() ? `<div class="remarks"><strong>Remarks / Notes:</strong> ${escapeHtml(meta.remarks)}</div>` : ''}

    <div class="foot">
      Summary report generated by ${escapeHtml(settings.storeName)}. All amounts in Indian Rupees (INR).
    </div>
  </div>
</body>
</html>`;
}
