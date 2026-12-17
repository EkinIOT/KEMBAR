/**
 * Bahan teks untuk paket tender sintetis. Semua nama perusahaan, orang, dan desa
 * dirangkai acak dan fiktif.
 */

export const NAME_A = ['Karya', 'Bangun', 'Cipta', 'Mitra', 'Sinar', 'Tunas', 'Bumi', 'Graha', 'Mega', 'Putra', 'Rekayasa', 'Wahana', 'Dwi', 'Tri', 'Catur', 'Panca'];
export const NAME_B = ['Jaya', 'Abadi', 'Sentosa', 'Mandiri', 'Utama', 'Perkasa', 'Lestari', 'Prima', 'Makmur', 'Sejahtera', 'Persada', 'Agung', 'Rahayu', 'Gemilang', 'Teknik', 'Selaras'];
export const NAME_C = ['Konstruksi', 'Kontraktor', 'Bersama', 'Indah', 'Sakti', 'Raya', 'Mulia', 'Nusa', 'Pratama', 'Wijaya'];

export const FIRST = ['Agus', 'Budi', 'Dedi', 'Eko', 'Fitri', 'Hendra', 'Indah', 'Joko', 'Lina', 'Rina', 'Sri', 'Tono', 'Wahyu', 'Yuni', 'Rahmat', 'Siti', 'Bambang', 'Dewi', 'Arif', 'Nur', 'Teguh', 'Ratna'];
export const LAST = ['Santoso', 'Wibowo', 'Saputra', 'Lestari', 'Hidayat', 'Kurniawan', 'Pratama', 'Setiawan', 'Nugroho', 'Wulandari', 'Susanto', 'Hartono', 'Purnomo', 'Rahayu'];
export const GENERIC_AUTHORS = ['User', 'Admin', 'Windows User', 'HP'];

export const VILLAGES = ['Sukamaju', 'Karanganyar', 'Tegalrejo', 'Sidomulyo', 'Margasari', 'Wonosari', 'Ngadirejo', 'Kedungjati', 'Banyuurip', 'Purwosari'];
export const REGENCIES = ['Kabupaten Semarang', 'Kabupaten Kendal', 'Kabupaten Demak', 'Kabupaten Boyolali', 'Kabupaten Temanggung', 'Kabupaten Grobogan'];
export const STREETS = ['Melati', 'Kenanga', 'Diponegoro', 'Gatot Subroto', 'Pemuda', 'Sultan Agung', 'Kartini', 'Pahlawan', 'Veteran', 'Imam Bonjol'];
export const PROJECTS = [
  'Pembangunan Jalan Lingkungan Desa {v} Tahap II',
  'Rehabilitasi Saluran Drainase Desa {v}',
  'Pembangunan Gedung Balai Desa {v}',
  'Peningkatan Jalan Usaha Tani Desa {v}',
  'Pembangunan Talud Penahan Tanah Desa {v}',
];

export const CREATORS = ['Microsoft® Word 2016', 'Microsoft® Word 2019', 'Microsoft® Word for Microsoft 365', 'WPS Writer', 'Microsoft® Excel® 2019'];
export const PRODUCERS = ['Microsoft® Word 2016', 'Microsoft: Print To PDF', 'Nitro PDF Pro 13.2', 'PDF-XChange Editor 9.5', 'iLovePDF', 'Microsoft® Word for Microsoft 365', 'WPS PDF 11.2'];

/** Kalimat yang diwajibkan pokja. Sama di semua penawar, jadi harus dikenali sebagai template. */
export const TEMPLATE_LINES = [
  'Sehubungan dengan pengumuman tender nomor {nomor} untuk paket pekerjaan {paket}, dan setelah kami pelajari dengan saksama Dokumen Pemilihan beserta adendumnya, dengan ini kami mengajukan penawaran untuk melaksanakan pekerjaan tersebut.',
  'Penawaran ini sudah memperhatikan ketentuan dan persyaratan yang tercantum dalam Dokumen Pemilihan untuk melaksanakan pekerjaan tersebut di atas.',
  'Penawaran ini berlaku selama 60 (enam puluh) hari kalender sejak batas akhir pemasukan dokumen penawaran.',
  'Apabila penawaran kami ditetapkan sebagai pemenang, kami sanggup menyerahkan jaminan pelaksanaan sesuai ketentuan yang berlaku.',
];

/**
 * Bagian metode pelaksanaan. Tiap topik punya tiga slot, tiap slot punya beberapa pilihan,
 * jadi dua penawar independen jarang menghasilkan kalimat yang identik.
 */
