import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  analyze,
  extractFile,
  tenderToFiles,
  type SynthTender,
  fileKind,
  groupBidders,
  unzip,
  type AnalysisResult,
  type ExtractedFile,
  type InputFile,
  type PdfJsLike,
} from '@kembar/engine';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
const lib = pdfjs as unknown as PdfJsLike;

export type FileStatus = 'menunggu' | 'membaca' | 'selesai' | 'gagal';

export interface QueueItem {
  path: string;
  size: number;
  status: FileStatus;
  error?: string;
  note?: string;
}

export interface Rejected {
  name: string;
  reason: string;
}

/** Ubah daftar File dari input atau drag-and-drop menjadi InputFile. ZIP dibuka di sini. */
export async function collect(files: File[]): Promise<{ inputs: InputFile[]; rejected: Rejected[] }> {
  const inputs: InputFile[] = [];
  const rejected: Rejected[] = [];
  for (const f of files) {
    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const kind = fileKind(f.name);
    if (!kind) {
      rejected.push({ name: f.name, reason: 'Format tidak didukung. Gunakan PDF, DOCX, atau ZIP.' });
      continue;
    }
    if (f.size > 80 * 1024 * 1024) {
      rejected.push({ name: f.name, reason: 'Ukuran lebih dari 80 MB. Pisahkan berkas per penawar.' });
      continue;
    }
    const data = new Uint8Array(await f.arrayBuffer());
    if (kind === 'zip') {
      try {
        const inner = await unzip(path, data);
        if (inner.length === 0) rejected.push({ name: f.name, reason: 'ZIP ini tidak berisi PDF atau DOCX.' });
        inputs.push(...inner);
      } catch {
        rejected.push({ name: f.name, reason: 'ZIP tidak bisa dibuka. Pastikan berkas tidak rusak atau terkunci kata sandi.' });
      }
    } else {
      inputs.push({ path, data });
    }
  }
  return { inputs, rejected };
}

export async function run(
  inputs: InputFile[],
  onProgress: (items: QueueItem[]) => void,
  opts: { templateText?: string; hpsText?: string } = {},
): Promise<{ result: AnalysisResult | null; items: QueueItem[] }> {
  const items: QueueItem[] = inputs.map((i) => ({ path: i.path, size: i.data.byteLength, status: 'menunggu' }));
  const extracted: { path: string; file: ExtractedFile }[] = [];
  onProgress([...items]);

  for (let i = 0; i < inputs.length; i++) {
    items[i] = { ...items[i], status: 'membaca' };
    onProgress([...items]);
    try {
      const file = await extractFile(inputs[i], lib);
      extracted.push({ path: inputs[i].path, file });
      items[i] = {
        ...items[i],
        status: 'selesai',
        note: file.hasText ? `${file.pageCount} halaman` : 'Tidak ada lapisan teks',
      };
    } catch (e) {
      items[i] = {
        ...items[i],
        status: 'gagal',
        error: e instanceof Error && e.message.length < 160 ? e.message : 'Berkas tidak bisa dibaca. Mungkin rusak atau terkunci kata sandi.',
      };
    }
    onProgress([...items]);
    await new Promise((r) => setTimeout(r, 0));
  }

  const bidders = groupBidders(extracted);
  if (bidders.length < 2) return { result: null, items };
  return { result: analyze(bidders, opts), items };
}

export async function readTemplate(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer());
  const f = await extractFile({ path: file.name, data }, lib);
  return f.lines.join('\n');
}

/** PDF paket uji dibuat di sini agar pdf-lib hanya dimuat saat dibutuhkan. */
export const makeFiles = (t: SynthTender) => tenderToFiles(t);

/** Bandingkan dua kondisi dari berkas yang sudah diekstrak, tanpa membuat PDF kedua. */
export function compareHps(result: AnalysisResult, hpsText: string) {
  return analyze(result.bidders, { hpsText });
}
