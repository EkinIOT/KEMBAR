/** Metadata yang dibaca dari satu berkas penawaran. Semua field opsional karena tiap aplikasi menulis metadata berbeda. */
export interface FileMeta {
  author?: string;
  lastModifiedBy?: string;
  creator?: string;
  producer?: string;
  company?: string;
  created?: string; // ISO 8601
  modified?: string; // ISO 8601
  /** Revision save ID dari word/settings.xml. Hanya ada di DOCX. */
  rsids?: string[];
}

export type FileKind = 'pdf' | 'docx';

/** Satu berkas yang sudah diekstrak. */
export interface ExtractedFile {
  name: string;
  kind: FileKind;
  size: number;
  sha256: string;
  meta: FileMeta;
  /** Teks per baris, sudah dirapikan. Baris dipakai untuk membaca tabel harga. */
  lines: string[];
  pageCount: number;
  /** false kalau PDF tidak punya lapisan teks (hasil scan). */
  hasText: boolean;
}

/** Satu penawar bisa punya beberapa berkas. */
export interface Bidder {
  id: string;
  name: string;
  files: ExtractedFile[];
}

export interface PriceRow {
  key: string; // uraian yang sudah dinormalisasi
  label: string; // uraian asli
  price: number; // harga satuan
  line: number; // indeks baris di dokumen gabungan
}

/** Dokumen gabungan per penawar, siap dianalisis. */
export interface PreparedDoc {
  bidder: Bidder;
  text: string;
  words: Word[];
  /** Shingle berurutan sesuai posisi kata (keys[i] dimulai di words[i]). */
  keys: string[];
  shingles: Set<string>;
  vocab: Map<string, number>;
  prices: PriceRow[];
}

export interface Word {
  w: string; // bentuk normal
  start: number; // offset karakter di text
  end: number;
}

export type SignalId = 'text' | 'typo' | 'price' | 'meta';

export interface Span {
  start: number;
  end: number;
}

export interface TextEvidence {
  jaccard: number;
  sharedShingles: number;
  templateShingles: number;
  /** Bagian teks yang sama persis (di luar template), berpasangan A dan B. */
  passages: { a: Span; b: Span; words: number }[];
}

export interface TypoEvidence {
  typos: { word: string; likely: string }[];
}

export interface PriceEvidence {
  matched: number;
  medianRatio: number;
  spread: number; // simpangan baku log rasio
  rows: { label: string; a: number; b: number; ratio: number }[];
  identical: number;
  /** Kedua penawar sama-sama memberi diskon rata dari HPS, jadi pola harga tidak dihitung. */
  bothFlatToHps?: boolean;
}

export interface MetaMatch {
  field: string;
  value: string;
  fileA: string;
  fileB: string;
  weight: number;
  note: string;
}

export interface MetaEvidence {
  matches: MetaMatch[];
}

export interface PairResult {
  a: string; // bidder id
  b: string;
  features: Record<SignalId, number>; // 0..1
  probability: number; // 0..1
  level: 'tinggi' | 'sedang' | 'rendah';
  text: TextEvidence;
  typo: TypoEvidence;
  price: PriceEvidence;
  meta: MetaEvidence;
}

export interface AnalysisWarning {
  bidder?: string;
  file?: string;
  message: string;
}

export interface AnalysisResult {
  engineVersion: string;
  createdAt: string;
  bidders: Bidder[];
  docs: { id: string; text: string }[];
  pairs: PairResult[];
  warnings: AnalysisWarning[];
  templateShingleCount: number;
  /** Penawar yang harganya hanya diskon rata dari HPS (kalau HPS diberikan). */
  flatToHps: string[];
  durationMs: number;
}