export const METHOD_TOPICS: string[][][] = [
  [
    ['Pada tahap awal,', 'Sebelum pekerjaan fisik dimulai,', 'Sebagai langkah pertama,', 'Di minggu pertama,'],
    ['tim kami akan melakukan pengukuran ulang dan pematokan', 'kami melaksanakan survei lapangan serta pengukuran bersama', 'pelaksana lapangan memeriksa kondisi eksisting dan mengukur ulang', 'kami mengadakan rapat persiapan lalu mengukur lokasi'],
    ['bersama direksi teknis agar volume sesuai gambar rencana.', 'untuk memastikan elevasi dan trase sesuai rencana.', 'yang hasilnya dituangkan dalam berita acara.', 'supaya tidak terjadi perbedaan volume di kemudian hari.'],
  ],
  [
    ['Mobilisasi peralatan', 'Pengiriman alat berat dan material', 'Pengangkutan peralatan utama', 'Kedatangan alat dan bahan'],
    ['dijadwalkan pada hari ketiga sampai kelima', 'kami atur bertahap sesuai kurva S', 'dilakukan setelah direksi keet selesai dibangun', 'mengikuti urutan pekerjaan yang paling kritis'],
    ['dengan memperhatikan akses jalan desa.', 'agar tidak mengganggu aktivitas warga.', 'sehingga pekerjaan utama tidak tertunda.', 'dan dilaporkan dalam laporan harian.'],
  ],
  [
    ['Pekerjaan galian tanah', 'Galian untuk pondasi dan saluran', 'Penggalian badan jalan', 'Pekerjaan tanah'],
    ['menggunakan excavator dan tenaga manual pada bagian yang sempit,', 'dikerjakan secara mekanis dengan pengawasan mandor,', 'kami laksanakan per segmen sepanjang lima puluh meter,', 'dilakukan bertahap dari hilir ke hulu,'],
    ['lalu hasil galian dibuang ke lokasi yang disetujui.', 'kemudian dipadatkan sesuai spesifikasi teknis.', 'dan setiap segmen diperiksa sebelum dilanjutkan.', 'sehingga genangan air dapat dihindari.'],
  ],
  [
    ['Untuk pekerjaan beton,', 'Dalam pengecoran beton,', 'Terkait mutu beton,', 'Pekerjaan struktur beton'],
    ['kami memakai beton siap pakai dengan mutu sesuai gambar', 'campuran dibuat dengan perbandingan yang diuji terlebih dahulu', 'setiap pengecoran disertai uji slump dan benda uji silinder', 'kami menggunakan molen dan vibrator di lokasi'],
    ['serta perawatan beton minimal tujuh hari.', 'dan hasil uji dilaporkan kepada pengawas.', 'agar kekuatan tekan tercapai.', 'dengan pengawasan langsung pelaksana teknis.'],
  ],
  [
    ['Keselamatan kerja', 'Penerapan K3 konstruksi', 'Program keselamatan dan kesehatan kerja', 'Pengendalian risiko kecelakaan'],
    ['menjadi tanggung jawab petugas K3 yang bertugas penuh di lapangan,', 'kami terapkan sesuai Rencana Keselamatan Konstruksi,', 'diawali dengan induksi bagi seluruh pekerja,', 'didukung penyediaan alat pelindung diri lengkap,'],
    ['termasuk rambu dan pembatas area kerja.', 'dan dievaluasi dalam rapat mingguan.', 'sehingga target nihil kecelakaan dapat dicapai.', 'serta kotak P3K di setiap titik kerja.'],
  ],
  [
    ['Pengendalian mutu', 'Jaminan kualitas pekerjaan', 'Pemeriksaan hasil kerja', 'Kontrol kualitas'],
    ['dilakukan dengan memeriksa material sebelum dipakai', 'kami jalankan melalui inspeksi harian oleh pelaksana', 'mengacu pada rencana mutu kontrak yang disetujui', 'mencakup uji bahan di laboratorium yang ditunjuk'],
    ['dan mencatat setiap temuan di buku harian.', 'agar perbaikan bisa segera dilakukan.', 'sesuai spesifikasi teknis dalam dokumen.', 'serta dokumentasi foto setiap tahapan.'],
  ],
  [
    ['Jadwal pelaksanaan', 'Waktu penyelesaian', 'Target waktu pekerjaan', 'Rencana waktu'],
    ['kami susun dalam kurva S dengan cadangan waktu untuk hujan,', 'disusun agar pekerjaan selesai sebelum batas kontrak,', 'mempertimbangkan musim hujan di bulan Desember,', 'memprioritaskan pekerjaan di jalur kritis,'],
    ['dan kemajuannya dilaporkan setiap minggu.', 'sehingga serah terima pertama tepat waktu.', 'dengan jam kerja tambahan bila diperlukan.', 'dan dievaluasi bersama pengawas lapangan.'],
  ],
  [
    ['Koordinasi dengan pemerintah desa', 'Komunikasi dengan warga sekitar', 'Hubungan dengan masyarakat', 'Sosialisasi kepada warga'],
    ['dilakukan sebelum pekerjaan dimulai', 'kami jaga melalui pertemuan berkala dengan perangkat desa', 'menjadi bagian dari rencana kerja kami', 'kami lakukan bersama pengawas dan kepala desa'],
    ['agar pengalihan lalu lintas dipahami warga.', 'sehingga keluhan dapat ditangani dengan cepat.', 'untuk menghindari gangguan selama pelaksanaan.', 'termasuk penyerapan tenaga kerja lokal.'],
  ],
  [
    ['Pada tahap akhir,', 'Menjelang serah terima,', 'Setelah pekerjaan utama selesai,', 'Sebagai penutup pekerjaan,'],
    ['kami membersihkan lokasi dan membongkar direksi keet', 'dilakukan pemeriksaan bersama untuk mencatat kekurangan', 'kami menyusun gambar terlaksana dan laporan akhir', 'seluruh sisa material diangkut keluar lokasi'],
    ['sebelum berita acara serah terima ditandatangani.', 'lalu kekurangan diperbaiki dalam masa pemeliharaan.', 'sesuai ketentuan kontrak.', 'agar lokasi kembali rapi.'],
  ],
];

