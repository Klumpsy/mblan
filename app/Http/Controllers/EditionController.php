<?php

namespace App\Http\Controllers;

use App\Models\Edition;
use Illuminate\Http\RedirectResponse;

/**
 * Everything about an edition is inside its barn. These addresses only keep old
 * links working: the list goes to the yard, an edition straight into its barn.
 */
class EditionController extends Controller
{
    public function index(): RedirectResponse
    {
        return redirect()->route('home');
    }

    public function show(Edition $edition): RedirectResponse
    {
        return redirect()->route('home', ['binnen' => 1, 'editie' => $edition->slug]);
    }
}
