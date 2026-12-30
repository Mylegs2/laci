@extends('layouts.app')
@section('judul', 'Daftar')
@section('isi')
<div class="max-w-md mx-auto">
    <h1>Buat akun</h1>
    <p class="mt-2">Gratis, cukup nama, email, dan kata sandi.</p>
    <form method="post" action="{{ route('daftar') }}" class="lembar mt-6 space-y-4">@csrf
        <label class="block"><span class="nama-isian">Nama</span><input class="isian" name="name" value="{{ old('name') }}" required maxlength="100" autocomplete="name" autofocus></label>
        <label class="block"><span class="nama-isian">Email</span><input class="isian" type="email" name="email" value="{{ old('email') }}" required autocomplete="email"></label>
        <label class="block"><span class="nama-isian">Kata sandi</span><input class="isian" type="password" name="password" required minlength="8" autocomplete="new-password"><span class="bantuan">Minimal 8 karakter.</span></label>
        <label class="block"><span class="nama-isian">Ketik ulang kata sandi</span><input class="isian" type="password" name="password_confirmation" required autocomplete="new-password"></label>
        <button class="tombol w-full">Buat akun</button>
    </form>
    <p class="mt-4">Sudah punya akun? <a class="taut" href="{{ route('login') }}">Masuk</a></p>
</div>
@endsection
