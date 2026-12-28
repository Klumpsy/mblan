@php
    use App\Support\TimeScore;

    $time = fn ($date) => $date?->format('H:i') ?? '';
    $menu = ['programma' => 'Programma', 'toernooien' => 'Toernooien', 'spel' => 'Editiespel', 'fotos' => "Foto's", 'pizza' => 'Pizza', 'ranglijst' => 'Ranglijst', 'prijzen' => 'Prijzenkast', 'nieuws' => 'Nieuws'];
    $games = ['maze' => 'Het doolhof van Arti', 'space' => 'Arti in Space'];
    $result = fn ($r, $game) => $game === 'space' ? $r->score.' punten' : $r->catches.'x gepakt'.($r->time_ms ? ', '.TimeScore::format($r->time_ms) : '');

    // What the 3D scene needs. For guests the feed already holds no names or photos.
    $scene = $feeds->map(function ($f) use ($time, $member) {
        $e = $f['edition'];
        $played = $f['tournaments']->last(fn ($t) => $t['podium']->isNotEmpty());
        $lead = $f['now'] ?? $f['next']->first();

        return [
            'key' => $e->id, 'year' => $e->year, 'name' => $e->name,
            'scene' => $f['world']['scene'], 'own' => config("worlds.{$e->slug}") !== null,
            'a' => $f['world']['a'], 'b' => $f['world']['b'],
            'css' => ['--a' => $f['world']['a'], '--b' => $f['world']['b'], '--bg' => $f['world']['bg'], '--ink' => $f['world']['ink'], '--disp' => $f['world']['font'].', sans-serif',
                '--still' => "url('".asset("images/barn/{$f['world']['scene']}.webp")."')", '--still-in' => $member ? "url('".asset('images/barn/binnen.webp')."')" : 'none'],
            'wall' => $e->is_active ? ['Naar de tijdlijn', route('timeline')] : ['Naar de terugblik', route('editions.show', $e)],
            'shelf' => $f['shelf'],
            'photos' => $f['photos']->take(10)->map(fn ($p) => route('photos.thumb', $p))->values(),
            'gallery' => $f['photos']->map(fn ($p) => ['id' => $p->id, 'small' => route('photos.thumb', $p), 'big' => asset('storage/'.$p->image), 'text' => $p->story])->values(),
            'board' => $played ? ['title' => $played['name'], 'rows' => $played['podium']] : null,
            'screen' => $lead ? [
                'label' => $f['now'] ? 'Nu bezig' : 'Straks',
                'title' => $lead->name,
                'next' => $f['next']->reject(fn ($i) => $i === $lead)->take(3)->map(fn ($i) => $time($i->start).'  '.$i->name)->values(),
            ] : null,
        ];
    })->values();
@endphp
<!DOCTYPE html>
<html lang="nl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="{{ $current?->name ?? 'MBLAN' }}, de LAN-party van Martin en Bart in een echte schuur.">
    <title>{{ $current?->name ?? 'MBLAN' }}</title>
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=big-shoulders-display:800,900|chakra-petch:600,700|figtree:400,500,600,700,900|michroma:400|racing-sans-one:400&display=swap" rel="stylesheet">
    @vite(['resources/css/barn.css', 'resources/js/barn/index.js'])
</head>
<body data-mode="out" data-member="{{ $member ? 1 : 0 }}" data-login="{{ $errors->any() ? 1 : 0 }}"
      style="@foreach ($scene->first()['css'] ?? ['--a' => '#21ccd6', '--b' => '#8d5bff', '--bg' => '#04141e', '--ink' => '#021316', '--disp' => 'Michroma, sans-serif'] as $k => $v){{ $k }}:{{ $v }};@endforeach">
