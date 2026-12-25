import { useState, useEffect } from 'react';
import { X, Check, ShoppingBag } from 'lucide-react';
import { formatUZS, getImageUrl } from '../utils/format';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [selectedSize, setSelectedSize] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      const defaultSizes =
        product.category === 'Poyabzal'
          ? ['40', '41', '42', '43', '44', '45']
          : ['S', 'M', 'L', 'XL', 'XXL'];
      const availableSizes = product.sizes?.length > 0 ? product.sizes : defaultSizes;
      setSelectedSize(availableSizes[0]);
      setAdded(false);
    }
  }, [product]);

  if (!product) return null;

  const sizes =
    product.sizes?.length > 0
      ? product.sizes
      : product.category === 'Poyabzal'
      ? ['40', '41', '42', '43', '44', '45']
      : ['S', 'M', 'L', 'XL', 'XXL'];

  const handleAdd = () => {
    if (!product.inStock || !selectedSize) return;
    onAddToCart(product, selectedSize);
    setAdded(true);
    setTimeout(() => {
      onClose();
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-3xl border sm:rounded-3xl"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card-muted)' }}>
          <img
            src={getImageUrl(product.image)}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X className="h-4 w-4" />
          </button>

          <span
            className="absolute left-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: product.inStock ? 'var(--bg-card)' : '#FEE2E2',
              color: product.inStock ? 'var(--text-primary)' : '#991B1B',
            }}
          >
            {product.inStock ? 'Sotuvda bor' : 'Hozircha tugagan'}
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {product.category}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h2 className="text-xl font-semibold leading-snug">{product.name}</h2>
              <span className="shrink-0 text-lg font-semibold">{formatUZS(product.price)}</span>
            </div>
            {product.description && (
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {product.description}
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                O‘lchamni tanlang
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                {selectedSize}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className="min-w-[46px] cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-medium transition-all"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-card)',
                      color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    }}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAdd}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            {added ? (
              <>
                <Check className="h-4 w-4" />
                Savatga qo‘shildi
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                {product.inStock ? 'Savatga qo‘shish' : 'Sotuvda mavjud emas'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
