<x-app-layout>
    {{-- The two tabs are in the bar at the top. --}}
    <div x-data="{ tab: 'prijzen', pick() { this.tab = location.hash === '#instellingen' ? 'instellingen' : 'prijzen'; this.$dispatch('profile-tab', this.tab); scrollTo(0, 0); } }"
        x-init="@if (session('discord')) history.replaceState(null, '', '#instellingen'); @endif $nextTick(() => pick())"
        @hashchange.window="pick()"
        class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div x-show="tab === 'prijzen'">
            @livewire('user-achievements')
        </div>

        <div x-show="tab === 'instellingen'" x-cloak>
            @if (Laravel\Fortify\Features::canUpdateProfileInformation())
                @livewire('profile.update-profile-information-form')

                <x-section-border />
            @endif

            @if (Laravel\Fortify\Features::enabled(Laravel\Fortify\Features::updatePasswords()))
                <div class="mt-10 sm:mt-0">
                    @livewire('profile.update-password-form')
                </div>

                <x-section-border />
            @endif

            @if (Laravel\Fortify\Features::canManageTwoFactorAuthentication())
                <div class="mt-10 sm:mt-0">
                    @livewire('profile.two-factor-authentication-form')
                </div>

                <x-section-border />
            @endif

            <div class="mt-10 sm:mt-0">
                @livewire('profile.logout-other-browser-sessions-form')
            </div>

            @if (Laravel\Jetstream\Jetstream::hasAccountDeletionFeatures())
                <x-section-border />

                <div class="mt-10 sm:mt-0">
                    @livewire('profile.delete-user-form')
                </div>
            @endif
        </div>
    </div>
</x-app-layout>
