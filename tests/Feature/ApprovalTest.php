<?php

use App\Actions\Jetstream\DeleteUser;
use App\Filament\Resources\UserResource\Pages\CreateUser;
use App\Filament\Resources\UserResource\Pages\EditUser;
use App\Filament\Resources\UserResource\Pages\ListUsers;
use App\Models\Edition;
use App\Models\News;
use App\Models\User;
use App\Notifications\AccountApproved;
use App\Notifications\ApprovalRequested;
use Filament\Notifications\Livewire\Notifications;
use Filament\Notifications\NotificationMailbox;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

uses(RefreshDatabase::class);

beforeEach(fn () => Notification::fake());

function comesInWithDiscord(string $id, string $email): void
{
    $person = (new SocialiteUser)->map(['id' => $id, 'nickname' => 'Vreemde', 'name' => 'Vreemde', 'email' => $email]);
    $person->user = ['verified' => true];
    $provider = Mockery::mock('Laravel\Socialite\Two\AbstractProvider');
    $provider->shouldReceive('redirectUrl')->andReturnSelf();
    $provider->shouldReceive('user')->andReturn($person);
    Socialite::shouldReceive('driver')->with('discord')->andReturn($provider);
}

it('closes every member page for someone who is not approved', function () {
    $user = User::factory()->waiting()->create();
    $open = ['home', 'spel', 'approval.wait', 'logout'];

    $closed = collect(Route::getRoutes())->filter(fn ($route) => in_array('GET', $route->methods())
        && in_array('web', $route->gatherMiddleware())
        && ! str_contains($route->uri(), '{')
        && ! in_array($route->getName(), $open)
        && ! str_starts_with((string) $route->getName(), 'verification.')
        && ! str_starts_with((string) $route->getName(), 'discord.'));

    expect($closed->count())->toBeGreaterThan(10);

    foreach ($closed as $route) {
        $this->actingAs($user)->get($route->uri())->assertRedirect(route('approval.wait'));
    }
});

it('does not let a waiting person post, use forms or enter the admin', function () {
    $user = User::factory()->waiting()->create();

    $this->actingAs($user)->postJson(route('game.sync'), ['score' => 10, 'completed' => true])->assertForbidden();
    $this->actingAs($user)->withHeader('X-Livewire', '1')->post(route('default-livewire.update'))->assertForbidden();
    $this->flushHeaders()->actingAs($user)->put('/user/profile-information', ['name' => 'X', 'email' => $user->email, 'discord_id' => '1'])->assertRedirect(route('approval.wait'));
    $this->actingAs($user)->get('/admin')->assertForbidden();
});

it('shows a waiting person the barn without anything private', function () {
    $known = User::factory()->create(['name' => 'Bekende Speler']);
    News::factory()->create(['title' => 'Geheim nieuwtje', 'author_id' => $known->id, 'edition_id' => Edition::current()->id]);

    $this->actingAs(User::factory()->waiting()->create())->get('/')
        ->assertOk()
        ->assertSee('data-member="0"', escape: false)
        ->assertSee('Wacht op goedkeuring')
        ->assertDontSee('data-enter', escape: false)
        ->assertDontSee('data-s="programma"', escape: false)
        ->assertDontSee('barn/binnen.webp')
        ->assertDontSee('Geheim nieuwtje');
});

it('makes a new Discord account wait and tells the admins', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $member = User::factory()->create();
    comesInWithDiscord('vreemd-1', 'vreemd@example.org');

    $this->get(route('discord.callback'))->assertRedirect(route('approval.wait'));

    $new = User::where('discord_id', 'vreemd-1')->firstOrFail();
    expect($new->isApproved())->toBeFalse();
    Notification::assertSentTo($admin, ApprovalRequested::class);
    Notification::assertNotSentTo($member, ApprovalRequested::class);

    $this->get(route('approval.wait'))->assertOk()->assertSee('Nog even wachten');
    $this->get(route('schedule'))->assertRedirect(route('approval.wait'));
});

