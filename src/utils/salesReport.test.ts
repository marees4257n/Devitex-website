import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  AdminCostRecord,
  ExpenseRecord,
  OrderRecord,
  PosBillRecord,
  Product,
  StoreSettings,
} from '../types';
import {
  buildProductProfitInvoiceHtml,
  buildSalesDetailsInvoiceHtml,
  computeProductProfitDetails,
  computeSalesProfitReport,
  generateProductProfitCsv,
  generateSalesProfitCsv,
} from './salesReport';

const sampleSettings: StoreSettings = {
  storeName: 'Devitex Fashions',
  whatsappNumber: '9876543210',
  upiId: 'devitex@upi',
  gstPercent: 5,
  freeShippingThreshold: 1999,
  address: 'Virudhunagar, Tamil Nadu',
  gstin: '33ABCDE1234F1Z5',
};

const sampleCosts: Record<string, AdminCostRecord> = {
  '5236': { barcode: '5236', purchasePrice: 400 },
  '5001': { barcode: '5001', purchasePrice: 120 },
};

const sampleOrders: OrderRecord[] = [
  {
    id: 'o1',
    orderNumber: 'DVX-101',
    userId: 'u1',
    customerName: 'Kavya',
    customerPhone: '9876543210',
    shippingAddress: '12 Main Rd',
    district: 'Virudhunagar',
    city: 'Virudhunagar',
    state: 'Tamil Nadu',
    pincode: '626001',
    deliveryMethod: 'standard',
    deliveryFee: 40,
    paymentMethod: 'gpay_upi',
    paymentStatus: 'paid',
    discount: 50,
    gstAmount: 0,
    subtotal: 700,
    total: 690,
    status: 'delivered',
    items: [
      { productId: 'p1', barcode: '5236', name: 'Pattu Saree', category: 'silk-pattu', price: 700, qty: 1 },
    ],
    createdAt: '2026-12-31T08:00:00.000Z',
    updatedAt: '2026-12-31T08:00:00.000Z',
  },
  {
    id: 'o2',
    orderNumber: 'DVX-102',
    userId: 'u2',
    customerName: 'Priya',
    customerPhone: '9876543211',
    shippingAddress: '45 Anna Salai',
    district: 'Madurai',
    city: 'Madurai',
    state: 'Tamil Nadu',
    pincode: '625001',
    deliveryMethod: 'standard',
    deliveryFee: 100,
    paymentMethod: 'gpay_upi',
    paymentStatus: 'pending',
    discount: 0,
    gstAmount: 0,
    subtotal: 500,
    total: 600,
    status: 'placed',
    items: [
      { productId: 'p2', barcode: '5001', name: 'Cotton Saree', category: 'cotton-poonam', price: 250, qty: 2 },
    ],
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    id: 'o3',
    orderNumber: 'DVX-103',
    userId: 'u3',
    customerName: 'Divya',
    customerPhone: '9876543212',
    shippingAddress: '9 Beach Rd',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600001',
    deliveryMethod: 'standard',
    deliveryFee: 80,
    paymentMethod: 'gpay_upi',
    paymentStatus: 'refunded',
    discount: 0,
    gstAmount: 0,
    subtotal: 700,
    total: 780,
    status: 'cancelled',
    items: [
      { productId: 'p1', barcode: '5236', name: 'Pattu Saree', category: 'silk-pattu', price: 700, qty: 1 },
    ],
    createdAt: '2026-12-31T09:00:00.000Z',
    updatedAt: '2026-12-31T09:00:00.000Z',
  },
];

const samplePosBills: PosBillRecord[] = [
  {
    id: 'b1',
    billNumber: 'POS-01',
    customerName: 'Walk-in',
    paymentMode: 'upi',
    subtotal: 300,
    gstAmount: 0,
    discount: 0,
    total: 300,
    items: [{ barcode: '5001', name: 'Cotton Saree', price: 300, qty: 1 }],
    adminId: 'admin',
    createdAt: '2026-12-31T11:00:00.000Z',
  },
];

const sampleExpenses: ExpenseRecord[] = [
  {
    id: 'e1',
    title: 'Packing Bags',
    category: 'Packaging',
    amount: 50,
    adminId: 'admin',
    createdAt: '2026-12-31T12:00:00.000Z',
  },
];

test('daily report separates product sales, cost, shipping charge, expenses, and net profit cleanly', () => {
  const report = computeSalesProfitReport({
    orders: sampleOrders,
    posBills: samplePosBills,
    adminCosts: sampleCosts,
    expenses: sampleExpenses,
    filter: {
      mode: 'daily',
      date: '2026-12-31',
      month: '2026-12',
      fromDate: '',
      toDate: '',
      source: 'all',
    },
  });

  assert.equal(report.orderCount, 2); // DVX-101 + POS-01
  assert.equal(report.excludedCount, 1); // cancelled DVX-103 excluded
  assert.equal(report.grossProductSales, 1000); // 700 + 300
  assert.equal(report.totalDiscount, 50);
  assert.equal(report.netProductSales, 950); // 650 + 300
  assert.equal(report.totalCost, 520); // 400 + 120
  assert.equal(report.totalShipping, 40); // Virudhunagar order shipping
  assert.equal(report.totalExpenses, 50);
  assert.equal(report.totalReceived, 990); // 690 + 300
  assert.equal(report.grossProfit, 430); // 950 - 520
  assert.equal(report.netProfit, 380); // 430 - 50
  assert.equal(report.missingCostItemsCount, 0);
});

