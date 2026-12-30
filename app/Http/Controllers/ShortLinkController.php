<?php

namespace App\Http\Controllers;

use App\Models\Click;
use App\Models\ShortLink;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ShortLinkController extends Controller
{
    public function index(Request $request)
    {
        return view('shortlink.index', [
            'shortLinks' => $request->user()->shortLinks()->withCount('clicks')->latest()->latest('id')->paginate(20),
        ]);
    }

    public function store(Request $request)
    {
        $short = $request->user()->shortLinks()->create($this->validated($request));

        return redirect()->route('shortlink.show', $short->id)->with('ok', 'Shortlink jadi. Salin alamatnya atau unduh QR-nya di bawah.')
            ->with('riwayat', $this->riwayat('shortlink', 'Membuat shortlink', '/'.$short->slug));
    }

    public function show(Request $request, int $id)
    {
        $short = $this->find($request, $id);
        $since = now()->subDays(29)->startOfDay();
        $perDay = $short->clicks()->where('created_at', '>=', $since)->pluck('created_at')->countBy(fn ($d) => $d->format('Y-m-d'));
        $top = fn (string $column) => $short->clicks()->selectRaw("$column as label, count(*) as total")->groupBy($column)->orderByDesc('total')->limit(6)->get();

        return view('shortlink.show', [
            'short' => $short,
            'total' => $short->clicks()->count(),
            'days' => collect(range(0, 29))->map(fn ($i) => $since->copy()->addDays($i))
                ->map(fn ($d) => ['date' => $d, 'total' => $perDay[$d->format('Y-m-d')] ?? 0]),
            'groups' => ['Perangkat' => $top('device'), 'Browser' => $top('browser'), 'Datang dari' => $top('referrer')],
            'recent' => $short->clicks()->latest()->latest('id')->limit(15)->get(),
        ]);
    }

    public function update(Request $request, int $id)
    {
        $short = $this->find($request, $id);
        $short->update($this->validated($request, $short));

        return back()->with('ok', 'Perubahan tersimpan.')->with('riwayat', $this->riwayat('shortlink', 'Mengubah shortlink', '/'.$short->slug));
    }

    public function destroy(Request $request, int $id)
    {
        $short = $this->find($request, $id);
        $short->delete();

        return redirect()->route('shortlink.index')->with('ok', 'Shortlink dihapus. Alamatnya tidak bisa dibuka lagi.')
            ->with('riwayat', $this->riwayat('shortlink', 'Menghapus shortlink', '/'.$short->slug));
    }

    /** Pintu publik: domain/slug */
    public function open(Request $request, string $slug)
    {
        $short = ShortLink::where('slug', Str::lower($slug))->firstOrFail();

        if (! $short->isOpen()) {
            return response()->view('shortlink.closed', ['short' => $short], 410);
        }
        if ($short->password) {
            if (! $request->isMethod('post')) {
                return response()->view('shortlink.locked', ['slug' => $short->slug]);
            }
            if (! Hash::check((string) $request->input('password'), $short->password)) {
                return back()->withErrors(['password' => 'Kata sandinya belum tepat.']);
            }
        }
        $short->clicks()->create(Click::describe($request));

        // 302 dan no-store: browser tidak menyimpan pengalihan, jadi setiap klik tetap tercatat.
        return redirect()->away($short->target_url)->header('Cache-Control', 'no-store');
    }

    private function find(Request $request, int $id): ShortLink
    {
        return $request->user()->shortLinks()->findOrFail($id);
    }

    private function validated(Request $request, ?ShortLink $short = null): array
    {
        $request->merge(['slug' => Str::lower(trim((string) $request->input('slug'))) ?: null]);
        $data = $request->validate([
            'target_url' => ['required', 'url:http,https', 'max:2000', function ($attribute, $value, $fail) use ($request) {
                if (Str::lower((string) parse_url($value, PHP_URL_HOST)) === $request->getHost()) {
                    $fail('Tujuan tidak boleh mengarah ke situs ini sendiri.');
                }
            }],
            'title' => 'nullable|string|max:200',
            'slug' => ['nullable', 'regex:/^[a-z0-9][a-z0-9_-]{2,49}$/', Rule::notIn($this->reserved()), Rule::unique('short_links')->ignore($short)],
            'expires_at' => ['nullable', 'date', ...($short ? [] : ['after:now'])],
            'password' => 'nullable|string|min:4|max:60',
        ]);

        if (! ($data['slug'] ?? null)) {
            do {
                $data['slug'] = $short->slug ?? Str::lower(Str::random(6));
            } while (! $short && (in_array($data['slug'], $this->reserved()) || ShortLink::where('slug', $data['slug'])->exists()));
        }
        $data['active'] = $short ? $request->boolean('active') : true;

        // Kolom sandi yang dikosongkan berarti "jangan diubah", kecuali pengguna memilih menghapusnya.
        if ($request->boolean('remove_password')) {
            $data['password'] = null;
        } elseif (blank($data['password'] ?? null)) {
            unset($data['password']);
        }

        return $data;
    }

    /** Slug tidak boleh menutupi halaman situs sendiri atau folder di public/. */
    private function reserved(): array
    {
        return collect(Route::getRoutes()->getRoutes())->map(fn ($r) => Str::before($r->uri(), '/'))
            ->merge(array_map('basename', glob(public_path('*'))))
            ->map(fn ($s) => Str::lower($s))->reject(fn ($s) => str_contains($s, '{'))->unique()->values()->all();
    }
}