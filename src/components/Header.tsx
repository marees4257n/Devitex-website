import {
  Bell,
  ChevronDown,
  Crown,
  Globe,
  Heart,
  Home,
  Info,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Star,
  Sun,
  Tag,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { SILK_EASE, SPRING_CRISP } from './MotionPrimitives';
import { CATEGORIES } from '../data/pdfCatalog';
import type { Translations } from '../data/i18n';
import type { AccountSection, CategoryId, LanguageCode, Product } from '../types';
import { buildInviteUrl, formatINR } from '../utils/commerce';
import { PremiumSelect } from './PremiumSelect';
import { CatalogMegaMenu, type CatalogFilterPick } from './CatalogMegaMenu';
import { ProductVisual } from './ProductVisual';

export type ActiveTab = 'store' | 'catalog' | 'orders' | 'wishlist';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  selectedCategory?: 'all' | CategoryId;
  onSelectCategory?: (cat: 'all' | CategoryId) => void;
  onSelectCatalogFilter?: (pick: CatalogFilterPick) => void;
  categoryCounts?: Partial<Record<'all' | CategoryId, number>>;
  cartCount: number;
  wishlistCount: number;
  unreadNotifications: number;
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  quickSearchMatches?: Product[];
  totalSearchMatches?: number;
  onSelectSearchProduct?: (product: Product) => void;
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onSelectAccountSection: (section: AccountSection) => void;
  onOpenOurDetails?: () => void;
  onOpenAdminPortal?: () => void;
  onSignOut: () => void;
  referralCode?: string;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  t: Translations;
}

