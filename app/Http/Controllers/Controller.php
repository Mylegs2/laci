<?php

namespace App\Http\Controllers;

abstract class Controller
{
    /** Titipan untuk riwayat di browser, dibaca resources/js/lib/riwayat.js pada halaman berikutnya. */
    protected function riwayat(string $jenis, string $aksi, string $nama): array
    {
        return ['jenis' => $jenis, 'aksi' => $aksi, 'nama' => $nama, 't' => (int) now()->valueOf()];
    }
}