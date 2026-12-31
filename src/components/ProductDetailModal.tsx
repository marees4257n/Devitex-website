import { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CATEGORY_MAP } from '../data/pdfCatalog';
import type { Translations } from '../data/i18n';
import { fetchReviewsForProduct, submitReviewInFirestore } from '../lib/storeService';
import type { Product, ReviewRecord, StoreSettings } from '../types';
import {
  ACTIVE_CHECKOUT_DELIVERY_OPTIONS,
  checkPincodeDelivery,
  formatINR,
  type PincodeCheckResult,
  verifyPincodeRealTime,
} from '../utils/commerce';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  allProducts: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
  wishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  user: User | null;
  onSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  t: Translations;
}

const SAREE_CATEGORIES = new Set(['silk-pattu', 'cotton-poonam', 'designer-sarees']);

export function ProductDetailModal({
  product,
  allProducts,
  settings,
  onClose,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  wishlisted,
  onToggleWishlist,
  user,
  onSignIn,
  onNotify,
  t,
}: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pincodeInput, setPincodeInput] = useState('');
  const [pincodeChecking, setPincodeChecking] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<PincodeCheckResult | null>(null);

  useEffect(() => {
    if (!product) return;
    setQty(1);
    setPincodeResult(null);
    setLoadingReviews(true);
    fetchReviewsForProduct(product.id)
      .then((res) => setReviews(res))
      .finally(() => setLoadingReviews(false));
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter((p) => p.category === product.category && p.id !== product.id && p.stockQty > 0)
      .slice(0, 4);
  }, [allProducts, product]);

  if (!product) return null;

  const cat = CATEGORY_MAP.get(product.category);
  const inStock = product.stockQty > 0;
  const isSaree = SAREE_CATEGORIES.has(product.category);
  const discountPct =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '4.8';

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = checkPincodeDelivery(pincodeInput);
    setPincodeResult(local);
    if (!local.valid) return;
    setPincodeChecking(true);
    try {
      const live = await verifyPincodeRealTime(pincodeInput);
      setPincodeResult(live);
    } finally {
      setPincodeChecking(false);
    }
  };

  const handleShare = async () => {
    const shareText = `${product.name} (Barcode ${product.barcode}) — ${formatINR(product.price)} at ${settings.storeName}`;
    const url = window.location.href.split('#')[0];
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: shareText, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} · ${url}`);
      onNotify('Product link & details copied to clipboard.', 'success');
    } catch {
      onNotify('Could not copy link on this browser.', 'info');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!user.emailVerified) {
      onNotify('Please verify your email address before posting a review.', 'error');
      return;
    }
    if (reviewComment.trim().length < 2) {
      onNotify('Please write a brief review comment.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitReviewInFirestore({
        productId: product.id,
        userId: user.uid,
        userName: user.displayName || user.email?.split('@')[0] || 'Customer',
        rating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      const updated = await fetchReviewsForProduct(product.id);
      setReviews(updated);
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
      onNotify('Review published! Thank you for your feedback.', 'success');
    } catch {
      onNotify('Unable to save review right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2">
            <span>{cat?.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">Barcode {product.barcode}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product"
              className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="p-2 rounded-full text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6">
          {/* Left: Product visual + specifications */}
          <div className="space-y-4">
            <ProductVisual product={product} forcePhoto={true} className="aspect-[4/3] rounded-lg" />
            <div className="grid grid-cols-3 gap-3 text-xs text-[#475569] dark:text-[#94A3B8] pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
              <div>
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Barcode</p>
                <p className="font-mono-num mt-0.5">{product.barcode}</p>
              </div>
              <div>
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Available</p>
                <p className="tabular-nums mt-0.5">{product.stockQty} pcs</p>
              </div>
              <div>
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Rating</p>
                <p className="tabular-nums mt-0.5 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {avgRating} ({reviews.length || 'New'})
                </p>
              </div>
            </div>

            {isSaree && (
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-xs space-y-1.5">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Saree Specifications</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[#475569] dark:text-[#94A3B8]">
                  <span>Length: 5.5 m drape</span>
                  <span>Blouse: 0.8 m (if noted)</span>
                  <span>Origin: Tamil Nadu Loom</span>
                  <span>Wash: Dry clean / gentle wash</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Purchase Module + Pincode Checker */}
          <div className="flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <h2 id="pdp-title" className="font-display text-3xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                {product.name}
              </h2>

              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl font-semibold font-mono-num text-[#0F172A] dark:text-[#F8FAFC]">
                  {formatINR(product.price)}
                </span>
                {product.mrp && product.mrp > product.price && (
                  <>
                    <span className="text-sm font-mono-num line-through text-[#94A3B8]">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {discountPct}% off
                    </span>
                  </>
                )}
                <span className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                  {inStock
                    ? product.stockQty <= 5
                      ? `${t.lowStock} (${product.stockQty} left)`
                      : t.inStock
                    : t.outOfStock}
                </span>
              </div>

              <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {product.description}
              </p>

              {/* Delivery Pincode Check */}
              <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B] space-y-2">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Check Delivery Availability
                </p>
                <form onSubmit={handlePincodeCheck} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincodeInput}
                    onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit Pincode (e.g. 638001)"
                    className="flex-1 px-3 py-1.5 text-xs font-mono-num rounded-lg bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#334155]"
                  />
                  <button
                    type="submit"
                    disabled={pincodeChecking}
                    className="px-3.5 py-1.5 rounded-full border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-50 cursor-pointer"
                  >
                    {pincodeChecking ? 'Checking…' : 'Check'}
                  </button>
                </form>
                {pincodeResult && (
                  <p className={`text-xs ${pincodeResult.serviceable ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {pincodeResult.message}
                  </p>
                )}
              </div>

              {/* Delivery Options Summary */}
              <div className="pt-2 space-y-1.5">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  {t.deliveryOptions} (Tamil Nadu Only)
                </p>
                <ul className="space-y-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {ACTIVE_CHECKOUT_DELIVERY_OPTIONS.map((opt) => (
                    <li key={opt.id} className="flex items-center justify-between gap-2">
                      <span>{opt.label} · {opt.etaDays}</span>
                      <span className="font-mono-num text-[#1E293B] dark:text-[#E2E8F0]">
                        {opt.freeAbove
                          ? `${formatINR(opt.fee)} (${t.free} ≥ ${formatINR(settings.freeShippingThreshold)})`
                          : formatINR(opt.fee)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center border border-[#E2E8F0] dark:border-[#334155] rounded-lg">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2 text-[#334155] dark:text-[#E2E8F0] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-mono-num font-medium">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!inStock || qty >= product.stockQty}
                    onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                    className="p-2 text-[#334155] dark:text-[#E2E8F0] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:opacity-90 disabled:opacity-40 text-xs font-medium cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{inStock ? t.addToCart : t.outOfStock}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product)}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    wishlisted
                      ? 'border-[#1D4ED8] bg-[#F1F5F9] dark:bg-[#1E293B]/60 text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={() => {
                  onBuyNow(product, qty);
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB] hover:bg-[#1E40AF] dark:hover:bg-[#3B82F6] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] disabled:bg-[#E2E8F0] text-white dark:text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Buy Now · {formatINR(product.price * qty)}
              </button>

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                7-day return eligible · GST {settings.gstPercent}% invoice · UPI Only (QR &amp; App)
              </p>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Similar in {cat?.label}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {relatedProducts.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="text-left rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden hover:border-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <ProductVisual product={rel} className="aspect-[4/3] w-full" />
                  <div className="p-2.5">
                    <p className="text-xs font-medium truncate text-[#0F172A] dark:text-[#F8FAFC]">{rel.name}</p>
                    <p className="font-mono-num text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] mt-0.5">
                      {formatINR(rel.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reviews & Ratings Section */}
        <div className="px-6 py-6 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/50 dark:bg-[#020617]/40 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.reviews}
            </h3>
            {loadingReviews ? (
              <p className="text-sm text-[#64748B]">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                No reviews yet for this barcode. Be the first to share your experience.
              </p>
            ) : (
              <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                {reviews.map((rev) => (
                  <div key={rev.id} className="pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B] last:border-b-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <span className="font-medium text-[#1E293B] dark:text-[#E2E8F0]">{rev.userName}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3 h-3 fill-current" />
                        ))}
                      </span>
                    </div>
                    {rev.title && (
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">{rev.title}</p>
                    )}
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{rev.comment}</p>
                    {rev.adminReply && (
                      <p className="text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] pl-2.5 border-l-2 border-[#1D4ED8] mt-1">
                        <strong>DEVITEX:</strong> {rev.adminReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="space-y-3">
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{t.writeReview}</h4>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#94A3B8] dark:text-[#475569]'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs text-[#64748B] ml-1 tabular-nums">{rating}/5</span>
            </div>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Headline (optional)"
              maxLength={120}
              className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]"
            />
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share fabric quality, drape, or sizing feedback…"
              rows={3}
              maxLength={800}
              required
              className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-full bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              {user ? (submitting ? 'Submitting…' : 'Submit Review') : 'Sign in to Review'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
