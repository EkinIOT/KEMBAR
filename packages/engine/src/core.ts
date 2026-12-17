/**
 * Bagian ringan dari engine: tipe, bobot, data benchmark, dan generator paket uji.
 * Tidak memuat pdf.js, pdf-lib, atau JSZip, jadi aman diimpor di halaman pertama.
 */
export * from './types';
export { WEIGHTS, SIGNAL_ORDER, probability, level, type Weights } from './score';
export { generateTender, DISGUISES, type Disguise, type SynthOptions, type SynthTender } from './synth/generator';
export { sha256Hex } from './hash';
export type { InputFile } from './extract';
export { default as BENCHMARK } from './benchmark.json';
