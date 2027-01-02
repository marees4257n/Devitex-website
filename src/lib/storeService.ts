import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AdminCostRecord,
  AnalyticsSummaryEvent,
  AppNotification,
  CategoryId,
  ChatMessage,
  ChatThread,
  Coupon,
  EnquiryRecord,
  ExpenseRecord,
  OrderRecord,
  OrderStatus,
  PosBillRecord,
  Product,
  PromoSlide,
  ReviewRecord,
  StockLogRecord,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  formatOrderNumber,
  getEffectiveProductStock,
  normalizeColorVariants,
  normalizeShippingRates,
  normalizeSizes,
  normalizeUpiId,
  ORDER_NUMBER_START,
  supportsProductSizes,
} from '../utils/commerce';
import {
  buildChatThreadId,
  sortChatMessages,
  sortChatThreads,
} from '../utils/chat';
import { isValidAdminImageUrl } from '../utils/imageUpload';
import { mapUserProfile } from './accountService';
import { db, handleFirestoreError, OperationType } from './firebase';

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapProductDoc(id: string, data: Record<string, unknown>): Product {
  const colorVariants = normalizeColorVariants(data.colorVariants);
  const category = data.category as CategoryId;
  const sizes = supportsProductSizes(category) ? normalizeSizes(data.sizes) : [];
  return {
    id,
    barcode: String(data.barcode || id.replace(/^prod_/, '')),
    name: String(data.name || ''),
    category,
    price: Number(data.price || 0),
    mrp: typeof data.mrp === 'number' ? data.mrp : undefined,
    stockQty: Number(data.stockQty || 0),
    unit: typeof data.unit === 'string' ? data.unit : 'unit',
    description: typeof data.description === 'string' ? data.description : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    colorVariants: colorVariants.length > 0 ? colorVariants : undefined,
    sizes: sizes.length > 0 ? sizes : undefined,
    featured: Boolean(data.featured),
    isNewArrival: Boolean(data.isNewArrival),
    isBestSeller: Boolean(data.isBestSeller),
    active: data.active !== false,
    isOverride: true,
  };
}

export async function fetchProductOverrides(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    console.warn('Could not fetch Firestore product overrides:', error);
    return [];
  }
}

export function subscribeToProductOverrides(cb: (items: Product[]) => void): Unsubscribe {
  const q = query(collection(db, 'products'), where('active', '==', true), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>)));
    },
    (error) => {
      console.warn('Products realtime listener error:', error);
    }
  );
}

