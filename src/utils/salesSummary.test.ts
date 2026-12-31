import test from 'node:test';
import assert from 'node:assert/strict';
import type { OrderRecord } from '../types';
import { computeInclusiveDays, computeSalesSummaryReport } from './salesSummary';

function makeOrder(partial: Partial<OrderRecord> & Pick<OrderRecord, 'id' | 'orderNumber' | 'createdAt' | 'total'>): OrderRecord {
  return {
    userId: 'u1',
    customerName: 'Asha',
    customerPhone: '9876543210',
    shippingAddress: '12 Main St',
    city: 'Erode',
    state: 'Tamil Nadu',
    pincode: '638001',
    items: [
      {
        productId: 'p1',
        barcode: '5001',
        name: 'Cotton Saree',
        category: 'cotton-poonam',
        price: partial.total,
        qty: 2,
      },
    ],
    subtotal: partial.total,
    discount: 0,
    gstAmount: 0,
    deliveryFee: 0,
    deliveryMethod: 'standard',
    paymentMethod: 'gpay_upi',
    paymentStatus: 'paid',
    status: 'delivered',
    updatedAt: partial.createdAt,
    ...partial,
  };
}

test('computeInclusiveDays handles single and multi-day ranges', () => {
  assert.equal(computeInclusiveDays('2026-12-01', '2026-12-01'), 1);
  assert.equal(computeInclusiveDays('2026-12-01', '2026-12-07'), 7);
  assert.equal(computeInclusiveDays('2026-12-10', '2026-12-01'), 10);
  assert.equal(computeInclusiveDays('', '2026-12-01'), 0);
});

test('computeSalesSummaryReport aggregates units, totals, methods, and statuses', () => {
  const orders: OrderRecord[] = [
    makeOrder({
      id: '1',
      orderNumber: 'DVX-101',
      createdAt: '2026-12-01T10:00:00.000Z',
      subtotal: 1000,
      discount: 100,
      gstAmount: 45,
      deliveryFee: 60,
      total: 1005,
      paymentMethod: 'gpay_upi',
      paymentStatus: 'paid',
      status: 'delivered',
    }),
    makeOrder({
      id: '2',
      orderNumber: 'DVX-102',
      createdAt: '2026-12-03T10:00:00.000Z',
      subtotal: 500,
      discount: 0,
      gstAmount: 25,
      deliveryFee: 0,
      total: 525,
      paymentMethod: 'cod',
      paymentStatus: 'cod_due',
      status: 'placed',
      items: [{ productId: 'p2', barcode: '5002', name: 'Silk Blouse', category: 'blouses-linings', price: 250, qty: 3 }],
    }),
    makeOrder({
      id: '3',
      orderNumber: 'DVX-103',
      createdAt: '2026-12-05T10:00:00.000Z',
      subtotal: 400,
      total: 400,
      paymentMethod: 'stripe_card',
      paymentStatus: 'refunded',
      status: 'refunded',
      items: [{ productId: 'p3', barcode: '5003', name: 'Poonam Saree', category: 'cotton-poonam', price: 400, qty: 1 }],
    }),
  ];

  const report = computeSalesSummaryReport(orders, '2026-12-01', '2026-12-07');
  assert.equal(report.dayCount, 7);
  assert.equal(report.orderCount, 3);
  assert.equal(report.totalUnitsSold, 6);
  assert.equal(report.grossSubtotal, 1900);
  assert.equal(report.totalDiscount, 100);
  assert.equal(report.totalGst, 70);
  assert.equal(report.totalDelivery, 60);
  assert.equal(report.ordersGrandTotal, 1930);
  assert.equal(report.paidTotal, 1005);
  assert.equal(report.dueTotal, 525);
  assert.equal(report.refundedTotal, 400);

  const upi = report.methodBreakdown.find((m) => m.key === 'gpay_upi');
  const card = report.methodBreakdown.find((m) => m.key === 'stripe_card');
  const cod = report.methodBreakdown.find((m) => m.key === 'cod');
  const pendingStatus = report.statusBreakdown.find((s) => s.key === 'pending_payment');
  assert.equal(upi?.amount, 1005);
  assert.equal(card?.amount, 400);
  assert.equal(cod, undefined);
  assert.equal(pendingStatus?.label, 'Pending Payment');
  assert.equal(pendingStatus?.amount, 525);
});
