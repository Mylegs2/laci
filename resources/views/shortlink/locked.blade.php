@extends('layouts.app')
@section('judul', 'Tautan bersandi')
@section('isi')
<div class="max-w-md mx-auto"><h1>Tautan ini dikunci</h1><p class="mt-2">Minta kata sandinya ke orang yang membagikan tautan ini.</p>
    <form method="post" action="{{ url($slug) }}" class="lembar mt-6 space-y-4">@csrf
        <label class="block"><span class="nama-isian">Kata sandi tautan</span><input class="isian" type="password" name="password" required autofocus autocomplete="off"></label>
        <button class="tombol w-full">Buka tautan</button></form></div>
@endsection
