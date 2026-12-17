# Penerapan HCI di KEMBAR

Pengguna utama KEMBAR adalah anggota pokja pemilihan, auditor APIP, dan investigator KPPU. Mereka bukan pengguna teknis, sering bekerja dengan dokumen puluhan halaman, dan keputusannya berdampak hukum. Karena itu desain KEMBAR mengutamakan tiga hal: bukti yang bisa dilihat sendiri, status yang selalu jelas, dan tidak ada langkah yang membuat pengguna ragu soal kerahasiaan dokumen.

## Model mental: meja periksa

Auditor terbiasa menaruh dua dokumen berdampingan di meja lalu menandai bagian yang sama dengan stabilo. KEMBAR meniru itu secara harfiah: latar halaman adalah permukaan meja abu-abu, dokumen tampil sebagai lembar putih, dan kesamaan ditandai stabilo kuning. Pengguna tidak perlu belajar metafora baru (Norman: memetakan sistem ke model mental pengguna).

## Mantra pencarian informasi Shneiderman

"Overview first, zoom and filter, then details on demand" diterapkan sebagai urutan layar hasil:

| Tahap | Wujud di KEMBAR |
| --- | --- |
| Overview | Peta hubungan semua penawar. Garis tebal merah langsung terlihat tanpa membaca angka. |
| Zoom and filter | Pilihan "Semua / Sedang ke atas / Tinggi" menyaring peta dan daftar sekaligus. |
| Details on demand | Klik garis atau baris pasangan membuka detail: ringkasan, kekuatan tiap bukti, lalu tab bukti. |
| Relate | Teks kedua dokumen tampil berdampingan dan bergulir bersama ke bagian yang sama. |
| Extract | Laporan JSON dan versi cetak. |

## Sepuluh heuristik Nielsen

| Heuristik | Penerapan |
| --- | --- |
| 1. Visibilitas status sistem | Antrean baca per berkas dengan status Menunggu, Membaca, Selesai, Gagal, plus bilah kemajuan. Penghitung "0 unggahan" selalu terlihat di atas. Waktu analisis ditampilkan. |
| 2. Kesesuaian dengan dunia nyata | Istilah pengadaan: pokja, HPS, dokumen pemilihan, penawar, SPSE. Angka format Indonesia (1.250.000, 0,97). Metafora meja periksa dan stabilo. |
| 3. Kendali dan kebebasan pengguna | "Periksa paket lain" kapan saja. Dokumen pembanding bisa dihapus. Kunci jawaban Mode uji bisa dibuka dan ditutup. Tidak ada data tersimpan setelah tab ditutup. |
| 4. Konsistensi dan standar | Satu skala tingkat (rendah, sedang, tinggi) dengan warna dan bentuk penanda yang sama di peta, daftar, dan detail. Nama aksi sama di tombol dan judul. |
| 5. Pencegahan kesalahan | Format berkas dicek sebelum dibaca. PDF tanpa teks diberi tahu sejak awal. Butuh minimal dua penawar, dan pesan menjelaskan cara mengelompokkan berkas. |
| 6. Mengenali, bukan mengingat | Chip jejak di setiap baris pasangan menunjukkan bukti apa saja yang ada tanpa membuka detail. Tab bukti menampilkan jumlah temuannya. |
| 7. Fleksibilitas dan efisiensi | Pilih berkas, pilih folder, seret dan lepas, atau ZIP SPSE. Tab bukti bisa dipindah dengan panah kiri dan kanan. Navigasi "Sebelumnya/Berikutnya" antarbagian teks yang sama. |
| 8. Desain estetis dan minimalis | Satu warna menonjol (stabilo) untuk bukti, merah hanya untuk indikasi tinggi. Tidak ada ilustrasi dekoratif atau gradasi. |
| 9. Membantu mengenali dan memulihkan kesalahan | Pesan kesalahan menyebut berkas, apa yang salah, dan cara memperbaikinya, misalnya "ZIP tidak bisa dibuka. Pastikan berkas tidak rusak atau terkunci kata sandi." |
| 10. Bantuan dan dokumentasi | Halaman Cara kerja menjelaskan metode, bobot, akurasi, dan batasan. Setiap tab bukti diawali satu paragraf penjelasan cara membacanya. |

