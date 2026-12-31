import type { PromoSlide } from '../types';

export type PromoScheduleStatus = 'live' | 'scheduled' | 'expired' | 'hidden';

function parseScheduleMs(value?: string): number | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : null;
}

export function getPromoSlideStatus(
  slide: Pick<PromoSlide, 'active' | 'startAt' | 'endAt'>,
  nowMs: number = Date.now()
): PromoScheduleStatus {
  if (!slide.active) return 'hidden';
  const startMs = parseScheduleMs(slide.startAt);
  const endMs = parseScheduleMs(slide.endAt);
  if (startMs !== null && nowMs < startMs) return 'scheduled';
  if (endMs !== null && nowMs > endMs) return 'expired';
  return 'live';
}

export function isPromoSlideLive(
  slide: Pick<PromoSlide, 'active' | 'startAt' | 'endAt'>,
  nowMs: number = Date.now()
): boolean {
  return getPromoSlideStatus(slide, nowMs) === 'live';
}

export function toDateTimeLocalInput(iso?: string): string {
  const ms = parseScheduleMs(iso);
  if (ms === null) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocalInput(localValue?: string): string {
  if (!localValue || !localValue.trim()) return '';
  const d = new Date(localValue.trim());
  if (!Number.isFinite(d.getTime())) return '';
  return d.toISOString();
}

export function formatPromoScheduleDate(iso?: string): string {
  const ms = parseScheduleMs(iso);
  if (ms === null) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function formatPromoScheduleLabel(
  slide: Pick<PromoSlide, 'startAt' | 'endAt'>
): string {
  const start = formatPromoScheduleDate(slide.startAt);
  const end = formatPromoScheduleDate(slide.endAt);
  if (start && end) return `${start} → ${end}`;
  if (start) return `Starts ${start}`;
  if (end) return `Ends ${end}`;
  return '';
}
