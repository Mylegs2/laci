@extends('layouts.app')
@section('judul', 'Alat file, tautan, dan QR')
@section('skrip', 'beranda')
@section('isi')
@php $perluMasuk = auth()->check() ? null : 'Masuk dulu untuk memakainya.'; @endphp
<h1 class="mb-5">{{ auth()->check() ? 'Halo, '.auth()->user()->name.'. Mau mengerjakan apa?' : 'Mau mengerjakan apa?' }}</h1>

<nav aria-label="Semua halaman" class="grid grid-cols-2 xl:grid-cols-12 gap-3 sm:gap-5">
    <x-petak rute="alat.konversi" nama="Ubah format file" ket="Dokumen, gambar, video, suara, dan arsip ke puluhan format lain." besar class="petak-biru col-span-2 xl:col-span-6 xl:row-span-2 min-h-72">
        <span class="flex flex-wrap gap-3">
            @foreach ([['pdf', 'pdf', '-rotate-6'], ['docx', 'doc', 'rotate-3'], ['gambar', 'jpg', '-rotate-3'], ['sheet', 'xls', 'rotate-6'], ['video', 'mp4', '-rotate-6'], ['audio', 'mp3', 'rotate-3'], ['arsip', 'zip', '-rotate-3']] as [$jenis, $ext, $miring])
                <span class="lencana !size-14 sm:!size-18 sm:!text-base shadow-lg {{ $miring }}" data-jenis="{{ $jenis }}">{{ $ext }}</span>
            @endforeach
        </span>
    </x-petak>
    <x-petak rute="alat.kompres" nama="Kompres gambar" ket="Foto lebih ringan, tetap jelas." class="petak-hijau xl:col-span-3">
        <span class="flex items-end gap-2 text-[#11692f]">
            <x-ikon nama="gambar" class="size-18 -m-1" /><span class="pb-3 text-xl">→</span><x-ikon nama="gambar" class="size-9" />
        </span>
    </x-petak>
    <x-petak rute="alat.pdf" nama="Atur PDF" ket="Gabung, pisah, putar halaman." class="petak-merah xl:col-span-3">
        <span class="flex pl-1">
            @foreach (['-rotate-12', '-rotate-3', 'rotate-6'] as $i => $miring)
                <span class="grid place-items-center w-12 h-16 rounded-lg bg-white text-[#a52a25] font-bold shadow-md -mr-3 {{ $miring }}">{{ $i + 1 }}</span>
            @endforeach
        </span>
    </x-petak>
    <x-petak rute="qr" nama="Kode QR" ket="Tautan, WiFi, atau WhatsApp." class="petak-gelap xl:col-span-3">
        <x-ikon nama="qr" class="size-20 -m-2" />
    </x-petak>
    <x-petak rute="tautan.index" nama="Simpan tautan" :ket="$perluMasuk ?? 'Beri tag, temukan lagi.'" class="petak-kuning xl:col-span-3">
        <span class="flex flex-wrap gap-1.5">
            @foreach (['#referensi', '#tutorial', '#skripsi'] as $tag)<span class="rounded-lg bg-white/75 px-2.5 py-1 text-[0.9375rem] font-medium">{{ $tag }}</span>@endforeach
        </span>
    </x-petak>
    <x-petak rute="shortlink.index" nama="Shortlink" :ket="$perluMasuk ?? 'Alamat pendek dengan catatan klik.'" class="petak-ungu xl:col-span-4">
        <span class="inline-flex items-center gap-2 max-w-full rounded-xl bg-white px-3.5 py-2 font-semibold text-[#5f35c9] shadow-md"><x-ikon nama="pendek" class="size-5" /><span class="truncate">/materi-si5</span></span>
    </x-petak>
    <x-petak rute="alat" nama="Semua alat" ket="Daftar lengkap format yang didukung." class="petak-jingga xl:col-span-4">
        <span class="flex flex-wrap gap-1.5 text-sm font-bold text-[#9c430f]">
            @foreach (['HEIC', 'EPUB', 'PSD', 'MKV', 'RAR'] as $f)<span class="rounded-lg bg-white/75 px-2.5 py-1">{{ $f }}</span>@endforeach
        </span>
    </x-petak>
    @auth
        <x-petak rute="dasbor" nama="Dasbor" ket="Ringkasan akun." class="petak-putih xl:col-span-2">
            <span class="flex items-end gap-1.5 h-14">@foreach (['h-5', 'h-9', 'h-7', 'h-14'] as $t)<span class="w-4 rounded-t bg-biru {{ $t }}"></span>@endforeach</span>
        </x-petak>
        <x-petak rute="profil" nama="Profil" ket="Nama dan kata sandi." class="petak-putih xl:col-span-2">
            <span class="grid place-items-center size-14 rounded-full bg-biru-muda text-biru text-2xl font-semibold">{{ Str::upper(Str::substr(auth()->user()->name, 0, 1)) }}</span>
        </x-petak>
    @else
        <x-petak rute="login" nama="Masuk" ket="Sudah punya akun." class="petak-putih xl:col-span-2"><x-ikon nama="profil" class="size-14 text-biru" /></x-petak>
        <x-petak rute="daftar" nama="Buat akun" ket="Gratis." class="petak-putih xl:col-span-2"><span class="grid place-items-center size-14 rounded-full bg-biru text-white text-3xl">+</span></x-petak>
    @endauth
</nav>

<section class="lembar mt-5">
    <div class="flex justify-between items-center gap-3"><h2>Riwayat</h2><button type="button" id="hapus-riwayat" class="taut" hidden>Bersihkan</button></div>
    <ul id="riwayat" data-batas="9" class="peer mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 empty:hidden [&>li]:bg-dinding [&>li]:rounded-2xl"></ul>
    <p class="hidden peer-empty:block mt-3">Belum ada aktivitas. Semua yang kamu kerjakan di website ini akan muncul di sini.</p>
    <button type="button" id="semua-riwayat" class="tombol-garis mt-4" hidden></button>
    <p class="bantuan mt-3">Tercatat di browser ini saja, paling banyak 100 aktivitas terakhir. Filenya tidak disimpan.</p>
</section>
@endsection