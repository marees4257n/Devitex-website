import { useMemo, useState } from 'react';
import { PremiumSelect } from './PremiumSelect';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Mail,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { SalesSummaryInvoiceModal } from './SalesSummaryInvoiceModal';
import type { OrderRecord, OrderStatus, PaymentStatus, StoreSettings, UserProfile } from '../types';
import {
  ALL_ORDER_STATUSES,
  buildBulkInvoicesHtml,
  computeItemPaymentBreakdown,
  downloadTextFile,
  filterOrdersByDateRange,
  formatINR,
  formatPaymentMethodLabel,
  formatPaymentVerificationLabel,
  generateInvoicesCsv,
  isReturnOrder,
  ORDER_STATUS_LABELS,
  PAYMENT_VERIFICATION_NOTES,
  toLocalDateKey,
} from '../utils/commerce';

interface AdminOrdersReturnsPanelProps {
  mode: 'orders' | 'returns';
  orders: OrderRecord[];
  customers?: UserProfile[];
  posBillsCount?: number;
  settings: StoreSettings;
  onUpdateOrder: (
    order: OrderRecord,
    status: OrderStatus,
    options?: { note?: string; paymentStatus?: OrderRecord['paymentStatus']; courierPartner?: string; trackingNumber?: string }
  ) => Promise<void>;
  onDeleteOrder?: (order: OrderRecord) => Promise<void>;
  onEraseAllOrdersAndInvoices?: () => Promise<void>;
  onOpenInvoice: (order: OrderRecord) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type OrderFilter = 'all' | 'pending' | 'delivered' | 'cancelled' | 'returns';
type ReturnFilter = 'all' | 'return_requested' | 'return_approved' | 'refund_initiated' | 'refunded';

function getPresetRange(preset: 'today' | '7d' | 'month' | 'all'): { from: string; to: string } {
  const now = new Date();
  const to = toLocalDateKey(now);
  if (preset === 'all') return { from: '', to: '' };
  if (preset === 'today') return { from: to, to };
  if (preset === '7d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { from: toLocalDateKey(start), to };
  }
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: toLocalDateKey(monthStart), to };
}

