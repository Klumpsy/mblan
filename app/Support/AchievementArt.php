<?php

namespace App\Support;

use App\Models\Achievement;
use Illuminate\Support\Str;

/**
 * Which 3D object stands for an achievement, and on which shelf it belongs.
 * Automatic ones follow their metric. Hand-made ones are recognised by a word
 * in the name, so a new one in the admin gets a fitting object by itself.
 */
class AchievementArt
{
    private const METRICS = [
        'beer' => ['beer', 'Aan de bar'],
        'photos' => ['camera', "Foto's en reacties"],
        'likes_received' => ['heart', "Foto's en reacties"],
        'reactions_given' => ['chat', "Foto's en reacties"],
        'tournament_signups' => ['ticket', 'Toernooien'],
        'tournaments_played' => ['medal', 'Toernooien'],
        'tournament_podiums' => ['podium', 'Toernooien'],
        'tournaments_won' => ['cup', 'Toernooien'],
        'game_likes' => ['controller', 'Games en Discord'],
        'barn_completed' => ['barn', 'Games en Discord'],
        'discord_linked' => ['robot', 'Games en Discord'],
        'discord_commands' => ['robot', 'Games en Discord'],
        'pizza_orders' => ['pizza', 'Op het terrein'],
        'camping' => ['tent', 'Op het terrein'],
        'barbecue' => ['grill', 'Op het terrein'],
        'tshirt' => ['shirt', 'Op het terrein'],
        'editions_attended' => ['ticket', 'Eregalerij'],
        'signups' => ['ticket', 'Eregalerij'],
    ];

    private const WORDS = [
        'wijn' => ['wine', 'Aan de bar'],
        'bier' => ['beer', 'Aan de bar'],
        'pizza' => ['pizza', 'Op het terrein'],
        'feest' => ['disco', 'Eregalerij'],
        'mvp' => ['crown', 'Eregalerij'],
        'editie' => ['ticket', 'Eregalerij'],
    ];

    /** The shelves, in the order they hang on the wall. */
    public const SHELVES = ['Eregalerij', 'Toernooien', 'Aan de bar', "Foto's en reacties", 'Games en Discord', 'Op het terrein'];

    /** @return array{0: string, 1: string} image url and shelf */
    public static function for(Achievement $achievement): array
    {
        [$object, $shelf] = self::METRICS[$achievement->metric]
            ?? collect(self::WORDS)->first(fn ($_, $word) => Str::contains(Str::lower($achievement->name), $word))
            ?? ['medal', 'Eregalerij'];

        return [asset("images/achievements/{$object}.webp"), $shelf];
    }
}
