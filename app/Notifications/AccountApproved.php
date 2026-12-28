<?php

namespace App\Notifications;

use App\Models\Edition;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Tells someone that the door is open. */
class AccountApproved extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Je mag naar binnen bij '.Edition::currentName())
            ->greeting('Hoi '.$notifiable->name)
            ->line('Je account is goedgekeurd. Je kunt nu inloggen en alles bekijken.')
            ->action('Naar de schuur', route('home', ['binnen' => 1]))
            ->salutation("Tot bij de schuur,\nTeam ".Edition::currentName());
    }
}
