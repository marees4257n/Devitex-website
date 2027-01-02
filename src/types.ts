export type CategoryId =
  | 'silk-pattu'
  | 'cotton-poonam'
  | 'designer-sarees'
  | 'blouses-linings'
  | 'western-wear'
  | 'lehengas-ethnic'
  | 'nightwear-lounge'
  | 'bottoms-dupattas'
  | 'essentials';

export type LanguageCode = 'en' | 'ta' | 'hi';
export type CurrencyCode = 'INR' | 'USD' | 'AED' | 'SGD';

export type DeliveryMethod = 'standard' | 'express' | 'pickup';
export type PaymentMethod = 'gpay_upi' | 'stripe_card' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cod_due' | 'refunded';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'return_approved'
  | 'refund_initiated'
  | 'refunded';

export type AccountSection =
  | 'overview'
  | 'profile'
  | 'orders'
  | 'track'
  | 'addresses'
  | 'wishlist'
  | 'reviews'
  | 'coupons'
  | 'notifications'
  | 'security'
  | 'support';

export type AccountStatus = 'active' | 'deactivated' | 'blocked';

export interface CommunicationPreferences {
  emailMarketing: boolean;
  smsOffers: boolean;
  whatsappOffers: boolean;
  orderUpdates: boolean;
  promoNotifications: boolean;
  newArrivals: boolean;
}

export interface ProductColorVariant {
  name: string;
  hex: string;
  stockQty: number;
  available?: boolean;
  imageUrl?: string;
  sizes?: string[];
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: CategoryId;
  price: number;
  mrp?: number;
  stockQty: number;
  unit?: string;
  description?: string;
  imageUrl?: string;
  colorVariants?: ProductColorVariant[];
  sizes?: string[];
  featured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  active: boolean;
  isOverride?: boolean;
}

export interface AdminCostRecord {
  barcode: string;
  purchasePrice: number;
  supplierName?: string;
  updatedAt?: string;
}

export interface StockLogRecord {
  id: string;
  barcode: string;
  productName?: string;
  changeType: 'in' | 'out' | 'adjust' | 'pos_sale';
  delta: number;
  newQty: number;
  note?: string;
  adminId: string;
  createdAt: string;
}

export interface PosBillItem {
  barcode: string;
  name: string;
  price: number;
  qty: number;
}

export interface PosBillRecord {
  id: string;
  billNumber: string;
  customerName?: string;
  customerPhone?: string;
  paymentMode: 'cash' | 'upi' | 'card';
  subtotal: number;
  gstAmount: number;
  discount: number;
  total: number;
  items: PosBillItem[];
  adminId: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category?: string;
  amount: number;
  note?: string;
  adminId: string;
  createdAt: string;
}

export interface PromoSlide {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl: string;
  productBarcode?: string;
  sortOrder: number;
  active: boolean;
  startAt?: string;
  endAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ShippingZoneId = 'virudhunagarLocal' | 'westTn' | 'centralNorthTn' | 'southTn';

export interface ShippingZoneRates {
  virudhunagarLocal: number;
  westTn: number;
  centralNorthTn: number;
  southTn: number;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  upiId: string;
  gstPercent: number;
  freeShippingThreshold: number;
  shippingRates?: ShippingZoneRates;
  gstin?: string;
  address?: string;
  hiddenBarcodes?: string[];
  heroHoverTitle?: string;
  instagramId?: string;
  facebookId?: string;
  mapUrl?: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  message: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  barcode: string;
  name: string;
  category: CategoryId;
  price: number;
  qty: number;
  imageUrl?: string;
  maxStock: number;
  selectedColor?: string;
  selectedColorHex?: string;
  selectedSize?: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  description?: string;
  active: boolean;
}

export interface OrderItem {
  productId: string;
  barcode: string;
  name: string;
  category: CategoryId;
  price: number;
  qty: number;
  imageUrl?: string;
  selectedColor?: string;
  selectedColorHex?: string;
  selectedSize?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddress: string;
  billingAddress?: string;
  district?: string;
  city: string;
  state: string;
  pincode: string;
  deliveryMethod: DeliveryMethod;
  deliveryFee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  couponCode?: string;
  discount: number;
  gstAmount?: number;
  subtotal: number;
  total: number;
  status: OrderStatus;
  courierPartner?: string;
  trackingNumber?: string;
  trackingNote?: string;
  returnReason?: string;
  returnType?: 'return' | 'exchange';
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedPurchase?: boolean;
  adminReply?: string;
  approved?: boolean;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category?: 'order' | 'payment' | 'shipping' | 'offer' | 'wishlist' | 'security' | 'system';
  orderId?: string;
  read: boolean;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  status: 'open' | 'resolved';
  lastMessage: string;
  unreadByAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'admin';
  text: string;
  createdAt: string;
}

export interface UserAddress {
  id: string;
  fullName: string;
  phone: string;
  altPhone?: string;
  houseNo: string;
  street: string;
  area?: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  landmark?: string;
  label: 'home' | 'office' | 'other';
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserSessionRecord {
  id: string;
  device: string;
  method: 'google' | 'password' | 'otp';
  active: boolean;
  suspicious?: boolean;
  lastSeenAt: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  subject: string;
  category: 'order' | 'payment' | 'return' | 'product' | 'account' | 'other';
  orderNumber?: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GiftCardRecord {
  id: string;
  code: string;
  balance: number;
  initialAmount: number;
  expiresAt?: string;
  active: boolean;
}

export interface UserProfile {
  userId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  displayName: string;
  phone?: string;
  altEmail?: string;
  primaryContact?: 'email' | 'phone';
  dob?: string;
  gender?: 'female' | 'male' | 'other' | 'prefer_not_to_say' | '';
  photoUrl?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  language?: LanguageCode;
  currency?: CurrencyCode;
  notificationsEnabled?: boolean;
  communicationPrefs?: CommunicationPreferences;
  twoFactorEnabled?: boolean;
  privacyShowReviews?: boolean;
  loyaltyPoints?: number;
  referralCode?: string;
  status?: AccountStatus;
  verifiedByAdmin?: boolean;
  deleteRequested?: boolean;
  lastLoginAt?: string;
  lastLoginDevice?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AnalyticsSummaryEvent {
  id: string;
  eventType: 'view_product' | 'add_to_cart' | 'wishlist' | 'search' | 'checkout_start';
  productId?: string;
  category?: string;
  userId: string;
  createdAt: string;
}

export type InfoPageId = 'about' | 'contact' | 'faq' | 'privacy' | 'terms' | 'shipping' | 'returns';

export type AdminRole = 'owner' | 'admin';

export type AdminVerificationMethod = 'password' | 'google_reauth';

export interface AdminMemberRecord {
  id: string;
  email: string;
  role: AdminRole;
  active: boolean;
  grantedBy: string;
  grantedByEmail?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  action: 'grant_admin' | 'revoke_admin' | 'transfer_owner';
  actorUid: string;
  actorEmail: string;
  targetEmail: string;
  verificationMethod: AdminVerificationMethod;
  note?: string;
  createdAt: string;
}

export interface AdminAccessState {
  isAdmin: boolean;
  isOwner: boolean;
  role: 'owner' | 'admin' | 'customer';
  isBootstrapOwner: boolean;
}

