<?php

namespace App\Models;

use App\Models\Concerns\BelongsToEdition;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One player's Arti-game result within one edition; latest completed run wins. */
class GameResult extends Model
{
    use BelongsToEdition;

    protected $fillable = ['user_id', 'edition_id', 'catches', 'score', 'completed', 'time_ms'];

    protected $casts = [
        'catches' => 'integer',
        'score' => 'integer',
        'completed' => 'boolean',
        'time_ms' => 'integer',
    ];

    /** The finished runs of an edition, best first by the rules of its own game. */
    public static function ranking(Edition $edition): \Illuminate\Database\Eloquent\Builder
    {
        return static::query()
            ->select('game_results.*')
            ->join('users', 'users.id', '=', 'game_results.user_id')
            ->forEdition($edition)
            ->where('game_results.completed', true)
            // A stray space score in a maze edition must not outrank anyone.
            ->when($edition->game !== 'maze', fn ($q) => $q
                ->orderByRaw('game_results.score IS NULL')
                ->orderByDesc('game_results.score'))
            ->orderBy('game_results.catches')
            ->orderByRaw('game_results.time_ms IS NULL')
            ->orderBy('game_results.time_ms')
            ->orderBy('users.name');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
