import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, Package, RotateCcw, Sparkles } from 'lucide-react';
import { COURIER_BAG_IMAGE } from '../data/pdfCatalog';
import { SILK_EASE, SPRING_CRISP } from './MotionPrimitives';

export interface FlyToBagRequest {
  sourceEl: HTMLElement | null;
  imageUrl?: string;
  label?: string;
  accentColor?: string;
}

export interface HeartBlastRequest {
  x: number;
  y: number;
}

interface ActionFXContextValue {
  triggerFlyToBag: (req: FlyToBagRequest) => void;
  triggerHeartBlast: (req: HeartBlastRequest) => void;
}

const noopFX: ActionFXContextValue = {
  triggerFlyToBag: () => {},
  triggerHeartBlast: () => {},
};

const ActionFXContext = createContext<ActionFXContextValue>(noopFX);

export function useActionFX() {
  return useContext(ActionFXContext);
}

interface ActiveParcel {
  id: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  imageUrl?: string;
  label?: string;
  accentColor: string;
}

interface ActiveBagImpact {
  id: number;
  x: number;
  y: number;
}

interface ActiveHeartBlast {
  id: number;
  x: number;
  y: number;
}

const HEART_PARTICLES = [
  { angle: 0, dist: 74, size: 17, color: '#E11D48', delay: 0 },
  { angle: 28, dist: 56, size: 12, color: '#F43F5E', delay: 0.02 },
  { angle: 56, dist: 82, size: 18, color: '#FB7185', delay: 0.01 },
  { angle: 90, dist: 68, size: 14, color: '#E11D48', delay: 0.03 },
  { angle: 122, dist: 84, size: 19, color: '#F43F5E', delay: 0 },
  { angle: 152, dist: 58, size: 13, color: '#FDA4AF', delay: 0.04 },
  { angle: 184, dist: 76, size: 16, color: '#E11D48', delay: 0.01 },
  { angle: 214, dist: 60, size: 13, color: '#FB7185', delay: 0.02 },
  { angle: 244, dist: 82, size: 18, color: '#F43F5E', delay: 0 },
  { angle: 274, dist: 70, size: 15, color: '#E11D48', delay: 0.03 },
  { angle: 302, dist: 84, size: 18, color: '#FB7185', delay: 0.01 },
  { angle: 332, dist: 58, size: 12, color: '#FDA4AF', delay: 0.04 },
];

const SPARK_DOTS = [
  { angle: 18, dist: 92, color: '#FBBF24' },
  { angle: 76, dist: 96, color: '#FDA4AF' },
  { angle: 140, dist: 94, color: '#FBBF24' },
  { angle: 202, dist: 96, color: '#FB7185' },
  { angle: 260, dist: 94, color: '#FBBF24' },
  { angle: 318, dist: 96, color: '#FDA4AF' },
];