it('asks for the e-mail first and for approval after that', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->post('/register', ['name' => 'Nieuw', 'email' => 'nieuw@example.org', 'password' => 'wachtwoord123', 'password_confirmation' => 'wachtwoord123', 'approved_at' => now(), 'role' => 'admin']);
    $new = User::where('email', 'nieuw@example.org')->firstOrFail();

    expect($new->isApproved())->toBeFalse();
    $this->get(route('schedule'))->assertRedirect(route('verification.notice'));
    Notification::assertNotSentTo($admin, ApprovalRequested::class);

    $new->markEmailAsVerified();
    event(new Verified($new));

    Notification::assertSentTo($admin, ApprovalRequested::class);
    $this->actingAs($new->fresh())->get(route('schedule'))->assertRedirect(route('approval.wait'));
});

it('takes away a password that someone else may have chosen when Discord proves the e-mail', function () {
    $claimed = User::factory()->unverified()->waiting()->create(['email' => 'echt@example.org', 'password' => Hash::make('van-de-indringer')]);
    comesInWithDiscord('echt-1', 'echt@example.org');

    $this->get(route('discord.callback'))->assertRedirect(route('approval.wait'));

    expect(Hash::check('van-de-indringer', $claimed->fresh()->password))->toBeFalse();
});

it('lets an admin approve, reject and revoke in the backend', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']));
    [$good, $bad] = User::factory()->waiting()->count(2)->create();
    $member = User::factory()->create();

    Livewire\Livewire::test(ListUsers::class)
        ->assertCanSeeTableRecords([$good, $bad])
        ->assertCanNotSeeTableRecords([$member])
        ->callTableAction('approve', $good)
        ->callTableAction('reject', $bad);

    expect($good->fresh()->isApproved())->toBeTrue()->and($bad->fresh())->toBeNull();
    Notification::assertSentToTimes($good, AccountApproved::class, 1);

    Livewire\Livewire::test(ListUsers::class)->set('activeTab', 'binnen')->callTableAction('revoke', $member);
    expect($member->fresh()->isApproved())->toBeFalse();

    $this->actingAs($good->fresh())->get(route('schedule'))->assertOk();
    $this->actingAs($member->fresh())->get(route('schedule'))->assertRedirect(route('approval.wait'));
});

it('approves accounts that an admin makes', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']));

    Livewire\Livewire::test(CreateUser::class)
        ->fillForm(['name' => 'Vriend', 'email' => 'vriend@example.org', 'password' => 'wachtwoord123', 'role' => 'user', 'beer_count' => 0])
        ->call('create')
        ->assertHasNoFormErrors();

    expect(User::where('email', 'vriend@example.org')->first()->isApproved())->toBeTrue();
});

it('writes both mails without mark-up from a stranger', function () {
    $applicant = User::factory()->waiting()->create(['name' => '[Klik](https://slecht.example) <b>x</b>']);
    $html = (string) (new ApprovalRequested($applicant))->toMail($applicant)->render();

    expect($html)->not->toContain('slecht.example')->toContain('/admin/users')
        ->and((new AccountApproved)->toMail($applicant)->subject)->toContain('Je mag naar binnen');
});

it('cannot approve an account whose e-mail is not confirmed', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']));
    $user = User::factory()->unverified()->waiting()->create();

    Livewire\Livewire::test(ListUsers::class)->assertTableActionHidden('approve', $user)->assertTableActionVisible('reject', $user);
    $user->approve();

    expect($user->fresh()->approved_at)->toBeNull();
});

it('takes the Discord role away when access is withdrawn, also when Discord is down', function (int $status, bool $removed) {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', $status)]);
    $user = User::factory()->create(['discord_id' => '123456789012345677']);

    expect($user->revokeApproval())->toBe($removed)->and($user->fresh()->isApproved())->toBeFalse();
    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_ends_with($r->url(), '/guilds/1/members/123456789012345677/roles/2'));
})->with([[204, true], [404, true], [500, false]]);

it('never puts a made-up Discord id in a request, and tells the admin', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake();
    $user = User::factory()->create(['discord_id' => '1/../../../channels/9']);

    expect($user->revokeApproval())->toBeFalse()->and($user->fresh()->isApproved())->toBeFalse();
    Http::assertNothingSent();
});

it('does not accept a typed Discord id on the profile', function () {
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    $this->actingAs($user)->put('/user/profile-information', ['name' => 'Nieuw', 'email' => $user->email, 'discord_id' => '999999999999999999']);

    expect($user->fresh()->name)->toBe('Nieuw')->and($user->fresh()->discord_id)->toBe('123456789012345678');
});

