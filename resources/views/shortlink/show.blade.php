@extends('layouts.app')
@section('judul', '/'.$short->slug)
@section('skrip', 'qr')
@section('isi')
<a class="taut" href="{{ route('shortlink.index') }}">Semua shortlink</a>
<div class="mt-3 flex flex-wrap items-center gap-3">
    <h1 class="break-all">{{ preg_replace('#^https?://#', '', $short->shortUrl()) }}</h1>
    <button type="button" class="tombol" data-salin="{{ $short->shortUrl() }}">Salin alamat</button>
    <a class="tombol-garis" href="{{ $short->shortUrl() }}" target="_blank" rel="noopener">Coba buka</a>
</div>
<p class="mt-2"><span class="font-semibold {{ $short->isOpen() ? 'text-biru' : 'text-awas' }}">{{ $short->statusLabel() }}</span>@if ($short->expires_at), sampai {{ $short->expires_at->translatedFormat('j F Y H:i') }}@endif. Menuju <span class="break-all">{{ $short->target_url }}</span></p>

<section class="mt-8"><h2 class="mb-4">Kode QR</h2>
    @include('partials.studio-qr', ['tetap' => $short->shortUrl(), 'nama' => 'qr-'.$short->slug])</section>

<section class="mt-12"><h2>Statistik</h2>
    <div class="lembar mt-4">
        @php $puncak = max(1, $days->max('total')); @endphp
        <p><span class="font-judul font-bold text-3xl">{{ $total }}</span> klik sejak dibuat, {{ $days->sum('total') }} dalam 30 hari terakhir</p>
        <div class="mt-5 flex items-end gap-[3px] h-40 border-b border-redup" role="img" aria-label="Grafik klik per hari selama 30 hari, tertinggi {{ $days->max('total') }} klik sehari">
            @foreach ($days as $d)<div class="flex-1 h-full flex items-end" title="{{ $d['date']->translatedFormat('j M') }}: {{ $d['total'] }} klik"><div class="w-full bg-biru hover:bg-tinta rounded-t" style="height: {{ round($d['total'] / $puncak * 100) }}%"></div></div>@endforeach
        </div>
        <div class="flex justify-between bantuan mt-1"><span>{{ $days->first()['date']->translatedFormat('j M') }}</span><span>Puncak: {{ $days->max('total') }} klik sehari</span><span>Hari ini</span></div>
    </div>
    <div class="mt-4 grid gap-4 md:grid-cols-3">
        @foreach ($groups as $nama => $baris)
            <div class="lembar"><h3>{{ $nama }}</h3><table class="w-full mt-2">
                @forelse ($baris as $b)<tr class="border-t border-garis"><th scope="row" class="font-normal text-left py-1.5 break-all">{{ $b->label ?? 'Langsung atau tidak diketahui' }}</th><td class="text-right tabular-nums pl-3">{{ $b->total }}</td></tr>
                @empty<tr><td class="bantuan">Belum ada klik.</td></tr>@endforelse</table></div>
        @endforeach
    </div>
    @if ($recent->isNotEmpty())
        <div class="lembar mt-4 overflow-x-auto"><h3>Kunjungan terakhir</h3><table class="w-full mt-2 text-left whitespace-nowrap">
            <thead><tr><th class="py-1.5 pr-4">Waktu</th><th class="pr-4">Perangkat</th><th class="pr-4">Browser</th><th>Datang dari</th></tr></thead>
            <tbody>@foreach ($recent as $c)<tr class="border-t border-garis"><td class="py-1.5 pr-4">{{ $c->created_at->translatedFormat('j M Y H:i') }}</td><td class="pr-4">{{ $c->device }}</td><td class="pr-4">{{ $c->browser }}</td><td>{{ $c->referrer ?? '-' }}</td></tr>@endforeach</tbody></table></div>
    @endif
</section>

<section class="mt-12 max-w-2xl"><h2>Pengaturan</h2>
    <form method="post" action="{{ route('shortlink.update', $short->id) }}" class="lembar mt-4 space-y-4">@csrf @method('put')
        @include('partials.isian-shortlink')
        @if ($short->password)<label class="flex items-center gap-2"><input type="checkbox" name="remove_password" value="1" class="size-5 accent-biru"> Hapus kata sandi</label>@endif
        <label class="flex items-center gap-2"><input type="checkbox" name="active" value="1" @checked($short->active) class="size-5 accent-biru"> Shortlink bisa dibuka</label>
        <button class="tombol">Simpan perubahan</button>
    </form>
    <form method="post" action="{{ route('shortlink.destroy', $short->id) }}" class="mt-4" data-yakin="Hapus /{{ $short->slug }} beserta statistiknya? QR yang sudah dicetak tidak akan berfungsi lagi.">@csrf @method('delete')<button class="tombol-garis tombol-awas">Hapus shortlink</button></form>
</section>
@endsection