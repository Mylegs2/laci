@extends('layouts.app')
@section('judul', 'Buat kode QR')
@section('skrip', 'qr')
@section('isi')
<h1>Buat kode QR</h1>
<p class="mt-3 mb-6 max-w-prose">Isi tautannya, atur warnanya, lalu unduh. Kode ini tidak punya masa berlaku. Kalau ingin alamat yang pendek dan tahu berapa kali dibuka, <a class="taut" href="{{ route('shortlink.index') }}">buat shortlink</a> dulu, QR-nya ikut dibuatkan.</p>
@include('partials.studio-qr')
@endsection
