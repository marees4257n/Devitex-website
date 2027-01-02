import { AnimatePresence, motion } from 'framer-motion';
import { SILK_EASE } from './MotionPrimitives';

interface BrandLoaderProps {
  visible: boolean;
}

export function BrandLoader({ visible }: BrandLoaderProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: SILK_EASE }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/95 dark:bg-slate-950/95 backdrop-blur-xs"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.35, ease: SILK_EASE }}
            className="relative flex items-center justify-center w-24 h-24"
          >
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.12, 0.35] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border border-[#1D4ED8]/40 dark:border-[#60A5FA]/40"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-slate-200 dark:border-slate-800"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-700 dark:border-t-blue-400 animate-spin"
            />
            <motion.img
              src="/assets/aistudio/df_logo_rb_5025c004.png"
              alt=""
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className="w-12 h-12 object-contain"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
