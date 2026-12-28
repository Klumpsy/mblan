<?php

namespace App\Filament\Resources;

use App\Filament\Resources\TrophyResource\Pages;
use App\Models\Edition;
use App\Models\Trophy;
use Filament\Actions\DeleteAction;
use Filament\Actions\EditAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;

class TrophyResource extends Resource
{
    protected static ?string $model = Trophy::class;

    protected static string | \BackedEnum | null $navigationIcon = 'heroicon-o-trophy';

    protected static string | \UnitEnum | null $navigationGroup = 'Archief';

    protected static ?string $navigationLabel = 'Prijzenkast';

    protected static ?string $modelLabel = 'prijs';

    protected static ?string $pluralModelLabel = 'prijzen';

    public static function form(Schema $form): Schema
    {
        return $form->schema([
            Section::make([
                Select::make('edition_id')
                    ->label('Editie')
                    ->relationship('edition', 'name')
                    ->default(fn () => Edition::current()?->id)
                    ->required(),
                TextInput::make('title')
                    ->label('Prijs')
                    ->helperText('Winnaars van afgeronde toernooien staan vanzelf in de kast. Voeg hier alleen toe wat de site niet weet.')
                    ->required()
                    ->maxLength(255),
                Select::make('tournament_id')
                    ->label('Vervangt de prijs van toernooi')
                    ->relationship('tournament', 'name')
                    ->searchable()
                    ->preload(),
                Select::make('user_id')
                    ->label('Winnaar met account')
                    ->relationship('user', 'name')
                    ->searchable()
                    ->preload(),
                TextInput::make('winner_name')
                    ->label('Winnaar zonder account, of teamnaam')
                    ->helperText('Gaat voor op het account hierboven.')
                    ->maxLength(255),
                TextInput::make('result')->label('Uitslag')->maxLength(255),
                Select::make('shape')->label('Vorm')->options(Trophy::SHAPES)->default('cup')->required(),
                Select::make('tier')->label('Kleur')->options(Trophy::TIERS)->default('gold')->required(),
                TextInput::make('sort')->label('Volgorde op de plank')->numeric()->minValue(0)->default(0)->required()
                    ->helperText('De eerste vier staan als beker in de schuur.'),
            ])->columns(2)->columnSpanFull(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('edition.name')->label('Editie')->sortable(),
                TextColumn::make('title')->label('Prijs')->searchable(),
                TextColumn::make('winner')->label('Winnaar')->state(fn (Trophy $record) => $record->winner_name ?: $record->user?->name)->placeholder('-'),
                TextColumn::make('shape')->label('Vorm')->formatStateUsing(fn (string $state) => Trophy::SHAPES[$state] ?? $state),
                TextColumn::make('tier')->label('Kleur')->formatStateUsing(fn (string $state) => Trophy::TIERS[$state] ?? $state),
            ])
            ->filters([SelectFilter::make('edition_id')->label('Editie')->relationship('edition', 'name')])
            ->defaultSort('edition_id', 'desc')
            ->recordActions([EditAction::make(), DeleteAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListTrophies::route('/'),
            'create' => Pages\CreateTrophy::route('/create'),
            'edit' => Pages\EditTrophy::route('/{record}/edit'),
        ];
    }
}