export function AdminOrdersReturnsPanel({
  mode,
  orders,
  customers = [],
  posBillsCount = 0,
  settings,
  onUpdateOrder,
  onDeleteOrder,
  onEraseAllOrdersAndInvoices,
  onOpenInvoice,
  onNotify,
}: AdminOrdersReturnsPanelProps) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [returnFilter, setReturnFilter] = useState<ReturnFilter>('all');
  const [courierDrafts, setCourierDrafts] = useState<Record<string, { partner: string; tracking: string }>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [showSummaryInvoice, setShowSummaryInvoice] = useState(false);
  const [confirmEraseAll, setConfirmEraseAll] = useState(false);
  const [erasingAll, setErasingAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const customerMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const c of customers) {
      if (c.userId) map.set(c.userId, c);
    }
    return map;
  }, [customers]);

  const baseList = useMemo(
    () => (mode === 'returns' ? orders.filter(isReturnOrder) : orders),
    [mode, orders]
  );

  const dateFiltered = useMemo(
    () => filterOrdersByDateRange(baseList, fromDate, toDate),
    [baseList, fromDate, toDate]
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dateFiltered.filter((o) => {
      if (mode === 'orders') {
        if (orderFilter === 'returns' && !isReturnOrder(o)) return false;
        if (orderFilter === 'cancelled' && o.status !== 'cancelled') return false;
        if (orderFilter === 'delivered' && o.status !== 'delivered') return false;
        if (
          orderFilter === 'pending' &&
          !['placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(o.status)
        ) {
          return false;
        }
      } else {
        if (returnFilter !== 'all' && o.status !== returnFilter) return false;
      }

      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        (o.paymentRef || '').toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q) || it.barcode.toLowerCase().includes(q))
      );
    });
  }, [dateFiltered, mode, orderFilter, returnFilter, search]);

  const summary = useMemo(() => {
    const paid = filteredOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((s, o) => s + o.total, 0);
    const due = filteredOrders
      .filter((o) => o.paymentStatus === 'cod_due' || o.paymentStatus === 'pending')
      .reduce((s, o) => s + o.total, 0);
    const refunded = filteredOrders
      .filter((o) => o.paymentStatus === 'refunded' || o.status === 'refunded')
      .reduce((s, o) => s + o.total, 0);
    const requestedCount = baseList.filter((o) => o.status === 'return_requested').length;
    const activeReturnsCount = baseList.filter((o) =>
      ['return_approved', 'refund_initiated'].includes(o.status)
    ).length;
    return {
      count: filteredOrders.length,
      paid: Math.round(paid),
      due: Math.round(due),
      refunded: Math.round(refunded),
      requestedCount,
      activeReturnsCount,
    };
  }, [filteredOrders, baseList]);

  const dateRangeLabel =
    fromDate && toDate
      ? `${fromDate} to ${toDate}`
      : fromDate
      ? `From ${fromDate}`
      : toDate
      ? `Up to ${toDate}`
      : 'All Dates';

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) {
      onNotify('No orders in the selected date range to export.', 'error');
      return;
    }
    const csv = generateInvoicesCsv(filteredOrders, settings);
    const slug = fromDate || toDate ? `${fromDate || 'start'}_to_${toDate || 'today'}` : 'all';
    downloadTextFile(csv, `devitex-invoices-${slug}.csv`, 'text/csv;charset=utf-8');
    onNotify(`Downloaded CSV payment ledger for ${filteredOrders.length} order(s).`, 'success');
  };

  const handleExportHtmlInvoices = () => {
    if (filteredOrders.length === 0) {
      onNotify('No invoices in the selected date range to download.', 'error');
      return;
    }
    const html = buildBulkInvoicesHtml(filteredOrders, settings, dateRangeLabel);
    const slug = fromDate || toDate ? `${fromDate || 'start'}_to_${toDate || 'today'}` : 'all';
    downloadTextFile(html, `devitex-invoices-${slug}.html`, 'text/html;charset=utf-8');
    onNotify(`Downloaded ${filteredOrders.length} printable invoice(s). Open file & print as PDF.`, 'success');
  };

  const applyPreset = (preset: 'today' | '7d' | 'month' | 'all') => {
    const { from, to } = getPresetRange(preset);
    setFromDate(from);
    setToDate(to);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      {mode === 'orders' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Filtered Invoices</p>
            <p className="font-mono-num text-xl font-semibold mt-1">{summary.count}</p>
            <p className="text-[11px] text-[#B8A2A6] mt-0.5 truncate">{dateRangeLabel}</p>
          </div>
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Paid Revenue</p>
            <p className="font-mono-num text-xl font-semibold mt-1 text-emerald-700 dark:text-emerald-400">
              {formatINR(summary.paid)}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Pending Payment</p>
            <p className="font-mono-num text-xl font-semibold mt-1 text-amber-600">
              {formatINR(summary.due)}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Refunded</p>
            <p className="font-mono-num text-xl font-semibold mt-1 text-[#3B2228] dark:text-[#D8C8B8]">
              {formatINR(summary.refunded)}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Total Return Orders</p>
            <p className="font-mono-num text-xl font-semibold mt-1">{baseList.length}</p>
          </div>
          <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20">
            <p className="text-amber-800 dark:text-amber-300">Action Needed</p>
            <p className="font-mono-num text-xl font-semibold mt-1 text-amber-700 dark:text-amber-400">
              {summary.requestedCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Approved / Refunding</p>
            <p className="font-mono-num text-xl font-semibold mt-1 text-[#6E1020] dark:text-[#DFB15B]">
              {summary.activeReturnsCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
            <p className="text-[#6C5A5E]">Refunded Value</p>
            <p className="font-mono-num text-xl font-semibold mt-1">{formatINR(summary.refunded)}</p>
          </div>
        </div>
      )}

      {/* Date-wise Filter & Bulk Invoice Export Bar */}
      <div className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#3B2228] dark:text-[#D8C8B8]">
              <Calendar className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B]" />
              Date Filter
            </span>
            <input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] font-mono-num"
            />
            <span className="text-[#B8A2A6]">to</span>
            <input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] font-mono-num"
            />
            <div className="flex items-center gap-1 flex-wrap">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: 'Last 7 Days' },
                  { id: 'month', label: 'This Month' },
                  { id: 'all', label: 'All Dates' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="px-2.5 py-1 rounded-md border border-[#EAE1D6] dark:border-[#3B2228] hover:bg-[#F3ECE2] dark:hover:bg-[#2E1A1E] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {mode === 'orders' && (
              <button
                type="button"
                onClick={() => setShowSummaryInvoice(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#BFDBFE] bg-[#FAF5EE] dark:bg-[#3B0A13]/40 dark:border-[#9E2438]/60 text-[#6E1020] dark:text-[#C4933F] hover:bg-[#F5EEE6] dark:hover:bg-[#3B0A13]/60 font-semibold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Sales Summary Invoice
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#100608] hover:bg-[#FAF7F2] dark:hover:bg-[#2E1A1E] font-medium cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Export CSV Ledger
            </button>
            <button
              type="button"
              onClick={handleExportHtmlInvoices}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Invoices ({filteredOrders.length})
            </button>
            {mode === 'orders' && onEraseAllOrdersAndInvoices && (orders.length > 0 || posBillsCount > 0) && (
              <button
                type="button"
                onClick={() => setConfirmEraseAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset All Orders &amp; Invoices
              </button>
            )}
          </div>
        </div>

        {confirmEraseAll && mode === 'orders' && onEraseAllOrdersAndInvoices && (
          <div className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/90 dark:bg-rose-950/40 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2 text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                <strong>Fresh Store Reset:</strong> Permanently erase{' '}
                <span className="font-mono-num font-bold">{orders.length}</span> order(s) and{' '}
                <span className="font-mono-num font-bold">{posBillsCount}</span> showroom bill/invoice(s)?
                Products, categories, and customer accounts will stay untouched.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={erasingAll}
                onClick={() => setConfirmEraseAll(false)}
                className="px-3 py-1.5 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] text-[#3B2228] dark:text-[#EAE1D6] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={erasingAll}
                onClick={async () => {
                  setErasingAll(true);
                  try {
                    await onEraseAllOrdersAndInvoices();
                    setConfirmEraseAll(false);
                  } finally {
                    setErasingAll(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                {erasingAll ? 'Erasing…' : 'Yes, Erase Everything'}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F3ECE2] dark:border-[#2E1A1E]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {mode === 'orders'
              ? (['all', 'pending', 'delivered', 'cancelled', 'returns'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOrderFilter(f)}
                    className={`px-3 py-1.5 rounded-lg capitalize font-medium cursor-pointer ${
                      orderFilter === f
                        ? 'bg-[#1B0C0F] dark:bg-[#9E2438] text-white'
                        : 'bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#544045] dark:text-[#D8C8B8]'
                    }`}
                  >
                    {f === 'returns' ? 'Returns & Refunds' : f}
                  </button>
                ))
              : (
                  [
                    { id: 'all', label: 'All Returns' },
                    { id: 'return_requested', label: 'Requested' },
                    { id: 'return_approved', label: 'Approved' },
                    { id: 'refund_initiated', label: 'Refund Initiated' },
                    { id: 'refunded', label: 'Refunded' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReturnFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                      returnFilter === f.id
                        ? 'bg-[#1B0C0F] dark:bg-[#9E2438] text-white'
                        : 'bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#544045] dark:text-[#D8C8B8]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, phone, barcode, ref…"
            className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] w-full sm:w-64"
          />
        </div>
      </div>

      {/* Orders / Returns Cards */}
      {filteredOrders.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-2">
          <RotateCcw className="w-6 h-6 text-[#B8A2A6] mx-auto" />
          <p className="text-sm font-medium text-[#3B2228] dark:text-[#D8C8B8]">
            {mode === 'returns'
              ? 'No return or exchange requests found.'
              : orders.length === 0
              ? 'No orders yet — your store is fresh and ready for new orders!'
              : 'No orders match this date/status filter.'}
          </p>
          {(fromDate || toDate || search) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSearch('');
              }}
              className="text-xs font-medium text-[#6E1020] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        filteredOrders.map((order) => {
          const cd = courierDrafts[order.id] || {
            partner: order.courierPartner || '',
            tracking: order.trackingNumber || '',
          };
          const noteDraft = noteDrafts[order.id] ?? order.trackingNote ?? '';
          const itemRows = computeItemPaymentBreakdown(order);
          const showItems = expandedItems[order.id] ?? true;

          return (
            <article
              key={order.id}
              className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] shadow-xs space-y-4"
            >
              <div className="space-y-4">
                {/* Customer Profile Name & Primary Actions */}
                {(() => {
                  const isGuest = !order.userId || order.userId.startsWith('guest');
                  const matchedProfile = !isGuest ? customerMap.get(order.userId) : undefined;
                  const profileName = matchedProfile?.displayName || order.customerName || 'Guest Customer';
                  const profileEmail = matchedProfile?.email || order.customerEmail || '';
                  const profilePhone = order.customerPhone || matchedProfile?.phone || '—';
                  const initials =
                    profileName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || '')
                      .join('') || 'G';
                  return (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {matchedProfile?.photoUrl ? (
                      <img
                        src={matchedProfile.photoUrl}
                        alt={profileName}
                        className="w-11 h-11 rounded-full object-cover border border-[#BFDBFE] dark:border-[#520B17] shrink-0 mt-0.5"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#F5EEE6] dark:bg-[#3B0A13]/50 text-[#6E1020] dark:text-[#C4933F] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[#1B0C0F] dark:text-[#FAF7F2] leading-tight">
                          {profileName}
                        </h3>
                        {matchedProfile?.verifiedByAdmin && (
                          <span title="Verified Customer" className="text-[#6E1020] dark:text-[#DFB15B]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF5EE] dark:bg-[#3B0A13]/30 border border-[#BFDBFE] dark:border-[#520B17] text-[#6E1020] dark:text-[#C4933F]">
                          <User className="w-3 h-3" />
                          {!isGuest ? 'Customer Profile' : 'Guest Order'}
                        </span>
                        {matchedProfile && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#544045] dark:text-[#D8C8B8]">
                            {matchedProfile.loyaltyPoints || 0} pts
                          </span>
                        )}
                        {mode === 'returns' && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 capitalize">
                            {order.returnType || 'return'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#544045] dark:text-[#B8A2A6]">
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Phone className="w-3 h-3 text-[#6C5A5E]" />
                          {profilePhone}
                        </span>
                        {profileEmail && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[240px]">
                            <Mail className="w-3 h-3 text-[#6C5A5E]" />
                            {profileEmail}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#6C5A5E]" />
                          {order.shippingAddress ? `${order.shippingAddress}, ` : ''}
                          {order.city}
                          {order.district && order.district !== order.city ? `, ${order.district}` : ''}
                          {order.pincode ? ` - ${order.pincode}` : ''}
                        </span>
                      </div>
                      {matchedProfile?.displayName &&
                        order.customerName &&
                        matchedProfile.displayName.trim().toLowerCase() !== order.customerName.trim().toLowerCase() && (
                          <p className="text-[11px] text-[#6C5A5E]">
                            Recipient name on invoice: <span className="font-medium text-[#3B2228] dark:text-[#D8C8B8]">{order.customerName}</span>
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#2E1A1E] hover:border-[#6E1020] hover:text-[#6E1020] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      View Invoice
                    </button>
                    <PremiumSelect<PaymentStatus>
                      ariaLabel={`Payment verification status for ${order.orderNumber}`}
                      value={order.paymentStatus === 'cod_due' ? 'pending' : order.paymentStatus}
                      align="right"
                      size="sm"
                      onChange={(nextPay) => {
                        onUpdateOrder(order, order.status, {
                          paymentStatus: nextPay,
                          note:
                            PAYMENT_VERIFICATION_NOTES[
                              nextPay === 'cod_due' ? 'pending' : nextPay
                            ],
                          courierPartner: cd.partner,
                          trackingNumber: cd.tracking,
                        });
                      }}
                      options={[
                        { value: 'paid', label: 'Completed' },
                        { value: 'pending', label: 'Processing' },
                        { value: 'failed', label: 'Payment Not Received' },
                        ...(order.paymentStatus === 'refunded'
                          ? [{ value: 'refunded' as PaymentStatus, label: 'Refunded' }]
                          : []),
                      ]}
                    />
                    <PremiumSelect<OrderStatus>
                      ariaLabel={`Order status for ${order.orderNumber}`}
                      value={order.status}
                      align="right"
                      size="sm"
                      onChange={(next) => {
                        const nextPayStatus =
                          next === 'refunded'
                            ? 'refunded'
                            : next === 'delivered'
                            ? 'paid'
                            : order.paymentStatus;
                        onUpdateOrder(order, next, {
                          paymentStatus: nextPayStatus,
                          courierPartner: cd.partner,
                          trackingNumber: cd.tracking,
                        });
                      }}
                      options={ALL_ORDER_STATUSES.map((st) => ({
                        value: st,
                        label: ORDER_STATUS_LABELS[st],
                      }))}
                    />
                    {onDeleteOrder && (
                      confirmDeleteId === order.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteOrder(order);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] text-[11px] font-medium cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(order.id)}
                          aria-label={`Delete order ${order.orderNumber}`}
                          title="Delete order & invoice"
                          className="p-2 rounded-lg border border-[#EAE1D6] dark:border-[#3B2228] text-[#B8A2A6] hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>
                  );
                })()}

                {/* Structured Order, Date, Payment & Total Tiles */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#100608]/60 border border-[#EAE1D6] dark:border-[#2E1A1E] space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6C5A5E]">
                      Order / Invoice
                    </p>
                    <p className="font-mono-num font-semibold text-[#1B0C0F] dark:text-[#FAF7F2]">
                      {order.orderNumber}
                    </p>
                    <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAE1D6]/70 dark:bg-[#2E1A1E] text-[#3B2228] dark:text-[#D8C8B8]">
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#100608]/60 border border-[#EAE1D6] dark:border-[#2E1A1E] space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6C5A5E]">
                      Placed On
                    </p>
                    <p className="font-medium text-[#1B0C0F] dark:text-[#FAF7F2]">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#6C5A5E]">
                      {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#100608]/60 border border-[#EAE1D6] dark:border-[#2E1A1E] space-y-1">
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6C5A5E]">
                      <CreditCard className="w-3 h-3" />
                      Payment
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-[#1B0C0F] dark:text-[#FAF7F2]">
                        {formatPaymentMethodLabel(order.paymentMethod)}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                            : order.paymentStatus === 'refunded'
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400'
                            : order.paymentStatus === 'failed'
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {formatPaymentVerificationLabel(order.paymentStatus)}
                      </span>
                    </div>
                    {order.paymentRef && (
                      <p className="font-mono-num text-[11px] text-[#6C5A5E] truncate">
                        Ref: {order.paymentRef}
                      </p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EE]/65 dark:bg-[#3B0A13]/20 border border-[#BFDBFE]/80 dark:border-[#520B17]/60 flex flex-col justify-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6E1020] dark:text-[#C4933F]">
                      Grand Total
                    </p>
                    <p className="font-mono-num text-lg font-bold text-[#1B0C0F] dark:text-white mt-0.5">
                      {formatINR(order.total)}
                    </p>
                    <p className="text-[11px] text-[#544045] dark:text-[#B8A2A6]">
                      {itemRows.length} item{itemRows.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Return Details Box */}
              {(order.returnReason || mode === 'returns') && (
                <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs space-y-1">
                  <p className="font-semibold text-amber-900 dark:text-amber-300">
                    Customer {(order.returnType || 'return') === 'exchange' ? 'Exchange' : 'Return'} Reason:{' '}
                    <span className="font-normal">{order.returnReason || 'No reason provided'}</span>
                  </p>
                  {order.trackingNote && (
                    <p className="text-amber-800 dark:text-amber-400">Note: {order.trackingNote}</p>
                  )}
                </div>
              )}

              {/* Per-Product Payment Details Table */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedItems((prev) => ({ ...prev, [order.id]: !showItems }))
                  }
                  className="text-[11px] font-semibold uppercase tracking-wide text-[#6C5A5E] hover:text-[#1B0C0F] dark:hover:text-[#EAE1D6] cursor-pointer"
                >
                  {showItems ? 'Hide' : 'Show'} Product Payment Details ({itemRows.length} item{itemRows.length === 1 ? '' : 's'})
                </button>
                {showItems && (
                  <div className="overflow-x-auto rounded-lg border border-[#EAE1D6] dark:border-[#2E1A1E]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF7F2] dark:bg-[#100608] text-[#6C5A5E] border-b border-[#EAE1D6] dark:border-[#2E1A1E]">
                        <tr>
                          <th className="py-2 px-3 font-medium">Barcode</th>
                          <th className="py-2 px-3 font-medium">Product</th>
                          <th className="py-2 px-3 font-medium text-right">Qty</th>
                          <th className="py-2 px-3 font-medium text-right">Rate</th>
                          <th className="py-2 px-3 font-medium text-right">Discount</th>
                          <th className="py-2 px-3 font-medium text-right">GST</th>
                          <th className="py-2 px-3 font-medium text-right">Payable</th>
                          <th className="py-2 px-3 font-medium">Payment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3ECE2] dark:divide-[#2E1A1E]">
                        {itemRows.map((row, idx) => (
                          <tr key={`${row.barcode}_${idx}`}>
                            <td className="py-2 px-3 font-mono-num text-[#6C5A5E]">{row.barcode}</td>
                            <td className="py-2 px-3 font-medium">
                              <span>{row.name}</span>
                              {row.selectedColor && (
                                <span className="inline-flex items-center gap-1 ml-1.5 text-[10px] font-medium text-[#3B2228] dark:text-[#EAE1D6] bg-[#F3ECE2] dark:bg-[#2E1A1E] px-1.5 py-0.5 rounded-full">
                                  <span
                                    className="w-2 h-2 rounded-full border border-black/20"
                                    style={{ backgroundColor: row.selectedColorHex || '#6E1020' }}
                                  />
                                  {row.selectedColor}
                                </span>
                              )}
                              {row.selectedSize && (
                                <span className="inline-flex items-center ml-1.5 text-[10px] font-mono-num font-semibold text-[#6E1020] dark:text-[#C4933F] bg-[#FAF5EE] dark:bg-[#3B0A13]/40 px-1.5 py-0.5 rounded-full">
                                  Size: {row.selectedSize}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right">{row.qty}</td>
                            <td className="py-2 px-3 font-mono-num text-right">{formatINR(row.unitPrice)}</td>
                            <td className="py-2 px-3 font-mono-num text-right text-emerald-700 dark:text-emerald-400">
                              {row.discountShare > 0 ? `-${formatINR(row.discountShare)}` : '—'}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right">
                              {row.gstShare > 0 ? formatINR(row.gstShare) : '—'}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right font-semibold">
                              {formatINR(row.payableAmount)}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap text-[#544045] dark:text-[#B8A2A6]">
                              {row.paymentMethodLabel} · {row.paymentStatusLabel}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Action Controls: Return Workflow OR Courier/AWB */}
              {mode === 'returns' ? (
                <div className="pt-3 border-t border-[#F3ECE2] dark:border-[#2E1A1E] space-y-2.5 text-xs">
                  <input
                    value={noteDraft}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                    }
                    placeholder="Admin return note / pickup date / refund transaction ID…"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateOrder(order, 'return_approved', {
                          note: noteDraft.trim() || 'Return approved. Pickup instructions shared.',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white font-medium cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Return
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateOrder(order, 'refund_initiated', {
                          note: noteDraft.trim() || 'Refund initiated to original payment mode.',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium cursor-pointer"
                    >
                      Initiate Refund
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateOrder(order, 'refunded', {
                          note: noteDraft.trim() || 'Refund completed to original payment mode.',
                          paymentStatus: 'refunded',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-medium cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateOrder(order, 'delivered', {
                          note: noteDraft.trim() || 'Return request reviewed and closed by store admin.',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject / Close
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#F3ECE2] dark:border-[#2E1A1E] text-xs">
                  <input
                    value={cd.partner}
                    onChange={(e) =>
                      setCourierDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...cd, partner: e.target.value },
                      }))
                    }
                    placeholder="Courier Partner (e.g. ST Courier, DTDC)"
                    className="px-2.5 py-1.5 rounded bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                  <input
                    value={cd.tracking}
                    onChange={(e) =>
                      setCourierDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...cd, tracking: e.target.value },
                      }))
                    }
                    placeholder="Tracking / AWB Number"
                    className="px-2.5 py-1.5 font-mono-num rounded bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </div>
              )}
            </article>
          );
        })
      )}
      {showSummaryInvoice && (
        <SalesSummaryInvoiceModal
          orders={filteredOrders}
          fromDate={fromDate}
          toDate={toDate}
          dateRangeLabel={dateRangeLabel}
          settings={settings}
          onClose={() => setShowSummaryInvoice(false)}
          onNotify={onNotify}
          onOpenOrderInvoice={(ord) => {
            setShowSummaryInvoice(false);
            onOpenInvoice(ord);
          }}
        />
      )}
    </div>
  );
}
