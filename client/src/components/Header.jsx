import { Moon, Sun, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Header({ darkMode, onToggleTheme }) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: darkMode ? 'rgba(28, 27, 25, 0.94)' : 'rgba(252, 251, 248, 0.94)',
        borderColor: 'var(--border-hairline)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-3 no-underline">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold tracking-wider"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            PM
          </div>
          <div>
            <h1
              className="font-editorial text-xl font-bold leading-none tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              ProMen
            </h1>
            <p className="mt-1 text-xs leading-none" style={{ color: 'var(--text-muted)' }}>
              O‘zbekiston bo‘ylab yetkazib berish
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/admin"
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold no-underline transition-opacity hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Admin panel</span>
          </Link>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Mavzuni almashtirish"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition-opacity hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
