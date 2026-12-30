<?php

return [
    'after' => ':Attribute harus waktu yang belum lewat.',
    'boolean' => ':Attribute tidak valid.',
    'confirmed' => 'Ulangan :attribute belum sama.',
    'current_password' => 'Kata sandi saat ini belum tepat.',
    'date' => ':Attribute bukan tanggal yang benar.',
    'email' => 'Tulis alamat email yang lengkap, misalnya nama@contoh.com.',
    'extensions' => ':Attribute harus berjenis: :values.',
    'file' => ':Attribute harus berupa file.',
    'max' => ['string' => ':Attribute paling panjang :max karakter.', 'file' => ':Attribute paling besar :max KB.'],
    'min' => ['string' => ':Attribute minimal :min karakter.'],
    'not_in' => ':Attribute itu dipakai oleh situs ini. Pilih yang lain.',
    'regex' => ':Attribute hanya boleh huruf, angka, strip, dan garis bawah, minimal 3 karakter.',
    'required' => ':Attribute wajib diisi.',
    'string' => ':Attribute harus berupa teks.',
    'unique' => ':Attribute sudah dipakai. Coba yang lain.',
    'uploaded' => ':Attribute gagal diunggah.',
    'url' => 'Tulis alamat lengkap, diawali https:// atau http://.',
    'attributes' => [
        'name' => 'nama', 'email' => 'email', 'password' => 'kata sandi', 'current_password' => 'kata sandi saat ini',
        'url' => 'alamat', 'target_url' => 'alamat tujuan', 'title' => 'judul', 'note' => 'catatan', 'folder' => 'koleksi',
        'tags' => 'tag', 'slug' => 'nama alamat', 'expires_at' => 'batas waktu', 'file' => 'file', 'image' => 'gambar', 'description' => 'ringkasan',
    ],
];
