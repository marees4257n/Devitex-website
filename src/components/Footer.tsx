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
  Youtube,
} from 'lucide-react';
import { subscribeNewsletter } from '../lib/storeService';
import type { InfoPageId, LanguageCode, StoreSettings } from '../types';
import {
  DEVITEX_INSTAGRAM_HANDLE,
  DEVITEX_YOUTUBE_CHANNEL_URL,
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
  const rawInstaId =
    !settings.instagramId?.trim() || settings.instagramId.trim() === 'devitex_'
      ? DEVITEX_INSTAGRAM_HANDLE
      : settings.instagramId.trim();
  const instaUrl = getInstagramUrl(rawInstaId);
  const instaLabel = getInstagramLabel(rawInstaId);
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
    <footer className="relative overflow-hidden bg-gradient-to-b from-[#2B070E] via-[#3A0812] to-[#1A0408] text-[#FAF5EE] mt-16 border-t-2 border-[#DFB15B]/75">
      {/* Ornate Gold Zari Border Strip along the top edge */}
      <div
        aria-hidden="true"
        className="h-4 w-full"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, #E6C275 0px, #E6C275 8px, #3A0812 8px, #3A0812 18px, #DFB15B 18px, #DFB15B 22px, #2B070E 22px, #2B070E 32px)',
        }}
      />

      {/* Dedicated Our Details Showroom Bar */}
      <div
        id="our-details"
        className={`border-b border-[#C4933F]/25 transition-colors duration-500 ${
          highlightOurDetails
            ? 'bg-[#6E1020]/60 ring-2 ring-inset ring-[#DFB15B]/70'
            : 'bg-[#22050B]/55'
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-10 space-y-6">
          <RevealOnScroll className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#E9C97E]">
                Showroom &amp; Connect
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {language === 'ta' ? 'எங்கள் விவரம் (Our Details)' : 'Our Details'}
              </h2>
              <p className="text-xs text-[#EBDCD4]/80 pt-0.5">
                {language === 'ta'
                  ? 'கடை முகவரி, தொடர்பு எண், இன்ஸ்டாகிராம் & பேஸ்புக் விவரங்கள்'
                  : 'Visit our showroom or connect directly on phone, WhatsApp, Instagram & Facebook.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#DFB15B]/35 text-xs text-[#F5EDE8]">
              <Clock className="w-3.5 h-3.5 text-[#DFB15B] shrink-0" />
              <span>Mon–Sun, 9:30 AM – 9:00 PM IST</span>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Shop Location */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] hover:border-[#C4933F] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(43,7,14,0.2)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#1A0D10] dark:text-[#FAF7F2] font-semibold">
                <MapPin className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                <span>{language === 'ta' ? 'கடை முகவரி' : 'Shop Location'}</span>
              </div>
              <p className="text-[#6C5A5E] dark:text-[#BFA9AD] leading-relaxed">{shopAddress}</p>
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#6E1020] dark:text-[#DFB15B] font-medium hover:underline pt-0.5"
              >
                <span>Open in Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Phone & WhatsApp Number */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] hover:border-[#C4933F] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(43,7,14,0.2)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#1A0D10] dark:text-[#FAF7F2] font-semibold">
                <Phone className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                <span>{language === 'ta' ? 'தொடர்பு எண்' : 'Phone & WhatsApp'}</span>
              </div>
              <a
                href={`tel:+91${SUPPORT_PHONE_RAW}`}
                className="block font-mono-num text-sm font-bold text-[#6E1020] dark:text-[#DFB15B] hover:underline"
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
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] hover:border-[#C4933F] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(43,7,14,0.2)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#1A0D10] dark:text-[#FAF7F2] font-semibold">
                <Instagram className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                <span>Instagram ID</span>
              </div>
              {instaUrl ? (
                <a
                  href={instaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E1020] dark:text-[#DFB15B] hover:underline break-all"
                >
                  <span>{instaLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <p className="text-[#6C5A5E] dark:text-[#BFA9AD]">Coming soon</p>
              )}
              <p className="text-[11px] text-[#6C5A5E] dark:text-[#BFA9AD]">New saree drops &amp; showroom reels</p>
            </div>

            {/* YouTube Channel */}
            <div className="p-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] hover:border-[#C4933F] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(43,7,14,0.2)] transition-all duration-200 space-y-2">
              <div className="flex items-center gap-1.5 text-[#1A0D10] dark:text-[#FAF7F2] font-semibold">
                <Youtube className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>YouTube Channel</span>
              </div>
              <a
                href={DEVITEX_YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E1020] dark:text-[#DFB15B] hover:underline"
              >
                <span>DEVITEX Official</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <p className="text-[11px] text-[#6C5A5E] dark:text-[#BFA9AD]">
                {fbUrl ? (
                  <a href={fbUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    <Facebook className="w-3 h-3" />
                    <span>{fbLabel}</span>
                  </a>
                ) : (
                  'Saree showcases & latest arrivals'
                )}
              </p>
            </div>
          </RevealOnScroll>

          {settings.gstin && (
            <p className="font-mono-num text-[11px] text-[#6C5A5E] dark:text-[#BFA9AD]">
              GSTIN: {settings.gstin}
            </p>
          )}
        </div>
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-12 pb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt={settings.storeName}
              className="w-8 h-8 rounded-full object-contain bg-white p-0.5 border border-[#DFB15B]"
            />
            <span className="font-display text-2xl font-bold tracking-[0.08em] text-white">
              {settings.storeName}
            </span>
          </div>
          <p className="text-xs text-[#EBDCD4]/80 leading-relaxed">
            Showroom barcode catalog featuring silk sarees, cotton &amp; poonam weaves, designer blouses, western tops, lehengas, and everyday apparel with transparent INR pricing.
          </p>
          <div className="flex flex-col gap-1.5">
            <a
              href={`tel:+91${SUPPORT_PHONE_RAW}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F0CA7B] hover:underline font-mono-num"
            >
              <Phone className="w-3.5 h-3.5" />
              {SUPPORT_PHONE_DISPLAY}
            </a>
            <a
              href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I want to enquire about sarees & orders.')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9EE2B7] hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Showroom Desk
            </a>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F0CA7B]">Customer Store</h3>
          <ul className="space-y-2 text-[#EBDCD4]/82">
            <li><button type="button" onClick={() => onSelectTab('catalog')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Product Catalog</button></li>
            <li>
              <button
                type="button"
                onClick={() => (onScrollToOurDetails ? onScrollToOurDetails() : onOpenInfoPage('about'))}
                className="hover:text-[#F5DBA0] transition-colors cursor-pointer"
              >
                Our Details
              </button>
            </li>
            <li><button type="button" onClick={() => onSelectTab('orders')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">My Orders</button></li>
            <li><button type="button" onClick={() => onSelectTab('wishlist')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Saved Wishlist</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('contact')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Contact &amp; Enquiries</button></li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F0CA7B]">Policies &amp; Help</h3>
          <ul className="space-y-2 text-[#EBDCD4]/82">
            <li><button type="button" onClick={() => onOpenInfoPage('faq')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">FAQ</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('shipping')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Shipping Policy</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('returns')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Returns &amp; Refunds</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('privacy')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Privacy Policy</button></li>
            <li><button type="button" onClick={() => onOpenInfoPage('terms')} className="hover:text-[#F5DBA0] transition-colors cursor-pointer">Terms &amp; Conditions</button></li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F0CA7B]">New Arrival Alerts</h3>
          <p className="text-[#EBDCD4]/80 leading-relaxed">
            Get notified when new silk &amp; festival collections drop.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 min-w-0 px-4 py-2 text-xs rounded-full bg-white/10 border border-[#DFB15B]/35 text-white placeholder:text-[#D5C3C0]/70 focus:outline-none focus:ring-2 focus:ring-[#DFB15B]/45"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-silk-shimmer px-5 py-2 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] text-[11px] uppercase tracking-[0.09em] font-bold whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              {submitting ? '…' : 'Join'}
            </button>
          </form>
        </div>
      </div>

      {/* Giant Metallic Gold Brand Wordmark matching video finale */}
      <div className="relative z-10 w-full overflow-hidden px-3 pt-4 select-none">
        <p
          aria-hidden="true"
          className="font-display font-bold text-center uppercase tracking-[0.08em] leading-[0.82] text-transparent bg-clip-text bg-gradient-to-b from-[#FCE9B0] via-[#DFB15B] to-[#8F6520] opacity-90 whitespace-nowrap"
          style={{ fontSize: 'clamp(4.2rem, 19.5vw, 17rem)' }}
        >
          {settings.storeName.toUpperCase()}
        </p>
      </div>

      <div className="relative z-10 border-t border-[#C4933F]/25 py-4 px-4 sm:px-6 lg:px-10 xl:px-14 w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#EBDCD4]/75">
        <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved.</span>
        <button
          type="button"
          onClick={onOpenAdminPortal}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#DFB15B]/35 text-[#FDECC4] hover:bg-white/20 transition-all cursor-pointer"
        >
          <Crown className="w-3.5 h-3.5 text-[#DFB15B] fill-[#DFB15B]/30" />
          Admin Portal
        </button>
      </div>
    </footer>
  );
}
