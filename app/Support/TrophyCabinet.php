<?php

namespace App\Support;

use App\Models\Edition;
use App\Models\Tournament;
use App\Models\Trophy;
use Illuminate\Support\Collection;

/**
 * Every trophy of an edition: those added by hand, plus the winners of its
 * concluded tournaments. A hand-made trophy replaces the derived one of the
 * same tournament.
 */
class TrophyCabinet
{
    /** @return Collection<int, array{title: string, winner: ?string, result: ?string, shape: string, tier: string}> */
    public function forEdition(Edition $edition): Collection
    {
        $manual = Trophy::forEdition($edition)->with('user:id,name')->orderBy('sort')->orderBy('id')->get();

        $won = Tournament::forEdition($edition)
            ->where('concluded', true)
            ->whereNotIn('id', $manual->pluck('tournament_id')->filter())
            ->orderBy('id')
            ->get()
            ->map(fn (Tournament $tournament) => $this->fromTournament($tournament))
            ->filter();

        return $manual->map(fn (Trophy $trophy) => [
            'title' => $trophy->title,
            'winner' => $trophy->winner_name ?: $trophy->user?->name,
            'result' => $trophy->result,
            'shape' => $trophy->shape,
            'tier' => $trophy->tier,
        ])->toBase()->concat($won)->values();
    }

    private function fromTournament(Tournament $tournament): ?array
    {
        $winners = $tournament->getLeaderboard()->where('ranking', 1);

        if ($winners->isEmpty()) {
            return null;
        }

        // Individual tournaments can have team names too: those are only lobbies.
        $teams = $tournament->is_team_based ? $winners->pluck('team_name')->filter()->unique() : collect();
        $names = $winners->pluck('name')->join(', ', ' en ');
        $score = $winners->first()['score'];

        return [
            'title' => $tournament->name,
            'winner' => $teams->isNotEmpty() ? $teams->join(', ', ' en ').": {$names}" : $names,
            'result' => $score === null ? null : ($tournament->isTimeBased() ? TimeScore::format((int) $score) : "{$score} punten"),
            'shape' => $teams->isNotEmpty() ? 'glass' : 'cup',
            'tier' => 'gold',
        ];
    }
}
