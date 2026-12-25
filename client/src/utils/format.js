export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path) {
  if (!path) return API_BASE;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export const CATEGORIES = [
  'All',
  'Poyabzal',
  'Sportivkalar',
  'Kepka & Shapka',
  'Sviter',
];

export const UZBEKISTAN_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Samarqand',
  'Buxoro',
  'Andijon',
  'Farg‘ona',
  'Namangan',
  'Qashqadaryo',
  'Surxondaryo',
  'Xorazm',
  'Navoiy',
  'Jizzax',
  'Sirdaryo',
  'Qoraqalpog‘iston',
];

export function formatUZS(amount) {
  return `${Number(amount || 0).toLocaleString('ru-RU')} UZS`;
}

export function getTelegramWebApp() {
  if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
    return window.Telegram.WebApp;
  }
  return null;
}

export function getImageUrl(src) {
  if (!src) return '/images/shoe-bone.svg';
  if (src.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE}${src}`;
  }
  return src;
}
