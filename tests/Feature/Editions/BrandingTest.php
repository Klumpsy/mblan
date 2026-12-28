<?php

use App\Models\Edition;
use App\Models\User;

it('splits the edition name into wordmark base and accent', function (string $name, string $base, string $accent) {
    Edition::current()->update(['name' => $name]);

    expect(Edition::currentBrand())->toBe([$base, $accent]);
})->with([
    ['MBLAN26', 'MBLAN', '26'],
    ['MBLAN27', 'MBLAN', '27'],
    ['MBLAN2028', 'MBLAN', '2028'],
    ['MBLAN26.5', 'MBLAN', '26.5'],
    ['WinterLAN', 'WinterLAN', ''],
]);

it('keeps only the way back to the barn and your account in the top bar', function () {
    $this->actingAs(User::factory()->create())->get('/schedule')
        ->assertOk()
        ->assertSee('Terug naar de')
        ->assertSee(route('profile.show'))
        ->assertDontSee('Tijdens de LAN')
        ->assertDontSee('Leaderboard');
});

it('shows achievements and settings in the bar on the profile', function () {
    $this->actingAs(User::factory()->create())->get('/user/profile')
        ->assertOk()
        ->assertSee('href="#prijzen"', false)
        ->assertSee('href="#instellingen"', false);
});

it('can reach every page from inside the barn', function () {
    Edition::factory()->create(['name' => 'MBLAN27', 'slug' => 'mblan27', 'year' => 2027])->activate();

    $page = $this->actingAs(User::factory()->create())->get('/')->assertOk();
    foreach (['tournaments', 'news.index', 'live', 'pizza', 'editions.index', 'profile.show'] as $name) {
        $page->assertSee('href="'.route($name).'"', false);
    }
    $page->assertSee(str_replace('/', '\\/', route('timeline')), false);
});
