import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Money is stored in paisa (NPR × 100).
export function formatPrice(paisa: number): string {
  return `Rs ${Math.round(paisa / 100).toLocaleString('en-IN')}`;
}

export function toPaisa(rupees: number): number {
  return Math.round(rupees * 100);
}

export function fromPaisa(paisa: number): number {
  return paisa / 100;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateOrderNumber(): string {
  const d = new Date();
  const yymmdd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `PH-${yymmdd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/** Accepts 98XXXXXXXX / 97XXXXXXXX with optional +977, spaces or dashes. Returns 10 digits or null. */
export function normalizeNepaliPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, '').replace(/^977/, '');
  return /^9[678]\d{8}$/.test(digits) ? digits : null;
}

export function variantLabel(size: string, color: string): string {
  return [size, color].filter(Boolean).join(' / ');
}

export function timeAgo(date: Date): string {
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kathmandu',
  });
}
