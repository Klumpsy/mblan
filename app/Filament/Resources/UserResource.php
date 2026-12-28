<?php

namespace App\Filament\Resources;

use App\Filament\Resources\UserResource\Pages;
use App\Filament\Resources\UserResource\RelationManagers;
use App\Models\User;
use Filament\Actions\Action;
use Filament\Actions\DeleteAction;
use Filament\Notifications\Notification;
use Filament\Forms;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Select;
use Filament\Schemas\Schema;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\SoftDeletingScope;
use Illuminate\Support\Facades\Hash;

class UserResource extends Resource
{
    protected static ?string $model = User::class;

    protected static string | \BackedEnum | null $navigationIcon = 'heroicon-o-user-circle';

    protected static string | \UnitEnum | null $navigationGroup = 'Beheer';

    /** How many people are waiting, next to the menu item. */
    public static function getNavigationBadge(): ?string
    {
        return (string) (User::waiting()->whereNotNull('email_verified_at')->count() ?: '');
    }

    public static function getNavigationBadgeColor(): string|array|null
    {
        return 'warning';
    }

    public static function form(Schema $form): Schema
    {
        return $form
            ->schema([
                TextInput::make('name')
                    ->required()
                    ->maxLength(255),

                TextInput::make('email')
                    ->email()
                    ->required()
                    ->unique(ignoreRecord: true)
                    ->maxLength(255),

                TextInput::make('password')
                    ->password()
                    ->required(fn($livewire) => ! $livewire->record)
                    ->minLength(8)
                    ->dehydrated(fn($state) => filled($state))
                    ->dehydrateStateUsing(fn($state) => Hash::make($state)),

                Select::make('role')
                    ->options([
                        'user' => 'User',
                        'admin' => 'Admin',
                    ])
                    ->default('user')
                    ->required(),

                TextInput::make('beer_count')
                    ->label('Biertjes')
                    ->helperText('Aantal gedronken biertjes (bijstelbaar).')
                    ->numeric()
                    ->minValue(0)
                    ->default(0)
                    ->required(),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')
                    ->label('Naam')
                    ->limit(30)
                    ->tooltip(fn (User $record) => $record->name)
                    ->searchable(),
                TextColumn::make('email')
                    ->label('E-mail')
                    ->description(fn (User $record) => $record->hasVerifiedEmail() ? null : 'Nog niet bevestigd')
                    ->searchable(),
                TextColumn::make('discord_id')
                    ->label('Discord')
                    ->formatStateUsing(fn () => 'Gekoppeld')
                    ->placeholder('Nee'),
                TextColumn::make('created_at')
                    ->label('Aangemeld op')
                    ->dateTime('d-m-Y H:i')
                    ->sortable(),
                TextColumn::make("role"),
                TextColumn::make('beer_count')
                    ->label('Biertjes')
                    ->sortable(),
            ])
            ->filters([
                //
            ])
            ->actions([
                Action::make('approve')
                    ->label('Goedkeuren')
                    ->icon('heroicon-o-check')
                    ->color('success')
                    ->button()
                    ->visible(fn (User $record) => ! $record->isApproved() && $record->hasVerifiedEmail())
                    ->action(fn (User $record) => $record->approve())
                    ->successNotificationTitle('Toegelaten')
                    ->after(fn (Action $action) => $action->success()),
                DeleteAction::make('reject')
                    ->label('Afwijzen')
                    ->visible(fn (User $record) => ! $record->isApproved())
                    ->modalHeading('Aanmelding afwijzen')
                    ->modalDescription('Het account wordt verwijderd.'),
                Action::make('revoke')
                    ->label('Toegang intrekken')
                    ->icon('heroicon-o-no-symbol')
                    ->color('gray')
                    ->requiresConfirmation()
                    ->modalDescription('Deze persoon komt er niet meer in tot je opnieuw goedkeurt. Scores en foto\'s blijven bewaard.')
                    ->visible(fn (User $record) => $record->isApproved() && ! $record->isAdmin())
                    ->action(function (User $record) {
                        if (! $record->revokeApproval()) {
                            Notification::make()
                                ->title('Van de site af, maar niet van Discord')
                                ->body('De Discord-rol kon niet worden weggehaald. Doe dat zelf in Discord.')
                                ->danger()
                                ->persistent()
                                ->send();
                        }
                    }),
                \Filament\Actions\EditAction::make(),
            ])
            ->bulkActions([
                \Filament\Actions\BulkActionGroup::make([
                    \Filament\Actions\DeleteBulkAction::make(),
                ]),
            ]);
    }

    public static function getRelations(): array
    {
        return [
            //
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListUsers::route('/'),
            'create' => Pages\CreateUser::route('/create'),
            'edit' => Pages\EditUser::route('/{record}/edit'),
        ];
    }
}
