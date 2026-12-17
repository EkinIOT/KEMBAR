import type { Bidder, ExtractedFile, FileMeta } from '../types';
import { Rng } from './rng';
import * as C from './corpus';

export type Disguise = 'none' | 'meta' | 'paraphrase' | 'noise' | 'typofix' | 'reprice' | 'combined' | 'full';

export const DISGUISES: { id: Disguise; label: string; detail: string }[] = [
  { id: 'none', label: 'Tanpa penyamaran', detail: 'Dokumen disalin apa adanya, harga dikali satu angka.' },
  { id: 'meta', label: 'Metadata diganti', detail: 'Nama pembuat, aplikasi, dan waktu dibuat diubah.' },
  { id: 'paraphrase', label: 'Teks diparafrase', detail: 'Separuh kalimat ditulis ulang dan kata diganti sinonim.' },
  { id: 'noise', label: 'Harga diberi variasi', detail: 'Setiap harga digeser acak sampai 1,2% agar rasionya tidak rata.' },
  { id: 'typofix', label: 'Typo diperbaiki', detail: 'Salah ketik yang ikut tersalin dibetulkan.' },
  { id: 'reprice', label: 'Harga disusun ulang', detail: 'Harga dihitung sendiri per item, tidak dikalikan dari dokumen lain.' },
  { id: 'combined', label: 'Gabungan', detail: 'Metadata diganti, teks diparafrase, dan harga diberi variasi sekaligus.' },
  { id: 'full', label: 'Penyamaran menyeluruh', detail: 'Metadata diganti, teks diparafrase, typo dibetulkan, dan harga disusun ulang.' },
];

export interface SynthOptions {
  bidders: number; // 3..10
  colluders: number; // 0, 2, atau 3
  disguise: Disguise;
  seed: number;
}

export interface SynthDoc {
  bidderName: string;
  fileName: string;
  meta: FileMeta;
  /** Paragraf dan baris tabel. Paragraf panjang dibungkus saat dibuat PDF. */
  blocks: SynthBlock[];
}

export type SynthBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'para'; text: string }
  | { kind: 'row'; cells: [string, string, string, string, string, string]; header?: boolean };

export interface SynthTender {
  title: string;
  number: string;
  regency: string;
  options: SynthOptions;
  docs: SynthDoc[];
  /** Kunci jawaban: nama penawar yang bersekongkol. */
  colluders: string[];
  /** Typo yang disisipkan di dokumen sumber. */
  injectedTypos: string[];
  /** Daftar HPS per item, dalam format baris tabel seperti dokumen pokja. */
  hpsLines: string[];
}

const rupiah = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const num2 = (n: number) => n.toFixed(2).replace('.', ',');

function companyNames(rng: Rng, n: number): string[] {
  // Kata pertama dan kedua tidak boleh terulang, supaya nama tidak mudah tertukar.
  const first = rng.sample(C.NAME_A, n);
  const second = rng.sample(C.NAME_B, n);
  return first.map((a, i) => `${rng.chance(0.75) ? 'PT' : 'CV'} ${a} ${second[i]} ${rng.pick(C.NAME_C)}`);
}

function person(rng: Rng): string {
  return `${rng.pick(C.FIRST)} ${rng.pick(C.LAST)}`;
}

/** Salah ketik yang wajar: huruf dobel, tertukar, atau hilang. */
function makeTypo(rng: Rng, w: string): string {
  const i = rng.int(1, w.length - 2);
  const kind = rng.int(0, 2);
  if (kind === 0) return w.slice(0, i) + w[i] + w.slice(i);
  if (kind === 1) return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
  return w.slice(0, i) + w.slice(i + 1);
}

