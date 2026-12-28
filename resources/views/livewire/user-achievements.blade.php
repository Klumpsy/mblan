<div>
    {{-- ===== player ===== --}}
    <header class="profile-head">
        <img src="{{ $user->profile_photo_url }}" alt="" class="profile-photo">
        <div class="min-w-0">
            <h1 class="truncate font-display text-3xl font-bold text-white sm:text-4xl">{{ $user->name }}</h1>
            <p class="mt-2 text-forge-steel/80">
                <b class="font-display text-xl text-primary-300">{{ $unlockedCount }}</b> van de {{ $total }} achievements behaald
            </p>
            <div class="collection" aria-hidden="true">
                @foreach ($cards->sortByDesc('unlocked') as $card)<i @if ($card['unlocked']) style="background: {{ $card['color'] }}" @endif></i>@endforeach
            </div>
        </div>
    </header>

    {{-- ===== closest ===== --}}
    @if ($almost->isNotEmpty())
        <section class="mt-10" aria-labelledby="almost">
            <h2 id="almost" class="font-display text-xl font-bold text-white">Bijna binnen</h2>
            <div class="mt-4 grid gap-3 sm:grid-cols-3">
                @foreach ($almost as $card)
                    <div class="next-up" style="--g: {{ $card['color'] }}; --p: {{ $card['pct'] }}%">
                        <img src="{{ $card['image'] }}" alt="" width="280" height="280">
                        <div class="min-w-0">
                            <p class="truncate font-semibold text-white">{{ $card['achievement']->name }}</p>
                            <p class="text-sm text-forge-steel/80">Nog {{ $card['threshold'] - $card['progress'] }} te gaan</p>
                            <div class="next-up-bar"><i></i></div>
                        </div>
                    </div>
                @endforeach
            </div>
        </section>
    @endif

    {{-- ===== the wall ===== --}}
    @forelse ($shelves as $name => $items)
        <section class="mt-12" aria-label="{{ $name }}">
            <div class="flex items-baseline justify-between gap-4">
                <h2 class="font-display text-xl font-bold text-white">{{ $name }}</h2>
                <span class="text-sm tabular-nums text-forge-steel/70">{{ $items->where('unlocked', true)->count() }} van {{ $items->count() }}</span>
            </div>
            <ul class="shelf">
                @foreach ($items as $card)
                    @php($a = $card['achievement'])
                    <li @class(['prize', 'is-won' => $card['unlocked']]) style="--g: {{ $card['color'] }}; --p: {{ $card['pct'] }}%">
                        <div class="prize-stand" aria-hidden="true">
                            <img src="{{ $card['image'] }}" alt="" width="280" height="280" loading="lazy" class="prize-dark">
                            <img src="{{ $card['image'] }}" alt="" width="280" height="280" loading="lazy" class="prize-lit">
                        </div>
                        <h3 class="font-sans text-[15px] font-bold leading-tight text-white">{{ $a->name }}</h3>
                        @if ($a->description)<p class="mt-1 text-[13px] leading-snug text-forge-steel/75">{{ $a->description }}</p>@endif
                        <p class="prize-state">
                            @if ($card['unlocked'])
                                {{ $card['achieved_at'] ? \Illuminate\Support\Carbon::parse($card['achieved_at'])->locale('nl')->isoFormat('D MMM YYYY') : 'Behaald' }}
                            @elseif ($a->type === 'manual')
                                Krijg je van de organisatie
                            @else
                                {{ $card['progress'] }} / {{ $card['threshold'] }}
                            @endif
                        </p>
                        <p class="text-xs text-forge-steel/60">
                            @if ($card['unlocked'] && $a->owners === 1) Alleen jij hebt deze
                            @elseif ($a->owners === 0) Nog door niemand behaald
                            @else {{ $a->owners }} van de {{ $members }} spelers
                            @endif
                        </p>
                    </li>
                @endforeach
            </ul>
        </section>
    @empty
        <p class="mt-10 text-forge-steel/70">Er zijn nog geen achievements ingesteld.</p>
    @endforelse
</div>
