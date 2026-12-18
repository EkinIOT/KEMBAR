export function Logo() {
  return (
    <svg width="34" height="36" viewBox="0 0 34 36" aria-hidden="true">
      <rect x="2" y="3" width="21" height="26" rx="2" transform="rotate(-7 12 16)" fill="#ffda38" stroke="currentColor" strokeWidth="2"/>
      <rect x="10" y="7" width="21" height="26" rx="2" fill="var(--sheet)" stroke="currentColor" strokeWidth="2"/>
      <path stroke="#ffda38" strokeWidth="6" d="M13 20h15"/>
      <path stroke="currentColor" strokeWidth="1.8" d="M14 14h13M14 20h13M14 26h8"/>
    </svg>
  );
}

const paths = {
  lock: 'M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  folder: 'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
  file: 'M4 4a2 2 0 0 1 2-2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM14 2v6h6M9 13h6M9 17h4',
  play: 'M6 4.5v15l13-7.5Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  down: 'M6 9l6 6 6-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.5 9a2.6 2.6 0 1 1 4.1 2.3c-1.2.8-1.6 1.2-1.6 2.4M12 17h.01',
  settings: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  link: 'M10 13a4.5 4.5 0 0 0 6.5 0l3-3a4.6 4.6 0 0 0-6.5-6.5l-2 2M14 11a4.5 4.5 0 0 0-6.5 0l-3 3a4.6 4.6 0 0 0 6.5 6.5l2-2',
  back: 'M20 12H4m6-6-6 6 6 6',
  close: 'M6 6l12 12M6 18 18 6',
};
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

/** Folder dan lembar penawaran pada area seret berkas. */
export function FolderArt() {
  return (
    <svg className="folder-art" viewBox="0 0 138 105" width="138" height="105" aria-hidden="true">
      <ellipse cx="68" cy="96" rx="55" ry="4" fill="#162023" opacity=".09"/>
      <g stroke="#282922" strokeLinejoin="round" strokeWidth="1.8">
        <path d="M17 90 11 29q0-5 5-5h30l9 8h58q5 0 5 5l-1 53Z" fill="#ecb82c"/>
        <g className="folder-pages">
          <g transform="rotate(-10 63 54)">
            <rect x="30" y="11" width="64" height="73" rx="2" fill="#fffef7"/>
            <path d="M38 20h21m-21 6h33m-33 6h34" stroke="#a1a197" strokeWidth="2"/>
          </g>
          <g transform="rotate(8 79 49)">
            <path d="M50 8h47l12 12v58H50Z" fill="white"/>
            <path d="M97 8v12h12" fill="#eee"/>
            <path d="M58 19h17m-17 7h32m-32 8h41" stroke="#8c8d82" strokeWidth="2"/>
            <path d="M57 34h25" stroke="#ffdb2d" strokeWidth="6" opacity=".8"/>
          </g>
        </g>
        <path d="M17 90 23 47q1-5 6-5h93q5 0 4 5l-8 43q-1 4-6 4H22q-5 0-5-4Z" fill="#ffda38"/>
        <path d="M24 48q1-4 6-4h90" fill="none" stroke="#ffef96"/>
        <path d="M28 86h22" strokeLinecap="round"/>
        <path d="M72 58v20m-8-12 8-8 8 8" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
      </g>
    </svg>
  );
}
