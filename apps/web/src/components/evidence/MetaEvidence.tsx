import type { Bidder, FileMeta, PairResult } from '@kembar/engine/core';
import { dateTime } from '../../lib/format';

const FIELDS: { key: keyof FileMeta; label: string }[] = [
  { key: 'author', label: 'Pembuat (Author)' },
  { key: 'lastModifiedBy', label: 'Terakhir diubah oleh' },
  { key: 'company', label: 'Perusahaan' },
  { key: 'creator', label: 'Aplikasi pembuat' },
  { key: 'producer', label: 'Pengubah ke PDF / versi' },
  { key: 'created', label: 'Dibuat' },
  { key: 'modified', label: 'Diubah' },
];

const show = (m: FileMeta, k: keyof FileMeta) => {
  const v = m[k];
  if (!v) return '';
  if (k === 'created' || k === 'modified') return dateTime(v as string);
  if (Array.isArray(v)) return `${v.length} kode`;
  return v;
};

export function MetaEvidenceView({ pair, a, b }: { pair: PairResult; a: Bidder; b: Bidder }) {
  const fa = a.files[0];
  const fb = b.files[0];
  return (
    <>
      <details className="more"><summary>Kenapa ini dihitung?</summary><p className="explain">
        Metadata ditulis otomatis oleh aplikasi saat berkas dibuat. Bobotnya disesuaikan: nama bawaan seperti “User” atau aplikasi yang
        dipakai banyak penawar hanya dihitung kecil.
      </p></details>
      {pair.meta.matches.length === 0 ? (
        <p className="empty-evidence">Tidak ada metadata yang sama.</p>
      ) : (
        <div className="meta-match">
          {pair.meta.matches.map((m) => (
            <article key={m.field}>
              <h4>
                {m.field} <span className="hint">bobot {m.weight.toFixed(2)}</span>
              </h4>
              <div className="val">{m.field === 'Waktu dibuat' ? m.value.split(' dan ').map((v) => dateTime(v)).join(' dan ') : m.value}</div>
              <div className="hint">{m.note}</div>
            </article>
          ))}
        </div>
      )}
      <h3 style={{ fontSize: 'var(--t-base)', marginBottom: 8 }}>Metadata lengkap berkas pertama tiap penawar</h3>
      <div className="overflow">
        <table className="table">
          <thead>
            <tr>
              <th>Kolom</th>
              <th>
                {a.name}
                <div className="hint" style={{ fontWeight: 400 }}>{fa.name}</div>
              </th>
              <th>
                {b.name}
                <div className="hint" style={{ fontWeight: 400 }}>{fb.name}</div>
              </th>
            </tr>
          </thead>
          <tbody>
            {FIELDS.map(({ key, label }) => {
              const va = show(fa.meta, key);
              const vb = show(fb.meta, key);
              const same = va !== '' && va === vb;
              return (
                <tr key={key}>
                  <th scope="row" style={{ fontWeight: 400 }}>{label}</th>
                  <td className={same ? 'same' : undefined}>{va || <span className="hint">kosong</span>}</td>
                  <td className={same ? 'same' : undefined}>{vb || <span className="hint">kosong</span>}</td>
                </tr>
              );
            })}
            <tr>
              <th scope="row" style={{ fontWeight: 400 }}>SHA-256</th>
              <td className="mono" style={{ overflowWrap: 'anywhere' }}>{fa.sha256}</td>
              <td className="mono" style={{ overflowWrap: 'anywhere' }}>{fb.sha256}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
