<?php

namespace App\Http\Controllers;

use App\Models\Edition;
use App\Models\GameReplay;
use App\Models\GameResult;
use App\Models\User;
use App\Services\DiscordWebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Stores a finished run with the edition its game belongs to, never simply with
 * the active one. While that edition is active the run counts for its ranking;
 * after that the ranking is locked and the run goes to the replay board.
 */
class GameSyncController extends Controller
{
    public function __invoke(Request $request, DiscordWebhookService $discord): JsonResponse
    {
        if (! $request->boolean('completed')) {
            return response()->json(['ok' => true]);
        }

        $game = $request->has('score') ? 'space' : 'maze';
        $edition = Edition::forGame($game);

        if (! $edition) {
            return response()->json(['ok' => true]);
        }

        $time = (int) $request->input('time', 0);
        $run = $game === 'space'
            ? ['score' => max(0, (int) $request->input('score'))]
            : ['catches' => max(0, (int) $request->input('caught', 0)), 'time_ms' => $time > 0 ? $time : null];

        $edition->is_active
            ? $this->storeResult($request->user(), $edition, $game, $run, $discord)
            : $this->storeReplay($request->user(), $edition, $game, $run);

        return response()->json(['ok' => true, 'replay' => ! $edition->is_active]);
    }

    private function storeReplay(User $user, Edition $edition, string $game, array $run): void
    {
        $previous = GameReplay::forEdition($edition)->where('user_id', $user->id)->first();

        if ($previous && ! $this->beats($game, $run, $previous)) {
            return;
        }

        GameReplay::updateOrCreate(['user_id' => $user->id, 'edition_id' => $edition->id], $run);
    }

    private function storeResult(User $user, Edition $edition, string $game, array $run, DiscordWebhookService $discord): void
    {
        $previous = GameResult::forEdition($edition)->where('user_id', $user->id)->first();
        $improved = ! $previous?->completed || $this->beats($game, $run, $previous);

        // Space keeps the personal best. In the maze the latest finished run
        // counts, so "Opnieuw" really starts over.
        if ($game === 'space' && ! $improved) {
            return;
        }

        GameResult::updateOrCreate(
            ['user_id' => $user->id, 'edition_id' => $edition->id],
            $run + ['completed' => true],
        );

        if (! $improved || GameResult::ranking($edition)->first()?->user_id !== $user->id) {
            return;
        }

        $game === 'space'
            ? $discord->announceGameRecord($user, $run['score'])
            : $discord->announceArtiRecord($user, $run['catches'], $run['time_ms']);
    }

    /** Space: more points. Maze: caught less often, then faster. */
    private function beats(string $game, array $run, GameResult|GameReplay $previous): bool
    {
        if ($game === 'space') {
            return $run['score'] > ($previous->score ?? -1);
        }

        return [$run['catches'], $run['time_ms'] ?? PHP_INT_MAX]
            < [$previous->catches ?? PHP_INT_MAX, $previous->time_ms ?? PHP_INT_MAX];
    }
}
