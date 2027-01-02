import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { UpiPaymentPanel } from './UpiPaymentPanel';
import { ProductVisual } from './ProductVisual';
import { SILK_EASE, SPRING_CRISP, SPRING_SOFT } from './MotionPrimitives';
import { BagPackPreviewStrip, OrderPackIntoBagAnimation } from './ActionEffects';
import type { User } from 'firebase/auth';
import type { Translations } from '../data/i18n';
import {
  createOrderInFirestore,
  peekNextOrderNumber,
  triggerBrowserPushNotification,
} from '../lib/storeService';
import { saveFullUserProfile } from '../lib/accountService';
import type {
  CartItem,
  Coupon,
  DeliveryMethod,
  OrderRecord,
  PaymentMethod,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  buildUpiAppLinks,
  buildUpiUri,
  calculateOrderTotals,
  checkPincodeDelivery,
  DELIVERY_OPTIONS,
  formatINR,
  formatOrderNumber,
  getCartItemKey,
  normalizeShippingRates,
  normalizeUpiId,
  ORDER_NUMBER_START,
  type PincodeCheckResult,
  SHIPPING_ZONE_META,
  verifyPincodeRealTime,
} from '../utils/commerce';

interface CartCheckoutDrawerProps {
  open: boolean;
  initialStep?: 'cart' | 'checkout';
  onClose: () => void;
  items: CartItem[];
  products?: Product[];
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
  products = [],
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
  // Flow: cart -> checkout (address) -> payment (UPI QR + App) -> success (Your Order Placed!) | payment_cancelled (Pay Again)
  const [step, setStep] = useState<'cart' | 'checkout' | 'payment' | 'payment_cancelled' | 'success'>(initialStep);
  const [guestMode, setGuestMode] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState('');

