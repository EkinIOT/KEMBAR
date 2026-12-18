import { useId } from 'react';
import type { QueueItem } from '../lib/pipeline';
import { bytes } from '../lib/format';

export function Queue({ items }: { items: QueueItem[] }) {
  const uid = useId();
  const done = items.filter((i) => i.status === 'selesai' || i.status === 'gagal').length;
  const total = items.length;
  return (
    <section className="sheet queue" aria-labelledby={uid} aria-busy="true">
      <h1 id={uid}>Membaca dokumen</h1>
      <p className="hint" style={{ marginTop: 6 }}>
        Semua dibaca di perangkat ini. Tidak ada yang diunggah.
      </p>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total || 1}
        aria-valuenow={done}
        aria-label="Kemajuan membaca berkas"
      >
        <div style={{ width: total ? `${(done / total) * 100}%` : '4%' }} />
      </div>
      <p aria-live="polite">{total ? `${done} dari ${total} berkas selesai` : 'Menyiapkan berkas'}</p>
      <div className="overflow" style={{ marginTop: 16 }}>
        <table className="table">
          <thead>
            <tr>
              <th>Berkas</th>
              <th>Penawar</th>
              <th className="num">Ukuran</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const parts = it.path.split('/');
              return (
                <tr key={it.path}>
                  <td style={{ overflowWrap: 'anywhere' }}>{parts[parts.length - 1]}</td>
                  <td>{parts.length >= 2 ? parts[parts.length - 2] : 'dari nama berkas'}</td>
                  <td className="num">{bytes(it.size)}</td>
                  <td>
                    <span className="status" data-s={it.status}>
                      {it.status === 'membaca' ? 'Membaca' : it.status === 'selesai' ? 'Selesai' : it.status === 'gagal' ? 'Gagal' : 'Menunggu'}
                    </span>
                    {it.note && it.status === 'selesai' && <span className="hint"> {it.note}</span>}
                    {it.error && <div className="hint">{it.error}</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
