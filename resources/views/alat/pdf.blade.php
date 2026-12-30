@extends('layouts.app')
@section('judul', 'Atur halaman PDF')
@section('skrip', 'pdf')
@section('isi')
<h1>Atur halaman PDF</h1>
<p class="mt-3 max-w-prose">Masukkan satu PDF untuk dipisah atau diputar, atau beberapa PDF untuk digabung. Tiap kotak di bawah adalah satu halaman: tarik untuk mengurutkan, klik untuk memilih.</p>
<div class="mt-6">@include('partials.taruh', ['accept' => '.pdf,application/pdf', 'ajakan' => 'Pilih PDF atau tarik ke sini', 'bantuan' => 'Urutan file mengikuti urutan kamu memasukkannya.'])</div>
<p id="pesan" class="kabar kabar-awas mt-4" role="alert" hidden></p>

<div id="kerja" class="mt-6" hidden>
    <div class="lembar sticky top-2 z-10 space-y-4">
        <div class="flex flex-wrap gap-2 items-center">
            <p id="hitung" class="font-semibold mr-auto" aria-live="polite"></p>
            <label for="rentang">Pilih halaman</label>
            <input id="rentang" class="isian !w-36 !min-h-9" placeholder="1-3, 5">
            <button type="button" class="tombol-kecil" data-aksi="semua">Pilih semua</button>
            <button type="button" class="tombol-kecil" data-aksi="kosong">Batal pilih</button>
            <button type="button" class="tombol-kecil" data-aksi="putar">Putar</button>
            <button type="button" class="tombol-kecil tombol-awas" data-aksi="buang">Buang</button>
        </div>
        <div class="flex flex-wrap gap-2">
            <button type="button" class="tombol" data-aksi="gabung">Unduh jadi satu PDF</button>
            <button type="button" class="tombol-garis" data-aksi="ambil">Unduh halaman terpilih</button>
            <button type="button" class="tombol-garis" data-aksi="pisah">Pisah, satu file per halaman</button>
        </div>
    </div>
    <ol id="halaman" class="mt-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"></ol>
</div>
@endsection
