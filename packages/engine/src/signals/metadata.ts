import type { Bidder, MetaEvidence, MetaMatch } from '../types';
import { fold } from '../text';

/** Nama bawaan sistem operasi atau laptop. Sama-sama "User" bukan bukti kuat. */
const GENERIC = new Set([
  'user', 'users', 'admin', 'administrator', 'windows user', 'owner', 'pc', 'hp', 'asus', 'acer', 'lenovo',
  'dell', 'toshiba', 'microsoft office user', 'office', 'unknown', 'author', 'default', 'pemilik', 'guest',
  'microsoft', 'lenovo user', 'hp inc', 'compaq', 'samsung', 'axioo',
]);

const norm = (s?: string) => (s ? fold(s).replace(/\s+/g, ' ').trim() : '');

function rarityFactor(field: keyof Bidder['files'][number]['meta'], value: string, all: Bidder[]): number {
  let holders = 0;
  for (const b of all) if (b.files.some((f) => norm(f.meta[field] as string | undefined) === value)) holders++;
  if (all.length >= 3 && holders > 2) return 0.25;
  return 1;
}

export function compareMeta(a: Bidder, b: Bidder, all: Bidder[]): MetaEvidence {
  const best = new Map<string, MetaMatch>();
  const keep = (m: MetaMatch) => {
    const cur = best.get(m.field);
    if (!cur || m.weight > cur.weight) best.set(m.field, m);
  };

  for (const fa of a.files) {
    for (const fb of b.files) {
      const ma = fa.meta;
      const mb = fb.meta;

      for (const field of ['author', 'lastModifiedBy', 'company'] as const) {
        const va = norm(ma[field]);
        if (!va || va !== norm(mb[field])) continue;
        const generic = GENERIC.has(va);
        const base = field === 'company' ? 0.4 : 0.6;
        const weight = (generic ? 0.12 : base) * rarityFactor(field, va, all);
        const label = { author: 'Pembuat (Author)', lastModifiedBy: 'Terakhir diubah oleh', company: 'Perusahaan di metadata' }[field];
        keep({
          field: label,
          value: ma[field]!,
          fileA: fa.name,
          fileB: fb.name,
          weight,
          note: generic
            ? 'Nama bawaan perangkat, banyak dokumen memakainya. Bobot kecil.'
            : 'Nama yang sama tertulis di kedua dokumen.',
        });
      }

      const sa = [norm(ma.creator), norm(ma.producer)].join(' | ');
      const sb = [norm(mb.creator), norm(mb.producer)].join(' | ');
      if (sa !== ' | ' && sa === sb) {
        let holders = 0;
        for (const x of all)
          if (x.files.some((f) => [norm(f.meta.creator), norm(f.meta.producer)].join(' | ') === sa)) holders++;
        const weight = all.length >= 3 && holders <= 2 ? 0.1 : 0.03;
        keep({
          field: 'Aplikasi pembuat dan versi',
          value: [ma.creator, ma.producer].filter(Boolean).join(' / '),
          fileA: fa.name,
          fileB: fb.name,
          weight,
          note: weight >= 0.1 ? 'Kombinasi aplikasi dan versi ini hanya dipakai oleh pasangan ini.' : 'Kombinasi umum, dipakai banyak penawar.',
        });
      }

      if (ma.created && mb.created) {
        const dt = Math.abs(Date.parse(ma.created) - Date.parse(mb.created)) / 60000;
        if (Number.isFinite(dt) && dt <= 15) {
          keep({
            field: 'Waktu dibuat',
            value: `${ma.created} dan ${mb.created}`,
            fileA: fa.name,
            fileB: fb.name,
            weight: dt <= 2 ? 0.5 : 0.35,
            note: `Selisih ${dt < 1 ? 'kurang dari 1' : Math.round(dt)} menit.`,
          });
        }
      }

      if (ma.rsids?.length && mb.rsids?.length) {
        const sbSet = new Set(mb.rsids);
        const shared = ma.rsids.filter((r) => sbSet.has(r));
        if (shared.length >= 3) {
          keep({
            field: 'Riwayat penyimpanan Word (rsid)',
            value: `${shared.length} kode sama, misalnya ${shared.slice(0, 3).join(', ')}`,
            fileA: fa.name,
            fileB: fb.name,
            weight: 0.8,
            note: 'Kode rsid dibuat acak setiap sesi penyuntingan. Kode yang sama berarti dokumen berasal dari berkas yang sama.',
          });
        }
      }
    }
  }
  return { matches: [...best.values()].sort((x, y) => y.weight - x.weight) };
}

export function metaFeature(e: MetaEvidence): number {
  return 1 - e.matches.reduce((p, m) => p * (1 - m.weight), 1);
}
