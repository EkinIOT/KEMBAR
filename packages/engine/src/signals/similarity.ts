import type { PreparedDoc, TextEvidence } from '../types';
import { SHINGLE_SIZE } from '../text';

/**
 * Shingle yang muncul di sebagian besar penawar dianggap teks template pokja
 * (format surat, pernyataan wajib), jadi tidak dihitung sebagai kemiripan.
 */
export function templateShingles(docs: PreparedDoc[], extraTemplate?: Set<string>): Set<string> {
  const t = new Set<string>(extraTemplate ?? []);
  if (docs.length < 3) return t;
  const threshold = Math.max(3, Math.ceil(docs.length * 0.6));
  const count = new Map<string, number>();
  for (const d of docs) for (const s of d.shingles) count.set(s, (count.get(s) ?? 0) + 1);
  for (const [s, c] of count) if (c >= threshold) t.add(s);
  return t;
}

export function compareText(a: PreparedDoc, b: PreparedDoc, template: Set<string>): TextEvidence {
  let shared = 0;
  let sizeA = 0;
  let sizeB = 0;
  let templ = 0;
  for (const s of a.shingles) {
    if (template.has(s)) {
      if (b.shingles.has(s)) templ++;
      continue;
    }
    sizeA++;
    if (b.shingles.has(s)) shared++;
  }
  for (const s of b.shingles) if (!template.has(s)) sizeB++;

  // Koefisien overlap: tahan terhadap dokumen yang ditambah bagian baru.
  const denom = Math.min(sizeA, sizeB);
  const jaccard = denom === 0 ? 0 : shared / denom;

  return { jaccard, sharedShingles: shared, templateShingles: templ, passages: findPassages(a, b, template) };
}

function findPassages(a: PreparedDoc, b: PreparedDoc, template: Set<string>) {
  const ka = a.keys;
  const kb = b.keys;
  const posB = new Map<string, number[]>();
  kb.forEach((k, j) => {
    if (template.has(k)) return;
    const arr = posB.get(k);
    if (arr) arr.push(j);
    else posB.set(k, [j]);
  });

  const runs: { i: number; j: number; len: number }[] = [];
  let i = 0;
  while (i < ka.length) {
    const cands = template.has(ka[i]) ? undefined : posB.get(ka[i]);
    if (!cands) {
      i++;
      continue;
    }
    let best = { j: -1, len: 0 };
    for (const j of cands.slice(0, 8)) {
      let t = 0;
      // Berhenti di teks template: bagian itu memang sama di semua penawar.
      while (i + t < ka.length && j + t < kb.length && ka[i + t] === kb[j + t] && !template.has(ka[i + t])) t++;
      if (t > best.len) best = { j, len: t };
    }
    runs.push({ i, j: best.j, len: best.len });
    i += best.len;
  }

  return runs
    .filter((r) => r.len >= 2)
    .sort((x, y) => y.len - x.len)
    .slice(0, 24)
    .map((r) => {
      const lastA = a.words[r.i + r.len - 1 + SHINGLE_SIZE - 1];
      const lastB = b.words[r.j + r.len - 1 + SHINGLE_SIZE - 1];
      return {
        a: { start: a.words[r.i].start, end: lastA.end },
        b: { start: b.words[r.j].start, end: lastB.end },
        words: r.len + SHINGLE_SIZE - 1,
      };
    })
    .sort((x, y) => x.a.start - y.a.start);
}

/** Skor 0..1 dari bukti teks. Kemiripan alami antarpenawar independen biasanya di bawah 0,1. */
export function textFeature(e: TextEvidence): number {
  return Math.max(0, Math.min(1, e.jaccard));
}
