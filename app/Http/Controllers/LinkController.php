<?php

namespace App\Http\Controllers;

use App\Models\Link;
use App\Support\BookmarkFile;
use App\Support\SafeHttp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class LinkController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // shortcut: semua tautan dikirim sekaligus agar pencarian instan di browser, pakai pencarian server bila satu akun melewati beberapa ribu tautan
        return view('tautan.index', [
            'links' => $user->links()->with('folder', 'tags')->orderByDesc('pinned')->latest()->latest('id')->get(),
            'folders' => $user->folders()->withCount('links')->orderBy('name')->get(),
            'tags' => $user->tags()->withCount('links')->orderByDesc('links_count')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $link = $request->user()->links()->make();
        $this->save($request, $link);

        return back()->with('ok', 'Tautan tersimpan.')->with('riwayat', $this->riwayat('tautan', 'Menyimpan tautan', $link->title));
    }

    public function update(Request $request, int $id)
    {
        $link = $this->find($request, $id);
        $this->save($request, $link);

        return back()->with('ok', 'Perubahan tersimpan.')->with('riwayat', $this->riwayat('tautan', 'Mengubah tautan', $link->title));
    }

    public function destroy(Request $request, int $id)
    {
        $link = $this->find($request, $id);
        $link->delete();
        $request->user()->pruneLabels();

        return back()->with('ok', 'Tautan dihapus.')->with('riwayat', $this->riwayat('tautan', 'Menghapus tautan', $link->title));
    }

    public function pin(Request $request, int $id)
    {
        $link = $this->find($request, $id);
        $link->update(['pinned' => ! $link->pinned]);

        return back()->with('ok', $link->pinned ? 'Tautan disematkan di urutan teratas.' : 'Sematan dilepas.')
            ->with('riwayat', $this->riwayat('tautan', $link->pinned ? 'Menyematkan tautan' : 'Melepas sematan', $link->title));
    }

    /** Cek apakah tautan masih hidup. Dipanggil browser satu per satu agar kemajuannya terlihat. */
    public function check(Request $request, int $id)
    {
        $link = $this->find($request, $id);
        try {
            $code = SafeHttp::get($link->url)->status();
        } catch (Throwable) {
            // Server sendiri yang offline bukan berarti tautannya rusak
            if (! self::online()) {
                return response()->json(['message' => 'Server sedang tidak terhubung ke internet.'], 503);
            }
            $code = 0;
        }
        $link->update(['status_code' => $code, 'checked_at' => now()]);

        return response()->json(['health' => $link->health(), 'code' => $code]);
    }

    /** Ambil judul, ringkasan, dan gambar halaman untuk mengisi formulir dan pratinjau. */
    public function info(Request $request)
    {
        $url = $request->validate(['url' => 'required|url:http,https|max:2000'])['url'];
        try {
            $response = SafeHttp::get($url);
        } catch (Throwable) {
            return response()->json(['message' => 'Halaman tidak bisa dibuka. Isi judulnya secara manual.'], 422);
        }

        $dom = new \DOMDocument;
        @$dom->loadHTML('<?xml encoding="UTF-8">'.mb_scrub($response->body()));
        $xpath = new \DOMXPath($dom);
        $meta = fn (string ...$names) => collect($names)
            ->map(fn ($n) => trim((string) $xpath->evaluate("string(//meta[@property='$n' or @name='$n']/@content)")))
            ->first(fn ($v) => $v !== '', '');
        $image = $meta('og:image', 'twitter:image');

        return response()->json([
            'title' => Str::limit($meta('og:title') ?: trim($xpath->evaluate('string(//title)')), 200, ''),
            'description' => Str::limit($meta('og:description', 'description'), 500, ''),
            'image' => preg_match('#^https?://#i', $image) && strlen($image) <= 2000 ? $image : '',
        ]);
    }

    public function export(Request $request, string $format)
    {
        $links = $request->user()->links()->with('folder', 'tags')->get();
        $name = 'laci-tautan-'.now()->format('Y-m-d').'.'.$format;

        $body = $format === 'html' ? BookmarkFile::render($links) : $links->map(fn (Link $l) => [
            'title' => $l->title, 'url' => $l->url, 'note' => $l->note, 'description' => $l->description, 'image' => $l->image,
            'folder' => $l->folder?->name, 'tags' => $l->tags->pluck('name')->join(','), 'pinned' => $l->pinned,
        ])->toJson(JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        return response()->streamDownload(fn () => print ($body), $name);
    }

    public function import(Request $request)
    {
        $file = $request->validate(['file' => 'required|file|max:10240|extensions:json,html,htm'])['file'];
        $items = strtolower($file->getClientOriginalExtension()) === 'json'
            ? json_decode($file->get(), true) : BookmarkFile::parse($file->get());

        if (! is_array($items) || ! array_is_list($items)) {
            return back()->withErrors(['file' => 'Isi file tidak dikenali. Gunakan hasil ekspor Laci atau bookmark browser.']);
        }

        $user = $request->user();
        $known = $user->links()->pluck('url')->flip();
        $added = $skipped = 0;
        $string = fn ($v, int $max) => is_string($v) && $v !== '' ? Str::limit($v, $max, '') : null;

        DB::transaction(function () use ($items, $user, $known, $string, &$added, &$skipped) {
            foreach ($items as $item) {
                $url = is_array($item) && is_string($item['url'] ?? null) ? $item['url'] : '';
                if (strlen($url) > 2000 || ! Str::isUrl($url, ['http', 'https']) || $known->has($url)) {
                    $skipped++;

                    continue;
                }
                $image = $string($item['image'] ?? null, 2000);
                $link = $user->links()->create([
                    'title' => $string($item['title'] ?? null, 200) ?? Str::limit($url, 200, ''),
                    'url' => $url,
                    'note' => $string($item['note'] ?? null, 1000),
                    'description' => $string($item['description'] ?? null, 500),
                    'image' => $image && Str::isUrl($image, ['http', 'https']) ? $image : null,
                    'pinned' => ($item['pinned'] ?? false) === true,
                ]);
                $link->organize($string($item['folder'] ?? null, 60), $string($item['tags'] ?? null, 1000));
                $known->put($url, true);
                $added++;
            }
        });

        return back()->with('ok', "$added tautan masuk.".($skipped ? " $skipped dilewati karena sudah ada atau bukan alamat web." : ''))
            ->with('riwayat', $this->riwayat('tautan', 'Mengimpor tautan', "$added tautan"));
    }

    private static function online(): bool
    {
        return app()->runningUnitTests() || checkdnsrr('one.one.one.one', 'A');
    }

    private function find(Request $request, int $id): Link
    {
        return $request->user()->links()->findOrFail($id);
    }

    private function save(Request $request, Link $link): void
    {
        $data = $request->validate([
            'url' => 'required|url:http,https|max:2000',
            'title' => 'required|string|max:200',
            'note' => 'nullable|string|max:1000',
            'description' => 'nullable|string|max:500',
            'image' => 'nullable|url:http,https|max:2000',
            'folder' => 'nullable|string|max:60',
            'tags' => 'nullable|string|max:1000',
            'pinned' => 'boolean',
        ]);

        $link->fill($data);
        $link->pinned = $request->boolean('pinned');
        if ($link->isDirty('url')) {
            $link->fill(['status_code' => null, 'checked_at' => null]);
        }
        $link->organize($data['folder'] ?? null, $data['tags'] ?? null);
        $request->user()->pruneLabels();
    }
}