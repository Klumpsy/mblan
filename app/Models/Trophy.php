<?php

namespace App\Models;

use App\Models\Concerns\BelongsToEdition;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A trophy added by hand; see App\Support\TrophyCabinet for the full shelf. */
class Trophy extends Model
{
    use BelongsToEdition, HasFactory;

    public const SHAPES = ['cup' => 'Beker', 'star' => 'Ster', 'glass' => 'Glas'];

    public const TIERS = ['gold' => 'Goud', 'silver' => 'Zilver', 'bronze' => 'Brons'];

    protected $fillable = [
        'edition_id', 'tournament_id', 'user_id', 'title', 'winner_name', 'result', 'shape', 'tier', 'sort',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }
}
