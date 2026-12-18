import { useState } from 'react';
import { Icon } from './Logo';

const traces = [
  ['Salah ketik', 'Kedua penawar menulis “pelaksnaan” untuk kata “pelaksanaan”.'],
  ['Kalimat', 'Kalimat yang sama muncul di luar format baku dari pokja.'],
  ['Harga', 'Pada ketiga contoh item, harga B tepat 1,05 kali harga A.'],
  ['Metadata', 'Nama pembuat kedua berkas sama meski nama penawarnya berbeda.'],
] as const;

function Letter({ second, trace }: { second: boolean; trace: number }) {
  return (
    <div className="letter">
      <div className="letter-head">
        <svg viewBox="0 0 30 30" fill="currentColor" aria-hidden="true">
          <path d={second
            ? 'M2 26V13l7-4v17Zm9 0V6l7-4v24Zm9 0V15l7-4v15Z'
            : 'M1 26 15 2l14 24h-7l-7-13-8 13Zm10 0 4-7 4 7Z'} />
        </svg>
        {second ? 'PT Graha Makmur' : 'CV Tunas Persada'}
      </div>
      <div className="letter-body" key={trace}>
        {trace === 0 && <>
          <small>Metode kerja</small>
          {second ? 'Tim menyusun jadwal' : 'Kami mengajukan jadwal'}<br/>
          <mark>pelaksnaan</mark> {second ? 'konstruksi sesuai' : 'pekerjaan untuk'}<br/>
          {second ? 'tahapan proyek berikut.' : 'paket pembangunan gedung.'}
        </>}
        {trace === 1 && <>
          <small>Pengendalian mutu</small>
          {second ? 'Seusai pengujian bahan,' : 'Setelah pemeriksaan,'}<br/>
          <mark>setiap temuan kami catat<br/>di buku harian proyek.</mark>
        </>}
        {trace === 2 && <>
          <small>Harga satuan</small>
          {['Semen', 'Pasir', 'Besi'].map((item, i) => <div className="entry" key={item}>{item}
            <mark>Rp{(second ? ['84.000', '210.000', '105.000'] : ['80.000', '200.000', '100.000'])[i]}</mark>
          </div>)}
        </>}
        {trace === 3 && <>
          <small>Properti berkas</small>
          Jenis &nbsp; PDF<br/>
          Pembuat &nbsp; <mark>R. Kusuma</mark><br/>
          Dibuat &nbsp; 12/05/26, {second ? '09.18' : '09.11'}
        </>}
      </div>
      <div aria-hidden="true" className="letter-lines" />
    </div>
  );
}

export function Specimen() {
  const [trace, setTrace] = useState(0);
  return (
    <figure className="specimen" aria-label="Contoh fiktif empat jejak dokumen">
      <div className="letters">
        <Letter second={false} trace={trace}/>
        <div className="join"><Icon name="link" size={19}/></div>
        <Letter second trace={trace}/>
      </div>
      <figcaption>
        <div className="trace-options" role="group" aria-label="Pilih contoh jejak">
          {traces.map(([label], i) => (
            <button type="button" key={label} aria-pressed={trace === i} onClick={() => setTrace(i)}>{label}</button>
          ))}
        </div>
        <p aria-live="polite">{traces[trace][1]}</p>
      </figcaption>
    </figure>
  );
}
