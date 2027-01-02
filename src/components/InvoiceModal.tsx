import { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Printer, Save, ShieldCheck, X } from 'lucide-react';
import type { OrderItem, OrderRecord, PaymentMethod, PaymentStatus, PosBillRecord, StoreSettings, UserProfile } from '../types';
import {
  buildBulkInvoicesHtml,
  computeItemPaymentBreakdown,
  downloadTextFile,
  formatINR,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  isReturnOrder,
  ORDER_STATUS_LABELS,
} from '../utils/commerce';
import { fetchUserProfile, updateOrderInvoiceInFirestore } from '../lib/storeService';
import { PremiumSelect } from './PremiumSelect';

interface InvoiceModalProps {
  order?: OrderRecord | null;
  posBill?: PosBillRecord | null;
  settings: StoreSettings;
  isAdmin?: boolean;
  onOrderSaved?: (updated: OrderRecord) => void;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onClose: () => void;
}

export function InvoiceModal({
  order,
  posBill,
  settings,
  isAdmin = false,
  onOrderSaved,
  onNotify,
  onClose,
}: InvoiceModalProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<OrderRecord | null>(order || null);
  const [customerProfile, setCustomerProfile] = useState<UserProfile | null>(null);

  // Editable draft fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('gpay_upi');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');
  const [paymentRef, setPaymentRef] = useState('');
  const [trackingNote, setTrackingNote] = useState('');
  const [discount, setDiscount] = useState(0);
  const [gstAmount, setGstAmount] = useState(0);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [itemsDraft, setItemsDraft] = useState<OrderItem[]>([]);

  useEffect(() => {
    setCurrentOrder(order || null);
    setEditing(false);
    if (order) {
      setCustomerName(order.customerName);
      setCustomerPhone(order.customerPhone);
      setCustomerEmail(order.customerEmail || '');
      setShippingAddress(order.shippingAddress);
      setCity(order.city);
      setDistrict(order.district || '');
      setStateName(order.state);
      setPincode(order.pincode);
      setPaymentMethod(order.paymentMethod);
      setPaymentStatus(order.paymentStatus);
      setPaymentRef(order.paymentRef || '');
      setTrackingNote(order.trackingNote || '');
      setDiscount(order.discount || 0);
      setGstAmount(order.gstAmount || 0);
      setDeliveryFee(order.deliveryFee || 0);
      setItemsDraft(order.items.map((it) => ({ ...it })));
    }
  }, [order]);

  useEffect(() => {
    let active = true;
    const uid = currentOrder?.userId || '';
    if (!isAdmin || !uid || uid.startsWith('guest')) {
      setCustomerProfile(null);
      return;
    }
    fetchUserProfile(uid)
      .then((prof) => {
        if (active) setCustomerProfile(prof);
      })
      .catch(() => {
        if (active) setCustomerProfile(null);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, currentOrder?.userId]);

  const draftSubtotal = useMemo(
    () => itemsDraft.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0),
    [itemsDraft]
  );
  const draftTotal = useMemo(
    () =>
      Math.max(
        0,
        Math.round(draftSubtotal - (Number(discount) || 0) + (Number(gstAmount) || 0) + (Number(deliveryFee) || 0))
      ),
    [draftSubtotal, discount, gstAmount, deliveryFee]
  );

  if (!currentOrder && !posBill) return null;

  const isThermal = Boolean(posBill);
  const itemRows = currentOrder ? computeItemPaymentBreakdown(currentOrder) : [];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadInvoice = () => {
    if (!currentOrder) return;
    const html = buildBulkInvoicesHtml([currentOrder], settings, currentOrder.orderNumber);
    downloadTextFile(html, `${currentOrder.orderNumber}-invoice.html`, 'text/html;charset=utf-8');
  };

  const handleSave = async () => {
    if (!currentOrder) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      onNotify?.('Customer name and phone are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateOrderInvoiceInFirestore(currentOrder, {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        district: district.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        paymentMethod,
        paymentStatus,
        paymentRef: paymentRef.trim(),
        trackingNote: trackingNote.trim(),
        discount: Math.max(0, Number(discount) || 0),
        gstAmount: Math.max(0, Number(gstAmount) || 0),
        deliveryFee: Math.max(0, Number(deliveryFee) || 0),
        subtotal: Math.round(draftSubtotal),
        total: draftTotal,
        items: itemsDraft,
      });
      setCurrentOrder(updated);
      setEditing(false);
      onOrderSaved?.(updated);
      onNotify?.(`Invoice ${updated.orderNumber} updated & saved!`, 'success');
    } catch {
      onNotify?.('Could not save invoice changes. Please verify fields.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleItemChange = (idx: number, field: 'name' | 'qty' | 'price', raw: string) => {
    setItemsDraft((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'name') return { ...it, name: raw };
        const num = Math.max(field === 'qty' ? 1 : 0, Number(raw) || 0);
        return { ...it, [field]: field === 'qty' ? Math.round(num) : num };
      })
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm print:bg-white print:p-0 print:static"
      role="dialog"
      aria-modal="true"
      aria-label={isThermal ? 'Thermal Receipt' : 'GST Tax Invoice'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          isThermal ? 'max-w-sm' : 'max-w-4xl'
        } max-h-[92vh] overflow-y-auto bg-white text-[#0F172A] rounded-2xl border border-[#E2E8F0] shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] print:shadow-none print:border-0 print:rounded-none print:max-h-none`}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] print:hidden">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            {isThermal
              ? '80mm Thermal Receipt Preview'
              : editing
              ? `Editing Invoice · ${currentOrder?.orderNumber}`
              : 'GST Tax Invoice Preview'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {currentOrder && isAdmin && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#BFDBFE] bg-[#FAF5EE] hover:bg-[#F5EEE6] text-[#6E1020] text-xs font-semibold transition-all duration-200 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Invoice & Payment
              </button>
            )}
            {currentOrder && editing && (
              <>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#475569] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </>
            )}
            {currentOrder && !editing && (
              <button
                type="button"
                onClick={handleDownloadInvoice}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] hover:border-[#6E1020]/60 text-[#0F172A] text-xs font-medium transition-all duration-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            )}
            {!editing && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs font-semibold transition-all duration-200 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable / Editable Document Body */}
        {currentOrder ? (
          <div className="p-6 sm:p-8 space-y-6 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/df_logo_rb_5025c004.png"
                  alt={settings.storeName}
                  className="w-10 h-10 object-contain"
                />
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight">{settings.storeName}</h2>
                  <p className="text-xs text-slate-600 max-w-xs">{settings.address}</p>
                  {settings.gstin && (
                    <p className="text-xs font-mono-num text-slate-600">GSTIN: {settings.gstin}</p>
                  )}
                </div>
              </div>
              <div className="text-right space-y-0.5 text-xs">
                <p className="text-base font-semibold uppercase tracking-wide text-[#6E1020]">
                  Tax Invoice
                </p>
                <p className="font-mono-num font-semibold">{currentOrder.orderNumber}</p>
                <p className="text-slate-500">
                  {new Date(currentOrder.createdAt).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <p className="text-slate-600">Status: {ORDER_STATUS_LABELS[currentOrder.status]}</p>
              </div>
            </div>

            {editing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <div className="space-y-2">
                  <p className="font-semibold uppercase text-[#64748B]">Billed / Shipped To</p>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer Name *"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone *"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] font-mono-num"
                    />
                    <input
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email"
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                    />
                  </div>
                  <input
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Address"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                    />
                    <input
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="District"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                    />
                    <input
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                    />
                    <input
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="Pincode"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] font-mono-num"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold uppercase text-[#64748B]">Payment Details</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-[#64748B] block mb-1">Payment Mode</span>
                      <PremiumSelect<PaymentMethod>
                        value={paymentMethod}
                        onChange={(val) => setPaymentMethod(val)}
                        ariaLabel="Payment method"
                        size="sm"
                        fullWidth
                        options={[
                          { value: 'gpay_upi', label: 'GPay / UPI' },
                          { value: 'stripe_card', label: 'Online / Card' },
                        ]}
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block mb-1">Payment Status</span>
                      <PremiumSelect<PaymentStatus>
                        value={paymentStatus}
                        onChange={(val) => setPaymentStatus(val)}
                        ariaLabel="Payment status"
                        size="sm"
                        fullWidth
                        options={[
                          { value: 'paid', label: 'Completed' },
                          { value: 'pending', label: 'Processing' },
                          { value: 'failed', label: 'Payment Not Received' },
                          { value: 'refunded', label: 'Refunded' },
                        ]}
                      />
                    </div>
                  </div>
                  <input
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Transaction / UPI Reference ID"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] font-mono-num"
                  />
                  <input
                    value={trackingNote}
                    onChange={(e) => setTrackingNote(e.target.value)}
                    placeholder="Invoice / Store Remarks Note"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1]"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Customer Profile &amp; Delivery
                    </p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#CBD5E1] text-[#334155]">
                      {currentOrder.userId && !currentOrder.userId.startsWith('guest')
                        ? 'Customer Profile'
                        : 'Guest Order'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {customerProfile?.photoUrl ? (
                      <img
                        src={customerProfile.photoUrl}
                        alt={customerProfile.displayName || currentOrder.customerName}
                        className="w-10 h-10 rounded-full object-cover border border-[#BFDBFE] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#F5EEE6] text-[#6E1020] font-semibold text-xs flex items-center justify-center shrink-0">
                        {((customerProfile?.displayName || currentOrder.customerName || 'G')
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase() || '')
                          .join('')) || 'G'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-semibold text-sm text-[#0F172A] truncate">
                          {customerProfile?.displayName || currentOrder.customerName || 'Guest Customer'}
                        </p>
                        {customerProfile?.verifiedByAdmin && (
                          <span title="Verified Customer" className="text-[#6E1020]">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <p className="font-mono-num text-[11px] text-[#475569]">
                        Ph: {currentOrder.customerPhone || customerProfile?.phone || '—'}
                      </p>
                      {(customerProfile?.email || currentOrder.customerEmail) && (
                        <p className="text-[11px] text-[#64748B] truncate">
                          {customerProfile?.email || currentOrder.customerEmail}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-[#475569] leading-relaxed pt-1 border-t border-[#E2E8F0] space-y-0.5">
                    {customerProfile?.displayName &&
                      currentOrder.customerName &&
                      customerProfile.displayName.trim().toLowerCase() !==
                        currentOrder.customerName.trim().toLowerCase() && (
                        <p className="text-[11px] text-[#64748B]">
                          Recipient: <strong className="text-[#0F172A]">{currentOrder.customerName}</strong>
                        </p>
                      )}
                    <p>{currentOrder.shippingAddress}</p>
                    <p>
                      {currentOrder.city}
                      {currentOrder.district && currentOrder.district !== currentOrder.city
                        ? `, ${currentOrder.district}`
                        : ''}
                      , {currentOrder.state} -{' '}
                      <span className="font-mono-num font-medium">{currentOrder.pincode}</span>
                    </p>
                    {customerProfile && (
                      <p className="text-[11px] text-[#6E1020] font-medium pt-0.5">
                        Member Loyalty Points: <span className="font-mono-num">{customerProfile.loyaltyPoints || 0} pts</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Payment &amp; Order Details
                    </p>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        currentOrder.paymentStatus === 'paid'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : currentOrder.paymentStatus === 'refunded'
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : currentOrder.paymentStatus === 'failed'
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {formatPaymentStatusLabel(currentOrder.paymentStatus)}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[#334155]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Method</span>
                      <span className="font-semibold text-[#0F172A]">
                        {formatPaymentMethodLabel(currentOrder.paymentMethod)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Order Date</span>
                      <span className="font-mono-num text-[#0F172A]">
                        {new Date(currentOrder.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    {currentOrder.paymentRef && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Txn Ref</span>
                        <span className="font-mono-num font-medium text-[#0F172A]">
                          {currentOrder.paymentRef}
                        </span>
                      </div>
                    )}
                    {currentOrder.courierPartner && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E2E8F0]">
                        <span className="text-[#64748B]">Courier</span>
                        <span className="text-[#0F172A] text-right">
                          {currentOrder.courierPartner}
                          {currentOrder.trackingNumber ? ` (${currentOrder.trackingNumber})` : ''}
                        </span>
                      </div>
                    )}
                    {currentOrder.trackingNote && (
                      <p className="text-[#64748B] italic pt-1 border-t border-[#E2E8F0]">
                        {currentOrder.trackingNote}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              {editing ? (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Barcode</th>
                      <th className="py-2.5 px-3 font-medium">Product Name</th>
                      <th className="py-2.5 px-3 font-medium text-right w-20">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right w-28">Rate (₹)</th>
                      <th className="py-2.5 px-3 font-medium text-right w-28">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {itemsDraft.map((it, idx) => (
                      <tr key={`${it.barcode}_${idx}`}>
                        <td className="py-2 px-3 font-mono-num text-slate-500">{it.barcode}</td>
                        <td className="py-2 px-3">
                          <input
                            value={it.name}
                            onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                            className="w-full px-2 py-1 rounded border border-[#CBD5E1] bg-white"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min={1}
                            value={it.qty}
                            onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                            className="w-full px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono-num text-right"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            min={0}
                            value={it.price}
                            onChange={(e) => handleItemChange(idx, 'price', e.target.value)}
                            className="w-full px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono-num text-right"
                          />
                        </td>
                        <td className="py-2 px-3 font-mono-num text-right font-semibold">
                          {formatINR((Number(it.price) || 0) * (Number(it.qty) || 1))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Barcode</th>
                      <th className="py-2.5 px-3 font-medium">Product</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Rate</th>
                      {currentOrder.discount > 0 && (
                        <th className="py-2.5 px-3 font-medium text-right">Discount</th>
                      )}
                      {(currentOrder.gstAmount || 0) > 0 && (
                        <th className="py-2.5 px-3 font-medium text-right">GST</th>
                      )}
                      <th className="py-2.5 px-3 font-medium text-right">Payable</th>
                      <th className="py-2.5 px-3 font-medium">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {itemRows.map((row, idx) => (
                      <tr key={`${row.barcode}_${idx}`}>
                        <td className="py-2.5 px-3 font-mono-num text-slate-500">{row.barcode}</td>
                        <td className="py-2.5 px-3 font-medium">
                          <span>{row.name}</span>
                          {row.selectedColor && (
                            <span className="inline-flex items-center gap-1 ml-2 text-[10px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-full">
                              <span
                                className="w-2 h-2 rounded-full border border-black/20"
                                style={{ backgroundColor: row.selectedColorHex || '#6E1020' }}
                              />
                              {row.selectedColor}
                            </span>
                          )}
                          {row.selectedSize && (
                            <span className="inline-flex items-center ml-1.5 text-[10px] font-mono-num font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full">
                              Size: {row.selectedSize}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-right">{row.qty}</td>
                        <td className="py-2.5 px-3 font-mono-num text-right">{formatINR(row.unitPrice)}</td>
                        {currentOrder.discount > 0 && (
                          <td className="py-2.5 px-3 font-mono-num text-right text-emerald-700">
                            {row.discountShare > 0 ? `-${formatINR(row.discountShare)}` : '—'}
                          </td>
                        )}
                        {(currentOrder.gstAmount || 0) > 0 && (
                          <td className="py-2.5 px-3 font-mono-num text-right">
                            {row.gstShare > 0 ? formatINR(row.gstShare) : '—'}
                          </td>
                        )}
                        <td className="py-2.5 px-3 font-mono-num text-right font-semibold">
                          {formatINR(row.payableAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-600 whitespace-nowrap">
                          {row.paymentMethodLabel} · {row.paymentStatusLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {isReturnOrder(currentOrder) && (
              <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900 space-y-1">
                <p className="font-semibold uppercase tracking-wide">
                  {(currentOrder.returnType || 'return') === 'exchange' ? 'Exchange' : 'Return'} & Refund Details
                </p>
                <p>Status: <strong>{ORDER_STATUS_LABELS[currentOrder.status]}</strong></p>
                {currentOrder.returnReason && <p>Reason: {currentOrder.returnReason}</p>}
                {currentOrder.trackingNote && <p>Store Note: {currentOrder.trackingNote}</p>}
              </div>
            )}

            <div className="flex justify-end">
              {editing ? (
                <div className="w-full max-w-sm space-y-2 text-xs p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-mono-num font-medium">{formatINR(draftSubtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-slate-600">Discount (₹)</span>
                    <input
                      type="number"
                      min={0}
                      value={discount}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-28 px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono-num text-right"
                    />
                  </div>
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-slate-600">GST Amount (₹)</span>
                    <input
                      type="number"
                      min={0}
                      value={gstAmount}
                      onChange={(e) => setGstAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-28 px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono-num text-right"
                    />
                  </div>
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-slate-600">Delivery Charge (₹)</span>
                    <input
                      type="number"
                      min={0}
                      value={deliveryFee}
                      onChange={(e) => setDeliveryFee(Math.max(0, Number(e.target.value) || 0))}
                      className="w-28 px-2 py-1 rounded border border-[#CBD5E1] bg-white font-mono-num text-right"
                    />
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold">
                    <span>Grand Total</span>
                    <span className="font-mono-num">{formatINR(draftTotal)}</span>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-xs space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-mono-num">{formatINR(currentOrder.subtotal)}</span>
                  </div>
                  {currentOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount {currentOrder.couponCode ? `(${currentOrder.couponCode})` : ''}</span>
                      <span className="font-mono-num">-{formatINR(currentOrder.discount)}</span>
                    </div>
                  )}
                  {(currentOrder.gstAmount || 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">GST ({settings.gstPercent}%)</span>
                      <span className="font-mono-num">{formatINR(currentOrder.gstAmount || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">Delivery Charge</span>
                    <span className="font-mono-num">
                      {currentOrder.deliveryFee === 0 ? 'FREE' : formatINR(currentOrder.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold">
                    <span>Grand Total</span>
                    <span className="font-mono-num">{formatINR(currentOrder.total)}</span>
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 text-center pt-4 border-t border-slate-100">
              Thank you for shopping at {settings.storeName}. This is a computer-generated GST invoice.
            </p>
          </div>
        ) : posBill ? (
          <div className="p-5 space-y-3 font-mono-num text-xs">
            <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-0.5">
              <p className="text-lg font-bold tracking-tight">{settings.storeName}</p>
              <p className="text-[11px] text-slate-600">{settings.address}</p>
              {settings.gstin && <p className="text-[11px]">GSTIN: {settings.gstin}</p>}
              <p className="text-[11px] font-semibold pt-1">SHOWROOM CASH MEMO</p>
            </div>

            <div className="flex justify-between text-[11px]">
              <span>Bill: {posBill.billNumber}</span>
              <span>{new Date(posBill.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            {(posBill.customerName || posBill.customerPhone) && (
              <p className="text-[11px] text-slate-600">
                Cust: {posBill.customerName || 'Walk-in'}{' '}
                {posBill.customerPhone ? `(${posBill.customerPhone})` : ''}
              </p>
            )}

            <div className="border-y border-dashed border-slate-300 py-2 space-y-1.5">
              {posBill.items.map((it, idx) => (
                <div key={`${it.barcode}_${idx}`} className="flex justify-between gap-2">
                  <span className="truncate">
                    {it.barcode} {it.name} ×{it.qty}
                  </span>
                  <span className="shrink-0">{formatINR(it.price * it.qty)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(posBill.subtotal)}</span>
              </div>
              {posBill.discount > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatINR(posBill.discount)}</span>
                </div>
              )}
              {posBill.gstAmount > 0 && (
                <div className="flex justify-between">
                  <span>GST ({settings.gstPercent}%)</span>
                  <span>{formatINR(posBill.gstAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-dashed border-slate-300">
                <span>TOTAL</span>
                <span>{formatINR(posBill.total)}</span>
              </div>
              <p className="text-right uppercase pt-1">Paid via: {posBill.paymentMode}</p>
            </div>

            <p className="text-center text-[10px] text-slate-500 pt-2 border-t border-dashed border-slate-300">
              Visit again · Exchange within 7 days with bill
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
