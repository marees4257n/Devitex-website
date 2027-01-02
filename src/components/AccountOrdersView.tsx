import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Gift,
  LogOut,
  MailCheck,
  Package,
  Printer,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { sendEmailVerification, type User } from 'firebase/auth';
import type { Translations } from '../data/i18n';
import { cancelOwnOrder, requestOrderReturn, upsertUserProfile } from '../lib/storeService';
import type { OrderRecord, UserProfile } from '../types';
import {
  DELIVERY_OPTIONS,
  formatINR,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  ORDER_STATUS_LABELS,
  TRACKING_STEPS,
} from '../utils/commerce';

interface AccountOrdersViewProps {
  user: User | null;
  profile: UserProfile | null;
  orders: OrderRecord[];
  guestOrders: OrderRecord[];
  onSignIn: () => void;
  onSignOut: () => void;
  onOrdersRefresh: () => void;
  onProfileSaved: (p: UserProfile) => void;
  onViewInvoice: (order: OrderRecord) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  t: Translations;
}

export function AccountOrdersView({
  user,
  profile,
  orders,
  guestOrders,
  onSignIn,
  onSignOut,
  onOrdersRefresh,
  onProfileSaved,
  onViewInvoice,
  onNotify,
  t,
}: AccountOrdersViewProps) {
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || '');
  const [stateName, setStateName] = useState(profile?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(profile?.pincode || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const renderOrderCard = (order: OrderRecord, isGuest: boolean) => {
    const currentIdx = TRACKING_STEPS.indexOf(order.status);
    const isCancelled = order.status === 'cancelled';
    const isReturnFlow =
      order.status === 'return_requested' ||
      order.status === 'return_approved' ||
      order.status === 'refund_initiated' ||
      order.status === 'refunded';

    return (
      <article
        key={order.id}
        className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4"
      >
        <div className="space-y-3 pb-3 border-b border-[#F1F5F9] dark:border-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#F5EEE6] dark:bg-[#3B0A13]/50 text-[#6E1020] dark:text-[#C4933F] font-semibold text-xs flex items-center justify-center shrink-0">
                {(order.customerName || 'G')
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || '')
                  .join('') || 'G'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {order.customerName || 'Guest Customer'}
                  </p>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]">
                    {isGuest ? 'Guest Order' : 'Customer Profile'}
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-num">
                  Order #{order.orderNumber}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatINR(order.total)}
              </p>
              <p className={`text-xs font-semibold ${isCancelled ? 'text-rose-600' : isReturnFlow ? 'text-amber-600' : 'text-[#6E1020] dark:text-[#DFB15B]'}`}>
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617]/60 border border-[#E2E8F0]/80 dark:border-[#1E293B]">
              <p className="text-[#64748B] uppercase tracking-wider text-[10px] font-medium">Placed On</p>
              <p className="font-medium text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">
                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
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
                      : order.paymentStatus === 'refunded'
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-[#475569] dark:text-[#CBD5E1]'
                  }
                >
                  · {formatPaymentStatusLabel(order.paymentStatus)}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* 7-Step Tracking Progress */}
        {!isCancelled && !isReturnFlow ? (
          <div className="grid grid-cols-7 gap-1.5 text-center pt-1">
            {TRACKING_STEPS.map((st, idx) => {
              const done = idx <= currentIdx;
              const shortLabel =
                st === 'out_for_delivery' ? 'Out' : st === 'placed' ? 'Placed' : st.charAt(0).toUpperCase() + st.slice(1);
              return (
                <div key={st} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      done ? 'bg-[#6E1020] dark:bg-[#9E2438]' : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                    }`}
                  />
                  <p className={`text-[10px] truncate ${done ? 'text-[#0F172A] dark:text-[#F8FAFC] font-medium' : 'text-[#94A3B8]'}`}>
                    {shortLabel}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={`text-xs font-medium ${isCancelled ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
            {ORDER_STATUS_LABELS[order.status]} — {order.trackingNote || order.returnReason || 'Updated by store desk.'}
          </p>
        )}

        {(order.trackingNote || order.courierPartner) && !isCancelled && !isReturnFlow && (
          <div className="text-xs text-[#475569] dark:text-[#CBD5E1] flex flex-wrap items-center gap-x-4 gap-y-1">
            {order.trackingNote && (
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                {order.trackingNote}
              </span>
            )}
            {order.courierPartner && (
              <span className="font-mono-num text-[11px] text-[#64748B]">
                Courier: {order.courierPartner} {order.trackingNumber ? `· ${order.trackingNumber}` : ''}
              </span>
            )}
          </div>
        )}

        <ul className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-1 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          {order.items.map((it, i) => (
            <li key={`${it.productId}_${i}`} className="flex justify-between gap-2">
              <span className="inline-flex items-center flex-wrap gap-1.5">
                <span>{it.qty}× {it.name}</span>
                {it.selectedColor && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#334155] dark:text-[#E2E8F0] bg-[#F1F5F9] dark:bg-[#1E293B] px-1.5 py-0.5 rounded-full">
                    <span
                      className="w-2 h-2 rounded-full border border-black/20"
                      style={{ backgroundColor: it.selectedColorHex || '#6E1020' }}
                    />
                    {it.selectedColor}
                  </span>
                )}
                {it.selectedSize && (
                  <span className="inline-flex items-center text-[10px] font-mono-num font-semibold text-[#6E1020] dark:text-[#C4933F] bg-[#FAF5EE] dark:bg-[#3B0A13]/40 px-1.5 py-0.5 rounded-full">
                    Size: {it.selectedSize}
                  </span>
                )}
                <span className="font-mono-num text-[#94A3B8]">({it.barcode})</span>
              </span>
              <span className="font-mono-num">{formatINR(it.price * it.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          <button
            type="button"
            onClick={() => onViewInvoice(order)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E1020] dark:text-[#DFB15B] hover:underline cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            GST Invoice
          </button>

          <div className="flex items-center gap-3">
            {!isGuest && order.status === 'placed' && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await cancelOwnOrder(order.id);
                    onOrdersRefresh();
                    onNotify('Order cancelled before dispatch.', 'info');
                  } catch {
                    onNotify('Could not cancel this order.', 'error');
                  }
                }}
                className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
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
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Request Return
              </button>
            )}
          </div>
        </div>

        {returnOrderId === order.id && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (returnReason.trim().length < 5) {
                onNotify('Please share a brief reason for return.', 'error');
                return;
              }
              try {
                await requestOrderReturn(order.id, returnReason);
                setReturnOrderId(null);
                onOrdersRefresh();
                onNotify('Return request submitted for admin review.', 'success');
              } catch {
                onNotify('Could not submit return request.', 'error');
              }
            }}
            className="pt-2 flex gap-2"
          >
            <input
              required
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Reason for return (e.g. size exchange, damage)…"
              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-full bg-amber-600 text-white text-xs font-medium cursor-pointer"
            >
              Submit Return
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
          <img
            src="/assets/aistudio/df_logo_rb_5025c004.png"
            alt="DEVITEX"
            className="w-12 h-12 mx-auto object-contain"
          />
          <h2 className="font-display text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Your Customer Account
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
            Sign in with your Gmail / Google account to sync order tracking across devices, earn loyalty points, request returns, and receive real-time push alerts.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-sm font-medium cursor-pointer"
          >
            {t.signInGoogle}
          </button>
        </div>

        {guestOrders.length > 0 && (
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Recent Guest Orders (This Device)
            </h3>
            {guestOrders.map((o) => renderOrderCard(o, true))}
          </div>
        )}
      </section>
    );
  }

  const handleEnablePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotify('Browser push notifications are not supported on this device.', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      onNotify('Order update push notifications enabled.', 'success');
      if (profile) {
        await upsertUserProfile({ ...profile, notificationsEnabled: true });
      }
    }
  };

  const handleSendVerification = async () => {
    try {
      await sendEmailVerification(user);
      onNotify('Verification email sent! Please check your inbox.', 'success');
    } catch {
      onNotify('Could not send verification email right now.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated: UserProfile = {
        userId: user.uid,
        email: user.email || '',
        displayName: displayName.trim() || user.displayName || 'Customer',
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        notificationsEnabled: notifPerm === 'granted',
        loyaltyPoints: profile?.loyaltyPoints || 0,
        referralCode: profile?.referralCode,
      };
      await upsertUserProfile(updated);
      onProfileSaved(updated);
      onNotify('Profile and shipping address saved.', 'success');
    } catch {
      onNotify('Could not save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0] dark:border-[#1E293B]">
        <div>
          <h1 className="font-display text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.orderTracking}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1 flex items-center gap-2 flex-wrap">
            <span>{user.displayName || user.email}</span>
            <span aria-hidden="true">·</span>
            <span>{user.email}</span>
            <span aria-hidden="true">·</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                <MailCheck className="w-3.5 h-3.5" />
                Verified Email
              </span>
            ) : (
              <button type="button" onClick={handleSendVerification} className="text-amber-700 underline cursor-pointer">
                Verify Email
              </button>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnablePush}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              {t.enableNotifications}
            </button>
          )}
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOut}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          {orders.length === 0 && guestOrders.length === 0 ? (
            <div className="p-10 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-center space-y-2">
              <Package className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <p className="text-sm font-medium">No orders yet</p>
              <p className="text-xs text-[#64748B]">Your confirmed DEVITEX orders and 7-step tracking timelines will appear here.</p>
            </div>
          ) : (
            <>
              {orders.map((order) => renderOrderCard(order, false))}
              {guestOrders.map((order) => renderOrderCard(order, true))}
            </>
          )}
        </div>

        {/* Profile, Loyalty & Saved Address */}
        <div className="space-y-5 h-fit">
          <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9]/40 dark:bg-[#1E293B]/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#520B17] dark:text-[#C4933F] inline-flex items-center gap-1.5">
                <Gift className="w-4 h-4" />
                Loyalty Rewards
              </span>
              <span className="font-mono-num text-lg font-bold text-[#6E1020] dark:text-[#DFB15B]">
                {profile?.loyaltyPoints || 0} pts
              </span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Referral Code:{' '}
              <span className="font-mono-num font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {profile?.referralCode || `DVX${user.uid.slice(0, 6).toUpperCase()}`}
              </span>
            </p>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Saved Profile
              </h2>
              {notifPerm === 'granted' && (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Alerts On
                </span>
              )}
            </div>
            <div className="space-y-3 text-sm">
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Delivery Address"
                rows={2}
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Pincode"
                  className="px-3 py-2 font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
              </div>
              <input
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-full bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] text-sm font-medium hover:opacity-90 cursor-pointer"
            >
              {savingProfile ? 'Saving…' : 'Save Address'}
            </button>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B] shrink-0 mt-0.5" />
              Address data is strictly private to your customer account.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