export async function saveProductToFirestore(product: Product): Promise<void> {
  const safeBarcode = product.barcode.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
  const docId = `prod_${safeBarcode}`;
  const ref = doc(db, 'products', docId);
  const existing = await getDoc(ref);
  try {
    const canHaveSizes = supportsProductSizes(product.category);
    const cleanSizes = canHaveSizes ? normalizeSizes(product.sizes) : [];
    const cleanColors = normalizeColorVariants(product.colorVariants).map((cv) => {
      if (!canHaveSizes) {
        const { sizes: _omit, ...rest } = cv;
        void _omit;
        return rest;
      }
      return cv;
    });
    const effectiveStock =
      cleanColors.length > 0
        ? getEffectiveProductStock({ stockQty: product.stockQty, colorVariants: cleanColors })
        : Math.max(0, Math.min(100000, Math.floor(Number(product.stockQty) || 0)));

    const payload = {
      barcode: safeBarcode,
      name: product.name.trim().slice(0, 140),
      category: product.category,
      price: Math.max(0, Math.min(500000, Number(product.price) || 0)),
      mrp: Math.max(0, Math.min(500000, Number(product.mrp ?? Math.round(product.price * 1.18)))),
      stockQty: effectiveStock,
      unit: (product.unit || 'unit').slice(0, 24),
      description: (product.description || '').slice(0, 800),
      imageUrl: isValidAdminImageUrl(product.imageUrl || '') ? (product.imageUrl || '').trim() : '',
      colorVariants: cleanColors,
      sizes: cleanSizes,
      featured: Boolean(product.featured),
      isNewArrival: Boolean(product.isNewArrival),
      isBestSeller: Boolean(product.isBestSeller),
      active: product.active !== false,
      updatedAt: serverTimestamp(),
    };
    const approxImageChars =
      payload.imageUrl.length +
      payload.colorVariants.reduce((sum, v) => sum + (v.imageUrl ? v.imageUrl.length : 0), 0);
    if (approxImageChars > 900000) {
      throw new Error(
        'Too many large color photos on this product. Please remove a few or upload smaller photos.'
      );
    }
    if (existing.exists()) {
      await updateDoc(ref, {
        name: payload.name,
        category: payload.category,
        price: payload.price,
        mrp: payload.mrp,
        stockQty: payload.stockQty,
        unit: payload.unit,
        description: payload.description,
        imageUrl: payload.imageUrl,
        colorVariants: payload.colorVariants,
        sizes: payload.sizes,
        featured: payload.featured,
        isNewArrival: payload.isNewArrival,
        isBestSeller: payload.isBestSeller,
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${docId}`);
  }
}

function mapCouponDoc(id: string, data: Record<string, unknown>): Coupon {
  return {
    id,
    code: String(data.code),
    type: data.type === 'flat' ? 'flat' : 'percent',
    value: Number(data.value || 0),
    minOrder: Number(data.minOrder || 0),
    description: typeof data.description === 'string' ? data.description : '',
    active: Boolean(data.active),
  };
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCouponDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    console.warn('Could not fetch Firestore coupons:', error);
    return [];
  }
}

export function subscribeToCoupons(cb: (items: Coupon[]) => void): Unsubscribe {
  const q = query(collection(db, 'coupons'), where('active', '==', true), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => mapCouponDoc(d.id, d.data() as Record<string, unknown>)));
    },
    (error) => {
      console.warn('Coupons realtime listener error:', error);
    }
  );
}

export async function saveCouponToFirestore(coupon: Coupon): Promise<void> {
  const code = coupon.code.toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 32);
  const docId = `coupon_${code.toLowerCase()}`;
  const ref = doc(db, 'coupons', docId);
  try {
    const existing = await getDoc(ref);
    const base = {
      code,
      type: coupon.type,
      value: Math.max(1, Math.min(100000, Number(coupon.value) || 0)),
      minOrder: Math.max(0, Math.min(500000, Number(coupon.minOrder) || 0)),
      description: (coupon.description || '').slice(0, 200),
      active: Boolean(coupon.active),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${docId}`);
  }
}

export async function deleteCouponFromFirestore(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
  }
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  const ref = doc(db, 'users', profile.userId);
  try {
    const existing = await getDoc(ref);
    const refCode =
      profile.referralCode ||
      `DVX${profile.userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`;
    const payload = {
      userId: profile.userId,
      email: (profile.email || '').slice(0, 180),
      displayName: (profile.displayName || 'Customer').slice(0, 100),
      phone: (profile.phone || '').slice(0, 24),
      address: (profile.address || '').slice(0, 300),
      city: (profile.city || '').slice(0, 80),
      state: (profile.state || '').slice(0, 80),
      pincode: (profile.pincode || '').slice(0, 12),
      language: profile.language || 'en',
      notificationsEnabled: Boolean(profile.notificationsEnabled),
      referralCode: refCode.slice(0, 24),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: payload.displayName,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        state: payload.state,
        pincode: payload.pincode,
        language: payload.language,
        notificationsEnabled: payload.notificationsEnabled,
        referralCode: payload.referralCode,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, { ...payload, loyaltyPoints: 0, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.userId}`);
  }
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    return mapUserProfile(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    console.warn('Could not load user profile:', error);
    return null;
  }
}

export async function fetchAllCustomersForAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) =>
      mapUserProfile(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchWishlistIds(userId: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${userId}/wishlist`), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    console.warn('Could not fetch wishlist:', error);
    return [];
  }
}

export async function toggleWishlistInFirestore(
  userId: string,
  product: Product,
  shouldSave: boolean
): Promise<void> {
  const ref = doc(db, `users/${userId}/wishlist`, product.id);
  try {
    if (shouldSave) {
      await setDoc(ref, {
        productId: product.id,
        barcode: product.barcode,
        name: product.name.slice(0, 140),
        price: product.price,
        category: product.category,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      shouldSave ? OperationType.CREATE : OperationType.DELETE,
      `users/${userId}/wishlist/${product.id}`
    );
  }
}

export async function peekNextOrderNumber(): Promise<string> {
  try {
    const snap = await getDoc(doc(db, 'orderCounters', 'orders'));
    if (!snap.exists()) return formatOrderNumber(ORDER_NUMBER_START);
    const raw = Number(snap.data()?.nextNumber);
    return formatOrderNumber(Number.isFinite(raw) && raw >= ORDER_NUMBER_START ? raw : ORDER_NUMBER_START);
  } catch {
    return formatOrderNumber(ORDER_NUMBER_START);
  }
}

export async function createOrderInFirestore(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<{ id: string; orderNumber: string }> {
  const path = 'orders';
  try {
    const counterRef = doc(db, 'orderCounters', 'orders');
    const orderRef = doc(collection(db, path));
    const baseItems = order.items.slice(0, 40).map((it) => {
      const safeImg =
        typeof it.imageUrl === 'string' && it.imageUrl.trim() && !it.imageUrl.trim().startsWith('data:')
          ? it.imageUrl.trim().slice(0, 800)
          : '';
      return {
        productId: it.productId,
        barcode: it.barcode,
        name: it.name.slice(0, 140),
        category: it.category,
        price: it.price,
        qty: it.qty,
        ...(safeImg ? { imageUrl: safeImg } : {}),
        ...(it.selectedColor ? { selectedColor: it.selectedColor.slice(0, 40) } : {}),
        ...(it.selectedColorHex ? { selectedColorHex: it.selectedColorHex.slice(0, 12) } : {}),
        ...(it.selectedSize ? { selectedSize: it.selectedSize.slice(0, 16) } : {}),
      };
    });

    const allocatedOrderNumber = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const rawNext = counterSnap.exists() ? Number(counterSnap.data()?.nextNumber) : ORDER_NUMBER_START;
      const currentSeq =
        Number.isFinite(rawNext) && rawNext >= ORDER_NUMBER_START
          ? Math.floor(rawNext)
          : ORDER_NUMBER_START;
      const assignedOrderNumber = formatOrderNumber(currentSeq);
      const nextCounterVal = currentSeq + 1;

      if (!counterSnap.exists()) {
        tx.set(counterRef, {
          nextNumber: nextCounterVal,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(counterRef, {
          nextNumber: nextCounterVal,
          updatedAt: serverTimestamp(),
        });
      }

      const rawRef = (order.paymentRef || '').trim();
      const paymentRef =
        order.paymentMethod === 'gpay_upi' && (!rawRef || rawRef.startsWith('UPI-'))
          ? `UPI-${assignedOrderNumber}`
          : rawRef.slice(0, 120);

      const rawNote = order.trackingNote || 'Order received by DEVITEX store desk.';
      const trackingNote = (rawRef && rawRef !== paymentRef ? rawNote.replace(rawRef, paymentRef) : rawNote).slice(0, 240);

      const payload = {
        orderNumber: assignedOrderNumber.slice(0, 40),
        userId: order.userId,
        customerName: order.customerName.trim().slice(0, 120),
        customerEmail: (order.customerEmail || '').slice(0, 180),
        customerPhone: order.customerPhone.trim().slice(0, 24),
        shippingAddress: order.shippingAddress.trim().slice(0, 320),
        billingAddress: (order.billingAddress || order.shippingAddress).trim().slice(0, 320),
        district: (order.district || order.city).trim().slice(0, 80),
        city: order.city.trim().slice(0, 80),
        state: order.state.trim().slice(0, 80),
        pincode: order.pincode.trim().slice(0, 12),
        deliveryMethod: order.deliveryMethod,
        deliveryFee: order.deliveryFee,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentRef,
        couponCode: (order.couponCode || '').slice(0, 32),
        discount: order.discount,
        gstAmount: order.gstAmount ?? 0,
        subtotal: order.subtotal,
        total: order.total,
        status: 'placed' as OrderStatus,
        trackingNote,
        items: baseItems,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(orderRef, payload);
      return assignedOrderNumber;
    });

    await addDoc(collection(db, `users/${order.userId}/notifications`), {
      userId: order.userId,
      title: `Order ${allocatedOrderNumber} Placed`,
      message: `Thank you for shopping at DEVITEX! Total ${order.total.toLocaleString('en-IN')} INR.`,
      orderId: orderRef.id,
      read: false,
      createdAt: serverTimestamp(),
    });
    return { id: orderRef.id, orderNumber: allocatedOrderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapOrder(id: string, data: Record<string, unknown>): OrderRecord {
  return {
    id,
    orderNumber: String(data.orderNumber || id),
    userId: String(data.userId || ''),
    customerName: String(data.customerName || ''),
    customerEmail: typeof data.customerEmail === 'string' ? data.customerEmail : '',
    customerPhone: String(data.customerPhone || ''),
    shippingAddress: String(data.shippingAddress || ''),
    billingAddress: typeof data.billingAddress === 'string' ? data.billingAddress : '',
    district: typeof data.district === 'string' ? data.district : '',
    city: String(data.city || ''),
    state: String(data.state || ''),
    pincode: String(data.pincode || ''),
    deliveryMethod: (data.deliveryMethod as OrderRecord['deliveryMethod']) || 'standard',
    deliveryFee: Number(data.deliveryFee || 0),
    paymentMethod: (data.paymentMethod as OrderRecord['paymentMethod']) || 'cod',
    paymentStatus: (data.paymentStatus as OrderRecord['paymentStatus']) || 'pending',
    paymentRef: typeof data.paymentRef === 'string' ? data.paymentRef : '',
    couponCode: typeof data.couponCode === 'string' ? data.couponCode : '',
    discount: Number(data.discount || 0),
    gstAmount: Number(data.gstAmount || 0),
    subtotal: Number(data.subtotal || 0),
    total: Number(data.total || 0),
    status: (data.status as OrderStatus) || 'placed',
    courierPartner: typeof data.courierPartner === 'string' ? data.courierPartner : '',
    trackingNumber: typeof data.trackingNumber === 'string' ? data.trackingNumber : '',
    trackingNote: typeof data.trackingNote === 'string' ? data.trackingNote : '',
    returnReason: typeof data.returnReason === 'string' ? data.returnReason : '',
    returnType: data.returnType === 'exchange' ? 'exchange' : data.returnType === 'return' ? 'return' : undefined,
    items: Array.isArray(data.items) ? (data.items as OrderRecord['items']) : [],
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function fetchUserOrders(userId: string): Promise<OrderRecord[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrder(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  try {
    const q = query(collection(db, 'orders'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrder(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
  }
}

export async function eraseAllOrdersAndInvoicesFromFirestore(): Promise<{
  deletedOrders: number;
  deletedBills: number;
}> {
  let deletedOrders = 0;
  let deletedBills = 0;

  try {
    // Delete all orders in batches until collection is empty
    while (true) {
      const snap = await getDocs(query(collection(db, 'orders'), limit(100)));
      if (snap.empty) break;
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      deletedOrders += snap.size;
      if (snap.size < 100) break;
    }

    // Delete all showroom POS bills/invoices in batches until collection is empty
    while (true) {
      const snap = await getDocs(query(collection(db, 'posBills'), limit(100)));
      if (snap.empty) break;
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      deletedBills += snap.size;
      if (snap.size < 100) break;
    }

    return { deletedOrders, deletedBills };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'orders');
  }
}

export async function updateOrderStatusInFirestore(
  order: OrderRecord,
  newStatus: OrderStatus,
  trackingNote: string,
  paymentStatus?: OrderRecord['paymentStatus'],
  courierPartner?: string,
  trackingNumber?: string
): Promise<void> {
  const ref = doc(db, 'orders', order.id);
  try {
    const updates: Record<string, unknown> = {
      status: newStatus,
      trackingNote: trackingNote.slice(0, 240),
      paymentStatus: paymentStatus || order.paymentStatus,
      updatedAt: serverTimestamp(),
    };
    if (courierPartner !== undefined) updates.courierPartner = courierPartner.slice(0, 80);
    if (trackingNumber !== undefined) updates.trackingNumber = trackingNumber.slice(0, 80);

    await updateDoc(ref, updates);

    if (order.userId && !order.userId.startsWith('guest_')) {
      await addDoc(collection(db, `users/${order.userId}/notifications`), {
        userId: order.userId,
        title: `Order ${order.orderNumber} ${newStatus.replace(/_/g, ' ')}`,
        message: trackingNote.slice(0, 360),
        orderId: order.id,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function submitCustomerUpiRefInFirestore(
  order: OrderRecord,
  upiRef: string
): Promise<OrderRecord> {
  const cleanRef = upiRef.trim().slice(0, 120);
  const trackingNote = `Customer submitted UPI Ref: ${cleanRef}. Awaiting store verification.`.slice(0, 240);
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      paymentRef: cleanRef,
      trackingNote,
      updatedAt: serverTimestamp(),
    });
    return {
      ...order,
      paymentRef: cleanRef,
      trackingNote,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    throw error;
  }
}

export async function updateOrderInvoiceInFirestore(
  order: OrderRecord,
  patch: Partial<
    Pick<
      OrderRecord,
      | 'customerName'
      | 'customerEmail'
      | 'customerPhone'
      | 'shippingAddress'
      | 'billingAddress'
      | 'district'
      | 'city'
      | 'state'
      | 'pincode'
      | 'paymentMethod'
      | 'paymentStatus'
      | 'paymentRef'
      | 'deliveryFee'
      | 'discount'
      | 'gstAmount'
      | 'subtotal'
      | 'total'
      | 'trackingNote'
      | 'items'
    >
  >
): Promise<OrderRecord> {
  const ref = doc(db, 'orders', order.id);
  const next: OrderRecord = {
    ...order,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  const payload: Record<string, unknown> = {
    customerName: (next.customerName || 'Customer').trim().slice(0, 120),
    customerPhone: (next.customerPhone || '000000').trim().slice(0, 24),
    shippingAddress: (next.shippingAddress || 'Showroom Pickup').trim().slice(0, 320),
    city: (next.city || 'Virudhunagar').trim().slice(0, 80),
    state: (next.state || 'Tamil Nadu').trim().slice(0, 80),
    pincode: (next.pincode || '626001').trim().slice(0, 12),
    deliveryFee: Math.max(0, Math.min(5000, Number(next.deliveryFee) || 0)),
    paymentMethod: next.paymentMethod,
    paymentStatus: next.paymentStatus,
    discount: Math.max(0, Math.min(500000, Number(next.discount) || 0)),
    gstAmount: Math.max(0, Math.min(500000, Number(next.gstAmount) || 0)),
    subtotal: Math.max(0, Math.min(2000000, Number(next.subtotal) || 0)),
    total: Math.max(0, Math.min(2000000, Number(next.total) || 0)),
    items: (next.items || []).map((it) => ({
      productId: it.productId,
      barcode: it.barcode,
      name: it.name.trim().slice(0, 140),
      category: it.category,
      price: Math.max(0, Number(it.price) || 0),
      qty: Math.max(1, Math.round(Number(it.qty) || 1)),
      ...(it.selectedColor ? { selectedColor: it.selectedColor.slice(0, 40) } : {}),
      ...(it.selectedColorHex ? { selectedColorHex: it.selectedColorHex.slice(0, 12) } : {}),
      ...(it.selectedSize ? { selectedSize: it.selectedSize.slice(0, 16) } : {}),
    })),
    updatedAt: serverTimestamp(),
  };
  if (next.customerEmail !== undefined) payload.customerEmail = next.customerEmail.trim().slice(0, 180);
  if (next.billingAddress !== undefined) payload.billingAddress = next.billingAddress.trim().slice(0, 320);
  if (next.district !== undefined) payload.district = next.district.trim().slice(0, 80);
  if (next.paymentRef !== undefined) payload.paymentRef = next.paymentRef.trim().slice(0, 120);
  if (next.trackingNote !== undefined) payload.trackingNote = next.trackingNote.trim().slice(0, 240);

  try {
    await updateDoc(ref, payload);
    return {
      ...next,
      customerName: payload.customerName as string,
      customerPhone: payload.customerPhone as string,
      shippingAddress: payload.shippingAddress as string,
      city: payload.city as string,
      state: payload.state as string,
      pincode: payload.pincode as string,
      deliveryFee: payload.deliveryFee as number,
      discount: payload.discount as number,
      gstAmount: payload.gstAmount as number,
      subtotal: payload.subtotal as number,
      total: payload.total as number,
      items: payload.items as OrderRecord['items'],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  const ref = doc(db, 'orders', orderId);
  try {
    await updateDoc(ref, {
      status: 'cancelled',
      trackingNote: 'Cancelled by customer prior to dispatch.',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function requestOrderReturn(
  orderId: string,
  reason: string,
  returnType: 'return' | 'exchange' = 'return'
): Promise<void> {
  const ref = doc(db, 'orders', orderId);
  const label = returnType === 'exchange' ? 'Exchange' : 'Return';
  try {
    await updateDoc(ref, {
      status: 'return_requested',
      returnType,
      returnReason: reason.trim().slice(0, 300),
      trackingNote: `${label} requested: ${reason.trim().slice(0, 200)}`,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export function subscribeUserNotifications(
  userId: string,
  cb: (items: AppNotification[]) => void
): Unsubscribe {
  const q = query(
    collection(db, `users/${userId}/notifications`),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || userId),
            title: String(data.title || ''),
            message: String(data.message || ''),
            orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
            read: Boolean(data.read),
            createdAt: toIso(data.createdAt),
          };
        })
      );
    },
    (error) => console.warn('Notifications listener error:', error)
  );
}

export async function markNotificationRead(userId: string, notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, `users/${userId}/notifications`, notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}/notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(userId: string, items: AppNotification[]): Promise<void> {
  for (const n of items) {
    if (!n.read) {
      await markNotificationRead(userId, n.id).catch(() => {});
    }
  }
}

export async function fetchReviewsForProduct(productId: string): Promise<ReviewRecord[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('rating', '>=', 1),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId),
          userId: String(data.userId),
          userName: String(data.userName || 'Verified Shopper'),
          rating: Number(data.rating || 5),
          title: typeof data.title === 'string' ? data.title : '',
          comment: String(data.comment || ''),
          adminReply: typeof data.adminReply === 'string' ? data.adminReply : '',
          approved: data.approved !== false,
          createdAt: toIso(data.createdAt),
        };
      })
      .filter((r) => r.approved !== false)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    console.warn('Could not load reviews:', error);
    return [];
  }
}

export async function fetchAllReviewsForAdmin(): Promise<ReviewRecord[]> {
  try {
    const q = query(collection(db, 'reviews'), where('rating', '>=', 1), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          productId: String(data.productId),
          userId: String(data.userId),
          userName: String(data.userName || 'Shopper'),
          rating: Number(data.rating || 5),
          title: typeof data.title === 'string' ? data.title : '',
          comment: String(data.comment || ''),
          adminReply: typeof data.adminReply === 'string' ? data.adminReply : '',
          approved: data.approved !== false,
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function moderateReviewInFirestore(
  reviewId: string,
  updates: { adminReply?: string; approved?: boolean }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.adminReply !== undefined) payload.adminReply = updates.adminReply.slice(0, 400);
    if (updates.approved !== undefined) payload.approved = updates.approved;
    await updateDoc(doc(db, 'reviews', reviewId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function submitReviewInFirestore(review: {
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'reviews'), {
      productId: review.productId,
      userId: review.userId,
      userName: review.userName.slice(0, 100),
      rating: Math.max(1, Math.min(5, Math.round(review.rating))),
      title: (review.title || '').slice(0, 120),
      comment: review.comment.trim().slice(0, 800),
      approved: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}

function mapChatThreadDoc(id: string, data: Record<string, unknown>): ChatThread {
  return {
    id,
    userId: String(data.userId || ''),
    userName: String(data.userName || 'Customer'),
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : '',
    status: data.status === 'resolved' ? 'resolved' : 'open',
    lastMessage: String(data.lastMessage || ''),
    unreadByAdmin: Boolean(data.unreadByAdmin),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function ensureCustomerChatThread(user: {
  uid: string;
  displayName: string;
  email: string;
}): Promise<string> {
  const threadId = buildChatThreadId(user.uid);
  const ref = doc(db, 'chats', threadId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        userId: user.uid,
        userName: (user.displayName || 'Customer').slice(0, 100),
        userEmail: (user.email || '').slice(0, 180),
        status: 'open',
        lastMessage: 'Chat started',
        unreadByAdmin: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return threadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${threadId}`);
  }
}

export function subscribeChatMessages(
  threadId: string,
  cb: (msgs: ChatMessage[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, `chats/${threadId}/messages`),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const mapped: ChatMessage[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          senderId: String(data.senderId || ''),
          senderName: String(data.senderName || 'User'),
          senderRole: data.senderRole === 'admin' ? 'admin' : 'customer',
          text: String(data.text || ''),
          createdAt: data.createdAt ? toIso(data.createdAt) : '',
        };
      });
      cb(sortChatMessages(mapped));
    },
    (error) => {
      console.warn('Chat messages listener error:', error);
      onError?.(error);
    }
  );
}

export async function sendChatMessage(params: {
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'admin';
  text: string;
}): Promise<void> {
  const cleanText = params.text.trim().slice(0, 1000);
  if (!cleanText) return;
  try {
    await addDoc(collection(db, `chats/${params.threadId}/messages`), {
      senderId: params.senderId,
      senderName: (params.senderName || 'Customer').slice(0, 100),
      senderRole: params.senderRole,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'chats', params.threadId), {
      lastMessage: cleanText.slice(0, 300),
      unreadByAdmin: params.senderRole === 'customer',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chats/${params.threadId}/messages`);
  }
}

export function subscribeAllChatThreads(
  cb: (threads: ChatThread[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'chats'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs.map((d) => mapChatThreadDoc(d.id, d.data() as Record<string, unknown>));
      cb(sortChatThreads(mapped));
    },
    (error) => {
      console.warn('Chat threads listener error:', error);
      onError?.(error);
    }
  );
}

export async function markChatThreadRead(threadId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'chats', threadId), {
      unreadByAdmin: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not mark chat thread read:', error);
  }
}

export async function updateChatThreadStatus(
  threadId: string,
  status: 'open' | 'resolved'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'chats', threadId), {
      status,
      unreadByAdmin: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${threadId}`);
  }
}

export async function fetchAllChatThreads(): Promise<ChatThread[]> {
  try {
    const q = query(collection(db, 'chats'), limit(50));
    const snap = await getDocs(q);
    return sortChatThreads(
      snap.docs.map((d) => mapChatThreadDoc(d.id, d.data() as Record<string, unknown>))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'chats');
  }
}

export async function logAnalyticsEvent(params: {
  eventType: AnalyticsSummaryEvent['eventType'];
  userId: string;
  productId?: string;
  category?: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'analyticsEvents'), {
      eventType: params.eventType,
      productId: (params.productId || '').slice(0, 64),
      category: (params.category || '').slice(0, 64),
      userId: params.userId,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking behavior analytics write
  }
}

export async function fetchAnalyticsEventsForAdmin(): Promise<AnalyticsSummaryEvent[]> {
  try {
    const q = query(collection(db, 'analyticsEvents'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        eventType: data.eventType as AnalyticsSummaryEvent['eventType'],
        productId: typeof data.productId === 'string' ? data.productId : undefined,
        category: typeof data.category === 'string' ? data.category : undefined,
        userId: String(data.userId || ''),
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analyticsEvents');
  }
}

// ---- Admin-Only Purchase Prices (Never visible to customers) ----
export async function fetchAdminCosts(): Promise<Record<string, AdminCostRecord>> {
  try {
    const snap = await getDocs(query(collection(db, 'adminCosts'), limit(500)));
    const map: Record<string, AdminCostRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      const barcode = String(data.barcode || d.id);
      map[barcode] = {
        barcode,
        purchasePrice: Number(data.purchasePrice || 0),
        supplierName: typeof data.supplierName === 'string' ? data.supplierName : '',
        updatedAt: toIso(data.updatedAt),
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminCosts');
  }
}

export async function saveAdminCost(record: {
  barcode: string;
  purchasePrice: number;
  supplierName?: string;
}): Promise<void> {
  const safeBarcode = record.barcode.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
  const ref = doc(db, 'adminCosts', safeBarcode);
  try {
    const payload = {
      barcode: safeBarcode,
      purchasePrice: Math.max(0, Math.min(500000, Number(record.purchasePrice) || 0)),
      supplierName: (record.supplierName || '').slice(0, 120),
      updatedAt: serverTimestamp(),
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        purchasePrice: payload.purchasePrice,
        supplierName: payload.supplierName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `adminCosts/${safeBarcode}`);
  }
}

// ---- Stock Audit Logs (Admin Only) ----
export async function createStockLog(entry: Omit<StockLogRecord, 'id' | 'createdAt'>): Promise<void> {
  try {
    await addDoc(collection(db, 'stockLogs'), {
      barcode: entry.barcode.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40),
      productName: (entry.productName || '').slice(0, 140),
      changeType: entry.changeType,
      delta: Math.max(-100000, Math.min(100000, Math.round(entry.delta))),
      newQty: Math.max(0, Math.min(100000, Math.floor(entry.newQty))),
      note: (entry.note || '').slice(0, 240),
      adminId: entry.adminId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'stockLogs');
  }
}

export async function fetchStockLogs(): Promise<StockLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'stockLogs'), limit(120)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          barcode: String(data.barcode || ''),
          productName: typeof data.productName === 'string' ? data.productName : '',
          changeType: (data.changeType as StockLogRecord['changeType']) || 'adjust',
          delta: Number(data.delta || 0),
          newQty: Number(data.newQty || 0),
          note: typeof data.note === 'string' ? data.note : '',
          adminId: String(data.adminId || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stockLogs');
  }
}

// ---- Showroom POS Bills (Admin Only) ----
export async function createPosBill(
  bill: Omit<PosBillRecord, 'id' | 'createdAt'>
): Promise<string> {
  try {
    const res = await addDoc(collection(db, 'posBills'), {
      billNumber: bill.billNumber.slice(0, 40),
      customerName: (bill.customerName || 'Walk-in Customer').slice(0, 120),
      customerPhone: (bill.customerPhone || '').slice(0, 24),
      paymentMode: bill.paymentMode,
      subtotal: bill.subtotal,
      gstAmount: bill.gstAmount,
      discount: bill.discount,
      total: bill.total,
      items: bill.items.slice(0, 50),
      adminId: bill.adminId,
      createdAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'posBills');
  }
}

export async function fetchPosBills(): Promise<PosBillRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'posBills'), limit(120)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          billNumber: String(data.billNumber || d.id),
          customerName: typeof data.customerName === 'string' ? data.customerName : '',
          customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
          paymentMode: (data.paymentMode as PosBillRecord['paymentMode']) || 'cash',
          subtotal: Number(data.subtotal || 0),
          gstAmount: Number(data.gstAmount || 0),
          discount: Number(data.discount || 0),
          total: Number(data.total || 0),
          items: Array.isArray(data.items) ? (data.items as PosBillRecord['items']) : [],
          adminId: String(data.adminId || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posBills');
  }
}

// ---- Operating Expenses (Admin Only) ----
export async function createExpense(
  expense: Omit<ExpenseRecord, 'id' | 'createdAt'>
): Promise<string> {
  try {
    const res = await addDoc(collection(db, 'expenses'), {
      title: expense.title.trim().slice(0, 140),
      category: (expense.category || 'Operations').slice(0, 60),
      amount: Math.max(1, Math.min(5000000, Number(expense.amount) || 0)),
      note: (expense.note || '').slice(0, 240),
      adminId: expense.adminId,
      createdAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'expenses');
  }
}

export async function fetchExpenses(): Promise<ExpenseRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'expenses'), limit(120)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          category: typeof data.category === 'string' ? data.category : 'Operations',
          amount: Number(data.amount || 0),
          note: typeof data.note === 'string' ? data.note : '',
          adminId: String(data.adminId || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'expenses');
  }
}

export async function deleteExpense(expenseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `expenses/${expenseId}`);
  }
}

// ---- Store Settings (Public Read, Admin Write) ----
function mapStoreSettingsDoc(d: Record<string, unknown>): StoreSettings {
  const rawWa = String(d.whatsappNumber || '').trim();
  const waDigits = rawWa.replace(/\D/g, '');
  return {
    storeName: String(d.storeName || DEFAULT_STORE_SETTINGS.storeName),
    whatsappNumber:
      !waDigits ||
      waDigits === '919876543210' ||
      waDigits === '9876543210' ||
      waDigits === '919345416652' ||
      waDigits === '9345416652'
        ? DEFAULT_STORE_SETTINGS.whatsappNumber
        : rawWa,
    upiId: normalizeUpiId(String(d.upiId || '')),
    gstPercent: typeof d.gstPercent === 'number' ? d.gstPercent : DEFAULT_STORE_SETTINGS.gstPercent,
    freeShippingThreshold:
      typeof d.freeShippingThreshold === 'number'
        ? d.freeShippingThreshold
        : DEFAULT_STORE_SETTINGS.freeShippingThreshold,
    shippingRates: normalizeShippingRates(d.shippingRates),
    gstin: typeof d.gstin === 'string' ? d.gstin : '',
    address:
      typeof d.address === 'string' &&
      d.address.trim() &&
      d.address.trim() !== 'DEVITEX Showroom, Main Textile Road, Erode, Tamil Nadu'
        ? d.address
        : DEFAULT_STORE_SETTINGS.address,
    hiddenBarcodes: Array.isArray(d.hiddenBarcodes)
      ? d.hiddenBarcodes.map((b) => String(b)).filter(Boolean).slice(0, 500)
      : [],
    heroHoverTitle:
      typeof d.heroHoverTitle === 'string' && d.heroHoverTitle.trim()
        ? d.heroHoverTitle.trim()
        : DEFAULT_STORE_SETTINGS.heroHoverTitle,
    instagramId:
      typeof d.instagramId === 'string' && d.instagramId.trim()
        ? d.instagramId.trim()
        : DEFAULT_STORE_SETTINGS.instagramId,
    facebookId: typeof d.facebookId === 'string' ? d.facebookId.trim() : '',
    mapUrl: typeof d.mapUrl === 'string' ? d.mapUrl.trim() : '',
  };
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    return mapStoreSettingsDoc(snap.data() as Record<string, unknown>);
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export function subscribeToStoreSettings(cb: (settings: StoreSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (!snap.exists()) {
        cb(DEFAULT_STORE_SETTINGS);
        return;
      }
      cb(mapStoreSettingsDoc(snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('Store settings realtime listener error:', error);
    }
  );
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      storeName: settings.storeName.trim().slice(0, 80) || 'DEVITEX',
      whatsappNumber: settings.whatsappNumber.replace(/[^\d+]/g, '').slice(0, 24),
      upiId: normalizeUpiId(settings.upiId).slice(0, 80),
      gstPercent: Math.max(0, Math.min(28, Number(settings.gstPercent) || 0)),
      freeShippingThreshold: Math.max(0, Math.min(100000, Number(settings.freeShippingThreshold) || 0)),
      shippingRates: normalizeShippingRates(settings.shippingRates),
      gstin: (settings.gstin || '').trim().slice(0, 24),
      address: (settings.address || '').trim().slice(0, 240),
      hiddenBarcodes: Array.from(
        new Set((settings.hiddenBarcodes || []).map((b) => String(b).trim()).filter(Boolean))
      ).slice(0, 500),
      heroHoverTitle: (settings.heroHoverTitle || "DEVITEX Women's Style Corner").trim().slice(0, 80),
      instagramId: (settings.instagramId || '').trim().slice(0, 120),
      facebookId: (settings.facebookId || '').trim().slice(0, 120),
      mapUrl: (settings.mapUrl || '').trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

// ---- Hero Promotional & Upcoming Product Slides ----
function mapPromoSlide(id: string, data: Record<string, unknown>): PromoSlide {
  return {
    id,
    title: String(data.title || "DEVITEX Women's Style Corner"),
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    badge: typeof data.badge === 'string' ? data.badge : '',
    imageUrl: String(data.imageUrl || ''),
    productBarcode: typeof data.productBarcode === 'string' ? data.productBarcode : '',
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    active: data.active !== false,
    startAt: typeof data.startAt === 'string' ? data.startAt : '',
    endAt: typeof data.endAt === 'string' ? data.endAt : '',
    createdAt: data.createdAt ? toIso(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIso(data.updatedAt) : undefined,
  };
}

export async function fetchActivePromoSlides(): Promise<PromoSlide[]> {
  try {
    const q = query(collection(db, 'promoSlides'), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPromoSlide(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.warn('Could not load promo slides:', error);
    return [];
  }
}

export function subscribeToActivePromoSlides(cb: (slides: PromoSlide[]) => void): Unsubscribe {
  const q = query(collection(db, 'promoSlides'), where('active', '==', true), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs
          .map((d) => mapPromoSlide(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    },
    (error) => {
      console.warn('Promo slides realtime listener error:', error);
    }
  );
}

export async function fetchAllPromoSlidesForAdmin(): Promise<PromoSlide[]> {
  try {
    const q = query(collection(db, 'promoSlides'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPromoSlide(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'promoSlides');
  }
}

export async function savePromoSlide(slide: Omit<PromoSlide, 'id'> & { id?: string }): Promise<string> {
  const cleanUrl = (slide.imageUrl || '').trim();
  if (!cleanUrl || !isValidAdminImageUrl(cleanUrl)) {
    throw new Error('Please upload an image file or enter a valid https:// URL.');
  }
  const payload = {
    title: (slide.title.trim() || "DEVITEX Women's Style Corner").slice(0, 100),
    subtitle: (slide.subtitle || '').trim().slice(0, 180),
    badge: (slide.badge || '').trim().slice(0, 32),
    imageUrl: cleanUrl,
    productBarcode: (slide.productBarcode || '').trim().slice(0, 40),
    sortOrder: Math.max(0, Math.min(1000, Math.floor(Number(slide.sortOrder) || 0))),
    active: Boolean(slide.active),
    startAt: (slide.startAt || '').trim().slice(0, 40),
    endAt: (slide.endAt || '').trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  try {
    if (slide.id && !slide.id.startsWith('new_')) {
      const ref = doc(db, 'promoSlides', slide.id);
      await updateDoc(ref, payload);
      return slide.id;
    }
    const res = await addDoc(collection(db, 'promoSlides'), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return res.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'promoSlides');
  }
}

export async function deletePromoSlide(slideId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'promoSlides', slideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `promoSlides/${slideId}`);
  }
}

// ---- Newsletter & Enquiries (Public Write, Admin Read) ----
export async function subscribeNewsletter(email: string): Promise<void> {
  const clean = email.trim().toLowerCase().slice(0, 180);
  const id = `sub_${clean.replace(/[^a-z0-9]/g, '_').slice(0, 80)}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletter/${id}`);
  }
}

export async function fetchNewsletterSubscribers(): Promise<{ id: string; email: string; createdAt: string }[]> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletter'), limit(200)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: String(data.email || ''),
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletter');
  }
}

export async function submitEnquiry(payload: {
  name: string;
  email?: string;
  phone?: string;
  message: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'enquiries'), {
      name: payload.name.trim().slice(0, 100),
      email: (payload.email || '').trim().slice(0, 180),
      phone: (payload.phone || '').trim().slice(0, 24),
      message: payload.message.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'enquiries');
  }
}

export async function fetchEnquiriesForAdmin(): Promise<EnquiryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enquiries'), limit(120)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          email: typeof data.email === 'string' ? data.email : '',
          phone: typeof data.phone === 'string' ? data.phone : '',
          message: String(data.message || ''),
          createdAt: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export function triggerBrowserPushNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/assets/aistudio/df_logo_rb_5025c004.png',
      });
    } catch {
      // Ignore environments blocking Notification constructor
    }
  }
}
