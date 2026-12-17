import type { AnalysisResult, AnalysisWarning, Bidder, PairResult, PreparedDoc } from './types';
import { shingleKeys, tokenize, vocabulary } from './text';
import { compareText, templateShingles, textFeature } from './signals/similarity';
import { findTwinTypos, typoFeature } from './signals/typos';
import { comparePrices, extractPrices, priceFeature } from './signals/prices';
import { compareMeta, metaFeature } from './signals/metadata';
import { level, probability, type Weights, WEIGHTS } from './score';

export const ENGINE_VERSION = '1.0.0';

export function prepare(bidder: Bidder): PreparedDoc {
  const lines = bidder.files.flatMap((f, i) => (i === 0 ? f.lines : ['', ...f.lines]));
  const text = lines.join('\n');
  const words = tokenize(text);
  const keys = shingleKeys(words);
  return {
    bidder,
    text,
    words,
    keys,
    shingles: new Set(keys),
    vocab: vocabulary(words),
    prices: extractPrices(lines),
  };
}

export interface AnalyzeOptions {
  /** Teks dokumen pemilihan dari pokja. Kalimatnya tidak dihitung sebagai kemiripan. */
  templateText?: string;
  /** Teks daftar HPS per item dari pokja. Dipakai untuk mengenali penawar yang hanya memberi diskon rata. */
  hpsText?: string;
  weights?: Weights;
}

export function analyze(bidders: Bidder[], opts: AnalyzeOptions = {}): AnalysisResult {
  const t0 = performance.now();
  const docs = bidders.map(prepare);
  const warnings: AnalysisWarning[] = [];

  for (const d of docs) {
    for (const f of d.bidder.files) {
      if (!f.hasText) {
        warnings.push({
          bidder: d.bidder.name,
          file: f.name,
          message: 'Berkas ini tidak punya lapisan teks, kemungkinan hasil pindai. Hanya metadatanya yang bisa diperiksa.',
        });
      }
    }
    if (d.words.length < 40 && d.bidder.files.some((f) => f.hasText)) {
      warnings.push({ bidder: d.bidder.name, message: `Teks yang terbaca hanya ${d.words.length} kata. Hasil pemeriksaan teks kurang bisa diandalkan.` });
    }
    if (d.prices.length === 0) {
      warnings.push({ bidder: d.bidder.name, message: 'Tabel harga tidak terbaca, jadi pola harga tidak diperiksa untuk penawar ini.' });
    }
  }
  if (bidders.length === 2 && !opts.templateText) {
    warnings.push({
      message: 'Hanya ada dua penawar, jadi teks template pokja tidak bisa dikenali otomatis. Tambahkan dokumen pemilihan agar kalimat template tidak dihitung.',
    });
  }

  // Penawar yang harganya konstan terhadap HPS tidak dianggap berbagi pola harga dengan sesamanya.
  const flat = new Set<string>();
  if (opts.hpsText) {
    const hps = extractPrices(opts.hpsText.split('\n'));
    for (const d of docs) {
      const e = comparePrices(d.prices, hps);
      if (e.matched >= 6 && Number.isFinite(e.spread) && e.spread < 0.006) flat.add(d.bidder.id);
    }
  }

  const extra = opts.templateText ? new Set(shingleKeys(tokenize(opts.templateText))) : undefined;
  const template = templateShingles(docs, extra);

  const pairs: PairResult[] = [];
  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      const A = docs[i];
      const B = docs[j];
      const text = compareText(A, B, template);
      const typo = findTwinTypos(A, B, docs);
      const price = comparePrices(A.prices, B.prices);
      if (flat.has(A.bidder.id) && flat.has(B.bidder.id)) price.bothFlatToHps = true;
      const meta = compareMeta(A.bidder, B.bidder, bidders);
      const features = {
        text: textFeature(text),
        typo: typoFeature(typo),
        price: price.bothFlatToHps ? 0 : priceFeature(price),
        meta: metaFeature(meta),
      };
      const p = probability(features, opts.weights ?? WEIGHTS);
      pairs.push({ a: A.bidder.id, b: B.bidder.id, features, probability: p, level: level(p), text, typo, price, meta });
    }
  }
  pairs.sort((x, y) => y.probability - x.probability);

  return {
    engineVersion: ENGINE_VERSION,
    createdAt: new Date().toISOString(),
    bidders,
    docs: docs.map((d) => ({ id: d.bidder.id, text: d.text })),
    pairs,
    warnings,
    templateShingleCount: template.size,
    flatToHps: [...flat],
    durationMs: performance.now() - t0,
  };
}
