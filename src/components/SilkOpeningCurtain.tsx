import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SILK_EASE } from './MotionPrimitives';

/**
 * Full-screen cinematic silk saree opening wave.
 * Plays smoothly once on initial storefront load, gradually unveiling the
 * existing homepage & hero with zero text, logo, layout, or content additions.
 * Strictly pointer-events-none and skipped immediately under prefers-reduced-motion.
 */
export function SilkOpeningCurtain() {
  const [phase, setPhase] = useState<'flowing' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
    return 'flowing';
  });

  useEffect(() => {
    if (phase === 'done') return;
    // Total opening silk wave lasts ~1.62s — cinematic yet crisp and never sluggish
    const timer = window.setTimeout(() => {
      setPhase('done');
    }, 1680);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      data-testid="silk-opening-curtain"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[105] overflow-hidden"
    >
      {/* Subtle luminous veil dissolving right behind the flowing silk drape */}
      <motion.div
        initial={{ opacity: 0.72 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 1.05, delay: 0.42, ease: SILK_EASE }}
        className="absolute inset-0 bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF]/90 to-[#DBEAFE]/70 dark:from-[#020617] dark:via-[#0F172A]/95 dark:to-[#1E3A8A]/45"
      />

      {/* Back translucent cobalt pallu silk wave trailing gracefully */}
      <motion.svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        initial={{ x: '-4%', skewX: 0, opacity: 0.94 }}
        animate={{ x: '112%', skewX: -8, opacity: 0 }}
        transition={{ duration: 1.56, delay: 0.14, ease: SILK_EASE }}
        className="absolute inset-y-0 -left-[18%] w-[138%] h-full will-change-transform"
      >
        <defs>
          <linearGradient id="openingSilkPalluTrail" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#2563EB" stopOpacity="0.72" />
            <stop offset="86%" stopColor="#60A5FA" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="openingZariTrail" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L1290,0 C1385,155 1190,305 1315,460 C1430,615 1185,755 1295,900 L0,900 Z"
          fill="url(#openingSilkPalluTrail)"
        />
        <path
          d="M1290,0 C1385,155 1190,305 1315,460 C1430,615 1185,755 1295,900"
          fill="none"
          stroke="url(#openingZariTrail)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Primary deep midnight-royal silk saree wave sweeping smoothly left-to-right */}
      <motion.svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        initial={{ x: '-2%', skewX: 0 }}
        animate={{ x: '116%', skewX: -5 }}
        transition={{ duration: 1.42, delay: 0.04, ease: SILK_EASE }}
        className="absolute inset-y-0 -left-[16%] w-[134%] h-full will-change-transform"
      >
        <defs>
          <linearGradient id="openingSilkMain" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0B1224" />
            <stop offset="46%" stopColor="#1E3A8A" />
            <stop offset="78%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="openingSilkShadow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0B1224" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#0B1224" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="openingSilkFold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FEF3C7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="openingZariEdge" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.7" />
            <stop offset="35%" stopColor="#F59E0B" stopOpacity="0.98" />
            <stop offset="68%" stopColor="#FEF3C7" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0.78" />
          </linearGradient>
        </defs>
        {/* Lightweight vector shadow band ahead of the saree crest (avoids SVG filter rasterization) */}
        <path
          d="M1210,0 L1295,0 C1415,140 1195,285 1335,445 C1470,605 1210,745 1320,900 L1235,900 Z"
          fill="url(#openingSilkShadow)"
        />
        <path
          d="M0,0 L1220,0 C1340,140 1120,285 1260,445 C1395,605 1135,745 1245,900 L0,900 Z"
          fill="url(#openingSilkMain)"
        />
        {/* Flowing soft silk pleat highlights inside the saree body */}
        <path
          d="M1040,0 C1160,145 940,290 1080,450 C1215,610 955,748 1065,900"
          fill="none"
          stroke="url(#openingSilkFold)"
          strokeWidth="44"
        />
        <path
          d="M840,0 C955,148 735,295 875,455 C1005,615 760,750 865,900"
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="62"
        />
        <path
          d="M610,0 C720,150 510,298 645,458 C780,618 535,752 635,900"
          fill="none"
          stroke="rgba(147,197,253,0.08)"
          strokeWidth="48"
        />
        {/* Shimmering double golden zari wave border along the flowing pallu crest */}
        <path
          d="M1220,0 C1340,140 1120,285 1260,445 C1395,605 1135,745 1245,900"
          fill="none"
          stroke="url(#openingZariEdge)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M1194,0 C1314,140 1094,285 1234,445 C1369,605 1109,745 1219,900"
          fill="none"
          stroke="rgba(254,243,199,0.62)"
          strokeWidth="2.5"
        />
      </motion.svg>

      {/* Soft diagonal golden shimmer light sweep gliding across the reveal */}
      <motion.div
        initial={{ x: '-35%', opacity: 0 }}
        animate={{ x: '135%', opacity: [0, 0.78, 0] }}
        transition={{ duration: 1.25, delay: 0.16, ease: SILK_EASE }}
        className="absolute -inset-y-12 left-0 w-[36%] skew-x-[-16deg] bg-gradient-to-r from-transparent via-amber-200/28 to-transparent will-change-transform"
      />
    </div>
  );
}
