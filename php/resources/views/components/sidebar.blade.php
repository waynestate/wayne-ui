{{--
    The section navigation column, which becomes an overlay drawer below the
    medium breakpoint.

    WHY `hidden` on the <nav> even though it is visible on a desktop: below 48rem
    the sidebar is a closed drawer, and chrome.css re-shows it at wider widths.
    Hiding it with the attribute rather than a transform means its links are
    genuinely absent from the tab order while closed. Moving focus into an
    off-screen menu is a WCAG 2.4.3 failure that transform-based drawers make
    very easy to ship.

    WHY there is no render-once guard: 1.x bound a container flag -
    `app()->bind('wayne-ui-sidebar-modal', true)`, so its sidebar markup would
    only emit once per request, using the service container as a global boolean.
    That made the component's output depend on whether something else had
    already rendered it, which is unpredictable from the call site and untestable
    in isolation. This component renders every time it is used; a page that wants
    one sidebar uses one sidebar.

    WHY there is a `nav` prop here as well as on app-bar: app-bar's own
    `.wsu-app-bar__nav` is hidden by chrome.css below the medium breakpoint,
    and this drawer is the only place left on the page to reach it at that
    width. Defaulting to the same `wayne-ui.nav` config app-bar itself reads
    means the two stay in step without either view having to repeat the list.
    Hidden again by chrome.css once the sidebar docks, where app-bar's own copy
    is showing again.
--}}
@props([
    'id' => 'app-sidebar',
    'label' => null,
    'items' => null,
    'backdrop' => true,
    'nav' => null,
    'navLabel' => 'Primary',
])

@php
    $wsuLabel = $label ?? (string) config('wayne-ui.sidebar.label', 'Sections');
    $wsuItems = $items ?? config('wayne-ui.sidebar.items', []);
    $wsuNav = collect($nav ?? config('wayne-ui.nav', []))->filter()->values();
@endphp

@if ($backdrop)
    <div class="wsu-drawer-backdrop" data-wsu-drawer-backdrop="{{ $id }}" hidden></div>
@endif

<nav {{ $attributes->class('wsu-sidebar') }} id="{{ $id }}" aria-label="{{ $wsuLabel }}" hidden tabindex="-1">
    <div class="wsu-sidebar__inner">
        {{-- Hidden at desktop widths by chrome.css: docked, so nothing to close. --}}
        <button class="wsu-btn wsu-btn--icon wsu-btn--ghost wsu-sidebar__close" type="button" data-wsu-drawer-close>
            <span class="wsu-sr-only">Close navigation menu</span>
            <x-wsu::icon name="x" />
        </button>

        @if ($wsuNav->isNotEmpty())
            <div class="wsu-sidebar__primary-nav">
                <ul class="wsu-sidebar__list" aria-label="{{ $navLabel }}">
                    @foreach ($wsuNav as $wsuItem)
                        @include('wayne-ui::components.partials.sidebar-item', ['item' => $wsuItem])
                    @endforeach
                </ul>
            </div>
        @endif

        @if ($slot->isNotEmpty())
            {{ $slot }}
        @else
            <x-wsu::sidebar-nav :items="$wsuItems" />
        @endif
    </div>
</nav>
