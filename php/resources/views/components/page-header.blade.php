{{--
    The page's <h1> block.

    Defaults to the heading the breadcrumb trail already implies, so the last
    crumb and the heading cannot say different things. Pushing
    `Breadcrumbs::pushAsHeading('Select courses')` is enough for both.

    WHY exactly one <h1>: the shell renders no heading of its own, so this is the
    page's only level-one heading. 1.x put the application name in an <h1> in the
    header and the page title in another, which gave every page two competing
    document outlines.
--}}
@props([
    'title' => null,
    'subtitle' => null,
    'level' => 1,
])

@php
    $wsuBreadcrumbs = app(\WSU\WayneUi\Breadcrumbs::class);
    $wsuTitle = $slot->isNotEmpty() ? $slot : ($title ?? $wsuBreadcrumbs->getHeading());
    $wsuSubtitle = $subtitle ?? $wsuBreadcrumbs->getSubheading();
    $wsuTag = 'h'.max(1, min(6, (int) $level));
@endphp

@if (filled($wsuTitle) || isset($actions))
    <div {{ $attributes->class('wsu-page-header') }}>
        <div>
            {{-- Actions with no heading are a real combination: a toolbar
                 above a list that carries its own heading elsewhere on the
                 page. Guarding the heading itself, not only the block above,
                 means that shape renders no <h1> rather than an empty one. --}}
            @if (filled($wsuTitle))
                <{{ $wsuTag }} class="wsu-page-header__title">{{ $wsuTitle }}</{{ $wsuTag }}>
            @endif

            @if (filled($wsuSubtitle))
                <p class="wsu-page-header__subtitle">{{ $wsuSubtitle }}</p>
            @endif
        </div>

        @isset($actions)
            <div class="wsu-page-header__actions">{{ $actions }}</div>
        @endisset
    </div>
@endif