export function ActionFXProvider({ children }: { children: React.ReactNode }) {
  const [parcels, setParcels] = useState<ActiveParcel[]>([]);
  const [impacts, setImpacts] = useState<ActiveBagImpact[]>([]);
  const [blasts, setBlasts] = useState<ActiveHeartBlast[]>([]);
  const idCounterRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const triggerFlyToBag = useCallback(
    ({ sourceEl, imageUrl, label, accentColor }: FlyToBagRequest) => {
      if (typeof window === 'undefined') return;
      const bagBtn = document.getElementById('header-bag-btn');
      const bagRect = bagBtn?.getBoundingClientRect();
      const endX = bagRect ? bagRect.left + bagRect.width / 2 : window.innerWidth - 96;
      const endY = bagRect ? bagRect.top + bagRect.height / 2 : 34;

      const srcRect = sourceEl?.getBoundingClientRect();
      const startX = srcRect ? srcRect.left + srcRect.width / 2 : window.innerWidth / 2;
      const startY = srcRect ? srcRect.top + srcRect.height / 2 : window.innerHeight * 0.55;

      // Stage the big courier bag near the viewport center-ish above the clicked item before flying
      const stageX = Math.max(120, Math.min(window.innerWidth - 120, startX * 0.45 + window.innerWidth * 0.55 * 0.55));
      const stageY = Math.max(150, Math.min(window.innerHeight - 160, startY * 0.5 + window.innerHeight * 0.48 * 0.5));
      const ctrlX = (stageX + endX) / 2 + (stageX < endX ? -60 : 60);
      const ctrlY = Math.min(stageY, endY) - 90;

      const id = idCounterRef.current++;
      setParcels((prev) => [
        ...prev.slice(-3),
        {
          id,
          startX: stageX,
          startY: stageY,
          ctrlX,
          ctrlY,
          endX,
          endY,
          imageUrl,
          label,
          accentColor: accentColor || '#1D4ED8',
        },
      ]);

      // Fire bag catch bump & sparkle impact right when the courier bag lands
      schedule(() => {
        setParcels((prev) => prev.filter((p) => p.id !== id));
        const impactId = idCounterRef.current++;
        setImpacts((prev) => [...prev.slice(-3), { id: impactId, x: endX, y: endY }]);

        window.dispatchEvent(new CustomEvent('devitex:bag-catch'));

        schedule(() => {
          setImpacts((prev) => prev.filter((im) => im.id !== impactId));
        }, 720);
      }, 1520);
    },
    [schedule]
  );

  const triggerHeartBlast = useCallback(
    ({ x, y }: HeartBlastRequest) => {
      if (typeof window === 'undefined') return;
      const id = idCounterRef.current++;
      setBlasts((prev) => [...prev.slice(-4), { id, x, y }]);
      schedule(() => {
        setBlasts((prev) => prev.filter((b) => b.id !== id));
      }, 1050);
    },
    [schedule]
  );

  const value = useMemo(
    () => ({ triggerFlyToBag, triggerHeartBlast }),
    [triggerFlyToBag, triggerHeartBlast]
  );

  return (
    <ActionFXContext.Provider value={value}>
      {children}

      {/* Fixed pointer-events-none global FX layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
      >
        {/* Flying Large DEVITEX Courier Bags */}
        <AnimatePresence>
          {parcels.map((p) => {
            const halfW = 84;
            const halfH = 92;
            return (
              <motion.div
                key={p.id}
                initial={{
                  x: p.startX - halfW,
                  y: p.startY - halfH + 36,
                  scale: 0.42,
                  opacity: 0,
                  rotate: -10,
                }}
                animate={{
                  x: [
                    p.startX - halfW,
                    p.startX - halfW,
                    p.startX - halfW,
                    p.ctrlX - halfW,
                    p.endX - halfW,
                  ],
                  y: [
                    p.startY - halfH + 28,
                    p.startY - halfH,
                    p.startY - halfH - 10,
                    p.ctrlY - halfH,
                    p.endY - halfH,
                  ],
                  scale: [0.55, 1.06, 1.02, 0.56, 0.16],
                  opacity: [0, 1, 1, 1, 0.9],
                  rotate: [-8, 0, -2, 8, -4],
                }}
                exit={{ opacity: 0, scale: 0.12 }}
                transition={{
                  duration: 1.52,
                  times: [0, 0.22, 0.52, 0.78, 1],
                  ease: SILK_EASE,
                }}
                className="fixed top-0 left-0 w-[168px] h-[184px] flex items-center justify-center will-change-transform"
              >
                {/* Soft radial aura behind courier parcel */}
                <span className="absolute inset-1 rounded-[32px] bg-[#2563EB]/28 blur-2xl -z-10" />

                {/* Large realistic royal-blue & gold zari courier bag */}
                <div className="relative w-[152px] h-[168px] rounded-[24px] overflow-hidden bg-white border-2 border-amber-300/90 shadow-[0_28px_56px_-12px_rgba(29,78,216,0.58)] flex flex-col items-center justify-center">
                  <img
                    src={COURIER_BAG_IMAGE}
                    alt=""
                    className="w-full h-full object-cover scale-[1.06]"
                  />

                  {/* Product photo tucking cleanly into the courier bag */}
                  <motion.div
                    initial={{ y: -56, scale: 0.95, opacity: 1, rotate: -6 }}
                    animate={{
                      y: [-56, -6, 12],
                      scale: [0.95, 0.88, 0.58],
                      opacity: [1, 1, 0],
                      rotate: [-6, 2, 0],
                    }}
                    transition={{
                      duration: 0.58,
                      delay: 0.16,
                      times: [0, 0.55, 1],
                      ease: SILK_EASE,
                    }}
                    className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-16 rounded-xl overflow-hidden bg-white border-2 border-white shadow-xl"
                  >
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#EFF6FF] flex items-center justify-center">
                        <Package className="w-7 h-7 text-[#1D4ED8]" />
                      </div>
                    )}
                  </motion.div>

                  {/* Gold zari tape flash sealing across the bag */}
                  <motion.span
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: [0, 1, 0.9] }}
                    transition={{ duration: 0.28, delay: 0.42, ease: SILK_EASE }}
                    className="absolute inset-x-0 top-[21%] h-3 bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)] origin-center"
                  />

                  {/* Crisp DEVITEX Packed badge */}
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.4, 1.12, 1], opacity: 1 }}
                    transition={{ duration: 0.34, delay: 0.48, ease: SILK_EASE }}
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0F172A]/90 text-amber-200 border border-amber-300/60 shadow-lg whitespace-nowrap"
                  >
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-[9px] font-bold tracking-[0.14em] uppercase">
                      DEVITEX PACKED
                    </span>
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Bag Arrival Impact Burst */}
        <AnimatePresence>
          {impacts.map((im) => (
            <div
              key={im.id}
              className="fixed top-0 left-0 will-change-transform"
              style={{ transform: `translate3d(${im.x}px, ${im.y}px, 0)` }}
            >
              <motion.span
                initial={{ scale: 0.4, opacity: 0.9 }}
                animate={{ scale: 2.3, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: SILK_EASE }}
                className="block -ml-5 -mt-5 w-10 h-10 rounded-full border-2 border-[#60A5FA]"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const tx = Math.cos(rad) * 34;
                const ty = Math.sin(rad) * 26;
                return (
                  <motion.span
                    key={deg}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
                    transition={{ duration: 0.52, ease: SILK_EASE }}
                    className={`block absolute top-0 left-0 -ml-1 -mt-1 w-2 h-2 rounded-full ${
                      deg % 120 === 0 ? 'bg-amber-400' : 'bg-[#60A5FA]'
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </AnimatePresence>

        {/* Wishlist Heart Blast Particle Explosions */}
        <AnimatePresence>
          {blasts.map((b) => (
            <div
              key={b.id}
              className="fixed top-0 left-0 will-change-transform"
              style={{ transform: `translate3d(${b.x}px, ${b.y}px, 0)` }}
            >
              {/* Expanding double crimson shockwave rings */}
              <motion.span
                initial={{ scale: 0.35, opacity: 1 }}
                animate={{ scale: 2.8, opacity: 0 }}
                transition={{ duration: 0.68, ease: SILK_EASE }}
                className="block absolute -left-6 -top-6 w-12 h-12 rounded-full border-2 border-rose-500"
              />
              <motion.span
                initial={{ scale: 0.5, opacity: 0.8 }}
                animate={{ scale: 3.4, opacity: 0 }}
                transition={{ duration: 0.82, delay: 0.08, ease: SILK_EASE }}
                className="block absolute -left-6 -top-6 w-12 h-12 rounded-full border-2 border-pink-400"
              />

              {/* Radial exploding mini hearts */}
              {HEART_PARTICLES.map((pt, idx) => {
                const rad = (pt.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * pt.dist;
                const ty = Math.sin(rad) * pt.dist - 16;
                return (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, scale: 0.25, opacity: 1, rotate: 0 }}
                    animate={{
                      x: tx,
                      y: ty,
                      scale: [1.3, 1.05, 0],
                      opacity: [1, 1, 0.9, 0],
                      rotate: idx % 2 === 0 ? 32 : -32,
                    }}
                    transition={{
                      duration: 0.9,
                      times: [0, 0.45, 0.78, 1],
                      delay: pt.delay,
                      ease: SILK_EASE,
                    }}
                    className="block absolute"
                    style={{
                      left: -pt.size / 2,
                      top: -pt.size / 2,
                      color: pt.color,
                    }}
                  >
                    <Heart
                      style={{ width: pt.size, height: pt.size }}
                      className="fill-current drop-shadow-md"
                    />
                  </motion.span>
                );
              })}

              {/* Golden & blush shimmer sparks */}
              {SPARK_DOTS.map((sp, idx) => {
                const rad = (sp.angle * Math.PI) / 180;
                return (
                  <motion.span
                    key={`sp-${idx}`}
                    initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
                    animate={{
                      x: Math.cos(rad) * sp.dist,
                      y: Math.sin(rad) * sp.dist - 18,
                      scale: 0,
                      opacity: [1, 1, 0],
                    }}
                    transition={{ duration: 0.78, ease: SILK_EASE }}
                    className="block absolute -left-1.5 -top-1.5 w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: sp.color }}
                  />
                );
              })}
            </div>
          ))}
        </AnimatePresence>
      </div>
    </ActionFXContext.Provider>
  );
}

interface OrderPackIntoBagAnimationProps {
  itemImageUrl?: string;
  itemCount?: number;
  orderNumber?: string;
}

/**
 * Full cinematic "Order Packs -> Seals with Ribbon -> Drops into DEVITEX Bag -> Checkmark Burst" sequence.
 */
export function OrderPackIntoBagAnimation({
  itemImageUrl,
  itemCount = 1,
  orderNumber,
}: OrderPackIntoBagAnimationProps) {
  const [playKey, setPlayKey] = useState(0);

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        key={playKey}
        className="relative w-44 h-36 flex items-end justify-center select-none overflow-hidden"
      >
        {/* Subtle radial glow behind bag */}
        <motion.div
          aria-hidden="true"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.5, 1.15, 1], opacity: [0, 0.7, 0.45] }}
          transition={{ duration: 0.9, delay: 0.85, ease: SILK_EASE }}
          className="absolute bottom-2 w-28 h-28 rounded-full bg-emerald-400/20 dark:bg-emerald-500/20 blur-xl"
        />

        {/* Step 1 & 2: Folded silk parcel drops from above, seals with gold ribbon, then enters the bag */}
        <motion.div
          initial={{ y: -90, scale: 0.75, opacity: 0, rotate: -6 }}
          animate={{
            y: [-86, -42, -42, 16],
            scale: [0.85, 1.05, 0.92, 0.62],
            opacity: [0, 1, 1, 0],
            rotate: [-6, 0, 0, 4],
          }}
          transition={{
            duration: 1.32,
            times: [0, 0.34, 0.66, 1],
            ease: SILK_EASE,
          }}
          className="absolute top-1 z-10 w-16 h-16 rounded-xl bg-white dark:bg-[#1E293B] border-2 border-[#1D4ED8] shadow-lg overflow-hidden flex items-center justify-center"
        >
          {itemImageUrl ? (
            <img
              src={itemImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Package className="w-7 h-7 text-[#1D4ED8] dark:text-[#60A5FA]" />
          )}
          {/* Vertical royal-blue packing tape */}
          <motion.span
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.25, delay: 0.42, ease: SILK_EASE }}
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-[#1D4ED8]/85 origin-center"
          />
          {/* Horizontal gold silk ribbon */}
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.25, delay: 0.54, ease: SILK_EASE }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 bg-amber-400/95 origin-center"
          />
        </motion.div>

        {/* Step 3: DEVITEX Shopping Bag catches the packed parcel with a spring bounce */}
        <motion.div
          initial={{ y: 18, opacity: 0, scale: 0.9 }}
          animate={{
            y: [18, 0, 0, 7, -3, 0],
            opacity: [0, 1, 1, 1, 1, 1],
            scale: [0.9, 1, 1, 1.07, 0.98, 1],
          }}
          transition={{
            duration: 1.75,
            times: [0, 0.22, 0.68, 0.8, 0.9, 1],
            ease: SILK_EASE,
          }}
          className="relative z-20 flex flex-col items-center pb-2"
        >
          {/* Bag handles */}
          <svg viewBox="0 0 88 26" className="w-16 h-5 -mb-1.5" fill="none">
            <path
              d="M24 26V13C24 6.9 33 2 44 2C55 2 64 6.9 64 13V26"
              stroke="#1D4ED8"
              strokeWidth="4.5"
              strokeLinecap="round"
              className="dark:stroke-[#60A5FA]"
            />
          </svg>
          {/* Bag body */}
          <div className="relative w-24 h-20 rounded-b-2xl rounded-t-md bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] dark:from-[#2563EB] dark:to-[#1E40AF] shadow-[0_16px_30px_-10px_rgba(29,78,216,0.55)] border border-[#93C5FD]/40 flex flex-col items-center justify-center overflow-hidden">
            <span className="text-[9px] font-bold tracking-[0.22em] text-blue-100/90 uppercase">
              DEVITEX
            </span>
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1.25, ...SPRING_CRISP }}
              className="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-500 text-white shadow-md"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <motion.path
                  d="M5 12.5L9.5 17L19 7.5"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.38, delay: 1.32, ease: SILK_EASE }}
                />
              </svg>
            </motion.span>
            {itemCount > 1 && (
              <span className="absolute top-1.5 right-2 text-[9px] font-mono-num font-semibold text-blue-100">
                ×{itemCount}
              </span>
            )}
          </div>
        </motion.div>

        {/* Celebration sparkles popping around the packed bag */}
        {[
          { x: -50, y: -62, delay: 1.26, color: 'text-amber-400' },
          { x: 50, y: -58, delay: 1.3, color: 'text-[#60A5FA]' },
          { x: -38, y: -88, delay: 1.36, color: 'text-emerald-400' },
          { x: 42, y: -84, delay: 1.34, color: 'text-amber-400' },
        ].map((sp, i) => (
          <motion.span
            key={i}
            initial={{ x: 0, y: -24, scale: 0, opacity: 0 }}
            animate={{ x: sp.x, y: sp.y, scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 0.72, delay: sp.delay, ease: SILK_EASE }}
            className={`absolute bottom-8 z-30 ${sp.color}`}
          >
            <Sparkles className="w-4 h-4" />
          </motion.span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setPlayKey((k) => k + 1)}
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 border border-[#BFDBFE] dark:border-[#1E40AF] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/55 transition-colors cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" />
        <span>
          {orderNumber ? `Packed Order #${orderNumber} · Replay` : 'Replay Pack Animation'}
        </span>
      </button>
    </div>
  );
}

/**
 * Compact live parcel-into-bag strip shown when opening the Shopping Bag with items inside.
 */
export function BagPackPreviewStrip({
  itemCount,
  firstImageUrl,
}: {
  itemCount: number;
  firstImageUrl?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING_CRISP}
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#EFF6FF] via-[#F8FAFC] to-[#EFF6FF] dark:from-[#1E3A8A]/30 dark:via-[#020617] dark:to-[#1E3A8A]/25 border border-[#BFDBFE]/80 dark:border-[#1E40AF]/60"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
          <motion.div
            initial={{ y: -16, scale: 0.7, opacity: 0 }}
            animate={{ y: [-16, 0, -2, 0], scale: [0.7, 1, 1.05, 1], opacity: 1 }}
            transition={{ duration: 0.7, ease: SILK_EASE }}
            className="w-8 h-8 rounded-lg overflow-hidden border-2 border-[#1D4ED8] bg-white dark:bg-[#0F172A] shadow-sm relative"
          >
            {firstImageUrl ? (
              <img src={firstImageUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <Package className="w-4 h-4 m-auto mt-1.5 text-[#1D4ED8]" />
            )}
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-amber-400/90" />
          </motion.div>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} packed in your bag
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            Ready to fold, seal &amp; dispatch in Tamil Nadu
          </p>
        </div>
      </div>
      <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
    </motion.div>
  );
}
