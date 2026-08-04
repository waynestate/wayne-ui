{{--
    Pagination.

    Takes a Laravel paginator directly, because that is what the controller
    already has and re-deriving the page list in a view is how off-by-one bugs
    happen. A plain array of links works too, for anything not paginated by
    Eloquent.

    WHY <nav> with a label: a page may paginate two lists, and "pagination" twice
    in the landmark list tells a screen reader user nothing about which is which.

    WHY the current page is a span, not a link: it points at the page you are on.
    aria-current="page" marks it and chrome.css styles that attribute, so the
    visual and accessible states are one fact.
--}}
@props([
    'paginator' => null,
    'links' => null,
    'label' => 'Pagination',
])

@php
    $wsuLinks = collect($links ?? ($paginator !== null ? $paginator->linkCollection() : []))
        ->map(fn ($link) => is_array($link) ? $link : (array) $link)
        ->values();

    // Laravel labels the ends with raw HTML entities ("&laquo; Previous"). Those
    // are announced literally, so they are replaced with icons plus a real name.
    $wsuEnds = [
        '&laquo; Previous' => ['icon' => 'chevron-left', 'label' => 'Previous page'],
        'pagination.previous' => ['icon' => 'chevron-left', 'label' => 'Previous page'],
        'Next &raquo;' => ['icon' => 'chevron-right', 'label' => 'Next page'],
        'pagination.next' => ['icon' => 'chevron-right', 'label' => 'Next page'],
    ];
@endphp

@if ($wsuLinks->isNotEmpty())
    <nav {{ $attributes->merge(['class' => 'wsu-pagination', 'aria-label' => $label]) }}>
        <ul class="wsu-pagination__list">
            @foreach ($wsuLinks as $wsuLink)
                @php
                    $wsuLabel = (string) ($wsuLink['label'] ?? '');
                    $wsuEnd = $wsuEnds[$wsuLabel] ?? null;
                    $wsuActive = (bool) ($wsuLink['active'] ?? false);
                    $wsuUrl = $wsuLink['url'] ?? null;
                @endphp
                <li>
                    @if ($wsuUrl === null)
                        {{-- Disabled ends are not links; an <a> with no href is
                             not focusable and announces as plain text anyway. --}}
                        <span class="wsu-pagination__link" aria-disabled="true">
                            @if ($wsuEnd)
                                <span class="wsu-sr-only">{{ $wsuEnd['label'] }}</span>
                                <x-wsu::icon :name="$wsuEnd['icon']" />
                            @else
                                {{ $wsuLabel }}
                            @endif
                        </span>
                    @else
                        {{--
                            A numbered link is named "Page N", not just the bare
                            digit. "1", "2", "3" read aloud in a row tells a
                            screen reader user nothing; "Page 1", "Page 2" does.
                        --}}
                        <a class="wsu-pagination__link"
                           href="{{ $wsuUrl }}"
                           @if ($wsuActive) aria-current="page" @endif
                           aria-label="{{ $wsuEnd ? $wsuEnd['label'] : 'Page '.$wsuLabel }}">
                            @if ($wsuEnd)
                                <x-wsu::icon :name="$wsuEnd['icon']" />
                            @else
                                {{ $wsuLabel }}
                            @endif
                        </a>
                    @endif
                </li>
            @endforeach
        </ul>
    </nav>
@endif
