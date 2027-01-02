import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SILK_EASE, SPRING_CRISP, SPRING_SOFT } from './MotionPrimitives';
import { useActionFX } from './ActionEffects';
import {
  Heart,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Rotate3d,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CATEGORY_MAP, resolveProductModelImage } from '../data/pdfCatalog';
import type { Translations } from '../data/i18n';
import { fetchReviewsForProduct, submitReviewInFirestore } from '../lib/storeService';
import type { Product, ProductColorVariant, ReviewRecord, StoreSettings } from '../types';
import { resolveVariantTintOverlay } from '../utils/saree360';
import {
  checkPincodeDelivery,
  formatINR,
  getColorVariantStock,
  getSelectableSizesForSelection,
  isColorVariantAvailable,
  normalizeShippingRates,
  type PincodeCheckResult,
  SHIPPING_ZONE_META,
  verifyPincodeRealTime,
} from '../utils/commerce';
import { ProductVisual } from './ProductVisual';
import { Saree360Viewer } from './Saree360Viewer';

interface ProductDetailModalProps {
  product: Product | null;
  initialMediaView?: 'photo' | '360';
  allProducts: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (
    product: Product,
    qty: number,
    selectedVariant?: ProductColorVariant,
    selectedSize?: string
  ) => void;
  onBuyNow: (
    product: Product,
    qty: number,
    selectedVariant?: ProductColorVariant,
    selectedSize?: string
  ) => void;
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
  initialMediaView = 'photo',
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
  const { triggerFlyToBag, triggerHeartBlast } = useActionFX();
  const [qty, setQty] = useState(1);
  const [selectedColorName, setSelectedColorName] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [mediaView, setMediaView] = useState<'photo' | '360'>('photo');
  const [photoSide, setPhotoSide] = useState<'item' | 'model'>('item');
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
    setMediaView(
      product && SAREE_CATEGORIES.has(product.category) ? initialMediaView : 'photo'
    );
    setPhotoSide('item');
    const variants = product.colorVariants || [];
    const firstVariant =
      variants.length > 0 ? variants.find(isColorVariantAvailable) || variants[0] : undefined;
    setSelectedColorName(firstVariant ? firstVariant.name : '');
    const initialSizes = getSelectableSizesForSelection(product, firstVariant);
    setSelectedSize(initialSizes[0] || '');
    setLoadingReviews(true);
    fetchReviewsForProduct(product.id)
      .then((res) => setReviews(res))
      .finally(() => setLoadingReviews(false));
  }, [product, initialMediaView]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const activeVariantForSizes = useMemo(() => {
    if (!product?.colorVariants?.length) return undefined;
    return product.colorVariants.find((v) => v.name === selectedColorName) || product.colorVariants[0];
  }, [product, selectedColorName]);

  const selectableSizes = useMemo(() => {
    if (!product) return [];
    return getSelectableSizesForSelection(product, activeVariantForSizes);
  }, [product, activeVariantForSizes]);

  useEffect(() => {
    if (selectableSizes.length === 0) {
      if (selectedSize) setSelectedSize('');
      return;
    }
    if (!selectableSizes.includes(selectedSize)) {
      setSelectedSize(selectableSizes[0]);
    }
  }, [selectableSizes, selectedSize]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter((p) => p.category === product.category && p.id !== product.id && p.stockQty > 0)
      .slice(0, 4);
  }, [allProducts, product]);

  return (
    <AnimatePresence>
      {product &&
        (() => {
          const cat = CATEGORY_MAP.get(product.category);
          const colorVariants = product.colorVariants || [];
          const hasColors = colorVariants.length > 0;
          const selectedVariant = hasColors
            ? colorVariants.find((v) => v.name === selectedColorName) || colorVariants[0]
            : undefined;
          const availableStock = selectedVariant ? getColorVariantStock(selectedVariant) : product.stockQty;
          const inStock = selectedVariant ? isColorVariantAvailable(selectedVariant) : product.stockQty > 0;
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
            const local = checkPincodeDelivery(pincodeInput, undefined, settings.shippingRates);
            setPincodeResult(local);
            if (!local.valid) return;
            setPincodeChecking(true);
            try {
              const live = await verifyPincodeRealTime(pincodeInput, settings.shippingRates);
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
            <motion.div
              key="pdp-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: SILK_EASE }}
              onClick={onClose}
              className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#020617]/60 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pdp-title"
            >
              <motion.div
                key={product.id}
                initial={{ opacity: 0, scale: 0.94, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 14 }}
                transition={SPRING_SOFT}
                onClick={(e) => e.stopPropagation()}
                className="devitex-modal-sheet no-scrollbar w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-white dark:bg-[#0F172A] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl"
              >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-[#E2E8F0] dark:border-[#1E293B]">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 p-4 sm:p-6">
          {/* Left: Product visual / 360° Model View + specifications */}
          <div className="space-y-3.5 sm:space-y-4">
            {isSaree && (
              <div
                role="tablist"
                aria-label="Saree preview mode"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mediaView === 'photo'}
                  onClick={() => setMediaView('photo')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    mediaView === 'photo'
                      ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  Product Photo
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mediaView === '360'}
                  onClick={() => setMediaView('360')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    mediaView === '360'
                      ? 'bg-[#6E1020] text-white shadow-sm'
                      : 'text-[#6E1020] dark:text-[#DFB15B] hover:bg-white/60 dark:hover:bg-[#1E293B]/60'
                  }`}
                >
                  <Rotate3d className="w-3.5 h-3.5" />
                  <span>360° Model View</span>
                </button>
              </div>
            )}

            {isSaree && mediaView === '360' ? (
              <Saree360Viewer product={product} selectedVariant={selectedVariant} />
            ) : (
              (() => {
                const modalModelImg = resolveProductModelImage(
                  product.name,
                  product.category,
                  selectedVariant?.name
                );
                const modalTint = resolveVariantTintOverlay(
                  selectedVariant?.name,
                  selectedVariant?.hex
                );
                return (
                  <div className="space-y-2.5">
                    <div
                      style={{ perspective: '1100px' }}
                      className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4F3F0] dark:bg-[#0F172A]"
                    >
                      <div
                        style={{
                          transformStyle: 'preserve-3d',
                          transform: photoSide === 'model' ? 'rotateY(180deg)' : 'rotateY(0deg)',
                          transition: 'transform 640ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                        className="relative w-full h-full will-change-transform"
                      >
                        <div
                          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                          className="absolute inset-0 w-full h-full"
                        >
                          <ProductVisual
                            product={product}
                            forcePhoto={true}
                            imageUrlOverride={selectedVariant?.imageUrl}
                            transitionKey={selectedVariant ? `${product.id}_${selectedVariant.name}` : undefined}
                            colorTintHex={selectedVariant && !selectedVariant.imageUrl ? selectedVariant.hex : undefined}
                            className="w-full h-full rounded-xl"
                          />
                        </div>
                        <div
                          style={{
                            backfaceVisibility: 'hidden',
                            WebkitBackfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                          }}
                          className="absolute inset-0 w-full h-full overflow-hidden rounded-xl"
                        >
                          <img
                            src={modalModelImg}
                            alt={`${product.name} model view`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                          {modalTint.tintHex && (
                            <div
                              aria-hidden="true"
                              style={{
                                backgroundColor: modalTint.tintHex,
                                opacity: modalTint.opacity,
                              }}
                              className="pointer-events-none absolute inset-0 mix-blend-color transition-all duration-300"
                            />
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPhotoSide((s) => (s === 'item' ? 'model' : 'item'))}
                        className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A]/84 hover:bg-[#6E1020] text-white text-[11px] font-semibold backdrop-blur-sm border border-white/25 shadow-md transition-colors cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3 h-3 transition-transform duration-500 ${
                            photoSide === 'model' ? 'rotate-180' : ''
                          }`}
                        />
                        <span>{photoSide === 'item' ? '3D Flip to Model' : '3D Flip to Item'}</span>
                      </button>
                    </div>

                    {/* Dual Saree + Model mini gallery switcher */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPhotoSide('item')}
                        className={`flex items-center gap-2 p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                          photoSide === 'item'
                            ? 'border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/30 ring-1 ring-[#6E1020]/25'
                            : 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#020617] hover:border-[#C4933F]'
                        }`}
                      >
                        <img
                          src={selectedVariant?.imageUrl?.trim() || product.imageUrl?.trim() || modalModelImg}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            Product / Saree
                          </p>
                          <p className="text-[10px] text-[#64748B] truncate">
                            {selectedVariant?.name || 'Studio photo'}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPhotoSide('model')}
                        className={`flex items-center gap-2 p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                          photoSide === 'model'
                            ? 'border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/30 ring-1 ring-[#6E1020]/25'
                            : 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#020617] hover:border-[#C4933F]'
                        }`}
                      >
                        <span className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0">
                          <img
                            src={modalModelImg}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                          {modalTint.tintHex && (
                            <span
                              aria-hidden="true"
                              style={{
                                backgroundColor: modalTint.tintHex,
                                opacity: modalTint.opacity,
                              }}
                              className="absolute inset-0 mix-blend-color"
                            />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            Model Look
                          </p>
                          <p className="text-[10px] text-[#64748B] truncate">
                            3D Flip Preview
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })()
            )}
            <div className="grid grid-cols-3 gap-3 text-xs text-[#475569] dark:text-[#94A3B8] pt-2 border-t border-[#F1F5F9] dark:border-[#1E293B]">
              <div>
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Barcode</p>
                <p className="font-mono-num mt-0.5">{product.barcode}</p>
              </div>
              <div>
                <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">Available</p>
                <p className="tabular-nums mt-0.5">
                  {selectedVariant
                    ? inStock
                      ? `${availableStock} pcs`
                      : 'Not Available'
                    : `${product.stockQty} pcs`}
                </p>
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
                <span className={`text-xs font-medium ${inStock ? 'text-[#6E1020] dark:text-[#DFB15B]' : 'text-rose-600 dark:text-rose-400'}`}>
                  {selectedVariant
                    ? inStock
                      ? availableStock <= 5
                        ? `${selectedVariant.name} · ${availableStock} left`
                        : `${selectedVariant.name} · In Stock (${availableStock} pcs)`
                      : `${selectedVariant.name} · Not Available`
                    : inStock
                    ? product.stockQty <= 5
                      ? `${t.lowStock} (${product.stockQty} left)`
                      : t.inStock
                    : t.outOfStock}
                </span>
              </div>

              <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {product.description}
              </p>

              {/* Color Variant Picker with per-color stock quantity & Not Available badge */}
              {hasColors && (
                <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Select Color:{' '}
                      <span className={inStock ? 'text-[#6E1020] dark:text-[#DFB15B]' : 'text-rose-600 dark:text-rose-400'}>
                        {selectedVariant?.name}
                      </span>
                    </p>
                    <span className="text-[11px] text-[#64748B] font-mono-num">
                      {colorVariants.filter(isColorVariantAvailable).length}/{colorVariants.length} available
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {colorVariants.map((variant) => {
                      const isSelected = selectedVariant?.name === variant.name;
                      const avail = isColorVariantAvailable(variant);
                      const vStock = getColorVariantStock(variant);
                      return (
                        <button
                          key={variant.name}
                          type="button"
                          onClick={() => {
                            setSelectedColorName(variant.name);
                            setQty(1);
                          }}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                            isSelected
                              ? avail
                                ? 'border-[#6E1020] bg-[#FAF5EE] dark:bg-[#3B0A13]/30 ring-2 ring-[#6E1020]/20'
                                : 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 ring-2 ring-rose-500/20'
                              : avail
                              ? 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] hover:border-[#6E1020]/60'
                              : 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617]/60 opacity-75'
                          }`}
                        >
                          <span
                            className={`relative w-4 h-4 rounded-full border border-black/20 shrink-0 ${avail ? '' : 'opacity-45'}`}
                            style={{ backgroundColor: variant.hex }}
                          >
                            {!avail && (
                              <span
                                aria-hidden="true"
                                className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-rose-700 leading-none"
                              >
                                ×
                              </span>
                            )}
                          </span>
                          <span className="text-left leading-tight">
                            <span className={`block font-semibold ${avail ? 'text-[#0F172A] dark:text-[#F8FAFC]' : 'line-through text-[#64748B]'}`}>
                              {variant.name}
                            </span>
                            <span className={`block font-mono-num text-[10px] font-semibold ${avail ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {avail ? `${vStock} left` : 'Not Available'}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {!inStock && selectedVariant && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {selectedVariant.name} color is currently Not Available. Please select another available color.
                    </p>
                  )}
                </div>
              )}

              {/* Size Picker (only for non-saree categories that define sizes) */}
              {selectableSizes.length > 0 && (
                <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Select Size:{' '}
                      <span className="text-[#6E1020] dark:text-[#DFB15B] font-mono-num">
                        {selectedSize || selectableSizes[0]}
                      </span>
                    </p>
                    <span className="text-[11px] text-[#64748B] font-mono-num">
                      {selectableSizes.length} {selectableSizes.length === 1 ? 'size' : 'sizes'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectableSizes.map((size) => {
                      const active = (selectedSize || selectableSizes[0]) === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`min-w-[44px] h-10 px-3 rounded-lg border text-xs font-mono-num font-semibold transition-all cursor-pointer ${
                            active
                              ? 'border-[#0F172A] bg-[#0F172A] text-white dark:border-[#B83349] dark:bg-[#9E2438] dark:text-white shadow-sm'
                              : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#6E1020] dark:hover:border-[#DFB15B]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Delivery Pincode Check */}
              <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B] space-y-2">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B]" />
                  Check Delivery Availability
                </p>
                <form onSubmit={handlePincodeCheck} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincodeInput}
                    onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit Pincode (e.g. 626001)"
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
                  <Truck className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B]" />
                  {t.deliveryOptions} (Tamil Nadu Only)
                </p>
                <ul className="space-y-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {SHIPPING_ZONE_META.map((zone) => {
                    const rate = normalizeShippingRates(settings.shippingRates)[zone.id];
                    return (
                      <li key={zone.id} className="flex items-center justify-between gap-2">
                        <span>{zone.label} · {zone.eta}</span>
                        <span className="font-mono-num text-[#1E293B] dark:text-[#E2E8F0]">
                          {formatINR(rate)}
                        </span>
                      </li>
                    );
                  })}
                  <li className="text-[11px] text-emerald-700 dark:text-emerald-400 pt-0.5">
                    {t.free} shipping on orders ≥ {formatINR(settings.freeShippingThreshold)}
                  </li>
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
                    disabled={!inStock || qty >= availableStock}
                    onClick={() => setQty((q) => Math.min(availableStock, q + 1))}
                    className="p-2 text-[#334155] dark:text-[#E2E8F0] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: inStock ? 1.02 : 1 }}
                  whileTap={{ scale: inStock ? 0.96 : 1 }}
                  transition={SPRING_CRISP}
                  disabled={!inStock}
                  onClick={(e) => {
                    triggerFlyToBag({
                      sourceEl: e.currentTarget,
                      imageUrl: selectedVariant?.imageUrl?.trim() || product.imageUrl,
                      label: product.name,
                      accentColor: selectedVariant?.hex || '#6E1020',
                    });
                    onAddToCart(
                      product,
                      qty,
                      selectedVariant,
                      selectableSizes.length > 0 ? selectedSize || selectableSizes[0] : undefined
                    );
                    onClose();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:opacity-90 disabled:opacity-45 text-xs font-medium cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{inStock ? t.addToCart : selectedVariant ? 'Not Available' : t.outOfStock}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.84 }}
                  transition={SPRING_CRISP}
                  onClick={(e) => {
                    if (!wishlisted) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      triggerHeartBlast({
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2,
                      });
                    }
                    onToggleWishlist(product);
                  }}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    wishlisted
                      ? 'border-rose-300 bg-rose-50 dark:border-rose-700/70 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                      : 'border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:border-rose-300 hover:text-rose-500'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current animate-ring-burst' : ''}`} />
                </motion.button>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: inStock ? 1.015 : 1, y: inStock ? -1 : 0 }}
                whileTap={{ scale: inStock ? 0.98 : 1 }}
                transition={SPRING_CRISP}
                disabled={!inStock}
                onClick={() => {
                  onBuyNow(
                    product,
                    qty,
                    selectedVariant,
                    selectableSizes.length > 0 ? selectedSize || selectableSizes[0] : undefined
                  );
                  onClose();
                }}
                className="btn-silk-shimmer w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] disabled:bg-[#E2E8F0] disabled:text-[#64748B] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                {inStock
                  ? `Buy Now · ${formatINR(product.price * qty)}`
                  : selectedVariant
                  ? `${selectedVariant.name} · Not Available`
                  : t.outOfStock}
              </motion.button>

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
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
                  className="text-left rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden hover:border-[#6E1020] transition-colors cursor-pointer"
                >
                  <ProductVisual product={rel} className="aspect-[4/3] w-full" />
                  <div className="p-2.5">
                    <p className="text-xs font-medium truncate text-[#0F172A] dark:text-[#F8FAFC]">{rel.name}</p>
                    <p className="font-mono-num text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] mt-0.5">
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
              <div className="no-scrollbar space-y-4 max-h-60 overflow-y-auto pr-2">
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
                      <p className="text-[11px] text-[#6E1020] dark:text-[#DFB15B] pl-2.5 border-l-2 border-[#6E1020] mt-1">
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
              </motion.div>
            </motion.div>
          );
        })()}
    </AnimatePresence>
  );
}
