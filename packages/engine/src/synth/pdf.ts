import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { InputFile } from '../extract';
import type { SynthDoc, SynthTender } from './generator';

const A4: [number, number] = [595.28, 841.89];
const M = 56;

/** Huruf di luar WinAnsi diganti agar font standar PDF bisa menuliskannya. */
const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '');

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = safe(text).split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) > width && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function docToPdf(doc: SynthDoc, title: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  pdf.setTitle(`Dokumen Penawaran ${title}`);
  if (doc.meta.author) pdf.setAuthor(doc.meta.author);
  pdf.setCreator(doc.meta.creator ?? '');
  pdf.setProducer(doc.meta.producer ?? '');
  if (doc.meta.created) pdf.setCreationDate(new Date(doc.meta.created));
  if (doc.meta.modified) pdf.setModificationDate(new Date(doc.meta.modified));

  let page: PDFPage = pdf.addPage(A4);
  let y = A4[1] - M;
  const width = A4[0] - 2 * M;
  const ensure = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage(A4);
      y = A4[1] - M;
    }
  };
  // Kolom tabel harga: No, Uraian, Volume, Sat, Harga Satuan, Jumlah
  const cols = [0, 22, 262, 318, 352, 418];
  const colRight = [false, false, true, false, true, true];
  const colEdge = [20, 236, 312, 348, 412, width];

  for (const b of doc.blocks) {
    if (b.kind === 'heading') {
      ensure(30);
      y -= 10;
      page.drawText(safe(b.text), { x: M, y, size: 12.5, font: bold, color: rgb(0.08, 0.1, 0.14) });
      y -= 18;
    } else if (b.kind === 'para') {
      for (const line of wrap(b.text, regular, 10, width)) {
        ensure(14);
        page.drawText(line, { x: M, y, size: 10, font: regular, color: rgb(0.1, 0.1, 0.12) });
        y -= 14;
      }
      y -= 4;
    } else {
      ensure(14);
      const f = b.header ? bold : regular;
      b.cells.forEach((cell, i) => {
        if (!cell) return;
        let text = safe(cell);
        const maxW = (i === 5 ? width : cols[i + 1]) - cols[i] - 6;
        while (f.widthOfTextAtSize(text, 8.5) > maxW && text.length > 4) text = text.slice(0, -1);
        const w = f.widthOfTextAtSize(text, 8.5);
        const x = colRight[i] ? M + colEdge[i] - w : M + cols[i];
        page.drawText(text, { x, y, size: 8.5, font: f, color: rgb(0.1, 0.1, 0.12) });
      });
      y -= 13;
    }
  }
  return pdf.save({ useObjectStreams: false });
}

export async function tenderToFiles(t: SynthTender): Promise<InputFile[]> {
  const out: InputFile[] = [];
  for (const d of t.docs) out.push({ path: `${d.bidderName}/${d.fileName}`, data: await docToPdf(d, t.title) });
  return out;
}
