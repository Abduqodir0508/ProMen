import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { formatUZS, getImageUrl, getProductTitle, getProductCover } from '../utils/format';

export default function HeroShowcase({ products, onSelectProduct, onQuickAdd }) {
  const [index, setIndex] = useState(0);

  if (!products || products.length === 0) return null;

  const total = products.length;
  const activeIndex = ((index % total) + total) % total;
  const prevIndex = (activeIndex - 1 + total) % total;
  const nextIndex = (activeIndex + 1) % total;

  const active = products[activeIndex];
  const prevItem = total > 1 ? products[prevIndex] : null;
  const nextItem = total > 1 ? products[nextIndex] : null;

  const activeTitle = getProductTitle(active);
  const watermark =
    active.watermarkLabel ||
    activeTitle.split(' ')[0]?.toUpperCase() ||
    'PROMEN';

  const goPrev = () => setIndex((i) => i - 1);
  const goNext = () => setIndex((i) => i + 1);

  const handleDragEnd = (_event, info) => {
    if (info.offset.x < -50 || info.velocity.x < -300) {
      goNext();
    } else if (info.offset.x > 50 || info.velocity.x > 300) {
      goPrev();
    }
  };

  return (
    <section
      className="relative mb-7 overflow-hidden rounded-3xl border px-4 pb-6 pt-5"
      style={{
        backgroundColor: 'var(--bg-card-muted)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Oversized faint background word */}
      <div className="pointer-events-none absolute inset-x-0 top-6 flex select-none items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={watermark}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 0.08, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="font-editorial whitespace-nowrap text-[84px] font-bold leading-none tracking-[0.14em] sm:text-[120px]"
            style={{ color: 'var(--text-primary)' }}
          >
            {watermark}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Carousel Stage with Peek Cards */}
      <div className="relative z-10 flex items-center justify-center py-2">
        {prevItem && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Oldingi mahsulot"
            className="hidden cursor-pointer overflow-hidden rounded-2xl border opacity-45 transition-opacity hover:opacity-75 sm:block"
            style={{
              width: 92,
              height: 112,
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <img
              src={getImageUrl(getProductCover(prevItem))}
              alt={getProductTitle(prevItem)}
              className="h-full w-full object-cover"
            />
          </button>
        )}

        <motion.div
          key={active._id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          onDragEnd={handleDragEnd}
          initial={{ opacity: 0, scale: 0.94, x: 24 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          onClick={() => onSelectProduct(active)}
          className="mx-3 aspect-square w-56 cursor-pointer overflow-hidden rounded-3xl border shadow-sm sm:w-64"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <img
            src={getImageUrl(getProductCover(active))}
            alt={activeTitle}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </motion.div>

        {nextItem && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Keyingi mahsulot"
            className="hidden cursor-pointer overflow-hidden rounded-2xl border opacity-45 transition-opacity hover:opacity-75 sm:block"
            style={{
              width: 92,
              height: 112,
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <img
              src={getImageUrl(getProductCover(nextItem))}
              alt={getProductTitle(nextItem)}
              className="h-full w-full object-cover"
            />
          </button>
        )}
      </div>

      {/* Controls & Active Item Info */}
      <div className="relative z-10 mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Oldingi"
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <div className="flex items-center justify-center gap-2">
            <p
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {active.category}
            </p>
            {!active.inStock && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-semibold text-red-800">
                Qolmadi
              </span>
            )}
          </div>
          <h2
            onClick={() => onSelectProduct(active)}
            className="font-editorial mt-1 line-clamp-2 cursor-pointer text-xl font-semibold leading-tight sm:text-2xl"
          >
            {activeTitle}
          </h2>
          <p className="mt-1 text-base font-bold">{formatUZS(active.price)}</p>
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Keyingi"
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Hero CTA */}
      <div className="relative z-10 mt-4 flex gap-2.5">
        <button
          type="button"
          onClick={() => onSelectProduct(active)}
          className="min-h-[48px] flex-1 cursor-pointer rounded-2xl border px-4 text-sm font-semibold transition-opacity hover:opacity-85"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          O‘lcham / Rang tanlash
        </button>
        <button
          type="button"
          disabled={!active.inStock}
          onClick={() => onQuickAdd(active)}
          className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <ShoppingBag className="h-4 w-4" />
          Savatga qo‘shish
        </button>
      </div>
    </section>
  );
}
