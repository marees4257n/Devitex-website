import { useMemo, useState } from 'react';
import { PremiumSelect } from './PremiumSelect';
import {
  Ban,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  UserX,
  X,
} from 'lucide-react';
import {
  adminAnonymizeCustomer,
  adminUpdateCustomerAccount,
  fetchUserAddresses,
  updateSupportTicketForAdmin,
} from '../lib/accountService';
import {
  createExpense,
  createPosBill,
  createStockLog,
  deleteExpense,
  moderateReviewInFirestore,
  saveProductToFirestore,
  saveStoreSettings,
} from '../lib/storeService';
import type {
  CategoryId,
  EnquiryRecord,
  ExpenseRecord,
  OrderRecord,
  PosBillItem,
  PosBillRecord,
  Product,
  ReviewRecord,
  StockLogRecord,
  StoreSettings,
  SupportTicket,
  UserAddress,
  UserProfile,
} from '../types';
import { generateCustomersCsv } from '../utils/account';
import {
  calculateGst,
  formatINR,
  normalizeShippingRates,
  parseCsvProductImport,
  SHIPPING_ZONE_META,
} from '../utils/commerce';
import {
  buildProductProfitInvoiceHtml,
  computeProductProfitDetails,
  generateProductProfitCsv,
  PRODUCT_CATEGORY_LABELS,
} from '../utils/salesReport';

