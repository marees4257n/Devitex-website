import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCouponDiscount,
  buildBulkInvoicesHtml,
  buildUpiAppLinks,
  buildUpiQrUri,
  buildUpiUri,
  calculateDeliveryFee,
  calculateGst,
  calculateOrderTotals,
  calculateSubtotal,
  calculateTamilNaduDeliveryDays,
  checkPincodeDelivery,
  computeInventoryStats,
  computeItemPaymentBreakdown,
  computeProfitSummary,
  computeSalesAnalytics,
  DEFAULT_STORE_SETTINGS,
  filterOrdersByDateRange,
  formatOrderNumber,
  generateInvoicesCsv,
  getCartItemKey,
  getColorVariantStock,
  getEffectiveProductStock,
  isColorVariantAvailable,
  isReturnOrder,
  isValidUpiId,
  mergeCatalogWithOverrides,
  normalizeColorVariants,
  normalizeUpiId,
  ORDER_NUMBER_START,
  parseCsvProductImport,
  SUPPORT_PHONE_RAW,
} from './commerce';
import type { CartItem, Coupon, OrderRecord, Product } from '../types';

const sampleCart: CartItem[] = [
  { productId: 'p1', barcode: '5236', name: 'KANCHIPURAM PATTU', category: 'silk-pattu', price: 715, qty: 2, maxStock: 10 },
  { productId: 'p2', barcode: '5001', name: 'FANCY COTTON', category: 'cotton-poonam', price: 104, qty: 1, maxStock: 50 },
];

const percentCoupon: Coupon = {
  id: 'c1',
  code: 'DEVITEX10',
  type: 'percent',
  value: 10,
  minOrder: 500,
  active: true,
};

test('calculateSubtotal computes accurate INR sum', () => {
  assert.equal(calculateSubtotal(sampleCart), 1534);
  assert.equal(calculateSubtotal([]), 0);
});

test('calculateDeliveryFee handles free threshold, express, and pickup', () => {
  assert.equal(calculateDeliveryFee(500, 'standard'), 60);
  assert.equal(calculateDeliveryFee(999, 'standard'), 0);
  assert.equal(calculateDeliveryFee(2000, 'express'), 149);
  assert.equal(calculateDeliveryFee(400, 'pickup'), 0);
  assert.equal(calculateDeliveryFee(0, 'standard'), 0);
});

test('applyCouponDiscount enforces minimum order and active flag', () => {
  const valid = applyCouponDiscount(1534, percentCoupon);
  assert.equal(valid.valid, true);
  assert.equal(valid.discount, 153.4);

  const belowMin = applyCouponDiscount(300, percentCoupon);
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.discount, 0);

  const flat = applyCouponDiscount(400, { id: 'c2', code: 'FLAT500', type: 'flat', value: 500, minOrder: 200, active: true });
  assert.equal(flat.valid, true);
  assert.equal(flat.discount, 400);
});

test('calculateOrderTotals combines subtotal, coupon, optional GST, and delivery fee', () => {
  const totals = calculateOrderTotals(sampleCart, 'standard', percentCoupon);
  assert.equal(totals.subtotal, 1534);
  assert.equal(totals.discount, 153.4);
  assert.equal(totals.gstAmount, 0);
  assert.equal(totals.deliveryFee, 0);
  assert.equal(totals.total, 1380.6);

  assert.equal(calculateGst(1000, 5), 50);
  const withGst = calculateOrderTotals(sampleCart, 'standard', percentCoupon, 5);
  assert.equal(withGst.gstAmount, 69.03);
  assert.equal(withGst.total, 1449.63);
});

