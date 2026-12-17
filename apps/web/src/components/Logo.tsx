/** Dua lembar yang bertumpuk. Bagian yang menumpuk distabilo: itulah yang dicari KEMBAR. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="3" width="15" height="20" rx="1.5" style={{ fill: 'var(--logo-back)', stroke: 'var(--logo-back-rule)' }} strokeWidth="1.8" />
      <rect x="12" y="9" width="15" height="20" rx="1.5" style={{ fill: 'var(--sheet)', stroke: 'var(--ink)' }} strokeWidth="1.8" />
      <rect x="12.9" y="9.9" width="5.2" height="12.2" fill="#FFE24A" />
      <path d="M15 14h9M15 18h9M15 22h6" style={{ stroke: 'var(--ink)' }} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