## Kepercayaan dan keterjelasan (explainability)

Sistem yang menandai orang sebagai "terindikasi bersekongkol" harus bisa dipertanggungjawabkan:

1. Setiap peluang disertai kalimat ringkasan yang dirakit dari bukti, misalnya "Tiga jenis jejak ditemukan: 6 bagian kalimat identik (182 kata), 2 salah ketik yang sama, dan harga A hampir selalu 0,943 kali harga B di 21 item."
2. Kekuatan tiap jenis bukti ditampilkan terpisah (Kuat, Sedang, Lemah, Tidak ada) dengan angkanya.
3. Peluang tidak pernah ditulis 1,00. Di atas 0,995 tampil "> 0,99", karena model ini memang tidak sepasti itu.
4. Pasangan dengan satu bukti saja diberi catatan bahwa bukti tunggal bisa punya penjelasan wajar.
5. Halaman Cara kerja menampilkan cara penyamaran yang tidak tertangkap, bukan hanya angka yang bagus.

## Hukum Fitts dan Hick

Tombol utama berukuran minimal 44 piksel. Zona seret-lepas mengisi hampir seluruh panel kanan. Garis di peta punya area klik selebar 18 piksel walaupun garisnya tipis. Setiap layar punya satu aksi utama berwarna gelap (Pilih berkas, Buat paket dan periksa, Periksa paket lain), aksi lain bergaya sekunder, sehingga pilihan yang harus ditimbang tetap sedikit.

## Aksesibilitas (WCAG 2.2)

1. Kontras teks utama #1C2128 di atas putih 16,2:1. Teks sekunder #5A626C di atas putih 6,2:1 dan di atas latar meja 4,9:1. Merah indikasi tinggi 6,6:1, cokelat indikasi sedang 5,4:1. Semua di atas batas AA 4,5:1.
2. Tingkat indikasi tidak dibedakan dengan warna saja: kotak penuh untuk tinggi, setengah untuk sedang, garis tepi untuk rendah. Garis rendah di peta putus-putus.
3. Semua kontrol bisa dipakai dengan keyboard, fokus terlihat dengan cincin biru 3 piksel, ada tautan "Lewati ke konten utama".
4. Tab bukti memakai peran ARIA tablist, tab, tabpanel. Kemajuan baca memakai progressbar dan aria-live.
5. Peta penawar punya deskripsi teks, dan daftar pasangan di sebelahnya berisi informasi yang sama untuk pembaca layar.
6. Animasi mati otomatis kalau pengguna memilih prefers-reduced-motion.
7. Font Atkinson Hyperlegible dirancang Braille Institute untuk pembaca dengan penglihatan rendah. Huruf yang mirip (I, l, 1, 0, O) dibuat jelas berbeda, penting untuk membaca angka harga dan kode.

## Privasi sebagai bagian dari pengalaman

Pokja tidak boleh membocorkan dokumen penawaran. Kalau aplikasi meminta unggah ke server, pengguna yang hati-hati tidak akan memakainya. KEMBAR memproses semuanya di peramban, lalu membuktikannya di layar: penghitung unggahan membaca Resource Timing API, dan header CSP `connect-src 'self'` membuat peramban menolak permintaan ke situs lain. Klaim privasi bisa dicek sendiri lewat tab Network di alat pengembang.

## Gerak

Hanya ada dua animasi. Saat hasil muncul, garis di peta digambar dari yang paling lemah ke yang paling kuat, sehingga mata berakhir di pasangan terpenting. Saat tab Kalimat sama dibuka, stabilo "digoreskan" dari kiri ke kanan sebagai jawaban atas aksi pengguna. Selebihnya diam.

## Rujukan

1. Shneiderman, B. (1996). The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations.
2. Heer, J. dan Shneiderman, B. (2012). Interactive Dynamics for Visual Analysis.
3. Nielsen, J. (1994). 10 Usability Heuristics for User Interface Design.
4. Norman, D. (2013). The Design of Everyday Things.
5. GOV.UK Design System: pola file upload dan error message.
6. W3C (2023). Web Content Accessibility Guidelines 2.2.
