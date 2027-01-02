import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface PremiumSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
}

interface PremiumSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: PremiumSelectOption<T>[];
  ariaLabel: string;
  icon?: ReactNode;
  align?: 'left' | 'right' | 'left-mobile';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  disabled?: boolean;
  menuMinWidth?: string;
  className?: string;
}

export function PremiumSelect<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  icon,
  align = 'left',
  size = 'md',
  fullWidth = false,
  disabled = false,
  menuMinWidth = 'min-w-[168px]',
  className = '',
}: PremiumSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const paddingClass =
    size === 'sm' ? 'pl-3 pr-2.5 py-1.5 text-xs' : 'pl-4 pr-3 py-2 text-xs';

  return (
    <div
      ref={rootRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block'} ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`${
          fullWidth ? 'w-full justify-between' : 'justify-between'
        } inline-flex items-center gap-2 ${paddingClass} rounded-full border bg-[#FFFFFF] dark:bg-[#020617] text-[#0F172A] dark:text-[#F8FAFC] font-medium transition-all duration-200 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 dark:focus:ring-[#60A5FA]/25 disabled:opacity-65 disabled:cursor-not-allowed ${
          disabled ? '' : 'cursor-pointer'
        } ${
          open
            ? 'border-[#1D4ED8] dark:border-[#60A5FA] shadow-[0_8px_20px_-10px_rgba(15,23,42,0.25)]'
            : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#1D4ED8]/65 hover:bg-[#F8FAFC] dark:hover:bg-[#0F172A]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          {icon && <span className="text-[#64748B] dark:text-[#94A3B8] shrink-0">{icon}</span>}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#1D4ED8] dark:text-[#60A5FA]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute ${
            align === 'right'
              ? 'right-0'
              : align === 'left-mobile'
              ? 'left-0 sm:left-auto sm:right-0'
              : 'left-0'
          } mt-2 ${menuMinWidth} w-max max-w-[min(280px,calc(100vw-2rem))] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F172A] shadow-[0_18px_42px_-14px_rgba(15,23,42,0.15)] dark:shadow-[0_18px_42px_-14px_rgba(0,0,0,0.6)] p-1.5 z-50 backdrop-blur-md`}
        >
          <div className="space-y-0.5 max-h-72 overflow-y-auto">
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-xs transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                      : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate">{opt.label}</p>
                    {opt.description && (
                      <p className="text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8] truncate">
                        {opt.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {opt.badge && (
                      <span className="font-mono-num text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        {opt.badge}
                      </span>
                    )}
                    {active && <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