test('checkPincodeDelivery allows Tamil Nadu only and computes district delivery days', () => {
  const bad = checkPincodeDelivery('123');
  assert.equal(bad.valid, false);
  assert.equal(bad.serviceable, false);

  const vnr = checkPincodeDelivery('626001');
  assert.equal(vnr.valid, true);
  assert.equal(vnr.serviceable, true);
  assert.equal(vnr.zone, 'Virudhunagar Local Hub');
  assert.equal(vnr.minDays, 1);
  assert.equal(vnr.maxDays, 2);

  const madurai = checkPincodeDelivery('625001');
  assert.equal(madurai.serviceable, true);
  assert.equal(madurai.minDays, 2);
  assert.equal(madurai.maxDays, 3);

  const cbe = checkPincodeDelivery('641001');
  assert.equal(cbe.serviceable, true);
  assert.equal(cbe.minDays, 3);
  assert.equal(cbe.maxDays, 4);

  const erode = checkPincodeDelivery('638001');
  assert.equal(erode.serviceable, true);
  assert.equal(erode.zone, 'West Tamil Nadu');
  assert.equal(erode.minDays, 3);
  assert.equal(erode.maxDays, 4);

  const chennai = checkPincodeDelivery('600001');
  assert.equal(chennai.serviceable, true);
  assert.equal(chennai.minDays, 4);
  assert.equal(chennai.maxDays, 5);

  const pondy = checkPincodeDelivery('605001');
  assert.equal(pondy.serviceable, false);

  const delhi = checkPincodeDelivery('110001');
  assert.equal(delhi.valid, true);
  assert.equal(delhi.serviceable, false);
  assert.equal(delhi.zone, 'Outside Tamil Nadu');

  const est = calculateTamilNaduDeliveryDays('626001', 'Virudhunagar', new Date('2026-12-30T10:00:00Z'));
  assert.equal(est.zoneId, 'virudhunagarLocal');
  assert.ok(est.expectedDateRange.length > 0);
  assert.equal(SUPPORT_PHONE_RAW, '6382655865');
});

test('parseCsvProductImport flags missing price/qty without guessing and catches duplicates', () => {
  const csv = [
    'BARCODE,PRODUCT NAME,QTY,PRICE,CATEGORY',
    '5901,NEW KANCHI SAREE,12,1250,silk-pattu',
    '5001,EXISTING COTTON,5,120,cotton-poonam',
    '5902,MISSING PRICE SAREE,4,,silk-pattu',
    '5901,DUP IN FILE,2,900,silk-pattu',
  ].join('\n');
  const result = parseCsvProductImport(csv, new Set(['5001']));
  assert.equal(result.rows.length, 4);
  assert.equal(result.rows[0].canImport, true);
  assert.equal(result.rows[1].isDuplicate, true);
  assert.equal(result.rows[2].price, null);
  assert.equal(result.rows[2].canImport, false);
  assert.equal(result.rows[3].canImport, false);
  assert.equal(result.duplicateCount, 2);
});

test('buildUpiUri and buildUpiAppLinks normalize missing-@ VPA and create valid INR UPI links', () => {
  assert.equal(normalizeUpiId('msqr.deviempire.sib'), 'msqr.deviempire@sib');
  assert.equal(normalizeUpiId('msqr.deviempire@sib'), 'msqr.deviempire@sib');
  assert.equal(normalizeUpiId('devitex@okaxis'), 'msqr.deviempire@sib');
  assert.equal(isValidUpiId('msqr.deviempire@sib'), true);
  assert.equal(isValidUpiId('msqr.deviempire.sib'), false);

  const params = {
    upiId: 'msqr.deviempire.sib',
    merchantName: 'DEVITEX',
    amount: 715.5,
    orderNumber: 'DVX-1001',
  };
  const uri = buildUpiUri(params);
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('cu=INR'));
  assert.ok(uri.includes('am=715.50'));
  assert.ok(uri.includes('pa=msqr.deviempire@sib'));
  assert.ok(uri.includes('tr=DVX-1001'));
  assert.ok(uri.includes('tn=DEVITEX%20Order%20DVX-1001'));
  assert.ok(!uri.includes('+'));

  const qrUri = buildUpiQrUri(params);
  assert.ok(qrUri.startsWith('upi://pay?'));
  assert.ok(qrUri.includes('pa=msqr.deviempire@sib'));
  assert.ok(qrUri.includes('am=715.50'));
  assert.ok(qrUri.includes('cu=INR'));
  assert.ok(qrUri.includes('tn=OrderDVX1001'));
  assert.ok(!qrUri.includes('tr='));
  assert.ok(!qrUri.includes('+'));
  assert.ok(!qrUri.includes('%20'));

  const links = buildUpiAppLinks(params);
  assert.ok(links.gpay.startsWith('tez://upi/pay?'));
  assert.ok(links.gpay.includes('pa=msqr.deviempire@sib'));
  assert.ok(!links.gpay.includes('tr='));
  assert.ok(links.gpayAndroid.includes('com.google.android.apps.nbu.paisa.user'));
  assert.ok(links.phonepe.startsWith('phonepe://pay?'));
  assert.ok(!links.phonepe.includes('tr='));
  assert.ok(links.phonepeAndroid.includes('com.phonepe.app'));
  assert.ok(links.paytm.startsWith('paytmmp://pay?'));
  assert.ok(!links.paytm.includes('tr='));
  assert.ok(links.paytmAndroid.includes('net.one97.paytm'));
});