export function Header({
  activeTab,
  onSelectTab,
  selectedCategory = 'all',
  onSelectCategory,
  onSelectCatalogFilter,
  categoryCounts,
  cartCount,
  wishlistCount,
  unreadNotifications,
  onOpenCart,
  onOpenNotifications,
  darkMode,
  onToggleDarkMode,
  language,
  onChangeLanguage,
  searchQuery,
  onSearchChange,
  quickSearchMatches = [],
  totalSearchMatches = 0,
  onSelectSearchProduct,
  user,
  isAdmin,
  onOpenAuth,
  onSelectAccountSection,
  onOpenOurDetails,
  onOpenAdminPortal,
  onSignOut,
  referralCode,
  onNotify,
  t,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [catalogMenuOpen, setCatalogMenuOpen] = useState(false);
  const [mobileCatalogOpen, setMobileCatalogOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [bagCatchKey, setBagCatchKey] = useState(0);

  useEffect(() => {
    const onCatch = () => setBagCatchKey((k) => k + 1);
    window.addEventListener('devitex:bag-catch', onCatch);
    return () => window.removeEventListener('devitex:bag-catch', onCatch);
  }, []);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const catalogTriggerRef = useRef<HTMLDivElement>(null);
  const catalogPanelRef = useRef<HTMLDivElement>(null);
  const catalogCloseTimerRef = useRef<number | null>(null);
  const catalogHoverOpenedAtRef = useRef<number>(0);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const openCatalogMega = () => {
    if (catalogCloseTimerRef.current !== null) {
      window.clearTimeout(catalogCloseTimerRef.current);
      catalogCloseTimerRef.current = null;
    }
    if (!catalogMenuOpen) {
      catalogHoverOpenedAtRef.current = Date.now();
    }
    setCatalogMenuOpen(true);
  };

  const scheduleCloseCatalogMega = () => {
    if (catalogCloseTimerRef.current !== null) {
      window.clearTimeout(catalogCloseTimerRef.current);
    }
    catalogCloseTimerRef.current = window.setTimeout(() => {
      setCatalogMenuOpen(false);
      catalogCloseTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (catalogCloseTimerRef.current !== null) {
        window.clearTimeout(catalogCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!profileMenuOpen && !catalogMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (profileMenuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (
        catalogMenuOpen &&
        (!catalogTriggerRef.current || !catalogTriggerRef.current.contains(e.target as Node)) &&
        (!catalogPanelRef.current || !catalogPanelRef.current.contains(e.target as Node))
      ) {
        setCatalogMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
        setCatalogMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileMenuOpen, catalogMenuOpen]);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'store', label: t.navShop },
    { id: 'orders', label: t.navOrders },
    { id: 'wishlist', label: `${t.navWishlist}${wishlistCount > 0 ? ` (${wishlistCount})` : ''}` },
  ];

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setCatalogMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePickCategory = (catId: 'all' | CategoryId) => {
    onSelectCategory?.(catId);
    onSelectTab('store');
    setCatalogMenuOpen(false);
    setMobileCatalogOpen(false);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById('catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handlePickMega = (pick: CatalogFilterPick) => {
    if (onSelectCatalogFilter) {
      onSelectCatalogFilter(pick);
    } else {
      onSelectCategory?.(pick.category);
    }
    onSelectTab('store');
    setCatalogMenuOpen(false);
    setMobileCatalogOpen(false);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById('catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handlePickSection = (section: AccountSection) => {
    if (section === 'track' && onOpenOurDetails) {
      setProfileMenuOpen(false);
      setCatalogMenuOpen(false);
      setMobileMenuOpen(false);
      onOpenOurDetails();
      return;
    }
    onSelectAccountSection(section);
    onSelectTab('orders');
    setProfileMenuOpen(false);
    setCatalogMenuOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const profileMenuItems: { label: string; section: AccountSection; icon: typeof UserIcon; badge?: number }[] = [
    { label: 'My Account', section: 'overview', icon: LayoutDashboard },
    { label: 'My Profile', section: 'profile', icon: UserIcon },
    { label: 'My Orders', section: 'orders', icon: Package },
    { label: 'Our Details', section: 'track', icon: Info },
    { label: 'My Wishlist', section: 'wishlist', icon: Heart, badge: wishlistCount },
    { label: 'My Addresses', section: 'addresses', icon: MapPin },
    { label: 'My Reviews', section: 'reviews', icon: Star },
    { label: 'My Coupons', section: 'coupons', icon: Tag },
    { label: 'Notifications', section: 'notifications', icon: Bell, badge: unreadNotifications },
    { label: 'Change Password', section: 'security', icon: KeyRound },
    { label: 'Help & Support', section: 'support', icon: LifeBuoy },
  ];

  return (
    <div className="sticky top-0 z-40 bg-[#F8FAFC]/92 dark:bg-[#020617]/92 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1E293B]">
      {/* Strict 3-zone top bar */}
      <header className="devitex-header-bar relative w-full px-4 sm:px-6 lg:px-10 xl:px-14 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Brand lockup */}
        <button
          type="button"
          onClick={() => handleNav('store')}
          className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1020] rounded-full pr-1 sm:pr-2 py-1 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <img
            src="/assets/aistudio/df_logo_rb_5025c004.png"
            alt="DEVITEX Logo"
            className="devitex-brand-logo w-8 h-8 object-contain shrink-0"
          />
          <span
            style={{ fontFamily: "'Outfit', system-ui, -apple-system, sans-serif" }}
            className="devitex-brand-text text-[22px] sm:text-[24px] font-bold leading-none tracking-[0.06em] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            DEVITEX
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2 text-[13px] font-medium tracking-[0.02em]">
          <button
            type="button"
            onClick={() => {
              onSelectCategory?.('all');
              handleNav('store');
            }}
            className={`px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
              activeTab === 'store' && selectedCategory === 'all' && !catalogMenuOpen
                ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B] font-semibold'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9]/80 dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#F8FAFC]'
            }`}
          >
            {t.navHome}
          </button>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            if (item.id === 'store') {
              return (
                <div
                  key={item.id}
                  ref={catalogTriggerRef}
                  onMouseEnter={openCatalogMega}
                  onMouseLeave={scheduleCloseCatalogMega}
                >
                  <button
                    type="button"
                    aria-expanded={catalogMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      if (catalogMenuOpen && Date.now() - catalogHoverOpenedAtRef.current < 650) {
                        return;
                      }
                      setCatalogMenuOpen((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                      (active && selectedCategory !== 'all') || catalogMenuOpen
                        ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B] font-semibold'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9]/80 dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        catalogMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B] font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9]/80 dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <span key={`catch-${bagCatchKey}`} className={bagCatchKey > 0 ? 'inline-flex animate-bag-catch' : 'inline-flex'}>
            <motion.button
              id="header-bag-btn"
              type="button"
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_CRISP}
              onClick={onOpenCart}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className="devitex-bag-btn btn-silk-shimmer inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 rounded-full bg-[#6E1020] hover:bg-[#520B17] dark:bg-[#9E2438] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-semibold tracking-[0.04em] whitespace-nowrap shrink-0 shadow-[0_6px_16px_-8px_rgba(29,78,216,0.5)] cursor-pointer"
            >
              <span key={cartCount} className={cartCount > 0 ? 'animate-bag-pop inline-flex' : 'inline-flex'}>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              </span>
              <span>Bag</span>
              <motion.span
                key={`count-${cartCount}`}
                initial={{ scale: 1.35 }}
                animate={{ scale: 1 }}
                transition={SPRING_CRISP}
                className="font-mono-num text-[11px]"
              >
                ({cartCount})
              </motion.span>
            </motion.button>
          </span>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-full text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-all duration-200 active:scale-95 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {/* Full-width Catalog Mega Menu mounted directly on header to avoid transformed ancestor clipping */}
        <AnimatePresence>
          {catalogMenuOpen && (
            <motion.div
              ref={catalogPanelRef}
              key="catalog-mega-menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: SILK_EASE }}
              className="hidden md:block absolute left-0 right-0 top-full z-50 w-full"
            >
              <CatalogMegaMenu
                language={language}
                categoryCounts={categoryCounts}
                onPick={handlePickMega}
                onMouseEnter={openCatalogMega}
                onMouseLeave={scheduleCloseCatalogMega}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Secondary Utility Toolbar (Search, Language, Theme, Alerts, Account) */}
      <div className="border-t border-[#E2E8F0]/80 dark:border-[#1E293B]/80 bg-[#F1F5F9]/70 dark:bg-[#0F172A]/75">
        <div className="devitex-toolbar w-full px-3 sm:px-6 lg:px-10 xl:px-14 py-2 flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap sm:flex-nowrap">
          <motion.div
            ref={searchWrapRef}
            animate={{ scale: searchFocused ? 1.012 : 1 }}
            transition={SPRING_CRISP}
            className="devitex-search-wrap relative flex-1 min-w-[180px] max-w-xl"
          >
            <label className="relative block group">
              <span className="sr-only">Search products</span>
              {/* Animated expanding focus halo behind search pill */}
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  opacity: searchFocused ? 1 : 0,
                  scale: searchFocused ? 1 : 0.96,
                }}
                transition={{ duration: 0.24, ease: SILK_EASE }}
                className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-[#6E1020]/20 via-[#DFB15B]/28 to-[#6E1020]/20 blur-sm"
              />
              <motion.span
                aria-hidden="true"
                animate={{
                  scale: searchFocused ? 1.15 : 1,
                  rotate: searchFocused ? -10 : 0,
                }}
                transition={SPRING_CRISP}
                className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10 transition-colors duration-200 ${
                  searchFocused
                    ? 'text-[#6E1020] dark:text-[#DFB15B]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Search className="w-4 h-4" />
              </motion.span>
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setSearchFocused(false);
                    if (activeTab !== 'store') onSelectTab('store');
                    window.requestAnimationFrame(() => {
                      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                  } else if (e.key === 'Escape') {
                    setSearchFocused(false);
                  }
                }}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setSearchFocused(true);
                  if (activeTab !== 'store') onSelectTab('store');
                }}
                placeholder={t.searchPlaceholder}
                autoComplete="off"
                className={`relative w-full pl-10 pr-9 py-1.5 text-sm rounded-full bg-[#FFFFFF] dark:bg-[#020617] border text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none transition-all duration-250 ${
                  searchFocused
                    ? 'border-[#6E1020] dark:border-[#DFB15B] shadow-[0_10px_28px_-14px_rgba(29,78,216,0.45)]'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#C4933F] dark:hover:border-[#334155]'
                }`}
              />
              {/* Subtle animated shimmer line along bottom edge when focused */}
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  scaleX: searchFocused ? 1 : 0,
                  opacity: searchFocused ? 1 : 0,
                }}
                transition={{ duration: 0.3, ease: SILK_EASE }}
                className="pointer-events-none absolute left-5 right-5 bottom-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#6E1020] dark:via-[#DFB15B] to-transparent origin-center"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    key="clear-search-btn"
                    type="button"
                    aria-label="Clear search"
                    initial={{ scale: 0.6, opacity: 0, rotate: -45 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.6, opacity: 0, rotate: 45 }}
                    transition={SPRING_CRISP}
                    onClick={() => {
                      onSearchChange('');
                      setSearchFocused(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </motion.button>
                )}
              </AnimatePresence>
            </label>

            <AnimatePresence>
              {searchFocused && searchQuery.trim().length > 0 && (
                <motion.div
                  key="header-search-dropdown"
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: SILK_EASE }}
                  role="listbox"
                  aria-label="Instant search results"
                  className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] shadow-[0_24px_52px_-16px_rgba(15,23,42,0.3)] overflow-hidden"
                >
                {quickSearchMatches.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                    No products found for “<span className="font-semibold text-[#0F172A] dark:text-white">{searchQuery.trim()}</span>”
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-[#F1F5F9] dark:divide-[#1E293B] max-h-80 overflow-y-auto no-scrollbar">
                      {quickSearchMatches.map((prod, idx) => (
                        <motion.button
                          key={prod.id}
                          type="button"
                          role="option"
                          aria-selected={false}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.2, delay: Math.min(idx * 0.035, 0.22), ease: SILK_EASE }}
                          whileHover={{ x: 3 }}
                          onClick={() => {
                            setSearchFocused(false);
                            onSelectSearchProduct?.(prod);
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/70 transition-colors cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#E2E8F0] dark:border-[#334155]">
                            <ProductVisual product={prod} className="w-full h-full" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-num">
                              #{prod.barcode} · {prod.stockQty > 0 ? `${prod.stockQty} in stock` : 'Out of stock'}
                            </p>
                          </div>
                          <span className="text-xs font-mono-num font-bold text-[#6E1020] dark:text-[#DFB15B] shrink-0">
                            {formatINR(prod.price)}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        if (activeTab !== 'store') onSelectTab('store');
                        window.requestAnimationFrame(() => {
                          document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        });
                      }}
                      className="w-full px-4 py-2.5 bg-[#F8FAFC] dark:bg-[#020617] border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] hover:bg-[#FAF5EE] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                    >
                      View all {totalSearchMatches} matching item{totalSearchMatches === 1 ? '' : 's'} in catalog →
                    </button>
                  </>
                )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <div className="flex items-center gap-2 shrink-0">
            <PremiumSelect<LanguageCode>
              value={language}
              onChange={onChangeLanguage}
              ariaLabel="Language"
              size="sm"
              align="left-mobile"
              menuMinWidth="min-w-[144px]"
              icon={<Globe className="w-3.5 h-3.5" />}
              options={[
                { value: 'en', label: 'EN', description: 'English' },
                { value: 'ta', label: 'தமிழ்', description: 'Tamil' },
              ]}
            />

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_CRISP}
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full text-[#64748B] dark:text-[#94A3B8] hover:bg-[#C4933F]/40 dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#DFB15B] transition-colors cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={darkMode ? 'sun' : 'moon'}
                  initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.2, ease: SILK_EASE }}
                  className="inline-flex"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_CRISP}
              onClick={onOpenNotifications}
              aria-label={`Order notifications (${unreadNotifications} unread)`}
              className="relative p-2 rounded-full text-[#64748B] dark:text-[#94A3B8] hover:bg-[#C4933F]/40 dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#DFB15B] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <AnimatePresence>
                {unreadNotifications > 0 && (
                  <motion.span
                    key={`notif-${unreadNotifications}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={SPRING_CRISP}
                    className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#6E1020] dark:bg-[#DFB15B] text-white dark:text-white text-[10px] font-mono-num flex items-center justify-center"
                  >
                    {unreadNotifications}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 pl-1 pr-2.5 sm:pr-3 py-1 rounded-full border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#020617] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 min-w-0 max-w-[168px] sm:max-w-none cursor-pointer hover:border-[#6E1020]/60 hover:bg-[#F1F5F9]/70 dark:hover:bg-[#1E293B] hover:-translate-y-0.5 transition-all duration-200"
                >
                  <span className="w-6 h-6 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white dark:text-white text-[10px] font-semibold flex items-center justify-center overflow-hidden shrink-0">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      (user.displayName || user.email || 'U').charAt(0).toUpperCase()
                    )}
                  </span>
                  <span className="max-w-[68px] sm:max-w-[92px] truncate">{user.displayName?.split(' ')[0] || 'Account'}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 text-[#6E1020] dark:text-[#DFB15B] font-bold shrink-0" style={{ fontFamily: "'Outfit', system-ui, -apple-system, sans-serif" }}>
                      <span className="hidden sm:inline">· Admin</span>
                      <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400/30 shrink-0" aria-hidden="true" />
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      key="profile-menu-dropdown"
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={SPRING_CRISP}
                      style={{ transformOrigin: 'top right' }}
                      role="menu"
                      aria-label="Customer account menu"
                      className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F172A] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.12)] p-1.5 z-50"
                    >
                    <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E293B] mb-1">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">{user.displayName || 'DEVITEX Member'}</p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">{user.email || user.phoneNumber || ''}</p>
                    </div>
                    <div className="py-0.5 space-y-0.5 max-h-[70vh] overflow-y-auto no-scrollbar">
                      {isAdmin && onOpenAdminPortal && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setMobileMenuOpen(false);
                            onOpenAdminPortal();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 mb-1 rounded-xl text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] bg-[#F1F5F9] dark:bg-[#1E293B] hover:bg-[#C4933F] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                        >
                          <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400/30 shrink-0" />
                          <span>Admin Dashboard</span>
                        </button>
                      )}
                      {profileMenuItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            role="menuitem"
                            onClick={() => handlePickSection(item.section)}
                            className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#6E1020] dark:hover:text-[#DFB15B] transition-colors cursor-pointer"
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                              {item.label}
                            </span>
                            {item.badge && item.badge > 0 ? (
                              <span className="font-mono-num text-[10px] font-semibold text-[#6E1020] dark:text-[#DFB15B]">
                                {item.badge}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          const code =
                            referralCode || (user ? `DVX${user.uid.slice(0, 6).toUpperCase()}` : '');
                          const inviteUrl = buildInviteUrl(code);
                          const shareText = `Shop DEVITEX sarees & apparel in Tamil Nadu! Use my invite link: ${inviteUrl}`;
                          setProfileMenuOpen(false);
                          try {
                            if (navigator.share) {
                              await navigator.share({
                                title: 'Invite to DEVITEX',
                                text: shareText,
                                url: inviteUrl,
                              });
                              return;
                            }
                          } catch {
                            // fall through to clipboard
                          }
                          try {
                            await navigator.clipboard.writeText(inviteUrl);
                            onNotify?.(`Invite link copied! ${inviteUrl}`, 'success');
                          } catch {
                            onSelectAccountSection('profile');
                            onSelectTab('orders');
                          }
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 mt-0.5 rounded-xl text-xs font-semibold text-[#6E1020] dark:text-[#DFB15B] bg-[#FAF5EE] dark:bg-[#3B0A13]/25 hover:bg-[#F5EEE6] dark:hover:bg-[#3B0A13]/45 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <UserPlus className="w-3.5 h-3.5" />
                          Invite Friends
                        </span>
                        <span className="text-[10px] font-medium opacity-80">Link</span>
                      </button>
                    </div>
                    <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-1 mt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </button>
                    </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#020617] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#6E1020] hover:bg-[#6E1020] hover:text-white dark:hover:bg-[#9E2438] dark:hover:text-white hover:-translate-y-0.5 active:scale-[0.97] whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            key="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: SILK_EASE }}
            aria-label="Mobile navigation"
            className="md:hidden overflow-hidden border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#020617] px-4 py-3 space-y-1.5"
          >
          <button
            type="button"
            onClick={() => {
              onSelectCategory?.('all');
              handleNav('store');
            }}
            className={`w-full flex items-center gap-2 text-left px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'store' && selectedCategory === 'all'
                ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B]'
                : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>{t.navHome}</span>
          </button>
          {navItems.map((item) => {
            if (item.id === 'store') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    type="button"
                    aria-expanded={mobileCatalogOpen}
                    onClick={() => setMobileCatalogOpen((v) => !v)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                      activeTab === item.id && selectedCategory !== 'all'
                        ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B]'
                        : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${mobileCatalogOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {mobileCatalogOpen && (
                    <div className="pl-3 space-y-0.5 border-l border-[#E2E8F0] dark:border-[#1E293B] ml-4">
                      <button
                        type="button"
                        onClick={() => handlePickCategory('all')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                      >
                        <span>{language === 'ta' ? 'அனைத்து பொருட்கள்' : 'All Products'}</span>
                        {typeof categoryCounts?.all === 'number' && (
                          <span className="font-mono-num text-[11px] text-[#64748B]">{categoryCounts.all}</span>
                        )}
                      </button>
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handlePickCategory(cat.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                            selectedCategory === cat.id && activeTab === 'store'
                              ? 'text-[#6E1020] dark:text-[#DFB15B] font-semibold bg-[#F1F5F9] dark:bg-[#1E293B]'
                              : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                          }`}
                        >
                          <span>{language === 'ta' ? cat.labelTa : cat.label}</span>
                          {typeof categoryCounts?.[cat.id] === 'number' && (
                            <span className="font-mono-num text-[11px] text-[#64748B]">{categoryCounts[cat.id]}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#6E1020] dark:text-[#DFB15B]'
                    : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
