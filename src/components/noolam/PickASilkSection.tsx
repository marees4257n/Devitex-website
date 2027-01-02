import { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Heart, Plus } from 'lucide-react';
import { buildPickSilkCards, type PickSilkCard } from './noolamData';
import type { Product } from '../../types';
import { formatINR } from '../../utils/commerce';

interface PickASilkSectionProps {
  products: Product[];
  wishlistIds: string[];
  onAddProduct: (product: Product, sourceEl?: HTMLElement | null) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

const FAN_ROTATIONS = [-14, -9, -4, 0, 5, 10, 15] as const;
const FAN_OFFSET_Y = [46, 22, 6, 0, 8, 26, 52] as const;

function TiltSilkCard({
  card,
  index,
  isSaved,
  onAddProduct,
  onToggleWishlist,
  onOpenProduct,
}: {
  card: PickSilkCard;
  index: number;
  isSaved: boolean;
  onAddProduct: (product: Product, sourceEl?: HTMLElement | null) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const baseRotate = FAN_ROTATIONS[index % FAN_ROTATIONS.length];
  const baseY = FAN_OFFSET_Y[index % FAN_OFFSET_Y.length];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 12, ry: px * 12 });
  };

  const handleMouseLeave = () => setTilt({ rx: 0, ry: 0 });

  return (
    <motion.div
      style={{
        perspective: 900,
        marginTop: `${baseY}px`,
      }}
      className="shrink-0 w-[230px] sm:w-[258px] transition-all duration-300 hover:z-30"
    >
      <motion.div
        role="button"
        tabIndex={0}
        onClick={() => onOpenProduct(card.product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenProduct(card.product);
          }
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={{ scale: 1.045, y: -10 }}
        whileTap={{ scale: 0.97 }}
        animate={{
          rotate: tilt.ry === 0 && tilt.rx === 0 ? baseRotate : baseRotate * 0.25,
          rotateX: tilt.rx,
          rotateY: tilt.ry,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        style={{ backgroundColor: card.bgHex }}
        className="group relative h-[370px] sm:h-[420px] rounded-[24px] overflow-hidden border border-black/10 shadow-[0_22px_40px_-18px_rgba(24,6,10,0.34)] cursor-pointer select-none flex flex-col justify-between p-4"
      >
        {/* Inner stitched hairline border matching luxury lookbook */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-dashed border-white/25 z-10"
        />
        {/* Luxury silk gold diagonal shimmer sweep on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none silk-sheen-hover opacity-0 absolute -inset-y-8 -left-1/2 w-1/2 -skew-x-[18deg] bg-gradient-to-r from-transparent via-[#F5DBA0]/30 to-transparent z-[15]"
        />

        {/* Giant Condensed Behind-Model Title */}
        <div
          aria-hidden="true"
          style={{ color: card.titleColor }}
          className="font-condensed absolute inset-x-3 top-6 text-center text-[42px] sm:text-[50px] font-bold leading-[0.86] tracking-[-0.015em] uppercase z-[1] line-clamp-2 drop-shadow-sm"
        >
          {card.displayTitle}
        </div>

        {/* Studio Model standing in front of condensed title */}
        <div className="relative flex-1 flex items-end justify-center pt-12 -mx-4 -mb-4 z-[2] pointer-events-none">
          <img
            src={card.modelImage}
            alt={card.product.name}
            draggable={false}
            referrerPolicy="no-referrer"
            className="h-[88%] w-[86%] object-cover object-top rounded-t-full mix-blend-normal drop-shadow-[0_18px_22px_rgba(0,0,0,0.3)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
          />
        </div>

        {/* Heart button at top right */}
        <button
          type="button"
          aria-label={`Save ${card.product.name} to wishlist`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(card.product);
          }}
          className={`absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
            isSaved ? 'text-[#B91C3C]' : 'text-[#2B1216] hover:text-[#6E1020]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom left price + bottom right black plus button */}
        <div className="absolute inset-x-4 bottom-4 z-20 flex items-center justify-between gap-2">
          <span className="font-mono-num text-sm sm:text-base font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
            {formatINR(card.price)}
          </span>

          <button
            type="button"
            aria-label={`Quick add ${card.product.name} to bag`}
            onClick={(e) => {
              e.stopPropagation();
              onAddProduct(card.product, e.currentTarget);
            }}
            className="w-10 h-10 rounded-full bg-[#12080A] hover:bg-[#6E1020] text-white border-2 border-white shadow-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function PickASilkSection({
  products,
  wishlistIds,
  onAddProduct,
  onToggleWishlist,
  onOpenProduct,
}: PickASilkSectionProps) {
  const cards = useMemo(() => buildPickSilkCards(products), [products]);
  const stripRef = useRef<HTMLDivElement>(null);
  const rawPanX = useMotionValue(0);
  const panX = useSpring(rawPanX, { stiffness: 120, damping: 24, mass: 0.6 });

  const handleFanMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = stripRef.current;
    if (!el || window.innerWidth < 768) return;
    const rect = el.getBoundingClientRect();
    const normX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1));
    // Slide smoothly toward opposite side to reveal cards on the mouse side
    rawPanX.set(-normX * 140);
  };

  const handleFanMouseLeave = () => {
    rawPanX.set(0);
  };

  return (
    <section
      id="pick-a-silk"
      onMouseMove={handleFanMouseMove}
      onMouseLeave={handleFanMouseLeave}
      className="relative scroll-mt-20 bg-white dark:bg-[#100608] py-20 sm:py-28 overflow-hidden border-t border-[#F0E8DC] dark:border-[#2B1319]"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <h2 className="font-display text-[clamp(2.2rem,4.8vw,3.75rem)] font-bold tracking-[-0.025em] leading-[1.02] text-[#14080B] dark:text-[#FAF5EE]">
          Pick a <span className="text-[#6E1020] dark:text-[#DFB15B]">Silk</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#6C5A5E] dark:text-[#C7B3B6] sm:text-right max-w-xs leading-relaxed">
          Swipe or glide across the fan, tilt a card, or hit{' '}
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#14080B] dark:bg-[#DFB15B] text-white dark:text-[#1A080B] text-xs font-bold mx-0.5 align-middle">
            +
          </span>{' '}
          to drop a drape into your bag.
        </p>
      </div>

      {/* Fanned Arc Strip: smooth mouse-move side-slide on desktop, smooth animated snap-scroll on mobile */}
      <div
        ref={stripRef}
        className="no-scrollbar overflow-x-auto snap-x snap-mandatory lg:snap-none lg:overflow-x-visible px-6 sm:px-10 pt-4 pb-16"
      >
        <motion.div
          data-silk-fan-track="true"
          style={{ x: panX }}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.6 }}
          className="flex items-start lg:justify-center gap-3 sm:gap-1 lg:-space-x-3 will-change-transform"
        >
          {cards.map((card, idx) => (
            <TiltSilkCard
              key={card.id}
              card={card}
              index={idx}
              isSaved={wishlistIds.includes(card.product.id)}
              onAddProduct={onAddProduct}
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={onOpenProduct}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
