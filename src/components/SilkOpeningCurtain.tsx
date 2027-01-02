import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SILK_EASE } from './MotionPrimitives';

/**
 * 4-stage cinematic logo + crimson-gold zari silk saree website reveal
 * matching frames 00:00–00:04 of the reference showcase:
 *   1) Crisp ivory canvas with a single wavy maroon silk thread drawing across center
 *   2) DEVITEX temple-scallop maroon & antique-gold crest logo blooms cleanly in center
 *   3) Draped crimson & gold brocade silk saree with curved zari border ribbon ("✦ DEVITEX")
 *      descends smoothly from the top, blanketing the entire screen in woven pleats & medallions
 *   4) Full saree veil lifts/sweeps cleanly away to unveil the live split-title Hero underneath
 * Strictly pointer-events-none, responsive on desktop & mobile, and plays on every fresh load.
 */
export function SilkOpeningCurtain() {
  const [runId, setRunId] = useState(0);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const handleReplay = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      setRunId((n) => n + 1);
      setVisible(true);
    };
    window.addEventListener('devitex:replay-reveal', handleReplay);
    return () => window.removeEventListener('devitex:replay-reveal', handleReplay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 3650);
    return () => window.clearTimeout(timer);
  }, [visible, runId]);

  if (!visible) return null;

  return (
    <div
      key={runId}
      data-testid="silk-opening-curtain"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[105] overflow-hidden"
    >
      {/* Clean ivory canvas that disappears once the full silk saree covers the viewport */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: [1, 1, 0] }}
        transition={{ duration: 2.55, times: [0, 0.88, 1], ease: 'easeOut' }}
        className="absolute inset-0 bg-[#FFFFFF] dark:bg-[#14060A]"
      />

      {/* STAGE 1 (0.00s–0.95s): Single wavy maroon silk thread drawing across the center */}
      <motion.svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        initial={{ opacity: 1 }}
        animate={{ opacity: [1, 1, 0] }}
        transition={{ duration: 0.98, times: [0, 0.68, 1], ease: SILK_EASE }}
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-36 sm:h-52"
      >
        {/* Subtle twin shadow filament */}
        <motion.path
          d="M-10,160 C230,162 410,48 635,148 C855,244 1030,52 1255,148 C1345,184 1400,162 1450,160"
          fill="none"
          stroke="#DFB15B"
          strokeWidth="1.2"
          strokeOpacity="0.55"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.72, delay: 0.04, ease: SILK_EASE }}
        />
        {/* Primary deep maroon silk thread */}
        <motion.path
          d="M-10,156 C230,158 410,44 635,144 C855,240 1030,48 1255,144 C1345,180 1400,158 1450,156"
          fill="none"
          stroke="#6E1020"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.68, ease: SILK_EASE }}
        />
      </motion.svg>

      {/* STAGE 2 (0.48s–2.35s): DEVITEX temple-scallop maroon & gold crest logo bloom */}
      <motion.div
        initial={{ opacity: 0, scale: 0.74, y: 12 }}
        animate={{
          opacity: [0, 1, 1, 0],
          scale: [0.74, 1.03, 1, 0.96],
          y: [12, 0, 0, -6],
        }}
        transition={{
          duration: 1.92,
          delay: 0.45,
          times: [0, 0.22, 0.82, 1],
          ease: SILK_EASE,
        }}
        className="absolute inset-0 flex flex-col items-center justify-center px-6"
      >
        {/* Ornate scalloped temple shield matching video frame 00:01 */}
        <div className="relative flex flex-col items-center">
          <div className="relative w-[250px] sm:w-[330px] h-[112px] sm:h-[144px] flex items-center justify-center drop-shadow-[0_18px_36px_rgba(92,10,24,0.34)]">
            <svg
              viewBox="0 0 360 156"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="crestMaroonFill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#931426" />
                  <stop offset="52%" stopColor="#720D1B" />
                  <stop offset="100%" stopColor="#4A0711" />
                </linearGradient>
                <linearGradient id="crestGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F5DBA0" />
                  <stop offset="50%" stopColor="#D6A246" />
                  <stop offset="100%" stopColor="#9E6E24" />
                </linearGradient>
              </defs>
              {/* Outer scalloped gold frame */}
              <path
                d="M180,6 C204,6 220,16 238,24 C264,36 296,34 322,38 C342,41 350,58 346,78 C342,98 340,115 322,120 C296,126 264,124 238,136 C220,144 204,150 180,150 C156,150 140,144 122,136 C96,124 64,126 38,120 C20,115 18,98 14,78 C10,58 18,41 38,38 C64,34 96,36 122,24 C140,16 156,6 180,6 Z"
                fill="url(#crestGoldRim)"
              />
              {/* Inner scalloped maroon crest body */}
              <path
                d="M180,13 C201,13 216,22 234,30 C259,41 290,40 315,44 C332,47 339,61 336,78 C333,95 331,109 315,113 C290,119 259,117 234,128 C216,136 201,143 180,143 C159,143 144,136 126,128 C101,117 70,119 45,113 C29,109 27,95 24,78 C21,61 28,47 45,44 C70,40 101,41 126,30 C144,22 159,13 180,13 Z"
                fill="url(#crestMaroonFill)"
                stroke="#F7E4B6"
                strokeWidth="1.5"
                strokeOpacity="0.65"
              />
              {/* Delicate gold top flourish dots */}
              <circle cx="180" cy="24" r="2.6" fill="#F5DBA0" />
              <circle cx="166" cy="28" r="1.5" fill="#DFB15B" />
              <circle cx="194" cy="28" r="1.5" fill="#DFB15B" />
            </svg>

            <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 px-5">
              <img
                src="/assets/aistudio/df_logo_rb_5025c004.png"
                alt=""
                className="w-9 h-9 sm:w-12 sm:h-12 rounded-full object-contain bg-white p-0.5 border border-[#F0CA7B] shadow-md shrink-0"
              />
              <span className="font-display text-3xl sm:text-[2.65rem] font-extrabold tracking-[0.11em] text-[#FFFFFF] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)] leading-none">
                DEVITEX
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <span className="w-6 h-px bg-[#C4933F]" />
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.34em] text-[#6E1020] dark:text-[#E9C97E]">
              Virudhunagar · Textiles &amp; Sarees
            </span>
            <span className="w-6 h-px bg-[#C4933F]" />
          </div>
        </div>
      </motion.div>

      {/* STAGE 3 & 4 (1.05s–3.55s): Draped crimson & gold brocade silk saree descends over logo, holds full-screen, then sweeps cleanly upward to reveal Hero */}
      <motion.div
        initial={{ y: '-118%' }}
        animate={{ y: ['-118%', '-32%', '0%', '0%', '-114%'] }}
        transition={{
          duration: 2.52,
          delay: 1.02,
          times: [0, 0.28, 0.56, 0.68, 1],
          ease: SILK_EASE,
        }}
        className="absolute inset-x-0 top-0 h-[116vh] will-change-transform"
      >
        <div className="relative w-full h-full flex flex-col">
          {/* Main lush pleated crimson-gold silk saree body */}
          <div
            className="relative flex-1 w-full overflow-hidden"
            style={{
              background:
                'radial-gradient(ellipse 34% 48% at 14% 26%, rgba(242,198,104,0.42) 0%, rgba(164,22,38,0) 70%), radial-gradient(ellipse 34% 48% at 86% 28%, rgba(242,198,104,0.40) 0%, rgba(164,22,38,0) 70%), radial-gradient(circle at 50% 42%, rgba(235,54,68,0.34) 0%, transparent 56%), repeating-linear-gradient(96deg, #9F0E20 0px, #C6172B 28px, #7A0918 56px, #D12132 82px, #8A0B1C 110px)',
            }}
          >
            {/* Soft vertical silk drape pleat highlights */}
            <div
              className="absolute inset-0 opacity-65"
              style={{
                background:
                  'repeating-linear-gradient(84deg, rgba(255,220,175,0.16) 0px, rgba(0,0,0,0) 18px, rgba(46,4,10,0.38) 44px, rgba(0,0,0,0) 74px)',
              }}
            />

            {/* Woven golden zari diamond & temple butti lattice */}
            <div
              className="absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, #F7DEA1 2px, #C89030 3px, transparent 3.8px), radial-gradient(circle at 0% 0%, #F0CA7B 1.6px, transparent 2.4px)',
                backgroundSize: '46px 46px',
              }}
            />

            {/* Ornate left & right golden brocade paisley/medallion borders (matching frame 00:03) */}
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full opacity-75"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="curtainZariGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FCE7B2" />
                  <stop offset="48%" stopColor="#D69E3B" />
                  <stop offset="100%" stopColor="#8F5C16" />
                </linearGradient>
              </defs>
              {/* Top temple arch gold brocade band */}
              <path
                d="M0,0 L1440,0 L1440,145 Q1260,210 1080,148 Q900,88 720,162 Q540,88 360,148 Q180,210 0,145 Z"
                fill="none"
                stroke="url(#curtainZariGold)"
                strokeWidth="6"
                strokeOpacity="0.65"
              />
              {/* Left ornate zari brocade corner motif */}
              <g opacity="0.88">
                <circle cx="155" cy="360" r="118" fill="none" stroke="url(#curtainZariGold)" strokeWidth="8" strokeDasharray="18 10" />
                <circle cx="155" cy="360" r="82" fill="none" stroke="url(#curtainZariGold)" strokeWidth="5" />
                <circle cx="155" cy="360" r="46" fill="none" stroke="url(#curtainZariGold)" strokeWidth="3" strokeDasharray="8 6" />
                <circle cx="155" cy="640" r="95" fill="none" stroke="url(#curtainZariGold)" strokeWidth="6" strokeDasharray="14 8" />
                <circle cx="155" cy="640" r="60" fill="none" stroke="url(#curtainZariGold)" strokeWidth="3" />
              </g>
              {/* Right ornate zari brocade corner motif */}
              <g opacity="0.88">
                <circle cx="1285" cy="360" r="118" fill="none" stroke="url(#curtainZariGold)" strokeWidth="8" strokeDasharray="18 10" />
                <circle cx="1285" cy="360" r="82" fill="none" stroke="url(#curtainZariGold)" strokeWidth="5" />
                <circle cx="1285" cy="360" r="46" fill="none" stroke="url(#curtainZariGold)" strokeWidth="3" strokeDasharray="8 6" />
                <circle cx="1285" cy="640" r="95" fill="none" stroke="url(#curtainZariGold)" strokeWidth="6" strokeDasharray="14 8" />
                <circle cx="1285" cy="640" r="60" fill="none" stroke="url(#curtainZariGold)" strokeWidth="3" />
              </g>
              {/* Center subtle golden lotus crest woven into the silk pallu */}
              <g opacity="0.55">
                <circle cx="720" cy="440" r="165" fill="none" stroke="url(#curtainZariGold)" strokeWidth="4" strokeDasharray="14 10" />
                <circle cx="720" cy="440" r="132" fill="none" stroke="url(#curtainZariGold)" strokeWidth="2.2" />
              </g>
            </svg>

            {/* Centered woven gold emblem glint on the silk saree */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 opacity-90 drop-shadow-[0_6px_22px_rgba(32,4,8,0.55)]">
                <img
                  src="/assets/aistudio/df_logo_rb_5025c004.png"
                  alt=""
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-contain bg-[#FAF3E3] p-1 border-2 border-[#E9C97E]"
                />
                <span className="font-display text-3xl sm:text-5xl font-extrabold tracking-[0.22em] text-[#FDECC4]">
                  DEVITEX
                </span>
              </div>
            </div>

            {/* Sweeping specular gold silk sheen across the draped folds */}
            <motion.div
              initial={{ x: '-45%' }}
              animate={{ x: '138%' }}
              transition={{ duration: 1.45, delay: 1.42, ease: SILK_EASE }}
              className="absolute -inset-y-12 left-0 w-[34%] -skew-x-[18deg] bg-gradient-to-r from-transparent via-[#FDE68A]/38 to-transparent will-change-transform"
            />
          </div>

          {/* Draped curved dark-maroon & antique-gold zari hem ribbon ("✦ DEVITEX") */}
          <div className="relative w-full h-16 sm:h-20 -mt-3 shrink-0 drop-shadow-[0_24px_38px_rgba(24,4,8,0.62)]">
            <svg
              viewBox="0 0 1440 86"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M0,12 Q360,44 720,24 Q1080,4 1440,34 L1440,86 L0,86 Z"
                fill="#2E060E"
              />
              <path
                d="M0,12 Q360,44 720,24 Q1080,4 1440,34"
                fill="none"
                stroke="#E9C97E"
                strokeWidth="4.5"
              />
              <path
                d="M0,22 Q360,54 720,34 Q1080,14 1440,44"
                fill="none"
                stroke="#C4933F"
                strokeWidth="1.6"
                strokeDasharray="10 7"
              />
              <path
                d="M0,80 Q360,86 720,80 Q1080,74 1440,80"
                fill="none"
                stroke="#E9C97E"
                strokeWidth="4"
              />
            </svg>
            <div className="relative z-10 w-full h-full flex items-center justify-center gap-8 sm:gap-12 pt-3 text-[11px] sm:text-xs font-bold tracking-[0.28em] text-[#F5DBA0] uppercase overflow-hidden whitespace-nowrap">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="inline-flex items-center gap-6 shrink-0">
                  <span>✦</span>
                  <span className="font-display tracking-[0.24em]">DEVITEX</span>
                  <span className="text-[#E9C97E]/70">·</span>
                  <span>SILK &amp; SAREES</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
