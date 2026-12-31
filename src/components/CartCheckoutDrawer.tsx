import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Printer,
  QrCode,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { UpiPaymentPanel } from './UpiPaymentPanel';
import type { User } from 'firebase/auth';
import type { Translations } from '../data/i18n';
import {
  createOrderInFirestore,
  triggerBrowserPushNotification,
} from '../lib/storeService';
import { saveFullUserProfile } from '../lib/accountService';
import type {
  CartItem,
  Coupon,
  DeliveryMethod,
  OrderRecord,
  PaymentMethod,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  buildUpiUri,
  calculateOrderTotals,
  checkPincodeDelivery,
  DELIVERY_OPTIONS,
  formatINR,
  type PincodeCheckResult,
  verifyPincodeRealTime,
} from '../utils/commerce';

interface CartCheckoutDrawerProps {
  open: boolean;
  initialStep?: 'cart' | 'checkout';
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  coupons: Coupon[];
  settings: StoreSettings;
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => void;
  onOrderCreated: (order: OrderRecord, isGuest: boolean) => void;
  onOrderUpdated?: (order: OrderRecord, isGuest: boolean) => void;
  onViewInvoice: (order: OrderRecord) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  t: Translations;
}

export function CartCheckoutDrawer({
  open,
  initialStep = 'cart',
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  coupons,
  settings,
  user,
  profile,
  onSignIn,
  onOrderCreated,
  onViewInvoice,
  onNotify,
  t,
}: CartCheckoutDrawerProps) {
  // Flow: cart -> checkout (address) -> payment (UPI QR + App + UTR) -> success (Order Placed & Thank You!)
  const [step, setStep] = useState<'cart' | 'checkout' | 'payment' | 'success'>(initialStep);
  const [guestMode, setGuestMode] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  // Standard Delivery only & UPI Only
  const deliveryMethod: DeliveryMethod = 'standard';
  const paymentMethod: PaymentMethod = 'gpay_upi';
  const [upiRef, setUpiRef] = useState('');
  const [draftOrderNumber, setDraftOrderNumber] = useState('');

  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.address || '');
  const [sameBilling, setSameBilling] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');
  const [district, setDistrict] = useState(profile?.city || 'Erode');
  const [city, setCity] = useState(profile?.city || 'Erode');
  const [stateName, setStateName] = useState(profile?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(profile?.pincode || '');
  const [pincodeChecking, setPincodeChecking] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<PincodeCheckResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (open) {
      setStep(initialStep);
    }
  }, [open, initialStep]);

  useEffect(() => {
    if (profile) {
      if (!customerName && profile.displayName) setCustomerName(profile.displayName);
      if (!customerPhone && profile.phone) setCustomerPhone(profile.phone);
      if (!shippingAddress && profile.address) setShippingAddress(profile.address);
      if (!pincode && profile.pincode) setPincode(profile.pincode);
    }
  }, [profile]);

  // Real-time Tamil Nadu-only pincode check whenever user types 6 digits
  useEffect(() => {
    const digits = pincode.replace(/\D/g, '');
    if (digits.length < 6) {
      setPincodeResult(null);
      setPincodeChecking(false);
      return;
    }

    let cancelled = false;
    setPincodeChecking(true);
    setPincodeResult(checkPincodeDelivery(digits));

    const timer = window.setTimeout(() => {
      verifyPincodeRealTime(digits).then((res) => {
        if (cancelled) return;
        setPincodeResult(res);
        setPincodeChecking(false);
        if (res.serviceable) {
          if (res.state) setStateName(res.state);
          if (res.district) setDistrict(res.district);
          if (res.city) setCity(res.city);
        } else if (res.state) {
          setStateName(res.state);
        }
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pincode]);

  const merchantUpi =
    settings.upiId && settings.upiId.trim().toLowerCase() !== 'devitex@okaxis'
      ? settings.upiId.trim()
      : 'msqr.deviempire.sib';

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        items,
        deliveryMethod,
        appliedCoupon,
        settings.gstPercent,
        settings.freeShippingThreshold
      ),
    [items, deliveryMethod, appliedCoupon, settings.gstPercent, settings.freeShippingThreshold]
  );

  const upiUri = useMemo(
    () =>
      draftOrderNumber
        ? buildUpiUri({
            upiId: merchantUpi,
            merchantName: settings.storeName,
            amount: totals.total,
            orderNumber: draftOrderNumber,
          })
        : '',
    [draftOrderNumber, merchantUpi, settings.storeName, totals.total]
  );

  if (!open) return null;

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg('Coupon code not found or inactive.');
      return;
    }
    const test = calculateOrderTotals(items, deliveryMethod, found, settings.gstPercent, settings.freeShippingThreshold);
    if (!test.couponValid) {
      setAppliedCoupon(null);
      setCouponMsg(test.couponReason || 'Coupon requirements not met.');
      return;
    }
    setAppliedCoupon(found);
    setCouponMsg(`Applied ${found.code} — saved ${formatINR(test.discount)}`);
  };

  // Step 2 -> Step 3: validate address & TN pincode, then open UPI payment screen (NO order created yet!)
  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const isGuest = !user;
    if (isGuest && !guestMode) {
      onSignIn();
      return;
    }
    if (user && !user.emailVerified) {
      onNotify('Please verify your email address before continuing to payment.', 'error');
      return;
    }
    if (items.length === 0) return;

    const cleanPin = pincode.replace(/\D/g, '');
    if (!customerName.trim() || !customerPhone.trim() || shippingAddress.trim().length < 5 || cleanPin.length !== 6) {
      onNotify('Please complete name, phone number, delivery address, and a valid 6-digit pincode.', 'error');
      return;
    }

    setSubmitting(true);
    let pinCheck = pincodeResult;
    if (!pinCheck || !pinCheck.verifiedLive) {
      pinCheck = await verifyPincodeRealTime(cleanPin);
      setPincodeResult(pinCheck);
    }
    setSubmitting(false);

    if (!pinCheck.valid || !pinCheck.serviceable) {
      onNotify(
        pinCheck.message || 'Sorry, delivery is currently available only within Tamil Nadu.',
        'error'
      );
      return;
    }

    if (!draftOrderNumber) {
      setDraftOrderNumber(`DVX-${String(Date.now()).slice(-6)}`);
    }
    setUpiRef('');
    setStep('payment');
  };

  // Step 3 -> Step 4: ONLY create order & show "Thank You" AFTER payment confirmation (UTR entered!)
  const handleConfirmPaymentAndPlaceOrder = async () => {
    const cleanRef = upiRef.trim();
    if (cleanRef.length < 6) {
      onNotify('Please complete UPI payment and enter your 6+ digit UTR / Transaction Ref number.', 'error');
      return;
    }
    if (items.length === 0) return;

    const isGuest = !user;
    const cleanPin = pincode.replace(/\D/g, '');
    const pinCheck = pincodeResult;
    const finalName = customerName.trim() || user?.displayName || 'Customer';
    const finalCity = pinCheck?.city || city.trim() || pinCheck?.district || 'Erode';
    const finalDistrict = pinCheck?.district || district.trim() || finalCity;
    const orderNum = draftOrderNumber || `DVX-${String(Date.now()).slice(-6)}`;

    setSubmitting(true);
    try {
      const orderDraft: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'> = {
        orderNumber: orderNum,
        userId: user ? user.uid : `guest_${Date.now()}`,
        customerName: finalName,
        customerEmail: (customerEmail || user?.email || '').trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        billingAddress: sameBilling ? shippingAddress.trim() : billingAddress.trim() || shippingAddress.trim(),
        district: finalDistrict,
        city: finalCity,
        state: 'Tamil Nadu',
        pincode: cleanPin,
        deliveryMethod,
        deliveryFee: totals.deliveryFee,
        paymentMethod,
        // Keep 'pending' until Admin verifies the UTR credit against the bank statement.
        paymentStatus: 'pending',
        paymentRef: cleanRef,
        couponCode: totals.couponValid ? appliedCoupon?.code : '',
        discount: totals.discount,
        gstAmount: totals.gstAmount,
        subtotal: totals.subtotal,
        total: totals.total,
        status: 'placed',
        trackingNote: `Payment Ref: ${cleanRef} submitted. Standard Delivery (${pinCheck?.etaLabel || '1–5 business days'}${pinCheck?.expectedDateRange ? `, Est. ${pinCheck.expectedDateRange}` : ''}).`,
        items: items.map((it) => ({
          productId: it.productId,
          barcode: it.barcode,
          name: it.name,
          category: it.category,
          price: it.price,
          qty: it.qty,
        })),
      };

      const orderId = isGuest
        ? `guest_${Date.now()}`
        : await createOrderInFirestore(orderDraft);

      const created: OrderRecord = {
        ...orderDraft,
        id: orderId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setConfirmedOrder(created);
      onOrderCreated(created, isGuest);
      if (!isGuest && user) {
        saveFullUserProfile({
          ...(profile || { userId: user.uid, displayName: finalName }),
          userId: user.uid,
          email: (customerEmail || user.email || profile?.email || '').trim(),
          displayName: finalName,
          phone: customerPhone.trim() || profile?.phone || '',
          address: shippingAddress.trim() || profile?.address || '',
          city: finalCity || profile?.city || '',
          state: 'Tamil Nadu',
          pincode: cleanPin || profile?.pincode || '',
        }).catch(() => {});
      }
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg('');
      setDraftOrderNumber('');
      setStep('success');
      triggerBrowserPushNotification(
        `DEVITEX Order ${created.orderNumber}`,
        `Order placed for ${formatINR(created.total)} (UPI Ref: ${cleanRef}). View invoice & tracking inside Orders.`
      );
      onNotify(`Payment ref submitted! Order ${created.orderNumber} placed.`, 'success');
    } catch {
      onNotify('Could not place order. Please check your details and try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const closeAndReset = () => {
    if (step === 'success') setStep('cart');
    onClose();
  };

  const isPincodeBlocked =
    pincodeResult !== null && (!pincodeResult.valid || !pincodeResult.serviceable);

  const headerTitle =
    step === 'cart'
      ? `${t.cartTitle} (${items.reduce((s, i) => s + i.qty, 0)})`
      : step === 'checkout'
      ? 'Delivery Address'
      : step === 'payment'
      ? 'Complete UPI Payment'
      : 'Order Confirmed';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#020617]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.cartTitle}
    >
      <div className="w-full max-w-lg h-full bg-white dark:bg-[#0F172A] border-l border-[#E2E8F0] dark:border-[#1E293B] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {headerTitle}
            </h2>
            {(step === 'checkout' || step === 'payment') && (
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {step === 'checkout'
                  ? 'Step 1 of 2 · Verify Tamil Nadu delivery address'
                  : 'Step 2 of 2 · Pay via UPI & enter UTR to place your order'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Close shopping bag"
            className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 'success' && confirmedOrder ? (
            /* Step 4: Thank You — ONLY shown AFTER UPI payment confirmed! */
            <div className="text-center py-6 space-y-5">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <div className="space-y-1.5">
                <h3 className="font-display text-3xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Thank you, {confirmedOrder.customerName}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                  Order <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{confirmedOrder.orderNumber}</span> placed successfully! Our store team will verify your UPI payment and dispatch promptly.
                </p>
              </div>

              <div className="text-left bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Method</span>
                  <span className="font-medium font-mono-num">UPI · {merchantUpi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">UTR / Payment Ref</span>
                  <span className="font-semibold font-mono-num text-emerald-700 dark:text-emerald-400">
                    {confirmedOrder.paymentRef}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Status</span>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    Pending Verification
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Delivery</span>
                  <span className="font-medium text-right">
                    {DELIVERY_OPTIONS.standard.label}
                    {pincodeResult?.serviceable && (
                      <span className="block text-[11px] text-emerald-600 dark:text-emerald-400">
                        {pincodeResult.etaLabel} · Est. {pincodeResult.expectedDateRange}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Ship To</span>
                  <span className="font-medium text-right truncate max-w-[210px]">
                    {confirmedOrder.city}, TN - {confirmedOrder.pincode}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-sm font-semibold">
                  <span>Grand Total Paid</span>
                  <span className="font-mono-num">{formatINR(confirmedOrder.total)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => onViewInvoice(confirmedOrder)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print GST Invoice
                </button>
                <button
                  type="button"
                  onClick={closeAndReset}
                  className="px-6 py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : step === 'payment' ? (
            /* Step 3: UPI Payment Screen — order NOT created yet! */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748B]">Deliver To</span>
                  <span className="font-medium text-right truncate max-w-[240px]">
                    {customerName} · {city}, TN - {pincode}
                  </span>
                </div>
                {pincodeResult?.serviceable && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#64748B]">Estimated Arrival</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {pincodeResult.etaLabel} ({pincodeResult.expectedDateRange})
                    </span>
                  </div>
                )}
              </div>

              <UpiPaymentPanel
                upiId={merchantUpi}
                storeName={settings.storeName}
                amount={totals.total}
                orderNumber={draftOrderNumber || 'DVX-ORDER'}
                upiUri={upiUri}
                upiRef={upiRef}
                onUpiRefChange={setUpiRef}
                whatsappNumber={settings.whatsappNumber}
                onNotify={onNotify}
              />

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] text-center leading-relaxed">
                Your order will be confirmed and placed only after you complete the UPI payment and enter your <strong>6+ digit UTR / Transaction Ref</strong> above.
              </p>
            </div>
          ) : step === 'cart' ? (
            items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="text-[#64748B] dark:text-[#94A3B8] text-sm">{t.emptyCart}</p>
                <button
                  type="button"
                  onClick={closeAndReset}
                  className="text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Browse DEVITEX catalog
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {items.map((item) => (
                    <div key={item.productId} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-mono-num text-[#94A3B8]">#{item.barcode}</p>
                        <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {item.name}
                        </p>
                        <p className="text-sm font-mono-num text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                          {formatINR(item.price)}
                        </p>
                        <div className="inline-flex items-center border border-[#E2E8F0] dark:border-[#334155] rounded-md mt-2">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.name}`}
                            onClick={() => onUpdateQty(item.productId, item.qty - 1)}
                            className="p-1.5 text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono-num">{item.qty}</span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.name}`}
                            disabled={item.qty >= item.maxStock}
                            onClick={() => onUpdateQty(item.productId, item.qty + 1)}
                            className="p-1.5 text-[#475569] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-sm font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatINR(item.price * item.qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#94A3B8] hover:text-rose-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon Section */}
                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                  <label className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    Coupon Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. DEVITEX10"
                      className="flex-1 px-3 py-2 text-sm font-mono-num uppercase rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 text-xs font-medium rounded-full bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] cursor-pointer"
                    >
                      {t.applyCoupon}
                    </button>
                  </div>
                  {couponMsg && (
                    <p className={`text-xs ${totals.couponValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {couponMsg}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
                    {coupons.filter((c) => c.active).slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCouponInput(c.code)}
                        className="hover:text-[#1E40AF] underline underline-offset-2 cursor-pointer font-mono-num"
                      >
                        {c.code} ({c.type === 'percent' ? `${c.value}%` : formatINR(c.value)} off)
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )
          ) : (
            <form id="checkout-form" onSubmit={handleProceedToPayment} className="space-y-5">
              {!user && (
                <div className="p-3.5 rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B]/40 border border-[#E2E8F0] dark:border-[#334155] space-y-2.5 text-xs">
                  <p className="text-[#334155] dark:text-[#E2E8F0]">
                    Sign in with Google for cloud order sync &amp; push alerts, or continue as a guest.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-3 py-1.5 rounded-md bg-[#1D4ED8] dark:bg-[#2563EB] text-white font-medium cursor-pointer"
                    >
                      Sign In with Google
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuestMode((v) => !v)}
                      className={`px-3 py-1.5 rounded-md border font-medium cursor-pointer ${
                        guestMode
                          ? 'border-[#1D4ED8] bg-white dark:bg-[#0F172A] text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'border-[#CBD5E1] dark:border-[#334155] text-[#334155] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {guestMode ? 'Guest Checkout Active' : 'Continue as Guest'}
                    </button>
                  </div>
                </div>
              )}

              {/* Shipping & Billing Details */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Delivery Address
                  </h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
                    Tamil Nadu Only
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Mobile Number (+91)"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                </div>
                {!user && (
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email (optional for receipt)"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                )}
                <input
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Door No., Street, Landmark"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={pincode}
                    inputMode="numeric"
                    maxLength={6}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Pincode (e.g. 638001)"
                    aria-label="Tamil Nadu Pincode"
                    className={`px-3 py-2 text-sm font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border ${
                      isPincodeBlocked
                        ? 'border-rose-500 focus:ring-rose-200'
                        : pincodeResult?.serviceable
                        ? 'border-emerald-500 focus:ring-emerald-200'
                        : 'border-[#E2E8F0] dark:border-[#334155]'
                    }`}
                  />
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City / Town"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="District"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State (Tamil Nadu)"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                </div>

                {/* Live Tamil Nadu Pincode Availability Banner */}
                {(pincodeChecking || pincodeResult) && (
                  <div
                    role="status"
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                      pincodeChecking
                        ? 'bg-[#F8FAFC] dark:bg-[#020617] border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1]'
                        : pincodeResult?.serviceable
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200'
                    }`}
                  >
                    {pincodeChecking ? (
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin mt-0.5" />
                    ) : pincodeResult?.serviceable ? (
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    )}
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold">
                        {pincodeChecking
                          ? 'Checking real-time Tamil Nadu delivery availability…'
                          : pincodeResult?.serviceable
                          ? `Delivery Available · ${pincodeResult.district || pincodeResult.zone}, Tamil Nadu`
                          : 'Delivery Unavailable'}
                      </p>
                      {pincodeResult && !pincodeChecking && (
                        <p className="text-[11px] leading-snug opacity-90">
                          {pincodeResult.serviceable ? (
                            <>
                              Standard Delivery in <strong>{pincodeResult.etaLabel}</strong> · Est. arrival{' '}
                              <strong>{pincodeResult.expectedDateRange}</strong>
                              {pincodeResult.verifiedLive ? ' (India Post verified)' : ''}
                            </>
                          ) : (
                            pincodeResult.message
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameBilling}
                    onChange={(e) => setSameBilling(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  Billing address same as delivery address
                </label>
                {!sameBilling && (
                  <input
                    required
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Billing Address"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                )}
              </div>

              {/* Delivery Option: Standard Delivery Only */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  {t.deliveryOptions}
                </h3>
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#1D4ED8] bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/20">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked
                      readOnly
                      className="accent-[#1D4ED8]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {DELIVERY_OPTIONS.standard.label}
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {pincodeResult?.serviceable
                          ? `${pincodeResult.etaLabel} · Est. ${pincodeResult.expectedDateRange}`
                          : 'Enter your Tamil Nadu pincode to calculate delivery days'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono-num font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    {totals.deliveryFee === 0 ? t.free : formatINR(totals.deliveryFee)}
                  </span>
                </div>
              </div>

              {/* Payment Note */}
              <div className="p-3.5 rounded-xl border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#F8FAFC] dark:bg-[#020617] flex items-start gap-2.5 text-xs">
                <QrCode className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    UPI Payment Only · <span className="font-mono-num text-[#1D4ED8] dark:text-[#60A5FA]">{merchantUpi}</span>
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Your order will be placed only after you scan the QR / pay via GPay, PhonePe, or Paytm on the next screen.
                  </p>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {step !== 'success' && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/80 dark:bg-[#020617]/60 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                <span>{t.subtotal}</span>
                <span className="font-mono-num">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>{t.discount} ({appliedCoupon?.code})</span>
                  <span className="font-mono-num">-{formatINR(totals.discount)}</span>
                </div>
              )}
              {totals.gstAmount > 0 && (
                <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                  <span>GST ({settings.gstPercent}%)</span>
                  <span className="font-mono-num">{formatINR(totals.gstAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                <span>{t.delivery} (Standard)</span>
                <span className="font-mono-num">
                  {totals.deliveryFee === 0 ? t.free : formatINR(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <span>{t.total}</span>
                <span className="font-mono-num">{formatINR(totals.total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white text-sm font-medium cursor-pointer"
              >
                {t.checkout}
              </button>
            ) : step === 'checkout' ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-medium cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || pincodeChecking || isPincodeBlocked}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] disabled:bg-[#CBD5E1] dark:disabled:bg-[#334155] disabled:text-[#64748B] text-white text-sm font-medium cursor-pointer"
                >
                  {submitting
                    ? 'Verifying Pincode…'
                    : isPincodeBlocked
                    ? 'Tamil Nadu Delivery Only'
                    : (
                      <>
                        <span>Proceed to Pay · {formatINR(totals.total)}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-medium cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting || upiRef.trim().length < 6}
                  onClick={handleConfirmPaymentAndPlaceOrder}
                  className="flex-1 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-[#CBD5E1] dark:disabled:bg-[#334155] disabled:text-[#64748B] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  {submitting
                    ? 'Placing Order…'
                    : upiRef.trim().length < 6
                    ? 'Enter UTR After Paying'
                    : 'I Have Paid · Place Order'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
