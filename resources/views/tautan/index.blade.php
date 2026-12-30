@extends('layouts.app')
@section('judul', 'Simpan tautan')
@section('skrip', 'tautan')
@section('isi')
<div class="flex flex-wrap items-end justify-between gap-4">
    <h1>Tautan tersimpan</h1>
    <div class="flex flex-wrap gap-2">
        <button type="button" class="tombol" data-buka="form-tautan">Simpan tautan baru</button>
        <button type="button" class="tombol-garis" data-buka="form-pindah">Impor dan ekspor</button>
    </div>
</div>

@if ($links->isEmpty())
    <div class="lembar mt-8 max-w-prose"><h2>Belum ada tautan</h2>
        <p class="mt-2">Tempel alamat artikel, video, atau referensi, lalu tulis alasan menyimpannya, misalnya "referensi bab 3". Punya banyak bookmark di browser? Pindahkan sekaligus lewat Impor dan ekspor.</p></div>
@else
<div class="mt-6 grid gap-8 xl:grid-cols-[15rem_1fr] items-start">
    <aside class="lembar space-y-6" aria-label="Saring tautan">
        <label class="block"><span class="nama-isian">Cari</span><input id="cari" type="search" class="isian" placeholder="Judul, alamat, tag, catatan" autocomplete="off"></label>
        <div><h2 class="text-lg">Koleksi</h2><div class="mt-2 flex flex-wrap gap-2">
            @forelse ($folders as $f)<button type="button" class="cip" aria-pressed="false" data-saring="folder" data-nilai="{{ $f->name }}">{{ $f->name }} <span class="opacity-70">{{ $f->links_count }}</span></button>@empty<p class="bantuan">Belum ada koleksi.</p>@endforelse</div></div>
        <div><h2 class="text-lg">Tag</h2><div class="mt-2 flex flex-wrap gap-2">
            @forelse ($tags as $t)<button type="button" class="cip" aria-pressed="false" data-saring="tag" data-nilai="{{ $t->name }}">#{{ $t->name }} <span class="opacity-70">{{ $t->links_count }}</span></button>@empty<p class="bantuan">Belum ada tag.</p>@endforelse</div></div>
        <div><h2 class="text-lg">Kondisi</h2><div class="mt-2 flex flex-wrap gap-2">
            <button type="button" class="cip" aria-pressed="false" data-saring="pin" data-nilai="1">Disematkan</button>
            <button type="button" class="cip" aria-pressed="false" data-saring="sehat" data-nilai="rusak">Rusak</button></div>
            <button type="button" id="cek-semua" class="tombol-garis mt-4 w-full">Cek tautan rusak</button>
            <p id="kemajuan" class="bantuan mt-2" aria-live="polite"></p></div>
    </aside>
    <div class="min-w-0">
        <p class="mb-3" aria-live="polite"><span id="jumlah">{{ $links->count() }}</span> tautan <button type="button" id="lepas" class="taut ml-2" hidden>Hapus semua saringan</button></p>
        <ul id="daftar" class="space-y-3">
            @foreach ($links as $link)
                @php $tagText = $link->tags->pluck('name'); @endphp
                <li class="lembar !py-4 border border-transparent {{ $link->pinned ? '!border-biru' : '' }}" data-id="{{ $link->id }}" data-folder="{{ $link->folder?->name }}" data-tag="{{ $tagText->toJson() }}" data-pin="{{ (int) $link->pinned }}" data-sehat="{{ $link->health() }}"
                    data-cari="{{ Str::lower(implode(' ', [$link->title, $link->url, $link->note, $link->folder?->name, $tagText->map(fn ($t) => '#'.$t)->join(' ')])) }}"
                    data-isi="{{ json_encode($link->only('url','title','note','description','image','pinned') + ['folder' => $link->folder?->name, 'tags' => $tagText->join(', '), 'host' => $link->host()]) }}">
                    <h3 class="break-words"><a class="taut" href="{{ $link->url }}" target="_blank" rel="noopener noreferrer">{{ $link->title }}</a></h3>
                    <p class="bantuan break-all">{{ $link->host() }}{{ $link->pinned ? ', disematkan' : '' }} <span class="sehat font-semibold text-awas">{{ $link->health() === 'rusak' ? 'Rusak' : '' }}</span></p>
                    @if ($link->note)<p class="mt-1.5 break-words">{{ $link->note }}</p>@endif
                    <div class="mt-3 flex flex-wrap items-center gap-2">
                        @if ($link->folder)<span class="text-[0.9375rem] font-semibold">{{ $link->folder->name }}</span>@endif
                        @foreach ($tagText as $t)<span class="text-[0.9375rem] text-redup">#{{ $t }}</span>@endforeach
                        <span class="flex flex-wrap gap-1.5 sm:ml-auto">
                            <button type="button" class="tombol-kecil" data-intip aria-label="Intip {{ $link->title }}">Intip</button>
                            <form method="post" action="{{ route('tautan.pin', $link->id) }}">@csrf<button class="tombol-kecil">{{ $link->pinned ? 'Lepas' : 'Sematkan' }}</button></form>
                            <button type="button" class="tombol-kecil" data-ubah aria-label="Ubah {{ $link->title }}">Ubah</button>
                            <form method="post" action="{{ route('tautan.destroy', $link->id) }}" data-yakin="Hapus tautan &quot;{{ $link->title }}&quot;? Ini tidak bisa dibatalkan.">@csrf @method('delete')<button class="tombol-kecil tombol-awas">Hapus</button></form>
                        </span>
                    </div>
                </li>
            @endforeach
        </ul>
        <p id="kosong" class="lembar" hidden>Tidak ada tautan yang cocok. Coba kata lain atau hapus saringannya.</p>
    </div>
