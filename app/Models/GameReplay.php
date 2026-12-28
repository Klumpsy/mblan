<?php

namespace App\Models;

use App\Models\Concerns\BelongsToEdition;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A player's best run in an edition's game, played after that edition closed. */
class GameReplay extends Model
{
    use BelongsToEdition;

    protected $fillable = ['user_id', 'edition_id', 'catches', 'score', 'time_ms'];

    protected $casts = ['catches' => 'integer', 'score' => 'integer', 'time_ms' => 'integer'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