  // Standard Delivery only & UPI Only
  const deliveryMethod: DeliveryMethod = 'standard';
  const paymentMethod: PaymentMethod = 'gpay_upi';
  const [draftOrderNumber, setDraftOrderNumber] = useState('');
  const [appPickerOpen, setAppPickerOpen] = useState(false);
  const [upiAppLaunched, setUpiAppLaunched] = useState(false);
  const [showReturnPrompt, setShowReturnPrompt] = useState(false);
  const [lastLaunchedApp, setLastLaunchedApp] = useState('');

  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.address || '');
  const [sameBilling, setSameBilling] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');
  const [district, setDistrict] = useState(profile?.city || 'Virudhunagar');
  const [city, setCity] = useState(profile?.city || 'Virudhunagar');
  const [stateName, setStateName] = useState(profile?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(profile?.pincode || '');
  const [pincodeChecking, setPincodeChecking] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<PincodeCheckResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setAppPickerOpen(false);
      setUpiAppLaunched(false);
      setShowReturnPrompt(false);
    }
  }, [open, initialStep]);

  // Detect user returning from GPay / PhonePe / Paytm / UPI app so we ask if payment succeeded or was cancelled
  useEffect(() => {
    if (!open || step !== 'payment' || !upiAppLaunched) return;
    let hiddenAt = 0;

    const triggerReturnCheck = () => {
      setShowReturnPrompt(true);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
      } else if (hiddenAt === 0 || Date.now() - hiddenAt > 250) {
        triggerReturnCheck();
      }
    };

    const handleFocus = () => {
      triggerReturnCheck();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [open, step, upiAppLaunched]);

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
    setDistrict('');
    setPincodeResult(checkPincodeDelivery(digits, undefined, settings.shippingRates));

    const timer = window.setTimeout(() => {
      verifyPincodeRealTime(digits, settings.shippingRates).then((res) => {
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
  }, [pincode, settings.shippingRates]);

  const merchantUpi = normalizeUpiId(settings.upiId);
  const shippingLocation = useMemo(
    () => ({
      pincode,
      district: pincode.replace(/\D/g, '').length === 6 ? pincodeResult?.district || '' : district,
      shippingRates: settings.shippingRates,
    }),
    [pincode, pincodeResult?.district, district, settings.shippingRates]
  );

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        items,
        deliveryMethod,
        appliedCoupon,
        settings.gstPercent,
        settings.freeShippingThreshold,
        shippingLocation
      ),
    [items, deliveryMethod, appliedCoupon, settings.gstPercent, settings.freeShippingThreshold, shippingLocation]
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

  const isAndroid = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /android/i.test(navigator.userAgent);
  }, []);

  const upiAppLinks = useMemo(
    () =>
      buildUpiAppLinks({
        upiId: merchantUpi,
        merchantName: settings.storeName,
        amount: totals.total,
        orderNumber: draftOrderNumber || formatOrderNumber(ORDER_NUMBER_START),
      }),
    [merchantUpi, settings.storeName, totals.total, draftOrderNumber]
  );

  const upiAppChoices = [
    {
      id: 'gpay',
      label: 'Google Pay (GPay)',
      shortLabel: 'GPay',
      subtitle: 'Fast UPI payment',
      badge: 'GP',
      badgeClass: 'bg-blue-600 text-white',
      href: isAndroid ? upiAppLinks.gpayAndroid : upiAppLinks.gpay,
    },
    {
      id: 'phonepe',
      label: 'PhonePe',
      shortLabel: 'PhonePe',
      subtitle: 'UPI & bank transfer',
      badge: 'Pe',
      badgeClass: 'bg-purple-700 text-white',
      href: isAndroid ? upiAppLinks.phonepeAndroid : upiAppLinks.phonepe,
    },
    {
      id: 'paytm',
      label: 'Paytm UPI',
      shortLabel: 'Paytm',
      subtitle: 'Paytm app UPI',
      badge: 'PT',
      badgeClass: 'bg-sky-500 text-white',
      href: isAndroid ? upiAppLinks.paytmAndroid : upiAppLinks.paytm,
    },
    {
      id: 'any',
      label: 'Any UPI App',
      shortLabel: 'UPI App',
      subtitle: 'BHIM, Amazon Pay, Cred & more',
      badge: '₹',
      badgeClass: 'bg-[#0F172A] text-white dark:bg-[#9E2438]',
      href: upiAppLinks.universal,
    },
  ];

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg('Coupon code not found or inactive.');
      return;
    }
    const test = calculateOrderTotals(
      items,
      deliveryMethod,
      found,
      settings.gstPercent,
      settings.freeShippingThreshold,
      shippingLocation
    );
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
      const nextOrderNum = !isGuest
        ? await peekNextOrderNumber()
        : formatOrderNumber(ORDER_NUMBER_START);
      setDraftOrderNumber(nextOrderNum);
    }
    setAppPickerOpen(false);
    setUpiAppLaunched(false);
    setShowReturnPrompt(false);
    setLastLaunchedApp('');
    setStep('payment');
  };

  // User clicked a UPI app inside the Buy Now picker — launch deep link & watch for return redirect
  const handleSelectUpiApp = (appLabel: string) => {
    setAppPickerOpen(false);
    setLastLaunchedApp(appLabel);
    setUpiAppLaunched(true);
    setShowReturnPrompt(false);
    onNotify(`Opening ${appLabel} with ${formatINR(totals.total)} pre-filled…`, 'info');
  };

  // User exited / cancelled without completing payment — do NOT save any order!
  const handleCancelPayment = () => {
    setAppPickerOpen(false);
    setUpiAppLaunched(false);
    setShowReturnPrompt(false);
    setStep('payment_cancelled');
    onNotify('Payment cancelled. No order was placed.', 'info');
  };

  const handlePayAgain = () => {
    setUpiAppLaunched(false);
    setShowReturnPrompt(false);
    setStep('payment');
    setAppPickerOpen(true);
  };

  // Step 3 -> Step 4: Create order & show "Your Order Placed" after user completes UPI payment (NO UTR required!)
  const handleConfirmPaymentAndPlaceOrder = async () => {
    if (items.length === 0) return;

    const isGuest = !user;
    const cleanPin = pincode.replace(/\D/g, '');
    const pinCheck = pincodeResult;
    const finalName = customerName.trim() || user?.displayName || 'Customer';
    const finalCity = pinCheck?.city || city.trim() || pinCheck?.district || 'Virudhunagar';
    const finalDistrict = pinCheck?.district || district.trim() || finalCity;
    const guestSeqKey = 'devitex_guest_order_seq';
    const nextGuestOrderNum = (() => {
      try {
        const stored = Number(window.localStorage.getItem(guestSeqKey) || '');
        const seq = Number.isFinite(stored) && stored >= ORDER_NUMBER_START ? Math.floor(stored) : ORDER_NUMBER_START;
        return formatOrderNumber(seq);
      } catch {
        return formatOrderNumber(ORDER_NUMBER_START);
      }
    })();
    const orderNum = isGuest ? nextGuestOrderNum : draftOrderNumber || formatOrderNumber(ORDER_NUMBER_START);
    const autoRef = `UPI-${orderNum}`;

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
        // Keep 'pending' until store team verifies the actual UPI credit in bank statement.
        paymentStatus: 'pending',
        paymentRef: autoRef,
        couponCode: totals.couponValid ? appliedCoupon?.code : '',
        discount: totals.discount,
        gstAmount: totals.gstAmount,
        subtotal: totals.subtotal,
        total: totals.total,
        status: 'placed',
        trackingNote: `UPI payment confirmed by customer (${autoRef}). Standard Delivery (${pinCheck?.etaLabel || '1–5 business days'}${pinCheck?.expectedDateRange ? `, Est. ${pinCheck.expectedDateRange}` : ''}).`,
        items: items.map((it) => {
          const matchedProduct = products.find(
            (p) => p.id === it.productId || (it.barcode && p.barcode === it.barcode)
          );
          const matchedVariant = it.selectedColor
            ? matchedProduct?.colorVariants?.find(
                (v) => v.name.toLowerCase() === it.selectedColor!.toLowerCase()
              )
            : undefined;
          const resolvedImg = (
            matchedVariant?.imageUrl ||
            it.imageUrl ||
            matchedProduct?.imageUrl ||
            ''
          ).trim();
          const safeOrderImageUrl =
            resolvedImg && !resolvedImg.startsWith('data:') && resolvedImg.length <= 800
              ? resolvedImg
              : undefined;
          return {
            productId: it.productId,
            barcode: it.barcode,
            name: it.name,
            category: it.category,
            price: it.price,
            qty: it.qty,
            ...(safeOrderImageUrl ? { imageUrl: safeOrderImageUrl } : {}),
            ...(it.selectedColor ? { selectedColor: it.selectedColor } : {}),
            ...(it.selectedColorHex ? { selectedColorHex: it.selectedColorHex } : {}),
            ...(it.selectedSize ? { selectedSize: it.selectedSize } : {}),
          };
        }),
      };

      let orderId: string;
      let finalOrderNumber = orderNum;
      if (isGuest) {
        orderId = `guest_${Date.now()}`;
        try {
          const prev = Number(window.localStorage.getItem(guestSeqKey) || '');
          const next = (Number.isFinite(prev) && prev >= ORDER_NUMBER_START ? Math.floor(prev) : ORDER_NUMBER_START) + 1;
          window.localStorage.setItem(guestSeqKey, String(next));
        } catch {
          // ignore storage errors
        }
      } else {
        const createdMeta = await createOrderInFirestore(orderDraft);
        orderId = createdMeta.id;
        finalOrderNumber = createdMeta.orderNumber;
      }

      const finalPaymentRef = `UPI-${finalOrderNumber}`;
      const created: OrderRecord = {
        ...orderDraft,
        orderNumber: finalOrderNumber,
        paymentRef: finalPaymentRef,
        trackingNote: orderDraft.trackingNote?.replace(autoRef, finalPaymentRef),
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
      setUpiAppLaunched(false);
      setShowReturnPrompt(false);
      setStep('success');
      triggerBrowserPushNotification(
        `DEVITEX Order ${created.orderNumber}`,
        `Your order is placed for ${formatINR(created.total)}. View invoice & tracking inside Orders.`
      );
      onNotify(`Your order ${created.orderNumber} is placed! Thank you.`, 'success');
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
      ? 'Pay via UPI'
      : step === 'payment_cancelled'
      ? 'Payment Cancelled'
      : 'Your Order Placed';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cart-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: SILK_EASE }}
          onClick={closeAndReset}
          className="fixed inset-0 z-50 flex justify-end bg-[#020617]/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.cartTitle}
        >
          <motion.div
            key="cart-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={SPRING_SOFT}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg h-full bg-white dark:bg-[#0F172A] border-l border-[#E2E8F0] dark:border-[#1E293B] flex flex-col shadow-2xl"
          >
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
                  : 'Step 2 of 2 · Scan QR or tap Buy Now to select UPI app'}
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
        <div className="no-scrollbar flex-1 overflow-y-auto px-6 py-5 space-y-5 overflow-x-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: SILK_EASE }}
              className="space-y-5"
            >
          {step === 'success' && confirmedOrder ? (
            /* Step 4: Thank You — Order Packed & Sealed into Bag Animation! */
            <div className="text-center py-4 space-y-4">
              <div className="flex justify-center">
                <OrderPackIntoBagAnimation
                  itemImageUrl={confirmedOrder.items[0]?.imageUrl}
                  itemCount={confirmedOrder.items.reduce((s, it) => s + it.qty, 0)}
                  orderNumber={confirmedOrder.orderNumber}
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  Your Order Placed
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Thank you, {confirmedOrder.customerName}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                  Order <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{confirmedOrder.orderNumber}</span> has been placed successfully! Our store team will verify the UPI payment and dispatch promptly.
                </p>
              </div>

              <div className="text-left bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment Method</span>
                  <span className="font-medium font-mono-num">UPI · {merchantUpi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Order Ref</span>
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
                  className="px-6 py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white text-sm font-medium hover:bg-[#520B17] dark:hover:bg-[#B83349] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : step === 'payment_cancelled' ? (
            /* Payment Cancelled State — shown if customer exits without paying */
            <div className="text-center py-8 space-y-5">
              <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-center mx-auto">
                <XCircle className="w-9 h-9 text-rose-600 dark:text-rose-400" />
              </div>
              <div className="space-y-2 max-w-sm mx-auto">
                <h3 className="font-display text-3xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Payment Cancelled
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  You exited without completing the UPI payment. <strong>No order was placed</strong> and your bag items are safely saved.
                </p>
              </div>

              <div className="text-left bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Pending Amount</span>
                  <span className="font-mono-num font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {formatINR(totals.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">UPI ID</span>
                  <span className="font-mono-num font-medium text-[#6E1020] dark:text-[#DFB15B]">
                    {merchantUpi}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Status</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    Cancelled · Not Paid
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handlePayAgain}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#6E1020] hover:bg-[#520B17] dark:bg-[#9E2438] dark:hover:bg-[#B83349] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Pay Again · {formatINR(totals.total)}
                </button>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                  >
                    Edit Address
                  </button>
                  <button
                    type="button"
                    onClick={closeAndReset}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          ) : step === 'payment' ? (
            /* Step 3: UPI QR + Buy Now -> UPI App Picker -> Return Redirect Status */
            <div className="space-y-4">
              {(showReturnPrompt || upiAppLaunched) && (
                <div
                  role="region"
                  aria-label="UPI payment status confirmation"
                  className={`p-4 rounded-2xl border-2 space-y-3 ${
                    showReturnPrompt
                      ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40'
                      : 'border-[#C4933F] dark:border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/25'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {showReturnPrompt
                        ? `Returned from ${lastLaunchedApp || 'UPI App'} — did you pay?`
                        : `Complete ${formatINR(totals.total)} in ${lastLaunchedApp || 'your UPI app'}`}
                    </p>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {showReturnPrompt
                        ? 'Confirm below to redirect to Order Placed or Payment Cancelled.'
                        : 'Once you return after paying, confirm below to place your order or cancel.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmPaymentAndPlaceOrder}
                      className="py-2.5 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? 'Placing Order…' : 'Paid · Place Order'}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleCancelPayment}
                      className="py-2.5 px-3 rounded-full border border-rose-300 dark:border-rose-700 bg-white dark:bg-[#0F172A] text-rose-600 dark:text-rose-400 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      Not Paid · Cancel
                    </button>
                  </div>
                </div>
              )}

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
                orderNumber={draftOrderNumber || formatOrderNumber(ORDER_NUMBER_START)}
                upiUri={upiUri}
                whatsappNumber={settings.whatsappNumber}
                onNotify={onNotify}
              />

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] text-center leading-relaxed">
                Tap <strong>Buy Now</strong> below to choose your UPI app and pay <strong>{formatINR(totals.total)}</strong>. When you return here, you will see Order Placed or Payment Cancelled.
              </p>
            </div>
          ) : step === 'cart' ? (
            items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="text-[#64748B] dark:text-[#94A3B8] text-sm">{t.emptyCart}</p>
                <button
                  type="button"
                  onClick={closeAndReset}
                  className="text-sm font-medium text-[#6E1020] dark:text-[#DFB15B] hover:underline cursor-pointer"
                >
                  Browse DEVITEX catalog
                </button>
              </div>
            ) : (
              <>
                <BagPackPreviewStrip
                  itemCount={items.reduce((s, it) => s + it.qty, 0)}
                  firstImageUrl={
                    items[0]?.imageUrl ||
                    products.find((p) => p.id === items[0]?.productId)?.imageUrl
                  }
                />
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  <AnimatePresence initial={false}>
                  {items.map((item) => {
                    const itemKey = getCartItemKey(item);
                    const catalogProduct = products.find(
                      (p) => p.id === item.productId || (item.barcode && p.barcode === item.barcode)
                    );
                    const variantObj = item.selectedColor
                      ? catalogProduct?.colorVariants?.find(
                          (v) => v.name.toLowerCase() === item.selectedColor!.toLowerCase()
                        )
                      : undefined;
                    const resolvedImage =
                      (variantObj?.imageUrl || item.imageUrl || catalogProduct?.imageUrl || '').trim() ||
                      undefined;
                    const visualProduct: Product = catalogProduct || {
                      id: item.productId,
                      barcode: item.barcode,
                      name: item.name,
                      category: item.category,
                      price: item.price,
                      stockQty: item.maxStock,
                      imageUrl: item.imageUrl,
                      active: true,
                    };
                    return (
                    <motion.div
                      key={itemKey}
                      layout
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24, height: 0, paddingTop: 0, paddingBottom: 0 }}
                      transition={SPRING_CRISP}
                      className="py-4 flex items-start gap-3.5 overflow-hidden"
                    >
                      <div className="w-16 h-20 rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] shrink-0">
                        <ProductVisual
                          product={visualProduct}
                          imageUrlOverride={resolvedImage}
                          colorTintHex={item.selectedColorHex}
                          forcePhoto
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-mono-num text-[#94A3B8]">#{item.barcode}</p>
                        <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {item.name}
                        </p>
                        {(item.selectedColor || item.selectedSize) && (
                          <div className="flex items-center flex-wrap gap-1.5 mt-1">
                            {item.selectedColor && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[11px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                  style={{ backgroundColor: item.selectedColorHex || '#6E1020' }}
                                />
                                {item.selectedColor}
                              </span>
                            )}
                            {item.selectedSize && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FAF5EE] dark:bg-[#3B0A13]/40 border border-[#BFDBFE] dark:border-[#520B17] text-[11px] font-mono-num font-semibold text-[#6E1020] dark:text-[#C4933F]">
                                Size: {item.selectedSize}
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-sm font-mono-num text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                          {formatINR(item.price)}
                        </p>
                        <div className="inline-flex items-center border border-[#E2E8F0] dark:border-[#334155] rounded-md mt-2">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.name}`}
                            onClick={() => onUpdateQty(itemKey, item.qty - 1)}
                            className="p-1.5 text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono-num">{item.qty}</span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.name}`}
                            disabled={item.qty >= item.maxStock}
                            onClick={() => onUpdateQty(itemKey, item.qty + 1)}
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
                          onClick={() => onRemoveItem(itemKey)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#94A3B8] hover:text-rose-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                  })}
                  </AnimatePresence>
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
                        className="hover:text-[#520B17] underline underline-offset-2 cursor-pointer font-mono-num"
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
                      className="px-3 py-1.5 rounded-md bg-[#6E1020] dark:bg-[#9E2438] text-white font-medium cursor-pointer"
                    >
                      Sign In with Google
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuestMode((v) => !v)}
                      className={`px-3 py-1.5 rounded-md border font-medium cursor-pointer ${
                        guestMode
                          ? 'border-[#6E1020] bg-white dark:bg-[#0F172A] text-[#6E1020] dark:text-[#DFB15B]'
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
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6E1020] dark:text-[#DFB15B]">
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
                    placeholder="Pincode (e.g. 626001)"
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
                    className="accent-[#6E1020]"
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
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#6E1020] bg-[#FAF5EE]/60 dark:bg-[#3B0A13]/20">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked
                      readOnly
                      className="accent-[#6E1020]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {DELIVERY_OPTIONS.standard.label}
                        {totals.shippingZoneLabel ? (
                          <span className="ml-1.5 text-[11px] font-medium text-[#6E1020] dark:text-[#C4933F]">
                            · {totals.shippingZoneLabel}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {pincodeResult?.serviceable
                          ? `${pincodeResult.etaLabel} · Est. ${pincodeResult.expectedDateRange}`
                          : 'Enter your 6-digit TN pincode above for exact location shipping charge'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono-num font-semibold text-[#6E1020] dark:text-[#DFB15B] whitespace-nowrap">
                    {totals.deliveryFee === 0 ? t.free : formatINR(totals.deliveryFee)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                  {SHIPPING_ZONE_META.map((z) => {
                    const rate = normalizeShippingRates(settings.shippingRates)[z.id];
                    const active = totals.shippingZoneId === z.id;
                    return (
                      <div
                        key={z.id}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${
                          active
                            ? 'border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/30 text-[#6E1020] dark:text-[#C4933F] font-semibold'
                            : 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617]'
                        }`}
                      >
                        <span className="truncate pr-1">{z.label.replace(' Tamil Nadu', ' TN')}</span>
                        <span className="font-mono-num shrink-0">{formatINR(rate)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Note */}
              <div className="p-3.5 rounded-xl border border-[#BFDBFE] dark:border-[#3B0A13] bg-[#F8FAFC] dark:bg-[#020617] flex items-start gap-2.5 text-xs">
                <QrCode className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    UPI Payment Only · <span className="font-mono-num text-[#6E1020] dark:text-[#DFB15B]">{merchantUpi}</span>
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Your order will be placed only after you scan the QR / pay via GPay, PhonePe, or Paytm on the next screen.
                  </p>
                </div>
              </div>
            </form>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Totals & CTA */}
        {step !== 'success' && step !== 'payment_cancelled' && items.length > 0 && (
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
                <span>
                  {t.delivery}
                  {totals.shippingZoneLabel
                    ? ` (${totals.shippingZoneLabel})`
                    : totals.isLocationShipping
                    ? ''
                    : ' (est. by location)'}
                </span>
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
              <motion.button
                type="button"
                whileHover={{ scale: 1.015, y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_CRISP}
                onClick={() => setStep('checkout')}
                className="btn-silk-shimmer w-full py-2.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white text-sm font-medium cursor-pointer"
              >
                {t.checkout}
              </motion.button>
            ) : step === 'checkout' ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-medium cursor-pointer"
                >
                  Back
                </button>
                <motion.button
                  type="submit"
                  form="checkout-form"
                  whileHover={{ scale: submitting || pincodeChecking || isPincodeBlocked ? 1 : 1.015 }}
                  whileTap={{ scale: submitting || pincodeChecking || isPincodeBlocked ? 1 : 0.98 }}
                  transition={SPRING_CRISP}
                  disabled={submitting || pincodeChecking || isPincodeBlocked}
                  className="btn-silk-shimmer flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] disabled:bg-[#CBD5E1] dark:disabled:bg-[#334155] disabled:text-[#64748B] text-white text-sm font-medium cursor-pointer"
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
                </motion.button>
              </div>
            ) : (
              <div className="space-y-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: submitting ? 1 : 1.015, y: submitting ? 0 : -1 }}
                  whileTap={{ scale: submitting ? 1 : 0.98 }}
                  transition={SPRING_CRISP}
                  disabled={submitting}
                  onClick={() => setAppPickerOpen(true)}
                  className="btn-silk-shimmer w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#6E1020] hover:bg-[#520B17] dark:bg-[#9E2438] dark:hover:bg-[#B83349] disabled:bg-[#CBD5E1] dark:disabled:bg-[#334155] disabled:text-[#64748B] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  <Smartphone className="w-4 h-4" />
                  {submitting ? 'Processing…' : `Buy Now · ${formatINR(totals.total)}`}
                </motion.button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep('checkout')}
                    className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCancelPayment}
                    className="flex-1 py-2 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Cancel Payment
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Buy Now -> Select UPI App Picker Overlay */}
        <AnimatePresence>
          {appPickerOpen && step === 'payment' && (
            <motion.div
              key="upi-picker-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: SILK_EASE }}
              onClick={() => setAppPickerOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-label="Select UPI app to pay"
              className="absolute inset-0 z-20 flex items-end justify-center bg-[#020617]/55 backdrop-blur-[2px]"
            >
              <motion.div
                key="upi-picker-sheet"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={SPRING_SOFT}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#1E293B] rounded-t-3xl p-5 space-y-4 shadow-2xl"
              >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Select UPI App
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Pay <strong className="font-mono-num text-[#6E1020] dark:text-[#DFB15B]">{formatINR(totals.total)}</strong> to <span className="font-mono-num">{merchantUpi}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close UPI app selector"
                  onClick={() => setAppPickerOpen(false)}
                  className="p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {upiAppChoices.map((app) => (
                  <a
                    key={app.id}
                    href={app.href}
                    onClick={() => handleSelectUpiApp(app.shortLabel)}
                    className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] hover:border-[#6E1020] hover:bg-[#FAF5EE]/60 dark:hover:bg-[#3B0A13]/20 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${app.badgeClass}`}>
                        {app.badge}
                      </span>
                      <div className="text-left min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {app.label}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                          {app.subtitle} · {formatINR(totals.total)}
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                  </a>
                ))}
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setAppPickerOpen(false);
                    void handleConfirmPaymentAndPlaceOrder();
                  }}
                  className="w-full py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Placing Order…' : 'Already Paid via QR? Confirm Order'}
                </button>
                <button
                  type="button"
                  onClick={() => setAppPickerOpen(false)}
                  className="w-full py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  Back to QR Code
                </button>
              </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
