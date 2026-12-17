/** Contoh nyata bentuk jejak yang dicari: salah ketik yang sama di dua surat dari perusahaan berbeda. */
export function Specimen() {
  return (
    <figure style={{ margin: 0 }}>
      <div className="specimen" aria-hidden="true">
        <div className="sheet">
          <span className="specimen-head">CV Tunas Persada Raya</span>
          Pengendalian mutu dilakukan dengan memeriksa material sebelum dipakai dan mencatat setiap temuan di buku harian.
          Jadwal <mark>pelaksnaaan</mark> kami susun dalam kurva S.
        </div>
        <div className="sheet">
          <span className="specimen-head">PT Graha Makmur Sakti</span>
          Kontrol kualitas mencakup uji bahan di laboratorium yang ditunjuk. Jadwal <mark>pelaksnaaan</mark> kami susun dalam
          kurva S dengan cadangan waktu.
        </div>
      </div>
      <figcaption className="specimen-caption">
        Contoh: kata “pelaksanaan” salah ketik dengan cara yang sama di dua penawaran dari perusahaan berbeda. Penawar lain
        menulisnya dengan benar.
      </figcaption>
    </figure>
  );
}
