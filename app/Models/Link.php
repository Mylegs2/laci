<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

#[Fillable(['title', 'url', 'note', 'description', 'image', 'pinned', 'status_code', 'checked_at'])]
class Link extends Model
{
    protected function casts(): array
    {
        return ['pinned' => 'boolean', 'checked_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function folder(): BelongsTo
    {
        return $this->belongsTo(Folder::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class)->orderBy('name');
    }

    public function host(): string
    {
        return preg_replace('/^www\./', '', parse_url($this->url, PHP_URL_HOST) ?? '');
    }

    /** aktif | rusak | terbatas | null (belum dicek) */
    public function health(): ?string
    {
        return match (true) {
            $this->status_code === null => null,
            $this->status_code >= 200 && $this->status_code < 400 => 'aktif',
            in_array($this->status_code, [0, 404, 410]), $this->status_code >= 500 && $this->status_code < 600 => 'rusak',
            default => 'terbatas', // 401, 403, 429: situsnya hidup, tetapi menolak pengecekan otomatis
        };
    }

    /** Pasang koleksi dan tag dari teks yang diketik pengguna. */
    public function organize(?string $folder, ?string $tags): void
    {
        $folder = Str::limit(trim((string) $folder), 60, '');
        $this->folder()->associate($folder === '' ? null : $this->user->folders()->firstOrCreate(['name' => $folder]));
        $this->save();

        $ids = collect(preg_split('/[,#\n]+/', (string) $tags))
            ->map(fn ($t) => Str::limit(Str::lower(trim($t)), 40, ''))
            ->filter()->unique()
            ->map(fn ($name) => $this->user->tags()->firstOrCreate(['name' => $name])->id);
        $this->tags()->sync($ids);
    }
}
