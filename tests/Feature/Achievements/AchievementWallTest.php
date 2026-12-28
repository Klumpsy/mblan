<?php

use App\Livewire\UserAchievements;
use App\Models\Achievement;
use App\Models\User;
use App\Support\AchievementArt;
use App\Support\AchievementMetrics;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Features\SupportLockedProperties\CannotUpdateLockedPropertyException;
use Livewire\Livewire;

uses(RefreshDatabase::class);

function achievement(string $name, ?string $metric, ?int $threshold = 1): Achievement
{
    return tap((new Achievement)->forceFill(['name' => $name, 'slug' => Str::slug($name), 'type' => $metric ? 'automatic' : 'manual', 'metric' => $metric, 'threshold' => $threshold, 'color' => '#f6c667']))->save();
}

it('has a picture and a shelf for every metric and for hand-made ones', function () {
    foreach ([...array_keys(AchievementMetrics::definitions()), null] as $metric) {
        [$image, $shelf] = AchievementArt::for(new Achievement(['name' => 'Iets nieuws'])->forceFill(['metric' => $metric]));
        expect(is_file(public_path(parse_url($image, PHP_URL_PATH))))->toBeTrue()->and(AchievementArt::SHELVES)->toContain($shelf);
    }
    expect(AchievementArt::for(new Achievement(['name' => 'Wijn koningin']))[0])->toContain('wine.webp');
});

it('shows what is won, what is close and how many players have it', function () {
    $user = User::factory()->create(['beer_count' => 4]);
    $other = User::factory()->create();
    $first = achievement('Proefslok', 'beer', 1);
    achievement('Vijfde rondje', 'beer', 5);
    $rare = achievement('Zeldzaam ding', null);
    $first->users()->attach($other, ['progress' => 1, 'achieved_at' => now()]);

    Livewire::actingAs($user)->test(UserAchievements::class)
        ->assertSee('Proefslok')
        ->assertSee('Bijna binnen')
        ->assertSee('Nog 1 te gaan')
        ->assertSee('2 van de 2 spelers')
        ->assertSee('Nog door niemand behaald');
});

it('does not let a browser switch the wall to somebody else', function () {
    $other = User::factory()->create();

    Livewire::actingAs(User::factory()->create())->test(UserAchievements::class)->set('userId', $other->id);
})->throws(CannotUpdateLockedPropertyException::class);
