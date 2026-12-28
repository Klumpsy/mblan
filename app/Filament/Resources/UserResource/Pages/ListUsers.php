<?php

namespace App\Filament\Resources\UserResource\Pages;

use App\Filament\Resources\UserResource;
use App\Models\User;
use Filament\Actions;
use Filament\Resources\Pages\ListRecords;
use Filament\Schemas\Components\Tabs\Tab;
use Illuminate\Database\Eloquent\Builder;

class ListUsers extends ListRecords
{
    protected static string $resource = UserResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Actions\CreateAction::make(),
        ];
    }

    public function getTabs(): array
    {
        return [
            'wachten' => Tab::make('Wacht op goedkeuring')
                ->badge(UserResource::getNavigationBadge())
                ->badgeColor('warning')
                ->modifyQueryUsing(fn (Builder $query) => $query->waiting()),
            'binnen' => Tab::make('Toegelaten')
                ->modifyQueryUsing(fn (Builder $query) => $query->approved()),
        ];
    }

    public function getDefaultActiveTab(): string|int|null
    {
        return User::waiting()->exists() ? 'wachten' : 'binnen';
    }
}