test('getUpiQrValidation validates normalized UPI ID and positive amount', async () => {
  const { getUpiQrValidation } = await import('./commerce');
  const ok = getUpiQrValidation('msqr.deviempire.sib', 1299.5);
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedUpi, 'msqr.deviempire@sib');
  assert.equal(ok.exactAmount, '1299.50');

  const zero = getUpiQrValidation('msqr.deviempire@sib', 0);
  assert.equal(zero.valid, false);
  assert.ok(zero.reason.includes('greater than ₹0'));

  const badVpa = getUpiQrValidation('not-a-upi-id', 500);
  assert.equal(badVpa.valid, false);
  assert.ok(badVpa.reason.includes('@bank'));

  const zeroUri = buildUpiQrUri({
    upiId: 'msqr.deviempire@sib',
    merchantName: 'DEVITEX',
    amount: 0,
    orderNumber: 'DVX-0',
  });
  assert.ok(!zeroUri.includes('am='));
});

test('syncCartWithCatalog updates stale cart prices, names, and stock from live catalog', async () => {
  const { syncCartWithCatalog } = await import('./commerce');
  const cart = [
    {
      productId: 'p-1',
      barcode: '5471',
      name: 'Old Name',
      category: 'designer-sarees' as const,
      price: 690,
      qty: 3,
      imageUrl: 'old.jpg',
      maxStock: 10,
      selectedColor: 'Maroon',
      selectedColorHex: '#7F1D1D',
    },
  ];
  const updatedProducts = [
    {
      id: 'p-1',
      barcode: '5471',
      name: 'New Saree Name',
      category: 'designer-sarees' as const,
      price: 750,
      stockQty: 5,
      active: true,
      colorVariants: [
        { name: 'Maroon', hex: '#7F1D1D', stockQty: 2, available: true, imageUrl: 'https://example.com/maroon-new.jpg' },
      ],
    },
  ];
  const synced = syncCartWithCatalog(cart, updatedProducts);
  assert.notEqual(synced, cart);
  assert.equal(synced[0].price, 750);
  assert.equal(synced[0].name, 'New Saree Name');
  assert.equal(synced[0].maxStock, 2);
  assert.equal(synced[0].qty, 2);
  assert.equal(synced[0].imageUrl, 'https://example.com/maroon-new.jpg');

  // Calling again when already synced returns the same array reference (no re-render churn).
  assert.equal(syncCartWithCatalog(synced, updatedProducts), synced);
});

test('color variant helpers normalize, check availability, compute stock, and generate cart keys', () => {
  const variants = normalizeColorVariants([
    { name: 'Maroon', hex: '#7f1d1d', stockQty: 4, available: true, imageUrl: 'https://example.com/maroon.jpg' },
    { name: 'maroon', hex: '#000000', stockQty: 99, available: true }, // duplicate ignored
    { name: 'Royal Blue', hex: 'invalid', stockQty: 0, available: true, imageUrl: 'javascript:alert(1)' },
    { name: 'Peacock Green', hex: '#0F766E', stockQty: 6, available: false }, // manually unavailable
  ]);
  assert.equal(variants.length, 3);
  assert.equal(variants[0].hex, '#7F1D1D');
  assert.equal(variants[0].imageUrl, 'https://example.com/maroon.jpg');
  assert.equal(variants[1].hex, '#1D4ED8');
  assert.equal(variants[1].imageUrl, undefined);
  assert.equal(isColorVariantAvailable(variants[0]), true);
  assert.equal(isColorVariantAvailable(variants[1]), false);
  assert.equal(isColorVariantAvailable(variants[2]), false);
  assert.equal(getColorVariantStock(variants[0]), 4);
  assert.equal(getColorVariantStock(variants[2]), 0);
  assert.equal(getEffectiveProductStock({ stockQty: 50, colorVariants: variants }), 4);
  assert.equal(getEffectiveProductStock({ stockQty: 12 }), 12);
  assert.equal(getCartItemKey({ productId: 'p1', selectedColor: 'Maroon' }), 'p1__maroon');
  assert.equal(getCartItemKey({ productId: 'p1' }), 'p1');
});

