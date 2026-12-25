import { Store, ShoppingBag, PhoneCall } from 'lucide-react';

export default function BottomNav({ activeTab, onSelectTab, cartCount, onOpenCart }) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-4 py-2.5">
        <button
          type="button"
          onClick={() => onSelectTab('shop')}
          className="flex cursor-pointer flex-col items-center gap-1 px-4 py-1 text-xs font-medium"
          style={{
            color: activeTab === 'shop' ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          <Store className="h-5 w-5" />
          <span>Do‘kon</span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex cursor-pointer flex-col items-center gap-1 px-4 py-1 text-xs font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          <div className="relative">
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span
                className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                {cartCount}
              </span>
            )}
          </div>
          <span>Savat</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('contact')}
          className="flex cursor-pointer flex-col items-center gap-1 px-4 py-1 text-xs font-medium"
          style={{
            color: activeTab === 'contact' ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          <PhoneCall className="h-5 w-5" />
          <span>Aloqa</span>
        </button>
      </div>
    </nav>
  );
}
