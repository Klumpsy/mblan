<x-app-layout>
    <div x-data="{ tab: {{ session('discord') ? "'instellingen'" : "location.hash === '#instellingen' ? 'instellingen' : 'prijzen'" }} }"
        class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div class="mb-10 flex gap-2" role="tablist" aria-label="Profiel">
            @foreach (['prijzen' => 'Achievements', 'instellingen' => 'Instellingen'] as $key => $label)
                <button type="button" role="tab" class="tab" :aria-selected="tab === '{{ $key }}'"
                    @click="tab = '{{ $key }}'; history.replaceState(null, '', '#{{ $key }}')">{{ $label }}</button>
            @endforeach
        </div>

        <div x-show="tab === 'prijzen'" role="tabpanel">
            @livewire('user-achievements')
        </div>

        <div x-show="tab === 'instellingen'" x-cloak role="tabpanel">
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
