import { useState, useEffect, useMemo } from 'react';
import { Search, Truck, Phone, ShoppingBag, Check } from 'lucide-react';
import {
  CATEGORIES,
  formatUZS,
  getImageUrl,
  getTelegramWebApp,
  getProductTitle,
  getProductCover,
  apiUrl,
  DEMO_FALLBACK_PRODUCTS,
} from '../utils/format';
import HeroShowcase from '../components/HeroShowcase';
import ProductModal from '../components/ProductModal';
import CartDrawer from '../components/CartDrawer';
import BottomNav from '../components/BottomNav';

export default function Storefront() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeTab, setActiveTab] = useState('shop'); // 'shop' | 'contact'
  const [cartOpen, setCartOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState(null);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('promen_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('promen_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    fetchProducts();
    trackMiniAppVisit();
  }, []);

  const trackMiniAppVisit = async () => {
    try {
      const tg = getTelegramWebApp();
      const user = tg?.initDataUnsafe?.user;
      await fetch(apiUrl('/api/analytics/visit'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          user
            ? {
                telegramId: String(user.id || ''),
                username: user.username || '',
                firstName: user.first_name || '',
                lastName: user.last_name || '',
              }
            : {}
        ),
      });
    } catch {
      // Non-blocking analytics
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/products'));
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setProducts(DEMO_FALLBACK_PRODUCTS);
        return;
      }
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setProducts(data);
      } else {
        setProducts(DEMO_FALLBACK_PRODUCTS);
      }
    } catch (err) {
      console.error('Mahsulotlarni yuklashda xato, demo katalog ko‘rsatilmoqda:', err);
      setProducts(DEMO_FALLBACK_PRODUCTS);
    } finally {
      setLoading(false);
    }
  };

  const heroProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return featured.length > 0 ? featured : products.slice(0, 5);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory = category === 'All' || p.category === category;
      const q = search.trim().toLowerCase();
      const title = getProductTitle(p).toLowerCase();
      const matchSearch =
        !q ||
        title.includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, category, search]);

  const handleAddToCart = (product, size, variant) => {
    const chosenSize = size || product.sizes?.[0] || 'M';
    const chosenVariant = variant || product.variants?.[0] || null;
    const colorName = chosenVariant?.name || '';
    const colorHex = chosenVariant?.hex || '#111827';
    const coverRef = chosenVariant?.refs?.[0] || getProductCover(product);
    const title = getProductTitle(product);

    setCart((prev) => {
      const existing = prev.find(
        (i) => i._id === product._id && i.size === chosenSize && (i.colorName || '') === colorName
      );
      if (existing) {
        return prev.map((i) =>
          i._id === product._id && i.size === chosenSize && (i.colorName || '') === colorName
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [
        ...prev,
        {
          _id: product._id,
          title,
          price: product.price,
          coverRef,
          size: chosenSize,
          colorName,
          colorHex,
          quantity: 1,
        },
      ];
    });

    setJustAddedId(product._id);
    setTimeout(() => setJustAddedId(null), 900);
  };

  const handleUpdateQty = (id, size, colorName, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item._id === id && item.size === size && (item.colorName || '') === (colorName || '')
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (id, size, colorName) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item._id === id && item.size === size && (item.colorName || '') === (colorName || ''))
      )
    );
  };

  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-28 pt-4">
      {activeTab === 'shop' ? (
        <>
          {!loading && heroProducts.length > 0 && (
            <HeroShowcase
              products={heroProducts}
              onSelectProduct={setSelectedProduct}
              onQuickAdd={(p) => handleAddToCart(p)}
            />
          )}

          <div className="relative mb-4">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mahsulot qidirish (krossovka, sportivka...)"
              className="min-h-[48px] w-full rounded-2xl border py-3 pl-12 pr-4 text-base outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="no-scrollbar mb-6 flex gap-2.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className="min-h-[48px] shrink-0 cursor-pointer rounded-full border px-5 text-sm font-semibold transition-all"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-card)',
                    color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  }}
                >
                  {cat === 'All' ? 'Barchasi' : cat}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-card-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-center"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <p className="text-base font-semibold">Mahsulot topilmadi</p>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
                Qidiruv so‘zini yoki kategoriyani o‘zgartirib ko‘ring.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {filteredProducts.map((product) => {
                const isAdded = justAddedId === product._id;
                const title = getProductTitle(product);
                return (
                  <div
                    key={product._id}
                    className="flex flex-col overflow-hidden rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div
                      onClick={() => setSelectedProduct(product)}
                      className="relative aspect-square w-full cursor-pointer overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-card-muted)' }}
                    >
                      <img
                        src={getImageUrl(getProductCover(product))}
                        alt={title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                      {!product.inStock && (
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                          Qolmadi
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div
                        onClick={() => setSelectedProduct(product)}
                        className="cursor-pointer"
                      >
                        <p
                          className="text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {product.category}
                        </p>
                        <h3 className="mt-1 line-clamp-1 text-base font-semibold">
                          {title}
                        </h3>

                        {product.variants?.length > 0 && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            {product.variants.slice(0, 5).map((v, idx) => (
                              <span
                                key={`${v.name}-${idx}`}
                                title={v.name}
                                className="h-3.5 w-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: v.hex || '#111827' }}
                              />
                            ))}
                          </div>
                        )}

                        {product.sizes?.length > 0 && (
                          <p className="mt-1 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                            O‘lcham: {product.sizes.join(', ')}
                          </p>
                        )}
                        <p className="mt-2 text-base font-bold">
                          {formatUZS(product.price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={() => handleAddToCart(product)}
                        className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>Qo‘shildi</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="h-4 w-4" />
                            <span>Savatga qo‘shish</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div
            className="rounded-3xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h2 className="font-editorial text-2xl font-bold">
              ProMen — Aloqa va Yetkazib berish
            </h2>
            <p className="mt-2 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Erkaklar kiyim-kechak va poyabzallari do‘koni. Barcha mahsulotlar sifat nazoratidan o‘tgan.
            </p>

            <div className="mt-5 space-y-3">
              <a
                href="tel:+998931604000"
                className="flex min-h-[56px] items-center gap-3.5 rounded-2xl border p-4 no-underline transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-card-muted)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Phone className="h-5 w-5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Telefon raqam
                  </p>
                  <p className="text-base font-semibold">+998 93 160 40 00</p>
                </div>
              </a>

              <div
                className="flex min-h-[56px] items-center gap-3.5 rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-card-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <Truck className="h-5 w-5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Yetkazib berish
                  </p>
                  <p className="text-base font-semibold">O‘zbekiston bo‘ylab (1–3 kun)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cartCount={totalItemsCount}
        onOpenCart={() => setCartOpen(true)}
      />
    </div>
  );
}
