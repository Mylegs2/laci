@php $s = $short ?? null; @endphp
<label class="block"><span class="nama-isian">Alamat tujuan</span><input class="isian" name="target_url" type="url" required maxlength="2000" placeholder="https://" value="{{ old('target_url', $s?->target_url) }}"></label>
<div><label class="nama-isian" for="slug">Nama alamat</label>
    <div class="flex items-center gap-1 flex-wrap"><span class="text-redup break-all">{{ preg_replace('#^https?://#', '', url('/')) }}/</span><input id="slug" class="isian flex-1 min-w-40" name="slug" maxlength="50" pattern="[A-Za-z0-9][A-Za-z0-9_\-]{2,49}" title="Huruf, angka, strip, garis bawah. Minimal 3 karakter." placeholder="materi-si5" value="{{ old('slug', $s?->slug) }}"></div>
    <p class="bantuan">{{ $s ? 'Kalau diganti, alamat lama dan QR yang sudah dicetak tidak berfungsi lagi.' : 'Kosongkan kalau ingin dibuatkan acak.' }}</p></div>
<label class="block"><span class="nama-isian">Keterangan</span><input class="isian" name="title" maxlength="200" placeholder="Misalnya: poster seminar" value="{{ old('title', $s?->title) }}"></label>
<div class="grid sm:grid-cols-2 gap-4">
    <label class="block"><span class="nama-isian">Berlaku sampai</span><input class="isian" name="expires_at" type="datetime-local" value="{{ old('expires_at', $s?->expires_at?->format('Y-m-d\TH:i')) }}"><span class="bantuan">Kosongkan kalau tanpa batas.</span></label>
    <label class="block"><span class="nama-isian">Kata sandi</span><input class="isian" name="password" type="password" minlength="4" maxlength="60" autocomplete="new-password"><span class="bantuan">{{ $s?->password ? 'Sudah dipasang. Isi untuk mengganti.' : 'Kosongkan kalau boleh dibuka siapa saja.' }}</span></label>
</div>
