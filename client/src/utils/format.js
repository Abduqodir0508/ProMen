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

export function getProductTitle(product) {
  return product?.title || product?.name || 'Mahsulot';
}

export function getProductCover(product) {
  return product?.coverRef || product?.image || product?.variants?.[0]?.refs?.[0] || '';
}

export function getImageUrl(src) {
  if (!src) return '/images/shoe-bone.svg';
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/uploads/')) return apiUrl(src);
  if (src.startsWith('/')) return src;
  // Telegram file_id -> stream via backend proxy
  return apiUrl(`/api/media/tg/${encodeURIComponent(src)}`);
}

export const DEMO_FALLBACK_PRODUCTS = [
  {
    _id: 'demo-poyabzal',
    title: 'ProMen Bone Runner',
    description:
      'Yumshoq sut rangli charm va zamsh uyg‘unligidagi zamonaviy krossovka. Kunlik yurish uchun juda qulay.',
    price: 490000,
    category: 'Poyabzal',
    sizes: ['40', '41', '42', '43', '44', '45'],
    coverRef: '/images/demo-poyabzal.jpg',
    variants: [
      { name: 'Sut rang', hex: '#F3EFE6', refs: ['/images/demo-poyabzal.jpg'] },
      { name: 'Qum rang', hex: '#D5C7B2', refs: ['/images/shoe-sand.svg'] },
      { name: 'Qora', hex: '#272725', refs: ['/images/shoe-charcoal.svg'] },
    ],
    watermarkLabel: 'BONE',
    inStock: true,
    featured: true,
  },
  {
    _id: 'demo-sportivka',
    title: 'Stone Comfort Sportivka',
    description:
      'Yuqori sifatli ikki ip paxtadan tikilgan tosh rangli sport kostyumi. Shaklini yo‘qotmaydi.',
    price: 430000,
    category: 'Sportivkalar',
    sizes: ['S', 'M', 'L', 'XL'],
    coverRef: '/images/demo-sportivka.jpg',
    variants: [
      { name: 'Tosh rang', hex: '#DFD7C8', refs: ['/images/demo-sportivka.jpg'] },
      { name: 'Grafit', hex: '#2A2927', refs: ['/images/tracksuit-graphite.svg'] },
    ],
    watermarkLabel: 'STONE',
    inStock: true,
    featured: true,
  },
  {
    _id: 'demo-kepka',
    title: 'Minimalist Sand Kepka',
    description:
      '100% tabiiy paxta matodan tayyorlangan klassik kepka. Orqa qismi sozlanadi.',
    price: 115000,
    category: 'Kepka & Shapka',
    sizes: ['Universal'],
    coverRef: '/images/cap-sand.svg',
    variants: [
      { name: 'Qum rang', hex: '#CBBFA9', refs: ['/images/cap-sand.svg'] },
    ],
    watermarkLabel: 'SHAPKA',
    inStock: true,
    featured: true,
  },
  {
    _id: 'demo-sviter',
    title: 'Ivory Merino Sviter',
    description:
      'Yumshoq trikotaj va merinos jun aralashmasidan to‘qilgan minimalist sviter.',
    price: 340000,
    category: 'Sviter',
    sizes: ['S', 'M', 'L', 'XL'],
    coverRef: '/images/demo-sviter.jpg',
    variants: [
      { name: 'Fil suyagi', hex: '#FCFBF8', refs: ['/images/demo-sviter.jpg'] },
    ],
    watermarkLabel: 'SVITER',
    inStock: true,
    featured: true,
  },
];
