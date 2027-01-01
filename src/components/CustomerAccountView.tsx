import { useEffect, useState } from 'react';
import { PremiumSelect } from './PremiumSelect';
import {
  Bell,
  ChevronRight,
  Copy,
  Crown,
  ExternalLink,
  Facebook,
  Heart,
  Info,
  Instagram,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  ShoppingBag,
  Star,
  Tag,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Translations } from '../data/i18n';
import {
  fetchUserAddresses,
  fetchUserReviews,
  fetchUserSessions,
  fetchUserSupportTickets,
} from '../lib/accountService';
import { cancelOwnOrder, requestOrderReturn } from '../lib/storeService';
import type {
  AccountSection,
  AppNotification,
  Coupon,
  CurrencyCode,
  InfoPageId,
  OrderItem,
  OrderRecord,
  Product,
  ReviewRecord,
  StoreSettings,
  SupportTicket,
  UserAddress,
  UserProfile,
  UserSessionRecord,
} from '../types';
import {
  calculateProfileCompletion,
  formatMoney,
  getOrderSummaryCounts,
} from '../utils/account';
import {
  DELIVERY_OPTIONS,
  formatPaymentMethodLabel,
  formatPaymentVerificationLabel,
  getFacebookLabel,
  getFacebookUrl,
  getInstagramLabel,
  getInstagramUrl,
  getShopMapUrl,
  ORDER_STATUS_LABELS,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_NUMBER,
  TRACKING_STEPS,
} from '../utils/commerce';
import {
  AddressesSection,
  NotificationsSection,
  ProfileSection,
  ReviewsSection,
  SecuritySection,
  SupportSection,
} from './CustomerAccountSections';
import { ProductVisual } from './ProductVisual';

interface CustomerAccountViewProps {
  section: AccountSection;
  onSelectSection: (s: AccountSection) => void;
  user: User | null;
  profile: UserProfile | null;
  orders: OrderRecord[];
  guestOrders: OrderRecord[];
  wishlistProducts: Product[];
  recentlyViewed: Product[];
  allProducts: Product[];
  coupons: Coupon[];
  notifications: AppNotification[];
  settings: StoreSettings;
  currency: CurrencyCode;
  isAdmin?: boolean;
  onOpenAdminPortal?: () => void;
  onOpenAuth: (mode?: 'login' | 'register' | 'otp' | 'forgot') => void;
  onSignOut: () => void;
  onOrdersRefresh: () => void;
  onProfileSaved: (p: UserProfile) => void;
  onReorder: (order: OrderRecord) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onViewInvoice: (order: OrderRecord) => void;
  onOpenInfoPage: (page: InfoPageId) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  t: Translations;
}