test('monthly report groups by date and location zone accurately and generates Excel-safe CSV & HTML invoice', () => {
  const report = computeSalesProfitReport({
    orders: sampleOrders,
    posBills: samplePosBills,
    adminCosts: sampleCosts,
    expenses: sampleExpenses,
    filter: {
      mode: 'monthly',
      date: '2026-12-31',
      month: '2026-12',
      fromDate: '',
      toDate: '',
      source: 'online',
    },
  });

  assert.equal(report.orderCount, 2);
  assert.equal(report.dailyBuckets.length, 2);
  assert.equal(report.totalShipping, 140); // 40 (Virudhunagar) + 100 (Madurai)
  assert.equal(report.netProductSales, 1150); // 650 + 500
  assert.equal(report.totalCost, 640); // 400 + 240
  assert.equal(report.locationBuckets.find((l) => l.zoneId === 'virudhunagarLocal')?.shippingCharge, 40);
  assert.equal(report.locationBuckets.find((l) => l.zoneId === 'southTn')?.shippingCharge, 100);

  const csv = generateSalesProfitCsv(report);
  assert.ok(csv.startsWith('\uFEFF'), 'CSV should start with UTF-8 BOM for Excel');
  assert.ok(!csv.includes('₹'), 'CSV should not contain raw rupee symbol');
  assert.ok(!csv.includes('â‚¹'), 'CSV should not contain mojibake');
  assert.ok(csv.includes('31 Dec 2026'), 'CSV should format dates cleanly');
  assert.ok(csv.includes('DVX-101'));
  assert.ok(csv.includes('Shipment Charge (Rs.)'));
  assert.ok(csv.includes('140.00'));

  const html = buildSalesDetailsInvoiceHtml(report, sampleSettings);
  assert.ok(html.includes('Sales Details Invoice'));
  assert.ok(html.includes('Devitex Fashions'));
  assert.ok(html.includes('DVX-101'));
  assert.ok(html.includes('Shipment Summary by Location'));
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('Net Profit'));
});

test('computeProductProfitDetails computes MRP vs Price profit for all products and generates safe CSV & invoice', () => {
  const products: Product[] = [
    {
      id: 'p1',
      barcode: '5236',
      name: 'Kanchipuram Silk Saree',
      category: 'silk-pattu',
      mrp: 1500,
      price: 1000,
      stockQty: 5,
      active: true,
    },
    {
      id: 'p2',
      barcode: '5001',
      name: 'Cotton Daily Saree',
      category: 'cotton-poonam',
      price: 400, // no MRP -> profit 0
      stockQty: 10,
      active: true,
    },
    {
      id: 'p3',
      barcode: '6100',
      name: 'Cotton Leggings',
      category: 'bottoms-dupattas',
      mrp: 350,
      price: 250,
      stockQty: 4,
      active: true,
    },
  ];

  const summary = computeProductProfitDetails(products);
  assert.equal(summary.productCount, 3);
  assert.equal(summary.totalStockQty, 19);
  assert.equal(summary.totalMrpValue, 12900); // 7500 + 4000 + 1400
  assert.equal(summary.totalSaleValue, 10000); // 5000 + 4000 + 1000
  assert.equal(summary.totalProfitValue, 2900); // 2500 + 0 + 400
  assert.equal(summary.totalUnitProfitSum, 600); // 500 + 0 + 100
  assert.equal(summary.rows[0].profitPerUnit, 500);
  assert.equal(summary.rows[1].profitPerUnit, 0);
  assert.equal(summary.rows[2].profitPerUnit, 100);

  const csv = generateProductProfitCsv(summary);
  assert.ok(csv.startsWith('\uFEFF'), 'Product Profit CSV should start with UTF-8 BOM');
  assert.ok(!csv.includes('₹'), 'Product Profit CSV should not contain raw rupee symbol');
  assert.ok(csv.includes('Kanchipuram Silk Saree'));
  assert.ok(csv.includes('2900.00'));

  const invoice = buildProductProfitInvoiceHtml(summary, sampleSettings);
  assert.ok(invoice.includes('Profit Details Invoice'));
  assert.ok(invoice.includes('Kanchipuram Silk Saree'));
  assert.ok(invoice.includes('MRP − Sale Price'));
  assert.ok(invoice.includes('2,900.00'));
  assert.ok(!invoice.includes('<script'));
});

