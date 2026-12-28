<?php

use App\Models\Edition;
use App\Models\News;
use App\Models\Photo;
use App\Models\Tournament;
use App\Models\Trophy;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

use function Pest\Laravel\get;

afterEach(fn () => Carbon::setTestNow());

it('serves the Arti in Space game at /spel', function () {
    Edition::current()->update(['game' => 'space']);

    get('/spel')
        ->assertOk()
        ->assertSee('spaceClassic', escape: false)
        ->assertSee('Arti en de boer, de ruimte in');
});

it('shows the active edition first and offers every other edition outside', function () {
    get('/')
        ->assertOk()
        ->assertSee('Ik doe mee')
        ->assertSeeInOrder(['data-y="'.Edition::current()->id.'"', 'aria-pressed="true"'], false)
        ->assertSee('2024')
        ->assertSee('2025');
});

it('still renders without an active edition', function () {
    Edition::query()->update(['is_active' => false]);

    get('/')->assertOk()->assertSee('Ga naar binnen');
});

it('still renders without any edition', function () {
    $this->view('barn', ['member' => false, 'current' => null, 'feeds' => collect(), 'errors' => new Illuminate\Support\ViewErrorBag])
        ->assertSee('De volgende editie wordt nog bekendgemaakt.');
});

it('says so when the date is not known yet', function () {
    Edition::current()->update(['starts_at' => null, 'ends_at' => null]);

    get('/')->assertSee('Datum volgt');
});

it('changes with the phase of the edition', function (string $now, string $see) {
    Carbon::setTestNow($now);
    Edition::current()->update(['starts_at' => '2026-09-04', 'ends_at' => '2026-09-06']);

    get('/')->assertSee($see, false);
})->with([
    'before' => ['2026-08-01', 'data-target="2026-09-04'],
    'during' => ['2026-09-05', 'Nu bezig'],
    'after' => ['2026-09-10', 'Bedankt en tot de volgende'],
]);

it('keeps names, photos and news away from guests and shows them to members', function () {
    $edition = Edition::current();
    $winner = User::factory()->create(['name' => 'Geheime Winnaar']);
    Trophy::create(['edition_id' => $edition->id, 'title' => 'Geheime Beker', 'winner_name' => 'Geheime Winnaar', 'shape' => 'star']);
    $photo = Photo::factory()->create(['edition_id' => $edition->id, 'image' => 'photos/geheim.jpg', 'story' => 'Geheim verhaal']);
    News::factory()->create(['edition_id' => $edition->id, 'title' => 'Geheim nieuws', 'published' => true, 'published_at' => now()->subHour()]);
    $cup = Tournament::factory()->create(['edition_id' => $edition->id, 'name' => 'Geheim toernooi', 'concluded' => true]);
    $cup->usersWithScores()->attach($winner, ['score' => 12, 'ranking' => 1]);

    $guest = get('/')->assertOk()->getContent();
    expect($guest)->not->toContain('Geheim')->not->toContain('geheim')->not->toContain(route('photos.thumb', $photo));

    $this->actingAs($winner)->get('/')
        ->assertOk()
        ->assertSee('Geheime Beker')
        ->assertSee('Geheim toernooi')
        ->assertSee('Geheim nieuws')
        ->assertSee('Geheim verhaal');
});

it('brings a guest back into the barn after logging in', function () {
    get('/');

    expect(session('url.intended'))->toBe(route('home', ['binnen' => 1]));
});

it('does not overwrite the page a guest was heading for', function () {
    $this->withSession(['url.intended' => url('/pizza')])->get('/');

    expect(session('url.intended'))->toBe(url('/pizza'));
});

it('serves small photos to members only and leaves the original alone', function () {
    Storage::fake('public');
    Storage::fake('local');
    $image = imagecreatetruecolor(1500, 1000);
    ob_start();
    imagejpeg($image);
    Storage::disk('public')->put('photos/groot.jpg', $original = ob_get_clean());
    $photo = Photo::withoutEvents(fn () => Photo::factory()->create(['image' => 'photos/groot.jpg']));

    get(route('photos.thumb', $photo))->assertRedirect(route('login'));

    $response = $this->actingAs(User::factory()->create())->get(route('photos.thumb', $photo))->assertOk();

    expect(getimagesize($response->baseResponse->getFile()->getPathname())[0])->toBe(640)
        ->and(Storage::disk('public')->get('photos/groot.jpg'))->toBe($original);
});
