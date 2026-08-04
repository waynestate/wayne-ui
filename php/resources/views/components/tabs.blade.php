{{--
    Tabs.

    Server-rendered, so every panel is in the document and the "tabs" are real
    links that change the URL. WHY: a tab set whose panels only exist after
    JavaScript runs cannot be linked to, cannot be opened in a new tab, loses its
    state on refresh, and disappears entirely if the script fails. A page of
    filtered content is a page, and it should have an address.

    That means this is a `tablist` in appearance and a set of links in behaviour,
    which is the honest description. So it uses `aria-current="page"` on the
    selected link rather than pretending to be an ARIA tab widget whose keyboard
    interaction (arrow keys, roving tabindex) it does not implement. Claiming
    role="tab" without that behaviour is worse than not claiming it.

    Pass `js` to opt into the scripted variant, which is real: every panel
    renders, `data-wsu-tabs` hands the widget to the shared runtime in
    packages/css/src/theme.js, and that runtime drives the arrow keys, Home,
    End and the roving tabindex on this markup exactly as it does on the
    static and raw-PHP paths. One tab's content goes in the x-slot carrying
    its id, read back through $__laravel_slots so the id can be any string
    the items array uses, not only one that happens to be a valid PHP
    variable name.
--}}
@props([
    'items' => [],
    'label' => 'Sections',
    'js' => false,
])

@php
    $wsuItems = collect($items)->filter()->values();
@endphp

<div {{ $attributes->class('wsu-tabs') }} @if ($js) data-wsu-tabs @endif>
    @if ($js)
        @php
            $wsuSelectedIndex = $wsuItems->search(fn ($wsuItem) => (bool) ($wsuItem['current'] ?? false));
            $wsuSelectedIndex = $wsuSelectedIndex === false ? 0 : $wsuSelectedIndex;
        @endphp

        <div class="wsu-tabs__list" role="tablist" aria-label="{{ $label }}">
            @foreach ($wsuItems as $wsuIndex => $wsuItem)
                @php
                    $wsuId = $wsuItem['id'] ?? $wsuIndex;
                    $wsuSelected = $wsuIndex === $wsuSelectedIndex;
                @endphp
                <button class="wsu-tabs__tab"
                        type="button"
                        role="tab"
                        id="tab-{{ $wsuId }}"
                        aria-controls="panel-{{ $wsuId }}"
                        aria-selected="{{ $wsuSelected ? 'true' : 'false' }}"
                        tabindex="{{ $wsuSelected ? '0' : '-1' }}">{{ $wsuItem['label'] ?? '' }}</button>
            @endforeach
        </div>

        @foreach ($wsuItems as $wsuIndex => $wsuItem)
            @php
                $wsuId = $wsuItem['id'] ?? $wsuIndex;
                $wsuSelected = $wsuIndex === $wsuSelectedIndex;
            @endphp
            <div class="wsu-tabs__panel"
                 role="tabpanel"
                 id="panel-{{ $wsuId }}"
                 aria-labelledby="tab-{{ $wsuId }}"
                 tabindex="0"
                 @unless ($wsuSelected) hidden @endunless>{{ $__laravel_slots[$wsuId] ?? '' }}</div>
        @endforeach
    @else
        <nav class="wsu-tabs__list" aria-label="{{ $label }}">
            @foreach ($wsuItems as $wsuItem)
                @php
                    $wsuCurrent = \WSU\WayneUi\Support\Nav::current(
                        $wsuItem['route'] ?? $wsuItem['current'] ?? $wsuItem['url'] ?? null
                    );
                @endphp
                <a class="wsu-tabs__tab"
                   href="{{ $wsuItem['url'] ?? '#' }}"
                   @if ($wsuCurrent) aria-current="{{ $wsuCurrent }}" aria-selected="true" @endif>{{ $wsuItem['label'] ?? '' }}</a>
            @endforeach
        </nav>

        <div class="wsu-tabs__panel">{{ $slot }}</div>
    @endif
</div>
