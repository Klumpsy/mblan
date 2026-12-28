<?php

use App\Http\Controllers\Auth\DiscordController;
use App\Http\Controllers\DiscordInteractionController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\TimelineController;
use App\Http\Controllers\TournamentController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
*/

// De schuur: publieke voorpagina, met binnen het menu.
Route::get('/', \App\Http\Controllers\BarnController::class)->name('home');

// De editie-klassieker (Arti in Space). Publiek, net als vroeger op de
// landingspagina; game.sync blijft achter login.
Route::get('/spel/{edition:slug?}', \App\Http\Controllers\EditionGameController::class)->name('spel');

// Login met Discord (OAuth).
Route::get('/auth/discord', [DiscordController::class, 'redirect'])->name('discord.redirect');
Route::get('/auth/discord/callback', [DiscordController::class, 'callback'])->name('discord.callback');

// Ingelogd, maar nog niet goedgekeurd door de organisatie.
Route::get('/wachten', fn () => match (true) {
    ! request()->user()->hasVerifiedEmail() => redirect()->route('verification.notice'),
    request()->user()->isApproved() => redirect()->route('home', ['binnen' => 1]),
    default => view('auth.wait-for-approval'),
})
    ->middleware('auth')
    ->name('approval.wait');

// Discord interaction callback (slash commands + RSVP buttons). Public, but
// every request is authenticated by its Ed25519 signature via middleware.
Route::post('/discord/interactions', [DiscordInteractionController::class, 'handle'])
    ->middleware('discord.signature')
    ->name('discord.interactions');

Route::middleware([
    'auth:sanctum',
    config('jetstream.auth_session'),
    'verified',
])->group(function () {
    Route::redirect('/dashboard', '/schedule')->name('dashboard');

    Route::get('/schedule', [ScheduleController::class, 'index'])->name('schedule');
    Route::get('/games/{game}', [GameController::class, 'show'])->name('games.show');
    Route::get('/nieuws', [NewsController::class, 'index'])->name('news.index');
    Route::get('/nieuws/{news}', [NewsController::class, 'show'])->name('news.show');
    Route::get('/tournaments', [TournamentController::class, 'index'])->name('tournaments');
    Route::get('/tijdlijn', [TimelineController::class, 'index'])->name('timeline');
    Route::get('/edities', [\App\Http\Controllers\EditionController::class, 'index'])->name('editions.index');
    Route::get('/edities/{edition:slug}', [\App\Http\Controllers\EditionController::class, 'show'])->name('editions.show');
    Route::get('/foto/{photo}/klein', \App\Http\Controllers\PhotoThumbController::class)->name('photos.thumb');
    Route::view('/pizza', 'pizza.index')->name('pizza');
    Route::view('/live', 'live.index')->name('live');

    // Bewaart een uitgespeelde ronde bij de editie waar het spel bij hoort.
    Route::post('/game/sync', \App\Http\Controllers\GameSyncController::class)->name('game.sync');
});
