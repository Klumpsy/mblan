@props(['edition' => null])

@php($edition ??= \App\Models\Edition::current())
@php($world = array_merge(config('worlds.default'), $edition ? config("worlds.{$edition->slug}", []) : []))

{{-- Colours and heading font of the edition; overrides the fallback in app.css. --}}
<style data-edition="{{ $edition?->slug }}">:root { {!! $edition?->cssVariables() !!} --font-display: {!! $world['font'] !!}; --neon-2: {{ $world['b'] }}; }</style>
