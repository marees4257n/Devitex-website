import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PremiumSelect } from './PremiumSelect';
import { SILK_EASE } from './MotionPrimitives';
import { SilkPageBanner } from './noolam/SilkReveal';
import {
  ArrowLeft,
  BarChart3,
  Crown,
  FileSpreadsheet,
  History,
  IndianRupee,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { User } from 'firebase/auth';
import { CATEGORIES, CATEGORY_MAP, DEFAULT_COUPONS, HERO_IMAGE } from '../data/pdfCatalog';
import {
  createStockLog,
  deleteCouponFromFirestore,
  deleteOrderFromFirestore,
  eraseAllOrdersAndInvoicesFromFirestore,
  fetchAdminCosts,
  fetchAllChatThreads,
  fetchAllCustomersForAdmin,
  fetchAllOrdersForAdmin,
  fetchAllPromoSlidesForAdmin,
  fetchAllReviewsForAdmin,
  fetchAnalyticsEventsForAdmin,
  fetchEnquiriesForAdmin,
  fetchExpenses,
  fetchNewsletterSubscribers,
  fetchPosBills,
  fetchStockLogs,
  markChatThreadRead,
  saveCouponToFirestore,
  saveProductToFirestore,
  saveStoreSettings,
  sendChatMessage,
  subscribeAllChatThreads,
  subscribeChatMessages,
  updateChatThreadStatus,
  updateOrderStatusInFirestore,
} from '../lib/storeService';
import { fetchAllSupportTicketsForAdmin } from '../lib/accountService';
import type {
  AdminAccessState,
  AdminCostRecord,
  AnalyticsSummaryEvent,
  CategoryId,
  ChatMessage,
  ChatThread,
  Coupon,
  EnquiryRecord,
  ExpenseRecord,
  OrderRecord,
  OrderStatus,
  PosBillRecord,
  Product,
  PromoSlide,
  ReviewRecord,
  StockLogRecord,
  StoreSettings,
  SupportTicket,
  UserProfile,
} from '../types';
import {
  ALL_ORDER_STATUSES,
  computeInventoryStats,
  computeSalesAnalytics,
  formatINR,
  getEffectiveProductStock,
  isColorVariantAvailable,
  normalizeColorVariants,
  normalizeSizes,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_NOTES,
  formatPaymentVerificationLabel,
  supportsProductSizes,
} from '../utils/commerce';
import {
  computeInventoryGroupSummaries,
  getInventoryGroupForProduct,
  INVENTORY_GROUPS,
  type InventoryGroupId,
} from '../utils/inventoryCategories';
import {
  AdminCsvImportPanel,
  AdminCustomersPanel,
  AdminEnquiriesReviewsPanel,
  AdminFinancePanel,
  AdminPosPanel,
  AdminSettingsPanel,
  AdminStockLogsPanel,
} from './AdminPortalParts';
import { AdminAccessPanel } from './AdminAccessPanel';
import { fetchCurrentOwnerEmail } from '../lib/adminAccessService';
import { AdminColorVariantsEditor } from './AdminColorVariantsEditor';
import { AdminImageUploadField } from './AdminImageUploadField';
import { AdminOrdersReturnsPanel } from './AdminOrdersReturnsPanel';
import { AdminPromoPanel } from './AdminPromoPanel';
import { AdminSalesReportPanel } from './AdminSalesReportPanel';
import { ProductVisual } from './ProductVisual';

type AdminTab =
  | 'analytics'
  | 'salesReport'
  | 'pos'
  | 'inventory'
  | 'promo'
  | 'import'
  | 'stockLogs'
  | 'orders'
  | 'returns'
  | 'finance'
  | 'coupons'
  | 'customers'
  | 'enquiries'
  | 'chats'
  | 'access'
  | 'settings';

interface AdminDashboardProps {
  products: Product[];
  allProductsIncludingHidden?: Product[];
  coupons: Coupon[];
  settings: StoreSettings;
  user: User | null;
  isAdmin: boolean;
  adminAccess?: AdminAccessState;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onExitPortal: () => void;
  onOwnershipTransferred?: (newOwnerEmail: string) => void;
  onProductSaved: (p: Product) => void;
  onPromoSlidesChanged?: (slides: PromoSlide[]) => void;
  onCouponDeleted?: (couponId: string) => void;
  onCouponsChanged: () => void;
  onSettingsSaved: (s: StoreSettings) => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onOpenPosReceipt: (bill: PosBillRecord) => void;
  lastEditedOrder?: OrderRecord | null;
  onTriggerLoader?: (label?: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const CHART_COLORS = ['#6E1020', '#C4933F', '#157A42', '#9E2438', '#5B1D91', '#8C6239'];

export function AdminDashboard({
  products,
  allProductsIncludingHidden,
  coupons,
  settings,
  user,
  isAdmin,
  adminAccess,
  darkMode,
  onToggleDarkMode,
  onSignIn,
  onSignOut,
  onExitPortal,
  onOwnershipTransferred,
  onProductSaved,
  onPromoSlidesChanged,
  onCouponDeleted,
  onCouponsChanged,
  onSettingsSaved,
  onOpenInvoice,
  onOpenPosReceipt,
  lastEditedOrder,
  onTriggerLoader,
  onNotify,
}: AdminDashboardProps) {
  const [subTab, setSubTab] = useState<AdminTab>('analytics');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [events, setEvents] = useState<AnalyticsSummaryEvent[]>([]);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [adminCosts, setAdminCosts] = useState<Record<string, AdminCostRecord>>({});
  const [stockLogs, setStockLogs] = useState<StockLogRecord[]>([]);
  const [posBills, setPosBills] = useState<PosBillRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [newsletterCount, setNewsletterCount] = useState(0);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [promoSlides, setPromoSlides] = useState<PromoSlide[]>([]);
  const [currentOwnerEmail, setCurrentOwnerEmail] = useState<string>('');

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  // Inventory search & editor state
  const [invSearch, setInvSearch] = useState('');
  const [invLimit, setInvLimit] = useState(100);
  const [invGroup, setInvGroup] = useState<InventoryGroupId>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'removed'>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [confirmDeleteBarcode, setConfirmDeleteBarcode] = useState<string | null>(null);

  // Order courier/tracking inline state
  const [courierDrafts, setCourierDrafts] = useState<Record<string, { partner: string; tracking: string }>>({});
  const [orderFilter, setOrderFilter] = useState<'all' | 'returns' | 'pending' | 'delivered'>('all');

  // Coupon form state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('499');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [deletingCouponId, setDeletingCouponId] = useState<string | null>(null);
  const [seedingCoupons, setSeedingCoupons] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    setLoadingAdmin(true);
    Promise.all([
      fetchAllOrdersForAdmin().catch(() => []),
      fetchAnalyticsEventsForAdmin().catch(() => []),
      fetchAllChatThreads().catch(() => []),
      fetchAdminCosts().catch(() => ({})),
      fetchStockLogs().catch(() => []),
      fetchPosBills().catch(() => []),
      fetchExpenses().catch(() => []),
      fetchAllCustomersForAdmin().catch(() => []),
      fetchEnquiriesForAdmin().catch(() => []),
      fetchNewsletterSubscribers().catch(() => []),
      fetchAllReviewsForAdmin().catch(() => []),
      fetchAllSupportTicketsForAdmin().catch(() => []),
      fetchAllPromoSlidesForAdmin().catch(() => []),
      fetchCurrentOwnerEmail().catch(() => ''),
    ])
      .then(([ord, ev, ch, costs, logs, bills, exps, custs, enqs, subs, revs, tkts, slides, ownerMail]) => {
        setOrders(ord);
        setEvents(ev);
        setThreads(ch);
        setAdminCosts(costs);
        setStockLogs(logs);
        setPosBills(bills);
        setExpenses(exps);
        setCustomers(custs);
        setEnquiries(enqs);
        setNewsletterCount(subs.length);
        setReviews(revs);
        setSupportTickets(tkts);
        setPromoSlides(slides);
        setCurrentOwnerEmail(ownerMail);
        if (ch.length > 0 && !activeThreadId) {
          setActiveThreadId(ch[0].id);
        }
      })
      .finally(() => setLoadingAdmin(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    return subscribeAllChatThreads(
      (nextThreads) => {
        setThreads(nextThreads);
        setActiveThreadId((prev) => {
          if (prev && nextThreads.some((t) => t.id === prev)) return prev;
          return nextThreads.length > 0 ? nextThreads[0].id : null;
        });
      },
      () => {
        onNotify('Could not sync live support chats.', 'error');
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !activeThreadId) {
      setThreadMessages([]);
      return;
    }
    const current = threads.find((t) => t.id === activeThreadId);
    if (current?.unreadByAdmin) {
      void markChatThreadRead(activeThreadId);
    }
    return subscribeChatMessages(
      activeThreadId,
      setThreadMessages,
      () => onNotify('Could not load messages for this chat.', 'error')
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, activeThreadId]);

  useEffect(() => {
    if (!lastEditedOrder) return;
    setOrders((prev) =>
      prev.map((o) => (o.id === lastEditedOrder.id ? lastEditedOrder : o))
    );
  }, [lastEditedOrder]);

  const invStats = useMemo(() => computeInventoryStats(products), [products]);
  const salesAnalytics = useMemo(() => computeSalesAnalytics(orders), [orders]);

  const behaviorChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of events) {
      counts.set(ev.eventType, (counts.get(ev.eventType) || 0) + 1);
    }
    const labels: Record<string, string> = {
      view_product: 'Views',
      add_to_cart: 'Add to Bag',
      wishlist: 'Wishlist',
      search: 'Search',
      checkout_start: 'Checkout',
    };
    return Object.entries(labels).map(([key, label]) => ({
      name: label,
      count: counts.get(key) || 0,
    }));
  }, [events]);

  const inventoryCategoryChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.category, (map.get(p.category) || 0) + p.stockQty * p.price);
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({
        name: CATEGORY_MAP.get(cat as CategoryId)?.label.split(' ')[0] || cat,
        value: Math.round(value),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [products]);

  const hiddenBarcodesSet = useMemo(
    () => new Set((settings.hiddenBarcodes || []).map((b) => String(b).trim())),
    [settings.hiddenBarcodes]
  );

  const removedProducts = useMemo(() => {
    const source = allProductsIncludingHidden || [];
    return source.filter((p) => hiddenBarcodesSet.has(p.barcode));
  }, [allProductsIncludingHidden, hiddenBarcodesSet]);

  const inventoryGroupSummaries = useMemo(
    () => computeInventoryGroupSummaries(stockFilter === 'removed' ? removedProducts : products),
    [products, removedProducts, stockFilter]
  );

  const activeGroupSummary = useMemo(
    () => inventoryGroupSummaries.find((s) => s.id === invGroup) || inventoryGroupSummaries[0],
    [inventoryGroupSummaries, invGroup]
  );

  const matchedProducts = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    const source = stockFilter === 'removed' ? removedProducts : products;
    return source.filter((p) => {
      if (invGroup !== 'all' && getInventoryGroupForProduct(p) !== invGroup) return false;
      if (stockFilter === 'low' && !(p.stockQty > 0 && p.stockQty <= 5)) return false;
      if (stockFilter === 'out' && p.stockQty !== 0) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q);
    });
  }, [products, removedProducts, invSearch, invGroup, stockFilter]);

  const filteredProducts = useMemo(
    () => matchedProducts.slice(0, invLimit),
    [matchedProducts, invLimit]
  );

  useEffect(() => {
    if (!editingProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingProduct(null);
        setCreatingProduct(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingProduct]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === 'returns') {
        return ['return_requested', 'return_approved', 'refund_initiated', 'refunded'].includes(o.status);
      }
      if (orderFilter === 'pending') {
        return ['placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(o.status);
      }
      if (orderFilter === 'delivered') return o.status === 'delivered';
      return true;
    });
  }, [orders, orderFilter]);

  // SEPARATE ADMIN LOGIN GATE (Completely isolated from Customer storefront, unified silk theme)
  if (!isAdmin) {
    return (
      <div className="relative min-h-screen bg-[#FAF7F2] dark:bg-[#100608] flex flex-col items-center justify-center p-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#DFB15B]/16 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 w-96 h-96 rounded-full bg-[#6E1020]/14 blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: SILK_EASE }}
          className="relative w-full max-w-md overflow-hidden bg-white dark:bg-[#1B0C0F] border border-[#C4933F]/40 rounded-[28px] shadow-[0_24px_60px_-20px_rgba(43,7,14,0.3)] p-8 space-y-6"
        >
          <div
            aria-hidden="true"
            className="silk-sheen-sweep pointer-events-none absolute -inset-y-10 -left-1/3 w-1/3 -skew-x-[20deg] bg-gradient-to-r from-transparent via-[#DFB15B]/18 to-transparent"
          />

          <div className="relative z-10 text-center space-y-3">
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt="DEVITEX Admin"
              className="w-14 h-14 mx-auto object-contain rounded-full border border-[#DFB15B]/60 p-1 bg-[#FAF7F2]"
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6E1020]/10 dark:bg-[#DFB15B]/15 border border-[#C4933F]/35 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E1020] dark:text-[#DFB15B]">
              <Crown className="w-3.5 h-3.5 text-[#C4933F] fill-[#DFB15B]/30" />
              Admin Portal
            </div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#1A0D10] dark:text-[#FAF5EE]">
              {settings.storeName} Control Desk
            </h1>
            <p className="text-xs text-[#6C5A5E] dark:text-[#C7B3B6] leading-relaxed">
              This portal is restricted to verified store administrators. Customer accounts cannot access purchase costs, POS billing, or inventory controls.
            </p>
          </div>

          {user && (
            <div className="relative z-10 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-[#DFB15B]/45 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <p>
                Signed in as customer account <strong>{user.email}</strong>. Sign out and log in with the Admin Google ID.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="underline font-semibold cursor-pointer"
              >
                Sign out current account
              </button>
            </div>
          )}

          <div className="relative z-10 space-y-2.5">
            <button
              type="button"
              onClick={onSignIn}
              className="btn-silk-shimmer w-full py-3 rounded-full bg-gradient-to-r from-[#7C1425] to-[#5E0D1B] hover:from-[#8E182C] hover:to-[#6E1020] text-white text-sm font-semibold border border-[#E0B764]/65 shadow-md transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              Sign in with Admin Google ID
            </button>
            <button
              type="button"
              onClick={onExitPortal}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full border border-[#EAE1D6] dark:border-[#3D2227] text-xs font-medium text-[#5A4549] dark:text-[#E5D5D7] hover:bg-[#FAF7F2] dark:hover:bg-[#2A1318] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Customer Storefront
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const cleanBarcode = editingProduct.barcode.trim();
    if (!cleanBarcode || !editingProduct.name.trim()) {
      onNotify('Barcode and product name are required.', 'error');
      return;
    }
    const variants = editingProduct.colorVariants || [];
    const effectiveStockQty =
      variants.length > 0
        ? getEffectiveProductStock({ stockQty: editingProduct.stockQty, colorVariants: variants })
        : Math.max(0, Math.floor(Number(editingProduct.stockQty) || 0));
    const canHaveSizes = supportsProductSizes(editingProduct.category);
    const cleanedSizes = canHaveSizes ? normalizeSizes(editingProduct.sizes) : [];
    const cleanedVariants = normalizeColorVariants(variants).map((cv) => {
      if (!canHaveSizes) {
        const { sizes: _omit, ...rest } = cv;
        void _omit;
        return rest;
      }
      return cv;
    });
    const saved: Product = {
      ...editingProduct,
      barcode: cleanBarcode,
      id: `prod_${cleanBarcode}`,
      stockQty: effectiveStockQty,
      colorVariants: cleanedVariants.length > 0 ? cleanedVariants : undefined,
      sizes: cleanedSizes.length > 0 ? cleanedSizes : undefined,
      isOverride: true,
    };
    const prevSettings = settings;
    const currentHidden = new Set(settings.hiddenBarcodes || []);
    const wasHidden = currentHidden.has(saved.barcode);
    let nextSettings: StoreSettings | null = null;
    if (!saved.active && !wasHidden) {
      currentHidden.add(saved.barcode);
      nextSettings = { ...settings, hiddenBarcodes: Array.from(currentHidden) };
    } else if (saved.active && wasHidden) {
      currentHidden.delete(saved.barcode);
      nextSettings = { ...settings, hiddenBarcodes: Array.from(currentHidden) };
    }

    // Optimistic update so UI responds instantaneously
    onProductSaved(saved);
    if (nextSettings) onSettingsSaved(nextSettings);
    setEditingProduct(null);
    setCreatingProduct(false);

    try {
      await Promise.all([
        saveProductToFirestore(saved),
        nextSettings ? saveStoreSettings(nextSettings).catch(() => {}) : Promise.resolve(),
      ]);
      if (user) {
        createStockLog({
          barcode: saved.barcode,
          productName: saved.name,
          changeType: creatingProduct ? 'in' : 'adjust',
          delta: saved.stockQty,
          newQty: saved.stockQty,
          note: creatingProduct ? 'New SKU added' : 'Manual admin edit',
          adminId: user.uid,
        }).catch(() => {});
      }
      onNotify(`Saved ${saved.name} — live on website.`, 'success');
    } catch {
      if (nextSettings) onSettingsSaved(prevSettings);
      onNotify('Failed to save product.', 'error');
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    const prevSettings = settings;
    const deactivated: Product = { ...p, active: false, isOverride: true };
    const nextHidden = Array.from(new Set([...(settings.hiddenBarcodes || []), p.barcode]));
    const nextSettings: StoreSettings = { ...settings, hiddenBarcodes: nextHidden };

    // Optimistic removal so product disappears instantly from Admin & Storefront
    onSettingsSaved(nextSettings);
    onProductSaved(deactivated);
    setConfirmDeleteBarcode(null);

    try {
      await Promise.all([
        saveProductToFirestore(deactivated).catch(() => {}),
        saveStoreSettings(nextSettings),
      ]);
      onNotify(`Removed ${p.name} (${p.barcode}) — live on website.`, 'info');
    } catch {
      onSettingsSaved(prevSettings);
      onProductSaved({ ...p, active: true, isOverride: p.isOverride });
      onNotify('Could not remove product.', 'error');
    }
  };

  const handleRestoreProduct = async (p: Product) => {
    const prevSettings = settings;
    const restored: Product = { ...p, active: true, isOverride: true };
    const nextHidden = (settings.hiddenBarcodes || []).filter((b) => b !== p.barcode);
    const nextSettings: StoreSettings = { ...settings, hiddenBarcodes: nextHidden };

    // Optimistic restore so product reappears instantly
    onSettingsSaved(nextSettings);
    onProductSaved(restored);

    try {
      await Promise.all([
        saveProductToFirestore(restored),
        saveStoreSettings(nextSettings),
      ]);
      onNotify(`Restored ${p.name} (${p.barcode}) — live on website.`, 'success');
    } catch {
      onSettingsSaved(prevSettings);
      onProductSaved({ ...p, active: false, isOverride: true });
      onNotify('Could not restore product.', 'error');
    }
  };

  const handleQuickStockAdjust = async (p: Product, delta: number) => {
    if (!user) return;
    const newQty = Math.max(0, p.stockQty + delta);
    const updated = { ...p, stockQty: newQty, isOverride: true };
    try {
      await saveProductToFirestore(updated);
      await createStockLog({
        barcode: p.barcode,
        productName: p.name,
        changeType: delta >= 0 ? 'in' : 'out',
        delta,
        newQty,
        note: `Quick stock ${delta >= 0 ? 'in' : 'out'}`,
        adminId: user.uid,
      });
      onProductSaved(updated);
      setStockLogs((prev) => [
        {
          id: `local_${Date.now()}`,
          barcode: p.barcode,
          productName: p.name,
          changeType: delta >= 0 ? 'in' : 'out',
          delta,
          newQty,
          note: `Quick stock ${delta >= 0 ? 'in' : 'out'}`,
          adminId: user.uid,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      onNotify(`${p.barcode} stock updated to ${newQty}.`, 'success');
    } catch {
      onNotify('Could not adjust stock.', 'error');
    }
  };

  const handleOrderStatusChange = async (
    order: OrderRecord,
    status: OrderStatus,
    options?: {
      note?: string;
      paymentStatus?: OrderRecord['paymentStatus'];
      courierPartner?: string;
      trackingNumber?: string;
    }
  ) => {
    const draft = courierDrafts[order.id];
    const partner = options?.courierPartner ?? draft?.partner ?? order.courierPartner ?? '';
    const tracking = options?.trackingNumber ?? draft?.tracking ?? order.trackingNumber ?? '';
    const note = options?.note || ORDER_STATUS_NOTES[status];
    const nextPayStatus =
      options?.paymentStatus ||
      (status === 'refunded'
        ? 'refunded'
        : status === 'delivered'
        ? 'paid'
        : order.paymentStatus);
    try {
      await updateOrderStatusInFirestore(order, status, note, nextPayStatus, partner, tracking);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status,
                trackingNote: note,
                paymentStatus: nextPayStatus,
                courierPartner: partner,
                trackingNumber: tracking,
              }
            : o
        )
      );
      const paymentChanged = Boolean(options?.paymentStatus && options.paymentStatus !== order.paymentStatus && status === order.status);
      onNotify(
        paymentChanged
          ? `Payment for ${order.orderNumber} updated to ${formatPaymentVerificationLabel(nextPayStatus)}.`
          : `Order ${order.orderNumber} updated to ${ORDER_STATUS_LABELS[status]}.`,
        'success'
      );
    } catch {
      onNotify('Could not update order status.', 'error');
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 32);
    if (clean.length < 3) {
      onNotify('Coupon code must be at least 3 letters/numbers.', 'error');
      return;
    }
    try {
      await saveCouponToFirestore({
        id: `coupon_${clean.toLowerCase()}`,
        code: clean,
        type: newCouponType,
        value: Number(newCouponValue) || 10,
        minOrder: Number(newCouponMin) || 0,
        description: newCouponDesc.trim(),
        active: true,
      });
      setNewCouponCode('');
      setNewCouponDesc('');
      onCouponsChanged();
      onNotify(`Coupon ${clean} saved.`, 'success');
    } catch {
      onNotify('Could not save coupon. Check your admin access and try again.', 'error');
    }
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    if (deletingCouponId) return;
    setDeletingCouponId(coupon.id);
    try {
      await deleteCouponFromFirestore(coupon.id);
      onCouponDeleted?.(coupon.id);
      onCouponsChanged();
      onNotify(`Deleted coupon ${coupon.code}.`, 'success');
    } catch {
      onNotify(`Could not delete coupon ${coupon.code}. Please confirm admin access.`, 'error');
    } finally {
      setDeletingCouponId(null);
    }
  };

  const handleSeedStarterCoupons = async () => {
    if (seedingCoupons) return;
    setSeedingCoupons(true);
    try {
      await Promise.all(DEFAULT_COUPONS.map((c) => saveCouponToFirestore(c)));
      onCouponsChanged();
      onNotify('Starter coupons added to your store.', 'success');
    } catch {
      onNotify('Could not add starter coupons.', 'error');
    } finally {
      setSeedingCoupons(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThreadId || !replyText.trim() || !user) return;
    try {
      await sendChatMessage({
        threadId: activeThreadId,
        senderId: user.uid,
        senderName: 'DEVITEX Support',
        senderRole: 'admin',
        text: replyText.trim(),
      });
      setReplyText('');
    } catch {
      onNotify('Could not send reply. Please try again.', 'error');
    }
  };

  const handleToggleThreadStatus = async (thread: ChatThread) => {
    const nextStatus = thread.status === 'resolved' ? 'open' : 'resolved';
    try {
      await updateChatThreadStatus(thread.id, nextStatus);
      onNotify(
        nextStatus === 'resolved'
          ? `Marked chat with ${thread.userName} as resolved.`
          : `Reopened chat with ${thread.userName}.`,
        'success'
      );
    } catch {
      onNotify('Could not update chat status.', 'error');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'salesReport', label: 'Sales Details', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'pos', label: 'POS Billing', icon: <ReceiptText className="w-4 h-4" /> },
    { id: 'inventory', label: 'Inventory', icon: <Package className="w-4 h-4" /> },
    { id: 'promo', label: 'Promo Showcase', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'import', label: 'CSV Import', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'stockLogs', label: 'Stock History', icon: <History className="w-4 h-4" /> },
    { id: 'orders', label: `Orders & Invoices (${orders.length})`, icon: <ShoppingBag className="w-4 h-4" /> },
    {
      id: 'returns',
      label: `Return Orders (${orders.filter((o) => ['return_requested', 'return_approved', 'refund_initiated', 'refunded'].includes(o.status) || Boolean(o.returnReason)).length})`,
      icon: <RotateCcw className="w-4 h-4" />,
    },
    { id: 'finance', label: 'Profit Details', icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Reviews & Enquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'chats', label: `Live Chat (${threads.length})`, icon: <Send className="w-4 h-4" /> },
    { id: 'access', label: 'Admin Access', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const activeTitle = navItems.find((n) => n.id === subTab)?.label || 'Admin Studio';

  return (
    <div className="h-screen overflow-hidden bg-[#FAF7F2] dark:bg-[#100608] flex text-[#1A0D10] dark:text-[#FAF5EE]">
      {/* Mobile Sidebar Backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-[#140407]/60 backdrop-blur-[2px] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Dedicated Maroon Admin Sidebar (fixed height, scrolls independently) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-full bg-gradient-to-b from-[#23070D] via-[#1B0509] to-[#120306] border-r border-[#C4933F]/25 text-[#FAF5EE] flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:shrink-0 overflow-hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#C4933F]/20">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt={settings.storeName}
              className="w-8 h-8 rounded-full object-contain bg-white/95 p-0.5 border border-[#DFB15B]/70"
            />
            <div>
              <p className="font-display text-base font-bold tracking-[0.12em] leading-none text-white">
                {settings.storeName.toUpperCase()}
              </p>
              <p className="inline-flex items-center gap-1 text-[9px] text-[#E8C882] uppercase tracking-[0.2em] mt-1 font-semibold">
                <Crown className="w-2.5 h-2.5 text-[#DFB15B] fill-[#DFB15B]/30" />
                Admin Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-full text-[#E5D2C6] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 p-3 space-y-1 overflow-y-auto text-xs font-medium">
          {navItems.map((item) => {
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`relative w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-full transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#26070C] font-semibold'
                    : 'text-[#EBDCD4]/82 hover:text-[#FDECC4] hover:bg-white/8'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="adminActiveTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#C4933F]/20 space-y-1.5 text-xs">
          <button
            type="button"
            onClick={onExitPortal}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-full text-[#EBDCD4]/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#DFB15B]" />
            Customer Storefront
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-full text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out Admin
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace (ONLY inner main area scrolls) */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        {/* Floating Glass Maroon-Gold Top Header Pill matching StoreGlassNavbar */}
        <header className="shrink-0 z-30 px-3 sm:px-6 pt-3 pb-1">
          <div className="mx-auto flex items-center justify-between gap-3 rounded-full px-4 sm:px-5 py-2.5 bg-[#2B0A10]/94 backdrop-blur-xl border border-[#D4A44D]/45 text-white shadow-[0_14px_38px_-14px_rgba(24,4,8,0.5)]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden w-9 h-9 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#E8C882] leading-none">
                  Virudhunagar Hub · Live
                </p>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-white truncate leading-tight">
                  {activeTitle}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onExitPortal}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Storefront
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4 text-[#F3D186]" /> : <Moon className="w-4 h-4" />}
              </button>
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#DFB15B]/35 text-[11px] text-[#F5EDE8] font-mono-num">
                <span className="truncate max-w-[180px]">{user?.email}</span>
                {adminAccess?.isAdmin && (
                  <span className="font-sans text-[9px] font-bold uppercase tracking-wider text-[#F0CA7B]">
                    · {adminAccess.isOwner ? 'Owner' : 'Co-Admin'}
                  </span>
                )}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8 w-full">
          <div className="max-w-[1440px] mx-auto space-y-6 pb-8">
          <SilkPageBanner
            eyebrow={`${settings.storeName} · Showroom Control`}
            title={activeTitle}
            subtitle="Same heritage maroon & gold command desk synced live with your storefront inventory, orders, invoices, and Virudhunagar dispatch hub."
            badgeText={loadingAdmin ? 'Syncing…' : 'Live Sync'}
          />

          <AnimatePresence mode="wait">
          <motion.div
            key={subTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
            className="space-y-6"
          >

          {/* ANALYTICS */}
          {subTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C4933F]/60 shadow-[0_10px_28px_-20px_rgba(43,7,14,0.28)]">
                  <p className="text-xs text-[#6C5A5E] dark:text-[#C7B3B6]">Online Order Revenue</p>
                  <p className="font-mono-num text-2xl font-semibold mt-1 text-[#6E1020] dark:text-[#F0CA7B]">{formatINR(salesAnalytics.totalRevenue)}</p>
                  <p className="text-[11px] text-[#7A6367] dark:text-[#BFA9AD] mt-1 tabular-nums">{salesAnalytics.orderCount} active orders</p>
                </div>
                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C4933F]/60 shadow-[0_10px_28px_-20px_rgba(43,7,14,0.28)]">
                  <p className="text-xs text-[#6C5A5E] dark:text-[#C7B3B6]">POS Counter Bills</p>
                  <p className="font-mono-num text-2xl font-semibold mt-1 text-[#6E1020] dark:text-[#F0CA7B]">
                    {formatINR(posBills.reduce((s, b) => s + b.total, 0))}
                  </p>
                  <p className="text-[11px] text-[#7A6367] dark:text-[#BFA9AD] mt-1 tabular-nums">{posBills.length} bills generated</p>
                </div>
                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C4933F]/60 shadow-[0_10px_28px_-20px_rgba(43,7,14,0.28)]">
                  <p className="text-xs text-[#6C5A5E] dark:text-[#C7B3B6]">Catalog Stock Value</p>
                  <p className="font-mono-num text-2xl font-semibold mt-1 text-[#6E1020] dark:text-[#F0CA7B]">{formatINR(invStats.inventoryValue)}</p>
                  <p className="text-[11px] text-[#7A6367] dark:text-[#BFA9AD] mt-1 tabular-nums">
                    {invStats.totalUnits.toLocaleString('en-IN')} units · {invStats.totalSkus} SKUs
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C4933F]/60 shadow-[0_10px_28px_-20px_rgba(43,7,14,0.28)]">
                  <p className="text-xs text-[#6C5A5E] dark:text-[#C7B3B6]">Restock Alerts</p>
                  <p className="font-mono-num text-2xl font-semibold mt-1 text-[#C4933F] dark:text-[#DFB15B]">
                    {invStats.lowStockCount + invStats.outOfStockCount}
                  </p>
                  <p className="text-[11px] text-[#7A6367] dark:text-[#BFA9AD] mt-1 tabular-nums">
                    {invStats.lowStockCount} low · {invStats.outOfStockCount} out
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-4 transition-colors hover:border-[#C4933F]/50">
                  <h2 className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF5EE]">Inventory Value by Collection (₹ INR)</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={inventoryCategoryChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e8dfd3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {inventoryCategoryChart.map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-4 transition-colors hover:border-[#C4933F]/50">
                  <h2 className="font-display text-lg font-semibold text-[#1A0D10] dark:text-[#FAF5EE]">Customer Behavior Events</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={behaviorChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e8dfd3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#6E1020" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DAILY & MONTHLY SALES DETAILS */}
          {subTab === 'salesReport' && (
            <AdminSalesReportPanel
              orders={orders}
              posBills={posBills}
              adminCosts={adminCosts}
              expenses={expenses}
              settings={settings}
              onNotify={onNotify}
            />
          )}

          {/* POS BILLING */}
          {subTab === 'pos' && user && (
            <AdminPosPanel
              products={products}
              posBills={posBills}
              settings={settings}
              adminUid={user.uid}
              onProductUpdated={onProductSaved}
              onBillCreated={(bill) => setPosBills((prev) => [bill, ...prev])}
              onOpenReceipt={onOpenPosReceipt}
              onNotify={onNotify}
            />
          )}

          {/* INVENTORY */}
          {subTab === 'inventory' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="search"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Search barcode or name…"
                    className="px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#1B0C0F] border border-[#EAE1D6] dark:border-[#3B2228] w-64"
                  />
                  <div className="inline-flex p-1 bg-[#F3ECE2] dark:bg-[#1B0C0F] rounded-lg text-xs">
                    {(['all', 'low', 'out', 'removed'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setStockFilter(f)}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          stockFilter === f
                            ? 'bg-white dark:bg-[#2E1A1E] text-[#1B0C0F] dark:text-[#FAF7F2] shadow-sm'
                            : 'text-[#544045] dark:text-[#B8A2A6]'
                        }`}
                      >
                        {f === 'all'
                          ? 'All SKUs'
                          : f === 'low'
                          ? 'Low Stock'
                          : f === 'out'
                          ? 'Out of Stock'
                          : `Removed (${removedProducts.length})`}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCreatingProduct(true);
                    setEditingProduct({
                      id: '',
                      barcode: '',
                      name: '',
                      category: 'silk-pattu',
                      price: 0,
                      mrp: 0,
                      stockQty: 1,
                      unit: 'unit',
                      description: '',
                      featured: false,
                      isNewArrival: true,
                      isBestSeller: false,
                      active: true,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>

              {/* Category-wise Inventory Tabs (Saree, Top, Kurta/Kurti, Blouse, Innerwear, etc.) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {inventoryGroupSummaries.map((g) => {
                    const active = invGroup === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setInvGroup(g.id);
                          setInvLimit(100);
                        }}
                        className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-[#6E1020] dark:bg-[#9E2438] text-white border-[#6E1020] dark:border-[#9E2438] shadow-sm'
                            : 'bg-white dark:bg-[#1B0C0F] text-[#3B2228] dark:text-[#D8C8B8] border-[#EAE1D6] dark:border-[#2E1A1E] hover:border-[#6E1020]/50'
                        }`}
                      >
                        <span>{g.shortLabel}</span>
                        <span
                          className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-md ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#6C5A5E] dark:text-[#B8A2A6]'
                          }`}
                        >
                          {g.skuCount}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeGroupSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="px-4 py-3 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
                      <p className="text-[11px] text-[#6C5A5E]">{activeGroupSummary.label} SKUs</p>
                      <p className="font-mono-num text-lg font-semibold">{activeGroupSummary.skuCount}</p>
                    </div>
                    <div className="px-4 py-3 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
                      <p className="text-[11px] text-[#6C5A5E]">Total Units</p>
                      <p className="font-mono-num text-lg font-semibold">
                        {activeGroupSummary.totalUnits.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="px-4 py-3 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
                      <p className="text-[11px] text-[#6C5A5E]">Stock Value</p>
                      <p className="font-mono-num text-lg font-semibold">{formatINR(activeGroupSummary.stockValue)}</p>
                    </div>
                    <div className="px-4 py-3 rounded-xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
                      <p className="text-[11px] text-[#6C5A5E]">Low / Out Alerts</p>
                      <p className="font-mono-num text-lg font-semibold text-amber-600">
                        {activeGroupSummary.lowStockCount} / {activeGroupSummary.outOfStockCount}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF7F2] dark:bg-[#100608] border-b border-[#EAE1D6] dark:border-[#2E1A1E] text-xs text-[#6C5A5E]">
                    <tr>
                      <th className="py-3 px-4 font-medium w-16">Photo</th>
                      <th className="py-3 px-4 font-medium">Barcode</th>
                      <th className="py-3 px-4 font-medium">Product</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium text-right">Sale Price</th>
                      <th className="py-3 px-4 font-medium text-right">Qty</th>
                      <th className="py-3 px-4 font-medium text-right">Quick Stock / Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE2] dark:divide-[#2E1A1E]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF7F2]/70 dark:hover:bg-[#2E1A1E]/40">
                        <td className="py-2 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setCreatingProduct(false);
                              setEditingProduct({ ...p });
                            }}
                            title="Click to edit & change product photo"
                            className="block w-12 h-9 rounded-md overflow-hidden border border-[#EAE1D6] dark:border-[#3B2228] cursor-pointer hover:ring-2 hover:ring-[#6E1020]/50 transition"
                          >
                            <ProductVisual product={p} className="w-full h-full" />
                          </button>
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-xs text-[#6C5A5E]">{p.barcode}</td>
                        <td className="py-2.5 px-4 font-medium">
                          <p>{p.name}</p>
                          {p.colorVariants && p.colorVariants.length > 0 && (
                            <div className="flex items-center gap-1 mt-1 flex-wrap">
                              {p.colorVariants.slice(0, 6).map((cv) => {
                                const avail = isColorVariantAvailable(cv);
                                return (
                                  <span
                                    key={cv.name}
                                    title={`${cv.name}: ${avail ? `${cv.stockQty} left` : 'Not Available'}`}
                                    className={`w-3 h-3 rounded-full border border-black/20 ${avail ? '' : 'opacity-35 ring-1 ring-rose-400'}`}
                                    style={{ backgroundColor: cv.hex }}
                                  />
                                );
                              })}
                              <span className="text-[10px] text-[#6C5A5E] font-mono-num">
                                {p.colorVariants.length} colors
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#6E1020] dark:text-[#DFB15B] font-medium mb-0.5">
                            {INVENTORY_GROUPS.find((g) => g.id === getInventoryGroupForProduct(p))?.shortLabel}
                          </span>
                          <p className="text-[11px] text-[#6C5A5E]">{CATEGORY_MAP.get(p.category)?.label}</p>
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-right">{formatINR(p.price)}</td>
                        <td className={`py-2.5 px-4 font-mono-num text-right font-medium ${p.stockQty === 0 ? 'text-rose-600' : p.stockQty <= 5 ? 'text-amber-600' : ''}`}>
                          {p.stockQty}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2 text-xs">
                          {stockFilter === 'removed' ? (
                            <button
                              type="button"
                              onClick={() => handleRestoreProduct(p)}
                              className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Restore
                            </button>
                          ) : confirmDeleteBarcode === p.barcode ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                className="font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                              >
                                Confirm Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBarcode(null)}
                                className="text-[#6C5A5E] hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button type="button" onClick={() => handleQuickStockAdjust(p, 5)} className="text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer">+5</button>
                              <button type="button" onClick={() => handleQuickStockAdjust(p, -1)} className="text-amber-700 dark:text-amber-400 hover:underline cursor-pointer">-1</button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCreatingProduct(false);
                                  setEditingProduct({ ...p });
                                }}
                                className="font-medium text-[#6E1020] dark:text-[#DFB15B] hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteBarcode(p.barcode)}
                                aria-label={`Delete ${p.name}`}
                                className="font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer inline-flex items-center gap-0.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {matchedProducts.length > invLimit && (
                  <div className="p-4 border-t border-[#F3ECE2] dark:border-[#2E1A1E] flex items-center justify-between gap-3 text-xs bg-[#FAF7F2]/60 dark:bg-[#100608]/60">
                    <span className="text-[#6C5A5E] tabular-nums">
                      Showing {filteredProducts.length} of {matchedProducts.length} products
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setInvLimit((n) => n + 100)}
                        className="px-3 py-1.5 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] font-medium cursor-pointer"
                      >
                        Load 100 More
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvLimit(matchedProducts.length)}
                        className="px-3 py-1.5 rounded-lg bg-[#6E1020] dark:bg-[#9E2438] text-white dark:text-white font-medium cursor-pointer"
                      >
                        Show All ({matchedProducts.length})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HERO PROMO SHOWCASE */}
          {subTab === 'promo' && (
            <AdminPromoPanel
              promoSlides={promoSlides}
              settings={settings}
              products={products}
              defaultHeroImage={HERO_IMAGE}
              onSlidesChanged={(next) => {
                setPromoSlides(next);
                onPromoSlidesChanged?.(next);
              }}
              onSettingsSaved={onSettingsSaved}
              onNotify={onNotify}
            />
          )}

          {/* CSV IMPORT */}
          {subTab === 'import' && (
            <AdminCsvImportPanel
              products={products}
              onImported={(saved) => saved.forEach(onProductSaved)}
              onNotify={onNotify}
            />
          )}

          {/* STOCK HISTORY */}
          {subTab === 'stockLogs' && <AdminStockLogsPanel logs={stockLogs} />}

          {/* ORDERS & INVOICES */}
          {subTab === 'orders' && (
            <AdminOrdersReturnsPanel
              mode="orders"
              orders={orders}
              customers={customers}
              posBillsCount={posBills.length}
              settings={settings}
              onUpdateOrder={handleOrderStatusChange}
              onDeleteOrder={async (order) => {
                try {
                  await deleteOrderFromFirestore(order.id);
                  setOrders((prev) => prev.filter((o) => o.id !== order.id));
                  onNotify(`Deleted order ${order.orderNumber}.`, 'success');
                } catch {
                  onNotify('Could not delete order.', 'error');
                }
              }}
              onEraseAllOrdersAndInvoices={async () => {
                try {
                  const res = await eraseAllOrdersAndInvoicesFromFirestore();
                  setOrders([]);
                  setPosBills([]);
                  try {
                    localStorage.removeItem('devitex_guest_orders_v1');
                    localStorage.removeItem('devitex_guest_orders_v2');
                  } catch {}
                  onNotify(
                    `Erased ${res.deletedOrders} order(s) and ${res.deletedBills} showroom bill(s). Store is now completely fresh!`,
                    'success'
                  );
                } catch {
                  onNotify('Could not erase orders & invoices. Confirm you are signed in as Admin.', 'error');
                }
              }}
              onOpenInvoice={onOpenInvoice}
              onNotify={onNotify}
            />
          )}

          {/* RETURN ORDERS */}
          {subTab === 'returns' && (
            <AdminOrdersReturnsPanel
              mode="returns"
              orders={orders}
              customers={customers}
              posBillsCount={posBills.length}
              settings={settings}
              onUpdateOrder={handleOrderStatusChange}
              onDeleteOrder={async (order) => {
                try {
                  await deleteOrderFromFirestore(order.id);
                  setOrders((prev) => prev.filter((o) => o.id !== order.id));
                  onNotify(`Deleted return order ${order.orderNumber}.`, 'success');
                } catch {
                  onNotify('Could not delete return order.', 'error');
                }
              }}
              onOpenInvoice={onOpenInvoice}
              onNotify={onNotify}
            />
          )}

          {/* PROFIT DETAILS (MRP vs PRICE) */}
          {subTab === 'finance' && user && (
            <AdminFinancePanel
              products={products}
              settings={settings}
              expenses={expenses}
              adminUid={user.uid}
              onExpenseAdded={(exp) => setExpenses((prev) => [exp, ...prev])}
              onExpenseDeleted={(id) => setExpenses((prev) => prev.filter((e) => e.id !== id))}
              onNotify={onNotify}
            />
          )}

          {/* COUPONS */}
          {subTab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddCoupon}
                className="p-5 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] space-y-3 h-fit"
              >
                <h2 className="text-sm font-semibold">Create Coupon</h2>
                <input
                  required
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. PONGAL15)"
                  className="w-full px-3 py-2 text-sm font-mono-num uppercase rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <PremiumSelect<'percent' | 'flat'>
                    value={newCouponType}
                    onChange={(val) => setNewCouponType(val)}
                    ariaLabel="Coupon discount type"
                    fullWidth
                    options={[
                      { value: 'percent', label: '% Off' },
                      { value: 'flat', label: 'Flat ₹ Off' },
                    ]}
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    placeholder="Value"
                    className="px-3 py-2 text-sm font-mono-num rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  required
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(e.target.value)}
                  placeholder="Min order (₹)"
                  className="w-full px-3 py-2 text-sm font-mono-num rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                />
                <input
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                />
                <button type="submit" className="w-full py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white dark:text-white text-xs font-medium cursor-pointer">
                  Save Coupon
                </button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                {coupons.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-[#D8C8B8] dark:border-[#3B2228] bg-white dark:bg-[#1B0C0F] text-center space-y-3">
                    <Tag className="w-6 h-6 text-[#B8A2A6] mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#1B0C0F] dark:text-[#FAF7F2]">
                        No active coupons yet
                      </p>
                      <p className="text-xs text-[#6C5A5E]">
                        Create a custom coupon on the left, or load starter offers anytime.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={seedingCoupons}
                      onClick={handleSeedStarterCoupons}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D8C8B8] dark:border-[#3B2228] bg-[#FAF7F2] dark:bg-[#2E1A1E] hover:border-[#6E1020] text-xs font-medium cursor-pointer disabled:opacity-50"
                    >
                      {seedingCoupons ? 'Loading…' : 'Load Starter Coupons'}
                    </button>
                  </div>
                ) : (
                  coupons.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-mono-num text-sm font-semibold">{c.code}</p>
                        <p className="text-xs text-[#6C5A5E]">
                          {c.type === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} flat off`} · Min order {formatINR(c.minOrder)}
                        </p>
                        {c.description && <p className="text-xs text-[#544045] dark:text-[#B8A2A6] mt-0.5">{c.description}</p>}
                      </div>
                      <button
                        type="button"
                        disabled={deletingCouponId === c.id}
                        onClick={() => handleDeleteCoupon(c)}
                        aria-label={`Delete coupon ${c.code}`}
                        title={`Delete coupon ${c.code}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-transparent text-[#B8A2A6] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-200 dark:hover:border-rose-900 cursor-pointer disabled:opacity-40 transition-colors text-xs font-medium"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{deletingCouponId === c.id ? 'Deleting…' : 'Delete'}</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {subTab === 'customers' && (
            <AdminCustomersPanel
              customers={customers}
              orders={orders}
              reviews={reviews}
              currentAdminUid={user?.uid}
              actorIsOwner={Boolean(adminAccess?.isOwner)}
              ownerEmail={currentOwnerEmail}
              onCustomerUpdated={(upd) =>
                setCustomers((prev) => prev.map((c) => (c.userId === upd.userId ? upd : c)))
              }
              onOpenInvoice={onOpenInvoice}
              onNotify={onNotify}
            />
          )}

          {/* ENQUIRIES & REVIEWS */}
          {subTab === 'enquiries' && (
            <AdminEnquiriesReviewsPanel
              enquiries={enquiries}
              newsletterCount={newsletterCount}
              reviews={reviews}
              supportTickets={supportTickets}
              onReviewUpdated={(upd) => setReviews((prev) => prev.map((r) => (r.id === upd.id ? upd : r)))}
              onTicketUpdated={(upd) =>
                setSupportTickets((prev) => prev.map((t) => (t.id === upd.id ? upd : t)))
              }
              onNotify={onNotify}
            />
          )}

          {/* LIVE SUPPORT CHATS */}
          {subTab === 'chats' && (() => {
            const activeThread = threads.find((t) => t.id === activeThreadId) || null;
            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[420px]">
                <div className="rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] divide-y divide-[#F3ECE2] dark:divide-[#2E1A1E] overflow-y-auto max-h-[500px]">
                  {threads.length === 0 ? (
                    <p className="p-6 text-xs text-[#6C5A5E] text-center">No customer chat threads yet.</p>
                  ) : (
                    threads.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setActiveThreadId(th.id);
                          if (th.unreadByAdmin) void markChatThreadRead(th.id);
                        }}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          activeThreadId === th.id
                            ? 'bg-[#FAF5EE] dark:bg-[#2E1A1E]/70'
                            : 'hover:bg-[#FAF7F2] dark:hover:bg-[#2E1A1E]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium truncate text-[#1B0C0F] dark:text-[#FAF7F2]">
                            {th.userName}
                          </span>
                          {th.unreadByAdmin ? (
                            <span className="text-[11px] font-semibold text-[#6E1020] dark:text-[#DFB15B] shrink-0">
                              New
                            </span>
                          ) : th.status === 'resolved' ? (
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0">
                              Resolved
                            </span>
                          ) : null}
                        </div>
                        {th.userEmail && (
                          <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6] truncate">{th.userEmail}</p>
                        )}
                        <p className="text-xs text-[#544045] dark:text-[#D8C8B8] truncate mt-1">{th.lastMessage}</p>
                      </button>
                    ))
                  )}
                </div>

                <div className="md:col-span-2 rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] flex flex-col overflow-hidden">
                  {activeThread && (
                    <div className="px-4 py-3 border-b border-[#EAE1D6] dark:border-[#2E1A1E] bg-[#FAF7F2] dark:bg-[#100608]/60 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B0C0F] dark:text-[#FAF7F2] truncate">
                          {activeThread.userName}
                        </p>
                        <p className="text-[11px] text-[#6C5A5E] dark:text-[#B8A2A6] truncate">
                          {activeThread.userEmail || 'Customer account'} ·{' '}
                          {activeThread.status === 'resolved' ? 'Resolved' : 'Open'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleThreadStatus(activeThread)}
                        className="px-3.5 py-1.5 rounded-full border border-[#D8C8B8] dark:border-[#3B2228] text-xs font-medium text-[#1B0C0F] dark:text-[#FAF7F2] hover:border-[#6E1020] hover:text-[#6E1020] dark:hover:text-[#DFB15B] transition-colors cursor-pointer"
                      >
                        {activeThread.status === 'resolved' ? 'Reopen Chat' : 'Mark Resolved'}
                      </button>
                    </div>
                  )}

                  <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-80 min-h-[260px]">
                    {!activeThread ? (
                      <p className="text-xs text-[#6C5A5E] text-center py-12">
                        Select a customer conversation from the left to read and reply.
                      </p>
                    ) : threadMessages.length === 0 ? (
                      <p className="text-xs text-[#6C5A5E] text-center py-12">
                        No messages in this conversation yet.
                      </p>
                    ) : (
                      threadMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`max-w-[80%] p-3 rounded-xl text-xs break-words ${
                            m.senderRole === 'admin'
                              ? 'ml-auto bg-[#6E1020] dark:bg-[#9E2438] text-white'
                              : 'bg-[#F3ECE2] dark:bg-[#2E1A1E] text-[#2E1A1E] dark:text-[#FAF7F2]'
                          }`}
                        >
                          <p className="font-medium text-[10px] opacity-75 mb-0.5">{m.senderName}</p>
                          <p>{m.text}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendReply} className="p-3 border-t border-[#EAE1D6] dark:border-[#2E1A1E] flex gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type support reply…"
                      aria-label="Admin support reply"
                      className="flex-1 px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                    />
                    <button
                      type="submit"
                      disabled={!activeThreadId || !replyText.trim()}
                      className="px-4 py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </form>
                </div>
              </div>
            );
          })()}

          {/* ADMIN ACCESS & OWNERSHIP TRANSFER */}
          {subTab === 'access' && user && (
            <AdminAccessPanel
              user={user}
              adminAccess={
                adminAccess || {
                  isAdmin,
                  isOwner: false,
                  role: isAdmin ? 'admin' : 'customer',
                  isBootstrapOwner: false,
                }
              }
              onOwnershipTransferred={(newOwnerEmail) => {
                if (onOwnershipTransferred) {
                  onOwnershipTransferred(newOwnerEmail);
                } else {
                  onExitPortal();
                }
              }}
              onNotify={onNotify}
            />
          )}

          {/* SETTINGS */}
          {subTab === 'settings' && (
            <AdminSettingsPanel
              settings={settings}
              onSettingsSaved={onSettingsSaved}
              onNotify={onNotify}
            />
          )}
          </motion.div>
          </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Add / Edit Product Modal (opens right over current scroll position) */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-product-modal-title"
          onClick={() => {
            setEditingProduct(null);
            setCreatingProduct(false);
          }}
          className="fixed inset-0 z-50 bg-[#100608]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[#EAE1D6] dark:border-[#2E1A1E] bg-white dark:bg-[#1B0C0F] shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-[#EAE1D6] dark:border-[#2E1A1E] flex items-center justify-between gap-3">
              <div>
                <h2 id="edit-product-modal-title" className="font-display text-xl font-semibold">
                  {creatingProduct ? 'Add New Product' : `Edit Product · ${editingProduct.barcode}`}
                </h2>
                <p className="text-xs text-[#6C5A5E]">
                  Update details, pricing, stock, or upload a fresh product photo.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close edit product dialog"
                onClick={() => {
                  setEditingProduct(null);
                  setCreatingProduct(false);
                }}
                className="p-2 rounded-lg text-[#6C5A5E] hover:bg-[#F3ECE2] dark:hover:bg-[#2E1A1E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <AdminImageUploadField
                label="Product Photo"
                value={editingProduct.imageUrl || ''}
                onChange={(nextUrl) => setEditingProduct({ ...editingProduct, imageUrl: nextUrl })}
                sizeHint="Recommended: 800 × 600 px (4:3)"
                maxWidth={800}
                maxHeight={600}
                aspectClass="aspect-[4/3]"
                onError={(msg) => onNotify(msg, 'error')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Barcode *</span>
                  <input
                    required
                    disabled={!creatingProduct}
                    value={editingProduct.barcode}
                    onChange={(e) => setEditingProduct({ ...editingProduct, barcode: e.target.value })}
                    placeholder="e.g. 5472"
                    className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] disabled:opacity-60"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Category *</span>
                  <PremiumSelect<CategoryId>
                    value={editingProduct.category}
                    onChange={(val) => setEditingProduct({ ...editingProduct, category: val })}
                    ariaLabel="Product category"
                    fullWidth
                    options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
                  />
                </label>

                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Product Name *</span>
                  <input
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    placeholder="Product Name"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Sale Price (₹) *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">MRP (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.mrp || 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, mrp: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">
                    Stock Quantity *{' '}
                    {editingProduct.colorVariants && editingProduct.colorVariants.length > 0 && (
                      <span className="text-[10px] text-[#6E1020] dark:text-[#DFB15B]">(auto-synced from colors)</span>
                    )}
                  </span>
                  <input
                    type="number"
                    min={0}
                    required
                    readOnly={Boolean(editingProduct.colorVariants && editingProduct.colorVariants.length > 0)}
                    value={editingProduct.stockQty}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stockQty: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono-num text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228] read-only:opacity-75"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Unit</span>
                  <input
                    value={editingProduct.unit || 'unit'}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    placeholder="unit / piece / mtr"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </label>

                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[#544045] dark:text-[#B8A2A6]">Description</span>
                  <textarea
                    rows={2}
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    placeholder="Fabric details, border, blouse piece, care notes…"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#100608] border border-[#EAE1D6] dark:border-[#3B2228]"
                  />
                </label>
              </div>

              <AdminColorVariantsEditor
                category={editingProduct.category}
                variants={editingProduct.colorVariants || []}
                productSizes={editingProduct.sizes || []}
                onProductSizesChange={(nextSizes) =>
                  setEditingProduct({
                    ...editingProduct,
                    sizes: nextSizes.length > 0 ? nextSizes : undefined,
                  })
                }
                onChange={(nextVariants) => {
                  const syncedStock =
                    nextVariants.length > 0
                      ? getEffectiveProductStock({
                          stockQty: editingProduct.stockQty,
                          colorVariants: nextVariants,
                        })
                      : editingProduct.stockQty;
                  setEditingProduct({
                    ...editingProduct,
                    colorVariants: nextVariants,
                    stockQty: syncedStock,
                  });
                }}
                onNotify={onNotify}
              />

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs pt-2 border-t border-[#F3ECE2] dark:border-[#2E1A1E]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" className="accent-[#6E1020]" checked={Boolean(editingProduct.featured)} onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })} />Featured</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" className="accent-[#6E1020]" checked={Boolean(editingProduct.isNewArrival)} onChange={(e) => setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })} />New Arrival</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" className="accent-[#6E1020]" checked={Boolean(editingProduct.isBestSeller)} onChange={(e) => setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })} />Best Seller</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" className="accent-[#6E1020]" checked={editingProduct.active} onChange={(e) => setEditingProduct({ ...editingProduct, active: e.target.checked })} />Active (visible in store)</label>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAF7F2] dark:bg-[#100608] border-t border-[#EAE1D6] dark:border-[#2E1A1E] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setCreatingProduct(false);
                }}
                className="px-4 py-2 rounded-lg border border-[#D8C8B8] dark:border-[#3B2228] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#6E1020] dark:bg-[#9E2438] hover:bg-[#520B17] dark:hover:bg-[#B83349] text-white dark:text-white text-xs font-medium cursor-pointer"
              >
                {creatingProduct ? 'Create Product' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
