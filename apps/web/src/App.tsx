import { useEffect, useState } from 'react';
import { Logo } from './components/Logo';
import { useOutboundRequests } from './lib/network';
import { useTheme } from './lib/theme';
import { Periksa } from './views/Periksa';
import { ModeUji } from './views/ModeUji';
import { CaraKerja } from './views/CaraKerja';

type Route = 'periksa' | 'uji' | 'cara-kerja';

const routeFromHash = (): Route => {
  const h = location.hash.replace(/^#\/?/, '').split(/[/?#]/)[0];
  return h === 'uji' || h === 'cara-kerja' ? h : 'periksa';
};

const TITLES: Record<Route, string> = {
  periksa: 'Periksa paket tender',
  uji: 'Mode uji',
  'cara-kerja': 'Cara kerja dan akurasi',
};

export function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const outbound = useOutboundRequests();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';

  useEffect(() => {
    const on = () => {
      setRoute(routeFromHash());
      if (!location.hash.includes('#cara-kerja/')) window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    document.title = `${TITLES[route]} | KEMBAR`;
  }, [route]);

  const link = (r: Route, label: string) => (
    <a href={`#/${r === 'periksa' ? '' : r}`} aria-current={route === r ? 'page' : undefined}>
      {label}
    </a>
  );

  return (
    <>
      <a className="skip" href="#main">
        Lewati ke konten utama
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#/" aria-label="KEMBAR, ke halaman Periksa">
            <Logo />
            KEMBAR
          </a>
          <nav className="nav" aria-label="Menu utama">
            {link('periksa', 'Periksa')}
            {link('uji', 'Mode uji')}
            {link('cara-kerja', 'Cara kerja')}
          </nav>
          <p className="privacy" title="Dihitung dari Resource Timing API peramban: permintaan fetch, XHR, atau beacon sejak halaman dibuka.">
            <span className="privacy-count" data-warn={outbound > 0} aria-live="polite">
              {outbound} unggahan
            </span>
            <span>Berkas hanya dibaca di peramban ini.</span>
          </p>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggle}
            aria-label={dark ? 'Ganti ke tampilan terang' : 'Ganti ke tampilan gelap'}
            title={dark ? 'Tampilan terang' : 'Tampilan gelap'}
          >
            {dark ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              </svg>
            )}
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {route === 'periksa' && <Periksa />}
        {route === 'uji' && <ModeUji />}
        {route === 'cara-kerja' && <CaraKerja />}
      </main>
      <footer className="footer">
        <span>KEMBAR 1.0, TECHCOMFEST 2027, Sub-tema Smart Governance &amp; Public Service (SDG 16).</span>
        <span>Hasil pemeriksaan adalah indikasi untuk diklarifikasi, bukan bukti persekongkolan.</span>
      </footer>
    </>
  );
}
