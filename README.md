# KEMBAR

Deteksi indikasi persekongkolan tender dari jejak dokumen penawaran. Semua berkas dibaca dan dianalisis di peramban pengguna, tidak ada yang diunggah ke server.

TECHCOMFEST 2027, Web Application Competition. Sub-tema 1: Smart Governance & Public Service (SDG 16).

## Masalah

Nilai Rencana Umum Pengadaan pemerintah tahun 2024 mencapai Rp1.259,2 triliun (LKPP). KPPU mencatat 273 dari 382 perkara sejak 2000 (71%) adalah perkara tender. Pada 2024, pengadaan barang dan jasa menjadi jenis perkara terbanyak yang ditangani KPK (68 dari 154 perkara).

Putusan KPPU seperti 30/KPPU-I/2019 dan 25/KPPU-I/2020 memakai jejak dokumen sebagai bagian dari bukti: metadata pembuat yang sama, aplikasi yang sama, susunan harga yang serupa. Jejak itu sekarang dicari dengan membuka dokumen satu per satu. Delapan penawar berarti 28 pasangan yang harus dibandingkan.

## Solusi

Pokja, APIP, atau KPPU memasukkan dokumen penawaran satu paket tender. KEMBAR membandingkan setiap pasangan penawar pada empat jejak:

| Jejak | Yang diperiksa |
| --- | --- |
| Kalimat sama | Potongan lima kata yang identik, setelah teks template pokja dibuang |
| Salah ketik sama | Typo yang sama persis di dua dokumen dan tidak ada di dokumen lain |
| Pola harga | Rasio harga satuan antarpenawar yang hampir sama di semua item |
| Metadata | Pembuat, aplikasi dan versi, waktu dibuat, kode rsid Word |

Keempat skor digabung dengan regresi logistik menjadi peluang. Pasangan ditandai indikasi sedang (peluang 0,5 ke atas) atau tinggi (0,8 ke atas), lengkap dengan bukti yang bisa dilihat berdampingan. Hasilnya adalah indikasi untuk diklarifikasi, bukan bukti persekongkolan.

## Fitur

1. Pilih PDF, DOCX, ZIP unduhan SPSE, atau satu folder berisi folder per penawar.
2. Peta hubungan penawar: garis makin tebal makin kuat indikasinya.
3. Bukti berdampingan: kalimat yang sama distabilo di kedua dokumen, typo kembar dengan konteksnya, grafik rasio harga per item, dan tabel metadata.
4. Data pembanding opsional dari pokja: dokumen pemilihan (kalimatnya tidak dihitung) dan daftar HPS (penawar yang hanya memberi diskon rata dari HPS dikenali, sehingga alarm palsu turun).
5. Mode uji: buat paket tender fiktif dengan jumlah penawar, jumlah yang bersekongkol, dan cara penyamaran pilihan sendiri. PDF-nya benar-benar dibuat lalu dibaca ulang. Kunci jawaban disembunyikan sampai dibuka.
6. Laporan JSON berisi sidik SHA-256 setiap berkas, versi mesin, bobot, hasil, dan sidik laporan itu sendiri.
7. Panel "Diproses lokal" menghitung permintaan fetch, XHR, dan beacon yang teramati. Konfigurasi Vercel menetapkan `connect-src 'self' data: blob:`.
8. Pemeriksa dapat menulis catatan klarifikasi dan menandai pasangan yang sudah ditinjau. Catatan bertahan selama berpindah menu di tab yang sama dan masuk ke laporan JSON. Simpan laporan di lokasi yang sesuai karena memuat kutipan dan metadata.

## Demo dengan data sintetis

