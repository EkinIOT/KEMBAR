import { describe, expect, it } from 'vitest';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  analyze,
  editDistance,
  extractFile,
  generateTender,
  groupBidders,
  parseRupiah,
  tenderToBidders,
  tenderToFiles,
  type PdfJsLike,
} from '../src';
import { extractPrices } from '../src/signals/prices';
import { parsePdfDate } from '../src/extract/pdf';

describe('pembacaan angka dan teks', () => {
  it('membaca format rupiah', () => {
    expect(parseRupiah('1.250.000')).toBe(1250000);
    expect(parseRupiah('1.250.000,50')).toBe(1250000.5);
    expect(parseRupiah('85000')).toBe(85000);
    expect(parseRupiah('Rp 12.000')).toBe(12000);
  });
  it('jarak edit menghitung huruf tertukar sebagai satu', () => {
    expect(editDistance('pekerjaan', 'pekerjaaan')).toBe(1);
    expect(editDistance('pelaksanaan', 'pelaksnaaan')).toBe(1);
    expect(editDistance('beton', 'besi')).toBeGreaterThan(1);
  });
  it('membaca tanggal PDF', () => {
    expect(parsePdfDate("D:20241015093012+07'00'")).toBe('2024-10-15T02:30:12.000Z');
  });
  it('membaca baris tabel harga', () => {
    const rows = extractPrices([
      '1   Galian tanah biasa   120,00   m3   85.000   10.200.000',
      '2   Beton mutu fc 20 MPa   1.250,50   m3   1.645.000   2.057.072.500',
      'Jumlah   2.067.272.500',
    ]);
    expect(rows.map((r) => [r.key, r.price])).toEqual([
      ['galian tanah biasa', 85000],
      ['beton mutu fc 20 mpa', 1645000],
    ]);
  });
});

describe('analisis paket sintetis', () => {
  it('menemukan pasangan yang bersekongkol tanpa penyamaran', () => {
    const t = generateTender({ bidders: 5, colluders: 2, disguise: 'none', seed: 7 });
    const res = analyze(tenderToBidders(t));
    const top = res.pairs[0];
    const names = [top.a, top.b].map((id) => res.bidders.find((b) => b.id === id)!.name).sort();
    expect(names).toEqual([...t.colluders].sort());
    expect(top.level).toBe('tinggi');
    expect(top.typo.typos.length).toBeGreaterThan(0);
    expect(top.price.spread).toBeLessThan(0.01);
    // Pasangan lain tidak boleh tinggi
    expect(res.pairs.slice(1).every((p) => p.level !== 'tinggi')).toBe(true);
  });

  it('template pokja tidak dihitung sebagai kemiripan', () => {
    const t = generateTender({ bidders: 6, colluders: 0, disguise: 'none', seed: 11 });
    const res = analyze(tenderToBidders(t));
    expect(res.templateShingleCount).toBeGreaterThan(30);
    const text = res.pairs.map((p) => p.features.text);
    expect(text.reduce((a, b) => a + b, 0) / text.length).toBeLessThan(0.15);
    expect(Math.max(...text)).toBeLessThan(0.4);
  });

  it('HPS dari pokja meredam alarm palsu dari diskon rata', () => {
    const t = generateTender({ bidders: 6, colluders: 0, disguise: 'none', seed: 11 });
    const without = analyze(tenderToBidders(t));
    const withHps = analyze(tenderToBidders(t), { hpsText: t.hpsLines.join('\n') });
    expect(without.pairs.some((p) => p.level === 'tinggi')).toBe(true);
    expect(withHps.flatToHps.length).toBeGreaterThanOrEqual(2);
    expect(withHps.pairs.every((p) => p.level !== 'tinggi')).toBe(true);
  });

  it('paket demo 38 membandingkan PDF yang sama dengan dan tanpa HPS', async () => {
    const tender = generateTender({ bidders: 6, colluders: 0, disguise: 'none', seed: 38 });
    const entries = [];
    for (const f of await tenderToFiles(tender)) {
      entries.push({ path: f.path, file: await extractFile(f, pdfjs as unknown as PdfJsLike) });
    }
    const plain = analyze(groupBidders(entries));
    const adjusted = analyze(plain.bidders, { hpsText: tender.hpsLines.join('\n') });
    expect(plain.pairs).toHaveLength(15);
    expect(plain.pairs.filter(p => p.level !== 'rendah')).toHaveLength(3);
    expect(adjusted.pairs.every(p => p.level === 'rendah')).toBe(true);
    expect(adjusted.pairs.filter(p => p.price.bothFlatToHps)).toHaveLength(3);
    expect(plain.pairs.some(p => p.price.bothFlatToHps)).toBe(false);
  }, 30000);

  it('jalur PDF asli menghasilkan kesimpulan yang sama', async () => {
    const t = generateTender({ bidders: 4, colluders: 2, disguise: 'meta', seed: 3 });
    const files = await tenderToFiles(t);
    const entries = [];
    for (const f of files) entries.push({ path: f.path, file: await extractFile(f, pdfjs as unknown as PdfJsLike) });
    const bidders = groupBidders(entries);
    expect(bidders.map((b) => b.name).sort()).toEqual(t.docs.map((d) => d.bidderName).sort());
    const f0 = bidders[0].files[0];
    expect(f0.meta.producer).toBeTruthy();
    expect(f0.sha256).toMatch(/^[0-9a-f]{64}$/);
    const res = analyze(bidders);
    const top = res.pairs[0];
    const names = [top.a, top.b].map((id) => res.bidders.find((b) => b.id === id)!.name).sort();
    expect(names).toEqual([...t.colluders].sort());
    expect(top.price.matched).toBeGreaterThan(10);
  }, 30000);
});
