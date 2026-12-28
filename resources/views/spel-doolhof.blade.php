<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
    <meta name="description" content="{{ $edition->name }}. High tech in een houten schuur, de Martin en Bart LAN party.">

    <title>{{ $edition->name }}</title>

    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=big-shoulders-display:800,900|chakra-petch:400,500,600,700|figtree:400,500,600,700,900|michroma:400|racing-sans-one:400&display=swap" rel="stylesheet" />


    @vite(['resources/css/app.css', 'resources/js/app.js'])
    <x-edition-theme :edition="$edition" />
    @livewireStyles
</head>

@php
    $cols = $maze['cols'] ?? 25;
    $rows = $maze['rows'] ?? 15;
    [$brandBase, $brandAccent] = $edition->brand();
@endphp

<body class="font-sans antialiased bg-forge-black text-forge-steel overflow-hidden overscroll-none">
    <main
        x-data="barnGame(@js($maze ?? []), {
            url: '{{ route('game.sync') }}',
            csrf: '{{ csrf_token() }}',
            authenticated: @js(auth()->check()),
        })"
        x-init="@if ($errors->any()) open = true @endif"
        class="relative flex min-h-dvh items-center justify-center overflow-hidden select-none"
    >
        {{-- viewport ambiance behind the stage --}}
        <div class="pointer-events-none fixed inset-0" aria-hidden="true">
            <div class="absolute inset-0 bg-gradient-to-b from-[#0a140f] via-forge-black to-[#060b09]"></div>
            <div class="absolute inset-0 bg-grid opacity-[0.08]"></div>
        </div>

        {{-- ===== STAGE: fixed aspect so the map & collision grid align 1:1 ===== --}}
        <div x-ref="map" @click="walkTo($event)"
            class="stage relative overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.6)]"
            style="aspect-ratio: {{ $cols }} / {{ $rows }}; width: min(100vw, calc(100svh * {{ $cols }} / {{ $rows }})); max-height: 100svh; touch-action: none; cursor: pointer;">

            <img src="{{ asset('images/game/hd/backdrop.webp') }}" alt=""
                class="absolute inset-0 h-full w-full object-cover" />

            {{-- light green tint  --}}
            <div class="pointer-events-none absolute inset-0 bg-primary-500/5 mix-blend-overlay"></div>
            <div class="pointer-events-none absolute inset-0" style="box-shadow: inset 0 0 120px 20px rgba(4,10,7,0.4);"></div>
            <div class="pointer-events-none absolute h-[45%] w-[45%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-500/12 blur-[60px]" :style="'left:'+goal.x+'%; top:'+goal.y+'%;'"></div>
            <x-forge.embers class="opacity-45" />

            {{-- barn (goal) --}}
            <div class="pointer-events-none absolute z-10" :style="'left:'+goal.x+'%; top:'+goal.y+'%; width:15%; transform: translate(-50%,-58%);'">
                <div class="relative" style="filter: drop-shadow(0 0 16px rgb(var(--c-primary-500)/0.4));">
                    <img src="{{ asset('images/game/hd/barn.webp') }}" alt="Schuur" class="w-full" />
                </div>
            </div>

            {{-- bones (lure Arti onto one to distract her) --}}
            <template x-for="(b, i) in bones" :key="i">
                <img src="{{ asset('images/game/hd/bone.webp') }}" alt="Bot"
                    class="pointer-events-none absolute z-[8]"
                    :style="'left:' + b.x + '%; top:' + b.y + '%; width:2.6%; transform: translate(-50%,-50%); filter: drop-shadow(0 0 5px rgb(255 255 255 / 0.5));'" />
            </template>

            {{-- hidden axe --}}
            <img src="{{ asset('images/game/hd/axe.webp') }}" alt="Bijl" x-show="!hasAxe"
                class="pointer-events-none absolute z-[8] animate-glow-pulse"
                :style="'left:'+axe.x+'%; top:'+axe.y+'%; width:3%; transform: translate(-50%,-55%); filter: drop-shadow(0 0 6px rgb(var(--c-primary-400)/0.9));'" />

            {{-- choppable gate tree -> stump --}}
            <div class="pointer-events-none absolute z-[9]" :style="'left:'+centerX(gate.c)+'%; top:'+centerY(gate.r)+'%; width:6%; transform: translate(-50%,-60%);'">
                <img x-show="!chopped" src="{{ asset('images/game/hd/tree.webp') }}" alt="Boom" class="w-full"
                    :style="hasAxe ? 'filter: drop-shadow(0 0 8px rgb(var(--c-primary-400)));' : ''" />
                <img x-show="chopped" x-cloak src="{{ asset('images/game/hd/stump.webp') }}" alt="Stronk" class="w-[65%]" />
            </div>

            {{-- trees Arti plants in farmer mode (block you unless you have the axe) --}}
            <template x-for="(t, i) in planted" :key="'pt' + i">
                <img src="{{ asset('images/game/hd/tree.webp') }}" alt="" aria-hidden="true"
                    class="pointer-events-none absolute z-[9]"
                    :style="'left:' + centerX(t.c) + '%; top:' + centerY(t.r) + '%; width:5%; transform: translate(-50%,-60%);' + (hasAxe ? 'opacity:.55;' : '')" />
            </template>

            {{-- teleport poof --}}
            <template x-if="arti.teleFx > 0">
                <div class="walk-target z-[18]" :style="'left:' + arti.x + '%; top:' + arti.y + '%'"></div>
            </template>

            {{-- Arti --}}
            <div class="pointer-events-none absolute z-[19]"
                :style="'left:'+arti.x+'%; top:'+arti.y+'%; width: calc(6% * '+arti.scale+'); transform: translate(-50%,-88%);' + (arti.ghost ? 'opacity:.5;' : '')">
                <span class="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-[10px] font-semibold md:text-xs text-primary-200" style="text-shadow:0 0 6px rgb(var(--c-primary-500)/0.9);">Arti</span>
                <img :src="wizard ? '{{ asset('images/game/hd/arti_wizard.webp') }}' : (arti.ability === 'farmer' ? '{{ asset('images/game/hd/arti_farmer.webp') }}' : '{{ asset('images/game/hd/arti.webp') }}')"
                    alt="Arti" class="w-full" style="animation: sprite-bob 0.42s ease-in-out infinite;" :style="'scale:'+arti.dir+' 1;'" />
            </div>

            {{-- click-to-walk marker --}}
            <template x-if="tx !== null && !done">
                <div class="walk-target z-[11]" :style="'left:'+tx+'%; top:'+ty+'%'"></div>
            </template>

            {{-- player --}}
            <div class="player absolute z-20" :class="{ 'is-moving': moving }"
                :style="'left:'+px+'%; top:'+py+'%; width:5%; transform: translate(-50%,-92%);' + (caught ? 'opacity:.4;' : '')">
                <img src="{{ asset('images/game/hd/farmer.webp') }}" alt="Speler" class="w-full"
                    :style="'scale:'+facing+' 1;'" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.5));" />
            </div>
        </div>

        {{-- ===== viewport-fixed UI ===== --}}
        {{-- wordmark --}}
        <div class="pointer-events-none absolute left-1/2 top-3 z-30 flex -translate-x-1/2 flex-col items-center px-4 text-center">
            <div class="frame-wood hidden px-4 py-2 sm:inline-block [transform:skewX(-5deg)]">
                <h1 class="flex items-baseline justify-center font-display font-bold leading-none tracking-tight">
                    <span class="bg-gradient-to-b from-white via-[#e7edeb] to-[#7f8f89] bg-clip-text text-transparent text-[clamp(1.6rem,6vw,3.5rem)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">{{ $brandBase }}</span>
                    @if ($brandAccent !== '')
                        <span class="bg-gradient-to-b from-primary-200 via-primary-400 to-primary-600 bg-clip-text text-transparent text-[clamp(1.6rem,6vw,3.5rem)]">{{ $brandAccent }}</span>
                    @endif
                </h1>
            </div>
            <div x-data="{ hint: true }" x-init="setTimeout(() => hint = false, 6000)" x-show="hint" x-transition.opacity.duration.600ms
                class="hud mt-44 w-max max-w-[88vw] sm:mt-4">
                <p class="font-sans font-semibold text-sm text-white/90">Bereik de schuur, maar pas op voor Arti</p>
                <p class="mt-1 font-sans font-semibold text-sm text-white/55">Lok Arti naar een bot om langs haar te komen</p>
            </div>
        </div>

        {{-- caught HUD --}}
        <div class="pointer-events-none absolute left-3 top-3 z-30 flex flex-col gap-1">
            <span class="hud px-2 py-1 font-sans font-semibold text-sm text-primary-200">
                Gepakt: <span x-text="caughtCount"></span>
            </span>
            <span class="hud px-2 py-1 font-sans font-semibold text-sm text-forge-steel">
                Tijd: <span x-text="clock"></span>
            </span>
            <button type="button" @click.stop="restartGame()"
                class="pointer-events-auto hud px-2 py-1 text-left font-sans font-semibold text-sm text-forge-steel/70 hover:text-primary-200">
                Opnieuw
            </button>
        </div>

        {{-- login (wooden) --}}
        @guest
        <a href="{{ route('login') }}" @click.prevent.stop="open = true"
            class="btn-wood clip-corner absolute right-3 top-3 z-30 !px-3 !py-2 text-sm">Inloggen</a>
        @endguest

        {{-- notice --}}
        <div x-show="notice" x-cloak x-transition class="pointer-events-none absolute inset-x-0 top-[26%] z-30 px-6 text-center max-sm:top-[66%]">
            <span class="inline-block hud px-3 py-1.5 font-sans font-semibold text-sm text-primary-200" x-text="notice" style="text-shadow:0 0 8px rgb(var(--c-primary-400)/0.9);"></span>
        </div>

        {{-- caught flash --}}
        <div x-show="caught" x-cloak x-transition.opacity class="caught-flash"></div>
        <div x-show="caught" x-cloak class="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
            <span class="font-sans font-semibold text-sm text-white" style="text-shadow:0 0 12px rgb(200 50 40);">Arti pakte je!</span>
        </div>

        {{-- mobile D-pad --}}
        <div class="absolute bottom-4 right-4 z-30 grid grid-cols-3 gap-1 opacity-80 md:opacity-40" style="width: 132px;">
            @php
                $dbtn = 'btn-wood flex h-10 w-10 items-center justify-center !p-0 text-sm select-none';
            @endphp
            <span></span>
            <button class="{{ $dbtn }}" @pointerdown.prevent="press('arrowup',true)" @pointerup="press('arrowup',false)" @pointerleave="press('arrowup',false)" @pointercancel="press('arrowup',false)">&#9650;</button>
            <span></span>
            <button class="{{ $dbtn }}" @pointerdown.prevent="press('arrowleft',true)" @pointerup="press('arrowleft',false)" @pointerleave="press('arrowleft',false)" @pointercancel="press('arrowleft',false)">&#9664;</button>
            <button class="{{ $dbtn }}" @pointerdown.prevent="press('arrowdown',true)" @pointerup="press('arrowdown',false)" @pointerleave="press('arrowdown',false)" @pointercancel="press('arrowdown',false)">&#9660;</button>
            <button class="{{ $dbtn }}" @pointerdown.prevent="press('arrowright',true)" @pointerup="press('arrowright',false)" @pointerleave="press('arrowright',false)" @pointercancel="press('arrowright',false)">&#9654;</button>
        </div>

        {{-- ===== Login modal ===== --}}
        <div x-show="open" x-cloak x-transition.opacity class="fixed inset-0 z-50 flex items-center justify-center p-6">
            <div class="absolute inset-0 bg-forge-black/40" @click="closeModal()"></div>
            <div x-show="open" x-transition class="frame-wood relative w-full max-w-md p-8">
                <button type="button" @click="closeModal()" class="absolute right-3 top-3 font-sans font-semibold text-sm text-forge-steel/60 hover:text-primary-300">X</button>
                <div class="mb-1 font-sans font-semibold text-sm text-primary-400">De schuur is open</div>
                <h2 class="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-white">Welkom bij {{ $brandBase }}@if ($brandAccent !== '')<span class="text-primary-400">{{ $brandAccent }}</span>@endif</h2>
                <p class="mb-6 font-sans font-semibold text-sm text-forge-steel/60"
                    x-text="'Arti pakte je ' + caughtCount + 'x' + (timeMs > 0 ? '  ·  tijd ' + formatTime(timeMs) : '')"></p>

                <button type="button" x-show="done" @click="restartGame()"
                    class="btn-wood clip-corner mb-4 w-full text-xs">Opnieuw spelen</button>

                @auth
                    <a href="{{ route('home', ['binnen' => 1]) }}" class="btn-wood clip-corner w-full text-xs">Betreed De Schuur</a>
                @else
                    <div x-data="{ showEmail: {{ $errors->any() ? 'true' : 'false' }} }">
                        {{-- Primary: log in with Discord --}}
                        <a href="{{ route('discord.redirect') }}" class="btn-wood clip-corner block w-full text-center text-xs">Login met Discord</a>

                        <button type="button" @click="showEmail = !showEmail"
                            class="mt-4 w-full text-center font-sans font-semibold text-sm text-forge-steel/50 hover:text-primary-300">
                            <span x-show="!showEmail">Inloggen met e-mail</span>
                            <span x-show="showEmail" x-cloak>Verberg e-mail login</span>
                        </button>

                        {{-- Fallback: e-mail + wachtwoord (o.a. voor beheerders) --}}
                        <div x-show="showEmail" x-cloak x-transition class="mt-4 border-t border-primary-500/15 pt-4">
                            <form method="POST" action="{{ route('login') }}" class="space-y-4">
                                @csrf
                                <x-validation-errors />
                                <div>
                                    <x-label for="email" value="E-mail" />
                                    <x-input id="email" class="mt-1 block w-full" type="email" name="email" :value="old('email')" required />
                                </div>
                                <div>
                                    <x-label for="password" value="Wachtwoord" />
                                    <x-input id="password" class="mt-1 block w-full" type="password" name="password" required autocomplete="current-password" />
                                </div>
                                <label class="flex items-center">
                                    <x-checkbox name="remember" />
                                    <span class="ms-2 text-sm text-forge-steel/70">Onthoud mij</span>
                                </label>
                                <button type="submit" class="btn-wood clip-corner w-full text-xs">Inloggen</button>
                            </form>
                            <div class="mt-6 flex items-center justify-between font-sans font-semibold text-sm">
                                @if (Route::has('password.request'))
                                    <a href="{{ route('password.request') }}" class="text-forge-steel/60 hover:text-primary-300">Wachtwoord?</a>
                                @endif
                                @if (Route::has('register'))
                                    <a href="{{ route('register') }}" class="text-primary-300 hover:text-primary-200">Registreren</a>
                                @endif
                            </div>
                        </div>
                    </div>
                @endauth
            </div>
        </div>
    </main>

    @livewireScripts
</body>

</html>
