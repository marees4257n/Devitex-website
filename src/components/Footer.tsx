import { useState } from 'react';
import {
  Clock,
  Crown,
  ExternalLink,
  Facebook,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { subscribeNewsletter } from '../lib/storeService';
import type { InfoPageId, LanguageCode, StoreSettings } from '../types';
import {
  getFacebookLabel,
  getFacebookUrl,
  getInstagramLabel,
  getInstagramUrl,
  getShopMapUrl,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_NUMBER,
} from '../utils/commerce';
import type { ActiveTab } from './Header';
import { RevealOnScroll } from './MotionPrimitives';

interface FooterProps {
  settings: StoreSettings;
  language?: LanguageCode;
  highlightOurDetails?: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onScrollToOurDetails?: () => void;
  onOpenInfoPage: (page: InfoPageId) => void;
  onOpenAdminPortal: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function Footer({
  settings,
  language = 'en',
  highlightOurDetails = false,
  onSelectTab,
  onScrollToOurDetails,
  onOpenInfoPage,
  onOpenAdminPortal,
  onNotify,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const waClean = settings.whatsappNumber.replace(/\D/g, '') || SUPPORT_WHATSAPP_NUMBER;
  const shopAddress =
    settings.address?.trim() &&
    settings.address.trim() !== 'DEVITEX Showroom, Main Textile Road, Erode, Tamil Nadu'
      ? settings.address.trim()
      : 'DEVITEX Showroom, Virudhunagar, Tamil Nadu';
  const mapUrl = getShopMapUrl(settings.mapUrl, shopAddress);
  const instaUrl = getInstagramUrl(settings.instagramId);
  const instaLabel = getInstagramLabel(settings.instagramId);
  const fbUrl = getFacebookUrl(settings.facebookId);
  const fbLabel = getFacebookLabel(settings.facebookId);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean.includes('@') || clean.length < 5) {
      onNotify('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletter(clean);
      setEmail('');
      onNotify('Subscribed to DEVITEX new arrivals & festival offers!', 'success');
    } catch {
      onNotify('Could not subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] mt-20">
      {/* Dedicated Our Details Showroom Bar */}
      <div
        id="our-details"
        className={`border-b border-[#E2E8F0] dark:border-[#1E293B] transition-colors duration-500 ${
          highlightOurDetails
            ? 'bg-[#1D4ED8]/10 dark:bg-[#2563EB]/20 ring-2 ring-inset ring-[#1D4ED8]/50 dark:ring-[#60A5FA]/60'
            : 'bg-[#F1F5F9]/75 dark:bg-[#0F172A]'
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-10 space-y-6">
          <RevealOnScroll className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1D4ED8] dark:text-[#60A5FA]">
                Showroom &amp; Connect
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {language === 'ta' ? 'எங்கள் விவரம் (Our Details)' : 'Our Details'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] pt-0.5">
                {language === 'ta'
                  ? 'கடை முகவரி, தொடர்பு எண், இன்ஸ்டாகிராம் & பேஸ்புக் விவரங்கள்'
                  : 'Visit our showroom or connect directly on phone, WhatsApp, Instagram & Facebook.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF]/80 dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Clock className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
              <span>Mon–Sun, 9:30 AM – 9:00 PM IST</span>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Shop Location */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#93C5FD] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.17)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC] font-semibold">
                <MapPin className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                <span>{language === 'ta' ? 'கடை முகவரி' : 'Shop Location'}</span>
              </div>
              <p className="text-[#64748B] dark:text-[#94A3B8] leading-relaxed">{shopAddress}</p>
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline pt-0.5"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Phone & WhatsApp Number */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#93C5FD] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.17)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC] font-semibold">
                <Phone className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                <span>{language === 'ta' ? 'தொடர்பு எண்' : 'Phone & WhatsApp'}</span>
              </div>
              <a
                href={`tel:+91${SUPPORT_PHONE_RAW}`}
                className="block font-mono-num text-sm font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                {SUPPORT_PHONE_DISPLAY}
              </a>
              <a
                href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I want to enquire about sarees & orders.')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#2E5E44] dark:text-[#7FC49A] hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Chat</span>
              </a>
            </div>

            {/* Instagram ID */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#93C5FD] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.17)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC] font-semibold">
                <Instagram className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                <span>Instagram ID</span>
              </div>
              {instaUrl ? (
                <a
                  href={instaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline break-all"
                >
                  <span>{instaLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <p className="text-[#64748B] dark:text-[#94A3B8]">Coming soon</p>
              )}
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">New saree drops &amp; showroom reels</p>
            </div>

            {/* Facebook ID */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#93C5FD] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.17)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC] font-semibold">
                <Facebook className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                <span>Facebook ID</span>
              </div>
              {fbUrl ? (
                <a
                  href={fbUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline break-all"
                >
                  <span>{fbLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <p className="text-[#64748B] dark:text-[#94A3B8]">Coming soon</p>
              )}
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Festival collections &amp; updates</p>
            </div>
          </RevealOnScroll>

          {settings.gstin && (
            <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              GSTIN: {settings.gstin}
            </p>
          )}
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt={settings.storeName}
              className="w-7 h-7 object-contain"
            />
            <span className="font-display text-2xl font-bold tracking-[0.06em] text-[#0F172A] dark:text-[#F8FAFC]">
              {settings.storeName}
            </span>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            Showroom barcode catalog featuring silk sarees, cotton &amp; poonam weaves, designer blouses, western tops, lehengas, and everyday apparel with transparent INR pricing.
          </p>
          <div className="flex flex-col gap-1.5">
            <a
              href={`tel:+91${SUPPORT_PHONE_RAW}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-mono-num"
            >
              <Phone className="w-3.5 h-3.5" />
              {SUPPORT_PHONE_DISPLAY}
            </a>
            <a
              href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I want to enquire about sarees & orders.')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E5E44] dark:text-[#7FC49A] hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Showroom Desk
            </a>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Customer Store</h3>
          <ul className="space-y-2 text-[#64748B] dark:text-[#94A3B8]">
            <li><button type="button" onClick={() => onSelectTab('store')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Product Catalog</button></li>
            <li>
              <button
                type="button"
                onClick={() => (onScrollToOurDetails ? onScrollToOurDetails() : onOpenInfoPage('about'))}
                className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
              >
                Our Details
              </button>
            </li>
            <li><button type="button" onClick={() => onSelectTab('orders')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">My Orders</button></li>
            <li><button type="button" onClick={() => onSelectTab('wishlist')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Saved Wishlist</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('contact')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Contact &amp; Enquiries</button></li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Policies &amp; Help</h3>
          <ul className="space-y-2 text-[#64748B] dark:text-[#94A3B8]">
            <li><button type="button" onClick={() => onOpenInfoPage('faq')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">FAQ</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('shipping')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Shipping Policy</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('returns')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Returns &amp; Refunds</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('privacy')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Privacy Policy</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('terms')} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer">Terms &amp; Conditions</button></li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">New Arrival Alerts</h3>
          <p className="text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            Get notified when new silk &amp; festival collections drop.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 min-w-0 px-4 py-2 text-xs rounded-full bg-[#FFFFFF] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-silk-shimmer px-5 py-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white dark:text-white text-[11px] uppercase tracking-[0.09em] font-semibold whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_18px_-8px_rgba(15,23,42,0.28)] active:scale-[0.97] cursor-pointer"
            >
              {submitting ? '…' : 'Join'}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] py-4 px-4 sm:px-6 lg:px-10 xl:px-14 w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
        <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved.</span>
        <button
          type="button"
          onClick={onOpenAdminPortal}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-all cursor-pointer"
        >
          <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400/30" />
          Admin Portal
        </button>
      </div>
    </footer>
  );
}