<main class="hero">
    <div id="scene" aria-hidden="true"></div>
    <canvas id="snap" aria-hidden="true"></canvas>
    <p class="wait">De schuur gaat open...</p>
    <div id="spots"></div>
    <button type="button" id="arti" aria-label="Aai Arti"><span class="says" aria-hidden="true">Woef!</span></button>

    <div class="top">
        @auth
            <a href="{{ route('profile.show') }}">{{ auth()->user()->name }}</a>
        @else
            <button type="button" id="login">Inloggen</button>
        @endauth
    </div>

    <div class="copy" id="copy">
        @if ($feeds->isEmpty())
            <h1>MBLAN</h1><p class="line">De volgende editie wordt nog bekendgemaakt.</p>
        @endif
    </div>

    @if ($feeds->isNotEmpty())
        <nav class="years" aria-label="Kies een editie">
            @foreach ($feeds->sortByDesc(fn ($f) => $f['edition']->year) as $f)
                <button type="button" data-y="{{ $f['edition']->id }}" aria-pressed="{{ $f['edition']->is($feeds->first()['edition']) ? 'true' : 'false' }}">{{ $f['edition']->year }}</button>
            @endforeach
        </nav>
    @endif

    <div id="panel" role="dialog" aria-labelledby="pt"><div class="shell cut"><button type="button" class="x" id="px" aria-label="Sluiten">×</button><div class="body cut">
        <h2 id="pt"></h2><div id="pb"></div>
    </div></div></div>

    @if ($member)
    <div id="gal" role="dialog" aria-label="Foto's">
        <header><h2>Foto's</h2><p id="gt"></p><a class="add" id="wall"></a></header>
        <button type="button" class="x" id="gx" aria-label="Sluiten">×</button>
        <div class="scroll"><div class="grid" id="grid"></div></div>
        <div id="one"><img alt="" id="big">
            <button type="button" class="nav p" aria-label="Vorige foto">‹</button><button type="button" class="nav n" aria-label="Volgende foto">›</button>
            <button type="button" class="x" aria-label="Terug naar alle foto's">×</button><span id="cnt"></span></div>
    </div>

    <nav class="bar" id="bar" aria-label="In de schuur">
        <button type="button" class="out">Naar buiten</button>
        @foreach ($menu as $key => $label)<button type="button" data-s="{{ $key }}">{{ $label }}</button>@endforeach
    </nav>
    @endif
</main>

{{-- ===== texts, one set per edition ===== --}}
@foreach ($feeds as $f)
    @php($e = $f['edition'])
    @php($active = $e->is_active)
    @php($recap = route('editions.show', $e))
    <template id="copy-{{ $e->id }}">
        <h1>{{ $e->brand()[0] }}<em>{{ $e->brand()[1] }}</em></h1>
        <p class="line">{{ $e->tagline ? $e->tagline.'. ' : '' }}@if ($e->starts_at){{ $e->starts_at->locale('nl')->isoFormat('D MMMM') }}@if ($e->ends_at) t/m {{ $e->ends_at->locale('nl')->isoFormat('D MMMM YYYY') }}@else {{ $e->starts_at->year }}@endif.@elseif ($active)Datum volgt.@endif</p>
        @if ($active && $e->countdownPhase() === 'upcoming')
            <div class="cd" data-target="{{ $e->starts_at->toIso8601String() }}"></div>
        @elseif ($active && $e->countdownPhase() === 'live')
            <p class="status">{{ $f['now'] ? 'Nu bezig: '.$f['now']->name : 'Nu bezig' }}</p>
        @elseif ($active && $e->countdownPhase() === 'over')
            <p class="status">Bedankt en tot de volgende</p>
        @endif
        @if (auth()->check() && ! $member)
            @if (auth()->user()->hasVerifiedEmail())<a class="go" href="{{ route('approval.wait') }}">Wacht op goedkeuring</a>
            @else<a class="go" href="{{ route('verification.notice') }}">Bevestig je e-mailadres</a>@endif
        @else
            <button type="button" class="go" @if ($member) data-enter @else data-login-open @endif>{{ $active && $e->countdownPhase() !== 'over' ? 'Ik doe mee' : 'Ga naar binnen' }}</button>
        @endif
    </template>

    @if ($member)
    @foreach ($menu as $key => $label)
        @continue($key === 'fotos')
        <template id="p-{{ $e->id }}-{{ $key }}" data-title="{{ $label }}">
            @if ($key === 'programma')
                @forelse ($f['days'] as $day)
                    <h3>{{ $day['name'] }}</h3>
                    @foreach ($day['items'] as $item)<div class="row"><span>{{ $item->name }}</span><span>{{ $time($item->start) }}</span></div>@endforeach
                @empty
                    <p>{{ $active ? 'Het programma volgt.' : 'Van deze editie is nog geen programma ingevoerd.' }}</p>
                @endforelse
                @if ($f['days']->isNotEmpty())<a class="go" href="{{ $active ? route('schedule') : $recap }}">Heel het weekend</a>@endif
                @if ($active)<div class="links"><a href="{{ route('live') }}">Live meekijken</a><a href="{{ config('app.discord_server') }}" target="_blank" rel="noopener">Discord</a></div>@endif
            @elseif ($key === 'toernooien')
                @forelse ($f['tournaments'] as $t)
                    <div class="row"><span>{{ $t['name'] }}</span><span>{{ $t['concluded'] ? ($t['podium']->first()['name'] ?? 'Afgelopen') : 'Open' }}</span></div>
                @empty
                    <p>{{ $active ? 'De toernooien worden nog bekendgemaakt.' : 'Van deze editie zijn nog geen toernooien ingevoerd.' }}</p>
                @endforelse
                @if ($active || $f['tournaments']->isNotEmpty())<a class="go" href="{{ $active ? route('tournaments') : $recap }}">Alle toernooien</a>@endif
            @elseif ($key === 'spel')
                @if ($e->game)
                    <p>{{ $games[$e->game] ?? '' }}.@unless ($active) De uitslag van toen staat vast, nieuwe rondes komen op een eigen lijst.@endunless</p>
                    @if ($member)
                        @forelse ($f['results'] as $r)<div class="row"><span>{{ $loop->iteration }}. {{ $r->user?->name }}</span><span>{{ $result($r, $e->game) }}</span></div>
                        @empty<p>Nog geen scores. De eerste plek ligt voor het oprapen.</p>@endforelse
                        @if ($f['replays']->isNotEmpty())
                            <h3>Later gespeeld</h3>
                            @foreach ($f['replays'] as $r)<div class="row"><span>{{ $loop->iteration }}. {{ $r->user?->name }}</span><span>{{ $result($r, $e->game) }}</span></div>@endforeach
                        @endif
                    @endif
                    <a class="go" href="{{ route('spel', $e) }}">Spelen</a>
                @else
                    <p>Deze editie heeft geen eigen spel.</p>
                @endif
            @elseif ($key === 'pizza')
                @if ($active)<p>Kies je pizza en drinken voor de bestelronde.</p><a class="go" href="{{ route('pizza') }}">Kies je pizza</a>
                @else<p>De oven is uit. Deze editie is al opgegeten.</p>@endif
            @elseif ($key === 'ranglijst')
                @php($done = $f['tournaments']->filter(fn ($t) => $t['podium']->isNotEmpty()))
                @forelse ($done as $t)
                    <h3>{{ $t['name'] }}</h3>
                    @foreach ($t['podium']->take(3) as $p)<div class="row"><span>{{ $p['place'] }}. {{ $p['name'] }}</span><span>{{ $p['score'] }}</span></div>@endforeach
                @empty
                    <p>{{ $active ? 'Er zijn nog geen toernooien afgerond.' : 'Van deze editie zijn nog geen uitslagen ingevoerd.' }}</p>
                @endforelse
                @if ($active || $done->isNotEmpty())<a class="go" href="{{ $active ? route('tournaments') : $recap }}">Hele ranglijst</a>@endif
            @elseif ($key === 'prijzen')
                @foreach ($feeds->sortByDesc(fn ($x) => $x['edition']->year) as $x)
                    <button type="button" class="ed" data-k="{{ $x['edition']->id }}" aria-pressed="false" style="--e:{{ $x['world']['a'] }}"><b>{{ $x['edition']->name }}</b>
                        @forelse ($x['trophies'] as $t)
                            <span class="tr"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v1a4 4 0 0 0 3.4 4M17 5h3v1a4 4 0 0 1-3.4 4M12 14v4M8 20h8M9.5 18h5"/></svg><span>{{ $t['title'] }}<small>{{ collect([$t['winner'], $t['result']])->filter()->join(', ') }}</small></span></span>
                        @empty
                            <span class="tr"><span><small>{{ $x['edition']->is_active ? 'Nog te winnen' : 'Winnaars nog niet ingevoerd' }}</small></span></span>
                        @endforelse
                    </button>
                @endforeach
                <a class="go" href="{{ route('editions.index') }}">Terugblik per editie</a>
            @elseif ($key === 'nieuws')
                @forelse ($f['news'] as $n)<a class="row" href="{{ route('news.show', $n) }}"><span>{{ $n->title }}</span><span>{{ $n->published_at?->format('d-m') }}</span></a>
                @empty<p>Er hangt nog niets op het prikbord.</p>@endforelse
                @if ($active)<a class="go" href="{{ route('news.index') }}">Alle berichten</a>@endif
            @endif
        </template>
    @endforeach
    @endif
