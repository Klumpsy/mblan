<?php

namespace App\Filament\Resources\UserResource\Pages;

use App\Filament\Resources\UserResource;
use Filament\Actions;
use Filament\Resources\Pages\CreateRecord;

class CreateUser extends CreateRecord
{
    protected static string $resource = UserResource::class;

    /** An admin who makes an account has approved it by doing so. */
    protected function afterCreate(): void
    {
        $this->record->forceFill(['approved_at' => now()])->save();
    }
}
