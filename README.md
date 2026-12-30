<p align="center"><img src="public/favicon.svg" width="96" alt="Logo Laci"></p>

<h1 align="center">Laci</h1>

<p align="center">Satu website untuk mengubah format file, menyimpan tautan, membuat kode QR, dan memendekkan alamat.</p>

<p align="center"><a href="https://laci-ten.vercel.app"><b>Buka Laci: laci-ten.vercel.app</b></a></p>

<p align="center"><a href="https://laci-ten.vercel.app"><img src="docs/beranda.png" alt="Beranda Laci" width="900"></a></p>

## Tentang Laci

Laci dibuat sebagai Tugas Akhir Mandiri mata kuliah Pemrograman Berbasis Web Lanjutan, Program Studi Sistem Informasi. Idenya sederhana: pekerjaan kecil yang sering dicari mahasiswa dan pekerja kantor, seperti mengubah Word ke PDF, mengecilkan foto untuk formulir, atau membuat QR untuk poster, dikumpulkan dalam satu tempat.

Yang membedakan: **file tidak pernah dikirim ke server.** Semua konversi dikerjakan di browser pengguna dengan JavaScript dan WebAssembly, jadi dokumen pribadi seperti KTP, ijazah, atau slip gaji tetap berada di perangkat sendiri.

## Fitur

| Bagian | Yang bisa dilakukan | Perlu akun? |
|---|---|---|
| **Ubah format** | Ratusan pasangan format dokumen, gambar, video, suara, subtitle, dan arsip, dengan kotak pencarian ("pdf ke word", "video ke mp3") | Tidak |
| **Kompres gambar** | Atur mutu 10 sampai 95 persen, ubah ukuran, bandingkan sebelum dan sesudah, unduh sekaligus dalam ZIP | Tidak |
| **Atur PDF** | Gabung, pisah, ambil, putar, urutkan, dan buang halaman dengan pratinjau | Tidak |
| **Kode QR** | Tautan, teks, WiFi, WhatsApp, email; warna, bentuk titik, logo, tingkat ketahanan; unduh PNG, JPG, SVG | Tidak |
| **Simpan tautan** | Koleksi, banyak tag, catatan alasan menyimpan, pencarian instan, sematkan, pratinjau, cek tautan rusak, impor dan ekspor bookmark browser | Ya |
| **Shortlink** | Nama alamat sendiri, masa berlaku, kata sandi, statistik klik per hari, perangkat, browser, dan asal kunjungan | Ya |
| **Riwayat** | Catatan aktivitas di semua halaman, disimpan di browser pengguna | Tidak |

### Format yang didukung

| Kategori | Contoh |
|---|---|
| Dokumen | DOCX, PDF, XLSX, XLS, ODS, CSV, TSV, JSON, PPTX, ODT, RTF, EPUB, HTML, Markdown, TXT |
| Gambar | JPG, PNG, WebP, HEIC, AVIF, GIF, BMP, TIFF, PSD, SVG, ICO, TGA, JP2 |
| Video dan suara | MP4, MOV, MKV, WebM, AVI, WMV, MP3, M4A, WAV, OGG, FLAC, OPUS, nada dering iPhone, SRT, VTT |
| Arsip | ZIP, RAR, 7Z, TAR, TAR.GZ, ISO, CBR, CBZ, dan lainnya |

## Tampilan

| Ubah format, dengan pencarian | Kompres gambar |
|---|---|
| <img src="docs/ubah-format.png" alt="Halaman Ubah format"> | <img src="docs/kompres-gambar.png" alt="Halaman Kompres gambar"> |
| **Atur PDF** | **Kode QR** |
| <img src="docs/atur-pdf.png" alt="Halaman Atur PDF"> | <img src="docs/kode-qr.png" alt="Halaman Kode QR"> |
| **Simpan tautan** | **Shortlink dan statistik** |
| <img src="docs/simpan-tautan.png" alt="Halaman Simpan tautan"> | <img src="docs/shortlink.png" alt="Halaman detail Shortlink"> |
| **Semua alat** | **Di HP** |
| <img src="docs/semua-alat.png" alt="Halaman Semua alat"> | <img src="docs/hp-beranda.png" alt="Beranda di HP" width="48%"> <img src="docs/hp-ubah-format.png" alt="Ubah format di HP" width="48%"> |

## Coba tanpa mendaftar

Buka [laci-ten.vercel.app](https://laci-ten.vercel.app). Alat file dan kode QR langsung bisa dipakai. Untuk mencoba Simpan tautan dan Shortlink, daftar akun gratis di halaman **Buat akun**.

## Teknologi

| Lapisan | Yang dipakai |
|---|---|
| Server | Laravel 13, PHP 8.5 |
| Database | PostgreSQL (Neon) saat online, SQLite atau MySQL di komputer lokal |
| Tampilan | Blade, Tailwind CSS 4, Vite |
| Pengolah file di browser | pdf.js, pdf-lib, docx-preview, mammoth, SheetJS, pptx-renderer, ffmpeg.wasm, 7z-wasm, heic-to, jSquash AVIF |
| QR | qr-code-styling, jsQR untuk uji pindai |
| Hosting | Vercel dengan runtime komunitas `vercel-php` |

Tabel database: `users`, `folders`, `links`, `tags`, `link_tag` (relasi many-to-many), `short_links`, `clicks`.

## Menjalankan di komputer sendiri

Perlu PHP 8.3 atau lebih baru, Composer, dan Node.js 22 atau lebih baru. Ekstensi `pdo_sqlite`, `curl`, `mbstring`, `fileinfo`, dan `openssl` harus aktif.

```bash
git clone https://github.com/NAMA_AKUN/laci.git
cd laci
composer install
npm install
npm run build
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
php artisan migrate --seed    # jawab "yes" bila ditanya membuat database
php artisan serve
```

Buka `http://localhost:8000`. Akun contoh lokal: `demo@laci.test`, kata sandi `password`.

## Catatan teknis

- **Pemrosesan di browser.** Server hanya mengirim halaman dan skrip. Bisa dibuktikan lewat DevTools, tab Network: tidak ada permintaan yang membawa isi file.
- **Shortlink memakai 302.** Browser menyimpan pengalihan 301, sehingga klik berikutnya tidak lewat server dan tidak tercatat.
- **Keamanan cek tautan.** Server membuka alamat dari pengguna, jadi `app/Support/SafeHttp.php` menolak alamat jaringan internal dan memeriksa ulang setiap pengalihan (perlindungan SSRF).
- **File HTML dan EPUB** dibersihkan dengan DOMPurify sebelum ditampilkan, supaya skrip jahat di dalamnya tidak ikut berjalan.
- **Data antarpengguna terpisah.** Semua kueri lewat relasi milik pengguna yang masuk, misalnya `$request->user()->links()->findOrFail($id)`.

## Batasan

- Word, Excel, dan PowerPoint ke PDF bisa sedikit berbeda dari aslinya bila font tidak terpasang.
- PDF ke Word membawa teks dan tabel sederhana, tidak dengan tata letak rumit.
- Video panjang lebih lambat daripada aplikasi desktop karena diolah di browser.
- Format lama `.doc` dan `.ppt` belum didukung.

## Uji

```bash
php artisan test    # server
npm test            # pencarian format
```
