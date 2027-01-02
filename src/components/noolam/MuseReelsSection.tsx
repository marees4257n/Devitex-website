import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Pause,
  Play,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { MUSE_REELS, pickFeaturedProductForReel, type MuseReelItem } from './noolamData';
import {
  DEVITEX_INSTAGRAM_HANDLE,
  DEVITEX_INSTAGRAM_URL,
  DEVITEX_YOUTUBE_CHANNEL_ID,
  DEVITEX_YOUTUBE_CHANNEL_URL,
  DEVITEX_YOUTUBE_EMBED_URL,
} from '../../utils/commerce';
import type { Product } from '../../types';

interface MuseReelsSectionProps {
  products: Product[];
  onShopReelProduct: (product: Product) => void;
}

type ReelChannelMode = 'reels' | 'youtube' | 'instagram';

export function MuseReelsSection({ products, onShopReelProduct }: MuseReelsSectionProps) {
  const [channelMode, setChannelMode] = useState<ReelChannelMode>('reels');
  const [centerIdx, setCenterIdx] = useState(3);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [lightboxReel, setLightboxReel] = useState<MuseReelItem | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  const count = MUSE_REELS.length;

  useEffect(() => {
    if (!playing || lightboxReel || channelMode !== 'reels') return;
    const stepMs = 80;
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p + 1.6 >= 100) {
          setCenterIdx((i) => (i + 1) % count);
          return 0;
        }
        return p + 1.6;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [playing, count, lightboxReel, channelMode]);

  const goPrev = () => {
    setCenterIdx((i) => (i - 1 + count) % count);
    setProgress(0);
  };
  const goNext = () => {
    setCenterIdx((i) => (i + 1) % count);
    setProgress(0);
  };

  const getOffset = (idx: number) => {
    let diff = idx - centerIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section
      id="muse-reels"
      className="relative bg-white dark:bg-[#100608] py-20 sm:py-28 px-5 sm:px-8 border-t border-[#F0E8DC] dark:border-[#2B1319] overflow-hidden"
    >
      <div className="mx-auto max-w-[1320px]">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="space-y-2.5">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#7D655E] dark:text-[#D5BEAA] uppercase">
              <span className="w-7 h-px bg-[#C4933F]" aria-hidden="true" />
              <span>The Muse Reels · @{DEVITEX_INSTAGRAM_HANDLE}</span>
            </p>
            <h2 className="font-display text-[clamp(2.2rem,5vw,3.9rem)] font-bold tracking-[-0.025em] leading-[1.03] text-[#14080B] dark:text-[#FAF5EE]">
              Silk, <span className="noolam-gradient-gold-maroon">in motion.</span>
            </h2>
          </div>

          <div className="flex flex-col sm:items-end gap-4">
            <p className="text-sm text-[#6C5A5E] dark:text-[#C7B3B6] sm:text-right max-w-sm leading-relaxed">
              Watch real showroom saree drops from our Instagram{' '}
              <a
                href={DEVITEX_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#6E1020] dark:text-[#F0CA7B] hover:underline"
              >
                @{DEVITEX_INSTAGRAM_HANDLE}
              </a>{' '}
              and official YouTube channel.
            </p>

            {/* Controls for 3D Reels Arc */}
            {channelMode === 'reels' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous reel"
                  onClick={goPrev}
                  className="w-10 h-10 rounded-full border border-[#DDD2C2] dark:border-[#4A252E] text-[#1A0D10] dark:text-[#FAF5EE] hover:border-[#6E1020] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={playing ? 'Pause reel showcase' : 'Play reel showcase'}
                  onClick={() => setPlaying((p) => !p)}
                  className="w-10 h-10 rounded-full bg-[#160A0D] dark:bg-[#DFB15B] text-white dark:text-[#1A080B] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  aria-label="Next reel"
                  onClick={goNext}
                  className="w-10 h-10 rounded-full border border-[#DDD2C2] dark:border-[#4A252E] text-[#1A0D10] dark:text-[#FAF5EE] hover:border-[#6E1020] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Source Switcher Pills: Showroom Reels / YouTube Videos / Instagram @devitex__ */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-10 pb-5 border-b border-[#F0E8DC] dark:border-[#2B1319]">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'reels', label: 'Showroom Reels', icon: Play },
                { id: 'youtube', label: 'YouTube Videos', icon: Youtube },
                { id: 'instagram', label: `Instagram @${DEVITEX_INSTAGRAM_HANDLE}`, icon: Instagram },
              ] as Array<{ id: ReelChannelMode; label: string; icon: typeof Play }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = channelMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannelMode(tab.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#6E1020] text-white border-[#C4933F]/70 shadow-md'
                      : 'bg-[#FAF7F2] dark:bg-[#1B0C0F] text-[#3B2228] dark:text-[#E5D5D7] border-[#E6DACB] dark:border-[#3A1E24] hover:border-[#6E1020] dark:hover:border-[#DFB15B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href={DEVITEX_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#833AB4]/12 via-[#E1306C]/12 to-[#F77737]/12 border border-[#E1306C]/30 text-[#9B1C48] dark:text-[#F9A8D4] font-semibold hover:border-[#E1306C] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>@{DEVITEX_INSTAGRAM_HANDLE}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={DEVITEX_YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600/10 border border-red-500/30 text-red-700 dark:text-red-300 font-semibold hover:border-red-500 transition-colors"
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>YouTube Channel</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Mode Content */}
        <AnimatePresence mode="wait">
          {channelMode === 'reels' && (
            <motion.div
              key="mode-reels"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              style={{ perspective: '1300px' }}
              className="relative h-[430px] sm:h-[490px] flex items-center justify-center overflow-hidden"
            >
              {MUSE_REELS.map((reel, idx) => {
                const offset = getOffset(idx);
                const abs = Math.abs(offset);
                const isCenter = offset === 0;
                const translateX = offset * 235;
                const rotateY = -offset * 20;
                const scale = isCenter ? 1 : abs === 1 ? 0.87 : 0.72;
                const opacity = isCenter ? 1 : abs === 1 ? 0.94 : 0.65;

                return (
                  <motion.button
                    key={reel.id}
                    type="button"
                    onClick={() => {
                      if (isCenter) {
                        setLightboxReel(reel);
                      } else {
                        setCenterIdx(idx);
                        setProgress(0);
                      }
                    }}
                    animate={{
                      x: translateX,
                      rotateY,
                      scale,
                      opacity,
                    }}
                    transition={{ type: 'spring', stiffness: 190, damping: 24 }}
                    style={{
                      zIndex: 20 - abs * 4,
                      transformStyle: 'preserve-3d',
                    }}
                    aria-label={`${reel.reelNo}: ${reel.title}`}
                    className={`absolute w-[225px] sm:w-[258px] h-[390px] sm:h-[440px] rounded-[22px] overflow-hidden text-left shadow-[0_26px_48px_-20px_rgba(24,6,10,0.45)] cursor-pointer focus:outline-none ${
                      isCenter
                        ? 'ring-2 ring-[#DFB15B]/75'
                        : 'border border-black/15'
                    }`}
                  >
                    <img
                      src={reel.imageUrl}
                      alt={reel.title}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover object-top"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#16060A]/90 via-[#16060A]/18 to-[#16060A]/38"
                    />

                    {/* Top metadata row */}
                    <div className="relative z-10 flex items-center justify-between px-4 pt-4 text-[10px] font-semibold tracking-[0.14em] text-white uppercase">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/38 backdrop-blur-sm border border-white/20">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isCenter ? 'bg-rose-400' : 'bg-[#DFB15B]'
                          }`}
                        />
                        {reel.reelNo}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-black/38 backdrop-blur-sm tabular-nums">
                        {reel.duration}
                      </span>
                    </div>

                    {/* Center Play button */}
                    {isCenter && (
                      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-14 h-14 rounded-full bg-[#FAF5E8]/92 text-[#1A080B] shadow-xl flex items-center justify-center transition-transform hover:scale-110">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    )}

                    {/* Bottom reel details + gold progress bar */}
                    <div className="absolute inset-x-0 bottom-0 z-10 p-4 space-y-2">
                      <div className="space-y-0.5">
                        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#E5C170] uppercase">
                          {reel.fabricType}
                        </p>
                        <p className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                          {reel.title}
                        </p>
                        <p className="text-xs text-white/80">{reel.location}</p>
                      </div>

                      <div className="h-1 rounded-full bg-white/25 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#DFB15B] to-[#F7DDA0] transition-[width] duration-75"
                          style={{ width: isCenter ? `${progress}%` : '0%' }}
                        />
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          )}

          {channelMode === 'youtube' && (
            <motion.div
              key="mode-youtube"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              data-testid="devitex-youtube-stage"
              className="rounded-3xl overflow-hidden border-2 border-[#DFB15B]/55 bg-gradient-to-br from-[#2B070E] via-[#3A0A14] to-[#1A0408] p-4 sm:p-6 shadow-[0_26px_60px_-24px_rgba(43,7,14,0.6)] space-y-4"
            >
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-[#DFB15B]/35">
                <iframe
                  title="DEVITEX Official YouTube Channel Videos"
                  src={DEVITEX_YOUTUBE_EMBED_URL}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 w-full h-full border-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 px-1">
                <div className="space-y-0.5 text-white">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F0CA7B]">
                    <Youtube className="w-4 h-4 text-red-400" />
                    <span>DEVITEX Official YouTube</span>
                  </p>
                  <p className="text-xs text-[#EBDCD4]/85 font-mono-num">
                    Channel ID: {DEVITEX_YOUTUBE_CHANNEL_ID}
                  </p>
                </div>

                <a
                  href={DEVITEX_YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold border border-white/20 shadow-lg transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                  <span>Open YouTube Channel</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          )}

          {channelMode === 'instagram' && (
            <motion.div
              key="mode-instagram"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              data-testid="devitex-instagram-stage"
              className="rounded-3xl overflow-hidden border-2 border-[#DFB15B]/55 bg-gradient-to-br from-[#2B070E] via-[#4D0B18] to-[#1D050A] p-6 sm:p-10 text-white shadow-[0_26px_60px_-24px_rgba(43,7,14,0.6)]"
            >
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-8 items-center">
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#DFB15B]/45 text-xs font-semibold text-[#FDECC4]">
                    <Instagram className="w-4 h-4 text-pink-300" />
                    <span>@{DEVITEX_INSTAGRAM_HANDLE}</span>
                  </span>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                    Daily saree drops &amp; showroom reels on Instagram.
                  </h3>
                  <p className="text-sm text-[#F2DFD5]/88 leading-relaxed max-w-md">
                    Follow <strong>@{DEVITEX_INSTAGRAM_HANDLE}</strong> for fresh pattu arrivals,
                    cotton &amp; poonam styling clips, bridal drape showcases, and festive price
                    updates straight from our Virudhunagar showroom floor.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={DEVITEX_INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-silk-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#E6C275] to-[#C8933C] text-[#26070C] text-xs font-bold uppercase tracking-[0.12em] shadow-lg hover:-translate-y-0.5 transition-all"
                    >
                      <Instagram className="w-4 h-4" />
                      <span>Follow @{DEVITEX_INSTAGRAM_HANDLE}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={DEVITEX_YOUTUBE_CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/25 transition-colors"
                    >
                      <Youtube className="w-4 h-4 text-red-400" />
                      <span>Watch on YouTube</span>
                    </a>
                  </div>
                </div>

                {/* Live Instagram Reel Preview Strip */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {MUSE_REELS.slice(0, 3).map((reel) => (
                    <a
                      key={`ig-${reel.id}`}
                      href={DEVITEX_INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-[9/14] rounded-2xl overflow-hidden border border-[#DFB15B]/45 bg-black/40 shadow-xl"
                    >
                      <img
                        src={reel.imageUrl}
                        alt={reel.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                      <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center">
                        <Instagram className="w-3.5 h-3.5 text-white" />
                      </span>
                      <div className="absolute inset-x-2.5 bottom-2.5 text-left">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F0CA7B] truncate">
                          @{DEVITEX_INSTAGRAM_HANDLE}
                        </p>
                        <p className="text-xs font-bold text-white leading-tight truncate">
                          {reel.title}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fullscreen Reel Modal */}
      <AnimatePresence>
        {lightboxReel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-[#0F0407]/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxReel(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[380px] aspect-[9/16] max-h-[88vh] rounded-3xl overflow-hidden border border-[#DFB15B]/55 bg-black shadow-2xl"
            >
              <motion.img
                key={lightboxReel.id}
                src={lightboxReel.imageUrl}
                alt={lightboxReel.title}
                initial={{ scale: 1.0 }}
                animate={{ scale: 1.12 }}
                transition={{ duration: 7, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
                className="absolute inset-0 w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-transparent to-black/45" />

              <div className="absolute top-4 inset-x-4 flex items-center justify-between text-white">
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 border border-white/25 text-[11px] font-semibold cursor-pointer"
                >
                  {soundOn ? <Volume2 className="w-3.5 h-3.5 text-[#DFB15B]" /> : <VolumeX className="w-3.5 h-3.5" />}
                  {soundOn ? 'Sound On' : 'Muted'}
                </button>
                <button
                  type="button"
                  aria-label="Close reel"
                  onClick={() => setLightboxReel(null)}
                  className="w-9 h-9 rounded-full bg-black/50 border border-white/25 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="absolute inset-x-5 bottom-5 space-y-2.5 text-white">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#E5C170] uppercase">
                    {lightboxReel.fabricType} · {lightboxReel.duration}
                  </p>
                  <h3 className="font-display text-2xl font-bold">{lightboxReel.title}</h3>
                  <p className="text-xs text-white/80">{lightboxReel.location}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={DEVITEX_INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold border border-white/25"
                  >
                    <Instagram className="w-3.5 h-3.5 text-pink-300" />
                    <span>@{DEVITEX_INSTAGRAM_HANDLE}</span>
                  </a>
                  <a
                    href={DEVITEX_YOUTUBE_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-red-600/85 hover:bg-red-600 text-white text-[11px] font-semibold border border-white/20"
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>YouTube</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const matched = pickFeaturedProductForReel(
                      products,
                      lightboxReel.filterCategory
                    );
                    setLightboxReel(null);
                    if (matched) onShopReelProduct(matched);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#6E1020] hover:bg-[#520B17] text-white text-xs font-semibold border border-[#E0B764]/65 uppercase tracking-[0.14em] cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Shop this Drape</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
