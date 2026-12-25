import { useState, useEffect } from 'react';
import { X, Minus, Plus, Trash2, CheckCircle2, ArrowLeft, ShoppingBag } from 'lucide-react';
import { formatUZS, getImageUrl, getTelegramWebApp, UZBEKISTAN_REGIONS, apiUrl } from '../utils/format';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) {
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'success'
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('+998');
  const [region, setRegion] = useState('Toshkent shahri');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    const tg = getTelegramWebApp();
    const user = tg?.initDataUnsafe?.user;
    if (user && !customerName) {
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
      if (fullName) setCustomerName(fullName);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalUZS = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setCreatedOrder(null);
    }
    setError('');
    onClose();
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !phone.trim() || !region.trim()) {
      setError('Iltimos, ism, telefon raqam va hududni kiriting.');
      return;
    }

    setSubmitting(true);
    try {
      const tg = getTelegramWebApp();
      const user = tg?.initDataUnsafe?.user;

      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          region,
          address: address.trim(),
          telegramUser: user
            ? {
                id: String(user.id || ''),
                username: user.username || '',
                firstName: user.first_name || '',
              }
            : {},
          items: cart.map((item) => ({
            productId: item._id,
            name: item.name,
            price: item.price,
            size: item.size,
            quantity: item.quantity,
            image: item.image,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Buyurtma yuborishda xatolik yuz berdi');
      }

      setCreatedOrder(data.order);
      onClearCart();
      setStep('success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="flex h-[100dvh] w-full max-w-md flex-col sm:border-l sm:rounded-l-3xl"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="mr-1 cursor-pointer rounded-full p-1 hover:opacity-70"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="text-base font-semibold">
              {step === 'cart' && `Savat (${cart.length})`}
              {step === 'checkout' && 'Buyurtmani rasmiylashtirish'}
              {step === 'success' && 'Buyurtma qabul qilindi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border"
            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-card)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'success' && createdOrder && (
            <div className="flex flex-col items-center py-8 text-center">
              <div
                className="mb-4 flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--bg-card-muted)' }}
              >
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold">Rahmat, {createdOrder.customerName}!</h3>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
                Buyurtma raqami: <strong style={{ color: 'var(--text-primary)' }}>{createdOrder.orderNumber}</strong>
              </p>
              <p className="mt-3 max-w-xs text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tez orada menejerimiz (@Pro_MEN1) siz bilan bog‘lanib, yetkazib berishni tasdiqlaydi.
              </p>
              <div
                className="mt-6 w-full rounded-2xl border p-4 text-left text-sm"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Hudud:</span>
                  <span className="font-medium">{createdOrder.region}</span>
                </div>
                <div className="mt-2 flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Jami summa:</span>
                  <span className="font-semibold">{formatUZS(createdOrder.totalUZS)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="mt-6 w-full cursor-pointer rounded-2xl py-3.5 text-sm font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Do‘konga qaytish
              </button>
            </div>
          )}

          {step === 'cart' && cart.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div
                className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'var(--bg-card-muted)', color: 'var(--text-muted)' }}
              >
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium">Savatingiz hozircha bo‘sh</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Yoqqan mahsulotingizni tanlab, savatga qo‘shing.
              </p>
            </div>
          )}

          {step === 'cart' && cart.length > 0 && (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={`${item._id}-${item.size}`}
                  className="flex gap-3 rounded-2xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <img
                    src={getImageUrl(item.image)}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                    style={{ backgroundColor: 'var(--bg-card-muted)' }}
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-medium leading-snug">{item.name}</h4>
                        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                          O‘lcham: {item.size}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item._id, item.size)}
                        className="cursor-pointer p-1 opacity-60 hover:opacity-100"
                        aria-label="O‘chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {formatUZS(item.price * item.quantity)}
                      </span>
                      <div
                        className="flex items-center gap-2 rounded-xl border px-2 py-1"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item._id, item.size, -1)}
                          className="cursor-pointer p-0.5"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[18px] text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item._id, item.size, 1)}
                          className="cursor-pointer p-0.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Ismingiz *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Masalan: Jasur Karimov"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Telefon raqam *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Shahar / Viloyat *
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {UZBEKISTAN_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Aniq manzil yoki izoh (ixtiyoriy)
                </label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Tuman, ko‘cha, mo‘ljal..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && cart.length > 0 && (
          <div
            className="border-t p-5"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-secondary)',
            }}
          >
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Jami summa
              </span>
              <span className="text-lg font-semibold">{formatUZS(totalUZS)}</span>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full cursor-pointer rounded-2xl py-3.5 text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Buyurtma berish
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full cursor-pointer rounded-2xl py-3.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {submitting ? 'Yuborilmoqda...' : 'Buyurtmani tasdiqlash'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
