<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name'])]
class Folder extends Model
{
    public function links(): HasMany
    {
        return $this->hasMany(Link::class);
    }
}
