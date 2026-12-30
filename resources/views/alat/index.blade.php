@extends('layouts.app')
@section('judul', 'Alat file')
@section('skrip', 'alat')
@section('isi')
<h1>Mau apakan file kamu?</h1>
<p class="mt-3 max-w-prose">Pilih pekerjaannya di bawah. Kalau bingung, buka <a class="taut" href="{{ route('alat.konversi') }}">Ubah format file</a>, masukkan filenya, dan pilihan yang cocok akan muncul sendiri.</p>

<div class="mt-8 grid gap-4 md:grid-cols-3">
    @foreach ([
        ['alat.konversi', 'Ubah format file', 'Dokumen, gambar, video, suara, dan arsip. Bisa banyak file sekaligus.', 'ubah'],
        ['alat.kompres', 'Kompres gambar', 'Perkecil ukuran foto dan bandingkan hasilnya sebelum diunduh.', 'gambar'],
        ['alat.pdf', 'Atur halaman PDF', 'Gabung, pisah, putar, urutkan, atau buang halaman sambil melihat isinya.', 'pdf'],
    ] as [$rute, $nama, $ket, $ikon])
        <a href="{{ route($rute) }}" class="lembar no-underline border border-transparent hover:border-biru"><x-ikon :nama="$ikon" class="size-12 p-2.5 rounded-xl bg-biru-muda text-biru mb-4" /><h2>{{ $nama }}</h2><p class="mt-2">{{ $ket }}</p></a>
    @endforeach
</div>

@php
    $data = json_decode(file_get_contents(resource_path('js/konversi.json')), true);
    $nama = fn ($f) => $data['format'][$f] ?? strtoupper($f);
@endphp
<section class="lembar mt-8">@include('partials.cari')</section>
@foreach (collect($data['jenis'])->groupBy('kategori', true) as $kategori => $isi)
    <h2 class="mt-10">{{ $kategori }}</h2>
    <div class="mt-4 grid gap-5 xl:grid-cols-2 items-start">
        @foreach ($isi as $jenis => $j)
            <section class="lembar"><h3>{{ $j['nama'] }}</h3>
                <p class="bantuan mt-1">{{ $j['ext'] ? 'Menerima '.strtoupper(implode(', ', $j['ext'])) : 'Menerima semua jenis file, dikemas jadi satu' }}</p>
                @foreach ($j['ke'] as $grup => $tujuan)
                    <p class="mt-4 mb-1.5 font-medium">{{ $grup }}</p>
                    <ul class="flex flex-wrap gap-2">@foreach ($tujuan as $ke)<li><a class="cip no-underline" href="{{ route('alat.konversi', ['dari' => $jenis, 'ke' => $ke]) }}"><span class="sr-only">{{ $j['nama'] }} ke </span>{{ $nama($ke) }}</a></li>@endforeach</ul>
                @endforeach
            </section>
        @endforeach
    </div>
@endforeach
@endsection