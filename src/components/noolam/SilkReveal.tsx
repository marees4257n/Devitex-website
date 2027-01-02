import { motion } from 'framer-motion';
import { SILK_EASE } from '../MotionPrimitives';

/**
 * Full-bleed luxury silk saree curtain reveal + golden zari light sweep
 * layered directly over the Hero showroom photograph (pointer-events-none).
 */
export function SilkHeroRevealOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
    >
      {/* Sweeping deep maroon silk pallu curtain unfurling right-to-left off the showroom */}
      <motion.svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        initial={{ x: '0%', opacity: 0.92 }}
        animate={{ x: '112%', opacity: 0 }}
        transition={{ duration: 1.35, delay: 0.08, ease: SILK_EASE }}
        className="absolute inset-y-0 -left-[12%] w-[124%] h-full will-change-transform"
      >
        <defs>
          <linearGradient id="heroSilkWave" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1B0509" stopOpacity="0.96" />
            <stop offset="45%" stopColor="#4F0A17" stopOpacity="0.9" />
            <stop offset="82%" stopColor="#6E1020" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#9E2438" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="heroSilkZariCrest" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5DBA0" stopOpacity="0.3" />
            <stop offset="48%" stopColor="#DFB15B" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FAF1DC" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L1210,0 C1340,170 1120,330 1265,490 C1390,645 1140,765 1250,900 L0,900 Z"
          fill="url(#heroSilkWave)"
        />
        <path
          d="M1210,0 C1340,170 1120,330 1265,490 C1390,645 1140,765 1250,900"
          fill="none"
          stroke="url(#heroSilkZariCrest)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Diagonal warm gold silk shimmer passing across the showroom photograph */}
      <motion.div
        initial={{ x: '-45%', opacity: 0 }}
        animate={{ x: '135%', opacity: [0, 0.55, 0] }}
        transition={{ duration: 1.5, delay: 0.22, ease: SILK_EASE }}
        className="absolute -inset-y-12 left-0 w-[38%] -skew-x-[18deg] bg-gradient-to-r from-transparent via-[#F0CA7B]/28 to-transparent will-change-transform"
      />
    </div>
  );
}

/**
 * Reusable editorial maroon-and-temple-gold header strip so Home, Catalog,
 * Orders, Wishlist, and Admin views all share one cohesive luxury showroom look.
 */
interface SilkPageBannerProps {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle?: string;
  badgeText?: string;
  actions?: React.ReactNode;
  headingAs?: 'h1' | 'h2';
}

export function SilkPageBanner({
  eyebrow,
  title,
  accent,
  subtitle,
  badgeText,
  actions,
  headingAs = 'h1',
}: SilkPageBannerProps) {
  const HeadingTag = headingAs;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, ease: SILK_EASE }}
      className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2B070E] via-[#4D0B18] to-[#1D050A] border border-[#C4933F]/35 px-6 sm:px-10 py-8 sm:py-10 text-white shadow-[0_22px_50px_-24px_rgba(43,7,14,0.55)]"
    >
      {/* Subtle silk gold diagonal sheen sweep on reveal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="silk-sheen-sweep absolute -inset-y-8 -left-1/3 w-1/3 -skew-x-[20deg] bg-gradient-to-r from-transparent via-[#F0CA7B]/18 to-transparent" />
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#DFB15B]/12 blur-3xl" />
        <div className="absolute -bottom-20 -left-16 w-56 h-56 rounded-full bg-[#9E2438]/28 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E9C97E]">
              <span className="w-6 h-px bg-[#DFB15B]" aria-hidden="true" />
              <span>{eyebrow}</span>
            </p>
            {badgeText && (
              <span className="px-3 py-0.5 rounded-full bg-[#DFB15B]/20 border border-[#DFB15B]/45 text-[#FDECC4] text-[10px] font-semibold tracking-[0.12em] uppercase tabular-nums">
                {badgeText}
              </span>
            )}
          </div>
          <HeadingTag className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.06] text-white">
            {title}{' '}
            {accent && (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F0CA7B] via-[#DFB15B] to-[#C4933F]">
                {accent}
              </span>
            )}
          </HeadingTag>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#F2DFD5]/88 leading-relaxed max-w-xl">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </motion.div>
  );
}
