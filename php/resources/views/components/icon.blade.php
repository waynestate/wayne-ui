{{--
    An icon from the WayneUI sprite.

    WHY a sprite reference and not an inline <svg> per icon: the sprite is one
    request, parsed once and cached, where inlining repeats every path in every
    response. And a page with a sidebar, a breadcrumb trail and a table of
    status icons repeats a lot of them.

    WHY aria-hidden by default: nearly every icon here sits beside its own label
    ("Export" next to a download glyph), and announcing both makes a screen
    reader say the same thing twice. Pass `label` for the rare icon that is the
    only thing conveying the meaning; it then becomes role="img" with a name.
--}}
@props([
    'name',
    'label' => null,
])

@php
    // Built as an array and merged in one go rather than with @if inside the
    // tag: the conditional leaves its own whitespace behind, and this element is
    // emitted dozens of times on a page.
    $wsuNaming = filled($label)
        ? ['role' => 'img', 'aria-label' => $label]
        : ['aria-hidden' => 'true'];
@endphp
<svg {{ $attributes->merge(['class' => 'wsu-icon'] + $wsuNaming) }}><use href="{{ \WSU\WayneUi\Support\Asset::icon($name) }}"/></svg>
