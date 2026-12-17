import type { PreparedDoc, TypoEvidence } from '../types';
import { editDistance } from '../text';
import { LEXICON } from './lexicon';
import { isKnownWord } from './morph';

/**
 * Typo kembar: kata yang salah ketik dengan cara yang sama di dua dokumen,
 * dan tidak muncul di dokumen penawar lain. Sebuah kata dianggap typo kalau
 * (1) bukan kata yang sah, baik langsung maupun setelah imbuhannya dibuang, dan
 * (2) berjarak satu huruf dari kata yang lebih umum.
 */
export function findTwinTypos(a: PreparedDoc, b: PreparedDoc, all: PreparedDoc[]): TypoEvidence {
  const others = all.filter((d) => d !== a && d !== b);
  const globalCount = new Map<string, number>();
  for (const d of all) for (const [w, c] of d.vocab) globalCount.set(w, (globalCount.get(w) ?? 0) + c);

  // Kandidat pembanding: kata umum yang panjangnya mirip.
  const reference = new Set<string>(LEXICON);
  for (const [w, c] of globalCount) if (c >= 3) reference.add(w);
  const byLen = new Map<number, string[]>();
  for (const w of reference) {
    const arr = byLen.get(w.length);
    if (arr) arr.push(w);
    else byLen.set(w.length, [w]);
  }

  const typos: { word: string; likely: string }[] = [];
  for (const [w, ca] of a.vocab) {
    if (w.length < 5 || isKnownWord(w)) continue;
    const cb = b.vocab.get(w);
    if (!cb) continue;
    if (others.some((d) => d.vocab.has(w))) continue;
    const ownCount = ca + cb;

    let likely: string | null = null;
    for (const len of [w.length - 1, w.length, w.length + 1]) {
      for (const cand of byLen.get(len) ?? []) {
        if (cand === w) continue;
        const candCount = globalCount.get(cand) ?? 0;
        const isKnown = LEXICON.has(cand);
        if (!isKnown && candCount <= ownCount) continue;
        if (editDistance(w, cand, 1) === 1) {
          likely = cand;
          break;
        }
      }
      if (likely) break;
    }
    if (likely) typos.push({ word: w, likely });
  }
  typos.sort((x, y) => x.word.localeCompare(y.word));
  return { typos };
}

export function typoFeature(e: TypoEvidence): number {
  return 1 - Math.exp(-e.typos.length / 1.5);
}
