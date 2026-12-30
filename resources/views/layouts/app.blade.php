<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('judul') | {{ config('app.name') }}</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen sm:p-4 lg:p-6" data-page="@yield('skrip')" data-akun="{{ auth()->id() }}" @if (session('riwayat')) data-catat="{{ json_encode(session('riwayat')) }}" @endif>
    <a href="#isi" class="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:p-3 focus:bg-kertas">Langsung ke isi</a>
    @php
        $menu = [
            ['beranda', 'Beranda', 'beranda', '/'],
            ['alat.konversi', 'Ubah format', 'ubah', 'alat/konversi'],
            ['alat.kompres', 'Kompres gambar', 'gambar', 'alat/kompres-gambar'],
            ['alat.pdf', 'Atur PDF', 'pdf', 'alat/pdf'],
            ['qr', 'Kode QR', 'qr', 'qr'],
            ['tautan.index', 'Simpan tautan', 'simpan', 'tautan*'],
            ['shortlink.index', 'Shortlink', 'pendek', 'shortlink*'],
        ];
        if (auth()->check()) {
            $menu[] = ['dasbor', 'Dasbor', 'dasbor', 'dasbor'];
        }
    @endphp
    <div class="bg-dinding sm:rounded-[2rem] p-3 sm:p-5 lg:p-6 min-h-screen sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-3rem)] grid gap-5 lg:gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] content-start items-start">
        <div class="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto [scrollbar-width:thin] rounded-3xl space-y-5">
            <header class="lembar !p-4">
                <div class="flex items-center justify-between lg:px-2 lg:py-2">
                    <a href="{{ route('beranda') }}" class="flex items-center gap-3 no-underline">
                        <img src="/favicon.svg" alt="" class="size-11">
                        <span class="font-semibold text-xl">{{ config('app.name') }}</span>
                    </a>
                    <button type="button" class="tombol-kecil lg:hidden" data-menu aria-expanded="false" aria-controls="menu"><x-ikon nama="menu" class="size-5" />Menu</button>
                </div>
                <nav id="menu" aria-label="Menu utama" class="hidden lg:block mt-4 space-y-1">
                    @foreach ($menu as [$rute, $nama, $ikon, $pola])
                        <a href="{{ route($rute) }}" class="menu" @if (request()->is($pola)) aria-current="page" @endif><x-ikon :nama="$ikon" />{{ $nama }}</a>
                    @endforeach
                    @auth
                        <form method="post" action="{{ route('keluar') }}" class="lg:pt-5">@csrf<button class="menu"><x-ikon nama="keluar" />Keluar</button></form>
                    @endauth
                </nav>
            </header>
            <aside class="lembar !p-4 text-center max-lg:hidden" aria-label="Akun">
                @auth
                    <span class="mx-auto grid place-items-center size-14 rounded-full bg-biru-muda text-biru text-xl font-semibold" aria-hidden="true">{{ Str::upper(Str::substr(auth()->user()->name, 0, 1)) }}</span>
                    <p class="mt-2 font-semibold break-words">{{ auth()->user()->name }}</p>
                    <p class="bantuan break-all">{{ auth()->user()->email }}</p>
                    <p class="my-2">{{ auth()->user()->links()->count() }} tautan, {{ auth()->user()->shortLinks()->count() }} shortlink</p>
                    <a class="tombol w-full" href="{{ route('profil') }}">Atur profil</a>
                @else
                    <p class="font-semibold">Belum masuk</p>
                    <p class="bantuan mt-1 mb-3">Akun diperlukan untuk menyimpan tautan dan membuat shortlink.</p>
                    <a class="tombol w-full" href="{{ route('login') }}">Masuk</a>
                    <a class="tombol-garis w-full mt-2" href="{{ route('daftar') }}">Buat akun</a>
                @endauth
            </aside>
        </div>

        <main id="isi" class="min-w-0">
            <div aria-live="polite">
                @if (session('ok'))<p class="kabar mb-5">{{ session('ok') }}</p>@endif
                @if ($errors->any())
                    <div class="kabar kabar-awas mb-5" role="alert">
                        <p class="font-semibold">Ada yang perlu diperbaiki:</p>
                        <ul class="list-disc pl-5">@foreach ($errors->all() as $pesan)<li>{{ $pesan }}</li>@endforeach</ul>
                    </div>
                @endif
            </div>
            <noscript><p class="kabar kabar-awas mb-5">Website ini perlu JavaScript karena file diolah langsung di browser kamu. Nyalakan JavaScript, lalu muat ulang halaman.</p></noscript>
            @yield('isi')
            {{-- Di HP kartu akun disembunyikan, jadi pintu masuknya ada di sini --}}
            <p class="lg:hidden mt-8 text-center">@auth<a class="taut" href="{{ route('profil') }}">Atur profil</a>@else<a class="taut" href="{{ route('login') }}">Masuk</a> atau <a class="taut" href="{{ route('daftar') }}">buat akun</a>@endauth</p>
        </main>
    </div>
</body>
</html>