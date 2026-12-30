<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AkunTest extends TestCase
{
    use RefreshDatabase;

    public function test_halaman_publik_terbuka_tanpa_akun(): void
    {
        foreach (['/', '/alat', '/alat/konversi', '/alat/kompres-gambar', '/alat/pdf', '/qr', '/masuk', '/daftar'] as $url) {
            $this->get($url)->assertOk();
        }
        foreach (['/dasbor', '/tautan', '/shortlink', '/profil'] as $url) {
            $this->get($url)->assertRedirect('/masuk');
        }
    }

    public function test_daftar_masuk_dan_keluar(): void
    {
        $this->post('/daftar', ['name' => 'Budi', 'email' => 'budi@contoh.com', 'password' => 'rahasia123', 'password_confirmation' => 'rahasia123'])->assertRedirect('/dasbor');
        $this->assertAuthenticated();
        $this->get('/dasbor')->assertOk()->assertSee('Budi');
        $this->get('/profil')->assertOk();
        $this->post('/keluar');
        $this->assertGuest();
        $this->post('/masuk', ['email' => 'budi@contoh.com', 'password' => 'salah'])->assertSessionHasErrors('email');
        $this->post('/masuk', ['email' => 'budi@contoh.com', 'password' => 'rahasia123'])->assertRedirect('/dasbor');
    }

    public function test_ganti_profil_wajib_sandi_lama(): void
    {
        $user = User::factory()->create();
        $isi = ['name' => 'Baru', 'email' => $user->email];
        $this->actingAs($user)->put('/profil', $isi + ['current_password' => 'salah'])->assertSessionHasErrors('current_password');
        $this->put('/profil', $isi + ['current_password' => 'password'])->assertSessionHasNoErrors();
        $this->assertSame('Baru', $user->fresh()->name);
    }
}
