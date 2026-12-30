{{-- Dipakai di halaman QR umum dan di detail shortlink ($tetap = alamat yang dikunci). --}}
<div id="studio-qr" class="grid gap-6 xl:grid-cols-[1fr_22rem] items-start" data-nama="{{ $nama ?? 'kode-qr' }}">
    <form class="lembar space-y-6" onsubmit="return false">
        @isset($tetap)
            <input type="hidden" name="jenis" value="url"><input type="hidden" name="url" value="{{ $tetap }}">
        @else
            <fieldset>
                <legend class="nama-isian">Isi kode QR</legend>
                <div class="flex flex-wrap gap-2">
                    @foreach (['url' => 'Tautan', 'teks' => 'Teks', 'wifi' => 'WiFi', 'wa' => 'WhatsApp', 'email' => 'Email'] as $k => $v)
                        <label class="cip"><input type="radio" name="jenis" value="{{ $k }}" @checked($k === 'url')>{{ $v }}</label>
                    @endforeach
                </div>
                <div class="mt-4 space-y-3">
                    <div data-jenis="url"><label>Alamat tautan<input class="isian" name="url" type="url" value="{{ url('/') }}" placeholder="https://"></label></div>
                    <div data-jenis="teks"><label>Teks<textarea class="isian" name="teks" rows="3" maxlength="800"></textarea></label></div>
                    <div data-jenis="wifi" class="grid sm:grid-cols-3 gap-3">
                        <label>Nama WiFi<input class="isian" name="ssid"></label>
                        <label>Kata sandi<input class="isian" name="sandi" autocomplete="off"></label>
                        <label>Keamanan<select class="isian" name="aman"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">Tanpa sandi</option></select></label>
                    </div>
                    <div data-jenis="wa" class="grid sm:grid-cols-2 gap-3">
                        <label>Nomor WhatsApp<input class="isian" name="nomor" inputmode="tel" placeholder="0812..."></label>
                        <label>Pesan pembuka<input class="isian" name="pesan"></label>
                    </div>
                    <div data-jenis="email" class="grid sm:grid-cols-2 gap-3">
                        <label>Alamat email<input class="isian" name="email" type="email"></label>
                        <label>Judul email<input class="isian" name="subjek"></label>
                    </div>
                </div>
            </fieldset>
        @endisset
        <fieldset>
            <legend class="nama-isian">Tampilan</legend>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label>Warna kode<input type="color" name="depan" value="#15221d" class="isian !p-1 h-11"></label>
                <label>Warna latar<input type="color" name="latar" value="#ffffff" class="isian !p-1 h-11"></label>
                <label>Bentuk titik<select class="isian" name="titik"><option value="square">Kotak</option><option value="dots">Bulat</option><option value="rounded">Sudut halus</option></select></label>
            </div>
        </fieldset>
        <div class="grid sm:grid-cols-2 gap-4">
            <label><span class="nama-isian">Ketahanan rusak</span>
                <select class="isian" name="ecl"><option value="L">L: untuk layar (7%)</option><option value="M" selected>M: umum (15%)</option><option value="Q">Q: cetak luar ruang (25%)</option><option value="H">H: dengan logo (30%)</option></select>
                <span class="bantuan">Bagian kode yang boleh kotor atau tertutup tetapi masih terbaca.</span></label>
            <div><label><span class="nama-isian">Logo di tengah</span><input type="file" name="logo" accept="image/*" class="isian py-2"></label>
                <button type="button" id="hapus-logo" class="tombol-kecil mt-2" hidden>Hapus logo</button></div>
        </div>
    </form>
    <div class="lembar xl:sticky xl:top-4">
        <div id="qr" class="mx-auto w-full max-w-72 [&_canvas]:w-full [&_canvas]:h-auto" role="img" aria-label="Pratinjau kode QR"></div>
        <p id="keterbacaan" class="mt-3 text-center" aria-live="polite"></p>
        <label class="block mt-4"><span class="nama-isian">Ukuran gambar</span>
            <select id="ukuran" class="isian"><option value="512">512 px, untuk layar</option><option value="1024" selected>1024 px, untuk dokumen</option><option value="2048">2048 px, untuk poster</option></select></label>
        <div class="mt-3 grid grid-cols-3 gap-2">
            @foreach (['png', 'jpeg', 'svg'] as $f)<button type="button" class="{{ $f === 'png' ? 'tombol' : 'tombol-garis' }} !px-2" data-unduh="{{ $f }}">{{ $f === 'jpeg' ? 'JPG' : strtoupper($f) }}</button>@endforeach
        </div>
    </div>
</div>