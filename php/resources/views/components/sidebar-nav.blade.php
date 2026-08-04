{{--
    The links inside the sidebar, optionally grouped under headings.

    Accepts either shape, because both read naturally at the call site:

      flat    [['label' => 'My schedule', 'url' => '/schedule', 'icon' => 'calendar'], …]
      groups  [['heading' => 'Registration', 'items' => [ … ]], …]

    Each <ul> is associated with its heading through aria-labelledby, so a screen
    reader announcing "list, 3 items" also says which section the list belongs
    to. 1.x rendered the heading as a plain <li> inside the list, which made the
    heading itself sound like a menu item.

    One level of nesting is supported and no more. A sidebar deep enough to need
    a third level is a sidebar that needs rethinking, and the CSS deliberately
    only styles .wsu-sidebar__sublist one deep.
--}}
@props([
    'items' => [],
    'level' => 0,
])

@php
    $wsuItems = collect($items)->filter()->values();

    // A group is anything carrying a heading. Items with children are links
    // that happen to have a sublist, which is a different thing.
    $wsuIsGrouped = $wsuItems->contains(fn ($item) => filled($item['heading'] ?? null));
@endphp

@if ($wsuIsGrouped)
    @foreach ($wsuItems as $wsuGroup)
        @php
            $wsuHeadingId = 'nav-'.\Illuminate\Support\Str::slug((string) ($wsuGroup['heading'] ?? 'group-'.$loop->index));
        @endphp
        <div>
            @if (filled($wsuGroup['heading'] ?? null))
                <p class="wsu-sidebar__heading" id="{{ $wsuHeadingId }}">{{ $wsuGroup['heading'] }}</p>
            @endif

            <ul class="wsu-sidebar__list" @if (filled($wsuGroup['heading'] ?? null)) aria-labelledby="{{ $wsuHeadingId }}" @endif>
                @foreach (($wsuGroup['items'] ?? []) as $wsuItem)
                    @include('wayne-ui::components.partials.sidebar-item', ['item' => $wsuItem])
                @endforeach
            </ul>
        </div>
    @endforeach
@elseif ($wsuItems->isNotEmpty())
    <ul class="{{ $level > 0 ? 'wsu-sidebar__sublist' : 'wsu-sidebar__list' }}">
        @foreach ($wsuItems as $wsuItem)
            @include('wayne-ui::components.partials.sidebar-item', ['item' => $wsuItem])
        @endforeach
    </ul>
@endif
