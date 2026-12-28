{{-- Arti, rendered from the same model that walks through the barn. Click her and she barks. --}}
<button type="button" data-arti aria-label="Aai Arti" {{ $attributes->merge(['class' => 'arti-pet']) }}>
    <span><img src="{{ asset('images/barn/arti.webp') }}" alt=""><span class="says" aria-hidden="true">Woef!</span></span>
</button>
