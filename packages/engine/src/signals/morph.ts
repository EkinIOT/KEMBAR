import { LEXICON } from './lexicon';
import { ROOTS_TEXT } from './roots';

const ROOTS: ReadonlySet<string> = new Set(ROOTS_TEXT.split(' '));

const PARTICLES = ['lah', 'kah', 'tah', 'pun'];
const POSSESSIVES = ['nya', 'ku', 'mu'];
const SUFFIXES = ['kan', 'an', 'i'];

/** Awalan beserta perubahan bunyinya, misalnya mem+pakai = memakai, pen+tulis = penulis. */
const PREFIXES: [string, string[]][] = [
  ['meng', ['', 'k']],
  ['peng', ['', 'k']],
  ['meny', ['s']],
  ['peny', ['s']],
  ['mem', ['', 'p']],
  ['pem', ['', 'p']],
  ['men', ['', 't']],
  ['pen', ['', 't']],
  ['me', ['']],
  ['pe', ['']],
  ['ber', ['']],
  ['be', ['']],
  ['ter', ['']],
  ['te', ['']],
  ['per', ['']],
  ['di', ['']],
  ['ke', ['']],
  ['se', ['']],
];

function suffixVariants(w: string): string[] {
  const out = new Set<string>([w]);
  const strip = (xs: string[], list: string[]) => {
    for (const x of [...xs]) for (const s of list) if (x.endsWith(s) && x.length - s.length >= 3) out.add(x.slice(0, -s.length));
  };
  strip([...out], PARTICLES);
  strip([...out], POSSESSIVES);
  strip([...out], SUFFIXES);
  return [...out];
}

function prefixVariants(w: string, depth: number, out: Set<string>) {
  out.add(w);
  if (depth === 0) return;
  for (const [p, recodes] of PREFIXES) {
    if (!w.startsWith(p)) continue;
    const rest = w.slice(p.length);
    for (const r of recodes) {
      const v = r + rest;
      if (v.length >= 3) prefixVariants(v, depth - 1, out);
    }
  }
}

const cache = new Map<string, boolean>();

/**
 * Apakah ini kata bahasa Indonesia yang sah? Cek langsung ke kosakata, lalu coba
 * buang akhiran dan awalan (sampai dua lapis) dan cari kata dasarnya.
 * Bentuk ulang seperti "masing-masing" dicek per bagian.
 */
export function isKnownWord(word: string): boolean {
  const w = word.toLowerCase();
  const hit = cache.get(w);
  if (hit !== undefined) return hit;
  let ok = false;
  if (LEXICON.has(w) || ROOTS.has(w)) ok = true;
  else if (w.includes('-')) ok = w.split('-').every((part) => part.length < 3 || isKnownWord(part));
  else {
    const candidates = new Set<string>();
    for (const s of suffixVariants(w)) prefixVariants(s, 2, candidates);
    for (const c of candidates) {
      if (ROOTS.has(c) || LEXICON.has(c)) {
        ok = true;
        break;
      }
      // Akhiran bisa menempel setelah awalan dibuang, misalnya pe-kerja-an.
      for (const s of suffixVariants(c)) {
        if (ROOTS.has(s) || LEXICON.has(s)) {
          ok = true;
          break;
        }
      }
      if (ok) break;
    }
  }
  cache.set(w, ok);
  return ok;
}
