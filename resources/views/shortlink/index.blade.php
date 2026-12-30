@extends('layouts.app')
@section('judul', 'Shortlink')
@section('isi')
<h1>Shortlink</h1>
<p class="mt-3 max-w-prose">Ubah alamat panjang jadi pendek. Setelah jadi, kamu langsung dapat kode QR dan catatan kliknya.</p>
<div class="mt-6 grid gap-8 xl:grid-cols-[24rem_1fr] items-start">
    <form method="post" action="{{ route('shortlink.store') }}" class="lembar space-y-4">@csrf
        <h2>Buat baru</h2>
        @include('partials.isian-shortlink')
        <button class="tombol w-full">Buat shortlink</button>
    </form>
    <section class="min-w-0">
        <h2>Milik kamu</h2>
        <ul class="mt-3 space-y-3">
            @forelse ($shortLinks as $s)
                <li class="lembar !py-4">
                    <div class="flex flex-wrap items-baseline justify-between gap-x-4"><h3 class="break-all"><a class="taut" href="{{ route('shortlink.show', $s->id) }}">/{{ $s->slug }}</a></h3>
                        <p><span class="font-semibold">{{ $s->clicks_count }}</span> klik</p></div>
                    @if ($s->title)<p>{{ $s->title }}</p>@endif
                    <p class="bantuan break-all">{{ Str::limit($s->target_url, 90) }}</p>
                    <div class="mt-2 flex flex-wrap items-center gap-2">
                        <span class="text-[0.9375rem] font-semibold {{ $s->isOpen() ? 'text-biru' : 'text-awas' }}">{{ $s->statusLabel() }}</span>
                        @if ($s->password)<span class="text-[0.9375rem] text-redup">Bersandi</span>@endif
                        <span class="flex gap-1.5 ml-auto"><button type="button" class="tombol-kecil" data-salin="{{ $s->shortUrl() }}">Salin</button><a class="tombol-kecil" href="{{ route('shortlink.show', $s->id) }}">QR dan statistik</a></span>
                    </div>
                </li>
            @empty<li class="lembar">Belum ada. Isi formulir untuk membuat yang pertama.</li>@endforelse
        </ul>
        <div class="mt-4">{{ $shortLinks->links() }}</div>
    </section>
</div>
@endsection