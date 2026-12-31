import { useMemo, useState } from 'react';
import {
  Calendar,
  FileDown,
  MapPin,
  TrendingUp,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AdminCostRecord,
  ExpenseRecord,
  OrderRecord,
  PosBillRecord,
  StoreSettings,
} from '../types';
import { formatINR } from '../utils/commerce';
import {
  buildSalesDetailsInvoiceHtml,
  computeSalesProfitReport,
  formatReadableDate,
  getCurrentMonthKey,
  getTodayDateKey,
  type SalesPeriodMode,
  type SalesSourceFilter,
} from '../utils/salesReport';

interface AdminSalesReportPanelProps {
  orders: OrderRecord[];
  posBills: PosBillRecord[];
  adminCosts: Record<string, AdminCostRecord>;
  expenses: ExpenseRecord[];
  settings: StoreSettings;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type TableViewMode = 'daily' | 'orders' | 'locations';

export function AdminSalesReportPanel({
  orders,
  posBills,
  adminCosts,
  expenses,
  settings,
  onNotify,
}: AdminSalesReportPanelProps) {
  const [mode, setMode] = useState<SalesPeriodMode>('monthly');
  const [date, setDate] = useState<string>(() => getTodayDateKey());
  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [fromDate, setFromDate] = useState<string>(() => `${getCurrentMonthKey()}-01`);
  const [toDate, setToDate] = useState<string>(() => getTodayDateKey());
  const [source, setSource] = useState<SalesSourceFilter>('all');
  const [tableView, setTableView] = useState<TableViewMode>('daily');

  const report = useMemo(
    () =>
      computeSalesProfitReport({
        orders,
        posBills,
        adminCosts,
        expenses,
        filter: { mode, date, month, fromDate, toDate, source },
      }),
    [orders, posBills, adminCosts, expenses, mode, date, month, fromDate, toDate, source]
  );

  const activeTableView: TableViewMode =
    mode === 'daily' && tableView === 'daily' ? 'orders' : tableView;

  const handleDownloadInvoice = () => {
    const html = buildSalesDetailsInvoiceHtml(report, settings);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const periodSlug =
      report.filter.mode === 'daily'
        ? date
        : report.filter.mode === 'monthly'
        ? month
        : report.filter.mode === 'range'
        ? `${fromDate || 'start'}-to-${toDate || 'end'}`
        : 'all-time';
    a.download = `devitex-sales-details-invoice-${periodSlug}.html`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Sales Details invoice downloaded. Open it to print or save as PDF.', 'success');
  };

  const chartData = useMemo(
    () =>
      report.dailyBuckets.map((b) => ({
        label: b.shortLabel,
        'Product Sales': Math.round(b.netProductSales),
        'Shipment Charge': Math.round(b.shippingCharge),
      })),
    [report.dailyBuckets]
  );

  const handleQuickDrillDate = (dateKey: string) => {
    setDate(dateKey);
    setMode('daily');
    setTableView('orders');
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#60A5FA]">
              <TrendingUp className="w-4 h-4" />
              Sales Details
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
              {report.periodLabel}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
              {report.orderCount} active {report.orderCount === 1 ? 'sale' : 'sales'} ({report.onlineOrderCount} online · {report.posBillCount} POS) · {report.totalUnits} pcs sold
              {report.excludedCount > 0 && ` · ${report.excludedCount} cancelled/refunded excluded`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={report.orderCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0F172A] dark:bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#3B82F6] disabled:opacity-40 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download Invoice
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          {/* Period Mode Segmented Switch */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B]">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'range', label: 'Date Range' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === opt.id
                    ? 'bg-[#0F172A] text-white dark:bg-[#2563EB]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Dynamic Date Picker */}
          <div className="flex flex-wrap items-center gap-2.5">
            {mode === 'daily' && (
              <label className="inline-flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg font-mono-num text-xs bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </label>
            )}

            {mode === 'monthly' && (
              <label className="inline-flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="px-3 py-1.5 rounded-lg font-mono-num text-xs bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </label>
            )}

            {mode === 'range' && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                <input
                  type="date"
                  aria-label="From date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg font-mono-num text-xs bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]"
                />
                <span>to</span>
                <input
                  type="date"
                  aria-label="To date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg font-mono-num text-xs bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            )}

            {/* Source Filter */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'online', label: 'Online' },
                  { id: 'pos', label: 'POS' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSource(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    source === opt.id
                      ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Clean Sales Details KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Product Sales
          </p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
            {formatINR(report.netProductSales)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {report.totalDiscount > 0
              ? `${formatINR(report.grossProductSales)} − ${formatINR(report.totalDiscount)} disc.`
              : `${report.totalUnits} items sold`}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/15">
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] inline-flex items-center gap-1">
            <Truck className="w-3.5 h-3.5" />
            Shipment Charge
          </p>
          <p className="font-mono-num text-2xl font-semibold text-[#1D4ED8] dark:text-[#93C5FD] mt-1.5">
            {formatINR(report.totalShipping)}
          </p>
          <p className="text-[11px] text-[#3B82F6] dark:text-[#60A5FA] mt-1">
            Location-based delivery fees
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            GST Collected
          </p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
            {formatINR(report.totalGst)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {report.orderCount} active {report.orderCount === 1 ? 'bill' : 'bills'} · {report.totalUnits} qty
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/25">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Total Paid
          </p>
          <p className="font-mono-num text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatINR(report.totalReceived)}
          </p>
          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-1 tabular-nums">
            Sales + Shipment + GST
          </p>
        </div>
      </div>

      {/* Visual Chart (shown for multi-day periods with data) */}
      {mode !== 'daily' && chartData.length > 0 && (
        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Daily Product Sales &amp; Shipment Charge
            </h3>
            <span className="text-[11px] text-[#64748B]">Click a date row below to inspect its orders</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.45} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value) || 0)}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Product Sales" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Shipment Charge" fill="#60A5FA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Breakdown Table with clean view switcher */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#020617]">
            {mode !== 'daily' && (
              <button
                type="button"
                onClick={() => setTableView('daily')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeTableView === 'daily'
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Date-wise ({report.dailyBuckets.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setTableView('orders')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                activeTableView === 'orders'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Order-wise ({report.entries.length})
            </button>
            <button
              type="button"
              onClick={() => setTableView('locations')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                activeTableView === 'locations'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <MapPin className="w-3 h-3" />
              By Location ({report.locationBuckets.length})
            </button>
          </div>
          <span className="text-[11px] font-mono-num text-[#64748B]">
            Total Paid: {formatINR(report.totalReceived)}
          </span>
        </div>

        {/* Date-wise Table */}
        {activeTableView === 'daily' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#020617] text-[#64748B] dark:text-[#94A3B8] text-left">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Orders</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Product Sales</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Shipment</th>
                  <th className="py-2.5 px-3 font-semibold text-right">GST</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Total Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
                {report.dailyBuckets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748B]">
                      No sales recorded in {report.periodLabel}.
                    </td>
                  </tr>
                ) : (
                  report.dailyBuckets.map((row) => (
                    <tr
                      key={row.dateKey}
                      onClick={() => handleQuickDrillDate(row.dateKey)}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatReadableDate(row.dateKey)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right">{row.orderCount}</td>
                      <td className="py-2.5 px-3 font-mono-num text-right">{row.units}</td>
                      <td className="py-2.5 px-3 font-mono-num text-right font-medium">
                        {formatINR(row.netProductSales)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#1D4ED8] dark:text-[#60A5FA]">
                        {formatINR(row.shippingCharge)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#64748B]">
                        {row.gstAmount > 0 ? formatINR(row.gstAmount) : '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-right font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(row.totalReceived)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Order-wise Table */}
        {activeTableView === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#020617] text-[#64748B] dark:text-[#94A3B8] text-left">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Order / Bill</th>
                  <th className="py-2.5 px-3 font-semibold">Customer &amp; Location</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Product Sales</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Discount</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Shipment</th>
                  <th className="py-2.5 px-3 font-semibold text-right">GST</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total Paid</th>
                  <th className="py-2.5 px-4 font-semibold">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
                {report.entries.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#64748B]">
                      No orders or bills found for {report.periodLabel}.
                    </td>
                  </tr>
                ) : (
                  report.entries.map((e) => (
                    <tr key={e.id} className="hover:bg-[#F8FAFC]/80 dark:hover:bg-[#1E293B]/40">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <p className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {e.refNumber}
                        </p>
                        <p className="text-[10px] text-[#94A3B8] font-mono-num">
                          {e.source === 'online' ? 'Online' : 'POS'} · {formatReadableDate(e.dateKey)}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                          {e.customerLabel}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {e.locationLabel}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right">{e.units}</td>
                      <td className="py-2.5 px-3 font-mono-num text-right font-medium">
                        {formatINR(e.netProductSales)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#64748B]">
                        {e.discount > 0 ? formatINR(e.discount) : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#1D4ED8] dark:text-[#60A5FA]">
                        {e.shippingCharge > 0 ? formatINR(e.shippingCharge) : e.source === 'online' ? 'Free' : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#64748B]">
                        {e.gstAmount > 0 ? formatINR(e.gstAmount) : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(e.totalReceived)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-[#475569] dark:text-[#94A3B8]">
                        {e.paymentStatusLabel}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Location-wise Shipment Table */}
        {activeTableView === 'locations' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] dark:bg-[#020617] text-[#64748B] dark:text-[#94A3B8] text-left">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Delivery Zone</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Orders</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Free Shipping</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Product Sales</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Total Shipment Charged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
                {report.locationBuckets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#64748B]">
                      No location data for {report.periodLabel}.
                    </td>
                  </tr>
                ) : (
                  report.locationBuckets.map((z) => (
                    <tr key={z.zoneId} className="hover:bg-[#F8FAFC]/80 dark:hover:bg-[#1E293B]/40">
                      <td className="py-2.5 px-4 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {z.zoneLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right">{z.orderCount}</td>
                      <td className="py-2.5 px-3 font-mono-num text-right text-[#64748B]">
                        {z.freeShippingOrders}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-right font-medium">
                        {formatINR(z.productSales)}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-right font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        {formatINR(z.shippingCharge)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
