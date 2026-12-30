@extends('layouts.app')
@section('judul', 'Profil')
@section('isi')
<div class="max-w-md mx-auto">
    <h1>Profil</h1>
    <form method="post" action="{{ route('profil') }}" class="lembar mt-6 space-y-4">@csrf @method('put')
        <label class="block"><span class="nama-isian">Nama</span><input class="isian" name="name" value="{{ old('name', auth()->user()->name) }}" required maxlength="100"></label>
        <label class="block"><span class="nama-isian">Email</span><input class="isian" type="email" name="email" value="{{ old('email', auth()->user()->email) }}" required></label>
        <label class="block"><span class="nama-isian">Kata sandi baru</span><input class="isian" type="password" name="password" minlength="8" autocomplete="new-password"><span class="bantuan">Kosongkan kalau tidak ingin menggantinya.</span></label>
        <label class="block"><span class="nama-isian">Ketik ulang kata sandi baru</span><input class="isian" type="password" name="password_confirmation" autocomplete="new-password"></label>
        <label class="block border-t border-garis pt-4"><span class="nama-isian">Kata sandi saat ini</span><input class="isian" type="password" name="current_password" required autocomplete="current-password"><span class="bantuan">Untuk memastikan ini memang kamu.</span></label>
        <button class="tombol">Simpan profil</button>
    </form>
</div>
@endsection
