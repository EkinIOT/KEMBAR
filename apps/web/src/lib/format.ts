const nf = new Intl.NumberFormat('id-ID');

export const rupiah = (n: number) => 'Rp' + nf.format(Math.round(n));
export const num = (n: number, digits = 0) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
export const pct = (n: number, digits = 0) => `${num(n * 100, digits)}%`;

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${num(n / 1024)} KB`;
  return `${num(n / 1024 / 1024, 1)} MB`;
}

export function dateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const LEVEL_LABEL = { tinggi: 'Indikasi tinggi', sedang: 'Indikasi sedang', rendah: 'Indikasi rendah' } as const;

export const SIGNAL_LABEL = {
  text: 'Kalimat sama',
  typo: 'Salah ketik sama',
  price: 'Pola harga',
  meta: 'Metadata',
} as const;

/** Peluang tidak pernah ditulis 1,00: model ini tidak sepasti itu. */
export const prob = (p: number) => (p >= 0.995 ? '> 0,99' : p < 0.005 ? '< 0,01' : num(p, 2));
