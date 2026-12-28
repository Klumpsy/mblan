<?php

namespace App\Http\Controllers;

use App\Models\Edition;
use Illuminate\View\View;

/** Serves the game that belongs to an edition; without one, the active edition's. */
class EditionGameController extends Controller
{
    public function __invoke(?Edition $edition = null): View
    {
        if ($edition?->exists) {
            abort_unless($edition->game, 404);
        } else {
            $edition = Edition::current();
        }

        if ($edition?->game === 'maze') {
            return view('spel-doolhof', [
                'edition' => $edition,
                'maze' => json_decode(file_get_contents(public_path('images/farm/maze.json')), true),
            ]);
        }

        return view('spel', ['edition' => $edition]);
    }
}
