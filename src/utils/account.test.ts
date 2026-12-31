import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProfileCompletion,
  evaluatePasswordStrength,
  formatMoney,
  generateCustomersCsv,
  getLockoutRemainingSeconds,
  getLoyaltyTier,
  getOrderSummaryCounts,
  MAX_LOGIN_ATTEMPTS,
  recordFailedLogin,
  validateEmail,
  validateIndianPhone,
} from './account.ts';
import type { OrderRecord, UserProfile } from '../types.ts';

test('evaluatePasswordStrength scores strong and weak passwords accurately', () => {
  assert.equal(evaluatePasswordStrength('abc').valid, false);
  assert.equal(evaluatePasswordStrength('abc').label, 'Weak');
  const strong = evaluatePasswordStrength('Devitex@2026');
  assert.equal(strong.valid, true);
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Very Strong');
});

test('calculateProfileCompletion returns percent and missing fields', () => {
  const empty = calculateProfileCompletion(null, {});
  assert.equal(empty.percent, 0);
  assert.equal(empty.missing.length, 8);

  const full = calculateProfileCompletion(
    {
      displayName: 'Priya',
      email: 'priya@example.com',
      phone: '9876543210',
      address: '12 Main Rd',
      pincode: '638001',
      dob: '1995-05-12',
      gender: 'female',
      photoUrl: 'https://example.com/a.jpg',
    },
    { emailVerified: true }
  );
  assert.equal(full.percent, 100);
  assert.equal(full.missing.length, 0);
});

test('login throttle locks out after MAX_LOGIN_ATTEMPTS and unlocks after timeout', () => {
  let state = { attempts: 0, lockedUntil: 0 };
  const t0 = 1_000_000;
  for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) {
    state = recordFailedLogin(state, t0);
  }
  assert.equal(state.attempts, MAX_LOGIN_ATTEMPTS);
  assert.ok(getLockoutRemainingSeconds(state, t0 + 10_000) > 0);
  assert.equal(getLockoutRemainingSeconds(state, t0 + 61_000), 0);
});

test('validateIndianPhone and validateEmail handle valid & invalid inputs', () => {
  assert.deepEqual(validateIndianPhone('9876543210'), { valid: true, normalized: '+919876543210' });
  assert.deepEqual(validateIndianPhone('+91 98765 43210'), { valid: true, normalized: '+919876543210' });
  assert.equal(validateIndianPhone('12345').valid, false);
  assert.equal(validateEmail('shop@devitex.in'), true);
  assert.equal(validateEmail('bad-email'), false);
});

test('getOrderSummaryCounts and getLoyaltyTier aggregate cleanly', () => {
  const mk = (status: OrderRecord['status']): OrderRecord => ({
    id: status,
    orderNumber: `DVX-${status}`,
    userId: 'u1',
    customerName: 'A',
    customerPhone: '9876543210',
    shippingAddress: '12 St',
    city: 'Erode',
    state: 'TN',
    pincode: '638001',
    deliveryMethod: 'standard',
    deliveryFee: 0,
    paymentMethod: 'cod',
    paymentStatus: 'cod_due',
    discount: 0,
    subtotal: 500,
    total: 500,
    status,
    items: [],
    createdAt: '',
    updatedAt: '',
  });
  const counts = getOrderSummaryCounts([mk('placed'), mk('shipped'), mk('delivered'), mk('cancelled'), mk('return_requested')]);
  assert.deepEqual(counts, { total: 5, pending: 2, delivered: 1, cancelled: 1, returns: 1 });
  assert.equal(getLoyaltyTier(100).tier, 'Silver');
  assert.equal(getLoyaltyTier(700).tier, 'Gold');
  assert.equal(getLoyaltyTier(2500).tier, 'Platinum');
});

test('generateCustomersCsv neutralizes spreadsheet formula injection', () => {
  const customers: UserProfile[] = [
    { userId: 'u1', displayName: '=CMD|calc!A0', email: 'test@example.com', phone: '+919876543210', loyaltyPoints: 120 },
  ];
  const csv = generateCustomersCsv(customers, []);
  assert.ok(csv.includes("'=CMD|calc!A0"));
  assert.ok(csv.includes("'+919876543210"));
});

test('formatMoney formats INR and foreign display currencies', () => {
  assert.ok(formatMoney(1000, 'INR').includes('1,000'));
  assert.ok(formatMoney(1000, 'USD').startsWith('$'));
  assert.ok(formatMoney(1000, 'AED').startsWith('AED'));
});
