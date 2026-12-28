<?php

namespace App\Support;

use App\Models\Edition;
use App\Models\GameReplay;
use App\Models\GameResult;
use App\Models\News;
use App\Models\Photo;
use App\Models\Schedule;
use App\Models\Tournament;
use Illuminate\Support\Collection;

/**
 * Everything the barn shows for one edition. Guests only get the outside: name,
 * colours, dates and which kinds of trophies stand on the shelf. Names, scores,
 * photos, programme and news are left out entirely unless $member is true.
 */
class BarnFeed
{
    public function __construct(private TrophyCabinet $cabinet) {}

    public function world(Edition $edition): array
    {
        $own = config("worlds.{$edition->slug}", []);

        return array_merge(config('worlds.default'), ['a' => $edition->primary_color], $own);
    }

    public function forEdition(Edition $edition, bool $member): array
    {
        $trophies = $this->cabinet->forEdition($edition);

        $feed = [
            'edition' => $edition,
            'world' => $this->world($edition),
            'trophies' => $member ? $trophies : collect(),
            'shelf' => $trophies->take(4)->map(fn ($t) => [$t['shape'], $t['tier']])->values(),
            'days' => collect(),
            'now' => null,
            'next' => collect(),
            'tournaments' => collect(),
            'photos' => collect(),
            'news' => collect(),
            'results' => collect(),
            'replays' => collect(),
        ];

        return $member ? array_merge($feed, $this->memberPart($edition)) : $feed;
    }

    private function memberPart(Edition $edition): array
    {
        $days = Schedule::forEdition($edition)
            ->with(['games', 'blocks'])
            ->orderBy('date')
            ->get()
            ->map(fn (Schedule $schedule) => [
                'name' => $schedule->name,
                'items' => ScheduleTimeline::forSchedule($schedule),
            ]);

        $items = $edition->is_active ? $days->pluck('items')->flatten(1)->filter(fn ($i) => $i->start) : collect();

        return [
            'days' => $days,
            'now' => $items->first(fn ($i) => $i->start->isPast() && $i->end?->isFuture()),
            'next' => $items->filter(fn ($i) => $i->start->isFuture())->sortBy('start')->take(3)->values(),
            'tournaments' => $this->tournaments($edition),
            'photos' => Photo::forEdition($edition)->latest()->get(['id', 'story', 'image']),
            'news' => News::forEdition($edition)->published()->orderByDesc('published_at')->take(5)->get(),
            'results' => GameResult::ranking($edition)->with('user:id,name')->take(5)->get(),
            'replays' => $this->replays($edition),
        ];
    }

    /** @return Collection<int, array{name: string, concluded: bool, podium: Collection}> */
    private function tournaments(Edition $edition): Collection
    {
        return Tournament::forEdition($edition)->orderBy('id')->get()->map(fn (Tournament $tournament) => [
            'name' => $tournament->name,
            'concluded' => $tournament->concluded,
            'podium' => $tournament->concluded
                ? $tournament->getLeaderboard()
                    ->whereNotNull('ranking')
                    // Team names in an individual tournament are only lobbies.
                    ->map(fn ($row) => ['who' => ($tournament->is_team_based ? $row['team_name'] : null) ?: $row['name']] + $row)
                    ->unique('who')
                    ->take(4)
                    ->map(fn ($row) => [
                        'place' => $row['ranking'],
                        'name' => $row['who'],
                        'score' => match (true) {
                            $row['score'] === null => '',
                            $tournament->isTimeBased() => TimeScore::format((int) $row['score']),
                            default => (string) $row['score'],
                        },
                    ])->values()
                : collect(),
        ]);
    }

    private function replays(Edition $edition): Collection
    {
        return GameReplay::forEdition($edition)
            ->with('user:id,name')
            ->orderByRaw('score IS NULL')->orderByDesc('score')
            ->orderBy('catches')
            ->orderByRaw('time_ms IS NULL')->orderBy('time_ms')
            ->take(5)
            ->get();
    }
}
