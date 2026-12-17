import JSZip from 'jszip';
import type { Bidder, ExtractedFile } from '../types';
import { extractDocx } from './docx';
import { extractPdf, type PdfJsLike } from './pdf';

export interface InputFile {
  /** Path relatif, misalnya "PT Sinar/penawaran.pdf". Folder pertama dipakai sebagai nama penawar. */
  path: string;
  data: Uint8Array;
}

import { sha256Hex } from '../hash';
export { sha256Hex };

export function fileKind(path: string): 'pdf' | 'docx' | 'zip' | null {
  const ext = path.toLowerCase().split('.').pop();
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === 'zip') return 'zip';
  return null;
}

/** Membuka ZIP (misalnya unduhan SPSE) menjadi daftar berkas. */
export async function unzip(path: string, data: Uint8Array): Promise<InputFile[]> {
  const zip = await JSZip.loadAsync(data);
  const out: InputFile[] = [];
  const prefix = path.replace(/\.zip$/i, '');
  for (const entry of Object.values(zip.files)) {
    if (entry.dir || entry.name.startsWith('__MACOSX/') || /(^|\/)\./.test(entry.name)) continue;
    const kind = fileKind(entry.name);
    if (kind !== 'pdf' && kind !== 'docx') continue;
    out.push({ path: `${prefix}/${entry.name}`, data: await entry.async('uint8array') });
  }
  return out;
}

export async function extractFile(input: InputFile, pdfjs: PdfJsLike): Promise<ExtractedFile> {
  const name = input.path.split('/').pop() ?? input.path;
  const hash = await sha256Hex(input.data);
  const kind = fileKind(input.path);
  if (kind === 'pdf') return extractPdf(name, input.data, hash, pdfjs);
  if (kind === 'docx') return extractDocx(name, input.data, hash);
  throw new Error(`Format ${name} tidak didukung. Gunakan PDF, DOCX, atau ZIP.`);
}

/**
 * Mengelompokkan berkas menjadi penawar. Aturannya:
 * berkas di dalam folder masuk ke penawar bernama folder itu (folder terdalam sebelum berkas);
 * berkas lepas masing-masing menjadi satu penawar bernama sesuai nama berkas.
 */
export function groupBidders(entries: { path: string; file: ExtractedFile }[]): Bidder[] {
  const groups = new Map<string, ExtractedFile[]>();
  for (const { path, file } of entries) {
    const parts = path.split('/').filter(Boolean);
    const key = parts.length >= 2 ? parts[parts.length - 2] : file.name.replace(/\.(pdf|docx)$/i, '');
    const g = groups.get(key);
    if (g) g.push(file);
    else groups.set(key, [file]);
  }
  return [...groups.entries()].map(([name, files], i) => ({ id: `b${i + 1}`, name, files }));
}
