@props([
    'eyebrow' => null,
    'as' => 'h2',
])
<div {{ $attributes->merge(['class' => 'mb-10']) }}>
    @if ($eyebrow)
        <div class="mb-3">
            <span class="font-sans font-semibold text-sm text-primary-400 ">{{ $eyebrow }}</span>
        </div>
    @endif
    <{{ $as }} class="font-display text-3xl font-bold text-white md:text-5xl">{{ $slot }}</{{ $as }}>
</div>
