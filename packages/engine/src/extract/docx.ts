import JSZip from 'jszip';
import type { ExtractedFile, FileMeta } from '../types';

const unescape = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&');

const tag = (xml: string, name: string) => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(xml);
  return m ? unescape(m[1]).trim() || undefined : undefined;
};

/** Teks satu paragraf: gabungan semua <w:t>, tab menjadi spasi. */
function runText(xml: string): string {
  let out = '';
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out += m[1] !== undefined ? unescape(m[1]) : ' ';
  return out;
}

export function docxLines(documentXml: string): string[] {
  const lines: string[] = [];
  const body = /<w:body>([\s\S]*)<\/w:body>/.exec(documentXml)?.[1] ?? documentXml;
  // Baris tabel dibaca sebagai satu baris teks agar tabel harga tetap utuh.
  const re = /<w:tr[ >][\s\S]*?<\/w:tr>|<w:p[ >][\s\S]*?<\/w:p>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const block = m[0];
    if (block.startsWith('<w:tr')) {
      const cells = [...block.matchAll(/<w:tc[ >][\s\S]*?<\/w:tc>/g)].map((c) => runText(c[0]).trim());
      lines.push(cells.filter(Boolean).join('   '));
    } else {
      lines.push(runText(block));
    }
  }
  return lines.map((l) => l.replace(/\s+$/, ''));
}

export async function extractDocx(name: string, data: Uint8Array, sha256: string): Promise<ExtractedFile> {
  const zip = await JSZip.loadAsync(data);
  const read = async (p: string) => (await zip.file(p)?.async('string')) ?? '';
  const [core, app, settings, document] = await Promise.all([
    read('docProps/core.xml'),
    read('docProps/app.xml'),
    read('word/settings.xml'),
    read('word/document.xml'),
  ]);
  if (!document) throw new Error('Berkas ini bukan dokumen Word yang valid (word/document.xml tidak ada).');

  const app_ = tag(app, 'Application');
  const ver = tag(app, 'AppVersion');
  const meta: FileMeta = {
    author: tag(core, 'dc:creator'),
    lastModifiedBy: tag(core, 'cp:lastModifiedBy'),
    created: tag(core, 'dcterms:created'),
    modified: tag(core, 'dcterms:modified'),
    creator: app_,
    producer: ver ? `${app_ ?? 'Word'} ${ver}` : undefined,
    company: tag(app, 'Company'),
    rsids: [...settings.matchAll(/<w:rsid w:val="([0-9A-Fa-f]{8})"/g)].map((x) => x[1].toUpperCase()),
  };
  const lines = docxLines(document);
  const pages = Number(tag(app, 'Pages')) || 1;
  return {
    name,
    kind: 'docx',
    size: data.byteLength,
    sha256,
    meta,
    lines,
    pageCount: pages,
    hasText: lines.some((l) => /\p{L}{3,}/u.test(l)),
  };
}