/** Sinonim untuk penyamaran parafrase. */
export const SYNONYMS: [RegExp, string][] = [
  [/\bkami akan\b/g, 'perusahaan kami akan'],
  [/\bmelaksanakan\b/g, 'mengerjakan'],
  [/\bdilakukan\b/g, 'dikerjakan'],
  [/\bagar\b/g, 'supaya'],
  [/\bsesuai\b/g, 'berdasarkan'],
  [/\bpekerjaan\b/g, 'kegiatan'],
  [/\bsetiap\b/g, 'tiap'],
  [/\bsehingga\b/g, 'agar'],
  [/\bmemeriksa\b/g, 'mengecek'],
  [/\blokasi\b/g, 'area'],
  [/\bdengan\b/g, 'menggunakan'],
  [/\bdan\b/g, 'serta'],
];

export interface ItemDef {
  label: string;
  unit: string;
  price: number; // harga dasar HPS
}

export const ITEMS: ItemDef[] = [
  { label: 'Pembersihan lapangan dan perataan', unit: 'm2', price: 9500 },
  { label: 'Pengukuran dan pemasangan bouwplank', unit: 'm1', price: 24000 },
  { label: 'Galian tanah biasa', unit: 'm3', price: 86000 },
  { label: 'Urugan pasir bawah pondasi', unit: 'm3', price: 312000 },
  { label: 'Urugan tanah kembali dipadatkan', unit: 'm3', price: 58000 },
  { label: 'Pasangan batu kali campuran 1 PC : 4 PP', unit: 'm3', price: 1185000 },
  { label: 'Plesteran 1 PC : 4 PP tebal 15 mm', unit: 'm2', price: 74000 },
  { label: 'Acian semen', unit: 'm2', price: 46000 },
  { label: 'Beton mutu fc 20 MPa', unit: 'm3', price: 1645000 },
  { label: 'Beton mutu fc 25 MPa', unit: 'm3', price: 1790000 },
  { label: 'Pembesian besi ulir', unit: 'kg', price: 17800 },
  { label: 'Bekisting balok dan kolom', unit: 'm2', price: 212000 },
  { label: 'Lapis pondasi agregat kelas A', unit: 'm3', price: 642000 },
  { label: 'Lapis pondasi agregat kelas B', unit: 'm3', price: 584000 },
  { label: 'Lapis resap pengikat aspal cair', unit: 'ltr', price: 16500 },
  { label: 'Laston lapis aus AC-WC', unit: 'ton', price: 1520000 },
  { label: 'Saluran U-ditch 40 x 60', unit: 'm1', price: 865000 },
  { label: 'Gorong-gorong pipa beton diameter 60 cm', unit: 'm1', price: 742000 },
  { label: 'Pasangan bata merah 1 PC : 4 PP', unit: 'm2', price: 168000 },
  { label: 'Rangka atap baja ringan', unit: 'm2', price: 238000 },
  { label: 'Penutup atap genteng metal', unit: 'm2', price: 126000 },
  { label: 'Pemasangan keramik lantai 40 x 40', unit: 'm2', price: 198000 },
  { label: 'Plafon gypsum rangka hollow', unit: 'm2', price: 152000 },
  { label: 'Kusen pintu kayu kamper', unit: 'm3', price: 14500000 },
  { label: 'Pengecatan dinding interior', unit: 'm2', price: 38000 },
  { label: 'Pengecatan dinding eksterior', unit: 'm2', price: 47000 },
  { label: 'Instalasi titik lampu', unit: 'titik', price: 385000 },
  { label: 'Paving block tebal 8 cm', unit: 'm2', price: 156000 },
  { label: 'Kansteen beton pracetak', unit: 'm1', price: 112000 },
  { label: 'Marka jalan termoplastik', unit: 'm2', price: 189000 },
  { label: 'Rambu lalu lintas tiang tunggal', unit: 'bh', price: 1250000 },
  { label: 'Bronjong kawat galvanis', unit: 'm3', price: 910000 },
  { label: 'Geotekstil non woven', unit: 'm2', price: 34500 },
  { label: 'Papan nama proyek', unit: 'bh', price: 650000 },
  { label: 'Dokumentasi dan pelaporan', unit: 'ls', price: 2500000 },
  { label: 'Sistem manajemen keselamatan konstruksi', unit: 'ls', price: 6750000 },
];
