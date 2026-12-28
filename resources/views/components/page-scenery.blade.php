@props(['variant' => 'default', 'edition' => null])

{{-- The edition's own barn, dimmed, behind every page. --}}
@php($edition ??= \App\Models\Edition::current())
@php($scene = config('worlds.'.$edition?->slug.'.scene', config('worlds.default.scene')))

<div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
    <div class="absolute inset-0 bg-cover bg-center opacity-50" style="background-image: url('{{ asset("images/barn/{$scene}.webp") }}')"></div>
    <div class="absolute inset-0 bg-gradient-to-b from-forge-black/55 via-forge-black/85 to-forge-black"></div>
</div>
