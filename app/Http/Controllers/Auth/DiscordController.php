<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Providers\RouteServiceProvider;
use App\Services\DiscordApiService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class DiscordController extends Controller
{
    /**
     * Send the visitor to Discord to authorise.
     */
    public function redirect()
    {
        return Socialite::driver('discord')
            ->redirectUrl($this->callbackUrl())
            ->scopes(['identify', 'email'])
            ->redirect();
    }

    /**
     * The absolute callback URL, matching the one registered in the Discord app.
     * Falls back to the named route (based on APP_URL) when no override is set.
     */
    private function callbackUrl(): string
    {
        return config('services.discord.redirect') ?: route('discord.callback');
    }

    /** Link a proven Discord account to a member, and move the role along. */
    private function link(User $user, string $discordId): string
    {
        $discord = app(DiscordApiService::class);

        if (! $user->isApproved() || ! $user->hasVerifiedEmail()) {
            return 'Je hebt geen toegang meer.';
        }

        if (User::where('discord_id', $discordId)->whereKeyNot($user->id)->exists()) {
            return 'Deze Discord hoort al bij een ander account.';
        }

        $old = (string) $user->discord_id;

        // The old account may not keep the role, or it would outlive this link.
        if ($old !== $discordId && DiscordApiService::isUserId($old) && ! $discord->removeMemberRole($old)) {
            return 'Discord reageert niet. Probeer het later opnieuw.';
        }

        $user->forceFill(['discord_id' => $discordId])->save();
        $discord->addMemberRole($discordId);

        return 'Je Discord is gekoppeld.';
    }

    /**
     * Handle the callback from Discord: link or create the account, then log in.
     */
    public function callback()
    {
        try {
            $discordUser = Socialite::driver('discord')
                ->redirectUrl($this->callbackUrl())
                ->user();
        } catch (\Throwable $e) {
            return redirect()->route('login')->withErrors([
                'email' => 'Inloggen via Discord is mislukt. Probeer het opnieuw.',
            ]);
        }

        $discordId = (string) $discordUser->getId();

        // Already inside: this is someone linking their Discord on the profile.
        if (Auth::user()?->isApproved() && Auth::user()->hasVerifiedEmail()) {
            return redirect()->route('profile.show')->with('discord', rescue(
                fn () => Auth::user()->oneDiscordChangeAtATime(fn () => $this->link(Auth::user(), $discordId)),
                'Koppelen is niet gelukt. Probeer het later opnieuw.',
            ));
        }

        $email = $discordUser->getEmail();
        // Discord tells us whether the account's e-mail is verified. We only ever
        // trust the e-mail when it is, otherwise an attacker could register a
        // Discord account on someone else's e-mail and hijack their site account.
        $emailVerified = (bool) ($discordUser->user['verified'] ?? false);

        // 1. Strong match: an account already linked to this exact Discord id.
        $user = User::where('discord_id', $discordId)->first();

        // 2. Link an existing account by e-mail ONLY when Discord verified it,
        //    and never take over an account already tied to another Discord.
        if (! $user && $email && $emailVerified) {
            $candidate = User::where('email', $email)->first();

            if ($candidate && $candidate->discord_id && $candidate->discord_id !== $discordId) {
                return redirect()->route('login')->withErrors([
                    'email' => 'Dit account is al aan een andere Discord gekoppeld.',
                ]);
            }

            $user = $candidate;
        }

        $completed = false; // true when this login turned it into a real request

        if ($user) {
            // Nobody ever proved to own this e-mail, so whoever chose the
            // password may be someone else. Shut that way in before linking.
            if (! $user->discord_id && ! $user->hasVerifiedEmail()) {
                $user->forceFill(['password' => bcrypt(Str::random(40)), 'remember_token' => null]);
                DB::table('sessions')->where('user_id', $user->id)->delete();
                $completed = true;
            }

            $user->forceFill([
                'discord_id' => $discordId,
                'email_verified_at' => $user->email_verified_at ?? now(),
            ])->save();
        } else {
            // New account. Only store the Discord e-mail when it is verified;
            // otherwise use a non-colliding placeholder so we can never occupy
            // (and later hand over) an e-mail the visitor has not proven they own.
            $safeEmail = ($email && $emailVerified) ? $email : $discordId.'@discord.local';

            $user = (new User())->forceFill([
                'name' => $discordUser->getNickname() ?: $discordUser->getName() ?: 'Speler',
                'email' => $safeEmail,
                'password' => bcrypt(Str::random(40)),
                'discord_id' => $discordId,
                'email_verified_at' => now(),
            ]);
            $user->save();
            $completed = true;
        }

        if ($completed) {
            $user->askForApproval();
        }

        Auth::login($user, remember: true);

        if (! $user->isApproved()) {
            return redirect()->route('approval.wait');
        }

        // Grant the MBLAN member role on the Discord server (no-op if not configured).
        app(DiscordApiService::class)->addMemberRole($discordId);

        return redirect()->intended(RouteServiceProvider::HOME);
    }
}
