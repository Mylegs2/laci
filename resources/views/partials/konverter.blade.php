{{-- Dipakai di beranda dan halaman Ubah format. $samping di kanan berisi ajakan QR dan riwayat. --}}
<div class="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_19rem] items-start">
    <div class="space-y-5 lg:space-y-6 min-w-0">
        <section class="lembar">
            <div class="flex flex-wrap justify-between items-center gap-3"><h1 id="judul-konversi">Ubah format file</h1><button type="button" id="lepas-pilihan" class="taut" hidden>Tampilkan semua format</button></div>
            <p class="mt-2 mb-5 max-w-prose">Masukkan file, pilih format tujuannya, lalu tekan tombol ubah. Semuanya dikerjakan di perangkat ini, file tidak dikirim ke server.</p>
            @include('partials.cari')
            @include('partials.taruh', ['ajakan' => 'Klik atau tarik file ke sini', 'bantuan' => 'Dokumen, tabel, presentasi, e-book, gambar, video, suara, subtitle, dan arsip. Boleh banyak sekaligus.'])
            <p id="pesan" class="kabar kabar-awas mt-4" role="alert" hidden></p>
        </section>
        <div id="kelompok" class="space-y-5 lg:space-y-6 empty:hidden"></div>
        <section class="lembar">
            <div class="flex justify-between items-center gap-3"><h2>Yang sering dipakai</h2><a class="taut" href="{{ route('alat') }}">Lihat semua</a></div>
            <ul class="mt-4 grid gap-3 sm:grid-cols-2">
                @foreach ([
                    [route('alat.konversi', ['dari' => 'docx', 'ke' => 'pdf']), 'docx', 'doc', 'Word ke PDF', 'Tampilan dokumen terkunci'],
                    [route('alat.konversi', ['dari' => 'gambar', 'ke' => 'pdf']), 'gambar', 'jpg', 'Foto ke PDF', 'Satukan KTP atau ijazah'],
                    [route('alat.konversi', ['dari' => 'pdf', 'ke' => 'docx']), 'pdf', 'pdf', 'PDF ke Word', 'Teksnya bisa diedit lagi'],
                    [route('alat.konversi', ['dari' => 'video', 'ke' => 'mp4']), 'video', 'mp4', 'Video ke MP4', 'Juga untuk memperkecil video'],
                    [route('alat.kompres'), 'gambar', 'png', 'Kompres gambar', 'Lihat hasilnya sebelum unduh'],
                    [route('alat.konversi', ['dari' => 'arsip', 'ke' => 'zip']), 'arsip', 'rar', 'RAR ke ZIP', 'Bisa dibuka tanpa aplikasi'],
                ] as [$url, $jenis, $ext, $nama, $ket])
                    <li><a href="{{ $url }}" class="flex items-center gap-4 h-full rounded-2xl border border-garis p-4 no-underline hover:border-biru"><span class="lencana" data-jenis="{{ $jenis }}" aria-hidden="true">{{ $ext }}</span><span><span class="block text-lg font-semibold leading-tight">{{ $nama }}</span><span class="bantuan">{{ $ket }}</span></span></a></li>
                @endforeach
            </ul>
        </section>
    </div>
    <div class="space-y-5 lg:space-y-6">
        <section class="kartu-biru min-h-72">
            <h2 class="mt-auto text-2xl">QR dan shortlink</h2>
            <p class="mt-2">Pendekkan alamat, unduh QR siap cetak, dan lihat berapa kali dibuka.</p>
            <a class="tombol !bg-white !text-tinta hover:!bg-biru-muda w-full mt-5" href="{{ route('qr') }}">Buat kode QR</a>
        </section>
        <section class="lembar">
            <div class="flex justify-between items-center gap-3"><h2>Riwayat</h2><button type="button" id="hapus-riwayat" class="taut" hidden>Bersihkan</button></div>
            <ul id="riwayat" data-batas="6" class="mt-4 rounded-2xl border border-garis divide-y divide-garis empty:hidden"></ul>
            <p class="bantuan mt-3">Aktivitas terakhirmu di semua halaman. Hanya tercatat di browser ini, filenya tidak disimpan.</p>
        </section>
    </div>
</div>