function injectTypos(rng: Rng, paras: string[], count: number): { paras: string[]; typos: string[] } {
  const out = [...paras];
  const typos: string[] = [];
  let guard = 0;
  while (typos.length < count && guard++ < 200) {
    const pi = rng.int(0, out.length - 1);
    const words = out[pi].split(' ');
    const wi = rng.int(0, words.length - 1);
    const raw = words[wi];
    const core = raw.replace(/[^a-zA-Z]/g, '');
    if (core.length < 7 || core !== raw.replace(/[.,]$/, '')) continue;
    const t = makeTypo(rng, core.toLowerCase());
    if (t === core.toLowerCase()) continue;
    words[wi] = raw.replace(core, core[0] === core[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t);
    out[pi] = words.join(' ');
    typos.push(t);
  }
  return { paras: out, typos };
}

function methodParas(rng: Rng): string[] {
  const out: string[] = [];
  for (const topic of C.METHOD_TOPICS) {
    if (rng.chance(0.12)) continue;
    out.push(topic.map((slot) => rng.pick(slot)).join(' '));
  }
  return out;
}

function paraphrase(rng: Rng, paras: string[]): string[] {
  return paras.map((p, idx) => {
    let s = p;
    if (rng.chance(0.5)) {
      const topic = C.METHOD_TOPICS[idx % C.METHOD_TOPICS.length];
      s = topic.map((slot) => rng.pick(slot)).join(' ');
    }
    for (const [re, rep] of C.SYNONYMS) {
      if (rng.chance(0.55)) s = s.replace(re, rep);
    }
    return s;
  });
}

interface Draft {
  name: string;
  director: string;
  address: string;
  opening: string;
  method: string[];
  typos: string[];
  prices: number[];
  meta: FileMeta;
}

export function generateTender(opts: SynthOptions): SynthTender {
  const rng = new Rng(opts.seed);
  const n = Math.max(3, Math.min(10, opts.bidders));
  const k = opts.colluders >= 2 ? Math.min(opts.colluders, n - 1) : 0;

  const village = rng.pick(C.VILLAGES);
  const regency = rng.pick(C.REGENCIES);
  const title = rng.pick(C.PROJECTS).replace('{v}', village);
  const number = `${rng.int(10, 99)}${rng.int(100000, 999999)}`;
  const items = rng.sample(C.ITEMS, rng.int(18, 24));
  const volumes = items.map((it) => (it.unit === 'ls' || it.unit === 'bh' ? rng.int(1, 4) : Math.round(rng.int(20, 1400) * 4) / 4));
  const names = companyNames(rng, n);
  const windowStart = Date.UTC(2026, 10, 20, 1, 0, 0);

  const freshMeta = (): FileMeta => {
    const created = new Date(windowStart + rng.int(0, 9 * 24 * 60) * 60000);
    const author = rng.chance(0.15) ? rng.pick(C.GENERIC_AUTHORS) : person(rng);
    return {
      author,
      creator: rng.pick(C.CREATORS),
      producer: rng.pick(C.PRODUCERS),
      created: created.toISOString(),
      modified: new Date(created.getTime() + rng.int(5, 600) * 60000).toISOString(),
    };
  };

  const openings = [
    'Bersama surat ini kami sampaikan dokumen penawaran lengkap sebagai berikut.',
    'Dengan hormat, kami menyampaikan penawaran harga dan dokumen teknis terlampir.',
    'Kami menyerahkan dokumen penawaran ini untuk dievaluasi oleh Pokja Pemilihan.',
    'Bersama ini kami lampirkan rincian penawaran dan metode pelaksanaan pekerjaan.',
  ];

  const independent = (name: string): Draft => {
    const factor = 0.86 + rng.next() * 0.12;
    // Sebagian penawar jujur hanya memberi diskon rata dari HPS. Ini sumber alarm palsu yang nyata.
    const flat = rng.chance(0.2);
    const base = methodParas(rng);
    const { paras, typos } = injectTypos(rng, base, rng.int(0, 2));
    return {
      name,
      director: person(rng),
      address: `Jl. ${rng.pick(C.STREETS)} No. ${rng.int(1, 120)}, ${rng.pick(C.REGENCIES)}`,
      opening: rng.pick(openings),
      method: paras,
      typos,
      prices: items.map((it) => Math.round((it.price * factor * (flat ? 1 : 1 + 0.06 * rng.normal())) / 100) * 100),
      meta: freshMeta(),
    };
  };

  const order = rng.shuffle(names.map((_, i) => i));
  const colluderIdx = new Set(order.slice(0, k));
  const drafts: Draft[] = [];
  let source: Draft | null = null;
  let sourceClean: string[] = [];
  let injected: string[] = [];

  names.forEach((name, i) => {
    if (!colluderIdx.has(i)) {
      drafts.push(independent(name));
      return;
    }
    if (!source) {
      const d = independent(name);
      sourceClean = methodParas(rng);
      const t = injectTypos(rng, sourceClean, 3);
      d.method = t.paras;
      d.typos = t.typos;
      injected = t.typos;
      source = d;
      drafts.push(d);
      return;
    }
    const src: Draft = source;
    const d = opts.disguise;
    const metaSwap = d === 'meta' || d === 'combined' || d === 'full';
    const para = d === 'paraphrase' || d === 'combined' || d === 'full';
    const noise = d === 'noise' || d === 'combined';
    const fix = d === 'typofix' || d === 'full';
    const reprice = d === 'reprice' || d === 'full';

    const createdSrc = Date.parse(src.meta.created!);
    const created = new Date(createdSrc + rng.int(1, 9) * 60000);
    const meta: FileMeta = metaSwap
      ? freshMeta()
      : {
          author: src.meta.author,
          creator: src.meta.creator,
          producer: src.meta.producer,
          created: created.toISOString(),
          modified: new Date(created.getTime() + rng.int(3, 40) * 60000).toISOString(),
        };
    let method = fix ? [...sourceClean] : [...src.method];
    if (para) method = paraphrase(rng, method);
    const mult = 1.02 + rng.next() * 0.06;
    drafts.push({
      name,
      director: person(rng),
      address: `Jl. ${rng.pick(C.STREETS)} No. ${rng.int(1, 120)}, ${rng.pick(C.REGENCIES)}`,
      opening: para ? rng.pick(openings) : src.opening,
      method,
      typos: fix ? [] : src.typos,
      prices: reprice
        ? items.map((it) => Math.round((it.price * (0.86 + rng.next() * 0.12) * (1 + 0.06 * rng.normal())) / 100) * 100)
        : src.prices.map((p) => Math.round((p * mult * (noise ? 1 + (rng.next() * 2 - 1) * 0.012 : 1)) / 100) * 100),
      meta,
    });
  });

  const docs: SynthDoc[] = drafts.map((dr) => {
    const blocks: SynthBlock[] = [];
    blocks.push({ kind: 'heading', text: dr.name });
    blocks.push({ kind: 'para', text: dr.address });
    blocks.push({ kind: 'heading', text: 'Surat Penawaran' });
    blocks.push({ kind: 'para', text: `Kepada Yth. Pokja Pemilihan, Pemerintah ${regency}` });
    blocks.push({ kind: 'para', text: dr.opening });
    for (const t of C.TEMPLATE_LINES) blocks.push({ kind: 'para', text: t.replace('{nomor}', number).replace('{paket}', title) });
    blocks.push({ kind: 'heading', text: 'Metode Pelaksanaan' });
    for (const p of dr.method) blocks.push({ kind: 'para', text: p });
    blocks.push({ kind: 'heading', text: 'Rincian Harga Penawaran' });
    blocks.push({ kind: 'row', header: true, cells: ['No', 'Uraian Pekerjaan', 'Volume', 'Sat', 'Harga Satuan', 'Jumlah'] });
    let total = 0;
    items.forEach((it, i) => {
      const sub = dr.prices[i] * volumes[i];
      total += sub;
      blocks.push({ kind: 'row', cells: [String(i + 1), it.label, num2(volumes[i]), it.unit, rupiah(dr.prices[i]), rupiah(sub)] });
    });
    blocks.push({ kind: 'row', cells: ['', 'Jumlah', '', '', '', rupiah(total)] });
    blocks.push({ kind: 'row', cells: ['', 'PPN 11%', '', '', '', rupiah(total * 0.11)] });
    blocks.push({ kind: 'row', cells: ['', 'Total penawaran', '', '', '', rupiah(total * 1.11)] });
    blocks.push({ kind: 'para', text: `${regency.replace('Kabupaten ', '')}, 1 Desember 2026` });
    blocks.push({ kind: 'para', text: `${dr.director}, Direktur` });
    const slug = dr.name.replace(/^(PT|CV) /, '').replace(/\s+/g, '_');
    return { bidderName: dr.name, fileName: `Penawaran_${slug}.pdf`, meta: dr.meta, blocks };
  });

  return {
    title,
    number,
    regency,
    options: { ...opts, bidders: n, colluders: k },
    docs,
    colluders: drafts.filter((_, i) => colluderIdx.has(i)).map((d) => d.name),
    injectedTypos: injected,
    hpsLines: [
      'Daftar Harga Perkiraan Sendiri (HPS)',
      ...items.map((it, i) => `${i + 1}   ${it.label}   ${num2(volumes[i])}   ${it.unit}   ${rupiah(it.price)}   ${rupiah(it.price * volumes[i])}`),
    ],
  };
}

/** Baris teks seperti hasil ekstraksi, tanpa melewati PDF. Dipakai benchmark agar cepat. */
export function blockLines(blocks: SynthBlock[]): string[] {
  return blocks.map((b) => (b.kind === 'row' ? b.cells.filter(Boolean).join('   ') : b.text));
}

export function tenderToBidders(t: SynthTender): Bidder[] {
  return t.docs.map((d, i) => {
    const file: ExtractedFile = {
      name: d.fileName,
      kind: 'pdf',
      size: 0,
      sha256: '',
      meta: d.meta,
      lines: blockLines(d.blocks),
      pageCount: 1,
      hasText: true,
    };
    return { id: `b${i + 1}`, name: d.bidderName, files: [file] };
  });
}
