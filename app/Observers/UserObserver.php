<?php

namespace App\Observers;

use App\Models\User;
use Filament\Notifications\Notification;
use Illuminate\Support\Facades\Log;

class UserObserver
{
    /**
     * Handle the User "created" event.
     */
    public function created(User $user): void
    {
        //
    }

    /**
     * Handle the User "updated" event.
     */
    public function updated(User $user): void
    {
        //
    }

    /**
     * Whoever loses the account loses the Discord role with it. Before the
     * delete, because afterwards nobody knows which Discord it was.
     */
    public function deleting(User $user): void
    {
        if ($user->dropDiscordRole()) {
            return;
        }

        Log::warning("Discord role of deleted user {$user->id} ({$user->discord_id}) could not be removed.");

        if (auth()->user()?->isAdmin()) {
            Notification::make()
                ->title("Haal de Discord-rol van {$user->name} zelf weg")
                ->body('Het account is verwijderd, maar Discord werkte niet mee.')
                ->danger()
                ->persistent()
                ->send();
        }
    }

    /**
     * Handle the User "deleted" event.
     */
    public function deleted(User $user): void
    {
        //
    }

    /**
     * Handle the User "restored" event.
     */
    public function restored(User $user): void
    {
        //
    }

    /**
     * Handle the User "force deleted" event.
     */
    public function forceDeleted(User $user): void
    {
        //
    }
}
