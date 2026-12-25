import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Check, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatUZS, getImageUrl, getProductTitle, getProductCover } from '../utils/format';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      const availableSizes = product.sizes?.length > 0 ? product.sizes : ['S', 'M', 'L'];
      setSelectedSize(availableSizes[0]);
      setSelectedVariantIdx(0);
      setGalleryIdx(0);
      setAdded(false);
    }
  }, [product]);

  if (!product) return null;

  const title = getProductTitle(product);
  const variants = product.variants || [];
  const activeVariant = variants[selectedVariantIdx] || null;
  const galleryRefs =
    activeVariant?.refs?.length > 0
      ? activeVariant.refs
      : [getProductCover(product)].filter(Boolean);

  const safeGalleryIdx = galleryIdx % Math.max(1, galleryRefs.length);
  const currentRef = galleryRefs[safeGalleryIdx] || getProductCover(product);

  const sizes = product.sizes?.length > 0 ? product.sizes : ['S', 'M', 'L'];

  const handleSelectVariant = (idx) => {
    setSelectedVariantIdx(idx);
    setGalleryIdx(0);
  };

  const handleDragEnd = (_e, info) => {
    if (galleryRefs.length <= 1) return;
    if (info.offset.x < -40) {
      setGalleryIdx((i) => (i + 1) % galleryRefs.length);
    } else if (info.offset.x > 40) {
      setGalleryIdx((i) => (i - 1 + galleryRefs.length) % galleryRefs.length);
    }
  };

  const handleAdd = () => {
    if (!product.inStock || !selectedSize) return;
    onAddToCart(product, selectedSize, activeVariant);
    setAdded(true);
    setTimeout(() => {
      onClose();
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border sm:rounded-3xl"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swipeable Gallery */}
        <div
          className="relative aspect-[4/3] w-full overflow-hidden"
          style={{ backgroundColor: 'var(--bg-card-muted)' }}
        >
          <motion.img
            key={currentRef}
            src={getImageUrl(currentRef)}
            alt={title}
            drag={galleryRefs.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full object-cover"
            draggable={false}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="absolute right-3.5 top-3.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X className="h-4 w-4" />
          </button>

          <span
            className="absolute left-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: product.inStock ? 'var(--bg-card)' : '#FEE2E2',
              color: product.inStock ? 'var(--text-primary)' : '#991B1B',
            }}
          >
            {product.inStock ? 'Qoldi • Sotuvda bor' : 'Qolmadi'}
          </span>

          {galleryRefs.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setGalleryIdx((i) => (i - 1 + galleryRefs.length) % galleryRefs.length)
                }
                aria-label="Oldingi rasm"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setGalleryIdx((i) => (i + 1) % galleryRefs.length)}
                aria-label="Keyingi rasm"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-2.5 py-1">
                {galleryRefs.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setGalleryIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeGalleryIdx ? 'w-4 bg-white' : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {product.category}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h2 className="font-editorial text-2xl font-bold leading-snug">{title}</h2>
              <span className="shrink-0 text-lg font-bold">{formatUZS(product.price)}</span>
            </div>
            {product.description && (
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {product.description}
              </p>
            )}
          </div>

          {/* Color Swatches */}
          {variants.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Rangni tanlang
                </span>
                <span className="text-xs font-semibold">{activeVariant?.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={`${v.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectVariant(idx)}
                      className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-card)',
                        color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      }}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: v.hex || '#111827' }}
                      />
                      <span>{v.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sizes */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                O‘lchamni tanlang
              </span>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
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
                    className="min-h-[44px] min-w-[48px] cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all"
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
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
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
                {product.inStock ? 'Savatga qo‘shish' : 'Qolmadi (Sotuvda yo‘q)'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
