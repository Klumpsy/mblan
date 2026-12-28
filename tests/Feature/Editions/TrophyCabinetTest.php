<?php

use App\Models\Edition;
use App\Models\Tournament;
use App\Models\Trophy;
use App\Models\User;
use App\Support\TrophyCabinet;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function cabinet(Edition $edition): array
{
    return app(TrophyCabinet::class)->forEdition($edition)->all();
}

test('the winner of a concluded tournament gets a trophy, an open one does not', function () {
    $edition = Edition::current();
    $winner = User::factory()->create(['name' => 'Winnaar']);
    Tournament::query()->update(['concluded' => false]);
    $done = Tournament::factory()->create(['edition_id' => $edition->id, 'name' => 'Cup', 'concluded' => true]);
    $open = Tournament::factory()->create(['edition_id' => $edition->id, 'concluded' => false]);
    $done->usersWithScores()->attach($winner, ['score' => 12, 'ranking' => 1]);
    $open->usersWithScores()->attach($winner, ['score' => 12, 'ranking' => 1]);

    $trophies = cabinet($edition);

    expect($trophies)->toHaveCount(1)
        ->and($trophies[0]['title'])->toBe('Cup')
        ->and($trophies[0]['winner'])->toBe('Winnaar');
});

test('a hand-made trophy shows for its own edition and replaces the derived one', function () {
    $edition = Edition::current();
    Tournament::query()->update(['concluded' => false]);
    $winner = User::factory()->create();
    $cup = Tournament::factory()->create(['edition_id' => $edition->id, 'concluded' => true]);
    $cup->usersWithScores()->attach($winner, ['score' => 3, 'ranking' => 1]);
    Trophy::create(['edition_id' => $edition->id, 'tournament_id' => $cup->id, 'title' => 'Eigen beker', 'winner_name' => 'Dawn']);

    expect(cabinet($edition))->toHaveCount(1)
        ->and(cabinet($edition)[0]['title'])->toBe('Eigen beker')
        ->and(cabinet(Edition::where('slug', 'mblan24')->sole()))->toBe([]);
});

test('an admin can add a trophy to an old edition', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']));
    $edition = Edition::where('slug', 'mblan24')->sole();

    Livewire\Livewire::test(App\Filament\Resources\TrophyResource\Pages\CreateTrophy::class)
        ->fillForm(['edition_id' => $edition->id, 'title' => 'Time attack', 'winner_name' => 'Dawn', 'shape' => 'star', 'tier' => 'gold', 'sort' => 0])
        ->call('create')
        ->assertHasNoFormErrors();

    expect(cabinet($edition)[0])->toMatchArray(['title' => 'Time attack', 'winner' => 'Dawn', 'shape' => 'star']);
});

test('lobby names in an individual tournament never replace the winner', function (bool $teamBased, string $winner) {
    Tournament::query()->update(['concluded' => false]);
    $cup = Tournament::factory()->create(['edition_id' => Edition::current()->id, 'concluded' => true, 'is_team_based' => $teamBased]);
    foreach ([['Rik', 1], ['Sophie', $teamBased ? 1 : 2]] as [$name, $rank]) {
        $cup->usersWithScores()->attach(User::factory()->create(['name' => $name]), ['score' => 9, 'ranking' => $rank, 'team_name' => 'Team 2']);
    }

    expect(cabinet(Edition::current())[0]['winner'])->toBe($winner);
})->with([
    'individual' => [false, 'Rik'],
    'teams' => [true, 'Team 2: Rik en Sophie'],
]);
