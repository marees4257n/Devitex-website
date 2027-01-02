import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { browserLocalPersistence, onAuthStateChanged, setPersistence, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Check, Heart, ShoppingBag, Tag } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { BrandLoader } from './components/BrandLoader';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CustomerAccountView } from './components/CustomerAccountView';
import { Footer } from './components/Footer';
import type { ActiveTab } from './components/Header';
import { StoreGlassNavbar } from './components/noolam/StoreGlassNavbar';
import { SilkPageBanner } from './components/noolam/SilkReveal';
import { NoolamHero } from './components/noolam/NoolamHero';
import { SixMoodsSection } from './components/noolam/SixMoodsSection';
import { TryTheLookSection } from './components/noolam/TryTheLookSection';
import { PickASilkSection } from './components/noolam/PickASilkSection';
import { TheRackSection } from './components/noolam/TheRackSection';
import { MuseFilmSection } from './components/noolam/MuseFilmSection';
import { MuseReelsSection } from './components/noolam/MuseReelsSection';
import { BridalCollectionSection } from './components/noolam/BridalCollectionSection';
import { ThreeSilksLoomSection } from './components/noolam/ThreeSilksLoomSection';
import { InfoPagesModal } from './components/InfoPagesModal';
import { InvoiceModal } from './components/InvoiceModal';
import { LiveChatWidget } from './components/LiveChatWidget';
import {
  AnimatedToast,
  RevealOnScroll,
  ScrollProgressRail,
  SILK_EASE,
  SPRING_CRISP,
} from './components/MotionPrimitives';
import { ActionFXProvider, emitFlyToBag, useActionFX } from './components/ActionEffects';
import { FloralLineArt, GoldDustCanvas } from './components/LuxuryMotionLayer';
import { SilkOpeningCurtain } from './components/SilkOpeningCurtain';
import { useCinematicScroll } from './hooks/useCinematicScroll';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { PremiumSelect } from './components/PremiumSelect';
import { ModelFlipShowcase } from './components/ModelFlipShowcase';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductVisual } from './components/ProductVisual';
import { TRANSLATIONS } from './data/i18n';
import {
  CATEGORIES,
  CATEGORY_MAP,
  PDF_CATALOG,
} from './data/pdfCatalog';
import { subscribeUserProfile } from './lib/accountService';
import { resolveAdminAccess } from './lib/adminAccessService';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  fetchCoupons,
  fetchUserOrders,
  fetchUserProfile,
  fetchWishlistIds,
  logAnalyticsEvent,
  subscribeToActivePromoSlides,
  subscribeToCoupons,
  subscribeToProductOverrides,
  subscribeToStoreSettings,
  subscribeUserNotifications,
  toggleWishlistInFirestore,
} from './lib/storeService';
import type {
  AccountSection,
  AdminAccessState,
  AppNotification,
  CartItem,
  CategoryId,
  Coupon,
  CurrencyCode,
  InfoPageId,
  LanguageCode,
  OrderRecord,
  PosBillRecord,
  Product,
  ProductColorVariant,
  PromoSlide,
  StoreSettings,
  UserProfile,
} from './types';
import { formatMoney } from './utils/account';
import {
  DEFAULT_STORE_SETTINGS,
  formatINR,
  getCartItemKey,
  getSelectableSizesForSelection,
  syncCartWithCatalog,
  getColorVariantStock,
  isColorVariantAvailable,
  mergeCatalogWithOverrides,
} from './utils/commerce';

type SortKey = 'featured' | 'newest' | 'best' | 'price-asc' | 'price-desc' | 'stock-desc';
type PriceBand = 'all' | 'under-299' | '300-599' | '600-999' | '1000-plus';

const LS_CART_KEY = 'devitex_cart_v1';
const LS_WISH_KEY = 'devitex_wishlist_v1';
const LS_THEME_KEY = 'devitex_theme_v1';
const LS_LANG_KEY = 'devitex_lang_v1';
const LS_RECENT_KEY = 'devitex_recent_v1';
const LS_GUEST_ORDERS_KEY = 'devitex_guest_orders_v2';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface StoreProductCardProps {
  product: Product;
  categoryLabel: string;
  currency: CurrencyCode;
  isSaved: boolean;
  addToCartLabel: string;
  outOfStockLabel: string;
  onOpen: (p: Product, initialView?: 'photo' | '360') => void;
  onAddToCart: (p: Product, selectedVariant?: ProductColorVariant, selectedSize?: string) => void;
  onToggleWishlist: (p: Product) => void;
}

