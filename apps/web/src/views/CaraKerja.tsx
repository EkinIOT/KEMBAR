import { BENCHMARK, WEIGHTS } from '@kembar/engine/core';
import { num, pct } from '../lib/format';

const SECTIONS = [
  ['masalah', 'Masalahnya'],
  ['jejak', 'Empat jejak yang dicari'],
  ['hitung', 'Cara menghitung'],
  ['akurasi', 'Seberapa akurat'],
  ['batasan', 'Batasan'],
  ['privasi', 'Privasi'],
] as const;

const go = (id: string) => {
  const el = document.getElementById(id);
  if (el instanceof HTMLDetailsElement) el.open = true;
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export function CaraKerja() {
  const b = BENCHMARK;
  const rows = b.perTechnique;
  return (
    <div className="doc-page">
      <nav className="toc" aria-label="Isi halaman">
        {SECTIONS.map(([id, label]) => (
          <a
            key={id}
            href={`#cara-kerja/${id}`}
            onClick={(e) => {
              e.preventDefault();
              go(id);
            }}
          >
            {label}
          </a>
        ))}
      </nav>

      <article className="sheet prose">
        <h1>Cara kerja KEMBAR</h1>
        <p>
          KEMBAR membandingkan setiap pasangan penawar dalam satu tender. Skor model membantu menentukan urutan pemeriksaan.
          Untuk menilai sebuah indikasi, baca kutipan asli dan minta penjelasan dari penawar.
        </p>

        <details className="sec" id="masalah"><summary><h2>Masalahnya</h2></summary>
        <p>
          Nilai Rencana Umum Pengadaan pemerintah tahun 2024 mencapai Rp1.259,2 triliun menurut LKPP. KPPU mencatat 273 dari 382 perkara
          yang ditanganinya sejak 2000 (71%) adalah perkara tender. Pada 2024, pengadaan barang dan jasa menjadi jenis perkara terbanyak
          yang ditangani KPK, 68 dari 154 perkara.
        </p>
        <p>
          Putusan KPPU seperti 30/KPPU-I/2019 dan 25/KPPU-I/2020 memakai jejak dokumen sebagai bagian dari bukti: metadata pembuat yang sama,
          aplikasi yang sama, dan susunan harga yang serupa. Jejak itu biasanya ditemukan dengan membuka dokumen satu per satu. Dengan delapan
          penawar ada 28 pasangan yang harus dibandingkan, dan setiap dokumen bisa puluhan halaman.
        </p>

        </details>
        <details className="sec" id="jejak"><summary><h2>Empat jejak yang dicari</h2></summary>
        <h3>Kalimat sama</h3>
        <p>
          Teks dipecah menjadi potongan lima kata berurutan. Potongan yang dipakai sebagian besar penawar (minimal 60% dan setidaknya tiga penawar) atau ada di dokumen
          pemilihan dianggap template pokja dan dibuang. Sisanya dibandingkan dengan koefisien overlap, sehingga dokumen yang ditambah bagian
          baru tetap terbaca mirip.
        </p>
        <h3>Salah ketik sama</h3>
        <p>
          Sebuah kata dianggap salah ketik kalau bukan kata yang sah, baik langsung maupun setelah imbuhannya dibuang (misalnya
          pe-kerja-an), dan berjarak satu huruf (sisip, hapus, ganti, atau tukar) dari kata yang lebih umum. Yang dihitung hanya typo yang ada di kedua dokumen dan tidak ada di dokumen penawar
          lain.
        </p>
        <h3>Pola harga</h3>
        <p>
          Item dicocokkan berdasarkan uraian pekerjaan, lalu dihitung rasio harga satuan untuk tiap item. Penawar yang menghitung sendiri
          menghasilkan rasio yang menyebar, biasanya dengan simpangan log rasio 5% sampai 15%. Daftar harga yang dikalikan satu angka di
          spreadsheet menghasilkan rasio yang hampir sama di semua item.
        </p>
        <h3>Metadata</h3>
        <p>
          Pembuat, terakhir diubah oleh, perusahaan, aplikasi dan versinya, waktu dibuat, serta kode rsid untuk dokumen Word. Nama bawaan
          seperti “User” dan aplikasi yang dipakai banyak penawar diberi bobot kecil, karena kesamaannya tidak berarti apa-apa.
        </p>

        </details>
        <details className="sec" id="hitung"><summary><h2>Cara menghitung</h2></summary>
        <ol className="steps">
          <li>
            <span>
              <strong>Membaca berkas.</strong> PDF dibaca dengan pdf.js dan DOCX dibuka langsung dari XML-nya. Baris tabel dipertahankan agar
              harga bisa dibaca per item. Setiap berkas diberi sidik SHA-256.
            </span>
          </li>
          <li>
            <span>
              <strong>Membuang template.</strong> Kalimat yang dipakai sebagian besar penawar atau ada di dokumen pemilihan tidak dihitung.
            </span>
          </li>
          <li>
            <span>
              <strong>Membandingkan setiap pasangan.</strong> Keempat jejak diubah menjadi skor 0 sampai 1.
            </span>
          </li>
          <li>
            <span>
              <strong>Menggabungkan menjadi peluang.</strong> Regresi logistik dengan bobot kalimat {num(WEIGHTS.w.text, 2)}, salah ketik{' '}
              {num(WEIGHTS.w.typo, 2)}, harga {num(WEIGHTS.w.price, 2)}, metadata {num(WEIGHTS.w.meta, 2)}, dan intersep{' '}
              {num(WEIGHTS.intercept, 2)}. Peluang 0,5 ke atas ditandai sedang, 0,8 ke atas ditandai tinggi.
            </span>
          </li>
        </ol>
        <p>
          Bobot salah ketik terlihat kecil karena hampir selalu muncul bersama kalimat yang sama, jadi sebagian informasinya sudah terhitung di
          sana. Bukti salah ketik tetap ditampilkan karena paling mudah dijelaskan kepada penawar saat klarifikasi.
        </p>

        </details>
        <h2 id="akurasi">Hasil uji pada data sintetis</h2>
        <p>Pengujian mencakup {num(b.test.pairs)} pasangan simulasi. Hasil pada dokumen tender nyata dapat berbeda.</p>
        <details className="more"><summary>Cara pengujiannya</summary>
        <p>
          Bobot dilatih dengan {num(b.train.pairs)} pasangan dari paket sintetis, lalu diuji dengan {num(b.test.pairs)} pasangan dari paket
          baru yang tidak pernah dilihat saat pelatihan. Di dalamnya ada {num(b.test.collusionPairs)} pasangan bersekongkol dan{' '}
          {num(b.test.independentPairs)} pasangan jujur. Sekitar 20% penawar jujur dibuat hanya memberi diskon rata dari HPS, karena itu
          kejadian nyata yang bisa menimbulkan alarm palsu. Pengujian dijalankan dua kali: tanpa HPS, dan dengan daftar HPS per item yang
          dimiliki pokja.
        </p>
        </details>
        <table className="table benchmark">
          <caption>Pasangan dengan indikasi sedang atau tinggi</caption>
          <thead>
            <tr><th scope="col">Ukuran</th><th scope="col" className="num">Tanpa HPS</th><th scope="col" className="num">Dengan HPS</th></tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Terdeteksi benar <small>dari {num(b.test.collusionPairs)} pasangan terkait</small></th>
              <td className="num">{pct(b.test.recall, 1)}</td>
              <td className="num">{pct(b.testWithHps.recall, 1)}</td>
            </tr>
            <tr>
              <th scope="row">Alarm palsu <small>dari {num(b.test.independentPairs)} pasangan independen</small></th>
              <td className="num">{pct(b.test.falsePositiveRate, 1)}</td>
              <td className="num"><mark>{pct(b.testWithHps.falsePositiveRate, 2)}</mark></td>
            </tr>
          </tbody>
        </table>
        <p>Dengan HPS, jumlah alarm palsu turun dari {Math.round(b.test.falsePositiveRate * b.test.independentPairs)} menjadi {Math.round(b.testWithHps.falsePositiveRate * b.test.independentPairs)} pasangan.
          Jumlah pasangan terkait yang terdeteksi juga turun dari {Math.round(b.test.recall * b.test.collusionPairs)} menjadi {Math.round(b.testWithHps.recall * b.test.collusionPairs)}.</p>
        <a className="btn btn-sm" href="#/uji">Coba perbandingan di Mode uji →</a>
        <details className="more"><summary>Lihat hasil uji lengkap</summary>
        <p>
          AUC tanpa HPS {num(b.test.auc, 3)} dan dengan HPS {num(b.testWithHps.auc, 3)}. Di tingkat tinggi saja, {pct(b.test.recallHigh, 0)} pasangan
          bersekongkol tertangkap dengan alarm palsu {pct(b.test.falsePositiveRateHigh, 2)}, atau {pct(b.testWithHps.falsePositiveRateHigh ?? 0, 2)} dengan HPS.
        </p>
        <div className="overflow">
          <table className="table">
            <caption className="sr-only">Hasil uji per cara penyamaran</caption>
            <thead>
              <tr>
                <th>Cara penyamaran</th>
                <th className="num">Pasangan</th>
                <th>Tertangkap (sedang ke atas)</th>
                <th className="num">Tertangkap tinggi</th>
                <th className="num">Alarm palsu</th>
                <th className="num">Alarm palsu dengan HPS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.label}</td>
                  <td className="num">{r.collusionPairs || '-'}</td>
                  <td>
                    {r.recall === null ? (
                      <span className="hint">tidak ada yang perlu ditangkap</span>
                    ) : (
                      <span className="bar-cell">
                        <span className="meter-bar" data-level={r.recall >= 0.8 ? 'rendah' : 'tinggi'} aria-hidden="true">
                          <div style={{ width: `${r.recall * 100}%` }} />
                        </span>
                        {pct(r.recall)}
                      </span>
                    )}
                  </td>
                  <td className="num">{r.recallHigh === null ? '-' : pct(r.recallHigh)}</td>
                  <td className="num">{pct(r.falsePositiveRate, 1)}</td>
                  <td className="num">{pct(r.withHps.falsePositiveRate, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Penyamaran menyeluruh, yaitu metadata diganti, teks diparafrase, typo dibetulkan, dan harga disusun ulang, hampir tidak tertangkap.
          Itu wajar: dokumen seperti itu memang sudah tidak berbagi jejak. Angka ini ditampilkan supaya batasnya jelas. Semua angka di sini
          bisa dihitung ulang dengan perintah <span className="mono">npm run calibrate</span>.
        </p>
        </details>

        <details className="sec" id="batasan"><summary><h2>Batasan</h2></summary>
        <ul>
          <li>Data uji bersifat sintetis. Dokumen penawaran sungguhan lebih beragam, jadi angka di atas adalah perkiraan awal, bukan jaminan.</li>
          <li>Dua penawar jujur yang sama-sama memberi diskon rata dari HPS terlihat punya pola harga yang sama. Tanpa daftar HPS, KEMBAR biasanya menandainya sedang. Dengan daftar HPS, pola itu dikenali dan tidak dihitung.</li>
          <li>PDF hasil pindai tanpa lapisan teks hanya bisa diperiksa metadatanya.</li>
          <li>Kesamaan bisa punya penjelasan sah, misalnya memakai konsultan atau prinsipal yang sama. Karena itu setiap indikasi perlu diklarifikasi.</li>
          <li>Pengecekan salah ketik memakai 14.554 kata dasar bahasa Indonesia ditambah kosakata konstruksi. Istilah teknis yang belum ada di daftar bisa terbaca sebagai typo kalau kebetulan berjarak satu huruf dari kata umum.</li>
        </ul>

        </details>
        <details className="sec" id="privasi"><summary><h2>Privasi</h2></summary>
        <p>
          KEMBAR membaca dokumen dan menghitung hasil di tab ini. Hasil tetap tersedia saat Anda berpindah menu dan hilang saat halaman dimuat ulang.
          Hanya pilihan tema yang disimpan di penyimpanan lokal.
        </p>
        <p>
          Klik “Diproses lokal” untuk melihat jumlah permintaan fetch, XHR, atau beacon yang teramati oleh Resource Timing.
          Penghitung ini tidak memeriksa isi permintaan. Anda bisa memeriksa lalu lintas melalui panel Network di alat pengembang.
        </p>
        <p>Laporan JSON memuat nama penawar, kutipan, metadata, catatan pemeriksa, serta sidik SHA-256 berkas. Simpan hanya di lokasi yang berwenang.</p>
        </details>
              </article>
    </div>
  );
}
