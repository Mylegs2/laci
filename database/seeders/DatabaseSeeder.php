<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/** Akun contoh untuk presentasi: demo@laci.test / password. Semua datanya rekaan. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('email', 'demo@laci.test')->exists()) {
            return;
        }
        $user = User::create(['name' => 'Akun Demo', 'email' => 'demo@laci.test', 'password' => 'password']);

        foreach ([
            ['Dokumentasi Laravel', 'https://laravel.com/docs', 'Rujukan utama tugas web lanjutan', 'Kuliah', 'laravel,referensi', true],
            ['MDN: Canvas API', 'https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API', 'Dasar fitur kompres gambar', 'Kuliah', 'javascript,referensi', false],
            ['Tailwind CSS', 'https://tailwindcss.com/docs', 'Cari nama kelas warna dan jarak', 'Kuliah', 'css,referensi', false],
            ['SINTA Kemdiktisaintek', 'https://sinta.kemdiktisaintek.go.id', 'Cek peringkat jurnal untuk bab 2', 'Skripsi', 'jurnal', true],
            ['KBBI Daring', 'https://kbbi.kemendikdasmen.go.id', 'Cek kata baku', 'Skripsi', 'bahasa', false],
        ] as [$title, $url, $note, $folder, $tags, $pinned]) {
            $user->links()->create(compact('title', 'url', 'note', 'pinned'))->organize($folder, $tags);
        }

        $short = $user->shortLinks()->create(['slug' => 'materi-si5', 'title' => 'Materi kelas SI 5', 'target_url' => 'https://laravel.com/docs']);
        $user->shortLinks()->create(['slug' => 'rahasia', 'title' => 'Contoh bersandi (sandi: 1234)', 'target_url' => 'https://tailwindcss.com', 'password' => '1234']);
        foreach (range(1, 60) as $i) {
            $short->clicks()->create([
                'device' => ['HP', 'HP', 'HP', 'Komputer', 'Tablet'][$i % 5],
                'browser' => ['Chrome', 'Chrome', 'Safari', 'Edge'][$i % 4],
                'referrer' => [null, 'web.whatsapp.com', 'www.instagram.com'][$i % 3],
                'created_at' => now()->subHours(($i * 37) % 600),
            ]);
        }
    }
}
