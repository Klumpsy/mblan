<?php

namespace App\Http\Controllers;

use App\Models\Edition;
use App\Support\BarnFeed;
use Illuminate\Http\Request;
use Illuminate\View\View;

/** The front page: the barn, with every edition's world around it. */
class BarnController extends Controller
{
    public function __invoke(Request $request, BarnFeed $feed): View
    {
        $member = $request->user()?->hasVerifiedEmail() && $request->user()->isApproved();

        // Logging in from here brings you back into the barn, unless you were
        // already on your way to another page.
        if (! $request->user() && ! $request->session()->has('url.intended')) {
            $request->session()->put('url.intended', route('home', ['binnen' => 1]));
        }

        // The local debug bar would sit on top of the menu; this page fills the screen.
        config(['debugbar.inject' => false]);

        $editions = Edition::orderByDesc('is_active')->orderByDesc('year')->get();

        return view('barn', [
            'member' => $member,
            'current' => $editions->firstWhere('is_active', true),
            'feeds' => $editions->map(fn (Edition $edition) => $feed->forEdition($edition, $member)),
        ]);
    }
}
