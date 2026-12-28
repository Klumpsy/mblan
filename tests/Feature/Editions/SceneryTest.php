<?php

use App\Models\Edition;
use App\Models\User;
use App\Support\ScenerySets;

it('shows the barn of the active edition behind every page, without pixel sprites', function (string $page) {
    $next = Edition::factory()->create(['slug' => 'mblan27', 'name' => 'MBLAN27', 'year' => 2027]);
    $next->activate();

    $this->actingAs(User::factory()->create())->get($page)
        ->assertOk()
        ->assertSee('images/barn/27.webp')
        ->assertDontSee('images/farm/')
        ->assertDontSee('images/scenery/');
})->with(['/schedule', '/tijdlijn', '/tournaments', '/pizza', '/nieuws', '/edities', '/user/profile']);

it('shows the barn of an old edition behind its recap', function () {
    $this->actingAs(User::factory()->create())->get('/edities/mblan25')
        ->assertOk()
        ->assertSee('images/barn/25.webp');
});

it('exposes mascot and landmark roles per set and from uploads', function () {
    $edition = Edition::current();

    expect($edition->sceneryMascot())->toContain('images/farm/arti.png')
        ->and($edition->sceneryLandmark())->toContain('images/farm/barn.png');

    $edition->update(['scenery_set' => 'space']);
    expect($edition->fresh()->sceneryMascot())->toContain('space/alien.png')
        ->and($edition->fresh()->sceneryLandmark())->toContain('space/planet_ring.png');

    $edition->update(['scenery_sprites' => ['e/held.png', 'e/maat.png', 'e/gebouw.png']]);
    $fresh = $edition->fresh();
    expect($fresh->sceneryCharacter())->toContain('storage/e/held.png')
        ->and($fresh->sceneryMascot())->toContain('storage/e/maat.png')
        ->and($fresh->sceneryLandmark())->toContain('storage/e/gebouw.png');

    // A one-sprite package falls back to the character for every role.
    $edition->update(['scenery_sprites' => ['e/solo.png']]);
    expect($edition->fresh()->sceneryMascot())->toContain('storage/e/solo.png');
});

it('ships every sprite in the space pool', function () {
    $set = ScenerySets::get('space');

    foreach ($set['pool'] as $sprite) {
        expect(is_file(public_path($set['path'].'/'.$sprite.'.png')))
            ->toBeTrue("missing sprite: {$sprite}");
    }
});
