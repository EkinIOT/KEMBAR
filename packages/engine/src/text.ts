import type { Word } from './types';

export const SHINGLE_SIZE = 5;

/** Huruf kecil, tanpa diakritik. */
export function fold(s: string): string {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * Memecah teks menjadi kata beserta posisinya. Angka tidak dihitung sebagai kata
 * karena harga dan tanggal memang selalu berbeda antarpenawar.
 */
export function tokenize(text: string): Word[] {
  const out: Word[] = [];
  const re = /[\p{L}][\p{L}\p{M}'-]*/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const w = fold(m[0]).replace(/^['-]+|['-]+$/g, '');
    if (w.length === 0) continue;
    out.push({ w, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

export function shingleKeys(words: Word[], k = SHINGLE_SIZE): string[] {
  const keys: string[] = [];
  for (let i = 0; i + k <= words.length; i++) {
    let s = words[i].w;
    for (let j = 1; j < k; j++) s += ' ' + words[i + j].w;
    keys.push(s);
  }
  return keys;
}

export function vocabulary(words: Word[]): Map<string, number> {
  const v = new Map<string, number>();
  for (const { w } of words) v.set(w, (v.get(w) ?? 0) + 1);
  return v;
}

/**
 * Membaca angka format Indonesia: 1.250.000 atau 1.250.000,00 atau 1250000.
 * Mengembalikan null kalau bukan angka uang yang masuk akal.
 */
export function parseRupiah(raw: string): number | null {
  let s = raw.replace(/^rp\.?\s*/i, '').trim();
  if (!/^\d[\d.,]*$/.test(s)) return null;
  // Desimal koma di akhir (,00 / ,5)
  s = s.replace(/,(\d{1,2})$/, '.$1');
  // Titik ribuan
  if (/^\d{1,3}(\.\d{3})+(\.\d{1,2})?$/.test(s)) {
    const parts = s.split('.');
    const last = parts[parts.length - 1];
    if (last.length <= 2 && parts.length > 2) {
      s = parts.slice(0, -1).join('') + '.' + last;
    } else {
      s = parts.join('');
    }
  }
  s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Jarak Damerau-Levenshtein terbatas (berhenti kalau melewati max). */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  let prev2 = new Array<number>(m + 1).fill(0);
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = new Array<number>(m + 1);
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[m];
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((x, y) => x - y);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}

export function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const mu = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / (xs.length - 1));
}
