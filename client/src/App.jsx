import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Storefront from './pages/Storefront';
import Admin from './pages/Admin';
import { getTelegramWebApp } from './utils/format';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('promen_theme');
    if (saved) return saved === 'dark';
    return false; // Default to warm cream/ivory light theme
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('promen_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('promen_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (tg) {
      tg.ready();
      tg.expand();
      try {
        tg.setHeaderColor(darkMode ? '#1C1B19' : '#FCFBF8');
        tg.setBackgroundColor(darkMode ? '#141413' : '#F7F4EE');
      } catch {
        // Ignore on older Telegram WebApp clients
      }
    }
  }, [darkMode]);

  return (
    <BrowserRouter>
      <div className="min-h-screen">
        <Header darkMode={darkMode} onToggleTheme={() => setDarkMode((d) => !d)} />
        <Routes>
          <Route path="/" element={<Storefront />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
