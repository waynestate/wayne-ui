{{--
    A data table in a scrollable region.

    WHY the wrapper carries tabindex and role="region": a table wider than its
    column scrolls horizontally, and a scrollable area that cannot be reached
    from the keyboard is content a keyboard user cannot read (WCAG 2.1.1). The
    tabindex makes the scroller focusable; the role and the label make it
    announce what it is rather than "group".

    WHY the caption is required: it is the table's accessible name, and it is the
    only way a screen reader user landing on the region knows what they are
    reading. `aria-labelledby` points at it rather than duplicating the text.

    The page body itself must never scroll sideways at 320px (WCAG 1.4.10). A
    table is allowed to scroll inside its own box, which is exactly what this is.

    WHY THE ID GOES THROUGH UniqueId: the id is a slug of the caption, and two
    tables captioned the same thing would otherwise derive the same id, one
    aria-labelledby resolving to the wrong table's caption. Only reached when
    the caller has not supplied their own id. See WSU\WayneUi\Support\UniqueId.
--}}
@props([
    'caption',
    'zebra' => true,
    'id' => null,
])

@php
    $wsuId = $id ?? app(\WSU\WayneUi\Support\UniqueId::class)->for('table-'.\Illuminate\Support\Str::slug((string) $caption));
    $wsuCaptionId = $wsuId.'-caption';
@endphp

<div class="wsu-table-wrap" tabindex="0" role="region" aria-labelledby="{{ $wsuCaptionId }}">
    <table {{ $attributes->class(['wsu-table', 'wsu-table--zebra' => (bool) $zebra]) }} id="{{ $wsuId }}">
        <caption id="{{ $wsuCaptionId }}">{{ $caption }}</caption>

        @isset($head)
            <thead>{{ $head }}</thead>
        @endisset

        <tbody>{{ $slot }}</tbody>

        @isset($foot)
            <tfoot>{{ $foot }}</tfoot>
        @endisset
    </table>
</div>
