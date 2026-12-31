import type {
  CommunicationPreferences,
  CurrencyCode,
  OrderRecord,
  UserProfile,
} from '../types';

export const DEFAULT_COMMUNICATION_PREFS: CommunicationPreferences = {
  emailMarketing: false,
  smsOffers: false,
  whatsappOffers: false,
  orderUpdates: true,
  promoNotifications: true,
  newArrivals: true,
};

export const CURRENCY_RATES: Record<CurrencyCode, { rate: number; symbol: string; label: string }> = {
  INR: { rate: 1, symbol: '₹', label: 'INR (₹)' },
  USD: { rate: 0.012, symbol: '$', label: 'USD ($)' },
  AED: { rate: 0.044, symbol: 'AED ', label: 'AED' },
  SGD: { rate: 0.016, symbol: 'S$', label: 'SGD (S$)' },
};

export function formatMoney(amountInInr: number, currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amountInInr) ? amountInInr : 0;
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
    }).format(safe);
  }
  const meta = CURRENCY_RATES[currency];
  const converted = Math.round(safe * meta.rate * 100) / 100;
  return `${meta.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  valid: boolean;
  checks: {
    minLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    symbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (passed >= 5) score = 4;
  else if (passed === 4) score = 3;
  else if (passed === 3) score = 2;
  else if (passed >= 1 && password.length > 0) score = 1;

  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult['label']> = {
    0: 'Very Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very Strong',
  };

  return {
    score,
    label: labels[score],
    valid: checks.minLength && checks.uppercase && checks.lowercase && checks.number,
    checks,
  };
}

export function calculateProfileCompletion(
  profile: Partial<UserProfile> | null,
  authMeta?: { email?: string | null; emailVerified?: boolean; displayName?: string | null; hasPhoto?: boolean }
): { percent: number; missing: string[] } {
  const checks: { label: string; done: boolean }[] = [
    { label: 'Full Name', done: Boolean((profile?.displayName || authMeta?.displayName || '').trim()) },
    { label: 'Email Address', done: Boolean((profile?.email || authMeta?.email || '').trim()) },
    { label: 'Email Verified', done: Boolean(authMeta?.emailVerified) },
    { label: 'Mobile Number', done: Boolean((profile?.phone || '').replace(/\D/g, '').length >= 10) },
    { label: 'Delivery Address', done: Boolean((profile?.address || '').trim() && (profile?.pincode || '').trim()) },
    { label: 'Date of Birth', done: Boolean((profile?.dob || '').trim()) },
    { label: 'Gender', done: Boolean((profile?.gender || '').trim()) },
    { label: 'Profile Photo', done: Boolean(authMeta?.hasPhoto || (profile?.photoUrl || '').trim()) },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  return {
    percent: Math.round((doneCount / checks.length) * 100),
    missing: checks.filter((c) => !c.done).map((c) => c.label),
  };
}

export interface LoginThrottleState {
  attempts: number;
  lockedUntil: number;
}

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 60_000;

export function recordFailedLogin(
  state: LoginThrottleState,
  nowMs: number = Date.now()
): LoginThrottleState {
  const nextAttempts = state.attempts + 1;
  if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
    return { attempts: nextAttempts, lockedUntil: nowMs + LOGIN_LOCKOUT_MS };
  }
  return { attempts: nextAttempts, lockedUntil: state.lockedUntil };
}

export function getLockoutRemainingSeconds(
  state: LoginThrottleState,
  nowMs: number = Date.now()
): number {
  if (!state.lockedUntil || nowMs >= state.lockedUntil) return 0;
  return Math.ceil((state.lockedUntil - nowMs) / 1000);
}

export function validateIndianPhone(raw: string): { valid: boolean; normalized: string } {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return { valid: true, normalized: `+91${digits}` };
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return { valid: true, normalized: `+${digits}` };
  }
  return { valid: false, normalized: '' };
}

export function validateEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

export function getOrderSummaryCounts(orders: OrderRecord[]): {
  total: number;
  pending: number;
  delivered: number;
  cancelled: number;
  returns: number;
} {
  let pending = 0;
  let delivered = 0;
  let cancelled = 0;
  let returns = 0;
  for (const o of orders) {
    if (o.status === 'delivered') delivered += 1;
    else if (o.status === 'cancelled') cancelled += 1;
    else if (['return_requested', 'return_approved', 'refund_initiated', 'refunded'].includes(o.status)) {
      returns += 1;
    } else {
      pending += 1;
    }
  }
  return { total: orders.length, pending, delivered, cancelled, returns };
}

export function getLoyaltyTier(points: number): {
  tier: 'Silver' | 'Gold' | 'Platinum';
  nextTarget: number | null;
} {
  if (points >= 2000) return { tier: 'Platinum', nextTarget: null };
  if (points >= 500) return { tier: 'Gold', nextTarget: 2000 };
  return { tier: 'Silver', nextTarget: 500 };
}

export function getDeviceLabel(userAgent: string): string {
  const ua = userAgent || '';
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
    ? 'Chrome'
    : ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Safari')
    ? 'Safari'
    : 'Browser';
  const os = ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac OS')
    ? 'macOS'
    : ua.includes('Linux')
    ? 'Linux'
    : 'Device';
  return `${browser} on ${os}`;
}

function csvSafeCell(value: unknown): string {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCustomersCsv(
  customers: UserProfile[],
  orders: OrderRecord[]
): string {
  const spendByUser = new Map<string, { orders: number; spent: number }>();
  for (const o of orders) {
    if (o.status === 'cancelled' || o.status === 'refunded') continue;
    const prev = spendByUser.get(o.userId) || { orders: 0, spent: 0 };
    prev.orders += 1;
    prev.spent += o.total;
    spendByUser.set(o.userId, prev);
  }

  const header = [
    'Name',
    'Email',
    'Phone',
    'City',
    'State',
    'Pincode',
    'Status',
    'Admin Verified',
    'Loyalty Points',
    'Orders',
    'Total Spent (INR)',
    'Registered',
    'Last Login',
  ].join(',');

  const rows = customers.map((c) => {
    const stat = spendByUser.get(c.userId) || { orders: 0, spent: 0 };
    return [
      c.displayName,
      c.email || '',
      c.phone || '',
      c.city || '',
      c.state || '',
      c.pincode || '',
      c.status || 'active',
      c.verifiedByAdmin ? 'Yes' : 'No',
      c.loyaltyPoints || 0,
      stat.orders,
      Math.round(stat.spent),
      c.createdAt ? c.createdAt.slice(0, 10) : '',
      c.lastLoginAt ? c.lastLoginAt.slice(0, 10) : '',
    ]
      .map(csvSafeCell)
      .join(',');
  });

  return [header, ...rows].join('\n');
}

export function getFriendlyAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please try again or use Forgot Password.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Please create a new account.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Sign in or link your Google account.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute before trying again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before completing this change.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/credential-already-in-use':
      return 'That Google account is already linked to another user profile.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in the Firebase Console yet. Use Continue with Google or enable Email/Phone Auth in Firebase Console.';
    case 'auth/invalid-verification-code':
      return 'Invalid OTP code. Please check the 6-digit code and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Please tap Resend OTP.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and retry.';
    default:
      return 'Authentication could not be completed. Please try again.';
  }
}
