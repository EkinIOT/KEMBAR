import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'kembar-theme';
const THEME_COLOR: Record<Theme, string> = { light: '#F6F6F3', dark: '#131614' };

const saved = (): Theme | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
};

const system = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** Tema mengikuti pengaturan sistem sampai pengguna memilih sendiri; pilihan itu disimpan di peramban. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => saved() ?? system());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => {
      if (!saved()) setTheme(system());
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* penyimpanan tidak tersedia: tema tetap berganti untuk sesi ini */
    }
    setTheme(next);
  };

  return { theme, toggle };
}
