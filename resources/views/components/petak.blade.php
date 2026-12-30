{{-- Tombol besar di beranda. Isi slot = hiasan, tidak dibaca pembaca layar. --}}
@props(['rute', 'nama', 'ket', 'besar' => false])
<a href="{{ route($rute) }}" {{ $attributes->merge(['class' => 'petak']) }}>
    <span class="block font-semibold leading-tight {{ $besar ? 'text-3xl sm:text-4xl' : 'text-xl' }}">{{ $nama }}</span>
    <span class="block mt-1.5 leading-snug opacity-85 {{ $besar ? 'text-lg max-w-sm' : '' }}">{{ $ket }}</span>
    <span class="hias" aria-hidden="true">{{ $slot }}</span>
</a>