1. Tekan **Periksa paket contoh**. Buka garis hubungan, lalu pilih **Salah ketik sama** atau **Kalimat sama** untuk melihat kedua kutipan.
2. Di **Mode uji**, pilih **Diskon rata dari HPS**. Buka kunci jawaban dan bandingkan kedua kondisi pada enam PDF yang sama. Paket 38 berisi penawar independen. Tiga pasangan ditandai tanpa HPS dan nol dengan HPS.
3. Pilih **Buat paket baru**, lalu **Batas deteksi**. Periksa kunci untuk melihat pasangan yang tidak tertangkap saat banyak jejak berubah.
4. Kembali ke **Periksa** untuk meninjau catatan awal. Unduh JSON sebelum mengganti paket atau memuat ulang tab.

## Akurasi

Bobot dilatih dan diuji dengan paket tender sintetis yang kunci jawabannya diketahui (seed latih dan seed uji berbeda). Sekitar 20% penawar jujur dibuat hanya memberi diskon rata dari HPS karena itu penyebab alarm palsu yang nyata.

| | Tanpa HPS | Dengan HPS |
| --- | --- | --- |
| Pasangan bersekongkol tertangkap (peluang ≥ 0,5) | 87,7% | 87,4% |
| Alarm palsu (peluang ≥ 0,5) | 3,6% | 0,26% |
| Tertangkap sebagai indikasi tinggi | 74,6% | 73,1% |
| Alarm palsu indikasi tinggi | 0,64% | 0,03% |
| AUC | 0,969 | 0,976 |

Rincian per cara penyamaran ada di halaman Cara kerja. Penyamaran menyeluruh (metadata diganti, teks diparafrase, typo dibetulkan, harga disusun ulang) hampir tidak tertangkap, dan itu ditampilkan apa adanya. Angka ini dari data sintetis dan menjadi perkiraan awal, bukan jaminan untuk dokumen nyata.

Hitung ulang dengan:

```bash
npm run calibrate
```

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 10 test engine, termasuk jalur PDF dan DOCX asli
npm run build      # hasil di apps/web/dist
```

## Deploy

Repositori sudah berisi `vercel.json`. Di Vercel: Add New Project, pilih repositori ini, biarkan Root Directory di akar repositori, lalu Deploy. Build command, output directory, dan header keamanan sudah diatur di berkas itu.

Situs statis lain (Netlify, Cloudflare Pages) juga bisa: build command `npm run build`, publish directory `apps/web/dist`.

## Struktur

```
kembar/
  packages/engine/          logika deteksi, tanpa UI
    src/extract/            pembaca PDF (pdf.js) dan DOCX (XML langsung), pembuka ZIP
    src/signals/            empat jejak: similarity, typos, prices, metadata
    src/synth/              pembuat paket tender sintetis dan PDF-nya (pdf-lib)
    src/analyze.ts          alur analisis per pasangan
    src/score.ts            regresi logistik
    src/weights.json        bobot hasil kalibrasi
    src/benchmark.json      hasil uji per cara penyamaran
    test/                   test vitest
  apps/web/                 antarmuka React + Vite
  scripts/calibrate.ts      pelatihan bobot dan benchmark
  docs/HCI.md               penerapan prinsip HCI
  docs/DESIGN.md            keputusan desain visual
```

## Teknologi

TypeScript, React 19, Vite 7, pdf.js 5, pdf-lib, JSZip, d3-force, Vitest. Font Atkinson Hyperlegible Next dan Mono dari Braille Institute, disertakan di dalam bundel (tidak memanggil Google Fonts).

Daftar 14.554 kata dasar bahasa Indonesia untuk pengecekan typo berasal dari paket npm `random-bahasa` (lisensi MIT).

## Batasan

1. Data uji sintetis. Dokumen nyata lebih beragam.
2. PDF hasil pindai tanpa lapisan teks hanya bisa diperiksa metadatanya.
3. Kesamaan bisa punya penjelasan sah, misalnya konsultan atau prinsipal yang sama. Setiap indikasi perlu diklarifikasi kepada penawar.
4. Istilah teknis yang belum ada di daftar kata bisa terbaca sebagai typo kalau kebetulan berjarak satu huruf dari kata umum.
