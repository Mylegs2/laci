<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'title', 'target_url', 'password', 'expires_at', 'active'])]
#[Hidden(['password'])]
class ShortLink extends Model
{
    protected function casts(): array
    {
        return ['password' => 'hashed', 'expires_at' => 'datetime', 'active' => 'boolean'];
    }

    public function clicks(): HasMany
    {
        return $this->hasMany(Click::class);
    }

    public function isOpen(): bool
    {
        return $this->active && ! $this->expires_at?->isPast();
    }

    public function shortUrl(): string
    {
        return url($this->slug);
    }

    public function statusLabel(): string
    {
        return match (true) {
            ! $this->active => 'Dimatikan',
            (bool) $this->expires_at?->isPast() => 'Kedaluwarsa',
            default => 'Aktif',
        };
    }
}
