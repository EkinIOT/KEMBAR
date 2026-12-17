/**
 * Kosakata yang sering muncul di dokumen penawaran pengadaan barang/jasa.
 * Dipakai untuk mengenali salah ketik: kata yang tidak ada di sini tetapi
 * berjarak satu huruf dari kata di sini kemungkinan besar typo.
 */
const WORDS = `
pekerjaan pembangunan pengadaan penawaran penyedia pelaksanaan pengawasan perencanaan konstruksi jasa barang
dokumen pemilihan kelompok kerja pokja panitia lelang tender seleksi kualifikasi administrasi teknis harga
surat pernyataan jaminan sanggahan klarifikasi evaluasi pembuktian negosiasi kontrak addendum
perusahaan direktur direksi komisaris pimpinan wakil kuasa tanda tangan stempel materai meterai
terhormat dengan hormat bersama ini kami yang bertanda tangan bawah menyatakan bahwa sanggup bersedia
melaksanakan menyelesaikan menyerahkan mengajukan menawarkan memenuhi mematuhi menaati mengikuti
ketentuan peraturan persyaratan spesifikasi syarat umum khusus rencana anggaran biaya rincian volume satuan
jumlah total keseluruhan terbilang rupiah sudah termasuk pajak pertambahan nilai keuntungan overhead
waktu jangka masa berlaku hari kalender minggu bulan tahun anggaran sejak tanggal penandatanganan
metode metodologi tahapan jadwal pelaksanaan personel peralatan material bahan tenaga kerja ahli terampil
manajer proyek lapangan pelaksana teknisi operator mandor tukang pekerja pembantu
keselamatan kesehatan kerja lingkungan risiko pengendalian mutu kualitas jaminan rencana program
lokasi kabupaten kecamatan kelurahan desa provinsi kota jalan gedung kantor sekolah jembatan saluran drainase
galian urugan timbunan pemadatan pengecoran beton bekisting pembesian besi tulangan semen pasir kerikil batu
pasangan plesteran acian pengecatan cat dinding lantai keramik plafon atap rangka baja ringan genteng kayu
pintu jendela kusen kaca instalasi listrik penerangan lampu kabel pipa sanitasi kloset wastafel
pembersihan pengukuran pemasangan pembongkaran pengangkutan mobilisasi demobilisasi direksi keet
aspal lapis pondasi agregat kelas perkerasan marka rambu bahu trotoar gorong-gorong turap talud
memperhatikan berdasarkan sehubungan menindaklanjuti pengumuman undangan nomor lampiran perihal
demikian dibuat sebenarnya digunakan sebagaimana mestinya hormat kami atas perhatian diucapkan terima kasih
pengalaman sejenis kemampuan dasar sertifikat badan usaha izin nomor induk berusaha npwp akta pendirian
laporan keuangan neraca modal tenaga kerja dukungan pabrikan distributor garansi purna jual
seluruh setiap masing-masing tersebut berikut sebagai berikut terlampir tercantum sesuai sampai dalam untuk
dengan tanpa terhadap kepada daripada adalah merupakan menjadi dapat harus wajib akan telah sedang
kebutuhan kondisi keadaan permasalahan pemecahan solusi pendekatan strategi koordinasi komunikasi pelaporan
dokumentasi foto progres kemajuan mingguan bulanan harian akhir awal serah terima pertama kedua pemeliharaan
penanggung jawab struktur organisasi uraian tugas wewenang tanggung jawab
pada oleh agar supaya apabila jika bila kalau sehingga sebelum sesudah setelah selama selesai bisa segera sekitar
antara atau juga hanya lebih kurang paling sangat masih belum sudah pernah tidak bukan lain lagi pula saja serta namun tetapi
karena sebab maka oleh itu ini tersebut dimana bagaimana kapan siapa apa mengapa berapa beberapa banyak sedikit semua
dahulu terlebih kemudian lalu akhirnya selanjutnya sebaliknya misalnya yaitu yakni ialah antara lain termasuk
saksama adendum survei eksisting elevasi trase excavator ekskavator manual mekanis segmen genangan slump silinder molen
vibrator pengawas induksi nihil inspeksi laboratorium sosialisasi keluhan rapi bouwplank ulir resap laston diameter metal
gypsum hollow kamper interior eksterior paving block kansteen pracetak termoplastik bronjong galvanis woven manajemen
geotekstil u-ditch ditch kurva fc mpa ac-wc wc retaining beton readymix ready mix bekisting scaffolding perancah
lapor laporan setuju hindar capai dukung acu catat prioritas jelang tandatangan lampir cara secara rawat gali urug cor ukur pasang bongkar angkut bersih
desember januari februari maret april mei juni juli agustus september oktober november
`;

export const LEXICON: ReadonlySet<string> = new Set(WORDS.split(/\s+/).filter(Boolean));
