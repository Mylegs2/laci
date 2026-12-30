<?php

namespace Tests\Feature;

use App\Models\ShortLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShortlinkTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs($this->user = User::factory()->create());
    }

    private function buat(array $isi = []): ?ShortLink
    {
        $this->post('/shortlink', $isi + ['target_url' => 'https://contoh.com/panjang', 'slug' => 'Materi-SI5']);

        return $this->user->shortLinks()->latest('id')->first();
    }

    public function test_buka_dan_catat_klik(): void
    {
        $s = $this->buat();
        $this->assertSame('materi-si5', $s->slug);
        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537 EdgA/120', 'Referer' => 'https://web.whatsapp.com/x'])
            ->get('/MATERI-si5')->assertStatus(302)->assertRedirect('https://contoh.com/panjang');
        $this->assertSame(['HP', 'Edge', 'web.whatsapp.com'], array_values($s->clicks()->sole()->only('device', 'browser', 'referrer')));
        $this->get("/shortlink/{$s->id}")->assertOk()->assertSee('web.whatsapp.com');
        $this->get('/shortlink')->assertOk()->assertSee('materi-si5');
    }

    public function test_slug_acak_bentrok_dan_terlarang(): void
    {
        $this->assertMatchesRegularExpression('/^[a-z0-9]{6}$/', $this->buat(['slug' => ''])->slug);
        $this->buat();
        foreach (['materi-si5', 'alat', 'masuk', 'build', 'a b', 'ab'] as $slug) {
            $this->post('/shortlink', ['target_url' => 'https://contoh.com', 'slug' => $slug])->assertSessionHasErrors('slug');
        }
        $this->post('/shortlink', ['target_url' => url('/apa')])->assertSessionHasErrors('target_url');
    }

    public function test_kedaluwarsa_dan_dimatikan(): void
    {
        $s = $this->buat(['expires_at' => now()->addHour()->format('Y-m-d\TH:i')]);
        $this->get('/materi-si5')->assertStatus(302);
        $this->travel(2)->hours();
        $this->get('/materi-si5')->assertStatus(410);
        $this->put("/shortlink/{$s->id}", ['target_url' => $s->target_url, 'slug' => $s->slug])->assertSessionHasNoErrors();
        $this->assertFalse($s->fresh()->active);
        $this->get('/materi-si5')->assertStatus(410);
        $this->assertSame(1, $s->clicks()->count());
    }

    public function test_kata_sandi(): void
    {
        $s = $this->buat(['password' => 'kunci1']);
        $this->assertNotSame('kunci1', $s->password);
        $this->get('/materi-si5')->assertOk()->assertDontSee('contoh.com');
        $this->post('/materi-si5', ['password' => 'salah'])->assertSessionHasErrors('password');
        $this->assertSame(0, $s->clicks()->count());
        $this->post('/materi-si5', ['password' => 'kunci1'])->assertRedirect('https://contoh.com/panjang');

        // Kolom kosong saat mengubah tidak menghapus sandi; kotak centang yang menghapus
        $isi = ['target_url' => $s->target_url, 'slug' => $s->slug, 'active' => 1];
        $this->put("/shortlink/{$s->id}", $isi);
        $this->assertNotNull($s->fresh()->password);
        $this->put("/shortlink/{$s->id}", $isi + ['remove_password' => 1]);
        $this->assertNull($s->fresh()->password);
    }

    public function test_milik_orang_lain(): void
    {
        $s = $this->buat();
        $this->actingAs(User::factory()->create());
        $this->get("/shortlink/{$s->id}")->assertNotFound();
        $this->delete("/shortlink/{$s->id}")->assertNotFound();
        $this->get('/tidak-ada')->assertNotFound()->assertSee('Halaman tidak ditemukan');
    }
}
