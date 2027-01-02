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
import { computeBagFlightTrajectory } from '../utils/bagFlight';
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

/**
 * Fires the cart-pack-into-bag animation from anywhere in the storefront
 * (including sections rendered outside or parallel to product cards).
 */
export function emitFlyToBag(req: FlyToBagRequest) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<FlyToBagRequest>('devitex:fly-to-bag', { detail: req }));
}

interface ActiveParcel {
  id: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  peakScale: number;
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
  const lastFlyAtRef = useRef(0);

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
      const now = Date.now();
      if (now - lastFlyAtRef.current < 140) return;
      lastFlyAtRef.current = now;
      const bagBtn = document.getElementById('header-bag-btn');
      const bagRect = bagBtn?.getBoundingClientRect();
      const rawEndX = bagRect ? bagRect.left + bagRect.width / 2 : window.innerWidth - 88;
      const rawEndY = bagRect ? bagRect.top + bagRect.height / 2 : 32;

      const srcRect = sourceEl?.getBoundingClientRect();
      const rawStartX = srcRect ? srcRect.left + srcRect.width / 2 : window.innerWidth / 2;
      const rawStartY = srcRect ? srcRect.top + srcRect.height / 2 : window.innerHeight * 0.55;

      const { stageX, stageY, ctrlX, ctrlY, endX, endY, peakScale } = computeBagFlightTrajectory({
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        startX: rawStartX,
        startY: rawStartY,
        endX: rawEndX,
        endY: rawEndY,
      });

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
          peakScale,
          imageUrl,
          label,
          accentColor: accentColor || '#6E1020',
        },
      ]);

      // Fire bag catch bump & sparkle impact right when the packed bag lands on the navbar bag icon
      schedule(() => {
        setParcels((prev) => prev.filter((p) => p.id !== id));
        const impactId = idCounterRef.current++;
        setImpacts((prev) => [...prev.slice(-3), { id: impactId, x: endX, y: endY }]);

        window.dispatchEvent(new CustomEvent('devitex:bag-catch'));

        schedule(() => {
          setImpacts((prev) => prev.filter((im) => im.id !== impactId));
        }, 720);
      }, 1220);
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

  useEffect(() => {
    const onGlobalFly = (event: Event) => {
      const detail = (event as CustomEvent<FlyToBagRequest>).detail;
      if (detail) triggerFlyToBag(detail);
    };
    window.addEventListener('devitex:fly-to-bag', onGlobalFly);
    return () => window.removeEventListener('devitex:fly-to-bag', onGlobalFly);
  }, [triggerFlyToBag]);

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
        {/* Flying Cart-to-Bag DEVITEX Parcel */}
        <AnimatePresence>
          {parcels.map((p) => {
            const halfW = 72;
            const halfH = 80;
            return (
              <motion.div
                key={p.id}
                initial={{
                  x: p.startX - halfW,
                  y: p.startY - halfH + 28,
                  scale: 0.42 * p.peakScale,
                  opacity: 0,
                  rotate: -6,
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
                    p.startY - halfH - 8,
                    p.ctrlY - halfH,
                    p.endY - halfH,
                  ],
                  scale: [
                    0.46 * p.peakScale,
                    1.0 * p.peakScale,
                    0.96 * p.peakScale,
                    0.62 * p.peakScale,
                    0.18 * p.peakScale,
                  ],
                  opacity: [0, 1, 1, 0.94, 0.1],
                  rotate: [-5, 0, -2, 8, 12],
                }}
                exit={{ opacity: 0, scale: 0.12 }}
                transition={{
                  duration: 1.2,
                  times: [0, 0.2, 0.48, 0.76, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: 'center center' }}
                className="fixed top-0 left-0 w-[144px] h-[160px] flex items-center justify-center will-change-transform"
              >
                {/* Soft warm maroon/gold aura behind courier parcel */}
                <span className="absolute inset-1 rounded-[28px] bg-[#6E1020]/30 blur-xl -z-10" />

                {/* Compact DEVITEX shopping bag parcel */}
                <div className="relative w-[132px] h-[146px] rounded-[22px] overflow-hidden bg-white border-2 border-[#DFB15B] shadow-[0_24px_48px_-14px_rgba(43,7,14,0.52)] flex flex-col items-center justify-center">
                  <img
                    src={COURIER_BAG_IMAGE}
                    alt=""
                    className="w-full h-full object-cover scale-[1.06]"
                  />

                  {/* Product photo visibly dropping INTO the bag */}
                  <motion.div
                    initial={{ y: -64, scale: 1.0, opacity: 1, rotate: -10 }}
                    animate={{
                      y: [-64, -8, 18],
                      scale: [1.0, 0.86, 0.45],
                      opacity: [1, 1, 0],
                      rotate: [-10, 4, 0],
                    }}
                    transition={{
                      duration: 0.46,
                      delay: 0.08,
                      times: [0, 0.55, 1],
                      ease: SILK_EASE,
                    }}
                    className="absolute top-2 left-1/2 -translate-x-1/2 w-14 h-14 rounded-xl overflow-hidden bg-white border-2 border-[#F5DBA0] shadow-xl"
                  >
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#FAF5EE] flex items-center justify-center">
                        <Package className="w-6 h-6 text-[#6E1020]" />
                      </div>
                    )}
                  </motion.div>

                  {/* Gold zari seal tape flash across top of bag */}
                  <motion.span
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: [0, 1, 0.9] }}
                    transition={{ duration: 0.22, delay: 0.34, ease: SILK_EASE }}
                    className="absolute inset-x-0 top-[22%] h-2.5 bg-gradient-to-r from-[#DFB15B] via-[#FEF3C7] to-[#DFB15B] shadow-[0_0_14px_rgba(223,177,91,0.9)] origin-center"
                  />

                  {/* Crisp Added to Bag badge */}
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.4, 1.12, 1], opacity: 1 }}
                    transition={{ duration: 0.28, delay: 0.38, ease: SILK_EASE }}
                    className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2B070E]/92 text-[#FDECC4] border border-[#DFB15B]/70 shadow-lg whitespace-nowrap"
                  >
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-[8.5px] font-bold tracking-[0.14em] uppercase">
                      In Bag!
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
                className="block -ml-5 -mt-5 w-10 h-10 rounded-full border-2 border-[#DFB15B]"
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
                      deg % 120 === 0 ? 'bg-amber-400' : 'bg-[#DFB15B]'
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
          className="absolute top-1 z-10 w-16 h-16 rounded-xl bg-white dark:bg-[#1E293B] border-2 border-[#6E1020] shadow-lg overflow-hidden flex items-center justify-center"
        >
          {itemImageUrl ? (
            <img
              src={itemImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Package className="w-7 h-7 text-[#6E1020] dark:text-[#DFB15B]" />
          )}
          {/* Vertical royal-blue packing tape */}
          <motion.span
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.25, delay: 0.42, ease: SILK_EASE }}
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 bg-[#6E1020]/85 origin-center"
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
              stroke="#6E1020"
              strokeWidth="4.5"
              strokeLinecap="round"
              className="dark:stroke-[#DFB15B]"
            />
          </svg>
          {/* Bag body */}
          <div className="relative w-24 h-20 rounded-b-2xl rounded-t-md bg-gradient-to-br from-[#6E1020] to-[#3B0A13] dark:from-[#9E2438] dark:to-[#520B17] shadow-[0_16px_30px_-10px_rgba(29,78,216,0.55)] border border-[#C4933F]/40 flex flex-col items-center justify-center overflow-hidden">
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
          { x: 50, y: -58, delay: 1.3, color: 'text-[#DFB15B]' },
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
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-[#6E1020] dark:text-[#DFB15B] bg-[#FAF5EE] dark:bg-[#3B0A13]/35 border border-[#BFDBFE] dark:border-[#520B17] hover:bg-[#F5EEE6] dark:hover:bg-[#3B0A13]/55 transition-colors cursor-pointer"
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
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FAF5EE] via-[#F8FAFC] to-[#FAF5EE] dark:from-[#3B0A13]/30 dark:via-[#020617] dark:to-[#3B0A13]/25 border border-[#BFDBFE]/80 dark:border-[#520B17]/60"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
          <motion.div
            initial={{ y: -16, scale: 0.7, opacity: 0 }}
            animate={{ y: [-16, 0, -2, 0], scale: [0.7, 1, 1.05, 1], opacity: 1 }}
            transition={{ duration: 0.7, ease: SILK_EASE }}
            className="w-8 h-8 rounded-lg overflow-hidden border-2 border-[#6E1020] bg-white dark:bg-[#0F172A] shadow-sm relative"
          >
            {firstImageUrl ? (
              <img src={firstImageUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <Package className="w-4 h-4 m-auto mt-1.5 text-[#6E1020]" />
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
