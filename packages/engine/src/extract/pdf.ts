import type { ExtractedFile, FileMeta } from '../types';

/** Bagian pdf.js yang dipakai. Disuntikkan dari luar supaya engine jalan di browser dan Node. */
export interface PdfJsLike {
  getDocument(src: { data: Uint8Array; isEvalSupported?: boolean; useSystemFonts?: boolean; verbosity?: number }): {
    promise: Promise<PdfDocLike>;
  };
}
interface PdfDocLike {
  numPages: number;
  getMetadata(): Promise<{ info: unknown }>;
  getPage(n: number): Promise<{
    getTextContent(): Promise<{ items: unknown[] }>;
  }>;
  destroy(): Promise<void>;
}
interface TextItem {
  str: string;
  transform: number[];
  width: number;
}

/** "D:20241015093012+07'00'" -> ISO 8601 */
export function parsePdfDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const m = /^D?:?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Zz+-])?(\d{2})?'?(\d{2})?/.exec(raw.trim());
  if (!m) return undefined;
  const [, y, mo = '01', d = '01', h = '00', mi = '00', s = '00', tz, th = '00', tm = '00'] = m;
  const zone = !tz || tz === 'Z' || tz === 'z' ? 'Z' : `${tz}${th}:${tm}`;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${zone}`;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined;
}

export async function extractPdf(
  name: string,
  data: Uint8Array,
  sha256: string,
  pdfjs: PdfJsLike,
): Promise<ExtractedFile> {
  const doc = await pdfjs.getDocument({ data: data.slice(), isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise;
  try {
    const info = ((await doc.getMetadata()).info ?? {}) as Record<string, string | undefined>;
    const meta: FileMeta = {
      author: info.Author || undefined,
      creator: info.Creator || undefined,
      producer: info.Producer || undefined,
      created: parsePdfDate(info.CreationDate),
      modified: parsePdfDate(info.ModDate),
    };

    const lines: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const items = (content.items as TextItem[]).filter((it) => typeof it.str === 'string' && it.str.trim() !== '');
      // Kelompokkan per baris berdasarkan posisi y, lalu urutkan x.
      const rows = new Map<number, TextItem[]>();
      for (const it of items) {
        const y = Math.round(it.transform[5] / 2) * 2;
        const row = rows.get(y);
        if (row) row.push(it);
        else rows.set(y, [it]);
      }
      const ys = [...rows.keys()].sort((a, b) => b - a);
      for (const y of ys) {
        const row = rows.get(y)!.sort((a, b) => a.transform[4] - b.transform[4]);
        let line = '';
        let lastEnd = -Infinity;
        for (const it of row) {
          const x = it.transform[4];
          if (line && x - lastEnd > 1.5) line += x - lastEnd > 18 ? '   ' : ' ';
          line += it.str;
          lastEnd = x + it.width;
        }
        lines.push(line.replace(/\s+$/, ''));
      }
      if (p < doc.numPages) lines.push('');
    }

    const hasText = lines.some((l) => /\p{L}{3,}/u.test(l));
    return { name, kind: 'pdf', size: data.byteLength, sha256, meta, lines, pageCount: doc.numPages, hasText };
  } finally {
    await doc.destroy();
  }
}