const StoreProductCard = memo(function StoreProductCard({
  product,
  categoryLabel,
  currency,
  isSaved,
  addToCartLabel,
  outOfStockLabel,
  onOpen,
  onAddToCart,
  onToggleWishlist,
}: StoreProductCardProps) {
  const colorVariants = product.colorVariants || [];
  const hasColors = colorVariants.length > 0;
  const [selectedColorName, setSelectedColorName] = useState<string>(() => {
    if (!hasColors) return '';
    const firstAvail = colorVariants.find(isColorVariantAvailable);
    return (firstAvail || colorVariants[0]).name;
  });

  useEffect(() => {
    if (!hasColors) {
      if (selectedColorName) setSelectedColorName('');
      return;
    }
    const stillExists = colorVariants.some((v) => v.name === selectedColorName);
    if (!stillExists) {
      const firstAvail = colorVariants.find(isColorVariantAvailable);
      setSelectedColorName((firstAvail || colorVariants[0]).name);
    }
  }, [colorVariants, hasColors, selectedColorName]);

  const selectedVariant = hasColors
    ? colorVariants.find((v) => v.name === selectedColorName) || colorVariants[0]
    : undefined;
  const selectableSizes = getSelectableSizesForSelection(product, selectedVariant);
  const [selectedSize, setSelectedSize] = useState<string>(() => selectableSizes[0] || '');

  useEffect(() => {
    if (selectableSizes.length === 0) {
      if (selectedSize) setSelectedSize('');
      return;
    }
    if (!selectableSizes.includes(selectedSize)) {
      setSelectedSize(selectableSizes[0]);
    }
  }, [selectableSizes, selectedSize]);

  const { triggerFlyToBag, triggerHeartBlast } = useActionFX();
  const [justAdded, setJustAdded] = useState(false);
  const [heartBurst, setHeartBurst] = useState(0);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const activeSize = selectableSizes.length > 0 ? selectedSize || selectableSizes[0] : undefined;
  const cardStock = selectedVariant ? getColorVariantStock(selectedVariant) : product.stockQty;
  const inStock = selectedVariant ? isColorVariantAvailable(selectedVariant) : product.stockQty > 0;
  const activeColorPhoto = selectedVariant?.imageUrl?.trim() || undefined;

  const triggerAddClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerFlyToBag({
      sourceEl: e.currentTarget,
      imageUrl: activeColorPhoto || product.imageUrl,
      label: product.name,
      accentColor: selectedVariant?.hex || '#6E1020',
    });
    onAddToCart(product, selectedVariant, activeSize);
    setJustAdded(true);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1150);
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.42, ease: SILK_EASE }}
      className="group bg-[#FFFFFF] dark:bg-[#170A0E] border border-[#EAE2D6] dark:border-[#341A21] hover:border-[#C4933F] dark:hover:border-[#DFB15B]/70 rounded-2xl overflow-hidden flex flex-col transition-shadow duration-300 hover:shadow-[0_20px_42px_-18px_rgba(110,16,32,0.2)]"
    >
      <ModelFlipShowcase
        product={product}
        selectedVariant={selectedVariant}
        isSaree={
          product.category === 'silk-pattu' ||
          product.category === 'cotton-poonam' ||
          product.category === 'designer-sarees'
        }
        onOpenProduct={() => onOpen(product, 'photo')}
        onOpen360={() => onOpen(product, '360')}
        className="aspect-[4/3] w-full"
      />

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#64748B] dark:text-[#94A3B8]">
            {categoryLabel} · <span className="font-mono-num">{product.barcode}</span>
          </p>
          <button
            type="button"
            onClick={() => onOpen(product)}
            className="text-left w-full font-display text-[19px] leading-snug font-semibold text-[#1A0D10] dark:text-[#FAF7F2] hover:text-[#6E1020] dark:hover:text-[#DFB15B] line-clamp-1 transition-colors cursor-pointer"
          >
            {product.name}
          </button>
          <div className="flex items-baseline justify-between gap-2 pt-0.5">
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatMoney(product.price, currency)}
              </span>
              {product.mrp && product.mrp > product.price && (
                <span className="font-mono-num text-xs line-through text-[#94A3B8] dark:text-[#64748B]">
                  {formatMoney(product.mrp, currency)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-medium ${
                !inStock
                  ? 'text-rose-600 dark:text-rose-400'
                  : cardStock <= 5
                  ? 'text-[#6E1020] dark:text-[#DFB15B]'
                  : 'text-[#6C5A5E] dark:text-[#C7B3B6]'
              }`}
            >
              {!inStock ? (selectedVariant ? 'Not Available' : outOfStockLabel) : `${cardStock} left`}
            </span>
          </div>
          {hasColors && (
            <div className="flex items-center gap-1.5 pt-1 flex-wrap">
              {colorVariants.slice(0, 6).map((cv) => {
                const avail = isColorVariantAvailable(cv);
                const isSelected = selectedVariant?.name === cv.name;
                return (
                  <button
                    key={cv.name}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedColorName(cv.name);
                    }}
                    aria-label={`Select color ${cv.name} (${avail ? `${getColorVariantStock(cv)} left` : 'Not Available'})`}
                    aria-pressed={isSelected}
                    title={`${cv.name}: ${avail ? `${getColorVariantStock(cv)} left` : 'Not Available'}`}
                    className={`w-4 h-4 rounded-full border transition-all duration-200 cursor-pointer shrink-0 ${
                      isSelected
                        ? avail
                          ? 'ring-2 ring-[#6E1020] ring-offset-1 ring-offset-white dark:ring-offset-[#100608] scale-110 border-white'
                          : 'ring-2 ring-rose-500 ring-offset-1 ring-offset-white dark:ring-offset-[#0F172A] scale-110 border-white opacity-60'
                        : avail
                        ? 'border-black/25 hover:scale-110'
                        : 'border-rose-400 opacity-35 hover:opacity-70'
                    }`}
                    style={{ backgroundColor: cv.hex }}
                  />
                );
              })}
              {colorVariants.length > 6 && (
                <span className="text-[10px] font-mono-num text-[#64748B]">
                  +{colorVariants.length - 6}
                </span>
              )}
              <span className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate max-w-[110px]">
                {selectedVariant ? selectedVariant.name : `${colorVariants.filter(isColorVariantAvailable).length}/${colorVariants.length} colors`}
              </span>
            </div>
          )}
          {selectableSizes.length > 0 && (
            <div className="flex items-center gap-1 pt-1 flex-wrap">
              <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#94A3B8] mr-0.5">
                Size
              </span>
              {selectableSizes.slice(0, 6).map((sz) => {
                const isSzSelected = activeSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSize(sz);
                    }}
                    aria-label={`Select size ${sz}`}
                    aria-pressed={isSzSelected}
                    className={`min-w-[26px] h-6 px-1.5 rounded-md border text-[10px] font-mono-num font-semibold transition-all cursor-pointer ${
                      isSzSelected
                        ? 'border-[#6E1020] bg-[#6E1020] text-white dark:border-[#9E2438] dark:bg-[#9E2438]'
                        : 'border-[#E6DDD1] dark:border-[#3A2227] bg-[#FAF7F2] dark:bg-[#100608] text-[#3A262A] dark:text-[#E5D7D2] hover:border-[#6E1020]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
              {selectableSizes.length > 6 && (
                <span className="text-[10px] font-mono-num text-[#64748B]">
                  +{selectableSizes.length - 6}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-[#F1F5F9] dark:border-[#1E293B]">
          <motion.button
            type="button"
            disabled={!inStock}
            whileTap={inStock ? { scale: 0.94 } : undefined}
            onClick={triggerAddClick}
            className={`relative flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full btn-silk-shimmer text-white dark:text-white text-[11px] uppercase tracking-[0.09em] font-semibold transition-colors duration-200 hover:shadow-[0_10px_22px_-8px_rgba(110,16,32,0.42)] disabled:bg-[#F3ECE4] dark:disabled:bg-[#241317] disabled:text-[#A3918C] cursor-pointer whitespace-nowrap overflow-hidden ${
              justAdded
                ? 'bg-emerald-600 dark:bg-emerald-600'
                : 'bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349]'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {justAdded ? (
                <motion.span
                  key="added"
                  initial={{ opacity: 0, y: 8, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={SPRING_CRISP}
                  className="inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Added
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16, ease: SILK_EASE }}
                  className="inline-flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {inStock ? addToCartLabel : selectedVariant ? 'Not Available' : outOfStockLabel}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.82 }}
            onClick={(e) => {
              if (!isSaved) {
                const rect = e.currentTarget.getBoundingClientRect();
                triggerHeartBlast({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
                setHeartBurst((n) => n + 1);
              }
              onToggleWishlist(product);
            }}
            aria-label={`${isSaved ? 'Remove' : 'Add'} ${product.name} ${isSaved ? 'from' : 'to'} wishlist`}
            className={`relative p-2.5 rounded-full border transition-colors duration-200 cursor-pointer ${
              isSaved
                ? 'border-rose-300 bg-rose-50 dark:border-rose-700/70 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] hover:border-rose-300 hover:bg-rose-50/70 hover:text-rose-500 dark:hover:bg-rose-950/25 dark:hover:text-rose-400'
            }`}
          >
            {heartBurst > 0 && (
              <span
                key={heartBurst}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-rose-500 animate-ring-burst"
              />
            )}
            <motion.span
              key={isSaved ? 'saved' : 'unsaved'}
              initial={{ scale: isSaved ? 1.45 : 0.72 }}
              animate={{ scale: 1 }}
              transition={SPRING_CRISP}
              className="block"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </motion.span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
});

export default function App() {
  const storeRootRef = useRef<HTMLDivElement>(null);
  const [isAdminPortal, setIsAdminPortal] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash.startsWith('#/admin')
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('store');
  const pendingScrollSectionRef = useRef<string | null>(null);
  const [accountSection, setAccountSection] = useState<AccountSection>('overview');
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [openChatAfterAuth, setOpenChatAfterAuth] = useState(false);
  const [chatOpenRequest, setChatOpenRequest] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminAccess, setAdminAccess] = useState<AdminAccessState>({
    isAdmin: false,
    isOwner: false,
    role: 'customer',
    isBootstrapOwner: false,
  });

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [overrides, setOverrides] = useState<Product[]>([]);
  const [promoSlides, setPromoSlides] = useState<PromoSlide[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [guestOrders, setGuestOrders] = useState<OrderRecord[]>(() => {
    try {
      localStorage.removeItem('devitex_guest_orders_v1');
      const raw = localStorage.getItem(LS_GUEST_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(LS_LANG_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const currency: CurrencyCode = 'INR';

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(LS_CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_WISH_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_RECENT_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('featured');
  const [visibleCount, setVisibleCount] = useState(24);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductView, setSelectedProductView] = useState<'photo' | '360'>('photo');
  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'cart' | 'checkout'>('cart');
  const [notifOpen, setNotifOpen] = useState(false);
  const [infoPage, setInfoPage] = useState<InfoPageId | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [invoicePosBill, setInvoicePosBill] = useState<PosBillRecord | null>(null);
  const [lastEditedOrder, setLastEditedOrder] = useState<OrderRecord | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [highlightOurDetails, setHighlightOurDetails] = useState(false);

  const t = TRANSLATIONS[language];
  const isAdmin = adminAccess.isAdmin;

  useCinematicScroll(storeRootRef, `${activeTab}-${isAdminPortal ? 'admin' : 'store'}`);

  const scrollToOurDetails = () => {
    const el = document.getElementById('our-details');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightOurDetails(true);
      window.setTimeout(() => setHighlightOurDetails(false), 2400);
    } else {
      setInfoPage('about');
    }
  };

  useEffect(() => {
    if (authReady) {
      setInitialLoading(false);
      return;
    }
    const safetyTimer = window.setTimeout(() => {
      setInitialLoading(false);
    }, 1100);
    return () => window.clearTimeout(safetyTimer);
  }, [authReady]);

  const showNotify = (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  };

  // Hash-based strict separation between #/admin and Customer Storefront
  useEffect(() => {
    const onHash = () => setIsAdminPortal(window.location.hash.startsWith('#/admin'));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const enterAdminPortal = () => {
    window.location.hash = '#/admin';
    setIsAdminPortal(true);
    window.scrollTo({ top: 0 });
  };

  const exitAdminPortal = () => {
    window.location.hash = '#/';
    setIsAdminPortal(false);
    setActiveTab('store');
    window.scrollTo({ top: 0 });
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try { localStorage.setItem(LS_THEME_KEY, darkMode ? 'dark' : 'light'); } catch {}
  }, [darkMode]);

  useEffect(() => {
    try { localStorage.setItem(LS_LANG_KEY, language); } catch {}
  }, [language]);

  useEffect(() => {
    try { localStorage.setItem(LS_CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  useEffect(() => {
    try { localStorage.setItem(LS_WISH_KEY, JSON.stringify(wishlistIds)); } catch {}
  }, [wishlistIds]);

  useEffect(() => {
    try { localStorage.setItem(LS_RECENT_KEY, JSON.stringify(recentIds)); } catch {}
  }, [recentIds]);

  useEffect(() => {
    try { localStorage.setItem(LS_GUEST_ORDERS_KEY, JSON.stringify(guestOrders)); } catch {}
  }, [guestOrders]);

  useEffect(() => {
    testConnection();
    const unsubSettings = subscribeToStoreSettings(setSettings);
    const unsubSlides = subscribeToActivePromoSlides(setPromoSlides);
    const unsubProducts = subscribeToProductOverrides(setOverrides);
    const unsubCoupons = subscribeToCoupons((remote) => {
      setCoupons(remote);
    });
    return () => {
      unsubSettings();
      unsubSlides();
      unsubProducts();
      unsubCoupons();
    };
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setOrders([]);
      setNotifications([]);
      setAdminAccess({ isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false });
      return;
    }
    let active = true;
    resolveAdminAccess(user)
      .then((next) => {
        if (active) setAdminAccess(next);
      })
      .catch(() => {
        if (active) {
          setAdminAccess({ isAdmin: false, isOwner: false, role: 'customer', isBootstrapOwner: false });
        }
      });
    const unsubProfile = subscribeUserProfile(user.uid, (nextProfile) => {
      if (!active) return;
      if (nextProfile?.status === 'blocked') {
        void signOut(auth).catch(() => {});
        setProfile(null);
        setOrders([]);
        setNotifications([]);
        showNotify(
          'Your account has been banned by DEVITEX Admin. Contact +91 6382655865 for support.',
          'error'
        );
        return;
      }
      setProfile(nextProfile);
    });
    fetchUserOrders(user.uid)
      .then(setOrders)
      .catch(() => setOrders([]));
    fetchWishlistIds(user.uid).then((ids) => {
      if (ids.length > 0) {
        setWishlistIds((prev) => Array.from(new Set([...prev, ...ids])));
      }
    });
    const unsubNotifs = subscribeUserNotifications(user.uid, setNotifications);
    return () => {
      active = false;
      unsubProfile();
      unsubNotifs();
    };
  }, [authReady, user]);

  const allProductsIncludingHidden = useMemo(() => {
    const map = new Map<string, Product>();
    for (const item of PDF_CATALOG) map.set(item.barcode, item);
    for (const ov of overrides) {
      map.set(ov.barcode, { ...map.get(ov.barcode), ...ov, isOverride: true });
    }
    return Array.from(map.values());
  }, [overrides]);

  const products = useMemo(
    () => mergeCatalogWithOverrides(PDF_CATALOG, overrides, settings.hiddenBarcodes || []),
    [overrides, settings.hiddenBarcodes]
  );

  // Sync bag items live against catalog prices & stock whenever admin updates a product.
  const liveCart = useMemo(() => syncCartWithCatalog(cart, products), [cart, products]);

  useEffect(() => {
    if (liveCart !== cart) {
      setCart(liveCart);
    }
  }, [liveCart, cart]);

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<'all' | CategoryId, number>> = { all: products.length };
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const newArrivals = useMemo(() => {
    const flagged = products.filter((p) => p.isNewArrival && p.stockQty > 0);
    if (flagged.length >= 4) return flagged.slice(0, 6);
    return [...products].filter((p) => p.stockQty > 0).sort((a, b) => Number(b.barcode) - Number(a.barcode)).slice(0, 6);
  }, [products]);

  const bestSellers = useMemo(() => {
    const flagged = products.filter((p) => p.isBestSeller && p.stockQty > 0);
    if (flagged.length >= 4) return flagged.slice(0, 6);
    return [...products].filter((p) => p.stockQty > 0).sort((a, b) => b.stockQty - a.stockQty).slice(0, 6);
  }, [products]);

  const recentlyViewed = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[],
    [recentIds, products]
  );

  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Precompute lowercase searchable text once whenever products change (makes keystroke filtering <1ms)
  const searchIndexMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      const cat = CATEGORY_MAP.get(p.category);
      map.set(
        p.id,
        `${p.barcode} ${p.name} ${cat?.label || ''} ${cat?.labelTa || ''} ${p.description || ''}`.toLowerCase()
      );
    }
    return map;
  }, [products]);

  // Instant dropdown matches for the Header search bar (exact barcode & name hits first)
  const quickSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { items: [] as Product[], total: 0 };
    const exact: Product[] = [];
    const nameMatch: Product[] = [];
    const partial: Product[] = [];
    for (const p of products) {
      const hay = searchIndexMap.get(p.id) || '';
      if (!hay.includes(q)) continue;
      const lowerName = p.name.toLowerCase();
      if (p.barcode.toLowerCase().startsWith(q) || lowerName.startsWith(q)) {
        exact.push(p);
      } else if (lowerName.includes(q)) {
        nameMatch.push(p);
      } else {
        partial.push(p);
      }
    }
    const merged = exact.concat(nameMatch, partial);
    return { items: merged.slice(0, 6), total: merged.length };
  }, [products, searchIndexMap, searchQuery]);

  const filteredProducts = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (inStockOnly && p.stockQty <= 0) return false;
      if (priceBand === 'under-299' && p.price > 299) return false;
      if (priceBand === '300-599' && (p.price < 300 || p.price > 599)) return false;
      if (priceBand === '600-999' && (p.price < 600 || p.price > 999)) return false;
      if (priceBand === '1000-plus' && p.price < 1000) return false;
      if (!q) return true;
      return (searchIndexMap.get(p.id) || '').includes(q);
    });

    const sorted = [...list];
    if (sortKey === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortKey === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortKey === 'stock-desc') sorted.sort((a, b) => b.stockQty - a.stockQty);
    else if (sortKey === 'newest') sorted.sort((a, b) => Number(b.barcode) - Number(a.barcode));
    else if (sortKey === 'best') sorted.sort((a, b) => Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || b.stockQty - a.stockQty);
    else sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return sorted;
  }, [products, searchIndexMap, selectedCategory, deferredSearchQuery, sortKey, inStockOnly, priceBand]);

  const wishlistIdSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const cartCount = useMemo(() => liveCart.reduce((s, i) => s + i.qty, 0), [liveCart]);
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleOpenAuth = (mode: AuthMode = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleSignIn = async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
      const res = await signInWithPopup(auth, googleProvider);
      const prof = await fetchUserProfile(res.user.uid).catch(() => null);
      if (prof?.status === 'blocked') {
        await signOut(auth).catch(() => {});
        showNotify(
          'This account has been banned by DEVITEX Admin. Contact +91 6382655865 for support.',
          'error'
        );
        return;
      }
      showNotify('Signed in with Google.', 'success');
    } catch {
      showNotify('Google sign-in popup was closed or blocked.', 'error');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAccountSection('overview');
    showNotify('Signed out.', 'info');
  };

  const handleReorder = (order: OrderRecord) => {
    let added = 0;
    for (const item of order.items) {
      const match = products.find((p) => p.id === item.productId || p.barcode === item.barcode);
      if (match && match.stockQty > 0) {
        const matchedVariant = item.selectedColor
          ? match.colorVariants?.find((cv) => cv.name === item.selectedColor)
          : undefined;
        handleAddToCart(match, Math.min(match.stockQty, item.qty), false, matchedVariant, item.selectedSize);
        added += 1;
      }
    }
    if (added > 0) {
      setCartInitialStep('cart');
      setCartOpen(true);
      showNotify(`Added ${added} item(s) from ${order.orderNumber} to your bag.`, 'success');
    } else {
      showNotify('Items from this order are currently out of stock.', 'error');
    }
  };

  const handleAddToCart = (
    product: Product,
    qty = 1,
    openCheckout = false,
    selectedVariant?: ProductColorVariant,
    selectedSize?: string
  ) => {
    const resolvedVariant =
      selectedVariant ||
      (product.colorVariants && product.colorVariants.length > 0
        ? product.colorVariants.find(isColorVariantAvailable)
        : undefined);
    const maxAvail = resolvedVariant
      ? getColorVariantStock(resolvedVariant)
      : product.colorVariants && product.colorVariants.length > 0
      ? 0
      : product.stockQty;

    if (maxAvail <= 0) {
      showNotify(
        resolvedVariant
          ? `${resolvedVariant.name} color is currently Not Available.`
          : 'This item is currently out of stock.',
        'error'
      );
      return;
    }

    const availableSizes = getSelectableSizesForSelection(product, resolvedVariant);
    const resolvedSize =
      selectedSize && availableSizes.includes(selectedSize)
        ? selectedSize
        : availableSizes[0] || undefined;

    const targetKey = getCartItemKey({
      productId: product.id,
      selectedColor: resolvedVariant?.name,
      selectedSize: resolvedSize,
    });

    const resolvedImageUrl = resolvedVariant?.imageUrl?.trim() || product.imageUrl;

    setCart((prev) => {
      const existing = prev.find((it) => getCartItemKey(it) === targetKey);
      if (existing) {
        const nextQty = Math.min(maxAvail, existing.qty + qty);
        return prev.map((it) =>
          getCartItemKey(it) === targetKey
            ? {
                ...it,
                qty: nextQty,
                maxStock: maxAvail,
                price: product.price,
                name: product.name,
                barcode: product.barcode,
                imageUrl: resolvedImageUrl,
                ...(resolvedSize ? { selectedSize: resolvedSize } : {}),
              }
            : it
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          barcode: product.barcode,
          name: product.name,
          category: product.category,
          price: product.price,
          qty: Math.min(maxAvail, qty),
          imageUrl: resolvedImageUrl,
          maxStock: maxAvail,
          selectedColor: resolvedVariant?.name,
          selectedColorHex: resolvedVariant?.hex,
          ...(resolvedSize ? { selectedSize: resolvedSize } : {}),
        },
      ];
    });
    if (user?.emailVerified) {
      logAnalyticsEvent({
        eventType: 'add_to_cart',
        userId: user.uid,
        productId: product.id,
        category: product.category,
      });
    }
    if (openCheckout) {
      setCartInitialStep('checkout');
      setCartOpen(true);
    } else {
      emitFlyToBag({
        sourceEl: typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null,
        imageUrl: resolvedImageUrl,
        label: product.name,
        accentColor: resolvedVariant?.hex || '#6E1020',
      });
      const variantDetails = [resolvedVariant?.name, resolvedSize ? `Size ${resolvedSize}` : '']
        .filter(Boolean)
        .join(', ');
      showNotify(
        variantDetails
          ? `Added ${product.name} (${variantDetails}) to bag.`
          : `Added ${product.name} to bag.`,
        'success'
      );
    }
  };

  const handleToggleWishlist = async (product: Product) => {
    const exists = wishlistIds.includes(product.id);
    setWishlistIds(exists ? wishlistIds.filter((id) => id !== product.id) : [...wishlistIds, product.id]);
    showNotify(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    if (user) {
      try {
        await toggleWishlistInFirestore(user.uid, product, !exists);
      } catch {}
    }
  };

  const handleOpenProduct = (product: Product, initialView: 'photo' | '360' = 'photo') => {
    setSelectedProductView(initialView);
    setSelectedProduct(product);
    setRecentIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 6));
    if (user?.emailVerified) {
      logAnalyticsEvent({
        eventType: 'view_product',
        userId: user.uid,
        productId: product.id,
        category: product.category,
      });
    }
  };

  const addToCartRef = useRef(handleAddToCart);
  addToCartRef.current = handleAddToCart;
  const toggleWishlistRef = useRef(handleToggleWishlist);
  toggleWishlistRef.current = handleToggleWishlist;
  const openProductRef = useRef(handleOpenProduct);
  openProductRef.current = handleOpenProduct;

  const stableAddToCart = useCallback(
    (p: Product, selectedVariant?: ProductColorVariant, selectedSize?: string) =>
      addToCartRef.current(p, 1, false, selectedVariant, selectedSize),
    []
  );
  const stableToggleWishlist = useCallback((p: Product) => {
    void toggleWishlistRef.current(p);
  }, []);
  const stableOpenProduct = useCallback(
    (p: Product, initialView?: 'photo' | '360') => openProductRef.current(p, initialView),
    []
  );

  const renderProductCard = (product: Product) => (
    <StoreProductCard
      key={product.id}
      product={product}
      categoryLabel={CATEGORY_MAP.get(product.category)?.label || ''}
      currency={currency}
      isSaved={wishlistIdSet.has(product.id)}
      addToCartLabel={t.addToCart}
      outOfStockLabel={t.outOfStock}
      onOpen={stableOpenProduct}
      onAddToCart={stableAddToCart}
      onToggleWishlist={stableToggleWishlist}
    />
  );

  // STRICT ROLE SEPARATION: Admin Portal renders completely isolated from Customer Storefront!
  if (isAdminPortal) {
    return (
      <MotionConfig reducedMotion="user">
        <SilkOpeningCurtain />
        <ScrollProgressRail />
        <GoldDustCanvas />
        <AdminDashboard
          products={products}
          allProductsIncludingHidden={allProductsIncludingHidden}
          coupons={coupons}
          settings={settings}
          user={user}
          isAdmin={isAdmin}
          adminAccess={adminAccess}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onExitPortal={exitAdminPortal}
          onOwnershipTransferred={(newOwnerEmail) => {
            setAdminAccess({
              isAdmin: false,
              isOwner: false,
              role: 'customer',
              isBootstrapOwner: false,
            });
            exitAdminPortal();
            showNotify(
              `Admin ownership transferred to ${newOwnerEmail}. Your account is now a normal customer account.`,
              'success'
            );
          }}
          onProductSaved={(saved) => {
            setOverrides((prev) =>
              saved.active === false
                ? prev.filter((p) => p.barcode !== saved.barcode)
                : [...prev.filter((p) => p.barcode !== saved.barcode), saved]
            );
          }}
          onPromoSlidesChanged={setPromoSlides}
          onCouponDeleted={(id) => {
            setCoupons((prev) => prev.filter((c) => c.id !== id));
          }}
          onCouponsChanged={() => {
            fetchCoupons().then((remote) => setCoupons(remote));
          }}
          onSettingsSaved={setSettings}
          onOpenInvoice={(ord) => {
            setInvoicePosBill(null);
            setInvoiceOrder(ord);
          }}
          onOpenPosReceipt={(bill) => {
            setInvoiceOrder(null);
            setInvoicePosBill(bill);
          }}
          lastEditedOrder={lastEditedOrder}
          onNotify={showNotify}
        />
        <BrandLoader visible={initialLoading} />
        <InvoiceModal
          order={invoiceOrder}
          posBill={invoicePosBill}
          settings={settings}
          isAdmin={isAdmin}
          onNotify={showNotify}
          onOrderSaved={(upd) => {
            setInvoiceOrder(upd);
            setLastEditedOrder(upd);
            setOrders((prev) => prev.map((o) => (o.id === upd.id ? upd : o)));
          }}
          onClose={() => {
            setInvoiceOrder(null);
            setInvoicePosBill(null);
          }}
        />
        <AnimatedToast toast={toast} positionClass="bottom-5 right-5" adminStyle />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <ActionFXProvider>
    <SilkOpeningCurtain />
    <ScrollProgressRail />
    <GoldDustCanvas />
    <div ref={storeRootRef} className="min-h-screen flex flex-col bg-[#FFFFFF] dark:bg-[#100608] text-[#160A0D] dark:text-[#FAF5EE]">
      <StoreGlassNavbar
        storeName={settings.storeName || 'DEVITEX'}
        activeTab={activeTab}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        user={user}
        isAdmin={isAdmin}
        onOpenAuth={handleOpenAuth}
        onOpenCart={() => {
          setCartInitialStep('cart');
          setCartOpen(true);
        }}
        onOpenWishlist={() => {
          setActiveTab('wishlist');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenOrders={() => {
          setActiveTab('orders');
          setAccountSection('orders');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAccount={() => {
          setActiveTab('orders');
          setAccountSection('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdminPortal={enterAdminPortal}
        onOpenOurDetails={scrollToOurDetails}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        quickSearchMatches={quickSearch.items}
        onSelectProduct={stableOpenProduct}
        onJumpToSection={(id) => {
          if (id === 'catalog') {
            pendingScrollSectionRef.current = null;
            setActiveTab('catalog');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          if (id === 'hero') {
            pendingScrollSectionRef.current = null;
            if (activeTab !== 'store') setActiveTab('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          if (activeTab !== 'store') {
            pendingScrollSectionRef.current = id;
            setActiveTab('store');
            let tries = 0;
            const poll = () => {
              const targetId = pendingScrollSectionRef.current;
              if (!targetId) return;
              const el = document.getElementById(targetId);
              if (el) {
                pendingScrollSectionRef.current = null;
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
              }
              if (tries < 20) {
                tries += 1;
                window.setTimeout(poll, 60);
              }
            };
            window.setTimeout(poll, 80);
            return;
          }
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
        {activeTab === 'store' && (
          <motion.div
            key="tab-store"
            initial={{ opacity: 0, y: 14, scale: 0.994 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.994 }}
            transition={{ duration: 0.38, ease: SILK_EASE }}
          >
            {/* 1. HERO: Full-bleed grand silk showroom + silk reveal + maroon-gold ticker */}
            <NoolamHero
              storeName={settings.storeName || 'DEVITEX'}
              onJumpToSection={(id) => {
                if (id === 'catalog') {
                  setPriceBand('all');
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setVisibleCount(24);
                  setActiveTab('catalog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return;
                }
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            {/* 2. SIX MOODS: Golden temple-arch gopuram windows */}
            <SixMoodsSection
              storeName={settings.storeName || 'DEVITEX'}
              products={products}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setPriceBand('all');
                setVisibleCount(24);
                setActiveTab('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* 3. TRY THE LOOK: 8-model drag carousel + In this look panel + 10% bundle */}
            <TryTheLookSection
              products={products}
              wishlistIds={wishlistIds}
              onAddProduct={(p) => handleAddToCart(p, 1, false)}
              onAddCustomAccessory={(item) => {
                setCart((prev) => {
                  const key = item.id;
                  const exists = prev.find((it) => it.productId === key);
                  if (exists) {
                    return prev.map((it) =>
                      it.productId === key ? { ...it, qty: Math.min(10, it.qty + 1) } : it
                    );
                  }
                  return [
                    ...prev,
                    {
                      productId: item.id,
                      barcode: 'ACC',
                      name: item.name,
                      category: 'silk-pattu',
                      price: item.price,
                      qty: 1,
                      imageUrl: item.imageUrl,
                      maxStock: 10,
                    },
                  ];
                });
                emitFlyToBag({
                  sourceEl: typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null,
                  imageUrl: item.imageUrl,
                  label: item.name,
                  accentColor: '#6E1020',
                });
                showNotify(`${item.name} added to bag.`, 'success');
              }}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={(p) => handleOpenProduct(p, 'photo')}
            />

            {/* 4. PICK A SILK: Fanned arc bold solid-colored tilt cards */}
            <PickASilkSection
              products={products}
              wishlistIds={wishlistIds}
              onAddProduct={(p) => handleAddToCart(p, 1, false)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={(p) => handleOpenProduct(p, '360')}
            />

            {/* 5 & 6. THE RACK & RACK DETAIL: Chrome rod hangers + Front/Back overlay */}
            <TheRackSection
              products={products}
              wishlistIds={wishlistIds}
              onAddProduct={(p, size) => handleAddToCart(p, 1, false, undefined, size)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProductModal={(p, view) => handleOpenProduct(p, view || '360')}
            />

            {/* 7. THE MUSE FILM: Flowing diagonal silk filmstrip ribbon */}
            <MuseFilmSection
              onPurchaseClick={() => {
                setActiveTab('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* 8. THE MUSE REELS: 3D curved arc of 5 vertical reels */}
            <MuseReelsSection
              products={products}
              onShopReelProduct={(p) => handleOpenProduct(p, '360')}
            />

            {/* 9. THE BRIDAL COLLECTION: Warm brass-lit temple corridor spotlight */}
            <BridalCollectionSection
              products={products}
              wishlistIds={wishlistIds}
              onAddProduct={(p) => handleAddToCart(p, 1, false)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={(p) => handleOpenProduct(p, '360')}
            />

            {/* 10. THREE SILKS, ONE WEAVE: Interactive handloom configurator */}
            <ThreeSilksLoomSection
              products={products}
              onAddBundle={(bundle) => {
                bundle.forEach((p) => handleAddToCart(p, 1, false));
                showNotify('Added all 3 woven silk selections to your bag!', 'success');
              }}
            />

            {/* New Arrivals Row */}
            <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-16 space-y-6">
              <div data-cinema-reveal className="flex items-end justify-between gap-4 border-b border-[#EAE1D6] dark:border-[#2E1A1E] pb-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6E1020] dark:text-[#DFB15B]">
                    Fresh on the Floor
                  </p>
                  <h2 data-cinema-headline className="font-display text-3xl sm:text-4xl font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">
                    New Arrivals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSortKey('newest');
                    setActiveTab('catalog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-1.5 rounded-full text-xs font-medium text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#F5EEE6] dark:hover:bg-[#241317] transition-colors whitespace-nowrap cursor-pointer"
                >
                  View all newest →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                {newArrivals.slice(0, 4).map(renderProductCard)}
              </div>
            </section>

            {/* Best Sellers Row */}
            <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 pt-16 space-y-6">
              <div data-cinema-reveal className="flex items-end justify-between gap-4 border-b border-[#EAE1D6] dark:border-[#2E1A1E] pb-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6E1020] dark:text-[#DFB15B]">
                    Most Loved Drapes
                  </p>
                  <h2 data-cinema-headline className="font-display text-3xl sm:text-4xl font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">
                    Best Sellers
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSortKey('best');
                    setActiveTab('catalog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-1.5 rounded-full text-xs font-medium text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#F5EEE6] dark:hover:bg-[#241317] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Browse popular →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                {bestSellers.slice(0, 4).map(renderProductCard)}
              </div>
            </section>

            {/* Clean CTA pointing to the dedicated Catalog Page */}
            <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-12">
              <SilkPageBanner
                headingAs="h2"
                eyebrow="Complete Showroom Archive"
                title="Explore All"
                accent={`${products.length} Pieces`}
                subtitle="Open our dedicated catalog page to filter by sarees, blouses, tops, kurtas, innerwear, lehengas, nightwear, and bottoms with live stock and barcode search."
                badgeText={`${CATEGORIES.length} collections`}
                actions={
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('catalog');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-silk-shimmer px-6 py-3 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] text-xs font-bold uppercase tracking-[0.12em] shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    Open Full Catalog →
                  </button>
                }
              />
            </section>

            {/* Recently Viewed Strip */}
            {recentlyViewed.length > 0 && (
              <section className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-8 space-y-4">
                <h2 className="font-display text-3xl font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">Recently Viewed</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {recentlyViewed.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleOpenProduct(p)}
                      className="text-left rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FFFFFF] dark:bg-[#1B0C0F] overflow-hidden hover:border-[#C4933F] hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-14px_rgba(43,7,14,0.2)] transition-all duration-200 cursor-pointer"
                    >
                      <ProductVisual product={p} className="aspect-[4/3] w-full" />
                      <div className="p-3">
                        <p className="text-xs font-medium truncate text-[#1A0D10] dark:text-[#FAF7F2]">{p.name}</p>
                        <p className="font-mono-num text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] mt-0.5">
                          {formatMoney(p.price, currency)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Brand Story Band */}
            <RevealOnScroll className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-12">
              <div className="relative overflow-hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#2E1A1E] p-8 md:p-12 grid grid-cols-1 md:grid-cols-2 gap-10 items-center shadow-[0_16px_40px_-28px_rgba(43,7,14,0.18)]">
                <FloralLineArt
                  variant="section"
                  className="pointer-events-none absolute -bottom-3 left-6 w-56 h-auto opacity-85"
                />
                <div className="relative z-10 space-y-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#6E1020] dark:text-[#DFB15B]">
                    Heritage &amp; Service
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#1A0D10] dark:text-[#FAF7F2]">{t.storyTitle}</h2>
                  <p className="text-sm text-[#5C4A4E] dark:text-[#C7B3B6] leading-relaxed max-w-prose">{t.storyBody}</p>
                </div>
                <div className="grid grid-cols-2 gap-6 text-xs">
                  <div className="pt-4 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
                    <p className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">GST Invoices</p>
                    <p className="text-[#6C5A5E] dark:text-[#BFA9AD] mt-1 leading-relaxed">Instant printable tax invoices &amp; 7-step tracking.</p>
                  </div>
                  <div className="pt-4 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
                    <p className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">Guest &amp; Account Checkout</p>
                    <p className="text-[#6C5A5E] dark:text-[#BFA9AD] mt-1 leading-relaxed">Shop immediately or sign in for saved addresses &amp; order history.</p>
                  </div>
                  <div className="pt-4 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
                    <p className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">Multilingual UI</p>
                    <p className="text-[#6C5A5E] dark:text-[#BFA9AD] mt-1 leading-relaxed">English and Tamil (தமிழ்) supported.</p>
                  </div>
                  <div className="pt-4 border-t border-[#EAE1D6] dark:border-[#2E1A1E]">
                    <p className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">Pincode Checker</p>
                    <p className="text-[#6C5A5E] dark:text-[#BFA9AD] mt-1 leading-relaxed">Instant Tamil Nadu &amp; pan-India ETA estimates.</p>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          </motion.div>
        )}

        {activeTab === 'catalog' && (
          <motion.section
            key="tab-catalog"
            id="catalog-page"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.34, ease: SILK_EASE }}
            className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-24 sm:pt-28 pb-16 space-y-8"
          >
            <SilkPageBanner
              eyebrow="DEVITEX · Virudhunagar Showroom"
              title="Showroom"
              accent="Catalog"
              subtitle="Browse every live saree, designer blouse, top, kurta, innerwear, lehenga, nightwear, and bottom straight from our barcode catalog."
              badgeText={`${filteredProducts.length} items`}
              actions={
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('store');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-silk-shimmer px-5 py-2.5 rounded-full bg-white text-[#26090F] hover:bg-[#FAF5EB] text-xs font-semibold border border-[#E0B764]/70 cursor-pointer"
                >
                  ← Back to Home
                </button>
              }
            />

            {/* Active Store Offers Banner on Catalog Page */}
            {coupons.filter((c) => c.active).length > 0 && (
              <div className="silk-offer-sheen rounded-2xl bg-gradient-to-r from-[#2B070E] via-[#6E1020] to-[#3B0A13] border border-[#C4933F]/45 text-[#FAF5EE] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_14px_30px_-18px_rgba(43,7,14,0.38)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#DFB15B]/20 flex items-center justify-center shrink-0">
                    <Tag className="w-4 h-4 text-[#F0CA7B]" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-semibold leading-none text-white">Active Store Offers</p>
                    <p className="text-[11px] text-[#F2DFD5] mt-0.5">Apply these codes in your bag at checkout.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                  {coupons.filter((c) => c.active).slice(0, 3).map((c) => (
                    <span key={c.id} className="px-3.5 py-1 rounded-full bg-white/10 border border-[#DFB15B]/50 text-[#FDECC4]">
                      {c.code} · {c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Catalog Filter Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FAF7F2] dark:bg-[#1B0C0F]">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {([
                  { id: 'all', label: 'All Prices' },
                  { id: 'under-299', label: 'Under ₹299' },
                  { id: '300-599', label: '₹300–₹599' },
                  { id: '600-999', label: '₹600–₹999' },
                  { id: '1000-plus', label: '₹1,000+' },
                ] as { id: PriceBand; label: string }[]).map((band) => {
                  const isActive = priceBand === band.id;
                  return (
                    <button
                      key={band.id}
                      type="button"
                      onClick={() => {
                        setPriceBand(band.id);
                        setVisibleCount(24);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#6E1020] dark:bg-[#9E2438] text-white border-transparent'
                          : 'bg-white dark:bg-[#100608] border-[#EAE1D6] dark:border-[#2E1A1E] text-[#5C4A4E] dark:text-[#D5C3C0] hover:border-[#6E1020]'
                      }`}
                    >
                      {band.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <label className="inline-flex items-center gap-1.5 text-xs text-[#5C4A4E] dark:text-[#D5C3C0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#6E1020] dark:accent-[#C4933F]"
                  />
                  In stock only
                </label>
                <PremiumSelect<SortKey>
                  value={sortKey}
                  onChange={setSortKey}
                  ariaLabel="Sort products"
                  align="right"
                  menuMinWidth="min-w-[196px]"
                  options={[
                    { value: 'featured', label: 'Featured First' },
                    { value: 'newest', label: 'Newest Barcodes' },
                    { value: 'best', label: 'Best Selling' },
                    { value: 'price-asc', label: 'Price: Low to High' },
                    { value: 'price-desc', label: 'Price: High to Low' },
                    { value: 'stock-desc', label: 'Highest Stock' },
                  ]}
                />
              </div>
            </div>

            {/* Category Tabs with sliding active indicator */}
            <div
              className="flex items-center gap-2 overflow-x-auto lg:flex-wrap no-scrollbar py-1"
              role="tablist"
              aria-label="Product collections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                onClick={() => {
                  setSelectedCategory('all');
                  setVisibleCount(24);
                }}
                className={`relative px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'text-white border-transparent shadow-[0_8px_18px_-8px_rgba(110,16,32,0.45)]'
                    : 'bg-[#FFFFFF] dark:bg-[#1B0C0F] border-[#EAE1D6] dark:border-[#2E1A1E] text-[#6C5A5E] dark:text-[#C7B3B6] hover:border-[#6E1020]/60 hover:text-[#6E1020] dark:hover:text-[#DFB15B]'
                }`}
              >
                {selectedCategory === 'all' && (
                  <motion.span
                    layoutId="catalogPageCategoryPill"
                    transition={SPRING_CRISP}
                    className="absolute inset-0 rounded-full bg-[#6E1020] dark:bg-[#9E2438]"
                  />
                )}
                <span className="relative z-10">{t.allCategories}</span>
              </button>
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                const label = language === 'ta' ? cat.labelTa : cat.label;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setVisibleCount(24);
                    }}
                    className={`relative px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-white border-transparent shadow-[0_8px_18px_-8px_rgba(110,16,32,0.45)]'
                        : 'bg-[#FFFFFF] dark:bg-[#1B0C0F] border-[#EAE1D6] dark:border-[#2E1A1E] text-[#6C5A5E] dark:text-[#C7B3B6] hover:border-[#6E1020]/60 hover:text-[#6E1020] dark:hover:text-[#DFB15B]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalogPageCategoryPill"
                        transition={SPRING_CRISP}
                        className="absolute inset-0 rounded-full bg-[#6E1020] dark:bg-[#9E2438]"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            {displayedProducts.length === 0 ? (
              <div className="py-16 text-center rounded-[28px] border border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FAF7F2] dark:bg-[#1B0C0F] space-y-3">
                <p className="font-display text-2xl font-semibold text-[#1A0D10] dark:text-[#FAF7F2]">
                  No matching products found.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setPriceBand('all');
                    setInStockOnly(false);
                  }}
                  className="px-5 py-2 rounded-full border border-[#6E1020]/40 text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#F5EEE6] dark:hover:bg-[#241317] transition-all cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                  {displayedProducts.map(renderProductCard)}
                </div>
                {filteredProducts.length > visibleCount && (
                  <div className="text-center pt-6">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + 24)}
                      className="px-8 py-3 rounded-full border border-[#C4933F]/50 dark:border-[#C4933F]/40 bg-[#FFFFFF] dark:bg-[#1B0C0F] text-xs uppercase tracking-[0.12em] font-semibold text-[#1A0D10] dark:text-[#FAF7F2] hover:border-[#6E1020] hover:bg-[#6E1020] hover:text-white dark:hover:bg-[#9E2438] dark:hover:text-white hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                    >
                      Load More Products ({filteredProducts.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </motion.section>
        )}

        {activeTab === 'wishlist' && (
          <motion.section
            key="tab-wishlist"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.34, ease: SILK_EASE }}
            className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-24 sm:pt-28 pb-14 space-y-8"
          >
            <SilkPageBanner
              eyebrow="Saved Archive"
              title="Your"
              accent="Wishlist"
              subtitle="Heirloom sarees, festive blouses, and favorite drapes kept ready for your next celebration."
              badgeText={`${wishlistedProducts.length} saved`}
              actions={
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('catalog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-silk-shimmer px-5 py-2.5 rounded-full bg-white text-[#26090F] hover:bg-[#FAF5EB] text-xs font-semibold border border-[#E0B764]/70 cursor-pointer"
                >
                  Explore Catalog
                </button>
              }
            />
            {wishlistedProducts.length === 0 ? (
              <div className="p-12 sm:p-16 text-center rounded-[28px] border border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FAF7F2] dark:bg-[#1B0C0F] space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-[#6E1020]/10 dark:bg-[#DFB15B]/15 border border-[#C4933F]/35 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-[#6E1020] dark:text-[#DFB15B]" />
                </div>
                <p className="font-display text-2xl font-semibold text-[#1A0D10] dark:text-[#FAF5EE]">
                  No saved drapes yet
                </p>
                <p className="text-sm text-[#6C5A5E] dark:text-[#BFA9AD] max-w-md mx-auto">
                  Tap the heart icon on any saree, blouse, or bridal edit to keep it safely in your showroom shortlist.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('store')}
                  className="btn-silk-shimmer px-6 py-2.5 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs font-semibold uppercase tracking-[0.1em] border border-[#E0B764]/60 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-8px_rgba(43,7,14,0.34)] cursor-pointer"
                >
                  Browse catalog
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
                {wishlistedProducts.map(renderProductCard)}
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'orders' && (
          <motion.div
            key="tab-orders"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.34, ease: SILK_EASE }}
            className="w-full pt-24 sm:pt-28 pb-10 space-y-6"
          >
            <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
              <SilkPageBanner
                eyebrow="Patron Desk · Virudhunagar Hub"
                title="Orders &"
                accent="Account"
                subtitle="Track dispatches from our Virudhunagar showroom, download GST invoices, manage addresses, and review saved rewards."
                badgeText={`${orders.length + guestOrders.length} orders`}
                actions={
                  <button
                    type="button"
                    onClick={() => {
                      pendingScrollSectionRef.current = 'the-rack';
                      setActiveTab('store');
                      let tries = 0;
                      const poll = () => {
                        const el = document.getElementById('the-rack');
                        if (el) {
                          pendingScrollSectionRef.current = null;
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          return;
                        }
                        if (tries < 20) {
                          tries += 1;
                          window.setTimeout(poll, 60);
                        }
                      };
                      window.setTimeout(poll, 80);
                    }}
                    className="btn-silk-shimmer px-5 py-2.5 rounded-full bg-white text-[#26090F] hover:bg-[#FAF5EB] text-xs font-semibold border border-[#E0B764]/70 cursor-pointer"
                  >
                    Browse the Rack
                  </button>
                }
              />
            </div>
          <CustomerAccountView
            section={accountSection}
            onSelectSection={(sec) => {
              setAccountSection(sec);
            }}
            user={user}
            profile={profile}
            orders={orders}
            guestOrders={guestOrders}
            wishlistProducts={wishlistedProducts}
            recentlyViewed={recentlyViewed}
            allProducts={products}
            coupons={coupons}
            notifications={notifications}
            settings={settings}
            currency={currency}
            isAdmin={isAdmin}
            onOpenAdminPortal={enterAdminPortal}
            onOpenAuth={handleOpenAuth}
            onSignOut={handleSignOut}
            onOrdersRefresh={() => {
              if (user) fetchUserOrders(user.uid).then(setOrders).catch(() => {});
            }}
            onProfileSaved={setProfile}
            onReorder={handleReorder}
            onAddToCart={(p) => handleAddToCart(p, 1, false)}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={handleOpenProduct}
            onViewInvoice={(ord) => {
              setInvoicePosBill(null);
              setInvoiceOrder(ord);
            }}
            onOpenInfoPage={(page) => {
              setInfoPage(page);
            }}
            onNotify={showNotify}
            t={t}
          />
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      <Footer
        settings={settings}
        language={language}
        highlightOurDetails={highlightOurDetails}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onScrollToOurDetails={scrollToOurDetails}
        onOpenInfoPage={(page) => {
          if (page === 'about') {
            scrollToOurDetails();
            return;
          }
          setInfoPage(page);
        }}
        onOpenAdminPortal={enterAdminPortal}
        onNotify={showNotify}
      />

      <BrandLoader visible={initialLoading} />

      <ProductDetailModal
        product={selectedProduct}
        initialMediaView={selectedProductView}
        allProducts={products}
        settings={settings}
        onClose={() => {
          setSelectedProduct(null);
          setSelectedProductView('photo');
        }}
        onSelectProduct={(p) => handleOpenProduct(p, 'photo')}
        onAddToCart={(p, q, variant, size) => handleAddToCart(p, q, false, variant, size)}
        onBuyNow={(p, q, variant, size) => handleAddToCart(p, q, true, variant, size)}
        wishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        user={user}
        onSignIn={() => handleOpenAuth('login')}
        onNotify={showNotify}
        t={t}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        initialStep={cartInitialStep}
        onClose={() => setCartOpen(false)}
        items={liveCart}
        products={products}
        onUpdateQty={(itemKey, qty) => {
          if (qty <= 0) setCart((prev) => prev.filter((i) => getCartItemKey(i) !== itemKey));
          else setCart((prev) => prev.map((i) => (getCartItemKey(i) === itemKey ? { ...i, qty } : i)));
        }}
        onRemoveItem={(itemKey) => setCart((prev) => prev.filter((i) => getCartItemKey(i) !== itemKey))}
        onClearCart={() => setCart([])}
        coupons={coupons}
        settings={settings}
        user={user}
        profile={profile}
        onSignIn={() => handleOpenAuth('login')}
        onOrderCreated={(newOrder, isGuest) => {
          if (isGuest) setGuestOrders((prev) => [newOrder, ...prev]);
          else setOrders((prev) => [newOrder, ...prev]);
        }}
        onOrderUpdated={(updatedOrder, isGuest) => {
          if (isGuest) {
            setGuestOrders((prev) =>
              prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
            );
          } else {
            setOrders((prev) =>
              prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
            );
          }
        }}
        onViewInvoice={(ord) => {
          setInvoicePosBill(null);
          setInvoiceOrder(ord);
        }}
        onNotify={showNotify}
        t={t}
      />

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        user={user}
        onNotify={showNotify}
      />

      <InfoPagesModal
        page={infoPage}
        settings={settings}
        onClose={() => setInfoPage(null)}
        onSelectPage={setInfoPage}
        onNotify={showNotify}
      />

      <InvoiceModal
        order={invoiceOrder}
        posBill={invoicePosBill}
        settings={settings}
        isAdmin={isAdmin}
        onNotify={showNotify}
        onOrderSaved={(upd) => {
          setInvoiceOrder(upd);
          setLastEditedOrder(upd);
          setOrders((prev) => prev.map((o) => (o.id === upd.id ? upd : o)));
        }}
        onClose={() => {
          setInvoiceOrder(null);
          setInvoicePosBill(null);
        }}
      />

      <AuthModal
        open={authOpen}
        initialMode={authMode}
        onClose={() => {
          setAuthOpen(false);
          setOpenChatAfterAuth(false);
        }}
        onSuccess={(msg) => {
          setIsAdminPortal(false);
          setActiveTab('store');
          showNotify(msg, 'success');
          if (auth.currentUser) {
            fetchUserProfile(auth.currentUser.uid).then(setProfile).catch(() => {});
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (openChatAfterAuth) {
            setOpenChatAfterAuth(false);
            setChatOpenRequest((prev) => prev + 1);
          }
        }}
        onOpenInfoPage={setInfoPage}
      />

      <LiveChatWidget
        user={user}
        openRequestKey={chatOpenRequest}
        onSignIn={() => {
          setOpenChatAfterAuth(true);
          showNotify('Please login to use Support Chat.', 'info');
          handleOpenAuth('login');
        }}
        label={t.liveChat}
      />

      <AnimatedToast toast={toast} positionClass="bottom-5 left-5" />
    </div>
    </ActionFXProvider>
    </MotionConfig>
  );
}