test('mergeCatalogWithOverrides applies admin edits and hides inactive products', () => {
  const base: Product[] = [
    { id: 'p1', barcode: '5001', name: 'FANCY COTTON', category: 'cotton-poonam', price: 104, stockQty: 10, active: true },
    { id: 'p2', barcode: '5002', name: 'POONAM', category: 'cotton-poonam', price: 98, stockQty: 5, active: true },
  ];
  const overrides: Product[] = [
    { id: 'p1', barcode: '5001', name: 'FANCY COTTON PREMIUM', category: 'cotton-poonam', price: 120, stockQty: 25, active: true },
    { id: 'p2', barcode: '5002', name: 'POONAM', category: 'cotton-poonam', price: 98, stockQty: 0, active: false },
  ];
  const merged = mergeCatalogWithOverrides(base, overrides);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].name, 'FANCY COTTON PREMIUM');
  assert.equal(merged[0].price, 120);
  assert.equal(merged[0].stockQty, 25);
});

test('computeInventoryStats, computeSalesAnalytics, and computeProfitSummary work accurately', () => {
  const stats = computeInventoryStats([
    { id: 'p1', barcode: '5001', name: 'A', category: 'cotton-poonam', price: 100, stockQty: 3, active: true },
    { id: 'p2', barcode: '5002', name: 'B', category: 'silk-pattu', price: 500, stockQty: 0, active: true },
    { id: 'p3', barcode: '5003', name: 'C', category: 'silk-pattu', price: 200, stockQty: 10, active: true },
  ]);
  assert.equal(stats.totalSkus, 3);
  assert.equal(stats.totalUnits, 13);
  assert.equal(stats.inventoryValue, 2300);
  assert.equal(stats.lowStockCount, 1);
  assert.equal(stats.outOfStockCount, 1);

  const orders: OrderRecord[] = [
    {
      id: 'o1', orderNumber: 'DVX-1', userId: 'u1', customerName: 'A', customerPhone: '9999999999',
      shippingAddress: 'Street 1', city: 'Erode', state: 'TN', pincode: '638001',
      deliveryMethod: 'standard', deliveryFee: 0, paymentMethod: 'gpay_upi', paymentStatus: 'paid',
      discount: 0, gstAmount: 50, subtotal: 1000, total: 1050, status: 'delivered',
      items: [{ productId: 'p1', barcode: '5236', name: 'Saree', category: 'silk-pattu', price: 500, qty: 2 }],
      createdAt: '', updatedAt: '',
    },
    {
      id: 'o2', orderNumber: 'DVX-2', userId: 'u2', customerName: 'B', customerPhone: '8888888888',
      shippingAddress: 'Street 2', city: 'Salem', state: 'TN', pincode: '636001',
      deliveryMethod: 'express', deliveryFee: 149, paymentMethod: 'cod', paymentStatus: 'cod_due',
      discount: 0, subtotal: 500, total: 649, status: 'cancelled',
      items: [{ productId: 'p2', barcode: '5001', name: 'Cotton', category: 'cotton-poonam', price: 500, qty: 1 }],
      createdAt: '', updatedAt: '',
    },
  ];
  const analytics = computeSalesAnalytics(orders);
  assert.equal(analytics.orderCount, 1);
  assert.equal(analytics.totalRevenue, 1050);
  assert.equal(analytics.avgOrderValue, 1050);
  assert.equal(analytics.categoryBreakdown[0].category, 'silk-pattu');

  const profit = computeProfitSummary(
    orders,
    [
      {
        id: 'b1', billNumber: 'POS-1', paymentMode: 'cash', subtotal: 500, gstAmount: 25, discount: 0, total: 525,
        items: [{ barcode: '5236', name: 'Saree', price: 500, qty: 1 }], adminId: 'admin', createdAt: '',
      },
    ],
    { '5236': { barcode: '5236', purchasePrice: 300 } },
    [{ id: 'e1', title: 'Packaging', amount: 100, adminId: 'admin', createdAt: '' }]
  );
  assert.equal(profit.onlineRevenue, 1050);
  assert.equal(profit.posRevenue, 525);
  assert.equal(profit.gstCollected, 75);
  assert.equal(profit.estimatedCogs, 900);
  assert.equal(profit.totalExpenses, 100);
  assert.equal(profit.netProfit, 500);
});

