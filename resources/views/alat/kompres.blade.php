@extends('layouts.app')
@section('judul', 'Kompres gambar')
@section('skrip', 'kompres')
@section('isi')
<h1>Kompres gambar</h1>
<p class="mt-3 max-w-prose">Geser tingkat kualitas dan lihat ukuran file berubah saat itu juga. Cocok untuk formulir yang membatasi ukuran unggahan.</p>
<div class="mt-6">@include('partials.taruh', ['accept' => 'image/*,.heic,.heif', 'ajakan' => 'Pilih gambar atau tarik ke sini', 'bantuan' => 'JPG, PNG, WebP, HEIC. Boleh banyak sekaligus.'])</div>
<p id="pesan" class="kabar kabar-awas mt-4" role="alert" hidden></p>

<div id="kerja" class="mt-6 grid gap-6 xl:grid-cols-[20rem_1fr] items-start" hidden>
    <form id="aturan" class="lembar space-y-5">
        <div>
            <label class="nama-isian" for="kualitas">Kualitas: <output id="nilai-kualitas">75</output>%</label>
            <input id="kualitas" name="kualitas" type="range" min="10" max="95" value="75" class="w-full accent-biru h-8">
            <p class="bantuan">Makin kecil angkanya, makin kecil filenya. Untuk foto, 70 sampai 80 biasanya sulit dibedakan dari aslinya.</p>
        </div>
        <div>
            <label class="nama-isian" for="format">Format hasil</label>
            <select id="format" name="format" class="isian">
                <option value="auto">Otomatis (PNG jadi WebP)</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG (tanpa pengaturan kualitas)</option>
            </select>
        </div>
        <fieldset>
            <legend class="nama-isian">Ubah dimensi (boleh dikosongkan)</legend>
            <div class="grid grid-cols-2 gap-3">
                <label>Lebar maks. (px)<input name="lebar" type="number" min="1" max="12000" inputmode="numeric" class="isian"></label>
                <label>Tinggi maks. (px)<input name="tinggi" type="number" min="1" max="12000" inputmode="numeric" class="isian"></label>
            </div>
            <label class="mt-3 flex gap-2 items-center"><input type="checkbox" name="rasio" checked class="size-5 accent-biru"> Jaga perbandingan, jangan gepeng</label>
        </fieldset>
    </form>
    <div class="space-y-6 min-w-0">
        <div class="lembar">
            <div class="flex flex-wrap items-end gap-4 justify-between">
                <p id="total" class="text-xl font-semibold" aria-live="polite"></p>
                <button type="button" id="unduh-semua" class="tombol">Unduh semua</button>
            </div>
            <ul id="daftar" class="mt-4 space-y-3"></ul>
        </div>
        <figure class="lembar">
            <figcaption class="flex justify-between font-semibold mb-2"><span>Sebelum</span><span>Sesudah</span></figcaption>
            <div id="banding" class="relative overflow-hidden papan-catur mx-auto w-fit select-none">
                <img id="sesudah" alt="Hasil setelah dikompres" class="block max-h-[60vh] w-auto">
                <img id="sebelum" alt="Gambar asli" class="absolute inset-0 size-full">
                <div id="garis" class="absolute inset-y-0 w-1 bg-sorot pointer-events-none"></div>
            </div>
            <label class="block mt-3"><span class="bantuan">Geser untuk membandingkan</span><input id="geser" type="range" min="0" max="100" value="50" class="w-full accent-biru h-8"></label>
        </figure>
    </div>
</div>
@endsection