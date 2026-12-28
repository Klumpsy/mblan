<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ config('app.name', 'MBLAN') }}</title>

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=big-shoulders-display:800,900|chakra-petch:400,500,600,700|figtree:400,500,600,700,900|michroma:400|racing-sans-one:400&display=swap" rel="stylesheet" />

    <!-- Scripts -->
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    <x-edition-theme />

    <!-- Styles -->
    @livewireStyles
</head>

<body>
    <div class="font-sans bg-forge-black text-forge-steel antialiased">
        {{ $slot }}
    </div>

    @livewireScripts
</body>

</html>
