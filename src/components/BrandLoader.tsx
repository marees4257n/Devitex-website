interface BrandLoaderProps {
  visible: boolean;
}

export function BrandLoader({ visible }: BrandLoaderProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-white/95 dark:bg-slate-950/95 backdrop-blur-xs transition-opacity duration-200"
    >
      <div className="relative flex items-center justify-center w-24 h-24">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-slate-200 dark:border-slate-800"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-700 dark:border-t-blue-400 animate-spin"
        />
        <img
          src="/assets/aistudio/df_logo_rb_5025c004.png"
          alt=""
          className="w-12 h-12 object-contain"
        />
      </div>
    </div>
  );
}
