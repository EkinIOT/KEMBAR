import type { PriceEvidence, PriceRow } from '../types';
import { fold, median, parseRupiah, std } from '../text';

const MONEY = /(?:rp\.?\s*)?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|(?:rp\.?\s*)?\d{4,}(?:,\d{1,2})?/gi;
const YEAR = /^(19|20)\d{2}$/;
const SKIP = /^(jumlah|total|sub ?total|ppn|pajak|terbilang|grand|dibulatkan|pembulatan|nilai penawaran)/;

/** Kunci pencocokan item: huruf dan angka saja, spasi tunggal. */
export function itemKey(label: string): string {
  return fold(label)
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(m1|m2|m3|m|ls|unit|bh|buah|set|kg|ttk|titik|lot|ltr|liter|ton|ha|org|oh)\s*$/, '')
    .trim();
}

/**
 * Membaca baris tabel harga dari teks. Satu baris dianggap item kalau ada uraian
 * berupa kata dan minimal satu angka uang (>= 1.000). Harga satuan diambil dari
 * angka uang kedua dari belakang (kolom terakhir biasanya jumlah).
 * Baris dengan kurang dari dua angka uang tidak dibaca.
 */
export function extractPrices(lines: string[]): PriceRow[] {
  const rows: PriceRow[] = [];
  lines.forEach((line, idx) => {
    // Kalimat panjang bukan baris tabel (misalnya kalimat yang menyebut nomor tender).
    if (line.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length > 14) return;
    const matches = [...line.matchAll(MONEY)].filter((m) => !YEAR.test(m[0].trim()));
    const amounts = matches
      .map((m) => ({ v: parseRupiah(m[0]), at: m.index ?? 0 }))
      .filter((x): x is { v: number; at: number } => x.v !== null && x.v >= 1000);
    // Baris tabel harga hampir selalu punya harga satuan dan jumlah. Satu angka saja
    // biasanya nomor tender, nomor kontrak, atau total, jadi dilewati.
    if (amounts.length < 2) return;

    // Buang nomor urut di depan: "1.", "A.2", "3)", "IV."
    let label = line.slice(0, amounts[0].at).replace(/^\s*(?:[ivx]+|[a-z]|\d+)(?:[.)]\d*)*[.)]?\s+/i, '');
    // Buang kolom volume dan satuan di ujung uraian: "... 204,00   ltr"
    // Kolom tabel dipisah minimal dua spasi, spasi tunggal berarti masih bagian uraian ("fc 20 MPa").
    label = label.replace(/\s{2,}[\d.,]+\s+[a-z][a-z0-9']{0,5}\s*$|\s{2,}[\d.,]+\s*$/i, '').trim();
    if (!/[a-z]{3,}.*[a-z]{3,}/i.test(label)) return;

    const key = itemKey(label);
    if (!key || SKIP.test(key) || key.length < 6) return;
    const price = amounts[amounts.length - 2].v;
    rows.push({ key, label, price, line: idx });
  });
  return rows;
}

export function comparePrices(a: PriceRow[], b: PriceRow[]): PriceEvidence {
  const mapB = new Map<string, PriceRow>();
  for (const r of b) if (!mapB.has(r.key)) mapB.set(r.key, r);
  const seen = new Set<string>();
  const rows: PriceEvidence['rows'] = [];
  for (const r of a) {
    if (seen.has(r.key)) continue;
    const o = mapB.get(r.key);
    if (!o || o.price <= 0 || r.price <= 0) continue;
    seen.add(r.key);
    rows.push({ label: r.label, a: r.price, b: o.price, ratio: r.price / o.price });
  }
  const logs = rows.map((r) => Math.log(r.ratio));
  return {
    matched: rows.length,
    medianRatio: rows.length ? median(rows.map((r) => r.ratio)) : NaN,
    spread: rows.length >= 2 ? std(logs) : NaN,
    identical: rows.filter((r) => Math.abs(r.a - r.b) < 0.5).length,
    rows,
  };
}

/**
 * 1 berarti rasio harga A/B hampir sama di semua item (pola "dikali konstanta di Excel").
 * Penawar yang menghitung sendiri biasanya punya simpangan log rasio sekitar 0,05 sampai 0,15.
 */
export function priceFeature(e: PriceEvidence): number {
  if (e.matched < 4 || !Number.isFinite(e.spread)) return 0;
  const coherence = Math.max(0, 1 - e.spread / 0.04);
  const coverage = Math.min(1, e.matched / 10);
  return coherence * coverage;
}