export function CustomerAccountView({
  section,
  onSelectSection,
  user,
  profile,
  orders,
  guestOrders,
  wishlistProducts,
  recentlyViewed,
  allProducts,
  coupons,
  notifications,
  settings,
  currency,
  isAdmin,
  onOpenAdminPortal,
  onOpenAuth,
  onSignOut,
  onOrdersRefresh,
  onProfileSaved,
  onReorder,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onViewInvoice,
  onOpenInfoPage,
  onNotify,
  t,
}: CustomerAccountViewProps) {
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [sessions, setSessions] = useState<UserSessionRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [avatarDataUrl, setAvatarDataUrl] = useState('');

  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnType, setReturnType] = useState<'return' | 'exchange'>('return');
  const [returnReason, setReturnReason] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderRecord | null>(null);

  const resolveOrderItemVisual = (item: OrderItem) => {
    const catalogProduct = allProducts.find(
      (p) => p.id === item.productId || (item.barcode && p.barcode === item.barcode)
    );
    const variantObj = item.selectedColor
      ? catalogProduct?.colorVariants?.find(
          (v) => v.name.toLowerCase() === item.selectedColor!.toLowerCase()
        )
      : undefined;
    const imageUrlOverride =
      (variantObj?.imageUrl || item.imageUrl || catalogProduct?.imageUrl || '').trim() || undefined;
    const visualProduct: Product = catalogProduct || {
      id: item.productId,
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      price: item.price,
      stockQty: item.qty,
      imageUrl: item.imageUrl,
      active: true,
    };
    return { catalogProduct, visualProduct, imageUrlOverride };
  };

  useEffect(() => {
    if (!user) return;
    try {
      setAvatarDataUrl(localStorage.getItem(`devitex_avatar_${user.uid}`) || '');
    } catch {}
    fetchUserAddresses(user.uid).then(setAddresses);
    fetchUserReviews(user.uid).then(setReviews);
    fetchUserSessions(user.uid).then(setSessions);
    fetchUserSupportTickets(user.uid).then(setTickets);
  }, [user]);

  const renderOrderCard = (order: OrderRecord, isGuest: boolean) => {
    const currentIdx = TRACKING_STEPS.indexOf(order.status);
    const isCancelled = order.status === 'cancelled';
    const isReturnFlow = ['return_requested', 'return_approved', 'refund_initiated', 'refunded'].includes(order.status);
    const firstItem = order.items[0];
    const firstVisual = firstItem ? resolveOrderItemVisual(firstItem) : null;
    const extraCount = Math.max(0, order.items.length - 1);

    return (
      <article
        key={order.id}
        className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4 transition-colors hover:border-[#93C5FD] dark:hover:border-[#334155]"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setSelectedOrderDetail(order)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedOrderDetail(order);
            }
          }}
          className="space-y-3 pb-3 border-b border-[#F1F5F9] dark:border-[#1E293B] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {firstVisual ? (
                <div className="relative w-14 h-16 rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] shrink-0">
                  <ProductVisual
                    product={firstVisual.visualProduct}
                    imageUrlOverride={firstVisual.imageUrlOverride}
                    colorTintHex={firstItem.selectedColorHex}
                    forcePhoto
                    className="w-full h-full"
                  />
                  {extraCount > 0 && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-[#0F172A]/85 text-white text-[10px] font-mono-num font-semibold">
                      +{extraCount}
                    </span>
                  )}
                </div>
              ) : (
                <div className="w-14 h-16 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5 text-[#64748B]" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {firstItem ? firstItem.name : `Order #${order.orderNumber}`}
                    {extraCount > 0 ? ` + ${extraCount} more` : ''}
                  </p>
                  {isGuest && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]">
                      Guest Order
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono-num text-[#64748B] mt-0.5">
                  Order #{order.orderNumber} · {order.items.reduce((s, it) => s + it.qty, 0)} {order.items.reduce((s, it) => s + it.qty, 0) === 1 ? 'item' : 'items'}
                </p>
                <p className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] font-medium inline-flex items-center gap-0.5 mt-0.5">
                  Tap to view ordered items <ChevronRight className="w-3.5 h-3.5" />
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatMoney(order.total, currency)}
              </p>
              <p className={`text-xs font-semibold ${isCancelled ? 'text-rose-600' : isReturnFlow ? 'text-amber-600' : 'text-[#1D4ED8] dark:text-[#60A5FA]'}`}>
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617]/60 border border-[#E2E8F0]/80 dark:border-[#1E293B]">
              <p className="text-[#64748B] uppercase tracking-wider text-[10px] font-medium">Placed On</p>
              <p className="font-medium text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">
                {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617]/60 border border-[#E2E8F0]/80 dark:border-[#1E293B]">
              <p className="text-[#64748B] uppercase tracking-wider text-[10px] font-medium">Delivery</p>
              <p className="font-medium text-[#0F172A] dark:text-[#E2E8F0] mt-0.5 truncate">
                {DELIVERY_OPTIONS[order.deliveryMethod]?.label || 'Standard Delivery'}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617]/60 border border-[#E2E8F0]/80 dark:border-[#1E293B]">
              <p className="text-[#64748B] uppercase tracking-wider text-[10px] font-medium">Payment</p>
              <p className="font-medium text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">
                {formatPaymentMethodLabel(order.paymentMethod)}{' '}
                <span
                  className={
                    order.paymentStatus === 'paid'
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : order.paymentStatus === 'failed'
                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                      : order.paymentStatus === 'refunded'
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-amber-700 dark:text-amber-300 font-semibold'
                  }
                >
                  · {formatPaymentVerificationLabel(order.paymentStatus)}
                </span>
              </p>
            </div>
          </div>
        </div>

        {!isCancelled && !isReturnFlow ? (
          <div className="grid grid-cols-7 gap-1.5 text-center pt-1">
            {TRACKING_STEPS.map((st, idx) => {
              const done = idx <= currentIdx;
              const lbl = st === 'out_for_delivery' ? 'Out' : st === 'placed' ? 'Placed' : st.charAt(0).toUpperCase() + st.slice(1);
              return (
                <div key={st} className="space-y-1">
                  <div className={`h-1.5 rounded-full ${done ? 'bg-[#1D4ED8] dark:bg-[#2563EB]' : 'bg-[#E2E8F0] dark:bg-[#1E293B]'}`} />
                  <p className={`text-[10px] truncate ${done ? 'font-medium text-[#0F172A] dark:text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>{lbl}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={`text-xs font-medium ${isCancelled ? 'text-rose-600' : 'text-amber-700 dark:text-amber-400'}`}>
            {ORDER_STATUS_LABELS[order.status]} — {order.trackingNote || order.returnReason || 'Updated by store desk.'}
          </p>
        )}

        {(order.courierPartner || order.trackingNumber) && (
          <p className="text-[11px] font-mono-num text-[#64748B] inline-flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {order.courierPartner} {order.trackingNumber ? `· AWB ${order.trackingNumber}` : ''}
          </p>
        )}

        <ul className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          {order.items.map((it, i) => {
            const visual = resolveOrderItemVisual(it);
            return (
              <li
                key={`${it.productId}_${i}`}
                onClick={() => setSelectedOrderDetail(order)}
                className="flex items-center justify-between gap-3 rounded-xl p-1.5 -mx-1.5 hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-12 rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] shrink-0">
                    <ProductVisual
                      product={visual.visualProduct}
                      imageUrlOverride={visual.imageUrlOverride}
                      colorTintHex={it.selectedColorHex}
                      forcePhoto
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {it.qty}× {it.name}
                    </p>
                    <div className="flex items-center flex-wrap gap-1.5">
                      {it.selectedColor && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#334155] dark:text-[#E2E8F0] bg-[#F1F5F9] dark:bg-[#1E293B] px-1.5 py-0.5 rounded-full">
                          <span
                            className="w-2 h-2 rounded-full border border-black/20"
                            style={{ backgroundColor: it.selectedColorHex || '#1D4ED8' }}
                          />
                          {it.selectedColor}
                        </span>
                      )}
                      {it.selectedSize && (
                        <span className="inline-flex items-center text-[10px] font-mono-num font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 px-1.5 py-0.5 rounded-full">
                          Size: {it.selectedSize}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-[#94A3B8]">#{it.barcode}</span>
                    </div>
                  </div>
                </div>
                <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC] shrink-0">
                  {formatMoney(it.price * it.qty, currency)}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B] text-xs">
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onViewInvoice(order)} className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Invoice
            </button>
            <button type="button" onClick={() => onReorder(order)} className="inline-flex items-center gap-1 font-medium text-[#334155] dark:text-[#CBD5E1] hover:underline cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Reorder
            </button>
          </div>

          <div className="flex items-center gap-3">
            {!isGuest && order.status === 'placed' && (
              <button
                type="button"
                onClick={async () => {
                  await cancelOwnOrder(order.id);
                  onOrdersRefresh();
                  onNotify('Order cancelled before dispatch.', 'info');
                }}
                className="font-medium text-rose-600 hover:underline cursor-pointer"
              >
                Cancel Order
              </button>
            )}
            {!isGuest && order.status === 'delivered' && (
              <button
                type="button"
                onClick={() => {
                  setReturnOrderId(returnOrderId === order.id ? null : order.id);
                  setReturnReason('');
                }}
                className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Return / Exchange
              </button>
            )}
          </div>
        </div>

        {returnOrderId === order.id && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await requestOrderReturn(order.id, returnReason, returnType);
              setReturnOrderId(null);
              onOrdersRefresh();
              onNotify(`${returnType === 'exchange' ? 'Exchange' : 'Return'} request submitted.`, 'success');
            }}
            className="pt-2 flex flex-wrap gap-2 text-xs"
          >
            <PremiumSelect<'return' | 'exchange'>
              value={returnType}
              onChange={(val) => setReturnType(val)}
              ariaLabel="Return or exchange type"
              size="sm"
              options={[
                { value: 'return', label: 'Return & Refund' },
                { value: 'exchange', label: 'Size / Item Exchange' },
              ]}
            />
            <input
              required
              minLength={5}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Reason for return or exchange…"
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
            <button type="submit" className="px-3.5 py-1.5 rounded-full bg-amber-600 text-white font-medium cursor-pointer">
              Submit
            </button>
          </form>
        )}
      </article>
    );
  };

  if (!user) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-14 space-y-10">
        <div className="max-w-xl mx-auto text-center space-y-5">
          <img src="/assets/aistudio/df_logo_rb_5025c004.png" alt="DEVITEX" className="w-12 h-12 mx-auto object-contain" />
          <h1 className="font-display text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Your Customer Account
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
            Sign in with Google, Email & Password, or Mobile OTP to access your orders, saved addresses, wishlist alerts, coupons, and help & support tickets.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white text-sm font-medium cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-6 py-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-medium hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
        {guestOrders.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">Recent Guest Orders (This Device)</h2>
            {guestOrders.map((o) => renderOrderCard(o, true))}
          </div>
        )}
      </section>
    );
  }

  const completion = calculateProfileCompletion(profile, {
    email: user.email,
    emailVerified: user.emailVerified,
    displayName: user.displayName,
    hasPhoto: Boolean(avatarDataUrl || user.photoURL),
  });
  const orderCounts = getOrderSummaryCounts(orders);
  const waClean = (settings.whatsappNumber || SUPPORT_WHATSAPP_NUMBER).replace(/\D/g, '') || SUPPORT_WHATSAPP_NUMBER;

  const navItems: { id: AccountSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'My Account', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    { id: 'orders', label: `My Orders (${orders.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'track', label: 'Our Details', icon: <Info className="w-4 h-4" /> },
    { id: 'addresses', label: 'My Addresses', icon: <MapPin className="w-4 h-4" /> },
    { id: 'wishlist', label: `My Wishlist (${wishlistProducts.length})`, icon: <Heart className="w-4 h-4" /> },
    { id: 'reviews', label: 'My Reviews', icon: <Star className="w-4 h-4" /> },
    { id: 'coupons', label: 'My Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'security', label: 'Security Settings', icon: <Shield className="w-4 h-4" /> },
    { id: 'support', label: 'Help & Support', icon: <LifeBuoy className="w-4 h-4" /> },
  ];

  const activeTitle = navItems.find((n) => n.id === section)?.label || t.orderTracking;
  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.items.some((it) => it.name.toLowerCase().includes(q))
    );
  });

  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Account Navigation */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full overflow-hidden bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white flex items-center justify-center font-semibold shrink-0">
            {avatarDataUrl || profile?.photoUrl || user.photoURL ? (
              <img src={avatarDataUrl || profile?.photoUrl || user.photoURL || ''} alt="" className="w-full h-full object-cover" />
            ) : (
              (profile?.displayName || user.email || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{profile?.displayName || user.displayName || 'Customer'}</p>
            <p className="text-[11px] text-[#64748B] truncate">{user.email || profile?.phone}</p>
          </div>
        </div>

        <nav className="p-2 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex lg:flex-col gap-1 overflow-x-auto text-xs font-medium">
          {isAdmin && onOpenAdminPortal && (
            <button
              type="button"
              onClick={onOpenAdminPortal}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-full whitespace-nowrap shrink-0 bg-[#F1F5F9] dark:bg-[#1E293B]/50 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#E2E8F0] dark:border-[#334155] font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#1E293B]/80 transition-colors cursor-pointer"
            >
              <Crown className="w-4 h-4 text-amber-500 fill-amber-400/30 shrink-0" />
              <span>Admin Dashboard</span>
            </button>
          )}
          {navItems.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => onSelectSection(it.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                section === it.id
                  ? 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
              }`}
            >
              {it.icon}
              <span>{it.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-full text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="lg:col-span-9 space-y-6">
        <div className="pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-end justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {activeTitle}
          </h1>
          {profile?.status === 'deactivated' && (
            <span className="text-xs font-medium text-amber-700">Account Deactivated</span>
          )}
        </div>

        {/* OVERVIEW DASHBOARD */}
        {section === 'overview' && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/40 dark:bg-[#1E293B]/20 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Welcome back, {profile?.displayName?.split(' ')[0] || user.displayName?.split(' ')[0] || 'Customer'}
                </p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Profile completion: <strong>{completion.percent}%</strong>
                  {completion.missing.length > 0 ? ` · Missing: ${completion.missing.slice(0, 3).join(', ')}` : ' · All set!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('profile')}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] text-white dark:text-white text-xs font-medium cursor-pointer"
              >
                {completion.percent < 100 ? 'Complete Profile' : 'View Profile'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Total Orders</p>
                <p className="font-mono-num text-2xl font-semibold mt-1">{orderCounts.total}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Pending / Active</p>
                <p className="font-mono-num text-2xl font-semibold mt-1 text-[#1D4ED8] dark:text-[#60A5FA]">{orderCounts.pending}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Delivered</p>
                <p className="font-mono-num text-2xl font-semibold mt-1 text-emerald-700 dark:text-emerald-400">{orderCounts.delivered}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Cancelled</p>
                <p className="font-mono-num text-2xl font-semibold mt-1 text-rose-600">{orderCounts.cancelled}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Wishlist Items</p>
                <p className="font-mono-num text-2xl font-semibold mt-1">{wishlistProducts.length}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Saved Addresses</p>
                <p className="font-mono-num text-2xl font-semibold mt-1">{addresses.length}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
                <p className="text-xs text-[#64748B]">Available Coupons</p>
                <p className="font-mono-num text-2xl font-semibold mt-1">{coupons.filter((c) => c.active).length}</p>
              </div>
            </div>

            {orders.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Recent Orders</h2>
                  <button type="button" onClick={() => onSelectSection('orders')} className="text-xs text-[#1D4ED8] hover:underline cursor-pointer">
                    View all
                  </button>
                </div>
                {orders.slice(0, 2).map((o) => renderOrderCard(o, false))}
              </div>
            )}

            {recentlyViewed.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-sm font-semibold">Recently Viewed Products</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {recentlyViewed.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onOpenProduct(p)}
                      className="text-left rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden cursor-pointer"
                    >
                      <ProductVisual product={p} className="aspect-[4/3]" />
                      <div className="p-2.5">
                        <p className="text-xs font-medium truncate">{p.name}</p>
                        <p className="font-mono-num text-xs font-semibold text-[#1D4ED8]">{formatMoney(p.price, currency)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {section === 'profile' && (
          <ProfileSection
            user={user}
            profile={profile}
            avatarDataUrl={avatarDataUrl}
            onAvatarChanged={setAvatarDataUrl}
            onProfileSaved={onProfileSaved}
            onNotify={onNotify}
          />
        )}

        {section === 'orders' && (
          <div className="space-y-4">
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search by Order ID (e.g. 202701) or product name…"
              className="w-full sm:w-80 px-3.5 py-2 text-xs rounded-lg bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]"
            />
            {filteredOrders.length === 0 && guestOrders.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs text-[#64748B]">
                No matching orders found.
              </div>
            ) : (
              <>
                {filteredOrders.map((o) => renderOrderCard(o, false))}
                {guestOrders.map((o) => renderOrderCard(o, true))}
              </>
            )}
          </div>
        )}

        {section === 'track' && (
          <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-5 text-sm">
            <div className="flex items-center gap-3.5 pb-4 border-b border-[#F1F5F9] dark:border-[#1E293B]">
              <img
                src="/assets/aistudio/df_logo_rb_5025c004.png"
                alt={settings.storeName}
                className="w-12 h-12 object-contain shrink-0"
              />
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {settings.storeName}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {settings.heroHoverTitle || "DEVITEX Women's Style Corner"}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
              Direct from our showroom barcode catalog — silk sarees, cotton &amp; poonam daily wear, designer blouses, lehengas, western tops, nightwear, and family essentials with transparent INR billing and prompt dispatch.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Help &amp; Support Helpline</p>
                <a
                  href={`tel:+91${SUPPORT_PHONE_RAW}`}
                  className="font-mono-num text-base font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  {SUPPORT_PHONE_DISPLAY}
                </a>
                <p className="text-[11px] text-[#64748B]">Mon–Sun, 9:30 AM – 9:00 PM IST</p>
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Shop Location / Address</p>
                <p className="text-[#475569] dark:text-[#CBD5E1]">{settings.address}</p>
                <a
                  href={getShopMapUrl(settings.mapUrl, settings.address)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline pt-0.5"
                >
                  <span>Open in Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {settings.gstin && (
                  <p className="font-mono-num text-[11px] text-[#64748B] pt-1">GSTIN: {settings.gstin}</p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                  <Instagram className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
                  Instagram ID
                </p>
                {getInstagramUrl(settings.instagramId) ? (
                  <a
                    href={getInstagramUrl(settings.instagramId)!}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-semibold text-pink-600 dark:text-pink-400 hover:underline break-all"
                  >
                    {getInstagramLabel(settings.instagramId)}
                  </a>
                ) : (
                  <p className="text-[#64748B]">Coming soon</p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                  <Facebook className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Facebook ID
                </p>
                {getFacebookUrl(settings.facebookId) ? (
                  <a
                    href={getFacebookUrl(settings.facebookId)!}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline break-all"
                  >
                    {getFacebookLabel(settings.facebookId)}
                  </a>
                ) : (
                  <p className="text-[#64748B]">Coming soon</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
              <a
                href={`tel:+91${SUPPORT_PHONE_RAW}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] text-white dark:text-white font-medium"
              >
                <Phone className="w-3.5 h-3.5" />
                Call {SUPPORT_PHONE_RAW}
              </a>
              <a
                href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I want to know more about your showroom & products.')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Showroom Desk
              </a>
              <button
                type="button"
                onClick={() => onSelectSection('orders')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] font-medium hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <Package className="w-3.5 h-3.5" />
                View My Orders
              </button>
            </div>
          </div>
        )}

        {section === 'addresses' && (
          <AddressesSection
            user={user}
            addresses={addresses}
            onAddressesChanged={setAddresses}
            onNotify={onNotify}
          />
        )}

        {section === 'wishlist' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const text = wishlistProducts.map((p) => `${p.name} (${formatMoney(p.price, currency)})`).join(', ');
                  navigator.clipboard?.writeText(`My DEVITEX Wishlist: ${text || 'Empty'}`);
                  onNotify('Wishlist summary copied to share!', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" /> Share Wishlist
              </button>
            </div>
            {wishlistProducts.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs text-[#64748B]">
                Your wishlist is empty. Save your favorite sarees and apparel from the Catalog.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {wishlistProducts.map((p) => (
                  <article key={p.id} className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col">
                    <button type="button" onClick={() => onOpenProduct(p)} className="cursor-pointer">
                      <ProductVisual product={p} className="aspect-[4/3]" />
                    </button>
                    <div className="p-3.5 space-y-2 text-xs flex-1 flex flex-col justify-between">
                      <div>
                        <p className="font-semibold truncate">{p.name}</p>
                        <p className="font-mono-num text-[#1D4ED8] font-semibold mt-0.5">
                          {formatMoney(p.price, currency)} · {p.stockQty > 0 ? 'In Stock' : 'Out of Stock'}
                        </p>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          disabled={p.stockQty <= 0}
                          onClick={() => onAddToCart(p)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#2563EB] text-white dark:text-white font-medium disabled:opacity-40 cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" /> Move to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(p)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-rose-600 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'reviews' && (
          <ReviewsSection
            reviews={reviews}
            products={allProducts}
            onReviewsChanged={setReviews}
            onNotify={onNotify}
          />
        )}

        {section === 'coupons' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {coupons.filter((c) => c.active).map((c) => (
              <div key={c.id} className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] flex items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <p className="font-mono-num text-base font-bold text-[#1D4ED8] dark:text-[#60A5FA]">{c.code}</p>
                  <p className="font-medium">{c.type === 'percent' ? `${c.value}% OFF` : `${formatMoney(c.value, currency)} OFF`} on min {formatMoney(c.minOrder, currency)}</p>
                  <p className="text-[#64748B]">{c.description || 'Apply at checkout bag'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(c.code);
                    onNotify(`Coupon ${c.code} copied!`, 'success');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
            ))}
          </div>
        )}

        {section === 'notifications' && (
          <NotificationsSection
            user={user}
            profile={profile}
            notifications={notifications}
            onProfileSaved={onProfileSaved}
            onNotify={onNotify}
          />
        )}

        {section === 'security' && (
          <SecuritySection
            user={user}
            profile={profile}
            sessions={sessions}
            onSessionsChanged={setSessions}
            onProfileSaved={onProfileSaved}
            onNotify={onNotify}
          />
        )}

        {section === 'support' && (
          <SupportSection
            user={user}
            tickets={tickets}
            settings={settings}
            onTicketsChanged={setTickets}
            onOpenInfoPage={onOpenInfoPage}
            onNotify={onNotify}
          />
        )}
      </div>

      {/* Order Details Modal — view all ordered items with product images */}
      {selectedOrderDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrderDetail.orderNumber} Details`}
          onClick={() => setSelectedOrderDetail(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Order #{selectedOrderDetail.orderNumber}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  Placed on{' '}
                  {new Date(selectedOrderDetail.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  · {ORDER_STATUS_LABELS[selectedOrderDetail.status] || selectedOrderDetail.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetail(null)}
                aria-label="Close order details"
                className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Ordered Products List with Large Images */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                  Ordered Products ({selectedOrderDetail.items.reduce((s, it) => s + it.qty, 0)} pcs)
                </h3>
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden">
                  {selectedOrderDetail.items.map((it, idx) => {
                    const visual = resolveOrderItemVisual(it);
                    return (
                      <div
                        key={`${it.productId}_${idx}`}
                        className="p-3.5 flex items-center gap-3.5 bg-white dark:bg-[#0F172A]"
                      >
                        <button
                          type="button"
                          disabled={!visual.catalogProduct}
                          onClick={() => {
                            if (visual.catalogProduct) {
                              setSelectedOrderDetail(null);
                              onOpenProduct(visual.catalogProduct);
                            }
                          }}
                          className={`w-16 h-20 rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] shrink-0 ${
                            visual.catalogProduct ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
                          }`}
                          aria-label={`View ${it.name}`}
                        >
                          <ProductVisual
                            product={visual.visualProduct}
                            imageUrlOverride={visual.imageUrlOverride}
                            colorTintHex={it.selectedColorHex}
                            forcePhoto
                            className="w-full h-full"
                          />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {it.name}
                          </p>
                          <div className="flex items-center flex-wrap gap-1.5 text-[11px]">
                            <span className="font-mono-num text-[#64748B]">#{it.barcode}</span>
                            {it.selectedColor && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[#334155] dark:text-[#E2E8F0] font-medium">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                                  style={{ backgroundColor: it.selectedColorHex || '#1D4ED8' }}
                                />
                                {it.selectedColor}
                              </span>
                            )}
                            {it.selectedSize && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1D4ED8] dark:text-[#93C5FD] font-mono-num font-semibold">
                                Size: {it.selectedSize}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono-num text-[#475569] dark:text-[#CBD5E1]">
                            {formatMoney(it.price, currency)} × {it.qty}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono-num text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {formatMoney(it.price * it.qty, currency)}
                          </p>
                          {visual.catalogProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOrderDetail(null);
                                onOpenProduct(visual.catalogProduct!);
                              }}
                              className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline mt-1 cursor-pointer"
                            >
                              View Product
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Price Summary */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Subtotal</span>
                  <span className="font-mono-num">{formatMoney(selectedOrderDetail.subtotal, currency)}</span>
                </div>
                {selectedOrderDetail.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Discount {selectedOrderDetail.couponCode ? `(${selectedOrderDetail.couponCode})` : ''}</span>
                    <span className="font-mono-num">- {formatMoney(selectedOrderDetail.discount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Shipment Charge</span>
                  <span className="font-mono-num">
                    {selectedOrderDetail.deliveryFee > 0
                      ? formatMoney(selectedOrderDetail.deliveryFee, currency)
                      : 'Free'}
                  </span>
                </div>
                {(selectedOrderDetail.gstAmount || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">GST</span>
                    <span className="font-mono-num">{formatMoney(selectedOrderDetail.gstAmount || 0, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <span>Total Paid</span>
                  <span className="font-mono-num">{formatMoney(selectedOrderDetail.total, currency)}</span>
                </div>
              </div>

              {/* Delivery & Payment Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" /> Delivery Address
                  </p>
                  <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {selectedOrderDetail.shippingAddress}, {selectedOrderDetail.city}, {selectedOrderDetail.state} - {selectedOrderDetail.pincode}
                  </p>
                  {selectedOrderDetail.courierPartner && (
                    <p className="text-[#64748B] font-mono-num pt-1">
                      {selectedOrderDetail.courierPartner}
                      {selectedOrderDetail.trackingNumber ? ` · AWB ${selectedOrderDetail.trackingNumber}` : ''}
                    </p>
                  )}
                </div>
                <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#1D4ED8]" /> Payment &amp; Delivery
                  </p>
                  <p className="text-[#475569] dark:text-[#CBD5E1]">
                    {formatPaymentMethodLabel(selectedOrderDetail.paymentMethod)} ·{' '}
                    <strong>{formatPaymentVerificationLabel(selectedOrderDetail.paymentStatus)}</strong>
                  </p>
                  <p className="text-[#64748B]">
                    {DELIVERY_OPTIONS[selectedOrderDetail.deliveryMethod]?.label || 'Standard Delivery'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onViewInvoice(selectedOrderDetail)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Invoice
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onReorder(selectedOrderDetail);
                    setSelectedOrderDetail(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reorder
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetail(null)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E293B] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