test('filterOrdersByDateRange, isReturnOrder, computeItemPaymentBreakdown, and invoice exports work accurately', () => {
  const o1: OrderRecord = {
    id: 'o1',
    orderNumber: 'DVX-101',
    userId: 'u1',
    customerName: '=HYPERLINK("bad")',
    customerPhone: '9876543210',
    shippingAddress: '12 Main Rd',
    city: 'Erode',
    state: 'Tamil Nadu',
    pincode: '638001',
    deliveryMethod: 'standard',
    deliveryFee: 0,
    paymentMethod: 'gpay_upi',
    paymentStatus: 'paid',
    paymentRef: 'UPI123456',
    couponCode: 'DEVITEX10',
    discount: 100,
    gstAmount: 45,
    subtotal: 1000,
    total: 945,
    status: 'delivered',
    items: [
      { productId: 'p1', barcode: '5236', name: 'Kanchipuram Pattu', category: 'silk-pattu', price: 600, qty: 1 },
      { productId: 'p2', barcode: '5001', name: 'Fancy Cotton', category: 'cotton-poonam', price: 200, qty: 2 },
    ],
    createdAt: '2026-12-20T10:30:00.000Z',
    updatedAt: '2026-12-20T10:30:00.000Z',
  };
  const o2: OrderRecord = {
    ...o1,
    id: 'o2',
    orderNumber: 'DVX-102',
    status: 'return_requested',
    returnType: 'return',
    returnReason: 'Size mismatch',
    paymentMethod: 'cod',
    paymentStatus: 'cod_due',
    paymentRef: undefined,
    createdAt: '2026-12-28T10:30:00.000Z',
    updatedAt: '2026-12-28T10:30:00.000Z',
  };

  assert.equal(isReturnOrder(o1), false);
  assert.equal(isReturnOrder(o2), true);

  const decLate = filterOrdersByDateRange([o1, o2], '2026-12-25', '2026-12-31');
  assert.equal(decLate.length, 1);
  assert.equal(decLate[0].orderNumber, 'DVX-102');

  const rows = computeItemPaymentBreakdown(o1);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].discountShare + rows[1].discountShare, 100);
  assert.equal(rows[0].gstShare + rows[1].gstShare, 45);
  assert.equal(rows[0].payableAmount + rows[1].payableAmount, 945);
  assert.equal(rows[0].paymentMethodLabel, 'GPay / UPI');
  assert.equal(rows[0].paymentStatusLabel, 'Paid');

  const csv = generateInvoicesCsv([o1, o2], DEFAULT_STORE_SETTINGS);
  assert.ok(csv.includes("'=HYPERLINK(\"\"bad\"\")"));
  assert.ok(csv.includes('UPI123456'));
  assert.ok(csv.includes('Size mismatch'));
  assert.equal(csv.split('\n').length, 5); // header + 2 items * 2 orders

  const html = buildBulkInvoicesHtml([o1, o2], DEFAULT_STORE_SETTINGS, '20 Dec – 28 Dec');
  assert.ok(html.includes('DVX-101'));
  assert.ok(html.includes('DVX-102'));
  assert.ok(html.includes('Kanchipuram Pattu'));
  assert.ok(html.includes('Size mismatch'));
  assert.ok(!html.includes('<script'));
});

test('formatPaymentVerificationLabel maps payment statuses to admin verification labels', async () => {
  const { formatPaymentVerificationLabel } = await import('./commerce');
  assert.equal(formatPaymentVerificationLabel('paid'), 'Completed');
  assert.equal(formatPaymentVerificationLabel('pending'), 'Processing');
  assert.equal(formatPaymentVerificationLabel('cod_due'), 'Processing');
  assert.equal(formatPaymentVerificationLabel('failed'), 'Payment Not Received');
  assert.equal(formatPaymentVerificationLabel('refunded'), 'Refunded');
});

