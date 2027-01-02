import { useEffect, useMemo, useState } from 'react';
import { Check, Download, Pencil, Printer, RotateCcw, X } from 'lucide-react';
import type { OrderRecord, StoreSettings } from '../types';
import {
  downloadTextFile,
  formatINR,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  ORDER_STATUS_LABELS,
  toLocalDateKey,
} from '../utils/commerce';
import {
  buildSalesSummaryHtml,
  computeSalesSummaryReport,
  type SalesSummaryEditableMeta,
} from '../utils/salesSummary';

interface SalesSummaryInvoiceModalProps {
  orders: OrderRecord[];
  fromDate: string;
  toDate: string;
  dateRangeLabel: string;
  settings: StoreSettings;
  onClose: () => void;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onOpenOrderInvoice?: (order: OrderRecord) => void;
}

function buildDefaultMeta(
  settings: StoreSettings,
  dateRangeLabel: string
): SalesSummaryEditableMeta {
  return {
    reportTitle: 'Sales Summary Invoice',
    periodLabel: dateRangeLabel,
    preparedBy: `${settings.storeName} Admin Desk`,
    adjustmentLabel: 'Adjustment / Offline Sales',
    adjustmentAmount: 0,
    remarks: '',
  };
}

export function SalesSummaryInvoiceModal({
  orders,
  fromDate,
  toDate,
  dateRangeLabel,
  settings,
  onClose,
  onNotify,
  onOpenOrderInvoice,
}: SalesSummaryInvoiceModalProps) {
  const [editing, setEditing] = useState(false);
  const [meta, setMeta] = useState<SalesSummaryEditableMeta>(() =>
    buildDefaultMeta(settings, dateRangeLabel)
  );

  useEffect(() => {
    setMeta(buildDefaultMeta(settings, dateRangeLabel));
    setEditing(false);
  }, [settings, dateRangeLabel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const report = useMemo(
    () => computeSalesSummaryReport(orders, fromDate, toDate),
    [orders, fromDate, toDate]
  );

  const safeAdjustment = Number.isFinite(meta.adjustmentAmount)
    ? Math.round(meta.adjustmentAmount)
    : 0;
  const netSalesTotal = Math.round(report.ordersGrandTotal + safeAdjustment);
  const daysText =
    report.dayCount > 0
      ? `${report.dayCount} day${report.dayCount === 1 ? '' : 's'}`
      : '—';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const html = buildSalesSummaryHtml(orders, report, meta, settings);
    const slug =
      fromDate || toDate ? `${fromDate || 'start'}_to_${toDate || 'today'}` : 'all-dates';
    downloadTextFile(html, `devitex-sales-summary-${slug}.html`, 'text/html;charset=utf-8');
    onNotify?.('Downloaded printable Sales Summary Invoice report.', 'success');
  };

  const handleReset = () => {
    setMeta(buildDefaultMeta(settings, dateRangeLabel));
    onNotify?.('Summary report fields reset to default values.', 'info');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm print:bg-white print:p-0 print:static"
      role="dialog"
      aria-modal="true"
      aria-label="Sales Summary Invoice Report"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-white text-[#0F172A] rounded-2xl border border-[#E2E8F0] shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] print:shadow-none print:border-0 print:rounded-none print:max-h-none">
        {/* Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] print:hidden sticky top-0 z-10">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            {editing ? 'Editing Sales Summary Report' : 'Whole-Orders Sales Summary Invoice'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#475569] text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    onNotify?.('Summary report changes applied to preview.', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Done Editing
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#BFDBFE] bg-[#FAF5EE] hover:bg-[#F5EEE6] text-[#6E1020] text-xs font-semibold transition-all duration-200 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Report
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] hover:border-[#6E1020]/60 text-[#0F172A] text-xs font-medium transition-all duration-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download HTML
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs font-semibold transition-all duration-200 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sales summary invoice"
              className="p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div className="p-6 sm:p-8 space-y-6 text-sm">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/df_logo_rb_5025c004.png"
                alt={settings.storeName}
                className="w-10 h-10 object-contain"
              />
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight">
                  {settings.storeName}
                </h2>
                <p className="text-xs text-slate-600 max-w-xs">{settings.address}</p>
                {settings.gstin && (
                  <p className="text-xs font-mono-num text-slate-600">
                    GSTIN: {settings.gstin}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right space-y-0.5 text-xs">
              <p className="text-base font-semibold uppercase tracking-wide text-[#6E1020]">
                {meta.reportTitle || 'Sales Summary Invoice'}
              </p>
              <p className="text-slate-700">
                Period: <strong>{meta.periodLabel || dateRangeLabel}</strong> ({daysText})
              </p>
              <p className="text-slate-600">
                Prepared by: <strong>{meta.preparedBy || settings.storeName}</strong>
              </p>
              <p className="text-slate-500">
                Generated: {new Date().toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Inline Edit Panel (hidden on print) */}
          {editing && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3 text-xs print:hidden">
              <p className="font-semibold uppercase tracking-wide text-[#64748B]">
                Edit Summary Details & Adjustments
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[#475569] font-medium block">Report Title</span>
                  <input
                    value={meta.reportTitle}
                    onChange={(e) => setMeta((m) => ({ ...m, reportTitle: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] font-medium block">Period Subtitle / Label</span>
                  <input
                    value={meta.periodLabel}
                    onChange={(e) => setMeta((m) => ({ ...m, periodLabel: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] font-medium block">Prepared By / Manager</span>
                  <input
                    value={meta.preparedBy}
                    onChange={(e) => setMeta((m) => ({ ...m, preparedBy: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] font-medium block">Adjustment Label</span>
                  <input
                    value={meta.adjustmentLabel}
                    onChange={(e) => setMeta((m) => ({ ...m, adjustmentLabel: e.target.value }))}
                    placeholder="e.g. Offline Showroom Sales"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] font-medium block">
                    Adjustment Amount (₹, +/-)
                  </span>
                  <input
                    type="number"
                    value={meta.adjustmentAmount}
                    onChange={(e) =>
                      setMeta((m) => ({
                        ...m,
                        adjustmentAmount: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] font-mono-num"
                  />
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="text-[#475569] font-medium block">Store Remarks / Notes</span>
                <textarea
                  rows={2}
                  value={meta.remarks}
                  onChange={(e) => setMeta((m) => ({ ...m, remarks: e.target.value }))}
                  placeholder="Optional summary notes, cash handover details, or audit remarks…"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#CBD5E1]"
                />
              </label>
            </div>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-slate-500">Days Covered</p>
              <p className="font-mono-num text-lg font-bold mt-1">{daysText}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-slate-500">Total Orders</p>
              <p className="font-mono-num text-lg font-bold mt-1">{report.orderCount}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <p className="text-slate-500">Total Units Sold</p>
              <p className="font-mono-num text-lg font-bold mt-1">{report.totalUnitsSold}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-[#BFDBFE] bg-[#FAF5EE]">
              <p className="text-[#6E1020] font-medium">Net Sales Total</p>
              <p className="font-mono-num text-lg font-bold text-[#6E1020] mt-1">
                {formatINR(netSalesTotal)}
              </p>
            </div>
          </div>

          {/* Payment Method & Status Breakdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 font-semibold uppercase tracking-wide text-slate-600 text-[11px]">
                Payment Method Breakdown
              </div>
              <table className="w-full text-left">
                <thead className="text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 font-medium">Method</th>
                    <th className="py-2 px-3 font-medium text-right">Orders</th>
                    <th className="py-2 px-3 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.methodBreakdown.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 px-3 font-medium">{row.label}</td>
                      <td className="py-2 px-3 font-mono-num text-right text-slate-600">
                        {row.count}
                      </td>
                      <td className="py-2 px-3 font-mono-num text-right font-semibold">
                        {formatINR(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 font-semibold uppercase tracking-wide text-slate-600 text-[11px]">
                Payment Status Breakdown
              </div>
              <table className="w-full text-left">
                <thead className="text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 px-3 font-medium text-right">Orders</th>
                    <th className="py-2 px-3 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.statusBreakdown.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2 px-3 font-medium">{row.label}</td>
                      <td className="py-2 px-3 font-mono-num text-right text-slate-600">
                        {row.count}
                      </td>
                      <td className="py-2 px-3 font-mono-num text-right font-semibold">
                        {formatINR(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Itemized Orders Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Itemized Orders in Period ({orders.length})
              </h3>
              {onOpenOrderInvoice && orders.length > 0 && (
                <span className="text-[11px] text-slate-500 print:hidden">
                  Click an Order # to inspect or edit that invoice
                </span>
              )}
            </div>
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Order #</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Customer</th>
                    <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                    <th className="py-2.5 px-3 font-medium">Payment</th>
                    <th className="py-2.5 px-3 font-medium">Txn Ref</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 px-3 text-center text-slate-500">
                        No orders found in the selected date range.
                      </td>
                    </tr>
                  ) : (
                    orders.map((ord) => {
                      const qty = ord.items.reduce(
                        (s, it) => s + (Number(it.qty) || 0),
                        0
                      );
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 font-mono-num font-semibold whitespace-nowrap">
                            {onOpenOrderInvoice ? (
                              <button
                                type="button"
                                onClick={() => onOpenOrderInvoice(ord)}
                                className="text-[#6E1020] hover:underline cursor-pointer"
                              >
                                {ord.orderNumber}
                              </button>
                            ) : (
                              ord.orderNumber
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                            {toLocalDateKey(ord.createdAt)}
                          </td>
                          <td className="py-2 px-3">
                            <p className="font-medium leading-tight">{ord.customerName}</p>
                            <p className="font-mono-num text-[11px] text-slate-500">
                              {ord.customerPhone}
                            </p>
                          </td>
                          <td className="py-2 px-3 font-mono-num text-right">{qty}</td>
                          <td className="py-2 px-3 whitespace-nowrap text-slate-700">
                            {formatPaymentMethodLabel(ord.paymentMethod)} ·{' '}
                            {formatPaymentStatusLabel(ord.paymentStatus)}
                          </td>
                          <td className="py-2 px-3 font-mono-num text-slate-500 whitespace-nowrap">
                            {ord.paymentRef || '—'}
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                            {ORDER_STATUS_LABELS[ord.status] || ord.status}
                          </td>
                          <td className="py-2 px-3 font-mono-num text-right font-semibold whitespace-nowrap">
                            {formatINR(ord.total)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Box */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div className="flex-1 w-full">
              {meta.remarks.trim() && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <p className="font-semibold uppercase text-[10px] tracking-wide text-slate-500">
                    Remarks / Notes
                  </p>
                  <p className="whitespace-pre-line">{meta.remarks}</p>
                </div>
              )}
            </div>
            <div className="w-full md:w-80 space-y-1.5 text-xs p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-600">Gross Subtotal</span>
                <span className="font-mono-num">{formatINR(report.grossSubtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Total Discounts</span>
                <span className="font-mono-num">
                  {report.totalDiscount > 0 ? `-${formatINR(report.totalDiscount)}` : '₹0'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total GST</span>
                <span className="font-mono-num">{formatINR(report.totalGst)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Delivery Fees</span>
                <span className="font-mono-num">{formatINR(report.totalDelivery)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 font-medium">
                <span className="text-slate-700">Orders Grand Total</span>
                <span className="font-mono-num">{formatINR(report.ordersGrandTotal)}</span>
              </div>
              {safeAdjustment !== 0 && (
                <div className="flex justify-between text-[#6E1020] font-medium">
                  <span className="truncate pr-2">
                    {meta.adjustmentLabel || 'Adjustment'}
                  </span>
                  <span className="font-mono-num shrink-0">
                    {safeAdjustment > 0 ? '+' : ''}
                    {formatINR(safeAdjustment)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold">
                <span>Net Sales Summary</span>
                <span className="font-mono-num">{formatINR(netSalesTotal)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 text-center pt-4 border-t border-slate-100">
            Summary invoice generated by {settings.storeName}. All amounts in Indian Rupees (INR).
          </p>
        </div>
      </div>
    </div>
  );
}