@endforeach

@guest
    <template id="p-login" data-title="Welkom in de schuur">
        @if ($errors->any())<p class="err" role="alert">{{ $errors->first() }}</p>@endif
        <p>Log in met Discord, dan staat alles voor je klaar. Ben je nieuw, dan moet de organisatie je eerst goedkeuren. Daarna mag je naar binnen.</p>
        <a class="go" href="{{ route('discord.redirect') }}">Inloggen met Discord</a>
        <details @if ($errors->any()) open @endif>
            <summary>Inloggen met e-mail</summary>
            <form method="POST" action="{{ route('login') }}">
                @csrf
                <label class="field">E-mail<input type="email" name="email" value="{{ old('email') }}" autocomplete="username" required></label>
                <label class="field">Wachtwoord<input type="password" name="password" autocomplete="current-password" required></label>
                <label class="check"><input type="checkbox" name="remember"> Onthoud mij</label>
                <button type="submit" class="go">Inloggen</button>
            </form>
            <div class="links">
                @if (Route::has('password.request'))<a href="{{ route('password.request') }}">Wachtwoord vergeten</a>@endif
                @if (Route::has('register'))<a href="{{ route('register') }}">Account maken</a>@endif
            </div>
        </details>
    </template>
@endguest
<script type="application/json" id="editions">@json($scene, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)</script>
</body>
</html>