test('non-saree size helpers work for presets, normalization, variant overrides, cart keys, and breakdowns', async () => {
  const {
    supportsProductSizes,
    getPresetSizesForCategory,
    normalizeSizes,
    getSelectableSizesForSelection,
  } = await import('./commerce');

  // Sarees never expose sizes; tops, leggings, innerwear, etc. do
  assert.equal(supportsProductSizes('silk-pattu'), false);
  assert.equal(supportsProductSizes('cotton-poonam'), false);
  assert.equal(supportsProductSizes('designer-sarees'), false);
  assert.equal(supportsProductSizes('bottoms-dupattas'), true);
  assert.equal(supportsProductSizes('essentials'), true);
  assert.equal(supportsProductSizes('nightwear-lounge'), true);
  assert.equal(supportsProductSizes('blouses-linings'), true);
  assert.equal(supportsProductSizes('western-wear'), true);
  assert.equal(supportsProductSizes('lehengas-ethnic'), true);

  assert.ok(getPresetSizesForCategory('essentials').includes('32'));
  assert.ok(getPresetSizesForCategory('essentials').includes('Free Size'));
  assert.ok(getPresetSizesForCategory('blouses-linings').includes('34'));
  assert.ok(getPresetSizesForCategory('bottoms-dupattas').includes('M'));
  assert.ok(getPresetSizesForCategory('bottoms-dupattas').includes('XL'));
  assert.deepEqual(getPresetSizesForCategory('silk-pattu'), []);

  // Deduplicates case-insensitively and trims/filters empties
  assert.deepEqual(normalizeSizes([' m ', 'L', 'l', '', 'Free Size', 'XL']), [
    'm',
    'L',
    'Free Size',
    'XL',
  ]);

  // normalizeColorVariants preserves sizes when valid
  const variants = normalizeColorVariants([
    { name: 'Black', hex: '#111827', stockQty: 5, available: true, sizes: ['M', 'L', 'l'] },
    { name: 'Navy', hex: '#1E3A8A', stockQty: 3, available: true },
  ]);
  assert.deepEqual(variants[0].sizes, ['M', 'L']);
  assert.equal(variants[1].sizes, undefined);

  // Variant sizes take precedence over product-level sizes; sarees return []
  const topProduct: Product = {
    id: 'top1',
    barcode: '9001',
    name: 'Cotton Kurti Top',
    category: 'western-wear',
    price: 499,
    stockQty: 10,
    active: true,
    sizes: ['S', 'M', 'L', 'XL'],
    colorVariants: variants,
  };
  assert.deepEqual(getSelectableSizesForSelection(topProduct, variants[0]), ['M', 'L']);
  assert.deepEqual(getSelectableSizesForSelection(topProduct, variants[1]), ['S', 'M', 'L', 'XL']);
  assert.deepEqual(getSelectableSizesForSelection(topProduct, undefined), ['S', 'M', 'L', 'XL']);

  const sareeProduct: Product = {
    ...topProduct,
    id: 'saree1',
    category: 'silk-pattu',
  };
  assert.deepEqual(getSelectableSizesForSelection(sareeProduct, variants[0]), []);

  // Cart item key includes selectedSize cleanly
  assert.equal(getCartItemKey({ productId: 'top1', selectedColor: 'Black', selectedSize: 'M' }), 'top1__black__sz_m');
  assert.equal(getCartItemKey({ productId: 'top1', selectedSize: 'XL' }), 'top1__sz_xl');
  assert.equal(getCartItemKey({ productId: 'top1', selectedColor: 'Black' }), 'top1__black');

  // Order breakdown & CSV/HTML invoice keep selectedSize
  const sizedOrder: OrderRecord = {
    id: 'os1',
    orderNumber: 'DVX-SZ1',
    userId: 'u1',
    customerName: 'Anitha',
    customerPhone: '9876543210',
    shippingAddress: '10 Anna Nagar',
    city: 'Erode',
    state: 'Tamil Nadu',
    pincode: '638001',
    deliveryMethod: 'standard',
    deliveryFee: 0,
    paymentMethod: 'gpay_upi',
    paymentStatus: 'paid',
    discount: 0,
    gstAmount: 0,
    subtotal: 499,
    total: 499,
    status: 'placed',
    items: [
      {
        productId: 'top1',
        barcode: '9001',
        name: 'Cotton Kurti Top',
        category: 'western-wear',
        price: 499,
        qty: 1,
        selectedColor: 'Black',
        selectedColorHex: '#111827',
        selectedSize: 'M',
      },
    ],
    createdAt: '2026-12-30T10:00:00.000Z',
    updatedAt: '2026-12-30T10:00:00.000Z',
  };
  const breakdown = computeItemPaymentBreakdown(sizedOrder);
  assert.equal(breakdown[0].selectedSize, 'M');
  assert.ok(generateInvoicesCsv([sizedOrder], DEFAULT_STORE_SETTINGS).includes('Size: M'));
  assert.ok(buildBulkInvoicesHtml([sizedOrder], DEFAULT_STORE_SETTINGS, '30 Dec').includes('Size M'));
});

