@extends('layouts.app')
@section('judul', 'Masuk')
@section('isi')
<div class="max-w-md mx-auto">
    <h1>Masuk</h1>
    <p class="mt-2">Untuk membuka tautan dan shortlink yang kamu simpan.</p>
    <form method="post" action="{{ route('login') }}" class="lembar mt-6 space-y-4">@csrf
        <label class="block"><span class="nama-isian">Email</span><input class="isian" type="email" name="email" value="{{ old('email') }}" required autocomplete="email" autofocus></label>
        <label class="block"><span class="nama-isian">Kata sandi</span><input class="isian" type="password" name="password" required autocomplete="current-password"></label>
        <label class="flex items-center gap-2"><input type="checkbox" name="remember" value="1" class="size-5 accent-biru"> Tetap masuk di perangkat ini</label>
        <button class="tombol w-full">Masuk</button>
    </form>
    <p class="mt-4">Belum punya akun? <a class="taut" href="{{ route('daftar') }}">Daftar</a></p>
</div>
@endsection