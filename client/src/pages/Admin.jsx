import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Package,
  ShoppingBag,
  ArrowLeft,
  Check,
  X,
  Users,
  Eye,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { CATEGORIES, formatUZS, getImageUrl, getTelegramWebApp, apiUrl } from '../utils/format';

const PRODUCT_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');
const ORDER_STATUSES = ['New', 'Confirmed', 'Shipped', 'Delivered'];

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: 'Poyabzal',
  sizes: '40, 41, 42, 43, 44, 45',
  image: '',
  watermarkLabel: '',
  inStock: true,
  featured: true,
};

export default function Admin() {
  const [passcode, setPasscode] = useState(() => sessionStorage.getItem('promen_admin_code') || '');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState('products'); // 'products' | 'orders'
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: string }

  const formRef = useRef(null);
  const titleInputRef = useRef(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const getAuthHeaders = (codeOverride) => {
    const headers = {};
    const tg = getTelegramWebApp();
    if (tg?.initData) {
      headers['x-telegram-init-data'] = tg.initData;
    }
    const activeCode = codeOverride !== undefined ? codeOverride : passcode;
    if (activeCode) {
      headers['x-admin-passcode'] = activeCode;
    }
    return headers;
  };

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (tg?.initData || passcode) {
      verifyAdmin(passcode);
    } else {
      setAuthChecking(false);
    }
  }, []);

  const verifyAdmin = async (code = '') => {
    setAuthError('');
    setAuthChecking(true);
    try {
      const res = await fetch(apiUrl('/api/admin/verify'), {
        method: 'POST',
        headers: getAuthHeaders(code),
      });
      if (!res.ok) {
        sessionStorage.removeItem('promen_admin_code');
        setAuthenticated(false);
        if (code) setAuthError('Parol noto‘g‘ri');
        return;
      }
      if (code) {
        sessionStorage.setItem('promen_admin_code', code);
        setPasscode(code);
      }
      setAuthenticated(true);
      loadData(code);
    } catch {
      setAuthError('Serverga ulanib bo‘lmadi');
    } finally {
      setAuthChecking(false);
    }
  };

  const loadData = async (code = passcode) => {
    setLoading(true);
    try {
      const headers = getAuthHeaders(code);
      const [statsRes, prodRes, ordRes] = await Promise.all([
        fetch(apiUrl('/api/analytics/stats'), { headers }),
        fetch(apiUrl('/api/products?all=true')),
        fetch(apiUrl('/api/orders'), { headers }),
      ]);
      const statsData = await statsRes.json();
      const prodData = await prodRes.json();
      const ordData = await ordRes.json();
      if (statsRes.ok) setStats(statsData);
      if (Array.isArray(prodData)) setProducts(prodData);
      if (Array.isArray(ordData)) setOrders(ordData);
    } catch (err) {
      showToast('error', `Ma’lumotlarni yuklashda xato: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    verifyAdmin(passcodeInput.trim());
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(apiUrl('/api/upload'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Yuklashda xato');
      setForm((prev) => ({ ...prev, image: data.url }));
      showToast('success', 'Rasm muvaffaqiyatli yuklandi');
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCategoryChange = (cat) => {
    const defaultSizes =
      cat === 'Poyabzal'
        ? '40, 41, 42, 43, 44, 45'
        : cat === 'Kepka & Shapka'
        ? 'Universal'
        : 'S, M, L, XL, XXL';

    setForm((prev) => ({
      ...prev,
      category: cat,
      sizes: editingId ? prev.sizes : defaultSizes,
    }));
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setEditingName('');
    setForm(emptyForm);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = editingId ? apiUrl(`/api/products/${editingId}`) : apiUrl('/api/products');
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          sizes: form.sizes
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Saqlashda xatolik');

      const wasEditing = Boolean(editingId);
      handleCancelForm();
      showToast('success', wasEditing ? 'Mahsulot yangilandi' : 'Yangi mahsulot qo‘shildi');
      await loadData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product._id);
    setEditingName(product.name);
    setForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      category: product.category,
      sizes: (product.sizes || []).join(', '),
      image: product.image,
      watermarkLabel: product.watermarkLabel || '',
      inStock: product.inStock,
      featured: Boolean(product.featured),
    });
    setShowForm(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      titleInputRef.current?.focus();
    }, 60);
  };

  const handleToggleStock = async (product) => {
    const nextState = !product.inStock;
    // Optimistic update
    setProducts((prev) =>
      prev.map((p) => (p._id === product._id ? { ...p, inStock: nextState } : p))
    );

    try {
      const res = await fetch(apiUrl(`/api/products/${product._id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ inStock: nextState }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Holatni o‘zgartirib bo‘lmadi');

      setProducts((prev) => prev.map((p) => (p._id === product._id ? data : p)));
      showToast(
        'success',
        `${product.name}: ${data.inStock ? 'Qoldi' : 'Qolmadi'} deb belgilandi`
      );
    } catch (err) {
      // Rollback
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? { ...p, inStock: product.inStock } : p))
      );
      showToast('error', err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      const res = await fetch(apiUrl(`/api/products/${id}`), {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'O‘chirishda xatolik');

      setConfirmDeleteId(null);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      showToast('success', 'Mahsulot o‘chirildi');
      loadData();
    } catch (err) {
      setConfirmDeleteId(null);
      showToast('error', err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Holatni yangilab bo‘lmadi');

      setOrders((prev) => prev.map((o) => (o._id === orderId ? data : o)));
      showToast('success', `Buyurtma holati "${status}" ga o‘zgartirildi`);
      loadData();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  if (authChecking) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-sm items-center justify-center px-4">
        <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
          Tekshirilmoqda...
        </p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-[80vh] max-w-sm items-center px-4">
        <form
          onSubmit={handleLoginSubmit}
          className="w-full rounded-3xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--bg-card-muted)' }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="font-editorial text-center text-2xl font-bold">Admin Panel</h2>
          <p className="mt-1 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Kirish uchun admin parolni kiriting
          </p>

          {authError && (
            <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-center text-xs text-red-600">
              {authError}
            </p>
          )}

          <input
            type="password"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="Admin parol..."
            className="mt-4 min-h-[48px] w-full rounded-xl border px-4 py-3 text-base outline-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />

          <button
            type="submit"
            className="mt-3 min-h-[48px] w-full cursor-pointer rounded-xl text-sm font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Kirish
          </button>

          <Link
            to="/"
            className="mt-4 flex min-h-[44px] items-center justify-center gap-1.5 text-sm no-underline"
            style={{ color: 'var(--text-muted)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            Do‘konga qaytish
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-5">
      {/* Floating Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-50 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <Check className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm no-underline"
            style={{ color: 'var(--text-muted)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            Do‘konga qaytish
          </Link>
          <h1 className="font-editorial mt-1 text-2xl font-bold">ProMen Admin</h1>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-semibold"
            style={{
              backgroundColor: tab === 'products' ? 'var(--accent)' : 'var(--bg-card)',
              color: tab === 'products' ? 'var(--accent-text)' : 'var(--text-primary)',
              borderColor: tab === 'products' ? 'var(--accent)' : 'var(--border-hairline)',
            }}
          >
            <Package className="h-4 w-4" />
            Mahsulotlar ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-4 text-xs font-semibold"
            style={{
              backgroundColor: tab === 'orders' ? 'var(--accent)' : 'var(--bg-card)',
              color: tab === 'orders' ? 'var(--accent-text)' : 'var(--text-primary)',
              borderColor: tab === 'orders' ? 'var(--accent)' : 'var(--border-hairline)',
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            Buyurtmalar ({orders.length})
          </button>
        </div>
      </div>

      {/* Dashboard Stats Cards */}
      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div
            className="rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Users className="h-4 w-4" />
              <span>Jami /start bosganlar</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold">{stats.totalBotUsers}</p>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Eye className="h-4 w-4" />
              <span>Mini App’ga kirganlar</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold">{stats.miniAppVisits}</p>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <ShoppingBag className="h-4 w-4" />
              <span>Jami zakazlar</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold">{stats.totalOrders}</p>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Package className="h-4 w-4" />
              <span>Jami tovarlar</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold">{stats.totalProducts}</p>
          </div>

          <div
            className="col-span-2 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--bg-card-muted)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <TrendingUp className="h-4 w-4" />
              <span>Jami zakaz summasi</span>
            </div>
            <p className="mt-1.5 text-xl font-bold">{formatUZS(stats.totalRevenueUZS)}</p>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              Tasdiqlangan/Yetkazilgan: {formatUZS(stats.confirmedRevenueUZS)}
            </p>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  handleCancelForm();
                } else {
                  setEditingId(null);
                  setEditingName('');
                  setForm(emptyForm);
                  setShowForm(true);
                  setTimeout(() => titleInputRef.current?.focus(), 60);
                }
              }}
              className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {showForm ? (
                <>
                  <X className="h-4 w-4" />
                  <span>Formani yopish</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Yangi mahsulot qo‘shish</span>
                </>
              )}
            </button>
          </div>

          {showForm && (
            <form
              ref={formRef}
              onSubmit={handleSaveProduct}
              className="scroll-mt-24 space-y-3.5 rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">
                  {editingId
                    ? `Mahsulotni tahrirlash: ${editingName}`
                    : 'Yangi mahsulot qo‘shish'}
                </h3>
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelForm}
                    className="min-h-[36px] cursor-pointer rounded-lg border px-3 text-xs font-medium"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    Bekor qilish
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Nomi *
                  </label>
                  <input
                    ref={titleInputRef}
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Narxi (UZS) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Kategoriya *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    O‘lchamlar (vergul bilan)
                  </label>
                  <input
                    value={form.sizes}
                    onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                    placeholder="40, 41, 42, 43, 44, 45"
                    className="min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Rasm (Fayl yuklang yoki URL kiriting) *
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    required
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="/uploads/... yoki https://..."
                    className="min-h-[44px] flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                  <label
                    className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-card-muted)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Yuklanmoqda...' : 'Fayl yuklash'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Tavsif
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={form.inStock}
                      onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    />
                    Sotuvda mavjud (Qoldi)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    />
                    Hero vitrinada ko‘rsatish
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-sm font-semibold disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Check className="h-4 w-4" />
                  {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Yuklanmoqda...
            </p>
          ) : (
            <div className="space-y-3">
              {products.map((product) => (
                <div
                  key={product._id}
                  className="flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <img
                      src={getImageUrl(product.image)}
                      alt={product.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      style={{ backgroundColor: 'var(--bg-card-muted)' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="truncate text-sm font-semibold">{product.name}</h4>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            product.inStock
                              ? 'bg-emerald-500/15 text-emerald-700'
                              : 'bg-red-500/15 text-red-600'
                          }`}
                        >
                          {product.inStock ? 'Qoldi' : 'Qolmadi'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {product.category} • {formatUZS(product.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStock(product)}
                      className="min-h-[40px] cursor-pointer rounded-lg border px-3 text-xs font-semibold"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-secondary)',
                      }}
                    >
                      {product.inStock ? 'Qolmadi' : 'Qoldi'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(product)}
                      className="flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border px-3 text-xs font-medium"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Tahrirlash</span>
                    </button>

                    {confirmDeleteId === product._id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product._id)}
                          className="min-h-[40px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-semibold text-white"
                        >
                          Tasdiqlash
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] cursor-pointer rounded-lg border px-2.5 text-xs"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          Bekor
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(product._id)}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border text-red-600"
                        style={{ borderColor: 'var(--border-hairline)' }}
                        aria-label="O‘chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-center text-sm"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-muted)',
              }}
            >
              Hozircha buyurtmalar yo‘q.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order._id}
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold">{order.orderNumber}</span>
                    <span className="ml-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {new Date(order.createdAt).toLocaleString('uz-UZ')}
                    </span>
                  </div>

                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateOrderStatus(order._id, e.target.value)}
                    className="min-h-[40px] rounded-xl border px-3 text-xs font-semibold outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-2.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>{order.customerName}</strong> •{' '}
                    {order.phone} • {order.region}
                  </p>
                  {order.address && <p className="mt-0.5 text-xs">Manzil: {order.address}</p>}
                </div>

                <div
                  className="mt-3 space-y-1 border-t pt-2.5 text-xs"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.name} ({item.size}) × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatUZS(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-1.5 text-sm font-bold">
                    <span>Jami:</span>
                    <span>{formatUZS(order.totalUZS)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
