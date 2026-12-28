<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps accounts out until an admin has approved them. Runs on every web
 * request and only lets the listed routes through, so a new page is closed to
 * them by default.
 */
class EnsureApproved
{
    /** What someone who is waiting may still open: all of it is public anyway. */
    private const OPEN = ['home', 'spel', 'approval.wait', 'logout', 'verification.*', 'discord.*'];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->isApproved() || $request->routeIs(...self::OPEN)) {
            return $next($request);
        }

        if ($request->expectsJson() || $request->hasHeader('X-Livewire')) {
            abort(403, 'Je account wacht nog op goedkeuring.');
        }

        return redirect()->route($user->hasVerifiedEmail() ? 'approval.wait' : 'verification.notice');
    }
}
