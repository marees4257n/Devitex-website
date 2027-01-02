import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Heart,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { NOOLAM_MEDIA } from './noolamData';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';
import type { ActiveTab } from '../Header';

export interface StoreGlassNavbarProps {
  storeName: string;
  activeTab: ActiveTab;
  cartCount: number;
  wishlistCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  user: User | null;
  isAdmin: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
  onOpenAccount: () => void;
  onOpenAdminPortal?: () => void;
  onOpenOurDetails: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  quickSearchMatches: Product[];
  onSelectProduct: (p: Product) => void;
  onJumpToSection: (sectionId: string) => void;
}

const NAV_LINKS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'hero', label: 'Home' },
  { id: 'try-the-look', label: 'Try the Look' },
  { id: 'pick-a-silk', label: 'Pick a Silk' },
  { id: 'the-rack', label: 'The Rack' },
  { id: 'the-muse', label: 'The Muse' },
  { id: 'bridal', label: 'Bridal' },
  { id: 'catalog', label: 'Catalog' },
];

/**
 * Shared floating maroon-and-temple-gold glass pill navbar rendered identically
 * across Home, Catalog, Orders, and Wishlist so navigation and motion feel unified.
 */
export function StoreGlassNavbar({
  storeName,
  activeTab,
  cartCount,
  wishlistCount,
  darkMode,
  onToggleDarkMode,
  user,
  isAdmin,
  onOpenAuth,
  onOpenCart,
  onOpenWishlist,
  onOpenOrders,
  onOpenAccount,
  onOpenAdminPortal,
  onOpenOurDetails,
  searchQuery,
  onSearchChange,
  quickSearchMatches,
  onSelectProduct,
  onJumpToSection,
}: StoreGlassNavbarProps) {
  const [activeNav, setActiveNav] = useState('hero');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(activeTab !== 'store');
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(activeTab !== 'store' || window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeTab]);

  useEffect(() => {
    const onCatch = () => setBagPulseKey((k) => k + 1);
    window.addEventListener('devitex:bag-catch', onCatch);
    return () => window.removeEventListener('devitex:bag-catch', onCatch);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  const handleNavClick = (id: string) => {
    setActiveNav(id);
    setMobileOpen(false);
    onJumpToSection(id);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 z-40 px-3 sm:px-6 transition-all duration-300 ${
          scrolled ? 'top-2.5' : 'top-4 sm:top-5'
        }`}
      >
        <div
          className={`mx-auto max-w-[1280px] flex items-center justify-between gap-2 sm:gap-4 rounded-full px-3 sm:px-5 py-2 transition-all duration-300 border ${
            scrolled
              ? 'bg-[#2B0A10]/94 backdrop-blur-xl border-[#D4A44D]/48 shadow-[0_14px_38px_-14px_rgba(24,4,8,0.68)]'
              : 'bg-[#2A1112]/66 backdrop-blur-lg border-[#D9B16A]/45 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.45)]'
          }`}
        >
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => handleNavClick('hero')}
            className="flex items-center gap-2 shrink-0 cursor-pointer group"
          >
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt={storeName}
              className="w-8 h-8 rounded-full object-contain bg-white/95 p-0.5 border border-[#DFB15B]/70 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="flex flex-col items-start leading-none">
              <span className="font-display text-sm sm:text-base font-semibold tracking-[0.16em] text-white whitespace-nowrap">
                {storeName.toUpperCase()}
              </span>
              <span className="text-[8px] tracking-[0.22em] text-[#E8C882] uppercase mt-0.5 whitespace-nowrap">
                Sarees &amp; Textiles
              </span>
            </span>
          </button>

          {/* Zone 2: Clean single-line section links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-[13px] font-medium"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                (item.id === 'catalog' && activeTab === 'catalog') ||
                (activeTab === 'store' && item.id !== 'catalog' && activeNav === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#2A0A10] font-semibold'
                      : 'text-white/90 hover:text-[#F4D99E] hover:bg-white/10'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="glassNavActivePill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search, Wishlist, Orders, Bag, Dark Mode, Admin, Account & Visit Store */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search sarees and barcodes"
              className="w-9 h-9 rounded-full border border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenOrders}
              aria-label="My Orders & Account"
              className={`hidden sm:flex w-9 h-9 rounded-full border items-center justify-center transition-all cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-gradient-to-r from-[#E6C275] to-[#C8933C] border-[#F0CA7B] text-[#26070C] shadow-sm'
                  : 'border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white'
              }`}
            >
              <Package className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Wishlist (${wishlistCount} saved)`}
              className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                activeTab === 'wishlist'
                  ? 'bg-gradient-to-r from-[#E6C275] to-[#C8933C] border-[#F0CA7B] text-[#26070C] shadow-sm'
                  : 'border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${activeTab === 'wishlist' ? 'fill-current' : ''}`} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D4A44D] text-[#26070C] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <motion.button
              id="header-bag-btn"
              key={`bag-${bagPulseKey}`}
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping bag (${cartCount} items)`}
              initial={bagPulseKey > 0 ? { scale: 1.24 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="relative w-9 h-9 rounded-full border border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D4A44D] text-[#26070C] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </motion.button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden sm:flex w-9 h-9 rounded-full border border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white items-center justify-center transition-all cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#F3D186]" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAdmin && onOpenAdminPortal && (
              <button
                type="button"
                onClick={onOpenAdminPortal}
                title="Open Admin Portal"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E5C170]/60 bg-[#E5C170]/20 hover:bg-[#E5C170]/35 text-[#FDECC4] text-xs font-semibold whitespace-nowrap cursor-pointer transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Admin
              </button>
            )}

            <button
              type="button"
              onClick={() => (user ? onOpenAccount() : onOpenAuth('login'))}
              aria-label={user ? 'Customer account' : 'Sign in'}
              className="hidden sm:flex w-9 h-9 rounded-full border border-white/25 bg-white/8 hover:bg-white/18 hover:border-[#DFB15B]/60 text-white items-center justify-center transition-all cursor-pointer"
            >
              <UserIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenOurDetails}
              className="hidden md:inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-gradient-to-r from-[#7C1425] to-[#5E0D1B] hover:from-[#8E182C] hover:to-[#6E1020] text-white text-xs font-semibold border border-[#E0B764]/70 shadow-md whitespace-nowrap transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
            >
              <span>Visit the Store</span>
              <span className="w-6 h-6 rounded-full bg-white text-[#6E1020] flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-9 h-9 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu — unified luxury maroon & gold pill controls */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden mt-2.5 mx-auto max-w-[1280px] rounded-[24px] bg-gradient-to-b from-[#2B0A10]/96 to-[#1A0509]/98 backdrop-blur-xl border border-[#D4A44D]/45 p-4 text-white shadow-[0_24px_50px_-18px_rgba(0,0,0,0.75)] space-y-3"
            >
              <div className="grid grid-cols-2 gap-2">
                {NAV_LINKS.map((item) => {
                  const isActive = activeTab === 'store' && activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`px-3.5 py-2.5 rounded-full text-left text-sm font-medium border transition-all active:scale-[0.97] cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#28080E] border-[#F0CA7B] font-semibold shadow-sm'
                          : 'bg-white/8 hover:bg-white/16 border-white/12 text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenOrders();
                  }}
                  className={`px-3.5 py-2.5 rounded-full text-left text-sm font-medium border transition-all active:scale-[0.97] cursor-pointer ${
                    activeTab === 'orders'
                      ? 'bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#28080E] border-[#F0CA7B] font-semibold'
                      : 'bg-white/8 hover:bg-white/16 border-white/12 text-white'
                  }`}
                >
                  Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenWishlist();
                  }}
                  className={`px-3.5 py-2.5 rounded-full text-left text-sm font-medium border transition-all active:scale-[0.97] cursor-pointer ${
                    activeTab === 'wishlist'
                      ? 'bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#28080E] border-[#F0CA7B] font-semibold'
                      : 'bg-white/8 hover:bg-white/16 border-white/12 text-white'
                  }`}
                >
                  Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#D4A44D]/25">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    if (user) onOpenAccount();
                    else onOpenAuth('login');
                  }}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 text-xs font-medium transition-all active:scale-[0.96] cursor-pointer"
                >
                  {user ? 'My Account' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 text-xs font-medium inline-flex items-center gap-1.5 transition-all active:scale-[0.96] cursor-pointer"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5 text-[#F3D186]" /> : <Moon className="w-3.5 h-3.5" />}
                  {darkMode ? 'Light' : 'Dark'}
                </button>
                {isAdmin && onOpenAdminPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAdminPortal();
                    }}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] border border-[#F0CA7B] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-[0.96] cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    Admin Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenOurDetails();
                  }}
                  className="ml-auto px-4 py-2 rounded-full bg-gradient-to-r from-[#7C1425] to-[#5E0D1B] hover:from-[#8E182C] hover:to-[#6E1020] border border-[#E0B764]/70 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-all active:scale-[0.96] cursor-pointer"
                >
                  <span>Visit Store</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F0CA7B]" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Quick Barcode / Product Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#140407]/78 backdrop-blur-sm flex items-start justify-center p-4 pt-20"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl bg-[#FAF7F2] dark:bg-[#1B0B0E] border border-[#C4933F]/45 shadow-2xl overflow-hidden text-[#1C0B0E] dark:text-[#FAF5EE]"
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E8DFD3] dark:border-[#3A1E24]">
                <Search className="w-4 h-4 text-[#6E1020] dark:text-[#DFB15B] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchOpen(false);
                      onJumpToSection('catalog');
                    }
                  }}
                  placeholder="Search sarees, blouses, lehengas or barcode..."
                  className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-[#8E7C77]"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="w-8 h-8 rounded-full hover:bg-black/8 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-[340px] overflow-y-auto no-scrollbar p-3 space-y-1.5">
                {quickSearchMatches.length === 0 ? (
                  <p className="text-xs text-center text-[#7D6A65] dark:text-[#C4B0AA] py-8">
                    Type a product name or barcode (e.g. &ldquo;silk&rdquo;, &ldquo;5001&rdquo;, &ldquo;blouse&rdquo;).
                  </p>
                ) : (
                  quickSearchMatches.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onSelectProduct(prod);
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[#EFE7DA] dark:hover:bg-[#2B1318] transition-colors text-left cursor-pointer"
                    >
                      <img
                        src={prod.imageUrl || NOOLAM_MEDIA.hangerGold}
                        alt={prod.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E5D7C4] dark:border-[#3A1E24]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{prod.name}</p>
                        <p className="text-[11px] font-mono-num text-[#6E1020] dark:text-[#DFB15B]">
                          #{prod.barcode} · {formatINR(prod.price)}
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#8E7C77] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
