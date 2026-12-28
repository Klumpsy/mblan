<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ config('app.name', 'MBLAN') }}</title>
    <link rel="preload" href="{{ asset('images/logo.svg') }}" as="image">
    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=big-shoulders-display:800,900|chakra-petch:400,500,600,700|figtree:400,500,600,700,900|michroma:400|racing-sans-one:400&display=swap" rel="stylesheet" />

    <!-- Scripts -->
    @vite(['resources/css/app.css', 'resources/js/app.js'])

    {{-- Accent colors of the active edition (recap pages override per editie). --}}
    <x-edition-theme />

    <script>
        // Opened on the screen inside the barn: that has its own title and close button.
        if (self !== top) {
            document.documentElement.classList.add('in-barn');
            // Pages of others (Discord login) refuse to load in a frame.
            document.addEventListener('click', (e) => {
                const a = e.target.closest('a[href]');
                if (a && ! a.target && (a.origin !== location.origin || a.pathname.startsWith('/auth/'))) a.target = '_top';
            }, true);
        }
    </script>
    @livewireStyles
</head>

<body class="font-sans antialiased">
    <x-banner />

    {{-- Per-page pixel-farm backdrop, chosen from the current route. --}}
    @php
        $sceneryVariant = match (true) {
            request()->routeIs('news.*') => 'news',
            request()->routeIs('tournaments') => 'tournaments',
            request()->routeIs('timeline') => 'timeline',
            request()->routeIs('profile.*') || request()->is('user/*') => 'profile',
            default => 'default',
        };
    @endphp
    <x-page-scenery :variant="$sceneryVariant" />

    <div class="min-h-dvh text-forge-steel">
        <livewire:navigation-menu />

        <x-flash-message />
        <main>
            {{ $slot }}
        </main>
    </div>

    @stack('modals')

    <x-toast-host />
    <x-arti-uploader />

    {{-- sync the guest-cookie game result onto the account --}}
    <script>
        (function () {
            function c(n) { var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : null; }
            var payload = null;
            var score = c('mblan_score');
            var caught = c('mblan_caught');
            if (score !== null) {
                // De editie-klassieker (space shooter): hoogste score wint.
                payload = { score: parseInt(score, 10) || 0, completed: c('mblan_done') === '1' };
            } else if (caught !== null) {
                // Legacy: het oude maze-spel (stale cookies van voor de wissel).
                payload = {
                    caught: parseInt(caught, 10) || 0,
                    completed: c('mblan_done') === '1',
                    time: parseInt(c('mblan_time') || '0', 10) || 0,
                };
            }
            if (!payload) return;
            fetch('{{ route('game.sync') }}', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': '{{ csrf_token() }}', 'Accept': 'application/json' },
                body: JSON.stringify(payload),
            }).then(function (r) {
                // Opgeslagen: niet op elke pagina opnieuw versturen.
                if (r.ok && payload.completed) document.cookie = 'mblan_done=; path=/; max-age=0; samesite=lax';
            }).catch(function () {});
        })();
    </script>

    @livewireScripts
</body>

</html>
