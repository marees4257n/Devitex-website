import { useState } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import { submitEnquiry } from '../lib/storeService';
import type { InfoPageId, StoreSettings } from '../types';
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

interface InfoPagesModalProps {
  page: InfoPageId | null;
  settings: StoreSettings;
  onClose: () => void;
  onSelectPage: (page: InfoPageId) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const PAGE_TITLES: Record<InfoPageId, string> = {
  about: 'Our Details — DEVITEX',
  contact: 'Contact & Enquiries',
  faq: 'Frequently Asked Questions',
  shipping: 'Shipping & Delivery Policy',
  returns: 'Returns & Refund Policy',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
};

export function InfoPagesModal({
  page,
  settings,
  onClose,
  onSelectPage,
  onNotify,
}: InfoPagesModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (!page) return null;

  const waClean = settings.whatsappNumber.replace(/\D/g, '') || SUPPORT_WHATSAPP_NUMBER;
  const mapUrl = getShopMapUrl(settings.mapUrl, settings.address);
  const instaUrl = getInstagramUrl(settings.instagramId);
  const instaLabel = getInstagramLabel(settings.instagramId);
  const fbUrl = getFacebookUrl(settings.facebookId);
  const fbLabel = getFacebookLabel(settings.facebookId);

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || message.trim().length < 5) {
      onNotify('Please enter your name and a brief message.', 'error');
      return;
    }
    setSending(true);
    try {
      await submitEnquiry({ name, phone, email, message });
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      onNotify('Enquiry submitted! Our showroom team will contact you shortly.', 'success');
    } catch {
      onNotify('Could not submit enquiry right now.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-page-title"
    >
      <div className="no-scrollbar w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 id="info-page-title" className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {PAGE_TITLES[page]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close page"
            className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick switcher */}
        <div className="px-6 py-2.5 border-b border-[#F1F5F9] dark:border-[#1E293B] flex items-center gap-2 overflow-x-auto text-xs">
          {(Object.keys(PAGE_TITLES) as InfoPageId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPage(id)}
              className={`px-3 py-1 rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                page === id
                  ? 'bg-[#0F172A] dark:bg-[#9E2438] text-white dark:text-white font-medium'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {PAGE_TITLES[id].split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="p-6 text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed space-y-4">
          {page === 'about' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 pb-4 border-b border-[#F1F5F9] dark:border-[#1E293B]">
                <img
                  src="/assets/aistudio/df_logo_rb_5025c004.png"
                  alt={settings.storeName}
                  className="w-12 h-12 object-contain shrink-0"
                />
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {settings.storeName}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {settings.heroHoverTitle || "DEVITEX Women's Style Corner"}
                  </p>
                </div>
              </div>
              <p>
                <strong>{settings.storeName}</strong> brings our complete Devi tex-26 showroom barcode catalog online — spanning silk &amp; pattu sarees, poonam and cotton daily wear, designer blouses, lehengas, western tops, nightwear, and everyday essentials.
              </p>
              <p>
                Every SKU carries its authentic showroom barcode and transparent Indian Rupee pricing. Purchase costs and wholesale supplier data remain strictly restricted to our internal administration portal.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Help & Support Number</p>
                  <a
                    href={`tel:+91${SUPPORT_PHONE_RAW}`}
                    className="font-mono-num text-sm font-semibold text-[#6E1020] dark:text-[#DFB15B] hover:underline inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {SUPPORT_PHONE_DISPLAY}
                  </a>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Showroom Hours</p>
                  <p className="text-[#475569] dark:text-[#CBD5E1]">Mon–Sun, 9:30 AM – 9:00 PM IST</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1 sm:col-span-2">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Shop Location / Address</p>
                  <p className="text-[#475569] dark:text-[#CBD5E1]">{settings.address}</p>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[#6E1020] dark:text-[#DFB15B] font-medium hover:underline pt-0.5"
                  >
                    Open in Google Maps →
                  </a>
                  {settings.gstin && (
                    <p className="font-mono-num text-[11px] text-[#64748B] pt-1">GSTIN: {settings.gstin}</p>
                  )}
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Instagram ID</p>
                  {instaUrl ? (
                    <a
                      href={instaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-pink-600 dark:text-pink-400 font-semibold hover:underline break-all"
                    >
                      {instaLabel}
                    </a>
                  ) : (
                    <p className="text-[#64748B]">Coming soon</p>
                  )}
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] space-y-1">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Facebook ID</p>
                  {fbUrl ? (
                    <a
                      href={fbUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#6E1020] dark:text-[#DFB15B] font-semibold hover:underline break-all"
                    >
                      {fbLabel}
                    </a>
                  ) : (
                    <p className="text-[#64748B]">Coming soon</p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={`tel:+91${SUPPORT_PHONE_RAW}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Call {SUPPORT_PHONE_RAW}
                </a>
                <a
                  href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I want to know more about your store & products.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          )}

          {page === 'contact' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <p>
                  Have a bulk wedding order, blouse matching question, or delivery query? Send us an enquiry or reach our showroom desk directly by phone or WhatsApp.
                </p>
                <div className="text-xs space-y-1.5 text-[#64748B] dark:text-[#94A3B8]">
                  <p>
                    <strong className="text-[#1E293B] dark:text-[#E2E8F0]">Help & Support:</strong>{' '}
                    <a href={`tel:+91${SUPPORT_PHONE_RAW}`} className="font-mono-num text-[#6E1020] dark:text-[#DFB15B] hover:underline">
                      {SUPPORT_PHONE_DISPLAY}
                    </a>
                  </p>
                  <p>
                    <strong className="text-[#1E293B] dark:text-[#E2E8F0]">Address:</strong> {settings.address}
                  </p>
                  <p>
                    <strong className="text-[#1E293B] dark:text-[#E2E8F0]">Hours:</strong> Mon–Sun, 9:30 AM – 9:00 PM IST
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:+91${SUPPORT_PHONE_RAW}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    Call {SUPPORT_PHONE_RAW}
                  </a>
                  <a
                    href={`https://wa.me/${waClean}?text=${encodeURIComponent('Hi DEVITEX, I have a question about your sarees & catalog.')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp
                  </a>
                </div>
              </div>

              <form onSubmit={handleEnquiry} className="space-y-3">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (+91)"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address (optional)"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your enquiry or barcode reference…"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sending ? 'Sending…' : 'Send Enquiry'}
                </button>
              </form>
            </div>
          )}

          {page === 'faq' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Are prices GST inclusive or added at checkout?</h3>
                <p>GST ({settings.gstPercent}%) is transparently shown in your checkout summary and itemized on every printable GST invoice.</p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Can I order without signing in?</h3>
                <p>Yes! Guest checkout lets you place an order immediately with local order tracking and a printable invoice. Sign in with Google to sync orders across devices and receive real-time push alerts.</p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">How do I check delivery speed for my city?</h3>
                <p>Enter your 6-digit Tamil Nadu pincode during checkout or inside any product detail view to see real-time availability and estimated delivery days.</p>
              </div>
            </div>
          )}

          {page === 'shipping' && (
            <div className="space-y-3">
              <p>Orders placed before 3:00 PM IST are usually packed and handed over to our courier partner the same business day.</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Standard Delivery (Tamil Nadu Only):</strong> 1–5 business days based on your district from our Virudhunagar (VNR) hub (Free on orders ₹{settings.freeShippingThreshold}+, zone-wise charges below threshold).</li>
                <li><strong>Outside Tamil Nadu:</strong> Currently not serviceable.</li>
              </ul>
            </div>
          )}

          {page === 'returns' && (
            <div className="space-y-3">
              <p>Unworn, unwashed sarees and garments with intact barcode tags are eligible for return or exchange within 7 days of delivery.</p>
              <p>Signed-in customers can request a return directly from their <strong>Orders</strong> page once marked Delivered. Refunds are processed to the original payment method (UPI / Card) within 3–5 working days after inspection.</p>
            </div>
          )}

          {page === 'privacy' && (
            <div className="space-y-3">
              <p>Customer addresses, phone numbers, and order histories are strictly isolated per authenticated user account. Only verified store administrators can access order fulfillment data.</p>
              <p>Newsletter email addresses and contact enquiries are used solely for order updates and customer responses, never sold to third parties.</p>
            </div>
          )}

          {page === 'terms' && (
            <div className="space-y-3">
              <p>All catalog prices are quoted in Indian Rupees (INR). Stock quantities reflect showroom barcode records and are verified before dispatch.</p>
              <p>In the rare event of a simultaneous showroom sale causing a stock mismatch, our desk will notify you promptly for a full refund or equivalent exchange.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