</div>
@endif

<dialog id="form-tautan" class="w-full max-w-xl rounded-3xl bg-kertas p-6" aria-labelledby="judul-form">
    <form method="post" action="{{ route('tautan.store') }}" data-baru="{{ route('tautan.store') }}" class="space-y-4">@csrf
        <input type="hidden" name="_method" value="post"><input type="hidden" name="description"><input type="hidden" name="image">
        <h2 id="judul-form">Simpan tautan baru</h2>
        <div><label class="nama-isian" for="t-url">Alamat</label>
            <div class="flex gap-2"><input id="t-url" class="isian" name="url" type="url" required maxlength="2000" placeholder="https://"><button type="button" id="ambil-info" class="tombol-garis shrink-0">Isi otomatis</button></div>
            <p id="kabar-info" class="bantuan" aria-live="polite">Tempel alamatnya, lalu tekan Isi otomatis untuk mengambil judul halaman.</p></div>
        <label class="block"><span class="nama-isian">Judul</span><input class="isian" name="title" required maxlength="200"></label>
        <label class="block"><span class="nama-isian">Kenapa disimpan?</span><textarea class="isian" name="note" rows="2" maxlength="1000" placeholder="Misalnya: referensi bab 3"></textarea></label>
        <div class="grid sm:grid-cols-2 gap-4">
            <label class="block"><span class="nama-isian">Koleksi</span><input class="isian" name="folder" list="daftar-koleksi" maxlength="60" placeholder="Misalnya: Skripsi"></label>
            <label class="block"><span class="nama-isian">Tag</span><input class="isian" name="tags" placeholder="referensi, tutorial"><span class="bantuan">Pisahkan dengan koma.</span></label>
        </div>
        <datalist id="daftar-koleksi">@foreach ($folders as $f)<option value="{{ $f->name }}">@endforeach</datalist>
        <label class="flex items-center gap-2"><input type="checkbox" name="pinned" value="1" class="size-5 accent-biru"> Sematkan di urutan teratas</label>
        <div class="flex gap-2"><button class="tombol">Simpan</button><button type="button" class="tombol-garis" data-tutup>Batal</button></div>
    </form>
</dialog>

<dialog id="intip" class="w-full max-w-lg rounded-3xl bg-kertas p-6" aria-labelledby="judul-intip">
    <img alt="" class="w-full max-h-64 object-cover rounded mb-4" referrerpolicy="no-referrer" hidden>
    <h2 id="judul-intip"></h2><p class="bantuan" data-host></p><p class="mt-3" data-ringkas></p>
    <div class="mt-5 flex gap-2"><a class="tombol" target="_blank" rel="noopener noreferrer">Buka halaman</a><button type="button" class="tombol-garis" data-tutup>Tutup</button></div>
</dialog>

<dialog id="form-pindah" class="w-full max-w-lg rounded-3xl bg-kertas p-6" aria-labelledby="judul-pindah">
    <h2 id="judul-pindah">Impor dan ekspor</h2>
    <form method="post" action="{{ route('tautan.import') }}" enctype="multipart/form-data" class="mt-4">@csrf
        <label class="block"><span class="nama-isian">Masukkan dari file</span><input type="file" name="file" accept=".json,.html,.htm" required class="isian py-2"></label>
        <p class="bantuan mt-1">File HTML dari menu "Ekspor bookmark" di Chrome, Edge, atau Firefox, atau file JSON dari Laci. Tautan yang sudah ada dilewati.</p>
        <button class="tombol mt-3">Impor</button>
    </form>
    <div class="mt-6 border-t border-garis pt-4"><p class="nama-isian">Simpan salinan</p>
        <div class="flex flex-wrap gap-2"><a class="tombol-garis" href="{{ route('tautan.export', 'html') }}">HTML untuk browser</a><a class="tombol-garis" href="{{ route('tautan.export', 'json') }}">JSON untuk Laci</a></div></div>
    <button type="button" class="tombol-garis mt-6" data-tutup>Tutup</button>
</dialog>
@endsection