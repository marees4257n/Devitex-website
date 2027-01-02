import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
} from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export const SILK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SPRING_CRISP = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.72,
};

export const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 290,
  damping: 28,
  mass: 0.9,
};

/**
 * Slim top scroll-progress rail driven smoothly by Framer Motion spring physics.
 */
export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] origin-left z-[90] pointer-events-none bg-gradient-to-r from-[#1D4ED8] via-[#60A5FA] to-[#1D4ED8]"
    />
  );
}

/**
 * Subtle drifting ambient silk light backdrop for the campaign hero.
 */
export function AmbientSilkBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden -z-0">
      <div className="silk-orb-a absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#3B82F6]/[0.08] dark:bg-[#3B82F6]/[0.14] blur-3xl" />
      <div className="silk-orb-b absolute top-1/3 -right-28 w-[380px] h-[380px] rounded-full bg-[#60A5FA]/[0.07] dark:bg-[#1D4ED8]/[0.14] blur-3xl" />
    </div>
  );
}

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Smooth silk-drape reveal when scrolling sections into view.
 * Uses `amount: 'some'` so tall mobile sections never remain hidden.
 */
interface KineticWordsProps {
  text: string;
  className?: string;
  delay?: number;
}

export function KineticWords({ text, className, delay = 0 }: KineticWordsProps) {
  return (
    <span className={className} aria-label={text}>
      {text.split(/(\s+)/).map((part, index) =>
        part.trim() ? (
          <motion.span
            key={`${part}-${index}`}
            aria-hidden="true"
            initial={{ opacity: 0, y: '0.72em', rotateX: -72 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.62, delay: delay + index * 0.045, ease: SILK_EASE }}
            className="kinetic-word inline-block origin-bottom will-change-transform"
          >
            {part}
          </motion.span>
        ) : (
          <span key={`${part}-${index}`} aria-hidden="true">{part}</span>
        )
      )}
    </span>
  );
}

export function RevealOnScroll({
  children,
  className,
  delay = 0,
  y = 22,
}: RevealOnScrollProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.56, delay, ease: SILK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  format?: (n: number) => string;
  className?: string;
}

/**
 * Smoothly rolls numbers up on first view or when updated.
 */
export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  format,
  className,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const [display, setDisplay] = useState(value);
  const prevValueRef = useRef(0);

  useEffect(() => {
    if (!inView) return;
    const from = prevValueRef.current;
    const to = Number.isFinite(value) ? value : 0;
    if (from === to) {
      setDisplay(to);
      return;
    }
    const durationMs = 680;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (to - from) * eased);
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevValueRef.current = to;
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, inView]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {format ? format(display) : display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

/**
 * Animated checkmark SVG draw for order placed confirmations.
 */
export function AnimatedCheckmark({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <div className={`relative mx-auto flex items-center justify-center ${className}`}>
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.6, opacity: 0.8 }}
        animate={{ scale: 1.55, opacity: 0 }}
        transition={{ duration: 0.9, ease: SILK_EASE }}
        className="absolute inset-0 rounded-full border-2 border-emerald-400"
      />
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={SPRING_CRISP}
        className="w-full h-full rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center"
      >
        <svg viewBox="0 0 48 48" className="w-9 h-9" fill="none">
          <motion.circle
            cx="24"
            cy="24"
            r="20"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.52, ease: SILK_EASE }}
          />
          <motion.path
            d="M15 24.5L21.5 31L33.5 18"
            stroke="#059669"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.42, delay: 0.34, ease: SILK_EASE }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

interface AnimatedToastProps {
  toast: { message: string; tone: 'info' | 'success' | 'error' } | null;
  positionClass?: string;
  adminStyle?: boolean;
}

/**
 * Spring-animated toast notification banner with semantic icon.
 */
export function AnimatedToast({
  toast,
  positionClass = 'bottom-5 left-5',
  adminStyle = false,
}: AnimatedToastProps) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={`${toast.tone}-${toast.message}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={SPRING_CRISP}
          className={`fixed ${positionClass} z-[80] max-w-[90vw] inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold shadow-[0_16px_34px_-12px_rgba(15,23,42,0.34)] border backdrop-blur-md ${
            adminStyle
              ? toast.tone === 'success'
                ? 'bg-emerald-700/95 text-white border-emerald-500/80'
                : toast.tone === 'error'
                ? 'bg-rose-700/95 text-white border-rose-500/80'
                : 'bg-[#0F172A]/95 text-[#F8FAFC] border-[#334155]'
              : toast.tone === 'success'
              ? 'bg-emerald-700/95 text-white border-emerald-500/80'
              : toast.tone === 'error'
              ? 'bg-rose-700/95 text-white border-rose-500/80'
              : 'bg-[#0F172A]/95 dark:bg-[#F8FAFC]/95 text-[#F8FAFC] dark:text-[#0F172A] border-[#CBD5E1]/40'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Info className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