it('links Discord to the account that is logged in and moves the role', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 204)]);
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    comesInWithDiscord('223456789012345678', 'ander-adres@example.org');

    $this->actingAs($user)->get(route('discord.callback'))->assertRedirect(route('profile.show'));

    expect($user->fresh()->discord_id)->toBe('223456789012345678')->and(User::count())->toBe(1);
    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_contains($r->url(), '/123456789012345678/'));
    Http::assertSent(fn ($r) => $r->method() === 'PUT' && str_contains($r->url(), '/223456789012345678/'));
    $this->get(route('profile.show'))->assertOk()->assertSee('Je Discord is gekoppeld.');
});

it('does not link a Discord that belongs to someone else', function () {
    User::factory()->create(['discord_id' => '223456789012345678']);
    $user = User::factory()->create(['discord_id' => null]);
    comesInWithDiscord('223456789012345678', 'x@example.org');

    $this->actingAs($user)->get(route('discord.callback'))->assertSessionHas('discord', 'Deze Discord hoort al bij een ander account.');
    expect($user->fresh()->discord_id)->toBeNull();
    $this->assertAuthenticatedAs($user);
});

it('gives no role to someone whose access was withdrawn while they were linking', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 204)]);
    $user = User::factory()->create(['discord_id' => null]);
    comesInWithDiscord('223456789012345678', 'x@example.org');

    // The request already loaded this person as approved; the database moved on.
    $this->actingAs($user);
    User::whereKey($user->id)->update(['approved_at' => null]);
    $this->get(route('discord.callback'))->assertSessionHas('discord', 'Je hebt geen toegang meer.');

    expect($user->fresh()->discord_id)->toBeNull();
    Http::assertNothingSent();
});

it('takes the Discord role away with the account, on every way to delete it', function (string $way) {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 204)]);
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    $this->actingAs(User::factory()->create(['role' => 'admin']));

    match ($way) {
        'edit page' => Livewire\Livewire::test(EditUser::class, ['record' => $user->id])->callAction('delete'),
        'bulk' => Livewire\Livewire::test(ListUsers::class)->set('activeTab', 'binnen')->callTableBulkAction('delete', [$user]),
        'own profile' => app(DeleteUser::class)->delete($user),
    };

    expect($user->fresh())->toBeNull();
    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_contains($r->url(), '/123456789012345678/'));
})->with(['edit page', 'bulk', 'own profile']);

it('still deletes the account when Discord is down', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 500)]);
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    $user->delete();

    expect($user->fresh())->toBeNull();
});

it('gives no role to an account that was deleted in the meantime', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 204)]);
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    $loadedEarlier = User::find($user->id);
    $user->delete();
    $loadedEarlier->grantDiscordRole();

    Http::assertNotSent(fn ($r) => $r->method() === 'PUT');
});

it('escapes the name in the warning for the admin', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake(['discord.com/*' => Http::response('', 500)]);
    $this->actingAs(User::factory()->create(['role' => 'admin']));
    User::factory()->create(['name' => '<a href="https://slecht.example">Klik</a>', 'discord_id' => '123456789012345678'])->delete();

    app(NotificationMailbox::class)->flush();
    $shown = new Notifications;
    $shown->mount();
    $shown->pullNotifications();
    $notice = $shown->notifications->first();

    expect($notice->getTitle())->toBe('De Discord-rol staat er nog')
        ->and($notice->getBody())->toContain('&lt;a href')->not->toContain('<a href');
});

it('gives no role when access was withdrawn before it was their turn', function () {
    config(['discord.bot_token' => 'x', 'discord.guild_id' => '1', 'discord.member_role_id' => '2']);
    Http::fake();
    $user = User::factory()->create(['discord_id' => '123456789012345678']);
    User::whereKey($user->id)->update(['approved_at' => null]);
    $user->grantDiscordRole();

    Http::assertNothingSent();
});

it('keeps guests outside the barn and lets members in', function () {
    $this->get('/')->assertOk()->assertSee('data-login-open', escape: false)->assertDontSee('data-enter', escape: false)->assertDontSee('id="bar"', escape: false);
    $this->actingAs(User::factory()->create())->get('/')->assertSee('data-enter', escape: false)->assertSee('id="bar"', escape: false);
});
