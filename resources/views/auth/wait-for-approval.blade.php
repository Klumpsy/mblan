<x-guest-layout>
    <x-authentication-card>
        <x-slot name="logo">
            <x-authentication-card-logo />
        </x-slot>

        <div class="text-center">
            <x-arti class="mx-auto mb-4 w-28" />
            <h1 class="font-display text-2xl font-bold text-white">Nog even wachten</h1>
            <p class="mt-3 text-sm text-forge-steel/80">
                Hoi {{ auth()->user()->name }}, je aanmelding is binnen. De organisatie bekijkt wie je bent en laat je daarna naar binnen.
                @unless (str_ends_with(auth()->user()->email, '@discord.local'))
                    Je krijgt een mail zodra het zover is.
                @endunless
            </p>

            <a href="{{ route('home') }}" class="btn-wood clip-corner mt-6 block w-full text-center text-sm">Terug naar de schuur</a>

            <form method="POST" action="{{ route('logout') }}" class="mt-4">
                @csrf
                <button type="submit" class="text-sm text-forge-steel/70 transition hover:text-primary-300">Uitloggen</button>
            </form>
        </div>
    </x-authentication-card>
</x-guest-layout>
