@props(['value'])

<label {{ $attributes->merge(['class' => 'block font-displayr text-xs text-forge-steel']) }}>
    {{ $value ?? $slot }}
</label>