test('location-based shipping charges vary by Tamil Nadu zone and respect custom rates & free threshold', async () => {
  const { getShippingChargeForLocation, normalizeShippingRates } = await import('./commerce');

  const customRates = normalizeShippingRates({
    virudhunagarLocal: 35,
    westTn: 55,
    centralNorthTn: 75,
    southTn: 110,
  });

  // Backwards compatibility with legacy saved erodeLocal value
  assert.equal(normalizeShippingRates({ erodeLocal: 42 }).virudhunagarLocal, 42);

  // Virudhunagar local hub
  const vnr = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '626001',
    shippingRates: customRates,
  });
  assert.equal(vnr.fee, 35);
  assert.equal(vnr.zoneId, 'virudhunagarLocal');
  assert.equal(vnr.isLocationBased, true);

  // Erode & Coimbatore / West TN
  const erode = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '638001',
    shippingRates: customRates,
  });
  assert.equal(erode.fee, 55);
  assert.equal(erode.zoneId, 'westTn');

  const cbe = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '641001',
    shippingRates: customRates,
  });
  assert.equal(cbe.fee, 55);
  assert.equal(cbe.zoneId, 'westTn');

  // Chennai / Central & North TN
  const chennai = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '600001',
    shippingRates: customRates,
  });
  assert.equal(chennai.fee, 75);
  assert.equal(chennai.zoneId, 'centralNorthTn');

  // Madurai / South TN
  const madurai = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '625001',
    shippingRates: customRates,
  });
  assert.equal(madurai.fee, 110);
  assert.equal(madurai.zoneId, 'southTn');

  // Free shipping threshold overrides location charge
  const free = getShippingChargeForLocation(1200, 'standard', 999, {
    pincode: '625001',
    shippingRates: customRates,
  });
  assert.equal(free.fee, 0);
  assert.equal(free.isFree, true);

  // calculateOrderTotals integrates location shipping accurately
  const totals = calculateOrderTotals(
    [{ productId: 'p1', barcode: '1', name: 'Top', category: 'western-wear', price: 500, qty: 1, maxStock: 5 }],
    'standard',
    null,
    0,
    999,
    { pincode: '625001', shippingRates: customRates }
  );
  assert.equal(totals.deliveryFee, 110);
  assert.equal(totals.total, 610);

  // Regression: valid 6-digit pincode wins over a stale district from a previous entry
  const maduraiWithStaleVnr = getShippingChargeForLocation(500, 'standard', 999, {
    pincode: '625001',
    district: 'Virudhunagar',
    shippingRates: customRates,
  });
  assert.equal(maduraiWithStaleVnr.zoneId, 'southTn');
  assert.equal(maduraiWithStaleVnr.fee, 110);

  // Pincode check includes exact shippingFee
  const pinRes = checkPincodeDelivery('625001', new Date('2026-12-30T10:00:00Z'), customRates);
  assert.equal(pinRes.shippingFee, 110);
  assert.ok(pinRes.message.includes('₹110'));
});

test('formatOrderNumber starts at 202701 and increments sequentially', () => {
  assert.equal(ORDER_NUMBER_START, 202701);
  assert.equal(formatOrderNumber(202701), '202701');
  assert.equal(formatOrderNumber(202702), '202702');
  assert.equal(formatOrderNumber(202703), '202703');
  assert.equal(formatOrderNumber(12027), '202701');
  assert.equal(formatOrderNumber(0), '202701');
  assert.equal(formatOrderNumber(NaN), '202701');
  assert.equal(formatOrderNumber(202799), '202799');
  assert.equal(formatOrderNumber(2027100), '2027100');
});



