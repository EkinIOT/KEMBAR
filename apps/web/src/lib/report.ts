import { sha256Hex, WEIGHTS, type AnalysisResult } from '@kembar/engine/core';

export interface ReviewNote { text: string; checked: boolean }

export function nameOf(result: AnalysisResult, id: string): string {
  return result.bidders.find((b) => b.id === id)?.name ?? id;
}

export function download(filename: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Laporan JSON yang bisa diperiksa ulang: berisi sidik SHA-256 setiap berkas,
 * versi mesin dan bobot yang dipakai, lalu sidik laporan itu sendiri.
 */
export async function buildReport(result: AnalysisResult, packageName: string, notes: Record<string, ReviewNote> = {}) {
  const body = {
    aplikasi: 'KEMBAR',
    versiMesin: result.engineVersion,
    bobot: WEIGHTS,
    dibuat: result.createdAt,
    paket: packageName,
    catatan:
      'Hasil ini adalah indikasi untuk diperiksa lebih lanjut, bukan bukti persekongkolan. Setiap indikasi perlu diklarifikasi kepada penawar.',
    berkas: result.bidders.flatMap((b) =>
      b.files.map((f) => ({ penawar: b.name, nama: f.name, ukuran: f.size, sha256: f.sha256, metadata: f.meta })),
    ),
    pasangan: result.pairs.map((p) => ({
      penawarA: nameOf(result, p.a),
      penawarB: nameOf(result, p.b),
      tinjauan: notes[`${p.a}-${p.b}`] ?? null,
      peluang: Number(p.probability.toFixed(4)),
      tingkat: p.level,
      skorBukti: Object.fromEntries(Object.entries(p.features).map(([k, v]) => [k, Number(v.toFixed(4))])),
      kalimatSama: p.text.passages.map((x) => ({ kata: x.words, kutipanA: excerpt(result, p.a, x.a), kutipanB: excerpt(result, p.b, x.b) })),
      salahKetikSama: p.typo.typos,
      harga: {
        diabaikanKarenaHps: Boolean(p.price.bothFlatToHps),
        itemCocok: p.price.matched,
        rasioMedian: Number.isFinite(p.price.medianRatio) ? Number(p.price.medianRatio.toFixed(5)) : null,
        simpanganLogRasio: Number.isFinite(p.price.spread) ? Number(p.price.spread.toFixed(5)) : null,
      },
      metadataSama: p.meta.matches.map((m) => ({ kolom: m.field, nilai: m.value, bobot: m.weight })),
    })),
    peringatan: result.warnings,
  };
  const json = JSON.stringify(body, null, 2);
  const hash = await sha256Hex(new TextEncoder().encode(json));
  return JSON.stringify({ ...body, sidikLaporan: hash }, null, 2);
}

function excerpt(result: AnalysisResult, id: string, span: { start: number; end: number }) {
  const text = result.docs.find((d) => d.id === id)?.text ?? '';
  const s = text.slice(span.start, span.end).replace(/\s+/g, ' ');
  return s.length > 220 ? s.slice(0, 217) + '...' : s;
}
