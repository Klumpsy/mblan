<?php

namespace App\Models;

use App\Models\Concerns\OptimizesImages;
use Illuminate\Contracts\Auth\MustVerifyEmail;

use Filament\Models\Contracts\FilamentUser;
use Filament\Panel;
use App\Notifications\AccountApproved;
use App\Notifications\ApprovalRequested;
use App\Services\DiscordApiService;
use Illuminate\Database\Eloquent\Builder;
use Filament\Notifications\Notification as AdminNotice;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Laravel\Jetstream\HasProfilePhoto;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements FilamentUser, MustVerifyEmail
{
    use HasApiTokens;
    use HasFactory;
    use HasProfilePhoto;
    use Notifiable;
    use OptimizesImages;
    use TwoFactorAuthenticatable;

    /**
     * Uploaded profile photos are downscaled and recompressed on save. Jetstream
     * stores them on the 'public' disk (config/jetstream.php).
     *
     * @var array<int, string>
     */
    protected array $optimizableImages = ['profile_photo_path'];

    /**
     * A fun, stable, per-user random avatar for players who have not uploaded a
     * photo. Seeded by the account id so it never changes, and every account
     * gets a different one. Uploading a photo on the profile form overrides it.
     */
    public function defaultProfilePhotoUrl(): string
    {
        return 'https://api.dicebear.com/9.x/pixel-art/svg?seed='.urlencode('mblan-'.$this->id);
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'role',
        'password',
        'discord_id',
        'beer_count',
        'last_beer_at',
        'wine_count',
        'last_wine_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'two_factor_recovery_codes',
        'two_factor_secret',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'approved_at' => 'datetime',
        'last_beer_at' => 'datetime',
        'beer_count' => 'integer',
        'last_wine_at' => 'datetime',
        'wine_count' => 'integer',
    ];

    /**
     * Log one drunk beer and return the new personal total. Used by the Discord
     * /beer command.
     */
    public function drinkBeer(int $amount = 1): int
    {
        $this->increment('beer_count', $amount);
        $this->forceFill(['last_beer_at' => now()])->save();

        return $this->beer_count;
    }

    /**
     * Log one glass of wine and return the new personal total. Used by the
     * Discord /wine command.
     */
    public function drinkWine(int $amount = 1): int
    {
        $this->increment('wine_count', $amount);
        $this->forceFill(['last_wine_at' => now()])->save();

        return $this->wine_count;
    }

    /**
     * The accessors to append to the model's array form.
     *
     * @var array<int, string>
     */
    protected $appends = [
        'profile_photo_url',
    ];

    public function tournaments(): BelongsToMany
    {
        return $this->belongsToMany(Tournament::class);
    }

    public function likedGames(): BelongsToMany
    {
        return $this->belongsToMany(Game::class, 'game_user_likes')
            ->using(UserGame::class)
            ->withTimestamps();
    }

    public function signups(): HasMany
    {
        return $this->hasMany(Signup::class);
    }

    /** Arti-game results, one row per edition. */
    public function gameResults(): HasMany
    {
        return $this->hasMany(GameResult::class);
    }

    /** The editions this user attended. */
    public function editions(): BelongsToMany
    {
        return $this->belongsToMany(Edition::class)->withTimestamps();
    }

    /** Timeline photos this user has posted. */
    public function photos(): HasMany
    {
        return $this->hasMany(Photo::class);
    }

    /** Emoji reactions this user has left on photos/news. */
    public function reactionsGiven(): HasMany
    {
        return $this->hasMany(Reaction::class);
    }

    public function news(): HasMany
    {
        return $this->hasMany(News::class, 'author_id');
    }

    public function tournamentsWithScores(): BelongsToMany
    {
        return $this->belongsToMany(Tournament::class, 'tournament_user')
            ->using(UserTournament::class)
            ->withTimestamps();
    }

    public function tournamentRegistrations(): BelongsToMany
    {
        return $this->belongsToMany(Tournament::class, 'tournament_registrations')
            ->withTimestamps();
    }

    public function achievements()
    {
        return $this->belongsToMany(Achievement::class)
            ->using(UserAchievement::class)
            ->withPivot(['progress', 'achieved_at'])
            ->withTimestamps();
    }

    public function canAccessPanel(Panel $panel): bool
    {
        return $this->isAdmin();
    }

    /** Let in by an admin. Admins themselves never have to wait. */
    public function isApproved(): bool
    {
        return $this->approved_at !== null || $this->isAdmin();
    }

    public function scopeApproved(Builder $query): void
    {
        $query->where(fn (Builder $q) => $q->whereNotNull('approved_at')->orWhere('role', 'admin'));
    }

    public function scopeWaiting(Builder $query): void
    {
        $query->whereNull('approved_at')->where(fn (Builder $q) => $q->whereNull('role')->orWhere('role', '!=', 'admin'));
    }

    public function approve(): void
    {
        // Without a confirmed address nobody knows who is being let in.
        if ($this->isApproved() || ! $this->hasVerifiedEmail()) {
            return;
        }

        $this->forceFill(['approved_at' => now()])->save();

        // Discord or the mail server being down must not undo the approval.
        $this->grantDiscordRole();

        if (! str_ends_with($this->email, '@discord.local')) {
            rescue(fn () => $this->notify(new AccountApproved));
        }
    }

    /** The site closes at once; false means the Discord role is still there. */
    public function revokeApproval(): bool
    {
        // Closing the site never waits for anything.
        $this->forceFill(['approved_at' => null])->save();

        return $this->dropDiscordRole();
    }

    /** Only for people who are let in, judged at the moment it is their turn. */
    public function grantDiscordRole(): void
    {
        rescue(fn () => $this->oneDiscordChangeAtATime(
            fn () => $this->isApproved() && $this->discord_id && app(DiscordApiService::class)->addMemberRole($this->discord_id)
        ));
    }

    /** False when the role may still be there. */
    public function dropDiscordRole(): bool
    {
        return rescue(fn () => $this->oneDiscordChangeAtATime(
            fn () => ! $this->discord_id || app(DiscordApiService::class)->removeMemberRole($this->discord_id)
        ), false);
    }

    /**
     * Linking another Discord and withdrawing access both move the member role.
     * Run together they could leave it with someone who is out, so they queue up
     * here and each starts from what the database says at that moment.
     */
    public function oneDiscordChangeAtATime(callable $change): mixed
    {
        return Cache::lock("discord-link:{$this->id}", 60)->block(10, function () use ($change) {
            $this->refresh();

            return $change();
        });
    }

    /** Called once the account is complete, so admins only hear about real requests. */
    public function askForApproval(): void
    {
        if (! $this->isApproved()) {
            rescue(fn () => Notification::send(static::where('role', 'admin')->get(), new ApprovalRequested($this)));
        }
    }

    /**
     * Whoever loses the account loses the Discord role with it. Both happen in
     * one turn of the queue: a grant that comes later finds no account anymore.
     */
    public function delete(): ?bool
    {
        if (! $this->exists) {
            return parent::delete();
        }

        return $this->oneDiscordChangeAtATime(function () {
            $deleted = parent::delete();

            if ($deleted && $this->discord_id && ! app(DiscordApiService::class)->removeMemberRole($this->discord_id)) {
                $this->warnAboutLeftoverRole();
            }

            return $deleted;
        });
    }

    private function warnAboutLeftoverRole(): void
    {
        Log::warning("Discord role of deleted user {$this->id} could not be removed.", ['discord_id' => $this->discord_id]);

        if (auth()->user()?->isAdmin()) {
            AdminNotice::make()
                ->title('De Discord-rol staat er nog')
                ->body('Het account van '.e($this->name).' is verwijderd, maar Discord werkte niet mee. Haal de rol daar zelf weg.')
                ->danger()
                ->persistent()
                ->send();
        }
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

}
