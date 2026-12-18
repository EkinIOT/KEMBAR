import { useEffect, useState } from 'react';
import type { PairResult } from '@kembar/engine/core';
import { num, rupiah } from '../../lib/format';

const H = 230;
const PAD = { l: 52, r: 16, t: 16, b: 28 };

export function PriceEvidenceView({ pair, nameA, nameB }: { pair: PairResult; nameA: string; nameB: string }) {
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 720px)').matches);
  useEffect(() => {
    const query = matchMedia('(max-width: 720px)');
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const W = compact ? 380 : 1000;
  const e = pair.price;
  if (e.matched < 2)
    return (
      <p className="empty-evidence">
        Hanya {e.matched} item yang bisa dicocokkan antara kedua tabel harga, terlalu sedikit untuk melihat pola. Pastikan tabel harga
        berupa teks, bukan gambar hasil pindai.
      </p>
    );

  const med = e.medianRatio;
  const dev = e.rows.map((r) => (r.ratio / med - 1) * 100);
  const lim = Math.min(30, Math.max(10, Math.ceil(Math.max(...dev.map(Math.abs)) / 5) * 5));
  const x = (i: number) => PAD.l + ((W - PAD.l - PAD.r) * (i + 0.5)) / e.rows.length;
  const y = (d: number) => PAD.t + ((H - PAD.t - PAD.b) * (lim - Math.max(-lim, Math.min(lim, d)))) / (2 * lim);
  const within = dev.filter((d) => Math.abs(d) <= 1).length;
  const flat = pair.features.price >= 0.3;

  return (
    <>
      <details className="more"><summary>Cara membaca grafik ini</summary><p className="explain">
        Setiap titik adalah satu item pekerjaan yang ada di kedua penawaran. Tingginya menunjukkan seberapa jauh rasio harga item itu dari
        rasio tengah. Penawar yang menghitung sendiri menghasilkan titik yang menyebar. Titik yang berbaris rata juga bisa muncul ketika kedua penawar memakai acuan harga yang sama.
      </p></details>
      {e.bothFlatToHps && (
        <p className="notice" style={{ marginBottom: 14 }}>
          Kedua penawar sama-sama memberi diskon rata dari HPS. Pola harga yang rata di bawah ini wajar dan tidak dihitung sebagai bukti.
        </p>
      )}
      <p className="price-summary">
        {e.identical >= e.matched * 0.8 ? (
          <>
            Harga kedua penawar <strong>identik</strong> di {e.identical} dari {e.matched} item.
          </>
        ) : (
          <>
            Median rasio harga {nameA} terhadap {nameB} adalah <strong>{num(med, 3)}×</strong>. Sebanyak {within} dari {e.matched} item berada dalam selisih 1% dari median.{' '}
            {flat ? 'Periksa apakah keduanya memakai acuan yang sama.' : ''}
          </>
        )}
      </p>
      <figure className="strip" style={{ margin: 0 }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Grafik ${e.matched} item. ${within} item berada dalam selisih 1% dari rasio tengah.`}>
          <rect className="band" x={PAD.l} y={y(1)} width={W - PAD.l - PAD.r} height={y(-1) - y(1)} />
          {[lim, lim / 2, 0, -lim / 2, -lim].map((t) => (
            <g key={t}>
              <line className="axis" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} strokeDasharray={t === 0 ? undefined : '2 4'} />
              <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end">
                {t > 0 ? '+' : ''}
                {t}%
              </text>
            </g>
          ))}
          {dev.map((d, i) => (
            <circle key={i} className="dot" cx={x(i)} cy={y(d)} r={4.2}>
              <title>
                {e.rows[i].label}: {d >= 0 ? '+' : ''}
                {d.toFixed(2)}%
              </title>
            </circle>
          ))}
          <text x={PAD.l} y={H - 6}>
            Urutan item pekerjaan
          </text>
          <text x={W - PAD.r} y={PAD.t + 10} textAnchor="end">
            Selisih ≤ 1%
          </text>
        </svg>
      </figure>
      <div className="price-key"><span>A · {nameA}</span><span>B · {nameB}</span></div>
      <div className="price-table" tabIndex={0} aria-label="Harga per item">
        <table className="table">
          <thead>
            <tr>
              <th>Uraian</th>
              <th className="num">{nameA}</th>
              <th className="num">{nameB}</th>
              <th className="num">Rasio</th>
            </tr>
          </thead>
          <tbody>
            {e.rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td className="num"><span className="price-tag">A </span>{rupiah(r.a)}</td>
                <td className="num"><span className="price-tag">B </span>{rupiah(r.b)}</td>
                <td className="num mono"><span className="price-tag">Rasio </span>{num(r.ratio, 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
