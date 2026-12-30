@extends('layouts.app')
@section('judul', 'Tautan tidak aktif')
@section('isi')
<h1>Tautan ini sudah tidak aktif</h1>
<p class="mt-3 max-w-prose">{{ $short->active ? 'Masa berlakunya sudah habis.' : 'Pemiliknya mematikan tautan ini.' }} Hubungi orang yang membagikannya untuk mendapat alamat baru.</p>
@endsection
