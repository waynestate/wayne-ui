{{--
    One sidebar link, plus its sublist if it has one.

    Extracted so the grouped and flat branches of sidebar-nav render an item
    exactly the same way rather than through two copies that slowly diverge.
--}}
@php
    $wsuCurrent = \WSU\WayneUi\Support\Nav::current(
        $item['route'] ?? $item['current'] ?? $item['url'] ?? null
    );
    $wsuChildren = $item['items'] ?? [];
@endphp

<li>
    <a class="wsu-sidebar__link"
       href="{{ $item['url'] ?? '#' }}"
       @if ($wsuCurrent) aria-current="{{ $wsuCurrent }}" @endif>
        @isset($item['icon'])
            <x-wsu::icon :name="$item['icon']" />
        @endisset
        {{ $item['label'] ?? '' }}
    </a>

    @if (! empty($wsuChildren))
        <x-wsu::sidebar-nav :items="$wsuChildren" :level="1" />
    @endif
</li>
