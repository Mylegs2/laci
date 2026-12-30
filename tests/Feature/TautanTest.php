<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\SafeHttp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class TautanTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    private function simpan(array $isi = [])
    {
        return $this->post('/tautan', $isi + ['url' => 'http://93.184.216.34/a', 'title' => 'Contoh <b>', 'folder' => 'Skripsi', 'tags' => '#Referensi, tutorial,referensi', 'note' => 'bab 3']);
    }

    public function test_simpan_ubah_hapus_dan_label_kosong_ikut_hilang(): void
    {
        $this->simpan()->assertSessionHasNoErrors();
        $link = $this->user->links()->sole();
        $this->assertSame(['referensi', 'tutorial'], $link->tags->pluck('name')->all());
        $this->get('/tautan')->assertOk()->assertSee('Contoh <b>')->assertDontSee('Contoh <b>', false);

        $this->put("/tautan/{$link->id}", ['url' => $link->url, 'title' => 'Baru', 'folder' => 'Kuliah', 'tags' => 'tutorial']);
        $this->assertSame(['Kuliah'], $this->user->folders()->pluck('name')->all());
        $this->assertSame(['tutorial'], $this->user->tags()->pluck('name')->all());

        $this->post("/tautan/{$link->id}/sematkan");
        $this->assertTrue($link->fresh()->pinned);
        $this->delete("/tautan/{$link->id}");
        $this->assertSame(0, $this->user->links()->count() + $this->user->tags()->count() + $this->user->folders()->count());
    }

    public function test_alamat_javascript_ditolak(): void
    {
        $this->simpan(['url' => 'javascript:alert(1)'])->assertSessionHasErrors('url');
    }

    public function test_tautan_orang_lain_tidak_bisa_disentuh(): void
    {
        $this->simpan();
        $id = $this->user->links()->sole()->id;
        $this->actingAs(User::factory()->create());
        $this->put("/tautan/$id", ['url' => 'https://x.com', 'title' => 'x'])->assertNotFound();
        $this->delete("/tautan/$id")->assertNotFound();
        $this->post("/tautan/$id/cek")->assertNotFound();
        $this->get('/tautan')->assertDontSee('93.184.216.34');
    }

    public function test_cek_tautan_rusak(): void
    {
        $this->simpan();
        $id = $this->user->links()->sole()->id;
        Http::fakeSequence()->push('', 404)->push('', 403)->push('ok', 200);
        foreach (['rusak', 'terbatas', 'aktif'] as $hasil) {
            $this->postJson("/tautan/$id/cek")->assertJson(['health' => $hasil]);
        }
    }

    public function test_info_halaman(): void
    {
        Http::fake(['*' => Http::response('<title>Judul biasa</title><meta property="og:title" content="Judul é OG"><meta name="description" content="Ringkas"><meta property="og:image" content="javascript:x">')]);
        $this->getJson('/tautan/info?url=http://93.184.216.34/')->assertExactJson(['title' => 'Judul é OG', 'description' => 'Ringkas', 'image' => '']);
    }

    #[DataProvider('alamatInternal')]
    public function test_jaringan_internal_tidak_bisa_diintip(string $url): void
    {
        Http::fake();
        try {
            SafeHttp::get($url);
            $this->fail('Seharusnya ditolak');
        } catch (\RuntimeException) {
            Http::assertNothingSent();
        }
    }

    public static function alamatInternal(): array
    {
        return array_map(fn ($u) => [$u], ['http://127.0.0.1:3306', 'http://localhost', 'http://192.168.1.1', 'http://10.0.0.5', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://2130706433/', 'http://0x7f.1/', 'file:///etc/passwd']);
    }

    public function test_pengalihan_ke_jaringan_internal_ditolak(): void
    {
        Http::fake(['93.184.216.34/*' => Http::response('', 302, ['Location' => 'http://127.0.0.1/rahasia'])]);
        $this->expectException(\RuntimeException::class);
        SafeHttp::get('http://93.184.216.34/');
    }

    public function test_ekspor_lalu_impor_menghasilkan_data_yang_sama(): void
    {
        foreach (['json', 'html'] as $format) {
            $this->actingAs($this->user);
            $this->user->links()->delete();
            $this->simpan(['title' => 'A & "B"', 'url' => 'https://contoh.com/?a=1&b=2']);
            $isi = $this->get("/tautan/ekspor/$format")->assertOk()->streamedContent();

            $lain = User::factory()->create();
            $this->actingAs($lain)->post('/tautan/impor', ['file' => UploadedFile::fake()->createWithContent("x.$format", $isi)])->assertSessionHasNoErrors();
            $link = $lain->links()->sole();
            $this->assertSame(['A & "B"', 'https://contoh.com/?a=1&b=2', 'bab 3', 'Skripsi', 'referensi,tutorial'],
                [$link->title, $link->url, $link->note, $link->folder->name, $link->tags->pluck('name')->join(',')]);

            $this->post('/tautan/impor', ['file' => UploadedFile::fake()->createWithContent("x.$format", $isi)]);
            $this->assertSame(1, $lain->links()->count());
        }
    }

    public function test_impor_bookmark_chrome_bersarang_dan_file_ngawur(): void
    {
        $html = '<DL><p><DT><H3 ADD_DATE="1">Bilah</H3><DL><p><DT><A HREF="https://a.test/">A</A><DT><H3>Dalam</H3><DL><p><DT><A HREF="https://b.test/" ICON="data:x">B</A></DL><p><DT><A HREF="https://c.test/">C</A></DL><p><DT><A HREF="javascript:x">J</A></DL>';
        $this->post('/tautan/impor', ['file' => UploadedFile::fake()->createWithContent('b.html', $html)]);
        $this->assertSame(['A' => 'Bilah', 'B' => 'Dalam', 'C' => 'Bilah'], $this->user->links()->with('folder')->get()->pluck('folder.name', 'title')->all());

        $this->post('/tautan/impor', ['file' => UploadedFile::fake()->createWithContent('b.json', '"teks"')])->assertSessionHasErrors('file');
        $this->post('/tautan/impor', ['file' => UploadedFile::fake()->createWithContent('b.json', '[1, {"url": ["x"]}]')])->assertSessionHasNoErrors();
    }

    public function test_tiap_perubahan_menitipkan_riwayat(): void
    {
        $this->simpan()->assertSessionHas('riwayat.aksi', 'Menyimpan tautan')->assertSessionHas('riwayat.nama', 'Contoh <b>');
        $this->get('/tautan')->assertSee('data-catat="{&quot;jenis&quot;:&quot;tautan&quot;', false);
        $this->get('/tautan')->assertDontSee('data-catat', false);
        $this->simpan(['url' => 'bukan alamat'])->assertSessionMissing('riwayat');
        $this->delete('/tautan/'.$this->user->links()->sole()->id)->assertSessionHas('riwayat.aksi', 'Menghapus tautan');
        $this->post('/shortlink', ['target_url' => 'https://contoh.com', 'slug' => 'uji-riwayat'])->assertSessionHas('riwayat.nama', '/uji-riwayat');
    }
}