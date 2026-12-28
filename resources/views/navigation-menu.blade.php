{{-- The menu itself is inside the barn. Here only the way back and your own account. --}}
@php($onProfile = request()->routeIs('profile.show'))
<nav @class(['site-bar', 'on-profile' => $onProfile, 'sticky top-0 z-50 border-b border-primary-500/20 bg-forge-black/85 backdrop-blur']) aria-label="Menu">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <a href="{{ route('home', ['binnen' => 1]) }}" class="to-barn tab inline-flex items-center gap-2 whitespace-nowrap">
            <svg viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 4 6 10l6 6" /></svg>
            <span @class(['max-sm:sr-only' => $onProfile])><span class="max-sm:sr-only">Terug naar de </span><span class="max-sm:capitalize">schuur</span></span>
        </a>

        @if ($onProfile)
            {{-- The page listens to the hash, so these also work as plain links. --}}
            <div class="flex gap-1 sm:gap-2" x-data="{ tab: location.hash === '#instellingen' ? 'instellingen' : 'prijzen' }" @profile-tab.window="tab = $event.detail">
                @foreach (['prijzen' => 'Achievements', 'instellingen' => 'Instellingen'] as $key => $label)
                    <a href="#{{ $key }}" class="tab" :aria-current="tab === '{{ $key }}' ? 'page' : null">{{ $label }}</a>
                @endforeach
            </div>
        @endif

        <x-dropdown align="right" width="48">
            <x-slot name="trigger">
                <button type="button" class="flex shrink-0 rounded-full border-2 border-primary-500/30 transition hover:border-primary-400" aria-label="Jouw account">
                    <img class="h-10 w-10 rounded-full object-cover" src="{{ Auth::user()->profile_photo_url }}" alt="" />
                </button>
            </x-slot>

            <x-slot name="content">
                <div class="truncate px-4 py-2 text-sm font-semibold text-white">{{ Auth::user()->name }}</div>
                @unless ($onProfile)
                    <x-dropdown-link href="{{ route('profile.show') }}">Achievements</x-dropdown-link>
                    <x-dropdown-link href="{{ route('profile.show') }}#instellingen">Instellingen</x-dropdown-link>
                @endunless
                @if (Laravel\Jetstream\Jetstream::hasApiFeatures())
                    <x-dropdown-link href="{{ route('api-tokens.index') }}">{{ __('API Tokens') }}</x-dropdown-link>
                @endif
                <form method="POST" action="{{ route('logout') }}" x-data>
                    @csrf
                    <x-dropdown-link href="{{ route('logout') }}" @click.prevent="$root.submit();">{{ __('Log Out') }}</x-dropdown-link>
                </form>
            </x-slot>
        </x-dropdown>
    </div>
</nav>
