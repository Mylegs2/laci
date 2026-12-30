@extends('layouts.app')
@section('judul', 'Dasbor')
@section('isi')
<h1>Halo, {{ auth()->user()->name }}</h1>
<dl class="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
    @foreach ([['Tautan tersimpan', $linkCount], ['Tautan rusak', $brokenCount], ['Shortlink', $shortCount], ['Total klik', $clickCount]] as [$nama, $angka])
        <div class="lembar !p-5 flex flex-col-reverse justify-end"><dt class="bantuan">{{ $nama }}</dt><dd class="font-judul font-bold text-3xl">{{ number_format($angka, 0, ',', '.') }}</dd></div>
    @endforeach
</dl>
<div class="mt-8 grid gap-6 xl:grid-cols-2 items-start">
    <section class="lembar">
        <div class="flex justify-between items-center gap-3"><h2>Tautan</h2><a class="tombol-kecil" href="{{ route('tautan.index') }}">Buka semua</a></div>
        <ul class="mt-3 divide-y divide-garis">
            @forelse ($links as $link)
                <li class="py-2.5"><a class="taut font-medium" href="{{ $link->url }}" target="_blank" rel="noopener noreferrer">{{ $link->title }}</a>@if ($link->note)<span class="block bantuan">{{ $link->note }}</span>@endif</li>
            @empty<li class="py-3">Belum ada tautan. <a class="taut" href="{{ route('tautan.index') }}">Simpan yang pertama</a></li>@endforelse
        </ul>
    </section>
    <section class="lembar">
        <div class="flex justify-between items-center gap-3"><h2>Shortlink paling ramai</h2><a class="tombol-kecil" href="{{ route('shortlink.index') }}">Buka semua</a></div>
        <ul class="mt-3 divide-y divide-garis">
            @forelse ($shortLinks as $s)
                <li class="py-2.5 flex justify-between gap-4"><a class="taut font-medium min-w-0 break-words" href="{{ route('shortlink.show', $s->id) }}">/{{ $s->slug }}</a><span class="shrink-0">{{ $s->clicks_count }} klik</span></li>
            @empty<li class="py-3">Belum ada shortlink. <a class="taut" href="{{ route('shortlink.index') }}">Buat yang pertama</a></li>@endforelse
        </ul>
    </section>
</div>
@endsection