/* ---------------- 1. BARCODE POS BILLING ---------------- */
export function AdminPosPanel({
  products,
  posBills,
  settings,
  adminUid,
  onProductUpdated,
  onBillCreated,
  onOpenReceipt,
  onNotify,
}: {
  products: Product[];
  posBills: PosBillRecord[];
  settings: StoreSettings;
  adminUid: string;
  onProductUpdated: (p: Product) => void;
  onBillCreated: (bill: PosBillRecord) => void;
  onOpenReceipt: (bill: PosBillRecord) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<PosBillItem[]>([]);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [discount, setDiscount] = useState('0');
  const [payMode, setPayMode] = useState<'cash' | 'upi' | 'card'>('cash');
  const [saving, setSaving] = useState(false);

  const byBarcode = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.barcode.toUpperCase(), p));
    return map;
  }, [products]);

  const subtotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const discNum = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const gstAmount = calculateGst(subtotal - discNum, settings.gstPercent);
  const grandTotal = Math.round((subtotal - discNum + gstAmount) * 100) / 100;

  const handleScanAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toUpperCase();
    if (!code) return;
    const match = byBarcode.get(code);
    if (!match) {
      onNotify(`Barcode ${code} not found in catalog.`, 'error');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.barcode === match.barcode);
      if (idx >= 0) {
        return prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x));
      }
      return [...prev, { barcode: match.barcode, name: match.name, price: match.price, qty: 1 }];
    });
    setBarcodeInput('');
  };

  const handleGenerateBill = async () => {
    if (cart.length === 0) return;
    setSaving(true);
    const billNumber = `POS-${String(Date.now()).slice(-6)}`;
    try {
      const draft: Omit<PosBillRecord, 'id' | 'createdAt'> = {
        billNumber,
        customerName: custName.trim() || 'Walk-in Customer',
        customerPhone: custPhone.trim(),
        paymentMode: payMode,
        subtotal,
        gstAmount,
        discount: discNum,
        total: grandTotal,
        items: cart,
        adminId: adminUid,
      };
      const id = await createPosBill(draft);
      const created: PosBillRecord = { ...draft, id, createdAt: new Date().toISOString() };

      // Decrement showroom stock & log each SKU movement
      for (const item of cart) {
        const prod = byBarcode.get(item.barcode.toUpperCase());
        if (prod) {
          const newQty = Math.max(0, prod.stockQty - item.qty);
          const updated = { ...prod, stockQty: newQty, isOverride: true };
          await saveProductToFirestore(updated);
          await createStockLog({
            barcode: prod.barcode,
            productName: prod.name,
            changeType: 'pos_sale',
            delta: -item.qty,
            newQty,
            note: `POS Bill ${billNumber}`,
            adminId: adminUid,
          });
          onProductUpdated(updated);
        }
      }

      onBillCreated(created);
      onOpenReceipt(created);
      setCart([]);
      setCustName('');
      setCustPhone('');
      setDiscount('0');
      onNotify(`POS Bill ${billNumber} saved & stock adjusted.`, 'success');
    } catch {
      onNotify('Could not generate POS bill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-5">
        <form onSubmit={handleScanAdd} className="flex gap-2">
          <input
            type="text"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            placeholder="Scan or type Barcode (e.g. 5236) and press Enter…"
            className="flex-1 px-3.5 py-2.5 text-sm font-mono-num rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
          >
            Add Item
          </button>
        </form>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] dark:bg-[#020617] border-b border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B]">
              <tr>
                <th className="py-2.5 px-4">Barcode</th>
                <th className="py-2.5 px-4">Product</th>
                <th className="py-2.5 px-4 text-right">Qty</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
              {cart.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#64748B]">
                    Scan barcodes to build a showroom counter bill.
                  </td>
                </tr>
              ) : (
                cart.map((it) => (
                  <tr key={it.barcode}>
                    <td className="py-2.5 px-4 font-mono-num text-xs text-[#64748B]">{it.barcode}</td>
                    <td className="py-2.5 px-4 font-medium">{it.name}</td>
                    <td className="py-2.5 px-4 text-right">
                      <input
                        type="number"
                        min={1}
                        value={it.qty}
                        onChange={(e) =>
                          setCart((prev) =>
                            prev.map((x) =>
                              x.barcode === it.barcode ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x
                            )
                          )
                        }
                        className="w-16 px-2 py-1 text-right font-mono-num text-xs rounded border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#020617]"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-mono-num text-right">{formatINR(it.price * it.qty)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((x) => x.barcode !== it.barcode))}
                        className="text-[#94A3B8] hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove ${it.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Recent POS Bills */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Recent Counter Bills</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {posBills.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-mono-num font-semibold">{b.billNumber} · {formatINR(b.total)}</p>
                  <p className="text-[#64748B]">{b.customerName || 'Walk-in'} · {b.paymentMode.toUpperCase()}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenReceipt(b)}
                  className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Receipt
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Billing Summary */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 h-fit">
        <h3 className="text-sm font-semibold">Counter Bill Summary</h3>
        <div className="space-y-2.5 text-sm">
          <input
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            placeholder="Customer Name (optional)"
            className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
          <input
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
          <div className="grid grid-cols-2 gap-2">
            <PremiumSelect<'cash' | 'upi' | 'card'>
              value={payMode}
              onChange={(val) => setPayMode(val)}
              ariaLabel="Payment mode"
              fullWidth
              options={[
                { value: 'cash', label: 'Cash' },
                { value: 'upi', label: 'UPI / GPay' },
                { value: 'card', label: 'Card' },
              ]}
            />
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="Discount ₹"
              className="px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </div>
        </div>

        <div className="space-y-1 text-xs pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Subtotal</span>
            <span className="font-mono-num">{formatINR(subtotal)}</span>
          </div>
          {discNum > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span className="font-mono-num">-{formatINR(discNum)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#64748B]">GST ({settings.gstPercent}%)</span>
            <span className="font-mono-num">{formatINR(gstAmount)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <span>Total</span>
            <span className="font-mono-num">{formatINR(grandTotal)}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={cart.length === 0 || saving}
          onClick={handleGenerateBill}
          className="w-full py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] disabled:bg-[#CBD5E1] text-white dark:text-white text-sm font-medium cursor-pointer"
        >
          {saving ? 'Generating Bill…' : 'Save Bill & Print Receipt'}
        </button>
      </div>
    </div>
  );
}

/* ---------------- 2. CSV / EXCEL BULK IMPORT ---------------- */
export function AdminCsvImportPanel({
  products,
  onImported,
  onNotify,
}: {
  products: Product[];
  onImported: (saved: Product[]) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [rawText, setRawText] = useState('');
  const [importing, setImporting] = useState(false);

  const existingBarcodes = useMemo(() => new Set(products.map((p) => p.barcode)), [products]);
  const preview = useMemo(
    () => parseCsvProductImport(rawText, existingBarcodes),
    [rawText, existingBarcodes]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setRawText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    const validRows = preview.rows.filter((r) => r.canImport && r.price !== null && r.stockQty !== null);
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      const saved: Product[] = [];
      for (const row of validRows.slice(0, 50)) {
        const prod: Product = {
          id: `prod_${row.barcode}`,
          barcode: row.barcode,
          name: row.name,
          category: row.category,
          price: row.price!,
          mrp: Math.round(row.price! * 1.18),
          stockQty: row.stockQty!,
          unit: 'unit',
          active: true,
          isOverride: true,
        };
        await saveProductToFirestore(prod);
        saved.push(prod);
      }
      onImported(saved);
      setRawText('');
      onNotify(`Imported ${saved.length} valid product row(s) to Firestore.`, 'success');
    } catch {
      onNotify('CSV import encountered an error.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
              CSV / Excel Bulk Product Import
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Format: <code className="font-mono-num">BARCODE, PRODUCT NAME, QTY, PRICE, CATEGORY</code>. Missing price/qty rows are flagged and never guessed.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]">
            <Upload className="w-3.5 h-3.5" />
            Upload .CSV File
            <input type="file" accept=".csv,.tsv,.txt" onChange={handleFileUpload} className="sr-only" />
          </label>
        </div>

        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={'BARCODE,PRODUCT NAME,QTY,PRICE,CATEGORY\n5480,KANCHI BRIDAL SILK,6,1850,silk-pattu\n5481,SOFT POONAM SAREE,,240,cotton-poonam'}
          className="w-full p-3 text-xs font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
        />

        {preview.rows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex gap-4 tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">Valid: {preview.validCount}</span>
              <span className="text-amber-700 dark:text-amber-400 font-medium">Duplicates: {preview.duplicateCount}</span>
              <span className="text-rose-700 dark:text-rose-400 font-medium">Missing/Invalid: {preview.errorCount}</span>
            </div>
            <button
              type="button"
              disabled={preview.validCount === 0 || importing}
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] disabled:bg-[#CBD5E1] text-white dark:text-white font-medium cursor-pointer"
            >
              {importing ? 'Importing…' : `Import ${Math.min(50, preview.validCount)} Valid Row(s)`}
            </button>
          </div>
        )}
      </div>

      {preview.rows.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] dark:bg-[#020617] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
              <tr>
                <th className="py-2.5 px-3">Row</th>
                <th className="py-2.5 px-3">Barcode</th>
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3">Status / Issues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
              {preview.rows.slice(0, 60).map((r) => (
                <tr key={`${r.rowNum}_${r.barcode}`}>
                  <td className="py-2 px-3 font-mono-num text-[#94A3B8]">{r.rowNum}</td>
                  <td className="py-2 px-3 font-mono-num">{r.barcode || '—'}</td>
                  <td className="py-2 px-3 font-medium">{r.name || '—'}</td>
                  <td className="py-2 px-3 font-mono-num text-right">{r.stockQty ?? 'Missing'}</td>
                  <td className="py-2 px-3 font-mono-num text-right">{r.price !== null ? formatINR(r.price) : 'Missing'}</td>
                  <td className="py-2 px-3">
                    {r.canImport ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Ready {r.isDuplicate ? '(Updates existing)' : ''}
                      </span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400">{r.issues.join(' · ')}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. PROFIT DETAILS (MRP vs PRICE) ---------------- */
type ProfitSortMode = 'total_profit_desc' | 'unit_profit_desc' | 'margin_desc' | 'name_asc' | 'barcode_asc';

export function AdminFinancePanel({
  products,
  settings,
  expenses,
  adminUid,
  onExpenseAdded,
  onExpenseDeleted,
  onNotify,
}: {
  products: Product[];
  settings: StoreSettings;
  expenses: ExpenseRecord[];
  adminUid: string;
  onExpenseAdded: (exp: ExpenseRecord) => void;
  onExpenseDeleted: (id: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all');
  const [sortBy, setSortBy] = useState<ProfitSortMode>('total_profit_desc');

  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState('Packaging');
  const [expAmt, setExpAmt] = useState('');

  const fullSummary = useMemo(() => computeProductProfitDetails(products), [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const filteredSummary = useMemo(() => {
    const base = computeProductProfitDetails(filteredProducts);
    const sortedRows = [...base.rows].sort((a, b) => {
      if (sortBy === 'unit_profit_desc') return b.profitPerUnit - a.profitPerUnit;
      if (sortBy === 'margin_desc') return b.marginPct - a.marginPct;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'barcode_asc') return a.barcode.localeCompare(b.barcode);
      return b.totalProfitValue - a.totalProfitValue;
    });
    return { ...base, rows: sortedRows };
  }, [filteredProducts, sortBy]);

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0),
    [expenses]
  );

  const handleDownloadInvoice = () => {
    const html = buildProductProfitInvoiceHtml(filteredSummary, settings);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const todaySlug = new Date().toISOString().slice(0, 10);
    a.download = `devitex-profit-details-invoice-${todaySlug}.html`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Profit Details invoice downloaded. Open it to print or save as PDF.', 'success');
  };

  const handleDownloadCsv = () => {
    const csv = generateProductProfitCsv(filteredSummary);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const todaySlug = new Date().toISOString().slice(0, 10);
    a.download = `devitex-profit-details-${todaySlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Profit Details CSV downloaded (Excel-ready).', 'success');
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmt);
    if (!expTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    try {
      const id = await createExpense({
        title: expTitle.trim(),
        category: expCat,
        amount: amt,
        adminId: adminUid,
      });
      onExpenseAdded({
        id,
        title: expTitle.trim(),
        category: expCat,
        amount: amt,
        adminId: adminUid,
        createdAt: new Date().toISOString(),
      });
      setExpTitle('');
      setExpAmt('');
      onNotify('Expense recorded.', 'success');
    } catch {
      onNotify('Could not save expense.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-400">
            <TrendingUp className="w-4 h-4" />
            Profit Details
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
            All Products Profit (MRP − Price)
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
            Showing {filteredSummary.productCount} of {fullSummary.productCount} products · {filteredSummary.totalStockQty} total stock units · Profit calculated directly from MRP minus Sale Price
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredSummary.productCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={filteredSummary.productCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download Invoice
          </button>
        </div>
      </div>

      {/* 4 Clean Profit KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Total Products</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
            {filteredSummary.productCount}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
            {filteredSummary.totalStockQty.toLocaleString('en-IN')} total stock qty
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Total MRP Value</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
            {formatINR(filteredSummary.totalMrpValue)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">MRP × stock qty</p>
        </div>

        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Total Sale Value</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1.5">
            {formatINR(filteredSummary.totalSaleValue)}
          </p>
          <p className="text-[11px] text-[#64748B] mt-1">Sale price × stock qty</p>
        </div>

        <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/25">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Total Profit (MRP − Price)
          </p>
          <p className="font-mono-num text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1.5">
            {formatINR(filteredSummary.totalProfitValue)}
          </p>
          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-1 tabular-nums">
            Avg margin {filteredSummary.avgMarginPct.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Filters & Full Product Profit Table */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or barcode..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155]"
            />
          </div>
          <div className="w-48">
            <PremiumSelect
              value={categoryFilter}
              onChange={(val) => setCategoryFilter(val as 'all' | CategoryId)}
              ariaLabel="Filter by category"
              fullWidth
              options={[
                { value: 'all', label: 'All Categories' },
                ...(Object.entries(PRODUCT_CATEGORY_LABELS) as [CategoryId, string][]).map(
                  ([value, label]) => ({ value, label })
                ),
              ]}
            />
          </div>
          <div className="w-48">
            <PremiumSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as ProfitSortMode)}
              ariaLabel="Sort products"
              fullWidth
              options={[
                { value: 'total_profit_desc', label: 'Highest Total Profit' },
                { value: 'unit_profit_desc', label: 'Highest Profit / Pc' },
                { value: 'margin_desc', label: 'Highest Margin %' },
                { value: 'name_asc', label: 'Product Name (A–Z)' },
                { value: 'barcode_asc', label: 'Barcode' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#020617] text-[#64748B] dark:text-[#94A3B8] text-left border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Barcode</th>
                <th className="py-2.5 px-3 font-semibold">Product</th>
                <th className="py-2.5 px-3 font-semibold">Category</th>
                <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                <th className="py-2.5 px-3 font-semibold text-right">MRP</th>
                <th className="py-2.5 px-3 font-semibold text-right">Sale Price</th>
                <th className="py-2.5 px-3 font-semibold text-right">Profit / Pc</th>
                <th className="py-2.5 px-3 font-semibold text-right">Margin %</th>
                <th className="py-2.5 px-4 font-semibold text-right">Total Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
              {filteredSummary.rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#64748B]">
                    No products match your filter.
                  </td>
                </tr>
              ) : (
                filteredSummary.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F8FAFC]/80 dark:hover:bg-[#1E293B]/40">
                    <td className="py-2.5 px-4 font-mono-num whitespace-nowrap text-[#475569] dark:text-[#94A3B8]">
                      {r.barcode || '—'}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#0F172A] dark:text-[#F8FAFC] min-w-[180px]">
                      {r.name}
                    </td>
                    <td className="py-2.5 px-3 text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      {r.categoryLabel}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right">{r.stockQty}</td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-[#64748B]">
                      {formatINR(r.mrp)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right font-medium">
                      {formatINR(r.price)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatINR(r.profitPerUnit)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-[#475569] dark:text-[#94A3B8]">
                      {r.marginPct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 font-mono-num text-right font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatINR(r.totalProfitValue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredSummary.rows.length > 0 && (
              <tfoot className="sticky bottom-0 bg-emerald-50 dark:bg-emerald-950/60 border-t-2 border-emerald-200 dark:border-emerald-900 font-semibold text-xs">
                <tr>
                  <td colSpan={3} className="py-2.5 px-4 text-emerald-900 dark:text-emerald-200">
                    TOTAL ({filteredSummary.productCount} products)
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-right text-emerald-900 dark:text-emerald-200">
                    {filteredSummary.totalStockQty}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-right text-emerald-900 dark:text-emerald-200">
                    {formatINR(filteredSummary.totalMrpValue)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-right text-emerald-900 dark:text-emerald-200">
                    {formatINR(filteredSummary.totalSaleValue)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-right text-emerald-700 dark:text-emerald-400">
                    {formatINR(filteredSummary.totalUnitProfitSum)}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-right text-emerald-900 dark:text-emerald-200">
                    {filteredSummary.avgMarginPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 font-mono-num text-right text-emerald-700 dark:text-emerald-400">
                    {formatINR(filteredSummary.totalProfitValue)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Operating Expenses (Optional Log) */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Operating Expenses</h3>
            <p className="text-[11px] text-[#64748B]">
              Optional log for shop expenses (Packaging, Courier, Rent, Staff, Marketing)
            </p>
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Total: {formatINR(totalExpenses)}
          </span>
        </div>
        <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <input
            required
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Expense Title"
            className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
          <PremiumSelect
            value={expCat}
            onChange={(val) => setExpCat(val)}
            ariaLabel="Expense category"
            fullWidth
            options={[
              { value: 'Packaging', label: 'Packaging' },
              { value: 'Courier', label: 'Courier' },
              { value: 'Rent & Power', label: 'Rent & Power' },
              { value: 'Staff', label: 'Staff' },
              { value: 'Marketing', label: 'Marketing' },
            ]}
          />
          <input
            required
            type="number"
            min={1}
            value={expAmt}
            onChange={(e) => setExpAmt(e.target.value)}
            placeholder="Amount ₹"
            className="px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 py-2 rounded-full bg-[#0F172A] dark:bg-[#2563EB] text-white font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Expense
          </button>
        </form>

        {expenses.length > 0 && (
          <div className="max-h-48 overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-[#1E293B] text-xs">
            {expenses.map((ex) => (
              <div key={ex.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{ex.title}</p>
                  <p className="text-[#64748B]">{ex.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num font-medium">{formatINR(ex.amount)}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteExpense(ex.id);
                      onExpenseDeleted(ex.id);
                    }}
                    className="text-[#94A3B8] hover:text-rose-600 cursor-pointer"
                    aria-label={`Delete ${ex.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 4. STOCK HISTORY, CUSTOMERS, ENQUIRIES, REVIEWS, SETTINGS ---------------- */
export function AdminStockLogsPanel({ logs }: { logs: StockLogRecord[] }) {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#F8FAFC] dark:bg-[#020617] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
          <tr>
            <th className="py-3 px-4">Barcode</th>
            <th className="py-3 px-4">Product</th>
            <th className="py-3 px-4">Type</th>
            <th className="py-3 px-4 text-right">Delta</th>
            <th className="py-3 px-4 text-right">New Qty</th>
            <th className="py-3 px-4">Note</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-10 text-center text-[#64748B]">
                Stock audit entries appear here after POS sales or stock updates.
              </td>
            </tr>
          ) : (
            logs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-4 font-mono-num">{l.barcode}</td>
                <td className="py-2.5 px-4 font-medium">{l.productName || '—'}</td>
                <td className="py-2.5 px-4 uppercase text-[#64748B]">{l.changeType.replace('_', ' ')}</td>
                <td className={`py-2.5 px-4 font-mono-num text-right font-medium ${l.delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {l.delta > 0 ? `+${l.delta}` : l.delta}
                </td>
                <td className="py-2.5 px-4 font-mono-num text-right">{l.newQty}</td>
                <td className="py-2.5 px-4 text-[#64748B]">{l.note || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AdminCustomersPanel({
  customers,
  orders,
  reviews,
  currentAdminUid,
  actorIsOwner = false,
  ownerEmail = '',
  onCustomerUpdated,
  onOpenInvoice,
  onNotify,
}: {
  customers: UserProfile[];
  orders: OrderRecord[];
  reviews: ReviewRecord[];
  currentAdminUid?: string;
  actorIsOwner?: boolean;
  ownerEmail?: string;
  onCustomerUpdated: (updated: UserProfile) => void;
  onOpenInvoice?: (order: OrderRecord) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked' | 'delete_requested' | 'verified'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedAddresses, setSelectedAddresses] = useState<UserAddress[]>([]);
  const [loadingAddr, setLoadingAddr] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [editDraft, setEditDraft] = useState<{
    displayName: string;
    phone: string;
    altEmail: string;
    dob: string;
    gender: UserProfile['gender'];
    address: string;
    city: string;
    state: string;
    pincode: string;
  }>({
    displayName: '',
    phone: '',
    altEmail: '',
    dob: '',
    gender: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });

  const statsByUid = useMemo(() => {
    const map = new Map<string, { orderCount: number; totalSpent: number; reviewCount: number }>();
    for (const o of orders) {
      if (!o.userId) continue;
      const cur = map.get(o.userId) || { orderCount: 0, totalSpent: 0, reviewCount: 0 };
      cur.orderCount += 1;
      if (o.status !== 'cancelled' && o.status !== 'refunded') {
        cur.totalSpent += o.total;
      }
      map.set(o.userId, cur);
    }
    for (const r of reviews) {
      if (!r.userId) continue;
      const cur = map.get(r.userId) || { orderCount: 0, totalSpent: 0, reviewCount: 0 };
      cur.reviewCount += 1;
      map.set(r.userId, cur);
    }
    return map;
  }, [orders, reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter === 'active' && (c.status === 'blocked' || c.status === 'deactivated')) return false;
      if (statusFilter === 'blocked' && c.status !== 'blocked') return false;
      if (statusFilter === 'delete_requested' && !c.deleteRequested) return false;
      if (statusFilter === 'verified' && !c.verifiedByAdmin) return false;
      if (!q) return true;
      return (
        (c.displayName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.userId === selectedId) || null,
    [customers, selectedId]
  );

  const selectedOrders = useMemo(
    () => (selectedId ? orders.filter((o) => o.userId === selectedId) : []),
    [orders, selectedId]
  );

  const selectedReviews = useMemo(
    () => (selectedId ? reviews.filter((r) => r.userId === selectedId) : []),
    [reviews, selectedId]
  );

  const handleSelectCustomer = async (c: UserProfile) => {
    setSelectedId(c.userId);
    setEditingCustomer(false);
    setEditDraft({
      displayName: c.displayName || '',
      phone: c.phone || '',
      altEmail: c.altEmail || '',
      dob: c.dob || '',
      gender: c.gender || '',
      address: c.address || '',
      city: c.city || '',
      state: c.state || '',
      pincode: c.pincode || '',
    });
    setSelectedAddresses([]);
    setLoadingAddr(true);
    try {
      const addrs = await fetchUserAddresses(c.userId);
      setSelectedAddresses(addrs);
    } catch {
      setSelectedAddresses([]);
    } finally {
      setLoadingAddr(false);
    }
  };

  const handleSaveCustomerEdit = async (c: UserProfile) => {
    if (!editDraft.displayName.trim()) {
      onNotify('Customer name is required.', 'error');
      return;
    }
    setBusyId(c.userId);
    try {
      const patch = {
        displayName: editDraft.displayName.trim().slice(0, 100),
        phone: editDraft.phone.trim().slice(0, 24),
        altEmail: editDraft.altEmail.trim().slice(0, 180),
        dob: editDraft.dob.trim().slice(0, 20),
        gender: (editDraft.gender || '') as UserProfile['gender'],
        address: editDraft.address.trim().slice(0, 300),
        city: editDraft.city.trim().slice(0, 80),
        state: editDraft.state.trim().slice(0, 80),
        pincode: editDraft.pincode.trim().slice(0, 12),
      };
      await adminUpdateCustomerAccount(c.userId, patch);
      onCustomerUpdated({ ...c, ...patch });
      setEditingCustomer(false);
      onNotify(`Saved details for ${patch.displayName}.`, 'success');
    } catch {
      onNotify('Could not save customer details.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const csv = generateCustomersCsv(filtered, orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `devitex-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${filtered.length} customer record(s) to CSV.`, 'success');
  };

  const isProtectedOwnerAccount = (c: UserProfile) => {
    const cleanOwner = ownerEmail.trim().toLowerCase();
    return Boolean(!actorIsOwner && cleanOwner && (c.email || '').trim().toLowerCase() === cleanOwner);
  };

  const handleToggleBlock = async (c: UserProfile) => {
    if (currentAdminUid && c.userId === currentAdminUid) {
      onNotify('You cannot ban your own admin account.', 'error');
      return;
    }
    if (isProtectedOwnerAccount(c)) {
      onNotify('Co-Admins cannot ban or remove the current Owner Admin ID.', 'error');
      return;
    }
    const nextStatus = c.status === 'blocked' ? 'active' : 'blocked';
    setBusyId(c.userId);
    try {
      await adminUpdateCustomerAccount(c.userId, { status: nextStatus });
      onCustomerUpdated({ ...c, status: nextStatus });
      onNotify(
        nextStatus === 'blocked'
          ? `Banned ${c.displayName || 'customer'} — they will be signed out immediately.`
          : `Unbanned ${c.displayName || 'customer'} — account restored.`,
        nextStatus === 'blocked' ? 'error' : 'success'
      );
    } catch {
      onNotify('Could not update customer ban status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerify = async (c: UserProfile) => {
    const nextVerified = !c.verifiedByAdmin;
    setBusyId(c.userId);
    try {
      await adminUpdateCustomerAccount(c.userId, { verifiedByAdmin: nextVerified });
      onCustomerUpdated({ ...c, verifiedByAdmin: nextVerified });
      onNotify(
        nextVerified
          ? `Marked ${c.displayName || 'customer'} as verified.`
          : `Removed verification badge for ${c.displayName || 'customer'}.`,
        'success'
      );
    } catch {
      onNotify('Could not update verification badge.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAnonymize = async (c: UserProfile) => {
    setBusyId(c.userId);
    try {
      await adminAnonymizeCustomer(c.userId);
      onCustomerUpdated({
        ...c,
        displayName: 'Deleted Customer',
        firstName: '',
        lastName: '',
        email: '',
        altEmail: '',
        phone: '',
        dob: '',
        gender: '',
        photoUrl: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        status: 'deactivated',
        deleteRequested: false,
      });
      onNotify('Customer data anonymized & deletion request fulfilled.', 'success');
    } catch {
      onNotify('Could not anonymize customer record.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <label className="relative flex-1 min-w-[180px] max-w-sm">
            <span className="sr-only">Search customers</span>
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, mobile or city…"
              className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
          </label>
          <PremiumSelect<'all' | 'active' | 'blocked' | 'delete_requested' | 'verified'>
            ariaLabel="Filter customers by status"
            value={statusFilter}
            align="right"
            size="sm"
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: 'all', label: `All Customers (${customers.length})` },
              { value: 'active', label: 'Active' },
              { value: 'verified', label: 'Admin Verified' },
              { value: 'blocked', label: 'Banned / Blocked' },
              { value: 'delete_requested', label: 'Deletion Requests' },
            ]}
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] disabled:bg-[#CBD5E1] text-white dark:text-white text-xs font-medium cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Excel / CSV
        </button>
      </div>

      <p className="text-[11px] text-[#64748B]">
        Passwords are never visible or stored in the database — authentication is secured by Firebase Auth.
      </p>

      <div className={`grid grid-cols-1 ${selectedCustomer ? 'xl:grid-cols-3' : ''} gap-5`}>
        <div className={`${selectedCustomer ? 'xl:col-span-2' : ''} rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-x-auto`}>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] dark:bg-[#020617] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Orders / Spent</th>
                <th className="py-3 px-4">Joined / Last Login</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#64748B]">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const st = statsByUid.get(c.userId) || { orderCount: 0, totalSpent: 0, reviewCount: 0 };
                  const isSelected = selectedId === c.userId;
                  return (
                    <tr
                      key={c.userId}
                      className={isSelected ? 'bg-[#F1F5F9]/60 dark:bg-[#1E293B]/30' : 'hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/40'}
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5 font-medium">
                          <span>{c.displayName || 'Customer'}</span>
                          {c.verifiedByAdmin && (
                            <span title="Verified Customer" className="text-[#1D4ED8] dark:text-[#60A5FA]">
                              <ShieldCheck className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#64748B]">
                          {c.city || '—'} {c.pincode || ''} · {c.loyaltyPoints || 0} pts
                        </p>
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="text-[#334155] dark:text-[#CBD5E1]">{c.email || '—'}</p>
                        <p className="font-mono-num text-[11px] text-[#64748B]">{c.phone || '—'}</p>
                      </td>
                      <td className="py-2.5 px-4 space-y-0.5">
                        <span
                          className={`inline-block font-semibold ${
                            c.status === 'blocked'
                              ? 'px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                              : c.status === 'deactivated'
                              ? 'text-[#64748B] capitalize'
                              : 'text-emerald-700 dark:text-emerald-400 capitalize'
                          }`}
                        >
                          {c.status === 'blocked' ? 'Banned' : c.status || 'active'}
                        </span>
                        {c.deleteRequested && (
                          <p className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                            Delete requested
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono-num text-right">
                        <p className="font-medium">{formatINR(st.totalSpent)}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {st.orderCount} order(s) · {st.reviewCount} rev
                        </p>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-[#64748B]">
                        <p>Reg: {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}</p>
                        <p>Last: {c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString('en-IN') : '—'}</p>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {(!currentAdminUid || c.userId !== currentAdminUid) && !isProtectedOwnerAccount(c) && (
                            <button
                              type="button"
                              disabled={busyId === c.userId}
                              onClick={() => handleToggleBlock(c)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                                c.status === 'blocked'
                                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                                  : 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-rose-100'
                              }`}
                            >
                              <Ban className="w-3 h-3" />
                              {c.status === 'blocked' ? 'Unban' : 'Ban'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectCustomer(c)}
                            className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Inspect
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {selectedCustomer && (() => {
          const paidSum = selectedOrders
            .filter((o) => o.paymentStatus === 'paid')
            .reduce((s, o) => s + o.total, 0);
          const dueSum = selectedOrders
            .filter((o) => o.paymentStatus === 'cod_due' || o.paymentStatus === 'pending')
            .reduce((s, o) => s + o.total, 0);
          const refundSum = selectedOrders
            .filter((o) => o.paymentStatus === 'refunded' || o.status === 'refunded')
            .reduce((s, o) => s + o.total, 0);
          const cleanPhone = (selectedCustomer.phone || '').replace(/[^0-9]/g, '');
          const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

          return (
            <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-xs h-fit">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{selectedCustomer.displayName || 'Customer'}</span>
                    {selectedCustomer.verifiedByAdmin && (
                      <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                    )}
                  </h3>
                  <p className="text-[#64748B] truncate">{selectedCustomer.email || 'No email'}</p>
                  {selectedCustomer.phone && (
                    <p className="font-mono-num text-[#334155] dark:text-[#CBD5E1] font-medium">
                      {selectedCustomer.phone}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingCustomer((v) => !v)}
                    aria-label="Edit customer details"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[11px] font-medium cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    {editingCustomer ? 'Cancel' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      setEditingCustomer(false);
                    }}
                    aria-label="Close customer details"
                    className="p-1 rounded-full hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Quick Call / WhatsApp Actions */}
              {cleanPhone.length >= 6 && (
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${cleanPhone}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#020617] hover:bg-[#F1F5F9] font-medium"
                  >
                    <Phone className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    Call
                  </a>
                  <a
                    href={`https://wa.me/${waPhone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                  >
                    <MessageCircle className="w-3 h-3" />
                    WhatsApp
                  </a>
                </div>
              )}

              {/* Collected Personal Details OR Edit Form */}
              {editingCustomer ? (
                <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Edit Customer Details</p>
                  <input
                    value={editDraft.displayName}
                    onChange={(e) => setEditDraft((d) => ({ ...d, displayName: e.target.value }))}
                    placeholder="Full Name *"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={editDraft.phone}
                      onChange={(e) => setEditDraft((d) => ({ ...d, phone: e.target.value }))}
                      placeholder="Mobile / WhatsApp"
                      className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] font-mono-num"
                    />
                    <input
                      type="date"
                      value={editDraft.dob}
                      onChange={(e) => setEditDraft((d) => ({ ...d, dob: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={editDraft.altEmail}
                      onChange={(e) => setEditDraft((d) => ({ ...d, altEmail: e.target.value }))}
                      placeholder="Alt Email"
                      className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <PremiumSelect
                      value={editDraft.gender || ''}
                      onChange={(val) => setEditDraft((d) => ({ ...d, gender: val as UserProfile['gender'] }))}
                      ariaLabel="Customer gender"
                      size="sm"
                      fullWidth
                      options={[
                        { value: '', label: 'Gender' },
                        { value: 'female', label: 'Female' },
                        { value: 'male', label: 'Male' },
                        { value: 'other', label: 'Other' },
                      ]}
                    />
                  </div>
                  <input
                    value={editDraft.address}
                    onChange={(e) => setEditDraft((d) => ({ ...d, address: e.target.value }))}
                    placeholder="Street Address"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={editDraft.city}
                      onChange={(e) => setEditDraft((d) => ({ ...d, city: e.target.value }))}
                      placeholder="City"
                      className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <input
                      value={editDraft.state}
                      onChange={(e) => setEditDraft((d) => ({ ...d, state: e.target.value }))}
                      placeholder="State"
                      className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <input
                      value={editDraft.pincode}
                      onChange={(e) => setEditDraft((d) => ({ ...d, pincode: e.target.value }))}
                      placeholder="Pincode"
                      className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155] font-mono-num"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busyId === selectedCustomer.userId}
                    onClick={() => handleSaveCustomerEdit(selectedCustomer)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Customer Details
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B] text-[11px]">
                  <div>
                    <span className="text-[#94A3B8]">Gender</span>
                    <p className="font-medium capitalize">{selectedCustomer.gender || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Date of Birth</span>
                    <p className="font-mono-num font-medium">{selectedCustomer.dob || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Alt Email</span>
                    <p className="font-medium truncate">{selectedCustomer.altEmail || '—'}</p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Referral Code</span>
                    <p className="font-mono-num font-medium">{selectedCustomer.referralCode || '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#94A3B8]">Primary Address</span>
                    <p className="font-medium">
                      {[selectedCustomer.address, selectedCustomer.city, selectedCustomer.state, selectedCustomer.pincode]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </p>
                  </div>
                </div>
              )}

              {/* Payment Summary */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B] text-center">
                <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900">
                  <p className="text-[10px] text-emerald-800 dark:text-emerald-300">Paid</p>
                  <p className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">{formatINR(paidSum)}</p>
                </div>
                <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900">
                  <p className="text-[10px] text-amber-800 dark:text-amber-300">Pending</p>
                  <p className="font-mono-num font-semibold text-amber-700 dark:text-amber-400">{formatINR(dueSum)}</p>
                </div>
                <div className="p-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155]">
                  <p className="text-[10px] text-[#64748B]">Refunded</p>
                  <p className="font-mono-num font-semibold">{formatINR(refundSum)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                <button
                  type="button"
                  disabled={busyId === selectedCustomer.userId}
                  onClick={() => handleToggleVerify(selectedCustomer)}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-full border border-[#E2E8F0] dark:border-[#334155] font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {selectedCustomer.verifiedByAdmin ? 'Unverify' : 'Verify'}
                </button>
                <button
                  type="button"
                  disabled={
                    busyId === selectedCustomer.userId ||
                    (Boolean(currentAdminUid) && selectedCustomer.userId === currentAdminUid) ||
                    isProtectedOwnerAccount(selectedCustomer)
                  }
                  onClick={() => handleToggleBlock(selectedCustomer)}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-full border font-semibold cursor-pointer disabled:opacity-40 ${
                    selectedCustomer.status === 'blocked'
                      ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                      : 'border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  {selectedCustomer.status === 'blocked' ? 'Unban ID' : 'Ban ID'}
                </button>
              </div>

              {selectedCustomer.deleteRequested && (
                <button
                  type="button"
                  disabled={busyId === selectedCustomer.userId}
                  onClick={() => handleAnonymize(selectedCustomer)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-rose-700 hover:bg-rose-800 text-white font-medium cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Fulfill Deletion (Anonymize Data)
                </button>
              )}

              <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                <p className="font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#94A3B8]" />
                  Saved Addresses ({selectedAddresses.length})
                </p>
                {loadingAddr ? (
                  <p className="text-[#64748B]">Loading addresses…</p>
                ) : selectedAddresses.length === 0 ? (
                  <p className="text-[#64748B]">
                    {selectedCustomer.address
                      ? `${selectedCustomer.address}, ${selectedCustomer.city || ''} ${selectedCustomer.pincode || ''}`
                      : 'No saved addresses yet.'}
                  </p>
                ) : (
                  selectedAddresses.map((addr) => (
                    <div key={addr.id} className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B]">
                      <p className="font-medium capitalize">{addr.label} {addr.isDefault ? '· Default' : ''} {addr.phone ? `· ${addr.phone}` : ''}</p>
                      <p className="text-[#64748B]">
                        {addr.houseNo}, {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                        {addr.landmark ? ` (${addr.landmark})` : ''}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                <p className="font-semibold">Orders & Payment History ({selectedOrders.length})</p>
                {selectedOrders.length === 0 ? (
                  <p className="text-[#64748B]">No orders placed yet.</p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-1.5">
                    {selectedOrders.map((o) => (
                      <div key={o.id} className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num font-semibold">{o.orderNumber}</span>
                          <span className="font-mono-num font-semibold">{formatINR(o.total)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                          <span className="capitalize">{o.status.replace(/_/g, ' ')} · {o.paymentStatus.replace(/_/g, ' ')}</span>
                          {onOpenInvoice && (
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(o)}
                              className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              Invoice
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                <p className="font-semibold">Reviews Written ({selectedReviews.length})</p>
                {selectedReviews.length === 0 ? (
                  <p className="text-[#64748B]">No reviews written yet.</p>
                ) : (
                  <div className="max-h-32 overflow-y-auto space-y-1.5">
                    {selectedReviews.slice(0, 5).map((r) => (
                      <div key={r.id} className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-[#020617]">
                        <p className="font-medium">{r.rating}★</p>
                        <p className="text-[#64748B] line-clamp-2">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(selectedCustomer.lastLoginAt || selectedCustomer.lastLoginDevice) && (
                <p className="text-[11px] text-[#94A3B8] pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
                  {selectedCustomer.lastLoginAt ? `Last seen: ${new Date(selectedCustomer.lastLoginAt).toLocaleString('en-IN')}` : ''}
                  {selectedCustomer.lastLoginDevice ? ` · ${selectedCustomer.lastLoginDevice}` : ''}
                </p>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export function AdminEnquiriesReviewsPanel({
  enquiries,
  newsletterCount,
  reviews,
  supportTickets,
  onReviewUpdated,
  onTicketUpdated,
  onNotify,
}: {
  enquiries: EnquiryRecord[];
  newsletterCount: number;
  reviews: ReviewRecord[];
  supportTickets: SupportTicket[];
  onReviewUpdated: (rev: ReviewRecord) => void;
  onTicketUpdated: (ticket: SupportTicket) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketStatuses, setTicketStatuses] = useState<Record<string, SupportTicket['status']>>({});

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex items-center justify-between text-sm">
            <span className="font-medium">Newsletter Subscribers</span>
            <span className="font-mono-num font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">{newsletterCount}</span>
          </div>

          <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3">
            <h3 className="text-sm font-semibold">Contact Enquiries ({enquiries.length})</h3>
            {enquiries.length === 0 ? (
              <p className="text-xs text-[#64748B]">No contact enquiries submitted yet.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="pb-3 border-b border-[#F1F5F9] dark:border-[#1E293B] text-xs space-y-1">
                    <p className="font-semibold">{enq.name} {enq.phone ? `(${enq.phone})` : ''}</p>
                    <p className="text-[#475569] dark:text-[#CBD5E1]">{enq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-3">
          <h3 className="text-sm font-semibold">Review Moderation ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <p className="text-xs text-[#64748B]">No customer reviews yet.</p>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {reviews.map((rev) => (
                <div key={rev.id} className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-xs space-y-2">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">{rev.userName} · {rev.rating}★</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextApproved = rev.approved === false;
                        await moderateReviewInFirestore(rev.id, { approved: nextApproved });
                        onReviewUpdated({ ...rev, approved: nextApproved });
                        onNotify(nextApproved ? 'Review approved.' : 'Review hidden.', 'info');
                      }}
                      className={`font-medium cursor-pointer ${rev.approved === false ? 'text-emerald-600' : 'text-amber-600'}`}
                    >
                      {rev.approved === false ? 'Approve' : 'Hide'}
                    </button>
                  </div>
                  <p className="text-[#475569] dark:text-[#CBD5E1]">{rev.comment}</p>
                  <div className="flex gap-2">
                    <input
                      value={replyDrafts[rev.id] ?? rev.adminReply ?? ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                      placeholder="Official store reply…"
                      className="flex-1 px-2.5 py-1.5 rounded bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const reply = (replyDrafts[rev.id] ?? '').trim();
                        await moderateReviewInFirestore(rev.id, { adminReply: reply });
                        onReviewUpdated({ ...rev, adminReply: reply });
                        onNotify('Store reply saved.', 'success');
                      }}
                      className="px-3 py-1.5 rounded bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white font-medium cursor-pointer"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Customer Support Tickets */}
      <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
          Customer Support Tickets ({supportTickets.length})
        </h3>
        {supportTickets.length === 0 ? (
          <p className="text-xs text-[#64748B]">No support tickets raised by customers yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {supportTickets.map((tkt) => {
              const statusVal = ticketStatuses[tkt.id] ?? tkt.status;
              const replyVal = ticketReplies[tkt.id] ?? tkt.adminReply ?? '';
              return (
                <div
                  key={tkt.id}
                  className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{tkt.subject}</span>
                    <span
                      className={`font-medium capitalize ${
                        tkt.status === 'resolved'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : tkt.status === 'in_progress'
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {tkt.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[#64748B]">
                    {tkt.userName} {tkt.userEmail ? `(${tkt.userEmail})` : ''} · {tkt.category}
                    {tkt.orderNumber ? ` · Order ${tkt.orderNumber}` : ''}
                  </p>
                  <p className="text-[#334155] dark:text-[#CBD5E1]">{tkt.message}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <PremiumSelect<SupportTicket['status']>
                      ariaLabel={`Status for ticket ${tkt.subject}`}
                      value={statusVal}
                      size="sm"
                      onChange={(val) =>
                        setTicketStatuses((prev) => ({
                          ...prev,
                          [tkt.id]: val,
                        }))
                      }
                      options={[
                        { value: 'open', label: 'Open' },
                        { value: 'in_progress', label: 'In Progress' },
                        { value: 'resolved', label: 'Resolved' },
                      ]}
                    />
                    <input
                      value={replyVal}
                      onChange={(e) =>
                        setTicketReplies((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                      }
                      placeholder="Write official resolution reply…"
                      className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateSupportTicketForAdmin(tkt.id, {
                            status: statusVal,
                            adminReply: replyVal,
                          });
                          onTicketUpdated({ ...tkt, status: statusVal, adminReply: replyVal });
                          onNotify('Support ticket updated.', 'success');
                        } catch {
                          onNotify('Could not update support ticket.', 'error');
                        }
                      }}
                      className="px-3 py-1.5 rounded bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white font-medium cursor-pointer"
                    >
                      Update
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  settings,
  onSettingsSaved,
  onNotify,
}: {
  settings: StoreSettings;
  onSettingsSaved: (s: StoreSettings) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreSettings(draft);
      onSettingsSaved(draft);
      onNotify('Store settings updated live.', 'success');
    } catch {
      onNotify('Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 text-sm"
    >
      <h2 className="text-base font-semibold">Showroom & Checkout Settings</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Store Name</span>
          <input
            required
            value={draft.storeName}
            onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">WhatsApp Number (with 91)</span>
          <input
            value={draft.whatsappNumber}
            onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
            className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Merchant UPI ID (GPay/PhonePe)</span>
          <input
            value={draft.upiId}
            onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
            className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">GSTIN (Shown on invoices)</span>
          <input
            value={draft.gstin || ''}
            onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
            placeholder="e.g. 33AAAAA0000A1Z5"
            className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">GST Rate (%)</span>
          <input
            type="number"
            min={0}
            max={28}
            value={draft.gstPercent}
            onChange={(e) => setDraft({ ...draft, gstPercent: Number(e.target.value) })}
            className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Free Shipping Threshold (₹)</span>
          <input
            type="number"
            min={0}
            value={draft.freeShippingThreshold}
            onChange={(e) => setDraft({ ...draft, freeShippingThreshold: Number(e.target.value) })}
            className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
      </div>
      <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] space-y-3">
        <div>
          <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Location-Wise Shipping Charges (Tamil Nadu)
          </h3>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Automatically applied in checkout based on the customer&apos;s pincode / district (free above threshold).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SHIPPING_ZONE_META.map((zone) => {
            const currentRates = normalizeShippingRates(draft.shippingRates);
            return (
              <label key={zone.id} className="space-y-1 text-xs">
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1] block">
                  {zone.label} (₹)
                </span>
                <span className="block text-[10px] text-[#64748B]">{zone.districtsHint}</span>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={currentRates[zone.id]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      shippingRates: {
                        ...currentRates,
                        [zone.id]: Math.max(0, Math.min(2000, Number(e.target.value) || 0)),
                      },
                    })
                  }
                  className="w-full px-3 py-1.5 font-mono-num text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155]"
                />
              </label>
            );
          })}
        </div>
      </div>
      <label className="space-y-1 text-xs block">
        <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Showroom Address / Shop Location</span>
        <textarea
          rows={2}
          value={draft.address || ''}
          onChange={(e) => setDraft({ ...draft, address: e.target.value })}
          className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
        />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Instagram ID / Link</span>
          <input
            value={draft.instagramId || ''}
            onChange={(e) => setDraft({ ...draft, instagramId: e.target.value })}
            placeholder="@devitex_showroom"
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Facebook ID / Page Link</span>
          <input
            value={draft.facebookId || ''}
            onChange={(e) => setDraft({ ...draft, facebookId: e.target.value })}
            placeholder="devitex.showroom"
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
          />
        </label>
      </div>
      <label className="space-y-1 text-xs block">
        <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Google Maps Location Link (optional)</span>
        <input
          value={draft.mapUrl || ''}
          onChange={(e) => setDraft({ ...draft, mapUrl: e.target.value })}
          placeholder="https://maps.app.goo.gl/..."
          className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
        />
      </label>
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-xs font-medium cursor-pointer"
      >
        {saving ? 'Saving…' : 'Save Store Settings'}
      </button>
    </form>
  );
}
