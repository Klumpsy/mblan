<x-app-layout>
    @php
        $grouped = $schedules->groupBy(fn ($s) => $s->date ? \Illuminate\Support\Carbon::parse($s->date)->format('Y-m-d') : 'tba');
        $dates = $grouped->keys()->values();
        $firstDate = $dates->first() ?? 'tba';
        $currentEdition = \App\Models\Edition::current();
    @endphp

    <div class="relative">
        <div class="pointer-events-none absolute inset-0 bg-grid opacity-30"></div>
        <div class="relative mx-auto max-w-6xl px-6 py-12">

            {{-- banner van de actieve editie, wanneer er een is geüpload --}}
            @if ($currentEdition?->hero_image_path)
                <div class="frame-wood mb-8 overflow-hidden">
                    <img src="{{ asset('storage/'.$currentEdition->hero_image_path) }}"
                        alt="{{ $currentEdition->name }}" class="max-h-64 w-full object-cover" />
                </div>
            @endif

            <div class="mb-10 flex items-end justify-between gap-6">
                <x-forge.heading :eyebrow="\App\Models\Edition::currentName()" class="!mb-0">Speelschema</x-forge.heading>
                <x-arti class="w-14 shrink-0 max-[379px]:hidden sm:w-20 md:w-28" />
            </div>

            @if ($schedules->isEmpty())
                <x-forge.card><p class="text-forge-steel/60">Er is nog geen speelschema.</p></x-forge.card>
            @else
                <div x-data="{ active: '{{ $firstDate }}' }">
                    {{-- day tabs --}}
                    <div class="mb-6 flex flex-wrap gap-2">
                        @foreach ($dates as $d)
                            <button type="button" @click="active = '{{ $d }}'"
                                :class="active === '{{ $d }}' ? 'bg-primary-500 text-forge-black' : 'metal-edge text-forge-steel hover:text-white'"
                                class="clip-corner px-4 py-2 font-sans font-semibold text-sm transition">
                                {{ $d === 'tba' ? 'Nog t.b.a.' : \Illuminate\Support\Carbon::parse($d)->translatedFormat('D d M') }}
                            </button>
                        @endforeach
                    </div>

                    @foreach ($grouped as $date => $daySchedules)
                        <div x-show="active === '{{ $date }}'" x-cloak class="space-y-6">
                            @foreach ($daySchedules as $schedule)
                                <x-forge.card>
                                    <div class="mb-4 flex items-center justify-between gap-3">
                                        <h3 class="font-display text-xl font-bold text-white">{{ $schedule->name }}</h3>
                                        @if ($date !== 'tba')
                                            <span class="font-sans font-semibold text-sm text-forge-steel/50">{{ \Illuminate\Support\Carbon::parse($date)->translatedFormat('l d M Y') }}</span>
                                        @endif
                                    </div>

                                    @php
                                        $items = $schedule->games->map(fn ($game) => (object) [
                                            'type' => 'game',
                                            'id' => $game->id,
                                            'name' => $game->name,
                                            'image' => $game->image,
                                            'is_tournament' => (bool) $game->pivot->is_tournament,
                                            'start' => $game->pivot->start_date,
                                            'end' => $game->pivot->end_date,
                                        ])->concat($schedule->blocks->map(fn ($block) => (object) [
                                            'type' => 'block',
                                            'id' => null,
                                            'name' => $block->title,
                                            'image' => null,
                                            'is_tournament' => false,
                                            'start' => $block->start_date,
                                            'end' => $block->end_date,
                                        ]))->sortBy(fn ($item) => $item->start
                                            ? \Illuminate\Support\Carbon::parse($item->start)->timestamp
                                            : PHP_INT_MAX)->values();
                                    @endphp

                                    <ul class="space-y-3">
                                        @forelse ($items as $item)
                                            <li class="border-t border-primary-500/10 pt-3">
                                                @if ($item->type === 'game')
                                                    <a href="{{ route('games.show', $item->id) }}" class="group flex items-center gap-4 transition">
                                                        <div class="h-12 w-16 shrink-0 overflow-hidden clip-corner bg-forge-graphite transition group-hover:shadow-glow-sm">
                                                            @if ($item->image)
                                                                <img src="{{ asset('storage/' . $item->image) }}" alt="{{ $item->name }}" class="h-full w-full object-cover" loading="lazy" />
                                                            @endif
                                                        </div>
                                                        <div class="min-w-0 flex-1">
                                                            <div class="flex items-center gap-2">
                                                                <span class="font-display text-sm text-white transition group-hover:text-primary-300">{{ $item->name }}</span>
                                                                @if ($item->is_tournament)
                                                                    <span class="font-sans font-semibold text-sm text-warning-400">Toernooi</span>
                                                                @endif
                                                            </div>
                                                            @if ($item->start)
                                                                <p class="mt-0.5 text-xs uppercase tracking-widest text-forge-steel/60">
                                                                    {{ \Illuminate\Support\Carbon::parse($item->start)->format('H:i') }}
                                                                    @if ($item->end) &ndash; {{ \Illuminate\Support\Carbon::parse($item->end)->format('H:i') }} @endif
                                                                </p>
                                                            @endif
                                                        </div>
                                                        <span class="font-sans font-semibold text-sm text-forge-steel/30 transition group-hover:text-primary-300" aria-hidden="true">&rarr;</span>
                                                    </a>
                                                @else
                                                    <div class="flex items-center gap-4">
                                                        <div class="flex h-12 w-16 shrink-0 items-center justify-center clip-corner bg-forge-graphite/40">
                                                            <span class="h-6 w-px bg-primary-500/40"></span>
                                                        </div>
                                                        <div class="min-w-0 flex-1">
                                                            <div class="flex items-center gap-2">
                                                                <span class="font-display text-sm text-forge-steel">{{ $item->name }}</span>
                                                                <span class="font-sans font-semibold text-sm text-forge-steel/40">Vrij</span>
                                                            </div>
                                                            @if ($item->start)
                                                                <p class="mt-0.5 text-xs uppercase tracking-widest text-forge-steel/60">
                                                                    {{ \Illuminate\Support\Carbon::parse($item->start)->format('H:i') }}
                                                                    @if ($item->end) &ndash; {{ \Illuminate\Support\Carbon::parse($item->end)->format('H:i') }} @endif
                                                                </p>
                                                            @endif
                                                        </div>
                                                    </div>
                                                @endif
                                            </li>
                                        @empty
                                            <li class="text-sm text-forge-steel/50">Nog geen games ingepland.</li>
                                        @endforelse
                                    </ul>
                                </x-forge.card>
                            @endforeach
                        </div>
                    @endforeach
                </div>
            @endif
        </div>
    </div>
</x-app-layout>
