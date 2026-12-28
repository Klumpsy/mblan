<?php

namespace App\Notifications;

use App\Filament\Resources\UserResource;
use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Tells the admins that someone is waiting at the door. */
class ApprovalRequested extends Notification
{
    public function __construct(public User $applicant) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        // The name is typed by a stranger, so it goes in without mark-up or links.
        $name = trim(preg_replace('/[^\pL\pN ._-]+/u', ' ', $this->applicant->name)) ?: 'Onbekend';

        return (new MailMessage)
            ->subject('Nieuwe aanmelding wacht op goedkeuring')
            ->greeting('Er staat iemand voor de deur')
            ->line('Naam: '.str_replace('.', ' ', $name))
            ->line('Aangemeld via: '.($this->applicant->discord_id ? 'Discord' : 'e-mail'))
            ->line('Zolang je niets doet, komt deze persoon niet binnen.')
            ->action('Bekijk de aanmelding', UserResource::getUrl('index', panel: 'admin'))
            ->salutation('MBLAN');
    }
}
